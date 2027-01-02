package com.medtool.record

import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class NoteItem(val id: Long, val title: String, val body: String, val time: String)

object HistoryStore {
    private fun file(context: android.content.Context): File = File(context.filesDir, "notes.json")

    fun list(context: android.content.Context): MutableList<NoteItem> {
        val f = file(context)
        if (!f.exists()) return mutableListOf()
        return try {
            val arr = JSONArray(f.readText())
            val out = mutableListOf<NoteItem>()
            for (i in 0 until arr.length()) {
                val o = arr.getJSONObject(i)
                out.add(NoteItem(o.getLong("id"), o.getString("title"), o.getString("body"), o.getString("time")))
            }
            out
        } catch (_: Exception) { mutableListOf() }
    }

    fun save(context: android.content.Context, title: String, body: String) {
        if (body.isBlank()) return
        val items = list(context)
        val now = SimpleDateFormat("MM-dd HH:mm", Locale.getDefault()).format(Date())
        items.add(0, NoteItem(System.currentTimeMillis(), title, body, now))
        while (items.size > 50) items.removeAt(items.size - 1)
        persist(context, items)
    }

    fun delete(context: android.content.Context, id: Long) {
        val items = list(context)
        items.removeAll { it.id == id }
        persist(context, items)
    }

    private fun persist(context: android.content.Context, items: List<NoteItem>) {
        val arr = JSONArray()
        for (it in items) {
            arr.put(JSONObject().put("id", it.id).put("title", it.title).put("body", it.body).put("time", it.time))
        }
        try { file(context).writeText(arr.toString()) } catch (_: Exception) {}
    }
}
