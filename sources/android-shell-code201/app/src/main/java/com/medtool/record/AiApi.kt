package com.medtool.record

import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.io.OutputStream
import java.net.HttpURLConnection
import java.net.URL

/**
 * OpenAI 兼容接口客户端（默认火山方舟豆包；也可切换智谱等免费 OpenAI 兼容接口）。
 * API Key 仅保存在手机 SharedPreferences 中，不硬编码在程序内。
 */
object AiApi {
    fun chat(baseUrl: String, apiKey: String, model: String, fullPrompt: String): String {
        if (apiKey.isBlank()) throw IllegalArgumentException("尚未填写 API Key，可在【设置】页填写，或改用【分享到手机豆包App】免费方式。")
        if (baseUrl.isBlank()) throw IllegalArgumentException("请填写接口地址 Base URL")
        val parts = fullPrompt.split("\n===\n", limit = 2)
        val sys = if (parts.size == 2) parts[0] else "你是临床医师，请按《病历书写基本规范》输出规范文书草稿。"
        val user = if (parts.size == 2) parts[1] else fullPrompt

        val body = JSONObject()
        body.put("model", model.trim())
        val messages = JSONArray()
        messages.put(JSONObject().put("role", "system").put("content", sys))
        messages.put(JSONObject().put("role", "user").put("content", user))
        body.put("messages", messages)
        body.put("temperature", 0.3)

        val url = URL(baseUrl.trim())
        val conn = url.openConnection() as HttpURLConnection
        try {
            conn.requestMethod = "POST"
            conn.connectTimeout = 20000
            conn.readTimeout = 90000
            conn.doOutput = true
            conn.setRequestProperty("Content-Type", "application/json; charset=utf-8")
            conn.setRequestProperty("Authorization", "Bearer ${apiKey.trim()}")
            conn.setRequestProperty("Accept", "application/json")
            val bytes = body.toString().toByteArray(Charsets.UTF_8)
            conn.setFixedLengthStreamingMode(bytes.size)
            val os: OutputStream = conn.outputStream
            os.write(bytes)
            os.flush()
            os.close()

            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val text = stream?.let {
                BufferedReader(InputStreamReader(it, Charsets.UTF_8)).use { r -> r.readText() }
            } ?: ""
            if (code !in 200..299) {
                throw RuntimeException("接口返回错误 ($code)：$text")
            }
            val obj = JSONObject(text)
            val choices = obj.optJSONArray("choices")
            if (choices != null && choices.length() > 0) {
                val msg = choices.getJSONObject(0).optJSONObject("message")
                if (msg != null) {
                    val c = msg.opt("content")
                    if (c is String) return c
                    if (c is JSONArray) {
                        val sb = StringBuilder()
                        for (i in 0 until c.length()) {
                            val item = c.optJSONObject(i)
                            if (item != null) sb.append(item.optString("text", ""))
                        }
                        return sb.toString()
                    }
                }
                val txt = choices.getJSONObject(0).optString("text", "")
                if (txt.isNotBlank()) return txt
            }
            throw RuntimeException("接口响应无法解析：$text")
        } finally {
            conn.disconnect()
        }
    }
}
