package com.medtool.record

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.content.BroadcastReceiver
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.MediaStore
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.SystemClock
import android.os.Looper
import android.webkit.JavascriptInterface
import android.webkit.JsResult
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebResourceError
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebViewClient
import android.os.Message
import android.text.Spannable
import android.text.SpannableStringBuilder
import android.text.style.ForegroundColorSpan
import android.text.style.StyleSpan
import android.util.Base64
import android.util.Log
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.InputMethodManager
import android.widget.*
import org.json.JSONArray
import org.json.JSONObject
import org.json.JSONTokener
import java.io.ByteArrayOutputStream
import java.io.OutputStream
import java.util.concurrent.Executors

class MainActivity : Activity() {
    private val sp get() = getSharedPreferences("cfg", Context.MODE_PRIVATE)
    private val executor = Executors.newSingleThreadExecutor()
    private var btAdapter: BluetoothAdapter? = null
    private lateinit var bt: BtManager
    private var filePathCallback: ValueCallback<Array<android.net.Uri>>? = null
    private var ocrCameraUri: android.net.Uri? = null
    private val fileChooserReqCode: Int = 62041

    // 根容器与标签
    private lateinit var rootContent: LinearLayout
    private val tabViews = ArrayList<View>()
    private val tabBtns = ArrayList<TextView>()
    private var currentTab = 0
    private var webView: WebView? = null
    private var splashView: View? = null
    private var splashHidden = false
    @Volatile private var renderGoneAutoReloaded = false
    private var webPageFinished = false
    private var slowLoadDialogShown = false
    private var renderWatchdogShown = false
    private var renderWatchdogChecks = 0
    private var renderWatchdogProbeFailures = 0
    private var watchdogUserDismissed = false
    private var watchdogHardPassed = false
    private var lastKnownBodyUsable = false
    private var lastKnownPortalUsable = false
    private var renderWatchdogDialog: AlertDialog? = null
    private var blankAutoRecovered = false
    private var blankRecoveryDialogShown = false
    private var blankRecoveryDialog: AlertDialog? = null
    private var emergencyFab: android.widget.Button? = null
    private var emergencyDialogShown = false
    private var lastPageUrl = ""
    private val nativeStartupEvents = ArrayDeque<String>()
    private val watchdogHealthLog = JSONArray()
    private val renderWatchdog = Runnable { checkRenderWatchdog() }
    private var backPressedAt = 0L
    private lateinit var updateManager: UpdateManager
    private lateinit var moduleManager: ModuleManager
    private val mainHandler = Handler(Looper.getMainLooper())
    @Volatile private var pendingBridgeJob: (() -> Unit)? = null
    private val pickMigrationRequestCode = 54101
    private var lastConnectDeviceMac: String
        get() = sp.getString("lastMac", "") ?: ""
        set(v) { sp.edit().putString("lastMac", v).apply() }

    // 顶栏状态
    private lateinit var tvBtStatus: TextView
    private val bondDevices = ArrayList<BluetoothDevice>()

    // 页面1：表单
    private lateinit var spDocType: Spinner
    private lateinit var etName: EditText
    private lateinit var etSexAge: EditText
    private lateinit var etDept: EditText
    private lateinit var etHospNo: EditText
    private lateinit var etBrief: EditText
    private lateinit var etDiagnosis: EditText
    private lateinit var etExam: EditText
    private lateinit var tvTplStatus: TextView

    // 页面2：编辑发送
    private lateinit var editor: EditText
    private lateinit var progressBar: ProgressBar
    private lateinit var tvProgress: TextView
    private lateinit var spChannel: Spinner
    private lateinit var cbAltUnicode: CheckBox
    private lateinit var spSpeed: Spinner
    private lateinit var btnPause: Button

    // 页面3：上行
    private lateinit var tvUplink: EditText

    // 页面4：设置
    private lateinit var etBaseUrl: EditText
    private lateinit var etModel: EditText
    private lateinit var etApiKey: EditText
    private lateinit var etHidGap: EditText
    private lateinit var tvCfgSaved: TextView

    private val primary = Color.rgb(30, 111, 217)
    private val bgGray = Color.rgb(243, 246, 250)
    private val textDark = Color.rgb(33, 41, 54)
    private val textSub = Color.rgb(105, 116, 130)
    private val warnRed = Color.rgb(200, 40, 40)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = Color.rgb(255, 255, 255)
        window.navigationBarColor = Color.WHITE
        @Suppress("DEPRECATION")
        var systemUi = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            systemUi = systemUi or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        }
        window.decorView.systemUiVisibility = systemUi
        val bm = try {
            getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        } catch (_: Throwable) {
            null
        }
        btAdapter = bm?.adapter
        bt = BtManager(btAdapter)

        val root = FrameLayout(this)
        root.setBackgroundColor(bgGray)

        // 顶栏
        val top = LinearLayout(this)
        top.orientation = LinearLayout.VERTICAL
        top.setBackgroundColor(primary)
        top.setPadding(dp(14), dp(10), dp(14), dp(8))

        val titleRow = LinearLayout(this)
        titleRow.orientation = LinearLayout.HORIZONTAL
        titleRow.gravity = Gravity.CENTER_VERTICAL
        val tvTitle = TextView(this)
        tvTitle.text = "病历文书助手"
        tvTitle.setTextColor(Color.WHITE)
        tvTitle.textSize = 19f
        tvTitle.setTypeface(null, Typeface.BOLD)
        titleRow.addView(tvTitle, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        val btnSettingTop = smallTopBtn("接口设置")
        btnSettingTop.setOnClickListener { switchTab(3) }
        titleRow.addView(btnSettingTop)
        top.addView(titleRow)

        val btRow = LinearLayout(this)
        btRow.orientation = LinearLayout.HORIZONTAL
        btRow.gravity = Gravity.CENTER_VERTICAL
        btRow.setPadding(0, dp(6), 0, 0)
        tvBtStatus = TextView(this)
        tvBtStatus.text = "蓝牙：未连接"
        tvBtStatus.textSize = 13f
        tvBtStatus.setTextColor(Color.rgb(225, 238, 255))
        btRow.addView(tvBtStatus, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        val btnPickBt = smallTopBtn("连接蓝牙")
        btnPickBt.setOnClickListener { onPickBluetoothClick() }
        btRow.addView(btnPickBt)
        val btnDisBt = smallTopBtn("断开")
        btnDisBt.setOnClickListener {
            bt.close()
            tvBtStatus.text = "蓝牙：未连接"
            toast("蓝牙已断开")
        }
        btRow.addView(btnDisBt)
        top.addView(btRow)
        top.visibility = View.GONE
        root.addView(top)

        // 内容区
        rootContent = LinearLayout(this)
        rootContent.orientation = LinearLayout.VERTICAL
        val contentLp = FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        root.addView(rootContent, contentLp)

        // 底部标签栏
        val tabBar = LinearLayout(this)
        tabBar.orientation = LinearLayout.HORIZONTAL
        tabBar.setBackgroundColor(Color.WHITE)
        tabBar.setPadding(0, dp(4), 0, dp(4))
        val names = arrayOf("模板生成", "编辑发送", "上行接收", "设置", "网页工作台")
        for (i in names.indices) {
            val tv = TextView(this)
            tv.text = names[i]
            tv.textSize = 14f
            tv.gravity = Gravity.CENTER
            tv.setPadding(0, dp(8), 0, dp(8))
            val idx = i
            tv.setOnClickListener { switchTab(idx) }
            tabBar.addView(tv, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
            tabBtns.add(tv)
        }
        tabBar.visibility = View.GONE
        root.addView(tabBar)
        setContentView(root)

        tabViews.add(buildTab1())
        tabViews.add(buildTab2())
        tabViews.add(buildTab3())
        tabViews.add(buildTab4())
        tabViews.add(buildTab5Web())
        switchTab(4)
        updateManager = UpdateManager(this, webView)
        moduleManager = ModuleManager(this, webView, updateManager)
        installFloatingNativeTools(root)
        showSplash(root)
        recordNativeEvent("native_create", "code=${BuildConfig.VERSION_CODE}; name=${BuildConfig.VERSION_NAME}; sdk=${Build.VERSION.SDK_INT}; model=${Build.MODEL}")
        mainHandler.postDelayed({ if (!splashHidden && !isFinishing) { hideSplash(); scheduleRenderWatchdog() } }, 8000)
        mainHandler.postDelayed({ onStartupTimeout() }, 15000)
        mainHandler.postDelayed({ checkBlankScreenRecovery(false) }, 6000)
        mainHandler.postDelayed({ checkBlankScreenRecovery(true) }, 10000)
        handleExternalIntent(intent)
    }

    override fun onResume() {
        super.onResume()
        if (::updateManager.isInitialized) updateManager.onResume()
    }

    @Deprecated("Used for the system migration-file picker on older Android versions.")
    private fun urisGrant(u: android.net.Uri) {
        try {
            try { grantUriPermission(packageName, u, Intent.FLAG_GRANT_READ_URI_PERMISSION) } catch (_: Throwable) {}
        } catch (_: Throwable) {}
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == fileChooserReqCode) {
            val cb = filePathCallback
            filePathCallback = null
            var result: Array<android.net.Uri>? = null
            try {
                if (resultCode == RESULT_OK) {
                    val uris = ArrayList<android.net.Uri>()
                    if (data != null && data.clipData != null) {
                        val cd = data.clipData!!
                        for (i in 0 until cd.itemCount) {
                            val u = cd.getItemAt(i).uri
                            if (u != null) { uris.add(u); try { contentResolver.takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION) } catch (_: Throwable) {} }
                        }
                    }
                    if (data != null && data.data != null) {
                        val u = data.data
                        if (u != null && !uris.contains(u)) uris.add(u)
                    }
                    if (uris.isEmpty()) {
                        val camU = ocrCameraUri
                        if (camU != null) {
                            try {
                                val f = java.io.File(java.io.File(cacheDir, "ocr_shots"), camU.lastPathSegment ?: "")
                                if (f.exists() && f.length() > 0L) uris.add(camU)
                            } catch (_: Throwable) {}
                        }
                    }
                    if (uris.isNotEmpty()) result = uris.toTypedArray()
                }
            } catch (_: Throwable) {}
            ocrCameraUri = null
            try { cb?.onReceiveValue(result) } catch (_: Throwable) {}
            return
        }
        if (::moduleManager.isInitialized && moduleManager.handleActivityResult(requestCode, resultCode, data)) return
        if (requestCode != pickMigrationRequestCode || resultCode != RESULT_OK) return
        val uri = data?.data ?: return
        try {
            val text = contentResolver.openInputStream(uri)?.use { input ->
                val out = ByteArrayOutputStream()
                input.copyTo(out)
                out.toString("UTF-8")
            } ?: ""
            if (text.isBlank()) {
                toast("未读取到迁移文件内容")
                return
            }
            val js = "window.__medImportMigrationText && window.__medImportMigrationText(${JSONObject.quote(text)});"
            runOnUiThread { webView?.evaluateJavascript(js, null) }
        } catch (e: Exception) {
            toast("读取迁移文件失败：${e.message ?: e}")
        }
    }

    // ---------------- 通用 UI 工具 ----------------
    private fun dp(v: Int): Int = (v * resources.displayMetrics.density + 0.5f).toInt()
    private fun smallTopBtn(text: String): Button {
        val b = Button(this)
        b.text = text
        b.textSize = 12f
        b.setTextColor(primary)
        b.setBackgroundColor(Color.WHITE)
        b.setPadding(dp(8), 0, dp(8), 0)
        val lp = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(32))
        lp.marginStart = dp(6)
        b.layoutParams = lp
        return b
    }
    private fun card(title: String? = null): LinearLayout {
        val c = LinearLayout(this)
        c.orientation = LinearLayout.VERTICAL
        val bg = GradientDrawable()
        bg.setColor(Color.WHITE); bg.cornerRadius = dp(10).toFloat()
        c.background = bg
        c.setPadding(dp(12), dp(10), dp(12), dp(12))
        val lp = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        lp.setMargins(dp(10), dp(6), dp(10), dp(6))
        c.layoutParams = lp
        if (title != null) {
            val t = TextView(this)
            t.text = title; t.textSize = 15f; t.setTextColor(primary); t.setTypeface(null, Typeface.BOLD)
            t.setPadding(0, 0, 0, dp(6))
            c.addView(t)
        }
        return c
    }
    private fun label(text: String): TextView {
        val t = TextView(this)
        t.text = text; t.textSize = 12f; t.setTextColor(textSub)
        t.setPadding(0, dp(6), 0, dp(2))
        return t
    }
    private fun input(hint: String, minLines: Int = 1, initial: String = ""): EditText {
        val e = EditText(this)
        e.hint = hint; e.setText(initial); e.textSize = 14f; e.setTextColor(textDark)
        e.setHintTextColor(Color.rgb(170, 178, 188))
        e.minLines = minLines
        e.gravity = if (minLines > 1) Gravity.TOP or Gravity.START else Gravity.CENTER_VERTICAL
        e.setPadding(dp(8), dp(4), dp(8), dp(4))
        val lp = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        e.layoutParams = lp
        return e
    }
    private fun btn(text: String, color: Int = primary, textColor: Int = Color.WHITE): Button {
        val b = Button(this)
        b.text = text; b.textSize = 13f
        b.setTextColor(textColor)
        val bg = GradientDrawable(); bg.setColor(color); bg.cornerRadius = dp(8).toFloat()
        b.background = bg
        b.setPadding(dp(6), dp(6), dp(6), dp(6))
        val lp = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        lp.setMargins(dp(3), dp(4), dp(3), dp(4))
        b.layoutParams = lp
        return b
    }
    private fun rowOf(vararg buttons: Button): LinearLayout {
        val r = LinearLayout(this)
        r.orientation = LinearLayout.HORIZONTAL
        r.layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        for (b in buttons) r.addView(b)
        return r
    }
    private fun scrollWrap(c: View): ScrollView {
        val s = ScrollView(this)
        s.addView(c)
        return s
    }
    private fun toast(msg: String) = Toast.makeText(this, msg, Toast.LENGTH_LONG).show()

    private fun showSplash(root: FrameLayout) {
        if (splashView != null) return
        val splash = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(primary)
            setPadding(dp(28), dp(28), dp(28), dp(28))
        }
        val icon = ImageView(this).apply {
            setImageResource(R.drawable.icon)
            val lp = LinearLayout.LayoutParams(dp(96), dp(96))
            lp.bottomMargin = dp(18)
            layoutParams = lp
        }
        val title = TextView(this).apply {
            text = "病历文书助手"
            textSize = 24f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
        }
        val subtitle = TextView(this).apply {
            text = "正在准备病历工作台…\n${BuildConfig.VERSION_NAME}（${BuildConfig.VERSION_CODE}）"
            textSize = 14f
            setTextColor(Color.rgb(219, 234, 254))
            gravity = Gravity.CENTER
            setLineSpacing(dp(3).toFloat(), 1f)
            setPadding(0, dp(10), 0, dp(22))
        }
        val progress = ProgressBar(this).apply {
            val lp = LinearLayout.LayoutParams(dp(34), dp(34))
            layoutParams = lp
        }
        splash.addView(icon)
        splash.addView(title)
        splash.addView(subtitle)
        splash.addView(progress)
        root.addView(splash, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        splashView = splash
    }

    private fun hideSplash() {
        val v = splashView ?: return
        if (splashHidden) return
        splashHidden = true
        v.animate().alpha(0f).setDuration(180).withEndAction {
            (v.parent as? ViewGroup)?.removeView(v)
        }.start()
    }

    private fun recordNativeEvent(type: String, detail: String = "") {
        val line = "${SystemClock.elapsedRealtime()}ms $type ${detail.take(600)}"
        synchronized(nativeStartupEvents) {
            nativeStartupEvents.addLast(line)
            while (nativeStartupEvents.size > 40) nativeStartupEvents.removeFirst()
        }
        try {
            getSharedPreferences("med_native_startup", Context.MODE_PRIVATE)
                .edit()
                .putString("events", nativeStartupEvents.joinToString("\n"))
                .apply()
        } catch (_: Exception) {}
    }

    private fun reportStartupDiag(type: String, detail: String = "") {
        recordNativeEvent(type, detail)
        val w = webView ?: return
        val js = "try { window.__medNativeDiag && window.__medNativeDiag(${JSONObject.quote(type)}, ${JSONObject.quote(detail)}); } catch (e) {}"
        runOnUiThread {
            try { w.evaluateJavascript(js, null) } catch (_: Exception) {}
        }
    }

    private val healthProbeJs = """
        (function () {
            function elementInfo(el) {
                if (!el) return { exists: false, visible: false, width: 0, height: 0 };
                var r = el.getBoundingClientRect();
                var cs = window.getComputedStyle(el);
                var width = Math.round(r.width), height = Math.round(r.height);
                var opacity = parseFloat(cs.opacity || '1');
                var visible = width > 2 && height > 1 && cs.display !== 'none' &&
                    cs.visibility !== 'hidden' && !(opacity <= 0.01);
                return {
                    exists: true,
                    visible: visible,
                    offsetParent: !!el.offsetParent,
                    width: width,
                    height: height,
                    visibility: cs.visibility,
                    display: cs.display,
                    opacity: cs.opacity
                };
            }
            try {
                var body = elementInfo(document.body);
                var portal = elementInfo(document.getElementById('portalHeader'));
                var candidates = [];
                var selectors = ['#portalHeader', '#homePortalNav', '#pageList', '#home', '[data-portal-root]', '.portal-root', '#portalRoot', '[id$="Portal"]'];
                for (var i = 0; i < selectors.length; i++) {
                    var el = null;
                    try { el = document.querySelector(selectors[i]); } catch (e) {}
                    if (el) {
                        var info = elementInfo(el);
                        info.selector = selectors[i];
                        candidates.push(info);
                        if (info.visible && !portal.visible) portal = info;
                    }
                }
                var diag = window.__medDiagState || {};
                var fatalErrors = Array.isArray(diag.fatalErrors) ? diag.fatalErrors : [];
                var allErrors = Array.isArray(diag.errors) ? diag.errors : [];
                var loadComplete = !!(window.performance && performance.timing &&
                    performance.timing.loadEventEnd && performance.timing.loadEventEnd > 0);
                return JSON.stringify({
                    ok: true,
                    readyState: document.readyState,
                    loadComplete: loadComplete,
                    body: body,
                    portal: portal,
                    portalCandidates: candidates,
                    fatalBootErrorCount: fatalErrors.length,
                    errorCount: allErrors.length,
                    healthCheckCount: Array.isArray(diag.healthChecks) ? diag.healthChecks.length : 0
                });
            } catch (e) {
                return JSON.stringify({
                    ok: false,
                    readyState: document.readyState,
                    body: { exists: !!document.body, visible: false, width: 0, height: 0 },
                    portal: { exists: false, visible: false, width: 0, height: 0 },
                    fatalBootErrorCount: 0,
                    probeException: String((e && e.stack) || e)
                });
            }
        })()
    """.trimIndent()

    private fun onStartupTimeout() {
        if (splashHidden || isFinishing) return
        reportStartupDiag("startup_timeout_reveal", "15s 到点无条件揭开启动遮罩，避免弹窗/重载死循环")
        hideSplash()
        scheduleRenderWatchdog()
        runOnUiThread { try { toast("页面正在后台继续加载，可直接稍候操作") } catch (_: Throwable) {} }
    }

    private fun checkBlankScreenRecovery(showDialog: Boolean) {
        if (isFinishing) return
        if (showDialog && blankRecoveryDialogShown) return
        val w = webView
        if (w == null) {
            if (showDialog) showEmergencyDialog("webview_unavailable", null)
            return
        }
        if (!webPageFinished) {
            if (showDialog) {
                showEmergencyDialog(
                    "page_not_finished",
                    JSONObject()
                        .put("lastUrl", lastPageUrl)
                        .put("splashHidden", splashHidden)
                        .put("elapsedMs", SystemClock.elapsedRealtime())
                )
            }
            return
        }

        val js = "try { JSON.stringify(window.__medBlankScreenProbe ? window.__medBlankScreenProbe() : {error:'probe_missing'}); } catch (e) { JSON.stringify({error:String(e)}); }"
        w.evaluateJavascript(js) { raw ->
            val probe = try {
                when (val decoded = JSONTokener(raw).nextValue()) {
                    is JSONObject -> decoded
                    is String -> JSONObject(decoded)
                    else -> null
                }
            } catch (_: Exception) {
                null
            }
            val portalVisible = probe?.optBoolean("portalVisible", false) ?: false
            val contentVisible = probe?.optBoolean("contentVisible", false) ?: false
            val blank = probe != null && !portalVisible && !contentVisible
            if (!blank) {
                if (probe != null) {
                    runOnUiThread {
                        emergencyFab?.visibility = View.GONE
                        blankRecoveryDialog?.dismiss()
                    }
                }
                return@evaluateJavascript
            }

            reportStartupDiag("blank_screen_detected", probe?.toString() ?: "probe_parse_failed")
            runOnUiThread {
                if (!blankAutoRecovered) {
                    blankAutoRecovered = true
                    w.evaluateJavascript(
                        "try { window.__medEmergencyRecover && window.__medEmergencyRecover(); } catch (e) {}",
                        null
                    )
                    toast("首页未显示，已尝试强制恢复；数据未删除")
                    mainHandler.postDelayed({ checkBlankScreenRecovery(true) }, 3000)
                    return@runOnUiThread
                }
                if (showDialog) showEmergencyDialog("blank_dom", probe ?: JSONObject())
            }
        }
    }

    private fun showEmergencyFab() {
        if (isFinishing) return
        runOnUiThread {
            if (emergencyFab != null) {
                emergencyFab?.visibility = View.VISIBLE
                return@runOnUiThread
            }
            val fab = Button(this).apply {
                text = "急救"
                textSize = 13f
                setTextColor(Color.WHITE)
                setBackgroundColor(Color.parseColor("#C2410C"))
                setPadding(dp(14), dp(8), dp(14), dp(8))
                minimumHeight = dp(44)
                setOnClickListener { showEmergencyDialog("manual_fab", null) }
            }
            val content = findViewById<FrameLayout>(android.R.id.content)
            val lp = FrameLayout.LayoutParams(dp(72), dp(44), Gravity.BOTTOM or Gravity.END)
            lp.bottomMargin = dp(18)
            lp.rightMargin = dp(12)
            content.addView(fab, lp)
            emergencyFab = fab
        }
    }

    private fun showEmergencyDialog(reason: String, summary: JSONObject?) {
        if (blankRecoveryDialogShown || emergencyDialogShown || isFinishing) return
        blankRecoveryDialogShown = true
        emergencyDialogShown = true
        val w = webView
        val detail = summary?.toString(2) ?: "{}"
        val items = arrayOf("强制回到首页", "直接打开安装包内置主页", "清除临时缓存并重载（保留病历）", "打开最小诊断页", "复制完整诊断", "先继续查看")
        val message = "版本 ${BuildConfig.VERSION_NAME}（${BuildConfig.VERSION_CODE}）\n原因：$reason\n\n" +
            "病历、草稿和账号数据不会被删除。清缓存只清除网页临时资源，不清除本地病历。\n\n$detail"
        val dialog = AlertDialog.Builder(this)
            .setTitle("页面没有正常显示")
            .setMessage(message)
            .setItems(items) { _, which ->
                when (which) {
                    0 -> w?.evaluateJavascript(
                        "try { window.__medEmergencyRecover && window.__medEmergencyRecover(); } catch (e) {}",
                        null
                    )
                    1 -> {
                        webPageFinished = false
                        w?.loadUrl("file:///android_asset/medical-record-v541.html?em=" + System.currentTimeMillis())
                    }
                    2 -> {
                        try { w?.clearCache(true) } catch (_: Exception) {}
                        webPageFinished = false
                        blankAutoRecovered = false
                        w?.loadUrl("file:///android_asset/medical-record-v541.html?clean=" + System.currentTimeMillis())
                    }
                    3 -> w?.loadUrl("file:///android_asset/startup-diag.html")
                    4 -> copyWebDiagnostic()
                    5 -> {
                        watchdogUserDismissed = true
                        cancelRenderWatchdog()
                    }
                }
            }
            .setOnDismissListener {
                blankRecoveryDialog = null
                blankRecoveryDialogShown = false
                emergencyDialogShown = false
                showEmergencyFab()
            }
            .setCancelable(true)
            .show()
        blankRecoveryDialog = dialog
        showEmergencyFab()
    }

    private fun showStartupHelp(message: String) {
        if (isFinishing || slowLoadDialogShown) return
        hideSplash()
    }

    private fun cancelRenderWatchdog() {
        mainHandler.removeCallbacks(renderWatchdog)
    }

    private fun scheduleRenderWatchdog() {
        if (watchdogHardPassed) return
        cancelRenderWatchdog()
        renderWatchdogShown = false
        renderWatchdogChecks = 0
        renderWatchdogProbeFailures = 0
        mainHandler.postDelayed(renderWatchdog, 8000)
    }

    private fun probeWebHealth(trigger: String, callback: (JSONObject) -> Unit) {
        val w = webView
        val startedAt = SystemClock.elapsedRealtime()
        if (w == null) {
            val health = analyzeHealth(null, 0L, "webView_unavailable", trigger)
            recordHealthCheck(health)
            callback(health)
            return
        }
        w.evaluateJavascript(healthProbeJs) { raw ->
            val durationMs = SystemClock.elapsedRealtime() - startedAt
            val health = analyzeHealth(raw, durationMs, null, trigger)
            recordHealthCheck(health)
            runOnUiThread { callback(health) }
        }
    }

    private fun analyzeHealth(raw: String?, durationMs: Long, parseError: String?, trigger: String): JSONObject {
        val health = JSONObject()
        health.put("at", System.currentTimeMillis())
        health.put("trigger", trigger)
        health.put("durationMs", durationMs)

        var probe: JSONObject? = null
        var decodeError = parseError
        if (raw.isNullOrBlank()) {
            decodeError = "evaluateJavascript returned empty/null"
        } else {
            try {
                // evaluateJavascript returns a JSON-encoded value. The probe
                // itself returns JSON.stringify(...), so the callback raw is
                // a quoted JSON string and must be decoded before parsing.
                when (val decoded = JSONTokener(raw).nextValue()) {
                    is JSONObject -> probe = decoded
                    is String -> probe = JSONObject(decoded)
                    else -> decodeError = "health probe result is not a JSON object"
                }
            } catch (e: Exception) {
                decodeError = "health probe result parse failed: ${e.message}"
            }
        }
        if (probe != null) health.put("probe", probe)

        val probeException = decodeError ?: probe?.optString("probeException", "") ?: ""
        health.put("probeException", probeException)

        val body = probe?.optJSONObject("body")
        val portal = probe?.optJSONObject("portal")
        val bodyUsable = elementUsable(body)
        val portalUsable = elementUsable(portal)
        val readyState = probe?.optString("readyState", "") ?: ""
        val domReady = body != null
        val loadComplete = probe?.optBoolean("loadComplete", false) ?: false
        val fatalBootErrorCount = probe?.optInt("fatalBootErrorCount", 0) ?: 0

        val reasons = JSONArray()
        if (!domReady) reasons.put("dom_not_ready")
        if (!bodyUsable) reasons.put("body_unusable")
        if (!portalUsable) reasons.put("portal_unusable")
        if (fatalBootErrorCount > 0) reasons.put("fatal_boot_js")
        if (probeException.isNotBlank()) reasons.put("probe_exception")

        val renderedReady = domReady && (bodyUsable || portalUsable)
        health.put("readyState", readyState)
        health.put("loadComplete", loadComplete)
        health.put("domReady", domReady)
        health.put("bodyUsable", bodyUsable)
        health.put("portalUsable", portalUsable)
        health.put("renderedReady", renderedReady)
        health.put("fatalBootErrorCount", fatalBootErrorCount)
        health.put("healthy", renderedReady && probeException.isBlank())
        health.put("hardVisualFailure", !bodyUsable && !portalUsable)
        health.put("fatalBootFailure", fatalBootErrorCount > 0 && !bodyUsable && !portalUsable)
        health.put("reasons", reasons)
        return health
    }

    private fun elementUsable(el: JSONObject?): Boolean {
        if (el == null || !el.optBoolean("exists", false)) return false
        if (el.optInt("width", 0) <= 0 || el.optInt("height", 0) <= 0) return false
        val visibility = el.optString("visibility", "")
        val display = el.optString("display", "")
        if (visibility == "hidden" || display == "none") return false
        val opacity = el.optDouble("opacity", 1.0)
        return opacity > 0.01
    }

    private fun recordHealthCheck(health: JSONObject) {
        try {
            watchdogHealthLog.put(health)
            while (watchdogHealthLog.length() > 30) watchdogHealthLog.remove(0)
            Log.i("MedWatchdog", health.toString())
        } catch (_: Exception) {}
        val w = webView ?: return
        val js = "try { window.__medRecordHealthCheck && window.__medRecordHealthCheck(${health.toString()}); } catch (e) {}"
        try {
            w.evaluateJavascript(js, null)
        } catch (_: Exception) {}
    }

    private fun scheduleNextWatchdog(delayMs: Long = 4000L) {
        cancelRenderWatchdog()
        mainHandler.postDelayed(renderWatchdog, delayMs)
    }

    private fun checkRenderWatchdog() {
        val w = webView ?: return
        if (isFinishing) return
        probeWebHealth("render_watchdog") { health ->
            if (isFinishing) return@probeWebHealth
            val dialogShowing = renderWatchdogDialog?.isShowing == true
            val currentBodyUsable = health.optBoolean("bodyUsable")
            val currentPortalUsable = health.optBoolean("portalUsable")
            if (currentBodyUsable) lastKnownBodyUsable = true
            if (currentPortalUsable) lastKnownPortalUsable = true

            // Hard gate: once the page has completed and a real body/portal
            // root has had dimensions, later evaluateJavascript failures or
            // transient probe exceptions must never block the user again.
            val renderedReady = health.optBoolean("renderedReady")
            val rememberedRendered = webPageFinished &&
                (lastKnownBodyUsable || lastKnownPortalUsable)
            if (renderedReady || rememberedRendered) {
                if (!watchdogHardPassed) {
                    watchdogHardPassed = true
                    reportStartupDiag(
                        "watchdog_hard_gate_passed",
                        "DOM/body/portal hard gate satisfied; watchdog stopped. health=${health.toString()}"
                    )
                }
                cancelRenderWatchdog()
                if (dialogShowing) {
                    renderWatchdogDialog?.dismiss()
                }
                renderWatchdogShown = false
                renderWatchdogDialog = null
                return@probeWebHealth
            }

            val healthy = health.optBoolean("healthy")
            val hardVisualFailure = health.optBoolean("hardVisualFailure")
            val fatalBootFailure = health.optBoolean("fatalBootFailure")
            val probeException = health.optString("probeException", "").isNotBlank()

            if (healthy) {
                renderWatchdogChecks = 0
                renderWatchdogProbeFailures = 0
                if (dialogShowing) {
                    reportStartupDiag("watchdog_auto_recovered", health.toString())
                    renderWatchdogDialog?.dismiss()
                }
                renderWatchdogShown = false
                renderWatchdogDialog = null
                scheduleNextWatchdog(4000L)
                return@probeWebHealth
            }

            if (watchdogUserDismissed) {
                cancelRenderWatchdog()
                return@probeWebHealth
            }

            if (probeException) {
                renderWatchdogProbeFailures += 1
            } else {
                renderWatchdogProbeFailures = 0
            }

            val repeatedProbeFailure = renderWatchdogProbeFailures >= 3 &&
                !health.optBoolean("bodyUsable") && !health.optBoolean("portalUsable")
            val confirmedFailure = hardVisualFailure || fatalBootFailure || repeatedProbeFailure

            if (confirmedFailure) {
                renderWatchdogChecks += 1
            }
            if (renderWatchdogChecks >= 2 && !dialogShowing) {
                showRenderWatchdogDialog()
            }
            if (!watchdogUserDismissed) scheduleNextWatchdog(4000L)
        }
    }

    private fun showRenderWatchdogDialog() {
        if (isFinishing || renderWatchdogShown) return
        if (watchdogHardPassed || lastKnownBodyUsable || lastKnownPortalUsable) {
            cancelRenderWatchdog()
            return
        }
        cancelRenderWatchdog()
        renderWatchdogShown = true
        runOnUiThread {
            renderWatchdogDialog?.dismiss()
            val dialog = AlertDialog.Builder(this)
                .setTitle("页面仍在加载或显示异常")
                .setMessage("已连续采样确认正文和关键门户均不可用。若页面其实已经显示，可直接点“继续查看”；也可复制诊断信息或打开最小诊断页。重载不会删除本机病历和草稿。")
                .setPositiveButton("继续查看") { d, _ ->
                    watchdogUserDismissed = true
                    cancelRenderWatchdog()
                    renderWatchdogShown = false
                    reportStartupDiag("watchdog_continue", "user dismissed watchdog for this launch")
                    d.dismiss()
                }
                .setNeutralButton("复制诊断信息") { _, _ -> copyWebDiagnostic() }
                .setNegativeButton("重新加载") { _, _ ->
                    watchdogUserDismissed = false
                    renderWatchdogShown = false
                    renderWatchdogDialog = null
                    webPageFinished = false
                    webView?.reload()
                }
                .setCancelable(true)
                .setOnCancelListener {
                    watchdogUserDismissed = true
                    cancelRenderWatchdog()
                    renderWatchdogShown = false
                    renderWatchdogDialog = null
                    reportStartupDiag("watchdog_cancel", "user cancelled watchdog for this launch")
                }
                .show()
            renderWatchdogDialog = dialog
            dialog.setOnDismissListener {
                renderWatchdogDialog = null
            }
            reportStartupDiag("watchdog_dialog_shown", "consecutive hard health failures; checks=$renderWatchdogChecks")
        }
    }

    private fun copyWebDiagnostic() {
        val w = webView ?: return
        val js = "JSON.stringify(window.__medDiagState || {})"
        w.evaluateJavascript(js) { raw ->
            val webState = try {
                if (raw.isNullOrBlank()) {
                    JSONObject()
                } else when (val decoded = JSONTokener(raw).nextValue()) {
                    is JSONObject -> decoded
                    is String -> JSONObject(decoded)
                    else -> JSONObject()
                }
            } catch (_: Exception) {
                JSONObject()
            }
            val merged = JSONObject(webState.toString())
            merged.put("nativeHealthChecks", watchdogHealthLog)
            val native = JSONObject()
            native.put("versionCode", BuildConfig.VERSION_CODE)
            native.put("versionName", BuildConfig.VERSION_NAME)
            native.put("sdkInt", Build.VERSION.SDK_INT)
            native.put("model", Build.MODEL)
            native.put("webPageFinished", webPageFinished)
            native.put("splashHidden", splashHidden)
            native.put("lastPageUrl", lastPageUrl)
            native.put("lastKnownBodyUsable", lastKnownBodyUsable)
            native.put("lastKnownPortalUsable", lastKnownPortalUsable)
            synchronized(nativeStartupEvents) {
                native.put("events", nativeStartupEvents.joinToString("\n"))
            }
            merged.put("nativeStartup", native)
            runOnUiThread {
                try {
                    val cm = getSystemService(Context.CLIPBOARD_SERVICE) as android.content.ClipboardManager
                    cm.setPrimaryClip(android.content.ClipData.newPlainText("med-startup-diag", merged.toString(2)))
                    toast("诊断信息已复制，可粘贴发送")
                } catch (_: Exception) {
                    toast("复制失败，请截图当前页面")
                }
            }
        }
    }

    private fun injectAppShellCss(w: WebView?) {
        w?.evaluateJavascript(
            """
            (function () {
                try {
                    var style = document.getElementById('__nativeAppShellCss');
                    if (!style) {
                        style = document.createElement('style');
                        style.id = '__nativeAppShellCss';
                        style.textContent = 'html,body{overscroll-behavior:none!important;-webkit-overflow-scrolling:touch;}';
                        (document.head || document.documentElement).appendChild(style);
                    }
                } catch (e) {}
            })();
            """.trimIndent(),
            null
        )
    }

    private fun installFloatingNativeTools(root: FrameLayout) {
        val density = resources.displayMetrics.density
        fun dp(value: Int) = (value * density).toInt()

        val fab = Button(this).apply {
            text = "原生工具"
            textSize = 12f
            setPadding(dp(10), dp(8), dp(10), dp(8))
            setBackgroundColor(Color.parseColor("#E6334155"))
            setTextColor(Color.WHITE)
            minimumHeight = dp(44)
        }
        val panel = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            visibility = View.GONE
            setBackgroundColor(Color.parseColor("#F2FFFFFF"))
            setPadding(dp(8), dp(8), dp(8), dp(8))
            gravity = Gravity.CENTER_VERTICAL
        }
        val scroller = HorizontalScrollView(this).apply {
            isHorizontalScrollBarEnabled = false
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        }
        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        data class Tool(val label: String, val action: () -> Unit)
        val tools = listOf(
            Tool("蓝牙连接") { onPickBluetoothClick() },
            Tool("断开蓝牙") {
                bt.close()
                tvBtStatus.text = "蓝牙：未连接"
                pushWebState()
            },
            Tool("模板生成") { switchTab(0) },
            Tool("编辑发送") { switchTab(1) },
            Tool("上行接收") { switchTab(2) },
            Tool("接口设置") { switchTab(3) },
            Tool("网页工作台") { switchTab(4) },
            Tool("检查更新") {
                webView?.evaluateJavascript("window.__v541UpdateCenter && window.__v541UpdateCenter.checkUpdate({manual:true});", null)
            },
            Tool("刷新网页") { webView?.reload() },
            Tool("剪贴板编辑") { switchTab(1) }
        )
        tools.forEach { tool ->
            val b = Button(this).apply {
                text = tool.label
                textSize = 12f
                setPadding(dp(10), dp(6), dp(10), dp(6))
                minimumHeight = dp(44)
                setOnClickListener { tool.action() }
            }
            val lp = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            lp.rightMargin = dp(6)
            b.layoutParams = lp
            row.addView(b)
        }
        scroller.addView(row)
        panel.addView(scroller)

        val fabLp = FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM or Gravity.START)
        fabLp.leftMargin = dp(10)
        fabLp.bottomMargin = dp(12)
        val panelLp = FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM or Gravity.START)
        panelLp.leftMargin = dp(10)
        panelLp.rightMargin = dp(10)
        panelLp.bottomMargin = dp(64)

        fab.setOnClickListener {
            if (panel.visibility == View.VISIBLE) {
                panel.visibility = View.GONE
                fab.text = "原生工具"
            } else {
                panel.visibility = View.VISIBLE
                fab.text = "收起"
            }
        }
        // v541 应用化验收：旧悬浮调试/原生 Tab 工具默认不显示。
        // 蓝牙、剪贴板、更新和接口设置均由网页内卡片/设置入口承接；
        // 保留对象与桥接逻辑，供网页 JS 接口和外部 Intent 继续调用。
        panel.visibility = View.GONE
        fab.visibility = View.GONE
        root.setOnApplyWindowInsetsListener { _, insets ->
            val bottom = insets.systemWindowInsetBottom
            fabLp.bottomMargin = dp(12) + bottom
            panelLp.bottomMargin = dp(64) + bottom
            insets
        }
    }

    private fun pushWebError(message: String) {
        val web = webView ?: return
        val safe = message.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", " ")
        web.evaluateJavascript("window.onBtBridgeError && window.onBtBridgeError(\"$safe\");", null)
    }

    private fun switchTab(idx: Int) {
        currentTab = idx
        rootContent.removeAllViews()
        // 修复：LinearLayout 默认生成 WRAP_CONTENT 参数，会把内部 height=0,weight=1 的 WebView 量成一小截并裁剪后续页面
        rootContent.addView(tabViews[idx], LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        for (i in tabBtns.indices) {
            tabBtns[i].setTextColor(if (i == idx) primary else textSub)
            tabBtns[i].setTypeface(null, if (i == idx) Typeface.BOLD else Typeface.NORMAL)
        }
    }

    // ---------------- Tab 1：模板生成 ----------------
    private fun buildTab1(): View {
        val col = LinearLayout(this)
        col.orientation = LinearLayout.VERTICAL
        col.setPadding(0, dp(2), 0, dp(20))

        val notice = card()
        val nt = TextView(this)
        nt.text = "依据《病历书写基本规范》（卫医政发〔2010〕11号）结构生成草稿。本地模板免费离线可用；AI 生成内容仅为草稿，必须由医师审核修改并签名后方可归档。"
        nt.textSize = 12f; nt.setTextColor(warnRed)
        notice.addView(nt)

        val c = card("患者信息（未填写的项自动生成【请补充】占位，不编造）")
        spDocType = Spinner(this)
        spDocType.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, TemplateGen.DOC_TYPES)
        c.addView(label("文书类型"))
        c.addView(spDocType)
        etName = input("患者姓名"); c.addView(label("姓名")); c.addView(etName)
        etSexAge = input("如：男，56岁"); c.addView(label("性别 / 年龄")); c.addView(etSexAge)
        etDept = input("如：呼吸内科 / 3床"); c.addView(label("科室 / 床号（可选）")); c.addView(etDept)
        etHospNo = input("住院号（可选）"); c.addView(label("住院号")); c.addView(etHospNo)
        etBrief = input("主诉、现病史、病情要点（必填）", 3); c.addView(label("简要病情 / 主诉病史要点 *")); c.addView(etBrief)
        etDiagnosis = input("初步诊断（可选）"); c.addView(label("初步诊断")); c.addView(etDiagnosis)
        etExam = input("体格检查、辅助检查结果（可选，只填真实结果）", 2); c.addView(label("查体 / 辅助检查要点")); c.addView(etExam)

        tvTplStatus = TextView(this)
        tvTplStatus.textSize = 12f; tvTplStatus.setTextColor(textSub)
        c.addView(tvTplStatus)

        // 按钮
        c.addView(rowOf(
            btn("本地生成规范模板（免费）", primary),
            btn("豆包API生成", Color.rgb(23, 145, 98))
        ).apply {
            getChildAt(0).setOnClickListener { generateLocal() }
            getChildAt(1).setOnClickListener { generateByApi() }
        })
        c.addView(rowOf(
            btn("分享到手机豆包App", Color.rgb(86, 101, 115)),
            btn("直接打开豆包App", Color.rgb(86, 101, 115))
        ).apply {
            getChildAt(0).setOnClickListener { sharePromptToDoubao() }
            getChildAt(1).setOnClickListener { openDoubaoApp() }
        })
        c.addView(rowOf(
            btn("复制AI提示词", Color.WHITE, primary)
        ).apply {
            (getChildAt(0) as Button).setOnClickListener {
                val inputObj = readForm() ?: return@setOnClickListener
                copyText(TemplateGen.buildAiPrompt(inputObj), "提示词已复制，可直接粘贴到任意AI")
            }
        })

        col.addView(notice)
        col.addView(c)
        return scrollWrap(col)
    }

    private fun readForm(requireText: Boolean = true): TemplateGen.Input? {
        val brief = etBrief.text.toString().trim()
        if (requireText && brief.isBlank()) {
            toast("请先填写简要病情要点")
            return null
        }
        return TemplateGen.Input(
            etName.text.toString().trim(),
            etSexAge.text.toString().trim(),
            etDept.text.toString().trim(),
            etHospNo.text.toString().trim(),
            brief,
            etDiagnosis.text.toString().trim(),
            etExam.text.toString().trim(),
            spDocType.selectedItem.toString()
        )
    }

    private fun putResultToEditor(text: String) {
        editor.setText(text)
        editor.setSelection(editor.text.length)
        switchTab(1)
        toast("已载入【编辑发送】，请核对内容后发送")
    }

    private fun generateLocal() {
        val i = readForm() ?: return
        val doc = TemplateGen.build(i)
        HistoryStore.save(this, i.docType + "-" + (if (i.name.isBlank()) "未命名" else i.name), doc)
        putResultToEditor(doc)
    }

    private fun generateByApi() {
        val i = readForm() ?: return
        val key = sp.getString("apiKey", "") ?: ""
        val baseUrl = sp.getString("baseUrl", "https://ark.cn-beijing.volces.com/api/v3/chat/completions") ?: ""
        val model = sp.getString("model", "doubao-seed-1-6-250615") ?: ""
        if (key.isBlank()) {
            AlertDialog.Builder(this)
                .setTitle("尚未配置 API Key")
                .setMessage("API 调用需要密钥（火山方舟豆包或智谱免费接口）。你也可以直接使用【本地生成规范模板】或【分享到手机豆包App】免费生成。")
                .setPositiveButton("去设置 API") { _, _ -> switchTab(3) }
                .setNegativeButton("改用免费分享", null)
                .show()
            return
        }
        tvTplStatus.text = "AI 正在生成，请稍候……"
        val prompt = TemplateGen.buildAiPrompt(i)
        executor.execute {
            try {
                val res = AiApi.chat(baseUrl, key, model, prompt)
                runOnUiThread {
                    tvTplStatus.text = "生成完成，请审核内容。"
                    HistoryStore.save(this, "AI-" + i.docType, res)
                    putResultToEditor(res)
                }
            } catch (e: Exception) {
                runOnUiThread {
                    tvTplStatus.text = ""
                    AlertDialog.Builder(this)
                        .setTitle("AI 调用失败")
                        .setMessage(e.message ?: "未知错误")
                        .setPositiveButton("知道了", null)
                        .show()
                }
            }
        }
    }

    private fun sharePromptToDoubao() {
        val i = readForm() ?: return
        val p = TemplateGen.buildAiPrompt(i).replace("\n===\n", "\n\n")
        copyText(p, null, silent = true)
        val send = Intent(Intent.ACTION_SEND)
        send.type = "text/plain"
        send.putExtra(Intent.EXTRA_TEXT, p)
        send.setPackage("com.larus.nova")
        try {
            if (send.resolveActivity(packageManager) != null) {
                startActivity(send)
            } else {
                startActivity(Intent.createChooser(send.apply { setPackage(null) }, "选择发送目标（建议选豆包）"))
            }
            toast("提示词已发往豆包（已同时复制到剪贴板）。豆包生成后复制回答，回本App【编辑发送】点粘贴。")
        } catch (e: Exception) {
            toast("未能自动跳转豆包，提示词已复制到剪贴板，请打开豆包粘贴")
        }
    }

    private fun openDoubaoApp() {
        try {
            val it = packageManager.getLaunchIntentForPackage("com.larus.nova")
            if (it != null) startActivity(it) else toast("未检测到已安装的豆包 App")
        } catch (e: Exception) {
            toast("打开失败：${e.message}")
        }
    }

    // ---------------- Tab 2：编辑发送 ----------------
    private fun buildTab2(): View {
        val col = LinearLayout(this)
        col.orientation = LinearLayout.VERTICAL
        col.setPadding(0, dp(2), 0, dp(20))

        val ec = card("文书内容与格式")
        editor = EditText(this)
        editor.textSize = 15f
        editor.setTextColor(textDark)
        editor.gravity = Gravity.TOP or Gravity.START
        editor.minLines = 9
        editor.setPadding(dp(8), dp(8), dp(8), dp(8))
        editor.hint = "在此粘贴/编辑要发送的文字。可选中文字设置加粗、颜色、字号，走【剪贴板通道】发送到 Word 后格式保持一致。"
        ec.addView(editor)

        // 样式工具
        val btnBold = btn("加粗选中"); val btnRed = btn("红色重点"); val btnBig = btn("大字号"); val btnClearStyle = btn("清除样式")
        ec.addView(rowOf(btnBold, btnRed, btnBig, btnClearStyle))
        btnBold.setOnClickListener { applyStyleToSelection("bold") }
        btnRed.setOnClickListener { applyStyleToSelection("red") }
        btnBig.setOnClickListener { applyStyleToSelection("big") }
        btnClearStyle.setOnClickListener { applyStyleToSelection("clear") }

        ec.addView(rowOf(
            btn("粘贴剪贴板", Color.rgb(86, 101, 115)),
            btn("复制全文", Color.rgb(86, 101, 115)),
            btn("保存草稿", Color.rgb(86, 101, 115))
        ).apply {
            getChildAt(0).setOnClickListener { pasteClipboardToEditor() }
            getChildAt(1).setOnClickListener { copyText(editor.text.toString(), "已复制全文") }
            getChildAt(2).setOnClickListener {
                HistoryStore.save(this@MainActivity, "草稿-" + editor.text.take(8).toString(), editor.text.toString())
                toast("草稿已保存")
            }
        })
        ec.addView(rowOf(
            btn("历史草稿/文书", Color.WHITE, primary),
            btn("清空编辑区", Color.WHITE, warnRed)
        ).apply {
            getChildAt(0).setOnClickListener { showHistoryDialog() }
            getChildAt(1).setOnClickListener { editor.setText("") }
        })
        col.addView(ec)

        val sc = card("蓝牙发送到电脑（先确认光标在 Word / WPS / 记事本正文）")
        // 快捷键打开程序
        val bOpenTxt = btn("打开记事本"); val bOpenWord = btn("打开Word"); val bOpenWps = btn("打开WPS")
        sc.addView(rowOf(bOpenTxt, bOpenWord, bOpenWps))
        bOpenTxt.setOnClickListener { ensureBtAndRun { bt.sendOpenCommand("notepad", listener) } }
        bOpenWord.setOnClickListener { ensureBtAndRun { bt.sendOpenCommand("winword", listener) } }
        bOpenWps.setOnClickListener { ensureBtAndRun { bt.sendOpenCommand("wps", listener) } }

        sc.addView(label("发送通道（中文病历推荐【剪贴板通道】，需配合电脑端辅助程序）"))
        val channels = arrayOf("剪贴板富文本通道（完整中文+格式，配合电脑端EXE）", "键盘模拟通道（协议模式，直输英文数字）", "串口透传直发（CH9329设为ASCII/透传模式时）")
        spChannel = Spinner(this)
        spChannel.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, channels)
        sc.addView(spChannel)

        cbAltUnicode = CheckBox(this)
        cbAltUnicode.text = "键盘模式开启中文 Alt+小键盘编码（需NumLock亮，仅部分编辑器支持）"
        cbAltUnicode.textSize = 12f
        sc.addView(cbAltUnicode)

        sc.addView(label("发送速度（键盘模拟防过快丢字）"))
        spSpeed = Spinner(this)
        spSpeed.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, arrayOf("保守档（3～5字/秒）", "标准档（8字/秒）", "快速档（15字/秒）"))
        sc.addView(spSpeed)

        val bSend = btn("开始发送到电脑", Color.rgb(23, 145, 98))
        btnPause = btn("暂停", Color.rgb(210, 130, 20))
        val bStop = btn("取消发送", Color.rgb(200, 50, 50))
        sc.addView(rowOf(bSend, btnPause, bStop))
        progressBar = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal)
        progressBar.max = 100
        sc.addView(progressBar)
        tvProgress = TextView(this)
        tvProgress.text = "发送通道说明：完整中文病历请选【剪贴板富文本通道】，配合电脑辅助 EXE 写入剪贴板，格式与上面编辑区一致。"
        tvProgress.textSize = 12f; tvProgress.setTextColor(textSub)
        sc.addView(tvProgress)

        bSend.setOnClickListener { startSend() }
        btnPause.setOnClickListener {
            if (!bt.connected) return@setOnClickListener
            bt.paused = !bt.paused
            btnPause.text = if (bt.paused) "继续" else "暂停"
        }
        bStop.setOnClickListener {
            bt.stopSending(listener)
            btnPause.text = "暂停"
            toast("已取消发送")
        }
        col.addView(sc)
        return scrollWrap(col)
    }

    private fun applyStyleToSelection(mode: String) {
        val spannable = SpannableStringBuilder(editor.text)
        var s = editor.selectionStart
        var e = editor.selectionEnd
        if (s < 0 || s == e) { s = 0; e = spannable.length }
        if (s < 0) s = 0
        if (e < s) { val t = s; s = e; e = t }
        when (mode) {
            "bold" -> {
                spannable.setSpan(StyleSpan(Typeface.BOLD), s, e, Spannable.SPAN_EXCLUSIVE_EXCLUSIVE)
            }
            "red" -> {
                spannable.setSpan(ForegroundColorSpan(warnRed), s, e, Spannable.SPAN_EXCLUSIVE_EXCLUSIVE)
            }
            "big" -> {
                spannable.setSpan(android.text.style.AbsoluteSizeSpan(20, true), s, e, Spannable.SPAN_EXCLUSIVE_EXCLUSIVE)
                spannable.setSpan(StyleSpan(Typeface.BOLD), s, e, Spannable.SPAN_EXCLUSIVE_EXCLUSIVE)
            }
            "clear" -> {
                for (st in spannable.getSpans(s, e, Any::class.java)) {
                    if (st is StyleSpan || st is ForegroundColorSpan || st is android.text.style.AbsoluteSizeSpan) spannable.removeSpan(st)
                }
            }
        }
        editor.setText(spannable)
        editor.setSelection(minOf(s, spannable.length))
        toast(if (s == 0 && e == spannable.length) "已应用到全文" else "已应用到选中文字")
    }

    private fun startSend() {
        if (!bt.connected) { toast("请先点击顶部【连接蓝牙】"); return }
        val text = editor.text.toString()
        if (text.isBlank()) { toast("编辑区为空"); return }
        // 收起键盘，避免遮挡
        val imm = getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager
        imm.hideSoftInputFromWindow(editor.windowToken, 0)

        when (spChannel.selectedItemPosition) {
            0 -> {
                val spannable = SpannableStringBuilder(editor.text)
                val plain = spannable.toString().replace("\r", "")
                val rtf = RtfUtil.toRtf(spannable)
                val payload = PayloadCodec.packPlainAndRtf(plain, rtf)
                bt.hidPacketGapMs = (sp.getString("hidGap", "65") ?: "65").toLongOrNull() ?: 65L
                toast("正在通过剪贴板通道发送（含中文与格式）……请稍候")
                bt.sendByCustomHid(payload, 2, listener)
            }
            1 -> {
                when (spSpeed.selectedItemPosition) {
                    0 -> { bt.perKeyDelayMs = 240; bt.jitterMs = 80; bt.newlineDelayMs = 450 }
                    1 -> { bt.perKeyDelayMs = 95; bt.jitterMs = 35; bt.newlineDelayMs = 200 }
                    else -> { bt.perKeyDelayMs = 45; bt.jitterMs = 15; bt.newlineDelayMs = 90 }
                }
                bt.sendByKeyboard(text, cbAltUnicode.isChecked, listener)
            }
            else -> {
                bt.sendAsciiDirect(text.replace("\n", "\r\n").toByteArray(Charsets.UTF_8), listener)
            }
        }
    }

    private fun showHistoryDialog() {
        val items = HistoryStore.list(this)
        if (items.isEmpty()) { toast("暂无保存的草稿"); return }
        val labels = items.map { "${it.time}  ${it.title}" }.toTypedArray()
        AlertDialog.Builder(this)
            .setTitle("历史草稿（点击载入）")
            .setItems(labels) { _, which -> editor.setText(items[which].body); editor.setSelection(0) }
            .setNegativeButton("关闭", null)
            .show()
    }

    private fun pasteClipboardToEditor() {
        val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        val c = cm.primaryClip
        if (c != null && c.itemCount > 0) {
            val t = c.getItemAt(0).text?.toString() ?: ""
            if (t.isNotBlank()) {
                editor.text.insert(editor.selectionStart.coerceAtLeast(0), t)
                toast("已从剪贴板粘贴")
            } else toast("剪贴板没有文本")
        } else toast("剪贴板为空")
    }

    // ---------------- Tab 3：上行接收 ----------------
    private fun buildTab3(): View {
        val col = LinearLayout(this)
        col.orientation = LinearLayout.VERTICAL
        val c = card("电脑回传文本（上行）")
        val tip = TextView(this)
        tip.text = "条件：CH9329 为模式0（键盘+自定义HID）且电脑辅助 EXE 运行。电脑端选中文字后按 Ctrl+Alt+U（或点 EXE 的回传按钮），文字自动回到此处。"
        tip.textSize = 12f; tip.setTextColor(textSub)
        c.addView(tip)
        tvUplink = input("暂无回传文本", 12)
        c.addView(tvUplink)
        c.addView(rowOf(
            btn("复制回传文本", primary),
            btn("转入编辑发送", Color.rgb(23, 145, 98)),
            btn("清空", Color.rgb(150, 150, 150))
        ).apply {
            getChildAt(0).setOnClickListener { copyText(tvUplink.text.toString(), "已复制") }
            getChildAt(1).setOnClickListener {
                editor.setText(tvUplink.text.toString()); switchTab(1)
            }
            getChildAt(2).setOnClickListener { tvUplink.setText("") }
        })
        col.addView(c)
        return scrollWrap(col)
    }

    // ---------------- Tab 4：设置 ----------------
    private fun buildTab4(): View {
        val col = LinearLayout(this)
        col.orientation = LinearLayout.VERTICAL
        col.setPadding(0, dp(2), 0, dp(20))

        val ai = card("AI 接口设置（Key 只保存在本机，可二选一或切换免费接口）")
        etBaseUrl = input("接口地址", 1, sp.getString("baseUrl", "https://ark.cn-beijing.volces.com/api/v3/chat/completions") ?: "")
        etModel = input("模型ID", 1, sp.getString("model", "doubao-seed-1-6-250615") ?: "")
        etApiKey = input("API Key（粘贴你的密钥）", 1, sp.getString("apiKey", "") ?: "")
        ai.addView(label("接口 Base URL")); ai.addView(etBaseUrl)
        ai.addView(label("模型 ID（火山方舟也可填接入点 ep-xxx）")); ai.addView(etModel)
        ai.addView(label("API Key")); ai.addView(etApiKey)
        ai.addView(rowOf(
            btn("预设：火山方舟豆包", primary),
            btn("预设：智谱免费Flash", Color.rgb(23, 145, 98))
        ).apply {
            getChildAt(0).setOnClickListener {
                etBaseUrl.setText("https://ark.cn-beijing.volces.com/api/v3/chat/completions")
                etModel.setText("doubao-seed-1-6-250615")
                toast("已切为火山方舟预设，请填 API Key 并保存")
            }
            getChildAt(1).setOnClickListener {
                etBaseUrl.setText("https://open.bigmodel.cn/api/paas/v4/chat/completions")
                etModel.setText("glm-4-flash")
                toast("已切为智谱免费模型预设（glm-4-flash），到 bigmodel.cn 注册取 Key 后填入")
            }
        })
        val bSave = btn("保存设置", Color.rgb(23, 145, 98))
        ai.addView(rowOf(bSave))
        tvCfgSaved = TextView(this); tvCfgSaved.textSize = 12f; tvCfgSaved.setTextColor(textSub)
        ai.addView(tvCfgSaved)
        bSave.setOnClickListener {
            sp.edit()
                .putString("baseUrl", etBaseUrl.text.toString().trim())
                .putString("model", etModel.text.toString().trim())
                .putString("apiKey", etApiKey.text.toString().trim())
                .putString("hidGap", etHidGap.text.toString().trim())
                .apply()
            toast("设置已保存")
        }

        val hw = card("硬件参数与使用说明")
        etHidGap = input("剪贴板包间隔毫秒（默认65）", 1, sp.getString("hidGap", "65") ?: "65")
        hw.addView(label("剪贴板通道包间隔(ms)——9600波特率下建议60～80")); hw.addView(etHidGap)
        val guide = TextView(this)
        guide.textSize = 12.5f; guide.setTextColor(textDark)
        guide.text = """
硬件接线：HC-05 VCC→CH9329 5V，GND 共地，HC-05 TX→CH9329 RX，HC-05 RX←CH9329 TX（串1kΩ电阻）。HC-05 设从机、9600、8N1。

两种工作方式：
1.【纯键盘方式】（内网只允许单一键盘时）
• CH9329 设为 工作模式1（单一键盘）+ 串口通信模式0（协议模式），波特率9600。
• App 选【键盘模拟通道】：可打开记事本/Word/WPS、录入英文数字；完整中文请改用下面方式。
• 若 CH9329 设为串口通信模式1（ASCII模式），选【串口透传直发】。

2.【完整中文+格式+上行方式】（推荐）
• CH9329 设为 工作模式0（默认，键盘+鼠标+自定义HID）+ 串口通信模式0（协议模式）。
• 电脑上运行我一起给你的「病历接收助手.exe」（离线免安装，Win7～Win11原生支持）。
• App 选【剪贴板富文本通道】发送：电脑自动写入剪贴板并保留加粗/颜色/字号，可自动粘贴到 Word/WPS/记事本。
• 电脑端选中文字按 Ctrl+Alt+U 回传选中文字到手机【上行接收】。
        """.trimIndent()
        hw.addView(guide)
        col.addView(ai)
        col.addView(hw)
        return scrollWrap(col)
    }

    // ---------------- 蓝牙与权限 ----------------
    private val listener = object : BtManager.Listener {
        override fun onStateChanged(connected: Boolean, message: String) {
            tvBtStatus.text = if (connected) "蓝牙：已连接 ${bt.deviceName}" else "蓝牙：未连接（$message）"
            toast(message)
            pushWebState()
            if (connected && pendingBridgeJob != null) {
                val job = pendingBridgeJob
                pendingBridgeJob = null
                mainHandler.postDelayed({ runOnUiThread { try { job?.invoke() } catch (_: Exception) {} } }, 700)
            }
        }
        override fun onProgress(sent: Int, total: Int, finished: Boolean) {
            if (total > 0) {
                progressBar.progress = (sent * 100 / total)
                tvProgress.text = if (finished) "发送完成：$sent/$total" else "发送中：$sent / $total"
            }
            pushWebProgress(sent, total, finished)
        }
        override fun onUplinkText(text: String) {
            tvUplink.setText(text)
            toast("收到电脑回传文本（${text.length}字），见【上行接收】")
            if (currentTab != 2) switchTab(2)
        }
        override fun onLog(message: String) { toast(message) }
    }

    private fun ensureBtAndRun(run: () -> Unit) {
        if (!bt.connected) { toast("请先点击顶部【连接蓝牙】"); return }
        run()
    }

    private fun onPickBluetoothClick() {
        val ad = btAdapter
        if (ad == null) { toast("本机不支持蓝牙"); return }
        if (!hasBtPermissions()) { requestBtPermissions(); return }
        if (!ad.isEnabled) {
            try { startActivity(Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE)) } catch (e: Exception) { toast("请手动在系统设置开启蓝牙") }
            return
        }
        showDeviceDialog()
    }

    @SuppressLint("MissingPermission")
    private fun showDeviceDialog() {
        bondDevices.clear()
        try { btAdapter?.let { bondDevices.addAll(it.bondedDevices.toList()) } } catch (_: Exception) {}
        val names = bondDevices.map { "${it.name ?: "未知设备"}\n${it.address}" }.toTypedArray()
        AlertDialog.Builder(this)
            .setTitle("已配对蓝牙设备（选 HC-05 / BT_KEY）")
            .setItems(names) { _, which -> connectAndRemember(bondDevices[which]) }
            .setNegativeButton("关闭", null)
            .setNeutralButton("扫描新设备") { _, _ -> startScanDialog() }
            .show()
    }

    private val scanFound = ArrayList<BluetoothDevice>()
    private val scanReceiver = object : BroadcastReceiver() {
        @SuppressLint("MissingPermission")
        override fun onReceive(context: Context, intent: Intent) {
            if (intent.action == BluetoothDevice.ACTION_FOUND) {
                val d = intent.getParcelableExtra<BluetoothDevice>(BluetoothDevice.EXTRA_DEVICE) ?: return
                if (scanFound.none { it.address == d.address }) scanFound.add(d)
            }
        }
    }

    @SuppressLint("MissingPermission")
    private fun startScanDialog() {
        scanFound.clear()
        try { btAdapter?.startDiscovery() } catch (e: Exception) { toast("无法启动扫描：${e.message}") }
        try { registerReceiver(scanReceiver, IntentFilter(BluetoothDevice.ACTION_FOUND)) } catch (_: Exception) {}
        HandlerHelper.runDelayed(5000) {
            try { btAdapter?.cancelDiscovery() } catch (_: Exception) {}
            try { unregisterReceiver(scanReceiver) } catch (_: Exception) {}
            runOnUiThread {
                val names = scanFound.map { "${it.name ?: "未知"}\n${it.address}" }.toTypedArray()
                if (names.isEmpty()) { toast("未发现新设备，请先在系统蓝牙设置中配对 HC-05"); return@runOnUiThread }
                AlertDialog.Builder(this)
                    .setTitle("搜索到的设备（未配对需先配对）")
                    .setItems(names) { _, which ->
                        val dev = scanFound[which]
                        AlertDialog.Builder(this)
                            .setTitle("设备可能尚未配对")
                            .setMessage("建议先在系统设置配对（默认PIN 1234）后再连接，是否仍尝试连接？")
                            .setPositiveButton("尝试连接") { _, _ -> connectAndRemember(dev) }
                            .setNegativeButton("去系统设置配对") { _, _ -> startActivity(Intent(android.provider.Settings.ACTION_BLUETOOTH_SETTINGS)) }
                            .show()
                    }
                    .show()
            }
        }
    }

    private fun hasBtPermissions(): Boolean {
        return if (Build.VERSION.SDK_INT >= 31) {
            checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED &&
                    checkSelfPermission(Manifest.permission.BLUETOOTH_SCAN) == PackageManager.PERMISSION_GRANTED
        } else {
            checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        }
    }

    private fun requestBtPermissions() {
        if (Build.VERSION.SDK_INT >= 31) {
            requestPermissions(arrayOf(Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.BLUETOOTH_SCAN), 200)
        } else {
            requestPermissions(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION), 200)
        }
        toast("授权后请再次点击【连接蓝牙】")
    }

    private fun copyText(text: String, msg: String?, silent: Boolean = false) {
        val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        cm.setPrimaryClip(android.content.ClipData.newPlainText("medical", text))
        if (!silent && msg != null) toast(msg)
    }

    override fun onNewIntent(intent: Intent?) {
        super.onNewIntent(intent)
        if (intent != null) {
            setIntent(intent)
            handleExternalIntent(intent)
        }
    }

    override fun onBackPressed() {
        val w = webView
        if (currentTab == 4 && w != null) {
            val closeModalJs = """
                (function () {
                    function visible(el) {
                        if (!el) return false;
                        var r = el.getBoundingClientRect();
                        var s = getComputedStyle(el);
                        return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden';
                    }
                    var boxes = Array.prototype.slice.call(document.querySelectorAll('.modal-mask,.v538-mask,[role="dialog"],.v541-modal-mask'));
                    for (var i = boxes.length - 1; i >= 0; i--) {
                        if (!visible(boxes[i])) continue;
                        var btn = boxes[i].querySelector('button[data-act="close"],button[aria-label="关闭"],button.close,.v538-btn-danger');
                        if (btn) { btn.click(); return true; }
                    }
                    return false;
                })();
            """.trimIndent()
            w.evaluateJavascript(closeModalJs) { result ->
                if (result == "true") return@evaluateJavascript
                if (w.canGoBack()) {
                    w.goBack()
                } else {
                    confirmExit()
                }
            }
        } else {
            confirmExit()
        }
    }

    private fun confirmExit() {
        val now = System.currentTimeMillis()
        if (now - backPressedAt <= 2000) {
            super.onBackPressed()
        } else {
            backPressedAt = now
            toast("再按一次退出病历文书助手")
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        if (::editor.isInitialized) outState.putString("editorText", editor.text.toString())
    }

    override fun onRestoreInstanceState(savedInstanceState: Bundle) {
        super.onRestoreInstanceState(savedInstanceState)
        val t = savedInstanceState.getString("editorText")
        if (!t.isNullOrEmpty() && ::editor.isInitialized) editor.setText(t)
    }


    // ---------------- 网页工作台 WebView + 蓝牙原生桥 ----------------
    private fun connectAndRemember(dev: BluetoothDevice) {
        try { lastConnectDeviceMac = dev.address } catch (_: Exception) {}
        bt.connect(dev, listener)
    }

    private fun findBondedByMac(mac: String): BluetoothDevice? {
        if (mac.isBlank()) return null
        try {
            for (d in btAdapter?.bondedDevices ?: emptySet<BluetoothDevice>()) {
                if (d.address.equals(mac, ignoreCase = true)) return d
            }
        } catch (_: Exception) {}
        return null
    }

    private fun buildPayloadSegments(plainAll: String): List<ByteArray> {
        val clean = plainAll.replace("\r\n", "\n").replace("\r", "\n").trim()
        val segments = ArrayList<ByteArray>()
        val lines = clean.split("\n")
        val cur = StringBuilder()
        fun flush() {
            if (cur.isNotBlank()) {
                val t = cur.toString().trimEnd('\n')
                segments.add(PayloadCodec.packPlainAndRtf(t, RtfUtil.toRtf(SpannableStringBuilder(t))))
                cur.setLength(0)
            }
        }
        for (ln in lines) {
            // 单行本身超长则硬切，保证单段原始字节 < 8000（< 180 个 HID 分包，远低于 255 上限）
            var remain = ln
            while (remain.toByteArray(Charsets.UTF_8).size + 16 > 7000) {
                var cut = remain.length / 2
                while (remain.substring(0, cut).toByteArray(Charsets.UTF_8).size > 6500 && cut > 1) cut = (cut * 0.85).toInt()
                val piece = remain.substring(0, cut)
                flush()
                segments.add(PayloadCodec.packPlainAndRtf(piece, RtfUtil.toRtf(SpannableStringBuilder(piece))))
                remain = remain.substring(cut)
            }
            val candidate = cur.toString() + (if (cur.isNotEmpty()) "\n" else "") + remain
            val sp = SpannableStringBuilder(candidate)
            val packSize = PayloadCodec.packPlainAndRtf(candidate, RtfUtil.toRtf(sp)).size
            if (packSize > 8200 && cur.isNotEmpty()) {
                flush()
                cur.append(remain).append('\n')
            } else {
                if (cur.isNotEmpty()) cur.append('\n')
                cur.append(remain)
            }
        }
        flush()
        return segments
    }

    private fun executeBtTextSend(text: String, channel: String, altUnicode: Boolean) {
        if (text.isBlank()) { toast("待发送正文为空"); return }
        HistoryStore.save(this, "网页-" + text.trim().take(10), text)
        bt.hidPacketGapMs = (sp.getString("hidGap", "65") ?: "65").toLongOrNull() ?: 65L
        when (channel) {
            "kbd" -> {
                bt.perKeyDelayMs = 85; bt.jitterMs = 30; bt.newlineDelayMs = 180
                toast("开始键盘模拟直发到电脑光标处（共 ${text.length} 字符）……")
                bt.sendByKeyboard(text, altUnicode, listener)
            }
            "raw" -> {
                bt.sendAsciiDirect(text.replace("\n", "\r\n").toByteArray(Charsets.UTF_8), listener)
            }
            else -> {
                val segs = buildPayloadSegments(text)
                toast("蓝牙剪贴板通道发送中（${segs.size} 段）：电脑 Word/记事本会自动粘贴，请勿点别处……")
                bt.sendSegmentsCustomHid(segs, 2, listener)
            }
        }
        // 把结果同步放进 APP 自带编辑发送框，方便补发或加粗
        try { editor.setText(text) } catch (_: Exception) {}
    }

    private fun requestSendViaBridge(text: String, channel: String, altUnicode: Boolean): String {
        val cleanCh = if (channel in listOf("clip", "kbd", "raw")) channel else "clip"
        if (!hasBtPermissions()) {
            runOnUiThread { requestBtPermissions() }
            return "{\"ok\":false,\"msg\":\"请先授予蓝牙权限（在弹窗允许后再点发送）\"}"
        }
        if (btAdapter == null || btAdapter?.isEnabled != true) {
            runOnUiThread {
                try { startActivity(Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE)) } catch (_: Exception) {}
            }
            return "{\"ok\":false,\"msg\":\"请开启手机蓝牙后重试\"}"
        }
        if (bt.connected) {
            runOnUiThread { executeBtTextSend(text, cleanCh, altUnicode) }
            return "{\"ok\":true,\"started\":true,\"msg\":\"蓝牙已连接，正在向电脑发送…\"}"
        }
        // 未连接：先自动重连上次 HC-05，找不到记忆设备则弹设备列表
        val lastDev = findBondedByMac(lastConnectDeviceMac)
        pendingBridgeJob = { executeBtTextSend(text, cleanCh, altUnicode) }
        runOnUiThread {
            if (lastDev != null) {
                toast("正在自动重连蓝牙模块 ${lastDev.name ?: lastDev.address}，连上后自动发送…")
                bt.connect(lastDev, listener)
            } else {
                toast("请选择 HC-05（BT_KEY）连接，连上后会自动发送本次内容")
                onPickBluetoothClick()
            }
        }
        return "{\"ok\":true,\"connecting\":true,\"msg\":\"正在自动连接蓝牙模块，连上后自动发送…\"}"
    }

    private fun pushWebState() {
        val w = webView ?: return
        val conn = bt.connected
        val name = if (conn) bt.deviceName.replace("'", "") else ""
        val js = "window.onBtBridgeState && window.onBtBridgeState({connected:$conn,device:'$name'});"
        mainHandler.post { try { w.evaluateJavascript(js, null) } catch (_: Exception) {} }
    }

    private fun pushWebProgress(sent: Int, total: Int, finished: Boolean) {
        val w = webView ?: return
        val pct = if (total > 0) (sent * 100 / total) else 0
        val js = "window.onBtBridgeProgress && window.onBtBridgeProgress({pct:$pct,sent:$sent,total:$total,finished:$finished});"
        mainHandler.post { try { w.evaluateJavascript(js, null) } catch (_: Exception) {} }
    }

    private fun readSysClipboard(): String {
        return try {
            val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            val c = cm.primaryClip
            if (c != null && c.itemCount > 0) (c.getItemAt(0).text?.toString() ?: c.getItemAt(0).coerceToText(this).toString()) else ""
        } catch (_: Exception) { "" }
    }


    private val AI_PLATFORMS = mapOf(
        "doubao" to Triple("豆包", "com.larus.nova", "https://www.doubao.com/chat/"),
        "qianwen" to Triple("千问", "com.aliyun.tongyi", "https://www.qianwen.com/"),
        "yuanbao" to Triple("腾讯元宝", "com.tencent.hunyuan.app.chat", "https://yuanbao.tencent.com/"),
        "deepseek" to Triple("DeepSeek", "com.deepseek.chat", "https://chat.deepseek.com/")
    )

    private fun isAiAppInstalled(pkg: String): Boolean {
        return try { packageManager.getLaunchIntentForPackage(pkg) != null } catch (_: Exception) { false }
    }

    private fun escJsonStr(s: String): String = s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", " ")
    private fun launchAiPlatformInternal(platform: String, promptText: String): String {
        val plain = launchAiPlatformMsg(platform, promptText)
        return "{\"ok\":true,\"msg\":\"" + escJsonStr(plain) + "\"}"
    }

    private fun launchAiPlatformMsg(platform: String, promptText: String): String {
        try { copyText(promptText, null, true) } catch (_: Exception) {}
        if (platform == "wenxin") {
            return try {
                val u = Uri.parse("https://yiyan.baidu.com/")
                startActivity(Intent(Intent.ACTION_VIEW, u))
                "已复制共享提示词并打开百度文心网页，在网页输入框粘贴发送即可"
            } catch (e: Exception) {
                "未找到可用浏览器打开文心网页，提示词已复制"
            }
        }
        val info = AI_PLATFORMS[platform] ?: AI_PLATFORMS["doubao"]!!
        val key = if (AI_PLATFORMS.containsKey(platform)) platform else "doubao"
        if (isAiAppInstalled(info.second)) {
            // 优先 ACTION_SEND 把提示词直接递交给目标 APP 输入框；不支持则回退普通启动
            try {
                val s = Intent(Intent.ACTION_SEND)
                s.type = "text/plain"
                s.putExtra(Intent.EXTRA_SUBJECT, "病历文书草稿")
                s.putExtra(Intent.EXTRA_TEXT, promptText)
                s.setPackage(info.second)
                s.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                startActivity(s)
                return "已打开" + info.first + "并尝试直接填入提示词；如未自动显示，请长按输入框粘贴（提示词已复制到剪贴板）"
            } catch (_: Exception) {
                val l = packageManager.getLaunchIntentForPackage(info.second)
                if (l != null) {
                    try { startActivity(l) } catch (_: Exception) {}
                    return "已复制提示词并打开" + info.first + "APP，请粘贴后发送"
                }
            }
        }
        // 未安装该 APP：回退打开官方网页
        return try {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(info.third)))
            "未安装" + info.first + "APP，已改为打开其网页版并复制提示词（粘贴发送即可）"
        } catch (e: Exception) {
            "未安装" + info.first + "且无可用浏览器，提示词已复制"
        }
    }

    inner class MedMigrationBridge {
        private var outputUri: Uri? = null
        private var outputStream: OutputStream? = null
        private var legacyFile: java.io.File? = null

        @Synchronized
        @JavascriptInterface
        fun beginSave(fileName: String): String {
            return try {
                val safeName = fileName.trim().ifBlank { "medrecord-migration.json" }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val values = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                        put(MediaStore.Downloads.MIME_TYPE, "application/json")
                        put(MediaStore.Downloads.IS_PENDING, 1)
                    }
                    val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                        ?: return migrationJson(false, msg = "无法在下载目录创建文件")
                    outputUri = uri
                    outputStream = contentResolver.openOutputStream(uri, "w")
                } else {
                    @Suppress("DEPRECATION")
                    val dir = android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_DOWNLOADS)
                    if (!dir.exists()) dir.mkdirs()
                    val file = java.io.File(dir, safeName)
                    legacyFile = file
                    outputUri = Uri.fromFile(file)
                    outputStream = java.io.FileOutputStream(file)
                }
                migrationJson(true, fileName = safeName, path = outputUri?.toString().orEmpty())
            } catch (e: Exception) {
                migrationJson(false, msg = e.message ?: "创建迁移文件失败")
            }
        }

        @Synchronized
        @JavascriptInterface
        fun appendSave(base64Chunk: String): String {
            return try {
                val out = outputStream ?: throw IllegalStateException("文件尚未开始写入")
                out.write(Base64.decode(base64Chunk, Base64.DEFAULT))
                migrationJson(true)
            } catch (e: Exception) {
                migrationJson(false, msg = e.message ?: "写入迁移文件失败")
            }
        }

        @Synchronized
        @JavascriptInterface
        fun finishSave(): String {
            return try {
                outputStream?.flush()
                outputStream?.close()
                outputStream = null
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && outputUri != null) {
                    val values = ContentValues().apply { put(MediaStore.Downloads.IS_PENDING, 0) }
                    contentResolver.update(outputUri!!, values, null, null)
                }
                val path = outputUri?.toString().orEmpty()
                outputUri = null
                legacyFile = null
                migrationJson(true, path = path)
            } catch (e: Exception) {
                try { outputStream?.close() } catch (_: Exception) {}
                outputStream = null
                migrationJson(false, msg = e.message ?: "完成迁移文件失败")
            }
        }

        @Synchronized
        @JavascriptInterface
        fun cancelSave() {
            try { outputStream?.close() } catch (_: Exception) {}
            outputStream = null
            outputUri = null
            legacyFile = null
        }

        private fun migrationJson(
            ok: Boolean,
            msg: String? = null,
            fileName: String? = null,
            path: String? = null
        ): String {
            val json = JSONObject()
            json.put("ok", ok)
            if (msg != null) json.put("msg", msg)
            if (fileName != null) json.put("fileName", fileName)
            if (path != null) json.put("path", path)
            return json.toString()
        }

        @JavascriptInterface
        fun listFiles(): String {
            val arr = JSONArray()
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val projection = arrayOf(
                        MediaStore.Downloads._ID,
                        MediaStore.Downloads.DISPLAY_NAME,
                        MediaStore.Downloads.SIZE,
                        MediaStore.Downloads.DATE_MODIFIED
                    )
                    contentResolver.query(
                        MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                        projection,
                        "${MediaStore.Downloads.DISPLAY_NAME} LIKE ?",
                        arrayOf("medrecord-migration-%"),
                        "${MediaStore.Downloads.DATE_MODIFIED} DESC"
                    )?.use { c ->
                        val idIdx = c.getColumnIndexOrThrow(MediaStore.Downloads._ID)
                        val nameIdx = c.getColumnIndexOrThrow(MediaStore.Downloads.DISPLAY_NAME)
                        val sizeIdx = c.getColumnIndexOrThrow(MediaStore.Downloads.SIZE)
                        val dateIdx = c.getColumnIndexOrThrow(MediaStore.Downloads.DATE_MODIFIED)
                        while (c.moveToNext()) {
                            val uri = Uri.withAppendedPath(MediaStore.Downloads.EXTERNAL_CONTENT_URI, c.getLong(idIdx).toString())
                            arr.put(JSONObject()
                                .put("name", c.getString(nameIdx))
                                .put("size", c.getLong(sizeIdx))
                                .put("date", c.getLong(dateIdx) * 1000L)
                                .put("uri", uri.toString()))
                        }
                    }
                } else {
                    @Suppress("DEPRECATION")
                    val dir = android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_DOWNLOADS)
                    dir.listFiles { f -> f.isFile && f.name.startsWith("medrecord-migration-") }
                        ?.sortedByDescending { it.lastModified() }
                        ?.forEach { f ->
                            arr.put(JSONObject()
                                .put("name", f.name)
                                .put("size", f.length())
                                .put("date", f.lastModified())
                                .put("path", f.absolutePath))
                        }
                }
            } catch (_: Exception) {}
            return arr.toString()
        }

        @JavascriptInterface
        fun readFile(nameOrUri: String): String {
            return try {
                val text = if (nameOrUri.startsWith("content://")) {
                    contentResolver.openInputStream(Uri.parse(nameOrUri))?.use { it.readBytes().toString(Charsets.UTF_8) } ?: ""
                } else if (nameOrUri.startsWith("/")) {
                    java.io.File(nameOrUri).readText(Charsets.UTF_8)
                } else {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        val uri = findDownloadUri(nameOrUri)
                        contentResolver.openInputStream(uri)?.use { it.readBytes().toString(Charsets.UTF_8) } ?: ""
                    } else {
                        @Suppress("DEPRECATION")
                        val dir = android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_DOWNLOADS)
                        java.io.File(dir, nameOrUri).readText(Charsets.UTF_8)
                    }
                }
                text
            } catch (e: Exception) {
                ""
            }
        }

        @JavascriptInterface
        fun importLatest(): Boolean {
            return try {
                val files = listFiles()
                val arr = JSONArray(files)
                if (arr.length() == 0) return false
                val first = arr.getJSONObject(0)
                val locator = first.optString("uri").ifBlank { first.optString("path") }
                val text = readFile(locator)
                if (text.isBlank()) return false
                runOnUiThread {
                    webView?.evaluateJavascript(
                        "window.__medImportMigrationText && window.__medImportMigrationText(${JSONObject.quote(text)});",
                        null
                    )
                }
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun pickFile() {
            runOnUiThread {
                try {
                    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "application/json"
                        putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("application/json", "text/plain", "*/*"))
                    }
                    startActivityForResult(intent, pickMigrationRequestCode)
                } catch (_: Exception) {}
            }
        }

        private fun findDownloadUri(name: String): Uri {
            var result: Uri? = null
            contentResolver.query(
                MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                arrayOf(MediaStore.Downloads._ID),
                "${MediaStore.Downloads.DISPLAY_NAME} = ?",
                arrayOf(name),
                "${MediaStore.Downloads.DATE_MODIFIED} DESC"
            )?.use { c ->
                if (c.moveToFirst()) {
                    result = Uri.withAppendedPath(MediaStore.Downloads.EXTERNAL_CONTENT_URI, c.getLong(0).toString())
                }
            }
            return result ?: throw java.io.FileNotFoundException(name)
        }
    }

    inner class MedBtBridge {
        @JavascriptInterface
        fun isBridgeReady(): Boolean = true

        @JavascriptInterface
        fun statusJson(): String {
            val conn = bt.connected
            val name = if (conn) bt.deviceName else ""
            val send = try { bt.sendingState() } catch (_: Exception) { false }
            return "{\"connected\":$conn,\"device\":\"${name.replace("\"", "")}\",\"sending\":$send}"
        }

        @JavascriptInterface
        fun readClipboard(): String {
            return readSysClipboard()
        }


        @JavascriptInterface
        fun getInstalledAiJson(): String {
            val pkgs = linkedMapOf(
                "doubao" to "com.larus.nova",
                "qianwen" to "com.aliyun.tongyi",
                "yuanbao" to "com.tencent.hunyuan.app.chat",
                "deepseek" to "com.deepseek.chat"
            )
            val sb = StringBuilder("{")
            var first = true
            for ((k, p) in pkgs) {
                val installed = try { packageManager.getLaunchIntentForPackage(p) != null } catch (_: Exception) { false }
                if (!first) sb.append(",")
                first = false
                sb.append("\"").append(k).append("\":").append(installed)
            }
            sb.append(",\"wenxin\":true}")
            return sb.toString()
        }

        @JavascriptInterface
        fun launchAiApp(platform: String, promptText: String): String {
            val res = java.util.concurrent.atomic.AtomicReference<String>("{\"ok\":false,\"msg\":\"打开失败\"}")
            val latch = java.util.concurrent.CountDownLatch(1)
            runOnUiThread {
                val msg = launchAiPlatformInternal(platform, promptText)
                res.set(msg)
                latch.countDown()
            }
            try { latch.await(3, java.util.concurrent.TimeUnit.SECONDS) } catch (_: Exception) {}
            return res.get()
        }

        @JavascriptInterface
        fun connectBt() {
            runOnUiThread {
                bt.close(silent = true)
                onPickBluetoothClick()
            }
        }

        @JavascriptInterface
        fun sendText(text: String, channel: String, altUnicode: Boolean): String {
            if (!isOfficialSignature()) return "{\"ok\":false,\"code\":\"SIG_GUARD\",\"msg\":\"安装包非官方签名，核心功能已锁定\"}"
            return requestSendViaBridge(text, channel, altUnicode)
        }

        @JavascriptInterface
        fun openUrl(url: String) {
            runOnUiThread {
                try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun getUpdateConfigJson(): String = updateManager.configJson()

        @JavascriptInterface
        fun startDownload(paramsJson: String): String = updateManager.startDownload(paramsJson)

        @JavascriptInterface
        fun cancelDownload() { updateManager.cancelDownload() }

        @JavascriptInterface
        fun requestNotifyPermission(): String = updateManager.requestNotifyPermission()

        @JavascriptInterface
        fun installDownload(fileName: String): String = updateManager.installDownload(fileName)

        @JavascriptInterface
        fun openUnknownSources() { updateManager.openUnknownSources() }

        @JavascriptInterface
        fun exitApp() { updateManager.exitApp() }
    }

    /**
     * code193: synchronous chunked reader for files inside APK assets.
     * Some WebView versions block fetch() from file:///android_asset with CORS/Failed to fetch.
     * JS assembles chunks and still performs ZIP parsing, SHA verification and IndexedDB import.
     */
    inner class MedAssetBridge {
        private val sizeCache = HashMap<String, Long>()

        private fun normalizeAssetName(name: String): String {
            var path = name.trim()
            if (path.startsWith("assets/")) path = path.substring("assets/".length)
            if (path.startsWith("/")) path = path.substring(1)
            // AAPT auto-gunzips *.gz assets on build; store ADR gzip bytes under .dat and map original name here.
            if (path == "drug-adr-20270102.1.jsonl.gz") path = "bundled-drug-adr-20270102.1.jsonl.dat"
            require(path.isNotEmpty() && !path.contains("..") && !path.contains("\\")) { "invalid asset name" }
            return path
        }

        @JavascriptInterface
        fun assetSize(name: String): Long {
            if (!isOfficialSignature()) return 0L
            val path = normalizeAssetName(name)
            sizeCache[path]?.let { return it }
            val size = assets.open(path).use { input ->
                var total = 0L
                val buf = ByteArray(64 * 1024)
                while (true) {
                    val n = input.read(buf)
                    if (n <= 0) break
                    total += n
                }
                total
            }
            sizeCache[path] = size
            return size
        }

        @JavascriptInterface
        fun readAssetChunk(name: String, offset: Long, length: Int): String? {
            if (!isOfficialSignature()) return null
            val path = normalizeAssetName(name)
            if (offset < 0L || length <= 0 || length > 512 * 1024) return null
            return assets.open(path).use { input ->
                var skipped = 0L
                while (skipped < offset) {
                    val skippedNow = input.skip(offset - skipped)
                    if (skippedNow <= 0L) {
                        val b = input.read()
                        if (b < 0) break
                        skipped++
                    } else {
                        skipped += skippedNow
                    }
                }
                if (skipped < offset) return null
                val buffer = ByteArray(length)
                var totalRead = 0
                while (totalRead < length) {
                    val count = input.read(buffer, totalRead, length - totalRead)
                    if (count < 0) break
                    totalRead += count
                }
                if (totalRead <= 0) ""
                else Base64.encodeToString(buffer.copyOf(totalRead), Base64.NO_WRAP)
            }
        }
    }

    /**
     * Stable public bridge for the in-app update center. Keep this object separate from
     * MedBtBridge so existing Bluetooth/clipboard/URL calls are not coupled to update state.
     */
    inner class MedUpdateBridge {
        @JavascriptInterface
        fun isBridgeReady(): Boolean = true

        @JavascriptInterface
        fun getConfigJson(): String = updateManager.configJson()

        @JavascriptInterface
        fun getUpdateStateJson(): String = updateManager.stateJson()

        @JavascriptInterface
        fun getStartupDiagJson(): String {
            val o = JSONObject()
            o.put("versionCode", BuildConfig.VERSION_CODE)
            o.put("versionName", BuildConfig.VERSION_NAME)
            o.put("model", Build.MODEL)
            o.put("sdkInt", Build.VERSION.SDK_INT)
            o.put("webPageFinished", webPageFinished)
            o.put("splashHidden", splashHidden)
            o.put("lastPageUrl", lastPageUrl)
            val spEvents = getSharedPreferences("med_native_startup", Context.MODE_PRIVATE).getString("events", "") ?: ""
            val known = HashSet<String>()
            spEvents.split("\n").forEach { if (it.isNotBlank()) known.add(it) }
            val allLines = ArrayList<String>()
            if (spEvents.isNotBlank()) allLines.addAll(spEvents.split("\n").filter { it.isNotBlank() })
            synchronized(nativeStartupEvents) {
                for (l in nativeStartupEvents) { if (!known.contains(l)) allLines.add(l) }
            }
            o.put("events", allLines.joinToString("\n"))
            o.put("health", watchdogHealthLog.toString())
            o.put("updateState", updateManager.stateJson())
            return o.toString()
        }

        @JavascriptInterface
        fun clearCacheAndOpenLocalMain(): String {
            runOnUiThread {
                try {
                    webView?.clearCache(true)
                    webPageFinished = false
                    slowLoadDialogShown = false
                    blankRecoveryDialog?.dismiss()
                    renderWatchdogDialog?.dismiss()
                    webView?.loadUrl("file:///android_asset/medical-record-v541.html?clean=" + System.currentTimeMillis())
                } catch (_: Throwable) {}
            }
            return "ok"
        }

        @JavascriptInterface
        fun openLocalMainNow(): String {
            runOnUiThread {
                try {
                    webPageFinished = false
                    slowLoadDialogShown = false
                    blankRecoveryDialog?.dismiss()
                    renderWatchdogDialog?.dismiss()
                    webView?.loadUrl("file:///android_asset/medical-record-v541.html?open=" + System.currentTimeMillis())
                } catch (_: Throwable) {}
            }
            return "ok"
        }

        @JavascriptInterface
        fun startDownload(paramsJson: String): String = updateManager.startDownload(paramsJson)

        @JavascriptInterface
        fun cancelDownload() { updateManager.cancelDownload() }

        @JavascriptInterface
        fun openBrowserDownload(url: String): String {
            // v54140: 更新一律走应用内原生下载器，不再打开外部浏览器
            return JSONObject().put("ok", false).put("msg", "已关闭外部浏览器下载，请在更新窗口内直接点击「立即更新/重试下载」").toString()
        }
        @JavascriptInterface
        fun requestNotifyPermission(): String = updateManager.requestNotifyPermission()

        @JavascriptInterface
        fun installDownload(fileName: String): String = updateManager.installDownload(fileName)

        @JavascriptInterface
        fun openUnknownSources() { updateManager.openUnknownSources() }

        @JavascriptInterface
        fun exitApp() { updateManager.exitApp() }

        @JavascriptInterface
        fun getModuleStateJson(): String = moduleManager.statusJson()

        @JavascriptInterface
        fun startModuleDownload(paramsJson: String): String = moduleManager.startDownload(paramsJson)

        @JavascriptInterface
        fun cancelModuleDownload(id: String): String = moduleManager.cancelDownload(id)

        @JavascriptInterface
        fun pickModuleFile(id: String): String = moduleManager.pickModuleFile(id)

        @JavascriptInterface
        fun commitPickedModule(paramsJson: String): String = moduleManager.commitPickedModule(paramsJson)

        @JavascriptInterface
        fun discardPickedModule(stageKey: String): String = moduleManager.discardPicked(stageKey)

        @JavascriptInterface
        fun copyModuleToDownloads(paramsJson: String): String = moduleManager.copyToDownloads(paramsJson)

        @JavascriptInterface
        fun getModuleFileUri(paramsJson: String): String = moduleManager.moduleFileUri(paramsJson)

        @JavascriptInterface
        fun reportModuleImportResult(paramsJson: String): String = moduleManager.reportImportResult(paramsJson)

        @JavascriptInterface
        fun rollbackModule(paramsJson: String): String = moduleManager.rollbackModule(paramsJson)

        @JavascriptInterface
        fun pickApkFile(): String = moduleManager.pickApkFile()

        @JavascriptInterface
        fun importApkFromUri(uri: String): String = updateManager.importApkFromUri(uri)
    }

    /**
     * code195: 客服联系面板桥。仅在用户点击时执行剪贴板复制、系统分享或 QQ 临时会话跳转；
     * 不提供任何自动上传接口，不读取/上报病历或患者数据。
     */

    // MedLicenseBridgeLoadedGuard: 原生防二次打包签名校验 + 防回拨试用期时钟
    @Volatile private var cachedOfficialSig: Boolean? = null
    private fun officialCertDigest(): String {
        return arrayOf("4eebeb77f79f0f3c", "2e2ac5899e5cb5e4", "2571f986c794dc02", "d742677173e22ff1").joinToString("")
    }
    fun isOfficialSignature(): Boolean {
        cachedOfficialSig?.let { return it }
        val ok = try {
            if (packageName != "com.medtool.record") false else {
                val sha = java.security.MessageDigest.getInstance("SHA-256")
                val certs: Array<out android.content.pm.Signature> = if (android.os.Build.VERSION.SDK_INT >= 28) {
                    val pi = packageManager.getPackageInfo(packageName, android.content.pm.PackageManager.GET_SIGNING_CERTIFICATES)
                    pi.signingInfo?.apkContentsSigners ?: emptyArray()
                } else {
                    @Suppress("DEPRECATION")
                    val piOld = packageManager.getPackageInfo(packageName, android.content.pm.PackageManager.GET_SIGNATURES)
                    @Suppress("DEPRECATION")
                    piOld.signatures ?: emptyArray()
                }
                var found = false
                for (c in certs) {
                    val hex = sha.digest(c.toByteArray()).joinToString("") { "%02x".format(it) }
                    if (hex.equals(officialCertDigest(), ignoreCase = true)) found = true
                }
                found
            }
        } catch (_: Throwable) { false }
        cachedOfficialSig = ok
        return ok
    }

    inner class MedLicenseBridge {
        @JavascriptInterface
        fun getLicenseStateJson(): String {
            return try {
                val prefs = getSharedPreferences("medtool_license_guard_v1", Context.MODE_PRIVATE)
                val now = System.currentTimeMillis()
                var first = prefs.getLong("first_ts", 0L)
                if (first <= 0L) {
                    first = now
                    prefs.edit().putLong("first_ts", first).apply()
                }
                val prevMax = prefs.getLong("max_seen_ts", first)
                val maxSeen = if (now > prevMax) now else prevMax
                if (maxSeen != prevMax) prefs.edit().putLong("max_seen_ts", maxSeen).apply()
                org.json.JSONObject()
                    .put("ok", true)
                    .put("sigOk", isOfficialSignature())
                    .put("pkg", packageName)
                    .put("firstTs", first)
                    .put("maxSeenTs", maxSeen)
                    .put("nowMs", now)
                    .put("elapsedMs", android.os.SystemClock.elapsedRealtime())
                    .toString()
            } catch (_: Throwable) {
                "{\"ok\":false}"
            }
        }

        @JavascriptInterface
        fun openExternalUrl(url: String): Boolean {
            return try {
                val u = Uri.parse(url)
                val host = (u.host ?: "").lowercase()
                if (u.scheme != "https" || !(host == "mobile.yangkeduo.com" || host.endsWith(".yangkeduo.com"))) false
                else {
                    startActivity(Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                    true
                }
            } catch (_: Throwable) { false }
        }
    }

    inner class MedSupportBridge {
        @JavascriptInterface
        fun isBridgeReady(): Boolean = true

        @JavascriptInterface
        fun getConfigJson(): String {
            return try {
                org.json.JSONObject()
                    .put("qq", BuildConfig.SUPPORT_QQ)
                    .put("wechat", BuildConfig.SUPPORT_WECHAT)
                    .put("email", BuildConfig.SUPPORT_EMAIL)
                    .put("phone", BuildConfig.SUPPORT_PHONE)
                    .toString()
            } catch (_: Exception) {
                "{}"
            }
        }

        @JavascriptInterface
        fun copyText(text: String): String {
            val result = java.util.concurrent.atomic.AtomicReference("error:unknown")
            val latch = java.util.concurrent.CountDownLatch(1)
            runOnUiThread {
                try {
                    val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                    cm.setPrimaryClip(android.content.ClipData.newPlainText("med-support", text))
                    result.set("ok")
                } catch (e: Exception) {
                    result.set("error:${e.message}")
                } finally {
                    latch.countDown()
                }
            }
            try { latch.await(3, java.util.concurrent.TimeUnit.SECONDS) } catch (_: Exception) {}
            return result.get()
        }

        @JavascriptInterface
        fun shareText(text: String): String {
            val result = java.util.concurrent.atomic.AtomicReference("error:unknown")
            val latch = java.util.concurrent.CountDownLatch(1)
            runOnUiThread {
                try {
                    val intent = Intent(Intent.ACTION_SEND).apply {
                        type = "text/plain"
                        putExtra(Intent.EXTRA_TEXT, text)
                    }
                    startActivity(Intent.createChooser(intent, "发送设备申请码"))
                    result.set("started")
                } catch (e: Exception) {
                    result.set("error:${e.message}")
                } finally {
                    latch.countDown()
                }
            }
            try { latch.await(3, java.util.concurrent.TimeUnit.SECONDS) } catch (_: Exception) {}
            return result.get()
        }

        @JavascriptInterface
        fun openQq(uin: String, requestCode: String): String {
            val result = java.util.concurrent.atomic.AtomicReference("no_app")
            val latch = java.util.concurrent.CountDownLatch(1)
            runOnUiThread {
                try {
                    // 用户主动点击 QQ 按钮：先把申请码写入剪贴板，再依次尝试 QQ 临时会话协议。
                    try {
                        val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                        cm.setPrimaryClip(android.content.ClipData.newPlainText("med-device-request", requestCode))
                    } catch (_: Exception) {}
                    val enc = java.net.URLEncoder.encode(uin, "UTF-8")
                    val urls = listOf(
                        "mqqwpa://im/chat?chat_type=wpa&uin=$enc&version=1&src_type=web&web_src=oicqzone.com",
                        "tencent://message/?uin=$enc&Site=qq&Menu=yes"
                    )
                    var started = false
                    for (url in urls) {
                        try {
                            startActivity(Intent(Intent.ACTION_VIEW, android.net.Uri.parse(url)))
                            started = true
                            result.set("started:$url")
                            break
                        } catch (_: Exception) {
                            // 当前协议无应用处理，尝试下一个。
                        }
                    }
                    if (!started) result.set("no_app")
                } catch (e: Exception) {
                    result.set("error:${e.message}")
                } finally {
                    latch.countDown()
                }
            }
            try { latch.await(3, java.util.concurrent.TimeUnit.SECONDS) } catch (_: Exception) {}
            return result.get()
        }

        @JavascriptInterface
        fun openExternal(url: String): String {
            val lower = (url ?: "").lowercase()
            if (lower.contains(".apk") || lower.contains("release-manifest") || lower.contains("medtool-record-release")) {
                return "{\"ok\":false,\"blocked\":true,\"msg\":\"已拦截外部浏览器下载跳转，请使用应用内更新下载\"}"
            }
            val result = java.util.concurrent.atomic.AtomicReference("error:unknown")
            val latch = java.util.concurrent.CountDownLatch(1)
            runOnUiThread {
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, android.net.Uri.parse(url)))
                    result.set("started")
                } catch (e: Exception) {
                    result.set("error:${e.message}")
                } finally {
                    latch.countDown()
                }
            }
            try { latch.await(3, java.util.concurrent.TimeUnit.SECONDS) } catch (_: Exception) {}
            return result.get()
        }
    }

    private fun buildTab5Web(): View {
        val wrap = LinearLayout(this)
        wrap.orientation = LinearLayout.VERTICAL
        val toolRow = LinearLayout(this)
        toolRow.orientation = LinearLayout.HORIZONTAL
        toolRow.setBackgroundColor(Color.WHITE)
        toolRow.setPadding(dp(8), dp(4), dp(8), dp(4))
        val bReload = btn("刷新网页", Color.rgb(86, 101, 115))
        val bConn = btn("连接蓝牙", Color.rgb(23, 145, 98))
        val bEdit = btn("剪贴板/编辑", Color.WHITE, primary)
        toolRow.addView(bReload); toolRow.addView(bConn); toolRow.addView(bEdit)
        // v541 应用化验收：旧原生网页工具条不再占据首屏；蓝牙、剪贴板、刷新均在网页内完成。
        toolRow.visibility = View.GONE
        val w = WebView(this)
        w.settings.javaScriptEnabled = true
        w.settings.domStorageEnabled = true
        w.settings.allowFileAccess = true
        w.settings.allowFileAccessFromFileURLs = true
        w.settings.allowUniversalAccessFromFileURLs = true
        w.settings.cacheMode = android.webkit.WebSettings.LOAD_NO_CACHE
        w.settings.useWideViewPort = true
        w.settings.loadWithOverviewMode = true
        w.settings.textZoom = 100
        w.setInitialScale(100)
        w.settings.setSupportZoom(false)
        w.settings.builtInZoomControls = false
        w.settings.mediaPlaybackRequiresUserGesture = false
        w.setBackgroundColor(Color.WHITE)
        val startupPrefs = getSharedPreferences("med_native_startup", Context.MODE_PRIVATE)
        if (startupPrefs.getInt("lastAssetVersion", 0) != BuildConfig.VERSION_CODE) {
            try { w.clearCache(true) } catch (_: Exception) {}
            startupPrefs.edit().putInt("lastAssetVersion", BuildConfig.VERSION_CODE).apply()
        }
        // 部分新机型/新 WebView 的 GPU 合成层会出现 DOM 已就绪但画面全白；
        // 使用系统默认硬件加速合成（LAYER_TYPE_NONE）：避免超大 DOM 软件位图层在高分辨率手机引发内存暴涨。
        w.setLayerType(View.LAYER_TYPE_NONE, null)
        w.isVerticalScrollBarEnabled = false
        w.isHorizontalScrollBarEnabled = false
        w.overScrollMode = View.OVER_SCROLL_NEVER
        w.addJavascriptInterface(MedBtBridge(), "MedBtBridge")
        w.addJavascriptInterface(MedAssetBridge(), "MedAssetBridge")
        w.addJavascriptInterface(MedUpdateBridge(), "MedUpdateBridge")
        w.addJavascriptInterface(MedMigrationBridge(), "MedMigrationBridge")
        w.addJavascriptInterface(MedSupportBridge(), "MedSupportBridge")
        w.addJavascriptInterface(MedLicenseBridge(), "MedLicenseBridge")
        var v533FailedUrl = "https://ecn1fsty3kg1.doubao.link/app/app_17mqvd65h2e"
        w.addJavascriptInterface(object {
            @JavascriptInterface
            fun retryV533() {
                runOnUiThread { w.loadUrl(v533FailedUrl) }
            }
        }, "V533Retry")
        w.webViewClient = object : WebViewClient() {
            override fun onPageStarted(view: WebView?, url: String?, favicon: android.graphics.Bitmap?) {
                super.onPageStarted(view, url, favicon)
                webPageFinished = false
                lastPageUrl = url ?: ""
                blankAutoRecovered = false
                emergencyDialogShown = false
                emergencyFab?.visibility = View.GONE
                watchdogUserDismissed = false
                watchdogHardPassed = false
                lastKnownBodyUsable = false
                lastKnownPortalUsable = false
                renderWatchdogChecks = 0
                renderWatchdogProbeFailures = 0
                renderWatchdogShown = false
                cancelRenderWatchdog()
                runOnUiThread {
                    renderWatchdogDialog?.dismiss()
                    renderWatchdogDialog = null
                    blankRecoveryDialog?.dismiss()
                    blankRecoveryDialog = null
                }
                reportStartupDiag("page_started", url ?: "")
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                webPageFinished = true
                reportStartupDiag("page_finished", url ?: "")
                try {
                    injectAppShellCss(view)
                    view?.post {
                        try {
                            view.requestLayout()
                            view.invalidate()
                        } catch (_: Exception) {}
                    }
                } finally {
                    hideSplash()
                    view?.evaluateJavascript("window.__medBootForceShow && window.__medBootForceShow();", null)
                    // 冷启动立即静默检查更新：有新版立即弹窗，不受网页 24 小时节流限制
                    try {
                        mainHandler.postDelayed({
                            val wNow = webView
                            if (wNow != null && !isFinishing) {
                                wNow.evaluateJavascript(
                                    "(function(){try{if(!window.__v541UpdateCenter||typeof window.__v541UpdateCenter.checkUpdate!=='function')return;if(localStorage.getItem('__v541_auto_check_updates_v1')==='0')return;window.__v541UpdateCenter.checkUpdate({manual:false}).catch(function(){});}catch(e){}})()",
                                    null
                                )
                            }
                        }, 1600)
                    } catch (_: Throwable) {}
                    scheduleRenderWatchdog()
                }
            }

            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                super.onReceivedError(view, request, error)
                webPageFinished = true
                reportStartupDiag(
                    "received_error",
                    "code=${error.errorCode}; description=${error.description}; mainFrame=${request.isForMainFrame}; url=${request.url}"
                )
                hideSplash()
                if (request.isForMainFrame) {
                    val failedUrl = request.url?.toString() ?: "file:///android_asset/medical-record-v541.html"
                    v533FailedUrl = failedUrl
                    val localFailure = failedUrl.startsWith("file://", ignoreCase = true)
                    val title = if (localFailure) "应用页面未能打开" else "网络连接失败"
                    val message = if (localFailure) {
                        "本地工作台加载失败。请确认安装包完整，或重新安装当前版本；已保存在本机的病历和草稿不会因本提示被删除。"
                    } else {
                        "当前网络不可用或服务暂时无法访问。病历、草稿和本地数据仍保存在本机；恢复网络后可重新加载。"
                    }
                    val html = """<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:28px;background:#f6f8fb;color:#172033;font-family:-apple-system,'Microsoft YaHei',sans-serif">
<div style="max-width:420px;width:100%;background:#fff;border:1px solid #e2e8f0;border-radius:18px;padding:24px;box-shadow:0 10px 30px rgba(15,23,42,.08)">
<div style="width:54px;height:54px;border-radius:16px;background:#eff6ff;color:#1d4ed8;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:800;margin-bottom:16px">!</div>
<h3 style="margin:0 0 10px;font-size:20px">${title}</h3>
<p style="margin:0 0 20px;color:#64748b;font-size:14px;line-height:1.7">${message}</p>
<button onclick='V533Retry.retryV533()' style="width:100%;min-height:46px;border:0;border-radius:12px;background:#1e6fd9;color:#fff;font-size:15px;font-weight:700">重新加载</button>
</div>
</body></html>"""
                    view.loadDataWithBaseURL(null, html, "text/html", "utf-8", null)
                }
            }

            override fun onRenderProcessGone(view: WebView?, detail: RenderProcessGoneDetail?): Boolean {
                super.onRenderProcessGone(view, detail)
                webPageFinished = true
                reportStartupDiag("render_process_gone", "renderer exited; detail=${detail?.toString()}")
                hideSplash()
                if (!renderGoneAutoReloaded) {
                    renderGoneAutoReloaded = true
                    recordNativeEvent("render_gone_auto_reload", "auto reloading bundled main asset without blocking dialog")
                    view?.post {
                        try { view.loadUrl("file:///android_asset/medical-record-v541.html?autorec=" + System.currentTimeMillis()) } catch (_: Throwable) {}
                    }
                    return true
                }
                runOnUiThread {
                    AlertDialog.Builder(this@MainActivity)
                        .setTitle("网页渲染进程异常")
                        .setMessage("手机 WebView 内存或兼容层异常，导致页面无法继续显示。病历和草稿仍保存在本机；可先打开最小诊断页，或重新加载。")
                        .setPositiveButton("重新打开主页") { _, _ ->
                            webPageFinished = false
                            webView?.loadUrl("file:///android_asset/medical-record-v541.html?recover=" + System.currentTimeMillis())
                        }
                        .setNeutralButton("诊断页") { _, _ ->
                            webView?.loadUrl("file:///android_asset/startup-diag.html")
                        }
                        .setCancelable(false)
                        .show()
                }
                return true
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val u = request.url
                val scheme = u.scheme ?: ""
                val host = (u.host ?: "").lowercase()
                val pathLower = (u.path ?: "").lowercase()
                if (scheme == "medbt") { handleExternalIntent(Intent(Intent.ACTION_VIEW, u)); return true }
                if (scheme == "file" || scheme == "data" || scheme == "about") return false
                // v54140: 应用内更新相关链接一律拦截在 WebView/原生下载内，绝不外跳浏览器下载页
                if (host.endsWith("github.io") || host.endsWith("githubusercontent.com") || host == "github.com") {
                    if (pathLower.contains("medtool-record-release") || pathLower.endsWith(".apk") || pathLower.contains("release-manifest")) return true
                }
                if (host.endsWith("doubao.link") || host.endsWith("feishu.link")) return false
                // 其它 APK / 下载直链也禁止自动外抛浏览器
                if (pathLower.endsWith(".apk")) return true
                try { startActivity(Intent(Intent.ACTION_VIEW, u)) } catch (_: Exception) {}
                return true
            }
        }
        w.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView,
                callback: ValueCallback<Array<android.net.Uri>>,
                fileChooserParams: FileChooserParams
            ): Boolean {
                try {
                    try { filePathCallback?.onReceiveValue(null) } catch (_: Throwable) {}
                    filePathCallback = callback
                    val accept = (fileChooserParams.acceptTypes ?: emptyArray()).joinToString(",").lowercase()
                    val isImageOnly = accept.isBlank() || accept.contains("image") || fileChooserParams.isCaptureEnabled
                    val picker = Intent(Intent.ACTION_GET_CONTENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = if (isImageOnly) "image/*" else (accept.split(",").firstOrNull()?.trim()?.takeIf { it.isNotBlank() } ?: "*/*")
                        putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                    }
                    val initial = ArrayList<Intent>()
                    if (isImageOnly) {
                        try {
                            val dir = java.io.File(cacheDir, "ocr_shots").apply { mkdirs() }
                            val f = java.io.File(dir, "ocr_" + System.currentTimeMillis() + ".jpg")
                            val camUri = Uri.Builder()
                                .scheme("content")
                                .authority(packageName + ".updatefileprovider")
                                .appendPath("ocr-cache")
                                .appendPath(f.name)
                                .build()
                            ocrCameraUri = camUri
                            val camIntent = Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
                                putExtra(MediaStore.EXTRA_OUTPUT, camUri)
                                clipData = android.content.ClipData.newRawUri("image", camUri)
                                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
                            }
                            if (camIntent.resolveActivity(packageManager) != null) {
                                initial.add(camIntent)
                                try {
                                    for (ri in packageManager.queryIntentActivities(camIntent, 0)) {
                                        grantUriPermission(ri.activityInfo.packageName, camUri, Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
                                    }
                                } catch (_: Throwable) {}
                            }
                        } catch (_: Throwable) {}
                    }
                    val chooser = Intent.createChooser(picker, if (isImageOnly) "拍照或选择照片（可多选）" else "选择文件").apply {
                        if (initial.isNotEmpty()) putExtra(Intent.EXTRA_INITIAL_INTENTS, initial.toTypedArray())
                    }
                    startActivityForResult(chooser, fileChooserReqCode)
                    return true
                } catch (_: Throwable) {
                    try { filePathCallback?.onReceiveValue(null) } catch (_: Throwable) {}
                    filePathCallback = null
                    return false
                }
            }

            override fun onConsoleMessage(consoleMessage: android.webkit.ConsoleMessage?): Boolean {
                val msg = consoleMessage ?: return false
                val js = "try { window.__medNativeConsole && window.__medNativeConsole(${JSONObject.quote(msg.message())}, ${JSONObject.quote(msg.sourceId())}, ${msg.lineNumber()}); } catch (e) {}"
                w.evaluateJavascript(js, null)
                return true
            }

            override fun onCreateWindow(view: WebView, isDialog: Boolean, isUserGesture: Boolean, resultMsg: Message): Boolean {
                val transport = resultMsg.obj as WebView.WebViewTransport
                val tmp = WebView(view.context)
                tmp.webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(v: WebView, req: WebResourceRequest): Boolean {
                        val uu = req.url
                        val pp = (uu.path ?: "").lowercase()
                        val hh = (uu.host ?: "").lowercase()
                        if (uu.scheme == "file" || uu.scheme == "data" || uu.scheme == "about") return false
                        if (pp.endsWith(".apk") || pp.contains("release-manifest") || (hh.endsWith("github.io") && pp.contains("medtool-record-release"))) return true
                        try { startActivity(Intent(Intent.ACTION_VIEW, uu)) } catch (_: Exception) {}
                        return true
                    }
                }
                transport.webView = tmp
                resultMsg.sendToTarget()
                return true
            }

            override fun onJsAlert(
                view: WebView?,
                url: String?,
                message: String?,
                result: JsResult?
            ): Boolean {
                if (isFinishing) {
                    result?.cancel()
                    return true
                }
                var finished = false
                AlertDialog.Builder(this@MainActivity)
                    .setTitle("提示")
                    .setMessage(message.orEmpty())
                    .setPositiveButton("确定") { dialog, _ ->
                        dialog.dismiss()
                        if (!finished) {
                            finished = true
                            result?.confirm()
                        }
                    }
                    .setOnCancelListener {
                        if (!finished) {
                            finished = true
                            result?.cancel()
                        }
                    }
                    .show()
                return true
            }

            override fun onJsConfirm(
                view: WebView?,
                url: String?,
                message: String?,
                result: JsResult?
            ): Boolean {
                if (isFinishing) {
                    result?.cancel()
                    return true
                }
                var finished = false
                AlertDialog.Builder(this@MainActivity)
                    .setTitle("请确认")
                    .setMessage(message.orEmpty())
                    .setPositiveButton("确定") { dialog, _ ->
                        dialog.dismiss()
                        if (!finished) {
                            finished = true
                            result?.confirm()
                        }
                    }
                    .setNegativeButton("取消") { dialog, _ ->
                        dialog.dismiss()
                        if (!finished) {
                            finished = true
                            result?.cancel()
                        }
                    }
                    .setOnCancelListener {
                        if (!finished) {
                            finished = true
                            result?.cancel()
                        }
                    }
                    .show()
                return true
            }
        }
        try { updateManager.resumeInterruptedDownload() } catch (_: Throwable) {}
        w.loadUrl("file:///android_asset/medical-record-v541.html")
        wrap.addView(w, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        webView = w
        bReload.setOnClickListener { w.reload() }
        bConn.setOnClickListener { onPickBluetoothClick() }
        bEdit.setOnClickListener { switchTab(1) }
        return wrap
    }

    private fun handleExternalIntent(it: Intent?) {
        if (it == null) return
        var text: String? = null
        var channel = "clip"
        var autoSend = false
        try {
            val d = it.data
            if (d != null && d.scheme == "medbt") {
                text = d.getQueryParameter("text")
                channel = d.getQueryParameter("ch") ?: "clip"
                autoSend = d.getQueryParameter("auto") != "0"
            }
            if (d != null && d.scheme == "medbt" && d.host == "ai") {
                val pf = d.getQueryParameter("platform") ?: "doubao"
                val tx = d.getQueryParameter("text") ?: readSysClipboard()
                if (tx.isNotBlank()) {
                    runOnUiThread {
                        switchTab(4)
                        toast("正在打开所选 AI 应用…")
                        val msg = launchAiPlatformMsg(pf, tx)
                        toast(msg)
                    }
                }
                return
            }
            if (it.action == Intent.ACTION_SEND) {
                val s = it.getStringExtra(Intent.EXTRA_TEXT)
                if (!s.isNullOrBlank()) { text = s; autoSend = false }
            }
            if (text.isNullOrBlank()) text = it.getStringExtra(Intent.EXTRA_TEXT)
            if (d != null && d.scheme == "medbt" && d.getQueryParameter("useClip") == "1") {
                val ct = readSysClipboard()
                if (ct.isNotBlank()) text = ct
            }
        } catch (_: Exception) {}
        if (text.isNullOrBlank()) return
        val finalText = text!!
        runOnUiThread {
            if (autoSend) {
                toast("收到病历正文，正在准备蓝牙发送…")
                requestSendViaBridge(finalText, channel, false)
            } else {
                copyText(finalText, "已复制到剪贴板，可在病历正文或蓝牙发送区粘贴")
            }
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        super.onDestroy()
        try { bt.close() } catch (_: Exception) {}
        try { executor.shutdown() } catch (_: Exception) {}
    }
}

object HandlerHelper {
    fun runDelayed(ms: Long, block: () -> Unit) {
        android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(block, ms)
    }
}
