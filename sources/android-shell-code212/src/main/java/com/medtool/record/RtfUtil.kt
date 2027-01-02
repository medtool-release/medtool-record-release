package com.medtool.record

import android.graphics.Color
import android.graphics.Typeface
import android.text.Spannable
import android.text.style.AbsoluteSizeSpan
import android.text.style.ForegroundColorSpan
import android.text.style.RelativeSizeSpan
import android.text.style.StyleSpan
import java.util.TreeSet

/**
 * 将手机编辑区的样式（加粗、字号、颜色）导出为 RTF；
 * 电脑辅助程序写入剪贴板 CF_RTF 后，粘贴进 Office Word / WPS 保留加粗、字号与颜色。
 */
object RtfUtil {
    private class State(val bold: Boolean, val sizeHalfPt: Int, val colorIdx: Int)

    fun toRtf(sp: Spannable): String {
        val colors = TreeSet<Int>()
        colors.add(Color.BLACK)
        for (c in sp.getSpans(0, sp.length, ForegroundColorSpan::class.java)) {
            colors.add(c.foregroundColor)
        }
        val colorList = colors.toList() // 对应 RTF 色表索引 1..N（0 号留空）

        val sb = StringBuilder()
        sb.append("{\\rtf1\\ansi\\deff0\\uc1\n")
        sb.append("{\\fonttbl{\\f0 Microsoft YaHei;}}\n")
        sb.append("{\\colortbl ;")
        for (col in colorList) {
            sb.append("\\red${Color.red(col)}\\green${Color.green(col)}\\blue${Color.blue(col)};")
        }
        sb.append("}\n")
        val baseSize = 21
        val blackIdx = colorList.indexOf(Color.BLACK) + 1
        sb.append("\\viewkind4\\pard\\f0\\fs$baseSize\\cf$blackIdx ")

        fun escChar(ch: Char): String = when {
            ch == '\n' -> "\\line "
            ch == '\\' -> "\\\\"
            ch == '{' -> "\\{"
            ch == '}' -> "\\}"
            ch.code in 32..126 -> ch.toString()
            else -> "\\u${ch.code.toShort()}?"
        }

        val boundaries = TreeSet<Int>()
        boundaries.add(0); boundaries.add(sp.length)
        for (s in sp.getSpans(0, sp.length, Any::class.java)) {
            if (s is StyleSpan || s is ForegroundColorSpan || s is AbsoluteSizeSpan || s is RelativeSizeSpan) {
                boundaries.add(sp.getSpanStart(s)); boundaries.add(sp.getSpanEnd(s))
            }
        }
        val bList = boundaries.filter { it in 0..sp.length }.sorted()

        var cur = State(false, baseSize, blackIdx)
        for (i in 0 until bList.size - 1) {
            val s = bList[i]; val e = bList[i + 1]
            if (s >= e) continue
            var bold = false
            var size = baseSize
            var col = blackIdx
            for (st in sp.getSpans(s, e, StyleSpan::class.java)) if ((st.style and Typeface.BOLD) != 0) bold = true
            for (cs in sp.getSpans(s, e, ForegroundColorSpan::class.java)) col = colorList.indexOf(cs.foregroundColor) + 1
            for (asx in sp.getSpans(s, e, AbsoluteSizeSpan::class.java)) {
                val dens = android.content.res.Resources.getSystem().displayMetrics.density
                size = (asx.size / dens * 2f).toInt().coerceIn(16, 72)
            }
            for (rs in sp.getSpans(s, e, RelativeSizeSpan::class.java)) {
                size = (baseSize * rs.sizeChange).toInt().coerceIn(16, 72)
            }
            if (bold != cur.bold || size != cur.sizeHalfPt || col != cur.colorIdx) {
                sb.append("\\cf$col\\fs$size${if (bold) "\\b " else "\\b0 "}")
                cur = State(bold, size, col)
            }
            for (k in s until e) sb.append(escChar(sp[k]))
        }
        sb.append("}\n")
        return sb.toString()
    }
}
