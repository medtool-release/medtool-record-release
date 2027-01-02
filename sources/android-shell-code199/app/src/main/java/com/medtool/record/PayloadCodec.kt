package com.medtool.record

import java.io.ByteArrayOutputStream

object PayloadCodec {
    /** 打包纯文本 + RTF：'T''1' + 2字节小端纯文本长度 + 纯文本UTF8 + RTF字节 */
    fun packPlainAndRtf(plain: String, rtf: String): ByteArray {
        val p = plain.toByteArray(Charsets.UTF_8)
        val r = rtf.toByteArray(Charsets.UTF_8)
        val bos = ByteArrayOutputStream()
        bos.write('T'.code); bos.write('1'.code)
        bos.write(p.size and 0xFF); bos.write((p.size shr 8) and 0xFF)
        bos.write(p); bos.write(r)
        return bos.toByteArray()
    }
}
