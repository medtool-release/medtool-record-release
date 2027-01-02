package com.medtool.record

import java.io.ByteArrayOutputStream

/**
 * CH9329 协议封装（依据沁恒官方《CH9329芯片串口通信协议》）。
 * 帧格式：57 AB | ADDR | CMD | LEN | DATA... | SUM（SUM 为前面所有字节累加取低 8 位）
 */
object Ch9329 {
    const val CMD_KB = 0x02
    const val CMD_CUSTOM_HID = 0x06

    const val MOD_LCTRL = 0x01
    const val MOD_LSHIFT = 0x02
    const val MOD_LALT = 0x04
    const val MOD_LWIN = 0x08

    fun frame(cmd: Int, data: ByteArray = byteArrayOf()): ByteArray {
        val out = ByteArray(6 + data.size)
        out[0] = 0x57.toByte()
        out[1] = 0xAB.toByte()
        out[2] = 0x00
        out[3] = cmd.toByte()
        out[4] = data.size.toByte()
        System.arraycopy(data, 0, out, 5, data.size)
        var sum = 0
        for (i in 0 until out.size - 1) sum = (sum + (out[i].toInt() and 0xFF)) and 0xFF
        out[out.size - 1] = sum.toByte()
        return out
    }

    fun kbReport(mod: Int, vararg keys: Int): ByteArray {
        val d = ByteArray(8)
        d[0] = mod.toByte()
        d[1] = 0
        for (i in 0 until minOf(6, keys.size)) d[2 + i] = keys[i].toByte()
        return frame(CMD_KB, d)
    }

    // 美式键盘 ASCII -> Pair(shift是否按下, HID键码)
    private fun asciiToKey(ch: Char): Pair<Boolean, Int>? {
        if (ch in 'a'..'z') return Pair(false, ch.code - 'a'.code + 0x04)
        if (ch in 'A'..'Z') return Pair(true, ch.code - 'A'.code + 0x04)
        return when (ch) {
            '1' -> Pair(false, 0x1E); '2' -> Pair(false, 0x1F); '3' -> Pair(false, 0x20)
            '4' -> Pair(false, 0x21); '5' -> Pair(false, 0x22); '6' -> Pair(false, 0x23)
            '7' -> Pair(false, 0x24); '8' -> Pair(false, 0x25); '9' -> Pair(false, 0x26)
            '0' -> Pair(false, 0x27)
            '\n' -> Pair(false, 0x28); '\r' -> Pair(false, 0x28)
            '\b' -> Pair(false, 0x2A); '\t' -> Pair(false, 0x2B); ' ' -> Pair(false, 0x2C)
            '-' -> Pair(false, 0x2D); '=' -> Pair(false, 0x2E)
            '[' -> Pair(false, 0x2F); ']' -> Pair(false, 0x30); '\\' -> Pair(false, 0x31)
            ';' -> Pair(false, 0x33); '\'' -> Pair(false, 0x34); '`' -> Pair(false, 0x35)
            ',' -> Pair(false, 0x36); '.' -> Pair(false, 0x37); '/' -> Pair(false, 0x38)
            '!' -> Pair(true, 0x1E); '@' -> Pair(true, 0x1F); '#' -> Pair(true, 0x20)
            '$' -> Pair(true, 0x21); '%' -> Pair(true, 0x22); '^' -> Pair(true, 0x23)
            '&' -> Pair(true, 0x24); '*' -> Pair(true, 0x25); '(' -> Pair(true, 0x26)
            ')' -> Pair(true, 0x27); '_' -> Pair(true, 0x2D); '+' -> Pair(true, 0x2E)
            '{' -> Pair(true, 0x2F); '}' -> Pair(true, 0x30); '|' -> Pair(true, 0x31)
            ':' -> Pair(true, 0x33); '"' -> Pair(true, 0x34); '~' -> Pair(true, 0x35)
            '<' -> Pair(true, 0x36); '>' -> Pair(true, 0x37); '?' -> Pair(true, 0x38)
            else -> null
        }
    }

    fun isAsciiSupported(ch: Char): Boolean = ch == '\r' || asciiToKey(ch) != null

    fun countNonAscii(text: String): Int = text.count { !isAsciiSupported(it) }

    fun keySequenceFrames(ch: Char): List<ByteArray> {
        val mapped = asciiToKey(ch) ?: return emptyList()
        val mod = if (mapped.first) MOD_LSHIFT else 0
        return listOf(kbReport(mod, mapped.second), kbReport(0))
    }

    fun hotKeyFrames(mod: Int, key: Int): List<ByteArray> =
        listOf(kbReport(mod, key), kbReport(0))

    // 小键盘数字键码（NumLock 开启时）
    private fun keypadDigit(d: Char): Int = when (d) {
        '1' -> 0x59; '2' -> 0x5A; '3' -> 0x5B; '4' -> 0x5C; '5' -> 0x5D
        '6' -> 0x5E; '7' -> 0x5F; '8' -> 0x60; '9' -> 0x61; else -> 0x62
    }

    /**
     * Unicode 汉字：按住左 Alt，依次敲小键盘十进制码，松开 Alt（Windows 原生 Unicode 输入法）。
     * 适用于 Word；部分记事本版本不支持。
     */
    fun unicodeAltFrames(ch: Char): List<ByteArray> {
        val cp = ch.code
        if (cp < 32 || cp > 0xFFFF) return emptyList()
        val list = ArrayList<ByteArray>()
        list.add(kbReport(MOD_LALT))
        for (d in cp.toString()) {
            val k = keypadDigit(d)
            list.add(kbReport(MOD_LALT, k))
            list.add(kbReport(MOD_LALT))
        }
        list.add(kbReport(0))
        return list
    }

    // 自定义 HID 传输协议（手机 <-> 电脑辅助程序）
    // 负载：A5 5A | TYPE | FMT | SEQ | TOTAL | LEN | DATA...
    // TYPE=0x01 手机->电脑下发文本/富文本; 0x03 状态ACK; TYPE=0x11 电脑->手机上行文本; 0x13 上行ACK
    const val CHUNK_SIZE = 50

    fun buildCustomHidFrames(type: Int, fmt: Int, fullBytes: ByteArray): List<ByteArray> {
        val total = maxOf(1, (fullBytes.size + CHUNK_SIZE - 1) / CHUNK_SIZE)
        val frames = ArrayList<ByteArray>()
        for (s in 0 until total) {
            val start = s * CHUNK_SIZE
            val end = minOf(fullBytes.size, start + CHUNK_SIZE)
            val part = fullBytes.copyOfRange(start, end)
            val d = ByteArray(7 + part.size)
            d[0] = 0xA5.toByte()
            d[1] = 0x5A.toByte()
            d[2] = type.toByte()
            d[3] = fmt.toByte()
            d[4] = s.toByte()
            d[5] = total.toByte()
            d[6] = part.size.toByte()
            System.arraycopy(part, 0, d, 7, part.size)
            frames.add(frame(CMD_CUSTOM_HID, d))
        }
        return frames
    }

    class UplinkAssembler {
        private val parts = HashMap<Int, ByteArray>()
        private var total = -1
        private var fmt = 1

        /** 返回非 null 表示完整消息已收齐，Pair(fmt, bytes)。 */
        @Synchronized
        fun feed(serialData: ByteArray): Pair<Int, ByteArray>? {
            // 在串口数据里寻找 A5 5A 同步头（兼容 Report ID 字节偏移）
            var idx = -1
            for (i in 0 until serialData.size - 1) {
                if (serialData[i] == 0xA5.toByte() && serialData[i + 1] == 0x5A.toByte()) { idx = i; break }
            }
            if (idx < 0 || idx + 7 > serialData.size) return null
            val type = serialData[idx + 2].toInt() and 0xFF
            if (type != 0x11) return null
            fmt = serialData[idx + 3].toInt() and 0xFF
            val seq = serialData[idx + 4].toInt() and 0xFF
            val tot = serialData[idx + 5].toInt() and 0xFF
            val len = serialData[idx + 6].toInt() and 0xFF
            if (tot <= 0 || seq >= tot || idx + 7 + len > serialData.size) return null
            if (tot != total) { parts.clear(); total = tot }
            parts[seq] = serialData.copyOfRange(idx + 7, idx + 7 + len)
            if (parts.size == total) {
                val bos = ByteArrayOutputStream()
                for (k in 0 until total) bos.write(parts[k] ?: byteArrayOf())
                parts.clear(); total = -1
                return Pair(fmt, bos.toByteArray())
            }
            return null
        }
    }
}
