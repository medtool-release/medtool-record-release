package com.medtool.record

import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import android.webkit.WebView
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors
import java.util.zip.ZipFile

/**
 * Public medical knowledge/OCR module download and local-import state manager.
 *
 * Privacy boundary: this manager only handles public resource packages selected by the user.
 * It never reads, exports, uploads, or synchronizes medical records, patients, drafts,
 * migrations, attachments, or account data. Medical-library writes still go through the
 * existing ICD/drug importers with their own backup and validation rules.
 */
class ModuleManager(
    private val activity: Activity,
    private val webView: WebView?,
    private val updateManager: UpdateManager
) {
    companion object {
        const val MODULE_PICK_REQUEST = 54201
        const val APK_PICK_REQUEST = 54202
        private const val STATE_FILE = "module-update-state.json"
        private const val MAX_KEEP_VERSIONS = 2
        private val ID_RE = Regex("[A-Za-z0-9_-]{1,64}")
        private val VERSION_RE = Regex("[A-Za-z0-9._-]{1,48}")
        private val SHA_RE = Regex("[0-9a-fA-F]{64}")
        private val TYPES = setOf(
            "textbook", "drug_instructions", "icd10", "drg", "dip",
            "lab_templates", "ocr", "other"
        )
        private val STRATEGIES = setOf(
            "existing-jsonl-import", "manual-zip-import", "manual-file-import",
            "manual-csv-import", "cache-only", "ocr-resource",
            "ocr-resource-download", "auto-extract", "other"
        )
    }

    private val io = Executors.newSingleThreadExecutor()
    private val jobs = ConcurrentHashMap<String, ModuleJob>()
    @Volatile private var pendingPickId: String = ""
    private val stateLock = Any()
    private val moduleRoot by lazy { File(activity.filesDir, "modules").apply { mkdirs() } }
    private val stagingDir by lazy { File(moduleRoot, ".staging").apply { mkdirs() } }
    private val stateFile by lazy { File(activity.filesDir, STATE_FILE) }
    private val state = JSONObject()

    private data class ModuleJob(
        val id: String,
        val url: String,
        val sha256: String,
        val size: Long,
        val version: String,
        val versionCode: Int,
        val title: String,
        val type: String,
        val strategy: String,
        val part: File,
        val finalFile: File,
        @Volatile var cancelled: Boolean = false
    )

    init {
        loadState()
    }

    fun statusJson(): String = synchronized(stateLock) {
        val result = JSONObject()
        result.put("ok", true)
        result.put("supported", true)
        result.put("moduleRoot", "modules")
        result.put("modules", state.optJSONObject("modules") ?: JSONObject())
        result.put("updatedAt", state.optString("updatedAt", ""))
        return result.toString()
    }

    fun startDownload(paramsJson: String): String {
        return try {
            val p = JSONObject(paramsJson)
            val id = requireId(p.optString("id"))
            val type = requireType(p.optString("type"))
            val version = requireVersion(p.optString("version"))
            val versionCode = p.optInt("versionCode", 0)
            val title = p.optString("title", id)
            val strategy = normalizeStrategy(p.optString("installStrategy", "manual-zip-import"))
            val url = p.optString("url", "").trim()
            val sha = p.optString("sha256", "").trim().lowercase()
            val size = p.optLong("size", 0L)
            validateUpdateUrl(url)
            requireSha(sha)
            if (size <= 0) throw IllegalArgumentException("模块大小无效")
            if (jobs[id] != null) throw IllegalStateException("该模块正在下载")

            val idDir = File(moduleRoot, id).apply { mkdirs() }
            val versionDir = File(idDir, version).apply { mkdirs() }
            val fileName = "$id-$version.zip"
            val finalFile = File(versionDir, fileName)
            val part = File(versionDir, "$fileName.part")
            if (finalFile.exists() && verifySha256(finalFile, sha)) {
                val rel = relativePath(finalFile)
                updateModuleState(id) { m ->
                    m.put("title", title)
                    m.put("type", type)
                    m.put("version", version)
                    m.put("versionCode", versionCode)
                    m.put("status", "ready_manual_import")
                    m.put("progress", 100.0)
                    m.put("downloadedFile", rel)
                    m.put("size", finalFile.length())
                    m.put("sha256", sha)
                    m.put("error", JSONObject.NULL)
                    m.put("updatedAt", now())
                    m.put("manualImportRequired", true)
                }
                emitModule(id, "complete", JSONObject()
                    .put("version", version)
                    .put("fileName", finalFile.name)
                    .put("relativePath", rel)
                    .put("size", finalFile.length())
                    .put("sha256", sha)
                    .put("manualImportRequired", true)
                    .put("message", "模块已下载并校验；写入公共医学库仍需在现有导入页确认。"))
                return okJson("existing", finalFile.name)
            }

            val job = ModuleJob(
                id = id, url = url, sha256 = sha, size = size, version = version,
                versionCode = versionCode, title = title, type = type, strategy = strategy,
                part = part, finalFile = finalFile
            )
            jobs[id] = job
            updateModuleState(id) { m ->
                m.put("title", title)
                m.put("type", type)
                m.put("version", version)
                m.put("versionCode", versionCode)
                m.put("installStrategy", strategy)
                m.put("sourceUrl", url)
                m.put("expectedSize", size)
                m.put("expectedSha256", sha)
                m.put("status", "downloading")
                m.put("progress", 0.0)
                m.put("downloadedBytes", 0L)
                m.put("error", JSONObject.NULL)
                m.put("updatedAt", now())
            }
            io.execute { download(job) }
            okJson("downloading", job.finalFile.name)
        } catch (e: Exception) {
            val id = try { JSONObject(paramsJson).optString("id", "unknown") } catch (_: Exception) { "unknown" }
            emitError(id, "START_FAILED", e.message ?: "无法启动模块下载")
            errorJson("START_FAILED", e.message ?: "无法启动模块下载")
        }
    }

    fun cancelDownload(id: String): String {
        val job = jobs[id] ?: return errorJson("NOT_RUNNING", "当前没有正在下载的模块")
        job.cancelled = true
        updateModuleState(id) { m ->
            m.put("status", "cancelled")
            m.put("error", "用户取消下载")
            m.put("updatedAt", now())
        }
        emitModule(id, "cancelled", JSONObject().put("message", "已取消下载"))
        return okJson("cancelled", "")
    }

    fun pickModuleFile(id: String): String {
        val safeId = try { requireId(id) } catch (e: Exception) {
            return errorJson("INVALID_ID", e.message ?: "模块 ID 无效")
        }
        return try {
            pendingPickId = safeId
            activity.runOnUiThread {
                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "*/*"
                    putExtra(
                        Intent.EXTRA_MIME_TYPES,
                        arrayOf("application/zip", "application/octet-stream", "application/json", "*/*")
                    )
                }
                activity.startActivityForResult(intent, MODULE_PICK_REQUEST)
            }
            JSONObject().put("ok", true).put("code", "PICKER_OPENED").put("id", safeId).toString()
        } catch (e: Exception) {
            errorJson("PICKER_FAILED", e.message ?: "无法打开文件选择器")
        }
    }

    fun pickApkFile(): String {
        return try {
            activity.runOnUiThread {
                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "application/vnd.android.package-archive"
                    putExtra(
                        Intent.EXTRA_MIME_TYPES,
                        arrayOf("application/vnd.android.package-archive", "application/octet-stream", "*/*")
                    )
                }
                activity.startActivityForResult(intent, APK_PICK_REQUEST)
            }
            JSONObject().put("ok", true).put("code", "APK_PICKER_OPENED").toString()
        } catch (e: Exception) {
            errorJson("PICKER_FAILED", e.message ?: "无法打开 APK 文件选择器")
        }
    }

    fun commitPickedModule(paramsJson: String): String {
        return try {
            val p = JSONObject(paramsJson)
            val id = requireId(p.optString("id"))
            val stageKey = requireSafeFileName(p.optString("stageKey"))
            val version = requireVersion(p.optString("version").ifBlank { "local-${System.currentTimeMillis()}" })
            val expectedSha = p.optString("sha256", "").trim().lowercase()
            val expectedSize = p.optLong("size", 0L)
            val sourceName = p.optString("sourceName", stageKey)
            val type = normalizeType(p.optString("type", "other"))
            val strategy = normalizeStrategy(p.optString("installStrategy", "manual-zip-import"))

            val staged = File(stagingDir, stageKey)
            if (!staged.isFile) throw IllegalArgumentException("暂存文件不存在，请重新选择")
            if (expectedSha.isNotBlank() && !verifySha256(staged, expectedSha)) {
                staged.delete()
                throw IllegalArgumentException("本地文件 SHA256 校验失败")
            }
            if (expectedSize > 0 && staged.length() != expectedSize) {
                staged.delete()
                throw IllegalArgumentException("本地文件大小不一致")
            }

            val idDir = File(moduleRoot, id).apply { mkdirs() }
            val versionDir = File(idDir, version).apply { mkdirs() }
            val finalFile = File(versionDir, "$id-$version.zip")
            if (finalFile.exists()) finalFile.delete()
            if (!staged.renameTo(finalFile)) throw IllegalArgumentException("保存模块失败")
            cleanupOldVersions(id)

            val meta = readModuleJson(finalFile)
            val rel = relativePath(finalFile)
            updateModuleState(id) { m ->
                m.put("title", p.optString("title", sourceName))
                m.put("type", type)
                m.put("version", version)
                m.put("versionCode", p.optInt("versionCode", 0))
                m.put("installStrategy", strategy)
                m.put("status", "ready_manual_import")
                m.put("localImported", true)
                m.put("downloadedFile", rel)
                m.put("sourceName", sourceName)
                m.put("size", finalFile.length())
                m.put("sha256", expectedSha.ifBlank { sha256(finalFile) })
                m.put("moduleManifest", meta ?: JSONObject.NULL)
                m.put("error", JSONObject.NULL)
                m.put("updatedAt", now())
                m.put("manualImportRequired", true)
            }
            emitModule(id, "local_saved", JSONObject()
                .put("version", version)
                .put("relativePath", rel)
                .put("size", finalFile.length())
                .put("sha256", sha256(finalFile))
                .put("moduleManifest", meta ?: JSONObject.NULL)
                .put("manualImportRequired", true)
                .put("message", "本地 ZIP 已校验保存；尚未写入公共医学库，请在对应导入页确认导入。"))
            okJson("saved", finalFile.name)
        } catch (e: Exception) {
            errorJson("COMMIT_FAILED", e.message ?: "保存本地模块失败")
        }
    }

    fun discardPicked(stageKey: String): String {
        return try {
            val name = requireSafeFileName(stageKey)
            File(stagingDir, name).delete()
            okJson("discarded", name)
        } catch (e: Exception) {
            errorJson("INVALID_FILE", e.message ?: "文件名无效")
        }
    }

    fun copyToDownloads(paramsJson: String): String {
        return try {
            val p = JSONObject(paramsJson)
            val id = requireId(p.optString("id"))
            val version = p.optString("version").ifBlank { null }
            val file = currentModuleFile(id, version)
                ?: throw IllegalArgumentException("模块文件不存在，请先下载或导入")
            val mime = "application/zip"
            val safeName = file.name.replace(Regex("[^A-Za-z0-9._\\-\\u4e00-\\u9fa5]"), "_")
            var outUri: Uri? = null
            var publicPath = ""
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                    put(MediaStore.Downloads.MIME_TYPE, mime)
                    put(MediaStore.Downloads.IS_PENDING, 1)
                }
                val uri = activity.contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    ?: throw IllegalArgumentException("无法创建下载目录文件")
                activity.contentResolver.openOutputStream(uri)?.use { out ->
                    file.inputStream().use { it.copyTo(out) }
                } ?: throw IllegalArgumentException("无法写入下载目录")
                values.put(MediaStore.Downloads.IS_PENDING, 0)
                activity.contentResolver.update(uri, values, null, null)
                outUri = uri
            } else {
                @Suppress("DEPRECATION")
                val dir = android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_DOWNLOADS)
                val targetDir = File(dir, "MedtoolModules").apply { mkdirs() }
                val target = File(targetDir, safeName)
                file.inputStream().use { input -> FileOutputStream(target).use { input.copyTo(it) } }
                publicPath = target.absolutePath
                outUri = Uri.fromFile(target)
            }
            JSONObject()
                .put("ok", true)
                .put("fileName", safeName)
                .put("uri", outUri?.toString() ?: "")
                .put("path", publicPath)
                .put("message", "已复制到下载目录/MedtoolModules；请在对应医学库导入页选择该 ZIP。")
                .toString()
        } catch (e: Exception) {
            errorJson("COPY_FAILED", e.message ?: "复制到下载目录失败")
        }
    }

    fun moduleFileUri(paramsJson: String): String {
        return try {
            val p = JSONObject(paramsJson)
            val file = currentModuleFile(p.optString("id"), p.optString("version").ifBlank { null })
                ?: throw IllegalArgumentException("模块文件不存在")
            Uri.Builder()
                .scheme("content")
                .authority("${activity.packageName}.updatefileprovider")
                .appendPath("modules")
                .appendPath(file.relativeTo(moduleRoot).path)
                .build()
                .toString()
        } catch (e: Exception) {
            ""
        }
    }

    fun reportImportResult(paramsJson: String): String {
        return try {
            val p = JSONObject(paramsJson)
            val id = requireId(p.optString("id"))
            val ok = p.optBoolean("success", p.optBoolean("ok", false))
            val message = p.optString("message", if (ok) "导入完成" else "导入失败")
            val version = p.optString("version", "")
            updateModuleState(id) { m ->
                m.put("lastImportAt", now())
                m.put("lastImportOk", ok)
                m.put("lastImportMessage", message)
                if (ok) {
                    m.put("importedVersion", version.ifBlank { m.optString("version") })
                    m.put("status", "imported_manual")
                } else {
                    m.put("status", "manual_import_failed")
                    m.put("error", message)
                }
            }
            okJson("reported", "")
        } catch (e: Exception) {
            errorJson("REPORT_FAILED", e.message ?: "导入状态保存失败")
        }
    }

    fun rollbackModule(paramsJson: String): String {
        return try {
            val p = JSONObject(paramsJson)
            val id = requireId(p.optString("id"))
            val idDir = File(moduleRoot, id)
            val versions = idDir.listFiles { f -> f.isDirectory }
                ?.sortedByDescending { it.lastModified() }
                ?: emptyList()
            if (versions.size < 2) throw IllegalStateException("没有可回滚的旧版本缓存")
            val previousDir = versions[1]
            val file = previousDir.listFiles { f -> f.isFile && f.name.endsWith(".zip", ignoreCase = true) }
                ?.maxByOrNull { it.lastModified() }
                ?: throw IllegalStateException("旧版本目录中没有 ZIP 文件")
            val rel = relativePath(file)
            updateModuleState(id) { m ->
                m.put("version", previousDir.name)
                m.put("downloadedFile", rel)
                m.put("size", file.length())
                m.put("sha256", sha256(file))
                m.put("status", "ready_manual_import")
                m.put("manualImportRequired", true)
                m.put("rolledBackAt", now())
                m.put("error", JSONObject.NULL)
                m.put("updatedAt", now())
            }
            emitModule(id, "complete", JSONObject()
                .put("version", previousDir.name)
                .put("relativePath", rel)
                .put("size", file.length())
                .put("sha256", sha256(file))
                .put("manualImportRequired", true)
                .put("message", "已切换到上一缓存版本；这不会回滚已经写入公共医学库的数据，仍需按原导入流程处理。"))
            okJson("rolled_back", file.name)
        } catch (e: Exception) {
            errorJson("ROLLBACK_FAILED", e.message ?: "回滚缓存版本失败")
        }
    }

    fun handleActivityResult(requestCode: Int, resultCode: Int, data: Intent?): Boolean {
        if (resultCode != Activity.RESULT_OK) return false
        return when (requestCode) {
            MODULE_PICK_REQUEST -> {
                val uri = data?.data ?: return true
                io.execute { copyPickedModule(uri) }
                true
            }
            APK_PICK_REQUEST -> {
                val uri = data?.data ?: return true
                updateManager.importApkFromUri(uri.toString())
                true
            }
            else -> false
        }
    }

    private fun copyPickedModule(uri: Uri) {
        try {
            val resolver = activity.contentResolver
            val display = resolver.query(uri, arrayOf(MediaStore.MediaColumns.DISPLAY_NAME), null, null, null)
                ?.use { c -> if (c.moveToFirst()) c.getString(0) else null }
                ?: "module-${System.currentTimeMillis()}.zip"
            val safeName = sanitizeFileName(display)
            val stage = File(stagingDir, "stage-${System.currentTimeMillis()}-$safeName")
            resolver.openInputStream(uri)?.use { input ->
                FileOutputStream(stage).use { out -> input.copyTo(out) }
            } ?: throw IllegalArgumentException("无法读取所选文件")
            val sha = sha256(stage)
            val meta = readModuleJson(stage)
            val requestedId = meta?.optString("id")?.takeIf { it.isValidId() }
                ?: pendingPickId.takeIf { it.isValidId() }
                ?: "pending"
            emitModule(requestedId, "file_picked", JSONObject()
                .put("id", requestedId)
                .put("pickerId", pendingPickId)
                .put("stageKey", stage.name)
                .put("sourceName", display)
                .put("fileName", stage.name)
                .put("size", stage.length())
                .put("sha256", sha)
                .put("moduleManifest", meta ?: JSONObject.NULL)
                .put("message", "已读取本地文件；写入公共医学库前需要你确认版本、大小和 SHA256。"))
        } catch (e: Exception) {
            emitModule("pending", "pick_failed", JSONObject()
                .put("message", e.message ?: "读取本地模块失败")
                .put("code", "PICK_READ_FAILED"))
        }
    }

    private fun download(job: ModuleJob) {
        var conn: HttpURLConnection? = null
        try {
            if (!isNetworkAvailable()) throw IOException("NETWORK_UNAVAILABLE")
            val usable = activity.filesDir.usableSpace
            if (job.size > 0 && usable < job.size + 50L * 1024 * 1024) {
                throw IOException("NO_SPACE")
            }
            conn = (URL(job.url).openConnection() as HttpURLConnection).apply {
                connectTimeout = 15000
                readTimeout = 30000
                instanceFollowRedirects = true
                requestMethod = "GET"
                setRequestProperty("User-Agent", "MedtoolRecord-ModuleUpdater/5.41")
            }
            val code = conn.responseCode
            if (code !in 200..299) throw IOException("HTTP $code")
            val total = conn.contentLengthLong.takeIf { it > 0 } ?: job.size
            if (job.size > 0 && total > 0 && total != job.size) {
                throw IOException("SIZE_MISMATCH")
            }
            val digest = MessageDigest.getInstance("SHA-256")
            var downloaded = 0L
            var lastEmit = 0L
            var lastSave = 0L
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
                        val nowMs = System.currentTimeMillis()
                        if (nowMs - lastEmit >= 350) {
                            val percent = if (total > 0) downloaded * 100.0 / total else 0.0
                            emitModule(job.id, "progress", JSONObject()
                                .put("downloaded", downloaded)
                                .put("total", total)
                                .put("percent", percent))
                            if (nowMs - lastSave >= 1000) {
                                updateModuleState(job.id) { m ->
                                    m.put("downloadedBytes", downloaded)
                                    m.put("progress", percent)
                                }
                                lastSave = nowMs
                            }
                            lastEmit = nowMs
                        }
                    }
                    out.flush()
                }
            }
            if (job.cancelled) return
            val actualSha = digest.digest().joinToString("") { "%02x".format(it) }
            if (!actualSha.equals(job.sha256, ignoreCase = true)) {
                job.part.delete()
                throw IOException("HASH_MISMATCH")
            }
            if (job.size > 0 && downloaded != job.size) {
                job.part.delete()
                throw IOException("SIZE_MISMATCH")
            }
            if (job.finalFile.exists()) job.finalFile.delete()
            if (!job.part.renameTo(job.finalFile)) throw IOException("SAVE_FAILED")
            cleanupOldVersions(job.id)
            val rel = relativePath(job.finalFile)
            updateModuleState(job.id) { m ->
                m.put("status", "ready_manual_import")
                m.put("progress", 100.0)
                m.put("downloadedBytes", job.finalFile.length())
                m.put("downloadedFile", rel)
                m.put("sha256", job.sha256)
                m.put("size", job.finalFile.length())
                m.put("version", job.version)
                m.put("versionCode", job.versionCode)
                m.put("installStrategy", job.strategy)
                m.put("manualImportRequired", true)
                m.put("error", JSONObject.NULL)
                m.put("updatedAt", now())
            }
            emitModule(job.id, "complete", JSONObject()
                .put("version", job.version)
                .put("fileName", job.finalFile.name)
                .put("relativePath", rel)
                .put("size", job.finalFile.length())
                .put("sha256", job.sha256)
                .put("manualImportRequired", true)
                .put("message", "模块已下载并通过 SHA256/大小校验；未自动写入医学库。"))
        } catch (e: Exception) {
            if (!job.cancelled) job.part.delete()
            val msg = friendly(e)
            val code = when {
                job.cancelled -> "CANCELLED"
                e.message?.contains("NO_SPACE") == true -> "NO_SPACE"
                e.message?.contains("HASH_MISMATCH") == true -> "HASH_MISMATCH"
                e.message?.contains("SIZE_MISMATCH") == true -> "SIZE_MISMATCH"
                e.message?.contains("NETWORK") == true -> "NETWORK"
                else -> "MODULE_DOWNLOAD_FAILED"
            }
            updateModuleState(job.id) { m ->
                m.put("status", if (code == "CANCELLED") "cancelled" else "error")
                m.put("error", msg)
                m.put("updatedAt", now())
            }
            emitError(job.id, code, msg)
        } finally {
            conn?.disconnect()
            jobs.remove(job.id)
        }
    }

    private fun cleanupOldVersions(id: String) {
        try {
            val dir = File(moduleRoot, id)
            val dirs = dir.listFiles { f -> f.isDirectory }
                ?.sortedByDescending { it.lastModified() }
                ?: return
            dirs.drop(MAX_KEEP_VERSIONS - 1).forEach { it.deleteRecursively() }
        } catch (_: Exception) {}
    }

    private fun currentModuleFile(id: String, version: String?): File? {
        val safeId = requireId(id)
        val idDir = File(moduleRoot, safeId)
        val stateFileRel = synchronized(stateLock) {
            state.optJSONObject("modules")?.optJSONObject(safeId)?.optString("downloadedFile", "")
        }
        if (!version.isNullOrBlank()) {
            val f = File(idDir, "$version/$safeId-$version.zip")
            if (f.isFile) return f
        }
        if (!stateFileRel.isNullOrBlank()) {
            val f = File(moduleRoot, stateFileRel)
            if (f.isFile && f.canonicalPath.startsWith(moduleRoot.canonicalPath + File.separator)) return f
        }
        val versionZip = idDir.listFiles { f -> f.isDirectory }
            ?.sortedByDescending { it.lastModified() }
            ?.firstNotNullOfOrNull { dir ->
                dir.listFiles { f -> f.isFile && f.name.endsWith(".zip", ignoreCase = true) }
                    ?.maxByOrNull { it.lastModified() }
            }
        return versionZip ?: idDir.listFiles { f -> f.isFile && f.name.endsWith(".zip", ignoreCase = true) }
            ?.maxByOrNull { it.lastModified() }
    }

    private fun readModuleJson(zip: File): JSONObject? {
        if (!zip.name.endsWith(".zip", ignoreCase = true) || !zip.isFile) return null
        return try {
            ZipFile(zip).use { zf ->
                val entry = zf.getEntry("module.json") ?: return null
                if (entry.size > 2 * 1024 * 1024) return null
                zf.getInputStream(entry).use { input ->
                    JSONObject(input.readBytes().toString(Charsets.UTF_8))
                }
            }
        } catch (_: Exception) { null }
    }

    private fun updateModuleState(id: String, block: (JSONObject) -> Unit) {
        synchronized(stateLock) {
            val modules = state.optJSONObject("modules") ?: JSONObject().also { state.put("modules", it) }
            val m = modules.optJSONObject(id) ?: JSONObject().also { modules.put(id, it) }
            block(m)
            state.put("updatedAt", now())
            saveStateLocked()
        }
    }

    private fun saveStateLocked() {
        try { stateFile.writeText(state.toString(), Charsets.UTF_8) } catch (_: Exception) {}
    }

    private fun loadState() {
        try {
            if (stateFile.exists()) {
                val loaded = JSONObject(stateFile.readText(Charsets.UTF_8))
                loaded.keys().forEach { key -> state.put(key, loaded.get(key)) }
            }
        } catch (_: Exception) {}
        if (!state.has("modules")) state.put("modules", JSONObject())
    }

    private fun emitModule(id: String, event: String, payload: JSONObject) {
        val obj = JSONObject()
        obj.put("kind", "module")
        obj.put("id", id)
        obj.put("event", event)
        payload.keys().forEach { k -> obj.put(k, payload.get(k)) }
        val js = obj.toString()
        activity.runOnUiThread {
            webView?.evaluateJavascript("window.__v541UpdateEvent && window.__v541UpdateEvent(${JSONObject.quote(js)});", null)
        }
    }

    private fun emitError(id: String, code: String, message: String) {
        emitModule(id, "error", JSONObject().put("code", code).put("message", message))
    }

    private fun isNetworkAvailable(): Boolean {
        return try {
            val cm = activity.getSystemService(android.content.Context.CONNECTIVITY_SERVICE)
                as? android.net.ConnectivityManager ?: return true
            @Suppress("DEPRECATION")
            val info = cm.activeNetworkInfo
            info?.isConnectedOrConnecting ?: true
        } catch (_: Exception) {
            true
        }
    }

    private fun friendly(e: Exception): String = when {
        e.message?.contains("NO_SPACE") == true -> "存储空间不足，请清理空间后重试。"
        e.message?.contains("NETWORK") == true -> "网络不可用或更新源不可达，请检查网络后重试。"
        e.message?.contains("HASH_MISMATCH") == true -> "模块 SHA256 校验失败，已删除损坏文件。"
        e.message?.contains("SIZE_MISMATCH") == true -> "模块大小不完整或与清单不一致，已停止导入。"
        else -> e.message ?: "模块下载失败"
    }

    private fun relativePath(f: File): String = f.relativeTo(moduleRoot).path
    private fun sha256(f: File): String = digest(f)
    private fun digest(f: File): String = MessageDigest.getInstance("SHA-256").digest(f.inputStream().use { it.readBytes() })
        .joinToString("") { "%02x".format(it) }
    private fun verifySha256(file: File, expected: String): Boolean {
        if (!file.isFile || expected.length != 64) return false
        return try { digest(file).equals(expected, ignoreCase = true) } catch (_: Exception) { false }
    }

    private fun sanitizeFileName(name: String): String {
        val base = name.substringAfterLast('/').substringAfterLast('\\')
        val cleaned = base.replace(Regex("[^A-Za-z0-9._\\-\\u4e00-\\u9fa5]"), "_").trim().take(120)
        return cleaned.ifBlank { "module-${System.currentTimeMillis()}.zip" }
    }

    private fun requireSafeFileName(value: String): String {
        val name = value.substringAfterLast('/').substringAfterLast('\\')
        if (name.isBlank() || name.contains("..") || !Regex("[A-Za-z0-9._\\-\\u4e00-\\u9fa5]{1,160}").matches(name)) {
            throw IllegalArgumentException("文件名无效")
        }
        return name
    }

    private fun requireId(value: String): String {
        if (!value.isValidId()) throw IllegalArgumentException("模块 ID 无效")
        return value
    }
    private fun String.isValidId() = ID_RE.matches(this)

    private fun requireVersion(value: String): String {
        if (!VERSION_RE.matches(value)) throw IllegalArgumentException("模块版本无效")
        return value
    }
    private fun requireSha(value: String) {
        if (!SHA_RE.matches(value)) throw IllegalArgumentException("SHA256 格式无效")
    }
    private fun requireType(value: String): String = normalizeType(value)
    private fun normalizeType(value: String): String =
        if (value in TYPES) value else "other"
    private fun normalizeStrategy(value: String): String =
        if (value in STRATEGIES) value else "manual-zip-import"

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

    private fun now(): String = System.currentTimeMillis().toString()
    private fun okJson(code: String, file: String): String =
        JSONObject().put("ok", true).put("code", code).put("fileName", file).toString()
    private fun errorJson(code: String, msg: String): String =
        JSONObject().put("ok", false).put("code", code).put("msg", msg).toString()
}
