package com.medtool.record

import android.app.Activity
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.os.Process
import android.webkit.WebView
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

class CrashActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val stack = intent?.getStringExtra(EXTRA_STACK).orEmpty()
        val versionName = try {
            packageManager.getPackageInfo(packageName, 0).versionName ?: "unknown"
        } catch (_: Throwable) {
            "unknown"
        }
        val versionCode = try {
            val info = packageManager.getPackageInfo(packageName, 0)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) info.longVersionCode.toString()
            else @Suppress("DEPRECATION") info.versionCode.toString()
        } catch (_: Throwable) {
            "unknown"
        }
        val webViewVersion = try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                WebView.getCurrentWebViewPackage()?.let { "${it.packageName} ${it.versionName}" } ?: "未读取到"
            } else {
                "系统版本过低，未提供 WebView 包信息"
            }
        } catch (e: Throwable) {
            "无法读取：${e.message ?: e.javaClass.simpleName}"
        }

        val deviceInfo = buildString {
            append("应用版本：").append(versionName).append("（").append(versionCode).append("）\n")
            append("手机型号：").append(Build.MANUFACTURER).append(' ').append(Build.MODEL).append('\n')
            append("安卓版本：").append(Build.VERSION.RELEASE).append("（SDK ").append(Build.VERSION.SDK_INT).append("）\n")
            append("WebView：").append(webViewVersion).append('\n')
            append("时间：").append(System.currentTimeMillis()).append('\n')
        }

        val column = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(18), dp(22), dp(18), dp(22))
        }

        val title = TextView(this).apply {
            text = "应用启动遇到问题"
            textSize = 22f
            setTypeface(null, android.graphics.Typeface.BOLD)
            setTextColor(Color.rgb(153, 27, 27))
            setPadding(0, 0, 0, dp(8))
        }
        val hint = TextView(this).apply {
            text = "请截图本页发给管理员。病历、草稿和本地数据仍保存在本机；不要清除数据或卸载。"
            textSize = 14f
            setTextColor(Color.rgb(71, 85, 105))
            setLineSpacing(dp(3).toFloat(), 1f)
            setPadding(0, 0, 0, dp(14))
        }
        val infoView = TextView(this).apply {
            text = deviceInfo
            textSize = 13f
            setTextColor(Color.rgb(15, 23, 42))
            setPadding(dp(12), dp(12), dp(12), dp(12))
            setBackgroundColor(Color.rgb(248, 250, 252))
        }
        val stackView = TextView(this).apply {
            text = if (stack.isBlank()) "未捕获到详细错误。" else stack
            textSize = 11f
            typeface = android.graphics.Typeface.MONOSPACE
            setTextColor(Color.rgb(127, 29, 29))
            setPadding(dp(12), dp(12), dp(12), dp(12))
            setBackgroundColor(Color.rgb(254, 242, 242))
            setTextIsSelectable(true)
            setLineSpacing(dp(2).toFloat(), 1f)
            val lp = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
            lp.topMargin = dp(10)
            layoutParams = lp
        }

        val copyBtn = Button(this).apply {
            text = "复制错误信息"
            setAllCaps(false)
            setBackgroundColor(Color.rgb(29, 78, 216))
            setTextColor(Color.WHITE)
            setOnClickListener {
                val clip = getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
                val content = "$deviceInfo\n$stack"
                clip?.setPrimaryClip(ClipData.newPlainText("medtool-crash", content))
                text = "已复制，请粘贴发给管理员"
            }
        }
        val exitBtn = Button(this).apply {
            text = "退出"
            setAllCaps(false)
            setBackgroundColor(Color.WHITE)
            setTextColor(Color.rgb(29, 78, 216))
            setOnClickListener {
                finish()
                Process.killProcess(Process.myPid())
            }
        }
        val btnRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, dp(14), 0, 0)
            addView(copyBtn, LinearLayout.LayoutParams(0, dp(48), 1f).apply { rightMargin = dp(8) })
            addView(exitBtn, LinearLayout.LayoutParams(0, dp(48), 1f))
        }

        column.addView(title)
        column.addView(hint)
        column.addView(infoView)
        column.addView(stackView)
        column.addView(btnRow)

        val scroll = ScrollView(this).apply {
            setBackgroundColor(Color.rgb(244, 247, 252))
            addView(column)
        }
        setContentView(scroll)
    }

    private fun dp(value: Int): Int =
        (value * resources.displayMetrics.density + 0.5f).toInt()

    companion object {
        const val EXTRA_STACK = "medtool_crash_stack"
    }
}
