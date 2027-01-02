(function () {
  "use strict";
  if (window.__medDiagInstalled) return;
  window.__medDiagInstalled = true;

  // Hard render gate shared by all startup diagnostic layers. A completed
  // interactive/complete document with a visible, sized body or portal root
  // is a usable page; transient probe errors must never resurrect a mask.
  window.__medPageRenderUsable = function () {
    try {
      var rs = document.readyState;
      if (rs !== "interactive" && rs !== "complete") return false;
      function usable(el) {
        if (!el || !el.getBoundingClientRect || !window.getComputedStyle) return false;
        var cs = window.getComputedStyle(el);
        if (!cs || cs.display === "none" || cs.visibility === "hidden") return false;
        if (parseFloat(cs.opacity) <= 0.01) return false;
        var r = el.getBoundingClientRect();
        return !!(r && r.width > 0 && r.height > 0);
      }
      if (usable(document.body)) return true;
      var selectors = [
        "#portalHeader", "#homePortalNav", "#pageList", "#home",
        "[data-portal-root]", ".portal-root", "#portalRoot", "[id$='Portal']"
      ];
      for (var i = 0; i < selectors.length; i++) {
        var nodes = document.querySelectorAll(selectors[i]);
        for (var j = 0; j < nodes.length; j++) {
          if (usable(nodes[j])) return true;
        }
      }
      return false;
    } catch (e) {
      return false;
    }
  };

  var NAV_START = (window.performance && performance.timing && performance.timing.navigationStart) || Date.now();
  var state = {
    version: "5.41.27（193）",
    startedAt: new Date(NAV_START).toISOString(),
    url: String(location.href || ""),
    ua: String(navigator.userAgent || ""),
    language: String(navigator.language || ""),
    screen: (window.screen && window.screen.width + "x" + window.screen.height + " dpr=" + window.devicePixelRatio) || "",
    stages: { headScript: true, domContentLoaded: false, load: false, readystate: "loading" },
    errors: [],
    fatalErrors: [],
    logs: [],
    native: [],
    nativeDialogs: [],
    healthChecks: [],
    storage: { localStorage: "检测中", sessionStorage: "检测中", indexedDB: "检测中" },
    bootGate: {},
    body: {},
    portal: {},
    timing: {}
  };
  var panel = null, banner = null, pre = null, timer = null, softEntry = null;
  window.__medDiagState = state;
  window.__medDiagnosticUserPinned = false;

  function safe(v) {
    try {
      if (v === null || v === undefined) return "";
      if (v instanceof Error) return v.stack || v.message;
      if (typeof v === "object") return JSON.stringify(v, null, 2);
      return String(v);
    } catch (e) { return "[unstringable]"; }
  }
  function elapsed() { return Date.now() - NAV_START; }
  function portalReadyNow() {
    try {
      var p = document.getElementById("portalHeader");
      return !!(p && p.offsetParent !== null);
    } catch (e) { return false; }
  }
  function addLog(level, msg, extra) {
    try {
      state.logs.push({ at: elapsed(), level: level, message: safe(msg), extra: extra ? safe(extra) : "" });
      if (state.logs.length > 80) state.logs.shift();
    } catch (e) {}
  }
  function addError(kind, message, source, line, col, stack, fatal) {
    var item = {
      at: elapsed(), kind: kind, message: safe(message), source: safe(source),
      line: line || 0, col: col || 0, stack: safe(stack), fatal: !!fatal
    };
    state.errors.push(item);
    if (state.errors.length > 20) state.errors.shift();
    if (fatal) {
      state.fatalErrors.push(item);
      if (state.fatalErrors.length > 10) state.fatalErrors.shift();
    }
    try { window.__medBootErrors = state.errors; } catch (e) {}
    addLog("error", kind + ": " + item.message, item.source + ":" + item.line);
    render();
  }
  function collect() {
    try {
      state.url = String(location.href || "");
      state.elapsedMs = elapsed();
      state.stages.readystate = document.readyState;
      if (window.performance && performance.timing) {
        state.timing = {
          domLoading: performance.timing.domLoading,
          domContentLoaded: performance.timing.domContentLoadedEventEnd,
          loadEventEnd: performance.timing.loadEventEnd,
          responseEnd: performance.timing.responseEnd
        };
      }
      var html = document.documentElement;
      state.bootGate = {
        className: html ? String(html.className || "") : "",
        hasClass: !!(html && html.classList && html.classList.contains("boot-gate-v384"))
      };
      var body = document.body;
      if (body) {
        var cs = window.getComputedStyle(body);
        var r = body.getBoundingClientRect();
        state.body = {
          visibility: cs.visibility, display: cs.display, opacity: cs.opacity,
          width: Math.round(r.width), height: Math.round(r.height),
          childCount: body.children ? body.children.length : 0,
          inlineVisibility: body.style.visibility || ""
        };
      }
      var p = document.getElementById("portalHeader");
      if (p) {
        var pr = p.getBoundingClientRect();
        state.portal = {
          exists: true, offsetParent: !!p.offsetParent,
          width: Math.round(pr.width), height: Math.round(pr.height),
          visibility: window.getComputedStyle(p).visibility,
          display: window.getComputedStyle(p).display
        };
      } else {
        state.portal = { exists: false, offsetParent: false };
      }
    } catch (e) { addLog("warn", "collect failed", e); }
  }
  function storageProbe() {
    try {
      localStorage.setItem("__med_diag_test__", "ok");
      state.storage.localStorage = localStorage.getItem("__med_diag_test__") === "ok" ? "可用" : "读写异常";
      localStorage.removeItem("__med_diag_test__");
    } catch (e) { state.storage.localStorage = "异常：" + (e.message || e); }
    try {
      sessionStorage.setItem("__med_diag_test__", "ok");
      state.storage.sessionStorage = sessionStorage.getItem("__med_diag_test__") === "ok" ? "可用" : "读写异常";
      sessionStorage.removeItem("__med_diag_test__");
    } catch (e) { state.storage.sessionStorage = "异常：" + (e.message || e); }
    try {
      var req = window.indexedDB.open("med_diag_probe_v1", 1);
      req.onsuccess = function () {
        state.storage.indexedDB = "可用";
        try { req.result.close(); } catch (e) {}
        render();
      };
      req.onerror = function () { state.storage.indexedDB = "异常：" + ((req.error && req.error.message) || "open error"); render(); };
      req.onblocked = function () { state.storage.indexedDB = "被其他页面阻塞"; render(); };
    } catch (e) { state.storage.indexedDB = "异常：" + (e.message || e); }
  }
  function copyText(text, btn) {
    function done() { if (btn) { var old = btn.textContent; btn.textContent = "已复制，可粘贴发送"; setTimeout(function(){ btn.textContent = old; }, 1800); } }
    function fallback() {
      try {
        var ta = document.createElement("textarea");
        ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.documentElement.appendChild(ta); ta.select();
        document.execCommand("copy");
        ta.parentNode.removeChild(ta); done();
      } catch (e) { addLog("error", "copy failed", e); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(fallback);
    else fallback();
  }
  function bootLoadComplete() {
    try {
      return document.readyState === "complete" ||
        !!(window.performance && performance.timing && performance.timing.loadEventEnd > 0);
    } catch (e) { return false; }
  }
  function hasHardBootFailure() {
    try {
      if (state.fatalErrors && state.fatalErrors.length) return true;
      var hardType = /render_process_gone|startup_timeout_no_dom|startup_failed|fatal_boot|renderer_crash/i;
      return (state.native || []).some(function (item) {
        return item && hardType.test(String(item.type || ""));
      });
    } catch (e) { return false; }
  }
  function isSoftBootWait() {
    return bootLoadComplete() && !hasHardBootFailure() &&
      !(window.__medPageRenderUsable && window.__medPageRenderUsable());
  }
  function hideBootLayer(id) {
    try {
      var el = document.getElementById(id);
      if (el) el.style.display = "none";
    } catch (e) {}
  }
  function dismissBootOverlays(clearUserPin) {
    try {
      if (clearUserPin) window.__medDiagnosticUserPinned = false;
      document.documentElement.classList.remove("boot-gate-v384");
      if (document.body) {
        document.body.style.visibility = "visible";
        document.body.style.opacity = "1";
      }
      if (panel) panel.style.display = "none";
      if (banner) banner.style.display = "none";
      hideBootLayer("medBootFatalV1");
      hideBootLayer("__medBootErrorBox");
      if (softEntry) softEntry.style.display = "none";
    } catch (e) {}
  }
  function ensureSoftEntry() {
    if (softEntry) return softEntry;
    softEntry = document.createElement("button");
    softEntry.id = "medBootSoftEntryV1";
    softEntry.type = "button";
    softEntry.textContent = "页面仍在收尾，点此查看启动诊断";
    softEntry.style.cssText = "position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483645;max-width:calc(100vw - 24px);border:0;border-radius:999px;background:#1d4ed8;color:#fff;padding:10px 16px;font:700 13px/1.3 -apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;box-shadow:0 8px 24px rgba(15,23,42,.24);white-space:nowrap;";
    softEntry.addEventListener("click", function () { openDiagnosticManually(); });
    document.documentElement.appendChild(softEntry);
    return softEntry;
  }
  function showSoftEntry(text) {
    var el = ensureSoftEntry();
    el.textContent = text || "页面仍在收尾，点此查看启动诊断";
    el.style.display = "block";
  }
  function hideSoftEntry() {
    if (softEntry) softEntry.style.display = "none";
  }
  function openDiagnosticManually() {
    window.__medDiagnosticUserPinned = true;
    showPanel(false, true);
  }
  window.__medBootLoadComplete = bootLoadComplete;
  window.__medHasHardBootFailure = hasHardBootFailure;
  window.__medDismissBootOverlays = dismissBootOverlays;
  window.__medShowSoftBootEntry = showSoftEntry;
  window.__medHideSoftBootEntry = hideSoftEntry;

  function createUi() {
    if (panel) return;
    banner = document.createElement("div");
    banner.id = "medDiagBannerV2";
    banner.style.cssText = "position:fixed;left:0;right:0;top:0;z-index:2147483646;display:none;background:#b91c1c;color:#fff;padding:9px 12px;font:12px/1.45 -apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.22);cursor:pointer;";
    banner.addEventListener("click", function () { openDiagnosticManually(); });
    document.documentElement.appendChild(banner);

    panel = document.createElement("div");
    panel.id = "medDiagPanelV2";
    panel.style.cssText = "position:fixed;inset:0;z-index:2147483647;display:none;overflow:auto;background:#fff;color:#172033;padding:16px 14px calc(24px + env(safe-area-inset-bottom));font:13px/1.6 -apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;";
    panel.innerHTML =
      "<div style='max-width:620px;margin:0 auto'>" +
      "<h2 style='margin:0 0 8px;font-size:20px;color:#991b1b'>启动诊断信息</h2>" +
      "<p style='margin:0 0 12px;color:#475569'>启动健康检查发现可验证的硬故障，或捕获到启动期致命错误。请复制以下信息发给管理员；病历、草稿和账号仍保存在本机，不要卸载或清除数据。</p>" +
      "<div style='display:grid;gap:8px;margin:12px 0'>" +
      "<button id='medDiagCopyBtn' style='min-height:46px;border:0;border-radius:12px;background:#1d4ed8;color:#fff;font-weight:800'>复制诊断信息</button>" +
      "<button id='medDiagHomeBtn' style='min-height:46px;border:0;border-radius:12px;background:#16a34a;color:#fff;font-weight:800'>关闭并回到首页</button>" +
      "<button id='medDiagMinBtn' style='min-height:46px;border:1px solid #bfdbfe;border-radius:12px;background:#eff6ff;color:#1d4ed8;font-weight:800'>打开最小诊断页</button>" +
      "<button id='medDiagReloadBtn' style='min-height:46px;border:1px solid #cbd5e1;border-radius:12px;background:#fff;color:#334155;font-weight:800'>重新加载</button>" +
      "<button id='medDiagCloseBtn' style='min-height:46px;border:1px solid #cbd5e1;border-radius:12px;background:#fff;color:#334155;font-weight:800'>仅关闭诊断层</button>" +
      "</div>" +
      "<pre id='medDiagText' style='white-space:pre-wrap;word-break:break-all;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:12px;font-size:11.5px;color:#334155;max-height:52vh;overflow:auto'></pre>" +
      "</div>";
    document.documentElement.appendChild(panel);
    pre = panel.querySelector("#medDiagText");
    panel.querySelector("#medDiagCopyBtn").addEventListener("click", function () { copyText(JSON.stringify(state, null, 2), this); });
    panel.querySelector("#medDiagMinBtn").addEventListener("click", function () { location.href = "startup-diag.html?from=meddiag"; });
    panel.querySelector("#medDiagReloadBtn").addEventListener("click", function () { location.reload(); });
    panel.querySelector("#medDiagCloseBtn").addEventListener("click", function () {
      dismissBootOverlays(true);
    });
    panel.querySelector("#medDiagHomeBtn").addEventListener("click", function () {
      dismissBootOverlays(true);
      try {
        if (window.__homePortalNav && typeof window.__homePortalNav.goHome === "function") window.__homePortalNav.goHome();
        else if (typeof setLevel === "function") setLevel("root");
      } catch (e) {}
    });
  }
  function render() {
    try {
      collect();
      createUi();
      if (pre) pre.textContent = JSON.stringify(state, null, 2);
      if (state.errors.length) {
        banner.style.display = "block";
        var last = state.errors[state.errors.length - 1];
        banner.textContent = "启动捕获到错误：" + last.message + "（点击查看/复制）";
      } else {
        banner.style.display = "none";
      }
    } catch (e) {}
  }
  function showPanel(auto, userInitiated) {
    try {
      collect(); createUi(); render();
      if (userInitiated) window.__medDiagnosticUserPinned = true;
      var pageUsable = !!(window.__medPageRenderUsable && window.__medPageRenderUsable());
      if (pageUsable && !userInitiated && !window.__medDiagnosticUserPinned) {
        if (panel) panel.style.display = "none";
        return;
      }
      if (auto && isSoftBootWait() && !userInitiated) {
        if (panel) panel.style.display = "none";
        showSoftEntry();
        return;
      }
      panel.style.display = "block";
      if (document.body) document.body.style.visibility = "visible";
      document.documentElement.classList.remove("boot-gate-v384");
    } catch (e) {}
  }
  window.__medDiagShow = function () {
    if (window.__medPageRenderUsable && window.__medPageRenderUsable() && !window.__medDiagnosticUserPinned) {
      dismissBootOverlays(false);
      return;
    }
    showPanel(false);
  };
  window.__medOpenDiagnostic = openDiagnosticManually;
  window.__medDiagCopy = function () { copyText(JSON.stringify(state, null, 2)); };
  window.__medNativeDiag = function (type, detail) {
    state.native.push({ at: elapsed(), type: safe(type), detail: safe(detail) });
    if (state.native.length > 40) state.native.shift();
    var pageUsable = !!(window.__medPageRenderUsable && window.__medPageRenderUsable());
    var hardFailure = /render_process_gone|startup_timeout_no_dom|startup_failed|fatal_boot|renderer_crash/i.test(String(type));
    if (!pageUsable && hardFailure) showPanel(false);
    else render();
  };
  window.__medMarkNativeDialog = function (action, detail) {
    try {
      state.nativeDialogs.push({ at: elapsed(), action: safe(action), detail: safe(detail) });
      if (state.nativeDialogs.length > 30) state.nativeDialogs.shift();
      render();
    } catch (e) {}
  };
  window.__medRecordHealthCheck = function (payload) {
    try {
      var item = payload && typeof payload === "object" ? payload : { raw: safe(payload) };
      item.at = elapsed();
      if (!Array.isArray(state.healthChecks)) state.healthChecks = [];
      state.healthChecks.push(item);
      if (state.healthChecks.length > 30) state.healthChecks.shift();
      if (item.healthy) state.lastHealthyAt = item.at;
      if (item.hardVisualFailure) state.lastHardVisualFailureAt = item.at;
      render();
    } catch (e) {
      addLog("warn", "record health check failed", e);
    }
  };
  window.__medNativeConsole = function (message, source, line) {
    addLog("console", message, source + ":" + line);
  };

  window.addEventListener("error", function (ev) {
    var target = ev && ev.target;
    if (target && target !== window && target.tagName && /SCRIPT|LINK|IMG|CSS/.test(target.tagName)) {
      addError("资源加载失败", target.tagName + " " + (target.src || target.href || ""), target.src || target.href || "", 0, 0, "");
      return;
    }
    var err = ev && ev.error;
    var bootFatal = !state.stages.load && !portalReadyNow();
    addError("window.error", (ev && ev.message) || (err && err.message) || "未知脚本错误", (ev && ev.filename) || (err && err.filename) || "", ev && ev.lineno, ev && ev.colno, err && err.stack, bootFatal);
  }, true);
  window.addEventListener("unhandledrejection", function (ev) {
    var r = ev && ev.reason;
    var bootFatal = !state.stages.load && !portalReadyNow();
    addError("unhandledrejection", (r && r.message) || r || "未处理 Promise 异常", "", 0, 0, r && r.stack, bootFatal);
  });
  document.addEventListener("DOMContentLoaded", function () { state.stages.domContentLoaded = true; render(); }, true);
  window.addEventListener("load", function () { state.stages.load = true; render(); }, true);
  document.addEventListener("readystatechange", function () { state.stages.readystate = document.readyState; render(); }, true);

  ["error", "warn"].forEach(function (level) {
    var orig = console[level];
    if (typeof orig === "function") {
      console[level] = function () {
        try { addLog(level, Array.prototype.slice.call(arguments).map(safe).join(" ")); } catch (e) {}
        return orig.apply(console, arguments);
      };
    }
  });

  if (window.MutationObserver) {
    try {
      new MutationObserver(function () { collect(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
    } catch (e) {}
  }
  setInterval(render, 500);
  setTimeout(storageProbe, 120);
  function bodyIsActuallyHidden() {
    try {
      if (!document.body) return true;
      var cs = window.getComputedStyle(document.body);
      var r = document.body.getBoundingClientRect();
      return cs.visibility === "hidden" || cs.display === "none" || r.height <= 1;
    } catch (e) { return false; }
  }
  setTimeout(function () {
    collect();
    var pageUsable = !!(window.__medPageRenderUsable && window.__medPageRenderUsable());
    if (pageUsable) {
      if (!window.__medDiagnosticUserPinned) dismissBootOverlays(false);
      return;
    }
    if (isSoftBootWait()) {
      showSoftEntry();
      return;
    }
    if (bodyIsActuallyHidden()) showPanel(true);
  }, 8000);
  setInterval(function () {
    try {
      var pageUsable = !!(window.__medPageRenderUsable && window.__medPageRenderUsable());
      if (pageUsable) {
        if (!window.__medDiagnosticUserPinned) dismissBootOverlays(false);
        else hideSoftEntry();
        return;
      }
      if (isSoftBootWait()) {
        if (!window.__medDiagnosticUserPinned) {
          if (panel) panel.style.display = "none";
          hideBootLayer("medBootFatalV1");
          hideBootLayer("__medBootErrorBox");
          showSoftEntry();
        }
      }
    } catch (e) {}
  }, 500);
  window.__medBootForceShow = function () {
    try {
      document.documentElement.classList.remove("boot-gate-v384");
      if (document.body) document.body.style.visibility = "visible";
      var pageUsable = !!(window.__medPageRenderUsable && window.__medPageRenderUsable());
      if (pageUsable) {
        if (!window.__medDiagnosticUserPinned) dismissBootOverlays(false);
        else hideSoftEntry();
        return;
      }
      if (isSoftBootWait()) {
        if (!window.__medDiagnosticUserPinned) {
          if (panel) panel.style.display = "none";
          hideBootLayer("medBootFatalV1");
          hideBootLayer("__medBootErrorBox");
          showSoftEntry();
        }
        return;
      }
      if (bodyIsActuallyHidden()) showPanel(false);
    } catch (e) {}
  };
  createUi();
  render();
})();

;
(function () {
  "use strict";
  var errors = [];
  function safeString(v) {
    try { return String(v == null ? "" : v); } catch (e) { return "[unstringable]"; }
  }
  function recordError(message, source, line, col, stack) {
    var item = {
      message: safeString(message), source: safeString(source),
      line: line || 0, col: col || 0, stack: safeString(stack)
    };
    errors.push(item);
    try { window.__medBootErrors = errors; } catch (e) {}
  }
  window.addEventListener("error", function (e) {
    var err = e && e.error;
    recordError(
      e && e.message ? e.message : (err && err.message ? err.message : "脚本加载或执行错误"),
      e && e.filename ? e.filename : "",
      e && e.lineno, e && e.colno,
      err && err.stack ? err.stack : ""
    );
  }, true);
  window.addEventListener("unhandledrejection", function (e) {
    var r = e && e.reason;
    recordError("未处理的 Promise 异常：" + (r && r.message ? r.message : r), "", 0, 0, r && r.stack ? r.stack : "");
  });
  function portalReady() {
    var p = document.getElementById("portalHeader");
    return !!(p && p.offsetParent !== null);
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>]/g, function (c) {
      return {"&":"&amp;","<":"&lt;",">":"&gt;"}[c];
    });
  }
  function showDiagnostic() {
    try {
      if (window.__medPageRenderUsable && window.__medPageRenderUsable()) return;
      var loadComplete = window.__medBootLoadComplete && window.__medBootLoadComplete();
      var hardFailure = window.__medHasHardBootFailure && window.__medHasHardBootFailure();
      if (loadComplete && !hardFailure) {
        if (window.__medShowSoftBootEntry) window.__medShowSoftBootEntry();
        return;
      }
      if (document.getElementById("medBootFatalV1")) return;
      var box = document.createElement("div");
      box.id = "medBootFatalV1";
      box.style.cssText = "position:fixed;left:0;right:0;top:0;bottom:0;z-index:2147483647;overflow:auto;background:#fff;color:#172033;padding:22px 18px;font:13px/1.65 -apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;white-space:normal;";
      var ua = navigator.userAgent || "unknown";
      var lines = errors.slice(-5).map(function (x, i) {
        return (i + 1) + ". " + x.message + (x.source ? ("\n   位置：" + x.source + ":" + x.line + ":" + x.col) : "") + (x.stack ? ("\n" + x.stack) : "");
      }).join("\n\n");
      if (!lines) lines = "没有捕获到具体 JS 异常。可能是 WebView 加载、内存、系统兼容或原生启动层问题。";
      box.innerHTML = "<div style='max-width:520px;margin:0 auto'>" +
        "<h2 style='font-size:19px;margin:0 0 10px;color:#991b1b'>应用启动遇到问题</h2>" +
        "<p style='margin:0 0 12px;color:#475569'>页面已超过 4 秒仍未完成首屏。请截图本页发给管理员；病历数据仍保留在本机，不要卸载或清除数据。</p>" +
        "<pre style='white-space:pre-wrap;word-break:break-all;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:12px;margin:0 0 12px'>" +
        escapeHtml(lines) + "</pre>" +
        "<p style='margin:0 0 8px;color:#64748b;font-size:12px'>WebView：" + escapeHtml(ua) + "</p>" +
        "<p style='margin:0;color:#64748b;font-size:12px'>版本：5.41.17（183）</p>" +
        "</div>";
      (document.documentElement || document.body).appendChild(box);
    } catch (e) {}
  }
  function bodyIsActuallyHidden() {
    try {
      if (!document.body) return true;
      var cs = window.getComputedStyle(document.body);
      var r = document.body.getBoundingClientRect();
      return cs.visibility === "hidden" || cs.display === "none" || r.height <= 1;
    } catch (e) { return false; }
  }
  function forceLift() {
    try { document.documentElement.classList.remove("boot-gate-v384"); } catch (e) {}
    try {
      if (document.body && document.body.style && document.body.style.visibility === "hidden") {
        document.body.style.removeProperty("visibility");
      }
    } catch (e) {}
    if (window.__medPageRenderUsable && window.__medPageRenderUsable()) {
      if (window.__medDismissBootOverlays) window.__medDismissBootOverlays(false);
      else {
        var existing = document.getElementById("medBootFatalV1");
        if (existing) existing.style.display = "none";
      }
      return;
    }
    var loadComplete = window.__medBootLoadComplete && window.__medBootLoadComplete();
    var hardFailure = window.__medHasHardBootFailure && window.__medHasHardBootFailure();
    if (loadComplete && !hardFailure) {
      if (window.__medShowSoftBootEntry) window.__medShowSoftBootEntry();
      return;
    }
    if (bodyIsActuallyHidden()) showDiagnostic();
  }
  window.__medBootForceShow = function () {
    try { document.documentElement.classList.remove("boot-gate-v384"); } catch (e) {}
    if (document.body && document.body.style) document.body.style.visibility = "visible";
    if (window.__medPageRenderUsable && window.__medPageRenderUsable()) {
      if (window.__medDismissBootOverlays) window.__medDismissBootOverlays(false);
      else {
        var fatal = document.getElementById("medBootFatalV1");
        if (fatal) fatal.style.display = "none";
        var diagPanel = document.getElementById("medDiagPanelV2");
        if (diagPanel) diagPanel.style.display = "none";
      }
      return;
    }
    var loadComplete = window.__medBootLoadComplete && window.__medBootLoadComplete();
    var hardFailure = window.__medHasHardBootFailure && window.__medHasHardBootFailure();
    if (loadComplete && !hardFailure) {
      if (window.__medShowSoftBootEntry) window.__medShowSoftBootEntry();
      return;
    }
    if (bodyIsActuallyHidden()) {
      if (window.__medDiagShow) window.__medDiagShow();
      else showDiagnostic();
    }
  };
  setTimeout(forceLift, 4000);
})();
;
/* v538 本机多账号与无损迁移层
 * 目标：同一手机的本地账号隔离；公共医学库保持 global；首次升级保留旧键并生成迁移备份。
 * 本层不做云端登录、多人协同或抗 root 加密。PIN 仅用于防误开/普通隐私隔离。
 */
(function (global) {
  "use strict";
  if (global.__v538Accounts && global.__v538Accounts.__installed) return;

  var VERSION = "5.38";
  var SCHEMA_VERSION = 1;
  var MIGRATION_PACKAGE_FORMAT = "medrecord-account-migration";
  var MIGRATION_PACKAGE_VERSION = 1;
  var REG_KEY = "__v538_account_registry_v1";
  var MIGRATION_MANIFEST_KEY = "__v538_migration_backup_v1";
  var MIGRATION_DB = "medrecord_v538_migration";
  var MIGRATION_STORE = "backups";
  var ACCOUNT_DB_PREFIX = "medrecord_v538_acct_";
  var ACTIVATION_CODE_PREFIX = "MEDACC1.";
  // v538 离线开通码验签公钥（ECDSA P-256/SHA-256）。对应私钥仅由管理员发码器持有，不进入主程序。
  var ACTIVATION_PUBLIC_KEYS = [{
    kty: "EC", crv: "P-256", ext: true,
    x: "ABjAsvzz6jgKNB13m-oRSxN6xgdA9M0s-AFC-t8RBsg",
    y: "bPA97ExNU4bSUCWxFkrNuJO7V1QqRvQt7rON0VoZQtw"
  }];
  var PIN_ITERATIONS = 120000;
  var pinIterations = PIN_ITERATIONS;

  var cryptoApi = global.crypto || global.msCrypto;
  var rawLocal = global.localStorage;
  var rawSession = global.sessionStorage;
  var storageProto = global.Storage && global.Storage.prototype;
  var rawLocalGet = storageProto.getItem;
  var rawLocalSet = storageProto.setItem;
  var rawLocalRemove = storageProto.removeItem;
  var rawLocalKey = storageProto.key;
  var rawSessionGet = rawLocalGet;
  var rawSessionSet = rawLocalSet;
  var rawSessionRemove = rawLocalRemove;
  var rawSessionKey = rawLocalKey;
  var rawLocalClear = storageProto && storageProto.clear;
  var rawSessionClear = rawLocalClear;
  var rawLocalLengthGetter = storageProto && Object.getOwnPropertyDescriptor(storageProto, "length") && Object.getOwnPropertyDescriptor(storageProto, "length").get;
  var rawSessionLengthGetter = rawLocalLengthGetter;

  function nowIso() { return new Date().toISOString(); }
  function safeJsonParse(text, fallback) {
    try { return JSON.parse(text); } catch (e) { return fallback; }
  }
  function b64ToBytes(b64) {
    var bin = atob(String(b64 || ""));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  function bytesToB64(bytes) {
    var s = "";
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s);
  }
  function b64urlEncode(bytes) {
    return bytesToB64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64urlDecode(value) {
    var s = String(value || "").replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    return b64ToBytes(s);
  }
  function activationError(code, message, details) {
    var err = new Error(message);
    err.code = code;
    err.details = details || null;
    return err;
  }
  function sha256Bytes(bytes) {
    if (!cryptoApi || !cryptoApi.subtle) return Promise.reject(new Error("当前环境不支持 WebCrypto SHA-256"));
    return cryptoApi.subtle.digest("SHA-256", bytes).then(function (digest) {
      return Array.prototype.map.call(new Uint8Array(digest), function (b) {
        return b.toString(16).padStart(2, "0");
      }).join("");
    });
  }
  function canonicalJson(value) {
    if (value === null || value === undefined) return "";
    if (typeof value === "string") return JSON.stringify(value);
    if (Array.isArray(value)) return "[" + value.map(canonicalJson).join(",") + "]";
    if (typeof value === "object") {
      return "{" + Object.keys(value).sort().map(function (k) {
        return JSON.stringify(k) + ":" + canonicalJson(value[k]);
      }).join(",") + "}";
    }
    return JSON.stringify(value);
  }
  function sha256Json(value) {
    return sha256Bytes(new TextEncoder().encode(canonicalJson(value)));
  }

  /* ----------------------------- 键分类 ----------------------------- */
  var GLOBAL_PREFIXES = [
    "__v532_", "__v533_", "__v534_", "__v535_", "__v536_", "__v537_", "__v538_"
  ];
  var GLOBAL_EXACT = {
    "medrecord_v531_data_safe": true,
    "medrecord_v533_local_backups": true,
    "medrecord_v537_drug_instructions": true
  };
  var ACCOUNT_PATTERNS = [
    /^medPatients(_v\d+)?$/,
    /^medEm/i,
    /^medDoc/i,
    /^mrArchiveRoom/i,
    /^med_v\d+_/i,
    /^examSpeedV\d+Store:/i,
    /^examAiCleanDoneV\d+:/i,
    /^emAi/i,
    /^dpF/i,
    /^core3/i,
    /^labOcr/i,
    /^ocrVl/i,
    /^p10_/i,
    /^apiKey$|^arkApiKey$|^baseUrl$|^model$|^defaultAiPlatform$|^multiAiRemind$|^emLocalLlmCfg/i,
    /^lastCore3AiSelect$/,
    /^medV\d+FoldOpen$/i,
    /^cfLsKeyV\d+$/i,
    /^LS_CURSOR/i,
    /^aiCache/i,
    /^__v532_ai_/i
  ];

  function isGlobalKey(key) {
    key = String(key == null ? "" : key);
    if (GLOBAL_EXACT[key]) return true;
    if (key.indexOf("__v538_") === 0) return true;
    // v532 AI 个人配置明确归账号，需在通用 __v532_ 公共库前缀之前排除。
    if (/^__v532_ai_/i.test(key)) return false;
    for (var i = 0; i < GLOBAL_PREFIXES.length; i++) {
      if (key.indexOf(GLOBAL_PREFIXES[i]) === 0) return true;
    }
    if (/^medrecord_v53[1-7]_/i.test(key)) return true;
    return false;
  }
  function classifyKey(key) {
    key = String(key == null ? "" : key);
    if (isGlobalKey(key)) return "global";
    for (var i = 0; i < ACCOUNT_PATTERNS.length; i++) {
      if (ACCOUNT_PATTERNS[i].test(key)) return "account";
    }
    // 未知键默认按账号隔离，避免新增患者/表单键误入公共库；已知公共键必须加入上方白名单。
    return "account-unknown-default";
  }

  /* ----------------------------- 注册表/迁移 ----------------------------- */
  function rawGet(kind, key) {
    return kind === "session" ? rawSessionGet.call(rawSession, key) : rawLocalGet.call(rawLocal, key);
  }
  function rawSet(kind, key, value) {
    if (kind === "session") rawSessionSet.call(rawSession, key, value);
    else rawLocalSet.call(rawLocal, key, value);
  }
  function rawRemove(kind, key) {
    if (kind === "session") rawSessionRemove.call(rawSession, key);
    else rawLocalRemove.call(rawLocal, key);
  }
  function rawKeyAt(kind, index) {
    return kind === "session" ? rawSessionKey.call(rawSession, index) : rawLocalKey.call(rawLocal, index);
  }
  function rawLength(kind) {
    var getter = kind === "session" ? rawSessionLengthGetter : rawLocalLengthGetter;
    if (getter) return getter.call(kind === "session" ? rawSession : rawLocal);
    return kind === "session" ? rawSession.length : rawLocal.length;
  }
  function accountPrefix(accountId, kind) {
    return "acct:v1:" + accountId + ":" + (kind === "session" ? "session" : "local") + ":";
  }
  function logicalKeys(kind, accountId) {
    var id = accountId || state.currentId;
    if (!id || state.migrationFailed) {
      var all = [];
      for (var i = 0; i < rawLength(kind); i++) all.push(rawKeyAt(kind, i));
      return all;
    }
    var prefix = accountPrefix(id, kind), out = [];
    for (var j = 0; j < rawLength(kind); j++) {
      var k = rawKeyAt(kind, j);
      if (isGlobalKey(k)) out.push(k);
      else if (k.indexOf(prefix) === 0) out.push(k.slice(prefix.length));
    }
    return out;
  }
  function enumerateStorage(kind) {
    kind = kind || "local";
    var out = [];
    for (var i = 0; i < rawLength(kind); i++) {
      var rawKey = rawKeyAt(kind, i);
      var prefix = state.currentId ? accountPrefix(state.currentId, kind) : "";
      var logicalKey = rawKey;
      var namespace = "raw-other";
      if (isGlobalKey(rawKey)) namespace = "global";
      else if (prefix && rawKey.indexOf(prefix) === 0) {
        logicalKey = rawKey.slice(prefix.length);
        namespace = "current-account";
      } else if (/^acct:v1:/.test(rawKey)) namespace = "other-account-raw";
      else namespace = "legacy-account-raw";
      out.push({ rawKey: rawKey, logicalKey: logicalKey, classification: classifyKey(rawKey), namespace: namespace });
    }
    return out;
  }
  var SECURE_VAULT_KEY = "__v538_secure_vault_v1";
  var secureVaultState = { key: null, deviceHash: null, ready: false, error: null, tampered: false, locked: false, promise: null };
  var secureHydrated = false;
  function redactedRegistryForStorage() {
    var copy = JSON.parse(JSON.stringify(state.registry));
    copy.activations = {};
    (copy.accounts || []).forEach(function (a) {
      ["pinHash", "pinSalt", "pinIterations", "activationUid", "activationCodeHash", "activationRole", "deviceId", "issuedAt", "expiresAt", "activatedAt"].forEach(function (k) {
        delete a[k];
      });
    });
    return copy;
  }
  function saveRegistry() {
    rawLocalSet.call(rawLocal, REG_KEY, JSON.stringify(redactedRegistryForStorage()));
    if (secureHydrated && !secureVaultState.locked) {
      secureVaultState.promise = persistSecureVault().catch(function (e) {
        secureVaultState.error = String(e && e.message || e);
      });
    }
  }
  function deriveVaultKey() {
    if (!cryptoApi || !cryptoApi.subtle) return Promise.reject(new Error("当前环境不支持 WebCrypto 安全存储"));
    var did = getDeviceId();
    return sha256Bytes(new TextEncoder().encode("medrecord-v538-device:" + did)).then(function (deviceHash) {
      secureVaultState.deviceHash = deviceHash;
      var base = cryptoApi.subtle.importKey("raw", new TextEncoder().encode("medrecord-v538-vault:" + did), { name: "PBKDF2" }, false, ["deriveKey"]);
      return base.then(function (baseKey) {
        return cryptoApi.subtle.deriveKey(
          { name: "PBKDF2", salt: new TextEncoder().encode("medrecord-v538-vault-salt-v1"), iterations: 120000, hash: "SHA-256" },
          baseKey, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]
        );
      });
    }).then(function (key) { secureVaultState.key = key; secureVaultState.ready = true; return key; });
  }
  function vaultSecretData() {
    return {
      schemaVersion: SCHEMA_VERSION,
      activations: state.registry.activations || {},
      accountSecrets: state.registry.accounts.map(function (a) {
        return {
          id: a.id, pinHash: a.pinHash || null, pinSalt: a.pinSalt || null, pinIterations: a.pinIterations || 0,
          activationUid: a.activationUid || null, activationCodeHash: a.activationCodeHash || null,
          activationRole: a.activationRole || null, deviceId: a.deviceId || null,
          issuedAt: a.issuedAt || null, expiresAt: a.expiresAt || null, activatedAt: a.activatedAt || null
        };
      })
    };
  }
  function persistSecureVault() {
    var keyPromise = secureVaultState.key ? Promise.resolve(secureVaultState.key) : deriveVaultKey();
    return keyPromise.then(function (key) {
      var plain = new TextEncoder().encode(JSON.stringify(vaultSecretData()));
      var iv = cryptoApi.getRandomValues(new Uint8Array(12));
      return cryptoApi.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, plain).then(function (cipher) {
        var payload = {
          v: 1, algorithm: "AES-GCM-PBKDF2-SHA256", deviceHash: secureVaultState.deviceHash,
          iv: bytesToB64(iv), ciphertext: bytesToB64(new Uint8Array(cipher)), updatedAt: nowIso()
        };
        rawLocalSet.call(rawLocal, SECURE_VAULT_KEY, JSON.stringify(payload));
        secureVaultState.error = null;
        return payload;
      });
    });
  }
  function hydrateSecureVault() {
    var raw = rawLocalGet.call(rawLocal, SECURE_VAULT_KEY);
    var work = raw ? deriveVaultKey().then(function (key) {
      var payload = safeJsonParse(raw, null);
      if (!payload || payload.v !== 1 || !payload.iv || !payload.ciphertext) throw new Error("安全存储格式错误");
      if (payload.deviceHash && payload.deviceHash !== secureVaultState.deviceHash) {
        throw new Error("安全存储设备指纹不匹配");
      }
      return cryptoApi.subtle.decrypt({ name: "AES-GCM", iv: b64ToBytes(payload.iv) }, key, b64ToBytes(payload.ciphertext));
    }).then(function (plain) {
      var secret = JSON.parse(new TextDecoder().decode(plain));
      if (!secret || secret.schemaVersion !== SCHEMA_VERSION) throw new Error("安全存储版本不兼容");
      state.registry.activations = secret.activations || {};
      (secret.accountSecrets || []).forEach(function (s) {
        var acc = state.registry.accounts.filter(function (a) { return a.id === s.id; })[0];
        if (!acc) return;
        ["pinHash", "pinSalt", "pinIterations", "activationUid", "activationCodeHash", "activationRole", "deviceId", "issuedAt", "expiresAt", "activatedAt"].forEach(function (k) {
          if (s[k] !== undefined) acc[k] = s[k];
        });
      });
      secureVaultState.tampered = false;
      return secret;
    }) : Promise.resolve(null);
    return work.catch(function (e) {
      secureVaultState.tampered = true;
      secureVaultState.locked = true;
      secureVaultState.error = String(e && e.message || e);
      state.registry.activations = {};
      state.registry.accounts.forEach(function (a) {
        ["activationUid", "activationCodeHash", "activationRole", "deviceId", "issuedAt", "expiresAt", "activatedAt"].forEach(function (k) { a[k] = null; });
      });
      return null;
    }).then(function (result) {
      secureHydrated = true;
      if (!secureVaultState.locked) saveRegistry();
      return result;
    });
  }
  function flushSecureState() {
    return (secureVaultState.promise || Promise.resolve()).then(function () { return persistSecureVault(); });
  }
  function makeAccount(name) {
    var id = "acct_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
    return {
      id: id,
      name: String(name || "新账号").slice(0, 40),
      createdAt: nowIso(),
      updatedAt: nowIso(),
      pinHash: null,
      pinSalt: null,
      pinIterations: 0,
      lastExportAt: null,
      lastBackupAt: null,
      activationUid: null,
      activationCodeHash: null,
      activationRole: null,
      deviceId: null,
      issuedAt: null,
      expiresAt: null,
      activatedAt: null
    };
  }
  function ensureAccountFields(acc) {
    if (!acc) return acc;
    ["activationUid", "activationCodeHash", "activationRole", "deviceId", "issuedAt", "expiresAt", "activatedAt"].forEach(function (k) {
      if (!(k in acc)) acc[k] = null;
    });
    if (!acc.pinIterations) acc.pinIterations = 0;
    return acc;
  }
  function loadRegistry() {
    var reg = safeJsonParse(rawLocalGet.call(rawLocal, REG_KEY), null);
    if (!reg || reg.schemaVersion !== SCHEMA_VERSION || !Array.isArray(reg.accounts) || !reg.accounts.length) {
      var def = makeAccount("默认账号（迁移）");
      reg = {
        schemaVersion: SCHEMA_VERSION,
        appVersion: VERSION,
        createdAt: nowIso(),
        currentId: def.id,
        accounts: [def],
        migration: { status: "running", startedAt: nowIso(), finishedAt: null, local: null, session: null, backupId: null, error: null },
        activations: {}
      };
      rawLocalSet.call(rawLocal, REG_KEY, JSON.stringify(reg));
    }
    if (!reg.activations || typeof reg.activations !== "object" || Array.isArray(reg.activations)) reg.activations = {};
    reg.accounts.forEach(ensureAccountFields);
    if (!reg.accounts.some(function (a) { return a.id === reg.currentId; })) {
      reg.currentId = reg.accounts[0].id;
    }
    return reg;
  }

  var state = {
    registry: loadRegistry(),
    currentId: null,
    migrationFailed: false,
    uiReady: false,
    switchInProgress: false
  };
  var pendingMigrationText = null;
  state.currentId = state.registry.currentId;
  state.secureHydration = hydrateSecureVault();

  function buildMigrationBackup(counts) {
    var payload = {
      schemaVersion: SCHEMA_VERSION,
      kind: "v538-pre-account-local-session-backup",
      appVersion: VERSION,
      exportedAt: nowIso(),
      note: "迁移前原始 localStorage/sessionStorage 快照；公共医学 IndexedDB 未复制也未删除。",
      localStorage: {},
      sessionStorage: {},
      indexedDb: {
        note: "medrecord_v531_data_safe 与 medrecord_v537_drug_instructions 等公共/设备库保持原库；本文件不复制数百 MB 数据包。"
      },
      counts: counts || {}
    };
    for (var i = 0; i < rawLength("local"); i++) {
      var k = rawKeyAt("local", i);
      payload.localStorage[k] = rawLocalGet.call(rawLocal, k);
    }
    for (var j = 0; j < rawLength("session"); j++) {
      var sk = rawKeyAt("session", j);
      payload.sessionStorage[sk] = rawSessionGet.call(rawSession, sk);
    }
    return payload;
  }
  function saveMigrationBackupToIdb(payload) {
    return new Promise(function (resolve) {
      if (!global.indexedDB) { resolve(null); return; }
      var req;
      try { req = global.indexedDB.open(MIGRATION_DB, 1); } catch (e) { resolve(null); return; }
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(MIGRATION_STORE)) db.createObjectStore(MIGRATION_STORE, { keyPath: "id" });
      };
      req.onsuccess = function () {
        var db = req.result;
        try {
          var tx = db.transaction(MIGRATION_STORE, "readwrite");
          var store = tx.objectStore(MIGRATION_STORE);
          var id = "pre-account-" + Date.now().toString(36);
          var record = { id: id, createdAt: nowIso(), payload: payload };
          store.put(record);
          tx.oncomplete = function () { db.close(); resolve(id); };
          tx.onerror = function () { db.close(); resolve(null); };
          tx.onabort = function () { db.close(); resolve(null); };
        } catch (e) { try { db.close(); } catch (_) {} resolve(null); }
      };
      req.onerror = function () { resolve(null); };
    });
  }
  function migrateNamespace() {
    var mig = state.registry.migration || {};
    if (mig.status === "done") return Promise.resolve(mig);
    if (mig.status === "failed") { state.migrationFailed = true; return Promise.reject(new Error(mig.error || "迁移失败")); }
    var counts = { local: { total: 0, account: 0, global: 0, migrated: 0, skipped: 0, errors: [] }, session: { total: 0, account: 0, global: 0, migrated: 0, skipped: 0, errors: [] } };
    try {
      ["local", "session"].forEach(function (kind) {
        var prefix = accountPrefix(state.currentId, kind);
        for (var i = 0; i < rawLength(kind); i++) {
          var k = rawKeyAt(kind, i);
          counts[kind].total++;
          if (isGlobalKey(k)) { counts[kind].global++; continue; }
          if (k.indexOf(prefix) === 0) { counts[kind].skipped++; continue; }
          counts[kind].account++;
          try {
            var target = prefix + k;
            if (rawGet(kind, target) === null) {
              rawSet(kind, target, rawGet(kind, k));
              counts[kind].migrated++;
            } else {
              counts[kind].skipped++;
            }
          } catch (e) {
            counts[kind].errors.push({ key: k, message: String(e && e.message || e) });
          }
        }
      });
      var backup = buildMigrationBackup(counts);
      return saveMigrationBackupToIdb(backup).then(function (backupId) {
        state.registry.migration = {
          status: "done",
          startedAt: mig.startedAt || nowIso(),
          finishedAt: nowIso(),
          local: counts.local,
          session: counts.session,
          backupId: backupId,
          backupManifestKey: MIGRATION_MANIFEST_KEY,
          error: null
        };
        rawLocalSet.call(rawLocal, MIGRATION_MANIFEST_KEY, JSON.stringify({
          status: "done", finishedAt: state.registry.migration.finishedAt,
          counts: counts, backupId: backupId,
          note: "完整迁移前快照已保存到本机 IndexedDB " + MIGRATION_DB + "/" + MIGRATION_STORE + "；旧键保留用于回滚。"
        }));
        saveRegistry();
        return state.registry.migration;
      });
    } catch (e) {
      state.migrationFailed = true;
      state.registry.migration = { status: "failed", startedAt: mig.startedAt || nowIso(), finishedAt: nowIso(), error: String(e && e.message || e), local: counts.local, session: counts.session };
      try { saveRegistry(); } catch (_) {}
      return Promise.reject(e);
    }
  }

  /* 尽早同步完成首次复制，避免应用脚本读到未迁移数据。IndexedDB 完整备份异步补存。 */
  try {
    var initialMig = state.registry.migration || {};
    if (initialMig.status !== "done") {
      var syncCounts = { local: { total: 0, account: 0, global: 0, migrated: 0, skipped: 0, errors: [] }, session: { total: 0, account: 0, global: 0, migrated: 0, skipped: 0, errors: [] } };
      var backupPayload = buildMigrationBackup(syncCounts);
      ["local", "session"].forEach(function (kind) {
        var prefix = accountPrefix(state.currentId, kind);
        for (var i = 0; i < rawLength(kind); i++) {
          var k = rawKeyAt(kind, i);
          syncCounts[kind].total++;
          if (isGlobalKey(k)) { syncCounts[kind].global++; continue; }
          if (k.indexOf(prefix) === 0) { syncCounts[kind].skipped++; continue; }
          syncCounts[kind].account++;
          try {
            var target = prefix + k;
            if (rawGet(kind, target) === null) {
              rawSet(kind, target, rawGet(kind, k));
              syncCounts[kind].migrated++;
            } else syncCounts[kind].skipped++;
          } catch (e) { syncCounts[kind].errors.push({ key: k, message: String(e && e.message || e) }); }
        }
      });
      var hasSyncError = syncCounts.local.errors.length || syncCounts.session.errors.length;
      state.migrationFailed = !!hasSyncError;
      state.registry.migration = {
        status: hasSyncError ? "failed" : "done", startedAt: initialMig.startedAt || nowIso(), finishedAt: nowIso(),
        local: syncCounts.local, session: syncCounts.session, backupId: null,
        backupManifestKey: MIGRATION_MANIFEST_KEY,
        error: hasSyncError ? ("部分键复制失败：" + JSON.stringify(syncCounts.local.errors.concat(syncCounts.session.errors).slice(0, 5))) : null,
        note: hasSyncError ? "迁移失败，旧键保留并回退原始存储访问；修复后可重入。" : "同步复制完成；完整快照正在后台写入 IndexedDB。"
      };
      saveRegistry();
      saveMigrationBackupToIdb(backupPayload).then(function (id) {
        state.registry.migration.backupId = id;
        try {
          rawLocalSet.call(rawLocal, MIGRATION_MANIFEST_KEY, JSON.stringify({ status: "done", finishedAt: state.registry.migration.finishedAt, counts: syncCounts, backupId: id }));
          saveRegistry();
        } catch (_) {}
      });
    }
  } catch (e) {
    state.migrationFailed = true;
    try {
      state.registry.migration = { status: "failed", startedAt: nowIso(), finishedAt: nowIso(), error: String(e && e.message || e) };
      saveRegistry();
    } catch (_) {}
  }

  /* ----------------------------- Storage 代理 ----------------------------- */
  function patchStorage() {
    if (!storageProto) return;
    function isSession(thisArg) { return thisArg === rawSession; }
    storageProto.getItem = function (key) {
      var kind = isSession(this) ? "session" : "local";
      if (state.migrationFailed || isGlobalKey(key)) return rawGet(kind, key);
      if (!state.currentId) return rawGet(kind, key);
      return rawGet(kind, accountPrefix(state.currentId, kind) + key);
    };
    storageProto.setItem = function (key, value) {
      var kind = isSession(this) ? "session" : "local";
      if (state.migrationFailed || isGlobalKey(key) || !state.currentId) return rawSet(kind, key, value);
      rawSet(kind, accountPrefix(state.currentId, kind) + key, value);
    };
    storageProto.removeItem = function (key) {
      var kind = isSession(this) ? "session" : "local";
      if (state.migrationFailed || isGlobalKey(key)) return rawRemove(kind, key);
      if (!state.currentId) return rawRemove(kind, key);
      rawRemove(kind, accountPrefix(state.currentId, kind) + key);
    };
    storageProto.key = function (index) {
      var kind = isSession(this) ? "session" : "local";
      return logicalKeys(kind)[index] || null;
    };
    try {
      Object.defineProperty(storageProto, "length", {
        configurable: true,
        enumerable: false,
        get: function () {
          var kind = this === rawSession ? "session" : "local";
          return logicalKeys(kind).length;
        }
      });
    } catch (_) {}
    if (rawLocalClear) {
      storageProto.clear = function () {
        var kind = this === rawSession ? "session" : "local";
        if (state.migrationFailed) {
          if (kind === "session") rawSessionClear.call(rawSession);
          else rawLocalClear.call(rawLocal);
          return;
        }
        var prefix = state.currentId ? accountPrefix(state.currentId, kind) : "";
        for (var i = rawLength(kind) - 1; i >= 0; i--) {
          var k = rawKeyAt(kind, i);
          if (!isGlobalKey(k) && (!prefix || k.indexOf(prefix) === 0)) rawRemove(kind, k);
        }
      };
    }
  }
  patchStorage();

  /* ----------------------------- 账号 CRUD/PIN ----------------------------- */
  function currentAccount() {
    return state.registry.accounts.filter(function (a) { return a.id === state.currentId; })[0] || null;
  }
  function accountDisplayName(a) {
    var name = a && a.name ? String(a.name) : "本机账号";
    return name === "默认账号（迁移）" ? "本机账号" : name;
  }
  function isAccountVerified(a) {
    if (!a || !a.activationUid || !a.activationCodeHash || !a.deviceId) return false;
    if (a.expiresAt) {
      var exp = new Date(a.expiresAt).getTime();
      if (!isNaN(exp) && exp < Date.now()) return false;
    }
    if (typeof getDeviceId === "function" && a.deviceId !== getDeviceId()) return false;
    return true;
  }
  function accountStatusText(a) {
    if (isAccountVerified(a)) {
      return a.expiresAt ? ("已验证 · 有效期至 " + formatDate(a.expiresAt)) : "已验证 · 长期有效";
    }
    return "试用中 · 尚未完成设备验证";
  }
  function listAccounts() { return JSON.parse(JSON.stringify(state.registry.accounts)); }
  function createAccount(name, pin) {
    var acc = makeAccount(name || ("账号 " + (state.registry.accounts.length + 1)));
    state.registry.accounts.push(acc);
    state.currentId = acc.id;
    state.registry.currentId = acc.id;
    saveRegistry();
    if (pin) return setPin(acc.id, pin).then(function () { return acc; });
    return Promise.resolve(acc);
  }
  function switchAccount(id) {
    var acc = state.registry.accounts.filter(function (a) { return a.id === id; })[0];
    if (!acc) return Promise.reject(new Error("账号不存在"));
    state.currentId = id;
    state.registry.currentId = id;
    saveRegistry();
    if (global.location && typeof global.location.reload === "function") {
      setTimeout(function () { global.location.reload(); }, 30);
    }
    return Promise.resolve(acc);
  }
  function renameAccount(id, name) {
    var acc = state.registry.accounts.filter(function (a) { return a.id === id; })[0];
    if (!acc) throw new Error("账号不存在");
    acc.name = String(name || acc.name).slice(0, 40);
    acc.updatedAt = nowIso();
    saveRegistry();
    return acc;
  }
  function hashPin(pin, salt, iterations) {
    salt = salt || bytesToB64(cryptoApi.getRandomValues(new Uint8Array(16)));
    iterations = iterations || pinIterations;
    if (!cryptoApi || !cryptoApi.subtle) return Promise.reject(new Error("当前环境不支持 WebCrypto PBKDF2"));
    var keyMaterial = new TextEncoder().encode(String(pin));
    return cryptoApi.subtle.importKey("raw", keyMaterial, { name: "PBKDF2" }, false, ["deriveBits"]).then(function (key) {
      return cryptoApi.subtle.deriveBits({
        name: "PBKDF2",
        salt: b64ToBytes(salt),
        iterations: iterations,
        hash: "SHA-256"
      }, key, 256);
    }).then(function (bits) {
      return new Uint8Array(bits);
    }).then(function (bytes) {
      return {
        pinHash: Array.prototype.map.call(bytes, function (b) { return b.toString(16).padStart(2, "0"); }).join(""),
        pinSalt: salt,
        pinIterations: iterations
      };
    });
  }
  function setPin(id, pin) {
    var acc = state.registry.accounts.filter(function (a) { return a.id === id; })[0];
    if (!acc) return Promise.reject(new Error("账号不存在"));
    pin = String(pin || "");
    if (pin.length < 4) return Promise.reject(new Error("PIN 至少 4 位"));
    return hashPin(pin).then(function (h) {
      acc.pinHash = h.pinHash; acc.pinSalt = h.pinSalt; acc.pinIterations = h.pinIterations;
      acc.updatedAt = nowIso();
      saveRegistry();
      return acc;
    });
  }
  function verifyPin(acc, pin) {
    if (!acc || !acc.pinHash) return Promise.resolve(true);
    return hashPin(pin, acc.pinSalt, acc.pinIterations).then(function (h) {
      return h.pinHash === acc.pinHash;
    });
  }

  /* ----------------------------- 离线开通码 ----------------------------- */
  function importActivationPublicKey(jwk) {
    var key = jwk || ACTIVATION_PUBLIC_KEYS[0];
    if (!cryptoApi || !cryptoApi.subtle) return Promise.reject(activationError("WEBCRYPTO_UNAVAILABLE", "当前浏览器不支持 WebCrypto，无法校验开通码"));
    return cryptoApi.subtle.importKey("jwk", key, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  }
  function validateActivationPayload(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw activationError("INVALID_FIELDS", "开通码载荷不是合法对象");
    }
    if (payload.v !== 1) throw activationError("INVALID_FIELDS", "开通码版本不受支持");
    var uid = String(payload.uid || "").trim();
    var name = String(payload.name || "").trim();
    var deviceId = String(payload.deviceId || payload.device_id || "").trim();
    if (!/^[A-Za-z0-9_.:-]{3,64}$/.test(uid)) throw activationError("INVALID_FIELDS", "账号 ID 字段非法");
    if (!deviceId || deviceId.length > 128) throw activationError("DEVICE_REQUIRED", "开通码缺少设备绑定标识；请在激活页复制设备申请码并由管理员重新签发");
    if (!name || name.length > 40) throw activationError("INVALID_FIELDS", "账号姓名字段非法");
    if (payload.role !== undefined && ["admin", "doctor", "user", ""].indexOf(payload.role) < 0) {
      throw activationError("INVALID_FIELDS", "账号角色字段非法");
    }
    if (typeof payload.iat !== "number" || !isFinite(payload.iat) || payload.iat <= 0) {
      throw activationError("INVALID_FIELDS", "签发时间字段非法");
    }
    if (payload.exp !== undefined && (typeof payload.exp !== "number" || !isFinite(payload.exp) || payload.exp <= 0)) {
      throw activationError("INVALID_FIELDS", "有效期字段非法");
    }
    if (payload.note !== undefined && String(payload.note).length > 200) {
      throw activationError("INVALID_FIELDS", "备注字段过长");
    }
    return { uid: uid, name: name, deviceId: deviceId, role: payload.role || "user", iat: payload.iat, exp: payload.exp || null, note: payload.note || null };
  }
  function parseActivationCode(code) {
    code = String(code || "").trim();
    if (code.indexOf(ACTIVATION_CODE_PREFIX) !== 0) {
      throw activationError("FORMAT", "开通码格式错误：应以 " + ACTIVATION_CODE_PREFIX + " 开头");
    }
    var parts = code.slice(ACTIVATION_CODE_PREFIX.length).split(".");
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      throw activationError("FORMAT", "开通码格式错误：应为 载荷.签名");
    }
    var payload, signature;
    try {
      payload = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[0])));
      signature = b64urlDecode(parts[1]);
    } catch (e) {
      throw activationError("FORMAT", "开通码 Base64URL/JSON 解码失败");
    }
    if (signature.length !== 64) throw activationError("FORMAT", "开通码签名长度错误");
    return { code: code, payload: payload, signature: signature };
  }
  function verifyActivationCode(code) {
    var parsed;
    try { parsed = parseActivationCode(code); }
    catch (e) { return Promise.reject(e); }
    var payload;
    try { payload = validateActivationPayload(parsed.payload); }
    catch (e) { return Promise.reject(e); }
    return importActivationPublicKey().then(function (key) {
      return cryptoApi.subtle.verify(
        { name: "ECDSA", hash: "SHA-256" },
        key,
        parsed.signature,
        new TextEncoder().encode(canonicalJson(parsed.payload))
      ).then(function (valid) {
        if (!valid) throw activationError("SIGNATURE", "签名校验失败：开通码被篡改、公钥不匹配或不是本系统签发");
        var nowSec = Math.floor(Date.now() / 1000);
        if (payload.exp && payload.exp < nowSec) {
          throw activationError("EXPIRED", "开通码已过期；有效期至 " + new Date(payload.exp * 1000).toLocaleString());
        }
        if (payload.deviceId !== getDeviceId()) {
          throw activationError("DEVICE_MISMATCH", "开通码绑定的是另一台设备；请在当前手机复制设备申请码，由管理员重新签发。已有本地数据不会被删除。");
        }
        return payload;
      });
    });
  }
  function activateAccount(code) {
    return verifyActivationCode(code).then(function (payload) {
      var codeHashPromise = sha256Bytes(new TextEncoder().encode(String(code).trim()));
      return codeHashPromise.then(function (codeHash) {
        var activations = state.registry.activations || {};
        var existingByCode = Object.keys(activations).map(function (uid) { return activations[uid]; })
          .filter(function (r) { return r && r.codeHash === codeHash; })[0] || null;
        var existingAccount = state.registry.accounts.filter(function (a) {
          return a.activationUid === payload.uid || (existingByCode && a.id === existingByCode.accountId);
        })[0] || null;

        if (existingAccount) {
          if (existingAccount.activationCodeHash && existingAccount.activationCodeHash !== codeHash) {
            throw activationError("DUPLICATE_UID", "账号 ID 已由另一枚开通码激活；同一账号不能重复使用不同开通码");
          }
          if (existingAccount.deviceId && existingAccount.deviceId !== payload.deviceId) {
            throw activationError("DEVICE_MISMATCH", "该账号已绑定另一台设备；当前设备不能直接激活。已有本地病历和迁移数据保留，不会被删除。");
          }
          existingAccount.activationUid = payload.uid;
          existingAccount.activationCodeHash = codeHash;
          existingAccount.activationRole = payload.role;
          existingAccount.deviceId = payload.deviceId;
          existingAccount.issuedAt = new Date(payload.iat * 1000).toISOString();
          existingAccount.expiresAt = payload.exp ? new Date(payload.exp * 1000).toISOString() : null;
          existingAccount.activatedAt = existingAccount.activatedAt || nowIso();
          existingAccount.name = existingAccount.name || payload.name;
          existingAccount.updatedAt = nowIso();
          activations[payload.uid] = {
            uid: payload.uid, codeHash: codeHash, accountId: existingAccount.id,
            role: payload.role, deviceId: payload.deviceId, issuedAt: existingAccount.issuedAt, expiresAt: existingAccount.expiresAt,
            activatedAt: existingAccount.activatedAt
          };
          state.registry.activations = activations;
          state.currentId = existingAccount.id;
          state.registry.currentId = existingAccount.id;
          saveRegistry();
          return { ok: true, idempotent: true, account: existingAccount };
        }

        if (activations[payload.uid]) {
          throw activationError("ACTIVATION_USED", "该开通码已在本机激活；如账号已删除，请联系管理员处理。");
        }

        var acc = makeAccount(payload.name);
        acc.activationUid = payload.uid;
        acc.activationCodeHash = codeHash;
        acc.activationRole = payload.role;
        acc.deviceId = payload.deviceId;
        acc.issuedAt = new Date(payload.iat * 1000).toISOString();
        acc.expiresAt = payload.exp ? new Date(payload.exp * 1000).toISOString() : null;
        acc.activatedAt = nowIso();
        state.registry.accounts.push(acc);
        activations[payload.uid] = {
          uid: payload.uid, codeHash: codeHash, accountId: acc.id,
          role: payload.role, deviceId: payload.deviceId, issuedAt: acc.issuedAt, expiresAt: acc.expiresAt, activatedAt: acc.activatedAt
        };
        state.registry.activations = activations;
        state.currentId = acc.id;
        state.registry.currentId = acc.id;
        saveRegistry();
        return { ok: true, idempotent: false, account: acc };
      });
    });
  }
  function getDeviceId() {
    var key = "__v538_device_install_id";
    var id = rawGet("local", key);
    if (!id) {
      var bytes = cryptoApi && cryptoApi.getRandomValues ? cryptoApi.getRandomValues(new Uint8Array(16)) : null;
      id = "inst_" + Array.prototype.map.call(bytes || new Uint8Array(16), function (b) { return b.toString(16).padStart(2, "0"); }).join("");
      try { rawSet("local", key, id); } catch (_) {}
    }
    return id;
  }
  function buildDeviceRequestCode() {
    var payload = {
      v: 1,
      type: "medrecord-device-request",
      did: getDeviceId(),
      app: "medical-record-assistant",
      appVersion: VERSION,
      createdAt: nowIso()
    };
    return "MEDREQ1." + b64urlEncode(new TextEncoder().encode(JSON.stringify(payload)));
  }
  function copyText(text) {
    if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
      return global.navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand("copy");
        ta.remove();
        ok ? resolve() : reject(new Error("复制失败，请长按文本手动选择复制"));
      } catch (e) { reject(e); }
    });
  }
  function deleteAccount(id, options) {
    options = options || {};
    var idx = -1, acc = null;
    state.registry.accounts.forEach(function (a, i) { if (a.id === id) { idx = i; acc = a; } });
    if (idx < 0) throw new Error("账号不存在");
    if (!options.confirmed) throw new Error("缺少二次确认");
    // 本版不新增账号备份管理器；已有导出文件由用户自行保存。删除只清账号命名空间与账号内运行数据。
    var prefixes = [accountPrefix(id, "local"), accountPrefix(id, "session")];
    prefixes.forEach(function (prefix, kindIdx) {
      var kind = kindIdx === 0 ? "local" : "session";
      for (var i = rawLength(kind) - 1; i >= 0; i--) {
        var k = rawKeyAt(kind, i);
        if (k.indexOf(prefix) === 0) rawRemove(kind, k);
      }
    });
    if (global.indexedDB && global.indexedDB.databases) {
      global.indexedDB.databases().then(function (dbs) {
        (dbs || []).forEach(function (d) {
          if (d && d.name && d.name.indexOf(ACCOUNT_DB_PREFIX + id + "_") === 0) {
            try { global.indexedDB.deleteDatabase(d.name); } catch (_) {}
          }
        });
      }).catch(function () {});
    }
    state.registry.accounts.splice(idx, 1);
    if (state.currentId === id) {
      state.currentId = state.registry.accounts.length ? state.registry.accounts[0].id : null;
      if (!state.currentId) {
        var def = makeAccount("默认账号（迁移）");
        state.registry.accounts.push(def);
        state.currentId = def.id;
      }
      state.registry.currentId = state.currentId;
    }
    saveRegistry();
    return { ok: true, deletedId: id, currentId: state.currentId };
  }

  /* ----------------------------- 备份/恢复 ----------------------------- */
  function collectAccountBackup(id) {
    id = id || state.currentId;
    var acc = state.registry.accounts.filter(function (a) { return a.id === id; })[0] || null;
    var local = {}, session = {};
    ["local", "session"].forEach(function (kind) {
      var prefix = accountPrefix(id, kind);
      for (var i = 0; i < rawLength(kind); i++) {
        var k = rawKeyAt(kind, i);
        if (k.indexOf(prefix) === 0) {
          var logical = k.slice(prefix.length);
          (kind === "session" ? session : local)[logical] = rawGet(kind, k);
        } else if (!isGlobalKey(k) && k.indexOf("acct:v1:") !== 0) {
          // 兼容账号迁移未完成、仍使用旧版裸键的病历/草稿/检验数据。
          (kind === "session" ? session : local)[k] = rawGet(kind, k);
        }
      }
    });
    return {
      format: MIGRATION_PACKAGE_FORMAT,
      version: MIGRATION_PACKAGE_VERSION,
      schemaVersion: SCHEMA_VERSION,
      kind: "v538-account-backup",
      accountId: id,
      accountName: acc ? acc.name : null,
      exportedAt: nowIso(),
      appVersion: VERSION,
      account: acc ? JSON.parse(JSON.stringify(acc)) : null,
      localStorage: local,
      sessionStorage: session,
      attachments: {
        accountIndexedDb: [],
        note: "已包含当前账号 localStorage/sessionStorage（患者、病历、草稿、表单、OCR/检验状态、AI 配置等）。公共教材/ICD/药品/DRG/DIP/医保库和设备级灾难快照不复制；如账号使用独立附件库，需另行导出。"
      }
    };
  }
  function withChecksum(payload) {
    var copy = JSON.parse(JSON.stringify(payload));
    delete copy.checksum;
    return sha256Json(copy).then(function (hash) {
      copy.checksum = { algorithm: "SHA-256", value: hash, canonicalization: "sorted-json-without-checksum" };
      return copy;
    });
  }
  function exportAccountBackup(id) {
    return Promise.resolve(state.secureHydration).then(function () {
      return withChecksum(collectAccountBackup(id));
    }).then(function (payload) {
      var acc = state.registry.accounts.filter(function (a) { return a.id === payload.accountId; })[0];
      if (acc) { acc.lastExportAt = payload.exportedAt; acc.lastBackupAt = payload.exportedAt; saveRegistry(); }
      downloadJson("medrecord-v538-account-" + (acc ? safeName(acc.name) : "account") + "-" + stamp() + ".json", payload);
      return payload;
    });
  }
  function safeName(s) { return String(s || "account").replace(/[\\/:*?"<>|\s]+/g, "_").slice(0, 40); }
  function stamp() { return new Date().toISOString().replace(/[:T]/g, "-").slice(0, 19); }
  function downloadJson(filename, obj) {
    var text = JSON.stringify(obj, null, 2);
    var blob = new Blob([text], { type: "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (_) {} }, 3000);
  }
  function validateBackup(payload, options) {
    options = options || {};
    if (!payload || (payload.kind !== "v538-account-backup" && payload.format !== MIGRATION_PACKAGE_FORMAT)) {
      throw new Error("迁移包格式不识别，已拒绝导入");
    }
    if (payload.version !== MIGRATION_PACKAGE_VERSION || payload.schemaVersion !== SCHEMA_VERSION) {
      throw new Error("迁移包版本不兼容，已拒绝覆盖当前数据");
    }
    if (!payload.accountId || typeof payload.localStorage !== "object" || typeof payload.sessionStorage !== "object") {
      throw new Error("迁移包缺少账号 ID 或数据分区");
    }
    var expected = payload.checksum && payload.checksum.value;
    var copy = JSON.parse(JSON.stringify(payload));
    delete copy.checksum;
    return sha256Json(copy).then(function (actual) {
      if (!expected) throw new Error("迁移包缺少校验和，已拒绝导入");
      if (actual !== expected) throw new Error("迁移包校验失败：文件可能损坏、截断或被篡改，当前数据未覆盖");
      if (options.expectedAccountId && payload.accountId !== options.expectedAccountId) {
        var mismatch = new Error("迁移包属于其他账号；请选择“作为新账号导入”，不要静默合并到当前账号");
        mismatch.code = "ACCOUNT_MISMATCH";
        mismatch.packageAccountId = payload.accountId;
        mismatch.packageAccountName = payload.accountName || null;
        throw mismatch;
      }
      return payload;
    });
  }
  function mergeAccountBackup(payload, targetId) {
    var prefixes = { local: accountPrefix(targetId, "local"), session: accountPrefix(targetId, "session") };
    var result = { added: 0, updated: 0, skipped: 0, conflicts: [], keys: { local: 0, session: 0 } };
    Object.keys(prefixes).forEach(function (kind) {
      var prefix = prefixes[kind];
      var data = kind === "session" ? payload.sessionStorage : payload.localStorage;
      Object.keys(data || {}).forEach(function (logical) {
        result.keys[kind]++;
        var physical = prefix + logical;
        var existing = rawGet(kind, physical);
        if (existing === null) {
          rawSet(kind, physical, data[logical]);
          result.added++;
        } else if (existing === data[logical]) {
          result.skipped++;
        } else {
          result.conflicts.push({ kind: kind, key: logical });
          result.skipped++;
        }
      });
    });
    return result;
  }
  function overwriteAccountBackup(payload, targetId) {
    writeAccountBackup(payload, targetId);
    return {
      added: Object.keys(payload.localStorage || {}).length + Object.keys(payload.sessionStorage || {}).length,
      updated: 0,
      skipped: 0,
      conflicts: [],
      keys: {
        local: Object.keys(payload.localStorage || {}).length,
        session: Object.keys(payload.sessionStorage || {}).length
      }
    };
  }
  function applyAccountMetadata(payload, targetId, strategy) {
    var acc = state.registry.accounts.filter(function (a) { return a.id === targetId; })[0];
    if (!acc || !payload.account) return { activationMigrated: false, activationReset: false };
    var source = payload.account;
    var sameDevice = !source.deviceId || source.deviceId === getDeviceId();
    var activationKeys = ["activationUid", "activationCodeHash", "activationRole", "deviceId", "issuedAt", "expiresAt", "activatedAt"];
    var profileKeys = ["name", "pinHash", "pinSalt", "pinIterations", "lastExportAt", "lastBackupAt"];
    if (strategy === "overwrite") {
      profileKeys.forEach(function (k) {
        if (source[k] !== undefined) acc[k] = source[k];
      });
      if (sameDevice) {
        activationKeys.forEach(function (k) {
          if (source[k] !== undefined) acc[k] = source[k];
        });
      } else {
        activationKeys.forEach(function (k) { acc[k] = null; });
      }
    } else {
      ["pinHash", "pinSalt", "pinIterations"].forEach(function (k) {
        if ((acc[k] === null || acc[k] === undefined || acc[k] === "") && source[k] !== undefined) acc[k] = source[k];
      });
      if (!acc.name && source.name) acc.name = source.name;
      if (sameDevice) {
        activationKeys.forEach(function (k) {
          if ((acc[k] === null || acc[k] === undefined || acc[k] === "") && source[k] !== undefined) acc[k] = source[k];
        });
      }
    }
    acc.updatedAt = nowIso();
    return {
      activationMigrated: sameDevice && !!source.activationUid,
      activationReset: !sameDevice && !!source.activationUid
    };
  }
  function writeAccountBackup(payload, targetId) {
    var prefixes = { local: accountPrefix(targetId, "local"), session: accountPrefix(targetId, "session") };
    Object.keys(prefixes).forEach(function (kind) {
      var prefix = prefixes[kind];
      for (var i = rawLength(kind) - 1; i >= 0; i--) {
        var k = rawKeyAt(kind, i);
        if (k.indexOf(prefix) === 0) rawRemove(kind, k);
      }
      var data = kind === "session" ? payload.sessionStorage : payload.localStorage;
      Object.keys(data || {}).forEach(function (logical) {
        rawSet(kind, prefix + logical, data[logical]);
      });
    });
    return targetId;
  }
  function importAccountBackup(text, options) {
    options = options || {};
    var payload = safeJsonParse(text, null);
    var expectedId = options.mode === "new" ? null : (options.targetId || state.currentId);
    return validateBackup(payload, { expectedAccountId: expectedId }).then(function (valid) {
      var targetId;
      var strategy = options.strategy || "merge";
      if (options.mode === "new") {
        var originalId = valid.accountId;
        var collision = state.registry.accounts.some(function (a) { return a.id === originalId; });
        var acc = makeAccount(options.name || valid.accountName || ("恢复账号 " + new Date().toLocaleDateString()));
        var idRemapped = false;
        if (options.preserveAccountId !== false && !collision) {
          acc.id = originalId;
          if (valid.account && valid.account.createdAt) acc.createdAt = valid.account.createdAt;
        } else if (collision) {
          idRemapped = true;
        }
        state.registry.accounts.push(acc);
        targetId = acc.id;
        var counts = strategy === "overwrite"
          ? overwriteAccountBackup(valid, targetId)
          : mergeAccountBackup(valid, targetId);
        var meta = applyAccountMetadata(valid, targetId, strategy);
        state.currentId = targetId;
        state.registry.currentId = targetId;
        saveRegistry();
      } else {
        targetId = options.targetId || state.currentId;
        if (!state.registry.accounts.some(function (a) { return a.id === targetId; })) throw new Error("目标账号不存在");
        if (strategy === "overwrite" && !options.confirmedOverwrite) {
          var confirmErr = new Error("覆盖导入会替换当前账号同名键，必须二次确认");
          confirmErr.code = "OVERWRITE_CONFIRM_REQUIRED";
          throw confirmErr;
        }
        var result = strategy === "overwrite"
          ? overwriteAccountBackup(valid, targetId)
          : mergeAccountBackup(valid, targetId);
        var meta = applyAccountMetadata(valid, targetId, strategy);
        state.currentId = targetId;
        state.registry.currentId = targetId;
        saveRegistry();
        return {
          ok: true, accountId: targetId, importedAt: nowIso(), strategy: strategy,
          counts: { local: result.keys.local, session: result.keys.session },
          merge: result, activation: meta || null
        };
      }
      return {
        ok: true, accountId: targetId, originalAccountId: originalId, idRemapped: idRemapped,
        importedAt: nowIso(), strategy: strategy,
        counts: { local: Object.keys(valid.localStorage || {}).length, session: Object.keys(valid.sessionStorage || {}).length },
        merge: counts, activation: meta || null
      };
    });
  }

  function flushBeforeSwitch() {
    try {
      if (global.__emV360DraftApi && typeof global.__emV360DraftApi.savePlain === "function") {
        var result = global.__emV360DraftApi.savePlain();
        if (result === false) return Promise.resolve({ ok: false, reason: "draft_save_failed" });
      }
    } catch (e) {
      return Promise.resolve({ ok: false, reason: "draft_save_error:" + String(e && e.message || e) });
    }
    try { global.dispatchEvent(new Event("v538:beforeAccountSwitch")); } catch (_) {}
    if (typeof global.__v538FlushBeforeSwitch === "function") {
      return Promise.resolve(global.__v538FlushBeforeSwitch()).then(function (r) {
        if (r && r.ok === false) return r;
        return { ok: true };
      }).catch(function (e) { return { ok: false, reason: String(e && e.message || e) }; });
    }
    return Promise.resolve({ ok: true });
  }
  function requestSwitch(id, pin) {
    var acc = state.registry.accounts.filter(function (a) { return a.id === id; })[0];
    if (!acc) return Promise.reject(new Error("账号不存在"));
    return verifyPin(acc, pin).then(function (ok) {
      if (!ok) throw new Error("PIN 错误");
      return flushBeforeSwitch();
    }).then(function (flush) {
      if (!flush.ok) {
        var err = new Error("切换前保存未完成：" + flush.reason);
        err.code = "FLUSH_FAILED";
        throw err;
      }
      return switchAccount(id);
    });
  }

  /* ----------------------------- UI ----------------------------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function ensureStyle() {
    if (document.getElementById("v538AccountStyle")) return;
    var style = document.createElement("style");
    style.id = "v538AccountStyle";
    style.textContent = [
      "#v538AccountPill{position:fixed;top:8px;right:8px;z-index:100000;flex:0 0 auto;border:1px solid #c9ddff;background:#eef5ff;color:#174ea6;border-radius:999px;padding:7px 11px;font-size:12px;line-height:1;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer;box-shadow:0 3px 10px rgba(15,23,42,.18)}",
      "#v538AccountPill b{font-weight:700}",
      ".v538-mask{position:fixed;inset:0;background:rgba(15,23,42,.42);z-index:99999;display:none;align-items:flex-end;justify-content:center}",
      ".v538-mask.show{display:flex}",
      ".v538-panel{width:100%;max-width:460px;max-height:88vh;overflow:auto;background:#fff;border-radius:18px 18px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -10px 35px rgba(15,23,42,.22)}",
      ".v538-panel h3{margin:0 0 10px;font-size:17px;color:#172033}",
      ".v538-row{display:flex;gap:8px;align-items:center;margin:9px 0;flex-wrap:wrap}",
      ".v538-btn{border:1px solid #c8d4e8;background:#f8fafc;color:#1e293b;border-radius:10px;padding:8px 11px;font-size:13px;cursor:pointer}",
      ".v538-btn.primary{background:#1e6fd9;border-color:#1e6fd9;color:#fff}",
      ".v538-btn.danger{background:#fff1f2;border-color:#fecdd3;color:#b91c1c}",
      ".v538-btn:disabled{opacity:.45;cursor:not-allowed}",
      ".v538-input{width:100%;border:1px solid #cbd5e1;border-radius:10px;padding:9px 10px;font-size:14px;box-sizing:border-box}",
      "textarea.v538-input{min-height:72px;resize:vertical;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px}",
      ".v538-actbox{border:1px solid #bfdbfe;background:#eff6ff;border-radius:12px;padding:10px;margin:8px 0}",
      ".v538-acc{border:1px solid #e2e8f0;border-radius:12px;padding:10px;margin:8px 0;background:#f8fafc}",
      ".v538-acc.active{border-color:#93c5fd;background:#eff6ff}",
      ".v538-muted{color:#64748b;font-size:12px;line-height:1.55}",
      ".v538-warn{background:#fffbeb;border:1px solid #fde68a;color:#92400e;border-radius:10px;padding:9px 10px;font-size:12px;line-height:1.55;margin:8px 0}",
      ".v538-err{background:#fef2f2;border:1px solid #fecaca;color:#991b1b;border-radius:10px;padding:9px 10px;font-size:12px;line-height:1.55;margin:8px 0}",
      "#v538MigrationBanner{position:fixed;left:10px;right:10px;top:46px;z-index:99999;background:#172033;color:#e5e7eb;border-radius:12px;padding:10px 12px;font-size:12px;line-height:1.5;box-shadow:0 8px 24px rgba(0,0,0,.25)}",
      "#v538MigrationBanner button{margin-left:6px}",
      ".v542-acct-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:10px}",
      ".v542-acct-name{font-size:18px;font-weight:800;color:#172033;line-height:1.35;word-break:break-all}",
      ".v542-status{display:inline-block;margin-top:5px;border-radius:999px;padding:4px 9px;font-size:12px;font-weight:700}",
      ".v542-status.ok{background:#dcfce7;color:#166534}",
      ".v542-status.trial{background:#fef3c7;color:#92400e}",
      ".v542-info{border:1px solid #bbf7d0;background:#f0fdf4;color:#166534;border-radius:12px;padding:10px;font-size:13px;line-height:1.6;margin:8px 0}",
      ".v542-trial-banner{border:1px solid #fde68a;background:#fffbeb;color:#78350f;border-radius:12px;padding:12px;margin:8px 0}",
      ".v542-trial-banner b{font-size:15px}",
      ".v542-trial-banner p{margin:6px 0 8px;font-size:12px;line-height:1.65;color:#92400e}",
      ".v542-details{border:1px solid #e2e8f0;border-radius:12px;background:#f8fafc;margin:8px 0;padding:0 10px}",
      ".v542-details summary{cursor:pointer;padding:10px 0;font-size:13px;font-weight:700;color:#334155;list-style:none}",
      ".v542-details summary::-webkit-details-marker{display:none}",
      ".v542-details summary::before{content:'▸ ';color:#64748b}",
      ".v542-details[open] summary::before{content:'▾ '}",
      ".v542-details .v538-row{margin-top:4px}",
      "#v542TrialMask{position:fixed;inset:0;background:rgba(15,23,42,.48);z-index:100001;display:none;align-items:center;justify-content:center;padding:24px;box-sizing:border-box}",
      "#v542TrialMask.show{display:flex}",
      ".v542-trial-card{width:100%;max-width:380px;background:#fff;border-radius:20px;padding:22px 20px;box-shadow:0 18px 50px rgba(15,23,42,.3)}",
      ".v542-trial-card .v542-badge{display:inline-block;background:#fef3c7;color:#92400e;border-radius:999px;padding:5px 10px;font-size:12px;font-weight:800;margin-bottom:10px}",
      ".v542-trial-card h4{margin:0 0 8px;font-size:19px;color:#172033}",
      ".v542-trial-card p{margin:0 0 16px;color:#64748b;font-size:13px;line-height:1.7}",
      ".v542-trial-actions{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap}"
    ].join("\n");
    document.head.appendChild(style);
  }
  function ensurePill() {
    if (document.getElementById("v538AccountPill")) return;
    var topbar = document.querySelector(".ctx-bar-top") || document.querySelector(".topbar") || document.querySelector("header") || document.body;
    var pill = document.createElement("button");
    pill.id = "v538AccountPill";
    pill.type = "button";
    pill.addEventListener("click", openModal);
    document.body.appendChild(pill);
    renderPill();
  }
  function renderPill() {
    var pill = document.getElementById("v538AccountPill");
    var acc = currentAccount();
    if (!pill || !acc) return;
    var verified = isAccountVerified(acc);
    pill.innerHTML = "账号：<b>" + esc(accountDisplayName(acc)) + "</b>" + (verified ? "" : " · 试用");
    pill.title = accountStatusText(acc);
  }
  function closeModal() {
    var mask = document.getElementById("v538AccountMask");
    if (mask) mask.classList.remove("show");
  }
  function openModal() {
    ensureStyle();
    var mask = document.getElementById("v538AccountMask");
    if (!mask) {
      mask = document.createElement("div");
      mask.id = "v538AccountMask";
      mask.className = "v538-mask";
      mask.innerHTML = '<div class="v538-panel" id="v538AccountPanel"></div>';
      mask.addEventListener("click", function (e) { if (e.target === mask) closeModal(); });
      document.body.appendChild(mask);
    }
    renderModal();
    mask.classList.add("show");
  }
  function formatDate(iso) {
    if (!iso) return "未设置";
    var d = new Date(iso);
    return isNaN(d.getTime()) ? String(iso) : d.toLocaleString();
  }
  function renderModal() {
    var panel = document.getElementById("v538AccountPanel");
    if (!panel) return;
    var acc = currentAccount();
    var verified = isAccountVerified(acc);
    var mig = state.registry.migration || {};
    var rows = listAccounts().map(function (a) {
      var aVerified = isAccountVerified(a);
      return '<div class="v538-acc ' + (a.id === state.currentId ? "active" : "") + '">' +
        '<div><b>' + esc(accountDisplayName(a)) + '</b> ' +
        '<span class="v542-status ' + (aVerified ? "ok" : "trial") + '">' + (aVerified ? "已验证" : "试用") + '</span>' +
        (a.pinHash ? ' <span class="v538-muted">PIN已设置</span>' : ' <span class="v538-muted">未设PIN</span>') +
        (a.id === state.currentId ? ' <span class="v538-muted">当前</span>' : '') + '</div>' +
        '<div class="v538-muted">' + esc(accountStatusText(a)) + '</div>' +
        '<div class="v538-row">' +
        (a.id === state.currentId ? "" : '<button class="v538-btn primary" data-act="switch" data-id="' + esc(a.id) + '">切换</button>') +
        '<button class="v538-btn" data-act="rename" data-id="' + esc(a.id) + '">重命名</button>' +
        '<button class="v538-btn" data-act="pin" data-id="' + esc(a.id) + '">' + (a.pinHash ? "修改PIN" : "设置PIN") + '</button>' +
        '<button class="v538-btn danger" data-act="delete" data-id="' + esc(a.id) + '">删除</button>' +
        '</div></div>';
    }).join("");
    var migrationBlock = state.migrationFailed
      ? '<div class="v538-err">本地存储命名空间初始化异常，请联系维护者：' + esc(mig.error || "") + '</div>'
      : "";
    panel.innerHTML =
      '<div class="v542-acct-head">' +
        '<div><div class="v542-acct-name">' + esc(accountDisplayName(acc)) + '</div>' +
        '<span class="v542-status ' + (verified ? "ok" : "trial") + '">' + (verified ? "已验证" : "仅可试用") + '</span></div>' +
        '<button class="v538-btn" data-act="close">关闭</button>' +
      '</div>' +
      '<div id="v538ModalMsg"></div>' +
      (verified
        ? '<div class="v542-info">' + esc(accountStatusText(acc)) + (acc && acc.activationRole ? "；角色：" + esc(acc.activationRole) : "") + '</div>'
        : '<div class="v542-trial-banner"><b>当前未完成设备验证</b><p>未验证账号仅可试用。病历录入、草稿和本机保存仍可继续；如需正式使用，请输入管理员发放的设备绑定开通码。</p>' +
          '<div class="v538-row"><button class="v538-btn primary" data-act="focus-code">输入开通码验证</button></div></div>') +
      migrationBlock +
      (secureVaultState.tampered ? '<div class="v538-err">安全存储被篡改或设备不匹配，已要求重新验证；本地病历和草稿未删除。</div>' : "") +
      '<div class="v538-actbox">' +
        '<b>设备开通码</b>' +
        '<div class="v538-muted">格式为 MEDACC1.载荷.签名，仅在本机验签，不联网。</div>' +
        '<textarea class="v538-input" id="v538ActivationCode" placeholder="在此粘贴 MEDACC1. 开头的开通码"></textarea>' +
        '<div class="v538-row"><button class="v538-btn primary" data-act="activate">' + (verified ? "重新校验开通码" : "校验并激活") + '</button></div>' +
      '</div>' +
      '<details class="v542-details"><summary>设备申请码</summary>' +
        '<div class="v538-muted">复制后发给管理员核验并签发设备绑定开通码。申请码只含随机安装标识和版本，不含病历或患者数据。</div>' +
        '<div class="v538-row"><button class="v538-btn primary" data-act="device-copy">复制设备申请码</button></div>' +
      '</details>' +
      '<details class="v542-details"><summary>协议与安全说明</summary>' +
        '<div class="v538-muted">本版不做云端登录、实时协同或云备份；PIN 仅防本机普通打开/误开，不等同抗 root 强加密。开通码仅限指定设备和人员使用，禁止未经授权逆向、破解、转售或共享。</div>' +
      '</details>' +
      '<div class="v538-row" style="justify-content:flex-end"><button class="v538-btn" data-act="close">关闭</button></div>';
    panel.querySelectorAll("[data-act]").forEach(function (btn) {
      btn.addEventListener("click", function () { handleAction(btn.getAttribute("data-act"), btn.getAttribute("data-id")); });
    });
  }
  var trialNoticeShown = false;
  function maybeShowTrialNotice(opts) {
    opts = opts || {};
    if (trialNoticeShown && !opts.force) return;
    var acc = currentAccount();
    if (isAccountVerified(acc)) return;
    trialNoticeShown = true;
    var mask = document.getElementById("v542TrialMask");
    if (!mask) {
      mask = document.createElement("div");
      mask.id = "v542TrialMask";
      mask.innerHTML =
        '<div class="v542-trial-card" role="dialog" aria-modal="true">' +
          '<span class="v542-badge">仅可试用</span>' +
          '<h4>当前账号尚未验证</h4>' +
          '<p>未完成设备绑定验证前，软件按试用模式使用。本机病历录入、草稿和保存仍可继续；正式使用请输入管理员签发的开通码。</p>' +
          '<div class="v542-trial-actions">' +
            '<button class="v538-btn" data-trial="continue">继续试用</button>' +
            '<button class="v538-btn primary" data-trial="verify">去验证</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(mask);
      mask.addEventListener("click", function (e) { if (e.target === mask) closeTrialNotice(); });
      mask.querySelector('[data-trial="continue"]').addEventListener("click", closeTrialNotice);
      mask.querySelector('[data-trial="verify"]').addEventListener("click", function () {
        closeTrialNotice();
        openModal();
        setTimeout(function () {
          var input = document.getElementById("v538ActivationCode");
          if (input) { input.focus(); input.scrollIntoView({ behavior: "smooth", block: "center" }); }
        }, 250);
      });
    }
    mask.classList.add("show");
  }
  function closeTrialNotice() {
    var mask = document.getElementById("v542TrialMask");
    if (mask) mask.classList.remove("show");
  }
  function flash(msg, isErr) {
    var el = document.getElementById("v538ModalMsg");
    if (!el) return;
    el.innerHTML = '<div class="' + (isErr ? "v538-err" : "v538-warn") + '">' + esc(msg) + '</div>';
  }
  function promptText(title, defaultValue, validate) {
    var v = global.prompt(title, defaultValue || "");
    if (v === null) return null;
    v = String(v).trim();
    if (validate) {
      var err = validate(v);
      if (err) { global.alert(err); return null; }
    }
    return v;
  }
  function handleAction(act, id) {
    var acc = currentAccount();
    if (act === "close") return closeModal();
    if (act === "focus-code") {
      var codeInput = document.getElementById("v538ActivationCode");
      if (codeInput) {
        codeInput.focus();
        codeInput.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }
    if (act === "activate") {
      var input = document.getElementById("v538ActivationCode");
      var code = input ? input.value : "";
      if (!String(code || "").trim()) { flash("请粘贴管理员发放的开通码", true); return; }
      activateAccount(code).then(function (r) {
        var pin = global.prompt("账号已激活。可设置至少 4 位本机 PIN；直接留空表示暂不设置。", "");
        var after = Promise.resolve();
        if (pin !== null && String(pin).length >= 4) {
          after = setPin(r.account.id, pin).catch(function (e) { flash("PIN 未保存：" + (e.message || e), true); });
        } else if (pin !== null && pin !== "") {
          flash("PIN 至少 4 位，本次未保存；可稍后在账号列表设置。", true);
        }
        return after;
      }).then(function () {
        global.alert("开通码校验通过，已切换到激活账号，页面将刷新。");
        global.location.reload();
      }).catch(function (e) {
        flash((e.code ? "[" + e.code + "] " : "") + (e.message || "开通码校验失败"), true);
      });
      return;
    }
    if (act === "device-copy") {
      copyText(buildDeviceRequestCode()).then(function () {
        flash("设备申请码已复制；请发送给管理员核验。申请码不含病历数据。");
      }).catch(function (e) { flash(e.message || "复制失败，请手动选择申请码复制", true); });
      return;
    }
  }
  function downloadMigrationBackup() {
    var mig = state.registry.migration || {};
    if (mig.backupId && global.indexedDB) {
      var req = global.indexedDB.open(MIGRATION_DB, 1);
      req.onsuccess = function () {
        var db = req.result;
        var tx = db.transaction(MIGRATION_STORE, "readonly");
        var get = tx.objectStore(MIGRATION_STORE).get(mig.backupId);
        get.onsuccess = function () {
          db.close();
          if (get.result && get.result.payload) downloadJson("medrecord-v538-pre-account-migration-" + stamp() + ".json", get.result.payload);
          else flash("未找到 IndexedDB 迁移快照；旧键仍保留。", true);
        };
        get.onerror = function () { db.close(); flash("读取迁移快照失败", true); };
      };
      req.onerror = function () { flash("迁移备份库打开失败", true); };
    } else {
      var payload = buildMigrationBackup({ note: "同步迁移快照未写入 IndexedDB；当前旧键仍保留。" });
      downloadJson("medrecord-v538-pre-account-migration-" + stamp() + ".json", payload);
    }
  }
  function showMigrationBanner() {
    return;
    if (document.getElementById("v538MigrationBanner")) return;
    var mig = state.registry.migration || {};
    if (mig.status !== "done" && !state.migrationFailed) return;
    var div = document.createElement("div");
    div.id = "v538MigrationBanner";
    div.innerHTML = state.migrationFailed
      ? "<b>账号迁移失败：</b>" + esc(mig.error || "未知错误") + "。旧数据未删除，当前按原存储运行；请导出快照并联系维护者。"
      : "<b>已完成本机账号迁移。</b>默认账号已接管患者/草稿/检验速录等账号数据；迁移前原始键保留。请下载并保存迁移前快照。" +
        '<button class="v538-btn" id="v538MigDownload">下载快照</button><button class="v538-btn" id="v538MigClose">知道了</button>';
    document.body.appendChild(div);
    var downloadBtn = document.getElementById("v538MigDownload");
    var closeBtn = document.getElementById("v538MigClose");
    if (downloadBtn) downloadBtn.onclick = downloadMigrationBackup;
    if (closeBtn) closeBtn.onclick = function () { div.remove(); };
  }
  function ensureMigrationFileInput() {
    var input = document.getElementById("v538MigrationFileInput");
    if (input) return input;
    input = document.createElement("input");
    input.id = "v538MigrationFileInput";
    input.type = "file";
    input.accept = ".json,application/json";
    input.style.display = "none";
    input.addEventListener("change", function () {
      var file = input.files && input.files[0];
      input.value = "";
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () { inspectMigrationText(String(reader.result || "")); };
      reader.onerror = function () { flash("文件读取失败，请重试或选择其他文件", true); };
      reader.readAsText(file, "utf-8");
    });
    document.body.appendChild(input);
    return input;
  }
  function openMigrationPicker() {
    return; /* migration package import removed from program */
  }
  function migrationMeta(payload) {
    return "账号：" + esc(payload.accountName || payload.accountId) +
      "；导出时间：" + esc(formatDate(payload.exportedAt)) +
      "；患者/草稿等键：" + Object.keys(payload.localStorage || {}).length +
      "，会话键：" + Object.keys(payload.sessionStorage || {}).length;
  }
  function inspectMigrationText(text) {
    pendingMigrationText = text;
    var preview = document.getElementById("v538ImportPreview");
    if (!preview) return;
    var payload = safeJsonParse(text, null);
    validateBackup(payload).then(function (valid) {
      var same = valid.accountId === state.currentId;
      var current = currentAccount();
      if (same) {
        preview.innerHTML =
          '<div class="v538-warn">' + migrationMeta(valid) + '</div>' +
          '<div class="v538-muted">当前账号：<b>' + esc(current ? current.name : valid.accountId) + '</b>。默认安全合并：仅补充当前账号缺失的键；同名冲突保留当前数据。覆盖导入会先清空当前账号命名空间再写入迁移包，必须二次确认。</div>' +
          '<label class="v538-row" style="margin-top:8px"><input type="radio" name="v538ImportStrategy" value="merge" checked> 安全合并（推荐）</label>' +
          '<label class="v538-row"><input type="radio" name="v538ImportStrategy" value="overwrite"> 覆盖当前账号（危险）</label>' +
          '<div class="v538-row" style="margin-top:8px"><button class="v538-btn primary" id="v538ImportConfirm">确认导入</button><button class="v538-btn" id="v538ImportCancel">取消</button></div>';
      } else {
        preview.innerHTML =
          '<div class="v538-err">' + migrationMeta(valid) + '<br>该迁移包属于另一个账号，不能静默合并到当前账号。可作为新账号导入；导入后会切换到该账号。</div>' +
          '<div class="v538-row" style="margin-top:8px"><button class="v538-btn primary" id="v538ImportAsNew">作为新账号导入</button><button class="v538-btn" id="v538ImportCancel">取消</button></div>';
      }
      document.getElementById("v538ImportCancel").onclick = function () { preview.innerHTML = ""; pendingMigrationText = null; };
      var confirmBtn = document.getElementById("v538ImportConfirm");
      if (confirmBtn) confirmBtn.onclick = function () {
        var strategy = (document.querySelector('input[name="v538ImportStrategy"]:checked') || {}).value || "merge";
        if (strategy === "overwrite" && !global.confirm("覆盖导入将替换当前账号的同名本地数据，且当前账号未导出的新数据可能丢失。确定继续？")) return;
        importAccountBackup(pendingMigrationText, { strategy: strategy, confirmedOverwrite: true }).then(function (r) {
          var tip = r.activation && r.activation.activationReset ? "\n\n开通码绑定原设备，已自动清除；请在新手机复制设备申请码并重新验证。" : "";
          global.alert("迁移包导入完成：新增/更新 " + JSON.stringify(r.merge || r.counts) + "。页面将刷新。" + tip);
          global.location.reload();
        }).catch(function (e) { flash(e.message || "导入失败，当前数据未覆盖", true); });
      };
      var newBtn = document.getElementById("v538ImportAsNew");
      if (newBtn) newBtn.onclick = function () {
        if (!global.confirm("将把迁移包导入为独立新账号，不会合并到当前账号。确定继续？")) return;
        importAccountBackup(pendingMigrationText, { mode: "new", strategy: "merge" }).then(function (r) {
          var tip = r.activation && r.activation.activationReset ? "\n\n开通码绑定原设备，已自动清除；请在新手机复制设备申请码并重新验证。" : "";
          global.alert("已作为新账号导入，页面将刷新。" + tip);
          global.location.reload();
        }).catch(function (e) { flash(e.message || "导入失败，当前数据未覆盖", true); });
      };
    }).catch(function (e) {
      preview.innerHTML = '<div class="v538-err">' + esc(e.message || "迁移包校验失败") + "；当前数据未覆盖。</div>";
    });
  }
  var EMPTY_MIGRATION_DISMISS_KEY = "__v538_empty_migration_dismissed_v1";
  function syncEmptyMigrationBodyClass() {
    var visible = !!(document.getElementById("v538EmptyMigrationCard") || document.getElementById("v538EmptyMigrationBanner"));
    document.body.classList.toggle("v538-empty-migration-visible", visible);
  }
  function showEmptyMigrationCard() {
    return;
    var box = document.getElementById("patListBox");
    var boxVisible = !!box && box.offsetParent !== null;
    if (boxVisible && document.getElementById("v538EmptyMigrationCard")) { syncEmptyMigrationBodyClass(); return; }
    if (!boxVisible && document.getElementById("v538EmptyMigrationBanner")) { syncEmptyMigrationBodyClass(); return; }
    try {
      if (global.localStorage.getItem(EMPTY_MIGRATION_DISMISS_KEY) === "1") { syncEmptyMigrationBodyClass(); return; }
    } catch (_) {}
    var search = document.getElementById("patSearch");
    if (search && String(search.value || "").trim()) return;
    var hasPatients = false;
    try {
      var rawPatients = global.localStorage.getItem("medPatients_v3");
      var arr = safeJsonParse(rawPatients, []);
      hasPatients = Array.isArray(arr) ? arr.length > 0 : !!arr && Object.keys(arr).length > 0;
    } catch (_) {}
    if (hasPatients || box.querySelector(".pat-card")) {
      try { global.localStorage.removeItem(EMPTY_MIGRATION_DISMISS_KEY); } catch (_) {}
      syncEmptyMigrationBodyClass();
      return;
    }
    var hasDraft = false;
    try {
      for (var i = 0; i < global.localStorage.length; i++) {
        var k = global.localStorage.key(i) || "";
        if (/^(medEmFormDraft|medDocDrafts|medEmVisits)/i.test(k) && global.localStorage.getItem(k) && global.localStorage.getItem(k) !== "{}" && global.localStorage.getItem(k) !== "[]") { hasDraft = true; break; }
      }
    } catch (_) {}
    if (hasDraft) {
      try { global.localStorage.removeItem(EMPTY_MIGRATION_DISMISS_KEY); } catch (_) {}
      syncEmptyMigrationBodyClass();
      return;
    }
    var html =
      "<div style='display:flex;align-items:flex-start;justify-content:space-between;gap:8px'>" +
        "<b style='font-size:14px'>换机迁移提示</b>" +
        "<button type='button' data-act='empty-close' aria-label='关闭迁移提示' style='flex:0 0 auto;width:30px;height:30px;border:0;border-radius:50%;background:rgba(146,64,14,.1);color:#92400e;font-size:18px;line-height:1;cursor:pointer'>×</button>" +
      "</div>" +
      "<div style='margin-top:5px'>本机暂无病历，不会自动从旧手机下载；如已导出迁移包，请点导入。</div>" +
      "<div style='display:flex;gap:8px;flex-wrap:wrap;margin-top:9px'>" +
        "<button class='v538-btn primary' data-act='empty-import' style='margin-top:0;min-height:42px'>导入本地迁移包</button>" +
      "</div>";
    if (box && boxVisible) {
      var card = document.createElement("div");
      card.id = "v538EmptyMigrationCard";
      card.className = "card";
      card.style.cssText = "margin:10px 0;border:1px solid #fde68a;background:#fffbeb;color:#92400e;padding:13px 14px;border-radius:12px;font-size:13px;line-height:1.55";
      card.innerHTML = html;
      box.appendChild(card);
    } else {
      var banner = document.createElement("div");
      banner.id = "v538EmptyMigrationBanner";
      banner.style.cssText = "position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:99998;border:1px solid #fde68a;background:#fffbeb;color:#92400e;padding:12px 14px;border-radius:14px;font-size:13px;line-height:1.55;box-shadow:0 8px 24px rgba(15,23,42,.18)";
      banner.innerHTML = html;
      document.body.appendChild(banner);
    }
    syncEmptyMigrationBodyClass();
  }
  function initUi() {
    if (state.uiReady) return;
    state.uiReady = true;
    ensureStyle();
    ensurePill();
    /* code194 entry: account trial and migration status are inline in the portal header; no startup overlay stack. */
    Promise.resolve(state.secureHydration).then(function () {
      ensurePill();
      renderPill();
    }).catch(function () {
      ensurePill();
      renderPill();
    });
    if (global.MutationObserver) {
      var obs = new MutationObserver(function () { ensurePill(); });
      obs.observe(document.documentElement, { childList: true, subtree: true });
    }
    document.addEventListener("click", function (e) {
      var closeBtn = e.target && e.target.closest ? e.target.closest('[data-act="empty-close"]') : null;
      if (closeBtn) {
        e.preventDefault();
        try { global.localStorage.setItem(EMPTY_MIGRATION_DISMISS_KEY, "1"); } catch (_) {}
        var card = document.getElementById("v538EmptyMigrationCard");
        var banner = document.getElementById("v538EmptyMigrationBanner");
        if (card) card.remove();
        if (banner) banner.remove();
        syncEmptyMigrationBodyClass();
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initUi);
  else initUi();

  /* ----------------------------- 对外 API/测试 ----------------------------- */
  var api = {
    __installed: true,
    version: VERSION,
    schemaVersion: SCHEMA_VERSION,
    registry: state.registry,
    state: state,
    isGlobalKey: isGlobalKey,
    classifyKey: classifyKey,
    logicalKeys: function (kind) { return logicalKeys(kind || "local"); },
    enumerateStorage: enumerateStorage,
    listAccounts: listAccounts,
    currentAccount: currentAccount,
    isAccountVerified: isAccountVerified,
    accountStatusText: accountStatusText,
    maybeShowTrialNotice: maybeShowTrialNotice,
    createAccount: createAccount,
    activateAccount: activateAccount,
    verifyActivationCode: verifyActivationCode,
    parseActivationCode: parseActivationCode,
    switchTo: switchAccount,
    requestSwitch: requestSwitch,
    renameAccount: renameAccount,
    setPin: setPin,
    verifyPin: verifyPin,
    deleteAccount: deleteAccount,
    collectAccountBackup: collectAccountBackup,
    exportAccountBackup: exportAccountBackup,
    importAccountBackup: importAccountBackup,
    validateBackup: validateBackup,
    mergeAccountBackup: mergeAccountBackup,
    overwriteAccountBackup: overwriteAccountBackup,
    buildDeviceRequestCode: buildDeviceRequestCode,
    getDeviceId: getDeviceId,
    copyText: copyText,
    inspectMigrationText: inspectMigrationText,
    flushSecureState: flushSecureState,
    hydrateSecureVault: hydrateSecureVault,
    secureVaultState: secureVaultState,
    flushBeforeSwitch: flushBeforeSwitch,
    downloadMigrationBackup: downloadMigrationBackup,
    migrateNamespace: migrateNamespace,
    accountPrefix: accountPrefix,
    __test: {
      rawGet: rawGet, rawSet: rawSet, rawRemove: rawRemove, rawKeyAt: rawKeyAt,
      setCurrent: function (id) { state.currentId = id; state.registry.currentId = id; saveRegistry(); },
      hashPin: hashPin,
      setPinIterations: function (n) { pinIterations = Math.max(1, parseInt(n, 10) || 1); },
      setActivationPublicKey: function (jwk) { ACTIVATION_PUBLIC_KEYS.length = 0; ACTIVATION_PUBLIC_KEYS.push(jwk); },
      activationPublicKey: function () { return JSON.parse(JSON.stringify(ACTIVATION_PUBLIC_KEYS[0])); },
      canonicalJson: canonicalJson,
      sha256Json: sha256Json,
      writeAccountBackup: writeAccountBackup,
      buildMigrationBackup: buildMigrationBackup
    }
  };
  global.__v538Accounts = api;
})(typeof window !== "undefined" ? window : globalThis);

;

(function () {
  function __removeOcrGlobalBannerV527() {
    var b = document.getElementById('ocrGlobalProgV524');
    if (b && b.parentNode) b.parentNode.removeChild(b);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', __removeOcrGlobalBannerV527, { once: true });
  } else {
    __removeOcrGlobalBannerV527();
  }
  try {
    new MutationObserver(__removeOcrGlobalBannerV527).observe(document.documentElement, { childList: true, subtree: true });
  } catch (eOcrBannerV527) {}
  window.__removeOcrGlobalBannerV527 = __removeOcrGlobalBannerV527;
})();

;
window.__MR_BUILD_STAMP__='1798788859';
;
window.__v532DeepGate=true;
;

/* code182 真机白屏应急恢复：只恢复首页视图和遮罩，不删除、不清空任何病历/草稿/账号数据。 */
(function () {
  function visible(el) {
    try {
      if (!el) return false;
      var cs = window.getComputedStyle(el);
      var r = el.getBoundingClientRect();
      return cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity || 1) > 0.01 && r.width > 1 && r.height > 1;
    } catch (e) { return false; }
  }
  window.__medEmergencyRecover = function () {
    var result = { ok: false, level: "", activeView: "", removedMasks: [], error: "" };
    try {
      document.documentElement.classList.remove("boot-gate-v384");
      if (document.body) {
        document.body.style.visibility = "visible";
        document.body.style.opacity = "1";
      }
      var overlayIds = ["medDiagPanelV2", "medDiagBannerV2", "medBootFatalV1", "__medBootErrorBox", "medBootSoftEntryV1", "v541UpdateModal", "v541IntegrityModal"];
      overlayIds.forEach(function (id) {
        var el = document.getElementById(id);
        if (el) { el.style.display = "none"; result.removedMasks.push(id); }
      });
      document.querySelectorAll(".v538-mask,.modal-mask,.red-mask").forEach(function (m) {
        if (m.classList.contains("show") || m.style.display === "block" || m.style.display === "flex") {
          m.classList.remove("show");
          m.style.setProperty("display", "none", "important");
          result.removedMasks.push(m.id || m.className || "mask");
        }
      });

      try {
        if (window.__uiScopeRef) window.__uiScopeRef.page = "list";
      } catch (eScope) {}

      if (window.__homePortalNav) {
        try { if (typeof window.__homePortalNav.goHome === "function") window.__homePortalNav.goHome(); } catch (e1) {}
        try { if (typeof window.__homePortalNav.setLevel === "function") window.__homePortalNav.setLevel("root"); } catch (e2) {}
        try { result.level = window.__homePortalNav.getLevel ? String(window.__homePortalNav.getLevel()) : ""; } catch (e3) {}
      }
      if ((!window.__homePortalNav || result.level !== "root") && typeof window.showPatPage === "function") {
        try { window.showPatPage("list"); } catch (e4) {}
      }

      var pat = document.getElementById("view-pat");
      if (pat) {
        document.querySelectorAll(".view").forEach(function (v) { v.classList.remove("active"); });
        pat.classList.add("active");
        pat.style.display = "block";
      }
      var portal = document.getElementById("portalHeader");
      if (portal) portal.style.display = "block";
      var list = document.getElementById("pageList");
      if (list) list.style.display = "block";
      window.scrollTo(0, 0);
      result.activeView = pat ? pat.id : "";
      result.ok = true;
    } catch (e) {
      result.error = String(e && e.stack ? e.stack : e);
    }
    try { window.__medEmergencyResult = result; } catch (_) {}
    return result;
  };
  window.__medBlankScreenProbe = function () {
    try {
      var bodyText = (document.body && document.body.innerText ? document.body.innerText : "").trim();
      var portal = document.getElementById("portalHeader");
      var active = document.querySelector(".view.active");
      var openMasks = [];
      document.querySelectorAll(".v538-mask,.modal-mask,.red-mask,[id$='Mask'],[id$='Modal']").forEach(function (el) {
        if (visible(el)) openMasks.push({ id: el.id || "", cls: String(el.className || "").slice(0, 80) });
      });
      var visibleNodes = 0;
      var visibleTextLen = 0;
      var allNodes = document.querySelectorAll("body *");
      for (var ni = 0; ni < allNodes.length && ni < 6000; ni++) {
        var node = allNodes[ni];
        if (visible(node)) {
          var nodeText = (node.innerText || "").trim();
          if (nodeText) {
            visibleNodes += 1;
            visibleTextLen += nodeText.length;
          }
        }
      }
      var centerEl = null;
      try { centerEl = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2); } catch (eCenter) {}
      return {
        readyState: document.readyState,
        textLen: bodyText.length,
        visibleNodes: visibleNodes,
        visibleTextLen: visibleTextLen,
        contentVisible: visibleTextLen > 20 || visibleNodes >= 5,
        portalVisible: visible(portal),
        activeView: active ? active.id : "",
        level: window.__homePortalNav && window.__homePortalNav.getLevel ? String(window.__homePortalNav.getLevel()) : "",
        scrollY: window.scrollY || 0,
        innerWidth: window.innerWidth || 0,
        innerHeight: window.innerHeight || 0,
        devicePixelRatio: window.devicePixelRatio || 0,
        centerTag: centerEl ? centerEl.tagName : "",
        centerId: centerEl && centerEl.id ? String(centerEl.id) : "",
        bodyClass: document.body ? document.body.className : "",
        openMasks: openMasks.slice(0, 12)
      };
    } catch (e) { return { error: String(e && e.message ? e.message : e) }; }
  };
  function __medRecoverIfBlankAfterResize() {
    setTimeout(function () {
      try {
        var p = window.__medBlankScreenProbe && window.__medBlankScreenProbe();
        if (p && !p.portalVisible && !p.contentVisible && window.__medEmergencyRecover) {
          window.__medEmergencyRecover();
        }
      } catch (e) {}
    }, 250);
  }
  window.addEventListener("resize", __medRecoverIfBlankAfterResize);
  if (window.visualViewport && window.visualViewport.addEventListener) {
    window.visualViewport.addEventListener("resize", __medRecoverIfBlankAfterResize);
  }
})();

;
document.documentElement.classList.remove("boot-gate-v384");
;
(function(){try{var __medBootErrors=[];function __medRenderBootError(){try{var __medLoadComplete=window.__medBootLoadComplete&&window.__medBootLoadComplete();var __medHardFailure=window.__medHasHardBootFailure&&window.__medHasHardBootFailure();if((window.__medPageRenderUsable&&window.__medPageRenderUsable())||(__medLoadComplete&&!__medHardFailure)){var __medUsableBox=document.getElementById("__medBootErrorBox");if(__medUsableBox)__medUsableBox.style.display="none";if(window.__medShowSoftBootEntry&&!window.__medDiagnosticUserPinned)window.__medShowSoftBootEntry();return;}document.documentElement.classList.remove("boot-gate-v384");var box=document.getElementById("__medBootErrorBox");if(!box){box=document.createElement("div");box.id="__medBootErrorBox";box.style.cssText="position:fixed;left:0;right:0;top:0;z-index:2147483647;max-height:48vh;overflow:auto;background:#fff5f5;color:#7f1d1d;border-bottom:2px solid #dc2626;padding:12px 14px;font:12px/1.55 -apple-system,BlinkMacSystemFont,Segoe UI,Microsoft YaHei,sans-serif;white-space:pre-wrap;word-break:break-word;box-shadow:0 6px 20px rgba(0,0,0,.18)";(document.body||document.documentElement).appendChild(box);}box.textContent="页面启动遇到问题，本机已保存数据不会被删除：\n"+__medBootErrors.slice(0,8).join("\n")+(__medBootErrors.length>8?("\n…另有"+(__medBootErrors.length-8)+"条"):"");}catch(e){}}function __medAddBootError(kind,msg,src,line){try{var text=kind+": "+String(msg||"未知错误")+(src?(" @"+String(src).split("/").pop()+":"+line):"");if(__medBootErrors.indexOf(text)<0){__medBootErrors.push(text);window.__medBootErrors=__medBootErrors;__medRenderBootError();}}catch(e){}}window.addEventListener("error",function(ev){var e=ev&&ev.error;__medAddBootError("JS错误",(ev&&ev.message)||(e&&e.message)||"未知错误",(ev&&ev.filename)||(e&&e.filename),ev&&ev.lineno);},true);window.addEventListener("unhandledrejection",function(ev){var r=ev&&ev.reason;__medAddBootError("Promise错误",(r&&(r.stack||r.message))||String(r||"未知Promise错误"),"",0);});setTimeout(function(){try{document.documentElement.classList.remove("boot-gate-v384");if(__medBootErrors.length)__medRenderBootError();}catch(e){}},4000);setTimeout(function(){try{document.documentElement.classList.remove("boot-gate-v384");}catch(e){}},8000);window.__medBootForceShow=function(){try{document.documentElement.classList.remove("boot-gate-v384");var __medReadyLoad=window.__medBootLoadComplete&&window.__medBootLoadComplete();var __medReadyHard=window.__medHasHardBootFailure&&window.__medHasHardBootFailure();if(window.__medPageRenderUsable&&window.__medPageRenderUsable()){if(!window.__medDiagnosticUserPinned&&window.__medDismissBootOverlays)window.__medDismissBootOverlays(false);else{var __medReadyErrorBox=document.getElementById("__medBootErrorBox");if(__medReadyErrorBox)__medReadyErrorBox.style.display="none";var __medReadyDiag=document.getElementById("medDiagPanelV2");if(__medReadyDiag)__medReadyDiag.style.display="none";}return;}if(__medReadyLoad&&!__medReadyHard){if(!window.__medDiagnosticUserPinned){var __medSoftError=document.getElementById("__medBootErrorBox");if(__medSoftError)__medSoftError.style.display="none";if(window.__medShowSoftBootEntry)window.__medShowSoftBootEntry();}return;}if(window.__medDiagShow){window.__medDiagShow();}else if(__medBootErrors.length){__medRenderBootError();}}catch(e){}};}catch(e){}})();
;
/* v540 移动端可用性/安全区/整页弹层增强。
 * 只做样式、状态提示和非破坏性 UI 增强；不修改 localStorage/IndexedDB 键、账号命名空间、CSV 幂等或蓝牙 Bridge 契约。
 */
(function () {
  'use strict';
  var CSS = `
:root{
  --v540-safe-t:env(safe-area-inset-top,0px);
  --v540-safe-b:clamp(0px, env(safe-area-inset-bottom,0px), 20px);
  --v540-safe-l:env(safe-area-inset-left,0px);
  --v540-safe-r:env(safe-area-inset-right,0px);
  --v540-radius:14px;
  --v540-shadow:0 8px 24px rgba(15,23,42,.12);
}
html{-webkit-text-size-adjust:100%;}
body{overflow-x:hidden;padding-left:var(--v540-safe-l);padding-right:var(--v540-safe-r);}
@media (max-width:768px){
  body{font-size:15px;line-height:1.55;}
  .btn,button{min-height:44px!important;min-width:44px!important;}
  .btn{border-radius:12px!important;padding:10px 14px!important;font-weight:700!important;}
  input,select,textarea{font-size:16px!important;min-height:44px!important;}
  textarea{line-height:1.6!important;min-height:88px!important;}
  .card,.round-card,.modal-mask>div,#v531Modal>div{border-radius:var(--v540-radius)!important;}
  table{display:block;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;white-space:normal;}
  .data-mini,.notice,.card{overflow-wrap:anywhere;}
  #v539CsvBar{padding:10px!important;border-radius:14px!important;}
  #v539CsvBar>div:first-child{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px!important;}
  #v539CsvBar button,#v539CsvBar select{width:100%!important;min-height:44px!important;margin:0!important;}
  #v539CsvBar #v539CsvPick{grid-column:1/2;}
  #v539CsvBar #v539CsvStrategy{grid-column:1/2;}
  #v539CsvBar #v539CsvUndo,#v539CsvBar #v539CsvTpl{grid-column:auto;}
  #v529UnifiedOcrFab{right:12px!important;bottom:calc(88px + var(--v540-safe-b) + var(--v540-keyboard-h,0px))!important;max-width:52vw!important;min-height:48px!important;padding:12px 16px!important;z-index:290000!important;}
  #mrArchFloatBtnV490{right:10px!important;bottom:calc(78px + var(--v540-safe-b) + var(--v540-keyboard-h,0px))!important;min-height:44px!important;}
  #v537DrugFab{right:10px!important;bottom:calc(14px + var(--v540-safe-b) + var(--v540-keyboard-h,0px))!important;min-height:44px!important;}
  #careDockV494{left:10px!important;right:10px!important;bottom:calc(10px + var(--v540-safe-b))!important;max-width:none!important;}
  #appVerBadgeV381{bottom:calc(2px + var(--v540-safe-b))!important;}
  #patListBox{padding-bottom:calc(142px + var(--v540-safe-b))!important;}
  #pageList{padding-bottom:calc(112px + var(--v540-safe-b))!important;}
  /* code189 首页：工作台自带药品/OCR 入口，根视图不再让全局 FAB 悬浮压住主按钮；
     快捷工作台改为工作台内普通流，避免旧 WebView 固定定位/软键盘视口异常时漂到页面中部。 */
  body.v542-home-root #v529UnifiedOcrFab,
  body.v542-home-root #v537DrugFab,
  body.v542-home-root #mrArchFloatBtnV490{display:none!important;}
  body.v542-home-root #pageList{
    min-height:100vh;
    min-height:100dvh;
    display:block;
    padding-bottom:calc(24px + var(--v540-safe-b))!important;
  }
  body.v542-home-root main{padding-bottom:calc(14px + var(--v540-safe-b))!important;}
  body.v542-home-root #patListBox{padding-bottom:18px!important;}
  body.v542-home-root #v542HomeWorkbench{
    flex:0 0 auto;
    display:block;
    margin-bottom:14px!important;
  }
  body.v542-home-root #v542HomeWorkbench .hw-status{margin-bottom:10px!important;}
  body.v542-home-root #v542HomeWorkbench .hw-actions{
    display:grid!important;
    grid-template-columns:1fr 1fr;
    gap:8px;
    margin-top:10px!important;
    padding-top:0!important;
    position:static!important;
    transform:none!important;
    z-index:auto!important;
  }
  body.v542-home-root #careDockV494,
  body.v542-home-root #careDockPanelV494{
    display:none!important;
  }
  body.v542-home-root #careDockOpenBtnV494{width:100%;justify-content:center;}
  #pageList > #v536IcdPanel,
  #pageList > #v536IcdBundledBar{margin-bottom:8px!important;}
  #pageList > #v536IcdBundledBar{box-shadow:0 2px 10px rgba(15,118,110,.08);}
  body.v538-empty-migration-visible #v529UnifiedOcrFab,
  body.v538-empty-migration-visible #v537DrugFab{display:none!important;}
  #v538EmptyMigrationCard,#v538EmptyMigrationBanner{box-sizing:border-box!important;max-width:100%!important;}
  #v538EmptyMigrationCard button[data-act="empty-close"],
  #v538EmptyMigrationBanner button[data-act="empty-close"]{min-width:30px!important;width:30px!important;height:30px!important;padding:0!important;}
  #v538AccountPill{top:calc(8px + var(--v540-safe-t))!important;right:10px!important;max-width:42vw!important;min-height:44px!important;padding:10px 13px!important;}
  #pageEmWork .em-vitals-card .em-vit-box input{height:44px!important;min-height:44px!important;}
  #pageEmWork button,#pageEmWork .em-chip{min-height:44px!important;}
  #v538MigrationBanner{top:calc(50px + var(--v540-safe-t))!important;left:10px!important;right:10px!important;}
  .v538-mask{padding:0!important;align-items:stretch!important;justify-content:stretch!important;background:#f3f6fa!important;}
  .v538-panel{width:100%!important;max-width:none!important;height:100dvh!important;max-height:100dvh!important;border-radius:0!important;padding:calc(12px + var(--v540-safe-t)) 14px calc(16px + var(--v540-safe-b))!important;box-shadow:none!important;overflow-y:auto!important;-webkit-overflow-scrolling:touch!important;}
  .v538-panel h3{position:sticky;top:calc(-12px - var(--v540-safe-t));z-index:2;background:#f3f6fa;padding:4px 0 10px;margin:-4px 0 8px;}
  .v538-btn{min-height:46px;border-radius:12px!important;padding:10px 13px!important;font-size:14px!important;}
  .v538-input{min-height:46px;border-radius:12px!important;}
  .v538-row{gap:8px!important;}
  #v531Modal{padding:0!important;align-items:flex-end!important;}
  #v531DataFab,#v531TimeFab{display:none!important;}
  #v531Modal [style*="grid-template-columns"],#v531Modal .grid,#v531Modal .two-col,#v531Modal .cols{grid-template-columns:1fr!important;}
  #v531Modal>div{width:100%!important;max-width:none!important;height:auto!important;max-height:94dvh!important;border-radius:20px 20px 0 0!important;padding:calc(14px + var(--v540-safe-t)) 14px 0!important;overflow-y:auto!important;-webkit-overflow-scrolling:touch!important;background:#f4f7fb!important;display:flex!important;flex-direction:column!important;}
  #v531Modal #v535PackagePanel,
  #v531Modal #v536IcdPanel{background:#fff!important;border:1px solid #dbe4ef!important;border-radius:16px!important;box-shadow:0 6px 18px rgba(15,23,42,.07)!important;margin:10px 0 12px!important;padding:14px!important;}
  #v531Modal #v536IcdState{margin:0!important;}
  #v536IcdStateCard{border-radius:14px;padding:13px 14px;border:1px solid #dbe4ef;background:#f8fafc;}
  #v536IcdStateCard.is-success{background:#ecfdf5;border-color:#99f6e4;color:#166534;}
  #v536IcdStateCard.is-error{background:#fef2f2;border-color:#fecaca;color:#991b1b;}
  #v536IcdStateCard.is-loading{background:#eff6ff;border-color:#bfdbfe;color:#1e40af;}
  #v536IcdStateCard.is-empty{background:#f8fafc;border-color:#dbe4ef;color:#334155;}
  #v536IcdStateTitle{font-size:14px;font-weight:700;line-height:1.45;}
  #v536IcdStateDetail{font-size:12.5px;line-height:1.55;margin-top:5px;color:#475569;word-break:break-word;}
  #v536IcdStateCard.is-success #v536IcdStateDetail,
  #v536IcdStateCard.is-error #v536IcdStateDetail{color:inherit;opacity:.86;}
  .v536-state-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;}
  .v536-state-actions .single{grid-column:1/-1;}
  #v536IcdStateActions button{min-height:44px;border-radius:11px;padding:9px 11px;font-size:13px;font-weight:700;}
  #v536IcdProgress{height:8px;border-radius:999px;background:#dbeafe;overflow:hidden;margin-top:10px;}
  #v536IcdProgressBar{height:100%;width:0;background:#2563eb;border-radius:999px;transition:width .2s ease;}
  #v536IcdAdvanced{margin-top:10px;}
  #v536IcdAdvanced h4{margin:4px 0 8px;font-size:13px;color:#334155;}
  .v541-modal-footer{position:sticky;bottom:0;z-index:8;flex:0 0 auto;margin-top:auto!important;background:#f4f7fb;padding:10px 0 calc(10px + var(--v540-safe-b));border-top:1px solid #dbe4ef;box-shadow:0 -8px 18px rgba(15,23,42,.06);}
  .v541-modal-footer button{width:100%;min-height:46px;border-radius:12px;font-weight:700;}
  #v531Modal button{width:100%;}
  #v531Modal .v540-inline-actions{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}
  .modal-mask{padding:0!important;align-items:stretch!important;}
  .modal-mask>div{width:100%!important;max-width:none!important;max-height:100dvh!important;height:100dvh!important;border-radius:0!important;overflow-y:auto!important;}
  #uOcrMask{padding:0!important;}
  #uOcrMask>div{width:100%!important;max-width:none!important;max-height:100dvh!important;height:100dvh!important;border-radius:0!important;overflow-y:auto!important;}
  #ocrTripleBarV440{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:8px!important;}
  #ocrTripleBarV440>button{height:64px!important;min-height:64px!important;}
  #ocrToolRowV440{grid-template-columns:repeat(2,minmax(0,1fr))!important;}
  .v540-lib-card{margin:10px 0 12px;padding:12px;border:1px solid #bfdbfe;background:#eff6ff;border-radius:14px;color:#1e3a8a;font-size:12.5px;line-height:1.65;}
  .v540-lib-card b{font-size:13.5px;}
  .v540-lib-card .v540-steps{margin:7px 0 0;padding-left:18px;}
  .v540-legal{margin-top:14px;padding-top:10px;border-top:1px solid #e2e8f0;color:#64748b;font-size:11px;line-height:1.6;}
}
@media (min-width:769px){
  body{max-width:1100px;margin:0 auto;}
}
body.v540-modal-open #v529UnifiedOcrFab,
body.v540-modal-open #mrArchFloatBtnV490,
body.v540-modal-open #v537DrugFab,
body.v540-modal-open #careDockV494{display:none!important;}
.v540-lib-card,#v540OpenDataSafe{display:none!important;}
`;
  var style = document.createElement('style');
  style.id = 'v540-mobile-safe-area-style';
  style.textContent = CSS;
  document.head.appendChild(style);

  var LIB_HTML = '';
  var LEGAL_HTML =
    '<div class="v540-legal">用户协议与版权：本程序仅用于本机病历草稿、迁移和蓝牙发送辅助；开通码仅限指定设备与人员，禁止未经授权的逆向、破解、转售、共享开通码或绕过激活。PIN/激活加密只能提高普通使用门槛，不能替代系统级加密、root 防护或专业逆向对抗，也不承诺绝对安全。</div>';

  function injectInto(root, selector, addDataEntry) {
    if (!root) return;
    try {
      root.querySelectorAll('.v540-lib-card,#v540OpenDataSafe,#v531Modal .v540-lib-card').forEach(function(n){ n.remove(); });
    } catch (e) {}
    if (root.querySelector('.v540-legal')) return;
    var anchor = root.querySelector(selector) || root.firstElementChild;
    if (!anchor || !anchor.parentNode) return;
    var holder = document.createElement('div');
    holder.innerHTML = LEGAL_HTML;
    while (holder.firstChild) anchor.parentNode.insertBefore(holder.firstChild, anchor.nextSibling);
  }
  function enhanceModals() {
    var account = document.getElementById('v538AccountPanel');
    if (account) injectInto(account, 'h3', true);
    var data = document.getElementById('v531Modal');
    if (data) injectInto(data.firstElementChild || data, 'b,div', false);
  }
  function syncModalClass() {
    var open = false;
    var account = document.getElementById('v538AccountMask');
    if (account && account.classList.contains('show')) open = true;
    if (document.getElementById('v531Modal')) open = true;
    var generic = document.querySelector('.modal-mask,.red-mask,#uOcrMask');
    if (generic && generic.offsetParent !== null) open = true;
    if (!document.body) return;
    document.body.classList.toggle('v540-modal-open', open);
    enhanceModals();
  }
  new MutationObserver(syncModalClass).observe(document.documentElement, {
    attributes: true, subtree: true, attributeFilter: ['class', 'style', 'id']
  });
  document.addEventListener('focusin', function (e) {
    var t = e.target;
    if (!t || !/INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
    setTimeout(function () {
      try { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (_) {}
    }, 260);
  });
  if (window.visualViewport) {
    var activeEditable = function () {
      var el = document.activeElement;
      if (!el || !/INPUT|TEXTAREA|SELECT/.test(el.tagName)) return false;
      if (el.disabled || el.readOnly && el.tagName === 'INPUT') return false;
      var r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    var updateKb = function () {
      var rawH = Math.max(0, window.innerHeight - window.visualViewport.height);
      var h = activeEditable() && rawH > 80 ? rawH : 0;
      document.documentElement.style.setProperty('--v540-keyboard-h', h + 'px');
    };
    window.visualViewport.addEventListener('resize', updateKb);
    window.addEventListener('resize', updateKb);
    document.addEventListener('focusout', function () { setTimeout(updateKb, 120); });
    updateKb();
  }
  window.onBtBridgeError = function (msg) {
    var text = String(msg || '蓝牙连接失败');
    var status = document.getElementById('btSendStatus') || document.getElementById('edBtStatus') || document.getElementById('emBtAiStatus');
    if (status) {
      status.style.color = '#b91c1c';
      status.textContent = '⚠ ' + text + '。这是蓝牙连接/配对/权限问题，不是病历数据错误；请确认 HC-05 已通电、配对、在范围内且未被占用。原始详情已保留在调试信息中。';
    }
    if (window.toast) window.toast(text, true);
  };
  setInterval(syncModalClass, 1200);
  syncModalClass();
})();

;
/* v541 in-app APK update center.
 * Storage/account/migration/CSV/save-validation/Bluetooth logic is intentionally untouched.
 * HTML contains no signing private key; only the public verification key may be embedded.
 */
(function () {
  'use strict';
  var global = window;
  if (window.__v541UpdateCenter) return;

  var BUILD_CODE = 194;
  var BUILD_NAME = '5.41.27';
  var SKIP_KEY = '__v541_skip_update_code_v1';
  var LAST_CHECK_KEY = '__v541_last_check_at_v1';
  var DATA_SAFETY_KEY = '__v541_update_data_safety_ack_v1';
  var PRE_INSTALL_KEY = '__v541_pre_install_integrity_v1';
  var POST_RESULT_KEY = '__v541_post_install_integrity_result_v1';
  var SNAPSHOT_DB = 'medtool_pre_update_snapshot_v1';
  var SNAPSHOT_STORE = 'snapshots';
  var MIGRATION_GUIDE_KEY = '__v541_migration_guide_dismissed_v1';
  var MIGRATION_IMPORTED_KEY = '__v541_migration_imported_at_v1';
  var AUTO_CHECK_KEY = '__v541_auto_check_updates_v1';
  var MANIFEST_URL_KEY = '__v541_manifest_url';
  var LEGACY_MANIFEST_URL = 'https://ecn1fsty3kg1.doubao.link/app/app_17n0gmzsjqg/updates/release-manifest.json';
  var WEB_CONFIG = /*__V541_CONFIG__*/{"manifestUrl":"https://medtool-release.github.io/medtool-record-release/latest/release-manifest.json","legacyManifestUrl":"https://medtool-release.github.io/medtool-record-release/latest/release-manifest.json","publicKeyJwk":{"kty":"EC","x":"EfxXIHIhKCF8ZYGiX-R6q3thLGGqPAuBXo0Wi4I1eCg","y":"OoVCl7Fq-phJ9m8OdrvGtA7bYSD0onbtqJJlKkcri94","crv":"P-256"},"channel":"stable","versionCode":194,"versionName":"5.41.27"};

  var state = {
    config: null,
    manifest: null,
    downloading: false,
    downloadId: null,
    pendingFileName: '',
    installBlocked: '',
    modal: null,
    els: {},
    silentTimer: null,
    lastCheckAt: 0,
    moduleEvents: {},
    modulePickerId: ''
  };

  function $(id) { return document.getElementById(id); }
  function safeText(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  }); }
  function b64urlToBytes(b64) {
    var b = String(b64 || '').replace(/-/g, '+').replace(/_/g, '/');
    while (b.length % 4) b += '=';
    var bin = atob(b);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function canonicalJson(obj) {
    if (Array.isArray(obj)) return '[' + obj.map(canonicalJson).join(',') + ']';
    if (obj && typeof obj === 'object') {
      return '{' + Object.keys(obj).sort().map(function (k) {
        return JSON.stringify(k) + ':' + canonicalJson(obj[k]);
      }).join(',') + '}';
    }
    return JSON.stringify(obj);
  }
  function formatBytes(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(2) + ' MB';
  }
  function formatSpeed(n) { return formatBytes(n) + '/s'; }
  function formatEta(sec) {
    sec = Math.max(0, Math.ceil(Number(sec) || 0));
    if (sec < 60) return sec + ' 秒';
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ' 分 ' + s + ' 秒';
  }
  function nativeBridge() { return window.MedUpdateBridge || null; }
  function isAllowedUpdateUrl(url) {
    try {
      var u = new URL(String(url || ''));
      if (u.protocol === 'https:') return true;
      if (u.protocol !== 'http:') return false;
      var h = u.hostname.toLowerCase();
      return h === 'localhost' || h === '127.0.0.1' || h === '::1' ||
        h.indexOf('10.') === 0 || h.indexOf('192.168.') === 0 ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(h);
    } catch (e) { return false; }
  }
  function isAutoCheckEnabled() {
    try { return localStorage.getItem(AUTO_CHECK_KEY) !== '0'; } catch (e) { return true; }
  }
  function mergeConfig() {
    var cfg = {
      manifestUrl: WEB_CONFIG.manifestUrl || '',
      legacyManifestUrl: WEB_CONFIG.legacyManifestUrl || LEGACY_MANIFEST_URL,
      publicKeyJwk: WEB_CONFIG.publicKeyJwk || null,
      channel: WEB_CONFIG.channel || 'stable',
      versionCode: BUILD_CODE,
      versionName: BUILD_NAME,
      autoCheck: isAutoCheckEnabled(),
      native: false,
      updateSupported: false,
      moduleSupported: false
    };
    var n = nativeBridge();
    if (n && typeof n.getConfigJson === 'function') {
      try {
        var raw = n.getConfigJson();
        var nc = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (nc && typeof nc === 'object') {
          cfg.native = true;
          cfg.updateSupported = !!(nc.updateSupported || n.startDownload);
          cfg.moduleSupported = !!(nc.moduleUpdateSupported || n.startModuleDownload);
          cfg.autoCheckSupported = !!(nc.autoCheckSupported);
          if (nc.manifestUrl) cfg.manifestUrl = nc.manifestUrl;
          if (nc.publicKeyJwk && typeof nc.publicKeyJwk === 'object') cfg.publicKeyJwk = nc.publicKeyJwk;
          if (nc.versionCode) cfg.versionCode = Number(nc.versionCode);
          if (nc.versionName) cfg.versionName = String(nc.versionName);
          if (nc.channel) cfg.channel = nc.channel;
        }
      } catch (e) { /* native config is best-effort; web build config remains */ }
    }
    try {
      var localUrl = localStorage.getItem(MANIFEST_URL_KEY) || '';
      if (localUrl && isAllowedUpdateUrl(localUrl)) cfg.manifestUrl = localUrl;
    } catch (e) {}
    return cfg;
  }

  function compareVersionCode(a, b) {
    a = Number(a) || 0; b = Number(b) || 0;
    if (a > b) return 1;
    if (a < b) return -1;
    return 0;
  }
  function isForceUpdate(m, currentCode) {
    if (!m) return false;
    var remoteCode = Number(m.versionCode || 0);
    var newerAvailable = remoteCode > Number(currentCode || 0);
    if (newerAvailable && (m.forceUpdate === true || m.forceUpdate === 'true')) return true;
    var min = Number(m.minSupportedVersionCode || 0);
    return newerAvailable && min > 0 && currentCode < min;
  }
  function shouldPrompt(m, opts) {
    opts = opts || {};
    if (!m || compareVersionCode(m.versionCode, state.config.versionCode) <= 0) return false;
    if (opts.manual) return true;
    if (isForceUpdate(m, state.config.versionCode)) return true;
    var skipped = Number(localStorage.getItem(SKIP_KEY) || 0);
    return skipped !== Number(m.versionCode);
  }
  var MODULE_TYPES = {
    textbook: 1, drug_instructions: 1, icd10: 1, drg: 1, dip: 1,
    lab_templates: 1, ocr: 1, other: 1
  };
  var MODULE_STRATEGIES = {
    'existing-jsonl-import': 1, 'manual-zip-import': 1, 'manual-file-import': 1,
    'manual-csv-import': 1, 'cache-only': 1, 'ocr-resource': 1,
    'ocr-resource-download': 1, 'auto-extract': 1, other: 1
  };
  function validateModule(item) {
    if (!item || typeof item !== 'object') throw new Error('模块条目无效');
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(String(item.id || ''))) throw new Error('模块 ID 无效');
    if (!MODULE_TYPES[String(item.type || '')]) throw new Error('模块类型不在允许范围');
    if (!item.version || typeof item.version !== 'string') throw new Error('模块版本无效');
    if (!Number.isInteger(Number(item.versionCode)) || Number(item.versionCode) <= 0) throw new Error('模块 versionCode 无效');
    if (!item.title || typeof item.title !== 'string') throw new Error('模块标题无效');
    if (!isAllowedUpdateUrl(item.url)) throw new Error('模块下载地址必须是 HTTPS，或本机/私网 HTTP 源');
    if (!/^[a-fA-F0-9]{64}$/.test(String(item.sha256 || ''))) throw new Error('模块 SHA256 无效');
    if (!Number.isFinite(Number(item.size)) || Number(item.size) <= 0) throw new Error('模块大小无效');
    if (item.format && String(item.format).toLowerCase() !== 'zip') throw new Error('当前仅支持 ZIP 模块包');
    if (item.installStrategy && !MODULE_STRATEGIES[String(item.installStrategy)]) throw new Error('模块安装策略无效');
    if (item.minAppVersionCode != null && (!Number.isInteger(Number(item.minAppVersionCode)) || Number(item.minAppVersionCode) < 0)) {
      throw new Error('模块最低应用版本无效');
    }
    if (item.packageManifest != null && !['object', 'string'].includes(typeof item.packageManifest)) throw new Error('模块 packageManifest 无效');
    return item;
  }
  function validateManifest(m) {
    if (!m || typeof m !== 'object') throw new Error('清单格式无效');
    if (Number(m.schemaVersion) !== 1) throw new Error('不支持的 manifest schemaVersion');
    if (!Number.isInteger(Number(m.versionCode)) || Number(m.versionCode) <= 0) throw new Error('versionCode 无效');
    if (!m.versionName || typeof m.versionName !== 'string') throw new Error('versionName 无效');
    if (!isAllowedUpdateUrl(m.apkUrl)) throw new Error('APK 地址必须是 HTTPS，或本机/私网 HTTP 源');
    if (!/^[a-fA-F0-9]{64}$/.test(String(m.apkSha256 || ''))) throw new Error('APK SHA256 无效');
    if (!Number.isFinite(Number(m.apkSize)) || Number(m.apkSize) <= 0) throw new Error('APK 大小无效');
    if (!m.publishedAt || Number.isNaN(Date.parse(m.publishedAt))) throw new Error('发布时间无效');
    if (m.channel && typeof m.channel !== 'string') throw new Error('channel 无效');
    if (m.modules != null) {
      if (!Array.isArray(m.modules)) throw new Error('modules 必须是数组');
      m.modules.forEach(function (item) {
        // 未发布/仅占位的公共库条目用于说明缺口，不参与可下载模块校验；
        // 已标记发布或带下载产物的条目仍必须完整合法。
        var unavailable = item && (
          item.urlStatus === 'not-published' ||
          item.buildStatus === 'missing' ||
          item.buildStatus === 'package-script-only' ||
          (!item.url && !item.sha256 && !item.size)
        );
        if (!unavailable) validateModule(item);
      });
    }
    return m;
  }
  function rawEcdsaToDer(raw) {
    if (!raw || raw.length !== 64) throw new Error('ECDSA 原始签名必须是 64 字节 R||S');
    function derInteger(bytes) {
      var value = Array.prototype.slice.call(bytes);
      if (value[0] & 0x80) value.unshift(0);
      return [0x02, value.length].concat(value);
    }
    var r = derInteger(raw.slice(0, 32));
    var s = derInteger(raw.slice(32, 64));
    var body = r.concat(s);
    var header = body.length < 128 ? [0x30, body.length] : [0x30, 0x81, body.length];
    return new Uint8Array(header.concat(body));
  }
  async function verifyManifestSignature(m, cfg) {
    if (!cfg || !cfg.publicKeyJwk) {
      return { verified: false, reason: '未配置清单签名公钥；当前仅可用于实验通道，不能作为正式发布校验。' };
    }
    if (!m.signature) return { verified: false, reason: '清单缺少签名，已拒绝正式更新。' };
    try {
      var payload = Object.assign({}, m);
      delete payload.signature;
      var data = new TextEncoder().encode(canonicalJson(payload));
      var rawSignature = b64urlToBytes(m.signature);
      var key = await crypto.subtle.importKey('jwk', cfg.publicKeyJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      var ok = false;
      var verifyError = null;
      // 发布侧使用 R||S 原始签名；部分 WebView 版本按 DER 解析，因此两种格式都兼容。
      try {
        ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, rawSignature, data);
      } catch (e) { verifyError = e; }
      if (!ok) {
        try {
          ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, rawEcdsaToDer(rawSignature), data);
        } catch (e) { verifyError = e; }
      }
      if (verifyError && !ok) throw verifyError;
      return ok
        ? { verified: true, reason: '清单 ECDSA P-256 签名校验通过。' }
        : { verified: false, reason: '清单签名不匹配，已拒绝更新。' };
    } catch (e) {
      return { verified: false, reason: '签名校验异常：' + (e && e.message ? e.message : e) };
    }
  }

  function ensureStyles() {
    if ($('v541-update-style')) return;
    var css = document.createElement('style');
    css.id = 'v541-update-style';
    css.textContent = [
      '#v541UpdateModal{position:fixed;inset:0;z-index:2147483000;display:none;background:rgba(15,23,42,.46);padding:0;}',
      '#v541UpdateModal.show{display:flex;align-items:flex-end;justify-content:center;}',
      '.v541-sheet{width:100%;max-width:560px;height:auto;max-height:94dvh;margin-top:auto;background:#fff;border-radius:20px 20px 0 0;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 -12px 40px rgba(15,23,42,.22);padding-bottom:0;}',
      '.v541-head{display:flex;flex:0 0 auto;align-items:center;gap:10px;padding:16px 16px 12px;border-bottom:1px solid #e8edf4;position:sticky;top:0;background:#fff;z-index:2;}',
      '.v541-title{flex:1;font-size:18px;font-weight:700;color:#172033;}',
      '.v541-close{width:44px;height:44px;border:0;border-radius:50%;background:#f1f5f9;color:#475569;font-size:22px;line-height:1;flex:0 0 auto;}',
      '.v541-body{padding:16px;overflow-y:auto;-webkit-overflow-scrolling:touch;flex:1 1 auto;min-height:0;}',
      '.v541-version{font-size:14px;color:#64748b;margin-bottom:10px;}',
      '.v541-notes{white-space:pre-wrap;word-break:break-word;font-size:15px;line-height:1.65;color:#263244;background:#f8fafc;border:1px solid #e8edf4;border-radius:14px;padding:12px;margin:10px 0 14px;}',
      '.v541-meta{display:grid;grid-template-columns:1fr;gap:8px;font-size:13px;color:#475569;margin-bottom:12px;}',
      '.v541-meta div{background:#f8fafc;border-radius:10px;padding:9px 11px;}',
      '.v541-sig{border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.55;margin:10px 0 14px;}',
      '.v541-sig.ok{background:#ecfdf5;color:#0f766e;border:1px solid #99f6e4;}',
      '.v541-sig.bad{background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;}',
      '.v541-sig.warn{background:#fffbeb;color:#92400e;border:1px solid #fde68a;}',
      '.v541-safety{border-radius:12px;padding:11px 12px;font-size:12.5px;line-height:1.65;margin:10px 0 14px;background:#f0fdf4;color:#166534;border:1px solid #bbf7d0;}',
      '.v541-safety:empty{display:none;margin:0;padding:0;border:0;}',
      '.v541-safety.warn{background:#fffbeb;color:#92400e;border-color:#fde68a;}',
      '.v541-safety.danger{background:#fef2f2;color:#991b1b;border-color:#fecaca;}',
      '.v541-safety b{font-weight:800;}',
      '.v541-safety .v541-btn{min-height:42px;font-size:13px;margin-top:9px;width:100%;}',
      '.v541-linkbtn{border:0;background:transparent;color:#1d4ed8;font-size:12.5px;font-weight:700;padding:8px 0 2px;text-decoration:underline;}',
      '.v541-progress{display:none;margin:12px 0;}',
      '.v541-progress.show{display:block;}',
      '.v541-bar{height:10px;background:#e8eef7;border-radius:999px;overflow:hidden;}',
      '.v541-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#2563eb,#14b8a6);border-radius:999px;transition:width .2s;}',
      '.v541-progress-text{display:flex;justify-content:space-between;gap:10px;font-size:12px;color:#64748b;margin-top:7px;}',
      '.v541-msg{display:none;border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.55;margin:10px 0;}',
      '.v541-msg.show{display:block;}',
      '.v541-msg.err{background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;}',
      '.v541-msg.info{background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;}',
      '.v541-foot{display:grid;grid-template-columns:1fr 1fr;gap:10px;flex:0 0 auto;padding:12px 16px calc(12px + env(safe-area-inset-bottom));border-top:1px solid #e8edf4;background:#fff;position:static;z-index:2;}',
      '.v541-foot.single{grid-template-columns:1fr;}',
      '.v541-btn{min-height:50px;border:0;border-radius:14px;font-size:16px;font-weight:700;padding:0 16px;cursor:pointer;}',
      '.v541-btn.primary{background:#2563eb;color:#fff;}',
      '.v541-btn.ghost{background:#eef2f7;color:#334155;}',
      '.v541-btn.danger{background:#dc2626;color:#fff;}',
      '.v541-btn:disabled{opacity:.55;cursor:not-allowed;}',
      '.v541-entry-btn,#v541CheckUpdateBtn{min-height:46px;width:100%;margin:10px 0 0;border:1px solid #cfe0ff;background:#eef5ff;color:#1d4ed8;border-radius:14px;font-weight:700;}',
      '.v541-entry-note{font-size:12px;color:#64748b;margin:6px 0 0;line-height:1.5;}',
      '.v541-settings{border:1px solid #dbe4f0;border-radius:14px;padding:12px;margin:12px 0;background:#f8fafc;}',
      '.v541-settings label{display:flex;gap:8px;align-items:flex-start;font-size:13px;color:#263244;line-height:1.5;margin-bottom:8px;}',
      '.v541-settings input[type=checkbox]{margin-top:3px;}',
      '.v541-settings .v541-privacy{font-size:12px;color:#475569;line-height:1.6;background:#ecfdf5;border:1px solid #99f6e4;border-radius:10px;padding:9px 10px;margin:8px 0;}',
      '.v541-source-row{display:flex;gap:8px;margin:8px 0;}',
      '.v541-source-row input{flex:1;min-width:0;border:1px solid #cbd5e1;border-radius:10px;padding:9px 10px;font-size:12px;}',
      '.v541-mini-btn{border:1px solid #cfe0ff;background:#eef5ff;color:#1d4ed8;border-radius:10px;padding:8px 10px;font-size:12px;font-weight:700;white-space:nowrap;cursor:pointer;}',
      '.v541-mini-btn.ghost{background:#fff;color:#475569;border-color:#cbd5e1;}',
      '.v541-mini-btn.danger{background:#fff;color:#b91c1c;border-color:#fecaca;}',
      '.v541-source-warn{font-size:11.5px;color:#92400e;background:#fffbeb;border:1px solid #fde68a;border-radius:9px;padding:8px 9px;line-height:1.55;margin:8px 0;}',
      '.v541-modules{margin-top:14px;}',
      '.v541-section-title{font-size:15px;font-weight:800;color:#172033;margin:14px 0 8px;}',
      '.v541-module-card{border:1px solid #dbe4f0;border-radius:14px;padding:11px;margin:9px 0;background:#fff;}',
      '.v541-module-head{display:flex;justify-content:space-between;gap:8px;align-items:flex-start;flex-wrap:wrap;}',
      '.v541-module-head>div:first-child{flex:1 1 180px;min-width:0;}',
      '.v541-module-title{font-size:13.5px;font-weight:800;color:#1e293b;line-height:1.45;overflow-wrap:anywhere;}',
      '.v541-module-sub{font-size:11.5px;color:#64748b;line-height:1.5;margin-top:3px;}',
      '.v541-module-hash{overflow-wrap:anywhere;word-break:break-all;font-variant-numeric:tabular-nums;}',
      '.v541-module-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px;}',
      '.v541-module-status{font-size:11.5px;border-radius:999px;padding:3px 8px;white-space:normal;overflow-wrap:anywhere;background:#eef2f7;color:#475569;flex:0 1 auto;max-width:100%;}',
      '.v541-module-status.ok{background:#ecfdf5;color:#0f766e;}',
      '.v541-module-status.err{background:#fef2f2;color:#b91c1c;}',
      '.v541-module-status.run{background:#eff6ff;color:#1d4ed8;}',
      '.v541-module-actions{display:flex;flex-wrap:wrap;gap:7px;margin-top:9px;}',
      '.v541-module-progress{display:none;height:7px;background:#e8eef7;border-radius:999px;overflow:hidden;margin-top:9px;}',
      '.v541-module-progress.show{display:block;}',
      '.v541-module-progress i{display:block;height:100%;width:0;background:linear-gradient(90deg,#2563eb,#14b8a6);}',
      '.v541-module-msg{font-size:11.5px;line-height:1.55;color:#475569;margin-top:7px;white-space:pre-wrap;word-break:break-word;}',
      '.v541-module-msg.err{color:#b91c1c;}',
      '.v541-manual{border:1px dashed #cbd5e1;border-radius:12px;padding:10px;background:#f8fafc;margin-top:9px;}',
      '.v541-manual .v541-mini-btn{margin:5px 6px 0 0;}'
    ].join('\n');
    document.head.appendChild(css);
  }

  function ensureModal() {
    if ($('v541UpdateModal')) return state.modal;
    ensureStyles();
    var modal = document.createElement('div');
    modal.id = 'v541UpdateModal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML =
      '<div class="v541-sheet">' +
        '<div class="v541-head"><div class="v541-title">发现新版本</div><button class="v541-close" id="v541Close" aria-label="关闭">×</button></div>' +
        '<div class="v541-body">' +
          '<div class="v541-version" id="v541Version"></div>' +
          '<div class="v541-notes" id="v541Notes"></div>' +
          '<div class="v541-meta" id="v541Meta"></div>' +
          '<div class="v541-safety" id="v541Safety"></div>' +
          '<div class="v541-sig warn" id="v541Sig">正在校验签名…</div>' +
          '<div class="v541-progress" id="v541Progress"><div class="v541-bar"><i id="v541Bar"></i></div>' +
            '<div class="v541-progress-text"><span id="v541Percent">0%</span><span id="v541Speed"></span></div>' +
            '<div class="v541-progress-text"><span id="v541Downloaded"></span><span id="v541Eta"></span></div>' +
          '</div>' +
          '<div class="v541-msg" id="v541Message"></div>' +
          '<div id="v541CenterExtras"></div>' +
        '</div>' +
        '<div class="v541-foot" id="v541Foot"></div>' +
      '</div>';
    document.body.appendChild(modal);
    state.modal = modal;
    state.els = {
      title: modal.querySelector('.v541-title'), close: $('v541Close'), version: $('v541Version'),
      notes: $('v541Notes'), meta: $('v541Meta'), safety: $('v541Safety'), sig: $('v541Sig'), progress: $('v541Progress'),
      bar: $('v541Bar'), percent: $('v541Percent'), speed: $('v541Speed'), downloaded: $('v541Downloaded'),
      eta: $('v541Eta'), message: $('v541Message'), foot: $('v541Foot')
    };
    $('v541Close').addEventListener('click', function () { if (!isForceUpdate(state.manifest, state.config.versionCode)) hideModal(); });
    modal.addEventListener('click', function (e) {
      if (e.target === modal && !isForceUpdate(state.manifest, state.config.versionCode)) hideModal();
    });
    return modal;
  }

  function showMessage(type, text) {
    var el = state.els.message;
    if (!el) return;
    el.className = 'v541-msg show ' + (type === 'err' ? 'err' : 'info');
    el.textContent = text;
  }
  function clearMessage() {
    var el = state.els.message;
    if (el) { el.className = 'v541-msg'; el.textContent = ''; }
  }
  function setFooter(buttons, single) {
    var foot = state.els.foot;
    foot.innerHTML = '';
    foot.className = 'v541-foot' + (single ? ' single' : '');
    buttons.forEach(function (b) {
      var btn = document.createElement('button');
      btn.className = 'v541-btn ' + (b.kind || 'primary');
      btn.textContent = b.label;
      if (b.disabled) btn.disabled = true;
      btn.addEventListener('click', b.onClick);
      foot.appendChild(btn);
    });
  }
  function hideModal() {
    if (state.modal) state.modal.classList.remove('show');
    state.downloading = false;
  }
  function openModal(options) {
    ensureModal();
    state.modal.classList.add('show');
    var simple = !!(options && options.simple);
    var extras = $('v541CenterExtras');
    if (simple) {
      if (extras) extras.innerHTML = '';
    } else {
      try { renderCenterExtras(); } catch (e) {}
    }
  }

  function renderSafetyBox() {
    if (!state.els.safety) return;
    state.els.safety.className = 'v541-safety';
    state.els.safety.innerHTML =
      '<b>更新不会主动删除数据。</b>同包名、同 Release 签名且版本号更高时，系统会走覆盖安装，病历、草稿、账号和设置会保留；点击“立即更新”后会先在本机生成安全快照，更新后若校验异常可一键恢复。' +
      '<br><button class="v541-linkbtn" id="v541ExportMigration" type="button">导出完整迁移包</button>' +
      '<button class="v541-linkbtn" id="v541ImportMigration" type="button">导入迁移包</button>';
    var btn = $('v541ExportMigration');
    if (btn) btn.addEventListener('click', exportMigrationPackage);
    var importBtn = $('v541ImportMigration');
    if (importBtn) importBtn.addEventListener('click', function () {
      var bridge = window.MedMigrationBridge;
      if (bridge && typeof bridge.pickFile === 'function') {
        bridge.pickFile();
      } else if (typeof window.pickMigrationFileWeb === 'function') {
        window.pickMigrationFileWeb();
      } else {
        global.alert('当前环境不支持选择文件，请使用数据页导入。');
      }
    });
  }

  function renderManifest(m, sigResult) {
    ensureModal();
    var force = isForceUpdate(m, state.config.versionCode);
    state.installBlocked = '';
    state.els.title.textContent = force ? '必须更新后继续使用' : '发现新版本';
    state.els.version.textContent = 'v' + m.versionName + '（版本号 ' + m.versionCode + '） · 当前 v' + state.config.versionName;
    state.els.notes.textContent = m.releaseNotes || '本次更新包含稳定性与移动端体验优化。';
    state.els.meta.innerHTML =
      '<div>安装包大小：' + formatBytes(m.apkSize) + '</div>' +
      '<div>发布时间：' + safeText(new Date(m.publishedAt).toLocaleString('zh-CN')) + '</div>' +
      '<div>更新通道：' + safeText(m.channel || 'stable') + '</div>';
    renderSafetyBox();
    state.els.sig.className = 'v541-sig ' + (sigResult.verified ? 'ok' : (state.config.publicKeyJwk ? 'bad' : 'warn'));
    state.els.sig.textContent = sigResult.reason;
    state.els.progress.classList.remove('show');
    state.els.bar.style.width = '0%';
    state.els.percent.textContent = '0%';
    state.els.speed.textContent = '';
    state.els.downloaded.textContent = '';
    state.els.eta.textContent = '';
    clearMessage();
    if (force) {
      setFooter([
        { label: '立即更新', kind: 'primary', onClick: requestDownloadWithSafety },
        { label: '退出应用', kind: 'danger', onClick: exitApp }
      ], true);
    } else {
      setFooter([
        { label: '稍后更新', kind: 'ghost', onClick: skipUpdate },
        { label: '立即更新', kind: 'primary', onClick: requestDownloadWithSafety }
      ]);
    }
    openModal();
  }

  function skipUpdate() {
    if (state.manifest) localStorage.setItem(SKIP_KEY, String(state.manifest.versionCode));
    hideModal();
  }
  function exitApp() {
    var n = nativeBridge();
    if (n && typeof n.exitApp === 'function') {
      try { n.exitApp(); return; } catch (e) {}
    }
    try { window.close(); } catch (e) {}
  }

  function ackDataSafety(action) {
    try {
      var key = String(state.manifest && state.manifest.versionCode || BUILD_CODE);
      var raw = JSON.parse(localStorage.getItem(DATA_SAFETY_KEY) || '{}');
      raw[key] = { action: action, at: new Date().toISOString(), versionName: state.manifest && state.manifest.versionName || BUILD_NAME };
      localStorage.setItem(DATA_SAFETY_KEY, JSON.stringify(raw));
    } catch (e) {}
  }
  function requestDownloadWithSafety() {
    if (!state.manifest || state.downloading) return;
    state.downloading = true;
    state.els.progress.classList.add('show');
    state.els.bar.style.width = '0%';
    state.els.percent.textContent = '正在生成安全快照…';
    state.els.downloaded.textContent = '';
    state.els.eta.textContent = '';
    state.els.foot.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
    clearMessage();
    saveAutoSnapshot().then(function (snap) {
      state.downloading = false;
      ackDataSafety(snap && snap.ok ? 'download_auto_snapshot_ok' : 'download_auto_snapshot_failed_continue');
      if (snap && snap.ok) {
        showMessage('info', '安全快照已生成（' + formatBytes(snap.sizeBytes || 0) + '）。开始下载更新包。');
      } else {
        var ok = global.confirm('自动安全快照未能生成：' + ((snap && snap.message) || '存储空间或 IndexedDB 限制') + '\n\n仍可继续下载；建议先在数据页手动导出迁移包。是否继续？');
        if (!ok) {
          state.els.progress.classList.remove('show');
          setFooter([
            { label: '立即更新', kind: 'primary', onClick: requestDownloadWithSafety },
            { label: '稍后', kind: 'ghost', onClick: skipUpdate }
          ]);
          return;
        }
      }
      startDownload();
    }).catch(function (err) {
      state.downloading = false;
      state.els.progress.classList.remove('show');
      showMessage('err', '安全快照生成失败：' + ((err && err.message) || err));
      setFooter([
        { label: '重试', kind: 'primary', onClick: requestDownloadWithSafety },
        { label: '稍后', kind: 'ghost', onClick: skipUpdate }
      ]);
    });
  }
  function requestInstallWithSafety() {
    if (!state.pendingFileName) return;
    ackDataSafety('install_continue');
    installDownload();
  }
  function downloadJsonFile(payload, filename) {
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1500);
  }
  function bytesToBase64(bytes) {
    var bin = '';
    var chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }
  function saveMigrationText(text, filename) {
    var bridge = window.MedMigrationBridge;
    if (!bridge || typeof bridge.beginSave !== 'function') {
      downloadJsonFile(JSON.parse(text), filename);
      return Promise.resolve({ ok: true, mode: 'browser-download', fileName: filename });
    }
    return new Promise(function (resolve, reject) {
      try {
        var begin = JSON.parse(bridge.beginSave(filename) || '{}');
        if (!begin.ok) throw new Error(begin.msg || '无法创建迁移文件');
        var b64 = bytesToBase64(new TextEncoder().encode(text));
        var chunkSize = 384 * 1024;
        for (var i = 0; i < b64.length; i += chunkSize) {
          var appended = JSON.parse(bridge.appendSave(b64.slice(i, i + chunkSize)) || '{}');
          if (!appended.ok) throw new Error(appended.msg || '写入迁移文件失败');
        }
        var finished = JSON.parse(bridge.finishSave() || '{}');
        if (!finished.ok) throw new Error(finished.msg || '保存迁移文件失败');
        resolve(finished);
      } catch (e) {
        try { bridge.cancelSave && bridge.cancelSave(); } catch (_) {}
        reject(e);
      }
    });
  }
  function exportMigrationPackage(btn) {
    var api = window.__v531DataSafe;
    if (!api || typeof api.exportData !== 'function') {
      global.alert('数据安全模块尚未就绪，无法生成完整迁移包。请先在“数据安全/迁移”页使用导出功能。');
      return Promise.reject(new Error('EXPORT_API_UNAVAILABLE'));
    }
    var oldText = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = '正在汇总本地数据…'; }
    return api.exportData().then(function (data) {
      data.migrationKind = 'complete-local-migration';
      data.appVersion = 'v541-first-test-candidate';
      var stamp = new Date().toISOString().slice(0, 10);
      var filename = 'medrecord-migration-v541-' + stamp + '.json';
      var text = JSON.stringify(data, null, 2);
      return saveMigrationText(text, filename).then(function (saved) {
        var audit = data.partitions && data.partitions.storageAudit || {};
        var dbCount = audit.indexedDb && audit.indexedDb.databases ? audit.indexedDb.databases.length : 0;
        var blobText = audit.indexedDb && audit.indexedDb.totalBlobBytes ? formatBytes(audit.indexedDb.totalBlobBytes) : '0 B';
        showMessage('info', '迁移包已保存：' + (saved.fileName || filename) + '。包含 ' + data.counts.localStorageKeys + ' 个本地键、' + dbCount + ' 个 IndexedDB 库；Blob 归档 ' + blobText + '。若系统提示文件位置，请在“下载/病历助手迁移”目录查看。');
        if (btn) { btn.disabled = false; btn.textContent = oldText || '生成完整迁移包'; }
        return { data: data, saved: saved };
      });
    }).catch(function (err) {
      if (btn) { btn.disabled = false; btn.textContent = oldText || '生成完整迁移包'; }
      showMessage('err', '迁移包导出失败：' + ((err && err.message) || err) + '。可改用“数据”页导出；若提示空间不足，请先清理下载目录后重试。');
      throw err;
    });
  }
  function showInstallBlock(code, detail) {
    state.installBlocked = code || 'BLOCKED';
    state.els.safety.className = 'v541-safety danger';
    var title = code === 'SIGNATURE_MISMATCH'
      ? '签名/来源不一致，已阻止直接覆盖安装'
      : (code === 'VERSION_DOWNGRADE' ? '安装包版本不高于当前版本，已阻止降级安装' : '当前安装包不满足覆盖安装条件');
    state.els.safety.innerHTML =
      '<b>' + title + '</b><br>' + safeText(detail || '当前安装包与本机签名或版本不匹配，系统不会覆盖安装。请先导出迁移包，再卸载当前测试包、安装新签名包并一键导入。') +
      '<button class="v541-btn primary" id="v541BlockExport" type="button">生成完整迁移包</button>';
    var btn = $('v541BlockExport');
    if (btn) btn.addEventListener('click', function () { exportMigrationPackage(btn); });
    state.els.sig.className = 'v541-sig bad';
    state.els.sig.textContent = title;
    setFooter([
      { label: '生成迁移包', kind: 'primary', onClick: function () { exportMigrationPackage($('v541BlockExport')); } },
      { label: '关闭', kind: 'ghost', onClick: hideModal }
    ], true);
    openModal();
  }

  function startDownload() {
    if (!state.manifest || state.downloading) return;
    var m = state.manifest;
    var n = nativeBridge();
    if (!n || typeof n.startDownload !== 'function') {
      showMessage('info', '当前为网页/桌面环境，请在手机上使用应用内更新；也可手动打开 HTTPS 下载地址。');
      if (m.apkUrl) window.open(m.apkUrl, '_blank', 'noopener');
      return;
    }
    state.downloading = true;
    state.els.progress.classList.add('show');
    state.els.foot.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
    clearMessage();
    try {
      var res = n.startDownload(JSON.stringify({
        url: m.apkUrl,
        sha256: m.apkSha256,
        size: m.apkSize,
        versionName: m.versionName,
        versionCode: m.versionCode
      }));
      var r = typeof res === 'string' ? JSON.parse(res) : res;
      if (!r || r.ok === false) throw new Error(r && r.msg ? r.msg : '下载启动失败');
      state.downloadId = r.downloadId || ('v' + m.versionCode);
    } catch (e) {
      state.downloading = false;
      showMessage('err', '无法开始下载：' + (e.message || e) + '。可检查网络、存储空间或更新源配置后重试。');
      setFooter([{ label: '重试', kind: 'primary', onClick: startDownload }, { label: '关闭', kind: 'ghost', onClick: hideModal }]);
    }
  }

  function handleDownloadEvent(ev) {
    if (!ev || !state.modal) return;
    if (ev.type === 'progress') {
      var pct = Math.max(0, Math.min(100, Number(ev.percent) || 0));
      state.els.bar.style.width = pct + '%';
      state.els.percent.textContent = pct.toFixed(1) + '%';
      state.els.speed.textContent = ev.speed ? formatSpeed(ev.speed) : '';
      state.els.downloaded.textContent = formatBytes(ev.downloaded) + ' / ' + formatBytes(ev.total || state.manifest.apkSize);
      state.els.eta.textContent = ev.etaSeconds != null ? '预计剩余 ' + formatEta(ev.etaSeconds) : '';
    } else if (ev.type === 'complete') {
      state.downloading = false;
      state.pendingFileName = ev.fileName || '';
      state.els.bar.style.width = '100%';
      state.els.percent.textContent = '100%';
      showMessage('info', '下载完成且 SHA256 校验通过。点击“安装更新”，系统会引导允许安装未知来源应用。');
      setFooter([
        { label: '安装更新', kind: 'primary', onClick: requestInstallWithSafety },
        { label: '稍后安装', kind: 'ghost', onClick: hideModal }
      ]);
    } else if (ev.type === 'needPermission') {
      state.downloading = false;
      showMessage('info', '需要先允许“安装未知应用”权限。请点击“前往系统设置”，允许后返回本页再点安装。');
      setFooter([
        { label: '前往系统设置', kind: 'primary', onClick: openUnknownSources },
        { label: '稍后', kind: 'ghost', onClick: hideModal }
      ]);
    } else if (ev.type === 'error') {
      state.downloading = false;
      var msg = ev.message || '下载失败';
      if (ev.code === 'HASH_MISMATCH') msg = '安装包 SHA256 不匹配，已删除损坏文件，请重试。';
      if (ev.code === 'NO_SPACE') msg = '存储空间不足，请清理空间后重试。';
      if (ev.code === 'NETWORK') msg = '网络中断或更新源不可达，请检查网络后重试。';
      showMessage('err', msg);
      setFooter([
        { label: '重试', kind: 'primary', onClick: startDownload },
        { label: '关闭', kind: 'ghost', onClick: hideModal }
      ]);
    }
  }
  var MODULE_LABELS = {
    textbook: '教材/公共知识库', drug_instructions: '药品说明书库', icd10: 'ICD-10/医保诊断库',
    drg: 'DRG 目录', dip: 'DIP 目录', lab_templates: '检验模板', ocr: 'OCR 公共资源', other: '公共模块'
  };
  function moduleBridge() { return window.MedUpdateBridge || null; }
  function moduleNativeState() {
    var n = moduleBridge();
    if (!n || typeof n.getModuleStateJson !== 'function') return { modules: {} };
    try {
      var v = JSON.parse(n.getModuleStateJson());
      return v && v.modules && typeof v.modules === 'object' ? v : { modules: {} };
    } catch (e) { return { modules: {} }; }
  }
  function findManifestModule(id) {
    var list = state.manifest && Array.isArray(state.manifest.modules) ? state.manifest.modules : [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function moduleIsNewer(item, local) {
    if (!item) return false;
    var remoteCode = Number(item.versionCode) || 0;
    var localCode = Number(local && local.versionCode) || 0;
    if (remoteCode && remoteCode > localCode) return true;
    if (item.version && local && local.version && item.version !== local.version) {
      return compareVersionName(item.version, local.version) > 0;
    }
    return false;
  }
  function moduleStatusText(item, local) {
    if (!local || !local.status) return item ? '待下载' : '未选择';
    var pct = Math.max(0, Math.min(100, Number(local.progress) || 0));
    if (local.status === 'downloading') return '下载校验中 ' + pct + '%';
    if (local.status === 'ready') return '已下载校验，待手动导入';
    if (local.status === 'ready_manual_import') return '已保存，待手动导入';
    if (local.status === 'imported_manual') return '已记录手动导入';
    if (local.status === 'manual_import_failed') return '导入未完成，可重新选择或在原导入页处理';
    if (local.status === 'failed') return '下载/校验失败';
    if (local.status === 'cancelled') return '已取消';
    return String(local.status);
  }
  var BUILTIN_MEDICAL_MODULES = {
    icd10: {
      title: 'ICD-10 医保2.0公共编码库', type: 'icd10', version: 'v2-20270101', versionCode: 190,
      size: 3331497, sha256: 'e3de07ba70265398e661202c38fc447fff709f8b45a7a23dfef55debfdd1d8ee',
      note: '安装包内置 ZIP；启动后通过原生 asset 分块读取并自动导入。失败仅后台自动重试并显示只读诊断，不提供手动 ZIP 入口。'
    },
    lab_templates: {
      title: '检验录入示例速录模板', type: 'lab_templates', version: '20270101', versionCode: 190,
      size: 2377, sha256: '82cc0f61951ece72205b8d11365f880868ecea0ad184b810c729592beef4f834',
      note: '内置示例速录模板，可导入后手动增删改；不是用户医院真实检验项目目录，也不会覆盖已录入检验项。'
    },
    textbook: {
      title: '教材/基层知识库（14本）', type: 'textbook', version: 'v2-14books-20270101', versionCode: 190,
      size: 13970754, sha256: '3864689f12fdc3f131c647049e8899ae6e92043f49adb533bf28782b552d2e6f',
      note: '安装包保留 ZIP；空闲或首次使用教材引用、鉴别诊断/治疗原则联动、教材检索时自动解析导入，无需手动操作。'
    },
    drg: {
      title: 'DRG3.0 核心字典原始包', type: 'drg', version: '20270101', versionCode: 190,
      size: 76386, sha256: 'fe9a1140dd954896d2a941e46a5dc8bd306c79abed40f09ad1276988c4cb9dd8',
      note: '资产已内置，可保存/导入原始字典；当前版本不提供完整 DRG→ICD 映射、医保分组计算或自动编码，不能替代医保分组/编码审核。'
    },
    dip: {
      title: 'DIP 基层第一批子集', type: 'dip', version: '20261008', versionCode: 190,
      size: 16386, sha256: 'eddfce08ae0cab6308e99f376b994e90c2a115b6f55fbd8586c508ce431cd93d',
      note: '仅 127 条基层第一批子集，不是完整 DIP 字典；不能替代医保分组、编码审核或正式医保目录。'
    },
    drug_instructions: {
      title: '药品说明书查询', type: 'drug_instructions', version: '应用内查询入口', versionCode: 193,
      size: 0, sha256: '',
      note: '药品说明书查询入口保留在首页；更新中心仅显示本机知识库只读状态。'
    }
  };
  var MEDICAL_MODULE_ORDER = ['icd10', 'lab_templates', 'textbook', 'drug_instructions', 'drg', 'dip'];
  var medicalModuleState = { loading: false, loadedAt: 0, icd: null, textbook: null, resources: {}, ocr: null };
  var medicalPollTimer = null;
  function flattenTextbookStatuses(statuses) {
    var out = [];
    (Array.isArray(statuses) ? statuses : [statuses]).forEach(function (group) {
      if (!group) return;
      if (Array.isArray(group)) out = out.concat(group);
      else if (Array.isArray(group.sources)) out = out.concat(group.sources);
      else out.push(group);
    });
    return out;
  }
  function textbookCount(statuses) {
    return flattenTextbookStatuses(statuses).reduce(function (sum, s) {
      return sum + Number((s && (s.itemCount || s.count || s.records || s.imported)) || 0);
    }, 0);
  }
  function refreshMedicalModuleState() {
    if (medicalModuleState.loading) return Promise.resolve(medicalModuleState);
    medicalModuleState.loading = true;
    var api = window.__v536DataImport || {};
    var textbookApi = window.__v535DataImport || {};
    var resourceApi = window.__v542BundledResources || null;
    var icdPromise = Promise.resolve().then(function () {
      if (api.bundledIcdState) return api.bundledIcdState();
      return { importing: false, ready: false, error: '', source: null };
    }).then(function (syncState) {
      return Promise.resolve(api.icdSourceStatus ? api.icdSourceStatus() : null).catch(function () { return null; }).then(function (source) {
        return Object.assign({}, syncState, { source: source || syncState.source || null });
      });
    });
    var textbookPromise = Promise.resolve(textbookApi.sourceStatus ? textbookApi.sourceStatus() : []).catch(function () { return []; }).then(function (statuses) {
      var sync = textbookApi.bundledTextbookState ? textbookApi.bundledTextbookState() : {};
      var sources = flattenTextbookStatuses(statuses);
      var tbCnt = textbookCount(statuses);
      return Object.assign({}, sync, {
        statuses: statuses,
        sources: sources,
        count: tbCnt,
        bookCount: sources.filter(function (s) { return s && Number(s.itemCount || s.count || 0) > 0; }).length,
        ready: tbCnt > 0,
        error: tbCnt > 0 ? '' : (sync.error || '')
      });
    });
    var resourcePromise = resourceApi && resourceApi.status ? resourceApi.status().catch(function () { return {}; }) : Promise.resolve({});
    var ocrApi = window.__v543OcrResources || null;
    var ocrPromise = ocrApi && ocrApi.status ? ocrApi.status().catch(function () { return null; }) : Promise.resolve(null);
    return Promise.all([icdPromise, textbookPromise, resourcePromise, ocrPromise]).then(function (results) {
      medicalModuleState.icd = results[0];
      medicalModuleState.textbook = results[1];
      medicalModuleState.resources = results[2] || {};
      medicalModuleState.ocr = results[3] || null;
      medicalModuleState.loadedAt = Date.now();
      medicalModuleState.loading = false;
      renderModuleCards();
      var resourceImporting = Object.keys(medicalModuleState.resources || {}).some(function (id) {
        var r = medicalModuleState.resources[id];
        return !!(r && (r.importing || (r.importProgress && r.importProgress.active)));
      });
      var anyImporting = (medicalModuleState.icd && medicalModuleState.icd.importing) || (medicalModuleState.textbook && medicalModuleState.textbook.importing) || resourceImporting;
      if (anyImporting && !medicalPollTimer) {
        medicalPollTimer = setInterval(function () {
          refreshMedicalModuleState();
        }, 1500);
      } else if (!anyImporting && medicalPollTimer) {
        clearInterval(medicalPollTimer);
        medicalPollTimer = null;
      }
      return medicalModuleState;
    }).catch(function () {
      medicalModuleState.loading = false;
      return medicalModuleState;
    });
  }
  function medicalResourceState(id) {
    var r = medicalModuleState.resources && medicalModuleState.resources[id];
    return r || null;
  }
  function medicalStatusFor(id, item, local) {
    if (id === 'icd10') {
      var icd = medicalModuleState.icd || {};
      if (icd.importing) return { text: '正在自动导入内置 ICD…', cls: 'run' };
      if (icd.ready || (icd.source && Number(icd.source.itemCount) > 0)) {
        var n = Number((icd.source && icd.source.itemCount) || icd.count || 0);
        var review = Number((icd.source && (icd.source.reviewCount || icd.source.pendingReviewCount)) || 0);
        return { text: '已自动导入 · ' + n + ' 条' + (review ? ' · 待核对 ' + review : ''), cls: 'ok' };
      }
      if (icd.error) return { text: '内置资源异常，后台自动重试', cls: 'err' };
      return { text: '等待自动导入', cls: '' };
    }
    if (id === 'textbook') {
      var tb = medicalModuleState.textbook || {};
      if (tb.importing) return { text: '正在自动解析教材/基层库…', cls: 'run' };
      if (tb.ready || tb.count > 0) return { text: '已自动导入 · ' + (tb.bookCount || 0) + ' 个来源 / ' + tb.count + ' 条', cls: 'ok' };
      if (tb.error) return { text: '内置资源异常，将自动重试', cls: 'err' };
      return { text: '已内置；空闲或首次引用时自动解析', cls: '' };
    }
    if (id === 'lab_templates' || id === 'drg' || id === 'dip') {
      var r = medicalResourceState(id) || {};
      if (r.importing) return { text: '正在自动导入内置资源…', cls: 'run' };
      if (r.importedAt) {
        if (id === 'lab_templates') return { text: '已自动导入示例速录模板', cls: 'ok' };
        return { text: '已自动保存原始字典 · ' + (r.recordCountLabel || (r.recordCount || 0) + ' 条/行'), cls: 'ok' };
      }
      if (r.error) return { text: '内置资源异常，后台自动重试', cls: 'err' };
      return { text: '已内置，等待自动导入', cls: '' };
    }
    if (id === 'drug_instructions') {
      return { text: '首页药品说明书入口可直接查询', cls: 'ok' };
    }
    return { text: '只读状态', cls: '' };
  }
  function medicalActionsHtml(id, item, local) {
    /* code193：医学库全部随 APK 自动导入；更新中心不暴露下载、选 ZIP、重试、导入或管理按钮。 */
    return '';
  }
  function medicalExtraMessage(id) {
    if (id === 'icd10') {
      var icd = medicalModuleState.icd || {};
      if (icd.error) return '<div class="v541-module-msg err">内置资源异常：' + safeText(icd.error) + '。系统会在后台自动重试，无需额外操作。</div>';
      if (icd.importing) return '<div class="v541-module-msg">正在从安装包分块读取并自动导入，完成后计数与待核对队列会自动刷新。</div>';
      if (icd.ready || (icd.source && Number(icd.source.itemCount) > 0)) {
        return '<div class="v541-module-msg ok">已随安装包自动导入；计数、待核对和检索状态以本机 IndexedDB 为准。</div>';
      }
      return '';
    }
    if (id === 'textbook') {
      var tb = medicalModuleState.textbook || {};
      if (tb.count > 0 || tb.ready) return '<div class="v541-module-msg" style="color:#0f766e">教材数据已在本机可用，可直接用于教材检索与诊断/治疗联动。</div>';
      if (tb.error) return '<div class="v541-module-msg err">教材尚未写入本机（' + safeText(tb.error) + '）。将在首次引用时自动重试，不影响手写病历和普通保存。</div>';
      if (!tb.importing) return '<div class="v541-module-msg">教材/基层库已内置；首次使用教材检索或联动时自动解析，无需手动导入。</div>';
      return '';
    }
    if (id === 'lab_templates') {
      var labState = medicalResourceState(id) || {};
      return '<div class="v541-module-sub">内置示例速录模板，可导入后手动增删改；非医院真实检验项目目录。自动导入不会覆盖用户已录入检验项。' + (labState.recordCountLabel ? '<br>已保存：' + safeText(labState.recordCountLabel) : '') + '</div>';
    }
    if (id === 'drg') {
      var drgState = medicalResourceState(id) || {};
      return '<div class="v541-module-sub">当前版本自动保存 DRG3.0 原始字典；不提供完整 DRG→ICD 映射、医保分组计算或自动编码，不能替代医保分组/编码审核。' + (drgState.recordCountLabel ? '<br>已保存：' + safeText(drgState.recordCountLabel) : '') + '</div>';
    }
    if (id === 'dip') {
      var dipState = medicalResourceState(id) || {};
      return '<div class="v541-module-sub">仅 127 条基层第一批子集，不是完整 DIP 字典；不能替代医保分组、编码审核或正式医保目录。' + (dipState.recordCountLabel ? '<br>已保存：' + safeText(dipState.recordCountLabel) : '') + '</div>';
    }
    if (id === 'drug_instructions') {
      return '<div class="v541-module-sub">药品副作用原文已并入上方「中心文库」（仅不良反应说明），随包内置并支持 Git 在线升级。</div>';
    }
    return '';
  }
  function renderCenterExtras() {
    var host = $('v541CenterExtras');
    if (!host) return;
    host.innerHTML = '<div class="v541-modules"><div class="v541-section-title">中心文库与知识库状态</div><div id="v544CenterLibraryBox"></div><div id="v541ModuleList"></div></div>';
    if (!host.dataset.bound) {
      host.dataset.bound = '1';
      host.addEventListener('click', onCenterClick);
    }
    renderModuleCards();
    if (window.__centerLibrary) { try { window.__centerLibrary.renderCenterCard(); } catch (e) {} }
  }

  function renderModuleCards() {
    var listEl = $('v541ModuleList');
    if (!listEl) return;
    var remoteItems = state.manifest && Array.isArray(state.manifest.modules) ? state.manifest.modules : [];
    var nativeState = moduleNativeState();
    var modules = nativeState.modules || {};
    var remoteMap = {};
    remoteItems.forEach(function (m) { if (m && m.id) remoteMap[m.id] = m; });
    var localMap = {};
    Object.keys(modules).forEach(function (id) { localMap[id] = modules[id] || {}; });
    var itemMap = {};
    MEDICAL_MODULE_ORDER.forEach(function (id) {
      var base = BUILTIN_MEDICAL_MODULES[id] || {
        id: id, type: id, title: MODULE_LABELS[id] || id, version: '', versionCode: 0, size: 0, sha256: '', note: ''
      };
      itemMap[id] = Object.assign({ id: id }, base);
    });
    Object.keys(remoteMap).forEach(function (id) {
      itemMap[id] = Object.assign({}, itemMap[id] || { id: id, type: id, title: MODULE_LABELS[id] || id }, remoteMap[id]);
    });
    Object.keys(localMap).forEach(function (id) {
      var m = localMap[id];
      var merged = Object.assign({}, itemMap[id] || { id: id, type: m.type || id, title: m.title || MODULE_LABELS[id] || id });
      if (m.title) merged.title = m.title;
      if (m.version && !merged.version) merged.version = m.version;
      if (m.versionCode && !merged.versionCode) merged.versionCode = m.versionCode;
      if (m.size && !merged.size) merged.size = m.size;
      if (m.sha256 && !merged.sha256) merged.sha256 = m.sha256;
      if (m.expectedSha256 && !merged.sha256) merged.sha256 = m.expectedSha256;
      if (m.releaseNotes || m.importMessage || m.error) merged.releaseNotes = m.importMessage || m.error || m.releaseNotes || '';
      merged.localOnly = true;
      itemMap[id] = merged;
    });
    /* code193: 无可用资产的 OCR、完整 DIP、DRG→ICD 映射等远端/占位模块不渲染。 */
    var orderedIds = MEDICAL_MODULE_ORDER.filter(function (id) { return !!itemMap[id]; });
    var items = orderedIds.map(function (id) { return itemMap[id]; }).filter(Boolean);
    listEl.innerHTML = items.map(function (item) {
      var id = item.id;
      var local = modules[id] || {};
      var isMedical = !!BUILTIN_MEDICAL_MODULES[id];
      var newer = moduleIsNewer(item, local);
      var medical = medicalStatusFor(id, item, local);
      var placeholderModule = !isMedical && !item.url && !local.status && !local.downloadedFile && !local.error;
      var nativeDownloading = local.status === 'downloading';
      var medicalReady = isMedical && (medical.cls === 'ok');
      var downloading = nativeDownloading && !(medicalReady && (id === 'icd10' || id === 'textbook'));
      var failed = !medicalReady && (local.status === 'failed' || local.status === 'manual_import_failed');
      var pct = Math.max(0, Math.min(100, Number(local.progress) || 0));
      var medicalPct = Number((medicalModuleState.icd && medicalModuleState.icd.progress && medicalModuleState.icd.progress.percent) || 0);
      var statusClass = medical.cls || (placeholderModule ? '' : (downloading ? 'run' : (failed ? 'err' : (local.status === 'ready' || local.status === 'ready_manual_import' || local.status === 'imported_manual' ? 'ok' : ''))));
      var actions = isMedical ? medicalActionsHtml(id, item, local) : '';
      if (!isMedical) {
        if (downloading) {
          actions += '<button class="v541-mini-btn danger" data-action="module-cancel" data-id="' + safeText(id) + '">取消下载</button>';
        } else {
          var canDownload = !!item.url && (newer || !local.status || local.status === 'failed' || local.status === 'cancelled');
          if (canDownload) {
            actions += '<button class="v541-mini-btn" data-action="module-download" data-id="' + safeText(id) + '">下载并校验</button>';
          }
          if (local.downloadedFile || local.status === 'ready' || local.status === 'ready_manual_import' || local.status === 'imported_manual' || local.status === 'manual_import_failed') {
            actions += '<button class="v541-mini-btn ghost" data-action="module-copy" data-id="' + safeText(id) + '" data-version="' + safeText(local.version || item.version) + '">复制到下载目录</button>';
            actions += '<button class="v541-mini-btn ghost" data-action="module-rollback" data-id="' + safeText(id) + '" data-version="' + safeText(local.version || item.version) + '">切换上一缓存版</button>';
            actions += '<button class="v541-mini-btn ghost" data-action="module-pick" data-id="' + safeText(id) + '">重新选择本地包</button>';
          }
          if (item.type === 'icd10' && local.downloadedFile) {
            actions += '<button class="v541-mini-btn" data-action="module-open-icd" data-id="' + safeText(id) + '" data-version="' + safeText(local.version || item.version) + '">复制并打开 ICD 导入</button>';
          }
          if (item.type === 'drug_instructions' && local.downloadedFile) {
            actions += '<button class="v541-mini-btn" data-action="module-open-drug" data-id="' + safeText(id) + '" data-version="' + safeText(local.version || item.version) + '">复制并打开药品导入</button>';
          }
          if (local.status === 'ready' || local.status === 'ready_manual_import' || local.status === 'manual_import_failed') {
            actions += '<button class="v541-mini-btn ghost" data-action="module-import-ok" data-id="' + safeText(id) + '" data-version="' + safeText(local.version || item.version) + '">已在原流程导入成功</button>';
            actions += '<button class="v541-mini-btn danger" data-action="module-import-fail" data-id="' + safeText(id) + '" data-version="' + safeText(local.version || item.version) + '">导入未完成</button>';
          }
        }
      }
      var meta = '';
      if (item.note && !isMedical) meta += safeText(item.note) + '<br>';
      if (item.releaseNotes) meta += safeText(item.releaseNotes) + '<br>';
      meta += '版本 ' + safeText(item.version || '本地包') +
        (Number(item.size) > 0 ? ' · 包大小 ' + formatBytes(item.size) : '');
      if (local.sourceName) meta += '<br>本地来源：' + safeText(local.sourceName);
      if (local.importMessage) meta += '<br>导入反馈：' + safeText(local.importMessage);
      var err = failed && local.error ? '<div class="v541-module-msg err">' + safeText(local.error) + '</div>' : '';
      var residual = (medicalReady && nativeDownloading) ? '<div class="v541-module-msg">检测到旧的远端下载缓存仍在进行；它不会覆盖已成功导入的本机库，可点“清理残留下载”取消。</div>' : '';
      var indeterminateMedical = isMedical && medical.cls === 'run' && (id === 'icd10' || id === 'textbook');
      var progressVisible = downloading || indeterminateMedical;
      var pctValue = isMedical && medical.cls === 'run' ? medicalPct : pct;
      var progressText = isMedical && medical.cls === 'run' ? (medical.text + (medicalPct ? ' ' + medicalPct + '%' : '')) : (downloading ? pct + '%' : '');
      var extra = isMedical ? medicalExtraMessage(id) : '';
      return '<div class="v541-module-card" data-module-id="' + safeText(id) + '">' +
        '<div class="v541-module-head"><div>' +
          '<div class="v541-module-title">' + safeText(item.title || MODULE_LABELS[item.type] || item.id) + (item.localOnly && !isMedical ? '（本地）' : '') + '</div>' +
          '<div class="v541-module-sub">' + safeText(MODULE_LABELS[item.type] || item.type) + ' · ' + safeText(id) + '</div>' +
        '</div><span class="v541-module-status ' + statusClass + '">' + safeText(isMedical ? medical.text : (placeholderModule ? '未配置/暂无本地包' : moduleStatusText(item, local))) + '</span></div>' +
        '<div class="v541-module-sub v541-module-hash">' + meta + '</div>' +
        '<div class="v541-module-progress ' + (progressVisible ? 'show' : '') + '" id="v541ModuleProgress-' + safeText(id) + '"><i id="v541ModuleBar-' + safeText(id) + '" style="width:' + pctValue + '%"></i></div>' +
        (progressText ? '<div class="v541-module-msg" id="v541ModuleMsg-' + safeText(id) + '">' + safeText(progressText) + '</div>' : '') +
        err + residual + extra +
        '<div class="v541-module-actions">' + actions + '</div>' +
      '</div>';
    }).join('');
  }
  function onCenterClick(e) {
    var btn = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!btn) return;
    var action = btn.getAttribute('data-action');
    var n = moduleBridge();
    var id = btn.getAttribute('data-id') || '';
    var version = btn.getAttribute('data-version') || '';
    if (action === 'save-source' || action === 'save-check-source') {
      var input = $('v541SourceUrl');
      var url = input ? input.value.trim() : '';
      if (url && !isAllowedUpdateUrl(url)) { showMessage('err', '仅允许 HTTPS 静态源，或本机/局域网 HTTP 地址。'); return; }
      try { localStorage.setItem(MANIFEST_URL_KEY, url); } catch (err) {}
      state.config = mergeConfig();
      renderCenterExtras();
      if (action === 'save-check-source') checkUpdate(true);
      return;
    }
    if (action === 'legacy-source') {
      try { localStorage.setItem(MANIFEST_URL_KEY, LEGACY_MANIFEST_URL); } catch (err) {}
      state.config = mergeConfig();
      renderCenterExtras();
      checkUpdate(true);
      return;
    }
    if (action === 'clear-source') {
      try { localStorage.removeItem(MANIFEST_URL_KEY); } catch (err) {}
      state.config = mergeConfig();
      renderCenterExtras();
      showMessage('info', '已清除自定义源；不会自动使用旧临时短链作为正式源。');
      return;
    }
    if (action === 'pick-apk') {
      if (!n || typeof n.pickApkFile !== 'function') { alert('当前原生版本不支持离线 APK 选择。'); return; }
      n.pickApkFile();
      return;
    }
    if (action === 'pick-manual-zip') {
      var sel = $('v541ManualModuleId');
      id = sel ? sel.value : 'other';
      if (!n || typeof n.pickModuleFile !== 'function') { alert('当前原生版本不支持离线模块选择。'); return; }
      state.modulePickerId = id;
      n.pickModuleFile(id);
      return;
    }
    if (action === 'module-manage-icd') {
      if (window.__v536DataImport && window.__v536DataImport.openIcdManager) window.__v536DataImport.openIcdManager();
      else if (window.__v531DataSafe) window.__v531DataSafe.openDataModal();
      return;
    }
    if (action === 'module-manage-textbook') {
      if (window.__v531DataSafe && typeof window.__v531DataSafe.openDataModal === 'function') window.__v531DataSafe.openDataModal();
      setTimeout(function () {
        var panel = document.getElementById('v535PackagePanel');
        if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 350);
      return;
    }
    if (action === 'module-retry-icd') {
      var icdApi = window.__v536DataImport || {};
      if (typeof icdApi.retryBundledIcd !== 'function') { alert('当前版本缺少 ICD 重试接口。'); return; }
      renderModuleCards();
      icdApi.retryBundledIcd().then(function () {
        return refreshMedicalModuleState();
      }).catch(function (err) {
        alert('内置 ICD 导入失败，系统将在后台自动重试。');
        refreshMedicalModuleState();
      });
      return;
    }
    if (action === 'module-import-textbook') {
      var tbApi = window.__v535DataImport || {};
      if (typeof tbApi.ensureBundledTextbook !== 'function') { alert('当前版本缺少教材按需导入接口。'); return; }
      renderModuleCards();
      tbApi.ensureBundledTextbook().then(function () { return refreshMedicalModuleState(); }).catch(function (err) {
        alert('教材自动解析失败，将在后台或首次引用时重试。');
        refreshMedicalModuleState();
      });
      return;
    }
    if (action === 'module-import-resource') {
      var resources = window.__v542BundledResources;
      if (!resources || typeof resources.importAsset !== 'function') { alert('当前版本缺少内置资源导入组件。'); return; }
      btn.disabled = true;
      resources.importAsset(id).then(function (result) {
        return refreshMedicalModuleState().then(function () {
          alert((id === 'lab_templates' ? '示例模板' : '内置原始字典') + '已校验并保存：' + (result.recordCountLabel || ((result.recordCount || 0) + ' 行/条')) + '。\n\n' + (result.note || ''));
        });
      }).catch(function (err) {
        alert('内置资源自动导入失败，将在后台重试。');
      }).finally(function () { btn.disabled = false; renderModuleCards(); });
      return;
    }
    if (action === 'module-manage-resource') {
      var r = medicalResourceState(id) || {};
      alert(r.note || BUILTIN_MEDICAL_MODULES[id].note);
      return;
    }
    if (action === 'module-ocr-import') {
      var ocrApi = window.__v543OcrResources;
      if (!ocrApi || typeof ocrApi.pickImportFile !== 'function') { alert('当前版本缺少 OCR 资源导入组件。'); return; }
      ocrApi.pickImportFile();
      return;
    }
    if (action === 'module-ocr-status') {
      var ocrStatusApi = window.__v543OcrResources;
      if (!ocrStatusApi || typeof ocrStatusApi.openStatus !== 'function') { alert('当前版本缺少 OCR 状态组件。'); return; }
      ocrStatusApi.openStatus();
      return;
    }
    if (!n) { alert('MedUpdateBridge 不可用，请确认安装的是 code184/5.41.17 或更新版本。'); return; }
    if (action === 'module-download') {
      var item = findManifestModule(id);
      if (!item) { alert('清单中未找到该模块。'); return; }
      try {
        var res = JSON.parse(n.startModuleDownload(JSON.stringify(item)));
        if (!res.ok) alert(res.message || '无法开始下载');
      } catch (err) { alert('启动模块下载失败：' + err.message); }
      renderModuleCards();
      return;
    }
    if (action === 'module-cancel') { n.cancelModuleDownload(id); return; }
    if (action === 'module-copy') {
      var copy = JSON.parse(n.copyModuleToDownloads(JSON.stringify({ id: id, version: version })));
      alert(copy.message || (copy.ok ? '已复制' : '复制失败'));
      return;
    }
    if (action === 'module-pick') { state.modulePickerId = id; n.pickModuleFile(id); return; }
    if (action === 'module-rollback') {
      if (typeof n.rollbackModule !== 'function') { alert('当前原生版本不支持模块缓存回滚。'); return; }
      var rb = JSON.parse(n.rollbackModule(JSON.stringify({ id: id })));
      alert(rb.message || (rb.ok ? '已切换缓存版本' : '回滚失败'));
      renderModuleCards();
      return;
    }
    if (action === 'module-open-icd') {
      var icdCopy = JSON.parse(n.copyModuleToDownloads(JSON.stringify({ id: id, version: version })));
      if (!icdCopy.ok) { alert(icdCopy.message || '复制失败'); return; }
      var icdInput = $('v536IcdFile');
      if (icdInput) icdInput.click();
      else alert('已复制到下载目录，请进入 ICD/医保知识库导入页选择该 ZIP。');
      return;
    }
    if (action === 'module-open-drug') {
      var drugCopy = JSON.parse(n.copyModuleToDownloads(JSON.stringify({ id: id, version: version })));
      if (!drugCopy.ok) { alert(drugCopy.message || '复制失败'); return; }
      var drugInput = $('v537File');
      if (drugInput) drugInput.click();
      else alert('已复制到下载目录，请进入药品说明书导入页选择该 ZIP。');
      return;
    }
    if (action === 'module-import-ok' || action === 'module-import-fail') {
      var ok = action === 'module-import-ok';
      n.reportModuleImportResult(JSON.stringify({
        id: id, version: version, success: ok,
        message: ok ? '用户在现有导入流程反馈成功' : '用户反馈导入未完成或失败'
      }));
      renderModuleCards();
      return;
    }
  }
  function handleModuleEvent(ev) {
    if (!ev || ev.kind !== 'module') return;
    var id = ev.id || state.modulePickerId || 'module';
    if (ev.event === 'file_picked') {
      confirmPickedModule(ev);
      return;
    }
    if (ev.event === 'progress') {
      var bar = $('v541ModuleBar-' + id);
      var pct = Math.max(0, Math.min(100, Number(ev.progress) || 0));
      if (bar) bar.style.width = pct + '%';
      var msg = $('v541ModuleMsg-' + id);
      if (msg) msg.textContent = pct + '% · ' + formatBytes(ev.downloaded || ev.downloadedBytes || 0) + ' / ' + formatBytes(ev.total || ev.totalBytes || 0);
      return;
    }
    renderModuleCards();
  }
  function confirmPickedModule(ev) {
    var n = moduleBridge();
    if (!n) return;
    var meta = ev.moduleManifest && typeof ev.moduleManifest === 'object' ? ev.moduleManifest : {};
    var id = ev.id || ev.pickerId || state.modulePickerId || meta.id || 'other';
    var version = meta.version || '';
    if (!version) {
      version = window.prompt('请输入该离线模块版本（例如 20270101）：', 'local-' + new Date().toISOString().slice(0, 10));
      if (version === null) { n.discardPickedModule(ev.stageKey); return; }
      version = String(version).trim();
      if (!version) { n.discardPickedModule(ev.stageKey); return; }
    }
    var ok = window.confirm(
      '确认保存本地模块包？\n\n' +
      '文件：' + (ev.sourceName || '未命名 ZIP') + '\n' +
      '大小：' + formatBytes(ev.size || 0) + '\n' +
      'SHA256：' + (ev.sha256 || '') + '\n' +
      '版本：' + version + '\n\n' +
      '保存仅写入应用私有目录。ICD、药品、OCR 等不会自动写入公共医学库；后续需在原导入入口确认备份、选择文件并完成导入。'
    );
    if (!ok) { n.discardPickedModule(ev.stageKey); renderModuleCards(); return; }
    try {
      var res = JSON.parse(n.commitPickedModule(JSON.stringify({
        id: id,
        version: version,
        versionCode: meta.versionCode || 0,
        stageKey: ev.stageKey,
        sha256: ev.sha256,
        size: ev.size,
        sourceName: ev.sourceName,
        title: meta.title || ev.sourceName || id,
        type: meta.type || 'other',
        installStrategy: meta.installStrategy || 'manual-zip-import',
        packageManifest: meta
      })));
      window.alert(res.message || (res.ok ? '模块已校验保存' : '保存失败'));
    } catch (e) {
      window.alert('提交本地模块失败：' + e.message);
    }
    renderModuleCards();
  }
  function parseJsonArray(raw) {
    try { var v = JSON.parse(raw || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function getCriticalSnapshot() {
    var ls = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        ls[k] = localStorage.getItem(k);
      }
    } catch (e) {}
    var criticalKeys = [
      'medPatients_v3', 'medEmVisits_v3', 'medEmFormDraftV360', 'medDocDrafts',
      '__v538_account_registry_v1', '__v538_migration_backup_v1'
    ];
    var selected = {};
    criticalKeys.forEach(function (key) { if (Object.prototype.hasOwnProperty.call(ls, key)) selected[key] = ls[key]; });
    var snapshot = {
      at: new Date().toISOString(),
      versionCode: state.config && state.config.versionCode || BUILD_CODE,
      localStorageKeys: Object.keys(ls).length,
      patients: parseJsonArray(ls.medPatients_v3).length,
      emVisits: parseJsonArray(ls.medEmVisits_v3).length,
      draftLikeKeys: Object.keys(ls).filter(function (k) { return /draft|草稿/i.test(k); }).length,
      accounts: (function () {
        try {
          var reg = JSON.parse(ls.__v538_account_registry_v1 || 'null');
          if (!reg) return 0;
          return Array.isArray(reg.accounts) ? reg.accounts.length : Object.keys(reg.accounts || {}).length;
        } catch (e) { return 0; }
      })(),
      presentCriticalKeys: criticalKeys.filter(function (k) { return Object.prototype.hasOwnProperty.call(ls, k); }),
      criticalHash: ''
    };
    try {
      var api = window.__v531DataSafe;
      if (api && api.stableHash) snapshot.criticalHash = api.stableHash(selected);
    } catch (e) {}
    return Promise.resolve(snapshot).then(function (base) {
      var api = window.__v531DataSafe;
      if (!api || !api.idbGetAll) return base;
      return Promise.all([
        api.idbGetAll('kv').catch(function () { return {}; }),
        api.idbGetAll('center').catch(function () { return []; })
      ]).then(function (r) {
        base.idbKvKeys = Object.keys(r[0] || {}).length;
        base.centerRecords = Array.isArray(r[1]) ? r[1].length : 0;
        return base;
      });
    });
  }
  function openSnapshotDb() {
    return new Promise(function (resolve, reject) {
      if (typeof indexedDB === 'undefined') { reject(new Error('IndexedDB 不可用')); return; }
      var req;
      try { req = indexedDB.open(SNAPSHOT_DB, 1); } catch (e) { reject(e); return; }
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(SNAPSHOT_STORE)) db.createObjectStore(SNAPSHOT_STORE, { keyPath: 'key' });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('安全快照数据库打开失败')); };
    });
  }
  function snapshotTx(mode, fn) {
    return openSnapshotDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(SNAPSHOT_STORE, mode), os = tx.objectStore(SNAPSHOT_STORE), req;
        try { req = fn(os); } catch (e) { reject(e); return; }
        tx.oncomplete = function () { db.close(); resolve(req && req.result); };
        tx.onerror = function () { db.close(); reject(tx.error || new Error('安全快照事务失败')); };
        tx.onabort = function () { db.close(); reject(tx.error || new Error('安全快照事务中断')); };
      });
    });
  }
  function saveAutoSnapshot() {
    var api = window.__v531DataSafe;
    if (!api || typeof api.exportData !== 'function') {
      return Promise.resolve({ ok: false, reason: 'EXPORT_API_UNAVAILABLE', message: '数据归档模块未就绪' });
    }
    return api.exportData().then(function (payload) {
      payload.snapshotKind = 'pre_update_auto';
      payload.snapshotCreatedAt = new Date().toISOString();
      var sizeBytes = 0;
      try { sizeBytes = new Blob([JSON.stringify(payload)]).size; } catch (e) {}
      var record = {
        key: 'latest',
        payload: payload,
        createdAt: payload.snapshotCreatedAt,
        sizeBytes: sizeBytes,
        counts: payload.counts || {}
      };
      return snapshotTx('readwrite', function (os) { return os.put(record); }).then(function () {
        return { ok: true, sizeBytes: sizeBytes, counts: payload.counts || {}, at: record.createdAt };
      });
    }).catch(function (err) {
      var message = (err && err.message) || String(err);
      var reason = /Quota|space|容量|配额/i.test(message) ? 'QUOTA_EXCEEDED' : 'EXPORT_FAILED';
      return { ok: false, reason: reason, message: message };
    });
  }
  function getAutoSnapshot() {
    return snapshotTx('readonly', function (os) { return os.get('latest'); }).catch(function () { return null; });
  }
  function restoreAutoSnapshot() {
    return getAutoSnapshot().then(function (record) {
      if (!record || !record.payload) throw new Error('没有可用的更新前安全快照');
      var api = window.__v531DataSafe;
      if (!api || typeof api.importData !== 'function') throw new Error('当前版本不支持自动恢复，请使用迁移包导入');
      return api.importData(record.payload, { mode: 'replace', source: 'pre_update_auto_snapshot' }).then(function (result) {
        try { localStorage.setItem(MIGRATION_IMPORTED_KEY, JSON.stringify({ at: new Date().toISOString(), source: 'auto_snapshot', result: result.merged || {} })); } catch (e) {}
        return result;
      });
    });
  }
  function savePreInstallMarker() {
    return getCriticalSnapshot().then(function (snapshot) {
      try { localStorage.setItem(PRE_INSTALL_KEY, JSON.stringify(snapshot)); } catch (e) {}
    }).catch(function () {});
  }
  function compareSnapshots(before, after) {
    var checks = [];
    function add(name, ok, detail, level) { checks.push({ name: name, ok: !!ok, detail: detail || '', level: level || 'error' }); }
    add('患者数量未减少', Number(after.patients) >= Number(before.patients), before.patients + ' → ' + after.patients);
    add('门急诊就诊数量未减少', Number(after.emVisits) >= Number(before.emVisits), before.emVisits + ' → ' + after.emVisits);
    add('账号数量未减少', Number(after.accounts) >= Number(before.accounts), before.accounts + ' → ' + after.accounts);
    add('草稿类键未减少', Number(after.draftLikeKeys) >= Number(before.draftLikeKeys), before.draftLikeKeys + ' → ' + after.draftLikeKeys);
    var missing = (before.presentCriticalKeys || []).filter(function (k) {
      return (after.presentCriticalKeys || []).indexOf(k) < 0;
    });
    add('关键存储键仍存在', missing.length === 0, missing.length ? ('缺失：' + missing.join('、')) : '全部存在');
    var hashChanged = !!(before.criticalHash && after.criticalHash && before.criticalHash !== after.criticalHash);
    add('关键病历/账号原文哈希', !hashChanged, hashChanged ? '启动后检测到内容变化；若数量一致，可能是正常写入，请人工核对病历与账号。' : '一致', 'warn');
    if (typeof before.idbKvKeys === 'number' && typeof after.idbKvKeys === 'number') {
      add('IndexedDB KV 键数量未减少', after.idbKvKeys >= before.idbKvKeys, before.idbKvKeys + ' → ' + after.idbKvKeys);
    }
    var failed = checks.filter(function (c) { return !c.ok && c.level !== 'warn'; });
    return { passed: failed.length === 0 && !hashChanged, hardFailed: failed.length > 0, hashChanged: hashChanged, checks: checks, before: before, after: after };
  }
  function showIntegrityResult(result) {
    var old = document.getElementById('v541IntegrityModal');
    if (old) old.remove();
    var m = document.createElement('div');
    m.id = 'v541IntegrityModal';
    m.style.cssText = 'position:fixed;inset:0;z-index:2147483100;background:rgba(15,23,42,.46);display:flex;align-items:flex-end;justify-content:center';
    var color = result.hardFailed ? '#b91c1c' : (result.hashChanged ? '#92400e' : '#166534');
    var title = result.hardFailed ? '更新后数据校验发现异常' : (result.hashChanged ? '更新后数量正常，请核对关键内容' : '更新后数据校验通过');
    var rows = result.checks.map(function (c) {
      return '<div style="display:flex;gap:8px;align-items:flex-start;font-size:13px;line-height:1.5;margin:7px 0">' +
        '<span style="color:' + (c.ok ? '#16a34a' : '#dc2626') + ';font-weight:900">' + (c.ok ? '✓' : '!') + '</span>' +
        '<span><b>' + safeText(c.name) + '</b><br><span style="color:#64748b">' + safeText(c.detail || '') + '</span></span></div>';
    }).join('');
    m.innerHTML = '<div style="width:100%;max-width:560px;background:#fff;border-radius:20px 20px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));max-height:88vh;overflow:auto;box-sizing:border-box">' +
      '<div style="font-size:18px;font-weight:800;color:' + color + ';margin-bottom:8px">' + title + '</div>' +
      '<div style="font-size:12.5px;color:#64748b;line-height:1.6;margin-bottom:10px">本结果只校验可枚举的关键 localStorage/IndexedDB 计数与哈希；不能替代附件、外部文件和全部 IndexedDB 数据库的人工核对。</div>' +
      rows +
      '<div style="display:grid;gap:8px;margin-top:14px">' +
      (result.hardFailed || result.hashChanged ? '<button id="v541IntegrityExport" class="v541-btn primary" type="button">立即导出完整迁移包</button>' : '') +
      '<button id="v541IntegrityClose" class="v541-btn ghost" type="button">我知道了</button></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (e) { if (e.target === m) m.remove(); });
    $('v541IntegrityClose').onclick = function () { m.remove(); };
    var exportBtn = $('v541IntegrityExport');
    if (exportBtn) exportBtn.onclick = function () { exportMigrationPackage(exportBtn); };
  }
  function runPostInstallVerification() {
    var raw = null;
    try { raw = localStorage.getItem(PRE_INSTALL_KEY); } catch (e) {}
    if (!raw) return;
    var before;
    try { before = JSON.parse(raw); } catch (e) { localStorage.removeItem(PRE_INSTALL_KEY); return; }
    localStorage.removeItem(PRE_INSTALL_KEY);
    setTimeout(function () {
      getCriticalSnapshot().then(function (after) {
        var result = compareSnapshots(before, after);
        try { localStorage.setItem(POST_RESULT_KEY, JSON.stringify({ at: new Date().toISOString(), result: result })); } catch (e) {}
        showIntegrityResult(result);
      }).catch(function () {});
    }, 1200);
  }
  function installDownload() {
    var n = nativeBridge();
    if (!n || typeof n.installDownload !== 'function') {
      showMessage('err', '当前原生壳不支持自动调起安装器，请使用文件管理器打开已下载 APK。');
      return;
    }
    try {
      var res = n.installDownload(state.pendingFileName || ('medtool-v' + state.manifest.versionName + '.apk'));
      var r = typeof res === 'string' ? JSON.parse(res) : res;
      if (r && r.ok === false) {
        if (r.code === 'NEED_PERMISSION') handleDownloadEvent({ type: 'needPermission' });
        else if (r.code === 'SIGNATURE_MISMATCH' || r.code === 'PACKAGE_MISMATCH' || r.code === 'VERSION_DOWNGRADE' || r.code === 'SIGNATURE_CHECK_FAILED') {
          showInstallBlock(r.code, r.msg);
        } else showMessage('err', r.msg || '无法调起系统安装器');
      } else {
        savePreInstallMarker();
        showMessage('info', '已调起系统安装器。覆盖安装不会主动清除数据；安装完成后将自动核对关键数据数量。');
      }
    } catch (e) { showMessage('err', '安装失败：' + (e.message || e)); }
  }
  function openUnknownSources() {
    var n = nativeBridge();
    if (n && typeof n.openUnknownSources === 'function') n.openUnknownSources();
  }
  function cancelDownload() {
    var n = nativeBridge();
    if (n && typeof n.cancelDownload === 'function') n.cancelDownload();
    state.downloading = false;
  }
  function restoreApkState() {
    var n = nativeBridge();
    if (!n || typeof n.getUpdateStateJson !== 'function' || !state.els || !state.els.progress) return;
    var s;
    try { s = JSON.parse(n.getUpdateStateJson() || '{}'); } catch (e) { return; }
    if (!s || !s.status || s.status === 'idle') return;
    if (s.status === 'complete' && s.fileName) {
      state.pendingFileName = s.fileName;
      state.els.progress.classList.add('show');
      state.els.bar.style.width = '100%';
      state.els.percent.textContent = '100%';
      state.els.downloaded.textContent = formatBytes(s.size || 0);
      showMessage('info', '已有校验完成的安装包：' + s.fileName + '。点击安装即可；系统仍会进行包名、版本和签名校验。');
      setFooter([
        { label: '安装更新', kind: 'primary', onClick: requestInstallWithSafety },
        { label: '稍后安装', kind: 'ghost', onClick: hideModal }
      ]);
    } else if (s.status === 'downloading') {
      state.downloading = true;
      var pct = Math.max(0, Math.min(100, Number(s.percent) || 0));
      state.els.progress.classList.add('show');
      state.els.bar.style.width = pct + '%';
      state.els.percent.textContent = pct.toFixed(1) + '%';
      state.els.downloaded.textContent = formatBytes(s.downloaded || 0) + ' / ' + formatBytes(s.total || s.expectedSize || 0);
      showMessage('info', '上次下载尚未完成，可继续观察进度；若已中断，可重新检查并下载。');
      setFooter([
        { label: '取消下载', kind: 'ghost', onClick: cancelDownload },
        { label: '后台保留', kind: 'ghost', onClick: hideModal }
      ]);
    } else if (s.status === 'error' || s.status === 'cancelled') {
      showMessage('err', s.error || (s.status === 'cancelled' ? '下载已取消。' : '上次下载失败，可重新检查并下载。'));
      setFooter([{ label: '关闭', kind: 'primary', onClick: hideModal }], true);
    }
  }
  function importApkFromUri(uri) {
    var n = nativeBridge();
    if (!n || typeof n.importApkFromUri !== 'function') {
      return { ok: false, code: 'BRIDGE_UNAVAILABLE', msg: '当前原生壳不支持本地 APK 导入。' };
    }
    try {
      var result = n.importApkFromUri(String(uri || ''));
      return typeof result === 'string' ? JSON.parse(result) : result;
    } catch (e) {
      return { ok: false, code: 'BAD_RESULT', msg: e && e.message ? e.message : '本地 APK 导入结果无法解析' };
    }
  }

  async function checkUpdate(opts) {
    opts = opts || {};
    state.config = mergeConfig();
    if (!state.config.manifestUrl) {
      if (opts.manual) {
        ensureModal();
        state.els.title.textContent = '检查更新';
        state.els.version.textContent = '当前 v' + state.config.versionName + '（' + state.config.versionCode + '）';
        state.els.notes.textContent = '尚未配置正式更新源。可在下方填写 HTTPS/局域网静态清单，或使用离线 APK、模块 ZIP 导入；本机病历、患者、草稿和账号不受影响。';
        state.els.meta.innerHTML = '';
        state.els.sig.className = 'v541-sig warn';
        state.els.sig.textContent = '未配置更新源。';
        setFooter([{ label: '关闭', kind: 'primary', onClick: hideModal }], true);
        openModal({ simple: true });
      }
      return { ok: false, code: 'NO_SOURCE', message: '未配置更新源' };
    }
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 15000);
    var m;
    try {
      var resp = await fetch(state.config.manifestUrl, { cache: 'no-store', signal: controller.signal });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      m = validateManifest(await resp.json());
    } catch (e) {
      if (opts.manual) {
        ensureModal();
        state.els.title.textContent = '检查更新';
        state.els.version.textContent = '当前 v' + state.config.versionName;
        state.els.notes.textContent = '暂时无法检查更新，请检查网络连接后重试。';
        state.els.meta.innerHTML = '';
        state.els.sig.className = 'v541-sig bad';
        state.els.sig.textContent = '网络失败：' + (e.message || e);
        setFooter([{ label: '关闭', kind: 'primary', onClick: hideModal }], true);
        openModal({ simple: true });
      }
      return { ok: false, code: 'NETWORK', message: e.message || '网络失败' };
    } finally { clearTimeout(timer); }

    var sig = await verifyManifestSignature(m, state.config);
    if (state.config.publicKeyJwk && !sig.verified) {
      if (opts.manual) {
        ensureModal();
        state.els.title.textContent = '更新清单校验失败';
        state.els.version.textContent = '当前 v' + state.config.versionName;
        state.els.notes.textContent = '为防止损坏或被篡改的安装包，已停止本次更新。';
        state.els.meta.innerHTML = '';
        state.els.sig.className = 'v541-sig bad';
        state.els.sig.textContent = sig.reason;
        setFooter([{ label: '关闭', kind: 'primary', onClick: hideModal }], true);
        openModal({ simple: true });
      }
      return { ok: false, code: 'BAD_SIGNATURE', message: sig.reason };
    }
    state.manifest = m;
    if (!shouldPrompt(m, opts)) {
      if (opts.manual) {
        ensureModal();
        state.els.title.textContent = '更新中心';
        state.els.version.textContent = '当前 v' + state.config.versionName + '（' + state.config.versionCode + '）· 软件已是最新版';
        state.els.notes.textContent = '没有发现可安装的新版本。下方中心文库支持随包离线检索与 Git 在线升级。';
        state.els.meta.innerHTML = '';
        state.els.sig.className = 'v541-sig ' + (sig.verified ? 'ok' : 'warn');
        state.els.sig.textContent = sig.reason;
        setFooter([{ label: '检查更新', kind: 'ghost', onClick: function () { checkUpdate({ manual: true }); if (window.__centerLibrary) window.__centerLibrary.checkGitUpdate(true); } }, { label: '关闭', kind: 'primary', onClick: hideModal }], false);
        state.els.notes.textContent = '软件当前已是最新版。下方中心文库支持随包离线检索与 Git 在线升级。';
        openModal();
        if (window.__centerLibrary) setTimeout(function(){ try { window.__centerLibrary.checkGitUpdate(false); } catch(e){} }, 300);
      }
      return { ok: true, code: 'LATEST', manifest: m };
    }
    renderManifest(m, sig);
    return { ok: true, code: 'UPDATE_AVAILABLE', manifest: m, force: isForceUpdate(m, state.config.versionCode) };
  }

  function bindEntry(btn) {
    btn.addEventListener('click', function () { checkUpdate({ manual: true }); });
  }
  function makeEntry(id) {
    var btn = document.createElement('button');
    btn.id = id;
    btn.type = 'button';
    btn.className = 'v541-entry-btn';
    btn.textContent = '检查更新 · 当前 v' + BUILD_NAME;
    btn.setAttribute('aria-label', '检查应用更新，当前版本 ' + BUILD_NAME);
    bindEntry(btn);
    return btn;
  }
  function openCenter() {
    ensureModal();
    state.els.title.textContent = '更新中心';
    state.els.version.textContent = '当前 v' + BUILD_NAME + '（' + BUILD_CODE + '）';
    state.els.notes.textContent = '中心文库（14本教材 · 药品副作用原文）随包内置并支持 Git 在线升级；其余公共医学库自动导入。';
    state.els.meta.innerHTML = '';
    state.els.sig.className = 'v541-sig ok';
    state.els.sig.textContent = '病历与患者数据仅保存在本机；检查更新只读取公开版本清单。';
    clearMessage();
    setFooter([
      { label: '检查更新', kind: 'ghost', onClick: function () { checkUpdate({ manual: true }); if (window.__centerLibrary) window.__centerLibrary.checkGitUpdate(true); } },
      { label: '关闭', kind: 'primary', onClick: hideModal }
    ], false);
    openModal();
    if (state.els && state.els.progress) {
      state.els.progress.classList.remove('show');
      state.els.bar.style.width = '0%';
    }
    restoreApkState();
    refreshMedicalModuleState();
  }
  function makeModuleEntry(id) {
    var btn = document.createElement('button');
    btn.id = id;
    btn.type = 'button';
    btn.className = 'v541-entry-btn';
    btn.style.marginTop = '8px';
    btn.textContent = '知识库状态';
    btn.setAttribute('aria-label', '查看知识库自动导入状态');
    btn.addEventListener('click', openCenter);
    return btn;
  }
  function ensureEntry() {
    if (!document.getElementById('v541CheckUpdateBtn')) {
      var homeNotice = document.querySelector('#pageList .notice') || document.querySelector('#globalCtxBar');
      if (homeNotice && homeNotice.parentNode) {
        var homeBtn = makeEntry('v541CheckUpdateBtn');
        homeNotice.parentNode.insertBefore(homeBtn, homeNotice.nextSibling);
        if (!document.getElementById('v541ModuleCenterBtn')) {
          homeBtn.parentNode.insertBefore(makeModuleEntry('v541ModuleCenterBtn'), homeBtn.nextSibling);
        }
      }
    } else if (!document.getElementById('v541ModuleCenterBtn')) {
      var existing = document.getElementById('v541CheckUpdateBtn');
      if (existing && existing.parentNode) existing.parentNode.insertBefore(makeModuleEntry('v541ModuleCenterBtn'), existing.nextSibling);
    }
    var dataAnchor = document.getElementById('v540OpenDataSafe');
    if (dataAnchor && !document.getElementById('v541CheckUpdateBtnInData')) {
      var dataBtn = makeEntry('v541CheckUpdateBtnInData');
      dataAnchor.parentNode.insertBefore(dataBtn, dataAnchor.nextSibling);
    }
  }
  function boot() {
    state.config = mergeConfig();
    ensureStyles();
    ensureEntry();
    if (window.MutationObserver) {
      var mo = new MutationObserver(function () { ensureEntry(); });
      mo.observe(document.documentElement, { childList: true, subtree: true });
    }
    setInterval(ensureEntry, 3000);
    // Delayed silent check: never blocks first screen and never pops network errors.
    setTimeout(function () {
      if (document.visibilityState === 'hidden') return;
      if (!isAutoCheckEnabled()) return;
      var now = Date.now();
      var last = Number(localStorage.getItem(LAST_CHECK_KEY) || 0);
      if (now - last < 24 * 3600 * 1000) return;
      localStorage.setItem(LAST_CHECK_KEY, String(now));
      checkUpdate({ manual: false }).catch(function () {});
    }, 10000);
    setTimeout(runPostInstallVerification, 1800);
  }

  window.__v541UpdateCenter = {
    versionCode: BUILD_CODE,
    versionName: BUILD_NAME,
    config: function () { state.config = mergeConfig(); return state.config; },
    compareVersionCode: compareVersionCode,
    isForceUpdate: isForceUpdate,
    shouldPrompt: shouldPrompt,
    validateManifest: validateManifest,
    verifyManifestSignature: verifyManifestSignature,
    checkUpdate: checkUpdate,
    handleDownloadEvent: handleDownloadEvent,
    handleModuleEvent: handleModuleEvent,
    renderCenterExtras: renderCenterExtras,
    renderModuleCards: renderModuleCards,
    refreshMedicalModuleState: refreshMedicalModuleState,
    openCenter: openCenter,
    openModal: openModal,
    hideModal: hideModal,
    importApkFromUri: importApkFromUri,
    cancelDownload: cancelDownload,
    restoreApkState: restoreApkState,
    renderManifest: renderManifest,
    exportMigrationPackage: exportMigrationPackage,
    getCriticalSnapshot: getCriticalSnapshot,
    compareSnapshots: compareSnapshots,
    runPostInstallVerification: runPostInstallVerification,
    isAutoCheckEnabled: isAutoCheckEnabled,
    isAllowedUpdateUrl: isAllowedUpdateUrl,
    validateModule: validateModule,
    _state: state
  };
  window.__v541UpdateEvent = function (ev) {
    if (ev && ev.kind === 'module') { handleModuleEvent(ev); return; }
    handleDownloadEvent(ev);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

;

(function () {
  var done = false, goodTicks = 0;
  function isReady() {
    try {
      if (!document.body) return false;
      var pl = document.getElementById('pageList');
      if (document.body.classList.contains('v542-home-root') && document.getElementById('cardPortalInp')) {
        var ph = document.getElementById('portalHeader');
        if (ph && getComputedStyle(ph).display !== 'none') return true;
      }
      if (pl && getComputedStyle(pl).display !== 'none' && pl.innerText && pl.innerText.indexOf('接诊工作台') >= 0 && pl.innerText.indexOf('门急诊') >= 0 && pl.innerText.indexOf('返回写病历') < 0) return true;
      return false;
    } catch (e) { return false; }
  }
  window.__extBootDismiss = dismiss;
  function dismiss() {
    if (done) return;
    done = true;
    var el = document.getElementById('bootSplashV545');
    if (el) {
      el.classList.add('boot-splash-hide');
      setTimeout(function () { try { el.parentNode && el.parentNode.removeChild(el); } catch (e) {} }, 280);
    }
  }
  var iv = setInterval(function () {
    if (done) { clearInterval(iv); return; }
    if (isReady()) { goodTicks++; if (goodTicks >= 2) { clearInterval(iv); dismiss(); } }
    else goodTicks = 0;
  }, 120);
})();

