package com.medtool.record

import android.app.Activity
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.Log
import android.webkit.WebView
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.Executors

/**
 * v541 private APK download/install bridge.
 * No silent install: system package installer and unknown-source permission remain required.
 */
class UpdateManager(
    private val activity: Activity,
    private val webView: WebView?
) {
    companion object { @Volatile private var processDownloading: Boolean = false }
    private val main = Handler(Looper.getMainLooper())
    private val io = Executors.newSingleThreadExecutor()
    private val updateDir by lazy { File(activity.filesDir, "updates").apply { mkdirs() } }
    private val stateFile by lazy { File(activity.filesDir, "update-state.json") }
    private val stateLock = Any()
    private val persistedState = JSONObject()
    @Volatile private var currentDownload: DownloadJob? = null
    @Volatile private var pendingInstallFile: File? = null

    init {
        try {
            if (stateFile.exists()) {
                val loaded = JSONObject(stateFile.readText(Charsets.UTF_8))
                loaded.keys().forEach { key -> persistedState.put(key, loaded.get(key)) }
            }
        } catch (_: Exception) {}
    }

    data class DownloadJob(
        val id: String,
        val url: String,
        val expectedSha256: String,
        val expectedSize: Long,
        val versionName: String,
        val versionCode: Int,
        val part: File,
        val finalFile: File,
        val shaFile: File,
        val fallbackUrls: List<String> = emptyList(),
        @Volatile var cancelled: Boolean = false
    )

    fun configJson(): String {
        val o = JSONObject()
        o.put("native", true)
        o.put("updateSupported", true)
        o.put("versionCode", BuildConfig.VERSION_CODE)
        o.put("versionName", BuildConfig.VERSION_NAME)
        val manifestUrl = BuildConfig.UPDATE_MANIFEST_URL ?: ""
        if (manifestUrl.isNotBlank()) o.put("manifestUrl", manifestUrl)
        val pub = BuildConfig.UPDATE_PUBLIC_KEY_JWK ?: ""
        if (pub.isNotBlank()) {
            try { o.put("publicKeyJwk", JSONObject(pub)) } catch (_: Exception) {}
        }
        o.put("moduleUpdateSupported", true)
        o.put("autoCheckSupported", true)
        return o.toString()
    }

    fun stateJson(): String = synchronized(stateLock) {
        val o = JSONObject(persistedState.toString())
        o.put("ok", true)
        return o.toString()
    }

    fun importApkFromUri(uriString: String): String {
        return try {
            val uri = Uri.parse(uriString)
            val resolver = activity.contentResolver
            val display = resolver.query(uri, arrayOf(android.provider.OpenableColumns.DISPLAY_NAME), null, null, null)
                ?.use { c -> if (c.moveToFirst()) c.getString(0) else null }
                ?: "manual-${System.currentTimeMillis()}.apk"
            val safeName = display.substringAfterLast('/').substringAfterLast('\\')
                .replace(Regex("[^A-Za-z0-9._-]"), "_")
                .let { if (it.endsWith(".apk", true)) it else "$it.apk" }
                .take(120)
            val target = File(updateDir, "manual-${System.currentTimeMillis()}-$safeName")
            resolver.openInputStream(uri)?.use { input ->
                FileOutputStream(target).use { out -> input.copyTo(out) }
            } ?: throw IllegalArgumentException("无法读取所选 APK")
            val sha = sha256(target)
            File(target.path + ".sha256").writeText(sha, Charsets.UTF_8)
            persistState {
                it.put("status", "imported_ready")
                it.put("fileName", target.name)
                it.put("size", target.length())
                it.put("sha256", sha)
                it.put("updatedAt", System.currentTimeMillis())
            }
            installDownload(target.name)
        } catch (e: Exception) {
            errorJson("IMPORT_APK_FAILED", e.message ?: "本地 APK 导入失败")
        }
    }

    fun startDownload(paramsJson: String): String {
        return try {
            val p = JSONObject(paramsJson)
            val url = p.getString("url")
            val fbArr = p.optJSONArray("fallbackUrls")
            val fbUrls = ArrayList<String>()
            if (fbArr != null) {
                for (i in 0 until fbArr.length()) {
                    val fu = fbArr.optString(i, "")
                    if (fu.startsWith("https://") && fu !in fbUrls && fu != url) fbUrls.add(fu)
                }
            }
            val sha = p.getString("sha256").trim().lowercase()
            val size = p.optLong("size", 0L)
            val versionName = p.optString("versionName", "unknown")
            val versionCode = p.optInt("versionCode", 0)
            validateUpdateUrl(url)
            if (!sha.matches(Regex("[0-9a-f]{64}"))) throw IllegalArgumentException("SHA256 格式无效")
            if (size <= 0) throw IllegalArgumentException("安装包大小无效")

            val safeName = "medtool-v${versionCode.takeIf { it > 0 } ?: versionName.replace(Regex("[^0-9A-Za-z._-]"), "_")}.apk"
            val finalFile = File(updateDir, safeName)
            val part = File(updateDir, "$safeName.part")
            val shaFile = File(updateDir, "$safeName.sha256")
            persistState {
                it.put("status", "downloading")
                it.put("url", url)
                it.put("fallbackUrls", org.json.JSONArray(fbUrls))
                it.put("expectedSha256", sha)
                it.put("expectedSize", size)
                it.put("versionName", versionName)
                it.put("versionCode", versionCode)
                it.put("fileName", safeName)
                it.put("downloaded", 0L)
                it.put("total", size)
                it.put("percent", 0.0)
                it.put("error", JSONObject.NULL)
                it.put("startedAt", System.currentTimeMillis())
                it.put("updatedAt", System.currentTimeMillis())
            }
            currentDownload?.cancelled = true
            val job = DownloadJob(
                id = "v$versionCode-${System.currentTimeMillis()}",
                url = url, expectedSha256 = sha, expectedSize = size,
                versionName = versionName, versionCode = versionCode,
                part = part, finalFile = finalFile, shaFile = shaFile,
                fallbackUrls = fbUrls
            )
            currentDownload = job
            io.execute {
                if (finalFile.exists() && verifySha256(finalFile, sha)) {
                    persistState {
                        it.put("status", "complete")
                        it.put("fileName", finalFile.name)
                        it.put("size", finalFile.length())
                        it.put("sha256", sha)
                        it.put("updatedAt", System.currentTimeMillis())
                    }
                    emit(JSONObject().put("type", "complete").put("fileName", finalFile.name).put("size", finalFile.length()).put("sha256", sha))
                    return@execute
                }
                runDownloadGuarded(job)
            }
            JSONObject().put("ok", true).put("downloadId", job.id).toString()
        } catch (e: Exception) {
            emitError("START_FAILED", e.message ?: "无法启动下载")
            JSONObject().put("ok", false).put("code", "START_FAILED").put("msg", e.message ?: "无法启动下载").toString()
        }
    }

    fun cancelDownload() {
        currentDownload?.cancelled = true
        persistState {
            it.put("status", "cancelled")
            it.put("error", "用户取消下载")
            it.put("updatedAt", System.currentTimeMillis())
        }
        emit(JSONObject().put("type", "error").put("code", "CANCELLED").put("message", "已取消下载"))
    }

    fun installDownload(fileName: String?): String {
        io.execute {
            try {
                val file = resolveInsideUpdateDir(fileName)
                val shaFile = File(updateDir, file.name + ".sha256")
                val expected = if (shaFile.exists()) shaFile.readText(Charsets.UTF_8).trim().lowercase() else ""
                if (!file.exists() || file.length() <= 0) {
                    emitError("FILE_MISSING", "安装包不存在或已被清理，请重新下载", "install")
                    return@execute
                }
                if (expected.isBlank() || !verifySha256(file, expected)) {
                    file.delete()
                    shaFile.delete()
                    emitError("HASH_MISMATCH", "安装包 SHA256 校验失败，已删除损坏文件，请重新下载", "install")
                    return@execute
                }
                val block = verifyInstallCandidate(file)
                if (block != null) {
                    emitError(block.first, block.second, "install")
                    return@execute
                }
                if (!activity.packageManager.canRequestPackageInstalls()) {
                    pendingInstallFile = file
                    emit(JSONObject().put("type", "needPermission").put("fileName", file.name))
                    return@execute
                }
                pendingInstallFile = null
                main.post {
                    try { launchInstaller(file) } catch (e: Exception) { emitError("INSTALL_FAILED", "无法调起系统安装器：" + (e.message ?: ""), "install") }
                }
                emit(JSONObject().put("type", "installLaunched").put("fileName", file.name))
            } catch (e: Exception) {
                emitError("INSTALL_FAILED", "安装前准备失败：" + (e.message ?: "未知错误"), "install")
            }
        }
        return JSONObject().put("ok", true).put("code", "INSTALL_PREPARING").toString()
    }

    fun requestNotifyPermission(): String {
        try {
            if (Build.VERSION.SDK_INT >= 33 && activity.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                main.post {
                    try { activity.requestPermissions(arrayOf(android.Manifest.permission.POST_NOTIFICATIONS), 4193) } catch (_: Throwable) {}
                }
                return JSONObject().put("requested", true).toString()
            }
        } catch (_: Throwable) {}
        return JSONObject().put("requested", false).toString()
    }

    private fun notifyDownloadComplete(file: File) {
        try {
            val ctx = activity.applicationContext
            val nm = ctx.getSystemService(android.content.Context.NOTIFICATION_SERVICE) as android.app.NotificationManager
            if (Build.VERSION.SDK_INT >= 26) {
                val ch = android.app.NotificationChannel("medtool_update", "软件更新提醒", android.app.NotificationManager.IMPORTANCE_HIGH)
                nm.createNotificationChannel(ch)
            }
            if (Build.VERSION.SDK_INT >= 33 && ctx.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
            val launch = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)
            val pi = launch?.let { android.app.PendingIntent.getActivity(ctx, 1, it, android.app.PendingIntent.FLAG_UPDATE_CURRENT or android.app.PendingIntent.FLAG_IMMUTABLE) }
            val builder = if (Build.VERSION.SDK_INT >= 26) android.app.Notification.Builder(ctx, "medtool_update") else android.app.Notification.Builder(ctx)
            val nb = builder.setSmallIcon(android.R.drawable.stat_sys_download_done)
                .setContentTitle("病历文书助手更新包已下载完成")
                .setContentText("点击返回应用即可安装更新（本机病历数据保留）")
                .setAutoCancel(true)
            if (pi != null) nb.setContentIntent(pi)
            nm.notify(41931, nb.build())
        } catch (_: Throwable) {}
    }

    fun openUnknownSources() {
        try {
            val uri = Uri.fromParts("package", activity.packageName, null)
            val intent = Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, uri)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            activity.startActivity(intent)
        } catch (_: Exception) {
            try {
                activity.startActivity(Intent(Settings.ACTION_SECURITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            } catch (_: Exception) {}
        }
    }

    fun onResume() {
        val f = pendingInstallFile ?: return
        if (f.exists() && activity.packageManager.canRequestPackageInstalls()) {
            pendingInstallFile = null
            try { launchInstaller(f) } catch (e: Exception) { emitError("INSTALL_FAILED", "无法调起系统安装器：" + (e.message ?: ""), "install") }
        }
    }

    fun exitApp() {
        main.post {
            try { activity.finishAndRemoveTask() } catch (_: Exception) { activity.finish() }
            android.os.Process.killProcess(android.os.Process.myPid())
        }
    }

    private fun verifyInstallCandidate(file: File): Pair<String, String>? {
        return try {
            val pm = activity.packageManager
            val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                PackageManager.GET_SIGNING_CERTIFICATES
            } else {
                @Suppress("DEPRECATION") PackageManager.GET_SIGNATURES
            }
            val archive = @Suppress("DEPRECATION") pm.getPackageArchiveInfo(file.absolutePath, flags)
                ?: return Pair("APK_INVALID", "无法解析安装包信息，已阻止安装。")
            if (archive.packageName != activity.packageName) {
                return Pair("PACKAGE_MISMATCH", "安装包包名与当前应用不一致，已阻止直接安装。")
            }
            @Suppress("DEPRECATION")
            if (archive.versionCode <= BuildConfig.VERSION_CODE) {
                return Pair("VERSION_DOWNGRADE", "安装包版本不高于当前版本；为避免数据兼容问题，已阻止降级/重复安装。")
            }
            val current = pm.getPackageInfo(activity.packageName, flags)
            val currentCerts = signingCertificateHashes(current)
            val archiveCerts = signingCertificateHashes(archive)
            if (currentCerts.isEmpty() || archiveCerts.isEmpty()) {
                return Pair("SIGNATURE_CHECK_FAILED", "无法读取当前应用或安装包签名，已阻止直接覆盖安装。")
            }
            val sameSignature = currentCerts.any { current -> archiveCerts.any { it.equals(current, ignoreCase = true) } }
            if (!sameSignature) {
                return Pair(
                    "SIGNATURE_MISMATCH",
                    "安装包签名与当前正式包不一致，系统会拒绝覆盖安装。请先导出完整迁移包，再按“备份 → 卸载旧包 → 安装新包 → 导入数据”处理。"
                )
            }
            null
        } catch (e: Exception) {
            Log.w("UpdateManager", "install candidate verification failed", e)
            Pair("SIGNATURE_CHECK_FAILED", "安装前签名/版本校验失败，已阻止安装：${e.message ?: "未知错误"}")
        }
    }

    private fun signingCertificateHashes(info: PackageInfo): List<String> {
        val certs = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            info.signingInfo?.apkContentsSigners ?: emptyArray()
        } else {
            @Suppress("DEPRECATION") info.signatures ?: emptyArray()
        }
        val md = MessageDigest.getInstance("SHA-256")
        return certs.map { cert ->
            md.digest(cert.toByteArray()).joinToString("") { "%02x".format(it) }
        }
    }

    private fun runDownloadGuarded(job: DownloadJob) {
        synchronized(UpdateManager::class.java) {
            if (processDownloading) return
            processDownloading = true
        }
        try {
            val sources = (listOf(job.url) + job.fallbackUrls).filter { it.startsWith("https://") }.distinct()
            var attempt = 1
            while (true) {
                val curUrl = if (sources.isEmpty()) job.url else sources[(attempt - 1) % sources.size]
                try {
                    download(job, true, curUrl)
                    break
                } catch (e: Exception) {
                    if (job.cancelled || !(e is java.io.IOException) || attempt >= 24) {
                        emitDownloadFailure(e)
                        break
                    }
                    attempt++
                    reportRetryingState(attempt)
                    try {
                        Thread.sleep(minOf(800L + attempt * 200L, 4000L))
                    } catch (_: InterruptedException) {}
                }
            }
        } finally {
            synchronized(UpdateManager::class.java) { processDownloading = false }
        }
    }

    fun resumeInterruptedDownload() {
        try {
            val st = synchronized(stateLock) { JSONObject(persistedState.toString()) }
            if (st.optString("status") != "downloading") return
            val url = st.optString("url", "")
            val sha = st.optString("expectedSha256", "").lowercase()
            val size = st.optLong("expectedSize", 0L)
            val fileName = st.optString("fileName", "")
            if (url.isBlank() || sha.length != 64 || fileName.isBlank()) return
            val finalFile = File(updateDir, fileName)
            val job = DownloadJob(
                id = "resume-" + System.currentTimeMillis(),
                url = url, expectedSha256 = sha, expectedSize = size,
                versionName = st.optString("versionName", ""), versionCode = st.optInt("versionCode", 0),
                part = File(updateDir, "$fileName.part"), finalFile = finalFile,
                shaFile = File(updateDir, "$fileName.sha256"),
                fallbackUrls = (0 until (st.optJSONArray("fallbackUrls")?.length() ?: 0)).mapNotNull { st.optJSONArray("fallbackUrls")?.optString(it) }
            )
            currentDownload = job
            io.execute { runDownloadGuarded(job) }
        } catch (_: Throwable) {}
    }

    private fun download(job: DownloadJob, allowRetryThrow: Boolean = false, activeUrl: String = job.url) {
        var conn: HttpURLConnection? = null
        try {
            val existing = if (job.part.exists()) job.part.length() else 0L
            val url = URL(activeUrl)
            conn = (url.openConnection() as HttpURLConnection).apply {
                connectTimeout = 12000
                readTimeout = 18000
                instanceFollowRedirects = true
                requestMethod = "GET"
                setRequestProperty("User-Agent", "MedtoolRecord-Updater/5.41")
                if (existing > 0) setRequestProperty("Range", "bytes=$existing-")
            }
            val code = conn.responseCode
            if (code !in 200..299) throw IOException("HTTP $code")
            val resume = existing > 0 && code == 206
            val total = if (resume) (existing + (conn.contentLengthLong.takeIf { it > 0 } ?: 0L)).takeIf { it > 0 } ?: job.expectedSize
                        else conn.contentLengthLong.takeIf { it > 0 } ?: job.expectedSize
            if (job.expectedSize > 0 && total > 0 && total != job.expectedSize) {
                throw IOException("安装包大小与清单不一致")
            }
            val digest = MessageDigest.getInstance("SHA-256")
            var downloaded = 0L
            if (resume) {
                job.part.inputStream().use { pin ->
                    val b0 = ByteArray(64 * 1024)
                    while (true) { val n0 = pin.read(b0); if (n0 < 0) break; digest.update(b0, 0, n0) }
                }
                downloaded = existing
            }
            var lastEmit = 0L
            var lastStateSave = 0L
            var lastBytes = 0L
            var speedEma = 0.0
            emit(JSONObject()
                .put("type", "progress")
                .put("downloaded", downloaded)
                .put("total", total)
                .put("percent", if (total > 0) downloaded * 100.0 / total else 0.0)
                .put("speed", 0)
                .put("etaSeconds", -1))
            conn.inputStream.use { input ->
                FileOutputStream(job.part, resume).use { out ->
                    val buf = ByteArray(64 * 1024)
                    while (true) {
                        if (job.cancelled) return
                        val n = input.read(buf)
                        if (n < 0) break
                        out.write(buf, 0, n)
                        digest.update(buf, 0, n)
                        downloaded += n
                        val now = System.currentTimeMillis()
                        if (now - lastEmit >= 600) {
                            val dt = (now - lastEmit).coerceAtLeast(1) / 1000.0
                            val instant = (downloaded - lastBytes) / dt
                            speedEma = if (speedEma <= 0) instant else speedEma * 0.55 + instant * 0.45
                            val eta = if (speedEma > 1) (total - downloaded) / speedEma else -1.0
                            emit(JSONObject()
                                .put("type", "progress")
                                .put("downloaded", downloaded)
                                .put("total", total)
                                .put("percent", if (total > 0) downloaded * 100.0 / total else 0.0)
                                .put("speed", speedEma)
                                .put("etaSeconds", if (eta >= 0) eta.toLong() else JSONObject.NULL))
                            if (now - lastStateSave >= 1000) {
                                persistState {
                                    it.put("downloaded", downloaded)
                                    it.put("total", total)
                                    it.put("percent", if (total > 0) downloaded * 100.0 / total else 0.0)
                                    it.put("updatedAt", now)
                                }
                                lastStateSave = now
                            }
                            lastEmit = now
                            lastBytes = downloaded
                        }
                    }
                    out.flush()
                }
            }
            if (job.cancelled) return
            val actualSha = digest.digest().joinToString("") { "%02x".format(it) }
            if (job.expectedSize > 0 && downloaded < job.expectedSize) {
                throw java.io.EOFException("网络中断，已下载 " + downloaded + " / " + job.expectedSize + " 字节，将自动断点续传")
            }
            if (!actualSha.equals(job.expectedSha256, ignoreCase = true)) {
                job.part.delete()
                throw IOException("SHA256 校验未通过，自动重新下载")
            }
            if (job.expectedSize > 0 && downloaded != job.expectedSize) {
                throw java.io.EOFException("下载字节数不完整，将自动断点续传")
            }
            if (job.finalFile.exists()) job.finalFile.delete()
            if (!job.part.renameTo(job.finalFile)) throw IOException("无法保存安装包")
            job.shaFile.writeText(job.expectedSha256, Charsets.UTF_8)
            persistState {
                it.put("status", "complete")
                it.put("fileName", job.finalFile.name)
                it.put("downloaded", job.finalFile.length())
                it.put("total", job.expectedSize)
                it.put("percent", 100.0)
                it.put("size", job.finalFile.length())
                it.put("sha256", job.expectedSha256)
                it.put("updatedAt", System.currentTimeMillis())
            }
            emit(JSONObject()
                .put("type", "complete")
                .put("fileName", job.finalFile.name)
                .put("size", job.finalFile.length())
                .put("sha256", job.expectedSha256))
            notifyDownloadComplete(job.finalFile)
        } catch (e: Exception) {
            if (allowRetryThrow && e is IOException && !job.cancelled) throw e
            emitDownloadFailure(e)
        } finally {
            conn?.disconnect()
        }
    }

    private fun launchInstaller(file: File) {
        val uri = Uri.Builder()
            .scheme("content")
            .authority("${activity.packageName}.updatefileprovider")
            .appendPath("updates")
            .appendPath(file.name)
            .build()
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, "application/vnd.android.package-archive")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
            clipData = android.content.ClipData.newRawUri("APK", uri)
        }
        activity.startActivity(intent)
    }

    private fun resolveInsideUpdateDir(name: String?): File {
        val clean = (name ?: "").substringAfterLast('/').replace(Regex("[^A-Za-z0-9._-]"), "_")
        if (clean.isBlank() || clean.contains("..")) throw IllegalArgumentException("文件名无效")
        val f = File(updateDir, clean)
        val canonical = f.canonicalPath
        if (!canonical.startsWith(updateDir.canonicalPath + File.separator)) throw IllegalArgumentException("路径越界")
        return f
    }

    private fun verifySha256(file: File, expected: String): Boolean {
        if (!file.exists() || expected.length != 64) return false
        return try {
            val md = MessageDigest.getInstance("SHA-256")
            file.inputStream().use { input ->
                val buf = ByteArray(64 * 1024)
                while (true) {
                    val n = input.read(buf)
                    if (n < 0) break
                    md.update(buf, 0, n)
                }
            }
            md.digest().joinToString("") { "%02x".format(it) }.equals(expected, ignoreCase = true)
        } catch (_: Exception) { false }
    }

    private fun validateUpdateUrl(url: String) {
        val u = URL(url)
        val host = u.host?.lowercase().orEmpty()
        val localHttp = u.protocol == "http" && (
            host == "localhost" || host == "127.0.0.1" || host == "::1" ||
            host.startsWith("10.") || host.startsWith("192.168.") ||
            Regex("^172\\.(1[6-9]|2\\d|3[0-1])\\.").containsMatchIn(host)
        )
        if (u.protocol != "https" && !localHttp) {
            throw IllegalArgumentException("远程更新地址必须使用 HTTPS；本机/局域网 HTTP 源仅允许 localhost 或私网地址")
        }
    }

    private fun sha256(file: File): String = MessageDigest.getInstance("SHA-256")
        .digest(file.inputStream().use { it.readBytes() })
        .joinToString("") { "%02x".format(it) }

    private fun persistState(block: (JSONObject) -> Unit) {
        synchronized(stateLock) {
            block(persistedState)
            try { stateFile.writeText(persistedState.toString(), Charsets.UTF_8) } catch (_: Exception) {}
        }
    }

    private fun friendly(code: String, raw: String): String {
        return when (code) {
            "NO_SPACE" -> "手机存储空间不足，请清理空间后重试"
            "NETWORK" -> "网络连接超时或中断，已下载的部分已保留。可点「重试下载」继续，或点「浏览器下载」。"
            else -> "下载未完成，请检查网络后重试，或点「浏览器下载」下载安装包。"
        }
    }

    private fun emitDownloadFailure(e: Exception) {
        val detail = (e.message ?: "") + " " + (e.javaClass.simpleName ?: "")
        val code = when {
            e is IOException && (detail.contains("ENOSPC", true) || detail.contains("No space", true)) -> "NO_SPACE"
            else -> "NETWORK"
        }
        val msg = friendly(code, e.message ?: "")
        persistState {
            it.put("status", "error")
            it.put("error", msg)
            it.put("updatedAt", System.currentTimeMillis())
        }
        emitError(code, msg)
    }

    private fun reportRetryingState(nextTryNumber: Int) {
        persistState {
            it.put("status", "downloading")
            it.put("error", JSONObject.NULL)
            it.put("updatedAt", System.currentTimeMillis())
        }
        val note = JSONObject().put("type", "statusNote").put("message", "当前网络响应较慢，正在断点续传重试…")
        emit(note)
    }

    private fun emitError(code: String, message: String) = emitError(code, message, null)

    private fun emitError(code: String, message: String, stage: String?) {
        val o = JSONObject().put("type", "error").put("code", code).put("message", message)
        if (stage != null) o.put("stage", stage)
        emit(o)
    }
    private fun errorJson(code: String, msg: String): String =
        JSONObject().put("ok", false).put("code", code).put("msg", msg).toString()

    private fun emit(obj: JSONObject) {
        if (!obj.has("kind")) obj.put("kind", "apk")
        val js = obj.toString().replace("\\", "\\\\").replace("\"", "\\\"")
        main.post {
            webView?.evaluateJavascript("window.__v541UpdateEvent && window.__v541UpdateEvent(\"$js\");", null)
        }
    }
}
