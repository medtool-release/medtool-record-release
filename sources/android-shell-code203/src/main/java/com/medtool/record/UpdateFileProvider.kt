package com.medtool.record

import android.content.ContentProvider
import android.content.ContentValues
import android.database.Cursor
import android.database.MatrixCursor
import android.os.ParcelFileDescriptor
import android.provider.OpenableColumns
import java.io.File

/**
 * Minimal private FileProvider for downloaded APKs and verified public modules.
 * Only files under filesDir/updates and filesDir/modules are exposed; no broad file tree.
 */
class UpdateFileProvider : ContentProvider() {
    private fun rootDir(segment: String): File? {
        val ctx = context ?: return null
        return when (segment) {
            "updates" -> File(ctx.filesDir, "updates")
            "modules" -> File(ctx.filesDir, "modules")
            "module-staging" -> File(ctx.filesDir, "modules/.staging")
            else -> null
        }?.apply { mkdirs() }
    }

    private fun resolve(uri: android.net.Uri): File? {
        val segments = uri.pathSegments
        if (segments.size < 2) return null
        val root = rootDir(segments[0]) ?: return null
        val relative = segments.drop(1).joinToString("/")
        if (relative.isBlank() || relative.contains("..")) return null
        val file = File(root, relative)
        val canonical = file.canonicalPath
        val rootPath = root.canonicalPath
        if (canonical != rootPath && !canonical.startsWith(rootPath + File.separator)) return null
        return file
    }

    override fun onCreate(): Boolean = true

    override fun openFile(uri: android.net.Uri, mode: String): ParcelFileDescriptor? {
        val file = resolve(uri) ?: return null
        if (!file.exists() || !file.isFile) return null
        val parsedMode = when (mode) {
            "r", "rw", "rwt" -> ParcelFileDescriptor.parseMode(mode)
            else -> ParcelFileDescriptor.MODE_READ_ONLY
        }
        return ParcelFileDescriptor.open(file, parsedMode)
    }

    override fun query(
        uri: android.net.Uri,
        projection: Array<String>?,
        selection: String?,
        selectionArgs: Array<String>?,
        sortOrder: String?
    ): Cursor? {
        val file = resolve(uri) ?: return null
        val cols = arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE)
        val cursor = MatrixCursor(cols)
        cursor.addRow(arrayOf(file.name, file.length()))
        return cursor
    }

    override fun getType(uri: android.net.Uri): String? {
        val file = resolve(uri) ?: return null
        return when {
            file.name.endsWith(".apk", ignoreCase = true) -> "application/vnd.android.package-archive"
            file.name.endsWith(".zip", ignoreCase = true) -> "application/zip"
            file.name.endsWith(".json", ignoreCase = true) -> "application/json"
            else -> context?.contentResolver?.getType(uri)
        }
    }

    override fun insert(uri: android.net.Uri, values: ContentValues?): android.net.Uri? = null
    override fun delete(uri: android.net.Uri, selection: String?, selectionArgs: Array<String>?): Int = 0
    override fun update(uri: android.net.Uri, values: ContentValues?, selection: String?, selectionArgs: Array<String>?): Int = 0
}
