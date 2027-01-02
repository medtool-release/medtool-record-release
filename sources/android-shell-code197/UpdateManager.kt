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
            if (finalFile.exists() && verifySha256(finalFile, sha)) {
                persistState {
                    it.put("status", "complete")
                    it.put("fileName", finalFile.name)
                    it.put("size", finalFile.length())
                    it.put("sha256", sha)
                    it.put("updatedAt", System.currentTimeMillis())
                }
                emit(JSONObject().put("type", "complete").put("fileName", finalFile.name).put("size", finalFile.length()))
                return JSONObject().put("ok", true).put("downloadId", "existing-${finalFile.name}").toString()
            }
            persistState {
                it.put("status", "downloading")
                it.put("url", url)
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
                part = part, finalFile = finalFile, shaFile = shaFile
            )
            currentDownload = job
            io.execute { download(job) }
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
        return try {
            val file = resolveInsideUpdateDir(fileName)
            val shaFile = File(updateDir, file.name + ".sha256")
            val expected = if (shaFile.exists()) shaFile.readText(Charsets.UTF_8).trim().lowercase() else ""
            if (!file.exists() || file.length() <= 0) {
                return errorJson("FILE_MISSING", "安装包不存在或已被删除")
            }
            if (expected.isBlank() || !verifySha256(file, expected)) {
                file.delete()
                shaFile.delete()
                return errorJson("HASH_MISMATCH", "安装包 SHA256 校验失败，已删除损坏文件")
            }
            verifyInstallCandidate(file)?.let { block ->
                return errorJson(block.first, block.second)
            }
            if (!activity.packageManager.canRequestPackageInstalls()) {
                pendingInstallFile = file
                emit(JSONObject().put("type", "needPermission").put("fileName", file.name))
                openUnknownSources()
                return JSONObject().put("ok", false).put("code", "NEED_PERMISSION").put("msg", "需要允许安装未知应用").toString()
            }
            pendingInstallFile = null
            launchInstaller(file)
            JSONObject().put("ok", true).put("code", "INSTALL_INTENT").toString()
        } catch (e: Exception) {
            errorJson("INSTALL_FAILED", e.message ?: "无法调起系统安装器")
        }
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
            launchInstaller(f)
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

    private fun download(job: DownloadJob) {
        var conn: HttpURLConnection? = null
        try {
            val url = URL(job.url)
            conn = (url.openConnection() as HttpURLConnection).apply {
                connectTimeout = 15000
                readTimeout = 30000
                instanceFollowRedirects = true
                requestMethod = "GET"
                setRequestProperty("User-Agent", "MedtoolRecord-Updater/5.41")
            }
            val code = conn.responseCode
            if (code !in 200..299) throw IOException("HTTP $code")
            val total = conn.contentLengthLong.takeIf { it > 0 } ?: job.expectedSize
            if (job.expectedSize > 0 && total > 0 && total != job.expectedSize) {
                throw IOException("安装包大小与清单不一致")
            }
            val digest = MessageDigest.getInstance("SHA-256")
            var downloaded = 0L
            var lastEmit = 0L
            var lastStateSave = 0L
            var lastBytes = 0L
            var speedEma = 0.0
            conn.inputStream.use { input ->
                FileOutputStream(job.part).use { out ->
                    val buf = ByteArray(64 * 1024)
                    while (true) {
                        if (job.cancelled) return
                        val n = input.read(buf)
                        if (n < 0) break
                        out.write(buf, 0, n)
                        digest.update(buf, 0, n)
                        downloaded += n
                        val now = System.currentTimeMillis()
                        if (now - lastEmit >= 400) {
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
            if (!actualSha.equals(job.expectedSha256, ignoreCase = true)) {
                job.part.delete()
                emitError("HASH_MISMATCH", "SHA256 校验失败，已删除损坏文件")
                return
            }
            if (job.expectedSize > 0 && downloaded != job.expectedSize) {
                job.part.delete()
                emitError("SIZE_MISMATCH", "下载大小不完整，请重试")
                return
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
        } catch (e: Exception) {
            Log.w("UpdateManager", "download failed", e)
            val msg = e.message ?: "下载失败"
            val code = when {
                e is IOException && (msg.contains("ENOSPC", true) || msg.contains("No space", true) || msg.contains("空间不足")) -> "NO_SPACE"
                e is IOException -> "NETWORK"
                else -> "DOWNLOAD_FAILED"
            }
            persistState {
                it.put("status", if (code == "CANCELLED") "cancelled" else "error")
                it.put("error", friendly(code, msg))
                it.put("updatedAt", System.currentTimeMillis())
            }
            emitError(code, friendly(code, msg))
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

    private fun friendly(code: String, raw: String): String = when (code) {
        "NO_SPACE" -> "存储空间不足，请清理空间后重试。原始信息：$raw"
        "NETWORK" -> "网络中断或更新源不可达，请检查网络后重试。原始信息：$raw"
        else -> raw
    }

    private fun emitError(code: String, message: String) {
        emit(JSONObject().put("type", "error").put("code", code).put("message", message))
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
