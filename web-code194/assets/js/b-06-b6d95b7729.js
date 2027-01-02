
(function () {
  if (window.__uiFixesV525Installed) return;
  window.__uiFixesV525Installed = true;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var SHORT = { doubao: '豆包', qianwen: '千问', yuanbao: '元宝', deepseek: 'DeepSeek', wenxin: '百度文心' };
  var WEB = { doubao: 'https://www.doubao.com/chat/', qianwen: 'https://tongyi.aliyun.com/qianwen/', yuanbao: 'https://yuanbao.tencent.com/', deepseek: 'https://chat.deepseek.com/', wenxin: 'https://yiyan.baidu.com/' };

  function toast(msg, bg) {
    var t = $('v525Toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'v525Toast';
      t.style.cssText = 'position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:1400000;color:#fff;padding:10px 16px;border-radius:10px;font-size:13px;font-weight:700;max-width:88vw;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.2);pointer-events:none';
      document.body.appendChild(t);
    }
    t.style.background = bg || '#0f766e';
    t.textContent = msg;
    t.style.display = 'block';
    clearTimeout(t.__tm);
    t.__tm = setTimeout(function () { t.style.display = 'none'; }, 3200);
  }

  function cleanAll(raw) {
    var t = String(raw || '');
    try { if (typeof window.__cleanAiFormatting === 'function') t = window.__cleanAiFormatting(t); } catch (e1) {}
    try { if (window.__dpAiV508 && window.__dpAiV508.cleanText) t = window.__dpAiV508.cleanText(t); } catch (e2) {}
    return t.replace(/\n{3,}/g, '\n\n').replace(/^\n+|\n+$/g, '').trim();
  }

  function nowTime() {
    var d = new Date(), p = function (n) { return n < 10 ? '0' + n : '' + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  // ==================== 1. 门急诊 emAiUnifiedBox：补顶部暂存草稿框 + 统一②按钮文案/③等宽两键/占位符 ====================
  function ensureEmDraftBar() {
    var aiBox = $('emAiUnifiedBox');
    if (!aiBox || !aiBox.parentNode) return;
    var bar = $('emDraftBarV525');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'emDraftBarV525';
      bar.style.cssText = 'margin:0 0 10px;background:#f0fdfa;border:1.5px dashed #14b8a6;border-radius:12px;padding:11px 12px;box-sizing:border-box';
      bar.innerHTML =
        '<button type="button" id="emDraftOnlyBtnV525" style="width:100%;border:0;border-radius:10px;padding:11px 12px;background:#0f766e;color:#fff;font-size:14px;font-weight:800;cursor:pointer">💾 暂存草稿（不正式保存）</button>' +
        '<div id="emDraftStatusV525" style="font-size:12px;color:#0f766e;font-weight:700;margin-top:6px;line-height:1.5">草稿仅供继续书写；只有下方 AI 程序校验并采用确认后才会正式保存。</div>';
      bar.querySelector('#emDraftOnlyBtnV525').onclick = function () {
        var ok = false;
        try { ok = !!(window.__docDraftV510 && window.__docDraftV510.stashEm && window.__docDraftV510.stashEm(false)); } catch (eS) { ok = false; }
        var st = $('emDraftStatusV525');
        if (ok) {
          if (st) st.textContent = '✔ 已于 ' + nowTime() + ' 暂存草稿（尚未正式保存到档案）';
        } else {
          if (st) st.textContent = '当前门急诊表单暂无内容可暂存，请先填写病历或结果内容。';
        }
      };
    }
    if (bar.parentNode !== aiBox.parentNode || bar.nextSibling !== aiBox) aiBox.parentNode.insertBefore(bar, aiBox);
  }

  function syncEmAiCard() {
    var aiBox = $('emAiUnifiedBox');
    if (!aiBox) return;
    var btn = $('btnEmAiPromptGo');
    if (btn) {
      var sel = $('emAiPlatSel');
      var shortTxt = sel && SHORT[sel.value] ? SHORT[sel.value] : '豆包';
      var want = '生成校验提示词并打开「' + shortTxt + '」';
      if (btn.textContent !== want) btn.textContent = want;
    }
    var aheadTip = $('emAiCleanAheadTip');
    if (aheadTip && aheadTip.textContent !== '✓ 正文去格式已提前完成（在生成提示词之前执行）') {
      aheadTip.textContent = '✓ 正文去格式已提前完成（在生成提示词之前执行）';
      aheadTip.style.cssText = 'font-size:11.5px;color:#15803d;margin-top:6px;display:block';
    }
    var ta = $('emAiPasteTa');
    if (ta && ta.placeholder !== '把所选 AI 生成的病历正文粘贴到这里（自动清洗杂质并做逻辑与一致性校验）') {
      ta.placeholder = '把所选 AI 生成的病历正文粘贴到这里（自动清洗杂质并做逻辑与一致性校验）';
    }
    var p1 = $('btnEmAiPasteBtn'), p2 = $('btnEmAiClearBtn');
    [p1, p2].forEach(function (b) {
      if (b && b.style.flex !== '1 1 0px') {
        b.style.cssText = 'flex:1;width:50%;font-size:13px;padding:10px 4px;color:#1d4ed8;border:1.5px solid #93c5fd;background:#fff;border-radius:8px;font-weight:700;cursor:pointer;margin:0;box-sizing:border-box';
      }
    });
    ['btnEmAiCleanBtn', 'btnEmAiCheckBtn'].forEach(function (id) {
      var b = $(id);
      if (b && b.style.display !== 'none') b.style.display = 'none';
    });
  }

  // ==================== 2. core3（住院核心三份单份详情）统一为截图同款 AI 流程 ====================
  var LS_CORE3_ADOPT = 'core3AdoptV525';
  function readAdoptMap() {
    try { return JSON.parse(localStorage.getItem(LS_CORE3_ADOPT) || '{}') || {}; } catch (e) { return {}; }
  }
  function writeAdoptMap(m) { try { localStorage.setItem(LS_CORE3_ADOPT, JSON.stringify(m)); } catch (e) {} }
  function core3Key() {
    try {
      var info = window.__core3GetActiveV525 ? window.__core3GetActiveV525() : null;
      if (!info || !info.draft) return '';
      var pid = info.patient && info.patient.id ? info.patient.id : '';
      return pid + ':' + (info.draft.docType || '');
    } catch (e) { return ''; }
  }
  function updateCore3AdoptLabel() {
    var b = $('core3AiSaveBtn'), tip = $('core3AdoptTipV525');
    if (!b) return;
    var k = core3Key(), adopted = !!(k && readAdoptMap()[k]);
    var want = adopted ? '采用AI覆盖保存' : '采用AI并保存';
    if (b.textContent !== want && !b.__busy525) b.textContent = want;
    if (tip) {
      var t = adopted ? '本篇已有 AI 采用保存记录，本次将采用并覆盖更新患者住院档案' : '采用后先弹核实页，点「确定（执行保存）」才写入患者住院档案';
      if (tip.textContent !== t) tip.textContent = t;
    }
  }

  var c3AutoTimer = null;
  function setC3Tip(txt, ok) {
    var t = $('core3AiAutoTipV525');
    if (!t) return;
    t.textContent = txt;
    t.style.color = ok ? '#15803d' : '#475569';
  }

  function runC3AutoCleanValidate() {
    var ta = $('core3AiPasteTa');
    if (!ta) return;
    var raw = String(ta.value || '');
    if (!raw.trim()) { setC3Tip('粘贴后 2 秒自动执行去格式与立即校验，无需手动点「去格式/立即校验」。', false); return; }
    var cleaned = cleanAll(raw);
    if (!cleaned) cleaned = raw.trim();
    ta.value = cleaned;
    var res = null;
    try { if (window.__core3RunAiValidateV525) res = window.__core3RunAiValidateV525(false); } catch (eV) {}
    var d = new Date(), p = function (n) { return n < 10 ? '0' + n : '' + n; };
    setC3Tip('✓ 已自动完成去格式 + 立即校验（' + p(d.getHours()) + ':' + p(d.getMinutes()) + '）', true);
    syncModalTaIfOpen(cleaned);

    // 联网 AI 清理附加语（有配置 API Key 时自动请求并做缓存；无 Key 或失败静默保留本地清洗结果）
    var oc = (window.__dpAiV508 && window.__dpAiV508.onlineClean) || window.__runOnlineAiChitCleanV521;
    if (typeof oc === 'function') {
      try {
        oc(cleaned).then(function (rec) {
          if (rec && rec.body) {
            var next = cleanAll(rec.body);
            var cur = ta.value || '';
            if (next && (cur === cleaned || cleanAll(cur) === cleaned)) {
              ta.value = next;
              try { if (window.__core3RunAiValidateV525) window.__core3RunAiValidateV525(false); } catch (eV2) {}
              syncModalTaIfOpen(next);
            }
            setC3Tip('✓ 已自动完成去格式 + 立即校验（联网AI已清理附加语）', true);
          }
        }).catch(function () {});
      } catch (eO) {}
    }
  }

  function scheduleC3Auto(delayMs) {
    clearTimeout(c3AutoTimer);
    setC3Tip('已粘贴/修改内容，' + Math.round((delayMs || 2000) / 1000 * 10) / 10 + ' 秒后将自动执行去格式与立即校验…', false);
    c3AutoTimer = setTimeout(runC3AutoCleanValidate, delayMs || 2000);
  }

  function bindCore3AutoOnce() {
    var ta = $('core3AiPasteTa');
    if (!ta || ta.dataset.v525Auto === '1') return;
    ta.dataset.v525Auto = '1';
    ta.addEventListener('input', function (ev) {
      try { ev.stopImmediatePropagation(); } catch (e) {}
      scheduleC3Auto(2000);
    }, true);
    ta.addEventListener('paste', function (ev) {
      try { ev.stopImmediatePropagation(); } catch (e) {}
      setTimeout(function () { scheduleC3Auto(2000); }, 0);
    }, true);

    var pb = $('core3AiPasteBtn');
    if (pb) {
      pb.onclick = function () {
        function done(txt) { ta.value = String(txt || ''); scheduleC3Auto(2000); }
        function fail(msg) {
          setC3Tip(msg || '未能直接读取剪贴板，请长按下方文本框选择【粘贴】（粘贴后 2 秒自动去格式与校验）', false);
          try { ta.focus(); } catch (eF) {}
        }
        if (typeof window.__smartPasteClipboard === 'function') {
          window.__smartPasteClipboard(ta, done, fail);
        } else if (navigator.clipboard && navigator.clipboard.readText) {
          navigator.clipboard.readText().then(function (t) {
            if (t) done(t); else fail('剪贴板为空，请长按文本框选择【粘贴】');
          }).catch(function () { fail('无法直接读取剪贴板，请长按文本框选择【粘贴】'); });
        } else { fail('请长按下方文本框选择【粘贴】'); }
      };
    }
    var cb = $('core3AiClearBtn');
    if (cb) {
      var prevCb = cb.onclick;
      cb.addEventListener('click', function () {
        clearTimeout(c3AutoTimer);
        setC3Tip('粘贴后 2 秒自动执行去格式与立即校验，无需手动点「去格式/立即校验」。', false);
      }, false);
    }
  }

  function layoutCore3CardOnce() {
    var card = $('core3AiCard');
    if (!card || card.dataset.v525Built === '1') return;
    // 必需节点检查
    var ta = $('core3AiPasteTa'), btnPaste = $('core3AiPasteBtn'), btnClean = $('core3AiCleanBtn'), btnClear = $('core3AiClearBtn');
    var report = $('core3AiReport'), saveBtn = $('core3AiSaveBtn'), btBtn = $('core3AiBtBtn'), box4 = $('core3SendActionBox');
    if (!ta || !btnPaste || !btnClear || !saveBtn || !btBtn || !box4) return;
    card.dataset.v525Built = '1';

    var sel = $('core3AiSelect'), launchBtn = $('core3LaunchAiBtn'), webLink = $('core3AiWebLink'), promptView = $('core3PromptView');
    var cleanBtn = $('core3AiCleanBtn');
    if (cleanBtn) cleanBtn.style.display = 'none';

    // 顶部标题/副标题（截图文案）
    var titleEl = card.querySelector('.core3-ai-title');
    var subEl = card.querySelector('.core3-ai-sub');
    if (titleEl) { titleEl.innerHTML = '<span style="display:inline-block;width:8px;height:20px;border-radius:4px;background:#15805d;flex:none;margin-right:6px;vertical-align:middle"></span><span style="vertical-align:middle">AI 生成校验与发送</span>'; titleEl.style.marginBottom = '3px'; }
    if (subEl) { subEl.textContent = '按 ①→②→③→④ 顺序依次完成，完成逻辑校验后才能蓝牙发送到电脑'; subEl.style.margin = '2px 0 6px'; }

    // 提取原小节标题节点（复用节点避免事件/引用丢失）
    var hdrs = [];
    for (var i = 0; i < card.children.length; i++) {
      var ch = card.children[i];
      if (ch.id || ch.tagName === 'DETAILS' || ch.tagName === 'SELECT') continue;
      if (ch.querySelector && (ch.querySelector('button') || ch.querySelector('select'))) continue;
      if (/^[①②③]/.test((ch.textContent || '').trim())) hdrs.push(ch);
    }
    var t1 = hdrs[0] || document.createElement('div');
    var t2 = hdrs[1] || document.createElement('div');
    t2.id = 'core3Step2HdrV525';
    t2.textContent = '② 生成校验提示词并调起所选 AI';
    t2.style.cssText = 'font-size:13.5px;font-weight:800;color:#0f6b44;margin:10px 0 5px;padding:0';
    var selWrap = sel ? sel.parentNode : document.createElement('div');
    var launchRow = launchBtn ? launchBtn.parentNode : document.createElement('div');
    if (launchBtn) { launchBtn.style.cssText = 'width:100%;font-size:14px;padding:11px 10px;border-radius:9px;background:#0f766e;color:#fff;border:none;font-weight:800;cursor:pointer'; }
    if (launchRow && launchRow.style) launchRow.style.margin = '0';

    // 干净提示行
    var cleanTip = $('core3CleanTipV525');
    if (!cleanTip) {
      cleanTip = document.createElement('div');
      cleanTip.id = 'core3CleanTipV525';
    }
    cleanTip.textContent = '✓ 正文去格式已提前完成（在生成提示词之前执行）';
    cleanTip.style.cssText = 'font-size:11.5px;color:#15803d;margin-top:6px;display:block';

    // 网页备用链接
    if (webLink) {
      webLink.style.cssText = 'display:inline-block;margin:8px 0 4px;color:#1d4ed8;font-size:13px;font-weight:600;text-decoration:underline;cursor:pointer';
    }

    // 提示词预览 details：放在链接下方
    var det = null;
    for (var k = 0; k < card.children.length; k++) if (card.children[k].tagName === 'DETAILS' && card.children[k].contains(promptView)) det = card.children[k];
    if (det) {
      var sm = det.querySelector('summary');
      if (sm) sm.textContent = '预览将发给所选 AI 的提示词';
      det.style.marginTop = '4px';
    }

    // ③ 小节整理
    var step3Box = ta.parentNode;
    while (step3Box && step3Box.parentNode !== card && !/③/.test((step3Box.querySelector('.core3-ai-step-h,div') || {}).textContent || '')) {
      step3Box = step3Box.parentNode;
    }
    // 稳妥做法：直接找包含 ta 且是 card 直接子级的祖先
    var s3 = ta;
    while (s3 && s3.parentNode !== card) s3 = s3.parentNode;
    if (s3) {
      var heads3 = s3.querySelectorAll('div');
      for (var h = 0; h < heads3.length; h++) {
        if ((heads3[h].textContent || '').trim().indexOf('③') === 0 && heads3[h].querySelector('textarea') === null) { heads3[h].textContent = '③ 粘贴 AI 正文到这里（自动逻辑校验）'; heads3[h].style.cssText = 'font-size:13.5px;font-weight:800;color:#14784e;margin:10px 0 5px;padding:0'; break; }
      }
      s3.style.cssText = 'margin:10px 0 0;padding:10px 0 0;background:transparent;border:none;border-top:1px dashed #bfe5cf;border-radius:0;box-shadow:none';
    }
    ta.placeholder = '把所选 AI 生成的病历正文粘贴到这里（自动清洗杂质并做逻辑与一致性校验）';
    ta.style.cssText = 'width:100%;min-height:128px;font-size:14px;line-height:1.6;padding:10px;border-radius:9px;border:1.5px solid #d6e4dc;background:#fff;color:#17252b;box-sizing:border-box';

    // 两键横排容器
    var btnRow = btnPaste.parentNode;
    if (btnRow && btnRow.style) btnRow.style.cssText = 'display:flex;flex-wrap:nowrap;gap:10px;margin-top:8px;align-items:stretch';
    if (cleanBtn && cleanBtn.parentNode !== btnRow && btnRow) btnRow.appendChild(cleanBtn);
    if (cleanBtn) { cleanBtn.style.display = 'none'; }
    [btnPaste, btnClear].forEach(function (b) {
      b.style.cssText = 'flex:1;width:50%;font-size:14px;padding:10px 4px;color:#1d4ed8;border:1.5px solid #93c5fd;background:#fff;border-radius:8px;font-weight:700;cursor:pointer;margin:0;box-sizing:border-box';
    });
    // 确保两键位于同一行容器且 cleanBtn 隐藏
    if (btnRow) {
      btnRow.appendChild(btnPaste);
      if (cleanBtn) btnRow.appendChild(cleanBtn);
      btnRow.appendChild(btnClear);
    }

    var autoTip = $('core3AiAutoTipV525');
    if (!autoTip) autoTip = document.createElement('div');
    autoTip.id = 'core3AiAutoTipV525';
    autoTip.style.cssText = 'font-size:12px;color:#475569;margin-top:6px;line-height:1.5';
    autoTip.textContent = '粘贴后 2 秒自动执行去格式与立即校验，无需手动点「去格式/立即校验」。';

    // 采用保存区（③ 末尾，核实页确定后才正式保存）
    var adoptWrap = $('core3AdoptWrapV525');
    if (!adoptWrap) {
      adoptWrap = document.createElement('div');
      adoptWrap.id = 'core3AdoptWrapV525';
      adoptWrap.style.cssText = 'margin-top:10px';
    }
    adoptWrap.appendChild(saveBtn);
    saveBtn.className = '';
    saveBtn.style.cssText = 'display:block;width:100%;background:#0f766e;color:#fff;border:none;border-radius:10px;font-size:15px;font-weight:800;padding:13px 12px;cursor:pointer;box-sizing:border-box';
    saveBtn.textContent = '采用AI并保存';
    saveBtn.onclick = function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      openCore3AdoptVerifyV525();
    };
    var adoptTip = $('core3AdoptTipV525');
    if (!adoptTip) { adoptTip = document.createElement('div'); adoptTip.id = 'core3AdoptTipV525'; }
    adoptTip.style.cssText = 'font-size:11.5px;color:#64748b;text-align:center;margin-top:6px;line-height:1.5';
    adoptWrap.appendChild(adoptTip);

    if (s3) {
      s3.appendChild(ta);
      if (btnRow) s3.appendChild(btnRow);
      s3.appendChild(autoTip);
      if (report) s3.appendChild(report);
      s3.appendChild(adoptWrap);
    }

    // ④ 小节整理
    box4.style.cssText = 'margin-top:14px;padding:10px 0 0;background:transparent;border:none;border-top:1px dashed #bfe5cf;border-radius:0';
    var hdr4 = box4.firstElementChild;
    if (hdr4) { hdr4.textContent = '④ 校验通过后：蓝牙发送到电脑'; hdr4.style.cssText = 'font-size:13.5px;font-weight:800;color:#116348;margin-bottom:6px'; }
    for (var cL = 0; cL < box4.children.length; cL++) {
      var chL = box4.children[cL];
      if (chL.tagName === 'DIV' && (chL.textContent || '').trim() === '电脑接收方式') chL.style.display = 'none';
    }
    var chSel = $('core3BtChSel');
    if (chSel) {
      chSel.style.cssText = 'width:100%;font-size:13.5px;padding:10px;border-radius:9px;border:1.5px solid #d6e4dc;background:#fff;color:#173c2a;margin:2px 0 8px;box-sizing:border-box';
      if (chSel.options && chSel.options.length >= 2) {
        chSel.options[0].textContent = '剪贴板通道（推荐）';
        chSel.options[1].textContent = '键盘直输 Word/TXT';
      }
    }
    var btWrap = $('core3BtFullWrapV525');
    if (!btWrap) { btWrap = document.createElement('div'); btWrap.id = 'core3BtFullWrapV525'; }
    btWrap.appendChild(btBtn);
    btBtn.className = '';
    btBtn.style.cssText = 'width:100%;background:#0f766e;color:#fff;border:none;border-radius:10px;font-size:15px;font-weight:800;padding:12px;cursor:pointer;box-sizing:border-box';
    btBtn.textContent = '蓝牙发送到电脑';
    var gateTip = $('core3GateTipV525');
    if (!gateTip) { gateTip = document.createElement('div'); gateTip.id = 'core3GateTipV525'; }
    gateTip.textContent = '门禁保护：采用 AI 稿点「确定（执行保存）」后写入正文与校验指纹解锁外发；未保存的正文改动需重新去格式与逻辑校验。';
    gateTip.style.cssText = 'font-size:11.5px;color:#64748b;margin-top:6px;line-height:1.55';
    box4.appendChild(chSel || hdr4);
    box4.appendChild(btWrap);
    box4.appendChild(gateTip);
    var stEl = $('core3AiStatus'), progWrap = $('core3BtProgWrap');
    if (progWrap) box4.appendChild(progWrap);
    if (stEl) { stEl.style.fontSize = '12px'; box4.appendChild(stEl); }

    // 按截图顺序重排 card 的直接子节点（全部移动现有节点，保留所有 id / 事件 / 定时器引用）
    var ordered = [];
    if (titleEl) ordered.push(titleEl);
    if (subEl) ordered.push(subEl);
    if (t1) { t1.textContent = '① 请选择要使用的 AI 应用'; t1.style.cssText = 'font-size:13.5px;font-weight:800;color:#0f6b44;margin:10px 0 5px;padding:0'; ordered.push(t1); }
    if (selWrap && sel) { selWrap.style.cssText = 'margin:0'; sel.style.cssText = 'width:100%;font-size:14.5px;font-weight:700;padding:11px 12px;border-radius:10px;border:1.5px solid #cbd7e6;background:#fff;color:#17252b;box-sizing:border-box'; ordered.push(selWrap); }
    ordered.push(cleanTip);
    ordered.push(t2);
    if (launchRow && launchBtn) ordered.push(launchRow);
    if (webLink) ordered.push(webLink);
    if (det) ordered.push(det);
    // 将夹在链接与预览之间的提示/反馈块（若有）放到预览框后面，保证链接→预览顺序连续
    if (webLink && det) {
      var seenL = false;
      Array.prototype.slice.call(card.children).forEach(function (nd) {
        if (nd === webLink) { seenL = true; return; }
        if (nd === det) { seenL = false; return; }
        if (seenL && nd.tagName === 'DIV' && !nd.id && nd !== launchRow) { ordered.push(nd); }
      });
    }
    if (s3) ordered.push(s3);
    ordered.push(box4);
    for (var o = 0; o < ordered.length; o++) card.appendChild(ordered[o]);
    var leftovers525 = Array.prototype.slice.call(card.children).filter(function (nd) { return ordered.indexOf(nd) < 0; });
    for (var L = 0; L < leftovers525.length; L++) {
      var ndL = leftovers525[L];
      if (ndL !== box4 && ndL !== s3 && ndL.tagName !== 'DETAILS' && ndL.id !== 'core3AiLaunchFb') {
        ndL.style.display = 'none';
      }
      card.appendChild(ndL);
    }
    card.style.cssText = 'background:#f6fdf9;border:1.5px solid #a8dfc1;border-radius:13px;padding:12px 11px;margin-top:12px;box-sizing:border-box';

    // 顶部暂存草稿框（在浅绿卡外部上方紧邻）
    var bar = $('core3DraftBarV525');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'core3DraftBarV525';
      bar.style.cssText = 'margin:10px 0 0;background:#f0fdfa;border:1.5px dashed #14b8a6;border-radius:12px;padding:11px 12px;box-sizing:border-box';
      bar.innerHTML =
        '<button type="button" id="core3DraftOnlyBtnV525" style="width:100%;border:0;border-radius:10px;padding:11px 12px;background:#0f766e;color:#fff;font-size:14px;font-weight:800;cursor:pointer">💾 暂存草稿（不正式保存）</button>' +
        '<div id="core3DraftStatusV525" style="font-size:12px;color:#0f766e;font-weight:700;margin-top:6px;line-height:1.5">草稿仅供继续书写；只有下方 AI 程序校验并采用确认后才会正式保存。</div>';
      bar.querySelector('#core3DraftOnlyBtnV525').onclick = function () {
        var ok = false;
        try { ok = !!(window.__docDraftV510 && window.__docDraftV510.stashCore3One && window.__docDraftV510.stashCore3One(false)); } catch (eS) { ok = false; }
        var st = $('core3DraftStatusV525');
        if (ok) {
          if (st) st.textContent = '✔ 已于 ' + nowTime() + ' 暂存草稿（尚未正式保存到档案）';
        } else if (st) {
          st.textContent = '正文为空或暂存不可用，请先确认本篇病历正文已生成。';
        }
      };
    }
    if (card.parentNode && (bar.parentNode !== card.parentNode || bar.nextSibling !== card)) card.parentNode.insertBefore(bar, card);

    bindCore3AutoOnce();
    syncCore3Labels();
    updateCore3AdoptLabel();
  }

  function syncCore3Labels() {
    var sel = $('core3AiSelect'), b = $('core3LaunchAiBtn'), lk = $('core3AiWebLink');
    var shortTxt = '豆包';
    if (sel && sel.value) {
      shortTxt = SHORT[sel.value] || shortTxt;
      if (window.AI_PLATFORMS) {
        for (var i = 0; i < window.AI_PLATFORMS.length; i++) if (window.AI_PLATFORMS[i].id === sel.value) shortTxt = window.AI_PLATFORMS[i].short;
      }
    }
    var wantBtn = '生成校验提示词并打开「' + shortTxt + '」';
    if (b && b.textContent !== wantBtn) b.textContent = wantBtn;
    if (lk) {
      var wantLk = '直接打开「' + shortTxt + '」网页备用';
      if (lk.textContent !== wantLk) lk.textContent = wantLk;
      var href = WEB[sel && sel.value || 'doubao'] || WEB.doubao;
      if (lk.getAttribute('href') !== href) lk.setAttribute('href', href);
      if (lk.style.getPropertyValue('display') !== 'inline-block') lk.style.setProperty('display', 'inline-block', 'important');
    }
    var btBtn = $('core3AiBtBtn');
    if (btBtn && !btBtn.disabled && btBtn.textContent !== '蓝牙发送到电脑') btBtn.textContent = '蓝牙发送到电脑';
  }

  // ==================== 3. core3 专属「采用 AI 稿保存核实」页（点确定才正式保存归档） ====================
  var c3AvEditing = false;

  function core3CurPatientMeta() {
    var p = null, d = null;
    try { if (window.__core3GetActiveV525) { var info = window.__core3GetActiveV525() || {}; p = info.patient || null; d = info.draft || null; } } catch (e) {}
    var meta = d && d.meta ? d.meta : {};
    var infoTxt = [];
    if (p && (p.sex || p.gender)) infoTxt.push(p.sex || p.gender);
    if ((p && p.age) || meta.age) infoTxt.push((p && p.age ? p.age : meta.age) + '岁');
    var diag = '';
    if (p && p.diagnoses && p.diagnoses.length) {
      var f0 = p.diagnoses[0];
      diag = typeof f0 === 'string' ? f0 : (f0 && (f0.name || f0.text)) || '';
    }
    if (!diag && meta.diagnosis) diag = String(meta.diagnosis).slice(0, 40);
    return { p: p, d: d, sexAge: infoTxt.join(' · ') || meta.patientInfo || '', diag: diag };
  }

  function renderCore3AdoptPage() {
    var pg = $('core3AdoptVerifyPageV525');
    if (!pg) return;
    var ta = $('core3AiPasteTa'), taV = $('core3AvBodyTaV525');
    var txt = taV && c3AvEditing ? taV.value : (ta ? ta.value : '');
    var m = core3CurPatientMeta(), title = m.d && m.d.docType ? m.d.docType : '住院文书';
    var k = core3Key(), adopted = !!(k && readAdoptMap()[k]);
    var modeTxt = adopted ? '采用AI覆盖保存' : '采用AI并保存';
    var pName = m.p && m.p.name ? m.p.name : '当前患者';

    var infoHtml =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">' +
        '<div style="font-size:16px;font-weight:800;color:#111827">' + esc(title) + '</div>' +
        '<span style="flex:none;background:#fef3c7;color:#b45309;border:1px solid #fcd34d;border-radius:99px;padding:3px 9px;font-size:11.5px;font-weight:800">' + modeTxt + '</span>' +
      '</div>' +
      '<div style="margin-top:10px;color:#6b7280;font-size:12.5px">患者信息</div>' +
      '<div style="font-size:14px;color:#1f2937;font-weight:700;margin-top:2px">' + esc(pName) + (m.sexAge ? ' · ' + esc(m.sexAge) : '') + '</div>' +
      '<div style="margin-top:8px;color:#6b7280;font-size:12.5px">主要诊断</div>' +
      '<div style="font-size:13.5px;color:#1f2937;margin-top:2px">' + esc(m.diag || '见病历正文') + '</div>' +
      '<div style="margin-top:8px;color:#6b7280;font-size:12.5px">保存去向</div>' +
      '<div style="font-size:13px;color:#0f766e;font-weight:700;margin-top:2px">患者住院档案 → 《' + esc(title) + '》（同名已存在时覆盖更新）</div>';

    $('core3AvInfoBoxV525').innerHTML = infoHtml;
    if (taV) { taV.value = txt; taV.readOnly = !c3AvEditing; taV.style.background = c3AvEditing ? '#fff' : '#f3f4f6'; }
    var h1 = $('core3AvHeadEditV525'), mBtn = $('core3AvModBtnV525');
    if (h1) h1.textContent = c3AvEditing ? '完成修改' : '修改';
    if (mBtn) mBtn.textContent = c3AvEditing ? '完成修改' : '修改';
    var hint = $('core3AvHintV525');
    if (hint) hint.textContent = c3AvEditing ? '当前为编辑状态，改动实时同步到原「粘贴 AI 正文」框，点击「确定（执行保存）」正式写入档案。' : '';
  }

  function buildCore3AdoptPage() {
    var pg = $('core3AdoptVerifyPageV525');
    if (pg) return pg;
    pg = document.createElement('div');
    pg.id = 'core3AdoptVerifyPageV525';
    pg.style.cssText = 'position:fixed;left:0;right:0;top:0;bottom:0;z-index:1265000;background:#f4f7fb;display:none;flex-direction:column;box-sizing:border-box';
    pg.innerHTML =
      '<div style="background:#fff;border-bottom:1px solid #e5e7eb;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;flex:none">' +
        '<button type="button" id="core3AvBackV525" style="border:0;background:transparent;font-size:16px;font-weight:700;color:#1f2937;padding:6px 4px;cursor:pointer">‹ 返回</button>' +
        '<div style="font-size:18px;font-weight:800;color:#111827">采用 AI 稿保存核实</div>' +
        '<button type="button" id="core3AvHeadEditV525" style="border:1.5px solid #cbd5e1;background:#fff;color:#1f2937;border-radius:9px;font-size:13.5px;font-weight:700;padding:6px 12px;cursor:pointer">修改</button>' +
      '</div>' +
      '<div style="flex:1;overflow-y:auto;padding:12px 12px 16px;-webkit-overflow-scrolling:touch">' +
        '<div style="background:#fffbeb;border:1px solid #fde68a;border-radius:11px;padding:10px 12px;font-size:12.5px;color:#92400e;line-height:1.6;margin-bottom:10px">' +
          '⚠️ 本页为「确定」前核实步骤。确认无误后点击下方「确定（执行保存）」才会写入患者住院档案并解锁第④步蓝牙发送；点「‹ 返回」则不保存、返回原页。' +
        '</div>' +
        '<div style="background:#fff;border-radius:12px;padding:12px 13px;margin-bottom:10px;border:1px solid #e5e7eb">' +
          '<div style="font-size:14px;font-weight:800;color:#0f766e;margin-bottom:6px">本次保存操作</div>' +
          '<div id="core3AvInfoBoxV525"></div>' +
        '</div>' +
        '<div style="background:#fff;border-radius:12px;padding:12px 13px;border:1px solid #e5e7eb">' +
          '<div style="display:flex;align-items:center;justify-content:space-between">' +
            '<div style="font-size:14px;font-weight:800;color:#0f766e">待保存 AI 正文（点「修改」可直接更正）</div>' +
            '<button type="button" id="core3AvQuickEditV525" style="border:1px solid #93c5fd;background:#eff6ff;color:#1d4ed8;border-radius:7px;font-size:11.5px;font-weight:700;padding:3px 8px;cursor:pointer">修改</button>' +
          '</div>' +
          '<textarea id="core3AvBodyTaV525" readonly style="margin-top:8px;width:100%;min-height:240px;font-size:13.5px;line-height:1.7;padding:10px;border-radius:9px;border:1.5px solid #d1d5db;box-sizing:border-box;font-family:inherit"></textarea>' +
          '<div id="core3AvHintV525" style="font-size:11.5px;color:#15803d;margin-top:6px;line-height:1.5"></div>' +
        '</div>' +
      '</div>' +
      '<div style="background:#fff;border-top:1px solid #e5e7eb;padding:10px 12px calc(10px + env(safe-area-inset-bottom));display:flex;gap:10px;flex:none">' +
        '<button type="button" id="core3AvModBtnV525" style="flex:1;background:#fff;color:#374151;border:1.5px solid #9ca3af;border-radius:10px;font-size:15px;font-weight:800;padding:12px;cursor:pointer">修改</button>' +
        '<button type="button" id="core3AvOkBtnV525" style="flex:1.8;background:#0f766e;color:#fff;border:none;border-radius:10px;font-size:15px;font-weight:800;padding:12px;cursor:pointer">确定（执行保存）</button>' +
      '</div>';
    document.body.appendChild(pg);

    function closePg() { pg.style.display = 'none'; c3AvEditing = false; }
    function toggleEdit() { c3AvEditing = !c3AvEditing; renderCore3AdoptPage(); }
    $('core3AvBackV525').onclick = closePg;
    $('core3AvHeadEditV525').onclick = toggleEdit;
    $('core3AvModBtnV525').onclick = toggleEdit;
    $('core3AvQuickEditV525').onclick = toggleEdit;
    $('core3AvBodyTaV525').addEventListener('input', function () {
      if (!c3AvEditing) return;
      var src = $('core3AiPasteTa');
      if (src) src.value = this.value;
    });

    $('core3AvOkBtnV525').onclick = function () {
      var ta = $('core3AiPasteTa'), taV = $('core3AvBodyTaV525');
      if (c3AvEditing && taV && ta) ta.value = taV.value;
      closePg();
      if (!ta || !String(ta.value || '').trim()) { toast('请先粘贴 AI 正文到第③步文本框', '#b91c1c'); return; }
      var txt = cleanAll(ta.value);
      ta.value = txt;
      function doFinishSave() {
        var ok = false;
        try { ok = !!(window.__core3ExecAdoptSaveV525 && window.__core3ExecAdoptSaveV525(ta.value)); } catch (e) { ok = false; }
        if (ok) {
          var k = core3Key();
          if (k) { var m = readAdoptMap(); m[k] = Date.now(); writeAdoptMap(m); }
          updateCore3AdoptLabel();
          try { if (window.__core3RunAiValidateV525) window.__core3RunAiValidateV525(false); } catch (eV) {}
          toast('✓ 已保存本篇文书到患者住院档案，并解锁第④步蓝牙发送', '#0f766e');
        } else {
          toast('保存未完成：未找到当前患者档案或正文无效，请检查', '#b91c1c');
        }
      }
      var res = null;
      try { if (window.__core3RunAiValidateV525) res = window.__core3RunAiValidateV525(false); } catch (eV0) {}
      if (!res) {
        toast('校验未完成或校验器异常：本次不执行保存指纹解锁，请重试校验。', '#b91c1c');
        return;
      }
      if (res.errCount > 0 && window.__edCore && window.__edCore.showDpRedModal) {
        try { window.__edCore.showDpRedModal(res, function () { doFinishSave(); }, $('core3AiStatus')); return; } catch (eM) {}
      }
      doFinishSave();
    };
    return pg;
  }

  function openCore3AdoptVerifyV525() {
    var ta = $('core3AiPasteTa');
    if (!ta || !String(ta.value || '').trim()) {
      toast('请先在第③步粘贴 AI 正文（或点「粘贴剪贴板」），再采用保存', '#b45309');
      try { ta && ta.focus(); } catch (e) {}
      return;
    }
    buildCore3AdoptPage();
    c3AvEditing = false;
    renderCore3AdoptPage();
    $('core3AdoptVerifyPageV525').style.display = 'flex';
  }

  function syncModalTaIfOpen(nextVal) {
    var pg = $('core3AdoptVerifyPageV525'), taV = $('core3AvBodyTaV525');
    if (pg && pg.style.display !== 'none' && taV && !c3AvEditing && nextVal !== taV.value) taV.value = nextVal;
  }

  // ==================== 4. 定时守护（幂等、无变动零写入，防闪跳） ====================
  function tick() {
    try { ensureEmDraftBar(); syncEmAiCard(); } catch (eA) {}
    try { layoutCore3CardOnce(); syncCore3Labels(); updateCore3AdoptLabel(); } catch (eB) {}
  }
  setInterval(tick, 1100);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(tick, 300); });
  else setTimeout(tick, 300);
})();


;

(function () {
  if (window.__uiFixesV526Installed) return;
  window.__uiFixesV526Installed = true;

  function $(id) { return document.getElementById(id); }
  function curUi() {
    try { return (window.__wardInner && window.__wardInner.getUi) ? (window.__wardInner.getUi() || {}) : {}; } catch (e) { return {}; }
  }
  function nowStr() {
    try { return window.__wardInner.nowStr(); } catch (e) {
      var d = new Date();
      function p(n) { return (n < 10 ? '0' : '') + n; }
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    }
  }
  function clone(o) { try { return JSON.parse(JSON.stringify(o)); } catch (e) { return undefined; } }
  function vis(el) { return !!(el && el.getClientRects && el.getClientRects().length > 0); }
  function samePatient(p) {
    var u = curUi();
    return !!(p && u && u.patientId && String(u.patientId) === String(p.id));
  }
  function isInpScope() {
    var s = String(window.__ocrOriginScopeV386 || '');
    if (s === 'em' || s === 'emergency' || s === 'outpatient') return false;
    if (s === 'inpatient' || s === 'inp') return true;
    var pi = $('pageInquiry');
    return !!(pi && vis(pi));
  }
  function normTxt(s) {
    return String(s || '').replace(/[\s。，,；;：:（）()、]/g, '');
  }

  // ==================== 常规（非查房病程）上下文：OCR 自动代入入院记录 ====================
  function liveField(p, id, fallback) {
    try {
      if (samePatient(p)) {
        var el = $(id);
        if (el && String(el.value || '').trim()) return String(el.value).trim();
      }
    } catch (e) {}
    return fallback == null ? '' : fallback;
  }

  function normUnitVal(v, unit) {
    v = String(v || '').trim();
    if (!v) return '';
    if (unit && v.indexOf(unit) < 0 && !/[a-zA-Z\u4e00-\u9fa5]/.test(v)) v += unit;
    return v;
  }

  function peSummaryForDoc(p) {
    var fb = (p && p.pe) || '';
    try {
      if (!samePatient(p)) return fb;
      var vs = [];
      var t = normUnitVal($('iqT') && $('iqT').value, '℃');
      var pl = normUnitVal($('iqP') && $('iqP').value, '次/分');
      var r = normUnitVal($('iqR') && $('iqR').value, '次/分');
      var bp = normUnitVal($('iqBP') && $('iqBP').value, 'mmHg');
      if (t) vs.push('T ' + t);
      if (pl) vs.push('P ' + pl);
      if (r) vs.push('R ' + r);
      if (bp) vs.push('BP ' + bp);
      var parts = [];
      if (vs.length) parts.push(vs.join('，'));
      ['iqPosSign', 'iqNegSign', 'pfPe'].forEach(function (id) {
        var el = $(id);
        var v = el ? String(el.value || '').trim() : '';
        if (v) parts.push(v.replace(/[。；;]+$/g, ''));
      });
      var s = parts.join('；');
      return s || fb;
    } catch (e) { return fb; }
  }

  var META_LINE_RE = /^(?:报告时间|报告日期|检验时间|检验日期|检查时间|检查日期|采样时间|采集时间|采样日期|送检时间|审核时间|审核日期|就诊时间|入院时间|入院日期|住院时间|住院日期|姓名|患者姓名|性别|年龄|科室|科别|条码号|住院号|门诊号|记录医师|检查医师|申请医师|医师)\s*[:：]?/;
  var EXAM_KW_RE = /CT|MRI|MR|核磁|磁共振|超声|彩超|心电|胸片|X线|DR|病理(?!征)|内镜|胃镜|肠镜|镜检|造影|B超|平扫|增强|实变|结节|积液|回声|密度|阴影|占位|心律|室壁|瓣膜|血流|窦性|椎间|骨质|椎体/;
  var LAB_LINE_RE = /^\S{1,24}\s+\d+(?:\.\d+)?\s*(?:U\/L|IU\/L|mmol\/L|μmol\/L|umol\/L|Hmol\/L|mg\/L|mg\/dL|g\/L|g\/dL|pg\/mL|ng\/mL|ng\/L|mmHg|次\/分|℃|×10\^?9\/L|10\^9\/L|10\^12\/L)(?:\s|$|[↑↓])/i;

  function cleanNonLabClauses(text) {
    var out = [];
    String(text || '').split(/[；;\n]/).forEach(function (raw) {
      var s = String(raw || '').trim().replace(/^[•●·]\s*/, '');
      if (!s || s.length < 4 || s.length > 240) return;
      if (s.indexOf('尚未录入共享检验结果') >= 0) return;
      if (META_LINE_RE.test(s)) return;
      if (LAB_LINE_RE.test(s) && !EXAM_KW_RE.test(s)) return;
      if (/^(?:辅助检查|检查结果|检验检查|辅助检查摘要)\s*[:：]?$/.test(s)) return;
      out.push(s.replace(/[。；;]+$/g, ''));
    });
    return out;
  }

  function examSummaryForDoc(p) {
    if (!p) return '【尚未录入共享检验结果，请补充】';
    var labMap = {}, labOrder = [];
    function pushLab(it, fromDraft) {
      if (!it || !it.name || it.value == null || String(it.value).trim() === '') return;
      var nm = String(it.name).trim();
      if (/^(?:次|分|次\/分)$/.test(nm) || nm.length > 20) return;
      if (/彩超|超声|CT|核磁|MRI|磁共振|心电图/i.test(nm)) return;
      if (!Object.prototype.hasOwnProperty.call(labMap, nm)) { labMap[nm] = null; labOrder.push(nm); }
      var tm = it.time || it.timeLabel || '';
      if (!tm && fromDraft) tm = nowStr().slice(0, 10);
      labMap[nm] = { name: nm, value: String(it.value).trim(), unit: it.unit ? String(it.unit).trim() : '', time: tm, note: it.note ? String(it.note).trim() : '' };
    }
    (p.labs || []).forEach(function (it) { pushLab(it, false); });
    if (samePatient(p)) {
      try {
        var draft = (window.__auxHubV391 && window.__auxHubV391.getInpDraft) ? window.__auxHubV391.getInpDraft() : [];
        (draft || []).forEach(function (it) { pushLab(it, true); });
      } catch (eD) {}
    }
    var labStr = labOrder.map(function (k) {
      var l = labMap[k];
      if (!l) return '';
      var s = l.name + ' ' + l.value + (l.unit ? ' ' + l.unit : '');
      if (l.time) s += '（检验日期：' + l.time + (l.note && l.note.length <= 30 ? '，' + l.note : '') + '）';
      return s;
    }).filter(Boolean).join('；');

    var sources = [];
    if (samePatient(p) && $('iqAuxExam')) sources.push($('iqAuxExam').value || '');
    sources.push(p.auxExam || '');
    sources.push((p.inquiry && p.inquiry.auxExam) || '');
    var kept = [], keptNorm = [];
    function addClause(c) {
      var n = normTxt(c);
      if (!n || n.length < 4) return;
      for (var i = 0; i < keptNorm.length; i++) if (keptNorm[i].indexOf(n) >= 0) return;
      kept.push(c);
      keptNorm.push(n);
    }
    sources.forEach(function (src) { cleanNonLabClauses(src).forEach(addClause); });
    if (samePatient(p)) {
      try {
        var exItems = (window.__examSpeedV397 && window.__examSpeedV397.list) ? (window.__examSpeedV397.list('inp') || []) : [];
        exItems.forEach(function (it) {
          if (!it) return;
          var seg = it.auxSeg || it.seg || (it.name && it.result ? (it.name + '：' + it.result) : (it.name || ''));
          cleanNonLabClauses(seg).forEach(function (c) {
            var nc = normTxt(c);
            if (keptNorm.some(function (k) { return k.indexOf(nc) >= 0 || (it.name && k.indexOf(normTxt(it.name)) >= 0 && it.result && k.indexOf(normTxt(String(it.result).slice(0, 6))) >= 0); })) return;
            addClause(c);
          });
        });
      } catch (eE) {}
    }
    var nonLabStr = kept.join('；');
    if (labStr && nonLabStr) return labStr + '；' + nonLabStr;
    if (nonLabStr) return nonLabStr;
    if (labStr) return labStr;
    return '【尚未录入共享检验结果，请补充】';
  }

  function refreshOpenFormFields(beforePat) {
    try {
      var u = curUi();
      if (!u || (u.docTypeId !== 'admission' && u.docTypeId !== 'first')) return;
      if (!vis($('pageForm'))) return;
      var p = window.__wardInner.getPatient(u.patientId);
      if (!p) return;
      var specs = window.__wardInner.getSpecs ? window.__wardInner.getSpecs() : [];
      var spec = specs.filter(function (s) { return s.id === u.docTypeId; })[0];
      if (!spec) return;
      ['chief', 'present', 'past', 'pe', 'exam', 'diagnosis'].forEach(function (fid) {
        var fDef = spec.fields.filter(function (x) { return x.id === fid; })[0];
        var ta = $('ff_' + fid);
        if (!fDef || !ta) return;
        var newVal = String(fDef.from(p) || '');
        if (!newVal || newVal.indexOf('尚未录入共享检验结果') === 0) return;
        var curVal = String(ta.value || '').trim();
        var oldVal = '';
        try { if (beforePat) oldVal = String(fDef.from(beforePat) || '').trim(); } catch (eO) {}
        var curNorm = normTxt(curVal), oldNorm = normTxt(oldVal);
        if (curNorm === normTxt(newVal)) return;
        if (!curNorm || curVal.indexOf('尚未录入共享检验结果') === 0 || (oldNorm && curNorm === oldNorm)) {
          ta.value = newVal;
          try { ta.dispatchEvent(new Event('input', { bubbles: true })); } catch (eI) {}
          try { ta.dispatchEvent(new Event('change', { bubbles: true })); } catch (eC) {}
        }
      });
    } catch (eF) {}
  }

  function syncDomToPatient() {
    if (!isInpScope() || getActiveRoundContext()) return false;
    var W = window.__wardInner;
    if (!W || !W.getPatient || !W.updatePatient) return false;
    var u = curUi();
    if (!u || !u.patientId) return false;
    var pat = W.getPatient(u.patientId);
    if (!pat) return false;
    var beforePat = JSON.parse(JSON.stringify(pat));
    function readTrim(id) { var el = $(id); return el ? String(el.value || '').trim() : ''; }
    function setIfNonEmpty(obj, key, val) {
      if (val && String(obj[key] || '') !== String(val)) { obj[key] = val; return true; }
      return false;
    }
    var dirty = false;
    dirty = setIfNonEmpty(pat, 'chief', readTrim('pfChief')) || dirty;
    dirty = setIfNonEmpty(pat, 'presentHistory', readTrim('pfPresent')) || dirty;
    dirty = setIfNonEmpty(pat, 'pastHistory', readTrim('pfPast')) || dirty;
    dirty = setIfNonEmpty(pat, 'familyHistory', readTrim('pfFamily')) || dirty;
    dirty = setIfNonEmpty(pat, 'allergy', readTrim('iqPatAllergy')) || dirty;
    dirty = setIfNonEmpty(pat, 'negSign', readTrim('iqNegSign')) || dirty;
    dirty = setIfNonEmpty(pat, 'pe', peSummaryForDoc(pat)) || dirty;
    pat.inquiry = pat.inquiry || {};
    var qMap = { posSign: 'iqPosSign', negSign: 'iqNegSign', spec: 'iqSpec', diag: 'iqInquiryDiag', plan: 'iqPlan', basis: 'iqBasis', diffDx: 'iqDiffDx' };
    Object.keys(qMap).forEach(function (k) { dirty = setIfNonEmpty(pat.inquiry, k, readTrim(qMap[k])) || dirty; });
    var vit = { t: ['iqT', '℃'], p: ['iqP', '次/分'], r: ['iqR', '次/分'], bp: ['iqBP', 'mmHg'] };
    Object.keys(vit).forEach(function (k) { dirty = setIfNonEmpty(pat.inquiry, k, normUnitVal(readTrim(vit[k][0]), vit[k][1])) || dirty; });
    if ($('iqAuxExam')) {
      var ax = readTrim('iqAuxExam');
      if (ax) { if (pat.auxExam !== ax) { pat.auxExam = ax; dirty = true; } if (pat.inquiry.auxExam !== ax) { pat.inquiry.auxExam = ax; dirty = true; } }
    }
    var dTxt = readTrim('iqInquiryDiag');
    if (dTxt) {
      pat.diagnoses = pat.diagnoses || [];
      dTxt.split(/[；;\n]/).forEach(function (dg) {
        dg = dg.trim().replace(/[。；;]+$/g, '');
        if (!dg) return;
        if (!pat.diagnoses.some(function (x) { return x.text && normTxt(x.text) === normTxt(dg); })) { pat.diagnoses.push({ text: dg, kind: '初步诊断', time: nowStr() }); dirty = true; }
      });
    }
    try { if (typeof window.__syncInpDraftToPlabsV393 === 'function' && window.__syncInpDraftToPlabsV393()) dirty = true; } catch (eL) {}
    if (dirty) { pat.updatedAt = nowStr(); try { W.updatePatient(pat); } catch (eU) {} }
    refreshOpenFormFields(beforePat);
    return true;
  }

  function scheduleMultiSync() {
    var pid0 = curUi().patientId;
    [380, 950, 1800].forEach(function (ms) {
      setTimeout(function () {
        if (getActiveRoundContext()) return;
        var u1 = curUi();
        if (u1 && u1.patientId && pid0 && String(u1.patientId) === String(pid0)) syncDomToPatient();
      }, ms);
    });
  }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#uOcrConfirmBtn') : null;
    if (!t) return;
    if (!isInpScope() || getActiveRoundContext()) return;
    var pid0 = curUi().patientId;
    [600, 1500, 2600].forEach(function (ms) {
      setTimeout(function () {
        if (getActiveRoundContext()) return;
        var u1 = curUi();
        if (u1 && u1.patientId && (!pid0 || String(u1.patientId) === String(pid0))) syncDomToPatient();
      }, ms);
    });
  }, false);

  // ==================== 查房/普通病程记录上下文：严格只代入当前打开的这份 ====================
  var INP_IDS = ['iqPatName', 'iqPatSex', 'iqPatAge', 'iqPatDept', 'iqPatAllergy', 'iqT', 'iqP', 'iqR', 'iqBP', 'pfChief', 'pfPresent', 'pfPast', 'iqPosSign', 'iqNegSign', 'iqInquiryDiag', 'iqPlan', 'iqAuxExam'];
  var PAT_KEYS = ['chief', 'presentHistory', 'pastHistory', 'familyHistory', 'pe', 'auxExam', 'negSign', 'allergy', 'labs', 'diagnoses', 'inquiry'];
  var lastIdleSnap = null;
  var lastCreatedCtxTs = 0;

  function takeIdleSnapshot() {
    try {
      if (window.__ocrBusyV526) return;
      var fields = {};
      INP_IDS.forEach(function (id) { var el = $(id); if (el) fields[id] = el.value; });
      var u = curUi(), pat = (u && u.patientId && window.__wardInner) ? window.__wardInner.getPatient(u.patientId) : null;
      var basePat = {};
      if (pat) PAT_KEYS.forEach(function (k) { basePat[k] = clone(pat[k]); });
      var labDraft = (window.__inpLabBridgeV391 && window.__inpLabBridgeV391.snapshot) ? window.__inpLabBridgeV391.snapshot() : ((window.__auxHubV391 && window.__auxHubV391.getInpDraft) ? window.__auxHubV391.getInpDraft() : []);
      var exList = (window.__examSpeedV397 && window.__examSpeedV397.list) ? window.__examSpeedV397.list('inp') : [];
      lastIdleSnap = { fields: fields, labDraft: clone(labDraft) || [], examList: clone(exList) || [], basePat: basePat, ocrText: ($('uResText') && $('uResText').value ? $('uResText').value : '') || ($('uOcrText') && $('uOcrText').value ? $('uOcrText').value : ''), ts: Date.now() };
    } catch (e) {}
  }
  setInterval(takeIdleSnapshot, 350);
  setTimeout(takeIdleSnapshot, 250);
  document.addEventListener('touchstart', function () { if (!lastIdleSnap || Date.now() - (lastIdleSnap.ts || 0) > 600) { takeIdleSnapshot(); } }, true);

  function roundKindOfDocObj(d, bodyHint) {
    if (!d) return null;
    if (d.meta && d.meta.roundType && /^(plain|att|sen)$/.test(d.meta.roundType)) return d.meta.roundType;
    var dt = String(d.docType || d.title || '');
    if (dt === '首次病程记录') return null;
    if (/副主任医师|主任医师/.test(dt) && /查房/.test(dt)) return 'sen';
    if (/主治医师查房|主治医生查房/.test(dt)) return 'att';
    if (dt === '日常病程记录') return 'plain';
    var first = String(bodyHint || d.body || '').split('\n').slice(0, 2).join('\n');
    if (/副主任医师|主任医师/.test(first) && /查房/.test(first)) return 'sen';
    if (/主治医师查房|主治医生查房/.test(first)) return 'att';
    if (/^日常病程记录/.test(first)) return 'plain';
    return null;
  }

  // 判断当前打开的记录是否为本级别的「第一次」记录
  function isFirstOfKindForPatient(pid, kind, editingDocId, domDoc) {
    try {
      var tag = $('rvFirstTag');
      if (tag && vis(tag) && /本次为首次/.test(tag.textContent || '')) return true;
    } catch (eT) {}
    var p = (pid && window.__wardInner) ? window.__wardInner.getPatient(pid) : null;
    if (!p || !p.docs) return true; // 无任何已存文书即首次
    var same = [];
    p.docs.forEach(function (d) {
      if (!d) return;
      if (editingDocId && d.id === editingDocId) return; // 正在编辑的这篇自身不算「之前已存在」
      if (roundKindOfDocObj(d) === kind) same.push(d);
    });
    return same.length === 0;
  }

  function getActiveRoundContext() {
    var u = curUi();
    if (!u) return null;
    var pf = $('pageForm');
    if (pf && vis(pf) && u.docTypeId === 'daily') {
      var brief = $('ff_brief');
      if (!brief) return null;
      var kind = '';
      try { if (window.__wardSync && window.__wardSync.getRoundSelection) kind = window.__wardSync.getRoundSelection().kind; } catch (eK) {}
      var card = $('fmWardRoundCard');
      if (!kind && card) kind = card.getAttribute('data-round-type') || '';
      if (!/^(plain|att|sen)$/.test(kind)) kind = 'plain';
      var titleEl = $('fmTitle');
      var editId = u.editingDocId || '';
      return {
        mode: 'form',
        kind: kind,
        isFirst: isFirstOfKindForPatient(u.patientId, kind, editId),
        title: (titleEl && titleEl.textContent.trim()) || (kind === 'att' ? '主治医师查房记录' : (kind === 'sen' ? '副主任医师/主任医师查房记录' : '日常病程记录')),
        editingDocId: editId,
        pid: u.patientId || '',
        briefEl: brief,
        examEl: $('ff_exam'),
        diagEl: $('ff_diagnosis'),
        medsEl: $('ff_meds')
      };
    }
    var ed = $('editor'), ve = $('view-edit');
    if (ed && ve && vis(ve) && u.docTypeId === 'daily') {
      var kind2 = null, p = (u.patientId && window.__wardInner) ? window.__wardInner.getPatient(u.patientId) : null;
      if (p && u.editingDocId && p.docs) {
        for (var i = 0; i < p.docs.length; i++) if (p.docs[i].id === u.editingDocId) { kind2 = roundKindOfDocObj(p.docs[i], ed.innerText || ''); break; }
      }
      if (!kind2) kind2 = roundKindOfDocObj({ body: ed.innerText || '' }, ed.innerText || '') || 'plain';
      return {
        mode: 'editor', kind: kind2, isFirst: isFirstOfKindForPatient(u.patientId, kind2, u.editingDocId || ''),
        title: kind2 === 'att' ? '主治医师查房记录' : (kind2 === 'sen' ? '副主任/主任医师查房记录' : '日常病程记录'),
        editingDocId: u.editingDocId || '', pid: u.patientId || '', editorEl: ed
      };
    }
    return null;
  }

  function sameRoundTarget(ctx) {
    try {
      var u = curUi();
      if (!u || u.docTypeId !== 'daily') return false;
      if (String(u.editingDocId || '') !== String(ctx.editingDocId || '')) return false;
      if (ctx.pid && u.patientId && String(u.patientId) !== String(ctx.pid)) return false;
      if (ctx.mode === 'form') {
        if (!ctx.briefEl || !ctx.briefEl.isConnected || $('ff_brief') !== ctx.briefEl) return false;
        var kind = '';
        try { if (window.__wardSync && window.__wardSync.getRoundSelection) kind = window.__wardSync.getRoundSelection().kind; } catch (eK) {}
        var card = $('fmWardRoundCard');
        if (!kind && card) kind = card.getAttribute('data-round-type') || '';
        return kind === ctx.kind;
      }
      return !!($('editor') === ctx.editorEl && ctx.editorEl && ctx.editorEl.isConnected);
    } catch (e) { return false; }
  }

  function beginInpOcrScope(info) {
    info = info || {};
    var rc = getActiveRoundContext();
    if (!rc) return null;
    var u = curUi();
    if (rc.pid && u.patientId && String(rc.pid) !== String(u.patientId)) return null;
    var fields = (info.prevSnap && info.prevSnap.fields) ? info.prevSnap.fields : (lastIdleSnap ? lastIdleSnap.fields : {});
    var labDraft = info.prevLabSnap || (lastIdleSnap ? lastIdleSnap.labDraft : []);
    var exList = info.prevExamSnap || (lastIdleSnap ? lastIdleSnap.examList : []);
    var basePat = {};
    if (rc.pid && window.__wardInner) {
      var pat = window.__wardInner.getPatient(rc.pid);
      if (pat) PAT_KEYS.forEach(function (k) { basePat[k] = clone(pat[k]); });
    } else if (lastIdleSnap) {
      basePat = lastIdleSnap.basePat || {};
    }
    var ctx = {
      id: Date.now(), _stamp: Date.now(),
      mode: rc.mode, kind: rc.kind, isFirst: rc.isFirst, title: rc.title, editingDocId: rc.editingDocId, pid: rc.pid,
      briefEl: rc.briefEl, examEl: rc.examEl, diagEl: rc.diagEl, medsEl: rc.medsEl, editorEl: rc.editorEl,
      baseFields: clone(fields) || {}, baseLabDraft: clone(labDraft) || [], baseExamList: clone(exList) || [], basePat: clone(basePat) || {},
      payloadFields: {}, payloadLabs: {}, payloadExamMap: {}, rawBrief: {}, rawDiag: {}, rawTexts: [], priorBlockText: ''
    };
    if (info.raw) ctx.rawTexts.push(String(info.raw));
    lastCreatedCtxTs = Date.now();
    return ctx;
  }

  function cleanOcrExamClause(c) {
    var s = String(c || '').trim().replace(/^[•●·]\s*/, '');
    if (!s || s.length < 4 || s.length > 260) return '';
    if (s.indexOf('尚未录入共享检验结果') >= 0 || META_LINE_RE.test(s)) return '';
    if (/^(?:辅助检查|检查结果|检验检查)\s*[:：]?$/.test(s)) return '';
    if (LAB_LINE_RE.test(s) && !EXAM_KW_RE.test(s)) return '';
    return s.replace(/[。；;]+$/g, '');
  }

  var SECTION_RE = /(主诉|现病史|既往史|家族史|个人史|体格检查|阳性体征|阴性体征|生命体征|查体|初步诊断|目前初步诊断|辅助检查结果|辅助检查|检查结果|处理措施|处理意见|处理|治疗)[：:]\s*/g;
  function cleanSecText(v) {
    return String(v || '').replace(/^[\s\n：:]+|[\s\n]+$/g, '').replace(/【(?:请补充|请核实)[^】]*】/g, '').trim();
  }
  function parseBriefLinesFromRaw(raw) {
    raw = String(raw || '');
    var marks = [], m;
    SECTION_RE.lastIndex = 0;
    while ((m = SECTION_RE.exec(raw)) !== null) marks.push({ label: m[1], start: m.index, end: m.index + m[0].length });
    var brief = [], diag = [];
    var labelMap = { '主诉': '主诉', '现病史': '现病史', '既往史': '既往史', '阳性体征': '阳性体征', '阴性体征': '阴性体征', '生命体征': '生命体征', '体格检查': '查体', '查体': '查体', '处理措施': '处理意见', '处理意见': '处理意见', '处理': '处理意见' };
    var seenLabel = {};
    for (var i = 0; i < marks.length; i++) {
      var lb = marks[i].label;
      var endPos = (i + 1 < marks.length) ? marks[i + 1].start : raw.length;
      var content = cleanSecText(raw.slice(marks[i].end, endPos));
      if (!content || content.length < 2) continue;
      content = content.replace(/\s*\n\s*/g, ' ').replace(/[；;\s]+$/g, '');
      if (lb === '初步诊断' || lb === '目前初步诊断') {
        content.split(/[；;\n]/).forEach(function (d) {
          d = cleanSecText(d).replace(/^\d+[\.、]\s*/, '');
          if (d && d.length >= 2 && d.length < 60 && !/^(?:辅助检查|处理|治疗)/.test(d)) {
            var nd = normTxt(d); if (!diag.some(function (x) { return normTxt(x) === nd; })) diag.push(d);
          }
        });
        continue;
      }
      if (lb === '家族史' || lb === '个人史') continue;
      var shortLb = labelMap[lb];
      if (shortLb && !seenLabel[shortLb]) {
        seenLabel[shortLb] = true;
        brief.push(shortLb + '：' + content.slice(0, 400));
      }
    }
    if (!seenLabel['主诉']) {
      var mq = raw.match(/主诉[「“]([^」”\n]+)[」”]/);
      if (mq && mq[1]) brief.unshift('主诉：' + mq[1].trim());
    }
    return { brief: brief, diag: diag.slice(0, 4) };
  }

  function extractExamFromRaw(raw) {
    var out = [];
    String(raw || '').split(/\n+/).forEach(function (line) {
      line = String(line || '').trim();
      if (!line) return;
      line.split(/[；;]/).forEach(function (part) {
        part = part.replace(/^(?:辅助检查摘要|辅助检查结果|辅助检查|检查结果)\s*[:：]\s*/, '').trim();
        var s = cleanOcrExamClause(part);
        if (s && EXAM_KW_RE.test(s) && !/^(?:主诉|现病史|既往史|家族史|个人史|体格检查|初步诊断|目前初步诊断|诊断|治疗|处理|医嘱|用药)/.test(s)) {
          if (out.indexOf(s) < 0 && !out.some(function (x) { return normTxt(x).indexOf(normTxt(s)) >= 0; })) out.push(s);
        }
      });
    });
    return out;
  }

  function isFakeExamLabName(nm) {
    return /彩超|超声|CT|核磁|MRI|磁共振|心电图/i.test(nm) || /^(次|分|次\/分)$/.test(nm);
  }

  function extractPassDelta(ctx, info) {
    info = info || {};
    if (info.raw && ctx.rawTexts.indexOf(String(info.raw)) < 0) ctx.rawTexts.push(String(info.raw));
    ctx.rawBrief = ctx.rawBrief || {};
    ctx.rawDiag = ctx.rawDiag || {};
    INP_IDS.forEach(function (id) {
      var el = $(id);
      if (!el) return;
      var cur = String(el.value || '').trim();
      var base = String(ctx.baseFields[id] || '').trim();
      if (cur && cur !== base) ctx.payloadFields[id] = cur;
    });
    ctx.rawTexts.forEach(function (r) {
      extractExamFromRaw(r).forEach(function (c) { ctx.payloadExamMap[normTxt(c)] = c; });
      var pb = parseBriefLinesFromRaw(r);
      pb.brief.forEach(function (ln) { var k = ln.split('：')[0]; ctx.rawBrief[k] = ln; });
      pb.diag.forEach(function (d) { ctx.rawDiag[normTxt(d)] = d; });
    });
    try {
      var draft = (window.__auxHubV391 && window.__auxHubV391.getInpDraft) ? window.__auxHubV391.getInpDraft() : [];
      var baseMap = {};
      (ctx.baseLabDraft || []).forEach(function (it) { if (it && it.name) baseMap[it.name] = String(it.value || '') + '|' + String(it.unit || ''); });
      (draft || []).forEach(function (it) {
        if (!it || !it.name || it.value == null || String(it.value).trim() === '') return;
        var nm = String(it.name).trim();
        if (isFakeExamLabName(nm) || nm.length > 20) return;
        var sig = String(it.value || '') + '|' + String(it.unit || '');
        if (baseMap[nm] !== sig) ctx.payloadLabs[nm] = nm + ' ' + it.value + (it.unit ? ' ' + it.unit : '');
      });
    } catch (eL) {}
  }

  function restoreNonTargetState(ctx) {
    INP_IDS.forEach(function (id) {
      var el = $(id);
      if (el && ctx.baseFields[id] !== undefined && el.value !== ctx.baseFields[id]) el.value = ctx.baseFields[id];
    });
    try { if (window.__inpLabBridgeV391 && window.__inpLabBridgeV391.restoreSnap) window.__inpLabBridgeV391.restoreSnap(clone(ctx.baseLabDraft) || []); } catch (eR1) {}
    try { if (window.__examSpeedV397 && window.__examSpeedV397.restoreStore) window.__examSpeedV397.restoreStore('inp', ctx.baseExamList || []); } catch (eR2) {}
    if (ctx.pid && window.__wardInner) {
      var pat = window.__wardInner.getPatient(ctx.pid);
      if (pat) {
        var changed = false;
        PAT_KEYS.forEach(function (k) {
          if (JSON.stringify(pat[k] || null) !== JSON.stringify(ctx.basePat[k] || null)) { pat[k] = clone(ctx.basePat[k]); changed = true; }
        });
        if (changed) { try { window.__wardInner.updatePatient(pat); } catch (eU) {} }
      }
    }
  }

  // 提取「第一次主治医师查房记录」已经录入的结果
  function collectFirstAttRecordedText(pat, excludeDocId) {
    if (!pat || !pat.docs || !pat.docs.length) return '';
    var atts = [];
    pat.docs.forEach(function (d) {
      if (!d) return;
      if (excludeDocId && d.id === excludeDocId) return;
      if (roundKindOfDocObj(d) !== 'att') return;
      var body = String(d.body || '').trim();
      if (!body) return;
      var lines = body.split('\n').map(function (x) { return x.trim(); }).filter(function (x) {
        if (!x) return false;
        if (/^(?:主治医师查房记录|主治医生查房记录)\s*$/.test(x)) return false;
        if (/^记录时间\s*[:：]/.test(x)) return false;
        if (/^姓名[:：]/.test(x) || (/过敏史[:：]/.test(x) && x.length < 80)) return false;
        if (/异常检验中心库推理分析/.test(x)) return false;
        if (/签名/.test(x) || /^医师/.test(x) && /[:：]/.test(x.slice(0, 12))) return false;
        if (/^(?:目前诊断|主治医师查房分析|上级医师查房分析)/.test(x) || /^辅助检查结果及临床意义/.test(x) || /^患者/.test(x) || /^(?:主诉|现病史|既往史|阳性体征|阴性体征|生命体征|查体|处理意见)[：:]/.test(x)) {
          var noPh = x.replace(/【请补充】/g, '').replace(/[_\s]/g, '');
          if (!noPh || /^[^：:]*[:：][。；;，,]*$/.test(x)) return false;
          return true;
        }
        return false;
      });
      if (lines.length) {
        var t = (d.meta && d.meta.recordTime) || d.time || '';
        atts.push({ id: d.id, time: t, firstMeta: !!(d.meta && d.meta.isFirstRound), text: lines.join('\n') });
      }
    });
    if (!atts.length) return '';
    atts.sort(function (a, b) { return String(a.time).localeCompare(String(b.time)); });
    var first = null;
    for (var i = 0; i < atts.length; i++) if (atts[i].firstMeta) { first = atts[i]; break; }
    if (!first) first = atts[0]; // 最早的一份即第一次主治医师查房记录
    return first.text;
  }

  function mergeExamField(ta, addStr) {
    if (!ta || !addStr) return false;
    var rawVal = String(ta.value || '');
    var anaLines = [], bodyLines = [];
    rawVal.split('\n').forEach(function (ln) {
      ln = String(ln || '').trim();
      if (!ln) return;
      var idx = ln.indexOf('异常检验中心库推理分析');
      if (idx >= 0) {
        var before = ln.slice(0, idx).replace(/[\s；;，,]+$/, '');
        if (before) bodyLines.push(before);
        anaLines.push(ln.slice(idx));
      } else {
        bodyLines.push(ln);
      }
    });
    var joined = bodyLines.join('；').replace(/【?尚未录入共享检验结果[^】\n；]*】?/g, '').replace(/辅助检查详见患者检验检查报告及下方中心库推理分析。?/g, '').replace(/[；\s]+$/, '').trim();
    var valN = normTxt(joined);
    var addItems = [];
    String(addStr).split(/[；\n]/).forEach(function (it) {
      it = it.trim().replace(/[。；;]+$/g, '');
      if (!it || it.indexOf('尚未录入共享检验结果') >= 0 || it.indexOf('异常检验中心库推理分析') >= 0) return;
      var n = normTxt(it);
      if (n && valN.indexOf(n) < 0) { addItems.push(it); valN += '|' + n; }
    });
    if (!addItems.length) return false;
    var head = joined ? (joined.replace(/[；。]+$/, '') + '；') : '';
    var newBody = (head + addItems.join('；')).replace(/。；/g, '；').replace(/；；+/g, '；');
    var outLines = [];
    if (newBody) outLines.push(newBody);
    anaLines.forEach(function (a) { if (outLines.indexOf(a) < 0) outLines.push(a); });
    ta.value = outLines.join('\n');
    try { ta.dispatchEvent(new Event('input', { bubbles: true })); } catch (e1) {}
    try { ta.dispatchEvent(new Event('change', { bubbles: true })); } catch (e2) {}
    return true;
  }

  // 入院记录/首次病程 OCR 素材池内容绝不能出现在第一次副主任/主任查房记录里（即使先从第一次主治正文里带出也剔除）
  function stripAdmPoolFromPriorText(text, pat) {
    if (!text || !pat || !pat.v526AdmOcrPool) return text || '';
    var pool = pat.v526AdmOcrPool || {};
    var bNorms = (pool.brief || []).map(function (x) { var p = String(x).split('：'); return normTxt(p.slice(1).join('：') || x); }).filter(Boolean);
    var bFullNorms = (pool.brief || []).map(function (x) { return normTxt(x); }).filter(Boolean);
    var eNorms = (pool.exam || []).map(function (x) { return normTxt(x); }).filter(Boolean);
    function isPoolBriefLine(ln) {
      var nl = normTxt(ln);
      if (!nl) return true;
      for (var i = 0; i < bFullNorms.length; i++) if (bFullNorms[i] && nl.indexOf(bFullNorms[i]) >= 0) return true;
      if (/^(?:主诉|现病史|既往史|阳性体征|阴性体征|生命体征|查体)[：:]/.test(ln)) {
        var bodyN = normTxt(ln.replace(/^[^：:]*[：:]/, ''));
        if (bodyN) for (var j = 0; j < bNorms.length; j++) if (bNorms[j] && (bodyN === bNorms[j] || bNorms[j].indexOf(bodyN) >= 0)) return true;
      }
      return false;
    }
    var outLines = [];
    String(text).split('\n').forEach(function (ln) {
      ln = ln.trim();
      if (!ln) return;
      if (ln.indexOf('辅助检查结果及临床意义') === 0 || ln.indexOf('辅助检查：') === 0) {
        var head = ln.split('：')[0] + '：';
        var rest = ln.slice(head.length);
        var keep = [];
        rest.split('；').forEach(function (seg) {
          seg = seg.trim(); if (!seg) return;
          var ns = normTxt(seg), dup = false;
          for (var k = 0; k < eNorms.length; k++) {
            if (eNorms[k] && (ns === eNorms[k] || (ns.length > 6 && eNorms[k].indexOf(ns) >= 0))) { dup = true; break; }
          }
          if (!dup) keep.push(seg);
        });
        if (keep.length) outLines.push(head + keep.join('；'));
        return;
      }
      if (isPoolBriefLine(ln)) return;
      outLines.push(ln);
    });
    return outLines.join('\n');
  }

  function mergeBriefField(ta, priorFirstBlock, briefLines) {
    if (!ta) return false;
    var cur = String(ta.value || '');
    var changed = false;
    if (priorFirstBlock) {
      var marker = '【第一次主治医师查房记录已录入结果】';
      if (cur.indexOf(marker) < 0) {
        var block = marker + '\n' + priorFirstBlock;
        cur = block + (cur.trim() ? '\n\n' + cur : '');
        changed = true;
      }
    }
    var missing = [], curN = normTxt(cur);
    (briefLines || []).forEach(function (ln) {
      var n = normTxt(ln);
      if (n && curN.indexOf(n) < 0) { missing.push(ln); curN += '|' + n; }
    });
    if (missing.length) {
      cur = (cur.trim() ? cur.replace(/\s+$/, '') + '\n' : '') + missing.join('\n');
      changed = true;
    }
    if (changed) {
      ta.value = cur;
      try { ta.dispatchEvent(new Event('input', { bubbles: true })); } catch (e1) {}
      try { ta.dispatchEvent(new Event('change', { bubbles: true })); } catch (e2) {}
    }
    return changed;
  }

  function applyPayloadToRoundTarget(ctx) {
    if (!sameRoundTarget(ctx)) return false;
    var pat = (ctx.pid && window.__wardInner) ? window.__wardInner.getPatient(ctx.pid) : null;
    var f = ctx.payloadFields || {};
    var briefMap = {};
    if (f.pfChief) briefMap['主诉'] = '主诉：' + f.pfChief;
    if (f.pfPresent) briefMap['现病史'] = '现病史：' + f.pfPresent;
    if (f.pfPast) briefMap['既往史'] = '既往史：' + f.pfPast;
    var vitParts = [];
    if (f.iqT) vitParts.push('T ' + normUnitVal(f.iqT, '℃'));
    if (f.iqP) vitParts.push('P ' + normUnitVal(f.iqP, '次/分'));
    if (f.iqR) vitParts.push('R ' + normUnitVal(f.iqR, '次/分'));
    if (f.iqBP) vitParts.push('BP ' + normUnitVal(f.iqBP, 'mmHg'));
    if (vitParts.length) briefMap['生命体征'] = '生命体征：' + vitParts.join('，');
    if (f.iqPosSign) briefMap['阳性体征'] = '阳性体征：' + f.iqPosSign;
    if (f.iqNegSign) briefMap['阴性体征'] = '阴性体征：' + f.iqNegSign;
    if (f.iqPlan) briefMap['处理意见'] = '处理意见：' + f.iqPlan;
    Object.keys(ctx.rawBrief || {}).forEach(function (k) { briefMap[k] = ctx.rawBrief[k]; });
    var briefLines = Object.keys(briefMap).map(function (k) { return briefMap[k]; });
    var diagSrc = f.iqInquiryDiag || '';
    if (!diagSrc) {
      var rds = Object.keys(ctx.rawDiag || {}).map(function (k) { return ctx.rawDiag[k]; });
      if (rds.length) diagSrc = rds.join('；');
    }

    var examParts = [];
    Object.keys(ctx.payloadExamMap || {}).forEach(function (k) { examParts.push(ctx.payloadExamMap[k]); });
    Object.keys(ctx.payloadLabs || {}).forEach(function (k) { examParts.push(ctx.payloadLabs[k]); });
    var examStr = examParts.join('；');

    // 规则2：只有「第一次副主任医师/主任医师查房记录」打开时，才叠加「第一次主治医师查房记录已录入的结果」；以后第2次及以后一律不再叠加
    var priorBlock = '';
    if (ctx.kind === 'sen' && ctx.isFirst) {
      if (!ctx.priorBlockText) ctx.priorBlockText = stripAdmPoolFromPriorText(collectFirstAttRecordedText(pat, ctx.editingDocId), pat);
      priorBlock = ctx.priorBlockText || '';
    }

    if (ctx.mode === 'form') {
      mergeBriefField(ctx.briefEl, priorBlock, briefLines);
      mergeExamField(ctx.examEl, examStr);
      if (ctx.diagEl && diagSrc) {
        var curD = ctx.diagEl.value || '';
        var newDs = [];
        diagSrc.split(/[；;\n]/).forEach(function (d) {
          d = d.trim(); if (!d) return;
          if (normTxt(curD).indexOf(normTxt(d)) < 0) newDs.push(d);
        });
        if (newDs.length) {
          ctx.diagEl.value = (curD.trim() ? curD.replace(/[；;\s]+$/, '') + '；' : '') + newDs.join('；');
          try { ctx.diagEl.dispatchEvent(new Event('input', { bubbles: true })); } catch (eD) {}
        }
      }
      return true;
    }
    if (ctx.editorEl) {
      var textBlock = [];
      if (priorBlock) textBlock.push('【第一次主治医师查房记录已录入结果】\n' + priorBlock);
      if (briefLines.length) textBlock.push(briefLines.join('\n'));
      if (examStr) textBlock.push('辅助检查：' + examStr);
      if (diagSrc) textBlock.push('目前诊断：' + diagSrc);
      var blockStr = textBlock.join('\n');
      var curTxt = ctx.editorEl.innerText || '';
      if (blockStr && normTxt(curTxt).indexOf(normTxt(blockStr).slice(0, 40)) < 0) {
        ctx.editorEl.innerText = curTxt.replace(/\s+$/, '') + '\n\n' + blockStr;
      }
      return true;
    }
    return false;
  }

  function runRoundScopedPasses(ctx) {
    function pass(withRaw) {
      try {
        var u = curUi();
        if (ctx.pid && u && u.patientId && String(u.patientId) !== String(ctx.pid)) return;
        extractPassDelta(ctx, withRaw ? { raw: ctx.rawTexts[0] } : null);
        restoreNonTargetState(ctx);
        applyPayloadToRoundTarget(ctx);
        try { if (window.__v527RoundLabDrug && window.__v527RoundLabDrug.onRoundOcrPass) window.__v527RoundLabDrug.onRoundOcrPass(ctx); } catch (eV527Pass) { window.__v527PassErr = String(eV527Pass && eV527Pass.message || eV527Pass); }
      } catch (eP) { try { (window.__v526DbgErrs = window.__v526DbgErrs || []).push(String((eP && eP.stack) || eP)); } catch (e2) {} }
    }
    [60, 450, 1100, 2000, 3000, 3900].forEach(function (ms, idx) {
      setTimeout(function () { pass(idx < 2); }, ms);
    });
  }

  function afterInpOcrFlow(ctxOrNull, info) {
    if (ctxOrNull) { runRoundScopedPasses(ctxOrNull); return; }
    if (getActiveRoundContext()) {
      // 兜底：若 begin 未捕获到（例如上下文在OCR中途才打开），不执行共享患者库同步
      return;
    }
    info = info || {};
    syncDomToPatient();
    scheduleMultiSync();
    var pid = curUi().patientId;
    if (info.raw) {
      [250, 1200, 2400].forEach(function (ms) {
        setTimeout(function () { recordIntoAdmOcrPool(pid, info.raw); }, ms);
      });
    }
  }

  function afterExamReportFlow(roundCtx, raw) {
    if (roundCtx) { finishExamReportRoundScope(roundCtx); return; }
    if (getActiveRoundContext()) return;
    var pid = curUi().patientId;
    [250, 1200].forEach(function (ms) {
      setTimeout(function () { recordIntoAdmOcrPool(pid, raw); }, ms);
    });
  }

  // 入院记录/首次病程 OCR 素材池：存入患者扩展字段，供「第一次主治医师查房记录」打开时自动代入
  function emptyPool() { return { brief: [], exam: [], diag: [], updatedAt: '' }; }

  function recordIntoAdmOcrPool(pid, raw) {
    try {
      if (!pid || !window.__wardInner || getActiveRoundContext()) return false;
      var W = window.__wardInner, pat = W.getPatient(pid);
      if (!pat) return false;
      var pool = pat.v526AdmOcrPool ? clone(pat.v526AdmOcrPool) : emptyPool();
      pool.brief = Array.isArray(pool.brief) ? pool.brief : [];
      pool.exam = Array.isArray(pool.exam) ? pool.exam : [];
      pool.diag = Array.isArray(pool.diag) ? pool.diag : [];
      var b = parseBriefLinesFromRaw(raw).brief, e = extractExamFromRaw(raw), d = parseBriefLinesFromRaw(raw).diag;
      // 非检验辅助检查也并入（不含检验行粘连）
      if ($('iqAuxExam') && $('iqAuxExam').value) {
        cleanNonLabClauses($('iqAuxExam').value).forEach(function (c) {
          if (EXAM_KW_RE.test(c) && !/×10\^|U\/L|mmol\/L/.test(c)) e.push(c);
        });
      }
      function addUniq(arr, item, maxN) {
        item = String(item || '').trim();
        if (!item || item.length < 2) return;
        var n = normTxt(item);
        for (var i = 0; i < arr.length; i++) {
          var ni = normTxt(arr[i]);
          if (ni.indexOf(n) >= 0 || n.indexOf(ni) >= 0) return;
        }
        arr.push(item);
        if (arr.length > maxN) arr.splice(0, arr.length - maxN);
      }
      b.forEach(function (x) { addUniq(pool.brief, x, 24); });
      e.forEach(function (x) { addUniq(pool.exam, x, 24); });
      d.forEach(function (x) { addUniq(pool.diag, x, 10); });
      // 已同步进患者库的检验一并补入 pool.exam（干净格式化，排除假检查检验名）
      var labStr = '';
      try { labStr = examSummaryForDoc(pat) || ''; } catch (eS) {}
      if (labStr && labStr.indexOf('尚未录入共享检验结果') < 0) {
        labStr.split(/[；;]/).forEach(function (it) {
          it = it.trim();
          if (it && !EXAM_KW_RE.test(it) && /\d/.test(it) && it.length < 90) addUniq(pool.exam, it, 30);
        });
      }
      pool.updatedAt = nowStr() + '#' + Date.now();
      pat.v526AdmOcrPool = pool;
      W.updatePatient(pat);
      return true;
    } catch (eR) { return false; }
  }

  function finishExamReportRoundScope(ctx) {
    if (!ctx) return false;
    runRoundScopedPasses(ctx);
    return true;
  }

  // 兜底：不经 applyInpRecordFlow / applyInpExamReportFlow 的弹窗确认（如 v517 自定义检查接管）
  // 捕获阶段在原生确认处理前抢先快照原文与目标实例，避免确认后文本框被清空读不到
  var preClickConfirmSnap = null;
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#uOcrConfirmBtn') : null;
    if (!t) return;
    var rawPre = ($('uResText') && $('uResText').value) || ($('uOcrText') && $('uOcrText').value) || (lastIdleSnap && lastIdleSnap.ocrText) || '';
    preClickConfirmSnap = { raw: rawPre, rc: getActiveRoundContext(), fields: lastIdleSnap ? lastIdleSnap.fields : {}, labDraft: lastIdleSnap ? lastIdleSnap.labDraft : [], examList: lastIdleSnap ? lastIdleSnap.examList : [], basePat: lastIdleSnap ? lastIdleSnap.basePat : {}, ts: Date.now(), scopeInp: isInpScope() };
  }, true);

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#uOcrConfirmBtn') : null;
    if (!t) return;
    if (!isInpScope()) return;
    var pre = (preClickConfirmSnap && Date.now() - preClickConfirmSnap.ts < 500) ? preClickConfirmSnap : null;
    var rcAtClick = (pre && pre.rc) || getActiveRoundContext();
    if (!rcAtClick) {
      var rawAtClick = (pre && pre.raw) || '';
      var pidAtClick = curUi().patientId;
      if (rawAtClick) {
        [900, 2200, 3600].forEach(function (ms) {
          setTimeout(function () { recordIntoAdmOcrPool(pidAtClick, rawAtClick); }, ms);
        });
      }
      return;
    }
    setTimeout(function () {
      if (Date.now() - lastCreatedCtxTs < 600) return; // 已由 applyInpRecordFlow / applyInpExamReportFlow 精确接管
      var snap = (pre && pre.fields && Object.keys(pre.fields).length) ? pre : (lastIdleSnap || { fields: {}, labDraft: [], examList: [], basePat: {} });
      var raw = (pre && pre.raw) || '';
      var basePat = (snap.basePat && Object.keys(snap.basePat).length) ? clone(snap.basePat) : {};
      var ctx = {
        id: Date.now(), _stamp: Date.now(),
        mode: rcAtClick.mode, kind: rcAtClick.kind, isFirst: rcAtClick.isFirst, title: rcAtClick.title, editingDocId: rcAtClick.editingDocId, pid: rcAtClick.pid,
        briefEl: rcAtClick.briefEl, examEl: rcAtClick.examEl, diagEl: rcAtClick.diagEl, medsEl: rcAtClick.medsEl, editorEl: rcAtClick.editorEl,
        baseFields: clone(snap.fields) || {}, baseLabDraft: clone(snap.labDraft) || [], baseExamList: clone(snap.examList) || [], basePat: basePat,
        payloadFields: {}, payloadLabs: {}, payloadExamMap: {}, rawBrief: {}, rawDiag: {}, rawTexts: raw ? [raw] : [], priorBlockText: ''
      };
      runRoundScopedPasses(ctx);
    }, 20);
  }, false);

  // 第一次主治医师查房记录打开时：自动代入「入院记录/首次病程 OCR 素材池」；第一次副主任/主任及其他记录一律不自动代入该池
  function maybePrefillFirstAttFromPool() {
    try {
      var rc = getActiveRoundContext();
      if (!rc || rc.mode !== 'form' || rc.kind !== 'att' || !rc.isFirst) return false;
      if (!rc.pid || !window.__wardInner) return false;
      var pat = window.__wardInner.getPatient(rc.pid);
      var pool = (pat && pat.v526AdmOcrPool) || null;
      if (!pool) return false;
      var stamp = pool.updatedAt || '0';
      if (rc.briefEl.__v526PoolStamp === stamp) return false;
      rc.briefEl.__v526PoolStamp = stamp;
      var briefLines = (pool.brief || []).slice();
      // 若患者库已有主诉而池内未含，补充主诉行
      if (pat && pat.chief && !briefLines.some(function (x) { return x.indexOf('主诉：') === 0; })) briefLines.unshift('主诉：' + String(pat.chief).replace(/[。]+$/, ''));
      if (briefLines.length) {
        var curB = String(rc.briefEl.value || '').trim();
        if (!curB || curB === '入院后经治。') {
          rc.briefEl.value = briefLines.join('\n');
          try { rc.briefEl.dispatchEvent(new Event('input', { bubbles: true })); } catch (eB) {}
        } else {
          mergeBriefField(rc.briefEl, '', briefLines);
        }
      }
      var exItems = (pool.exam || []).slice();
      if (exItems.length) mergeExamField(rc.examEl, exItems.join('；'));
      if (rc.diagEl && Array.isArray(pool.diag) && pool.diag.length) {
        var curD = rc.diagEl.value || '', addD = [];
        pool.diag.forEach(function (d) { if (normTxt(curD).indexOf(normTxt(d)) < 0 && addD.indexOf(d) < 0) addD.push(d); });
        if (addD.length) rc.diagEl.value = (curD.trim() ? curD.replace(/[；;\s]+$/, '') + '；' : '') + addD.join('；');
      }
      return true;
    } catch (eP) { return false; }
  }
  document.addEventListener('click', function (e) {
    try {
      var hit = e.target && e.target.closest ? e.target.closest('#dsPickList [data-rpick], .wr-round-opt[data-rv], #fmWardRoundCard [data-rv]') : null;
      if (hit) [120, 450, 1000].forEach(function (ms) { setTimeout(maybePrefillFirstAttFromPool, ms); });
    } catch (eC) {}
  }, false);
  setInterval(maybePrefillFirstAttFromPool, 700);

  // 包装 v517 检查报告接管器（其在 window 捕获阶段 stopImmediatePropagation，document 监听收不到）
  function wrapV517ConfirmIfNeeded() {
    try {
      var X = window.__v517ExamOcr;
      if (!X || typeof X.handleUocrConfirmClick !== 'function' || X.__v526Wrapped) return false;
      var orig = X.handleUocrConfirmClick;
      var wrapped = function (e, rawText) {
        var inp = isInpScope() || (function () { try { return window.__ocrOriginScopeV386 !== 'em'; } catch (e0) { return true; } })();
        var rc = (inp && typeof getActiveRoundContext === 'function') ? getActiveRoundContext() : null;
        var raw = String(rawText || ($('uOcrText') && $('uOcrText').value) || ($('uResText') && $('uResText').value) || '');
        var fields = {}, labDraft = [], exList = [], basePat = {}, pid = rc ? rc.pid : curUi().patientId;
        INP_IDS.forEach(function (id) { var el = $(id); if (el) fields[id] = el.value; });
        try { labDraft = (window.__inpLabBridgeV391 && window.__inpLabBridgeV391.snapshot) ? window.__inpLabBridgeV391.snapshot() : ((window.__auxHubV391 && window.__auxHubV391.getInpDraft) ? window.__auxHubV391.getInpDraft() : []); } catch (eL) {}
        try { exList = (window.__examSpeedV397 && window.__examSpeedV397.list) ? window.__examSpeedV397.list('inp') : []; } catch (eE) {}
        if (pid && window.__wardInner) {
          var pat0 = window.__wardInner.getPatient(pid);
          if (pat0) PAT_KEYS.forEach(function (k) { basePat[k] = clone(pat0[k]); });
        }
        var r = orig.apply(this, arguments);
        if (inp && raw) {
          if (rc) {
            var ctx = {
              id: Date.now(), _stamp: Date.now(),
              mode: rc.mode, kind: rc.kind, isFirst: rc.isFirst, title: rc.title, editingDocId: rc.editingDocId, pid: rc.pid,
              briefEl: rc.briefEl, examEl: rc.examEl, diagEl: rc.diagEl, medsEl: rc.medsEl, editorEl: rc.editorEl,
              baseFields: clone(fields), baseLabDraft: clone(labDraft) || [], baseExamList: clone(exList) || [], basePat: clone(basePat) || {},
              payloadFields: {}, payloadLabs: {}, payloadExamMap: {}, rawBrief: {}, rawDiag: {}, rawTexts: [raw], priorBlockText: ''
            };
            runRoundScopedPasses(ctx);
          } else {
            [400, 1400, 2700].forEach(function (ms) {
              setTimeout(function () { recordIntoAdmOcrPool(pid, raw); }, ms);
            });
          }
        }
        return r;
      };
      wrapped.__v526IsWrapped = true;
      X.handleUocrConfirmClick = wrapped;
      X.__v526Wrapped = true;
      return true;
    } catch (eW) { return false; }
  }
  wrapV517ConfirmIfNeeded();
  setTimeout(wrapV517ConfirmIfNeeded, 1500);

  window.__v526InpOcrAssoc = {
    liveField: liveField,
    recordIntoAdmOcrPool: recordIntoAdmOcrPool,
    afterExamReportFlow: afterExamReportFlow,
    peSummaryForDoc: peSummaryForDoc,
    examSummaryForDoc: examSummaryForDoc,
    syncDomToPatient: syncDomToPatient,
    afterInpOcrFlow: afterInpOcrFlow,
    refreshOpenFormFields: refreshOpenFormFields,
    beginInpOcrScope: beginInpOcrScope,
    finishExamReportRoundScope: finishExamReportRoundScope,
    getActiveRoundContext: getActiveRoundContext,
    collectFirstAttRecordedText: collectFirstAttRecordedText
  };
})();


;

/* ui_fixes_v527.js — 三级查房（主治/副主任·主任）与普通病程：异常检验与新增用药分析自动代入病历
 * 规则：
 * 1) att / sen / plain 的异常检验结果分析并自动代入病历，联动中心库（参考区间/内科学/医嘱手册/药品手册/医保药品库）与 AI 推理；
 * 2) 新增加的使用药品（住院在用 p.meds / 入院后用药 p.medIn / OCR 医嘱与本次 OCR 文本识别的新药）分析并自动代入病历，联动中心库与 AI 推理；
 * 3) 前面已经分析过并且已经代入病历（已保存在患者病历档案 p.docs 正文）的检验结果与用药，后面不再重复分析；
 *    同一项目出现更晚新报告时间的新异常结果除外。当前表单会话内多次刷新幂等不堆叠、不串到手填行。
 * 联网 AI：仅在已配置 API Key 时后台异步请求补充推理并缓存入患者档案（p.v527AiCache），绝不自动拉起豆包 App 打断书写。
 */
(function () {
  if (window.__uiFixesV527Installed) return;
  window.__uiFixesV527Installed = true;

  var LAB_ANA_PREFIX = '异常检验中心库推理分析';
  var DRUG_ANA_PREFIX = '新增用药分析';
  var LAB_DIR_CONCEPT = [
    { kw: ['钾', 'K'], lo: '低钾血症', hi: '高钾血症' },
    { kw: ['钠', 'Na'], lo: '低钠血症', hi: '高钠血症' },
    { kw: ['钙', 'Ca'], lo: '低钙血症', hi: '高钙血症' },
    { kw: ['氯', 'Cl'], lo: '低氯血症', hi: '高氯血症' },
    { kw: ['镁', 'Mg'], lo: '低镁血症', hi: '高镁血症' },
    { kw: ['磷'], lo: '低磷血症', hi: '高磷血症' },
    { kw: ['白蛋白', 'ALB'], lo: '低蛋白血症', hi: '' },
    { kw: ['血红蛋白', 'Hb', 'HB'], lo: '贫血', hi: '红细胞增多' },
    { kw: ['红细胞计数', 'RBC'], lo: '贫血', hi: '红细胞增多' },
    { kw: ['血小板', 'PLT'], lo: '血小板减少', hi: '血小板增多' },
    { kw: ['白细胞计数', '白细胞', 'WBC'], lo: '白细胞减少', hi: '细菌感染' },
    { kw: ['中性粒细胞', 'NEU', 'N%'], lo: '中性粒细胞减少', hi: '细菌感染' },
    { kw: ['C反应蛋白', '超敏C反应蛋白', 'CRP'], lo: '', hi: '炎症' },
    { kw: ['降钙素原', 'PCT'], lo: '', hi: '脓毒症' },
    { kw: ['肌酐', 'Cr', '尿素氮', 'BUN'], lo: '', hi: '肾功能不全' },
    { kw: ['尿酸', 'UA'], lo: '', hi: '高尿酸血症' },
    { kw: ['葡萄糖', '血糖', 'GLU'], lo: '低血糖', hi: '糖尿病' },
    { kw: ['糖化血红蛋白', 'HbA1c'], lo: '', hi: '糖尿病' },
    { kw: ['丙氨酸氨基转移酶', '谷丙转氨酶', 'ALT', '天冬氨酸氨基转移酶', '谷草转氨酶', 'AST'], lo: '', hi: '肝功能不全' },
    { kw: ['胆红素', 'TBIL', 'DBIL', '直胆', '总胆'], lo: '', hi: '黄疸' },
    { kw: ['碱性磷酸酶', 'ALP', '谷氨酰转肽酶', 'GGT'], lo: '', hi: '胆道梗阻' },
    { kw: ['肌酸激酶', '肌酸磷酸激酶', 'CK', '肌钙蛋白', 'cTnI', 'cTnT', 'BNP', 'NT-proBNP'], lo: '', hi: '心肌损伤' },
    { kw: ['乳酸', 'LAC'], lo: '', hi: '休克' },
    { kw: ['D-二聚体', 'D二聚体', 'D-Dimer'], lo: '', hi: '肺血栓栓塞' },
    { kw: ['淀粉酶', '脂肪酶'], lo: '', hi: '急性胰腺炎' },
    { kw: ['甘油三酯', '总胆固醇', '低密度脂蛋白'], lo: '', hi: '高脂血症' }
  ];
  var SALT_PREFIX_RE = /^(苯磺酸|苯磺酸左旋|盐酸|硫酸|硫酸氢|酒石酸|琥珀酸|马来酸|草酸|磷酸|乳糖酸|枸橼酸|富马酸|门冬氨酸|氢溴酸|甲磺酸|对甲苯磺酸|葡萄糖酸|硝酸|乳酸|醋酸|硬脂酸)+/;
  var FORM_SUFFIX_RE = /(薄膜衣片|肠溶控释片|控释片|缓释片|肠溶片|分散片|咀嚼片|泡腾片|含片|舌下片|口腔崩解片|片剂|片|软胶囊|肠溶胶囊|缓释胶囊|控释胶囊|胶囊剂|胶囊|干混悬剂|混悬剂|颗粒剂|颗粒|滴丸|丸剂|丸|口服液|口服溶液|溶液剂|溶液|糖浆|注射液|注射用|粉针|粉针剂|冻干粉针|喷雾剂|气雾剂|吸入剂|软膏|乳膏|凝胶|贴剂|栓剂|滴眼液|滴耳液)+$/;

  function $(id) { return document.getElementById(id); }
  function S(x) { return String(x == null ? '' : x); }
  function trim(x) { return S(x).replace(/\s+/g, ' ').trim(); }
  function escRe(s) { return S(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  var LAB_ALIASES = [
    { k: 'WBC', re: /^(白细胞|白细胞计数|WBC)$/i },
    { k: 'RBC', re: /^(红细胞|红细胞计数|RBC)$/i },
    { k: 'HB', re: /^(血红蛋白|血色素|Hb|HGB)$/i },
    { k: 'PLT', re: /^(血小板|血小板计数|PLT)$/i },
    { k: 'NEUT', re: /^(中性粒细胞|中性粒细胞百分比|中性粒细胞计数|NEUT|NEU|N%)$/i },
    { k: 'K', re: /^(钾|血钾|血清钾|K|K\+)$/i },
    { k: 'NA', re: /^(钠|血钠|血清钠|Na|NA|Na\+)$/i },
    { k: 'CL', re: /^(氯|血氯|氯离子|Cl|CL)$/i },
    { k: 'CA', re: /^(钙|血钙|钙离子|Ca|CA)$/i },
    { k: 'CR', re: /^(肌酐|血肌酐|Cr|CREA)$/i },
    { k: 'BUN', re: /^(尿素氮|尿素|血尿素氮|BUN|UREA)$/i },
    { k: 'UA', re: /^(尿酸|血尿酸|UA)$/i },
    { k: 'GLU', re: /^(葡萄糖|血糖|空腹血糖|GLU)$/i },
    { k: 'ALB', re: /^(白蛋白|血清白蛋白|ALB)$/i },
    { k: 'ALT', re: /^(丙氨酸氨基转移酶|谷丙转氨酶|ALT)$/i },
    { k: 'AST', re: /^(天冬氨酸氨基转移酶|谷草转氨酶|AST)$/i },
    { k: 'CRP', re: /^(C反应蛋白|超敏C反应蛋白|hsCRP|CRP)$/i },
    { k: 'PCT', re: /^(降钙素原|PCT)$/i },
    { k: 'DD', re: /^(D-二聚体|D二聚体|DD)$/i },
    { k: 'INR', re: /^(INR|国际标准化比值)$/i },
    { k: 'BNP', re: /^(BNP|B型利钠肽|NT-proBNP)$/i }
  ];
  function labKey(name) {
    var s = S(name).replace(/^(血清|血浆|全血|静脉血|动脉血)/, '').replace(/[\s（(）)]+/g, '').trim();
    for (var i = 0; i < LAB_ALIASES.length; i++) {
      if (LAB_ALIASES[i].re.test(s) || LAB_ALIASES[i].re.test(S(name).trim())) return LAB_ALIASES[i].k;
    }
    return s.toUpperCase();
  }

  function drugStem(name) {
    var s = S(name).replace(/[（(][^）)]*[）)]/g, '').replace(/注射用/g, '').replace(/\s+/g, '').trim();
    s = s.replace(SALT_PREFIX_RE, '');
    var prev = '';
    while (s !== prev && s.length >= 2) {
      prev = s;
      s = s.replace(FORM_SUFFIX_RE, '');
    }
    return s || S(name).replace(/\s+/g, '');
  }

  function parseMsLocal(s) {
    if (s == null || s === '') return NaN;
    if (typeof s === 'number' && isFinite(s)) {
      if (s > 1e11) return s;
      if (s > 1e8) return s * 1000;
      return NaN;
    }
    var t = S(s);
    var m = t.match(/(20\d{2})\s*[-\/年.]\s*(\d{1,2})\s*[-\/月.]\s*(\d{1,2})\s*日?(?:\s+(\d{1,2})\s*[:：时]\s*(\d{1,2})?)?/);
    if (m) {
      var d = new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), 0);
      return isNaN(d.getTime()) ? NaN : d.getTime();
    }
    var n = Number(t);
    if (isFinite(n) && n > 1e11) return n;
    return NaN;
  }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtDateTime(ms) {
    if (!ms || isNaN(ms)) return '';
    var d = new Date(ms);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function numOrNull(v) {
    if (v == null || v === '' || v === '-' || v === '—') return null;
    var n = typeof v === 'number' ? v : parseFloat(String(v).replace(/[^\d.\-eE]/g, ''));
    return isFinite(n) ? n : null;
  }

  var FAKE_LAB_RE = /彩超|B超|超声|CT\b|核磁|磁共振|MRI|胸片|X线|摄片|造影|内镜|胃镜|肠镜|血压|心率|脉搏|体温|身高|体重|血氧/i;
  function isFakeLabName(nm) {
    if (!nm || nm.length > 22) return true;
    if (FAKE_LAB_RE.test(nm)) return true;
    return false;
  }

  // 将 makeLabEntry / 草稿 / p.labs 等条目统一成标准异常检验对象（非异常返回 null）
  function normalizeLab(raw, defaultTimeMs, forceAbnFlag) {
    if (!raw) return null;
    var name = trim(raw.name);
    if (!name || isFakeLabName(name)) return null;
    var val = trim(raw.val != null ? raw.val : (raw.value != null ? raw.value : ''));
    var arrow = S(raw.arrow || raw.flag || '');
    var vm = val.match(/([↑↓])/);
    if (vm) { arrow = vm[1]; val = trim(val.replace(/[↑↓]/g, '')); }
    if (!val && raw.val != null) val = S(raw.val);
    if (!val) return null;
    if (/^[<≤>≥]?\s*0$/.test(val) && !arrow && !raw.cls) { /* 0 可能正常也可能异常，交由参考区间判断 */ }
    if (arrow.indexOf('↑') >= 0) arrow = '↑';
    else if (arrow.indexOf('↓') >= 0) arrow = '↓';
    else arrow = '';
    var lo = numOrNull(raw.low != null ? raw.low : raw.lo);
    var hi = numOrNull(raw.high != null ? raw.high : raw.hi);
    var refTxt = trim(raw.refTxt || raw.ref || raw.refRange || '');
    if (/\d{4}\s*[-年.]\s*\d{1,2}/.test(refTxt)) { refTxt = ''; lo = null; hi = null; }
    if ((lo == null && hi == null) && refTxt) {
      var rm = refTxt.match(/(\d+(?:\.\d+)?)\s*[-~～—]\s*(\d+(?:\.\d+)?)/);
      if (rm) { lo = parseFloat(rm[1]); hi = parseFloat(rm[2]); }
    }
    var numV = numOrNull(val);
    var cls = S(raw.cls || '');
    if (cls !== 'high' && cls !== 'low') {
      if (arrow === '↑') cls = 'high';
      else if (arrow === '↓') cls = 'low';
      else if (numV != null && hi != null && numV > hi) cls = 'high';
      else if (numV != null && lo != null && numV < lo) cls = 'low';
      else cls = '';
    }
    if (!forceAbnFlag && cls !== 'high' && cls !== 'low' && !arrow) return null;
    if (!arrow) arrow = cls === 'low' ? '↓' : '↑';
    var timeStr = S(raw.time || raw.timeStr || raw.tstr || raw.reportTime || '');
    var ms = parseMsLocal(timeStr || raw.ts || raw.date || '');
    var hasMs = !isNaN(ms);
    if (!hasMs && defaultTimeMs && !isNaN(defaultTimeMs)) ms = defaultTimeMs;
    var dispTime = hasMs ? fmtDateTime(ms) : (fmtDateTime(defaultTimeMs) || trim(timeStr) || '本次');
    if (lo == null && hi == null && refTxt) {
      var rm2 = refTxt.match(/(\d+(?:\.\d+)?)\s*[-~～—]\s*(\d+(?:\.\d+)?)/);
      if (rm2) { lo = parseFloat(rm2[1]); hi = parseFloat(rm2[2]); }
    }
    return {
      name: name, value: val, unit: S(raw.unit || '').trim(), low: lo, high: hi, refTxt: refTxt,
      cls: cls === 'low' ? 'low' : 'high', arrow: arrow,
      ms: ms, hasMs: hasMs, dispTime: dispTime, raw: raw
    };
  }

  function labTimeLabel(lit, recMs) {
    var t = lit.hasMs ? lit.dispTime : (lit.raw && S(lit.raw.time || lit.tstr || '').trim()) || fmtDateTime(recMs) || '本次';
    return S(t).replace(/[，,]/g, '-');
  }

  // 解析既往已存病历（p.docs）正文中的已分析检验与已分析用药（排除当前正在编辑的文档）
  // 待入账暂存：仅当对应名称/数值真正出现在新归档的 p.docs 正文里才转入持久账本（未保存的病历分析绝不去重）
  var pendingByPid = {};
  var lastReconTs = 0;
  function recordPending(pid, labs, drugLines) {
    if (!pid) return;
    var arr = pendingByPid[pid] || (pendingByPid[pid] = { labs: {}, drugs: {} });
    (labs || []).forEach(function (it) {
      arr.labs[labKey(it.name)] = { name: it.name, value: it.value, ms: it.ms, hasMs: it.hasMs, valHead: it.value };
    });
    (drugLines || []).forEach(function (ln) {
      var m = S(ln).match(/【新增用药：([^】]+)】/);
      if (m) {
        var st = drugStem(m[1]);
        arr.drugs[st] = { name: m[1], stem: st };
      }
    });
  }

  function reconcileLedger(force) {
    var now = Date.now();
    if (!force && now - lastReconTs < 2200) return false;
    lastReconTs = now;
    try {
      var W = window.__wardInner;
      if (!W || !W.getUi || !W.getPatient || !W.updatePatient) return false;
      var u = W.getUi();
      var pid = (u && u.patientId) || '';
      if (!pid) return false;
      var pend = pendingByPid[pid];
      if (!pend) return false;
      var p = W.getPatient(pid);
      if (!p || !p.docs || !p.docs.length) return false;
      var fresh = W.getPatient(pid);
      var ledger = fresh.v527AnalyzedLedger || { labs: [], drugs: {}, seen: {} };
      ledger.labs = ledger.labs || []; ledger.drugs = ledger.drugs || {}; ledger.seen = ledger.seen || {};
      var seenCount = 0; for (var sk in ledger.seen) if (ledger.seen.hasOwnProperty(sk)) seenCount++;
      if (seenCount > 200) ledger.seen = {};
      var changed = false;
      for (var i = 0; i < p.docs.length; i++) {
        var d = p.docs[i];
        if (!d || !d.body || d.body.length < 20) continue;
        var dk = S(d.id || ('idx' + i)) + '_' + d.body.length;
        if (ledger.seen[dk]) continue;
        var body = S(d.body);
        var hitInThis = false;
        for (var lstem in pend.drugs) {
          if (!pend.drugs.hasOwnProperty(lstem)) continue;
          var pd = pend.drugs[lstem];
          if (body.indexOf(pd.name) >= 0 || (lstem.length >= 3 && body.indexOf(lstem) >= 0)) {
            ledger.drugs[lstem] = true;
            delete pend.drugs[lstem];
            hitInThis = true; changed = true;
          }
        }
        for (var lk in pend.labs) {
          if (!pend.labs.hasOwnProperty(lk)) continue;
          var pl = pend.labs[lk];
          if (pl.value && body.indexOf(pl.value) >= 0 && (body.indexOf(pl.name) >= 0 || body.indexOf(lk) >= 0)) {
            ledger.labs.push({ key: labKey(pl.name), name: pl.name, valHead: pl.value, ms: pl.ms, hasMs: pl.hasMs });
            if (ledger.labs.length > 300) ledger.labs = ledger.labs.slice(-300);
            delete pend.labs[lk];
            hitInThis = true; changed = true;
          }
        }
        if (hitInThis) ledger.seen[dk] = 1;
      }
      if (changed) {
        fresh.v527AnalyzedLedger = ledger;
        W.updatePatient(fresh);
        return true;
      }
    } catch (e) {}
    return false;
  }

  function getPriorAnalyzed(p, excludeDocId) {
    var entries = [], drugStems = {}, drugNames = {}, bodies = [];
    var docs = (p && p.docs) || [];
    var W = window.__wardInner || null;
    var u = W && W.getUi ? W.getUi() : null;
    var curEdit = excludeDocId || (u && u.docTypeId === 'daily' ? u.editingDocId : '') || '';
    for (var i = 0; i < docs.length; i++) {
      var d = docs[i]; if (!d || !d.body) continue;
      if (curEdit && d.id && S(d.id) === S(curEdit)) continue;
      var body = S(d.body);
      bodies.push(body);
      var lines = body.split(/\r?\n/);
      for (var li = 0; li < lines.length; li++) {
        var ln = lines[li].trim();
        var isAnaLine = ln.indexOf(LAB_ANA_PREFIX) === 0;
        if (isAnaLine || ln.indexOf('【') >= 0) {
          var bre = /【([^】]+)】/g, bm;
          while ((bm = bre.exec(ln)) !== null) {
            var inner = bm[1];
            var sp = inner.indexOf(' ');
            var namePart = sp > 0 ? trim(inner.slice(0, sp)) : trim(inner);
            if (namePart.indexOf('新异常体征') === 0) continue;
            var rest = sp > 0 ? inner.slice(sp + 1) : '';
            var tm = rest.match(/（([^，,）]+)[，,]\s*([↑↓])）/);
            var valMatch = rest.match(/^([0-9.<>≥≤\-]+)/);
            if (namePart && (tm || isAnaLine)) {
              var ms = tm ? parseMsLocal(tm[1]) : NaN;
              entries.push({ key: labKey(namePart), name: namePart, valHead: valMatch ? valMatch[1] : '', ms: ms, hasMs: !isNaN(ms) });
            }
          }
        }
        if (ln.indexOf(DRUG_ANA_PREFIX) === 0) {
          var re1 = /【新增用药：([^】]+)】/g, m1;
          while ((m1 = re1.exec(ln)) !== null) {
            drugStems[drugStem(m1[1])] = true;
            drugNames[S(m1[1]).replace(/\s+/g, '')] = true;
          }
          var m2 = ln.match(/^新增用药分析\s*[：:]\s*([^（(\s，,：:；;]+)/);
          if (m2 && m2[1] && m2[1].indexOf('【') !== 0) {
            drugStems[drugStem(m2[1])] = true;
            drugNames[S(m2[1]).replace(/\s+/g, '')] = true;
          }
        }
        // 任意正文中的【新增用药：xxx】标签同样视为已代入
        var reAny = /【新增用药：([^】]+)】/g, ma;
        while ((ma = reAny.exec(ln)) !== null) {
          drugStems[drugStem(ma[1])] = true;
          drugNames[S(ma[1]).replace(/\s+/g, '')] = true;
        }
      }
    }
    // 合并持久账本（兼容医生采用AI正文保存后标签被改写的情况：账本仅收录药名/检验值确证出现在已存病历正文中的项目）
    var led = (p && p.v527AnalyzedLedger) || null;
    if (led) {
      (led.labs || []).forEach(function (e) {
        if (e && e.key) entries.push({ key: e.key, name: e.name || '', valHead: e.valHead || '', ms: e.ms, hasMs: !!e.hasMs });
      });
      if (led.drugs) {
        for (var dk in led.drugs) if (led.drugs.hasOwnProperty(dk) && led.drugs[dk]) drugStems[dk] = true;
      }
    }
    return { entries: entries, drugStems: drugStems, drugNames: drugNames, bodies: bodies };
  }

  function normValStr(v) {
    var s = S(v).replace(/[^0-9.]/g, '');
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s;
  }

  function isLabAnalyzed(lit, prior) {
    if (!lit || !prior) return false;
    var key = labKey(lit.name);
    for (var i = 0; i < prior.entries.length; i++) {
      var e = prior.entries[i];
      if (e.key !== key && labKey(e.name || '') !== key) {
        // key 包含匹配（如 白细胞 与 白细胞计数）
        if (!e.key || (e.key.length < 2 || key.indexOf(e.key) < 0 && e.key.indexOf(key) < 0)) continue;
      }
      if (lit.hasMs && e.hasMs) {
        if (lit.ms <= e.ms) return true; // 同一报告时间或更早且已分析代入过 → 不再分析
      } else {
        if (normValStr(lit.value) === normValStr(e.valHead) || !lit.value) return true;
      }
    }
    // 兼容医生保存的 AI 改写正文（无【】括号但保留了异常分析语境与项目数值）
    var nameS = S(lit.name).trim();
    var valClean = S(lit.value).replace(/[^0-9.]/g, '');
    if (nameS && valClean.length >= 1) {
      for (var b = 0; b < prior.bodies.length; b++) {
        var body = prior.bodies[b];
        if (body.indexOf('异常检验') < 0 && body.indexOf('临床意义') < 0) continue;
        var pos = body.indexOf(nameS), guard = 0;
        while (pos >= 0 && guard < 6) {
          guard++;
          var win = body.slice(pos, pos + 60);
          if (win.indexOf(lit.value) >= 0 || win.indexOf(valClean) >= 0) return true;
          pos = body.indexOf(nameS, pos + nameS.length);
        }
      }
    }
    return false;
  }

  function isDrugAnalyzed(dItem, prior) {
    if (!dItem || !prior) return false;
    var st = drugStem(dItem.name);
    var nm = S(dItem.name).replace(/\s+/g, '');
    if (prior.drugStems[st] || prior.drugNames[nm]) return true;
    if (st && st.length >= 3) {
      for (var k in prior.drugStems) {
        if (!prior.drugStems.hasOwnProperty(k)) continue;
        if ((k.length >= 3 && (st.indexOf(k) === 0 || k.indexOf(st) === 0))) return true;
      }
    }
    return false;
  }

  function conceptForAbn(name, dir) {
    var up = S(name).toUpperCase();
    for (var i = 0; i < LAB_DIR_CONCEPT.length; i++) {
      var r = LAB_DIR_CONCEPT[i], kw = r.kw || [];
      for (var j = 0; j < kw.length; j++) {
        if (kw[j] && up.indexOf(S(kw[j]).toUpperCase()) >= 0) return (dir === 'high' ? r.hi : r.lo) || '';
      }
    }
    return '';
  }

  function findIm8Exact(q) {
    if (!q) return null;
    try {
      if (window.__offReason && window.__offReason.im8List) {
        var all = window.__offReason.im8List() || [];
        for (var i = 0; i < all.length; i++) {
          var it = all[i];
          if (it && it.n && (it.n === q || (it.n.indexOf(q) >= 0 && Math.abs(it.n.length - q.length) <= 3))) return it;
        }
      }
      if (window.__offReason && window.__offReason.findIm8) return window.__offReason.findIm8(q) || null;
    } catch (e) {}
    return null;
  }

  function mainDiagOf(p, f) {
    var d = trim((f && f.diagnosis) || '').split(/[；;\n]/)[0].replace(/^[\d.、\s]+/, '');
    if (d && d.length >= 2) return d;
    var list = (p && (p.diagnoses || p.dxList)) || [];
    if (Object.prototype.toString.call(list) === '[object Array]' && list.length) {
      for (var i = 0; i < list.length; i++) {
        var n = S(list[i] && (list[i].name || list[i].text || list[i])).trim();
        if (n) return n;
      }
    }
    var dx = trim((p && (p.diagnosis || p.diag || p.inquiry && p.inquiry.diag)) || '');
    return dx.split(/[；;\n]/)[0];
  }

  function abnRefText(it) {
    if (it.low != null && it.high != null && isFinite(it.low) && isFinite(it.high)) {
      if (it.low === 0 && it.high === 0) return '';
      return '参考' + it.low + '-' + it.high + (it.unit || '');
    }
    if (it.refTxt) {
      var r = it.refTxt.replace(/^参考(?:区间|值)?[：:]?\s*/, '');
      if (r) return '参考' + r;
    }
    return '';
  }

  // 中心库离线推理一次，供本批异常检验共用
  function offReasonSummary(p, f, labs) {
    var out = { syn: '', labKb: {} };
    try {
      if (window.__offReason && window.__offReason.compute) {
        var r = window.__offReason.compute({
          chief: S(p && p.chief), present: S(p && (p.present || p.presentIllness)),
          past: S(p && (p.past || p.pastHistory)), pos: S(p && (p.pos || p.positive)),
          neg: S(p && (p.neg || p.negative)), aux: S(p && p.auxExam),
          diag: mainDiagOf(p, f),
          labs: (labs || []).slice(0, 8).map(function (x) { return { name: x.name, value: x.value, unit: x.unit }; })
        });
        var synArr = r && (r.syndromes || r.syndromeList) || [];
        var names = [];
        for (var i = 0; i < synArr.length && names.length < 2; i++) {
          var sn = S(synArr[i] && (synArr[i].name || synArr[i].label || synArr[i])).trim();
          if (sn) names.push(sn);
        }
        if (names.length) out.syn = names.join('、');
      }
    } catch (e) {}
    return out;
  }

  function getAiCache(p) {
    return (p && p.v527AiCache && typeof p.v527AiCache === 'object') ? p.v527AiCache : {};
  }

  function labSig(it) { return 'L:' + labKey(it.name) + '|' + it.value + '|' + (it.unit || ''); }
  function drugSig(d) { return 'D:' + drugStem(d.name) + '|' + (d.dose || ''); }

  function buildLabAnalysisSegments(labs, p, f, prior) {
    var cache = getAiCache(p);
    var off = offReasonSummary(p, f, labs);
    var mDiag = mainDiagOf(p, f);
    var posText = S((f && f.brief) || '') + ' ' + S(p && p.chief) + ' ' + S(p && (p.pos || p.positive)) + ' ' + S(p && (p.present || p.presentIllness));
    var out = [], used = [];
    for (var i = 0; i < labs.length && out.length < 8; i++) {
      var it = labs[i];
      var dupSig = it.name + '|' + it.value + '|' + it.dispTime;
      if (used.indexOf(dupSig) >= 0) continue;
      used.push(dupSig);
      var tLab = labTimeLabel(it, (it.ms && it.hasMs) ? it.ms : (Date.now()));
      var head = it.name + ' ' + it.value + (it.unit || '') + '（' + tLab + '，' + it.arrow + '）';
      var parts = [];
      var refS = abnRefText(it);
      parts.push((refS ? refS + '，' : '') + '实测' + (it.cls === 'low' ? '低于参考区间（降低）' : '高于参考区间（升高）'));
      var concept = conceptForAbn(it.name, it.cls);
      var im8 = findIm8Exact(concept || it.name);
      if (concept) parts.push('提示' + concept + '可能');
      if (im8) {
        var kwArr = im8.kw || im8.keywords || [];
        var inter = [], topK = [];
        for (var k = 0; k < kwArr.length; k++) {
          var w = S(kwArr[k]).trim(); if (!w || w.length < 2) continue;
          if (posText.indexOf(w) >= 0 && inter.indexOf(w) < 0) inter.push(w);
          if (topK.indexOf(w) < 0) topK.push(w);
        }
        if (inter.length) parts.push('与本例「' + inter.slice(0, 2).join('、') + '」表现相印证');
        else if (topK.length && !concept) parts.push('关联内科学「' + im8.n + '」相关表现（如' + topK.slice(0, 2).join('、') + '），需结合查因');
        else parts.push('关联内科学「' + im8.n + '」相关病理生理改变');
      } else if (!concept) {
        parts.push('属超参考区间异常指标，需结合病因与复查动态评估');
      }
      var ai = cache[labSig(it)];
      if (ai) parts.push('AI推理：' + S(ai).replace(/[【】]/g, '').slice(0, 60));
      out.push('【' + head + '】' + parts.join('，'));
    }
    var tailStr = '';
    if (out.length) {
      var tail = [];
      if (mDiag) tail.push('主诊断「' + mDiag + '」');
      if (off.syn) tail.push('中心库AI综合征推理倾向「' + off.syn + '」');
      if (tail.length) tailStr = tail.join('，') + '综合评估病情变化与治疗方案并动态复查';
    }
    return { segs: out, tail: tailStr };
  }

  // ---------------- 药品中心库与推理 ----------------
  var drugDictCache = null;
  function isCleanDrugEntryName(n) {
    if (!n || n.length < 2 || n.length > 22) return false;
    if (/原则|处理|婴儿痉挛|综合征|指南/.test(n)) return false;
    if (/[一-龥][A-Za-z][一-龥]/.test(n) || /\d$/.test(n)) return false;
    var open = (n.match(/[（(]/g) || []).length, close = (n.match(/[）)]/g) || []).length;
    if (open !== close) return false;
    return true;
  }
  function getDrugDict() {
    if (drugDictCache) return drugDictCache;
    var arr = [];
    try {
      var drm = (window.EXT_KB_DATA && window.EXT_KB_DATA.drm) || [];
      for (var i = 0; i < drm.length; i++) {
        var it = drm[i];
        if (it && isCleanDrugEntryName(it.n)) arr.push({ name: S(it.n).trim(), stem: drugStem(it.n), entry: it });
      }
      arr.sort(function (a, b) { return b.name.length - a.name.length; });
    } catch (e) {}
    drugDictCache = arr;
    return arr;
  }

  function findDrmEntry(stem) {
    var arr = getDrugDict(), best = null;
    for (var i = 0; i < arr.length; i++) {
      var it = arr[i];
      var nn = it.stem || drugStem(it.name);
      var kwHit = false, kws = it.entry.kw || [];
      for (var k = 0; k < kws.length; k++) if (drugStem(kws[k]) === stem) kwHit = true;
      if (it.name === stem || nn === stem || kwHit) return it.entry;
      if (!best && stem && stem.length >= 2 && (nn.indexOf(stem) >= 0 || it.name.indexOf(stem) >= 0)) best = it.entry;
    }
    return best;
  }

  function drmSecText(entry, kw) {
    if (!entry || !entry.secs) return '';
    for (var i = 0; i < entry.secs.length; i++) {
      var s = entry.secs[i];
      if (s && S(s[0]).indexOf(kw) >= 0) return S(s[1] || '');
    }
    return '';
  }

  function cleanClause(txt, maxLen) {
    var s = S(txt).replace(/\s+/g, '').replace(/^[①②③④⑤\d.、\s]+/, '');
    if (!s) return '';
    s = s.split(/[。；;]/)[0] || s;
    if (s.length > maxLen) s = s.slice(0, maxLen).replace(/[^，。、；]{1,12}$/, '') || s.slice(0, maxLen);
    return s;
  }

  function icurClassAdrShort(stem) {
    try {
      var icur = (window.EXT_KB_DATA && window.EXT_KB_DATA.icur) || [], entry = null;
      for (var i = 0; i < icur.length; i++) if (icur[i] && icur[i].n === '抗生素的不良反应') { entry = icur[i]; break; }
      if (!entry) return '';
      var txt = (entry.secs || []).map(function (s) { return s[1] || ''; }).join('。');
      var cat = '';
      if (/阿莫西林|氨苄西林|青霉素|哌拉西林|阿洛西林|美洛西林/.test(stem)) cat = '青霉素类';
      else if (/头孢/.test(stem)) cat = '头孢|头孢菌素';
      else if (/沙星/.test(stem)) cat = '喹诺酮';
      else if (/庆大霉素|阿米卡星|妥布霉素/.test(stem)) cat = '氨基糖苷';
      if (!cat) return '';
      var m = txt.match(new RegExp('([^。；]*(?:' + cat + ')[^。]{4,70})'));
      return m ? cleanClause(m[1], 46) : '';
    } catch (e) { return ''; }
  }

  function allergyWarn(stem, fullName, allergy) {
    var al = S(allergy).trim();
    if (!al || /^(否认|无|未见|否认药物)/.test(al)) return '';
    var rules = [
      { drug: /青霉素|阿莫西林|氨苄西林|哌拉西林|美洛西林|阿洛西林|苯唑西林/, al: /青霉素/ },
      { drug: /头孢/, al: /头孢/ },
      { drug: /磺胺|甲氧苄啶|新诺明/, al: /磺胺/ },
      { drug: /沙星/, al: /喹诺酮|沙星/ },
      { drug: /阿司匹林/, al: /阿司匹林|水杨酸/ }
    ];
    for (var i = 0; i < rules.length; i++) {
      if (rules[i].drug.test(stem) && rules[i].al.test(al)) {
        return '【过敏安全警示】患者过敏史记录「' + cleanClause(al, 24) + '」，本药属相关过敏风险类别，严禁盲目使用，须立即复核过敏史/皮试或更换替代药';
      }
    }
    if (stem && stem.length >= 2 && al.replace(/\s+/g, '').indexOf(stem) >= 0) {
      return '【过敏安全警示】过敏史含本品相关药名「' + cleanClause(al, 24) + '」，禁用并核对替代方案';
    }
    if (/头孢/.test(stem) && /青霉素/.test(al)) {
      return '【过敏交叉风险提示】患者有青霉素过敏史，使用头孢类需谨慎评估交叉过敏风险，必要时皮试并密切观察';
    }
    return '';
  }

  function ordMatchForDrug(stem, mainDiag) {
    try {
      var ord = (window.EXT_KB_DATA && window.EXT_KB_DATA.ord) || [];
      if (!mainDiag || !ord.length) return '';
      var hit = null;
      for (var i = 0; i < ord.length; i++) {
        var e = ord[i]; if (!e || !e.n) continue;
        if (e.n === mainDiag) { hit = e; break; }
        if (!hit && mainDiag.length >= 3 && (e.n.indexOf(mainDiag) >= 0 || mainDiag.indexOf(e.n) >= 0)) hit = e;
      }
      if (!hit) return '';
      var txt = (hit.secs || []).map(function (s) { return (s[0] || '') + ':' + (s[1] || ''); }).join(' ');
      if (txt.indexOf(stem) >= 0 && stem.length >= 2) return '《常见病临床医嘱手册》「' + hit.n + '」医嘱方案中收录本品，与主诊断治疗原则相符';
    } catch (e) {}
    return '';
  }

  // 常见药物类别药理/适应证/不良反应监测补充库（弥补 90 条 drm 手册未覆盖的常用药品）
  var DRUG_CLASS_RULES = [
    { re: /阿司匹林/, ph: '抗血小板药（不可逆抑制COX-1减少血栓素A2生成）', ind: '抗血小板聚集，预防缺血性脑卒中/心肌梗死及支架血栓', adr: '胃肠道刺激、消化性溃疡出血、出血倾向、偶见阿司匹林哮喘', mon: '监测黑便/瘀斑等出血征象、血常规及凝血指标' },
    { re: /氯吡格雷|替格瑞洛|普拉格雷/, ph: 'P2Y12受体拮抗剂类抗血小板药', ind: '抑制血小板聚集，用于急性冠脉综合征或缺血性脑血管病抗栓', adr: '出血、瘀斑、胃肠不适（替格瑞洛可致呼吸困难）', mon: '监测出血征象与血常规，关注手术停药间隔' },
    { re: /阿托伐他汀|瑞舒伐他汀|辛伐他汀|氟伐他汀|匹伐他汀|洛伐他汀|他汀/, ph: 'HMG-CoA还原酶抑制剂（他汀类调脂药）', ind: '降低LDL-C、稳定动脉粥样硬化斑块', adr: '转氨酶升高、肌痛或肌病、偶见横纹肌溶解', mon: '用药前后监测ALT/AST与肌酸激酶（CK），避免大量西柚汁及CYP3A4强抑制剂相互作用' },
    { re: /头孢/, ph: 'β-内酰胺类头孢菌素类抗菌药（抑制细胞壁合成）', ind: '敏感菌所致的呼吸道、泌尿系、胆道或血流感染', adr: '皮疹/过敏反应、胃肠不适；部分品种（如头孢哌酮）可致维生素K相关凝血异常或双硫仑反应', mon: '用前核对青霉素/头孢过敏史，用药期间及停药后数日禁酒，监测肝肾功能' },
    { re: /阿莫西林|氨苄西林|哌拉西林|美洛西林|阿洛西林|青霉素/, ph: '青霉素类β-内酰胺抗菌药', ind: '敏感革兰阳性球菌及部分革兰阴性菌感染', adr: '荨麻疹、过敏性休克、胃肠道反应', mon: '用前必须核对青霉素过敏史并按规范皮试，观察用药后过敏反应' },
    { re: /沙星/, ph: '氟喹诺酮类抗菌药', ind: '敏感菌引起的呼吸、泌尿、肠道等感染', adr: '胃肠反应、肌腱炎/肌腱断裂、QT间期延长、血糖波动、中枢神经系统反应', mon: '避免与含铝镁钙铁制剂同时口服，老年及肾功能不全者调整剂量，监测心电图QT' },
    { re: /阿奇霉素|克拉霉素|红霉素|罗红霉素/, ph: '大环内酯类抗菌药', ind: '支原体/衣原体/军团菌及敏感革兰阳性菌感染', adr: '胃肠道反应、QT间期延长、肝功能异常', mon: '监测肝功能与心电图QT，注意与他汀类等药物相互作用' },
    { re: /左氧氟沙星|莫西沙星/, ph: '呼吸喹诺酮类抗菌药', ind: '社区获得性呼吸道感染等', adr: '胃肠不适、光敏、QT延长', mon: '监测QT与血糖，注意药物相互作用' },
    { re: /甲硝唑|替硝唑|奥硝唑/, ph: '硝基咪唑类抗菌药（抗厌氧菌/滴虫）', ind: '厌氧菌感染或混合感染联合用药', adr: '金属味、胃肠不适、周围神经炎（长疗程）', mon: '用药期间及停药后禁酒（双硫仑样反应），注意神经系统症状' },
    { re: /硝苯地平|非洛地平|氨氯地平|左氨氯地平|拉西地平|尼卡地平/, ph: '二氢吡啶类钙通道阻滞剂（CCB）', ind: '扩张外周血管降压、改善冠脉供血抗心绞痛', adr: '面部潮红、踝部水肿、头痛、心悸、牙龈增生', mon: '监测血压与心率，优先使用长效制剂平稳降压' },
    { re: /地尔硫卓|维拉帕米/, ph: '非二氢吡啶类钙通道阻滞剂', ind: '降压、控制心室率或抗心绞痛', adr: '心动过缓、房室传导阻滞、便秘、负性肌力', mon: '监测心率、血压与心电图，心衰失代偿者慎用' },
    { re: /缬沙坦|氯沙坦|厄贝沙坦|替米沙坦|奥美沙坦|坎地沙坦/, ph: '血管紧张素Ⅱ受体拮抗剂（ARB）', ind: '降压、心肾靶器官保护、减少蛋白尿', adr: '血钾升高、血肌酐升高、低血压、偶见血管性水肿', mon: '监测血钾与血肌酐，妊娠或双侧肾动脉狭窄禁用' },
    { re: /依那普利|贝那普利|培哚普利|福辛普利|雷米普利/, ph: '血管紧张素转换酶抑制剂（ACEI）', ind: '降压、改善心室重构、减少蛋白尿', adr: '干咳、高钾血症、肌酐升高、血管神经性水肿', mon: '监测血钾与肾功能，出现喉头水肿立即停药急救' },
    { re: /美托洛尔|比索洛尔|普萘洛尔|阿替洛尔|拉贝洛尔|卡维地洛/, ph: 'β肾上腺素受体阻滞剂', ind: '减慢心率降低心肌耗氧、抗心绞痛/抗心律失常、降压', adr: '心动过缓、房室传导阻滞、乏力、诱发支气管痉挛、掩盖低血糖症状', mon: '监测心率与血压（心率<55次/分或严重传导阻滞慎用），哮喘史者慎选非选择性品种' },
    { re: /奥美拉唑|艾司奥美拉唑|雷贝拉唑|泮托拉唑|兰索拉唑/, ph: '质子泵抑制剂（PPI）', ind: '抑制胃酸分泌，用于消化性溃疡、胃食管反流、应激性黏膜损伤防治', adr: '头痛、胃肠不适，长期使用可致低镁血症、维生素B12吸收下降及肠道菌群紊乱', mon: '评估抑酸疗程与指征，长期使用者关注镁及营养指标' },
    { re: /低分子肝素|依诺肝素|那屈肝素|达肝素|肝素钠/, ph: '肝素类抗凝药', ind: '防治深静脉血栓、肺栓塞、急性冠脉综合征抗凝', adr: '出血、注射部位瘀斑、肝素诱导性血小板减少症（HIT）', mon: '监测血小板计数与出血征象，严重肾功能不全者调整剂量' },
    { re: /华法林/, ph: '香豆素类口服抗凝药（维生素K拮抗剂）', ind: '房颤/瓣膜病/血栓性疾病抗凝', adr: '出血、皮肤坏死', mon: '规律监测INR并注意药物/食物（绿叶菜）相互作用' },
    { re: /利伐沙班|阿哌沙班|艾多沙班|达比加群/, ph: '直接口服抗凝药（DOAC）', ind: '非瓣膜性房颤卒中预防、静脉血栓防治', adr: '出血', mon: '监测出血征象与肾功能，按适应证核对剂量' },
    { re: /呋塞米|托拉塞米|布美他尼/, ph: '袢利尿剂', ind: '排钠利尿减轻水肿/心衰容量负荷', adr: '低钾血症、低钠血症、脱水、低血压、大剂量快速静注可致耳毒性', mon: '监测电解质、24小时出入量与肾功能，缓慢静注' },
    { re: /氢氯噻嗪|吲达帕胺/, ph: '噻嗪类/噻嗪样利尿剂', ind: '降压及轻中度水肿治疗', adr: '低钾血症、高尿酸血症、血糖血脂轻度升高', mon: '监测血钾、血尿酸与血糖' },
    { re: /螺内酯|依普利酮/, ph: '醛固酮受体拮抗剂（保钾利尿剂）', ind: '心衰改善预后、保钾利尿、醛固酮增多症', adr: '高钾血症、肾功能恶化、男性乳腺发育', mon: '监测血钾与血肌酐，与ACEI/ARB联用时严密复查电解质' },
    { re: /硝酸甘油|硝酸异山梨酯|单硝酸异山梨酯/, ph: '硝酸酯类血管扩张药', ind: '扩张静脉及冠脉，缓解心绞痛、降低心脏前负荷', adr: '头痛、面部潮红、体位性低血压、反射性心动过速、连续使用易耐受', mon: '含服或静滴时监测血压，严禁与PDE5抑制剂（西地那非等）同用' },
    { re: /地塞米松|甲泼尼龙|泼尼松|氢化可的松|布地奈德/, ph: '糖皮质激素', ind: '抗炎、抗过敏、免疫抑制、抗休克或减轻脑/气道水肿', adr: '血糖升高、消化道溃疡出血、水钠潴留、低钾、诱发或掩盖感染', mon: '监测血糖、血压、电解质及感染征象，长期用药不可骤停' },
    { re: /二甲双胍/, ph: '双胍类口服降糖药', ind: '改善胰岛素抵抗、降低血糖', adr: '恶心腹泻等胃肠反应，罕见乳酸性酸中毒', mon: '监测血糖与肾功能，严重肾功能不全或造影前后按规范暂停' },
    { re: /胰岛素|门冬胰岛素|甘精胰岛素|赖脯胰岛素/, ph: '胰岛素制剂', ind: '外源性补充胰岛素控制高血糖', adr: '低血糖、注射部位脂肪萎缩或红肿', mon: '规律监测血糖，严格核对剂型（速效/长效不可混用剂量）与注射剂量' },
    { re: /氨溴索|乙酰半胱氨酸|羧甲司坦|溴己新/, ph: '祛痰/黏液溶解药', ind: '降低痰液黏稠度促进排痰', adr: '轻度胃肠道不适、皮疹', mon: '配合补液与气道廓清，注意本品不能替代抗感染治疗' }
  ];
  function matchDrugClassRule(stem, fullName) {
    var s = S(stem) + ' ' + S(fullName);
    for (var i = 0; i < DRUG_CLASS_RULES.length; i++) {
      if (DRUG_CLASS_RULES[i].re.test(s)) return DRUG_CLASS_RULES[i];
    }
    return null;
  }

  var ordIndCache = {};
  function ordIndicationsForDrug(stem, mainDiag) {
    try {
      if (ordIndCache[stem]) {
        var c = ordIndCache[stem];
        var idx = mainDiag ? c.list.indexOf(mainDiag) : -1;
        if (idx > 0) { c = { list: [c.list[idx]].concat(c.list.slice(0, idx), c.list.slice(idx + 1)), exactDiag: mainDiag }; }
        return c;
      }
      var ord = (window.EXT_KB_DATA && window.EXT_KB_DATA.ord) || [];
      var list = [], exactDiag = '';
      for (var i = 0; i < ord.length; i++) {
        var e = ord[i]; if (!e || !e.n || !e.secs) continue;
        var t = '';
        for (var j = 0; j < e.secs.length; j++) {
          if (/长期医嘱|医嘱说明/.test(S(e.secs[j][0]))) t += ' ' + S(e.secs[j][1]);
        }
        if (stem && stem.length >= 2 && t.indexOf(stem) >= 0) {
          list.push(e.n);
          if (mainDiag && (e.n === mainDiag || mainDiag.indexOf(e.n) >= 0 || e.n.indexOf(mainDiag) >= 0)) exactDiag = e.n;
        }
      }
      list = list.slice(0, 6);
      var res = { list: list, exactDiag: exactDiag };
      ordIndCache[stem] = res;
      var idx2 = exactDiag ? list.indexOf(exactDiag) : -1;
      if (idx2 > 0) list = [list[idx2]].concat(list.slice(0, idx2), list.slice(idx2 + 1));
      return { list: list, exactDiag: exactDiag };
    } catch (e) { return { list: [], exactDiag: '' }; }
  }

  function getMedInsuranceInfo(stem) {
    try {
      if (!window.__centerKb || !window.__centerKb.searchHub || !stem || stem.length < 2) return null;
      var r = window.__centerKb.searchHub(stem, 'drug') || {};
      var list = r.drug || [];
      for (var i = 0; i < list.length && i < 10; i++) {
        var it = list[i]; if (!it || !it.raw) continue;
        var raw = it.raw, t = S(raw.name || it.title).replace(/\s+/g, '');
        var ts = drugStem(t);
        if (ts === stem || (stem.length >= 3 && t.indexOf(stem) >= 0)) {
          var specs = [];
          ((raw.specs || [])).forEach(function (sp) { if (sp && sp.sp && specs.indexOf(sp.sp) < 0) specs.push(sp.sp); });
          return {
            title: t, ins: S(raw.ins || ''), ess: !!raw.ess, forms: S(raw.forms || ''),
            specs: specs.slice(0, 2).join('、'), atc: S(raw.atc || '')
          };
        }
      }
    } catch (e) {}
    return null;
  }

  function collectDrugsFromText(text) {
    var found = {};
    var t = S(text);
    if (!t) return found;
    var dict = getDrugDict();
    for (var i = 0; i < dict.length; i++) {
      var nm = dict[i].name;
      if (!nm || nm.length < 2) continue;
      var pos = t.indexOf(nm), cnt = 0;
      while (pos >= 0 && cnt < 4) {
        var pre = t.slice(Math.max(0, pos - 6), pos);
        if (!/停用|禁用|忌用|未用|不用|过敏|慎用|拒绝/.test(pre)) {
          // 后接规格或独立出现时更可信
          var after = t.slice(pos + nm.length, pos + nm.length + 6);
          var st = dict[i].stem || drugStem(nm);
          if (!found[st]) found[st] = { name: nm, stem: st, dose: '', route: '', freq: '', extraText: trim(t.slice(pos + nm.length, pos + nm.length + 30)) };
        }
        pos = t.indexOf(nm, pos + nm.length); cnt++;
      }
    }
    // 补充带剂量数字的药名段（手册未收录的常用药）
    var re = /(?:予|加用|新增|使用|改用|口服|静滴|静脉滴注|静推|泵入)\s*([一-龥]{2,16}(?:西林|头孢[一-龥]{0,6}|沙星|霉素|硝唑|地平|普利|沙坦|洛尔|他汀|拉唑|替丁|泮托拉唑|西泮|唑仑|巴比妥|单抗|替尼|司琼|曲普瑞林|白介素|干扰素))\s*([0-9.]+\s*(?:mg|g|ml|μg|ug|U|单位|万U))?/gi;
    var m;
    while ((m = re.exec(t)) !== null) {
      var nm2 = m[1], st2 = drugStem(nm2);
      if (!found[st2]) found[st2] = { name: nm2, stem: st2, dose: trim(m[2] || ''), route: '', freq: '', extraText: '' };
    }
    return found;
  }

  function collectCandidateDrugs(p, f, session, excludeNames) {
    var map = {};
    function add(c) {
      if (!c || !c.name) return;
      var nm = trim(c.name);
      if (!nm || nm.length < 2 || nm.length > 26) return;
      if (/^[\d.]+$/.test(nm)) return;
      var st = drugStem(nm);
      if (!st || st.length < 2) return;
      if (!map[st]) map[st] = {
        name: nm, stem: st, dose: trim(c.dose || ''), unit: trim(c.unit || ''),
        route: trim(c.route || ''), freq: trim(c.freq || ''), start: S(c.start || ''), source: c.source || ''
      };
      else {
        var ex = map[st];
        if (!ex.dose && c.dose) ex.dose = trim(c.dose);
        if (!ex.route && c.route) ex.route = trim(c.route);
        if (!ex.freq && c.freq) ex.freq = trim(c.freq);
      }
    }
    ((p && p.meds) || []).forEach(function (m) {
      if (!m || !m.name) return;
      if (m.end && /^\d{4}/.test(S(m.end)) && S(m.end).slice(0, 10) !== '') return; // 已停用医嘱不算当前新增用药（新增停药理由可写于病程正文）
      add({ name: m.name, dose: m.dose, unit: m.unit, route: m.route, freq: m.freq, start: m.start, source: 'p.meds' });
    });
    ((p && p.medIn) || []).forEach(function (r) {
      if (!r || !r.name) return;
      add({ name: r.name, dose: r.dose, start: r.start, source: 'p.medIn' });
    });
    // OCR 或医嘱文本中新识别到的药品（本次会话）
    if (session) {
      (session.ocrDrugs || []).forEach(function (d) { add(d); });
    }
    // 当前病程医嘱/用药栏中出现的药品名（排除默认拼接的“当前在用药”已入库条目已由上方覆盖，OCR/手填新药也纳入）
    var medsTxt = S((f && f.meds) || '');
    var found = collectDrugsFromText(medsTxt);
    for (var k in found) if (found.hasOwnProperty(k)) add(found[k]);
    var planTxt = S(p && p.inquiry && p.inquiry.plan) || '';
    if (session && session.scanInquiryPlan) {
      var pf = collectDrugsFromText(planTxt);
      for (var k2 in pf) if (pf.hasOwnProperty(k2)) add(pf[k2]);
    }
    return map;
  }

  function buildDrugAnalysisLines(drugMap, p, f, session, prior) {
    var cache = getAiCache(p);
    var out = [];
    var mDiag = mainDiagOf(p, f);
    var keys = [];
    for (var k in drugMap) if (drugMap.hasOwnProperty(k)) keys.push(k);
    // 优先取本次会话新识别或带起始时间的用药
    keys.sort(function (a, b) {
      var sa = (session && session.freshDrugKeys && session.freshDrugKeys[drugMap[a].stem]) ? 1 : 0;
      var sb = (session && session.freshDrugKeys && session.freshDrugKeys[drugMap[b].stem]) ? 1 : 0;
      return sb - sa;
    });
    for (var i = 0; i < keys.length && out.length < 6; i++) {
      var d = drugMap[keys[i]];
      if (isDrugAnalyzed(d, prior)) continue;
      var stem = d.stem || drugStem(d.name);
      var entry = findDrmEntry(stem);
      var specBits = [];
      if (d.dose) specBits.push(d.dose + ((d.unit && S(d.dose).indexOf(d.unit) < 0) ? d.unit : ''));
      if (d.route) specBits.push(d.route);
      if (d.freq) specBits.push(d.freq);
      var segBits = [];
      var rule = matchDrugClassRule(stem, d.name);
      var pharm = cleanClause(drmSecText(entry, '药理与作用特点'), 66);
      if (pharm && !/药用药原则/.test(entry && entry.n || '')) segBits.push('中心库药理/作用：' + pharm);
      else if (rule) segBits.push('中心库药理类别：' + rule.ph + '，' + rule.ind);
      else segBits.push('中心库核对：按药品说明书适应证与给药方案使用');

      var sig = cleanClause(drmSecText(entry, 'Sig'), 50);
      if (sig) segBits.push('Sig用法参考：' + sig);

      var insInfo = getMedInsuranceInfo(stem);
      if (insInfo) {
        var insTxt = [];
        if (insInfo.ins) insTxt.push('医保' + insInfo.ins + '类');
        if (insInfo.ess) insTxt.push('国家基药');
        if (insInfo.forms) insTxt.push('目录剂型：' + cleanClause(insInfo.forms, 24));
        if (insInfo.specs) insTxt.push('参考规格：' + insInfo.specs);
        if (insTxt.length) segBits.push('医保药品库：' + insTxt.join('，'));
      }

      var adr = cleanClause(drmSecText(entry, '不良反应'), 52);
      var mon = cleanClause(drmSecText(entry, '注意事项'), 46);
      var icurAdr = icurClassAdrShort(stem);
      var adrAll = adr || icurAdr || (rule ? rule.adr : '');
      if (adrAll) segBits.push('不良反应：' + adrAll);
      var monAll = mon || (rule ? rule.mon : '');
      if (monAll) segBits.push('监测注意：' + monAll);

      var alWarn = allergyWarn(stem, d.name, p && p.allergy);
      if (alWarn) segBits.push(alWarn);

      var ordInfo = ordIndicationsForDrug(stem, mDiag);
      var infer = [];
      if (ordInfo.list.length) {
        var indTxt = ordInfo.list.slice(0, 2).join('、');
        if (ordInfo.exactDiag) infer.push('《常见病临床医嘱手册》「' + ordInfo.exactDiag + '」医嘱方案收录本品，与主诊断治疗方向相符');
        else infer.push('医嘱手册常见于「' + indTxt + '」等方案，需结合本例主诊断核对用药指征');
      }
      if (mDiag) infer.push('结合主诊断「' + mDiag + '」与患者肝肾功能评估用药必要性及剂量个体化');
      else infer.push('建议核对药品说明书剂量/频次/途径及肝肾功能耐受性，观察疗效与不良反应');
      segBits.push('中心库AI推理：' + infer.slice(0, 2).join('；'));
      var ai = cache[drugSig(d)];
      if (ai) segBits.push('AI补充：' + S(ai).replace(/[【】]/g, '').slice(0, 60));
      out.push(DRUG_ANA_PREFIX + '：【新增用药：' + d.name + '】' + (specBits.length ? '（' + specBits.join(' ') + '）' : '') + segBits.join('；'));
    }
    return out;
  }

  // ---------------- 会话累积（按当前打开的表单元素隔离） ----------------
  function sessionForEl(el, create, pid) {
    if (!el) return null;
    var ses = el.__v527Ses;
    if (ses && (!pid || S(ses.pid) === S(pid))) return ses;
    if (!create) return null;
    ses = { pid: S(pid || ''), ocrLabs: {}, ocrDrugs: [], freshDrugKeys: {}, scanInquiryPlan: false };
    el.__v527Ses = ses;
    return ses;
  }

  function collectCandidateLabs(p, f, session, recMs) {
    var map = {};
    function addRaw(raw, fromOcr, forceAbn) {
      var lit = normalizeLab(raw, recMs, !!forceAbn);
      if (!lit) return;
      if (!fromOcr && lit.hasMs && recMs && !isNaN(recMs) && lit.ms > recMs + 3600 * 1000) return; // 晚于本记录时间过多的旧池报告不提前代入
      var dKey = lit.hasMs ? fmtDateTime(lit.ms) : 'nodate';
      // 以「检验标准键 + 数值」合并同源条目（避免 血钾/血清钾、摘要行二次解析产生重复分析）
      var vKey = labKey(lit.name) + '|' + lit.value;
      if (map[vKey]) {
        var ex = map[vKey];
        if (!ex.hasMs && lit.hasMs) { ex.ms = lit.ms; ex.hasMs = true; ex.dispTime = lit.dispTime; }
        if (ex.low == null && lit.low != null) { ex.low = lit.low; ex.high = lit.high; ex.refTxt = ex.refTxt || lit.refTxt; }
        if (!ex.unit && lit.unit) ex.unit = lit.unit;
        return;
      }
      map[vKey] = lit;
    }
    ((p && p.labs) || []).forEach(function (x) { addRaw(x, false, false); });
    if (p && Object.prototype.toString.call(p.auxLabItems) === '[object Array]') {
      p.auxLabItems.forEach(function (x) { addRaw(x, false, false); });
    }
    try {
      var draft = (window.__auxHubV391 && window.__auxHubV391.getInpDraft) ? window.__auxHubV391.getInpDraft() : [];
      (draft || []).forEach(function (x) { addRaw(x, false, false); });
    } catch (e) {}
    // 本次会话 OCR 提取的异常检验（优先于正文摘要行解析，信息更全且带参考区间）
    if (session) {
      for (var k in session.ocrLabs) {
        if (session.ocrLabs.hasOwnProperty(k)) addRaw(session.ocrLabs[k], true, true);
      }
    }
    // 当前病程辅助检查框中的异常检验值（医生手填或 OCR 代入但尚未入池者）也纳入分析
    var exLines = S(f && f.exam).split(/\r?\n/);
    for (var i = 0; i < exLines.length; i++) {
      var ln = exLines[i];
      if (!ln.trim() || ln.indexOf(LAB_ANA_PREFIX) === 0) continue;
      ln.split(/[；;]/).forEach(function (seg) {
        if (!/\d/.test(seg) || seg.length > 90) return;
        var cleanSeg = seg.replace(/[（(][^）)]*\d{4}[^）)]*[）)]/g, ' ').trim();
        if (!cleanSeg) return;
        try {
          if (window.__auxHubV391 && window.__auxHubV391.makeLabEntry) {
            var it = window.__auxHubV391.makeLabEntry(cleanSeg);
            if (it) { it.time = ''; addRaw(it, true, false); }
          }
        } catch (e) {}
      });
    }
    var out = [];
    for (var sk in map) if (map.hasOwnProperty(sk)) out.push(map[sk]);
    return out;
  }

  function parseOcrLabsFromRaw(rawTexts) {
    var out = {};
    var rawJoined = (rawTexts || []).join('\n');
    if (!rawJoined) return out;
    function put(it) {
      if (!it || !it.name) return;
      var lit = normalizeLab(it, Date.now(), false);
      if (!lit) return;
      out[labKey(lit.name) + '|' + lit.value] = lit.raw || it;
    }
    try {
      if (window.__auxHubV391 && window.__auxHubV391.parseLabs) {
        var arr = window.__auxHubV391.parseLabs(rawJoined, rawJoined) || [];
        arr.forEach(put);
      }
      if (window.__auxHubV391 && window.__auxHubV391.makeLabEntry) {
        rawJoined.split(/\r?\n|[；;]/).forEach(function (ln) {
          if (!/\d/.test(ln) || ln.length > 120) return;
          if (!/[↑↓]/.test(ln) && !/(参考|正常值|\d+\.\d+\s*[-~]\s*\d)/.test(ln)) return;
          try { var x = window.__auxHubV391.makeLabEntry(ln); if (x) put(x); } catch (e) {}
        });
      }
    } catch (e) {}
    return out;
  }

  // ---------------- 汇总计算当前病历应代入的分析 ----------------
  function resolveKind(sel, f) {
    var k = (sel && sel.kind) || '';
    if (k === 'att' || k === 'sen' || k === 'plain') return k;
    try {
      if (window.__wardSync && window.__wardSync.getRoundSelection) {
        var r = window.__wardSync.getRoundSelection() || {};
        if (r.kind === 'att' || r.kind === 'sen' || r.kind === 'plain') return r.kind;
      }
    } catch (e) {}
    var selEl = $('roundKindSelV') || $('roundTypeSel');
    if (selEl && /^(att|sen|plain)$/.test(selEl.value)) return selEl.value;
    return 'plain';
  }

  function computeForPatient(p, f, opts) {
    opts = opts || {};
    f = f || {};
    p = p || {};
    var recMs = parseMsLocal(f.recordTime || '');
    if (isNaN(recMs)) recMs = Date.now();
    var prior = getPriorAnalyzed(p, opts.excludeDocId);
    var session = opts.session || null;
    var candLabs = collectCandidateLabs(p, f, session, recMs);
    var newLabs = candLabs.filter(function (it) { return !isLabAnalyzed(it, prior); });
    var labBuilt = buildLabAnalysisSegments(newLabs, p, f, prior);
    var labParts = labBuilt.segs.slice();
    if (labBuilt.tail) labParts.push(labBuilt.tail);
    var labLine = labParts.length ? (LAB_ANA_PREFIX + '：' + labParts.join('；') + '。') : (LAB_ANA_PREFIX + '：本时段未新出现需重复分析的异常检验结果，继续动态观察并按期复查。');
    var candDrugs = collectCandidateDrugs(p, f, session, null);
    var drugLines = buildDrugAnalysisLines(candDrugs, p, f, session, prior);
    try { recordPending(p.id, newLabs, drugLines); } catch (eRec) {}
    // 排定联网 AI 后台补充推理（不阻塞、不跳转）
    try {
      if (newLabs.length || drugLines.length) {
        var pendingDrugs = [];
        for (var k in candDrugs) if (candDrugs.hasOwnProperty(k) && !isDrugAnalyzed(candDrugs[k], prior)) pendingDrugs.push(candDrugs[k]);
        scheduleOnlineAi(p, newLabs.slice(0, 8), pendingDrugs.slice(0, 6));
      }
    } catch (eAi) {}
    return { labLine: labLine, labSegs: labBuilt.segs, labTail: labBuilt.tail, drugLines: drugLines, newLabs: newLabs, labCount: newLabs.length, drugCount: drugLines.length };
  }

  function lineStartsWithAny(line, prefixes) {
    var t = S(line).replace(/^\s+/, '');
    for (var i = 0; i < prefixes.length; i++) if (t.indexOf(prefixes[i]) === 0) return true;
    return false;
  }

  // 在正文中原位替换旧的分析行（剥离后统一插入新行），保证幂等无重复、不残留旧异常或已重复药品
  function postProcessBody(text, p, f, sel) {
    text = S(text);
    if (!text || !p) return text;
    var kind = resolveKind(sel, f);
    if (kind !== 'att' && kind !== 'sen' && kind !== 'plain') return text;
    var rawLines = text.split(/\r?\n/);
    var clean = [], signSegs = [];
    for (var i = 0; i < rawLines.length; i++) {
      var ln = rawLines[i];
      var lt = ln.replace(/^\s+/, '');
      if (lt.indexOf(LAB_ANA_PREFIX) === 0) {
        var sre = /【新异常体征：[^】]+】[^；\n]*/g, sm;
        while ((sm = sre.exec(lt)) !== null) {
          var ss = sm[0].replace(/[。\s]+$/, '');
          if (signSegs.indexOf(ss) < 0) signSegs.push(ss);
        }
        continue;
      }
      if (lineStartsWithAny(ln, [DRUG_ANA_PREFIX + '：', DRUG_ANA_PREFIX + ':'])) continue;
      clean.push(ln);
    }
    var liveEl = null, pidMatch = false;
    try {
      var u = window.__wardInner && window.__wardInner.getUi ? window.__wardInner.getUi() : null;
      if (u && S(u.patientId) === S(p.id) && u.docTypeId === 'daily') liveEl = $('ff_brief');
      pidMatch = !!liveEl;
    } catch (e) {}
    var ses = pidMatch ? sessionForEl(liveEl, true, p.id) : null;
    var res = computeForPatient(p, f, { excludeDocId: (sel && sel.excludeDocId) || undefined, session: ses });
    var labParts = res.labSegs.slice();
    for (var sg = 0; sg < signSegs.length && sg < 3; sg++) labParts.push(signSegs[sg]);
    if (labParts.length && res.labTail) labParts.push(res.labTail);
    var finalLabLine = labParts.length
      ? (LAB_ANA_PREFIX + '：' + labParts.join('；').replace(/[。；]+$/, '') + '。')
      : (LAB_ANA_PREFIX + '：本时段未新出现需重复分析的异常检验报告，亦未新录入异常体征；为避免重复不再复述已分析结果，继续动态观察并按期复查。');
    res.labLine = finalLabLine;

    // 插位置：检验分析紧跟「辅助检查结果及临床意义」后（或「目前诊断」前）；新增用药分析紧跟医嘱更改/上级分析行后
    var insLab = -1, insDrug = -1;
    for (var j = 0; j < clean.length; j++) {
      var c = clean[j].trim();
      if (insLab < 0 && c.indexOf('辅助检查结果及临床意义') === 0) insLab = j + 1;
      if (c.indexOf('上级医师查房分析与下一步诊疗意见') === 0 || c.indexOf('诊疗措施效果与医嘱更改及理由') === 0) insDrug = j + 1;
    }
    if (insLab < 0) {
      for (var k1 = 0; k1 < clean.length; k1++) if (clean[k1].trim().indexOf('目前诊断') === 0) { insLab = k1; break; }
    }
    if (insLab >= 0 && res.labLine) clean.splice(insLab, 0, res.labLine);
    if (insDrug < 0) {
      for (var k2 = 0; k2 < clean.length; k2++) if (clean[k2].trim().indexOf('向患方告知') === 0 || clean[k2].indexOf('签名') >= 0) { insDrug = k2; break; }
    }
    if (insDrug < 0) insDrug = clean.length;
    if (res.drugLines.length) clean.splice.apply(clean, [insDrug, 0].concat(res.drugLines));
    return clean.join('\n');
  }

  // 更新表单文本框：仅替换自己前缀的管理行，绝不动医生手填的其他行；值未变不写 DOM（防抖动）
  function upsertManagedLines(el, prefixes, newLines, force) {
    if (!el) return false;
    if (document.activeElement === el && !force) return false;
    var cur = S(el.value);
    var kept = cur.split(/\r?\n/).filter(function (ln) {
      if (!ln.trim()) return false;
      return !lineStartsWithAny(ln, prefixes);
    });
    // 若医生手填行末尾被粘连了分析行（同行尾随），也仅剥离前缀后的部分——保守不处理非整行前缀，避免误删
    var add = (newLines || []).filter(function (x) { return S(x).trim(); });
    var next = kept.concat(add).join('\n');
    if (next !== cur) {
      el.value = next;
      try { el.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
      return true;
    }
    return false;
  }

  function activeRoundFormCtx() {
    try {
      var u = window.__wardInner && window.__wardInner.getUi ? window.__wardInner.getUi() : null;
      if (!u || u.docTypeId !== 'daily' || u.editingDocId) return null;
      var pf = $('pageForm');
      if (!pf || pf.style.display === 'none') return null;
      var bf = $('ff_brief');
      if (!bf) return null;
      var k = resolveKind(null, {});
      if (k !== 'att' && k !== 'sen' && k !== 'plain') return null;
      return { pid: u.patientId, kind: k, briefEl: bf, examEl: $('ff_exam'), medsEl: $('ff_meds') };
    } catch (e) { return null; }
  }

  function refreshRoundFormFields(force) {
    try { reconcileLedger(force); } catch (eRec) {}
    var rc = activeRoundFormCtx();
    if (!rc || !window.__wardInner) return false;
    var p = window.__wardInner.getPatient(rc.pid);
    if (!p) return false;
    var f = {
      exam: rc.examEl ? rc.examEl.value : '',
      meds: rc.medsEl ? rc.medsEl.value : '',
      recordTime: ($('ff_recordTime') && $('ff_recordTime').value) || ''
    };
    var ses = sessionForEl(rc.briefEl, true, rc.pid);
    var res = computeForPatient(p, f, { session: ses });
    upsertManagedLines(rc.examEl, [LAB_ANA_PREFIX + '：', LAB_ANA_PREFIX + ':'], res.labLine ? [res.labLine] : [], force);
    upsertManagedLines(rc.medsEl, [DRUG_ANA_PREFIX + '：', DRUG_ANA_PREFIX + ':'], res.drugLines, force);
    return true;
  }

  // 挂在 v526 每次病程 OCR 增量写入之后（此时共享草稿已恢复基线，OCR 异常检验由会话保留并分析）
  function onRoundOcrPass(ctx) {
    if (!ctx || !ctx.pid) return;
    var W = window.__wardInner;
    var p = W && W.getPatient ? W.getPatient(ctx.pid) : null;
    if (!p) return;
    var anchor = ctx.briefEl || ctx.editorEl || null;
    var ses = sessionForEl(anchor, true, ctx.pid);
    if (ses) {
      var oLabs = parseOcrLabsFromRaw(ctx.rawTexts || []);
      for (var k in oLabs) if (oLabs.hasOwnProperty(k)) ses.ocrLabs[k] = oLabs[k];
      (ctx.rawTexts || []).forEach(function (rt) {
        var fD = collectDrugsFromText(rt);
        for (var dk in fD) {
          if (!fD.hasOwnProperty(dk)) continue;
          if (!ses.freshDrugKeys[dk]) {
            ses.freshDrugKeys[dk] = 1;
            ses.ocrDrugs.push(fD[dk]);
          }
        }
      });
    }
    var f = {
      exam: ctx.examEl ? ctx.examEl.value : '',
      meds: ctx.medsEl ? ctx.medsEl.value : '',
      recordTime: ($('ff_recordTime') && $('ff_recordTime').value) || ''
    };
    var res = computeForPatient(p, f, { session: ses, excludeDocId: ctx.editingDocId });
    if (ctx.mode === 'form') {
      upsertManagedLines(ctx.examEl, [LAB_ANA_PREFIX + '：', LAB_ANA_PREFIX + ':'], res.labLine ? [res.labLine] : [], true);
      upsertManagedLines(ctx.medsEl, [DRUG_ANA_PREFIX + '：', DRUG_ANA_PREFIX + ':'], res.drugLines, true);
    } else if (ctx.mode === 'editor' && ctx.editorEl) {
      // 已存正文编辑态：追加管理行到「目前诊断」前（若尚无）并重算整体 DOM 文本由外层保存处理
      var ed = ctx.editorEl;
      var txt = S(ed.innerText || ed.textContent || '');
      var lines = txt.split(/\r?\n/).filter(function (ln) { return !lineStartsWithAny(ln, [LAB_ANA_PREFIX, DRUG_ANA_PREFIX]); });
      var extra = [];
      if (res.labLine) extra.push(res.labLine);
      extra = extra.concat(res.drugLines);
      var pos = -1;
      for (var i = 0; i < lines.length; i++) if (lines[i].trim().indexOf('目前诊断') === 0) { pos = i; break; }
      if (pos < 0) pos = lines.length;
      lines.splice.apply(lines, [pos, 0].concat(extra));
      if (S(ed.innerText) !== lines.join('\n')) ed.textContent = lines.join('\n');
    }
  }

  // ---------------- 联网 AI 后台补充推理（需 API Key；绝不自动拉起 App） ----------------
  var aiInflight = {}, aiTriedSig = {};
  function getApiKeyLocal() {
    try {
      if (window.__diagKbV450 && window.__diagKbV450.getApiKey) {
        var k = window.__diagKbV450.getApiKey();
        if (k) return S(k).trim();
      }
      return S(localStorage.getItem('apiKey') || localStorage.getItem('arkApiKey') || '').trim();
    } catch (e) { return ''; }
  }

  function scheduleOnlineAi(p, labs, drugs) {
    if (!p || !p.id) return;
    var key = getApiKeyLocal();
    if (!key || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
    if (aiInflight[p.id]) return;
    var cache = getAiCache(p);
    var todo = [], sigs = [];
    (labs || []).forEach(function (it) {
      var s = labSig(it);
      if (!cache[s] && !aiTriedSig[s]) {
        todo.push({ sig: s, type: '异常检验', name: it.name + ' ' + it.value + (it.unit || '') + (it.arrow || ''), ref: abnRefText(it) });
        sigs.push(s);
      }
    });
    (drugs || []).forEach(function (d) {
      var s = drugSig(d);
      if (!cache[s] && !aiTriedSig[s]) {
        todo.push({ sig: s, type: '新增用药', name: d.name, dose: (d.dose || '') + (d.unit || ''), route: d.route || '', freq: d.freq || '' });
        sigs.push(s);
      }
    });
    if (!todo.length) return;
    sigs.forEach(function (s) { aiTriedSig[s] = Date.now(); });
    aiInflight[p.id] = true;
    var mDiag = mainDiagOf(p, {});
    var usr = JSON.stringify({
      主诊断: mDiag, 主诉: S(p.chief || '').slice(0, 80), 过敏史: S(p.allergy || '').slice(0, 60),
      待分析项目: todo
    });
    var sys = '你是临床主任医师。基于循证医学对每项异常检验或新增用药给出一句不超过40字的临床分析（异常检验写病因/病理意义或处理要点，新增用药写用药依据或监测要点）。只返回严格JSON：{"items":[{"sig":"原样sig","analysis":"..."}]}，不要markdown代码块。';
    var baseUrl = S(localStorage.getItem('baseUrl') || 'https://ark.cn-beijing.volces.com/api/v3/chat/completions').trim();
    if (baseUrl && !/\/chat\/completions$/.test(baseUrl)) baseUrl = baseUrl.replace(/\/+$/, '') + '/chat/completions';
    var model = S(localStorage.getItem('model') || 'doubao-seed-1-6-250615').trim();
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 35000) : null;
    fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
      body: JSON.stringify({ model: model, messages: [{ role: 'system', content: sys }, { role: 'user', content: usr }], temperature: 0.2 }),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (timer) clearTimeout(timer);
      aiInflight[p.id] = false;
      if (!j || !j.choices || !j.choices[0] || !j.choices[0].message) return;
      var content = S(j.choices[0].message.content).replace(/```json|```/gi, '').trim();
      var s0 = content.indexOf('{'), s1 = content.lastIndexOf('}');
      if (s0 < 0 || s1 <= s0) return;
      var obj = JSON.parse(content.slice(s0, s1 + 1));
      var items = obj && obj.items || [];
      if (!items.length) return;
      var W = window.__wardInner;
      if (!W || !W.updatePatient) return;
      var fresh = W.getPatient(p.id);
      if (!fresh) return;
      fresh.v527AiCache = fresh.v527AiCache || {};
      var got = 0;
      items.forEach(function (it) {
        if (it && it.sig && it.analysis) { fresh.v527AiCache[it.sig] = S(it.analysis).slice(0, 80); got++; }
      });
      if (got > 0) {
        W.updatePatient(fresh);
        try { refreshRoundFormFields(true); } catch (eR) {}
      }
    }).catch(function () {
      if (timer) clearTimeout(timer);
      aiInflight[p.id] = false;
    });
  }

  // ---------------- 挂接病程 build / __clinV392RoundBody ----------------
  function findDailySpec() {
    try {
      var sp = window.__wardInner && window.__wardInner.getSpecs ? (window.__wardInner.getSpecs() || []) : [];
      for (var i = 0; i < sp.length; i++) if (sp[i] && sp[i].id === 'daily') return sp[i];
    } catch (e) {}
    return null;
  }

  function wrapClinBody() {
    var fn = window.__clinV392RoundBody;
    if (typeof fn !== 'function' || fn.__v527Wrapped) return false;
    var w = function (text, p, f, sel) {
      var out = fn.apply(this, arguments);
      try { out = postProcessBody(out, p, f, sel || {}); } catch (e) { try { window.__v527Errs = (window.__v527Errs || []).concat([S(e && e.message || e)]); } catch (e0) {} }
      return out;
    };
    w.__v527Wrapped = true;
    window.__clinV392RoundBody = w;
    return true;
  }

  function wrapDailySpec() {
    var sp = findDailySpec();
    if (!sp || typeof sp.build !== 'function' || sp.build.__v527Wrapped) return false;
    var orig = sp.build;
    var wb = function (p, f) {
      var out = orig.apply(this, arguments);
      try { out = postProcessBody(out, p, f || {}, {}); } catch (e) { try { window.__v527Errs = (window.__v527Errs || []).concat([S(e && e.message || e)]); } catch (e0) {} }
      return out;
    };
    wb.__v527Wrapped = true;
    sp.build = wb;
    return true;
  }

  wrapClinBody();
  wrapDailySpec();
  var guardN = 0;
  var ivGuard = setInterval(function () {
    wrapClinBody();
    wrapDailySpec();
    if (++guardN > 40) clearInterval(ivGuard); // 持续兜底约2分钟防后加载模块覆盖
  }, 3000);

  setInterval(function () {
    try { refreshRoundFormFields(false); } catch (e) {}
  }, 1100);

  // 切换查房类型胶囊/下拉或点开表单后及时同步一次
  document.addEventListener('click', function (e) {
    try {
      var t = e.target;
      if (!t) return;
      var b = t.closest ? t.closest('[data-rpick], [data-rkind], .rkind-chip, #roundKindSelV') : null;
      if (b) {
        setTimeout(function () { refreshRoundFormFields(true); }, 260);
        setTimeout(function () { refreshRoundFormFields(true); }, 850);
      }
    } catch (e0) {}
  }, true);

  window.__v527RoundLabDrug = {
    labKey: labKey,
    drugStem: drugStem,
    normalizeLab: normalizeLab,
    getPriorAnalyzed: getPriorAnalyzed,
    isLabAnalyzed: isLabAnalyzed,
    isDrugAnalyzed: isDrugAnalyzed,
    computeForPatient: computeForPatient,
    postProcessBody: postProcessBody,
    refreshRoundFormFields: refreshRoundFormFields,
    onRoundOcrPass: onRoundOcrPass,
    reconcileLedger: function () { return reconcileLedger(true); },
    pendingFor: function (pid) { return pendingByPid[pid] || { labs: {}, drugs: {} }; },
    parseOcrLabsFromRaw: parseOcrLabsFromRaw,
    wrapNow: function () { return [wrapClinBody(), wrapDailySpec()]; }
  };
})();


;

/* v5.16 / v528：首次病程、入院记录、主治/副高主任查房、普通病程及各类沟通记录
 * 「生成校验提示词 / 生成AI提示词」严格按《病历书写基本规范》（卫医政发〔2010〕11号）、
 * 《医疗纠纷预防和处理条例》（国务院令第701号）及《民法典》第1219–1222、1224条生成专属规范要求。
 * 仅升级住院文书与沟通记录提示词，不动门急诊既有提示词契约；非目标文书回退原函数。
 */
(function () {
  if (window.__uiFixesV528Installed) return;
  window.__uiFixesV528Installed = true;

  function str(v) { return v == null ? '' : String(v); }
  function trim(v) { return str(v).replace(/^\s+|\s+$/g, ''); }
  function escReg(s) { return str(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  var DOC_ICON_RULES = {
    base: [
      '依据《病历书写基本规范》第3、4、5、7条：病历书写应当客观、真实、准确、及时、完整、规范；使用规范中文与医学术语，文字通顺、表述准确、标点正确；日期与时间一律用阿拉伯数字并采用24小时制（时间精确到分钟处按规范写到分钟）；药物剂量与检查结果使用法定计量单位。',
      '严禁口语化、主观臆断、夸大或绝对化表述（如“绝对安全”“保证治愈”）；严禁同一病历内主诉症状与后文否认、阳性体征与否认体征互相矛盾；诊断名称须规范全称且主诊断与共享诊断库保持一致。',
      '客观数据红线：未提供的检验数值、检查结论、外院检查号、药物剂量、具体医师姓名、住院号等一律不得编造；药物过敏史及已提供的过敏药物必须严格避用，正文用药不得与共享过敏史冲突。'
    ].join('\n'),
    output: [
      '只输出可直接归档的《规范正文》纯净文本本身：第一行即为规范正文标题或时间行，最后一行即为规范落款/签名栏。',
      '不输出任何思考过程、修改说明、问题清单、分析过程、开场白或客套结束语；不使用 Markdown 标题井号、加粗星号、代码围栏、分隔线或 Markdown 表格（正文小节用“主诉：”“现病史：”或“一、”“1.”“（1）”等规范序号）。',
      '不在文末另附【依据】【告知与签署规范依据】【法律条文说明】等法条注释尾注（软件贴回时会自动剔除该类尾注），不出现就诊编号、DRG编码、教材来源标注、“默认正常补齐”“【请补充】”等软件标记。',
      '若资料或原正文中包含“异常检验中心库推理分析”或“新增用药分析”管理行：其中的异常检验项目数值、参考区间判断及新增药品名称属于已核对的中心库分析结论，必须将其核心分析以规范病历语句融入相应分析段（或保留原行），不得整段删除，也不得篡改其中的数值与药名；原“【新异常体征：…】”段保留并改写为规范病历语句。'
    ].join('\n')
  };

  // 检测当前表单病程子类型（plain/att/sen 与 副主任/主任）
  function detectRoundFromForm() {
    var kind = '';
    var senTitle = '副主任医师';
    try {
      var card = document.getElementById('fmWardRoundCard');
      if (card) {
        var rt = card.getAttribute('data-round-type') || '';
        if (/^(plain|att|sen)$/.test(rt)) kind = rt;
      }
      var st = document.getElementById('rvSeniorTitle');
      if (st && st.value) senTitle = st.value;
      var fmT = document.getElementById('fmTitle');
      var tTxt = fmT ? (fmT.textContent || '') : '';
      if (!kind) {
        if (tTxt.indexOf('主治') >= 0) kind = 'att';
        else if (tTxt.indexOf('副主任') >= 0 || tTxt.indexOf('主任医师') >= 0) kind = 'sen';
        else kind = 'plain';
      }
      if (kind === 'sen' && tTxt.indexOf('主任医师') >= 0 && tTxt.indexOf('副主任') < 0) senTitle = '主任医师';
    } catch (e) {}
    return { kind: kind || 'plain', senTitle: senTitle };
  }

  // 判定是否首次主治查房（无已归档其他主治查房记录，或标题/meta明确为首次）
  function isFirstAttRound(p, docBody, meta) {
    var mt = (meta && (meta.roundTitle || meta.title)) || '';
    var bt = str(docBody).slice(0, 160);
    if (/首次.{0,6}主治|主治医师首次|首次查房/.test(mt + ' ' + bt)) return true;
    var pid = p && p.id;
    var curDocId = meta && meta.id;
    var docs = (p && p.docs) || [];
    for (var i = 0; i < docs.length; i++) {
      var d = docs[i] || {};
      if (curDocId && d.id === curDocId) continue;
      var dt = str(d.docType || d.title);
      var rt = (d.meta && d.meta.roundType) || '';
      if (rt === 'att' || (/主治(医师|医生)/.test(dt) && /查房/.test(dt))) return false;
    }
    return true;
  }

  function resolveKind(opts) {
    opts = opts || {};
    var sid = str(opts.specId || (opts.meta && opts.meta.docId) || '');
    var docType = str(opts.docType || opts.title || '');
    var mrt = str(opts.meta && opts.meta.roundType || '');

    // 门急诊专属文书不接管（保持门急诊提示词契约）
    if (/门诊|急诊病历|急诊留观|门（急）诊病情沟通/.test(docType) && !opts.forceInp) return null;

    if (sid === 'admission') return { key: 'admission', title: '入院记录' };
    if (sid === 'first') return { key: 'first', title: '首次病程记录' };
    if (sid === 'talk') return { key: 'talk', title: '病情告知谈话记录' };
    if (sid === 'consent') return { key: 'consent', title: '特殊检查/治疗知情告知记录' };
    if (sid === 'bloodConsent') return { key: 'bloodConsent', title: '输血治疗知情同意书' };
    if (sid === 'surgConsent') return { key: 'surgConsent', title: '手术同意书' };
    if (sid === 'anesConsent') return { key: 'anesConsent', title: '麻醉同意书' };
    if (sid === 'deathNotice') return { key: 'deathNotice', title: '病危（重）通知书' };
    if (sid === 'discharge') return { key: 'discharge', title: '出院记录' };

    if (sid === 'daily' || mrt) {
      var rk = mrt || detectRoundFromForm().kind;
      var senT = str(opts.meta && opts.meta.doctorTitle || '') || detectRoundFromForm().senTitle || '副主任医师';
      if (rk === 'att' || /主治/.test(docType)) return { key: 'att', title: '主治医师查房记录', doctorTitle: '主治医师' };
      if (rk === 'sen' || /副主任|主任.*查房|主任医师/.test(docType)) {
        var st2 = /主任.*医师/.test(senT) && senT.indexOf('副主任') < 0 ? '主任医师' : (/副主任/.test(docType) ? '副主任医师' : senT);
        if (senT === '主任医师' || docType.indexOf('主任') >= 0 && docType.indexOf('副主任') < 0) st2 = '主任医师';
        return { key: 'sen', title: st2 + '查房记录', doctorTitle: st2, senTitle: st2 };
      }
      return { key: 'plain', title: '普通病程记录（日常病程记录）' };
    }

    // 无 sid 时按文书标题/类型匹配（档案详情编辑页、核心三份详情等）
    if (docType.indexOf('首次病程') >= 0) return { key: 'first', title: '首次病程记录' };
    if (docType.indexOf('24小时') < 0 && /入院记录/.test(docType)) return { key: 'admission', title: '入院记录' };
    if (/主治(医师|医生)/.test(docType) && /查房/.test(docType)) return { key: 'att', title: '主治医师查房记录', doctorTitle: '主治医师' };
    if (/副主任(医师)?|主任医师/.test(docType) && /查房/.test(docType)) {
      var sTitle = (docType.indexOf('主任') >= 0 && docType.indexOf('副主任') < 0) ? '主任医师' : '副主任医师';
      return { key: 'sen', title: sTitle + '查房记录', doctorTitle: sTitle, senTitle: sTitle };
    }
    if (/普通病程|日常病程/.test(docType)) return { key: 'plain', title: '普通病程记录（日常病程记录）' };
    if (/特殊检查|特殊治疗/.test(docType) && /告知|同意|知情/.test(docType)) return { key: 'consent', title: '特殊检查/治疗知情告知记录' };
    if (/输血/.test(docType) && /知情|同意|告知/.test(docType) && !/输血记录/.test(docType)) return { key: 'bloodConsent', title: '输血治疗知情同意书' };
    if (/手术/.test(docType) && /同意/.test(docType)) return { key: 'surgConsent', title: '手术同意书' };
    if (/麻醉/.test(docType) && /同意|知情/.test(docType) && !/记录/.test(docType)) return { key: 'anesConsent', title: '麻醉同意书' };
    if (/病危|病重/.test(docType) && /通知|告知|谈话/.test(docType)) return { key: 'deathNotice', title: '病危（重）通知书' };
    if (/病情告知|谈话记录|第一次谈话/.test(docType)) return { key: 'talk', title: '病情告知谈话记录' };
    if (/沟通|知情告知|知情同意|风险告知|告知书/.test(docType)) return { key: 'commGeneric', title: docType };
    return null;
  }

  // 各文书规范专属块
  function specNormBlock(info, ctx) {
    var k = info.key;
    if (k === 'admission') {
      return {
        law: [
          '《病历书写基本规范》（卫医政发〔2010〕11号）第17、18条：入院记录应于患者入院后24小时内完成。',
          '第18条明确入院记录10项法定组成及书写要求：（一）一般情况；（二）主诉；（三）现病史；（四）既往史；（五）个人史、婚育史、月经史、家族史；（六）体格检查；（七）专科情况；（八）辅助检查；（九）初步诊断；（十）书写入院记录的医师签名。'
        ].join('\n'),
        structure: [
          '1. 标题与一般情况（第一行写“入院记录”）：紧接一行写明一般情况10项——姓名、性别、年龄、民族、婚姻状况、出生地、职业、入院时间（与共享入院时间一致，阿拉伯数字24小时制）、记录时间、病史陈述者（如“患者本人”或共享已提供的陈述者；未提供项写“—”或用下划线留白，不编造具体地址/职业/姓名）。',
          '2. 主诉：写“主诉：××××”——促使患者就诊的主要症状（或体征）及持续时间，简明扼要（一般不超过20字），与共享主诉完全一致；主诉原则上用症状/体征不用疾病诊断名代替，不得把整段现病史写进主诉。',
          '3. 现病史：写“现病史：”后另起或紧接正文，按时间顺序写清以下要素：',
          '   （1）发病情况：发病时间、地点（有资料时）、起病缓急、前驱症状、可能的原因或诱因；',
          '   （2）主要症状特点及其发展变化情况：按发生先后顺序描述主要症状的部位、性质、持续时间、程度、缓解或加剧因素及演变过程（与共享现病史事实一致，不可篡改或反向改写）；',
          '   （3）伴随症状：记录伴随症状及其与主要症状的关系，并写有鉴别诊断意义的阴性症状（以共享阴性体征/资料为准）；',
          '   （4）发病以来诊治经过及结果：入院前在院内、外接受的检查、诊断与治疗经过及效果，患者提供的外院药名、诊断和手术名称加双引号“”以示区别；',
          '   （5）发病以来一般情况：精神状态、睡眠、饮食食欲、大小便、体重变化；',
          '   （6）与本次疾病虽无紧密关系但仍需治疗的其他疾病情况（如有）在现病史后另起一段写。现病史不得写成入院记录格式外的“拟诊讨论”或出院小结口吻。',
          '4. 既往史：依次写既往一般健康状况、疾病史（含慢性病及重要既往病史发生时间与诊治）、传染病史、预防接种史（未知可如实简写“预防接种史不详”或不杜撰细节）、手术外伤史、输血史、食物或药物过敏史。过敏史必须与共享过敏史完全一致：有过敏写清过敏药物/食物名称与表现（如已知），无过敏史规范写“否认食物及药物过敏史”，不得把有过敏写成否认。',
          '5. 个人史、婚育史（月经史）、家族史：',
          '   （1）个人史：出生地及长期居留地、生活习惯及有无烟/酒/药物嗜好（年限与量仅按共享资料写，未给量不编造）、职业与工作条件及工业毒物/粉尘/放射性物质接触史；',
          '   （2）婚育史：婚姻状况、结婚年龄（未提供不编数字）、配偶健康状况、子女情况；女性患者写月经史（初潮年龄、行经期天数/间隔天数、末次月经时间或闭经年龄、月经量与痛经及生育情况，未提供项用“—”概括不编造）；',
          '   （3）家族史：父母、兄弟姐妹健康状况，有无与患者类似疾病及家族遗传倾向疾病（按共享家族史写）。',
          '6. 体格检查：首行写“体格检查 T ××℃　P ××次/分　R ××次/分　BP ××/××mmHg”（T/P/R/BP数值必须与共享生命体征完全一致），随后按系统循序分段书写：一般情况（发育、营养、神志、体位、面容表情、查体合作程度）、皮肤黏膜、全身浅表淋巴结、头部及其器官、颈部（甲状腺、气管、颈部血管）、胸部（胸廓、肺部、心脏、血管）、腹部（肝、脾、肠鸣音等）、直肠肛门、外生殖器、脊柱、四肢、神经系统（生理反射、病理反射）。共享阳性体征必须写成阳性不得改成否认，共享阴性鉴别体征不得写成阳性；未查项目可规范写“未查”（如直肠肛门、外生殖器），不得凭空写“正常”。',
          '7. 专科情况：根据专科需要写专科特殊体征（如共享有专科阳性/阴性体征则单独列出；无则不另编专科数据）。',
          '8. 辅助检查：分类并按检查时间顺序写入院前与本次疾病相关的主要检查及其结果（项目、报告日期YYYY-MM-DD、关键数值与单位或影像结论），数值与共享辅助检查/检验库完全一致；系其他医疗机构所作检查，写明该机构名称及检查号（未提供机构或检查号时如实写“外院检查”并不编造假号码，严禁编造检查号）。未查项目不写成已查。',
          '9. 初步诊断：写“初步诊断：”，多项诊断按主次分明排列（第一主诊断列第一行/第一项，其后依次其他诊断），诊断用规范全称；主诊断必须与共享第一主诊断一致，不得把鉴别疾病写成主诊断。',
          '10. 落款：文末单独一行“医师签名：________”（下划线留白，不编造医师姓名，不写“请补充”）。'
        ].join('\n'),
        checks: [
          '一般情况10项、主诉、现病史5要素、既往史（含明确过敏史）、个人/婚育/月经/家族史、全身体格检查（T/P/R/BP居首）、专科情况（按需）、辅助检查（外院注明机构与检查号）、初步诊断（主次分明）、医师签名栏十项要素齐全。',
          '入院记录只写入院时点的客观资料与初步诊断，不写成首次病程的“拟诊讨论”三段式或三级查房记录格式。'
        ].join('\n')
      };
    }

    if (k === 'first') {
      return {
        law: [
          '《病历书写基本规范》（卫医政发〔2010〕11号）第22条第（一）项：首次病程记录是患者入院后由经治医师或值班医师书写的第一次病程记录，应当在患者入院8小时内完成（记录时间须晚于入院时间且不超8小时，若与提供时间冲突以如实记录为准）。',
          '法定三大内容：①病例特点；②拟诊讨论（诊断依据及鉴别诊断，含对下一步诊治措施的分析）；③诊疗计划（具体的检查及治疗措施安排）。'
        ].join('\n'),
        structure: [
          '1. 第一行写“首次病程记录”，第二行写记录时间（YYYY-MM-DD HH:mm，取表单记录时间或原正文时间，不编时间）。',
          '2. “一、病例特点”：在对病史、体格检查和辅助检查进行全面分析、归纳、整理后概括写出本病例特征，切忌大段照抄现病史流水账。须按条理写出：',
          '   （1）患者一般特点与起病特征（如性别、年龄段特点、起病缓急、病程长短、主要诱因）；',
          '   （2）阳性症状病史要点及有鉴别诊断意义的阴性症状（如主要症状的部位、性质、伴随症状与关键阴性伴随症状）；',
          '   （3）体格检查阳性体征及具鉴别意义的阴性体征（含T/P/R/BP关键数值，与共享生命体征一致，可归纳重点不逐项背正常套话）；',
          '   （4）辅助检查主要阳性发现（检查项目、报告时间YYYY-MM-DD、关键数值/结果，仅引用共享或表单已提供的真实结果，未查写未提供不编造）。',
          '3. “二、拟诊讨论”：',
          '   （1）初步诊断：明确列出，第一主诊断与共享主诊断完全一致，多项诊断主次分明（可按1. 2. 列于本小节首段）；',
          '   （2）诊断依据：围绕第一主诊断，从①病史与症状特点、②体格检查阳性/阴性体征、③辅助检查阳性结果三个方面逐条对应归纳支持初步诊断的依据，做到每条诊断依据都能在病例特点中找到对应事实；',
          '   （3）鉴别诊断及分析：结合本病例特点列出1～3个需重点鉴别的具体疾病（规范全称），逐一写明该病的典型特点、与本例的不符之处或尚需排除的理由、拟采取何种针对性检查予以鉴别（不得只罗列病名而无分析，也不得编造“不考虑任何其他疾病”等绝对化语句）；若提供资料含明确鉴别诊断，优先保留并规范其分析；',
          '   （4）下一步诊治措施分析：对患者病情严重程度、是否存在并发症/危重风险进行评估，并简述明确诊断与制定治疗方案的诊治思路。',
          '4. “三、诊疗计划”：提出具体、可执行的检查及治疗措施安排——',
          '   （1）检查计划：按鉴别与评估需要列具体检查项目（如血常规、尿常规、生化、凝血、心电图、胸部影像等，优先与表单/共享已拟定计划一致，不写笼统“完善相关检查”一句话了事）；',
          '   （2）治疗措施：护理级别、饮食与休息/监护要求、具体治疗原则与用药方案（优先写表单/共享在用药的名称、剂量、频次、途径；未提供剂量不得编造数字，可写“××类药物（具体剂量按医嘱核对）”或直接写药品通用名与给药途径频次，忌凭空编mg数）；严格避用过敏药物；',
          '   （3）病情观察与沟通安排：观察重点指标、需要复查的项目及向患者/家属告知病情与风险、知情同意沟通安排。',
          '5. 落款：文末单独一行“医师签名：________”。'
        ].join('\n'),
        checks: [
          '必须严格具备“一、病例特点”“二、拟诊讨论”“三、诊疗计划”三大规范板块，且拟诊讨论内同时含初步诊断、三维诊断依据、鉴别诊断分析和下一步诊治分析。',
          '病例特点是归纳特征而非整段复制现病史；诊断依据须与病例特点一一对应，检验数值、生命体征、诊断、过敏史不与共享数据冲突。'
        ].join('\n')
      };
    }

    if (k === 'att') {
      var firstBlock = ctx.isFirstAtt ? [
        '【本篇特别定性：本篇为该患者首次主治医师查房记录】依第22条第（三）项须在入院后48小时内完成，除病情记录外必须完整具备以下4项法定内容：①查房医师的姓名、专业技术职务（主治医师）；②补充的病史和体征（写明主治医师补充问诊、查体所获得的阳性发现或重要阴性体征；若确无新增补充，须规范写“补充询问病史及体格检查，未见明显新增阳性体征”）；③诊断依据与鉴别诊断的分析（紧扣主诊断从病史、体征、辅助检查逐条分析诊断依据，并列出需鉴别的疾病及具体鉴别理由）；④诊疗计划（具体检查与治疗医嘱安排）。'
      ] : [
        '【本篇特别定性：本篇为主治医师日常查房记录】依第22条第（三）项，重点写全：①查房医师姓名与专业技术职务（主治医师）；②患者目前病情变化、查体复核与补充病史/体征；③对病情、诊断与鉴别诊断、当前治疗措施疗效的分析及下一步诊疗意见；④医嘱更改及理由（若有调整）。'
      ];
      return {
        law: [
          '《病历书写基本规范》第22条第（二）项（日常病程格式与时间要求）及第（三）项（上级医师查房记录）：主治医师首次查房记录应于患者入院48小时内完成，内容包括查房医师姓名、专业技术职务、补充的病史和体征、诊断依据与鉴别诊断的分析及诊疗计划等；主治医师日常查房内容包括查房医师姓名、专业技术职务、对病情的分析和诊疗意见等。',
          '上级医师查房记录是上级医师查房时对患者病情、诊断、鉴别诊断、当前治疗措施疗效的分析及下一步诊疗意见的记录，不得写成无上级医师查房要素的普通流水账病程。'
        ].join('\n') + '\n' + firstBlock.join('\n'),
        structure: [
          '1. 时间标题行：第一行规范写“YYYY-MM-DD HH:mm 主治医师查房记录”（取表单/原正文记录时间；若原正文已有规范时间标题行予以保留并规范，时间为24小时制精确到分钟；第一行也可按传统格式写“首次病程后查房记录”，但优先保持“日期时间＋主治医师查房记录”标准样式）。',
          '2. 主查医师信息与查房方式（正文首段开头）：写明“今日随/由[主查医师姓名，未提供则写下划线“____”不编造姓名]主治医师（专业技术职务：主治医师）查房”，可简述查房时患者一般状态。',
          '3. 病史补充与病情变化：写患者当前主要症状变化（缓解/加重/新发症状）、饮食睡眠大小便等一般情况，以及主治查房补充询问的病史与查体新发现的阳性/重要阴性体征（与原正文和共享阳性体征一致，不得把阳性改成否认）。',
          '4. 查体与辅助检查：列出本次查房重点体格检查结果（生命体征以共享/原正文为准）及近期重要辅助检查结果（项目、日期、关键数值/结论）；对异常检验结果逐项结合病情分析其临床意义与动态变化趋势。',
          '5. 主治医师分析意见（核心段落）：',
          '   - 诊断与诊断依据分析：围绕第一主诊断（与共享主诊断一致）结合上述病情、体征与检验结果进行针对性临床分析；',
          '   - 鉴别诊断分析：首次主治查房必须写鉴别疾病与鉴别理由；日常查房在诊断变更或诊断仍不明时展开鉴别分析；',
          '   - 当前治疗措施疗效评价：评价目前在用药物/治疗方案的效果及有无不良反应；',
          '   - 若为首次主治查房，将补充病史和体征、诊断依据与鉴别诊断分析清晰归入相应段落，不遗漏。',
          '6. 诊疗计划与医嘱处理：写明主治医师下一步诊疗意见——具体检查计划、治疗方案/医嘱更改及更改理由、观察注意事项；若提及上级医师查房指示的落实，仅按已提供事实写，不虚构“主任指示”。',
          '7. 落款：文末保留规范签名栏，如“上级医师签名：________　记录医师签名：________”或“医师签名：________”（保留原稿规范签名形式，下划线留白不编姓名）。'
        ].join('\n'),
        checks: [
          '必须体现“主治医师查房记录”属性：有查房医师姓名（未给留白线）与专业技术职务（主治医师）、病情/体征变化与补充、辅助检查及疗效分析、诊疗意见。',
          '首次主治查房须另具备：补充的病史和体征、诊断依据与鉴别诊断分析、诊疗计划四要件；不得误写成首次病程的“病例特点”标题格式，也不得写成副主任/主任医师查房。'
        ].join('\n')
      };
    }

    if (k === 'sen') {
      var st = info.doctorTitle || info.senTitle || '副主任医师';
      var isDir = st === '主任医师';
      return {
        law: [
          '《病历书写基本规范》（卫医政发〔2010〕11号）第22条第（三）项：科主任或具有副主任医师以上专业技术职务任职资格医师查房的记录，内容包括查房医师的姓名、专业技术职务、对病情的分析和诊疗意见等。',
          '第22条（二）关于病程记录的一般内容要求（病情变化、重要辅助检查结果及临床意义、上级医师查房意见、诊疗措施及效果、医嘱更改及理由、向患方告知重要事项等）同样适用于本篇格式与时间规范。'
        ].join('\n'),
        structure: [
          '1. 时间标题行：第一行写“YYYY-MM-DD HH:mm ' + st + '查房记录”（取原正文/表单时间与标题级别；本级别为' + st + '，严禁把“主任医师”写成“副主任医师”或反过来，也不要笼统写成“日常病程记录”）。',
          '2. 主查医师姓名与专业技术职务（正文开头写明）：如“今日' + st + '[姓名留白线“____”，原正文有真实姓名则保留]（专业技术职务：' + st + '）查房”，科主任查房可如实写“科主任（' + st + '）”但仅在有资料支持时写。不得编造医师姓名。',
          '3. 病情汇报与查体复核：简明写目前患者症状、体征变化（突出病情关键点，不整段照抄入院记录），及' + st + '复核查体的重要阳性与阴性体征、生命体征变化。',
          '4. 辅助检查结果及临床意义分析：列出重要检验/影像等结果（报告日期与数值以原正文/共享数据为准），对关键异常结果结合诊断进行' + st + '层面的临床判读。',
          '5. ' + st + '病情分析与诊断意见（本篇核心重点，须体现高级别医师水平，避免泛泛套话）：',
          '   （1）对病情的总体评估与临床特点提炼（病因/诱因、病理生理或疾病分期严重程度判断，仅作有依据的临床推理）；',
          '   （2）对目前诊断是否明确、诊断依据是否充分及鉴别诊断的分析意见（主诊断与共享主诊断一致；若原正文已明确修正诊断，保留修正后诊断并写明修正依据）；',
          '   （3）对当前治疗措施疗效及存在问题的评价。',
          '6. ' + st + '诊疗意见与指示（下一步计划）：明确提出' + st + '的诊疗决定与医嘱指示——治疗方案调整及理由（增停药物、检查项目安排及目的）、特殊检查/治疗或会诊指征判断、需要密切观察的指标与风险预警、向患方告知的重要事项；只写有资料依据的措施，未提供的药物剂量不编造。',
          '7. 既有分析结论保留：若原正文已含“异常检验中心库推理分析”“新增用药分析”结论，应将其以' + st + '查房分析语句自然保留于第4～6段中，不整段丢失。',
          '8. 落款：文末单独写规范签名栏（保留原稿形式或写“上级医师签名：________　记录医师签名：________”/“医师签名：________”，下划线留白不编姓名）。'
        ].join('\n'),
        checks: [
          '标题与正文职务层级准确对应' + st + '（副主任医师以上任职资格），具备查房医师姓名（未给留白）与专业技术职务、病情分析与诊疗意见法定核心要素。',
          '严禁凭空把其他文书未提供的段落/OCR素材大段复制进来充数；正文时间、生命体征、检验数值、诊断与共享数据不冲突。'
        ].join('\n')
      };
    }

    if (k === 'plain') {
      return {
        law: [
          '《病历书写基本规范》（卫医政发〔2010〕11号）第22条第（二）项：日常病程记录（普通病程记录）是指对患者住院期间诊疗过程的经常性、连续性记录，由经治医师书写（实习/试用期医务人员书写时须由经治医师审签）。',
          '格式铁律：首先标明记录时间（具体到分钟，24小时制），另起一行记录具体内容。病危每天至少1次、病重至少2天1次、病情稳定至少3天1次。'
        ].join('\n'),
        structure: [
          '1. 第一行写记录时间“YYYY-MM-DD HH:mm”（年月日用阿拉伯数字，时间具体到分钟，取原正文/表单记录时间；可在此行后加“日常病程记录”或另起一行写正文，符合软件原格式优先——若原正文首行是“日常病程记录”标题，保留标题并在下一行写记录时间）。',
          '2. 病情变化情况：写患者当前主诉、症状改善或加重情况、有无新出现症状、精神状态、饮食、睡眠、大小便及一般情况（以原正文/共享数据为准，不编造“睡眠好、大小便正常”等未提供的套话——若原稿已有且无冲突可保留）。',
          '3. 体格检查与重要辅助检查结果及临床意义：写本次重点查体（T/P/R/BP与阳性体征与共享/原正文一致）和重要辅助检查结果（项目、报告日期、关键数值或影像结论），并说明其对当前诊断与治疗的临床意义。',
          '4. 医师分析讨论意见：结合病情变化与检查结果分析目前病情状态、治疗反应与存在问题；上级医师近期有明确查房意见且已在资料中给出时如实承接（未提供不得虚构“某主任指示”）；有会诊意见时引用会诊结论（无则不写）。',
          '5. 所采取的诊疗措施、效果与医嘱更改及理由：写目前采取的治疗/处置措施及效果评价、不良反应观察，若调整医嘱写明更改内容与理由。',
          '6. 向患者及其近亲属告知的重要事项：按实际资料写已告知的病情、注意事项、风险或检查治疗配合事项（无特别新增告知时规范简写，不编造患方已签署某同意书的事实）。',
          '7. 落款：文末单独一行“医师签名：________”（经治医师签名栏，下划线留白，不编造姓名）。'
        ].join('\n'),
        checks: [
          '首先标明记录时间、另起一行写具体内容；内容围绕普通病程法定八要素组织，语气为经治医师日常病情记录。',
          '不要套用上级医师查房专属格式（不硬加“主查医师姓名、专业技术职务”栏、不写“主治医师查房记录”标题），也不写成首次病程的“病例特点/拟诊讨论”结构。'
        ].join('\n')
      };
    }

    // ===== 各类沟通记录 =====
    if (k === 'talk') {
      return {
        law: [
          '《病历书写基本规范》第10条（知情同意书签署主体规则）、《医疗纠纷预防和处理条例》第13条及《民法典》第1219条：向患者说明病情和医疗措施，具体说明医疗风险、替代医疗方案并取得【明确同意】；不能或者不宜向患者说明的，应当向患者的近亲属说明并取得其明确同意（患者不具备完全民事行为能力由法定代理人签字；因病无法签字由授权人员签字）。',
          '《民法典》第1220条（紧急抢救生命垂危患者不能取得患方意见时经医疗机构负责人或授权负责人批准可立即实施相应医疗措施）、第1224条（患者或近亲属不配合符合诊疗规范诊疗的相应责任）。'
        ].join('\n'),
        structure: [
          '1. 标题与基本信息：第一行写“病情告知谈话记录”（若为入院首次沟通可保留原正文“第一次谈话记录/入院沟通记录”标题称谓但内容按本规范齐全），随后一行写明：谈话时间（YYYY-MM-DD HH:mm，24小时制精确到分钟）、谈话地点、患者姓名、性别、年龄、科别。',
          '2. 医患双方参与人员与签字主体资格：写明谈话医师（姓名未提供留白线“____”，不编造姓名）、患方谈话对象姓名、与患者关系及身份（患者本人 / 法定代理人 / 授权代理人 / 近亲属，以提供资料为准）；若谈话对象非患者本人，必须写明原因（如“患者不具备完全民事行为能力”或“患者因病无法签字/不宜向患者本人说明病情”或“患者已授权委托××”——严格按提供的原因写，未提供具体原因时写规范通用原因不编造特殊情节）。',
          '3. 目前诊断：规范写出目前诊断（第一主诊断与共享主诊断完全一致；多项时主次分明）。',
          '4. 病情摘要与严重程度评估：结合现病史、生命体征、阳性体征及关键辅助检查结果，用客观清楚的语言概括患者目前病情与病情轻重评估（既不轻描淡写也不恐吓性夸大）。',
          '5. 拟采取的诊疗措施及必要性、预期获益：具体说明拟行检查、治疗与用药方案（药物名称以资料为准，剂量未提供不编造）、实施目的与预期获益。',
          '6. 具体医疗风险、可能发生的并发症及预后：逐项写明本患者本次拟行措施与疾病本身的具体医疗风险、常见与严重并发症（须与具体诊疗项目匹配，不得只写“存在一定风险”空话，也不得绝对化保证安全），以及不积极治疗可能的预后。',
          '7. 替代医疗方案及其利弊（法定必写项，《民法典》第1219条）：列出至少一种合理可行的替代诊疗路径，比较其利弊与适用条件（不得写“无替代方案”敷衍，确无更优替代时说明当前方案的不可替代性及原因）。',
          '8. 不实施拟行诊疗措施的风险与后果：说明若患方不接受本方案，病情可能进展、延误治疗甚至危及生命等具体后果。',
          '9. 患方提问与医师解答（如原稿/资料有沟通问答如实保留润色；无原问答时可按患方通常关切规范简写沟通要点，但不虚构患方说过特殊承诺）。',
          '10. 患方明确意见（法定关键）：必须明确写成以下符合事实的一种，严禁含糊只写“已知情”——',
          '   - 同意：「患方意见：经充分理解上述病情、诊疗措施、医疗风险及替代方案后，明确表示同意（“明确同意”）接受上述诊疗措施。」（与表单/原稿患方态度一致时）；',
          '   - 拒绝：「患方意见：已充分告知拒绝上述诊疗措施可能导致病情恶化、严重并发症甚至死亡等具体风险与后果，患方仍明确表示拒绝接受上述诊疗措施，并自愿承担相应后果。」（仅当原稿/表单为患方拒绝时写此分支，严禁把拒绝改写成同意）；',
          '   - 紧急抢救暂不能取得患方意见：仅当原稿/表单明确标注此情形时写「因抢救生命垂危患者等紧急情况，暂不能取得患者或其近亲属意见，经医疗机构负责人（或授权的负责人）[姓名以提供为准，未提供留白线]批准，立即实施相应医疗措施（《民法典》第1220条）。」。',
          '11. 医患双方签名栏（法定要件，下划线留白，不编姓名）：',
          '   “患者（或法定代理人/被授权人/近亲属）签名：____________　与患者关系：________”',
          '   “谈话医师签名：____________　日期时间：YYYY-MM-DD HH:mm”（日期时间与正文谈话时间一致）。',
          '12. 文末规范提示（一行即可，不展开法律条文说教）：「注：依法须另行签署书面知情同意书原件的特殊检查、特殊治疗、手术、麻醉、输血等项目，须另行规范签署同意书原件，本记录不替代法定同意书原件。」'
        ].join('\n'),
        checks: [
          '具备时间地点、患者与患方对象身份及关系（非本人说明原因）、目前诊断、病情摘要与严重程度、拟行措施及必要性、具体风险与并发症、替代方案利弊、不实施后果、患方明确意见（同意/拒绝/紧急批准三选一与事实一致）和医患双方签名日期栏。',
          '严禁把患方拒绝诊疗写成同意配合；严禁用“患方已知情同意”一句空泛语代替具体风险与替代方案告知内容。'
        ].join('\n')
      };
    }

    if (k === 'consent') {
      return {
        law: [
          '《病历书写基本规范》第10条、第27条及《医疗纠纷预防和处理条例》第13条、《民法典》第1219条：特殊检查、特殊治疗同意书内容包括特殊检查、特殊治疗项目名称、目的、可能出现的并发症及风险、患者签名、医师签名等；且按民法典第1219条及条例第13条还须具体说明医疗风险、替代医疗方案等情况并取得【明确同意】（需要书面同意的须取得书面明确同意）。',
          '向近亲属/代理人说明的条件与签署主体严格按规范第10条执行。'
        ].join('\n'),
        structure: [
          '1. 标题与告知时间：第一行写原正文规范标题（如“特殊检查/治疗知情告知记录”或“特殊检查（特殊治疗）知情同意书”），下一行写告知日期时间（YYYY-MM-DD HH:mm）。',
          '2. 患者与被告知人信息：患者姓名、性别、年龄、科别（及病案号若已提供，未提供写“—”不编造）、目前诊断（与共享主诊断一致）；被告知人姓名及身份（患者本人/近亲属/法定代理人/被授权人，与患者关系），若向近亲属或代理人说明须写明不能或不宜向患者本人说明的原因。',
          '3. 特殊检查/治疗项目名称、实施指征与目的：准确写全拟行项目名称，说明患者当前病情（结合共享病情摘要）与实施该项目的具体指征、目的及预期获益。',
          '4. 可能出现的并发症及具体医疗风险：按该项目逐项写明具体风险与并发症（结合患者基础病与过敏史提示额外风险），禁止笼统一句“有风险”或绝对化保证。',
          '5. 替代医疗方案及优缺点（法定说明内容）：写明可替代的保守/其他检查治疗方式及各自优缺点。',
          '6. 不实施本检查/治疗的风险与可能后果。',
          '7. 患方明确意见：明确写“患者（或近亲属/代理人）意见：经具体告知上述风险、替代方案及不实施后果后，明确同意实施该特殊检查/特殊治疗”（若原稿为患方不同意，则如实写不同意，不得篡改意愿；紧急抢救经批准情形按资料写民法典1220批准说明）。',
          '8. 医患签名与日期栏（下划线留白不编姓名）：',
          '   “患者（或法定代理人/近亲属）签名：____________　关系：________　是否明确同意：________”',
          '   “医师签名：____________　日期：____年__月__日 __时__分”（或具体已给日期时间）。',
          '9. 末行规范提示一句：“需签署独立书面知情同意书原件的特殊检查/特殊治疗项目，须另行规范签署同意书原件。”'
        ].join('\n'),
        checks: ['项目名、目的、具体并发症与风险、替代方案、不实施后果、明确同意、患者签名、医师签名及日期8要件齐全；患方身份与签字主体合规。'].join('\n')
      };
    }

    if (k === 'bloodConsent') {
      return {
        law: [
          '《病历书写基本规范》第26条（注意：输血治疗知情同意书为第26条）、第10条：输血治疗知情同意书是指输血前经治医师向患者告知输血相关情况并由患者签署是否同意输血的医学文书。',
          '第26条法定内容：患者姓名、性别、年龄、科别、病案号、诊断、输血指征、拟输血成分、输血前有关检查结果、输血风险及可能产生的不良后果、患者签署意见并签名、医师签名并填写日期。'
        ].join('\n'),
        structure: [
          '1. 第一行写“输血治疗知情同意书”，随后写患者姓名、性别、年龄、科别、病案号（未提供写“—”或留白线不编号码）及告知日期时间。',
          '2. 诊断与输血指征：写临床诊断（与共享主诊断一致），结合患者血红蛋白/血常规、失血量、凝血功能或临床症状（以已提供数据为准）说明输血指征；未给具体检验值不编数字。',
          '3. 拟输血成分与输血前有关检查结果：写明拟输注血液成分（如去白细胞悬浮红细胞、新鲜冰冻血浆、单采血小板、冷沉淀等，以资料为准，不编造输注量数字），以及输血前血型（ABO、RhD）、交叉配血、感染筛查等检查结果——仅写已提供/已完成的真实结果，未提供项目写“输血前按规程完成血型复核、交叉配血及输血相关感染指标检测”，不得伪造“结果正常”数值。',
          '4. 输血目的与必要性：说明纠正贫血/改善组织供氧/补充凝血因子等治疗目的（按成分对应）及预期获益。',
          '5. 输血风险及可能产生的不良后果（逐项客观具体写明）：①急性输血反应（发热反应、过敏反应、急性溶血反应、循环超负荷、输血相关急性肺损伤、细菌污染反应等）；②迟发性输血反应（迟发性溶血、输血后紫癜、铁过载等按适用情形）；③经血传播疾病风险（客观说明虽经严格筛查仍存在窗口期极低的乙肝、丙肝、梅毒、艾滋病等经血传播疾病残余风险，科学表述不恐吓）。',
          '6. 替代方案及不输血后果：说明可行的替代措施（如符合指征时的自体输血、促红细胞生成素等药物治疗）及其局限；说明不输血可能导致贫血加重、组织缺氧、凝血障碍加重甚至危及生命的后果。',
          '7. 患者明确签署意见（二选一按原稿/资料事实写）：「患者意见：经告知输血风险与替代方案后，明确同意接受输血治疗。」或「患者意见：已告知不输血风险，明确不同意输血治疗。」（拒绝时不得改写成同意）。',
          '8. 签名与日期栏（严格齐全）：',
          '   “患者签名：____________（或法定代理人/近亲属签名：____________　关系：________）”',
          '   “医师签名：____________　填写日期：____年__月__日 __时__分”。'
        ].join('\n'),
        checks: ['含第26条全部11项法定要素：姓名、性别、年龄、科别、病案号、诊断、输血指征、拟输血成分、输血前有关检查结果、输血风险及不良后果、患者签署意见并签名＋医师签名并填写日期。', '不编造血型、Hb数值或传染病筛查阴性结果。'].join('\n')
      };
    }

    if (k === 'surgConsent') {
      return {
        law: [
          '《病历书写基本规范》第24条及《医疗纠纷预防和处理条例》第13条、《民法典》第1219条：手术同意书是指手术前经治医师向患者告知拟施手术的相关情况并由患者签署是否同意手术的医学文书。',
          '第24条法定内容：术前诊断、手术名称、术中或术后可能出现的并发症、手术风险、患者签署意见并签名、经治医师和术者签名等（结合民法典1219还须具体说明替代医疗方案并取得明确同意）。'
        ].join('\n'),
        structure: [
          '1. 标题与患者信息：第一行“手术同意书”，写明患者姓名、性别、年龄、科别、病案号（未给留白）与告知日期时间。',
          '2. 术前诊断与手术指征：术前诊断（与共享/提供诊断一致）及拟行手术名称（全称，含部位与方式以资料为准）、手术必要性。',
          '3. 拟施麻醉方式与术前准备要点：按提供资料写拟行麻醉方式（未给不编造具体麻醉药剂量），简述术前评估与准备。',
          '4. 术中或术后可能出现的并发症与手术风险（具体写明）：与本手术部位/方式直接相关的常见与严重风险（如出血、感染、邻近器官组织损伤、术后功能障碍、深静脉血栓、心脑血管意外、麻醉相关风险及需要二次手术的可能等，按项目针对性列写），并结合患者基础病说明个体风险。',
          '5. 替代医疗方案及利弊：列出非手术/保守治疗或其他手术方式替代方案及优缺点，并写明不实施手术的可能后果。',
          '6. 患者明确意见：写明明确同意或不同意接受手术的意见（与原稿事实一致，拒绝不改写同意）。',
          '7. 签名栏（第24条法定齐全）：',
          '   “患者签署意见：________　患者签名：____________（近亲属/代理人签名：________　关系：________）”',
          '   “经治医师签名：____________　术者签名：____________　日期时间：____年__月__日 __时__分”。'
        ].join('\n'),
        checks: ['含术前诊断、手术名称、术中/术后并发症、手术风险、替代方案、患者签署意见并签名、经治医师签名、术者签名及日期时间，不编造术者姓名。'].join('\n')
      };
    }

    if (k === 'anesConsent') {
      return {
        law: [
          '《病历书写基本规范》第25条：麻醉同意书是指麻醉前医师向患者告知拟施麻醉的相关情况并由患者签署是否同意麻醉意见的医学文书。',
          '第25条法定内容：患者姓名、性别、年龄、病案号、科别、术前诊断、拟行手术方式、拟行麻醉方式、患者基础疾病及可能对麻醉产生影响的特殊情况、麻醉中拟行的有创操作和监测、麻醉风险及可能发生的并发症和意外情况、患者签署意见并签名、麻醉医师签名并填写日期。'
        ].join('\n'),
        structure: [
          '1. 标题与一般信息：第一行“麻醉同意书”，写明患者姓名、性别、年龄、病案号、科别（未给写“—”留白）及告知日期时间。',
          '2. 术前诊断与拟行手术方式：均按原稿/共享资料写，未提供不编造。',
          '3. 拟行麻醉方式：明确写出拟实施麻醉方式（如全身麻醉、椎管内麻醉、神经阻滞麻醉等，以资料为准），并简述麻醉目的。',
          '4. 患者基础疾病及可能对麻醉产生影响的特殊情况：结合共享病史写高血压、糖尿病、心肺疾病、气道异常、过敏史等（仅写有资料支持的病史；无则写“术前已核查患者过敏史及重要脏器功能”等客观表述，不编造心脏彩超结果）。',
          '5. 麻醉中拟行的有创操作和监测：按拟行麻醉方式写常规监测（心电、血压、脉搏血氧饱和度等）与可能的有创操作（如气管插管、动静脉穿刺置管等，仅在适应情形写，与麻醉方式匹配，未给则写“根据术中需要按规范实施相应监测与操作”）。',
          '6. 麻醉风险、可能发生的并发症及意外情况：针对所写麻醉方式具体列写（如全麻误吸、呼吸道梗阻、困难插管、心肺功能抑制、术后苏醒延迟、恶心呕吐；椎管内麻醉低血压、尿潴留、硬膜外血肿、神经损伤、全脊麻；神经阻滞局麻药中毒、邻近神经血管损伤等——不得把椎管内专属并发症硬套给全身麻醉而不加区分），以及术中术后抢救配合说明。',
          '7. 替代麻醉方式与患者明确意见：简述可行的替代麻醉方式利弊，写患者明确签署意见（同意/不同意按原稿）。',
          '8. 签名与日期栏：',
          '   “患者（或法定代理人）签署意见：________　签名：____________”',
          '   “麻醉医师签名：____________　填写日期：____年__月__日 __时__分”。'
        ].join('\n'),
        checks: ['严格具备第25条全部法定要素，麻醉风险与所写麻醉方式一致，含麻醉医师签名与日期。'].join('\n')
      };
    }

    if (k === 'deathNotice') {
      var lvl = /病重/.test(info.title) ? '病重通知书' : '病危（重）通知书（按原稿写“病危通知书”或“病重通知书”）';
      return {
        law: [
          '《病历书写基本规范》第28条：病危（重）通知书是指因患者病情危、重时，由经治医师或值班医师向患者家属或关系人告知病情，并由患方签名的医疗文书。',
          '第28条法定内容：患者姓名、性别、年龄、科别，目前诊断及病情危重情况，患方签名、医师签名并填写日期；一式两份，一份交患方保存，另一份归病历中保存。'
        ].join('\n'),
        structure: [
          '1. 第一行写规范标题（按原稿级别写“病危通知书”或“病重通知书”，若原稿未分级别按提供的通知书级别写），并写患者姓名、性别、年龄、科别（科别取共享患者科室）。',
          '2. 告知日期时间：写明向患方告知的具体日期时间（YYYY-MM-DD HH:mm，与资料时间一致，不编造）。',
          '3. 目前诊断：规范写出目前诊断（主诊断与共享第一主诊断一致）。',
          '4. 病情危重情况（核心，具体客观）：根据原稿/共享的生命体征、意识状态、阳性体征与关键辅助检查/检验结果，具体描述患者目前危重表现及累及的脏器功能（如呼吸衰竭、循环休克、严重电解质紊乱等——仅写有数据/原稿支持的临床情况，未提供的血气/乳酸等具体数值绝不编造），并明确说明病情的危重程度与可能预后（如病情可能进一步恶化，随时出现呼吸心跳骤停、多器官功能衰竭甚至死亡的风险——按病危/病重级别措辞匹配，病重不得夸大为“即刻死亡”）。',
          '5. 当前及拟采取的抢救与监护措施：写已采取/拟采取的监护、氧疗、用药与生命支持措施（药名剂量仅以提供资料为准）及向患方说明需要配合的事项（如签署相关抢救/特殊治疗同意书、保持联系方式畅通、需要时配合转ICU等，按资料写不虚构患方已同意某创操作）。',
          '6. 患方意见栏（如原稿有患方表态如实保留；未提供可写“已向患方告知上述病情危重情况”客观表述，不虚构患方承诺）。',
          '7. 签名与日期栏（第28条必备，下划线留白）：',
          '   “患方签名：____________　与患者关系：________”',
          '   “医师签名：____________　日期：____年__月__日 __时__分”。',
          '8. 末行一句规范归档说明：“本通知书一式两份，一份交患方保存，另一份归入病历保存。”'
        ].join('\n'),
        checks: ['严格含姓名、性别、年龄、科别、目前诊断、具体病情危重情况、患方签名、医师签名并填写日期；危重描述有客观依据，不编造未提供的数值。'].join('\n')
      };
    }

    if (k === 'discharge') {
      return {
        law: ['《病历书写基本规范》第22条（二十）：出院记录应于出院后24小时内完成，含入院日期、出院日期、入院情况、入院诊断、诊疗经过、出院诊断、出院情况、出院医嘱、医师签名9项。'].join('\n'),
        structure: [
          '1. 标题“出院记录”，依次分段：入院日期、出院日期、入院情况、入院诊断、诊疗经过（按时间概括检查、治疗、手术用药变化与疗效，关联病程，逻辑连贯）、出院诊断（若与入院初步诊断有修正，诊疗经过中须体现修正依据）、出院情况（症状体征及末次重要复查结果）、出院医嘱（出院带药用法用量以共享/资料为准，不编造剂量；复诊随访与注意事项）。',
          '2. 文末“医师签名：________”。'
        ].join('\n'),
        checks: ['出院9项要素齐全，诊断与治疗经过逻辑自洽。'].join('\n')
      };
    }

    // 通用沟通/告知/知情记录兜底（确保“各种沟通记录”均有规范结构）
    if (k === 'commGeneric') {
      return {
        law: [
          '《病历书写基本规范》第10条（知情同意签署主体）、《医疗纠纷预防和处理条例》第13条及《民法典》第1219条（向患者说明病情和医疗措施，具体说明医疗风险、替代医疗方案并取得明确同意；不能或不宜向患者说明的向近亲属说明并取得明确同意）、第1220条（紧急抢救批准）及第1224条（患方不配合诊疗的情形）。'
        ].join('\n'),
        structure: [
          '1. 第一行写规范文书标题（保留原稿“' + info.title + '”标题属性，或按沟通主题规范命名），写明沟通/告知日期时间（YYYY-MM-DD HH:mm，精确到分钟）、地点、患者姓名、性别、年龄、科别。',
          '2. 沟通双方与主体资格：沟通医师姓名（未提供留白线不编造）与专业技术职务（如有）；患方沟通对象姓名、与患者关系及身份（本人/法定代理人/被授权人/近亲属）；非患者本人时写明法定原因。',
          '3. 目前诊断（与共享主诊断一致）及病情客观摘要与严重程度评估（引用已给生命体征与检查要点）。',
          '4. 拟沟通的诊疗/处理措施（或具体沟通事项，如药物调整、检查结果异常、院际转诊、特殊护理、风险预警等）及其必要性、目的与预期获益（与原稿沟通主题高度贴合，不写成千篇一律的模板）。',
          '5. 具体医疗风险、可能并发症或不良后果：逐项写明与本沟通事项直接相关的具体风险（不得只写“风险自负”等推诿或空话），及不实施建议措施的可能后果。',
          '6. 替代方案及利弊：针对本沟通主题给出合理替代路径比较；若属于单纯告知事项无替代医疗方案，须写清可选择的处置路径与注意事项而非机械留空。',
          '7. 患方提问与医师解答要点（保留原稿已有问答事实并规范表达）。',
          '8. 患方明确意见：与原稿/资料事实一致地明确写“同意”“拒绝/不配合”或“已知晓上述告知事项及风险”（若属须书面明确同意的诊疗措施则必须写明确同意/不同意，严禁含糊）。',
          '9. 医患双方签名栏（下划线留白，不编造姓名）：',
          '   “患者（或患方代理人/近亲属）签名：____________　与患者关系：________”',
          '   “沟通（告知）医师签名：____________　日期时间：YYYY-MM-DD HH:mm”。'
        ].join('\n'),
        checks: ['有沟通时间地点、人员身份关系、病情与诊断、具体措施与风险、替代选择、患方明确意见及医患双方签名日期；患方拒绝或风险告知内容不得被改写成同意。'].join('\n')
      };
    }
    return null;
  }

  // 收集表单 vals 字段行（不限14条，保留病程/沟通完整信息，单字段上限放宽到1200字符以容纳v527分析行）
  function collectFieldLines(spec, vals) {
    var lines = [];
    var fields = (spec && spec.fields) || [];
    for (var i = 0; i < fields.length; i++) {
      var fd = fields[i];
      var v = trim(vals ? vals[fd.id] : '');
      if (v && v.indexOf('【请补充】') === -1) lines.push('· ' + str(fd.label || fd.id).split('（')[0] + '：' + v.slice(0, 1200));
      else if (v) lines.push('· ' + str(fd.label || fd.id).split('（')[0] + '：' + v.replace(/【请补充】/g, '（未提供具体数据）').slice(0, 1200));
    }
    return lines;
  }

  function extraContextLines(p) {
    var out = [];
    try {
      if (p && p.presentHistory) out.push('【共享现病史】' + p.presentHistory);
      if (p && p.inquiry && p.inquiry.posSign) out.push('【共享阳性体征】' + p.inquiry.posSign);
      var neg = (p && p.negSign) || (p && p.inquiry && p.inquiry.negSign) || '';
      if (neg) out.push('【共享阴性鉴别体征】' + neg);
      if (p && p.inquiry && p.inquiry.t) {
        out.push('【共享实测生命体征】T ' + p.inquiry.t + '，P ' + (p.inquiry.p || '—') + '，R ' + (p.inquiry.r || '—') + '，BP ' + (p.inquiry.bp || '—'));
      }
    } catch (e) {}
    return out.join('\n');
  }

  function buildSpecPrompt(p, spec, h) {
    if (!p || !spec) return null;
    var info = resolveKind({ specId: spec.id, docType: spec.title });
    if (!info) return null;
    if (info.key === 'att' || info.key === 'sen' || info.key === 'plain') {
      // spec.id === daily 时由 DOM 细分；非 daily 但误入这里时兜底
      if (spec.id === 'daily') {
        var r = detectRoundFromForm();
        info = resolveKind({ specId: 'daily', meta: { roundType: r.kind, doctorTitle: r.senTitle } });
        if (info && info.key === 'att') info.isFirstAtt = isFirstAttRound(p, '', { recordTime: '' });
      }
    }
    var norm = specNormBlock(info, { isFirstAtt: !!info.isFirstAtt });
    if (!norm) return null;
    var vals = {};
    try { vals = (h && h.vals) || {}; } catch (e) {}
    var ctxText = '';
    try { ctxText = (h && h.ctxText) || ''; } catch (e) {}
    if (!ctxText && typeof p === 'object') ctxText = '患者姓名：' + str(p.name) + '，性别：' + str(p.sex) + '，年龄：' + str(p.age);
    var excl = (h && h.excl) || window.__AI_RECORD_EXCLUDE_RULES || '';
    var vit = (p.inquiry && p.inquiry.t ? ('T ' + p.inquiry.t + '，P ' + (p.inquiry.p || '—') + '，R ' + (p.inquiry.r || '—') + '，BP ' + (p.inquiry.bp || '—')) : '');

    var titleLabel = info.key === 'plain' ? '普通病程记录（日常病程记录）' : info.title;
    var isComm = /talk|consent|blood|surg|anes|death|comm/.test(info.key);
    var modeRole = isComm
      ? '你是三甲医院资深临床医师与医患沟通记录质控专家。请严格依据以下国家病历书写规范与法律法规要求，为下方患者撰写一份规范完整的《' + titleLabel + '》（沟通/告知文书AI提示词）正文：'
      : '你是三甲医院资深临床医师与病历质控专家。请严格依据以下国家病历书写规范与法律法规要求，为下方患者撰写一份规范完整的《' + titleLabel + '》完整正文：';

    var parts = [
      modeRole,
      '\n【一、本篇适用的病历书写规范依据】\n', norm.law,
      '\n\n【二、病历书写基本规范通用铁律】\n', DOC_ICON_RULES.base,
      '\n\n【三、患者共享病历数据（客观事实基准，严禁冲突）】\n', ctxText || '（无共享上下文，仅依据下方表单资料书写，不编造）',
      p.presentHistory ? ('\n【现病史补充基准】' + str(p.presentHistory).slice(0, 2000)) : '',
      vit ? ('\n【已记录生命体征】' + vit) : '',
      '\n\n【四、本次表单/共享文书要点资料（吸收其中真实临床信息，未提供项不编造）】\n', collectFieldLines(spec, vals).join('\n') || '按上述共享病历数据规范书写',
      '\n\n【五、《' + titleLabel + '》规范必备结构与书写细则（严格按此顺序组织，缺一项即不合格）】\n', norm.structure,
      '\n\n【六、本篇专属质控核对标准（内部自检后输出纯净正文，不要把核对清单写进正文）】\n', norm.checks,
      '\n1. 主诉/诊断/过敏史/生命体征/检验数值与共享数据完全一致；过敏药物严格避用；阳性体征不被误写成否认，阴性鉴别体征不被写成阳性。',
      '\n2. 若资料中含软件原有分析段（异常检验中心库推理分析、新增用药分析、出院带药说明等已核对临床内容），其有效医学结论与数值须规范融入正文，不随意丢失。',
      '\n\n' + excl + '\n',
      '【输出与签名附加铁律】\n', DOC_ICON_RULES.output
    ];
    return parts.join('');
  }

  function buildCore3Prompt(p, d, h) {
    if (!p || !d) return null;
    var dt = str(d.docType || d.title || '病历记录');
    var info = resolveKind({ docType: dt, meta: d.meta || {}, title: d.title });
    if (!info) return null;
    var body = str(d.body || '');
    if (info.key === 'att') {
      info.isFirstAtt = isFirstAttRound(p, body, d.meta || {});
    }
    var norm = specNormBlock(info, { isFirstAtt: !!info.isFirstAtt });
    if (!norm) return null;
    var ctxText = '';
    try { ctxText = (h && h.ctxText) || ''; } catch (e) {}
    var excl = (h && h.excl) || window.__AI_RECORD_EXCLUDE_RULES || '';
    var isComm = /talk|consent|blood|surg|anes|death|comm/.test(info.key);
    var lawHead = isComm
      ? '请依据《病历书写基本规范》（卫医政发〔2010〕11号）、《医疗纠纷预防和处理条例》第13条、《民法典》第1219–1222、1224条等，对本篇《' + dt + '》生成并校对为规范正文。'
      : '请依据《病历书写基本规范》（卫医政发〔2010〕11号）、《医疗质量安全核心制度要点》等，对本篇《' + dt + '》生成并校对为规范正文。';

    var parts = [
      '你是三甲医院资深临床质控医师。', lawHead, '\n',
      '【一、本篇适用的病历书写规范依据】\n', norm.law,
      '\n\n【二、病历书写基本规范通用铁律】\n', DOC_ICON_RULES.base,
      '\n\n【三、患者共享病历数据（校对基准，严禁冲突）】\n', ctxText || ('患者：' + str(p.name)),
      '\n' + extraContextLines(p),
      '\n\n【四、待校对的原正文（其中真实有效的临床事实与医师补充信息须保留，不得缩水成提纲）】\n', body,
      '\n\n【五、《' + info.title + '》规范必备结构与修订细则（逐段核对修订，使正文严格符合以下规范结构）】\n', norm.structure,
      '\n\n【六、本篇专属质控核对标准】\n', norm.checks,
      '\n逐项核对并直接在正文中修订好：诊断名称与共享主诊断一致、过敏史及禁忌药无冲突、阳性体征未被误写为否认、阴性鉴别体征未被误改为阳性、生命体征与检验数值与共享库一致、本篇法定必备段落与签名要件齐全。原文中的非病历说明、重复段落与错误格式一并规范。',
      '\n\n' + excl + '\n',
      '【输出与签名附加铁律】\n',
      '只输出修订后的完整《', dt, '》纯净正文本身（文书名称与类型保持《' + dt + '》，不改成其他文书类型）；\n', DOC_ICON_RULES.output
    ];
    return parts.join('');
  }

  // 包装 bridge 双保险：若某些外部路径直接调用 __dpAiBridgeV508.buildPrompt 而未走闭包 buildSpecPromptText（实际会走），确保一致
  function wrapBridge() {
    try {
      var b = window.__dpAiBridgeV508;
      if (b && typeof b.buildPrompt === 'function' && !b.buildPrompt.__v528Wrapped) {
        var orig = b.buildPrompt;
        // 原 buildPrompt 已调用 buildSpecPromptText（被我们包装），这里只包装标记防止第三方替换后失效
        var wrapped = function (spec, p) {
          var out = orig.call(this, spec, p);
          try {
            if (out && typeof out === 'string' && out.indexOf('【一、本篇适用的病历书写规范依据】') < 0) {
              // 闭包内包装若因故未命中（比如 out 仍是旧版文本），则用我们完整生成替换正文并保留表单最新内容段
              var r = null;
              if (spec && typeof spec.id === 'string') {
                // 若 out 末尾已有表单最新内容段，提取后拼回
                var extraIdx = out.lastIndexOf('\n\n【医师在本次表单中填写/修改的最新内容（以此为准）】');
                var tailExtra = extraIdx >= 0 ? out.slice(extraIdx) : '';
                r = buildSpecPrompt(p, spec, { vals: {}, ctxText: '', excl: window.__AI_RECORD_EXCLUDE_RULES || '' });
                if (r) return r + tailExtra;
              }
            }
          } catch (eW) {}
          return out;
        };
        wrapped.__v528Wrapped = true;
        b.buildPrompt = wrapped;
      }
    } catch (eB) {}
  }

  window.__v528DocPrompt = {
    version: '5.16-v528',
    resolveKind: resolveKind,
    buildSpecPrompt: buildSpecPrompt,
    buildCore3Prompt: buildCore3Prompt,
    wrapBridge: wrapBridge
  };

  try { wrapBridge(); } catch (e1) {}
  setTimeout(function () { try { wrapBridge(); } catch (e) {} }, 800);
  setTimeout(function () { try { wrapBridge(); } catch (e) {} }, 2500);
})();


;

/* v5.17 / v529：病历文书库恢复「主治医生查房记录」「副主任/主任医师查房记录」「普通病程记录」三张模板卡。
 * 插入原生 #wsDocGrid（data-sid=dailyAtt/dailySen/dailyPlain，分组 core，标题避开 v507 CORE_TITLES 的“日常病程记录”以免被隐藏），
 * 与原生搜索、分组胶囊、计数与 v502 逐级书写提醒完全兼容；点卡片直接进对应病程子类型表单（不闪选择器）。
 */
(function () {
  if (window.__uiFixesV529Installed) return;
  window.__uiFixesV529Installed = true;

  function $(id) { return document.getElementById(id); }
  function vis(el) { try { return !!(el && getComputedStyle(el).display !== 'none'); } catch (e) { return false; } }

  var DEFS = [
    {
      sid: 'dailyAtt', rpick: '1', ico: '主', color: '#1d4ed8',
      name: '主治医生查房记录',
      brief: '主治医师查房（第22条三）· 首次48小时内 · 含补充病史与鉴别分析'
    },
    {
      sid: 'dailySen', rpick: '2', ico: '副', color: '#6d28d9',
      name: '副主任/主任医师查房记录',
      brief: '副主任/主任查房（第22条三）· 职务分析与指示 · 表单内可切主任'
    },
    {
      sid: 'dailyPlain', rpick: '0', ico: '程', color: '#0f766e',
      name: '普通病程记录',
      brief: '普通（日常）病程记录（第22条二）· 首先标记录时间 · 病情与医嘱变化'
    }
  ];

  function closeModal() {
    try {
      if (window.__closeDocLibModalV509) window.__closeDocLibModalV509();
      else { var m = $('docLibModalV509'); if (m) m.style.display = 'none'; }
    } catch (e) {}
    try {
      var panel = $('careDockPanelV494'), fold = $('careDockFoldBtnV494');
      if (panel && vis(panel) && fold) fold.click();
    } catch (e2) {}
  }

  function openRoundForm(def, tries) {
    tries = tries || 0;
    try {
      var W = window.__wardInner;
      if (!W || !W.getOpenForm || !W.getSpecs) { if (tries < 15) setTimeout(function () { openRoundForm(def, tries + 1); }, 80); return; }
      // 第一次尝试时先拉起原生病程 picker（DOM 同一帧内完成选择关闭，肉眼无闪跳）
      if (tries === 0) {
        var u = W.getUi();
        if (u) u.docTypeId = 'daily';
        var specs = W.getSpecs() || [], idx = -1;
        for (var i = 0; i < specs.length; i++) if (specs[i] && specs[i].id === 'daily') { idx = i; break; }
        if (idx >= 0) W.getOpenForm()(idx);
      }
      var btn = document.querySelector('#dsPickList [data-rpick="' + def.rpick + '"]');
      if (btn) {
        btn.click();
        closeModal();
        return;
      }
      if (tries < 15) setTimeout(function () { openRoundForm(def, tries + 1); }, 60 + tries * 20);
    } catch (e) {
      if (tries < 15) setTimeout(function () { openRoundForm(def, tries + 1); }, 80);
    }
  }

  function makeCard(def) {
    var box = document.createElement('div');
    box.className = 'doc-box v529-round-tpl';
    box.setAttribute('data-sid', def.sid);
    box.setAttribute('data-v529-rpick', def.rpick);
    box.style.cursor = 'pointer';
    box.innerHTML =
      '<div class="doc-ico" style="background:' + def.color + '">' + def.ico + '</div>' +
      '<div class="doc-name">' + def.name + '</div>' +
      '<div class="doc-desc">' + def.brief + '</div>' +
      '<div class="doc-enter">进入该患者模板 →</div>';
    box.addEventListener('click', function (ev) {
      try {
        openRoundForm(def, 0);
      } catch (e) {}
    }, false);
    return box;
  }

  function ensureCards() {
    var grid = $('wsDocGrid');
    if (!grid) return false;
    var cards = [];
    for (var i = 0; i < DEFS.length; i++) {
      var ex = grid.querySelector('.doc-box[data-sid="' + DEFS[i].sid + '"]');
      if (ex) cards.push(ex);
      else {
        var nc = makeCard(DEFS[i]);
        cards.push(nc);
      }
    }
    // 原生 applyLibFilter 用位置索引 DOC_SPECS[idx] 回填无 sid 的原生卡：
    // 必须保证三张自定义卡始终在原生卡末尾（grid 最后三个 .doc-box），绝不插在中间导致索引偏移。
    var boxes = grid.querySelectorAll('.doc-box');
    var n = boxes.length;
    var ok = cards.every(function(c) { return c.parentNode === grid; }) &&
             n >= 3 &&
             boxes[n - 3] === cards[0] &&
             boxes[n - 2] === cards[1] &&
             boxes[n - 1] === cards[2];
    if (!ok) {
      for (var m = 0; m < cards.length; m++) grid.appendChild(cards[m]);
      syncCounts();
    }
    return true;
  }

  function syncCounts() {
    try {
      var grid = $('wsDocGrid');
      if (!grid) return;
      var boxes = grid.querySelectorAll('.doc-box');
      var total = 0, shown = 0;
      for (var i = 0; i < boxes.length; i++) {
        var b = boxes[i];
        if (b.classList.contains('v507-del-core')) continue;
        total++;
        if (vis(b)) shown++;
      }
      if (total < 20) return; // 原生网格尚未填充时不改写入口静态文案
      var ent = $('docLibEntryBarV509');
      if (ent) {
        var sub = ent.querySelector('.el-s');
        var t1 = total + ' 类模板 ›';
        if (sub && sub.textContent !== t1) sub.textContent = t1;
      }
      var allB = document.querySelector('#docLibHostV507 #wsLibGroupBar button[data-lg="all"]');
      if (allB) {
        var m = allB.textContent.match(/（\d+）/);
        if (!m || m[0] !== '（' + total + '）') {
          allB.textContent = m ? allB.textContent.replace(/（\d+）/, '（' + total + '）') : ('全部（' + total + '）');
        }
      }
    } catch (e) {}
  }

  function bootObserver() {
    try {
      var grid = $('wsDocGrid');
      if (grid && !grid.__v529Mo) {
        grid.__v529Mo = new MutationObserver(function () {
          setTimeout(ensureCards, 0);
        });
        grid.__v529Mo.observe(grid, { childList: true });
      }
    } catch (e) {}
  }

  window.__v529RestoreRoundTpls = { ensureCards: ensureCards, defs: DEFS };

  bootObserver();
  ensureCards();
  setTimeout(function () { bootObserver(); ensureCards(); }, 500);
  setInterval(function () {
    try { bootObserver(); ensureCards(); } catch (e) {}
  }, 1200);
})();


;

/* v5.18 / v531：
 * 1) 核心三份详情隐藏重复项：暂存正文草稿(core3SaveOneBtn)+复制正文(core3CopyOneBtn)按钮行、提示词复制反馈框(core3AiLaunchFb)、备用蓝牙框(core3LocalBtFallbackDetails)
 * 2) 病历档案详情置顶「病历正文」（非空不空框、移到基本信息字段上方），并列出该患者已保存病历文书可展开全文
 */
(function () {
  if (window.__uiFixesV531Installed) return;
  window.__uiFixesV531Installed = true;

  var st = document.createElement('style');
  st.id = 'v531HideStyle';
  st.textContent = [
    '#core3AiLaunchFb{display:none!important;}',
    '#core3LocalBtFallbackDetails{display:none!important;}',
    '#core3SaveOneBtn{display:none!important;}',
    '#core3CopyOneBtn{display:none!important;}',
    '.v531-hide{display:none!important;}',
    '.v531-doc-item{border:1px solid #bfdbfe;background:#f8fbff;border-radius:9px;padding:8px 10px;margin-bottom:7px;}',
    '.v531-doc-body{display:none;margin-top:7px;padding:9px 10px;background:#fff;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;line-height:1.7;white-space:pre-wrap;color:#1e293b;max-height:360px;overflow-y:auto;}'
  ].join('\n');
  (document.head || document.documentElement).appendChild(st);

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // 隐藏两键所在空行容器（幂等）
  function tidyCore3Btns() {
    var b1 = $('core3SaveOneBtn'), b2 = $('core3CopyOneBtn');
    if (b1 && b1.parentNode && b1.parentNode === (b2 && b2.parentNode)) {
      if (!b1.parentNode.classList.contains('v531-hide')) b1.parentNode.classList.add('v531-hide');
    }
  }

  var LABEL_MAP = {
    iqPatName: '姓名/化名', iqPatSex: '性别', iqPatAge: '年龄', iqPatDept: '科室', iqPatAllergy: '过敏史',
    iqT: '体温 T', iqP: '脉搏 P', iqR: '呼吸 R', iqSbp: '收缩压', iqDbp: '舒张压', iqBP: '血压',
    pfChief: '主诉', pfPresent: '现病史', pfPast: '既往史', iqPosSign: '阳性体征', iqNegSign: '阴性体征',
    pfPe: '体格检查', iqSpec: '专科检查', iqAuxExam: '辅助检查', iqInquiryDiag: '初步诊断', iqBasis: '诊断依据',
    iqDiffDx: '鉴别诊断', iqPlan: '诊疗计划', iqMedIn: '入院前用药'
  };

  function findPatientByName(name) {
    try {
      var list = JSON.parse(localStorage.getItem('medPatients_v3') || '[]') || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].name === name && !list[i].fromEm) return list[i];
      }
      for (var j = 0; j < list.length; j++) if (list[j] && list[j].name === name) return list[j];
    } catch (e) {}
    return null;
  }

  function decorateArchiveDetail() {
    var body = $('mrArchBodyV490');
    if (!body) return;
    var ta = $('mrArchDocTextV490');
    if (!ta || !ta.readOnly) return; // 编辑态绝不打扰

    var nameIn = body.querySelector('[data-af-id="iqPatName"]');
    var pname = nameIn ? (nameIn.value || '').trim() : '';
    var p = pname ? findPatientByName(pname) : null;
    var docs = (p && Array.isArray(p.docs)) ? p.docs.filter(function (d) { return d && String(d.body || d.text || '').trim(); }) : [];

    var row = ta.closest('.mr-arch-f-row');
    if (!row) return;

    var rows = Array.prototype.slice.call(body.querySelectorAll('.mr-arch-f-row')).filter(function (r) { return r !== row; });
    var firstField = rows[0] || null;

    var lines = [];
    for (var i = 0; i < rows.length; i++) {
      var lb = rows[i].querySelector('.mr-arch-f-lb');
      var inp = rows[i].querySelector('.mr-arch-f-in');
      var v = inp ? String(inp.value || '').trim() : '';
      if (!v || (lb && lb.textContent.indexOf('病历/沟通文书正文') >= 0)) continue;
      var key = inp.getAttribute('data-af-id') || '';
      var lab = LABEL_MAP[key] || (lb ? lb.textContent.trim() : key);
      lines.push(lab + '：' + v);
    }
    var fieldSummary = lines.join('\n');

    var docSig = docs.map(function (d) { return (d.id || '') + (d.time || '') + String(d.body || '').length; }).join(',');
    var sig = pname + '|' + fieldSummary.length + '|' + (ta.value || '').length + '|' + docSig;
    var sec = $('mrArchSavedDocsV531');
    var inPlace = row.nextSibling === (sec || firstField) || (!sec && row.nextElementSibling === firstField) || (sec && sec.nextElementSibling === firstField);
    if (body.__v531Sig === sig && (row === firstField || body.firstElementChild === row || inPlace || row.compareDocumentPosition(firstField || row) & Node.DOCUMENT_POSITION_FOLLOWING)) {
      // 只要位置正确且签名未变就跳过（首次后零 DOM 写入）
      var beforeFirst = !firstField || (row !== firstField && (row.compareDocumentPosition(firstField) & Node.DOCUMENT_POSITION_FOLLOWING));
      if (beforeFirst && (sec ? sec.previousElementSibling === row : true)) return;
    }

    // 1) 正文框为空则回填可读资料汇总，确保点进来不空
    if (!(ta.value || '').trim() && fieldSummary) ta.value = '【病历档案资料】\n' + fieldSummary;
    ta.setAttribute('rows', '9');
    ta.style.fontSize = '13.5px';
    ta.style.lineHeight = '1.7';
    var lbEl = row.querySelector('.mr-arch-f-lb');
    if (lbEl) lbEl.textContent = '病历正文（已确定完成内容 · 点下方「修改」可编辑）';

    // 2) 把正文行移到最上方（resumeBar 之下、基础字段之上）
    var anchor = firstField && firstField.parentNode === body ? firstField : body.lastElementChild;
    if (firstField && row.nextElementSibling !== firstField) {
      body.insertBefore(row, firstField);
    } else if (!firstField && row !== body.firstElementChild) {
      body.appendChild(row);
    }

    // 3) 已保存文书列表（可点击展开全文）
    var html = '';
    if (docs.length) {
      html = '<div id="mrArchSavedDocsV531" style="margin:8px 0 12px;padding:9px 10px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px">' +
        '<div style="font-size:12.5px;font-weight:800;color:#1d4ed8;margin-bottom:7px">📄 该患者已保存的病历文书（' + docs.length + ' 份，点击「展开全文」直接查看）</div>' +
        docs.map(function (d, idx) {
          var b = String(d.body || d.text || '');
          var dt = String(d.docType || d.title || ('文书' + (idx + 1)));
          return '<div class="v531-doc-item" data-v531-docid="' + esc(d.id || '') + '" data-v531-pid="' + esc(p.id || '') + '">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px">' +
              '<div style="min-width:0;font-size:13px;font-weight:800;color:#173c6e">' + esc(dt) + '<span style="font-weight:500;color:#64748b;font-size:11px;margin-left:5px">' + b.length + '字</span></div>' +
              '<button type="button" class="v531-doc-toggle" style="flex:none;padding:5px 9px;border:1px solid #60a5fa;background:#fff;color:#1d4ed8;border-radius:7px;font-size:11.5px;font-weight:800;cursor:pointer">▸ 展开全文</button>' +
            '</div>' +
            '<div class="v531-doc-body">' + esc(b) + '</div>' +
          '</div>';
        }).join('') + '</div>';
    }
    if (sec) sec.parentNode.removeChild(sec);
    if (html) {
      var tmp = document.createElement('div');
      tmp.innerHTML = html;
      var node = tmp.firstElementChild;
      body.insertBefore(node, row.nextSibling);
    }
    body.__v531Sig = sig;

    if (!body.__v531Bound) {
      body.__v531Bound = true;
      body.addEventListener('click', function (ev) {
        var t = ev.target;
        if (t && t.classList && t.classList.contains('v531-doc-toggle')) {
          ev.preventDefault(); ev.stopPropagation();
          var item = t.closest('.v531-doc-item');
          var bEl = item && item.querySelector('.v531-doc-body');
          if (bEl) {
            var open = bEl.style.display === 'block';
            bEl.style.display = open ? 'none' : 'block';
            t.textContent = open ? '▸ 展开全文' : '▾ 收起全文';
          }
        }
      }, true);
    }
  }

  var archTimer = null;
  function scheduleArchDecorate() {
    if (archTimer) clearTimeout(archTimer);
    archTimer = setTimeout(function () {
      archTimer = null;
      try { decorateArchiveDetail(); } catch (e) {}
    }, 50);
  }

  function bindArchiveObserver() {
    var m = $('mrArchiveRoomModalV490');
    if (!m || m.__v531Obs) return !!m;
    try {
      var obs = new MutationObserver(function () { scheduleArchDecorate(); });
      obs.observe(m, { childList: true, subtree: true });
      m.__v531Obs = obs;
      m.addEventListener('click', function () { scheduleArchDecorate(); }, true);
    } catch (e) {}
    return true;
  }

  var n = 0;
  var boot = setInterval(function () {
    n++;
    try {
      tidyCore3Btns();
      if (bindArchiveObserver()) decorateArchiveDetail();
    } catch (e) {}
    if (n > 90) clearInterval(boot);
  }, 500);

  window.__v531Test = { decorateArchiveDetail: decorateArchiveDetail, tidyCore3Btns: tidyCore3Btns };
})();


;

/* v5.19 / v532：
 * 1) 逐级提醒完成识别：除当前 p.docs 外，同时识别「同姓名关联患者卡下已存正式文书」与「病历档案室已存正文中对应文书段落」，让已完成项显示绿色已保存。
 * 2) 从逐级提醒点「点击直接写 / 立即去写」进入表单后：自动代入已保存正文解析出的字段 + 病历档案室/患者库已有资料（只填空栏，绝不覆盖手填），并在表单顶部给出「查看已保存全文」直达按钮。
 */
(function () {
  if (window.__uiFixesV532Installed) return;
  window.__uiFixesV532Installed = true;

  function $(id) { return document.getElementById(id); }
  function S(x) { return x == null ? '' : String(x); }
  function trim(x) { return S(x).replace(/\s+/g, ' ').trim(); }
  function W() { return window.__wardInner || null; }

  function allPats() {
    try { var a = JSON.parse(localStorage.getItem('medPatients_v3') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function archStore() {
    try { var a = JSON.parse(localStorage.getItem('mrArchiveRoom_v490') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function resolveP(pOrId) {
    if (pOrId && typeof pOrId === 'object') return pOrId;
    if (!pOrId) return null;
    var w = W();
    if (w && w.getPatient) { try { var p = w.getPatient(pOrId); if (p) return p; } catch (e) {} }
    var list = allPats();
    for (var i = 0; i < list.length; i++) if (list[i] && String(list[i].id) === String(pOrId)) return list[i];
    return null;
  }

  function docMatchesKind(d, kind) {
    if (!d) return false;
    var m = d.meta || {};
    if (m.fromEm) return false;
    var t = S(d.docType) + ' ' + S(d.title);
    if (kind === 'admission') return m.docId === 'admission' || m.specId === 'admission' || /入院记录|入院病历/.test(t);
    if (kind === 'first') return m.docId === 'first' || m.specId === 'first' || /首次病程记录/.test(t);
    if (kind === 'talk') return m.docId === 'talk' || m.specId === 'talk' || /病情告知谈话记录|入院沟通记录|第一次谈话记录|入院医患沟通/.test(t);
    return false;
  }

  function bodyOf(d) { return S(d && (d.body || d.text || d.content || d.docText)).replace(/\r\n/g, '\n').trim(); }

  function relatedPatients(p) {
    p = resolveP(p);
    if (!p) return [];
    var list = allPats(), out = [], seen = {};
    function add(x) { if (x && x.id && !seen[x.id]) { seen[x.id] = 1; out.push(x); } }
    add(p);
    var nm = trim(p.name);
    if (nm) {
      for (var i = 0; i < list.length; i++) {
        var x = list[i];
        if (x && !x.fromEm && trim(x.name) === nm) add(x);
      }
    }
    return out;
  }

  function archiveFor(p) {
    p = resolveP(p);
    if (!p) return [];
    var store = archStore(), out = [];
    var nm = trim(p.name);
    for (var i = 0; i < store.length; i++) {
      var x = store[i];
      if (!x || (x.origin && x.origin !== 'inp')) continue;
      if ((x.legacyPid && String(x.legacyPid) === String(p.id)) || (nm && trim(x.name) === nm)) out.push(x);
    }
    out.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    return out;
  }

  var SEC_RE = { admission: /入院记录|入院病历/, first: /首次病程/, talk: /病情告知|第一次谈话|入院沟通/ };
  var SEC_ANY_RE = /^【[^】]{1,30}】/;

  function extractSection(docText, kind) {
    var txt = S(docText).trim();
    if (!txt || !SEC_RE[kind]) return '';
    var lines = txt.split(/\n/);
    var blocks = [], curHead = null, cur = [];
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^\s*【([^】]{1,30})】\s*$/);
      if (m) {
        if (curHead !== null) blocks.push({ head: curHead, body: cur.join('\n') });
        curHead = m[1]; cur = [];
      } else if (curHead !== null) cur.push(lines[i]);
    }
    if (curHead !== null) blocks.push({ head: curHead, body: cur.join('\n') });
    for (var j = 0; j < blocks.length; j++) {
      if (SEC_RE[kind].test(blocks[j].head)) {
        var b = blocks[j].body.trim();
        if (b.length >= 60) return b;
      }
    }
    // 无分块标题但首行即对应文书标题
    if (!blocks.length && SEC_RE[kind].test(lines[0] || '') && txt.length >= 100) return txt;
    return '';
  }

  function findCompleted(p, kind) {
    p = resolveP(p);
    if (!p) return null;
    var rel = relatedPatients(p), i, j, docs;
    // 优先当前患者自己的 p.docs
    for (i = 0; i < rel.length; i++) {
      docs = rel[i].docs || [];
      for (j = 0; j < docs.length; j++) {
        if (docMatchesKind(docs[j], kind) && bodyOf(docs[j]).length >= 20) {
          return { body: bodyOf(docs[j]), title: S(docs[j].docType || docs[j].title), docId: docs[j].id, pid: rel[i].id, time: docs[j].time || '' };
        }
      }
    }
    var arch = archiveFor(p);
    for (i = 0; i < arch.length; i++) {
      var sec = extractSection(arch[i].docText, kind);
      if (sec) return { body: sec, title: kind === 'admission' ? '入院记录' : (kind === 'first' ? '首次病程记录' : '病情告知谈话记录'), aid: arch[i].id, pid: p.id, time: arch[i].updatedAt || '' };
      if (kind === 'talk' && trim(arch[i].consentText).length >= 60) {
        return { body: trim(arch[i].consentText), title: '病情告知谈话记录', aid: arch[i].id, pid: p.id, time: arch[i].updatedAt || '' };
      }
    }
    return null;
  }

  function extraBaseDone(p, kind) {
    return !!findCompleted(p, kind);
  }

  var LABEL_TO_FIELD = {
    '主诉': 'chief', '现病史': 'present', '既往史': 'past',
    '个人史': 'personal', '个人史、婚育史、家族史': 'personal', '个人史、婚育、家族史': 'personal',
    '体格检查': 'pe', '专科情况': 'spec', '专科检查': 'spec', '辅助检查': 'exam',
    '初步诊断': 'diagnosis', '目前诊断': 'diagnosis', '目前初步诊断': 'diagnosis',
    '诊断依据': 'basis', '鉴别诊断': 'diffDx', '鉴别诊断分析': 'diffDx', '诊疗计划': 'plan', '诊疗措施': 'plan'
  };

  function parseBodyLabels(body) {
    var map = {}, curKey = null;
    var lines = S(body).split(/\n/);
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i].replace(/^\s*\d+[.、]\s*/, '').trim();
      var m = ln.match(/^([^：:\n]{1,16})\s*[：:]\s*(.*)$/);
      if (m) {
        var k = m[1].trim();
        if (LABEL_TO_FIELD[k]) {
          curKey = LABEL_TO_FIELD[k];
          map[curKey] = map[curKey] ? (map[curKey] + '；' + m[2].trim()) : m[2].trim();
          continue;
        }
      }
      if (/^[一二三四五六七八九十]+[、.]/.test(ln)) { curKey = null; continue; }
      if (curKey && ln) map[curKey] += ' ' + ln;
    }
    return map;
  }

  function isBlankish(v) {
    v = trim(v);
    return !v || /^(?:【.*(?:尚未|请补充|请核实|待填写|未录入|无共享).*】|请补充.*)$/.test(v);
  }

  function setIfEmpty(id, val, stats) {
    if (!val || !trim(val)) return false;
    var el = $(id);
    if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA' && el.tagName !== 'SELECT')) return false;
    if (el.type === 'radio' || el.type === 'checkbox' || el.disabled) return false;
    if (!isBlankish(el.value)) return false;
    el.value = trim(val);
    stats.filled++;
    return true;
  }

  function vitalsText(f) {
    var arr = [];
    if (trim(f.iqT)) arr.push('T ' + trim(f.iqT) + (/℃/.test(f.iqT) ? '' : '℃'));
    if (trim(f.iqP)) arr.push('P ' + trim(f.iqP) + (/次/.test(f.iqP) ? '' : '次/分'));
    if (trim(f.iqR)) arr.push('R ' + trim(f.iqR) + (/次/.test(f.iqR) ? '' : '次/分'));
    if (trim(f.iqBP)) arr.push('BP ' + trim(f.iqBP));
    else if (trim(f.iqSbp) || trim(f.iqDbp)) arr.push('BP ' + trim(f.iqSbp) + '/' + trim(f.iqDbp));
    return arr.join('，');
  }

  function showBanner(html) {
    var dyn = $('fmDynamicFields');
    if (!dyn || !dyn.parentNode) return;
    var b = $('v532PrefillBanner');
    if (!b) {
      b = document.createElement('div');
      b.id = 'v532PrefillBanner';
      b.style.cssText = 'margin:0 0 12px;padding:11px 12px;border-radius:11px;font-size:13px;line-height:1.6;border:1.5px solid #86efac;background:#f0fdf4;color:#14532d';
      dyn.parentNode.insertBefore(b, dyn);
    }
    b.style.display = 'block';
    if (b.__v532Html !== html) { b.innerHTML = html; b.__v532Html = html; }
  }

  function openCompletedView(pid) {
    var p = resolveP(pid);
    var kind = window.__v532LastPrefillKind || 'admission';
    var comp = p && findCompleted(p, kind);
    if (!comp) return;
    if (comp.docId && typeof window.openSavedDocStandalone === 'function') {
      try { window.openSavedDocStandalone(comp.docId, comp.pid || pid); return; } catch (e) {}
    }
    if (comp.aid && window.__mrArchiveV490) {
      try {
        window.__mrArchiveV490.open('inp');
        window.__mrArchiveV490.openEditor(comp.aid);
      } catch (e2) {}
    }
  }

  function prefill(kind, pid) {
    try {
      window.__v532LastPrefillKind = kind;
      var pf = $('pageForm');
      if (!pf || getComputedStyle(pf).display === 'none') return false;
      var p = resolveP(pid || (W() && W().getUi && W().getUi().patientId));
      if (!p) return false;

      var stats = { filled: 0 };
      var fFields = {};
      var entries = archiveFor(p);
      for (var i = 0; i < entries.length; i++) {
        var ef = entries[i].fields || {};
        for (var k in ef) {
          if (ef[k] != null && trim(ef[k]) && fFields[k] === undefined) fFields[k] = ef[k];
        }
      }
      var diagTxt = trim(fFields.iqInquiryDiag) || (p.diagnoses || []).map(function (d) { return typeof d === 'string' ? d : (d && d.text) || ''; }).filter(Boolean).slice(0, 2).join('；');
      var chiefTxt = trim(fFields.pfChief) || trim(p.chief);
      var presTxt = trim(fFields.pfPresent) || trim(p.presentHistory);
      var pastTxt = trim(fFields.pfPast) || trim(p.pastHistory);
      var peTxt = trim(fFields.pfPe) || trim(p.pe);
      var vt = vitalsText(fFields);
      var peFull = peTxt ? (vt && peTxt.indexOf(vt) < 0 ? vt + '，' + peTxt : peTxt) : (vt || (trim(fFields.iqPosSign) ? trim(fFields.iqPosSign) : ''));
      var examTxt = trim(fFields.iqAuxExam) || trim(p.auxExam);
      var planTxt = trim(fFields.iqPlan);
      var basisTxt = trim(fFields.iqBasis) || (p.inquiry && trim(p.inquiry.basis)) || '';
      var diffTxt = trim(fFields.iqDiffDx) || (p.inquiry && trim(p.inquiry.diffDx)) || '';

      var comp = findCompleted(p, kind);
      if (comp && comp.body) {
        var bm = parseBodyLabels(comp.body);
        var mapKey = function (objKey, fid) { if (bm[objKey] && (!fFields['__body_' + fid])) { fFields['__body_' + fid] = bm[objKey]; } };
        if (kind === 'admission') {
          mapKey('chief', 'chief'); mapKey('present', 'present'); mapKey('past', 'past');
          mapKey('personal', 'personal'); mapKey('pe', 'pe'); mapKey('spec', 'spec');
          mapKey('exam', 'exam'); mapKey('diagnosis', 'diagnosis');
        } else if (kind === 'first') {
          mapKey('present', 'brief'); mapKey('chief', 'chief'); mapKey('exam', 'exam'); mapKey('diagnosis', 'diagnosis');
          mapKey('basis', 'basis'); mapKey('diffDx', 'diffDx'); mapKey('plan', 'plan');
        } else if (kind === 'talk') {
          mapKey('diagnosis', 'diagnosis'); mapKey('plan', 'plan'); mapKey('chief', 'chief');
        }
      }

      function valFor(fid, bodyField, fallback) {
        var bk = '__body_' + fid;
        if (bodyField && fFields[bk]) return fFields[bk];
        if (fFields[fid]) return fFields[fid];
        return fallback || '';
      }

      if (kind === 'admission') {
        setIfEmpty('ff_chief', valFor('chief', true, chiefTxt), stats);
        setIfEmpty('ff_present', valFor('present', true, presTxt), stats);
        setIfEmpty('ff_past', valFor('past', true, pastTxt), stats);
        setIfEmpty('ff_personal', valFor('personal', true, trim(fFields.pfPersonal) || trim(p.familyHistory)), stats);
        setIfEmpty('ff_pe', valFor('pe', true, peFull), stats);
        setIfEmpty('ff_spec', valFor('spec', true, trim(fFields.iqSpec)), stats);
        setIfEmpty('ff_exam', valFor('exam', true, examTxt), stats);
        setIfEmpty('ff_diagnosis', valFor('diagnosis', true, diagTxt), stats);
      } else if (kind === 'first') {
        setIfEmpty('ff_brief', fFields.__body_brief || presTxt || chiefTxt, stats);
        setIfEmpty('ff_exam', valFor('exam', true, examTxt), stats);
        setIfEmpty('ff_diagnosis', valFor('diagnosis', true, diagTxt), stats);
        setIfEmpty('ff_basis', valFor('basis', true, basisTxt), stats);
        setIfEmpty('ff_diffDx', valFor('diffDx', true, diffTxt), stats);
        setIfEmpty('ff_plan', valFor('plan', true, planTxt), stats);
      } else if (kind === 'talk') {
        setIfEmpty('ff_diagnosis', fFields.__body_diagnosis || diagTxt, stats);
        setIfEmpty('ff_brief', presTxt, stats);
        setIfEmpty('ff_plan', fFields.__body_plan || planTxt, stats);
      }

      var escH = function (s) { return S(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
      var canOpen = !!(comp && (comp.docId || comp.aid) && typeof window.openSavedDocStandalone === 'function' || (comp && comp.aid && window.__mrArchiveV490));
      var btnHtml = canOpen
        ? '<div style="margin-top:8px"><button type="button" id="v532OpenSavedBtn" style="padding:8px 12px;border:none;border-radius:8px;background:#15803d;color:#fff;font-size:12.5px;font-weight:800;cursor:pointer">📖 查看 / 修改已保存的《' + escH(comp.title) + '》全文</button></div>'
        : '';
      if (comp) {
        showBanner('<div style="font-weight:800;color:#15803d">✓ 已代入该患者《' + escH(comp.title) + '》的已保存正文与档案资料' + (stats.filled ? ('（本次补填 ' + stats.filled + ' 项空白栏，手填内容未覆盖）') : '') + '</div>' +
          '<div style="font-size:11.5px;color:#3f6212;margin-top:2px">已保存正文共 ' + comp.body.length + ' 字' + (comp.time ? ' · 更新于 ' + escH(comp.time) : '') + '。</div>' + btnHtml);
      } else if (stats.filled > 0) {
        showBanner('<div style="font-weight:800;color:#15803d">✓ 已从病历档案室与患者共享资料代入 ' + stats.filled + ' 项病历内容到下方表单（只填空白栏，未覆盖手填）。</div>');
      } else {
        return false;
      }
      var ob = $('v532OpenSavedBtn');
      if (ob && !ob.__v532Bound) {
        ob.__v532Bound = true;
        ob.onclick = function (ev) { if (ev) { ev.preventDefault(); ev.stopPropagation(); } openCompletedView(p.id); };
      }
      return true;
    } catch (e) { return false; }
  }

  function wrapGoStageForm() {
    var cf = window.__careFlowV493;
    if (!cf || !cf.goStageForm || cf.goStageForm.__v532Wrapped) return false;
    var orig = cf.goStageForm;
    var wrapped = function (kind, pid) {
      var r = orig.apply(this, arguments);
      [150, 500, 1000].forEach(function (ms) {
        setTimeout(function () { try { prefill(kind, pid); } catch (e) {} }, ms);
      });
      return r;
    };
    wrapped.__v532Wrapped = true;
    cf.goStageForm = wrapped;
    return true;
  }

  window.__v532DocLink = {
    extraBaseDone: extraBaseDone,
    findCompleted: findCompleted,
    prefill: prefill,
    extractSection: extractSection
  };

  var tries = 0;
  var timer = setInterval(function () {
    tries++;
    wrapGoStageForm();
    if (window.__careFlowV493 && window.__careFlowV493.goStageForm && window.__careFlowV493.goStageForm.__v532Wrapped) clearInterval(timer);
    if (tries > 40) clearInterval(timer);
  }, 300);
  wrapGoStageForm();
})();


;

/* v528：三类查房/病程记录的紧凑功能卡。仅在既有 daily 表单中增量注入，不替换正文编辑、保存、AI、蓝牙与草稿流程。 */
(function () {
  if (window.__v528RoundFeaturesInstalled) return;
  window.__v528RoundFeaturesInstalled = true;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function getUi() {
    try { return (window.__wardInner && window.__wardInner.getUi) ? window.__wardInner.getUi() : {}; } catch (e) { return {}; }
  }
  function getPatient() {
    try {
      var ui = getUi();
      return (window.__wardInner && window.__wardInner.getPatient && ui.patientId) ? window.__wardInner.getPatient(ui.patientId) : null;
    } catch (e) { return null; }
  }
  function isRoundForm() {
    var page = $("pageForm"), card = $("fmWardRoundCard"), ui = getUi();
    return !!(page && page.style.display !== "none" && card && (ui.docTypeId === "daily" || !ui.docTypeId));
  }

  /* ---------- 可单测纯逻辑：OCR 行分类、手填保护、批次撤销、保存/指纹门禁 ---------- */
  var LAB_RE = /(检验|化验|血常规|尿常规|粪常规|生化|电解质|肝肾功能|肝功|肾功|心肌酶|凝血|血糖|血脂|蛋白|红细胞|白细胞|血红蛋白|血小板|中性粒|淋巴|单核|嗜酸|嗜碱|肌酐|尿素氮|尿酸|钠|钾|氯|钙|镁|磷|pH|CRP|PCT|CK|LDH|AST|ALT|总胆红素|直接胆红素)/i;
  function classifyRoundOcrLine(line) {
    var s = String(line == null ? "" : line).trim();
    if (!s) return null;
    var hasNumber = /[-+]?\d+(?:\.\d+)?/.test(s);
    if ((LAB_RE.test(s) && hasNumber) || /(结果|测定值|参考范围|单位)\s*[:：]/.test(s)) return "lab";
    return "exam";
  }
  function parseRoundOcr(raw, parseRecordFn) {
    var text = String(raw || ""), rec = {};
    try { if (typeof parseRecordFn === "function") rec = parseRecordFn(text) || {}; } catch (e) { rec = {}; }
    var labs = [], exams = [];
    text.split(/\r?\n/).forEach(function (line) {
      var kind = classifyRoundOcrLine(line);
      if (kind === "lab") labs.push(line.trim());
      else if (kind === "exam" && line.trim().length >= 2) exams.push(line.trim());
    });
    function pick() {
      for (var i = 0; i < arguments.length; i++) if (rec[arguments[i]] != null && String(rec[arguments[i]]).trim()) return String(rec[arguments[i]]).trim();
      return "";
    }
    return {
      t: pick("emTemp", "temp", "T"),
      p: pick("emPulse", "pulse", "P"),
      r: pick("emResp", "resp", "R"),
      sbp: pick("emBpH", "sbp", "bpSystolic"),
      dbp: pick("emBpL", "dbp", "bpDiastolic"),
      pos: pick("emPosSign", "posSign", "positiveSign"),
      neg: pick("emNegSign", "negSign", "negativeSign"),
      diagnosis: pick("emDiag", "diagnosis", "diag"),
      exam: pick("emAuxNonLab", "emAuxExam", "auxExam", "exam") || exams.join("\n"),
      labs: labs.join("\n"),
      examLines: exams.join("\n")
    };
  }
  function applyRoundOcr(values, autoFlags, ocr) {
    values = values || {}; autoFlags = autoFlags || {}; ocr = ocr || {};
    var next = Object.assign({}, values), flags = Object.assign({}, autoFlags), changed = [];
    ["t", "p", "r", "sbp", "dbp", "pos", "neg", "diagnosis", "exam", "labs"].forEach(function (k) {
      var nv = String(ocr[k] == null ? "" : ocr[k]).trim();
      if (!nv) return;
      if (flags[k] === false) return; // 医生已手填且非 OCR 自动值：绝不覆盖。
      if (!String(next[k] || "").trim() || flags[k] === true) {
        if (String(next[k] || "") !== nv) changed.push(k);
        next[k] = nv; flags[k] = true;
      }
    });
    return { values: next, autoFlags: flags, changed: changed };
  }
  function createRoundOcrBatch(snapshot, changes) {
    return { token: "v528rb_" + Date.now().toString(36) + "_" + Math.floor(Math.random() * 1e6).toString(36), snapshot: snapshot || {}, changes: changes || [], createdAt: new Date().toISOString() };
  }
  function restoreRoundOcrBatch(batch) { return batch && batch.snapshot ? JSON.parse(JSON.stringify(batch.snapshot)) : null; }
  function roundSaveCommitOk(result) {
    return !!result && result.ok !== false && !result.error && !!result.docId;
  }
  function roundFingerprintAllowed(result) {
    return roundSaveCommitOk(result) && result.aiVerified === true;
  }
  function cardForRoundField(key) {
    if (["t", "p", "r", "sbp", "dbp"].indexOf(key) >= 0) return "vitals";
    if (["pos", "neg"].indexOf(key) >= 0) return "signs";
    if (["exam", "labs"].indexOf(key) >= 0) return "aux";
    if (key === "diagnosis") return "diag";
    return "";
  }

  var FIELD_DEFS = [
    { key: "t", id: "ff_v528T", label: "T", placeholder: "℃" },
    { key: "p", id: "ff_v528P", label: "P", placeholder: "次/分" },
    { key: "r", id: "ff_v528R", label: "R", placeholder: "次/分" },
    { key: "sbp", id: "ff_v528Sbp", label: "收缩压", placeholder: "mmHg" },
    { key: "dbp", id: "ff_v528Dbp", label: "舒张压", placeholder: "mmHg" }
  ];
  var TEXTAREA_DEFS = [
    { key: "pos", id: "ff_v528Pos", label: "阳性体征", placeholder: "填写本次查体阳性发现；血压只填数字，斜杠由系统显示。" },
    { key: "neg", id: "ff_v528Neg", label: "阴性体征", placeholder: "填写与鉴别诊断相关的阴性体征；可点“带入入院记录”后再修改。" }
  ];

  function roundFieldEl(key) {
    var id = key === "exam" ? "ff_exam" : (key === "diagnosis" ? "ff_diagnosis" : "ff_v528" + key.charAt(0).toUpperCase() + key.slice(1));
    return $(id);
  }
  function currentValues() {
    var out = {};
    FIELD_DEFS.concat(TEXTAREA_DEFS).forEach(function (d) { var el = $(d.id); out[d.key] = el ? el.value : ""; });
    var exam = $("ff_exam"), labs = $("ff_v528Labs"), diag = $("ff_diagnosis");
    out.exam = exam ? exam.value : "";
    out.labs = labs ? labs.value : "";
    out.diagnosis = diag ? diag.value : "";
    return out;
  }
  function currentFlags() {
    var out = {};
    Object.keys(currentValues()).forEach(function (k) {
      var id = k === "exam" ? "ff_exam" : (k === "diagnosis" ? "ff_diagnosis" : "ff_v528" + k.charAt(0).toUpperCase() + k.slice(1));
      var el = $(id);
      out[k] = el && el.dataset && el.dataset.v528Auto === "1" ? true : (el && el.dataset && el.dataset.v528Manual === "1" ? false : undefined);
    });
    return out;
  }
  var applying = false;
  function writeValues(values, flags) {
    applying = true;
    try {
      Object.keys(values || {}).forEach(function (k) {
        var el = roundFieldEl(k);
        if (!el) return;
        el.value = values[k] || "";
        if (flags && flags[k] === true) { el.dataset.v528Auto = "1"; delete el.dataset.v528Manual; }
        else if (flags && flags[k] === false) { el.dataset.v528Manual = "1"; delete el.dataset.v528Auto; }
        try { el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) {}
      });
    } finally { applying = false; refreshSummary(); }
  }
  function countLines(text) { return String(text || "").split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean).length; }
  function setSummary(id, text) {
    var el = $(id);
    if (!el) return;
    var next = text || "未填写";
    if (el.textContent !== next) el.textContent = next;
  }
  function refreshSummary() {
    var v = currentValues();
    var vitals = [v.t, v.p, v.r, (v.sbp || v.dbp ? (v.sbp || "?") + "/" + (v.dbp || "?") : "")].map(function (x) { return String(x || "").trim(); }).filter(Boolean);
    setSummary("v528VitalsSummary", vitals.length ? vitals.join("，") : "未填写");
    setSummary("v528SignSummary", (v.pos ? "阳性 " + countLines(v.pos) + " 项" : "无阳性") + " · " + (v.neg ? "阴性 " + countLines(v.neg) + " 项" : "未填阴性"));
    var labN = countLines(v.labs), examN = countLines(v.exam);
    setSummary("v528AuxSummary", (labN ? "检验 " + labN + " 项" : "未录检验") + " · 辅助检查 " + (examN ? examN + " 行" : "未填"));
    var diag = String(v.diagnosis || "").replace(/\s+/g, " ").trim();
    setSummary("v528DiagSummary", diag ? (diag.length > 42 ? diag.slice(0, 42) + "…" : diag) : "未填写；可使用原诊断框的 DRG/ICD、教材胶囊与中心库联动");
  }

  function buildHostHtml() {
    var vitalsInputs = FIELD_DEFS.map(function (d) {
      return '<label class="v528-field"><span>' + d.label + '</span><input id="' + d.id + '" data-v528-bind="' + d.key + '" type="text" inputmode="decimal" placeholder="' + d.placeholder + '"></label>';
    }).join("");
    var signInputs = TEXTAREA_DEFS.map(function (d) {
      return '<label class="v528-ta"><span>' + d.label + '</span><textarea id="' + d.id + '" data-v528-bind="' + d.key + '" rows="3" placeholder="' + esc(d.placeholder) + '"></textarea></label>';
    }).join("");
    return '<style id="v528RoundCss">' +
      '#v528RoundFeatures{margin:0 0 12px;display:flex;flex-direction:column;gap:8px}' +
      '.v528-card{background:#fff;border:1.5px solid #cfe0f7;border-radius:12px;overflow:hidden;box-shadow:0 1px 4px rgba(30,64,175,.06)}' +
      '.v528-head{width:100%;display:flex;align-items:center;gap:9px;padding:10px 11px;border:0;background:linear-gradient(180deg,#f8fbff,#eef5ff);cursor:pointer;text-align:left;font-family:inherit}' +
      '.v528-no{flex:none;width:22px;height:22px;border-radius:50%;background:#2563eb;color:#fff;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center}' +
      '.v528-title{flex:none;font-size:13.5px;font-weight:800;color:#173c6e}' +
      '.v528-summary{flex:1;min-width:0;font-size:11.5px;color:#526173;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.v528-chev{flex:none;color:#64748b;font-size:18px;line-height:1;transition:transform .18s}' +
      '.v528-card.open .v528-chev{transform:rotate(90deg)}' +
      '.v528-body{display:none;padding:10px 11px 12px;border-top:1px solid #e8f0fb;background:#fff}' +
      '.v528-card.open .v528-body{display:block}' +
      '.v528-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}' +
      '.v528-field{display:flex;flex-direction:column;gap:4px;font-size:11px;font-weight:700;color:#334155}' +
      '.v528-field input{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:8px 9px;font-size:13px;background:#fff;color:#0f172a}' +
      '.v528-ta{display:flex;flex-direction:column;gap:4px;margin-top:8px;font-size:11px;font-weight:700;color:#334155}' +
      '.v528-ta textarea{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:9px;font-size:13px;line-height:1.55;min-height:64px;resize:vertical;color:#0f172a}' +
      '.v528-actions{display:flex;flex-wrap:wrap;gap:7px;margin-top:9px}' +
      '.v528-btn{border:1px solid #93c5fd;background:#eff6ff;color:#1d4ed8;border-radius:8px;padding:7px 10px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit}' +
      '.v528-btn.primary{background:#2563eb;border-color:#2563eb;color:#fff}' +
      '.v528-btn.green{background:#ecfdf5;border-color:#86efac;color:#166534}' +
      '.v528-btn.ghost{background:#fff;border-color:#cbd5e1;color:#475569}' +
      '.v528-note{margin-top:8px;font-size:11px;line-height:1.55;color:#64748b}' +
      '.v528-modal-mask{position:fixed;inset:0;background:rgba(15,23,42,.46);z-index:180000;display:none;align-items:flex-end;justify-content:center}' +
      '.v528-modal-mask.show{display:flex}' +
      '.v528-modal{width:100%;max-width:520px;max-height:86vh;overflow:auto;background:#fff;border-radius:18px 18px 0 0;padding:13px 14px 18px;box-sizing:border-box}' +
      '.v528-modal h3{margin:0 0 10px;font-size:15px;color:#173c6e}' +
      '.v528-modal label{display:block;margin-top:9px;font-size:12px;font-weight:800;color:#334155}' +
      '.v528-modal textarea{width:100%;box-sizing:border-box;margin-top:5px;border:1px solid #cbd5e1;border-radius:9px;padding:9px;font-size:13px;line-height:1.6;min-height:110px;resize:vertical}' +
      '.v528-toast{position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:181000;background:#0f766e;color:#fff;padding:9px 13px;border-radius:20px;font-size:12px;font-weight:700;box-shadow:0 6px 20px rgba(15,118,110,.28);display:none;max-width:90vw;text-align:center}' +
      '.v528-toast.show{display:block}' +
      '</style>' +
      '<div id="v528RoundFeatures">' +
        '<section class="v528-card" data-v528-card="vitals">' +
          '<button type="button" class="v528-head" data-v528-toggle><span class="v528-no">1</span><span class="v528-title">生命体征</span><span class="v528-summary" id="v528VitalsSummary">未填写</span><span class="v528-chev">›</span></button>' +
          '<div class="v528-body"><div class="v528-grid">' + vitalsInputs + '</div>' +
          '<div class="v528-note">血压仅填数字，系统按“收缩压/舒张压”展示；本卡为病程记录补充字段，不改变住院入院记录必填口径。</div></div>' +
        '</section>' +
        '<section class="v528-card" data-v528-card="signs">' +
          '<button type="button" class="v528-head" data-v528-toggle><span class="v528-no">2</span><span class="v528-title">阳性/阴性体征</span><span class="v528-summary" id="v528SignSummary">未填写</span><span class="v528-chev">›</span></button>' +
          '<div class="v528-body">' + signInputs +
            '<div class="v528-actions"><button type="button" class="v528-btn green" id="v528BringSigns">带入入院记录体征</button></div>' +
            '<div class="v528-note">阴性体征可由医生按鉴别诊断勾选/补充；本版先复用已保存的入院记录体征，不迁移或改写原数据。</div>' +
          '</div>' +
        '</section>' +
        '<section class="v528-card" data-v528-card="aux">' +
          '<button type="button" class="v528-head" data-v528-toggle><span class="v528-no">3</span><span class="v528-title">辅助检查/检验速录</span><span class="v528-summary" id="v528AuxSummary">未填写</span><span class="v528-chev">›</span></button>' +
          '<div class="v528-body"><div class="v528-actions">' +
            '<button type="button" class="v528-btn primary" id="v528OpenAux">查看/修改/保存</button>' +
            '<button type="button" class="v528-btn" id="v528OpenOcr">粘贴文本识别</button>' +
          '</div><div class="v528-note">检验行进入“检验速录”，非检验影像/检查进入原“辅助检查”字段；OCR 仅填写空值或本次自动值，不覆盖手填内容。</div></div>' +
        '</section>' +
        '<section class="v528-card" data-v528-card="diag">' +
          '<button type="button" class="v528-head" data-v528-toggle><span class="v528-no">4</span><span class="v528-title">诊断/DRG/教材联动</span><span class="v528-summary" id="v528DiagSummary">未填写</span><span class="v528-chev">›</span></button>' +
          '<div class="v528-body"><div class="v528-actions">' +
            '<button type="button" class="v528-btn primary" id="v528FocusDiag">打开原诊断框</button>' +
            '<button type="button" class="v528-btn green" id="v528BringDiag">带入当前主诊断</button>' +
          '</div><div class="v528-note">DRG/ICD、教材第10版未导入胶囊、中心库匹配继续使用原诊断框的既有联动；本卡不重复构造编码库。普通病程/查房页不新增诊断必填阻断。联网 AI 推理仍使用页面原有 AI 生成/校验面板；本版不伪造联网结果。</div></div>' +
        '</section>' +
      '</div>' +
      '<div class="v528-modal-mask" id="v528AuxModal"><div class="v528-modal">' +
        '<h3>辅助检查与检验速录</h3>' +
        '<label>辅助检查（影像、超声、CT、病理等非检验内容）<textarea id="v528AuxExam" placeholder="填写或修改辅助检查结果"></textarea></label>' +
        '<label>检验速录（每行一项；仅用于本病程记录汇总）<textarea id="v528AuxLabs" placeholder="例如：血常规：WBC 6.2×10^9/L，Hb 128g/L"></textarea></label>' +
        '<div class="v528-actions"><button type="button" class="v528-btn primary" id="v528SaveAux">保存并同步</button><button type="button" class="v528-btn ghost" id="v528CloseAux">取消</button></div>' +
      '</div></div>' +
      '<div class="v528-modal-mask" id="v528OcrModal"><div class="v528-modal">' +
        '<h3>粘贴 OCR/报告文本</h3>' +
        '<textarea id="v528OcrRaw" style="min-height:150px" placeholder="粘贴检验报告、检查报告或生命体征文本。识别结果只写入当前病程功能卡，不写入门急诊字段。"></textarea>' +
        '<div class="v528-actions"><button type="button" class="v528-btn primary" id="v528RunOcr">识别并填入</button><button type="button" class="v528-btn ghost" id="v528CloseOcr">取消</button></div>' +
      '</div></div>' +
      '<div class="v528-toast" id="v528Toast"></div>';
  }

  function toast(msg, ms) {
    var el = $("v528Toast");
    if (!el) return;
    el.textContent = msg; el.classList.add("show");
    clearTimeout(el.__t);
    el.__t = setTimeout(function () { el.classList.remove("show"); }, ms || 3200);
  }
  function ensureBatchBar() {
    var bar = $("v528BatchBar");
    if (bar) return bar;
    bar = document.createElement("div");
    bar.id = "v528BatchBar";
    bar.style.cssText = "position:fixed;left:10px;right:10px;bottom:10px;z-index:181000;display:none;align-items:center;gap:8px;background:#0f766e;color:#fff;border-radius:12px;padding:9px 10px;box-shadow:0 8px 24px rgba(15,118,110,.32);font-size:12px;font-weight:700";
    bar.innerHTML = '<span id="v528BatchText" style="flex:1;min-width:0"></span>' +
      '<button type="button" id="v528BatchJump" style="border:0;border-radius:8px;padding:6px 9px;background:#fff;color:#0f766e;font-weight:800;cursor:pointer">核对</button>' +
      '<button type="button" id="v528BatchUndo" style="border:0;border-radius:8px;padding:6px 9px;background:#ccfbf1;color:#134e4a;font-weight:800;cursor:pointer">撤回</button>';
    document.body.appendChild(bar);
    $("v528BatchJump").onclick = function () { jumpLastBatch(); };
    $("v528BatchUndo").onclick = function () { undoLastBatch(); };
    return bar;
  }
  function showBatchBar(batch) {
    var bar = ensureBatchBar();
    $("v528BatchText").textContent = "本次 OCR 已填入 " + (batch.changes || []).length + " 项，可核对或撤回。";
    bar.style.display = "flex";
  }
  function hideBatchBar() { var bar = $("v528BatchBar"); if (bar) bar.style.display = "none"; }
  function jumpLastBatch() {
    var b = window.__v528LastOcrBatch;
    if (!b || !b.changes || !b.changes.length) return;
    var cardName = cardForRoundField(b.changes[0]);
    var card = document.querySelector('[data-v528-card="' + cardName + '"]');
    if (card) {
      card.classList.add("open");
      card.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(function () {
        var input = card.querySelector("input,textarea");
        if (input) input.focus();
      }, 260);
    }
  }
  function toggleCard(card) { if (card) card.classList.toggle("open"); }
  function openModal(id) { var m = $(id); if (m) m.classList.add("show"); }
  function closeModal(id) { var m = $(id); if (m) m.classList.remove("show"); }

  function bringAdmissionSigns() {
    var p = getPatient(); if (!p) { toast("未找到当前患者档案。"); return; }
    var q = p.inquiry || {};
    var pos = q.pos || q.posSign || p.posSign || "";
    var neg = q.neg || q.negSign || p.negSign || "";
    var changed = [];
    [["ff_v528Pos", pos], ["ff_v528Neg", neg]].forEach(function (pair) {
      var el = $(pair[0]);
      if (!el || !pair[1]) return;
      if (el.value.trim() && el.dataset.v528Manual === "1") return;
      el.value = pair[1]; el.dataset.v528Auto = "1"; delete el.dataset.v528Manual;
      el.dispatchEvent(new Event("input", { bubbles: true })); changed.push(pair[0]);
    });
    refreshSummary();
    toast(changed.length ? "已带入入院记录体征，可继续修改。" : "入院记录中暂无可带入的阳性/阴性体征。");
  }
  function bringCurrentDiagnosis() {
    var p = getPatient(); if (!p) { toast("未找到当前患者档案。"); return; }
    var q = p.inquiry || {};
    var diag = q.diag || q.diagnosis || p.diagnosis || p.mainDiagnosis || "";
    var el = $("ff_diagnosis");
    if (!el) { toast("当前表单没有诊断输入框。"); return; }
    if (el.value.trim() && el.dataset.v528Manual === "1") { toast("诊断框已有手填内容，未覆盖。"); return; }
    if (!diag) { toast("当前患者档案暂未保存主诊断。"); return; }
    el.value = diag; el.dataset.v528Auto = "1"; delete el.dataset.v528Manual;
    el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true }));
    refreshSummary(); toast("已带入当前主诊断；DRG/ICD 与教材联动由原诊断框继续处理。");
  }

  function applyOcrText(raw, source) {
    if (!isRoundForm()) return null;
    var api = window.__recordOcrV410 || null;
    var ocr = parseRoundOcr(raw, api && api.parseRecord);
    var snapshot = { values: currentValues(), flags: currentFlags() };
    var res = applyRoundOcr(snapshot.values, snapshot.flags, ocr);
    res.changed = res.changed.filter(function (k) { return !!roundFieldEl(k); });
    if (!res.changed.length) { toast("未识别到可填入的新字段，或对应字段已有医生手填内容。"); return null; }
    writeValues(res.values, res.autoFlags);
    var batch = createRoundOcrBatch(snapshot, res.changed);
    window.__v528LastOcrBatch = batch;
    toast("已识别填入 " + res.changed.length + " 项（" + (source || "文本") + "）。", 3200);
    showBatchBar(batch);
    return batch;
  }
  function undoLastBatch() {
    var b = window.__v528LastOcrBatch; if (!b) return;
    var snap = restoreRoundOcrBatch(b); if (!snap) return;
    writeValues(snap.values, snap.flags);
    window.__v528LastOcrBatch = null;
    hideBatchBar();
    toast("已撤回本次 OCR 自动填入。");
  }

  /* ---------- 逐级强制提醒：上一份已归档病历只读入口 ---------- */
  function historyDocTitle(d) { return String((d && (d.docType || d.title)) || "未命名病历"); }
  function historyDocTime(d) {
    var t = String((d && d.time) || (d && d.meta && (d.meta.recordTime || d.meta.time)) || "");
    var ms = Date.parse(t.replace(/\./g, "-"));
    return isNaN(ms) ? 0 : ms;
  }
  function historyDocCategory(d) {
    if (!d) return "other";
    var m = d.meta || {}, title = historyDocTitle(d);
    if (m.fromEm) return "em";
    if (m.docId === "admission" || /入院记录|入院病历/.test(title)) return "admission";
    if (m.docId === "first" || /首次病程记录/.test(title)) return "first";
    if (m.docId === "talk" || /病情告知|谈话记录|沟通记录/.test(title)) return "talk";
    if (m.roundType === "att" || /主治医师(查房|病程)记录|主治医生查房记录/.test(title)) return "att";
    if (m.roundType === "sen" || /副主任医师查房|主任医师查房|副主任\/主任医师查房/.test(title)) return "sen";
    if (m.roundType === "plain" || /日常病程记录|普通查房记录/.test(title)) return "plain";
    return "other";
  }
  function historyStageScore(cat, stage) {
    var base = ["admission", "first", "talk"];
    if (stage === 1) return base.indexOf(cat) >= 0 ? 100 : (cat === "att" ? 70 : 40);
    if (stage === 2) return cat === "att" ? 100 : (base.indexOf(cat) >= 0 ? 90 : (cat === "sen" ? 60 : 40));
    if (stage === 3) return cat === "sen" ? 100 : (cat === "att" ? 90 : (base.indexOf(cat) >= 0 ? 80 : 50));
    if (stage === 0) return base.indexOf(cat) >= 0 ? 100 : 40;
    return 10;
  }
  function selectStageHistoryDoc(docs, stage) {
    var arr = (Array.isArray(docs) ? docs : []).filter(function (d) {
      return d && d.id && String(d.body || "").trim() && historyDocCategory(d) !== "em";
    });
    if (!arr.length) return null;
    var scored = arr.map(function (d) {
      return { d: d, score: historyStageScore(historyDocCategory(d), stage), time: historyDocTime(d) };
    });
    scored.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      if (b.time !== a.time) return b.time - a.time;
      return String(b.d.id).localeCompare(String(a.d.id));
    });
    return scored[0] ? scored[0].d : null;
  }
  function ensureHistoryViewer() {
    var mask = $("v528HistoryViewer");
    if (mask) return mask;
    mask = document.createElement("div");
    mask.id = "v528HistoryViewer";
    mask.style.cssText = "position:fixed;inset:0;background:rgba(15,23,42,.56);z-index:1000001;display:none;align-items:flex-end;justify-content:center;padding:0;box-sizing:border-box";
    mask.innerHTML = '<div style="width:100%;max-width:560px;max-height:88vh;background:#fff;border-radius:18px 18px 0 0;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 -10px 40px rgba(15,23,42,.28)">'
      + '<div style="padding:13px 15px;border-bottom:1px solid #e2e8f0;display:flex;align-items:flex-start;gap:10px">'
      + '<div style="flex:1;min-width:0"><div id="v528HistoryTitle" style="font-size:15px;font-weight:800;color:#173c6e;line-height:1.4"></div><div id="v528HistoryMeta" style="font-size:11.5px;color:#64748b;margin-top:3px"></div></div>'
      + '<button type="button" id="v528HistoryCloseX" aria-label="关闭" style="border:0;background:#f1f5f9;color:#334155;width:30px;height:30px;border-radius:50%;font-size:17px;cursor:pointer">×</button></div>'
      + '<div id="v528HistoryBody" style="flex:1;overflow:auto;padding:14px 15px;font-size:13.5px;line-height:1.75;color:#1e293b;white-space:pre-wrap;word-break:break-word;background:#fff"></div>'
      + '<div style="padding:10px 15px 16px;border-top:1px solid #e2e8f0;background:#f8fafc"><button type="button" id="v528HistoryBack" style="width:100%;padding:11px;border:0;border-radius:10px;background:#2563eb;color:#fff;font-size:14px;font-weight:800;cursor:pointer">关闭并返回逐级提醒</button></div>'
      + '</div>';
    document.body.appendChild(mask);
    function close() { mask.style.display = "none"; }
    $("v528HistoryCloseX").onclick = close;
    $("v528HistoryBack").onclick = close;
    mask.addEventListener("click", function (e) { if (e.target === mask) close(); });
    return mask;
  }
  function openHistoryViewer(doc) {
    if (!doc) return;
    var mask = ensureHistoryViewer();
    $("v528HistoryTitle").textContent = historyDocTitle(doc);
    $("v528HistoryMeta").textContent = "只读归档预览 · " + (doc.time || (doc.meta && doc.meta.recordTime) || "时间未记录") + "；不会修改当前待写草稿或阶段状态。";
    $("v528HistoryBody").textContent = String(doc.body || "");
    mask.style.display = "flex";
  }
  function injectForceHistory(mask, pid, info, pObj) {
    if (!mask) return;
    var old = $("v528ForceHistoryBox");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var p = pObj;
    if (!p) {
      try {
        var list = JSON.parse(localStorage.getItem("medPatients_v3") || "[]");
        for (var i = 0; i < list.length; i++) if (list[i].id === pid) { p = list[i]; break; }
      } catch (e) {}
    }
    var doc = selectStageHistoryDoc(p && p.docs, info && info.stage);
    if (!doc) return;
    var box = document.createElement("div");
    box.id = "v528ForceHistoryBox";
    box.style.cssText = "margin:0 0 10px";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "v528ViewPrevHistory";
    btn.className = "v502-btn";
    btn.style.cssText = "width:100%;background:#ecfdf5;color:#0f766e;border:1.5px solid #86efac;margin-top:0";
    btn.textContent = "查看上一份已完成病历：" + historyDocTitle(doc);
    btn.onclick = function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      openHistoryViewer(doc);
    };
    box.appendChild(btn);
    var body = mask.querySelector(".v502-bd");
    if (body) body.appendChild(box);
    else mask.insertBefore(box, mask.firstChild);
  }

  function bindHost(host) {
    if (host.dataset.v528Bound === "1") return;
    host.dataset.v528Bound = "1";
    host.addEventListener("click", function (e) {
      var toggle = e.target.closest ? e.target.closest("[data-v528-toggle]") : null;
      if (toggle) { toggleCard(toggle.closest(".v528-card")); return; }
      var act = e.target.closest ? e.target.closest("button[id]") : null;
      if (!act) return;
      if (act.id === "v528OpenAux") {
        var ex = $("ff_exam"), labs = $("ff_v528Labs");
        $("v528AuxExam").value = ex ? ex.value : "";
        $("v528AuxLabs").value = labs ? labs.value : "";
        openModal("v528AuxModal");
      } else if (act.id === "v528OpenOcr") { openModal("v528OcrModal"); }
      else if (act.id === "v528SaveAux") {
        var ex2 = $("ff_exam"), labs2 = $("ff_v528Labs");
        if (ex2) { ex2.value = $("v528AuxExam").value; ex2.dispatchEvent(new Event("input", { bubbles: true })); ex2.dispatchEvent(new Event("change", { bubbles: true })); }
        if (labs2) { labs2.value = $("v528AuxLabs").value; labs2.dispatchEvent(new Event("input", { bubbles: true })); }
        closeModal("v528AuxModal"); refreshSummary(); toast("辅助检查/检验速录已同步到当前表单。");
      } else if (act.id === "v528CloseAux") closeModal("v528AuxModal");
      else if (act.id === "v528RunOcr") {
        var raw = $("v528OcrRaw").value;
        var b = applyOcrText(raw, "粘贴识别");
        if (b) closeModal("v528OcrModal");
      } else if (act.id === "v528CloseOcr") closeModal("v528OcrModal");
      else if (act.id === "v528FocusDiag") {
        var d = $("ff_diagnosis"); if (d) { d.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(function () { d.focus(); }, 250); }
      } else if (act.id === "v528BringDiag") bringCurrentDiagnosis();
      else if (act.id === "v528BringSigns") bringAdmissionSigns();
    });
    document.addEventListener("input", function (e) {
      var el = e.target;
      if (!el || !el.dataset) return;
      if (el.id === "ff_exam" || el.id === "ff_diagnosis" || el.dataset.v528Bind !== undefined) {
        if (!applying) { el.dataset.v528Manual = "1"; delete el.dataset.v528Auto; }
        refreshSummary();
      }
    }, true);
  }

  function inject() {
    var fm = $("fmDynamicFields");
    if (!fm) return;
    var host = $("v528RoundFeatures");
    if (!isRoundForm()) { if (host) host.style.display = "none"; return; }
    if (host) { host.style.display = ""; refreshSummary(); return; }
    var tmp = document.createElement("div");
    tmp.innerHTML = buildHostHtml();
    var styleEl = tmp.querySelector("style");
    if (styleEl && !$("v528RoundCss")) (document.head || document.documentElement).appendChild(styleEl);
    var node = tmp.querySelector("#v528RoundFeatures");
    if (!node) return;
    var bar = $("fmWardSyncBar");
    if (bar && bar.parentNode === fm) fm.insertBefore(node, bar.nextSibling);
    else fm.insertBefore(node, fm.firstChild);
    // 检验速录隐藏字段：随 ff_ 草稿收集，不改变原数据结构。
    if (!$("ff_v528Labs")) {
      var hidden = document.createElement("input");
      hidden.type = "hidden"; hidden.id = "ff_v528Labs"; hidden.dataset.v528Bind = "labs";
      node.appendChild(hidden);
    }
    var exam = $("ff_exam"), diag = $("ff_diagnosis");
    if (exam) exam.dataset.v528Bind = "exam";
    if (diag) diag.dataset.v528Bind = "diagnosis";
    bindHost(node);
    refreshSummary();
  }

  // 复用现有 OCR 批次入口：仅在查房/病程表单激活时做本地归口；不写 em* 字段。
  function wrapOcrApi() {
    var api = window.__recordOcrV410;
    if (!api || typeof api.applyInpRecordFlow !== "function" || api.__v528RoundWrapped) return;
    var orig = api.applyInpRecordFlow;
    api.applyInpRecordFlow = function (raw, opts) {
      var ret = orig.apply(this, arguments);
      try { if (isRoundForm()) applyOcrText(raw, (opts && opts.source) || "现有OCR批次"); } catch (e) {}
      return ret;
    };
    api.__v528RoundWrapped = true;
  }

  var api = {
    parseRoundOcr: parseRoundOcr,
    classifyRoundOcrLine: classifyRoundOcrLine,
    applyRoundOcr: applyRoundOcr,
    createRoundOcrBatch: createRoundOcrBatch,
    restoreRoundOcrBatch: restoreRoundOcrBatch,
    cardForRoundField: cardForRoundField,
    roundSaveCommitOk: roundSaveCommitOk,
    roundFingerprintAllowed: roundFingerprintAllowed,
    selectStageHistoryDoc: selectStageHistoryDoc,
    historyDocCategory: historyDocCategory,
    openHistoryViewer: openHistoryViewer,
    injectForceHistory: injectForceHistory,
    inject: inject,
    applyOcrText: applyOcrText
  };
  window.__v528InjectForceHistory = injectForceHistory;
  window.__v528RoundFeatures = api;
  if (typeof globalThis !== "undefined") globalThis.__v528RoundFeatures = api;

  if (typeof document === "undefined") return;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(inject, 300); wrapOcrApi(); });
  else { setTimeout(inject, 300); wrapOcrApi(); }
  setInterval(function () { try { inject(); wrapOcrApi(); } catch (e) {} }, 1200);
  if (window.MutationObserver) {
    try { new MutationObserver(function () { inject(); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  }
})();

;

/* v528：三类查房/病程 OCR 证据池、差异选择、AI 提示词装配与已分析游标。
   仅使用住院患者库/住院速录/住院文书；不读取或写入门急诊 em* 状态。 */
(function () {
  if (window.__v528EvidenceInstalled) return;
  window.__v528EvidenceInstalled = true;
  var LS_CURSOR = "med_v528_round_evidence_cursor_v1";
  var LS_SELECTION = "med_v528_round_evidence_selection_v1";

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fnv1a(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 0x01000193) >>> 0; }
    return ("00000000" + h.toString(16)).slice(-8);
  }
  function parseNum(v) {
    if (v == null) return NaN;
    var m = String(v).replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : NaN;
  }
  function normTime(t) {
    var s = String(t || "").trim();
    if (!s) return "";
    if (/默认|未确认|待确认|未知/.test(s)) return "";
    var m = s.match(/(20\d{2})[-./年]?(\d{1,2})[-./月]?(\d{1,2})/);
    if (m) return m[1] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[3]).slice(-2);
    if (/^\d{8}$/.test(s)) return s.slice(0, 4) + "-" + s.slice(4, 6) + "-" + s.slice(6, 8);
    return s;
  }
  function detectCategory(line, hint) {
    var s = String(line || "");
    if (hint) return hint;
    if (/病理|活检|免疫组化/.test(s)) return "pathology";
    if (/CT|MRI|核磁|B超|超声|X线|胸片|造影|影像|放射|内镜|心电图/.test(s)) return "image";
    if (/血常规|尿常规|粪常规|生化|电解质|肝肾功能|心肌酶|凝血|血糖|血脂|蛋白|红细胞|白细胞|血红蛋白|血小板|中性粒|淋巴|单核|嗜酸|嗜碱|肌酐|尿素氮|尿酸|钠|钾|氯|钙|镁|磷|CRP|PCT|CK|LDH|AST|ALT|总胆红素|直接胆红素|\d+(?:\.\d+)?\s*(?:×10|g\/L|mmol\/L|μmol\/L|mg\/L|U\/L|%|ng\/mL|nmol\/L)/i.test(s)) return "lab";
    if (/体温|血压|脉搏|呼吸|T\s*[:：]|P\s*[:：]|R\s*[:：]|BP\s*[:：]/.test(s)) return "sign";
    if (/用药|口服|静滴|静脉|肌注|皮下|qd|bid|tid|qod|mg\s*\/|g\s*\/|ml\s*\/|片|胶囊|注射液/i.test(s)) return "med";
    if (/主诉|现病史|既往史|病史|查体/.test(s)) return "history";
    return "other";
  }
  function directionOf(e) {
    if (e.direction) return e.direction;
    var raw = String(e.rawText || "") + " " + String(e.flag || "");
    if (/↑|升高|增高|high/i.test(raw)) return "high";
    if (/↓|降低|减低|low/i.test(raw)) return "low";
    return "";
  }
  function evidenceFingerprint(e) {
    return fnv1a([e.patientId, e.category, e.name, e.reportTime, e.value, e.unit].join("|").toLowerCase());
  }
  function changeKeyOf(e) {
    return fnv1a([e.patientId, e.category, e.name, e.reportTime, e.unit].join("|").toLowerCase());
  }
  function normalizeEvidence(input) {
    var e = Object.assign({}, input || {});
    e.category = detectCategory(e.rawText || (e.name + " " + e.value), e.category);
    e.name = String(e.name || "").trim();
    e.value = String(e.value == null ? "" : e.value).trim();
    e.unit = String(e.unit || "").trim();
    e.reportTime = normTime(e.reportTime || e.time || e.reportDate);
    e.rawText = String(e.rawText || [e.name, e.value, e.unit].filter(Boolean).join(" ")).trim();
    e.source = e.source || e.sourceDocType || e.sourceOcrBatch || "manual";
    e.sourceDocType = e.sourceDocType || e.source || "";
    e.sourceDocId = e.sourceDocId || "";
    e.batchToken = e.batchToken || "";
    e.manualProtected = !!e.manualProtected;
    e.confirmStatus = e.confirmStatus || "confirmed";
    e.pendingReasons = Array.isArray(e.pendingReasons) ? e.pendingReasons.slice() : [];
    if (!e.reportTime && /lab|image|pathology/.test(e.category)) e.pendingReasons.push("报告时间未确认");
    if (/lab/.test(e.category) && e.value && !e.unit && !/^[+-]?\d+(?:\.\d+)?$/.test(e.value)) e.pendingReasons.push("单位异常或缺失");
    if (e.contradiction === true || /矛盾|不一致|数值冲突/.test(e.rawText)) e.pendingReasons.push("数值矛盾待核对");
    if (e.pendingReasons.length) { e.status = "pending"; e.confirmStatus = "pending"; }
    else e.status = e.status || "ready";
    e.direction = directionOf(e);
    e.fingerprint = e.fingerprint || evidenceFingerprint(e);
    e.evidenceId = e.evidenceId || e.id || ("ev_" + e.fingerprint);
    e.id = e.evidenceId;
    e.changeKey = e.changeKey || changeKeyOf(e);
    return e;
  }
  function dedupeEvidence(list) {
    var map = {}, out = [];
    (Array.isArray(list) ? list : []).forEach(function (raw) {
      var e = normalizeEvidence(raw);
      if (!e || (!e.name && !e.value && !e.rawText)) return;
      if (map[e.fingerprint]) {
        var old = map[e.fingerprint];
        old.pendingReasons = Array.from(new Set((old.pendingReasons || []).concat(e.pendingReasons || [])));
        old.rawText = old.rawText || e.rawText;
        old.manualProtected = old.manualProtected || e.manualProtected;
        return;
      }
      map[e.fingerprint] = e; out.push(e);
    });
    return out;
  }
  function parseEvidenceLines(text, base) {
    var out = [];
    String(text || "").split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (line) {
      var b = Object.assign({}, base || {}, { rawText: line });
      var cat = detectCategory(line, b.category);
      b.category = cat;
      var name = "", value = "", unit = "";
      var m = line.match(/^([^:：\d]{1,40})\s*[:：]?\s*([+-]?\d+(?:\.\d+)?)\s*([^\s,，;；]*)/);
      if (m) { name = m[1].replace(/[\s:：]+$/, ""); value = m[2]; unit = m[3] || ""; }
      else { name = line.slice(0, 48); }
      if (cat === "lab" && !value) {
        var num = line.match(/[+-]?\d+(?:\.\d+)?/);
        if (num) value = num[0];
      }
      b.name = name; b.value = value; b.unit = unit;
      out.push(normalizeEvidence(b));
    });
    return out;
  }
  function currentPatient() {
    try {
      var w = window.__wardInner;
      var ui = w && w.getUi ? w.getUi() : {};
      return (w && w.getPatient && ui.patientId) ? w.getPatient(ui.patientId) : (window.__v528CurrentPatient || null);
    } catch (e) { return null; }
  }
  function currentRound() {
    try {
      var sel = window.__wardSync && window.__wardSync.getRoundSelection ? window.__wardSync.getRoundSelection() : {};
      var kind = sel.kind || "";
      if (["att", "sen", "plain"].indexOf(kind) < 0) {
        var card = $("fmWardRoundCard");
        if (card && /主治/.test(card.textContent || "")) kind = "att";
        else if (card && /主任|副主任/.test(card.textContent || "")) kind = "sen";
        else kind = "plain";
      }
      return { kind: kind, title: sel.roundTitle || sel.title || "", seniorTitle: sel.seniorTitle || ($("rvSeniorTitle") && $("rvSeniorTitle").value) || "" };
    } catch (e) { return { kind: "plain", title: "" }; }
  }
  function collectFromPatientDocs(p, ctx) {
    var out = [];
    var currentId = "";
    try { var ui = window.__wardInner && window.__wardInner.getUi ? window.__wardInner.getUi() : {}; currentId = ui.editingDocId || ""; } catch (e) {}
    (p.docs || []).forEach(function (d) {
      if (!d || d.id === currentId || (d.meta && d.meta.fromEm)) return;
      var title = String(d.docType || d.title || "");
      var meta = d.meta || {};
      var order = /入院记录|入院病历/.test(title) || meta.docId === "admission" ? 0
        : /首次病程/.test(title) || meta.docId === "first" ? 0
        : /谈话|沟通/.test(title) || meta.docId === "talk" ? 0
        : meta.roundType === "att" || /主治/.test(title) ? 1
        : meta.roundType === "sen" || /主任/.test(title) ? 2
        : meta.roundType === "plain" || /日常病程|普通病程/.test(title) ? 3 : 4;
      var lines = parseEvidenceLines(d.body || "", {
        patientId: p.id, sourceDocId: d.id, sourceDocType: title, reportTime: d.time || meta.recordTime,
        source: "归档文书:" + title, roundOrder: order,
        isBaseline: order === 0, afterAtt: order > 1,
        ocrBatch: meta.ocrBatch || "", manualProtected: false
      });
      lines.forEach(function (e) { e.sourceDocType = title; e.roundOrder = order; e.isBaseline = order === 0; e.afterAtt = order > 1; out.push(e); });
    });
    return out;
  }
  function collectCurrentForm(p, ctx) {
    var out = [];
    function val(id) { var el = $(id); return el ? String(el.value || "").trim() : ""; }
    function pushText(cat, name, text, extra) {
      if (!text) return;
      parseEvidenceLines(text, Object.assign({ patientId: p.id, category: cat, source: "当前表单", sourceDocType: ctx.title || "当前病程", reportTime: val("ff_recordTime") || val("recordTime") || "", manualProtected: false }, extra || {})).forEach(function (e) { out.push(e); });
    }
    try {
      var bridge = window.__inpLabBridgeV391;
      var labs = bridge && bridge.getDraft ? bridge.getDraft() : (p.auxLabItems || []);
      labs.forEach(function (x) {
        out.push(normalizeEvidence({
          patientId: p.id, category: "lab", name: x.name || x.stdName || "", value: x.value || x.val || "",
          unit: x.unit || "", flag: x.flag || x.cls || "", reportTime: x.timeLabel || x.time || x.reportTime,
          source: "住院检验速录", sourceDocType: ctx.title || "当前病程", batchToken: x.batchToken || "",
          manualProtected: !!x.manualProtected, rawText: x.rawText || ((x.name || "") + " " + (x.value || x.val || "") + " " + (x.unit || ""))
        }));
      });
    } catch (e) {}
    ["ff_exam", "iqAuxExam"].forEach(function (id) { pushText("image", "辅助检查", val(id), { source: "辅助检查字段" }); });
    ["ff_v528T", "ff_v528P", "ff_v528R", "ff_v528Sbp", "ff_v528Dbp"].forEach(function (id) {
      var v = val(id); if (v) out.push(normalizeEvidence({ patientId: p.id, category: "sign", name: id.replace("ff_v528", ""), value: v, unit: /bp|Sbp|Dbp/i.test(id) ? "mmHg" : (/T/.test(id) ? "℃" : ""), source: "生命体征", sourceDocType: ctx.title || "当前病程", reportTime: val("ff_recordTime") || "" }));
    });
    pushText("sign", "阳性体征", val("ff_v528Pos") || val("iqPosSign"), { source: "阳性体征" });
    pushText("sign", "阴性体征", val("ff_v528Neg") || val("iqNegSign"), { source: "阴性体征" });
    pushText("med", "院外/当前用药", val("iqMedPre") || val("ff_v528Med"), { source: "用药字段" });
    pushText("history", "主诉/现病史/既往史", [p.chief, p.presentHistory, p.pastHistory].filter(Boolean).join("\n"), { source: "病史字段" });
    return out;
  }
  function markChanges(pool, cursor, stage) {
    var st = cursor && cursor.stages && cursor.stages[stage] ? cursor.stages[stage] : {};
    var analyzed = st.analyzed || {};
    var changeMap = st.changeKeys || {};
    pool.forEach(function (e) {
      e.analyzed = !!analyzed[e.fingerprint];
      var prev = changeMap[e.changeKey];
      e.changed = !!(prev && prev.fingerprint !== e.fingerprint);
      e.newAfterCursor = !prev;
      e.continuity = e.analyzed && /high|low|abnormal|异常|↑|↓/.test(String(e.direction || "") + String(e.rawText || ""));
    });
    return pool;
  }
  function collectRoundEvidence(p, ctx) {
    ctx = ctx || currentRound();
    if (!p) return [];
    var cursor = loadCursor(p.id);
    var pool = collectCurrentForm(p, ctx).concat(collectFromPatientDocs(p, ctx));
    pool = dedupeEvidence(pool);
    markChanges(pool, cursor, ctx.kind);
    return pool;
  }
  function selectRoundEvidence(pool, ctx) {
    ctx = ctx || {};
    var stage = ["att", "sen", "plain"].indexOf(ctx.stage) >= 0 ? ctx.stage : "plain";
    var manual = {};
    var removed = {};
    (ctx.manualIds || []).forEach(function (id) { manual[String(id)] = true; });
    (ctx.removedIds || []).forEach(function (id) { removed[String(id)] = true; });
    var selected = [], pending = [], continuity = [];
    (Array.isArray(pool) ? pool : []).forEach(function (e) {
      var isManual = !!(manual[e.id] || manual[e.fingerprint]);
      var isRemoved = !isManual && !!(removed[e.id] || removed[e.fingerprint]);
      if (isRemoved) return;
      if (e.status === "pending" && !isManual) { pending.push(e); return; }
      if (isManual) { e.manualSelected = true; selected.push(e); if (e.continuity) continuity.push(e); return; }
      if (stage === "att") {
        if (e.isBaseline || e.changed || !e.analyzed || e.continuity) selected.push(e);
      } else if (stage === "sen") {
        if (e.isBaseline && !e.changed && !ctx.includeBaseline) return;
        if (e.changed || !e.analyzed || e.continuity || (e.isBaseline && ctx.includeBaseline)) selected.push(e);
      } else {
        var isNew = !e.analyzed && e.newAfterCursor !== false;
        if (e.changed || isNew || e.continuity) selected.push(e);
      }
      if (e.continuity && selected.indexOf(e) >= 0) continuity.push(e);
    });
    var uniq = dedupeEvidence(selected);
    return { selected: uniq, pending: dedupeEvidence(pending), continuity: dedupeEvidence(continuity) };
  }
  function evidenceLine(e) {
    var parts = [e.name || "未命名项目"];
    if (e.value) parts.push(e.value);
    if (e.unit) parts.push(e.unit);
    if (e.direction) parts.push(e.direction === "high" ? "异常升高" : "异常降低");
    if (e.reportTime) parts.push("报告时间 " + e.reportTime);
    if (e.sourceDocType) parts.push("来源 " + e.sourceDocType);
    if (e.status === "pending") parts.push("【待确认：" + (e.pendingReasons || []).join("、") + "】");
    return "· [" + e.category + "] " + parts.join("，") + (e.rawText && e.rawText !== (e.name + " " + e.value + " " + e.unit) ? "；原文：" + e.rawText.slice(0, 180) : "");
  }
  function buildEvidencePrompt(p, spec, selection, ctx) {
    ctx = ctx || {};
    var stageName = { att: "主治医师查房记录", sen: "副主任/主任医师查房记录", plain: "普通病程记录" }[ctx.stage] || "查房/病程记录";
    var diag = ctx.diagnosis || (p && (p.diagnosis || (p.diagnoses || []).map(function (d) { return typeof d === "string" ? d : d.name; }).join("、"))) || "未提供";
    var lines = [
      "【本轮文书角色与任务】",
      "当前文书：" + stageName + "。只围绕本次新增/变化证据、上级评估与诊疗决策书写；不得把既往已分析且无变化的旧异常机械复制成新的分析。",
      "【患者基线与主诊断】",
      "主诊断/当前诊断：" + diag + "。过敏史：" + ((p && p.allergy) || "未提供") + "。",
      "【本次新增或变化证据（仅可使用以下已核对事实）】"
    ];
    if (!selection.selected.length) lines.push("无新增或变化的已核对证据。可写真实的病情平稳、观察、医嘱执行及已记录诊疗措施；不得编造检验数值、影像结论、用药或时间。");
    selection.selected.forEach(function (e) { lines.push(evidenceLine(e)); });
    if (selection.pending.length) {
      lines.push("【待确认证据：不得作为确定事实写入正文】");
      selection.pending.forEach(function (e) { lines.push(evidenceLine(e)); });
      lines.push("如医生已在正文显式标注“待确认/需核对”，可作为待核对事项引用；未确认前不得写成确定异常、确定数值或已执行处置。");
    }
    if (selection.continuity.length) {
      lines.push("【既往已分析关键异常的连续性参考（仅作连续性说明，不得简单复制主治文本）】");
      selection.continuity.slice(0, 12).forEach(function (e) { lines.push(evidenceLine(e)); });
    }
    lines.push("【中心库/DRG/教材/药品推理边界】",
      "可使用系统已核实的中心库、DRG/ICD、教材联想和药品库结果；没有可靠来源时不得声称已关联、已联网或已核对。用药须与过敏史、院外用药和当前医嘱一致，禁止编造剂量、用法、不良反应或相互作用。",
      "【输出约束】",
      "只输出病历正文，不输出就诊编号/住院号等标识、法律条文或依据尾注、导出说明、AI说明、占位符、Markdown标记；无新增异常时写真实平稳/观察/医嘱执行内容。所有数值、时间、检查、用药和诊断必须能在事实包或已核实库中找到依据。");
    return lines.join("\n");
  }
  function validateSavedText(text, selected) {
    var errors = [];
    String(text || "").trim();
    (selected || []).forEach(function (e) {
      if (e.status === "pending" && e.value && text.indexOf(e.value) >= 0 && !/待确认|需核对|尚未确认|待回报/.test(text)) {
        errors.push("待确认数值 " + e.value + " 被写成确定结果，请核对时间、单位和数值，或在正文中显式标注“待确认/需核对”后再保存。");
      }
    });
    return errors;
  }
  function loadCursor(pid) {
    try {
      var raw = localStorage.getItem(LS_CURSOR);
      var all = raw ? JSON.parse(raw) : {};
      return all[pid] || { version: 1, stages: {} };
    } catch (e) { return { version: 1, stages: {} }; }
  }
  function saveCursor(pid, cursor) {
    try {
      var raw = localStorage.getItem(LS_CURSOR);
      var all = raw ? JSON.parse(raw) : {};
      all[pid] = cursor;
      localStorage.setItem(LS_CURSOR, JSON.stringify(all));
      return true;
    } catch (e) { return false; }
  }
  function commitCursor(pid, stage, selected, saveInfo) {
    if (!pid || !stage) return false;
    if (!saveInfo || saveInfo.ok === false || !saveInfo.docId) return false;
    var cursor = loadCursor(pid);
    cursor.stages = cursor.stages || {};
    var st = cursor.stages[stage] || { analyzed: {}, changeKeys: {}, lastDocId: "", lastSavedAt: "", lastBodyHash: "" };
    (selected || []).forEach(function (e) {
      st.analyzed[e.fingerprint] = {
        fingerprint: e.fingerprint, changeKey: e.changeKey, name: e.name, value: e.value, unit: e.unit,
        reportTime: e.reportTime, category: e.category, sourceDocId: e.sourceDocId || "", analyzedAt: new Date().toISOString()
      };
      st.changeKeys[e.changeKey] = { fingerprint: e.fingerprint, value: e.value, reportTime: e.reportTime, updatedAt: new Date().toISOString() };
    });
    st.lastDocId = saveInfo.docId;
    st.lastSavedAt = saveInfo.time || new Date().toISOString();
    st.lastBodyHash = saveInfo.bodyHash || "";
    cursor.stages[stage] = st;
    return saveCursor(pid, cursor);
  }
  function commitFromSave(p, docType, text, item, meta) {
    if (!p || !item || !item.id) return false;
    var ctx = currentRound();
    var pool = collectRoundEvidence(p, ctx);
    var sel = selectRoundEvidence(pool, selectionContext(ctx.kind));
    var hash = "";
    try { hash = fnv1a(String(text || "")); } catch (e) {}
    return commitCursor(p.id, ctx.kind, sel.selected, { ok: true, docId: item.id, time: (meta && meta.recordTime) || "", bodyHash: hash });
  }

  /* ---------- 最小 UI：证据胶囊、全选/移除/手动加入/跳转核对 ---------- */
  var uiState = { pool: [], selection: [], pending: [], manualIds: [], removedIds: [], renderedKey: "", stage: "plain", pid: "" };
  function selectionContext(stage) {
    return { stage: stage || uiState.stage || "plain", manualIds: uiState.manualIds.slice(), removedIds: uiState.removedIds.slice() };
  }
  function ensureCard() {
    if (!$("pageForm") || $("pageForm").style.display === "none") return null;
    if ($("v528EvidenceCard")) return $("v528EvidenceCard");
    var host = $("v528RoundFeatures") || $("fmWardRoundCard");
    if (!host || !host.parentNode) return null;
    var card = document.createElement("div");
    card.id = "v528EvidenceCard";
    card.style.cssText = "margin:10px 0;padding:10px;border:1px solid #bfdbfe;border-radius:12px;background:#f8fbff;box-sizing:border-box";
    card.innerHTML = '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:7px">'
      + '<b style="font-size:13px;color:#1e40af">本轮 OCR 证据池</b>'
      + '<span id="v528EvidenceSummary" style="font-size:11px;color:#475569"></span></div>'
      + '<div id="v528EvidenceChips" style="display:flex;flex-wrap:wrap;gap:5px"></div>'
      + '<div id="v528EvidencePending" style="margin-top:7px"></div>'
      + '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:8px">'
      + '<button type="button" id="v528EvidenceAll" class="btn sm" style="padding:5px 9px;font-size:11.5px">全选新增/变化</button>'
      + '<button type="button" id="v528EvidenceManual" class="btn sm outline" style="padding:5px 9px;font-size:11.5px">手动加入旧证据</button>'
      + '<button type="button" id="v528EvidenceJump" class="btn sm outline" style="padding:5px 9px;font-size:11.5px">跳转核对字段</button></div>'
      + '<input type="hidden" id="ff_v528Evidence" data-v528-bind="evidence">';
    host.parentNode.insertBefore(card, host.nextSibling);
    $("v528EvidenceAll").onclick = function () {
      uiState.manualIds = [];
      uiState.removedIds = [];
      uiState.renderedKey = "";
      var poolSel = selectRoundEvidence(uiState.pool, selectionContext());
      uiState.selection = poolSel.selected;
      uiState.pending = poolSel.pending;
      renderChips();
    };
    $("v528EvidenceManual").onclick = openManualModal;
    $("v528EvidenceJump").onclick = function () {
      var first = uiState.selection[0];
      var map = { lab: "ff_v528Labs", image: "ff_exam", pathology: "ff_exam", sign: "ff_v528Pos", med: "iqMedPre", history: "pfPresent" };
      var id = first && map[first.category];
      var el = id && $(id);
      if (el) { try { el.scrollIntoView({ block: "center" }); el.focus(); } catch (e) {} }
    };
    return card;
  }
  function chipHtml(e, removable) {
    var label = (e.name || e.rawText || "证据").slice(0, 42) + (e.value ? " " + e.value : "");
    return '<span data-ev-id="' + esc(e.id) + '" style="display:inline-flex;align-items:center;gap:5px;max-width:100%;padding:4px 7px;border-radius:999px;background:#dbeafe;color:#1e3a8a;font-size:11px;line-height:1.35">'
      + '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:230px">' + esc(label) + '</span>'
      + (removable ? '<button type="button" data-ev-remove="' + esc(e.id) + '" style="border:0;background:transparent;color:#1e40af;font-weight:800;cursor:pointer;padding:0 2px">×</button>' : "")
      + '</span>';
  }
  function renderChips() {
    var box = $("v528EvidenceChips"), pend = $("v528EvidencePending"), sum = $("v528EvidenceSummary"), hidden = $("ff_v528Evidence");
    if (!box) return;
    var renderKey = [uiState.stage, uiState.pid, uiState.pool.length, uiState.pending.length, uiState.manualIds.join(","), uiState.removedIds.join(","), uiState.selection.map(function (e) { return e.id + ":" + e.fingerprint + ":" + e.value + ":" + e.status; }).join("|")].join("#");
    if (renderKey === uiState.renderedKey) return;
    uiState.renderedKey = renderKey;
    box.innerHTML = uiState.selection.length ? uiState.selection.map(function (e) { return chipHtml(e, true); }).join("") : '<span style="font-size:11.5px;color:#64748b">暂无自动纳入的新增/变化证据；可手动加入旧证据。</span>';
    if (pend) pend.innerHTML = uiState.pending.length ? '<div style="font-size:11px;color:#92400e;background:#fef3c7;border:1px solid #fcd34d;border-radius:8px;padding:6px 8px">待确认 ' + uiState.pending.length + ' 项（未确认前不进入确定事实）：' + uiState.pending.slice(0, 4).map(function (e) { return esc((e.name || e.rawText || "").slice(0, 24)); }).join("、") + (uiState.pending.length > 4 ? " 等" : "") + '</div>' : "";
    if (sum) sum.textContent = "新增/变化 " + uiState.selection.length + " · 待确认 " + uiState.pending.length + " · 去重池 " + uiState.pool.length;
    if (hidden) hidden.value = JSON.stringify(uiState.selection.map(function (e) { return { id: e.id, fingerprint: e.fingerprint, name: e.name, value: e.value, unit: e.unit, category: e.category, reportTime: e.reportTime, status: e.status, manualConfirmed: !!e.manualConfirmed }; }));
    Array.prototype.forEach.call(box.querySelectorAll("[data-ev-remove]"), function (btn) {
      btn.onclick = function () {
        var id = btn.getAttribute("data-ev-remove");
        uiState.selection = uiState.selection.filter(function (e) { return e.id !== id && e.fingerprint !== id; });
        uiState.manualIds = uiState.manualIds.filter(function (x) { return x !== id; });
        if (uiState.removedIds.indexOf(id) < 0) uiState.removedIds.push(id);
        uiState.renderedKey = "";
        renderChips();
      };
    });
  }
  function refreshUI() {
    try {
      if (!$("pageForm") || $("pageForm").style.display === "none") return;
      var card = ensureCard(); if (!card) return;
      var p = currentPatient(), ctx = currentRound();
      if (!p) return;
      if (uiState.pid !== p.id || uiState.stage !== ctx.kind) {
        uiState.manualIds = [];
        uiState.removedIds = [];
        uiState.renderedKey = "";
      }
      uiState.pid = p.id; uiState.stage = ctx.kind;
      uiState.pool = collectRoundEvidence(p, ctx);
      var sel = selectRoundEvidence(uiState.pool, selectionContext(ctx.kind));
      uiState.selection = sel.selected;
      uiState.pending = sel.pending;
      refreshUI._lastStage = ctx.kind; refreshUI._lastPid = p.id;
      renderChips();
    } catch (e) {}
  }
  function openManualModal() {
    var mask = $("v528EvidenceManualModal");
    if (!mask) {
      mask = document.createElement("div");
      mask.id = "v528EvidenceManualModal";
      mask.style.cssText = "position:fixed;inset:0;background:rgba(15,23,42,.52);z-index:1000002;display:none;align-items:flex-end;justify-content:center";
      mask.innerHTML = '<div style="width:100%;max-width:560px;max-height:84vh;background:#fff;border-radius:16px 16px 0 0;display:flex;flex-direction:column;overflow:hidden"><div style="padding:12px 14px;border-bottom:1px solid #e2e8f0;font-weight:800;color:#1e3a8a">手动加入旧证据</div><div id="v528EvidenceManualList" style="flex:1;overflow:auto;padding:10px 14px"></div><div style="padding:10px 14px;border-top:1px solid #e2e8f0;display:flex;gap:8px"><button id="v528EvidenceManualCancel" style="flex:1;padding:10px;border:1px solid #cbd5e1;background:#fff;border-radius:9px">取消</button><button id="v528EvidenceManualOk" style="flex:1;padding:10px;border:0;background:#2563eb;color:#fff;border-radius:9px;font-weight:800">加入所选</button></div></div>';
      document.body.appendChild(mask);
      $("v528EvidenceManualCancel").onclick = function () { mask.style.display = "none"; };
      mask.addEventListener("click", function (ev) { if (ev.target === mask) mask.style.display = "none"; });
      $("v528EvidenceManualOk").onclick = function () {
        var checks = mask.querySelectorAll("input[data-ev-manual]:checked");
        uiState.manualIds = Array.prototype.map.call(checks, function (c) { return c.value; });
        uiState.removedIds = uiState.removedIds.filter(function (id) { return uiState.manualIds.indexOf(id) < 0; });
        uiState.renderedKey = "";
        var sel = selectRoundEvidence(uiState.pool, selectionContext());
        uiState.selection = sel.selected; uiState.pending = sel.pending; renderChips(); mask.style.display = "none";
      };
    }
    var list = $("v528EvidenceManualList");
    list.innerHTML = uiState.pool.map(function (e) {
      return '<label style="display:flex;gap:8px;align-items:flex-start;padding:8px 0;border-bottom:1px dashed #e2e8f0;font-size:12px;color:#334155"><input type="checkbox" data-ev-manual value="' + esc(e.id) + '" ' + (uiState.manualIds.indexOf(e.id) >= 0 ? "checked" : "") + '><span>' + esc(evidenceLine(e)) + '</span></label>';
    }).join("") || '<div style="color:#64748b;font-size:12px">暂无可手动加入的归档/当前证据。</div>';
    mask.style.display = "flex";
  }

  function buildPromptForCurrent(p) {
    var ctx = currentRound();
    var pool = collectRoundEvidence(p, ctx);
    var sel = selectRoundEvidence(pool, selectionContext(ctx.kind));
    var diag = "";
    try { diag = ($("ff_diagnosis") && $("ff_diagnosis").value) || (p && (p.diagnosis || "")); } catch (e) {}
    return "\n\n" + buildEvidencePrompt(p, { id: "daily", title: ctx.title || "查房/病程记录" }, sel, { stage: ctx.kind, diagnosis: diag });
  }

  var api = {
    normalizeEvidence: normalizeEvidence,
    dedupeEvidence: dedupeEvidence,
    parseEvidenceLines: parseEvidenceLines,
    detectCategory: detectCategory,
    selectRoundEvidence: selectRoundEvidence,
    buildEvidencePrompt: buildEvidencePrompt,
    validateSavedText: validateSavedText,
    collectRoundEvidence: collectRoundEvidence,
    markChanges: markChanges,
    loadCursor: loadCursor,
    saveCursor: saveCursor,
    commitCursor: commitCursor,
    commitFromSave: commitFromSave,
    currentRound: currentRound,
    refreshUI: refreshUI,
    inject: ensureCard
  };
  window.__v528Evidence = api;
  if (typeof globalThis !== "undefined") globalThis.__v528Evidence = api;

  if (typeof document !== "undefined") {
    setInterval(refreshUI, 1400);
    setTimeout(refreshUI, 500);
    try { new MutationObserver(function () { refreshUI(); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    document.addEventListener("input", function () { setTimeout(refreshUI, 250); });
  }

  // 接入现有 v508 AI 提示词预览/装配；不改变原提示词主体。
  try {
    if (window.__dpAiBridgeV508 && typeof window.__dpAiBridgeV508.buildPrompt === "function" && !window.__dpAiBridgeV508.__v528EvidenceWrapped) {
      var origBuildPrompt = window.__dpAiBridgeV508.buildPrompt;
      window.__dpAiBridgeV508.buildPrompt = function (spec, p) {
        var prompt = origBuildPrompt.apply(this, arguments);
        try {
          if (spec && spec.id === "daily") prompt += buildPromptForCurrent(p || currentPatient());
        } catch (e) {}
        return prompt;
      };
      window.__dpAiBridgeV508.__v528EvidenceWrapped = true;
    }
  } catch (eBridge) {}
})();

;

/* v528：出院记录聚合、出院带药结构化状态、中心库匹配、AI 提示词、保存前 QC 与只读归档衔接。
   仅处理住院患者 p.meds（discharge=1）与本地编辑覆盖；不读写门急诊 em* 状态。 */
(function () {
  if (window.__v528DischargeInstalled) return;
  window.__v528DischargeInstalled = true;
  var LS_EDITS = "med_v528_discharge_med_edits_v1";
  var LS_ARCHIVE = "med_v528_discharge_med_archive_v1";

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function trim(s) { return String(s == null ? "" : s).replace(/^\s+|\s+$/g, ""); }
  function hashStr(s) {
    var h = 0x811c9dc5;
    s = String(s || "");
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 0x01000193) >>> 0; }
    return ("00000000" + h.toString(16)).slice(-8);
  }
  function safeJSON(raw, fallback) {
    try { return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
  }
  function loadJSON(key) {
    try { return safeJSON(localStorage.getItem(key), {}); } catch (e) { return {}; }
  }
  function saveJSON(key, obj) {
    try { localStorage.setItem(key, JSON.stringify(obj || {})); return true; } catch (e) { return false; }
  }
  function getWard() {
    try { return window.__wardInner || {}; } catch (e) { return {}; }
  }
  function currentPid() {
    try {
      var w = getWard(), ui = w.getUi ? w.getUi() : {};
      if (ui && ui.patientId) return String(ui.patientId);
    } catch (e) {}
    try {
      if (window.__v528Evidence && window.__v528Evidence.currentPatient) {
        var p0 = window.__v528Evidence.currentPatient();
        if (p0 && p0.id) return String(p0.id);
      }
    } catch (e2) {}
    return "";
  }
  function getPatient(pid) {
    var w = getWard();
    try { if (w.getPatient) return w.getPatient(pid); } catch (e) {}
    try { if (window.__edCore && window.__edCore.getPatient) return window.__edCore.getPatient(pid); } catch (e2) {}
    try {
      var all = loadJSON("medPatients_v3", []);
      for (var i = 0; i < all.length; i++) if (String(all[i].id) === String(pid)) return all[i];
    } catch (e3) {}
    return null;
  }
  function updatePatient(p) {
    try { if (window.__edCore && window.__edCore.updatePatient) return window.__edCore.updatePatient(p); } catch (e) {}
    try { if (getWard().updatePatient) return getWard().updatePatient(p); } catch (e2) {}
    return false;
  }
  function loadEdits(pid) {
    var all = loadJSON(LS_EDITS, {});
    return (pid && all[pid] && typeof all[pid] === "object") ? all[pid] : {};
  }
  function saveEdits(pid, edits) {
    if (!pid) return false;
    var all = loadJSON(LS_EDITS, {});
    all[pid] = edits || {};
    return saveJSON(LS_EDITS, all);
  }
  function medId(m, i) {
    return String((m && (m.id || m.medId || m.uuid)) || hashStr([m && m.name, m && m.dose, m && m.freq, m && m.start, i].join("|")));
  }
  function drugStem(name) {
    var n = String(name || "").split(/[（(]/)[0].trim();
    n = n.replace(/^(苯磺酸|苯磺酸左旋|盐酸|硫酸|硫酸氢|酒石酸|琥珀酸|马来酸|草酸|磷酸|乳糖酸|枸橼酸|富马酸|门冬氨酸|氢溴酸|甲磺酸|对甲苯磺酸|葡萄糖酸|硝酸|乳酸|醋酸|硬脂酸)+/, "");
    n = n.replace(/(薄膜衣片|肠溶控释片|控释片|缓释片|肠溶片|分散片|咀嚼片|泡腾片|含片|舌下片|口腔崩解片|片剂|片|软胶囊|肠溶胶囊|缓释胶囊|控释胶囊|胶囊剂|胶囊|干混悬剂|混悬剂|颗粒剂|颗粒|滴丸|丸剂|丸|口服液|口服溶液|溶液剂|溶液|糖浆|注射液|注射用|粉针|粉针剂|冻干粉针|喷雾剂|气雾剂|吸入剂|软膏|乳膏|凝胶|贴剂|栓剂|滴眼液|滴耳液)+$/, "");
    return n || String(name || "").trim();
  }
  function sectionText(entry, labels) {
    if (!entry || !Array.isArray(entry.secs)) return "";
    for (var i = 0; i < entry.secs.length; i++) {
      var sec = entry.secs[i] || [];
      var title = String(sec[0] || "");
      for (var j = 0; j < labels.length; j++) {
        if (title.indexOf(labels[j]) >= 0) return trim(sec[1] || "");
      }
    }
    return "";
  }
  function findDrmEntry(stem) {
    var arr = (window.EXT_KB_DATA && window.EXT_KB_DATA.drm) || [];
    var best = null;
    for (var i = 0; i < arr.length; i++) {
      var it = arr[i];
      if (!it || !it.n) continue;
      var nn = drugStem(it.n);
      if (it.n === stem || nn === stem) return it;
      if (!best && stem.length >= 2 && (nn.indexOf(stem) >= 0 || it.n.indexOf(stem) >= 0)) best = it;
    }
    return best;
  }
  function findDrugLibrary(name) {
    var stem = drugStem(name), out = { spec: "", usage: "", adverse: "", caution: "", purpose: "", source: [] };
    if (!stem) return out;
    try {
      var drm = findDrmEntry(stem);
      if (drm) {
        out.usage = sectionText(drm, ["Sig", "用法用量", "用法", "用量"]);
        out.adverse = sectionText(drm, ["不良反应", "副作用", "毒性反应"]);
        out.caution = sectionText(drm, ["禁忌", "注意事项", "慎用"]);
        out.purpose = sectionText(drm, ["适应证", "适应症", "药理作用", "作用"]);
        if (out.usage || out.adverse || out.caution || out.purpose) out.source.push("临床用药速查库");
      }
    } catch (eDrm) {}
    try {
      var hub = window.__centerKb && window.__centerKb.searchHub ? window.__centerKb.searchHub(stem, "drug") : null;
      var list = hub && hub.drug ? hub.drug : [];
      for (var i = 0; i < list.length; i++) {
        var raw = list[i] && list[i].raw ? list[i].raw : list[i];
        if (!raw) continue;
        if (!out.spec && Array.isArray(raw.specs) && raw.specs.length) {
          out.spec = raw.specs.slice(0, 2).map(function (s) { return (s && (s.sp || s.spec)) || ""; }).filter(Boolean).join("、");
        }
        if (!out.adverse && (raw.adverseReaction || raw.adverse || raw.sideEffect)) out.adverse = trim(raw.adverseReaction || raw.adverse || raw.sideEffect);
        if (!out.usage && (raw.usage || raw.dosage || raw.sig)) out.usage = trim(raw.usage || raw.dosage || raw.sig);
        if (!out.caution && (raw.caution || raw.contraindication || raw.contraindications)) out.caution = trim(raw.caution || raw.contraindication || raw.contraindications);
        if (raw.name && (raw.name === stem || drugStem(raw.name) === stem)) {
          if (!out.source.length) out.source.push("中心药品库");
        }
      }
    } catch (eHub) {}
    return out;
  }
  function allergyCheck(drugName, allergyText) {
    var a = trim(allergyText);
    if (!a) return { status: "unknown", text: "未填写过敏史，需人工核对" };
    if (/^无$|未发现|否认|未见/.test(a)) return { status: "clear", text: "过敏史记录为无/否认；仍需按处方和说明书核对" };
    var stem = drugStem(drugName), full = String(drugName || "");
    var isPen = /青霉素/.test(a), isCeph = /头孢/.test(a);
    if (isPen && /阿莫西林|氨苄西林|青霉素|哌拉西林|阿洛西林|美洛西林/.test(stem)) {
      return { status: "conflict", text: "过敏冲突：患者过敏史含青霉素，本药为青霉素类，须立即停用并由医师更换/评估" };
    }
    if (isCeph && /头孢|先锋/.test(stem)) {
      return { status: "conflict", text: "过敏冲突：患者过敏史含头孢类，本药为头孢类，须立即核对并由医师评估" };
    }
    var parts = a.split(/[，,、；;。\s]+/);
    for (var i = 0; i < parts.length; i++) {
      var term = parts[i].replace(/过敏史|过敏/g, "").trim();
      if (term.length < 2) continue;
      if (stem.indexOf(term) >= 0 || full.indexOf(term) >= 0 || term.indexOf(stem) >= 0) {
        return { status: "conflict", text: "过敏冲突：过敏史含「" + term + "」，与本药名称/类别相关，须人工确认" };
      }
    }
    return { status: "manual", text: "有过敏史记录但未自动匹配本药，需人工核对" };
  }
  function courseFromStartEnd(m) {
    if (!m) return "";
    if (m.courseOrTotal || m.course || m.total) return trim(m.courseOrTotal || m.course || m.total);
    if (m.start && m.end) return String(m.start).slice(0, 10) + "至" + String(m.end).slice(0, 10);
    return "";
  }
  function canonicalMed(m, index, edits, patient) {
    m = m || {};
    var id = medId(m, index);
    var lib = findDrugLibrary(m.name || m.genericName);
    var allergy = allergyCheck(m.name || m.genericName, (patient && (patient.allergy || (patient.inquiry && patient.inquiry.allergy))) || "");
    var base = {
      id: id,
      sourceMedId: String(m.id || m.medId || ""),
      drugName: trim(m.genericName || m.name),
      genericName: trim(m.genericName || m.name),
      spec: trim(m.spec || lib.spec),
      dose: trim(m.dose),
      doseUnit: trim(m.unit),
      route: trim(m.route),
      frequency: trim(m.freq || m.frequency),
      courseOrTotal: trim(m.course || m.courseOrTotal || m.total || courseFromStartEnd(m)),
      purpose: trim(m.purpose || lib.purpose),
      adverseReaction: trim(lib.adverse),
      caution: trim(m.caution || lib.caution),
      allergyStatus: allergy.status,
      allergyCheckResult: allergy.text,
      source: "p.meds[discharge=1]",
      librarySource: lib.source.join("、"),
      libraryUsageReference: trim(lib.usage),
      manualFields: [],
      raw: m
    };
    var edit = (edits && edits[id]) || {};
    Object.keys(edit).forEach(function (k) {
      if (k in base && k !== "raw" && edit[k] !== undefined) {
        base[k] = edit[k];
        if (base.manualFields.indexOf(k) < 0) base.manualFields.push(k);
      }
    });
    base.missingFields = missingFields(base);
    base.needsManual = base.missingFields.length > 0 || allergy.status === "conflict" || allergy.status === "manual" || allergy.status === "unknown";
    return base;
  }
  function missingFields(m) {
    var miss = [];
    if (!m.drugName) miss.push("drugName");
    if (!m.dose || !/\d/.test(m.dose)) miss.push("dose");
    if (!m.frequency || !/(\d|qd|bid|tid|qid|qn|q\d+\s*h|每日|每\s*\d+\s*小时)/i.test(m.frequency)) miss.push("frequency");
    if (!m.adverseReaction) miss.push("adverseReaction");
    if (!m.route) miss.push("route");
    if (!m.courseOrTotal) miss.push("courseOrTotal");
    if (!m.purpose) miss.push("purpose");
    return miss;
  }
  function collectDischargeMeds(p, edits) {
    p = p || {};
    var pid = p.id || currentPid();
    edits = edits || loadEdits(pid);
    var raw = (p.meds || []).filter(function (m) { return m && m.name && String(m.discharge) === "1"; });
    if (!raw.length && Array.isArray(p.v528DischargeMeds) && p.v528DischargeMeds.length) {
      raw = p.v528DischargeMeds.map(function (m, i) {
        return { id: m.sourceMedId || m.id, name: m.drugName || m.genericName, dose: m.dose, unit: m.doseUnit, route: m.route, freq: m.frequency, start: m.start, end: m.end, discharge: "1", _archived: true };
      });
    }
    return raw.map(function (m, i) { return canonicalMed(m, i, edits, p); });
  }
  function validateMeds(meds) {
    var errors = [], warnings = [];
    (meds || []).forEach(function (m, idx) {
      var label = "第" + (idx + 1) + "项「" + (m.drugName || "未命名药品") + "」";
      function push(field, title, detail, fatal) {
        var item = { severity: fatal ? "fatal" : "warning", medId: m.id, drugName: m.drugName, field: field, title: label + title, detail: detail || "" };
        if (fatal) errors.push(item); else warnings.push(item);
      }
      if (!m.drugName) push("drugName", "缺少药品通用名", "请补全出院带药名称。", true);
      if (!m.dose || !/\d/.test(m.dose)) push("dose", "剂量不完整", "未识别到具体剂量数字；AI 不得编造剂量。", true);
      if (!m.frequency || !/(\d|qd|bid|tid|qid|qn|q\d+\s*h|每日|每\s*\d+\s*小时)/i.test(m.frequency)) push("frequency", "频次不完整", "未识别到明确频次（如 qd/bid/tid）；AI 不得编造频次。", true);
      if (!m.adverseReaction) push("adverseReaction", "缺少可靠不良反应数据", "中心库/说明书未匹配到不良反应，或医生未人工补充；不得写“无不良反应”。", true);
      if (m.allergyStatus === "conflict") push("allergy", "存在过敏冲突", m.allergyCheckResult, true);
      if (!m.route) push("route", "给药途径不完整", "未识别到口服/静滴等给药途径；AI 不得编造。", true);
      if (!m.courseOrTotal) push("courseOrTotal", "疗程/总量待补充", "建议补充疗程或总量。", false);
      if (!m.purpose) push("purpose", "用药目的待补充", "建议补充用药目的；无可靠依据时不要由 AI 编造。", false);
      if (m.allergyStatus === "unknown" || m.allergyStatus === "manual") push("allergy", "过敏史需人工核对", m.allergyCheckResult, false);
    });
    return { fatal: errors.length > 0, errors: errors, warnings: warnings };
  }
  function validateSavedText(text, meds) {
    var errors = [];
    text = String(text || "");
    (meds || []).forEach(function (m) {
      if (!m.adverseReaction && m.drugName && text.indexOf(m.drugName) >= 0 && /无不良反应|未见不良反应|未发生不良反应/.test(text)) {
        errors.push({ severity: "fatal", medId: m.id, drugName: m.drugName, field: "adverseReaction", title: "缺少不良反应依据却写“无不良反应”", detail: m.drugName + " 无可靠不良反应数据，只能提示需人工补充/核实。" });
      }
    });
    return errors;
  }
  function collectForSave(p, text) {
    p = p || getPatient(currentPid()) || {};
    var edits = loadEdits(p.id);
    var meds = collectDischargeMeds(p, edits);
    var qc = validateMeds(meds);
    var textErrors = validateSavedText(text, meds);
    return {
      p: p,
      meds: meds,
      edits: edits,
      errors: qc.errors.concat(textErrors),
      warnings: qc.warnings,
      fatal: qc.fatal || textErrors.length > 0
    };
  }
  function summarizeValue(v, max) {
    if (v == null) return "";
    var s;
    if (typeof v === "object") {
      try { s = JSON.stringify(v); } catch (e) { s = String(v); }
    } else s = String(v);
    s = s.replace(/\s+/g, " ").trim();
    return max && s.length > max ? s.slice(0, max) + "…" : s;
  }
  function collectHospitalFacts(p) {
    p = p || {};
    var out = [];
    function add(title, text) {
      text = trim(text);
      if (text) out.push("【" + title + "】" + summarizeValue(text, 1800));
    }
    var diag = (p.diagnoses || []).map(function (d) {
      return [d.text, d.kind, d.drg || d.drgCode || "", d.icd || d.icdCode || ""].filter(Boolean).join(" ");
    });
    add("诊断/DRG/ICD", diag.join("；"));
    var simpleKeys = [
      ["检验", ["labs", "auxLabItems"]],
      ["影像/检查", ["exams", "examItems", "images", "imaging", "checks", "auxExam"]],
      ["病理", ["pathologies", "pathologyItems", "pathology"]],
      ["手术/操作", ["operations", "procedures", "surgeries", "operationRecords"]],
      ["用药", ["meds"]]
    ];
    simpleKeys.forEach(function (pair) {
      var vals = [];
      pair[1].forEach(function (k) { if (Array.isArray(p[k])) vals = vals.concat(p[k]); });
      if (vals.length) add(pair[0], vals.map(function (v) {
        return typeof v === "string" ? v : [v.name || v.title || v.drugName, v.value || v.result || v.dose || "", v.unit || "", v.time || v.reportTime || "", v.note || v.desc || ""].filter(Boolean).join(" ");
      }).join("；"));
    });
    var relevant = (p.docs || []).filter(function (d) {
      var t = String((d && (d.docType || d.title)) || "");
      return /入院|首次病程|病程|查房|手术|操作|病理|影像|检查|检验|出院/.test(t);
    }).slice(-8);
    add("已归档相关文书摘要", relevant.map(function (d) {
      return (d.docType || d.title || "文书") + "（" + (d.time || (d.meta && d.meta.recordTime) || "") + "）：" + summarizeValue(d.body || "", 900);
    }).join("\n"));
    return out.join("\n");
  }
  function currentFormValues() {
    if (typeof document === "undefined") return {};
    var ids = ["admitDate", "dischargeDate", "recordTime", "admitCond", "admitDiag", "course", "outDiag", "outCond", "advice", "diagnosis"];
    var f = {};
    ids.forEach(function (id) {
      var el = $("ff_" + id);
      if (el) f[id] = el.value || "";
    });
    return f;
  }
  function buildDischargePrompt(p, meds, facts, form) {
    p = p || {}; form = form || {}; meds = meds || [];
    var lines = [];
    lines.push("【出院记录角色与任务】");
    lines.push("你是住院病历书写助手。只能依据当前患者事实包、表单已填内容和已核实中心库生成出院记录；不得编造数值、时间、诊断、检查、手术、用药、剂量、频次、疗程、不良反应或随访结果。");
    lines.push("【患者基线与诊断】");
    lines.push("姓名：" + (p.name || "未提供") + "；入院日期：" + (form.admitDate || p.admitDate || "") + "；出院日期：" + (form.dischargeDate || p.dischargeDate || "") + "；入院诊断：" + (form.admitDiag || "") + "；出院诊断：" + (form.outDiag || "") + "。");
    lines.push("【本次住院聚合事实】");
    lines.push(facts || collectHospitalFacts(p));
    lines.push("【出院情况/诊疗经过/医嘱表单素材】");
    lines.push("诊疗经过：" + (form.course || "") + "\n出院情况：" + (form.outCond || "") + "\n出院医嘱原稿：" + (form.advice || ""));
    if (meds.length) {
      lines.push("【出院带药结构化事实（仅可使用以下字段；缺失项必须标为需人工补充/核实）】");
      meds.forEach(function (m, i) {
        lines.push((i + 1) + ". " + m.drugName + (m.spec ? " " + m.spec : "")
          + "；剂量：" + (m.dose || "【需人工补充剂量】") + (m.doseUnit || "")
          + "；途径：" + (m.route || "【需人工补充途径】")
          + "；频次：" + (m.frequency || "【需人工补充频次】")
          + "；疗程/总量：" + (m.courseOrTotal || "【需人工补充疗程/总量】")
          + "；用药目的：" + (m.purpose || "【需人工补充用药目的】")
          + "；可靠不良反应/注意事项：" + (m.adverseReaction || "【需人工补充/核实：当前无可靠不良反应数据，禁止写“无不良反应”】")
          + (m.caution ? "；禁忌/注意：" + m.caution : "")
          + "；过敏核查：" + m.allergyCheckResult + "。");
        if (m.librarySource) lines.push("   来源：" + m.librarySource + "；医保编号/类别等元数据不得写入病历正文。");
      });
    } else {
      lines.push("【出院带药】当前未识别到勾选“出院带药”的结构化医嘱。若医生已在出院医嘱中明确写“无”，可按无带药输出；不得虚构药品。");
    }
    lines.push("【输出约束】");
    lines.push("1. 出院带药逐药按“药名+规格 剂量 途径 频次×疗程；用药目的；主要不良反应及注意事项”组织；缺少可靠不良反应、剂量、频次或过敏核查未完成时，只能输出“需人工补充/核实”，不得输出“无不良反应”。");
    lines.push("2. 出院诊断、诊疗经过、疗效、出院情况、复查随访须与事实包和表单一致；没有依据的内容不要写成已完成事实。");
    lines.push("3. 不输出就诊编号/住院号等标识、医保编号/类别、法律条文或依据尾注、导出说明、AI说明、占位符和 Markdown 标记。");
    return lines.join("\n");
  }
  function buildPromptForCurrent(p) {
    p = p || getPatient(currentPid()) || {};
    var meds = collectDischargeMeds(p);
    return "\n\n" + buildDischargePrompt(p, meds, collectHospitalFacts(p), currentFormValues());
  }
  function formatAdvice(meds) {
    if (!meds || !meds.length) return "";
    return meds.map(function (m, i) {
      var purpose = m.purpose || "【需人工补充用药目的】";
      var adr = m.adverseReaction || "【需人工补充/核实主要不良反应及注意事项】";
      var caution = m.caution ? "；" + m.caution : "";
      return (i + 1) + ". " + m.drugName + (m.spec ? " " + m.spec : "")
        + " " + (m.dose || "【需补充剂量】") + (m.doseUnit || "")
        + " " + (m.route || "【需补充途径】")
        + " " + (m.frequency || "【需补充频次】")
        + (m.courseOrTotal ? "×" + m.courseOrTotal : "")
        + "；用药目的：" + purpose
        + "；主要不良反应及注意事项：" + adr + caution + "。";
    }).join("\n");
  }
  function mergeAdviceIntoText(oldText, block) {
    oldText = String(oldText || "");
    block = String(block || "").trim();
    if (!block) return oldText;
    var lines = oldText.split("\n");
    var start = -1, end = -1;
    for (var i = 0; i < lines.length; i++) {
      var l = trim(lines[i]);
      if (start < 0 && /^(?:\d+\s*[.、．]\s*)?出院带药/.test(l)) { start = i; continue; }
      if (start >= 0 && /^\d+\s*[.、．]/.test(l) && !/出院带药/.test(l)) { end = i; break; }
    }
    if (start >= 0) {
      var tail = end >= 0 ? lines.slice(end) : [];
      while (tail.length && !trim(tail[0])) tail.shift();
      var head = lines.slice(0, start);
      while (head.length && !trim(head[head.length - 1])) head.pop();
      var merged = head.concat(block.split("\n"));
      if (tail.length) { merged.push(""); merged = merged.concat(tail); }
      return merged.join("\n");
    }
    return block + (oldText.trim() ? "\n\n" + oldText.trim() : "");
  }
  function commitArchive(p, item, meta) {
    if (!p || !item || !item.id) return false;
    try {
      var meds = collectDischargeMeds(p);
      p.v528DischargeMeds = meds;
      var all = loadJSON(LS_ARCHIVE, {});
      all[p.id] = { docId: item.id, time: (meta && meta.recordTime) || "", meds: meds };
      saveJSON(LS_ARCHIVE, all);
      updatePatient(p);
      return true;
    } catch (e) { return false; }
  }

  /* ---------- 最小结构化 UI：仅出院记录表单 ---------- */
  var uiState = { pid: "", sig: "", lastFocus: "" };
  function dischargeActive() {
    try {
      var w = getWard(), ui = w.getUi ? w.getUi() : {};
      if (ui && (ui.docTypeId === "discharge" || ui.docTypeId === "inOut24")) return true;
    } catch (e) {}
    return !!$("ff_advice");
  }
  function ensureCard() {
    if (typeof document === "undefined" || !$("pageForm") || $("pageForm").style.display === "none") return null;
    var advice = $("ff_advice");
    if (!dischargeActive() || !advice) {
      var old = $("v528DischargeMedCard");
      if (old && old.parentNode) old.parentNode.removeChild(old);
      return null;
    }
    var card = $("v528DischargeMedCard");
    if (!card) {
      card = document.createElement("div");
      card.id = "v528DischargeMedCard";
      card.style.cssText = "margin:10px 0;padding:10px;border:1px solid #99f6e4;border-radius:12px;background:#f0fdfa;box-sizing:border-box";
      var host = advice.closest(".field") || advice.closest("div") || advice.parentNode;
      if (host && host.parentNode) host.parentNode.insertBefore(card, host.nextSibling);
      else $("pageForm").appendChild(card);
      card.innerHTML =
        '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px">'
        + '<b style="font-size:13px;color:#0f766e">出院带药结构化核对</b>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap">'
        + '<button type="button" id="v528DcApply" class="btn sm" style="padding:5px 9px;font-size:11.5px">插入/更新医嘱格式</button>'
        + '<button type="button" id="v528DcRefresh" class="btn sm outline" style="padding:5px 9px;font-size:11.5px">重新匹配库</button></div></div>'
        + '<div id="v528DcSummary" style="font-size:11.5px;margin-bottom:7px"></div>'
        + '<div id="v528DcList"></div>'
        + '<div style="font-size:11px;color:#64748b;margin-top:7px">说明：剂量、频次、不良反应或过敏冲突未补齐时，AI 采用/覆盖保存会被致命校验拦截；手动修改保存在本机患者维度，保存成功后随归档结构化快照留存。</div>';
      $("v528DcApply").onclick = function () {
        var p = getPatient(currentPid());
        var block = formatAdvice(collectDischargeMeds(p));
        if (!block) { alert("当前没有识别到出院带药。"); return; }
        advice.value = mergeAdviceIntoText(advice.value, block);
        try { advice.dispatchEvent(new Event("input", { bubbles: true })); advice.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) {}
      };
      $("v528DcRefresh").onclick = function () { uiState.sig = ""; renderCard(true); };
      card.addEventListener("input", function (ev) {
        var input = ev.target.closest ? ev.target.closest("input,textarea") : null;
        if (!input || !input.dataset || !input.dataset.dcMed || !input.dataset.dcField) return;
        var pid = currentPid(), edits = loadEdits(pid);
        var id = input.dataset.dcMed, field = input.dataset.dcField;
        edits[id] = edits[id] || {};
        edits[id][field] = input.value;
        saveEdits(pid, edits);
        updateSummaryOnly();
      });
    }
    return card;
  }
  function fieldInput(m, field, label, textarea) {
    var val = m[field] == null ? "" : m[field];
    var style = "width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:7px;padding:5px 7px;font-size:12px;margin-top:3px";
    var ctrl = textarea
      ? '<textarea rows="2" data-dc-med="' + esc(m.id) + '" data-dc-field="' + field + '" style="' + style + '">' + esc(val) + '</textarea>'
      : '<input type="text" data-dc-med="' + esc(m.id) + '" data-dc-field="' + field + '" value="' + esc(val) + '" style="' + style + '">';
    return '<label style="display:block;font-size:11px;color:#475569;margin:5px 0">' + label + ctrl + '</label>';
  }
  function renderCard(force) {
    var card = ensureCard();
    if (!card) return;
    var pid = currentPid();
    if (uiState.pid !== pid) { uiState.pid = pid; uiState.sig = ""; }
    var p = getPatient(pid) || {};
    var meds = collectDischargeMeds(p);
    var qc = validateMeds(meds);
    var sig = JSON.stringify(meds.map(function (m) { return [m.id, m.drugName, m.spec, m.dose, m.doseUnit, m.route, m.frequency, m.courseOrTotal, m.purpose, m.adverseReaction, m.caution, m.allergyStatus, m.manualFields]; }));
    var active = document.activeElement;
    if (!force && active && card.contains(active) && active.dataset && active.dataset.dcMed) return;
    if (!force && sig === uiState.sig) return;
    uiState.sig = sig;
    var sum = $("v528DcSummary");
    if (sum) {
      sum.innerHTML = qc.errors.length
        ? '<span style="color:#b91c1c;font-weight:800">致命待补 ' + qc.errors.length + ' 项；AI 采用/覆盖保存将被拦截。</span>'
        : (meds.length ? '<span style="color:#15803d;font-weight:800">已识别 ' + meds.length + ' 项出院带药，必填项通过。</span>' : '<span style="color:#64748b">未识别到出院带药；如无带药请在出院医嘱中写明“无”。</span>')
        + (qc.warnings.length ? ' <span style="color:#92400e">建议补充 ' + qc.warnings.length + ' 项（途径/疗程/目的/过敏人工核对）。</span>' : "");
    }
    var list = $("v528DcList");
    if (!list) return;
    list.innerHTML = meds.length ? meds.map(function (m, idx) {
      var errs = qc.errors.filter(function (e) { return e.medId === m.id; });
      var warns = qc.warnings.filter(function (e) { return e.medId === m.id; });
      var red = errs.length ? "border-color:#fca5a5;background:#fff1f2" : "border-color:#ccfbf1;background:#fff";
      var msg = errs.map(function (e) { return esc(e.title + "：" + e.detail); }).join("；");
      var warnMsg = warns.map(function (e) { return esc(e.title); }).join("；");
      return '<div style="border:1px solid #99f6e4;border-radius:10px;padding:8px;margin-bottom:8px;' + red + '">'
        + '<div style="font-weight:800;font-size:12.5px;color:#134e4a">' + (idx + 1) + '. ' + esc(m.drugName || "未命名药品") + (m.spec ? " <span style='color:#64748b;font-weight:400'>" + esc(m.spec) + "</span>" : "") + '</div>'
        + (msg ? '<div style="color:#b91c1c;font-size:11px;margin-top:4px">⛔ ' + msg + '</div>' : "")
        + (warnMsg ? '<div style="color:#92400e;font-size:11px;margin-top:3px">⚠ ' + warnMsg + '</div>' : "")
        + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">'
        + fieldInput(m, "dose", "剂量（含单位可填在剂量内）")
        + fieldInput(m, "route", "给药途径")
        + fieldInput(m, "frequency", "频次")
        + fieldInput(m, "courseOrTotal", "疗程/总量")
        + '</div>'
        + fieldInput(m, "purpose", "用药目的", true)
        + fieldInput(m, "adverseReaction", "主要不良反应/注意事项（无可靠库数据时请人工补充，禁止写“无”）", true)
        + fieldInput(m, "caution", "禁忌/其他注意事项", true)
        + '<div style="font-size:10.5px;color:#64748b;margin-top:4px">过敏核查：' + esc(m.allergyCheckResult) + (m.librarySource ? "；库来源：" + esc(m.librarySource) : "；未匹配到可靠说明书/中心库字段") + '</div>'
        + '</div>';
    }).join("") : "";
  }
  function updateSummaryOnly() { uiState.sig = ""; renderCard(false); }
  function refreshUI() {
    try {
      if (typeof document === "undefined") return;
      if (!$("pageForm") || $("pageForm").style.display === "none") return;
      if (!dischargeActive()) { var old = $("v528DischargeMedCard"); if (old) old.style.display = "none"; return; }
      var card = ensureCard();
      if (card) { card.style.display = ""; renderCard(false); }
    } catch (e) {}
  }

  var api = {
    drugStem: drugStem,
    findDrugLibrary: findDrugLibrary,
    allergyCheck: allergyCheck,
    collectDischargeMeds: collectDischargeMeds,
    canonicalMed: canonicalMed,
    validateMeds: validateMeds,
    validateSavedText: validateSavedText,
    collectForSave: collectForSave,
    collectHospitalFacts: collectHospitalFacts,
    buildDischargePrompt: buildDischargePrompt,
    buildPromptForCurrent: buildPromptForCurrent,
    formatAdvice: formatAdvice,
    mergeAdviceIntoText: mergeAdviceIntoText,
    commitArchive: commitArchive,
    loadEdits: loadEdits,
    saveEdits: saveEdits,
    refreshUI: refreshUI,
    ensureCard: ensureCard
  };
  window.__v528Discharge = api;
  if (typeof globalThis !== "undefined") globalThis.__v528Discharge = api;

  if (typeof document !== "undefined") {
    setInterval(refreshUI, 1300);
    setTimeout(refreshUI, 600);
    try { new MutationObserver(function () { refreshUI(); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    document.addEventListener("input", function () { setTimeout(refreshUI, 250); });
  }

  try {
    if (window.__dpAiBridgeV508 && typeof window.__dpAiBridgeV508.buildPrompt === "function" && !window.__dpAiBridgeV508.__v528DischargeWrapped) {
      var origPrompt = window.__dpAiBridgeV508.buildPrompt;
      window.__dpAiBridgeV508.buildPrompt = function (spec, p) {
        var prompt = origPrompt.apply(this, arguments);
        try {
          if (spec && (spec.id === "discharge" || spec.id === "inOut24")) {
            prompt += buildPromptForCurrent(p || getPatient(currentPid()));
          }
        } catch (e) {}
        return prompt;
      };
      window.__dpAiBridgeV508.__v528DischargeWrapped = true;
    }
  } catch (ePrompt) {}
})();

;

/* v528 保存前证据闸门：从 doExecuteAdoptSave 抽出的纯判定函数。
   正常无错误放行；待确认/一致性错误或校验器自身异常均 fatal，由调用方中止保存。 */
(function () {
  "use strict";
  function asErrorObject(e, fallbackTitle) {
    if (typeof e === "string") return { title: fallbackTitle || "OCR证据待核对", detail: e, message: e };
    if (!e || typeof e !== "object") return { title: fallbackTitle || "OCR证据待核对", detail: String(e || ""), message: String(e || "") };
    return {
      title: e.title || fallbackTitle || "OCR证据待核对",
      detail: e.detail || e.message || "",
      message: e.message || e.detail || "",
      field: e.field || "",
      medId: e.medId || ""
    };
  }
  function runRoundEvidenceSaveGateV528(ctx, p, text) {
    ctx = ctx || {};
    p = p || ctx.p || {};
    text = String(text == null ? "" : text);
    if (ctx.specId !== "daily") {
      return { fatal: false, errors: [], skipped: true, reason: "not_daily" };
    }
    if (!window.__v528Evidence) {
      return {
        fatal: true,
        errors: [{ title: "OCR证据校验器未就绪", detail: "住院病程证据池未加载，已中止 AI 采用保存；正文、草稿与粘贴内容保留。" }],
        messages: ["OCR证据校验器未就绪"],
        selected: []
      };
    }
    try {
      var ev = window.__v528Evidence;
      var evCtx = ev.currentRound ? ev.currentRound() : {};
      var evPool = ev.collectRoundEvidence(p, evCtx);
      var evSel = ev.selectRoundEvidence(evPool, { stage: evCtx.kind });
      var rawErrors = ev.validateSavedText(text, evSel.selected) || [];
      if (!Array.isArray(rawErrors)) rawErrors = [String(rawErrors)];
      var errors = rawErrors.map(function (e) { return asErrorObject(e, "OCR证据待核对"); });
      return {
        fatal: errors.length > 0,
        errors: errors,
        messages: errors.map(function (e) { return e.detail || e.message; }),
        selected: evSel.selected || [],
        context: evCtx,
        poolSize: Array.isArray(evPool) ? evPool.length : 0
      };
    } catch (e) {
      return {
        fatal: true,
        errors: [asErrorObject(e, "OCR证据校验器异常")],
        messages: [String(e && e.message || e)],
        exception: String(e && e.stack || e),
        selected: []
      };
    }
  }
  window.runRoundEvidenceSaveGateV528 = runRoundEvidenceSaveGateV528;
  if (typeof globalThis !== "undefined") globalThis.runRoundEvidenceSaveGateV528 = runRoundEvidenceSaveGateV528;
})();

;

/* v529 P0 最小贯通补丁：仅做 OCR 来源分类、医嘱候选映射、保守出院上下文标记与链路审计。
   不自动改 p.meds、不自动勾选出院带药、不保存、不外发；医生确认后的写入仍走 v528 既有患者/医嘱/保存链路。 */
(function () {
  "use strict";
  function trim(s) { return String(s == null ? "" : s).replace(/^\s+|\s+$/g, ""); }
  function hashStr(s) {
    s = String(s || "");
    var h = 5381;
    for (var i = 0; i < s.length; i++) { h = ((h << 5) + h + s.charCodeAt(i)) | 0; }
    return "v529_" + (h >>> 0).toString(36);
  }
  function classifyOcrText(text) {
    var t = String(text || "");
    var cats = [];
    if (/检验|血常规|尿常规|便常规|生化|电解质|肝肾功能|肾功能|肝功能|血糖|血脂|凝血|血气|参考区间|测定值|结果$/.test(t)) cats.push("lab");
    if (/CT|MRI|核磁|B超|超声|彩超|影像|放射|X线|胸片|造影|内镜|病理|活检|免疫组化/.test(t)) cats.push("image_or_pathology");
    if (/医嘱|处方|出院带药|出院医嘱|用法用量|口服|静滴|静脉滴注|静推|肌注|皮下注射|qd|bid|tid|qid|qn|q\d+\s*h|每日\s*[1-4一二三四]\s*次/.test(t)) cats.push("medication");
    return {
      categories: cats,
      hasLab: cats.indexOf("lab") >= 0,
      hasImageOrPathology: cats.indexOf("image_or_pathology") >= 0,
      hasMedication: cats.indexOf("medication") >= 0,
      hasDischargeHeading: /出院带药|出院医嘱|带药/.test(t)
    };
  }
  function isDischargeContext(raw, opts) {
    opts = opts || {};
    if (opts.dischargeContext === true || opts.source === "discharge_ocr" || opts.source === "discharge_med_ocr") return true;
    var text = String(raw || "");
    // 保守策略：只有明确出院/带药标题，或调用方显式声明来源，才标记为出院候选；普通住院医嘱不自动勾选。
    return /(^|\n|\r)\s*(出院带药|出院医嘱|出院用药|带药)\s*[:：]?/.test(text) || /出院带药/.test(text);
  }
  function medFingerprint(m) {
    m = m || {};
    return hashStr([
      m.drugName || m.name || m.catalogName || m.genericName,
      m.dose || m.num || "",
      m.doseUnit || m.unit || "",
      m.frequency || m.freq || "",
      m.route || "",
      m.start || m.executionTime || m.date || ""
    ].join("|"));
  }
  function mapMedOcrToDischarge(rec, ctx) {
    rec = rec || {};
    ctx = ctx || {};
    var dose = trim(rec.dose || rec.num);
    var unit = trim(rec.doseUnit || rec.unit);
    var mapped = {
      id: trim(rec.id || ""),
      sourceMedId: trim(rec.sourceMedId || rec.targetKey || ""),
      drugName: trim(rec.drugName || rec.genericName || rec.name || rec.catalogName),
      genericName: trim(rec.genericName || rec.name || rec.catalogName),
      spec: trim(rec.spec || rec.specAuto || ""),
      dose: dose,
      doseUnit: unit,
      route: trim(rec.route || ""),
      frequency: trim(rec.frequency || rec.freq || ""),
      courseOrTotal: trim(rec.courseOrTotal || rec.course || rec.total || ""),
      executionTime: trim(rec.executionTime || rec.timing || rec.date || ""),
      start: trim(rec.start || rec.date || ""),
      end: trim(rec.end || ""),
      discharge: ctx.dischargeContext ? "1" : "",
      dischargeCandidate: !!ctx.dischargeContext,
      needsConfirm: true,
      source: ctx.dischargeContext ? "v529-ocr-discharge-candidate" : "v529-ocr-med-candidate",
      raw: rec
    };
    mapped.fingerprint = medFingerprint(mapped);
    mapped.missingFields = [];
    if (!mapped.drugName) mapped.missingFields.push("drugName");
    if (!dose || !/\d/.test(dose)) mapped.missingFields.push("dose");
    if (!mapped.frequency || !/(\d|qd|bid|tid|qid|qn|q\d+\s*h|每日|每\s*\d+\s*小时)/i.test(mapped.frequency)) mapped.missingFields.push("frequency");
    if (!mapped.route) mapped.missingFields.push("route");
    if (!mapped.courseOrTotal) mapped.missingFields.push("courseOrTotal");
    if (!mapped.executionTime) mapped.missingFields.push("executionTime");
    return mapped;
  }
  function dedupeMeds(list) {
    var map = {}, out = [];
    (Array.isArray(list) ? list : []).forEach(function (m) {
      var fp = m && (m.fingerprint || medFingerprint(m));
      if (!fp || map[fp]) return;
      map[fp] = true;
      out.push(m);
    });
    return out;
  }
  function auditPatient(p) {
    p = p || {};
    var meds = Array.isArray(p.meds) ? p.meds : [];
    var dischargeMeds = meds.filter(function (m) { return String(m && m.discharge) === "1"; });
    var v528 = window.__v528Discharge;
    var qc = null;
    try {
      if (v528 && typeof v528.collectForSave === "function") {
        // 只做只读审计；不传正文，不触发保存、归档或写快照。
        qc = v528.collectForSave(p, "");
      }
    } catch (e) { qc = { error: String(e && e.message || e) }; }
    var evidence = window.__v528Evidence;
    var cursor = null;
    try {
      if (evidence && typeof evidence.loadCursor === "function") cursor = evidence.loadCursor(p.id);
    } catch (e) {}
    return {
      patientId: p.id || "",
      medCount: meds.length,
      dischargeMedCount: dischargeMeds.length,
      dischargeQc: qc || null,
      evidenceCursor: cursor || null,
      ocrMedBridgeInstalled: !!(window.__OcrMedV396 && typeof window.__OcrMedV396.routeOcrText === "function"),
      evidenceBridgeInstalled: !!evidence,
      dischargeBridgeInstalled: !!v528,
      note: "本审计不代表已保存、已归档、已联网或已完成 OCR 医嘱自动回写；出院带药缺失项仍以 AI 采用保存 QC 为准。"
    };
  }
  function installOcrAnnotation() {
    var api = window.__OcrMedV396;
    if (!api || typeof api.routeOcrText !== "function" || api.__v529P0Wrapped) return false;
    var orig = api.routeOcrText;
    api.routeOcrText = function (rawText, origin, opts) {
      var result = orig.apply(this, arguments);
      try {
        if (String(origin || "").toLowerCase() !== "em" && result && Array.isArray(result.meds)) {
          var discharge = isDischargeContext(rawText, opts);
          result.meds.forEach(function (m) {
            if (!m) return;
            m.v529DischargeContext = discharge;
            if (discharge) {
              m.v529DischargeCandidate = true;
              // 仅打候选标记；不直接改 discharge，不绕过医生确认和既有医嘱持久化。
            }
          });
          result.v529 = {
            categories: classifyOcrText(rawText).categories,
            dischargeContext: discharge,
            mappedCandidates: result.meds.map(function (m) { return mapMedOcrToDischarge(m, { dischargeContext: discharge }); })
          };
        }
      } catch (e) {}
      return result;
    };
    api.__v529P0Wrapped = true;
    return true;
  }
  var api = {
    version: "v529-p0-core-path-20270101",
    classifyOcrText: classifyOcrText,
    isDischargeContext: isDischargeContext,
    mapMedOcrToDischarge: mapMedOcrToDischarge,
    medFingerprint: medFingerprint,
    dedupeMeds: dedupeMeds,
    auditPatient: auditPatient,
    installOcrAnnotation: installOcrAnnotation
  };
  window.__v529P0 = api;
  if (typeof globalThis !== "undefined") globalThis.__v529P0 = api;
  try { installOcrAnnotation(); } catch (e) {}
})();


;

/* v529 统一 OCR 入口最小闭环：
   一个拍照/相册/粘贴入口 → 复用 __p10 PP-OCRv4/Tesseract 真实识别 → 混合文本自动分类 →
   同批分组核对 → 不确定不写正式字段；可确认文本按既有字段追加（不覆盖手填），
   医嘱候选复用原 OCR 药品桥，批次可撤销。图片失败只记录错误，不把文件名当成 OCR 文本。 */
(function () {
  "use strict";
  var CATEGORY_LABELS = {
    lab: "检验",
    image: "影像/病理/检查",
    med: "医嘱/用药",
    vital: "生命体征",
    history: "病历段落",
    uncertain: "待确认",
    ocr_error: "识别失败"
  };
  var FIELD_MAP = {
    lab: ["ff_v528Labs", "ff_labs", "auxLabItems"],
    image: ["ff_exam", "iqAuxExam", "ff_v528Exam"],
    history: ["ff_v528History", "ff_history", "ff_presentIllness"]
  };
  function trim(s) { return String(s == null ? "" : s).replace(/^\s+|\s+$/g, ""); }
  function hashStr(s) {
    s = String(s || "");
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return "v529ocr_" + (h >>> 0).toString(36);
  }
  function uid(prefix) { return prefix + "_" + Date.now().toString(36) + Math.floor(Math.random() * 1e5).toString(36); }
  function classifyLine(line) {
    var raw = trim(line);
    if (!raw) return null;
    var category = "uncertain";
    var reasons = [];
    var medApi = window.__v529P0 && window.__v529P0.mapMedOcrToDischarge;
    var extractor = window.__OcrMedV396 && window.__OcrMedV396.extractMeds;
    var medCandidates = [];
    if (/医嘱|处方|出院带药|用法用量|口服|静滴|静脉滴注|静推|肌注|皮下注射|qd|bid|tid|qid|qn|q\d+\s*h|每日\s*[1-4一二三四]\s*次/.test(raw)) {
      category = "med";
      if (extractor) {
        try {
          var ext = extractor(raw) || { meds: [] };
          medCandidates = (ext.meds || []).map(function (m) {
            return medApi ? medApi(m, { dischargeContext: /出院带药/.test(raw) }) : { raw: m, drugName: m.name || m.catalogName, dose: m.num, frequency: m.freq, route: m.route };
          });
          if (!medCandidates.length) reasons.push("已识别为医嘱文本，但未解析出结构化药品，请人工核对");
        } catch (e) {
          reasons.push("药品结构化解析异常，需人工核对");
        }
      } else {
        reasons.push("药品解析桥未就绪，需人工核对");
      }
      var missing = medCandidates.reduce(function (n, m) { return n + (m.missingFields ? m.missingFields.length : 0); }, 0);
      if (missing) reasons.push("部分药品字段缺失（剂量/频次/途径/疗程/时间等）");
    } else if (/CT|MRI|核磁|B超|超声|彩超|影像|放射|X线|胸片|造影|内镜|病理|活检|免疫组化/.test(raw)) {
      category = "image";
    } else if (/检验|血常规|尿常规|便常规|生化|电解质|肝肾功能|肾功能|肝功能|血糖|血脂|凝血|血气|参考区间|测定值/.test(raw)) {
      category = "lab";
    } else if (/^(体温|T|脉搏|P|呼吸|R|血压|BP|收缩压|舒张压)\s*[:：]?/.test(raw) || /\b\d{2,3}\s*\/\s*\d{2,3}\s*mmHg/.test(raw)) {
      category = "vital";
    } else if (/既往史|主诉|现病史|个人史|家族史|过敏史|病史/.test(raw)) {
      category = "history";
    } else {
      reasons.push("分类不确定，未写入正式字段");
    }
    if (category === "uncertain") reasons.push("需人工选择类别并核对");
    return {
      id: uid("item"),
      fingerprint: hashStr(raw),
      rawText: raw,
      category: category,
      status: reasons.length ? "pending" : "confirmed",
      pendingReasons: reasons,
      selected: category !== "uncertain",
      medCandidates: medCandidates,
      sourceType: "paste_text"
    };
  }
  function fileFingerprint(file) {
    return hashStr("file:" + (file && file.name) + ":" + (file && file.size) + ":" + (file && file.lastModified));
  }
  function fileResultItem(result) {
    result = result || {};
    var file = result.file || {};
    var error = trim(result.error || "图片识别失败");
    return {
      id: uid("imgfail"),
      fingerprint: fileFingerprint(file) + "_error",
      rawText: error,
      ocrText: "",
      fileName: file.name || "未命名图片",
      category: "ocr_error",
      status: "failed",
      pendingReasons: [error + "；该图片未产生可写入的 OCR 文本，可重试、打开完整识别窗或粘贴文本。"],
      selected: false,
      medCandidates: [],
      sourceType: "image_file_error",
      ocrStatus: "error",
      fileMeta: { name: file.name || "", size: file.size || 0, type: file.type || "" }
    };
  }
  function batchFromText(text, opts) {
    opts = opts || {};
    var items = String(text || "").split(/\r?\n/).map(classifyLine).filter(Boolean);
    (opts.fileResults || []).forEach(function (fr) {
      if (fr && fr.status === "error") items.push(fileResultItem(fr));
    });
    return {
      id: uid("batch"),
      createdAt: new Date().toISOString(),
      items: items,
      sourceText: String(text || ""),
      fileResults: opts.fileResults || [],
      writes: [],
      applied: false
    };
  }
  function stats(items) {
    var out = { total: items.length, confirmed: 0, pending: 0, byCategory: {} };
    items.forEach(function (it) {
      out.byCategory[it.category] = (out.byCategory[it.category] || 0) + 1;
      if (it.status === "pending" || (it.pendingReasons && it.pendingReasons.length)) out.pending++;
      else out.confirmed++;
    });
    return out;
  }
  function targetField(category, getElement) {
    var ids = FIELD_MAP[category] || [];
    for (var i = 0; i < ids.length; i++) {
      var el = getElement ? getElement(ids[i]) : document.getElementById(ids[i]);
      if (el) return { id: ids[i], el: el };
    }
    return null;
  }
  function isProtectedField(el) {
    if (!el) return false;
    return !!(el.getAttribute && (el.getAttribute("data-v528-manual") === "1" || el.getAttribute("data-manual-protected") === "1" || el.dataset && el.dataset.v528Manual === "1"));
  }
  function buildPlan(items, getElement) {
    var writes = [];
    (items || []).forEach(function (it) {
      if (!it || !it.selected || it.status === "pending" || it.category === "uncertain" || it.category === "med" || it.category === "vital") return;
      var target = targetField(it.category, getElement);
      if (!target) {
        it.planSkip = "未找到对应核对字段，可复制文本或手动跳转";
        return;
      }
      if (isProtectedField(target.el)) {
        it.planSkip = "目标字段为手填保护，未自动追加";
        return;
      }
      var current = String(target.el.value || "");
      if (current.indexOf(it.rawText) >= 0) {
        it.planSkip = "字段中已存在相同文本，跳过重复追加";
        return;
      }
      writes.push({ itemId: it.id, fieldId: target.id, previousValue: current, appendText: it.rawText, category: it.category });
    });
    return writes;
  }
  function applyPlan(writes, getElement, setValue) {
    var applied = [];
    (writes || []).forEach(function (w) {
      var el = getElement ? getElement(w.fieldId) : document.getElementById(w.fieldId);
      if (!el) return;
      var next = w.previousValue ? w.previousValue.replace(/\s+$/, "") + "\n" + w.appendText : w.appendText;
      if (setValue) setValue(el, next);
      else {
        el.value = next;
        try { el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) {}
      }
      w.applied = true;
      applied.push(w);
    });
    return applied;
  }
  function undoWrites(writes, getElement, setValue) {
    var undone = [];
    (writes || []).forEach(function (w) {
      if (!w.applied) return;
      var el = getElement ? getElement(w.fieldId) : document.getElementById(w.fieldId);
      if (!el) return;
      if (setValue) setValue(el, w.previousValue);
      else {
        el.value = w.previousValue;
        try { el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) {}
      }
      w.undone = true;
      undone.push(w);
    });
    return undone;
  }
  function medCandidates(items) {
    var out = [];
    (items || []).forEach(function (it) {
      if (it.category === "med" && it.medCandidates && it.medCandidates.length) {
        it.medCandidates.forEach(function (m) { out.push(m); });
      }
    });
    return out;
  }
  function groupItems(items, filter) {
    var groups = {};
    Object.keys(CATEGORY_LABELS).forEach(function (k) { groups[k] = []; });
    (items || []).forEach(function (it) {
      if (filter && filter !== "all" && it.category !== filter) return;
      if (!groups[it.category]) groups[it.category] = [];
      groups[it.category].push(it);
    });
    return groups;
  }

  var progressCbs = [];
  var resultCbs = [];
  function emitProgress(p) {
    progressCbs.slice().forEach(function (cb) { try { cb(p); } catch (e) {} });
  }
  function emitResult(r) {
    resultCbs.slice().forEach(function (cb) { try { cb(r); } catch (e) {} });
  }
  function onProgress(cb) {
    if (typeof cb !== "function") return function () {};
    progressCbs.push(cb);
    return function () { progressCbs = progressCbs.filter(function (x) { return x !== cb; }); };
  }
  function onResult(cb) {
    if (typeof cb !== "function") return function () {};
    resultCbs.push(cb);
    return function () { resultCbs = resultCbs.filter(function (x) { return x !== cb; }); };
  }
  function runOcrQueue(files, runner, hooks) {
    hooks = hooks || {};
    var list = Array.prototype.slice.call(files || []).filter(Boolean);
    var results = [];
    var textParts = [];
    var okCount = 0;
    var errorCount = 0;
    function emit(p) {
      try { (hooks.onProgress || function () {})(p); } catch (e) {}
      emitProgress(p);
    }
    function next(i) {
      if (i >= list.length) {
        return Promise.resolve({
          ok: okCount > 0,
          total: list.length,
          okCount: okCount,
          errorCount: errorCount,
          text: textParts.join("\n"),
          results: results
        });
      }
      var file = list[i];
      var base = { index: i, total: list.length, file: file, phase: "recognizing", percent: Math.round(i / list.length * 100), message: "正在识别第 " + (i + 1) + "/" + list.length + " 张：" + (file.name || "图片") };
      emit(base);
      return Promise.resolve().then(function () { return runner(file, { index: i, total: list.length }); }).then(function (r) {
        var text = trim(r && r.text);
        if (!text) throw new Error("识别完成但未返回文字；可能是空白图片、模型未就绪、超时或格式不支持");
        var fr = {
          status: "ok", file: file, text: text, ocrText: text,
          engine: (r && r.engine) || "", confidence: r && r.confidence,
          thumbUrl: (r && r.thumbUrl) || file.__v529ThumbUrl || ""
        };
        results.push(fr);
        textParts.push(text);
        okCount++;
        emit({ index: i, total: list.length, file: file, phase: "done", percent: Math.round((i + 1) / list.length * 100), message: "第 " + (i + 1) + " 张已识别 " + text.length + " 字" });
        emitResult(fr);
        return next(i + 1);
      }).catch(function (err) {
        var msg = trim(err && err.message) || "识别失败";
        var fr = { status: "error", file: file, text: "", ocrText: "", error: msg, thumbUrl: file.__v529ThumbUrl || "" };
        results.push(fr);
        errorCount++;
        emit({ index: i, total: list.length, file: file, phase: "error", percent: Math.round((i + 1) / list.length * 100), message: msg, error: msg });
        emitResult(fr);
        return next(i + 1);
      });
    }
    return next(0);
  }
  function observeOriginalProgress(onUpdate) {
    var msg = document.getElementById("uOcrMsg");
    var fill = document.getElementById("uOcrProgFill");
    if (!msg || !fill || typeof window.MutationObserver === "undefined") return function () {};
    var last = "";
    var observer = new MutationObserver(function () {
      var pct = parseInt(fill.style.width || "0", 10);
      var message = msg.textContent || "";
      var key = pct + "|" + message;
      if (key === last) return;
      last = key;
      try { onUpdate({ percent: pct, message: message }); } catch (e) {}
    });
    observer.observe(msg, { childList: true, characterData: true, subtree: true, attributes: true });
    observer.observe(fill, { attributes: true, attributeFilter: ["style"] });
    return function () { try { observer.disconnect(); } catch (e) {} };
  }
  function setUnifiedSheetVisible(visible) {
    var sheet = document.getElementById("v529UnifiedOcrModal");
    if (!sheet) return;
    sheet.style.display = visible ? "flex" : "none";
  }
  function runP10Ocr(file) {
    if (!window.__p10 || typeof window.__p10.runOcrImage !== "function") {
      return Promise.reject(new Error("现有 OCR 引擎未就绪；请改用完整 OCR 窗口或粘贴文本"));
    }
    return new Promise(function (resolve, reject) {
      var settled = false;
      var disconnect = function () {};
      function fail(err) {
        if (settled) return;
        settled = true;
        disconnect();
        reject(err instanceof Error ? err : new Error(String(err || "识别失败")));
      }
      try {
        var p10 = window.__p10;
        if (typeof p10.openUOcrModal === "function") p10.openUOcrModal("lab", "inquiry");
        disconnect = observeOriginalProgress(function (p) {
          emitProgress({ phase: "engine", file: file, percent: p.percent, message: p.message });
        });
        Promise.resolve(p10.runOcrImage(file, { engine: "ppocr_auto" })).then(function (r) {
          if (settled) return;
          settled = true;
          disconnect();
          if (r && r.stale) {
            reject(new Error("识别任务已被取消或被新的识别任务替代"));
            return;
          }
          var text = trim(r && r.text);
          if (!text) {
            reject(new Error("未识别出有效文字；可重试、旋转图片、打开完整窗口或粘贴文本"));
            return;
          }
          resolve({ text: text, engine: r.engineUsed || "ppocr_auto", confidence: r.confidence, thumbUrl: "" });
        }, fail);
      } catch (e) { fail(e); }
    });
  }
  function recognizeFiles(files, opts) {
    opts = opts || {};
    var list = Array.prototype.slice.call(files || []).filter(Boolean);
    if (!list.length) {
      return Promise.resolve({ ok: false, total: 0, okCount: 0, errorCount: 0, text: "", results: [] });
    }
    if (!window.__p10 || typeof window.__p10.runOcrImage !== "function") {
      var noEngine = list.map(function (file) { return { status: "error", file: file, text: "", ocrText: "", error: "OCR 引擎未就绪" }; });
      return Promise.resolve({ ok: false, total: list.length, okCount: 0, errorCount: list.length, text: "", results: noEngine });
    }
    var previousDisplay = document.getElementById("v529UnifiedOcrModal") ? document.getElementById("v529UnifiedOcrModal").style.display : "flex";
    setUnifiedSheetVisible(false);
    return runOcrQueue(list, runP10Ocr, {
      onProgress: function (p) { if (typeof opts.onProgress === "function") opts.onProgress(p); },
      onResult: function (r) { if (typeof opts.onResult === "function") opts.onResult(r); }
    }).then(function (res) {
      if (opts.keepFullModal !== true) {
        try { if (window.__p10.closeUOcrModal) window.__p10.closeUOcrModal(); } catch (e) {}
        setUnifiedSheetVisible(true);
      }
      return res;
    }).catch(function (err) {
      setUnifiedSheetVisible(true);
      throw err;
    });
  }
  function openFullModal(opts) {
    opts = opts || {};
    if (!window.__p10 || typeof window.__p10.openUOcrModal !== "function") {
      throw new Error("完整 OCR 窗口尚未就绪");
    }
    var sheet = document.getElementById("v529UnifiedOcrModal");
    var previousDisplay = sheet ? sheet.style.display : "flex";
    if (sheet) sheet.style.display = "none";
    window.__p10.openUOcrModal(opts.type || "lab", opts.mode || "inquiry");
    var mask = document.getElementById("uOcrMask");
    if (mask && typeof window.MutationObserver !== "undefined") {
      var observer = new MutationObserver(function () {
        if (mask.style.display === "none") {
          if (sheet) sheet.style.display = previousDisplay || "flex";
          observer.disconnect();
        }
      });
      observer.observe(mask, { attributes: true, attributeFilter: ["style"] });
    }
    return { ok: true };
  }

  var API = {
    version: "v529-unified-ocr-real-20270101",
    classifyLine: classifyLine,
    batchFromText: batchFromText,
    stats: stats,
    buildPlan: buildPlan,
    applyPlan: applyPlan,
    undoWrites: undoWrites,
    medCandidates: medCandidates,
    groupItems: groupItems,
    targetField: targetField,
    isProtectedField: isProtectedField,
    fileResultItem: fileResultItem,
    fileFingerprint: fileFingerprint,
    runOcrQueue: runOcrQueue,
    runP10Ocr: runP10Ocr,
    recognizeFiles: recognizeFiles,
    openFullModal: openFullModal,
    onProgress: onProgress,
    onResult: onResult,
    CATEGORY_LABELS: CATEGORY_LABELS
  };
  var realOcrApi = {
    version: API.version,
    recognizeFiles: recognizeFiles,
    openFullModal: openFullModal,
    runOcrQueue: runOcrQueue,
    runP10Ocr: runP10Ocr,
    onProgress: onProgress,
    onResult: onResult
  };
  window.__v529RealOcr = realOcrApi;
  if (typeof globalThis !== "undefined") globalThis.__v529RealOcr = realOcrApi;
  window.__v529UnifiedOcr = API;
  if (typeof globalThis !== "undefined") globalThis.__v529UnifiedOcr = API;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function currentBatch() { return window.__v529UnifiedOcrState || null; }
  function setBatch(b) { window.__v529UnifiedOcrState = b; }
  function toast(msg, color) {
    try {
      var t = document.getElementById("v529OcrToast");
      if (!t) {
        t = document.createElement("div");
        t.id = "v529OcrToast";
        t.style.cssText = "position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:290010;background:#1e293b;color:#fff;padding:9px 14px;border-radius:12px;font-size:12.5px;box-shadow:0 8px 24px rgba(15,23,42,.28);max-width:88vw;text-align:center;display:none";
        document.body.appendChild(t);
      }
      t.textContent = msg;
      t.style.background = color || "#1e293b";
      t.style.display = "block";
      clearTimeout(t._timer);
      t._timer = setTimeout(function () { t.style.display = "none"; }, 3200);
    } catch (e) {}
  }
  function itemHtml(it) {
    var opts = Object.keys(CATEGORY_LABELS).map(function (k) {
      return '<option value="' + k + '"' + (it.category === k ? " selected" : "") + '>' + CATEGORY_LABELS[k] + "</option>";
    }).join("");
    var failed = it.status === "failed" || it.category === "ocr_error";
    var pending = (it.pendingReasons || []).map(function (r) { return '<div style="color:' + (failed ? "#b91c1c" : "#92400e") + ';font-size:11px;line-height:1.4">⚠ ' + esc(r) + "</div>"; }).join("");
    var meds = (it.medCandidates || []).map(function (m) {
      return '<div style="margin-top:5px;padding:6px 8px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;font-size:11px;line-height:1.45">' +
        "<b>" + esc(m.drugName || m.genericName || "未识别药名") + "</b> " + esc(m.dose || "") + esc(m.doseUnit || "") + " " + esc(m.route || "") + " " + esc(m.frequency || "") +
        (m.courseOrTotal ? " ×" + esc(m.courseOrTotal) : "") +
        (m.missingFields && m.missingFields.length ? '<div style="color:#b91c1c">待补：' + esc(m.missingFields.join("、")) + "</div>" : '<div style="color:#15803d">结构化候选已生成，仍需医生确认</div>') +
        "</div>";
    }).join("");
    var jumpId = (FIELD_MAP[it.category] || [])[0] || "";
    var statusBadge = failed
      ? '<span style="font-size:10.5px;color:#b91c1c;background:#fee2e2;border-radius:999px;padding:1px 7px">识别失败</span>'
      : (it.status === "pending" ? '<span style="font-size:10.5px;color:#92400e;background:#fef3c7;border-radius:999px;padding:1px 7px">待确认</span>' : '<span style="font-size:10.5px;color:#15803d;background:#dcfce7;border-radius:999px;padding:1px 7px">可核对</span>');
    return '<div data-item-id="' + esc(it.id) + '" style="border:1px solid ' + (failed ? "#fecaca" : "#e2e8f0") + ';border-radius:10px;padding:8px;margin:7px 0;background:' + (failed ? "#fef2f2" : "#fff") + '">' +
      '<div style="display:flex;gap:7px;align-items:flex-start">' +
      '<input type="checkbox" class="v529-ocr-check" ' + (it.selected ? "checked" : "") + (it.category === "uncertain" || failed ? ' disabled title="分类确认且生成可写入文本后才可应用"' : "") + ' style="margin-top:4px">' +
      '<div style="flex:1;min-width:0">' +
      '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">' +
      '<select class="v529-ocr-cat" ' + (failed ? "disabled" : "") + ' style="font-size:11.5px;padding:3px 5px;border-radius:7px;border:1px solid #cbd5e1">' + opts + "</select>" +
      statusBadge +
      (jumpId ? '<button type="button" class="v529-ocr-jump" data-jump="' + esc(jumpId) + '" style="margin-left:auto;border:0;background:#eff6ff;color:#1d4ed8;border-radius:7px;padding:3px 7px;font-size:11px">跳转核对</button>' : "") +
      '<button type="button" class="v529-ocr-del" style="border:0;background:#fef2f2;color:#b91c1c;border-radius:7px;padding:3px 7px;font-size:11px">删除</button>' +
      "</div>" +
      (it.fileName ? '<div style="font-size:11px;color:#64748b;margin-top:5px">📎 ' + esc(it.fileName) + "</div>" : "") +
      '<div style="font-size:12px;line-height:1.5;margin-top:5px;word-break:break-word;white-space:pre-wrap">' + esc(it.rawText) + "</div>" +
      pending + meds +
      (it.planSkip ? '<div style="color:#64748b;font-size:11px;margin-top:4px">' + esc(it.planSkip) + "</div>" : "") +
      "</div></div>";
  }
  function render() {
    var b = currentBatch();
    var statsEl = document.getElementById("v529OcrStats");
    var groupsEl = document.getElementById("v529OcrGroups");
    if (!b || !statsEl || !groupsEl) return;
    var st = API.stats(b.items);
    statsEl.innerHTML = '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
      '<span class="v529-stat" style="background:#eff6ff;color:#1d4ed8">共 ' + st.total + "</span>" +
      '<span class="v529-stat" style="background:#f0fdf4;color:#15803d">可核对 ' + st.confirmed + "</span>" +
      '<span class="v529-stat" style="background:#fffbeb;color:#92400e">待确认 ' + st.pending + "</span>" +
      Object.keys(st.byCategory).filter(function (k) { return st.byCategory[k]; }).map(function (k) {
        return '<span class="v529-stat" style="background:#f8fafc;color:#334155;border:1px solid #e2e8f0">' + CATEGORY_LABELS[k] + " " + st.byCategory[k] + "</span>";
      }).join("") + "</div>";
    var filter = document.getElementById("v529OcrFilter").value;
    var groups = API.groupItems(b.items, filter);
    var html = "";
    Object.keys(groups).forEach(function (cat) {
      if (!groups[cat].length) return;
      html += '<details open style="margin:8px 0"><summary style="cursor:pointer;font-weight:800;font-size:13px;color:#1e3a8a">' + CATEGORY_LABELS[cat] + "（" + groups[cat].length + "）</summary><div>" + groups[cat].map(itemHtml).join("") + "</div></details>";
    });
    groupsEl.innerHTML = html || '<div style="color:#64748b;font-size:12px;padding:12px;text-align:center">暂无识别结果</div>';
    var undoBtn = document.getElementById("v529OcrUndo");
    if (undoBtn) undoBtn.disabled = !b.writes || !b.writes.some(function (w) { return w.applied && !w.undone; });
  }
  function setOcrProgressUi(pct, message, color) {
    var wrap = document.getElementById("v529OcrProgressWrap");
    var fill = document.getElementById("v529OcrProgressFill");
    var msg = document.getElementById("v529OcrProgressMsg");
    if (wrap) wrap.style.display = "block";
    if (fill) fill.style.width = Math.max(0, Math.min(100, Number(pct) || 0)) + "%";
    if (msg) {
      msg.textContent = message || "";
      msg.style.color = color || "#1e40af";
    }
  }
  function renderFileJobs(results) {
    var box = document.getElementById("v529OcrFileList");
    if (!box) return;
    var list = results || [];
    box.innerHTML = list.length ? list.map(function (r) {
      var f = r.file || {};
      var running = r.status === "running";
      var ok = r.status === "ok";
      var bg = running ? "#eff6ff" : (ok ? "#ecfdf5" : "#fef2f2");
      var border = running ? "#bfdbfe" : (ok ? "#a7f3d0" : "#fecaca");
      var color = running ? "#1d4ed8" : (ok ? "#15803d" : "#b91c1c");
      var statusText = running ? "排队/识别中…" : (ok ? ("识别完成 " + (r.text || "").length + " 字" + (r.engine ? " · " + esc(r.engine) : "")) : esc(r.error || "识别失败"));
      return '<div style="display:flex;gap:7px;align-items:center;padding:6px 8px;border-radius:8px;margin-top:6px;background:' + bg + ';border:1px solid ' + border + '">' +
        (f.__v529ThumbUrl || f.thumbUrl ? '<img src="' + esc(f.__v529ThumbUrl || f.thumbUrl) + '" style="width:34px;height:34px;object-fit:cover;border-radius:6px;flex:0 0 auto">' : '<span style="width:34px;height:34px;border-radius:6px;background:#e2e8f0;display:flex;align-items:center;justify-content:center;font-size:15px;flex:0 0 auto">🖼</span>') +
        '<div style="min-width:0;flex:1"><div style="font-size:11.5px;font-weight:800;color:#1e293b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(f.name || "图片") + "</div>" +
        '<div style="font-size:11px;color:' + color + ';line-height:1.4">' + statusText + "</div></div></div>";
    }).join("") : "";
  }
  function collectUiItems() {
    var b = currentBatch();
    if (!b) return [];
    var root = document.getElementById("v529OcrGroups");
    if (!root) return b.items;
    Array.prototype.forEach.call(root.querySelectorAll("[data-item-id]"), function (box) {
      var id = box.getAttribute("data-item-id");
      var it = b.items.filter(function (x) { return x.id === id; })[0];
      if (!it) return;
      var cat = box.querySelector(".v529-ocr-cat");
      var check = box.querySelector(".v529-ocr-check");
      if (cat) {
        it.category = cat.value;
        it.status = it.category === "uncertain" || (it.pendingReasons && it.pendingReasons.length) ? "pending" : "confirmed";
        if (it.category !== "uncertain" && (!it.pendingReasons || !it.pendingReasons.length)) it.selected = true;
      }
      if (check && !check.disabled) it.selected = check.checked;
    });
    return b.items;
  }
  function init() {
    if (document.getElementById("v529UnifiedOcrFab")) return;
    var fab = document.createElement("button");
    fab.id = "v529UnifiedOcrFab";
    fab.type = "button";
    fab.textContent = "📷 拍照/粘贴识别";
    fab.style.cssText = "position:fixed;right:12px;bottom:86px;z-index:290000;border:0;border-radius:999px;padding:11px 15px;background:linear-gradient(135deg,#2563eb,#3b82f6);color:#fff;font-size:13px;font-weight:900;box-shadow:0 8px 22px rgba(37,99,235,.32);max-width:46vw;white-space:nowrap";
    fab.addEventListener("click", openModal);
    document.body.appendChild(fab);

    var modal = document.createElement("div");
    modal.id = "v529UnifiedOcrModal";
    modal.style.cssText = "position:fixed;left:0;right:0;top:0;bottom:0;background:rgba(15,23,42,.48);z-index:290001;display:none;align-items:flex-end;justify-content:center";
    modal.innerHTML =
      '<div id="v529OcrSheet" style="width:100%;max-width:560px;max-height:88vh;background:#f8fafc;border-radius:18px 18px 0 0;display:flex;flex-direction:column;box-shadow:0 -12px 36px rgba(15,23,42,.24);overflow:hidden">' +
        '<div style="padding:13px 14px 9px;background:#fff;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;gap:8px">' +
          '<b style="font-size:15px;color:#1e3a8a;flex:1">统一拍照/粘贴识别</b>' +
          '<button id="v529OcrClose" type="button" style="border:0;background:#f1f5f9;width:30px;height:30px;border-radius:50%;font-size:17px;color:#334155">×</button>' +
        "</div>" +
        '<div style="padding:10px 12px;background:#fff;border-bottom:1px solid #e2e8f0">' +
          '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:8px">' +
            '<button id="v529OcrCamera" type="button" class="v529-ocr-primary" style="flex:1;min-width:104px;border:0;border-radius:10px;padding:9px;background:#2563eb;color:#fff;font-weight:800;font-size:12.5px">📷 拍照识别</button>' +
            '<button id="v529OcrAlbum" type="button" style="flex:1;min-width:104px;border:1px solid #bfdbfe;background:#eff6ff;color:#1d4ed8;border-radius:10px;padding:9px;font-weight:800;font-size:12.5px">🖼 相册多选</button>' +
            '<button id="v529OcrParse" type="button" style="flex:1;min-width:104px;border:0;border-radius:10px;padding:9px;background:#15803d;color:#fff;font-weight:800;font-size:12.5px">分类粘贴文本</button>' +
            '<button id="v529OcrFull" type="button" style="flex:1;min-width:104px;border:1px solid #cbd5e1;background:#f8fafc;color:#334155;border-radius:10px;padding:9px;font-weight:800;font-size:12.5px">完整 OCR 窗</button>' +
          "</div>" +
          '<textarea id="v529OcrText" rows="4" placeholder="可一次粘贴检验、影像/病理、医嘱用药、病历段落或生命体征混合文本；不确定项会进入待确认，不会写入正式字段。" style="width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:10px;padding:9px;font-size:13px;line-height:1.5"></textarea>' +
          '<input id="v529OcrCameraInput" type="file" accept="image/*" capture="environment" multiple style="position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none">' +
          '<input id="v529OcrAlbumInput" type="file" accept="image/*" multiple style="position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none">' +
          '<div id="v529OcrFiles" style="font-size:11px;color:#64748b;margin-top:6px"></div>' +
          '<div id="v529OcrProgressWrap" style="display:none;margin-top:7px"><div style="height:6px;background:#e2e8f0;border-radius:999px;overflow:hidden"><div id="v529OcrProgressFill" style="height:100%;width:0;background:linear-gradient(90deg,#2563eb,#14b8a6);transition:width .2s"></div></div><div id="v529OcrProgressMsg" style="font-size:11px;color:#1e40af;margin-top:4px;line-height:1.4"></div></div>' +
          '<div id="v529OcrFileList"></div>' +
          '<div style="font-size:11px;color:#166534;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:6px 8px;margin-top:7px;line-height:1.45">图片将复用现有 PP-OCRv4/Tesseract 链路逐张识别；首次加载模型可能需要联网。失败或空文本不会被当成 OCR 内容，可重试、打开完整窗口或粘贴文本。</div>' +
        "</div>" +
        '<div style="padding:9px 12px;background:#fff;border-bottom:1px solid #e2e8f0;display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
          '<select id="v529OcrFilter" style="font-size:12px;padding:6px 8px;border:1px solid #cbd5e1;border-radius:8px"><option value="all">全部分组</option>' +
            Object.keys(CATEGORY_LABELS).map(function(k){return '<option value="'+k+'">'+CATEGORY_LABELS[k]+'</option>';}).join("") +
          "</select>" +
          '<div id="v529OcrStats" style="flex:1;min-width:220px"></div>' +
        "</div>" +
        '<div id="v529OcrGroups" style="flex:1;overflow-y:auto;padding:8px 12px 12px"></div>' +
        '<div style="padding:10px 12px;background:#fff;border-top:1px solid #e2e8f0;display:flex;gap:8px;flex-wrap:wrap;position:sticky;bottom:0">' +
          '<button id="v529OcrApply" type="button" style="flex:1;min-width:130px;border:0;border-radius:10px;padding:10px;background:#2563eb;color:#fff;font-weight:900;font-size:13px">应用可确认文本</button>' +
          '<button id="v529OcrSendMed" type="button" style="flex:1;min-width:130px;border:1px solid #f59e0b;background:#fffbeb;color:#92400e;border-radius:10px;padding:10px;font-weight:900;font-size:13px">医嘱送入原药品桥</button>' +
          '<button id="v529OcrUndo" type="button" disabled style="border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:10px;padding:10px 14px;font-weight:800;font-size:13px">撤销本批</button>' +
        "</div>" +
      "</div>";
    document.body.appendChild(modal);

    document.getElementById("v529OcrClose").addEventListener("click", closeModal);
    modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
    document.getElementById("v529OcrCamera").addEventListener("click", function () { document.getElementById("v529OcrCameraInput").click(); });
    document.getElementById("v529OcrAlbum").addEventListener("click", function () { document.getElementById("v529OcrAlbumInput").click(); });
    document.getElementById("v529OcrFull").addEventListener("click", function () {
      try {
        API.openFullModal({ type: "lab", mode: "inquiry" });
        toast("已打开完整 OCR 窗口；识别完成后可回到统一分组核对");
      } catch (err) {
        toast(err.message || "完整 OCR 窗口暂不可用", "#b91c1c");
      }
    });
    ["v529OcrCameraInput", "v529OcrAlbumInput"].forEach(function (id) {
      document.getElementById(id).addEventListener("change", function (e) {
        var files = Array.prototype.slice.call(e.target.files || []);
        if (!files.length) return;
        files.forEach(function (f) {
          try { f.__v529ThumbUrl = URL.createObjectURL(f); } catch (err) {}
        });
        document.getElementById("v529OcrFiles").textContent = "已选择 " + files.length + " 张图片：" + files.map(function(f){return f.name;}).join("、");
        setOcrProgressUi(1, "开始真实图片识别，正在加载/复用 OCR 引擎…", "#1e40af");
        renderFileJobs(files.map(function (f) { return { status: "running", file: f, text: "", error: "" }; }));
        var textarea = document.getElementById("v529OcrText");
        var existingText = textarea.value;
        API.recognizeFiles(files, {
          onProgress: function (p) {
            if (p && typeof p.percent === "number") setOcrProgressUi(p.percent, p.message || "识别中…", p.phase === "error" ? "#b91c1c" : "#1e40af");
          }
        }).then(function (res) {
          var recognized = trim(res.text);
          if (recognized) {
            textarea.value = existingText.trim() ? existingText.replace(/\s+$/, "") + "\n" + recognized : recognized;
          }
          renderFileJobs(res.results);
          setOcrProgressUi(100, res.okCount ? ("识别完成：" + res.okCount + " 张出字" + (res.errorCount ? "，" + res.errorCount + " 张失败" : "")) : "全部图片识别失败或为空", res.errorCount && !res.okCount ? "#b91c1c" : "#15803d");
          setBatch(API.batchFromText(textarea.value, { fileResults: res.results }));
          render();
          if (res.okCount) toast("已识别 " + res.okCount + " 张图片并进入分组核对；待确认/失败项不会自动写入");
          else toast("图片识别失败或为空，未把文件名当作 OCR 文本；可重试、打开完整窗口或粘贴文本", "#b91c1c");
          e.target.value = "";
        }).catch(function (err) {
          setOcrProgressUi(null, err.message || "识别中断", "#b91c1c");
          toast(err.message || "识别中断，正文/粘贴内容保留", "#b91c1c");
          e.target.value = "";
        });
      });
    });
    document.getElementById("v529OcrParse").addEventListener("click", function () {
      var text = document.getElementById("v529OcrText").value;
      if (!trim(text)) { toast("请先粘贴识别文本", "#b91c1c"); return; }
      setBatch(API.batchFromText(text, { files: [] }));
      render();
      toast("已完成规则分类；待确认项不会写入正式字段");
    });
    document.getElementById("v529OcrFilter").addEventListener("change", render);
    document.getElementById("v529OcrGroups").addEventListener("click", function (e) {
      var box = e.target.closest("[data-item-id]");
      if (!box) return;
      var id = box.getAttribute("data-item-id");
      var b = currentBatch();
      var it = b && b.items.filter(function(x){return x.id===id;})[0];
      if (e.target.classList.contains("v529-ocr-del") && it) {
        b.items = b.items.filter(function(x){return x.id!==id;});
        render();
      }
      if (e.target.classList.contains("v529-ocr-jump") && it) {
        var target = API.targetField(it.category);
        if (target && target.el) {
          try { target.el.scrollIntoView({ behavior: "smooth", block: "center" }); target.el.focus(); } catch (err) {}
        } else {
          var medBox = document.getElementById("medHubBoxV396Inp") || document.getElementById("mpnInPanel");
          if (medBox) { medBox.scrollIntoView({ behavior: "smooth", block: "center" }); }
          toast("未找到直接字段，已定位到相关识别区；请人工核对");
        }
      }
    });
    document.getElementById("v529OcrGroups").addEventListener("change", function (e) {
      if (e.target.classList.contains("v529-ocr-cat")) {
        collectUiItems();
        render();
      }
    });
    document.getElementById("v529OcrApply").addEventListener("click", function () {
      var b = currentBatch();
      if (!b) return;
      collectUiItems();
      var plan = API.buildPlan(b.items);
      if (!plan.length) { toast("没有可安全追加的已确认文本；待确认/医嘱请人工核对", "#92400e"); return; }
      var applied = API.applyPlan(plan);
      b.writes = (b.writes || []).concat(applied);
      b.applied = true;
      render();
      toast("已追加 " + applied.length + " 条到对应核对框；手填/重复字段已跳过");
    });
    document.getElementById("v529OcrUndo").addEventListener("click", function () {
      var b = currentBatch();
      if (!b || !b.writes) return;
      API.undoWrites(b.writes);
      render();
      toast("已撤销本批追加文本");
    });
    document.getElementById("v529OcrSendMed").addEventListener("click", function () {
      var b = currentBatch();
      if (!b) return;
      collectUiItems();
      var meds = API.medCandidates(b.items);
      if (!meds.length) { toast("当前批次没有结构化医嘱候选", "#92400e"); return; }
      if (!window.__OcrMedV396 || typeof window.__OcrMedV396.routeOcrText !== "function") {
        toast("原医嘱识别桥未就绪；候选仅保留在本批次，请人工录入", "#b91c1c");
        return;
      }
      var raw = b.items.filter(function(it){return it.category==="med";}).map(function(it){return it.rawText;}).join("\n");
      var r = window.__OcrMedV396.routeOcrText(raw, "inpatient", { source: "v529_unified_ocr" });
      toast("已送入原医嘱药品桥 " + ((r && r.medCount) || meds.length) + " 项；请在药品胶囊核对剂量/频次/疗程/出院带药");
    });
  }
  function openModal() {
    init();
    var m = document.getElementById("v529UnifiedOcrModal");
    if (m) m.style.display = "flex";
    render();
  }
  function closeModal() {
    var m = document.getElementById("v529UnifiedOcrModal");
    if (m) m.style.display = "none";
  }
  if (typeof document === "undefined") return;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();


;

/* v530 P0 最小增量：统一 OCR 医嘱候选经医生确认后写入住院出院带药 schema。
   不自动保存、不归档、不更新分析游标；缺字段仍由 v528 出院带药 QC 在 AI 采用保存时拦截。 */
(function () {
  "use strict";
  var LS_EDITS = "med_v528_discharge_med_edits_v1";

  function trim(s) { return String(s == null ? "" : s).replace(/^\s+|\s+$/g, ""); }
  function uid(prefix) { return prefix + "_" + Date.now().toString(36) + Math.floor(Math.random() * 1e5).toString(36); }
  function hashStr(s) {
    s = String(s || "");
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return "v530med_" + (h >>> 0).toString(36);
  }
  function medName(m) { return trim((m && (m.drugName || m.name || m.genericName)) || ""); }
  function medExactKey(m) {
    return hashStr([medName(m), m && m.spec, m && m.dose, m && m.unit, m && m.route, m && (m.freq || m.frequency)].join("|"));
  }
  function medIdentityKey(m) {
    // 剂量/频次/执行时间可被 OCR 纠正；仅在同名、规格、单位、途径唯一时做模糊归并。
    return hashStr([medName(m), m && m.spec, m && m.unit, m && m.route].join("|"));
  }
  function medKey(m) { return medExactKey(m); }
  function normalizeCandidate(m, batchId) {
    m = m || {};
    var drugName = trim(m.drugName || m.genericName || m.name);
    return {
      id: m.id || uid("v530med"),
      drugName: drugName,
      name: drugName,
      genericName: trim(m.genericName || m.drugName || m.name),
      spec: trim(m.spec),
      dose: trim(m.dose),
      unit: trim(m.doseUnit || m.unit),
      doseUnit: trim(m.doseUnit || m.unit),
      route: trim(m.route),
      freq: trim(m.frequency || m.freq),
      frequency: trim(m.frequency || m.freq),
      timing: trim(m.executionTime || m.timing || m.time),
      executionTime: trim(m.executionTime || m.timing || m.time),
      course: trim(m.courseOrTotal || m.course),
      courseOrTotal: trim(m.courseOrTotal || m.course),
      start: trim(m.start),
      end: trim(m.end),
      discharge: "1",
      dischargeCandidate: true,
      dischargeConfirmedByUser: true,
      needsConfirm: true,
      source: "v530_unified_ocr",
      sourceBatch: batchId || "",
      sourceText: trim(m.rawText || m.sourceText),
      purpose: trim(m.purpose),
      adverseReaction: trim(m.adverseReaction),
      caution: trim(m.caution),
      allergyCheckResult: trim(m.allergyCheckResult),
      analysisState: "pending_confirmation",
      analyzed: false,
      archiveCommitted: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }
  function isManualExisting(m, manualEditIds) {
    if (!m) return false;
    if (m.manualConfirmed || m.userConfirmed || m._archived || m.archived) return true;
    if (Array.isArray(m.manualFields) && m.manualFields.length) return true;
    if (manualEditIds && manualEditIds[m.id]) return true;
    return false;
  }
  function mergeOcrDischargeMeds(p, candidates, opts) {
    opts = opts || {};
    p = p || {};
    if (!Array.isArray(p.meds)) p.meds = [];
    var batchId = opts.batchId || ("v530batch_" + Date.now().toString(36));
    var manualEditIds = opts.manualEditIds || {};
    var added = [], updated = [], skippedManual = [], previous = [];
    var exactByKey = {}, identityMap = {};
    p.meds.forEach(function (m) {
      exactByKey[medExactKey(m)] = m;
      var idKey = medIdentityKey(m);
      if (!identityMap[idKey]) identityMap[idKey] = [];
      identityMap[idKey].push(m);
    });
    (candidates || []).forEach(function (raw) {
      var next = normalizeCandidate(raw, batchId);
      var key = medExactKey(next);
      var old = exactByKey[key];
      if (!old) {
        var sameIdentity = identityMap[medIdentityKey(next)] || [];
        if (sameIdentity.length === 1) old = sameIdentity[0];
      }
      if (old) {
        if (isManualExisting(old, manualEditIds)) {
          skippedManual.push(old.id);
          if (String(old.discharge) !== "1") old.discharge = "1";
          old.sourceBatch = old.sourceBatch || batchId;
          return;
        }
        previous.push({ id: old.id, med: JSON.parse(JSON.stringify(old)) });
        ["name", "genericName", "spec", "dose", "unit", "doseUnit", "route", "freq", "frequency", "timing", "executionTime", "course", "courseOrTotal", "purpose", "adverseReaction", "caution", "allergyCheckResult", "sourceText"].forEach(function (k) {
          if (next[k]) old[k] = next[k];
        });
        old.discharge = "1";
        old.dischargeCandidate = true;
        old.dischargeConfirmedByUser = true;
        old.source = old.source || "v530_unified_ocr";
        old.sourceBatch = batchId;
        old.updatedAt = next.updatedAt;
        updated.push(old.id);
      } else {
        p.meds.push(next);
        exactByKey[medExactKey(next)] = next;
        var newIdentityKey = medIdentityKey(next);
        if (!identityMap[newIdentityKey]) identityMap[newIdentityKey] = [];
        identityMap[newIdentityKey].push(next);
        added.push(next.id);
      }
    });
    if (!Array.isArray(p.v530DischargeOcrBatches)) p.v530DischargeOcrBatches = [];
    var audit = {
      batchId: batchId,
      time: new Date().toISOString(),
      addedIds: added,
      updatedIds: updated,
      skippedManualIds: skippedManual,
      previous: previous,
      archiveCommitted: false,
      cursorCommitted: false
    };
    p.v530DischargeOcrBatches.push(audit);
    return { ok: true, batchId: batchId, added: added, updated: updated, skippedManual: skippedManual, audit: audit, meds: p.meds };
  }
  function undoOcrDischargeBatch(p, batchId, opts) {
    opts = opts || {};
    p = p || {};
    var batches = Array.isArray(p.v530DischargeOcrBatches) ? p.v530DischargeOcrBatches : [];
    var idx = -1;
    for (var i = batches.length - 1; i >= 0; i--) {
      if (batches[i].batchId === batchId) { idx = i; break; }
    }
    if (idx < 0) return { ok: false, error: "未找到可撤销的 OCR 药批" };
    var audit = batches[idx];
    if (audit.archiveCommitted) return { ok: false, error: "该批次已随真实归档保存，不能仅在当前草稿撤销；请在出院记录中修改" };
    var manualEditIds = opts.manualEditIds || {};
    var removed = [], restored = [], skipped = [];
    var previousMap = {};
    (audit.previous || []).forEach(function (x) { previousMap[x.id] = x.med; });
    p.meds = (p.meds || []).filter(function (m) {
      if (m.sourceBatch === batchId && audit.addedIds.indexOf(m.id) >= 0) {
        if (isManualExisting(m, manualEditIds)) { skipped.push(m.id); return true; }
        removed.push(m.id);
        return false;
      }
      if (m.sourceBatch === batchId && audit.updatedIds.indexOf(m.id) >= 0) {
        if (isManualExisting(m, manualEditIds)) { skipped.push(m.id); return true; }
        if (previousMap[m.id]) {
          var restoredMed = JSON.parse(JSON.stringify(previousMap[m.id]));
          Object.keys(m).forEach(function (k) { delete m[k]; });
          Object.keys(restoredMed).forEach(function (k) { m[k] = restoredMed[k]; });
          restored.push(m.id);
        }
        return true;
      }
      return true;
    });
    audit.undoneAt = new Date().toISOString();
    audit.undone = true;
    return { ok: true, removed: removed, restored: restored, skippedManual: skipped };
  }
  function loadManualEditIds(pid) {
    try {
      var raw = localStorage.getItem(LS_EDITS);
      var all = raw ? JSON.parse(raw) : {};
      return (all && all[pid]) || {};
    } catch (e) { return {}; }
  }
  function currentContext() {
    try {
      var w = window.__wardInner;
      var ui = w && w.getUi ? w.getUi() : {};
      var pid = ui && ui.patientId;
      var p = pid && w.getPatient ? w.getPatient(pid) : null;
      return { pid: pid, p: p, w: w };
    } catch (e) { return { pid: "", p: null, w: null }; }
  }
  function syncDischargeUi(p) {
    try {
      if (window.__v528Discharge && typeof window.__v528Discharge.refreshUI === "function") {
        window.__v528Discharge.refreshUI();
      }
      var applyBtn = document.getElementById("v528DcApply");
      if (applyBtn) defer(function () { try { applyBtn.click(); } catch (e) {} }, 80);
    } catch (e) {}
  }
  function collectSelectedCandidates() {
    var API = window.__v529UnifiedOcr;
    var b = window.__v529UnifiedOcrState;
    if (!API || !b) return { candidates: [], batchId: "" };
    var root = document.getElementById("v529OcrGroups");
    if (root) {
      Array.prototype.forEach.call(root.querySelectorAll("[data-item-id]"), function (box) {
        var id = box.getAttribute("data-item-id");
        var it = b.items.filter(function (x) { return x.id === id; })[0];
        if (!it) return;
        var cat = box.querySelector(".v529-ocr-cat");
        var check = box.querySelector(".v529-ocr-check");
        if (cat) it.category = cat.value;
        if (check && !check.disabled) it.selected = check.checked;
      });
    }
    var medItems = b.items.filter(function (it) { return it.category === "med" && it.selected; });
    var candidates = [];
    medItems.forEach(function (it) {
      (it.medCandidates || []).forEach(function (m) { candidates.push(m); });
    });
    return { candidates: candidates, batchId: b.id, items: medItems };
  }
  function writeFromPanel() {
    var ctx = currentContext();
    if (!ctx.p) {
      if (window.__v529UnifiedOcr && window.__v529UnifiedOcr.toast) window.__v529UnifiedOcr.toast("未找到当前患者档案，未写入出院带药", "#b91c1c");
      return;
    }
    var collected = collectSelectedCandidates();
    if (!collected.candidates.length) {
      alert("当前批次没有勾选的医嘱结构化候选；请先识别/分类并勾选药品。缺失字段可在出院带药卡片补全，AI 保存时仍会校验。");
      return;
    }
    var result = mergeOcrDischargeMeds(ctx.p, collected.candidates, {
      batchId: collected.batchId,
      manualEditIds: loadManualEditIds(ctx.p.id)
    });
    try {
      if (ctx.w && ctx.w.updatePatient) ctx.w.updatePatient(ctx.p);
      else if (typeof updatePatient === "function") updatePatient(ctx.p);
    } catch (e) {}
    syncDischargeUi(ctx.p);
    var missing = collected.candidates.reduce(function (n, m) { return n + ((m.missingFields && m.missingFields.length) || 0); }, 0);
    alert("已确认写入 " + result.added.length + " 项、更新 " + result.updated.length + " 项出院带药候选；"
      + (result.skippedManual.length ? "跳过医生已手改 " + result.skippedManual.length + " 项；" : "")
      + (missing ? "仍有 " + missing + " 个关键字段待补，AI 采用保存前会拦截。" : "字段已生成，请在出院带药卡片核对不良反应/过敏/疗程。")
      + "\n本次仅写入当前患者档案，未归档、未更新分析游标。");
  }
  function undoLatestFromPanel() {
    var ctx = currentContext();
    if (!ctx.p) return;
    var batches = ctx.p.v530DischargeOcrBatches || [];
    var latest = batches.filter(function (b) { return !b.undone && !b.archiveCommitted; }).pop();
    if (!latest) { alert("没有可撤销的未归档 OCR 药批。"); return; }
    var result = undoOcrDischargeBatch(ctx.p, latest.batchId, { manualEditIds: loadManualEditIds(ctx.p.id) });
    if (!result.ok) { alert(result.error || "撤销失败"); return; }
    try {
      if (ctx.w && ctx.w.updatePatient) ctx.w.updatePatient(ctx.p);
      else if (typeof updatePatient === "function") updatePatient(ctx.p);
    } catch (e) {}
    syncDischargeUi(ctx.p);
    alert("已撤销本批新增/恢复修改前快照；医生已手改或已归档项未强行删除。");
  }
  function defer(fn, ms) {
    if (typeof setTimeout === "function") return setTimeout(fn, ms);
    try { fn(); } catch (e) {}
    return 0;
  }
  function injectButtons() {
    if (typeof document === "undefined") return;
    var anchor = document.getElementById("v529OcrSendMed");
    if (!anchor || document.getElementById("v530OcrDcWrite")) return;
    var write = document.createElement("button");
    write.id = "v530OcrDcWrite";
    write.type = "button";
    write.textContent = "确认写入出院带药";
    write.style.cssText = "flex:1;min-width:150px;border:0;border-radius:10px;padding:10px;background:#0f766e;color:#fff;font-weight:900;font-size:13px";
    write.addEventListener("click", writeFromPanel);
    var undo = document.createElement("button");
    undo.id = "v530OcrDcUndo";
    undo.type = "button";
    undo.textContent = "撤销药批";
    undo.style.cssText = "border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:10px;padding:10px 14px;font-weight:800;font-size:13px";
    undo.addEventListener("click", undoLatestFromPanel);
    anchor.parentNode.insertBefore(write, anchor);
    anchor.parentNode.insertBefore(undo, anchor.nextSibling);
  }

  var API = {
    version: "v530-discharge-ocr-write-20270101",
    mergeOcrDischargeMeds: mergeOcrDischargeMeds,
    undoOcrDischargeBatch: undoOcrDischargeBatch,
    normalizeCandidate: normalizeCandidate,
    medKey: medKey,
    medIdentityKey: medIdentityKey,
    medExactKey: medExactKey,
    loadManualEditIds: loadManualEditIds,
    writeFromPanel: writeFromPanel,
    undoLatestFromPanel: undoLatestFromPanel
  };
  window.__v530DischargeOcr = API;
  if (typeof globalThis !== "undefined") globalThis.__v530DischargeOcr = API;

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { defer(injectButtons, 300); });
    else defer(injectButtons, 300);
    if (typeof setInterval === "function") setInterval(injectButtons, 1200);
  }
})();


;

/* v531 P0：数据安全归档闭环。
   - IndexedDB 备份/迁移/导入导出与 localStorage 双写；
   - 出院带药正式保存/归档 QC（草稿不拦截）与医生例外审计；
   - 真实归档成功后才回写 OCR 药批分析/归档状态；
   - 报告时间可疑/缺失确认闸门与跨页表格合并纯函数。
   不发布、不真实外发、不删除用户文件。 */
(function () {
  "use strict";
  var DB_NAME = "medrecord_v531_data_safe";
  var DB_VERSION = 2;
  var KV_STORE = "kv";
  var CENTER_STORE = "center";
  var PRE_UPDATE_SNAPSHOT_DB = "medtool_pre_update_snapshot_v1";
  var EXPORT_EXCLUDED_DB_NAMES = [PRE_UPDATE_SNAPSHOT_DB];
  var EXCEPTION_REASONS = {
    adverseReaction: ["说明书未载明", "医生已评估并告知"],
    caution: ["说明书未载明", "医生已评估并告知"],
    dose: ["医生已评估并告知", "暂无法从医嘱识别，医生人工确认"],
    route: ["医生已评估并告知", "暂无法从医嘱识别，医生人工确认"],
    frequency: ["医生已评估并告知", "暂无法从医嘱识别，医生人工确认"],
    courseOrTotal: ["医生已评估并告知", "暂无法从医嘱识别，医生人工确认"]
  };
  var FORMAL_DOC_RE = /(出院|inOut24|discharge)/i;

  function trim(s) { return String(s == null ? "" : s).replace(/^\s+|\s+$/g, ""); }
  function nowIso() { return new Date().toISOString(); }
  function hashFnv(str) {
    str = String(str == null ? "" : str);
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ("00000000" + h.toString(16)).slice(-8);
  }
  function canonical(value) {
    if (value === null || value === undefined) return "";
    if (typeof value === "string") return value;
    if (typeof value === "number" || typeof value === "boolean") return JSON.stringify(value);
    if (Array.isArray(value)) return "[" + value.map(canonical).sort().join(",") + "]";
    if (typeof value === "object") {
      return "{" + Object.keys(value).sort().map(function (k) { return JSON.stringify(k) + ":" + canonical(value[k]); }).join(",") + "}";
    }
    return String(value);
  }
  function stableHash(value) { return hashFnv(canonical(value)); }
  function isPlainObject(v) { return !!v && typeof v === "object" && !Array.isArray(v) && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null); }
  function compareTime(a, b) {
    var ta = Date.parse(a || "") || 0, tb = Date.parse(b || "") || 0;
    return tb - ta;
  }
  function mergeEntityArray(existing, incoming) {
    var map = {};
    (Array.isArray(existing) ? existing : []).forEach(function (x) {
      if (x && x.id != null) map[String(x.id)] = x;
    });
    (Array.isArray(incoming) ? incoming : []).forEach(function (x) {
      if (!x || x.id == null) return;
      var id = String(x.id), old = map[id];
      if (!old) { map[id] = x; return; }
      var tNew = x.updatedAt || x.updated_at || x.time || x.savedAt || "";
      var tOld = old.updatedAt || old.updated_at || old.time || old.savedAt || "";
      if (!tOld || (tNew && compareTime(tNew, tOld) >= 0)) map[id] = x;
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }
  function mergeValue(existing, incoming) {
    if (Array.isArray(existing) && Array.isArray(incoming) && existing.every(function (x) { return x && typeof x === "object" && x.id != null; })) {
      return mergeEntityArray(existing, incoming);
    }
    if (isPlainObject(existing) && isPlainObject(incoming)) {
      var out = {};
      Object.keys(existing).forEach(function (k) { out[k] = existing[k]; });
      Object.keys(incoming).forEach(function (k) {
        if (k in existing) out[k] = mergeValue(existing[k], incoming[k]);
        else out[k] = incoming[k];
      });
      return out;
    }
    var tNew = incoming && typeof incoming === "object" ? (incoming.updatedAt || incoming.updated_at || incoming.savedAt) : "";
    var tOld = existing && typeof existing === "object" ? (existing.updatedAt || existing.updated_at || existing.savedAt) : "";
    if (tNew && tOld && compareTime(tNew, tOld) < 0) return existing;
    return incoming;
  }

  /* ---------------- 出院带药正式保存 QC ---------------- */
  function missingDischargeFields(med) {
    med = med || {};
    var miss = [];
    [
      ["dose", "剂量"], ["route", "给药途径"], ["frequency", "频次"],
      ["courseOrTotal", "疗程/总量"], ["adverseReaction", "不良反应"]
    ].forEach(function (pair) {
      if (!trim(med[pair[0]])) miss.push({ field: pair[0], label: pair[1] });
    });
    return miss;
  }
  function validException(med, field, exception) {
    if (!exception || !trim(exception.reason) || !trim(exception.confirmedAt)) return false;
    var allowed = EXCEPTION_REASONS[field] || ["医生已评估并告知"];
    return allowed.indexOf(exception.reason) >= 0;
  }
  function formalDischargeGate(p, opts) {
    opts = opts || {};
    if (opts.isDraft) return { blocked: false, errors: [], warnings: [], reason: "draft_allowed" };
    var docType = opts.docType || "";
    var text = opts.text || "";
    var dischargeContext = FORMAL_DOC_RE.test(docType) || /出院带药|出院医嘱|出院记录/.test(text);
    if (!dischargeContext) return { blocked: false, errors: [], warnings: [], reason: "not_discharge_context" };
    var meds = (p && Array.isArray(p.meds) ? p.meds : []).filter(function (m) { return m && String(m.discharge) === "1"; });
    var errors = [], warnings = [], audited = [];
    meds.forEach(function (m, idx) {
      var label = "第" + (idx + 1) + "项「" + (m.drugName || m.name || "未命名药品") + "」";
      missingDischargeFields(m).forEach(function (miss) {
        var ex = m.v531Exceptions && m.v531Exceptions[miss.field];
        if (validException(m, miss.field, ex)) {
          audited.push({ medId: m.id, drugName: m.drugName || m.name, field: miss.field, reason: ex.reason, confirmedAt: ex.confirmedAt, note: ex.note || "" });
          warnings.push({ medId: m.id, drugName: m.drugName || m.name, field: miss.field, title: label + "缺少" + miss.label + "，已记录医生例外", detail: ex.reason });
        } else {
          errors.push({ medId: m.id, drugName: m.drugName || m.name, field: miss.field, title: label + "缺少" + miss.label, detail: "正式保存/归档前必须补全，或选择真实医生例外原因并确认；不得写“无不良反应”。" });
        }
      });
      if (m.allergyStatus === "conflict") {
        errors.push({ medId: m.id, drugName: m.drugName || m.name, field: "allergy", title: label + "存在过敏冲突", detail: m.allergyCheckResult || "" });
      }
    });
    if (typeof opts.validateMeds === "function") {
      try {
        var qc = opts.validateMeds(meds) || {};
        (qc.errors || []).forEach(function (e) {
          if (e && e.field === "adverseReaction") return; // 已按例外审计处理
          if (e && e.field && e.medId) {
            var exMed = meds.filter(function (x) { return x.id === e.medId; })[0];
            var exValue = exMed && exMed.v531Exceptions && exMed.v531Exceptions[e.field];
            if (validException(exMed, e.field, exValue)) return; // 合法医生例外已审计
          }
          errors.push(e);
        });
      } catch (e) {
        errors.push({ field: "validator", title: "出院带药校验器异常", detail: String(e && e.message || e) });
      }
    }
    return { blocked: errors.length > 0, errors: errors, warnings: warnings, audited: audited, meds: meds };
  }
  function applyDischargeException(p, medId, field, reason, note, doctor) {
    if (!p || !Array.isArray(p.meds)) throw new Error("患者药品数据不存在");
    var med = p.meds.filter(function (m) { return m.id === medId; })[0];
    if (!med) throw new Error("未找到药品");
    if (!validException(med, field, { reason: reason, confirmedAt: nowIso() })) {
      throw new Error("例外原因不在允许范围");
    }
    med.v531Exceptions = med.v531Exceptions || {};
    med.v531Exceptions[field] = {
      reason: reason, note: trim(note), doctor: trim(doctor),
      confirmedAt: nowIso(), source: "v531_manual_save_exception"
    };
    p.v531DischargeExceptionAudit = Array.isArray(p.v531DischargeExceptionAudit) ? p.v531DischargeExceptionAudit : [];
    p.v531DischargeExceptionAudit.push({
      id: "v531ex_" + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36),
      medId: med.id, drugName: med.drugName || med.name, field: field,
      reason: reason, note: trim(note), doctor: trim(doctor), at: nowIso()
    });
    return med;
  }

  /* ---------------- 保存成功回写 ---------------- */
  function batchMedIds(p) {
    var ids = {};
    (p && Array.isArray(p.meds) ? p.meds : []).forEach(function (m) {
      if (m && m.sourceBatch) {
        ids[m.sourceBatch] = ids[m.sourceBatch] || [];
        ids[m.sourceBatch].push(m.id);
      }
    });
    return ids;
  }
  function markArchiveSuccess(p, item, meta) {
    if (!p || !item || !item.id) return { ok: false, reason: "no_archive_id" };
    var byBatch = batchMedIds(p);
    var batches = Array.isArray(p.v530DischargeOcrBatches) ? p.v530DischargeOcrBatches : [];
    var marked = [];
    batches.forEach(function (b) {
      if (!b || b.archiveCommitted) return;
      var medIds = (byBatch[b.batchId] || []).concat(b.addedIds || [], b.updatedIds || []);
      var unique = Array.from(new Set(medIds));
      if (!unique.length) return;
      b.analyzed = true;
      b.archiveCommitted = true;
      b.archiveDocId = item.id;
      b.archiveTime = (meta && meta.recordTime) || nowIso();
      b.fingerprint = (meta && meta.fingerprint) || b.fingerprint || "";
      b.cursorCommitted = true;
      marked.push(b.batchId);
    });
    (p.meds || []).forEach(function (m) {
      if (m && m.sourceBatch && marked.indexOf(m.sourceBatch) >= 0) {
        m.analyzed = true;
        m.archiveCommitted = true;
        m.archiveDocId = item.id;
      }
    });
    return { ok: true, markedBatches: marked };
  }
  function rollbackArchiveMark(p, batchId) {
    if (!p) return { ok: false, reason: "no_patient" };
    var batches = Array.isArray(p.v530DischargeOcrBatches) ? p.v530DischargeOcrBatches : [];
    var rolled = [];
    batches.forEach(function (b) {
      if (batchId && b.batchId !== batchId) return;
      if (b.archiveCommitted) {
        b.archiveCommitted = false;
        b.archiveDocId = "";
        b.archiveTime = "";
        b.cursorCommitted = false;
        b.analyzed = false;
        rolled.push(b.batchId);
      }
    });
    return { ok: true, rolledBack: rolled };
  }

  /* ---------------- OCR 时间/跨页表格 ---------------- */
  function normalizeHeader(h) {
    return trim(String(h || "")).toLowerCase().replace(/[\s_\-\/（）()单位:：]/g, "");
  }
  function detectReportTime(text) {
    var s = String(text || "");
    var m = s.match(/(20\d{2})[-/.年](\d{1,2})[-/.月](\d{1,2})/);
    if (!m) return { found: false, value: "", suspicious: true, reason: "missing_date" };
    var y = +m[1], mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return { found: true, value: m[0], suspicious: true, reason: "invalid_date" };
    var dt = new Date(y, mo - 1, d);
    var now = new Date();
    var future = dt.getTime() > now.getTime() + 86400000;
    var old = dt.getTime() < new Date(now.getFullYear() - 5, now.getMonth(), now.getDate()).getTime();
    return { found: true, value: y + "-" + String(mo).padStart(2, "0") + "-" + String(d).padStart(2, "0"), suspicious: future || old, reason: future ? "future_date" : old ? "too_old_date" : "" };
  }
  function evaluateReportTimes(items) {
    return (items || []).filter(function (it) {
      return it && /lab|exam|image|report/i.test(String(it.category || ""));
    }).map(function (it) {
      var time = it.reportTime || it.time || it.date || "";
      var r = detectReportTime(time || it.rawText || "");
      return {
        id: it.id, category: it.category, fileName: it.fileName || it.name || "",
        time: time || r.value, missing: !r.found, suspicious: r.suspicious,
        reason: r.reason, needsConfirmation: !r.found || r.suspicious
      };
    });
  }
  function mergeCrossPageRows(pages) {
    pages = Array.isArray(pages) ? pages : [];
    var headerMap = {}, merged = [], uncertain = [], sourceBatches = [];
    pages.forEach(function (page) {
      page = page || {};
      var key = page.sourceBatch || page.batchId || "unknown";
      if (sourceBatches.indexOf(key) < 0) sourceBatches.push(key);
      var headers = (page.headers || []).map(normalizeHeader);
      var colMap = {};
      headers.forEach(function (h, i) {
        if (!h) return;
        if (headerMap[h] == null) headerMap[h] = i;
        else {
          colMap[i] = { canonical: h, reason: "ambiguous_header", existingIndex: headerMap[h] };
          uncertain.push({ page: page.pageNumber, batch: key, column: h, reason: "duplicate_header" });
        }
      });
      (page.rows || []).forEach(function (row) {
        if (!Array.isArray(row)) return;
        var out = { _page: page.pageNumber || "", _batch: key, _source: page.fileName || "" };
        headers.forEach(function (h, i) {
          if (!h) return;
          var canonical = h;
          if (colMap[i]) {
            out[canonical] = row[i] == null ? "" : row[i];
            out._uncertainColumns = out._uncertainColumns || [];
            out._uncertainColumns.push({ column: canonical, reason: colMap[i].reason, value: row[i] });
          } else {
            out[canonical] = row[i] == null ? "" : row[i];
          }
        });
        merged.push(out);
      });
    });
    return { rows: merged, uncertain: uncertain, sourceBatches: sourceBatches, columns: Object.keys(headerMap), needsConfirmation: uncertain.length > 0 };
  }

  /* ---------------- IndexedDB / 导出导入 ---------------- */
  var dbPromise = null, idbQueue = [];
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (typeof indexedDB === "undefined") { reject(new Error("IndexedDB unavailable")); return; }
      var req;
      try { req = indexedDB.open(DB_NAME, DB_VERSION); } catch (e) { reject(e); return; }
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(KV_STORE)) db.createObjectStore(KV_STORE, { keyPath: "key" });
        if (!db.objectStoreNames.contains(CENTER_STORE)) db.createObjectStore(CENTER_STORE, { keyPath: "id" });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error("IndexedDB open failed")); };
    });
    return dbPromise;
  }
  function idbTx(store, mode, fn) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(store, mode), os = tx.objectStore(store), req;
        try { req = fn(os); } catch (e) { reject(e); return; }
        tx.oncomplete = function () { resolve(req && req.result); };
        tx.onerror = function () { reject(tx.error || new Error("IndexedDB transaction failed")); };
        tx.onabort = function () { reject(tx.error || new Error("IndexedDB aborted")); };
      });
    });
  }
  function idbPut(key, value) {
    var record = { key: key, value: value, updatedAt: nowIso() };
    return idbTx(KV_STORE, "readwrite", function (os) { return os.put(record); }).catch(function (e) {
      idbQueue.push({ key: key, value: value, error: String(e && e.message || e) });
    });
  }
  function idbGetAll(store) {
    store = store || KV_STORE;
    return idbTx(store, "readonly", function (os) { return os.getAll(); }).then(function (rows) {
      if (store === CENTER_STORE) return rows || [];
      var out = {};
      (rows || []).forEach(function (r) { out[r.key] = r.value; });
      return out;
    });
  }
  function idbClearKV() { return idbTx(KV_STORE, "readwrite", function (os) { return os.clear(); }); }
  function idbBulkPut(store, records) {
    return idbTx(store, "readwrite", function (os) {
      (records || []).forEach(function (r) { os.put(r); });
      return (records || []).length;
    });
  }
  function idbCount(store) {
    return idbTx(store || CENTER_STORE, "readonly", function (os) { return os.count(); });
  }
  function classifyStorageKey(key) {
    key = String(key || "");
    var rules = [
      ["patient", /patient|患者|ward|inpatient|em_|iq|pf|state\.lab/i],
      ["draft", /draft|草稿|v510|v525/i],
      ["evidence", /evidence|证据|verif|fingerprint|指纹|cursor|游标/i],
      ["medication", /med|drug|医嘱|出院带药|discharge|allergy|过敏/i],
      ["ocr", /ocr|batch|识别|image/i],
      ["archive", /archive|归档|snapshot|快照|doc/i],
      ["setting", /setting|config|option|theme|设置/i]
    ];
    for (var i = 0; i < rules.length; i++) if (rules[i][1].test(key)) return rules[i][0];
    return "other";
  }
  function migrateLocalStorageToIDB() {
    if (typeof localStorage === "undefined") return Promise.resolve({ migrated: 0, skipped: 0, error: "no_localStorage" });
    return idbGetAll().then(function (existing) {
      var tasks = [], migrated = 0, skipped = 0, categories = {};
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i);
        if (!key) continue;
        if (existing[key] != null) { skipped++; continue; }
        var raw = localStorage.getItem(key);
        tasks.push(idbPut(key, raw).then(function () { migrated++; }));
        var cat = classifyStorageKey(key);
        categories[cat] = (categories[cat] || 0) + 1;
      }
      return Promise.all(tasks).then(function () { return { migrated: migrated, skipped: skipped, categories: categories }; });
    }).catch(function (e) { return { migrated: 0, skipped: 0, error: String(e && e.message || e) }; });
  }
  function installLocalStorageDualWrite() {
    if (typeof localStorage === "undefined" || typeof Storage === "undefined" || localStorage.__v531DualWrite) return;
    var origSet = Storage.prototype.setItem, origRemove = Storage.prototype.removeItem;
    localStorage.__v531DualWrite = true;
    Storage.prototype.setItem = function (k, v) {
      var ret = origSet.apply(this, arguments);
      try { idbPut(String(k), String(v)); } catch (e) {}
      return ret;
    };
    Storage.prototype.removeItem = function (k) {
      var ret = origRemove.apply(this, arguments);
      try { idbTx(KV_STORE, "readwrite", function (os) { return os.delete(String(k)); }).catch(function () {}); } catch (e) {}
      return ret;
    };
  }
  function detectCorruptLocalStorage() {
    var bad = [];
    if (typeof localStorage === "undefined") return bad;
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i), v = localStorage.getItem(k);
      if (typeof v !== "string" || (v[0] !== "{" && v[0] !== "[")) continue;
      try { JSON.parse(v); } catch (e) { bad.push({ key: k, error: String(e.message || e), rawHead: v.slice(0, 200) }); }
    }
    return bad;
  }
  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      try {
        var reader = new FileReader();
        reader.onload = function () {
          var result = String(reader.result || "");
          var comma = result.indexOf(",");
          resolve(comma >= 0 ? result.slice(comma + 1) : result);
        };
        reader.onerror = function () { reject(reader.error || new Error("Blob 读取失败")); };
        reader.readAsDataURL(blob);
      } catch (e) { reject(e); }
    });
  }
  function deepSerializeForExport(value, stats) {
    if (value instanceof Blob) {
      stats.blobRecords++;
      stats.blobBytes += Number(value.size) || 0;
      return blobToBase64(value).then(function (base64) {
        return { __medBlob__: true, type: value.type || "application/octet-stream", size: value.size || 0, base64: base64 };
      });
    }
    if (Array.isArray(value)) {
      return value.reduce(function (p, item) {
        return p.then(function (out) {
          return deepSerializeForExport(item, stats).then(function (serialized) { out.push(serialized); return out; });
        });
      }, Promise.resolve([]));
    }
    if (value && typeof value === "object") {
      var keys = Object.keys(value);
      return keys.reduce(function (p, key) {
        return p.then(function (out) {
          return deepSerializeForExport(value[key], stats).then(function (serialized) { out[key] = serialized; return out; });
        });
      }, Promise.resolve({}));
    }
    return Promise.resolve(value);
  }
  function openRawIdb(name, version) {
    return new Promise(function (resolve, reject) {
      var req;
      try { req = version ? indexedDB.open(name, version) : indexedDB.open(name); }
      catch (e) { reject(e); return; }
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error("IndexedDB 打开失败：" + name)); };
      req.onblocked = function () { reject(new Error("IndexedDB 被阻塞：" + name)); };
    });
  }
  function exportOneIndexedDatabase(info) {
    var stats = { name: info.name, version: info.version, stores: {}, recordCount: 0, blobRecords: 0, blobBytes: 0, errors: [] };
    return openRawIdb(info.name, info.version).then(function (db) {
      var storeNames = Array.prototype.slice.call(db.objectStoreNames);
      var tx = db.transaction(storeNames, "readonly");
      var pending = storeNames.length;
      if (!pending) { db.close(); return stats; }
      storeNames.forEach(function (storeName) {
        var store = tx.objectStore(storeName);
        var rowsPromise = new Promise(function (resolve, reject) {
          var getAllReq;
          try { getAllReq = store.getAll(); } catch (e) { reject(e); return; }
          getAllReq.onsuccess = function () {
            resolve(Array.isArray(getAllReq.result) ? getAllReq.result : []);
          };
          getAllReq.onerror = function () {
            reject(getAllReq.error || new Error("getAll failed: " + storeName));
          };
        });
        var keysPromise = new Promise(function (resolve) {
          if (!store.getAllKeys) { resolve([]); return; }
          var keysReq;
          try { keysReq = store.getAllKeys(); } catch (e) { resolve([]); return; }
          keysReq.onsuccess = function () {
            resolve(Array.isArray(keysReq.result) ? keysReq.result : []);
          };
          keysReq.onerror = function () { resolve([]); };
        });
        Promise.all([rowsPromise, keysPromise]).then(function (results) {
          var rows = results[0] || [];
          var keys = results[1] || [];
          if (store.keyPath == null) {
            rows.forEach(function (row, idx) {
              if (row && typeof row === "object" && keys[idx] !== undefined) {
                try { row.__medImportKey = keys[idx]; } catch (e) {}
              }
            });
          }
          stats.recordCount += rows.length;
          deepSerializeForExport(rows, stats).then(function (serialized) {
            stats.stores[storeName] = serialized;
            if (--pending === 0) db.close();
          }).catch(function (e) {
            stats.errors.push(storeName + ": " + String(e && e.message || e));
            stats.stores[storeName] = [];
            if (--pending === 0) db.close();
          });
        }).catch(function (e) {
          stats.errors.push(storeName + ": " + String(e && e.message || e));
          stats.stores[storeName] = [];
          if (--pending === 0) db.close();
        });
      });
      return new Promise(function (resolve) {
        tx.oncomplete = function () { resolve(stats); };
        tx.onerror = function () { stats.errors.push("transaction: " + String(tx.error && tx.error.message || tx.error)); resolve(stats); };
        tx.onabort = function () { stats.errors.push("transaction aborted"); resolve(stats); };
      });
    }).catch(function (e) {
      stats.errors.push(String(e && e.message || e));
      return stats;
    });
  }
  function exportAllIndexedDatabases() {
    if (typeof indexedDB === "undefined" || !indexedDB.databases) {
      return Promise.resolve({ available: false, databases: [], note: "当前 WebView 不支持 indexedDB.databases()，仅导出已知 v531 库。" });
    }
    return indexedDB.databases().then(function (infos) {
      var exportInfos = (infos || []).filter(function (info) {
        return info && info.name && EXPORT_EXCLUDED_DB_NAMES.indexOf(info.name) < 0;
      });
      return exportInfos.reduce(function (p, info) {
        return p.then(function (out) {
          return exportOneIndexedDatabase(info).then(function (dbExport) { out.push(dbExport); return out; });
        });
      }, Promise.resolve([]));
    }).then(function (databases) {
      return {
        available: true,
        exportedAt: nowIso(),
        databases: databases,
        note: "未知 IndexedDB 库与 Blob 已按可读取内容归档；二进制 Blob 编码为 base64。该全量归档用于审计/人工恢复，一键导入当前主要恢复 localStorage 与 v531 kv/center 库。"
      };
    }).catch(function (e) {
      return { available: false, databases: [], error: String(e && e.message || e) };
    });
  }
  function parseJsonArray(raw) {
    try { var v = JSON.parse(raw || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function countDraftKeys(ls) {
    return Object.keys(ls).filter(function (k) { return /draft|草稿/i.test(k); }).length;
  }
  function auditUpdateStorage(ls, allIdb, ss) {
    ss = ss || {};
    var patients = parseJsonArray(ls["medPatients_v3"]);
    var visits = parseJsonArray(ls["medEmVisits_v3"]);
    var registry = null;
    try { registry = JSON.parse(ls["__v538_account_registry_v1"] || "null"); } catch (e) {}
    var accountCount = registry && Array.isArray(registry.accounts) ? registry.accounts.length : (registry ? Object.keys(registry.accounts || {}).length : 0);
    var criticalKeys = [
      "medPatients_v3", "medEmVisits_v3", "medEmFormDraftV360", "medDocDrafts",
      "__v538_account_registry_v1", "__v538_migration_backup_v1", "medrecord_v531_data_safe"
    ];
    var presentCritical = criticalKeys.filter(function (k) { return Object.prototype.hasOwnProperty.call(ls, k); });
    var dbSummary = (allIdb && allIdb.databases || []).map(function (d) {
      return {
        name: d.name, version: d.version, records: d.recordCount,
        blobRecords: d.blobRecords, blobBytes: d.blobBytes, errors: d.errors || []
      };
    });
    return {
      auditedAt: nowIso(),
      localStorage: {
        keys: Object.keys(ls).length,
        bytes: Object.keys(ls).reduce(function (n, k) { return n + k.length + String(ls[k] || "").length; }, 0),
        patients: patients.length,
        emVisits: visits.length,
        draftLikeKeys: countDraftKeys(ls),
        accountCount: accountCount,
        presentCriticalKeys: presentCritical
      },
      sessionStorage: {
        keys: Object.keys(ss).length,
        bytes: Object.keys(ss).reduce(function (n, k) { return n + k.length + String(ss[k] || "").length; }, 0),
        note: "已随完整迁移包导出；会话级临时状态可在恢复后按需保留，但关闭浏览器后可能失效。"
      },
      indexedDb: {
        available: !!(allIdb && allIdb.available),
        databases: dbSummary,
        totalBlobRecords: dbSummary.reduce(function (n, d) { return n + (d.blobRecords || 0); }, 0),
        totalBlobBytes: dbSummary.reduce(function (n, d) { return n + (d.blobBytes || 0); }, 0)
      },
      attachmentPolicy: [
        "静态代码审计未发现 OCR 原图/扫描件在识别后作为持久附件 Blob 写入 IndexedDB 或 localStorage；选择的图片当前主要用于当次识别，刷新后不保证保留原图。该结论尚未替代真机附件持久化回归。",
        "localStorage 中以 dataURL 保存的图片/文本会随全部 localStorage 一起导出；未知 IndexedDB 中的 Blob 会尽量编码为 base64 归档，但当前一键导入不会自动写回所有未知数据库。",
        "系统下载目录、相册、文件管理器中的原始图片/导出文件不属于应用私有数据；卸载或清除数据前需单独复制。"
      ],
      knownLimitations: [
        "完整迁移包包含全部 localStorage/sessionStorage、已知 kv/center 库和可枚举 IndexedDB（含可读取 Blob 的 base64 归档）；恢复时 replace 模式会尝试写回这些数据库。",
        "若旧版本把附件存放在应用私有目录、外部存储、Cache Storage、HTTP 缓存或原生 filesDir/cacheDir，本导出需结合真机文件审计；未验证的附件完整性不得标记为已备份。",
        "首次新签名安装后，若系统下载目录存在迁移包，应用可扫描并引导一键导入；用户也可手动选择 JSON 文件。"
      ]
    };
  }
  function exportData() {
    var ls = {}, ss = {}, categories = {};
    if (typeof localStorage !== "undefined") {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i); ls[k] = localStorage.getItem(k);
        var cat = classifyStorageKey(k); categories[cat] = (categories[cat] || 0) + 1;
      }
    }
    if (typeof sessionStorage !== "undefined") {
      for (var j = 0; j < sessionStorage.length; j++) {
        var sk = sessionStorage.key(j); ss[sk] = sessionStorage.getItem(sk);
      }
    }
    return Promise.all([
      idbGetAll(KV_STORE).catch(function () { return {}; }),
      idbGetAll(CENTER_STORE).catch(function () { return []; }),
      exportAllIndexedDatabases()
    ]).then(function (results) {
      var idb = results[0], center = results[1], allIdb = results[2];
      var audit = auditUpdateStorage(ls, allIdb, ss);
      var partitions = {
        localStorage: ls,
        sessionStorage: ss,
        indexedDB: idb,
        centerLibrary: center,
        indexedDbAll: allIdb,
        storageAudit: audit,
        categories: categories
      };
      var payload = {
        schemaVersion: 1,
        appVersion: "v541-update-migration",
        exportedAt: nowIso(),
        generator: "v541-update-migration-archive",
        counts: {
          localStorageKeys: Object.keys(ls).length,
          sessionStorageKeys: Object.keys(ss).length,
          indexedDBKeys: Object.keys(idb).length,
          centerRecords: Array.isArray(center) ? center.length : 0,
          indexedDbDatabases: (allIdb.databases || []).length,
          indexedDbBlobRecords: audit.indexedDb.totalBlobRecords,
          indexedDbBlobBytes: audit.indexedDb.totalBlobBytes
        },
        partitions: partitions,
        hashes: {
          overall: stableHash(partitions),
          localStorage: stableHash(ls),
          indexedDB: stableHash(idb),
          centerLibrary: stableHash(center),
          indexedDbAll: stableHash(allIdb),
          storageAudit: stableHash(audit)
        }
      };
      return payload;
    });
  }
  function reviveBlobs(value) {
    if (value && typeof value === "object" && value.__medBlob__ === true) {
      try {
        var bin = atob(String(value.base64 || ""));
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new Blob([bytes], { type: value.type || "application/octet-stream" });
      } catch (e) {
        return value;
      }
    }
    if (Array.isArray(value)) return value.map(reviveBlobs);
    if (value && typeof value === "object") {
      Object.keys(value).forEach(function (k) { value[k] = reviveBlobs(value[k]); });
    }
    return value;
  }
  function clearRawStore(db, storeName) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(storeName, "readwrite"), req = tx.objectStore(storeName).clear();
      req.onsuccess = function () { resolve(); };
      req.onerror = function () { reject(req.error || new Error("清空对象仓库失败：" + storeName)); };
      tx.onabort = function () { reject(tx.error || new Error("清空事务中断：" + storeName)); };
    });
  }
  function putRawRows(db, storeName, rows) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(storeName, "readwrite"), os = tx.objectStore(storeName);
      (rows || []).forEach(function (raw) {
        var row = reviveBlobs(raw);
        var key = row && Object.prototype.hasOwnProperty.call(row, "__medImportKey") ? row.__medImportKey : undefined;
        if (key !== undefined) {
          var clean = {};
          Object.keys(row).forEach(function (k) { if (k !== "__medImportKey") clean[k] = row[k]; });
          os.put(clean, key);
        } else {
          os.put(row);
        }
      });
      tx.oncomplete = function () { resolve((rows || []).length); };
      tx.onerror = function () { reject(tx.error || new Error("写入对象仓库失败：" + storeName)); };
      tx.onabort = function () { reject(tx.error || new Error("写入事务中断：" + storeName)); };
    });
  }
  function importAllIndexedDatabases(allIdb, mode) {
    if (mode !== "replace" || !allIdb || !Array.isArray(allIdb.databases)) {
      return Promise.resolve({ databases: 0, records: 0, errors: [], skipped: "仅 replace 模式写回未知 IndexedDB" });
    }
    var tasks = allIdb.databases.filter(function (d) {
      return d && d.name && d.name !== DB_NAME && EXPORT_EXCLUDED_DB_NAMES.indexOf(d.name) < 0;
    });
    var result = { databases: 0, records: 0, errors: [], details: [] };
    return tasks.reduce(function (p, d) {
      return p.then(function () {
        return openRawIdb(d.name).then(function (db) {
          var stores = Array.prototype.slice.call(db.objectStoreNames);
          return stores.reduce(function (sp, storeName) {
            return sp.then(function () { return clearRawStore(db, storeName); })
              .then(function () { return putRawRows(db, storeName, d.stores && d.stores[storeName] || []); })
              .then(function (n) {
                result.records += n;
                result.details.push({ database: d.name, store: storeName, records: n });
              });
          }, Promise.resolve()).then(function () { db.close(); result.databases++; });
        }).catch(function (e) {
          result.errors.push({ database: d.name, error: String(e && e.message || e) });
        });
      });
    }, Promise.resolve()).then(function () { return result; });
  }
  function importData(payload, opts) {
    opts = opts || {};
    if (!payload || payload.schemaVersion !== 1 || !payload.partitions) throw new Error("导出文件格式不兼容");
    var incomingLS = payload.partitions.localStorage || {};
    var incomingSS = payload.partitions.sessionStorage || {};
    var incomingCenter = payload.partitions.centerLibrary || [];
    var backup = { exportedAt: nowIso(), reason: "before_v531_import", localStorage: {}, sessionStorage: {}, indexedDB: null, centerLibrary: null };
    if (typeof localStorage !== "undefined") {
      Object.keys(localStorage).forEach(function (k) { backup.localStorage[k] = localStorage.getItem(k); });
    }
    if (typeof sessionStorage !== "undefined") {
      Object.keys(sessionStorage).forEach(function (k) { backup.sessionStorage[k] = sessionStorage.getItem(k); });
    }
    var merged = { keys: 0, updated: 0, skipped: 0, conflicts: [], centerImported: 0, sessionImported: 0, indexedDbAll: null };
    return Promise.all([
      idbGetAll(KV_STORE).catch(function () { return {}; }),
      idbGetAll(CENTER_STORE).catch(function () { return []; })
    ]).then(function (results) {
      var idbOld = results[0], centerOld = results[1];
      backup.indexedDB = idbOld;
      backup.centerLibrary = centerOld;
      var mode = opts.mode || "merge";
      if (mode === "replace" && typeof localStorage !== "undefined") {
        localStorage.clear();
        if (typeof sessionStorage !== "undefined") sessionStorage.clear();
      }
      Object.keys(incomingLS).forEach(function (k) {
        var incoming = incomingLS[k];
        var current = typeof localStorage !== "undefined" ? localStorage.getItem(k) : null;
        if (mode === "replace") {
          if (current != null && current !== incoming) merged.conflicts.push({ key: k, strategy: "replace" });
          if (typeof localStorage !== "undefined") localStorage.setItem(k, incoming);
          idbPut(k, incoming);
          merged.updated++;
        } else {
          var parsedIn = tryParse(incoming), parsedOld = tryParse(current);
          if (parsedIn != null && parsedOld != null && typeof parsedIn === "object") {
            var mergedValue = mergeValue(parsedOld, parsedIn);
            var nextRaw = JSON.stringify(mergedValue);
            if (nextRaw !== current) {
              if (typeof localStorage !== "undefined") localStorage.setItem(k, nextRaw);
              idbPut(k, nextRaw);
              merged.updated++;
            } else merged.skipped++;
          } else if (current == null) {
            if (typeof localStorage !== "undefined") localStorage.setItem(k, incoming);
            idbPut(k, incoming);
            merged.keys++;
          } else if (stableHash(current) === stableHash(incoming)) {
            merged.skipped++;
          } else {
            merged.conflicts.push({ key: k, strategy: "keep_existing_non_object" });
            merged.skipped++;
          }
        }
      });
      Object.keys(incomingSS).forEach(function (k) {
        try {
          if (typeof sessionStorage !== "undefined") sessionStorage.setItem(k, incomingSS[k]);
          merged.sessionImported++;
        } catch (e) { merged.conflicts.push({ key: "session:" + k, strategy: "session_set_failed", error: String(e && e.message || e) }); }
      });
      var centerDone = Promise.resolve(0);
      if (Array.isArray(incomingCenter) && incomingCenter.length) {
        centerDone = idbBulkPut(CENTER_STORE, incomingCenter).then(function (n) { merged.centerImported = n; return n; });
      }
      return centerDone.then(function () {
        return importAllIndexedDatabases(payload.partitions.indexedDbAll, mode);
      }).then(function (allResult) {
        merged.indexedDbAll = allResult;
        return {
          ok: true,
          mode: mode,
          merged: merged,
          backup: backup,
          note: mode === "replace"
            ? "导入完成；已恢复 localStorage/sessionStorage、已知 KV/中心库及可写回的 IndexedDB。如界面未刷新，请手动重开应用；外部存储、Cache Storage 和原生文件需以真机文件审计为准。"
            : "导入完成；merge 模式只合并 localStorage 与已知库，未知 IndexedDB 需使用 replace 模式。如界面未刷新，请手动重开应用。"
        };
      });
    });
  }
  function tryParse(v) { try { return JSON.parse(v); } catch (e) { return null; } }
  function downloadJson(payload, filename) {
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = filename || ("medrecord-v531-export-" + Date.now() + ".json");
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* ---------------- 中心库 JSONL 导入 ---------------- */
  function normalizeCenterRecord(rec, sourceMeta) {
    if (!rec || typeof rec !== "object") return null;
    var id = rec.id || rec.splSetId || rec.rxcui || rec.genericName || stableHash(rec);
    return {
      id: String(id),
      sourceId: (sourceMeta && sourceMeta.id) || rec.sourceId || "unknown",
      sourceName: (sourceMeta && sourceMeta.name) || rec.sourceName || "",
      sourceUrl: (sourceMeta && sourceMeta.url) || rec.sourceUrl || "",
      license: (sourceMeta && sourceMeta.license) || rec.license || "",
      version: (sourceMeta && sourceMeta.version) || rec.version || "",
      downloadedAt: (sourceMeta && sourceMeta.downloadedAt) || rec.downloadedAt || "",
      sha256: (sourceMeta && sourceMeta.sha256) || rec.sha256 || "",
      importedAt: nowIso(),
      data: rec
    };
  }
  function importCenterJsonl(text, sourceMeta) {
    var lines = String(text || "").split(/\r?\n/).filter(trim);
    var records = [], errors = [];
    lines.forEach(function (line, i) {
      try {
        var rec = normalizeCenterRecord(JSON.parse(line), sourceMeta);
        if (rec) records.push(rec);
      } catch (e) { errors.push({ line: i + 1, error: String(e.message || e) }); }
    });
    return idbTx(CENTER_STORE, "readwrite", function (os) {
      records.forEach(function (r) { os.put(r); });
      return records.length;
    }).then(function () {
      var meta = {
        updatedAt: nowIso(), source: sourceMeta || {},
        lastImported: records.length, lastErrors: errors.length,
        sources: Array.isArray(sourceMeta && sourceMeta.sources) ? sourceMeta.sources : []
      };
      return idbPut("__v531_center_sources__", meta).then(function () {
        return { ok: true, imported: records.length, errors: errors };
      });
    });
  }
  function centerStatus() {
    return Promise.all([
      idbCount(CENTER_STORE).catch(function () { return 0; }),
      idbGetAll(KV_STORE).catch(function () { return {}; })
    ]).then(function (r) {
      var meta = r[1]["__v531_center_sources__"] || {};
      return { count: r[0], meta: meta, sources: meta.sources || [] };
    });
  }
  function clearCenterLibrary() {
    return idbGetAll(CENTER_STORE).catch(function () { return []; }).then(function (rows) {
      var backupKey = "__v531_center_backup_" + Date.now() + "__";
      return idbPut(backupKey, { backedUpAt: nowIso(), records: rows }).then(function () {
        return idbTx(CENTER_STORE, "readwrite", function (os) { return os.clear(); });
      }).then(function () {
        return { ok: true, cleared: rows.length, backupKey: backupKey };
      });
    });
  }

  /* ---------------- 最小 UI：数据安全/例外/时间确认 ---------------- */
  function toast(msg, color) {
    if (window.__v529UnifiedOcr && window.__v529UnifiedOcr.toast) window.__v529UnifiedOcr.toast(msg, color);
    else alert(msg);
  }
  function modal(html) {
    var old = document.getElementById("v531Modal");
    if (old) old.remove();
    var m = document.createElement("div");
    m.id = "v531Modal";
    m.style.cssText = "position:fixed;inset:0;background:rgba(15,23,42,.42);z-index:1500000;display:flex;align-items:flex-end;justify-content:center";
    m.innerHTML = '<div style="width:100%;max-width:560px;background:#fff;border-radius:18px 18px 0 0;padding:16px;max-height:86vh;overflow:auto;box-sizing:border-box">' + html + "</div>";
    document.body.appendChild(m);
    m.addEventListener("click", function (e) { if (e.target === m) m.remove(); });
    return m;
  }
  function openDataModal() {
    var m = modal(
      "<b>数据安全与归档</b><div style='font-size:12px;color:#64748b;margin:6px 0 12px'>IndexedDB 备份/迁移与 JSON 导入导出；localStorage 仍保留兜底双写。</div>" +
      "<div style='display:grid;gap:8px'>" +
      "<button id='v531Export' class='btn green'>导出完整 JSON 备份</button>" +
      "<label class='btn outline' style='text-align:center'>导入 JSON 备份<input id='v531ImportFile' type='file' accept='application/json,.json' style='display:none'></label>" +
      "<button id='v531Migrate' class='btn outline'>立即迁移 localStorage 到 IndexedDB</button>" +
      "<button id='v531CenterImport' class='btn outline'>导入中心库 JSONL</button>" +
      "<input id='v531CenterFile' type='file' accept='.jsonl,application/x-ndjson,application/json' style='display:none'>" +
      "<button id='v532TextbookV10Import' class='btn outline'>导入第10版教材 JSON/JSONL</button>" +
      "<input id='v532TextbookV10File' type='file' accept='.json,.jsonl,application/json,application/x-ndjson' style='display:none'>" +
      "<button id='v531CenterExport' class='btn outline'>导出中心库 JSONL</button>" +
      "<button id='v531CenterClear' class='btn outline'>清空重建中心库（先备份）</button>" +
      "<div id='v531CenterStatus' style='font-size:12px;color:#475569;background:#f8fafc;border-radius:8px;padding:8px;margin-top:8px'>中心库状态读取中…</div></div>" +
      "<pre id='v531DataLog' style='white-space:pre-wrap;font-size:11px;color:#334155;background:#f8fafc;padding:8px;border-radius:8px;margin-top:10px;max-height:220px;overflow:auto'></pre>" +
      "<div class='v541-modal-footer'><button id='v531Close' class='btn green'>完成 / 关闭</button></div>"
    );
    var log = m.querySelector("#v531DataLog");
    function say(x) { log.textContent += "\n" + x; }
    m.querySelector("#v531Close").onclick = function () { m.remove(); };
    m.querySelector("#v531Export").onclick = function () {
      exportData().then(function (data) {
        downloadJson(data, "medrecord-v531-backup-" + new Date().toISOString().slice(0, 10) + ".json");
        say("导出完成：" + data.counts.localStorageKeys + " LS / " + data.counts.indexedDBKeys + " IDB；overall=" + data.hashes.overall);
      }).catch(function (e) { say("导出失败：" + e.message); });
    };
    m.querySelector("#v531Migrate").onclick = function () {
      migrateLocalStorageToIDB().then(function (r) { say("迁移结果：" + JSON.stringify(r)); });
    };
    m.querySelector("#v531ImportFile").onchange = function () {
      var f = this.files[0]; if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var payload = JSON.parse(String(reader.result));
          if (!confirm("导入将按 id/updatedAt 合并；当前数据会先尝试备份到 IndexedDB。继续？")) return;
          importData(payload, { mode: "merge" }).then(function (r) {
            say("导入完成：" + JSON.stringify(r.merged));
            if (confirm("导入完成，是否立即刷新页面？")) location.reload();
          }).catch(function (e) { say("导入失败：" + e.message); });
        } catch (e) { say("文件解析失败：" + e.message); }
      };
      reader.readAsText(f);
    };
    function refreshCenterStatus() {
      centerStatus().then(function (st) {
        var meta = st.meta || {};
        var src = (st.sources || []).map(function (x) { return (x.name || x.id || "来源") + " " + (x.versionOrLastUpdated || x.version || ""); }).join("；");
        m.querySelector("#v531CenterStatus").textContent = "已加载中心库：" + st.count + " 条；更新时间：" + (meta.updatedAt || "未导入") + "；来源：" + (src || "暂无");
      }).catch(function (e) { m.querySelector("#v531CenterStatus").textContent = "中心库状态读取失败：" + e.message; });
    }
    refreshCenterStatus();
    m.querySelector("#v531CenterImport").onclick = function () { m.querySelector("#v531CenterFile").click(); };
    m.querySelector("#v531CenterFile").onchange = function () {
      var f = this.files[0]; if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        importCenterJsonl(String(reader.result), { id: "manual-import", name: "手动导入", license: "以文件内来源为准" }).then(function (r) {
          say("中心库导入：" + r.imported + " 条，错误 " + r.errors.length);
          refreshCenterStatus();
        }).catch(function (e) { say("中心库导入失败：" + e.message); });
      };
      reader.readAsText(f);
    };
    m.querySelector("#v532TextbookV10Import").onclick = function () { m.querySelector("#v532TextbookV10File").click(); };
    function parseTextbookPayload(raw, fileName, metadata, entries, parseErrors) {
      var text = String(raw || "");
      var parsed = null;
      try { parsed = JSON.parse(text); }
      catch (e) {
        text.splitlines().forEach(function(line, i) {
          if (!line.trim()) return;
          try { entries.push(JSON.parse(line)); }
          catch (err) { parseErrors.push({file:fileName,line:i+1,error:String(err.message||err)}); }
        });
        return;
      }
      if (Array.isArray(parsed)) { entries.push.apply(entries, parsed); return; }
      if (!parsed || typeof parsed !== "object") return;
      if (Array.isArray(parsed.sources)) metadata.push.apply(metadata, parsed.sources);
      ["entries","items","records","chapters"].forEach(function(k) {
        if (Array.isArray(parsed[k])) entries.push.apply(entries, parsed[k]);
      });
      if ((parsed.text || parsed.content || parsed.body) && (parsed.chapter || parsed.chapterPath || parsed.section || parsed.title)) entries.push(parsed);
    }
    m.querySelector("#v532TextbookV10File").onchange = async function () {
      var f = this.files[0]; if (!f) return;
      var readerLog = m.querySelector("#v531DataLog");
      function say(x){ readerLog.textContent += "\n" + x; }
      try {
        var files = [];
        if (/\.zip$/i.test(f.name)) {
          if (!window.__v532TextbookGuard || !window.__v532TextbookGuard.extractZipTextFiles) throw new Error("当前版本不支持 ZIP 解压，请先外部解压后选择 JSON/JSONL");
          files = await window.__v532TextbookGuard.extractZipTextFiles(f);
          if (!files.length) throw new Error("ZIP 中未找到 JSON/JSONL/TXT/MD 文本数据包");
        } else {
          files = [{ name:f.name, text:await f.text() }];
        }
        var metadata = [], entries = [], parseErrors = [];
        files.forEach(function(x) { parseTextbookPayload(x.text, x.name, metadata, entries, parseErrors); });
        var valid = [], invalid = [];
        entries.forEach(function(rec, idx) {
          if (!rec || typeof rec !== "object") { invalid.push({index:idx,error:"非对象记录"}); return; }
          var text = rec.text || rec.content || rec.body || "";
          var chapter = rec.chapter || rec.chapterPath || rec.section || "";
          if (!String(text).trim() || String(text).indexOf("undefined") >= 0) { invalid.push({index:idx,error:"正文为空或含 undefined"}); return; }
          if (!chapter) { invalid.push({index:idx,error:"缺少真实章节路径"}); return; }
          rec.sourceEdition = 10; rec.textbookVersion = 10; rec.edition = 10;
          rec.sourceName = rec.sourceName || "《内科学（第10版）》正版导入";
          valid.push(rec);
        });
        var lines = valid.map(function(r){return JSON.stringify(r);}).join("\n");
        var sourceMeta = metadata.length ? metadata[0] : {id:"neike-v10-manual-import",title:"《内科学（第10版）》",edition:10};
        sourceMeta.itemCount = valid.length;
        sourceMeta.importedAt = valid.length ? new Date().toISOString() : null;
        sourceMeta.fileName = f.name;
        if (!valid.length) sourceMeta.status = "validation_failed_no_import";
        try { localStorage.setItem("__v532_textbook_v10_sources__", JSON.stringify([sourceMeta])); } catch(e) {}
        if (!valid.length) {
          say("第10版教材导入失败：有效 0 条；失败 " + (parseErrors.length+invalid.length) + " 条。未导入前 AI 仍 fail-closed，不回退旧教材版本。");
          if (parseErrors.length) say("JSON 解析错误：" + JSON.stringify(parseErrors.slice(0,5)));
          if (invalid.length) say("字段校验错误：" + JSON.stringify(invalid.slice(0,5)));
          return;
        }
        importCenterJsonl(lines, {id:"neike-v10-manual-import",name:"《内科学（第10版）》正版导入",version:"user-uploaded-licensed-file",license:"仅限用户拥有正版文件并遵守版权/来源条款；页码与定位符必须来自真实解析"}).then(function(r){
          say("第10版教材导入：有效 " + r.imported + " 条；解析/字段错误 " + (parseErrors.length+invalid.length) + " 条；无正版校验条目时 AI 不得引用第10版。");
          if (parseErrors.length) say("JSON 解析错误：" + JSON.stringify(parseErrors.slice(0,5)));
          if (invalid.length) say("字段校验错误：" + JSON.stringify(invalid.slice(0,5)));
          refreshCenterStatus();
        }).catch(function(e){ say("第10版教材导入失败：" + e.message); });
      } catch (e) { say("第10版教材文件解析失败：" + e.message); }
    };
    m.querySelector("#v531CenterExport").onclick = function () {
      idbGetAll(CENTER_STORE).then(function (rows) {
        var text = (rows || []).map(function (r) { return JSON.stringify(r); }).join("\n");
        var blob = new Blob([text], { type: "application/x-ndjson;charset=utf-8" });
        var url = URL.createObjectURL(blob), a = document.createElement("a");
        a.href = url; a.download = "medrecord-v531-center-library-" + Date.now() + ".jsonl";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        say("中心库导出：" + rows.length + " 条");
      }).catch(function (e) { say("中心库导出失败：" + e.message); });
    };
    m.querySelector("#v531CenterClear").onclick = function () {
      if (!confirm("将先把当前中心库备份到 IndexedDB，再清空中心库。继续？")) return;
      clearCenterLibrary().then(function (r) {
        say("中心库已清空：" + r.cleared + " 条；备份键 " + r.backupKey);
        refreshCenterStatus();
      }).catch(function (e) { say("清空失败，未执行删除：" + e.message); });
    };
  }
  function injectDataFab() {
    if (typeof document === "undefined" || document.getElementById("v531DataFab")) return;
    var b = document.createElement("button");
    b.id = "v531DataFab";
    b.type = "button";
    b.textContent = "数据";
    b.style.cssText = "position:fixed;left:10px;bottom:14px;z-index:1200000;border:0;border-radius:999px;background:#1e293b;color:#fff;padding:9px 13px;font-size:12px;font-weight:800;box-shadow:0 4px 14px rgba(15,23,42,.25)";
    b.onclick = openDataModal;
    document.body.appendChild(b);
  }
  function openExceptionModal(gate, resume) {
    var rows = gate.errors.map(function (e) {
      return '<div style="border:1px solid #fecaca;background:#fef2f2;border-radius:10px;padding:9px;margin-bottom:8px">' +
        '<b style="font-size:13px;color:#991b1b">' + escapeHtml(e.title) + "</b><div style='font-size:12px;color:#64748b;margin:4px 0'>" + escapeHtml(e.detail || "") + "</div>" +
        '<select data-med="' + escapeAttr(e.medId) + '" data-field="' + escapeAttr(e.field) + '" style="width:100%;padding:8px;border-radius:8px;border:1px solid #cbd5e1;margin:6px 0">' +
        (EXCEPTION_REASONS[e.field] || ["医生已评估并告知"]).map(function (r) { return "<option>" + r + "</option>"; }).join("") +
        '</select><input data-note placeholder="补充说明（可选）" style="width:100%;padding:8px;border-radius:8px;border:1px solid #cbd5e1;box-sizing:border-box"></div>';
    }).join("");
    var m = modal(
      "<b>出院带药正式保存校验</b><div style='font-size:12px;color:#64748b;margin:6px 0 10px'>草稿不会拦截；正式保存/归档前需补全，或由医生选择真实例外原因并写入审计。不得填写“无不良反应”。</div>" +
      rows +
      "<div style='display:flex;gap:8px;margin-top:10px'><button id='v531ExContinue' class='btn green' style='flex:1'>记录例外并继续保存</button><button id='v531ExCancel' class='btn outline'>取消</button></div>"
    );
    m.querySelector("#v531ExCancel").onclick = function () { m.remove(); };
    m.querySelector("#v531ExContinue").onclick = function () {
      try {
        var w = window.__wardInner, ui = w && w.getUi ? w.getUi() : {};
        var p = w && w.getPatient ? w.getPatient(ui.patientId) : null;
        if (!p) throw new Error("未找到当前患者");
        m.querySelectorAll("select[data-med]").forEach(function (sel) {
          var card = sel.closest("div");
          var note = card.querySelector("input[data-note]").value;
          applyDischargeException(p, sel.dataset.med, sel.dataset.field, sel.value, note, "");
        });
        if (w.updatePatient) w.updatePatient(p);
        m.remove();
        resume && resume();
      } catch (e) { alert("例外保存失败：" + e.message); }
    };
  }
  function escapeHtml(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function escapeAttr(s) { return escapeHtml(s); }

  function currentManualContext() {
    try {
      var w = window.__wardInner, ui = w && w.getUi ? w.getUi() : {};
      var p = w && w.getPatient ? w.getPatient(ui.patientId) : null;
      var text = document.getElementById("editor") ? document.getElementById("editor").innerText : "";
      return { w: w, ui: ui, p: p, text: text, docType: ui.docTypeId || (typeof editDocType !== "undefined" ? editDocType : "") };
    } catch (e) { return { p: null, text: "", docType: "" }; }
  }
  function installManualSaveGate() {
    if (typeof document === "undefined" || document.__v531SaveGate || window.__v532DeepGate) return;
    document.__v531SaveGate = true;
    document.addEventListener("click", function (ev) {
      var btn = ev.target.closest && ev.target.closest("#btnSaveToPatient");
      if (!btn || window.__v531AllowManualSave) return;
      var ctx = currentManualContext();
      var gate = formalDischargeGate(ctx.p, { docType: ctx.docType, text: ctx.text, validateMeds: window.__v528Discharge && window.__v528Discharge.validateMeds });
      if (!gate.blocked) return;
      ev.preventDefault(); ev.stopPropagation();
      openExceptionModal(gate, function () {
        window.__v531AllowManualSave = true;
        try { btn.click(); } finally { setTimeout(function () { window.__v531AllowManualSave = false; }, 0); }
      });
    }, true);
  }
  function installArchiveWriteback() {
    if (!window.__v528Discharge || !window.__v528Discharge.commitArchive || window.__v531ArchiveWrapped) return;
    window.__v531ArchiveWrapped = true;
    var orig = window.__v528Discharge.commitArchive;
    window.__v528Discharge.commitArchive = function (p, item, meta) {
      var ok = orig.apply(this, arguments);
      if (ok && item && item.id) {
        try { markArchiveSuccess(p, item, meta); } catch (e) {}
      } else {
        try { rollbackArchiveMark(p); } catch (e) {}
      }
      return ok;
    };
  }

  function injectTimeButton() {
    if (typeof document === "undefined" || document.getElementById("v531TimeBtn")) return;
    var anchor = document.getElementById("v529OcrSendMed");
    if (!anchor) return;
    var b = document.createElement("button");
    b.id = "v531TimeBtn";
    b.type = "button";
    b.textContent = "报告时间/表格核对";
    b.style.cssText = "border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:10px;padding:10px 12px;font-weight:800;font-size:13px";
    b.onclick = openTimeModal;
    anchor.parentNode.insertBefore(b, anchor);
  }
  function openTimeModal() {
    var API = window.__v529UnifiedOcr, state = window.__v529UnifiedOcrState;
    if (!API || !state) { alert("统一 OCR 批次尚未就绪"); return; }
    var report = evaluateReportTimes(state.items);
    var table = mergeCrossPageRows((state.fileResults || []).map(function (f, i) {
      return { pageNumber: f.pageNumber || (i + 1), sourceBatch: state.id, fileName: f.fileName, headers: f.headers || [], rows: f.rows || [] };
    }));
    var m = modal(
      "<b>报告时间与跨页表格核对</b><div style='font-size:12px;color:#64748b;margin:6px 0 10px'>缺失/可疑时间不会被当成已确认；跨页表格仅在表头和列名可确定时合并，不确定列进入待确认。</div>" +
      "<div style='font-size:13px;font-weight:800;margin-bottom:6px'>时间待确认（" + report.length + "）</div>" +
      (report.length ? report.map(function (r) { return "<div style='font-size:12px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:7px;margin-bottom:6px'>" + escapeHtml(r.fileName) + "：" + escapeHtml(r.reason || "时间缺失") + "；当前值：" + escapeHtml(r.time || "无") + "</div>"; }).join("") : "<div style='font-size:12px;color:#16a34a'>未发现缺失/可疑报告时间。</div>") +
      "<div style='font-size:13px;font-weight:800;margin:12px 0 6px'>跨页表格（" + table.rows.length + " 行，不确定列 " + table.uncertain.length + "）</div>" +
      "<pre style='max-height:180px;overflow:auto;background:#f8fafc;padding:8px;border-radius:8px;font-size:11px'>" + escapeHtml(JSON.stringify(table.rows.slice(0, 20), null, 2)) + "</pre>" +
      "<div style='display:flex;gap:8px;margin-top:10px'><button id='v531TimeConfirm' class='btn green' style='flex:1'>确认并保留待核对标记</button><button id='v531TimeClose' class='btn outline'>关闭</button></div>"
    );
    m.querySelector("#v531TimeClose").onclick = function () { m.remove(); };
    m.querySelector("#v531TimeConfirm").onclick = function () {
      window.__v531TimeGateConfirmedAt = nowIso();
      window.__v531TimeGateReport = report;
      window.__v531TimeGateTable = table;
      m.remove(); toast("已记录时间/表格核对状态；缺失项仍保留为待确认，不猜列、不覆盖手填。");
    };
  }
  function installTimeApplyGate() {
    if (typeof document === "undefined" || document.__v531TimeGate) return;
    document.__v531TimeGate = true;
    document.addEventListener("click", function (ev) {
      var btn = ev.target.closest && ev.target.closest("#v529OcrApply");
      if (!btn || window.__v531AllowOcrApply || window.__v531TimeGateConfirmedAt) return;
      var state = window.__v529UnifiedOcrState;
      if (!state) return;
      var pending = evaluateReportTimes(state.items).filter(function (x) { return x.needsConfirmation; });
      if (!pending.length) return;
      ev.preventDefault(); ev.stopPropagation();
      openTimeModal();
    }, true);
  }

  var API = {
    version: "v531-data-safe-archive-20270101",
    EXCEPTION_REASONS: EXCEPTION_REASONS,
    formalDischargeGate: formalDischargeGate,
    missingDischargeFields: missingDischargeFields,
    applyDischargeException: applyDischargeException,
    markArchiveSuccess: markArchiveSuccess,
    rollbackArchiveMark: rollbackArchiveMark,
    evaluateReportTimes: evaluateReportTimes,
    detectReportTime: detectReportTime,
    mergeCrossPageRows: mergeCrossPageRows,
    classifyStorageKey: classifyStorageKey,
    mergeValue: mergeValue,
    mergeEntityArray: mergeEntityArray,
    stableHash: stableHash,
    canonical: canonical,
    exportData: exportData,
    importData: importData,
    migrateLocalStorageToIDB: migrateLocalStorageToIDB,
    detectCorruptLocalStorage: detectCorruptLocalStorage,
    importCenterJsonl: importCenterJsonl,
    normalizeCenterRecord: normalizeCenterRecord,
    centerStatus: centerStatus,
    clearCenterLibrary: clearCenterLibrary,
    idbGetAll: idbGetAll,
    openDataModal: openDataModal,
    openTimeModal: openTimeModal
  };
  window.__v531DataSafe = API;
  if (typeof globalThis !== "undefined") globalThis.__v531DataSafe = API;

  window.__medImportMigrationText = function (text) {
    var api = window.__v531DataSafe;
    if (!api || typeof api.importData !== "function") {
      alert("数据模块尚未就绪，无法导入迁移包。");
      return;
    }
    var payload;
    try { payload = JSON.parse(text); }
    catch (e) { alert("迁移包无法解析，请确认选择的是本应用导出的 JSON 文件。"); return; }
    if (!payload || payload.schemaVersion !== 1 || !payload.partitions) {
      alert("文件格式不兼容。请选择由当前版本“一键生成完整迁移包”导出的文件。");
      return;
    }
    if (!confirm("将用迁移包覆盖当前本机数据。导入成功后应用会刷新；建议确认这是需要恢复的最新迁移包。是否继续？")) return;
    api.importData(payload, { mode: "replace", source: "migration_file" }).then(function (res) {
      try {
        localStorage.setItem("__v541_migration_imported_at", new Date().toISOString());
        localStorage.setItem("__v541_migration_prompted_v1", "1");
      } catch (e) {}
      var m = res && res.merged || {};
      alert("导入完成：本地键 " + (m.keys || 0) + " 个、更新 " + (m.updated || 0) + " 个、会话键 " + (m.sessionImported || 0) + " 个。应用将重新加载。");
      setTimeout(function () { location.reload(); }, 300);
    }).catch(function (err) {
      alert("导入失败：" + ((err && err.message) || err) + "\n\n当前数据未被声明为已完成恢复；请保留原迁移包并联系支持。");
    });
  };

  window.pickMigrationFileWeb = function () {
    var input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json,text/plain";
    input.style.display = "none";
    input.onchange = function () {
      var file = input.files && input.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        if (typeof window.__medImportMigrationText === "function") {
          window.__medImportMigrationText(String(reader.result || ""));
        }
      };
      reader.readAsText(file, "utf-8");
    };
    document.body.appendChild(input);
    input.click();
    setTimeout(function () { input.remove(); }, 30000);
  };

  function maybePromptMigrationImport() {
    try {
      var bridge = window.MedMigrationBridge;
      if (!bridge || typeof bridge.listFiles !== "function" || localStorage.getItem("__v541_migration_prompted_v1")) return;
      var files = JSON.parse(bridge.listFiles() || "[]");
      if (!files.length) return;
      localStorage.setItem("__v541_migration_prompted_v1", "1");
      var ok = confirm("检测到下载目录中有 " + files.length + " 个迁移包。\n\n是否立即导入最新文件「" + (files[0].name || "") + "」？\n导入会覆盖当前本机数据；如暂不导入，可稍后在数据/迁移页手动选择文件。");
      if (ok) {
        if (typeof bridge.importLatest === "function") bridge.importLatest();
      }
    } catch (e) {}
  }
  setTimeout(maybePromptMigrationImport, 1800);

  if (typeof document !== "undefined") {
    installLocalStorageDualWrite();
    installManualSaveGate();
    installArchiveWriteback();
    installTimeApplyGate();
    function boot() {
      injectDataFab(); injectTimeButton();
      migrateLocalStorageToIDB();
      var bad = detectCorruptLocalStorage();
      if (bad.length) console.warn("[v531] corrupt localStorage keys", bad.map(function (x) { return x.key; }));
    }
    function defer(fn, ms) { if (typeof setTimeout === "function") return setTimeout(fn, ms); try { fn(); } catch (e) {} return 0; }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { defer(boot, 400); });
    else defer(boot, 400);
    if (typeof setInterval === "function") setInterval(function () { injectDataFab(); injectTimeButton(); installArchiveWriteback(); }, 1500);
  }
})();


;

/* v532 P0：出院带药 QC 从按钮捕获层下沉到真实归档函数。
   - saveCurrentDoc(doAlert,{saveMode:'draft'}) 草稿旁路；
   - AI 采用/覆盖保存调用同一 evaluate/requestExceptions/recordArchiveAudit；
   - 合法医生例外写入药品审计和患者归档审计；无不良反应依据不得写“无不良反应”。 */
(function () {
  "use strict";
  var VERSION = "v532-deep-archive-gate-20270101";
  function trim(s) { return String(s == null ? "" : s).replace(/^\s+|\s+$/g, ""); }
  function nowIso() { return new Date().toISOString(); }
  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function evaluate(p, opts) {
    opts = opts || {};
    if (opts.saveMode === "draft" || opts.isDraft) {
      return { blocked: false, errors: [], warnings: [], audited: [], meds: [], reason: "draft_allowed", p: p };
    }
    if (!window.__v531DataSafe || typeof window.__v531DataSafe.formalDischargeGate !== "function") {
      return { blocked: true, errors: [{ field: "gate", title: "出院药校验器未就绪", detail: "v531 数据安全闸门缺失，已阻止正式归档。" }], warnings: [], audited: [], meds: [], p: p };
    }
    var gate = window.__v531DataSafe.formalDischargeGate(p, {
      docType: opts.docType || "",
      text: opts.text || "",
      isDraft: false,
      includeAllDischargeMeds: true,
      validateMeds: opts.validateMeds || (window.__v528Discharge && window.__v528Discharge.validateMeds)
    });
    gate.p = p;
    gate.source = opts.source || "unknown";
    gate.saveMode = opts.saveMode || "archive";
    return gate;
  }
  function currentPatient(p) {
    if (p) return p;
    try {
      var w = window.__wardInner;
      var ui = w && w.getUi ? w.getUi() : {};
      return w && w.getPatient ? w.getPatient(ui.patientId) : null;
    } catch (e) { return null; }
  }
  function requestExceptions(gate, resume) {
    if (!gate || !gate.blocked) { if (typeof resume === "function") resume(); return; }
    if (typeof document === "undefined" || !document.body) {
      // 无 UI 环境（测试/异常）不得静默放行；调用方应在测试中显式应用例外后 resume。
      return false;
    }
    var reasons = (window.__v531DataSafe && window.__v531DataSafe.EXCEPTION_REASONS) || {};
    var rows = (gate.errors || []).map(function (e) {
      var allowed = reasons[e.field] || ["医生已评估并告知"];
      return '<div style="border:1px solid #fecaca;background:#fef2f2;border-radius:10px;padding:9px;margin-bottom:8px">' +
        '<b style="font-size:13px;color:#991b1b">' + escapeHtml(e.title || "出院带药信息缺失") + "</b>" +
        '<div style="font-size:12px;color:#64748b;margin:4px 0">' + escapeHtml(e.detail || "") + "</div>" +
        '<select data-med="' + escapeHtml(e.medId || "") + '" data-field="' + escapeHtml(e.field || "") + '" style="width:100%;padding:8px;border-radius:8px;border:1px solid #cbd5e1;margin:6px 0">' +
        allowed.map(function (r) { return "<option>" + escapeHtml(r) + "</option>"; }).join("") +
        '</select><input data-note placeholder="补充说明（可选）" style="width:100%;padding:8px;border-radius:8px;border:1px solid #cbd5e1;box-sizing:border-box"></div>';
    }).join("");
    var mask = document.createElement("div");
    mask.id = "v532DischargeExceptionMask";
    mask.style.cssText = "position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:300000;display:flex;align-items:center;justify-content:center;padding:16px";
    var panel = document.createElement("div");
    panel.style.cssText = "background:#fff;border-radius:14px;max-width:560px;width:100%;max-height:86vh;overflow:auto;padding:16px;box-shadow:0 20px 60px rgba(0,0,0,.25)";
    panel.innerHTML = "<b style='font-size:15px;color:#991b1b'>出院带药正式保存校验</b>" +
      "<div style='font-size:12px;color:#64748b;margin:7px 0 10px;line-height:1.6'>草稿不会拦截。正式保存/归档前需补全剂量、途径、频次、疗程、不良反应；无法从说明书或医嘱确认时，只能选择真实医生例外原因。不得填写“无不良反应”。</div>" +
      rows +
      "<div style='display:flex;gap:8px;margin-top:12px'><button id='v532ExContinue' class='btn green' style='flex:1'>记录例外并继续归档</button><button id='v532ExCancel' class='btn outline'>取消</button></div>";
    mask.appendChild(panel);
    document.body.appendChild(mask);
    function close() { if (mask.parentNode) mask.parentNode.removeChild(mask); }
    panel.querySelector("#v532ExCancel").onclick = function () { close(); };
    mask.addEventListener("click", function (ev) { if (ev.target === mask) close(); });
    panel.querySelector("#v532ExContinue").onclick = function () {
      try {
        var p = currentPatient(gate.p);
        if (!p || !window.__v531DataSafe || typeof window.__v531DataSafe.applyDischargeException !== "function") {
          throw new Error("当前患者或例外审计接口不可用");
        }
        var nodes = panel.querySelectorAll("select[data-med][data-field]");
        if (!nodes.length) throw new Error("没有可确认的例外字段");
        for (var i = 0; i < nodes.length; i++) {
          var sel = nodes[i];
          var note = panel.querySelector('input[data-note]');
          window.__v531DataSafe.applyDischargeException(
            p, sel.dataset.med, sel.dataset.field, sel.value, note ? note.value : "", "v532_deep_archive_gate"
          );
        }
        try {
          var w = window.__wardInner;
          if (w && w.updatePatient) w.updatePatient(p);
        } catch (eUp) {}
        close();
        if (typeof resume === "function") resume();
      } catch (e) {
        window.alert("例外记录失败：" + (e && e.message ? e.message : e));
      }
    };
  }
  function recordArchiveAudit(p, doc, gate, meta) {
    if (!p || !doc || !doc.id) return null;
    gate = gate || {};
    meta = meta || {};
    var meds = Array.isArray(gate.meds) ? gate.meds : [];
    var audited = Array.isArray(gate.audited) ? gate.audited : [];
    if (!meds.length && !audited.length) return null;
    var audit = {
      id: "v532dcex_" + Date.now().toString(36) + Math.floor(Math.random() * 1e5).toString(36),
      schemaVersion: 1,
      at: nowIso(),
      archiveDocId: doc.id,
      docType: doc.docType || meta.docType || "",
      source: meta.source || gate.source || "unknown",
      fingerprint: meta.fingerprint || "",
      recordTime: meta.recordTime || "",
      contentHash: meta.contentHash || "",
      blockedAtSave: false,
      medCount: meds.length,
      exceptionCount: audited.length,
      exceptions: audited.map(function (a) {
        return { medId: a.medId, drugName: a.drugName, field: a.field, reason: a.reason, note: a.note || "", confirmedAt: a.confirmedAt };
      })
    };
    p.v532DischargeArchiveAudit = Array.isArray(p.v532DischargeArchiveAudit) ? p.v532DischargeArchiveAudit : [];
    p.v532DischargeArchiveAudit.push(audit);
    meds.forEach(function (m) {
      if (!m) return;
      m.v532ArchiveAudit = m.v532ArchiveAudit || [];
      m.v532ArchiveAudit.push({
        archiveDocId: doc.id, at: audit.at, source: audit.source,
        fingerprint: audit.fingerprint,
        exceptions: (m.v531Exceptions && Object.keys(m.v531Exceptions).map(function (f) {
          var e = m.v531Exceptions[f];
          return { field: f, reason: e.reason, note: e.note || "", confirmedAt: e.confirmedAt };
        })) || []
      });
    });
    return audit;
  }
  function failureAudit(p, meta) {
    var rec = { at: nowIso(), ok: false, source: (meta && meta.source) || "unknown", docId: (meta && meta.docId) || "", reason: (meta && meta.reason) || "archive_failed" };
    if (p) {
      p.v532DischargeSaveFailures = Array.isArray(p.v532DischargeSaveFailures) ? p.v532DischargeSaveFailures : [];
      p.v532DischargeSaveFailures.push(rec);
    }
    return rec;
  }
  window.__v532DischargeGate = {
    version: VERSION,
    evaluate: evaluate,
    requestExceptions: requestExceptions,
    recordArchiveAudit: recordArchiveAudit,
    failureAudit: failureAudit
  };
  if (typeof globalThis !== "undefined") globalThis.__v532DischargeGate = window.__v532DischargeGate;
})();

;

/* v532 教材版本迁移：第8版活动库下线；第10版未校验前 fail-closed。
   只处理可确认的教材来源记录/缓存，不删除患者病历、草稿、医嘱、药品、DRG/医保数据。 */
(function () {
  "use strict";
  var VERSION = "v532-textbook-v10-migration-20270101";
  var MIGRATION_SCHEMA_VERSION = 1;
  var MIGRATION_RECORD_KEY = "__v532_textbook_v8_migration_record__";
  var LS_KEY = "__v532_textbook_v8_migration__";
  var BACKUP_KEY = "__v532_textbook_v8_backup__";
  var V10_KEY = "__v532_textbook_v10_sources__";
  var EDITION_RE = /(?:source_edition|textbook_version|edition|version)\s*["']?\s*[:=]\s*["']?8(?:\.0)?\b/i;
  var NAME_RE = /(内科学\s*[（(]?\s*第?\s*8\s*版|第八版|内科学第8版|《内科学》第8版)/i;
  var TEXTBOOK_KEY_RE = /(textbook|neike|im8|内科.*(8|八).*版|教材.*(8|八).*版)/i;
  var PATIENT_KEY_RE = /(patient|病历|草稿|draft|医嘱|med|drug|出院|discharge|ocr|报告|exam|lab|drg|医保|insurance)/i;

  function nowIso() { return new Date().toISOString(); }
  function stableHash(value) {
    var s = JSON.stringify(value == null ? null : value);
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ("00000000" + h.toString(16)).slice(-8);
  }
  function isObject(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
  function isPatientRecord(rec) {
    if (!isObject(rec)) return false;
    return !!(rec.patientName || rec.chiefComplaint || rec.presentIllness || rec.historyPresent ||
      (rec.content && (rec.docs || rec.diagnosis || rec.saveTime)) ||
      Array.isArray(rec.docs) || Array.isArray(rec.meds) || rec.discharge || rec.admitDate);
  }
  function textbookMarkers(value) {
    var raw = typeof value === "string" ? value : JSON.stringify(value || {});
    var hasName = NAME_RE.test(raw);
    var hasEdition = EDITION_RE.test(raw);
    var sourceLike = /("source(?:Name|Url|Id)"\s*:|source_edition|textbook_version|教材|内科学)/i.test(raw);
    return { hasName: hasName, hasEdition: hasEdition, sourceLike: sourceLike, textbook: (hasName || hasEdition) && sourceLike };
  }
  function isV8OnlyRecord(rec) {
    if (!isObject(rec)) return false;
    var m = textbookMarkers(rec);
    if (!m.textbook) return false;
    var raw = JSON.stringify(rec);
    var ownSourceMetadata = Object.keys(rec).some(function(k) {
      return /^(source_edition|textbook_version|source_name|sourceName|source_url|sourceUrl|source_type|sourceType|source_label|sourceLabel|src|source|edition)$/i.test(k);
    });
    if (!ownSourceMetadata) return false;
    var patientLike = isPatientRecord(rec);
    // Medical records, drafts, orders and discharge data are never textbook-only
    // deletion targets, even if a historical source marker is present.
    if (patientLike) return false;
    var otherSource = false;
    ["guideline","指南","drug","药品","openfda","医保","insurance","drg","icd","manual","医生手填","physician","patient","患者","v10","第10版","10版"].forEach(function(k) {
      if (JSON.stringify(rec).toLowerCase().indexOf(k.toLowerCase()) >= 0) otherSource = true;
    });
    // Shared records may still mention v8 in historical evidence. Require an explicit
    // non-textbook source/version field before treating as shared; otherwise v8-only.
    var explicitOther = rec.sourceType && !/textbook|im8|neike/i.test(String(rec.sourceType));
    return !(otherSource && (explicitOther || rec.sourceUrl || rec.guidelineId || rec.drugName || rec.drgCode || rec.manual === true || rec.verifiedByDoctor === true));
  }
  function cleanSourceText(s) {
    return String(s)
      .replace(/(?:内科学\s*[（(]?\s*第?\s*8\s*版|第八版|《内科学》第8版)/g, "")
      .replace(/^[\s;；,，、|]+|[\s;；,，、|]+$/g, "")
      .replace(/[;；,，、]{2,}/g, "；");
  }
  function sanitizeShared(value, stats) {
    if (isV8OnlyRecord(value)) { stats.deleted++; return undefined; }
    if (Array.isArray(value)) {
      var out = [];
      value.forEach(function(x) {
        if (isPatientRecord(x)) { out.push(x); return; }
        if (isV8OnlyRecord(x)) { stats.deleted++; return; }
        var y = sanitizeShared(x, stats);
        if (y !== undefined) out.push(y);
      });
      return out;
    }
    if (!isObject(value)) return value;
    if (isPatientRecord(value)) return value;
    var copy = {};
    Object.keys(value).forEach(function(k) {
      var v = value[k];
      if (/^(source_edition|textbook_version|edition|version)$/i.test(k) && /^8(\.0)?$/i.test(String(v))) {
        stats.strippedFields++;
        return;
      }
      if (/^(source_name|sourceName|source_label|sourceLabel|source|src|evidenceSource|reference|references)$/i.test(k) && typeof v === "string" && NAME_RE.test(v)) {
        var cleaned = cleanSourceText(v);
        if (cleaned) { copy[k] = cleaned; stats.strippedFields++; }
        else { stats.strippedFields++; }
        return;
      }
      if (isV8OnlyRecord(v)) { stats.deleted++; return; }
      copy[k] = sanitizeShared(v, stats);
    });
    copy.__v532TextbookV8StrippedAt = nowIso();
    return copy;
  }
  function classifyStorageValue(raw) {
    var parsed;
    try { parsed = JSON.parse(raw); } catch (e) { return { action: "leave_non_json" }; }
    var stats = { deleted: 0, strippedFields: 0, shared: 0 };
    if (Array.isArray(parsed)) {
      var before = parsed.length;
      var next = sanitizeShared(parsed, stats);
      if (stats.deleted && (!next || !next.length)) return { action: "delete_key", before: before, after: 0, stats: stats };
      if (stats.deleted || stats.strippedFields) return { action: "mutate", value: next, before: before, after: next.length, stats: stats };
      return { action: "leave" };
    }
    if (isObject(parsed)) {
      var m = textbookMarkers(parsed);
      if (!m.textbook) return { action: "leave" };
      // A keyed cache object may contain patient records. Only mutate when its own metadata
      // or all recognizable child records are textbook-specific.
      var keys = Object.keys(parsed);
      var onlyTextbook = keys.length > 0 && keys.every(function(k) {
        var child = parsed[k];
        var cm = textbookMarkers(child);
        return cm.textbook || TEXTBOOK_KEY_RE.test(k);
      });
      if (!onlyTextbook && !m.hasEdition) return { action: "leave_shared_or_uncertain" };
      var nextObj = sanitizeShared(parsed, stats);
      if (stats.deleted && (!nextObj || !Object.keys(nextObj).length)) return { action: "delete_key", stats: stats };
      if (stats.deleted || stats.strippedFields) return { action: "mutate", value: nextObj, stats: stats };
      if (m.hasName && !m.hasEdition) return { action: "mark_uncertain", value: parsed };
    }
    return { action: "leave" };
  }
  function backupPayload(kind, items) {
    return { backedUpAt: nowIso(), version: VERSION, kind: kind, count: items.length, items: items };
  }
  function migrateLocalStorage() {
    if (typeof localStorage === "undefined") return Promise.resolve({ skipped: "no_localStorage", backups: [], deletedKeys: [], mutatedKeys: [] });
    var backups = [], deletedKeys = [], mutatedKeys = [], errors = [];
    var keys = [];
    for (var i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
    keys.forEach(function(key) {
      try {
        var raw = localStorage.getItem(key);
        if (raw == null) return;
        if (PATIENT_KEY_RE.test(key) && !TEXTBOOK_KEY_RE.test(key)) {
          // Patient/draft/order/discharge caches are not textbook-library stores.
          // v533: skip entirely so a historical source label cannot cause deletion.
          return;
        }
        var decision = classifyStorageValue(raw);
        if (decision.action === "delete_key") {
          backups.push({ key: key, raw: raw }); deletedKeys.push(key); localStorage.removeItem(key);
        } else if (decision.action === "mutate") {
          backups.push({ key: key, raw: raw });
          localStorage.setItem(key, JSON.stringify(decision.value));
          mutatedKeys.push({ key: key, stats: decision.stats });
        }
      } catch (e) { errors.push({ key: key, error: String(e && e.message || e) }); }
    });
    if (backups.length) {
      var existing = {};
      try { existing = JSON.parse(localStorage.getItem(BACKUP_KEY) || "{}"); } catch (e) {}
      existing.localStorage = (existing.localStorage || []).concat(backups);
      localStorage.setItem(BACKUP_KEY, JSON.stringify(existing));
    }
    return Promise.resolve({ backedUp: backups.length, deletedKeys: deletedKeys, mutatedKeys: mutatedKeys, errors: errors });
  }
  function openDB(name) {
    return new Promise(function(resolve, reject) {
      var req;
      try { req = indexedDB.open(name); } catch (e) { reject(e); return; }
      req.onsuccess = function() { resolve(req.result); };
      req.onerror = function() { reject(req.error); };
      req.onupgradeneeded = function() { var db = req.result; if (!db.objectStoreNames.contains("center")) db.createObjectStore("center", { keyPath: "id" }); };
    });
  }
  function idbAll(db, store) {
    return new Promise(function(resolve, reject) {
      var tx = db.transaction(store, "readonly"), req = tx.objectStore(store).getAll();
      req.onsuccess = function() { resolve(req.result || []); };
      req.onerror = function() { reject(req.error); };
    });
  }
  function idbPut(db, store, value) {
    return new Promise(function(resolve, reject) {
      var tx = db.transaction(store, "readwrite"), req = tx.objectStore(store).put(value);
      req.onsuccess = function() { resolve(req.result); }; req.onerror = function() { reject(req.error); };
    });
  }
  function idbDelete(db, store, key) {
    return new Promise(function(resolve, reject) {
      var tx = db.transaction(store, "readwrite"), req = tx.objectStore(store).delete(key);
      req.onsuccess = function() { resolve(true); }; req.onerror = function() { reject(req.error); };
    });
  }
  function migrateIndexedDB() {
    if (typeof indexedDB === "undefined" || !indexedDB.databases) return Promise.resolve({ skipped: "no_indexedDB_databases_api" });
    return indexedDB.databases().then(function(dbs) {
      var result = { databases: [], backups: [], deleted: [], updated: [], errors: [] };
      return dbs.reduce(function(chain, info) {
        return chain.then(function() {
          return openDB(info.name).then(function(db) {
            var stores = Array.prototype.slice.call(db.objectStoreNames);
            return stores.reduce(function(c2, store) {
              return c2.then(function() {
                return idbAll(db, store).then(function(rows) {
                  var backup = [], deletes = [], updates = [];
                  rows.forEach(function(rec) {
                    var marker = textbookMarkers(rec);
                    if (!marker.textbook) return;
                    if (isV8OnlyRecord(rec)) { backup.push(rec); deletes.push(rec.id || rec.key); }
                    else {
                      var stats = { deleted: 0, strippedFields: 0 };
                      var next = sanitizeShared(rec, stats);
                      if (stats.strippedFields || stats.deleted) { backup.push(rec); updates.push(next); }
                    }
                  });
                  return Promise.all(deletes.map(function(id) { return idbDelete(db, store, id); })).then(function() {
                    return Promise.all(updates.map(function(rec) { return idbPut(db, store, rec); }));
                  }).then(function() {
                    if (backup.length) result.backups.push({ database: info.name, store: store, count: backup.length, records: backup });
                    result.deleted.push({ database: info.name, store: store, count: deletes.length, ids: deletes });
                    result.updated.push({ database: info.name, store: store, count: updates.length });
                  });
                });
              });
            }, Promise.resolve());
          }).catch(function(e) { result.errors.push({ database: info.name, error: String(e && e.message || e) }); });
        });
      }, Promise.resolve()).then(function() {
        try {
          var backupDB = "medrecord_v531_data_safe";
          return openDB(backupDB).then(function(db) {
            if (!db.objectStoreNames.contains("kv")) return;
            var tx = db.transaction("kv", "readwrite");
            tx.objectStore("kv").put({ key: BACKUP_KEY, value: { at: nowIso(), items: result.backups }, updatedAt: nowIso() });
            tx.objectStore("kv").put({ key: LS_KEY, value: { at: nowIso(), result: result }, updatedAt: nowIso() });
            return result;
          }).catch(function() { return result; });
        } catch (e) { return result; }
      });
    });
  }
  function restoreBackup(backupPayload) {
    var payload = backupPayload || {};
    var ls = payload.localStorage || {};
    var idbGroups = payload.indexedDB || [];
    var restoredLS = 0, restoredIDB = 0;
    try {
      var lsItems = Array.isArray(ls) ? ls : Object.keys(ls).map(function(key) { return { key: key, raw: ls[key] }; });
      lsItems.forEach(function(item) {
        var key = item && (item.key || item[0]);
        var raw = item && (item.raw != null ? item.raw : item[1]);
        if (!key || key === BACKUP_KEY || key === LS_KEY || key === MIGRATION_RECORD_KEY) return;
        if (typeof raw !== "string") raw = JSON.stringify(raw);
        localStorage.setItem(key, raw); restoredLS++;
      });
    } catch (e) {}
    return idbGroups.reduce(function(chain, group) {
      return chain.then(function() {
        if (!group || !group.database || !group.store || !Array.isArray(group.records)) return;
        return openDB(group.database).then(function(db) {
          if (!db.objectStoreNames.contains(group.store)) return;
          return group.records.reduce(function(c, rec) {
            return c.then(function() { return idbPut(db, group.store, rec); });
          }, Promise.resolve()).then(function() { restoredIDB += group.records.length; });
        }).catch(function() {});
      });
    }, Promise.resolve()).then(function() {
      return { restoredLocalStorageKeys: restoredLS, restoredIndexedDBRecords: restoredIDB };
    });
  }
  function collectBackupForRestore(result) {
    var lsBackup = {};
    try { lsBackup = JSON.parse(localStorage.getItem(BACKUP_KEY) || "{}"); } catch (e) {}
    var idbGroups = [];
    ((result && result.indexedDB && result.indexedDB.backups) || []).forEach(function(g) {
      idbGroups.push({ database:g.database, store:g.store, records:g.records || [] });
    });
    return { localStorage: lsBackup.localStorage || {}, indexedDB: idbGroups };
  }
  function migrate(options) {
    options = options || {};
    var existing = window.__v532TextbookMigration;
    if (existing && existing.done && !options.force && existing.result && existing.result.status === "success") {
      return Promise.resolve(existing.result);
    }
    return migrateLocalStorage().then(function(ls) {
      return migrateIndexedDB().catch(function(e) { return { error: String(e && e.message || e) }; }).then(function(idb) {
        var result = { version: VERSION, finishedAt: nowIso(), localStorage: ls, indexedDB: idb,
          policy: "v8 textbook-only records deleted after backup; shared records retain non-v8 sources and strip v8 markers; uncertain records are not deleted." };
        result.schemaVersion = MIGRATION_SCHEMA_VERSION;
        result.status = (idb && idb.errors && idb.errors.length) || (ls.errors && ls.errors.length) ? "partial_failed" : "success";
        result.backupRefs = { localStorageBackupKey: BACKUP_KEY, indexedDBBackupStore: "kv", indexedDBBackupKey: BACKUP_KEY };
        try {
          localStorage.setItem(LS_KEY, JSON.stringify(result));
          localStorage.setItem(MIGRATION_RECORD_KEY, JSON.stringify({
            schemaVersion: MIGRATION_SCHEMA_VERSION, migrationVersion: VERSION,
            status: result.status, appliedAt: result.finishedAt, result: result
          }));
        } catch (e) {}
        try {
          openDB("medrecord_v531_data_safe").then(function(db) {
            if (!db.objectStoreNames.contains("kv")) return;
            var tx = db.transaction("kv", "readwrite");
            tx.objectStore("kv").put({ key: MIGRATION_RECORD_KEY, value: { schemaVersion: MIGRATION_SCHEMA_VERSION, migrationVersion: VERSION, status: result.status, appliedAt: result.finishedAt, result: result }, updatedAt: nowIso() });
          }).catch(function() {});
        } catch (e) {}
        window.__v532TextbookMigration = { done: true, result: result, migrate: migrate, restoreBackup: restoreBackup, collectBackupForRestore: collectBackupForRestore, classifyStorageValue: classifyStorageValue, isV8OnlyRecord: isV8OnlyRecord, sanitizeShared: sanitizeShared };
        return result;
      });
    });
  }
  function v10Status() {
    var sources = [];
    try { sources = JSON.parse(localStorage.getItem(V10_KEY) || "[]"); } catch (e) {}
    return { defaultEdition: 10, ready: Array.isArray(sources) && sources.some(function(s) { return s && s.itemCount > 0 && s.importedAt; }), sources: sources,
      promptConstraint: "暂无已校验《内科学（第10版）》教材条目；不得声称依据第10版原文、页码、阈值或指南结论。可使用已导入的其他权威源、医生确认或明确标注的旧证据（若仍保留）。" };
  }
  function downloadBackup() {
    var payload = { exportedAt: nowIso(), version: VERSION, localStorage: {}, indexedDB: [] };
    try { payload.localStorage = JSON.parse(localStorage.getItem(BACKUP_KEY) || "{}"); } catch (e) {}
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "v532-textbook-v8-backup-" + Date.now() + ".json";
    document.body.appendChild(a); a.click(); a.remove();
  }
  async function extractZipTextFiles(file) {
    const buf = await file.arrayBuffer();
    const dv = new DataView(buf), u8 = new Uint8Array(buf);
    let eocd = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error("ZIP 缺少 EOCD 记录");
    const count = dv.getUint16(eocd + 10, true), cdOffset = dv.getUint32(eocd + 16, true);
    const dec = new TextDecoder("utf-8");
    const out = [];
    let p = cdOffset;
    for (let n = 0; n < count; n++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true);
      const compSize = dv.getUint32(p + 20, true);
      const nameLen = dv.getUint16(p + 28, true), extraLen = dv.getUint16(p + 30, true), commentLen = dv.getUint16(p + 32, true);
      const localOffset = dv.getUint32(p + 42, true);
      const name = dec.decode(u8.subarray(p + 46, p + 46 + nameLen));
      p += 46 + nameLen + extraLen + commentLen;
      if (!/\.(json|jsonl|ndjson|txt|csv|md)$/i.test(name) || name.endsWith("/")) continue;
      const lhNameLen = dv.getUint16(localOffset + 26, true), lhExtraLen = dv.getUint16(localOffset + 28, true);
      const start = localOffset + 30 + lhNameLen + lhExtraLen;
      const raw = u8.subarray(start, start + compSize);
      let bytes = raw;
      if (method === 8) {
        if (typeof DecompressionStream === "undefined") throw new Error("当前浏览器不支持 ZIP deflate 解压，请先在外部解压后选择 JSON/JSONL");
        const ds = new DecompressionStream("deflate-raw");
        const stream = new Blob([raw]).stream().pipeThrough(ds);
        bytes = new Uint8Array(await new Response(stream).arrayBuffer());
      } else if (method !== 0) continue;
      out.push({ name: name, text: dec.decode(bytes) });
    }
    return out;
  }

  window.__v532TextbookGuard = {
    version: VERSION, defaultEdition: 10, v10Status: v10Status, migrate: migrate, downloadBackup: downloadBackup,
    extractZipTextFiles: extractZipTextFiles,
    restoreBackup: restoreBackup,
    collectBackupForRestore: collectBackupForRestore,
    schemaVersion: MIGRATION_SCHEMA_VERSION,
    classifyStorageValue: classifyStorageValue, isV8OnlyRecord: isV8OnlyRecord, sanitizeShared: sanitizeShared
  };
  if (typeof document !== "undefined") {
    function boot() { migrate().catch(function(e) { console.warn("[v532 textbook migration]", e); }); }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function() { setTimeout(boot, 800); });
    else setTimeout(boot, 800);
  }
})();


;

/* v533 诊断学教材库删除迁移：仅清理教材专属缓存/记录；患者病历、草稿、医嘱、DRG/ICD、医保与手填数据不删除。 */
(function () {
  "use strict";
  var SCHEMA_VERSION = 2;
  var VERSION = "v533-diagnostic-textbook-removal-20270101";
  var RECORD_KEY = "__v533_diagnostic_textbook_removal_record__";
  var BACKUP_KEY = "__v533_diagnostic_textbook_backup__";
  var KEY_RE = /(diag|d10|diagnostic|诊断学|体征库|symptom.*lib|disease.*lib)/i;
  var TEXT_RE = /(诊断学|万学红|卢雪峰|978-7-117-36363-1|DIAG10_NHC|diagnostics-textbook)/i;
  var PATIENT_RE = /(patient|病历|草稿|draft|医嘱|med|drug|出院|discharge|ocr|报告|exam|lab|drg|icd|医保|insurance)/i;
  function now(){return new Date().toISOString();}
  function isObj(v){return !!v && typeof v==="object" && !Array.isArray(v);}
  function isPatient(x){if(!isObj(x))return false;return !!(x.patientName||x.chiefComplaint||x.presentIllness||Array.isArray(x.docs)||Array.isArray(x.meds)||x.discharge||x.admitDate||x.content);}
  function marker(v){var s=typeof v==="string"?v:JSON.stringify(v||{});return TEXT_RE.test(s);}
  function cleanRecord(rec,stats){
    if(isPatient(rec))return rec;
    if(Array.isArray(rec)){var a=[];rec.forEach(function(x){if(isPatient(x)){a.push(x);return;}var y=cleanRecord(x,stats);if(y!==undefined)a.push(y);});return a;}
    if(!isObj(rec))return rec;
    var out={};Object.keys(rec).forEach(function(k){
      var v=rec[k];
      if(/^(source_edition|textbook_version|edition|version|source_name|sourceName|source_label|sourceLabel|source|src|reference|references)$/i.test(k)&&typeof v==="string"&&TEXT_RE.test(v)){stats.fields++;return;}
      if(isPatient(v)){out[k]=v;return;}
      if(isObj(v)||Array.isArray(v)){var cv=cleanRecord(v,stats);if(cv!==undefined)out[k]=cv;}
      else out[k]=v;
    });
    return out;
  }
  function backupLS(){
    var backup=[],deleted=[],mutated=[];
    for(var i=0;i<localStorage.length;i++){
      var key=localStorage.key(i),raw=localStorage.getItem(key);
      if(key===RECORD_KEY||key===BACKUP_KEY)continue;
      if(raw==null||PATIENT_RE.test(key)&&!KEY_RE.test(key))continue;
      if(!KEY_RE.test(key)&&!marker(raw))continue;
      var parsed;try{parsed=JSON.parse(raw);}catch(e){parsed=raw;}
      if(isPatient(parsed))continue;
      backup.push({key:key,raw:raw});
      if(KEY_RE.test(key)&&!PATIENT_RE.test(key)&&marker(raw)){localStorage.removeItem(key);deleted.push(key);}
      else if(marker(raw)){var st={fields:0};var next=cleanRecord(parsed,st);if(st.fields){localStorage.setItem(key,JSON.stringify(next));mutated.push({key:key,fields:st.fields});}}
    }
    var old={};try{old=JSON.parse(localStorage.getItem(BACKUP_KEY)||"{}");}catch(e){}
    old.localStorage=(old.localStorage||[]).concat(backup);localStorage.setItem(BACKUP_KEY,JSON.stringify(old));
    return {backedUp:backup.length,deletedKeys:deleted,mutated:mutated};
  }
  function openDB(n){return new Promise(function(res,rej){var r=indexedDB.open(n);r.onsuccess=function(){res(r.result);};r.onerror=function(){rej(r.error);};r.onupgradeneeded=function(){var db=r.result;if(!db.objectStoreNames.contains("center"))db.createObjectStore("center",{keyPath:"id"});if(!db.objectStoreNames.contains("kv"))db.createObjectStore("kv",{keyPath:"key"});};});}
  function all(db,store){return new Promise(function(res,rej){var q=db.transaction(store,"readonly").objectStore(store).getAll();q.onsuccess=function(){res(q.result||[]);};q.onerror=function(){rej(q.error);};});}
  function put(db,store,rec){return new Promise(function(res,rej){var q=db.transaction(store,"readwrite").objectStore(store).put(rec);q.onsuccess=function(){res();};q.onerror=function(){rej(q.error);};});}
  function del(db,store,id){return new Promise(function(res,rej){var q=db.transaction(store,"readwrite").objectStore(store).delete(id);q.onsuccess=function(){res();};q.onerror=function(){rej(q.error);};});}
  function idb(){
    if(typeof indexedDB==="undefined"||!indexedDB.databases)return Promise.resolve({skipped:"no_indexedDB"});
    return indexedDB.databases().then(function(dbs){
      var out={backups:[],deleted:[],updated:[],errors:[]};
      return dbs.reduce(function(c,info){return c.then(function(){return openDB(info.name).then(function(db){
        return Array.prototype.slice.call(db.objectStoreNames).reduce(function(c2,store){return c2.then(function(){return all(db,store).then(function(rows){
          var backup=[],deletes=[],updates=[];
          rows.forEach(function(rec){if(isPatient(rec)||!marker(rec))return;var st={fields:0};var next=cleanRecord(rec,st);
            var textMeta=/^(id|key|source|source_name|sourceName|source_label|sourceLabel|reference|references|ref|edition|version|text|content|body|title|name|diseases|symptoms|normalPE|sysPools|keywords|tags|category|raw|hash)$/i;
            var onlyText=!isObj(rec)||Object.keys(rec).every(function(k){return textMeta.test(k);});
            if(onlyText){backup.push(rec);deletes.push(rec.id||rec.key);}else if(st.fields){backup.push(rec);updates.push(next);}
          });
          return Promise.all(deletes.map(function(id){return del(db,store,id);})).then(function(){return Promise.all(updates.map(function(r){return put(db,store,r);}));}).then(function(){
            if(backup.length)out.backups.push({database:info.name,store:store,records:backup});
            out.deleted.push({database:info.name,store:store,count:deletes.length,ids:deletes});
            out.updated.push({database:info.name,store:store,count:updates.length});
          });
        });}).catch(function(e){out.errors.push({database:info.name,error:String(e&&e.message||e)});});
        },Promise.resolve());
      }).catch(function(e){out.errors.push({database:info.name,error:String(e&&e.message||e)});});});
      },Promise.resolve()).then(function(){return openDB("medrecord_v531_data_safe").then(function(db){if(!db.objectStoreNames.contains("kv"))return;return put(db,"kv",{key:BACKUP_KEY,value:{at:now(),items:out.backups}});}).catch(function(){});}).then(function(){return out;});
    });
  }
  function migrate(force){
    var existing=null;try{existing=JSON.parse(localStorage.getItem(RECORD_KEY)||"null");}catch(e){}
    if(existing&&existing.schemaVersion>=SCHEMA_VERSION&&existing.status==="success"&&!force)return Promise.resolve(existing);
    var ls=backupLS();
    return idb().then(function(idbRes){
      var result={schemaVersion:SCHEMA_VERSION,migrationVersion:VERSION,finishedAt:now(),localStorage:ls,indexedDB:idbRes,status:(idbRes.errors&&idbRes.errors.length)?"partial_failed":"success",policy:"diagnostic textbook-only cache/records removed after backup; patient records, drafts, orders, meds, DRG/ICD and insurance data preserved; shared records stripped only of textbook source markers."};
      localStorage.setItem(RECORD_KEY,JSON.stringify(result));
      try{openDB("medrecord_v531_data_safe").then(function(db){return put(db,"kv",{key:RECORD_KEY,value:result,updatedAt:now()});}).catch(function(){});}catch(e){}
      window.__v533DiagnosticGuard={result:result,migrate:migrate,schemaVersion:SCHEMA_VERSION};
      return result;
    });
  }
  window.__v533DiagnosticGuard={migrate:migrate,schemaVersion:SCHEMA_VERSION,recordKey:RECORD_KEY,backupKey:BACKUP_KEY};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){setTimeout(function(){migrate(false).catch(function(e){console.warn("[v533 diagnostic removal]",e);});},1000);});
  else setTimeout(function(){migrate(false).catch(function(e){console.warn("[v533 diagnostic removal]",e);});},1000);
})();

;

/* v533 DRG/ICD 活动编码库下线：仅清理编码库缓存/专属记录；患者已保存诊断文本、历史编码快照、手填内容不删除。 */
(function () {
  "use strict";
  var SCHEMA_VERSION = 3;
  var VERSION = "v533-drg-icd-removal-20270101";
  var RECORD_KEY = "__v533_drg_icd_removal_record__";
  var BACKUP_KEY = "__v533_drg_icd_backup__";
  var KEY_RE = /(drg|dip|icd|医保编码|诊断编码|disease.*code|code.*disease)/i;
  var CODE_RE = /\b(?:[A-Z]\d{2}(?:\.\d{1,3})?(?:x\d{3})?|DRG[-\s]?\d{3,4}|ADRG[-\s]?\d{3}|MDC[-\s]?[A-Z])\b/i;
  var PATIENT_RE = /(patient|病历|草稿|draft|医嘱|med|drug|出院|discharge|ocr|报告|exam|lab)/i;
  function now(){return new Date().toISOString();}
  function isObj(v){return !!v && typeof v==="object" && !Array.isArray(v);}
  function isPatient(x){if(!isObj(x))return false;return !!(x.patientName||x.chiefComplaint||x.presentIllness||Array.isArray(x.docs)||Array.isArray(x.meds)||x.discharge||x.admitDate||x.content||x.diagnosis||x.mainDiagnosis);}
  function hasCode(v){var s=typeof v==="string"?v:JSON.stringify(v||{});return CODE_RE.test(s) && /(drg|icd|adrg|mdc|医保|编码|code)/i.test(s);}
  function stripCodeFields(rec,stats){
    if(isPatient(rec))return rec;
    if(Array.isArray(rec))return rec.map(function(x){return stripCodeFields(x,stats);});
    if(!isObj(rec))return rec;
    var out={};Object.keys(rec).forEach(function(k){
      var v=rec[k];
      if(/^(drg|drgCode|drg_code|icd|icdCode|icd_code|code|coding|diagnosisCode|mainDiagnosisCode|source_edition|textbook_version)$/i.test(k) && !isPatient(rec)){stats.fields++;return;}
      if(isPatient(v)){out[k]=v;return;}
      if(isObj(v)||Array.isArray(v))out[k]=stripCodeFields(v,stats);else out[k]=v;
    });return out;
  }
  function backupLS(){
    var backup=[],deleted=[],mutated=[];
    for(var i=0;i<localStorage.length;i++){
      var key=localStorage.key(i),raw=localStorage.getItem(key);if(raw==null)continue;
      if(key===RECORD_KEY||key===BACKUP_KEY)continue;
      if(PATIENT_RE.test(key)&&!KEY_RE.test(key))continue;
      var parsed;try{parsed=JSON.parse(raw);}catch(e){parsed=raw;}
      if(isPatient(parsed))continue;
      if(KEY_RE.test(key)&&hasCode(raw)){backup.push({key:key,raw:raw});localStorage.removeItem(key);deleted.push(key);}
      else if(hasCode(raw)){var st={fields:0};var next=stripCodeFields(parsed,st);if(st.fields){backup.push({key:key,raw:raw});localStorage.setItem(key,JSON.stringify(next));mutated.push({key:key,fields:st.fields});}}
    }
    var old={};try{old=JSON.parse(localStorage.getItem(BACKUP_KEY)||"{}");}catch(e){}
    old.localStorage=(old.localStorage||[]).concat(backup);localStorage.setItem(BACKUP_KEY,JSON.stringify(old));
    return {backedUp:backup.length,deletedKeys:deleted,mutated:mutated};
  }
  function openDB(n){return new Promise(function(res,rej){var r=indexedDB.open(n);r.onsuccess=function(){res(r.result);};r.onerror=function(){rej(r.error);};r.onupgradeneeded=function(){var db=r.result;if(!db.objectStoreNames.contains("center"))db.createObjectStore("center",{keyPath:"id"});if(!db.objectStoreNames.contains("kv"))db.createObjectStore("kv",{keyPath:"key"});};});}
  function all(db,s){return new Promise(function(res,rej){var q=db.transaction(s,"readonly").objectStore(s).getAll();q.onsuccess=function(){res(q.result||[]);};q.onerror=function(){rej(q.error);};});}
  function put(db,s,r){return new Promise(function(res,rej){var q=db.transaction(s,"readwrite").objectStore(s).put(r);q.onsuccess=function(){res();};q.onerror=function(){rej(q.error);};});}
  function del(db,s,k){return new Promise(function(res,rej){var q=db.transaction(s,"readwrite").objectStore(s).delete(k);q.onsuccess=function(){res();};q.onerror=function(){rej(q.error);};});}
  async function idb(){
    if(typeof indexedDB==="undefined"||!indexedDB.databases)return {skipped:"no_indexedDB"};
    var out={backups:[],deleted:[],updated:[],errors:[]};
    var dbs=await indexedDB.databases();
    for(var di=0;di<dbs.length;di++){
      var info=dbs[di],db=null;
      try{db=await openDB(info.name);}catch(e){out.errors.push({database:info.name,error:String(e&&e.message||e)});continue;}
      try{
        var stores=Array.prototype.slice.call(db.objectStoreNames);
        for(var si=0;si<stores.length;si++){
          var store=stores[si],rows=[];
          try{rows=await all(db,store);}catch(e){out.errors.push({database:info.name,store:store,error:String(e&&e.message||e)});continue;}
          var b=[],ds=[],us=[];
          rows.forEach(function(r){
            if(isPatient(r)||!hasCode(r))return;
            var st={fields:0};
            var n=stripCodeFields(r,st);
            var codeMeta=/^(id|key|name|title|drg|drgCode|drg_code|icd|icdCode|icd_code|adrg|mdc|code|coding|source|source_file|source_sheet|source_row|source_url|source_version|edition|version|category|type|level|sort|raw|hash|updatedAt|createdAt)$/i;
            var onlyCodeMeta=!isObj(r)||Object.keys(r).every(function(k){return codeMeta.test(k);});
            if(onlyCodeMeta){b.push(r);ds.push(r.id||r.key);}
            else if(st.fields){b.push(r);us.push(n);}
          });
          try{
            for(var k=0;k<ds.length;k++)await del(db,store,ds[k]);
            for(var u=0;u<us.length;u++)await put(db,store,us[u]);
            if(b.length)out.backups.push({database:info.name,store:store,records:b});
            out.deleted.push({database:info.name,store:store,count:ds.length,ids:ds});
            out.updated.push({database:info.name,store:store,count:us.length});
          }catch(e){out.errors.push({database:info.name,store:store,error:String(e&&e.message||e)});}
        }
      }finally{try{db.close();}catch(e){}}
    }
    try{
      var kvdb=await openDB("medrecord_v531_data_safe");
      if(kvdb.objectStoreNames.contains("kv"))await put(kvdb,"kv",{key:BACKUP_KEY,value:{at:now(),items:out.backups}});
      try{kvdb.close();}catch(e){}
    }catch(e){out.errors.push({database:"medrecord_v531_data_safe",error:String(e&&e.message||e)});}
    return out;
  }
  function migrate(force){var ex=null;try{ex=JSON.parse(localStorage.getItem(RECORD_KEY)||"null");}catch(e){}if(ex&&ex.schemaVersion>=SCHEMA_VERSION&&ex.status==="success"&&!force)return Promise.resolve(ex);
    var ls=backupLS();return idb().then(function(idbRes){var result={schemaVersion:SCHEMA_VERSION,migrationVersion:VERSION,finishedAt:now(),localStorage:ls,indexedDB:idbRes,status:(idbRes.errors&&idbRes.errors.length)?"partial_failed":"success",policy:"DRG/ICD active code library and caches removed after backup; patient diagnosis text, historical code snapshots, doctor input and non-code data retained; no fallback to old cache/model memory."};localStorage.setItem(RECORD_KEY,JSON.stringify(result));try{openDB("medrecord_v531_data_safe").then(function(db){return put(db,"kv",{key:RECORD_KEY,value:result,updatedAt:now()});}).catch(function(){});}catch(e){}window.__v533DrgIcdGuard={result:result,migrate:migrate,schemaVersion:SCHEMA_VERSION,status:window.__DRG_ICD_STATUS__};return result;});}
  window.__v533DrgIcdGuard={migrate:migrate,schemaVersion:SCHEMA_VERSION,recordKey:RECORD_KEY,backupKey:BACKUP_KEY};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){setTimeout(function(){migrate(false).catch(function(){});},1200);});else setTimeout(function(){migrate(false).catch(function(){});},1200);
})();

;

/* v533 单人单手机本地备份：JSON/ZIP 导出、校验后导入、损坏不覆盖、节流自动快照。
   不连接账号、云端数据库或实时同步；ZIP 为无压缩标准 stored ZIP，兼容系统文件选择器。 */
(function () {
  "use strict";
  var VERSION = "v533-local-backup-zip-20270101";
  var AUTO_DB = "medrecord_v533_local_backups";
  var AUTO_STORE = "snapshots";
  var AUTO_KEY = "latest";
  var LS_LAST = "__v533_auto_backup_last_at__";
  var MIN_INTERVAL_MS = 6 * 60 * 60 * 1000;
  var running = false, debounceTimer = null, writing = false;

  function nowIso() { return new Date().toISOString(); }
  function isObj(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
  function safeMessage(e) { return String((e && e.message) || e || "未知错误"); }

  function validateBackupPayload(payload) {
    if (!isObj(payload) || payload.schemaVersion !== 1 || !isObj(payload.partitions)) {
      var err = new Error("备份文件结构无效：缺少 schemaVersion 或 partitions，已停止导入");
      err.code = "V533_BACKUP_INVALID";
      throw err;
    }
    var p = payload.partitions;
    if (p.localStorage == null || p.indexedDB == null) {
      var err2 = new Error("备份分区不完整：缺少 localStorage/indexedDB，已停止导入");
      err2.code = "V533_BACKUP_PARTITIONS_MISSING";
      throw err2;
    }
    try {
      if (window.__v531DataSafe && window.__v531DataSafe.stableHash && payload.hashes && payload.hashes.overall) {
        var actual = window.__v531DataSafe.stableHash(p);
        if (actual !== payload.hashes.overall) {
          var err3 = new Error("备份校验失败：整体哈希不一致，文件可能损坏或被篡改；当前数据未覆盖");
          err3.code = "V533_BACKUP_HASH_MISMATCH";
          throw err3;
        }
      }
    } catch (e) {
      if (e && e.code) throw e;
      throw new Error("备份哈希校验异常，已停止导入：" + safeMessage(e));
    }
    return payload;
  }

  var crcTable = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function u16(v) { return [v & 255, (v >>> 8) & 255]; }
  function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
  function pushAll(arr, parts) { for (var i = 0; i < parts.length; i++) arr.push(parts[i]); }
  function dosDateTime(d) {
    var time = ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((Math.floor(d.getSeconds() / 2)) & 31);
    var date = (((d.getFullYear() - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31);
    return { time: time, date: date };
  }
  function buildZipBlob(files) {
    var enc = new TextEncoder();
    var d = new Date(), dt = dosDateTime(d);
    var localChunks = [], centralChunks = [], offset = 0;
    files.forEach(function (file) {
      var nameBytes = enc.encode(file.name);
      var data = file.bytes instanceof Uint8Array ? file.bytes : enc.encode(String(file.bytes));
      var crc = crc32(data), size = data.length;
      var local = new Uint8Array(30 + nameBytes.length);
      var dv = new DataView(local.buffer);
      dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 0, true);
      dv.setUint16(8, 0, true); dv.setUint16(10, dt.time, true); dv.setUint16(12, dt.date, true);
      dv.setUint32(14, crc, true); dv.setUint32(18, size, true); dv.setUint32(22, size, true);
      dv.setUint16(26, nameBytes.length, true); dv.setUint16(28, 0, true);
      local.set(nameBytes, 30);
      localChunks.push(local, data);

      var central = new Uint8Array(46 + nameBytes.length);
      var cv = new DataView(central.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
      cv.setUint16(8, 0, true); cv.setUint16(10, 0, true); cv.setUint16(12, dt.time, true); cv.setUint16(14, dt.date, true);
      cv.setUint32(16, crc, true); cv.setUint32(20, size, true); cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true); cv.setUint16(30, 0, true); cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true); cv.setUint16(36, 0, true); cv.setUint32(38, 0, true); cv.setUint32(42, offset, true);
      central.set(nameBytes, 46);
      centralChunks.push(central);
      offset += local.length + data.length;
    });
    var centralSize = centralChunks.reduce(function (n, x) { return n + x.length; }, 0);
    var centralOffset = offset;
    var eocd = new Uint8Array(22), ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true); ev.setUint32(16, centralOffset, true);
    return new Blob(localChunks.concat(centralChunks, [eocd]), { type: "application/zip" });
  }
  function downloadBlob(blob, filename) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (e) {} }, 2000);
  }
  function stamp() { return new Date().toISOString().replace(/[:T]/g, "-").slice(0, 19); }
  function createBackupPayload() {
    if (!window.__v531DataSafe || !window.__v531DataSafe.exportData) return Promise.reject(new Error("数据安全模块未就绪"));
    return window.__v531DataSafe.exportData().then(validateBackupPayload);
  }
  function exportBackupJson() {
    return createBackupPayload().then(function (payload) {
      downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" }), "medrecord-v533-backup-" + stamp() + ".json");
      return { ok: true, counts: payload.counts };
    });
  }
  function exportBackupZip() {
    return createBackupPayload().then(function (payload) {
      var manifest = {
        format: "medrecord-v533-backup-zip", version: VERSION, exportedAt: payload.exportedAt,
        counts: payload.counts, hashes: payload.hashes, files: ["medrecord-backup.json"]
      };
      var zip = buildZipBlob([
        { name: "medrecord-backup.json", bytes: JSON.stringify(payload, null, 2) },
        { name: "manifest.json", bytes: JSON.stringify(manifest, null, 2) }
      ]);
      downloadBlob(zip, "medrecord-v533-backup-" + stamp() + ".zip");
      return { ok: true, counts: payload.counts, bytes: zip.size };
    });
  }
  function parseBackupText(text, fileName) {
    var payload;
    try { payload = JSON.parse(String(text || "")); }
    catch (e) {
      var err = new Error("JSON 备份解析失败，文件可能损坏；当前数据未覆盖：" + safeMessage(e));
      err.code = "V533_BACKUP_JSON_PARSE";
      throw err;
    }
    return validateBackupPayload(payload);
  }
  async function parseBackupFile(file) {
    if (!file) throw new Error("未选择备份文件");
    var isZip = /\.zip$/i.test(file.name || "") || file.type === "application/zip" || file.type === "application/x-zip-compressed";
    if (isZip) {
      if (!window.__v532TextbookGuard || !window.__v532TextbookGuard.extractZipTextFiles) {
        throw new Error("当前 WebView 不支持 ZIP 解压，请改用 JSON 备份或升级应用");
      }
      var extracted;
      try { extracted = await window.__v532TextbookGuard.extractZipTextFiles(file); }
      catch (e) {
        var ze = new Error("ZIP 备份无法读取，文件可能损坏或格式不受支持；当前数据未覆盖：" + safeMessage(e));
        ze.code = "V533_BACKUP_ZIP_READ"; throw ze;
      }
      var candidates = extracted.filter(function (x) { return /\.json$/i.test(x.name || ""); }).map(function (x) {
        var p = null; try { p = JSON.parse(x.text); } catch (e) {}
        return { name: x.name, payload: p };
      });
      var chosen = candidates.find(function (x) { return x.payload && x.payload.schemaVersion === 1 && x.payload.partitions; }) || candidates[0];
      if (!chosen) throw new Error("ZIP 中未找到有效 JSON 备份；当前数据未覆盖");
      return validateBackupPayload(chosen.payload);
    }
    return parseBackupText(await file.text(), file.name);
  }
  async function importBackupFile(file, opts) {
    var payload = await parseBackupFile(file);
    var mode = (opts && opts.mode) || "merge";
    return window.__v531DataSafe.importData(payload, { mode: mode });
  }

  function openBackupDB() {
    return new Promise(function (resolve, reject) {
      var req;
      try { req = indexedDB.open(AUTO_DB, 1); } catch (e) { reject(e); return; }
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(AUTO_STORE)) db.createObjectStore(AUTO_STORE, { keyPath: "key" });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function idbPut(db, value) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(AUTO_STORE, "readwrite");
      tx.objectStore(AUTO_STORE).put(value);
      tx.oncomplete = function () { resolve(); }; tx.onerror = function () { reject(tx.error); };
    });
  }
  function idbGet(db, key) {
    return new Promise(function (resolve, reject) {
      var req = db.transaction(AUTO_STORE).objectStore(AUTO_STORE).get(key);
      req.onsuccess = function () { resolve(req.result || null); }; req.onerror = function () { reject(req.error); };
    });
  }
  function idbKeys(db) {
    return new Promise(function (resolve, reject) {
      var req = db.transaction(AUTO_STORE).objectStore(AUTO_STORE).getAllKeys();
      req.onsuccess = function () { resolve(req.result || []); }; req.onerror = function () { reject(req.error); };
    });
  }
  function idbDelete(db, key) {
    return new Promise(function (resolve) {
      var tx = db.transaction(AUTO_STORE, "readwrite");
      tx.objectStore(AUTO_STORE).delete(key);
      tx.oncomplete = function () { resolve(); }; tx.onerror = function () { resolve(); };
    });
  }
  async function autoBackup(reason) {
    if (running) return { ok: false, reason: "already-running" };
    var last = Number(localStorage.getItem(LS_LAST) || "0");
    if (reason !== "force" && Date.now() - last < MIN_INTERVAL_MS) return { ok: false, reason: "interval" };
    running = true;
    var db;
    try {
      var payload = await createBackupPayload();
      var hash = window.__v531DataSafe.stableHash(payload.partitions);
      db = await openBackupDB();
      var snapshot = { key: AUTO_KEY, at: nowIso(), reason: reason || "auto", hash: hash, counts: payload.counts, payload: payload };
      await idbPut(db, snapshot);
      var keys = (await idbKeys(db)).filter(function (k) { return k !== AUTO_KEY; }).sort().reverse();
      for (var i = 2; i < keys.length; i++) await idbDelete(db, keys[i]);
      writing = true;
      try { localStorage.setItem(LS_LAST, String(Date.now())); } finally { writing = false; }
      return { ok: true, at: snapshot.at, hash: hash, counts: payload.counts };
    } catch (e) {
      console.warn("[v533 auto backup failed]", e);
      return { ok: false, error: safeMessage(e) };
    } finally {
      if (db) try { db.close(); } catch (e) {}
      running = false;
    }
  }
  async function latestBackup() {
    var db = await openBackupDB();
    try { return await idbGet(db, AUTO_KEY); } finally { try { db.close(); } catch (e) {} }
  }
  function scheduleAutoBackup() {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () { autoBackup("debounced-local-write").catch(function () {}); }, 15000);
  }
  try {
    var origSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      var r = origSetItem.apply(this, arguments);
      if (!writing && typeof key === "string" && /med|patient|draft|ocr|center|v533|病历|草稿/i.test(key)) scheduleAutoBackup();
      return r;
    };
  } catch (e) {}

  function appendLog(text) {
    var log = document.querySelector("#v531DataLog");
    if (log) log.textContent += "\n" + text;
  }
  function enhanceDataModal() {
    var exportBtn = document.querySelector("#v531Export");
    if (!exportBtn || exportBtn.dataset.v533Backup === "1") return;
    exportBtn.dataset.v533Backup = "1";
    var grid = exportBtn.parentElement;
    var zipBtn = document.createElement("button");
    zipBtn.id = "v533ExportZip"; zipBtn.className = "btn green"; zipBtn.textContent = "导出 ZIP 完整备份";
    zipBtn.onclick = function () {
      zipBtn.disabled = true;
      exportBackupZip().then(function (r) { appendLog("ZIP 备份已导出：" + JSON.stringify(r.counts) + "，大小 " + r.bytes + " 字节"); })
        .catch(function (e) { alert("ZIP 导出失败：" + safeMessage(e)); appendLog("ZIP 导出失败：" + safeMessage(e)); })
        .finally(function () { zipBtn.disabled = false; });
    };
    exportBtn.after(zipBtn);

    var label = document.createElement("label");
    label.className = "btn outline"; label.style.textAlign = "center";
    label.textContent = "导入 ZIP/JSON 备份（校验后写入）";
    var input = document.createElement("input");
    input.type = "file"; input.id = "v533ImportBackupFile";
    input.accept = ".zip,.json,application/zip,application/json,application/x-zip-compressed";
    input.style.display = "none";
    label.appendChild(input);
    zipBtn.after(label);
    input.onchange = function () {
      var f = input.files && input.files[0]; if (!f) return;
      importBackupFile(f, { mode: "merge" }).then(function (r) {
        appendLog("备份导入完成：" + JSON.stringify(r.merged));
        if (confirm("导入完成，是否立即刷新页面？")) location.reload();
      }).catch(function (e) {
        alert("备份损坏或导入被拒绝，当前数据未覆盖：" + safeMessage(e));
        appendLog("导入被拒绝：" + safeMessage(e));
      });
      input.value = "";
    };

    var autoBtn = document.createElement("button");
    autoBtn.id = "v533AutoBackupNow"; autoBtn.className = "btn outline"; autoBtn.textContent = "立即自动备份到本机";
    autoBtn.onclick = function () {
      autoBtn.disabled = true;
      autoBackup("manual").then(function (r) {
        if (r.ok) appendLog("本机自动备份完成：" + r.at + "，hash=" + r.hash);
        else appendLog("本机自动备份未完成：" + (r.error || r.reason));
      }).finally(function () { autoBtn.disabled = false; });
    };
    label.after(autoBtn);
    appendLog("v533 本地备份：JSON/ZIP 可导出；导入前校验结构与哈希，损坏文件不会覆盖当前数据。");
  }
  if (typeof document !== "undefined") {
    new MutationObserver(function () { enhanceDataModal(); }).observe(document.documentElement, { childList: true, subtree: true });
    if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", function () { setTimeout(enhanceDataModal, 300); }); } else { setTimeout(enhanceDataModal, 300); }
    setTimeout(function () { autoBackup("startup-if-due").catch(function () {}); }, 8000);
  }

  window.__v533Backup = {
    version: VERSION,
    validateBackupPayload: validateBackupPayload,
    buildZipBlob: buildZipBlob,
    exportBackupJson: exportBackupJson,
    exportBackupZip: exportBackupZip,
    parseBackupFile: parseBackupFile,
    importBackupFile: importBackupFile,
    autoBackup: autoBackup,
    latestBackup: latestBackup,
    scheduleAutoBackup: scheduleAutoBackup
  };
})();

;

/* v535 local textbook + grassroots DRG/DIP package compatibility layer.
   v535 extends v534 with the 14-book WSS batch, TOC-missing/edition-conflict
   status, per-book parse blockers, and conservative cloud-AI citation filtering.
   Data stays in the existing local IndexedDB center store.  This patch does not
   inline PDFs, restore full DRG/ICD dictionaries, or claim cloud-AI citation. */
(function () {
  "use strict";
  var VERSION = "v535-wss-textbook-import-20270101";
  var DB_NAME = "medrecord_v531_data_safe";
  var CENTER_STORE = "center";
  var KV_STORE = "kv";
  var TB_KEY = "__v534_textbook_sources__";
  var GR_KEY = "__v534_grassroots_sources__";
  var BK_KEY = "__v534_delete_backups__";
  var GR_SOURCE = "grassroots-first-batch-20261008";
  var PARSER_VERSION = "v535-extract-textbook-stream-heading-fallback-v1";
  var SUPPORTED_PARSER_PREFIXES = ["v535-", "v534-"];
  var BOOK_META = {
    obstetrics_gynecology_v10: { title: "妇产科学（第10版）", isbn: "978-7-117-36436-2", edition: 10 },
    doctor_patient_communication_v3: { title: "医患沟通（第3版）", isbn: "978-7-117-36183-5", edition: 3 },
    diagnostics_v10: { title: "诊断学（第10版）", isbn: "978-7-117-36363-1", edition: 10 },
    pediatrics_v10: { title: "儿科学（第10版）", isbn: "978-7-117-36534-5", edition: 10 },
    emergency_disaster_medicine_v4: { title: "急诊与灾难医学（第4版）", isbn: "978-7-117-37141-4", edition: 4 },
    chinese_medicine_v10: { title: "中医学（第10版）", isbn: "978-7-117-36590-1", edition: 10 },
    dermatology_v10: { title: "皮肤性病学（第10版）", isbn: "978-7-117-36265-8", edition: 10 },
    pathology_v10: { title: "病理学（第10版）", isbn: "978-7-117-36468-3", edition: 10 },
    internal_medicine_v10: { title: "内科学（第10版）", isbn: "978-7-117-36571-0", edition: 10 },
    surgery_v10: { title: "外科学（第10版）", isbn: "978-7-117-36592-5", edition: 10 },
    clinical_pharmacology_v7: { title: "临床药理学（第7版）", isbn: "978-7-117-36738-7", edition: 7 },
    infectious_diseases_v10: { title: "传染病学（第10版）", isbn: "978-7-117-36616-8", edition: 10 },
    psychiatry_v9: { title: "精神病学（第9版）", isbn: "978-7-117-36773-8", edition: 9 },
    anesthesiology_v5: { title: "麻醉学（第5版）", isbn: "978-7-117-36373-0", edition: 5 }
  };
  var BOOK_IDS = Object.keys(BOOK_META);
  var BOOK_TITLES = {};
  BOOK_IDS.forEach(function (bid) { BOOK_TITLES[bid] = BOOK_META[bid].title; });
  function bookLabel(r, d) {
    return r.sourceName || d.sourceName || BOOK_TITLES[d.bookId] || d.title || d.bookId || "教材";
  }
  function aiCitationEligible(d) {
    d = d || {};
    if (d.aiCitationEligible === false) return false;
    if (d.chapterMappingConfidence === "low") return false;
    if (d.importStatus && /blocked|needs_ocr|needs_heading_review|needs_error_review/i.test(String(d.importStatus))) return false;
    return true;
  }
  function nowIso() { return new Date().toISOString(); }
  function safeJsonParse(text, fallback) { try { return JSON.parse(text); } catch (e) { return fallback; } }
  function openDb() {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open(DB_NAME);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(CENTER_STORE)) db.createObjectStore(CENTER_STORE, { keyPath: "id" });
        if (!db.objectStoreNames.contains(KV_STORE)) db.createObjectStore(KV_STORE, { keyPath: "key" });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function tx(db, store, mode, fn) {
    return new Promise(function (resolve, reject) {
      var t = db.transaction(store, mode), os = t.objectStore(store), out;
      t.oncomplete = function () { resolve(out); };
      t.onerror = function () { reject(t.error); };
      t.onabort = function () { reject(t.error); };
      try { out = fn(os); } catch (e) { reject(e); }
    });
  }
  function idbAll(store) {
    return openDb().then(function (db) {
      return tx(db, store, "readonly", function (os) {
        return new Promise(function (resolve, reject) {
          var r = os.getAll();
          r.onsuccess = function () { resolve(r.result || []); };
          r.onerror = function () { reject(r.error); };
        });
      }).then(function (v) { db.close(); return v; });
    });
  }
  function idbPut(store, value) {
    return openDb().then(function (db) {
      return tx(db, store, "readwrite", function (os) { os.put(value); }).then(function () { db.close(); });
    });
  }
  function idbGetKv(key) {
    return openDb().then(function (db) {
      return tx(db, KV_STORE, "readonly", function (os) {
        return new Promise(function (resolve, reject) {
          var r = os.get(key);
          r.onsuccess = function () { resolve(r.result ? r.result.value : null); };
          r.onerror = function () { reject(r.error); };
        });
      }).then(function (v) { db.close(); return v; });
    });
  }
  function idbSetKv(key, value) { return idbPut(KV_STORE, { key: key, value: value, updatedAt: nowIso() }); }
  function idbDeleteWhere(predicate, backupKey) {
    return openDb().then(function (db) {
      return tx(db, CENTER_STORE, "readwrite", function (os) {
        return new Promise(function (resolve, reject) {
          var req = os.getAll();
          req.onsuccess = function () {
            var rows = req.result || [], removed = [], kept = [];
            rows.forEach(function (row) {
              if (predicate(row)) { removed.push(row); os.delete(row.id); }
              else kept.push(row);
            });
            if (backupKey) {
              var kv = db.transaction(KV_STORE, "readwrite").objectStore(KV_STORE);
              kv.put({ key: backupKey, value: { backedUpAt: nowIso(), rows: removed }, updatedAt: nowIso() });
            }
            resolve({ removed: removed.length, kept: kept.length, backupKey: backupKey || null });
          };
          req.onerror = function () { reject(req.error); };
        });
      }).then(function (r) { db.close(); return r; });
    });
  }

  function normalize(rec, meta) {
    if (!rec || typeof rec !== "object") return null;
    if (window.__v531DataSafe && window.__v531DataSafe.normalizeCenterRecord) {
      return window.__v531DataSafe.normalizeCenterRecord(rec, meta || {});
    }
    var id = String(rec.id || rec.evidenceHash || rec.fileHash || JSON.stringify(rec).slice(0, 64));
    return {
      id: id, sourceId: (meta && meta.id) || rec.sourceId || "unknown",
      sourceName: (meta && meta.name) || rec.sourceName || "",
      sourceUrl: (meta && meta.url) || rec.sourceUrl || "",
      license: (meta && meta.license) || rec.license || "",
      version: (meta && meta.version) || rec.version || "",
      downloadedAt: (meta && meta.downloadedAt) || rec.downloadedAt || "",
      sha256: (meta && meta.sha256) || rec.fileHash || rec.sha256 || "",
      importedAt: nowIso(), data: rec
    };
  }
  function isTextbook(rec) {
    return !!rec && (!!rec.chapterPath || !!rec.chapter || !!rec.section) && !!(rec.text || rec.content || rec.body) &&
      (!!rec.bookId || !!rec.sourceId || /textbook|medicine|communication|diagnostics|pediatrics|obstetrics|emergency/i.test(String(rec.sourceId || "")));
  }
  function isGrassroots(rec) {
    return !!rec && (rec.recordType === "drg_grassroots" || rec.recordType === "dip_grassroots" ||
      rec.sourceId === GR_SOURCE || String(rec.scope || "").indexOf("grassroots_first_batch") >= 0);
  }
  function textbookBookId(rec) {
    return rec.bookId || rec.sourceId || "unknown";
  }
  function grassrootsType(rec) {
    if (rec.recordType === "drg_grassroots" || rec.code && !rec.diagnosis_code) return "drg_grassroots";
    return "dip_grassroots";
  }
  function uniqueByBatch(records) {
    var seenId = {}, seenEvidence = {}, out = [], duplicates = 0;
    records.forEach(function (r) {
      var d = r.data || r;
      var eid = d.evidenceHash || d.textHash || (d.id ? String(d.id) : "");
      if (r.id && seenId[r.id]) { duplicates++; return; }
      if (eid && seenEvidence[eid]) { duplicates++; return; }
      seenId[r.id] = true; seenEvidence[eid] = true; out.push(r);
    });
    return { records: out, duplicates: duplicates };
  }

  function importBatch(rawRecords, meta, opts) {
    opts = opts || {};
    var valid = [], errors = [];
    rawRecords.forEach(function (rec, idx) {
      try {
        if (!rec || typeof rec !== "object") { errors.push({ index: idx, error: "非对象记录" }); return; }
        if (isTextbook(rec)) {
          if (!rec.chapterPath && !(rec.chapter || rec.section)) { errors.push({ index: idx, error: "缺少真实章节路径" }); return; }
          if (!String(rec.text || "").trim() || String(rec.text).indexOf("undefined") >= 0) { errors.push({ index: idx, error: "正文为空或含 undefined" }); return; }
        } else if (isGrassroots(rec)) {
          if (grassrootsType(rec) === "drg_grassroots" && !rec.code) { errors.push({ index: idx, error: "DRG code 为空" }); return; }
          if (grassrootsType(rec) === "dip_grassroots" && !(rec.diagnosis_code || rec.code)) { errors.push({ index: idx, error: "DIP 诊断编码为空" }); return; }
        }
        var norm = normalize(rec, meta);
        if (!norm) { errors.push({ index: idx, error: "normalize 失败" }); return; }
        valid.push(norm);
      } catch (e) { errors.push({ index: idx, error: String(e && e.message || e) }); }
    });
    var dedup = uniqueByBatch(valid);
    return openDb().then(function (db) {
      return tx(db, CENTER_STORE, "readwrite", function (os) {
        dedup.records.forEach(function (r) { os.put(r); });
        return dedup.records.length;
      }).then(function (count) { db.close(); return count; });
    }).then(function (imported) {
      return { imported: imported, skippedDuplicates: dedup.duplicates, errors: errors, meta: meta };
    });
  }

  var statusQueues = {};
  function updateSourceStatus(key, item) {
    var prev = statusQueues[key] || Promise.resolve();
    var next = prev.then(function () {
      return idbGetKv(key).catch(function () { return {}; }).then(function (all) {
        all = all || {};
        var arr = Array.isArray(all.sources) ? all.sources : (Array.isArray(all) ? all : []);
        arr = arr.filter(function (x) {
          if (!x) return false;
          var sameId = x.id === item.id || x.bookId === item.bookId;
          var sameSource = !!item.sourceId && x.sourceId === item.sourceId;
          return !(sameId || sameSource);
        });
        arr.push(item);
        all.sources = arr;
        all.updatedAt = nowIso();
        return idbSetKv(key, all).then(function () { return arr; });
      });
    });
    statusQueues[key] = next.catch(function () {});
    return next;
  }
  function getSourceStatus(key) {
    return idbGetKv(key).catch(function () { return { sources: [] }; }).then(function (v) {
      if (!v) return { sources: [] };
      if (Array.isArray(v)) return { sources: v };
      return v;
    });
  }
  function removeSourceStatus(key, predicate) {
    var prev = statusQueues[key] || Promise.resolve();
    var next = prev.then(function () {
      return getSourceStatus(key).then(function (st) {
        var sources = (st.sources || []).filter(function (x) { return !predicate(x); });
        return idbSetKv(key, { sources: sources, updatedAt: nowIso() }).then(function () { return sources; });
      });
    });
    statusQueues[key] = next.catch(function () {});
    return next;
  }

  function searchTextbooks(query, opts) {
    opts = opts || {};
    var q = String(query || "").trim().toLowerCase();
    var rows = (window.__v534Textbooks && window.__v534Textbooks.records) || [];
    var hits = [];
    for (var i = 0; i < rows.length && hits.length < (opts.limit || 5); i++) {
      var r = rows[i], d = r.data || {}, text = String(d.text || "");
      if (!q) { hits.push(r); continue; }
      var hay = [d.title, d.chapterPath, d.chapter, d.section, text].join(" ").toLowerCase();
      var pos = hay.indexOf(q);
      if (pos < 0) continue;
      var start = Math.max(0, pos - 40), snippet = text.slice(start, start + 220);
      hits.push({
        bookId: d.bookId, title: d.title, chapterPath: d.chapterPath,
        pageStart: d.pageStart, pageEnd: d.pageEnd, locator: d.locator,
        snippet: snippet, sourceLabel: bookLabel(r, d) + " p" + (d.pageStart || "?")
      });
    }
    return hits;
  }
  function searchGrassroots(query, opts) {
    opts = opts || {};
    var q = String(query || "").trim().toLowerCase();
    var rows = (window.__v534Grassroots && window.__v534Grassroots.records) || [];
    var hits = [];
    rows.forEach(function (r) {
      if (hits.length >= (opts.limit || 10)) return;
      var d = r.data || {};
      var hay = [d.code, d.name, d.diagnosis_code, d.diagnosis_code_base, d.diagnosis_name, d.procedure_code, d.procedure_name, d.procedure_codes, d.procedure_names, d.category].join(" ").toLowerCase();
      if (!q || hay.indexOf(q) >= 0) {
        hits.push({
          recordType: d.recordType, code: d.code || d.diagnosis_code, name: d.name || d.diagnosis_name,
          diagnosisCode: d.diagnosis_code, diagnosisName: d.diagnosis_name,
          procedureCodes: d.procedure_codes || [], procedureNames: d.procedure_names || [],
          category: d.category, scopeLabel: "基层第一批子集（非国家全量字典）", sourceId: d.sourceId,
          page: d.sourcePage, locator: d.sourceFile + "#row" + d.sourceRow
        });
      }
    });
    return hits;
  }
  var GENERIC_TERMS = {
    "患者": 1, "本次": 1, "进行": 1, "需要": 1, "考虑": 1, "可能": 1, "检查": 1, "治疗": 1,
    "诊断": 1, "临床表现": 1, "鉴别诊断": 1, "初步诊断": 1, "主诉": 1, "现病史": 1,
    "既往史": 1, "体格检查": 1, "辅助检查": 1, "病历": 1, "记录": 1, "提示词": 1,
    "输出": 1, "格式": 1, "要求": 1, "以下": 1, "相关": 1, "异常": 1, "建议": 1
  };
  function extractKeywords(text) {
    var runs = String(text || "").match(/[一-龥A-Za-z0-9]{2,12}/g) || [];
    var weighted = [];
    function addTerm(term) {
      if (!term || term.length < 2 || GENERIC_TERMS[term] || /^\d+$/.test(term)) return;
      var weight = term.length >= 4 ? 3 : (term.length === 3 ? 2 : 1);
      if (/诊断|主诉|鉴别|治疗|用药|处方|病理|影像|体征|中医|辨证|方药|出院/.test(text) && term.length >= 3) weight += 1;
      weighted.push({ term: term, weight: weight });
    }
    runs.forEach(function (run) {
      addTerm(run);
      if (/^[一-龥]+$/.test(run) && run.length >= 3) {
        for (var n = 2; n <= Math.min(4, run.length); n++) {
          for (var i = 0; i + n <= run.length; i++) addTerm(run.slice(i, i + n));
        }
      }
    });
    var seen = {}, out = [];
    weighted.sort(function (a, b) { return b.weight - a.weight; });
    weighted.forEach(function (x) {
      if (!seen[x.term]) { seen[x.term] = true; out.push(x.term); }
    });
    return out.slice(0, 80);
  }
  function citationContext(query, limit) {
    limit = limit || 3;
    var q = String(query || "").trim();
    if (!q) return [];
    var rows = (window.__v534Textbooks && window.__v534Textbooks.records) || [];
    var keywords = extractKeywords(q);
    if (q.length <= 12) keywords = [q].concat(keywords);
    var scored = [];
    rows.forEach(function (r) {
      var d = r.data || {}, text = String(d.text || "");
      if (!aiCitationEligible(d)) return;
      var hay = [d.title, d.chapterPath, d.chapter, d.section, text].join(" ").toLowerCase();
      var score = 0, firstPos = -1;
      keywords.forEach(function (k) {
        var pos = hay.indexOf(k.toLowerCase());
        if (pos >= 0) { score += Math.min(k.length, 6); if (firstPos < 0 || pos < firstPos) firstPos = pos; }
      });
      if (score >= 2) {
        var start = firstPos >= 0 ? Math.max(0, firstPos - 30) : 0;
        scored.push({ score: score, pos: firstPos, h: {
          bookId: d.bookId, title: d.title, chapterPath: d.chapterPath,
          pageStart: d.pageStart, pageEnd: d.pageEnd, locator: d.locator,
          snippet: text.slice(start, start + 240),
          sourceLabel: bookLabel(r, d) + " p" + (d.pageStart || "?")
        }});
      }
    });
    scored.sort(function (a, b) { return b.score - a.score || a.pos - b.pos; });
    return scored.slice(0, limit).map(function (x) {
      var h = x.h;
      return "【本地教材来源·" + h.sourceLabel + "·" + h.chapterPath + "】" + h.snippet;
    });
  }
  function augmentChatPayload(payload) {
    try {
      if (!payload || !Array.isArray(payload.messages)) return payload;
      var last = null;
      for (var i = payload.messages.length - 1; i >= 0; i--) {
        if (payload.messages[i] && payload.messages[i].role === "user") { last = payload.messages[i]; break; }
      }
      if (!last) return payload;
      var text = "";
      if (typeof last.content === "string") text = last.content;
      else if (Array.isArray(last.content)) text = last.content.filter(function (c) { return c && c.type === "text"; }).map(function (c) { return c.text || ""; }).join("\n");
      if (text.length < 12) return payload;
      var ctx = citationContext(text, 2);
      if (!ctx.length) return payload;
      var block = "\n\n【本地教材来源标签】\n" + ctx.join("\n") +
        "\n使用边界：以上仅为已导入正版教材条目的本地检索依据；不得把教材中的剂量、方剂或病理结论自动当作本次医嘱/诊断，患者实际报告、生命体征和医生确认优先；来源页码需保留在回复依据中。";
      if (typeof last.content === "string") last.content += block;
      else {
        var txt = last.content.filter(function (c) { return c && c.type === "text"; })[0];
        if (txt) txt.text += block;
      }
    } catch (e) {}
    return payload;
  }
  function installFetchCitationHook() {
    if (window.__v535FetchHooked || typeof window.fetch !== "function") return;
    window.__v535FetchHooked = true;
    var origFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      try {
        if (init && typeof init.body === "string" && init.body.indexOf("messages") >= 0) {
          var payload = JSON.parse(init.body);
          augmentChatPayload(payload);
          init = Object.assign({}, init, { body: JSON.stringify(payload) });
        }
      } catch (e) {}
      return origFetch(input, init);
    };
  }

  function refreshRuntime() {
    return idbAll(CENTER_STORE).then(function (rows) {
      var tb = [], gr = [];
      rows.forEach(function (r) {
        var d = r.data || r;
        if (isTextbook(d)) tb.push(r);
        if (isGrassroots(d)) gr.push(r);
      });
      var byBook = {};
      tb.forEach(function (r) {
        var id = textbookBookId(r.data || {});
        byBook[id] = byBook[id] || []; byBook[id].push(r);
      });
      window.__v535Textbooks = window.__v534Textbooks = {
        ready: tb.length > 0, count: tb.length, byBook: byBook, records: tb,
        search: searchTextbooks, citationContext: citationContext,
        note: "仅已导入且通过字段校验的本地教材条目；不代表云端 AI 已自动引用。"
      };
      var drgRows = [], dipRows = [];
      gr.forEach(function (r) {
        var d = r.data || {};
        if (d.recordType === "drg_grassroots" || (!d.diagnosis_code && d.code)) {
          drgRows.push([d.code, d.name, "", "基层第一批子集", 0]);
        } else {
          dipRows.push([d.diagnosis_code_base || d.diagnosis_code, d.diagnosis_name, "", "基层DIP子集", 0]);
        }
      });
      window.DRG_ICD_DB = drgRows.concat(dipRows);
      window.__v535Grassroots = window.__v534Grassroots = {
        ready: gr.length > 0, count: gr.length, drgCount: drgRows.length, dipCount: dipRows.length,
        records: gr, search: searchGrassroots, searchProcedures: function (q, limit) {
          return searchGrassroots(q, { limit: limit || 10 }).filter(function (x) { return x.procedureCodes && x.procedureCodes.length; });
        },
        scopeLabel: "基层第一批子集：不是完整 DRG3.0、ICD-10 或 ICD-9-CM-3 字典",
        sourceId: GR_SOURCE
      };
      window.__v535SubsetStatus__ = window.__v534SubsetStatus__ = {
        textbookReady: tb.length > 0, textbookCount: tb.length,
        grassrootsReady: gr.length > 0, grassrootsCount: gr.length,
        drgCount: drgRows.length, dipCount: dipRows.length,
        fullDrgIcdStatus: (window.DRG3_META && window.DRG3_META.status) || "removed_pending_reupload",
        fullDictionaryRestored: false
      };
      try {
        if (window.DRG3_META) {
          window.DRG3_META.grassroots = {
            available: gr.length > 0, sourceId: GR_SOURCE, drgCount: drgRows.length, dipCount: dipRows.length,
            scope: "grassroots_first_batch_subset_only", fullDictionary: false
          };
        }
      } catch (e) {}
      return window.__v534SubsetStatus__;
    });
  }

  function parseJsonl(text) {
    return String(text || "").split(/\r?\n/).filter(function (l) { return l.trim(); }).map(function (l, i) {
      try { return JSON.parse(l); } catch (e) { return { __parseError: true, line: i + 1, error: String(e.message || e), raw: l.slice(0, 500) }; }
    });
  }
  function parsePackageFiles(files) {
    var manifest = null, manifests = [], sources = [], records = [], parseErrors = [];
    files.forEach(function (f) {
      var name = String(f.name || "").toLowerCase();
      var text = String(f.text || "");
      if (name.endsWith("manifest.json")) {
        var mj = safeJsonParse(text, null);
        if (mj) {
          manifests.push(mj);
          var hasBooks = Array.isArray(mj.books) && mj.books.length;
          if (!manifest || hasBooks || !(Array.isArray(manifest.books) && manifest.books.length)) manifest = mj;
        }
        return;
      }
      if (name.endsWith("sources.json")) { var p = safeJsonParse(text, []); if (Array.isArray(p)) sources.push.apply(sources, p); return; }
      if (name.endsWith(".jsonl") || name.endsWith(".ndjson")) {
        parseJsonl(text).forEach(function (r) {
          if (r && r.__parseError) parseErrors.push(r);
          else records.push(r);
        });
      } else if (name.endsWith(".json")) {
        var j = safeJsonParse(text, null);
        if (Array.isArray(j)) records.push.apply(records, j);
        else if (j && (j.text || j.chapterPath || j.recordType || j.code || j.diagnosis_code)) records.push(j);
      }
    });
    return { manifest: manifest, manifests: manifests, sources: sources, records: records, parseErrors: parseErrors };
  }
  function manifestBook(pkg, bid, rec) {
    var manifest = (pkg && pkg.manifest) || {};
    var manifests = Array.isArray(pkg.manifests) ? pkg.manifests : [manifest];
    var match = null;
    manifests.forEach(function (mj) {
      if (!mj || match) return;
      var list = Array.isArray(mj.books) ? mj.books : [];
      match = list.filter(function (x) { return x.bookId === bid || x.id === bid; })[0] || null;
      if (!match && mj.bookId === bid) match = mj;
    });
    return match || {};
  }
  function sourceMetaFor(rec, pkg) {
    if (isTextbook(rec)) {
      var bid = textbookBookId(rec);
      var src = (pkg.sources || []).filter(function (s) { return s.bookId === bid || s.id === bid; })[0] || {};
      var mb = manifestBook(pkg, bid, rec);
      var blockers = Array.isArray(mb.blockers) ? mb.blockers : (Array.isArray(rec.blockers) ? rec.blockers : []);
      var rawParseStatus = mb.parseStatus || rec.parseStatus || "";
      var parseStatus;
      if (blockers.length) parseStatus = "partial_needs_review";
      else if (/^(ready|completed|success|ok)$/i.test(rawParseStatus)) parseStatus = "ready";
      else if (/blocked|failed|needs_ocr|needs_heading_review|needs_error_review|partial/i.test(rawParseStatus)) parseStatus = rawParseStatus;
      else parseStatus = "ready";
      var importStatus = mb.importStatus || rec.importStatus || "data_package_ready_v535_local_import_required";
      var mappingConfidence = rec.chapterMappingConfidence || mb.chapterMappingConfidence || "high";
      var aiEligible = parseStatus === "ready" && blockers.length === 0 && mappingConfidence !== "low";
      return {
        id: bid, bookId: bid, libraryVersion: mb.libraryVersion || (pkg.manifest && pkg.manifest.libraryVersion) || src.libraryVersion || rec.libraryVersion || "",
        libraryVersionCode: Number(mb.libraryVersionCode || src.libraryVersionCode || (pkg.manifest && (pkg.manifest.libraryVersionCode || pkg.manifest.versionCode)) || 0),
        name: rec.sourceName || mb.title || src.title || BOOK_TITLES[bid] || bid,
        url: rec.sourceUrl || src.sourceUrl || mb.sourceUrl || "",
        license: rec.usageBoundary || mb.usageBoundary || src.usageBoundary || "用户提供正版文件；仅本地个人使用/院内检索，不再分发原始 PDF。",
        version: rec.publicationDate || mb.publicationDate || src.publicationDate || "",
        publicationDate: rec.publicationDate || mb.publicationDate || "",
        isbn: rec.isbn || mb.isbn || (BOOK_META[bid] && BOOK_META[bid].isbn) || "",
        edition: rec.edition || mb.edition || (BOOK_META[bid] && BOOK_META[bid].edition) || "",
        authors: rec.authors || mb.authors || "",
        publisher: rec.publisher || mb.publisher || "",
        sha256: rec.fileHash || mb.fileHash || src.sha256 || "",
        downloadedAt: nowIso(), parserVersion: rec.parserVersion || mb.parserVersion || PARSER_VERSION,
        chapterPathSource: rec.chapterPathSource || mb.chapterPathSource || "",
        chapterMappingConfidence: mappingConfidence,
        tocMissing: !!mb.tocMissing || !!rec.tocMissing,
        headingFallback: !!mb.headingFallback || !!rec.headingFallback,
        editionConflict: mb.editionConflict || rec.editionConflict || null,
        parseStatus: parseStatus, importStatus: importStatus, blockers: blockers, aiCitationEligible: aiEligible,
        recordCount: mb.recordCount || null
      };
    }
    return {
      id: GR_SOURCE, name: "DRG/DIP 基层第一批子集", url: "https://aka.doubaocdn.com/s/ob63AuUSoe",
      license: "用户上传附件；仅本地解析/导入；不是国家全量 DRG/ICD/ICD-9-CM-3 字典，不再次分发原始 PDF。",
      version: "grassroots-first-batch-20261008", sha256: "", downloadedAt: nowIso(), parserVersion: "grassroots-pdf-parser-v1",
      parseStatus: "ready", blockers: [], aiCitationEligible: true
    };
  }

  function importPackageFile(file) {
    return Promise.resolve().then(function () {
      if (!file) throw new Error("未选择文件");
      if (/\.zip$/i.test(file.name) && window.__v532TextbookGuard && window.__v532TextbookGuard.extractZipTextFiles) {
        return window.__v532TextbookGuard.extractZipTextFiles(file).then(function (files) { return parsePackageFiles(files); });
      }
      return file.text().then(function (text) { return parsePackageFiles([{ name: file.name, text: text }]); });
    }).then(async function (pkg) {
      var groups = { textbook: {}, grassroots: [] };
      pkg.records.forEach(function (r) {
        if (isTextbook(r)) {
          var bid = textbookBookId(r);
          groups.textbook[bid] = groups.textbook[bid] || [];
          groups.textbook[bid].push(r);
        } else if (isGrassroots(r)) {
          groups.grassroots.push(r);
        }
      });
      var results = [];
      var bookIds = Object.keys(groups.textbook);
      for (var bi = 0; bi < bookIds.length; bi++) {
        var bid = bookIds[bi], recs = groups.textbook[bid], meta = sourceMetaFor(recs[0], pkg);
        recs.forEach(function (r) {
          r.aiCitationEligible = meta.aiCitationEligible;
          r.importStatus = meta.parseStatus;
          r.blockers = meta.blockers;
          r.chapterMappingConfidence = meta.chapterMappingConfidence;
        });
        results.push(await replaceBook(bid, recs, meta));
      }
      if (groups.grassroots.length) {
        results.push(await replaceGrassroots(groups.grassroots, pkg));
      }
      return refreshRuntime().then(function (status) {
        return { ok: true, results: results, parseErrors: pkg.parseErrors, manifest: pkg.manifest, status: status };
      });
    });
  }

  function replaceBook(bid, records, meta) {
    var backupKey = BK_KEY + "_" + bid + "_" + Date.now();
    return idbDeleteWhere(function (row) {
      var d = row.data || {};
      return textbookBookId(d) === bid || row.sourceId === bid;
    }, backupKey).then(function () {
      return importBatch(records, meta, { replace: true });
    }).then(function (imp) {
      var st = {
        id: bid, bookId: bid, title: meta.name || bid,
        libraryVersion: meta.libraryVersion || "",
        libraryVersionCode: Number(meta.libraryVersionCode || 0),
        status: meta.parseStatus === "ready" ? "active" : "active_partial_review",
        importStatus: meta.importStatus || meta.parseStatus, itemCount: imp.imported,
        recordCount: meta.recordCount || imp.imported,
        fileHash: meta.sha256, sourceUrl: meta.url, license: meta.license, version: meta.version,
        publicationDate: meta.publicationDate || "", isbn: meta.isbn || "", edition: meta.edition || "",
        authors: meta.authors || "", publisher: meta.publisher || "",
        parserVersion: meta.parserVersion, chapterPathSource: meta.chapterPathSource || "",
        chapterMappingConfidence: meta.chapterMappingConfidence || "",
        tocMissing: !!meta.tocMissing, headingFallback: !!meta.headingFallback,
        editionConflict: meta.editionConflict || null, blockers: meta.blockers || [],
        aiCitationEligible: !!meta.aiCitationEligible,
        importedAt: nowIso(), backupKey: backupKey,
        errors: imp.errors.length, skippedDuplicates: imp.skippedDuplicates
      };
      return updateSourceStatus(TB_KEY, st).then(function () { return st; });
    });
  }
  function replaceGrassroots(records, pkg) {
    var backupKey = BK_KEY + "_grassroots_" + Date.now();
    return idbDeleteWhere(function (row) {
      var d = row.data || {};
      return d.sourceId === GR_SOURCE || row.sourceId === GR_SOURCE || isGrassroots(d);
    }, backupKey).then(function () {
      var meta = sourceMetaFor(records[0] || {}, pkg);
      return importBatch(records, meta);
    }).then(function (imp) {
      var drg = records.filter(function (r) { return grassrootsType(r) === "drg_grassroots"; }).length;
      var dip = records.length - drg;
      var st = {
        id: GR_SOURCE, sourceId: GR_SOURCE, title: "DRG/DIP 基层第一批子集", status: "active",
        itemCount: imp.imported, drgCount: drg, dipCount: dip, fileHash: imp.meta.sha256,
        sourceUrl: imp.meta.url, license: imp.meta.license, version: imp.meta.version, parserVersion: imp.meta.parserVersion,
        importedAt: nowIso(), backupKey: backupKey, errors: imp.errors.length,
        scopeLabel: "基层第一批子集；非国家全量 DRG/ICD/ICD-9-CM-3"
      };
      return updateSourceStatus(GR_KEY, st).then(function () { return st; });
    });
  }
  function deleteBook(bid) {
    var backupKey = BK_KEY + "_" + bid + "_" + Date.now();
    return getSourceStatus(TB_KEY).then(function (statusPack) {
      var sourceBefore = (statusPack.sources || []).filter(function (x) { return x.bookId === bid || x.id === bid; })[0] || null;
      return idbDeleteWhere(function (row) {
        var d = row.data || {}; return textbookBookId(d) === bid || row.sourceId === bid;
      }, backupKey).then(function (r) {
        if (sourceBefore) return idbSetKv(backupKey + "_source", sourceBefore).then(function () { return r; });
        return r;
      });
    }).then(function (r) {
      return removeSourceStatus(TB_KEY, function (x) { return x.bookId === bid || x.id === bid; }).then(function () {
        return refreshRuntime().then(function () { return { deleted: r.removed, backupKey: backupKey }; });
      });
    });
  }
  function deleteGrassroots() {
    var backupKey = BK_KEY + "_grassroots_" + Date.now();
    return idbDeleteWhere(function (row) {
      var d = row.data || {}; return d.sourceId === GR_SOURCE || row.sourceId === GR_SOURCE || isGrassroots(d);
    }, backupKey).then(function (r) {
      return removeSourceStatus(GR_KEY, function () { return true; }).then(function () {
        window.DRG_ICD_DB = [];
        if (window.DRG3_META) window.DRG3_META.grassroots = { available: false };
        return refreshRuntime().then(function () { return { deleted: r.removed, backupKey: backupKey }; });
      });
    });
  }
  function restoreBackup(backupKey) {
    return idbGetKv(backupKey).then(function (bk) {
      if (!bk || !Array.isArray(bk.rows)) throw new Error("备份不存在或已损坏");
      return openDb().then(function (db) {
        return tx(db, CENTER_STORE, "readwrite", function (os) { bk.rows.forEach(function (r) { os.put(r); }); return bk.rows.length; });
      }).then(function (n) {
        return idbGetKv(backupKey + "_source").then(function (sourceBefore) {
          if (sourceBefore && (sourceBefore.bookId || sourceBefore.id)) return updateSourceStatus(TB_KEY, sourceBefore).then(function () { return n; });
          return n;
        });
      }).then(function (n) {
        return refreshRuntime().then(function () { return { restored: n }; });
      });
    });
  }

  function renderPanel(container) {
    if (!container || document.getElementById("v535PackagePanel")) return;
    var panel = document.createElement("div");
    panel.id = "v535PackagePanel";
    panel.style.cssText = "margin-top:10px;border:1px solid #c7d7ee;border-radius:12px;padding:10px;background:#f7fbff";
    panel.innerHTML =
      "<b style='font-size:13px;color:#174a8b'>v535 教材/基层病种本地包（14本教材）</b>" +
      "<div style='font-size:11.5px;color:#52657d;margin:4px 0 8px'>教材 ZIP 已内置，但首启不自动写库；首次使用 AI 教材引用、鉴别诊断/治疗原则联动、教材检索，或点击下方按钮时按需导入。仅导入本地 ZIP/JSONL，不内联原始 PDF。教材按书管理，无目录/版次冲突/失败页会显式标红；未通过校验或低置信度书不进入云端 AI 来源引用。DRG3.0/DIP 为独立原始字典或基层子集，不代表完整医保分组、DRG→ICD 映射或完整 DIP 字典。</div>" +
      "<div style='display:flex;gap:8px;flex-wrap:wrap;align-items:center'>" +
      "<label class='btn outline' style='padding:6px 10px;font-size:12px'>选择 ZIP/JSONL<input id='v535PackageFile' type='file' accept='.zip,.jsonl,.ndjson,.json,application/zip,application/json' multiple style='display:none'></label>" +
      "<button id='v535ImportBtn' class='btn green' style='padding:6px 10px;font-size:12px'>导入/更新</button>" +
      "<button id='v535BundledBtn' class='btn outline' style='padding:6px 10px;font-size:12px'>导入内置教材/基层包</button>" +
      "<button id='v535RefreshBtn' class='btn outline' style='padding:6px 10px;font-size:12px'>刷新状态</button>" +
      "</div>" +
      "<div id='v535Status' style='font-size:11.5px;color:#334155;margin-top:8px;white-space:pre-wrap'>读取中…</div>" +
      "<div id='v535Books' style='margin-top:8px;display:grid;gap:6px'></div>" +
      "<div id='v535Grass' style='margin-top:8px'></div>";
    var v535Footer = container.querySelector(".v541-modal-footer");
    if (v535Footer && v535Footer.parentNode === container) {
      try { container.insertBefore(panel, v535Footer); } catch (e) { container.appendChild(panel); }
    } else container.appendChild(panel);
    var statusEl = panel.querySelector("#v535Status");
    var booksEl = panel.querySelector("#v535Books");
    var grassEl = panel.querySelector("#v535Grass");

    function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    function render() {
      Promise.all([getSourceStatus(TB_KEY), getSourceStatus(GR_KEY), refreshRuntime()]).then(function (rs) {
        var tb = rs[0].sources || [], gr = rs[1].sources || [], st = rs[2];
        var extraIds = tb.map(function (x) { return x.bookId || x.id; }).filter(function (bid) { return bid && BOOK_IDS.indexOf(bid) < 0; });
        var allIds = BOOK_IDS.concat(extraIds);
        var blockedBooks = tb.filter(function (x) { return x.aiCitationEligible === false || (x.blockers && x.blockers.length) || x.errors > 0 || (x.parseStatus && x.parseStatus !== "ready"); });
        var aiReadyBooks = tb.filter(function (x) { return x.aiCitationEligible !== false && !(x.blockers && x.blockers.length); });
        statusEl.textContent = "教材记录 " + st.textbookCount + " 条；基层 DRG/DIP " + st.grassrootsCount + " 条（DRG " + st.drgCount + " / DIP " + st.dipCount + "）。可进入 AI 引用的教材来源 " + aiReadyBooks.length + " 本；需复核/不进入 AI 引用 " + blockedBooks.length + " 本。旧全量状态：" + st.fullDrgIcdStatus + "，未恢复。";
        booksEl.innerHTML = allIds.map(function (bid) {
          var meta = BOOK_META[bid] || {};
          var s = tb.filter(function (x) { return x.bookId === bid || x.id === bid; })[0];
          var title = (s && s.title) || meta.title || bid;
          var isbn = (s && s.isbn) || meta.isbn || "";
          var edition = (s && (s.edition || s.version)) || meta.edition || "";
          if (!s) return "<div style='font-size:11.5px;color:#8a98ab;border:1px dashed #cbd5e1;border-radius:8px;padding:6px'>" + esc(title) + " <span style='color:#94a3b8'>[" + esc(isbn) + "]</span>：未导入</div>";
          var blockers = Array.isArray(s.blockers) ? s.blockers : [];
          var blocked = s.aiCitationEligible === false || blockers.length || s.errors > 0 || (s.parseStatus && s.parseStatus !== "ready");
          var border = blocked ? "#f0b4b4" : "#d7e3f4";
          var bg = blocked ? "#fff7f7" : "#fff";
          var pillColor = blocked ? "#b42318" : "#177245";
          var pillText = blocked ? ("需复核 · " + esc(s.parseStatus || "partial")) : ("ready · " + (s.itemCount || 0) + "条");
          var mapping = s.chapterMappingConfidence ? ("章节映射 " + esc(s.chapterMappingConfidence)) : "";
          var toc = s.tocMissing ? "无TOC兜底" : (s.chapterPathSource ? "章节来源 " + esc(s.chapterPathSource) : "");
          var conflict = s.editionConflict ? "<div style='color:#92400e;background:#fff7e6;border:1px solid #f0d48a;border-radius:6px;padding:4px;margin:4px 0'>版次冲突：" + esc(typeof s.editionConflict === "string" ? s.editionConflict : JSON.stringify(s.editionConflict)) + "</div>" : "";
          var blockerHtml = blockers.length ? "<div style='color:#b42318;background:#fef3f2;border:1px solid #fecdca;border-radius:6px;padding:4px;margin:4px 0;white-space:normal'>blocker：" + blockers.map(esc).join("；") + "</div>" : "";
          var parserLine = [s.parserVersion, mapping, toc].filter(Boolean).join(" · ");
          return "<div style='border:1px solid " + border + ";border-radius:8px;padding:7px;background:" + bg + "'>" +
            "<div style='display:flex;justify-content:space-between;gap:8px;align-items:center'><b style='font-size:12px;color:#1e3a8a'>" + esc(title) + "</b>" +
            "<span style='font-size:11px;color:" + pillColor + "'>" + pillText + "</span></div>" +
            "<div style='font-size:10.5px;color:#64748b;margin:3px 0'>" + esc(edition ? ("第" + edition + "版") : "") + (isbn ? " · ISBN " + esc(isbn) : "") + (s.publisher ? " · " + esc(s.publisher) : "") + (s.publicationDate ? " · " + esc(s.publicationDate) : "") + "</div>" +
            (parserLine ? "<div style='font-size:10.5px;color:#64748b;margin:3px 0'>" + esc(parserLine) + (s.tocMissing ? "（目录页缺失，已用标题兜底，需人工抽查）" : "") + "</div>" : "") +
            conflict + blockerHtml +
            "<div style='font-size:10px;color:#94a3b8;margin:3px 0;word-break:break-all'>" + esc(s.fileHash || "") + "</div>" +
            "<div style='display:flex;gap:6px;margin-top:5px'><button data-v535-del-book='" + esc(bid) + "' class='btn outline' style='padding:3px 8px;font-size:11px'>删除/回滚备份</button></div></div>";
        }).join("");
        grassEl.innerHTML = gr.length ? gr.map(function (s) {
          return "<div style='border:1px solid #f0d48a;background:#fffaf0;border-radius:8px;padding:7px'><b style='font-size:12px;color:#92400e'>基层第一批子集</b> " +
            "<span style='font-size:11px;color:#7c5a12'>DRG " + (s.drgCount || 0) + " / DIP " + (s.dipCount || 0) + "，共 " + (s.itemCount || 0) + " 条</span>" +
            "<div style='font-size:10.5px;color:#64748b;margin:3px 0'>" + esc(s.fileHash || "") + "</div>" +
            "<button data-v535-del-grass class='btn outline' style='padding:3px 8px;font-size:11px'>删除基层包</button></div>";
        }).join("") : "<div style='font-size:11.5px;color:#8a98ab'>基层 DRG/DIP 未导入；不会显示为国家全量字典。</div>";
      }).catch(function (e) { statusEl.textContent = "状态读取失败：" + (e && e.message || e); });
    }
    panel.querySelector("#v535RefreshBtn").onclick = render;
    panel.querySelector("#v535BundledBtn").onclick = function () {
      var btn = this;
      btn.disabled = true;
      statusEl.textContent = "正在从安装包导入教材/基层知识库…";
      ensureBundledTextbook().then(function (r) {
        statusEl.textContent = "内置教材导入完成：" + ((r && (r.count || r.itemCount)) || "见下方书库") + " 条；重复来源按幂等规则跳过。";
        render();
      }).catch(function (e) {
        statusEl.textContent = "内置教材导入失败：" + ((e && e.message) || e) + "。可点“刷新状态”后重试，或手动选择 ZIP。";
        render();
      }).finally(function () { btn.disabled = false; });
    };
    if (!window.__v535LazyPanelBound) {
      window.__v535LazyPanelBound = true;
      window.addEventListener("v535:textbook-lazy-import", function () {
        setTimeout(function () {
          var panel = document.getElementById("v535PackagePanel");
          if (panel && panel.offsetParent !== null) {
            var btn = panel.querySelector("#v535BundledBtn");
            if (btn) btn.click();
          }
        }, 0);
      });
    }
    panel.querySelector("#v535ImportBtn").onclick = function () {
      var input = panel.querySelector("#v535PackageFile");
      var files = Array.prototype.slice.call(input.files || []);
      if (!files.length) { statusEl.textContent = "请先选择 ZIP 或 JSONL。"; return; }
      statusEl.textContent = "导入中…";
      Promise.all(files.map(importPackageFile)).then(function (results) {
        var errs = 0, blocked = 0;
        results.forEach(function (r) { errs += (r.parseErrors || []).length; (r.results || []).forEach(function (x) { if (x.blockers && x.blockers.length || x.errors > 0) blocked++; }); });
        statusEl.textContent = "导入完成：" + results.length + " 个文件；解析错误 " + errs + "；需复核书 " + blocked + " 本。已按 bookId/sourceId 幂等更新；重复 id/evidence 自动跳过。";
        input.value = ""; render();
      }).catch(function (e) { statusEl.textContent = "导入失败，未完成覆盖：" + (e && e.message || e); });
    };
    booksEl.addEventListener("click", function (e) {
      var bid = e.target.getAttribute && e.target.getAttribute("data-v535-del-book");
      if (!bid) return;
      if (!confirm("将备份并从本地中心库删除《" + bid + "》的已导入条目？可在控制台/备份键中恢复。")) return;
      deleteBook(bid).then(function (r) { render(); alert("已删除 " + r.deleted + " 条；备份键 " + r.backupKey); });
    });
    grassEl.addEventListener("click", function (e) {
      if (!e.target.hasAttribute || !e.target.hasAttribute("data-v535-del-grass")) return;
      if (!confirm("将备份并删除基层 DRG/DIP 子集？旧官方全量库仍保持下线，不会因此恢复。")) return;
      deleteGrassroots().then(function (r) { render(); alert("已删除 " + r.deleted + " 条；备份键 " + r.backupKey); });
    });
    render();
  }

  function findDataModalRoot() {
    var content = document.querySelector("#v531Modal > div");
    if (content) return content;
    var input = document.getElementById("v531CenterFile");
    if (!input) return null;
    var styled = input.closest('[role="dialog"],.modal,.Modal,[class*="modal"],[class*="Modal"]');
    if (styled) return styled;
    var el = input;
    while (el && el.parentElement && el.parentElement !== document.body) {
      var p = el.parentElement;
      var cs = window.getComputedStyle(p);
      if (p.querySelectorAll("button").length >= 3 && (cs.position === "fixed" || /overlay|mask|modal/i.test(p.className || ""))) return p;
      el = p;
    }
    return input.closest("div") || document.body;
  }
  function ensureDataPanel() {
    var root = findDataModalRoot();
    if (!root) return;
    var existing = document.getElementById("v535PackagePanel");
    if (existing && existing.parentElement !== root) {
      var footer = root.querySelector(".v541-modal-footer");
      if (footer && footer.parentNode === root) root.insertBefore(existing, footer);
      else root.appendChild(existing);
    }
    if (root.querySelector("#v535PackagePanel")) return;
    renderPanel(root);
  }
  function wrapDataModal() {
    if (window.__v535ModalWrapped) return;
    window.__v535ModalWrapped = true;
    try {
      var safe = window.__v531DataSafe;
      if (safe && typeof safe.openDataModal === "function" && !safe.__v535Wrapped) {
        var orig = safe.openDataModal;
        safe.openDataModal = function () {
          var m = orig.apply(this, arguments);
          setTimeout(ensureDataPanel, 30);
          return m;
        };
        safe.__v535Wrapped = true;
      }
    } catch (e) {}
    setInterval(ensureDataPanel, 700);
    if (window.MutationObserver) {
      new MutationObserver(function () { ensureDataPanel(); }).observe(document.body, { childList: true, subtree: true });
    }
    ensureDataPanel();
  }

  function installDropdownBanner() {
    if (window.__v535Observer) return;
    window.__v535Observer = new MutationObserver(function () {
      if (!window.__v534Grassroots || !window.__v534Grassroots.ready) return;
      document.querySelectorAll("[data-drop-for]").forEach(function (d) {
        if (d.style.display === "none" || d.querySelector(".v534-subset-banner")) return;
        var b = document.createElement("div");
        b.className = "v534-subset-banner";
        b.style.cssText = "padding:6px 10px;background:#fff7e6;border-bottom:1px solid #f0d48a;color:#8a5a00;font-size:11px;font-weight:700;position:sticky;top:0;z-index:2";
        b.textContent = "基层第一批子集：仅用于本批 DRG/DIP 候选，不是国家全量 DRG/ICD/ICD-9-CM-3 字典";
        d.insertBefore(b, d.firstChild);
      });
    });
    window.__v535Observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style"] });
  }

  var api = {
    version: VERSION,
    importPackageFile: importPackageFile,
    importBatch: importBatch,
    refreshRuntime: refreshRuntime,
    searchTextbooks: searchTextbooks,
    searchGrassroots: searchGrassroots,
    searchProcedures: function (q, limit) { return searchGrassroots(q, { limit: limit || 10 }).filter(function (x) { return x.procedureCodes && x.procedureCodes.length; }); },
    citationContext: citationContext,
    augmentChatPayload: augmentChatPayload,
    extractKeywords: extractKeywords,
    deleteBook: deleteBook,
    deleteGrassroots: deleteGrassroots,
    restoreBackup: restoreBackup,
    parsePackageFiles: parsePackageFiles,
    isTextbook: isTextbook,
    isGrassroots: isGrassroots,
    textbookBookId: textbookBookId,
    aiCitationEligible: aiCitationEligible,
    bookMeta: BOOK_META,
    sourceStatus: function () { return Promise.all([getSourceStatus(TB_KEY), getSourceStatus(GR_KEY)]); }
  };
  window.__v535DataImport = api;
  window.__v535TextbookGuard = api;
  window.__v534DataImport = api;
  window.__v534TextbookGuard = api;

  wrapDataModal(); installDropdownBanner(); installFetchCitationHook(); refreshRuntime().catch(function () {});
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { wrapDataModal(); installDropdownBanner(); installFetchCitationHook(); refreshRuntime().catch(function () {}); });
  else { wrapDataModal(); installDropdownBanner(); installFetchCitationHook(); refreshRuntime().catch(function () {}); }
})();


;

/* v536 ICD-10 医保2.0本地解析包增量层。
   仅在 v535 之后追加：不覆盖教材/基层包逻辑，不恢复旧全量 ICD/DRG 缓存。
   有效记录按 record_id 幂等入库；9 条异常记录进入独立待核对队列，
   经医生逐条确认前不进入编码联想、AI 引用或自动保存候选。 */
(function () {
  "use strict";

  var ICD_VERSION = "v536-icd10-medical-insurance-v2-20270101";
  var ICD_SOURCE = "icd10_medical_insurance_v2";
  var ICD_RECORD_TYPE = "icd10_medical_insurance_v2";
  var ICD_TITLE = "ICD-10 医保2.0解析包（待医生核对）";
  var ICD_KEY = "__v536_icd10_sources__";
  var REVIEW_KEY = "__v536_icd10_review_queue__";
  var BK_PREFIX = "__v534_delete_backups___icd10_medical_insurance_v2_";
  var BUNDLED_ICD_FILE = "icd10-medical-insurance-v2-20270101.zip";
  var BUNDLED_ICD_SHA256 = "e3de07ba70265398e661202c38fc447fff709f8b45a7a23dfef55debfdd1d8ee";
  var BUNDLED_TEXTBOOK_FILE = "textbook-grassroots-v2-14books-20270101.zip";
  var BUNDLED_TEXTBOOK_SHA256 = "3864689f12fdc3f131c647049e8899ae6e92043f49adb533bf28782b552d2e6f";
  var bundledImportStarted = false;
  var bundledImportPromise = null;
  var bundledTextbookPromise = null;
  var bundledTextbookStarted = false;
  var textbookImportError = "";
  var textbookReady = false;
  var textbookMissingHintShown = false;
  var bundledIcdReady = false;
  var bundledIcdStatus = null;
  var icdAdvancedOpen = false;
  var icdLastError = "";
  var icdImportProgress = { active: false, done: 0, total: 0, percent: 0, message: "" };
  var icdRenderAdvanced = null;
  var DB_NAME = "medrecord_v531_data_safe";
  var CENTER_STORE = "center";
  var KV_STORE = "kv";
  var CHUNK_SIZE = 1000;
  var SEARCH_LIMIT = 10;

  var state = {
    index: [],
    review: [],
    source: null,
    importing: false,
    lastResult: null
  };

  function nowIso() { return new Date().toISOString(); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function sha256Bytes(buf) {
    return crypto.subtle.digest("SHA-256", buf).then(function (digest) {
      return Array.from(new Uint8Array(digest)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
    });
  }
  function sha256Json(obj) {
    return sha256Bytes(new TextEncoder().encode(JSON.stringify(obj)));
  }
  function openDb() {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open(DB_NAME);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(CENTER_STORE)) db.createObjectStore(CENTER_STORE, { keyPath: "id" });
        if (!db.objectStoreNames.contains(KV_STORE)) db.createObjectStore(KV_STORE, { keyPath: "key" });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function idbTx(db, store, mode, fn) {
    return new Promise(function (resolve, reject) {
      var t = db.transaction(store, mode);
      var os = t.objectStore(store);
      var out;
      t.oncomplete = function () { resolve(out); };
      t.onerror = function () { reject(t.error); };
      t.onabort = function () { reject(t.error); };
      try { out = fn(os); } catch (e) { reject(e); }
    });
  }
  function idbGetKv(key) {
    return openDb().then(function (db) {
      return idbTx(db, KV_STORE, "readonly", function (os) {
        return new Promise(function (resolve, reject) {
          var r = os.get(key);
          r.onsuccess = function () { resolve(r.result ? r.result.value : null); };
          r.onerror = function () { reject(r.error); };
        });
      }).then(function (v) { db.close(); return v; });
    });
  }
  function idbSetKv(key, value) {
    return openDb().then(function (db) {
      return idbTx(db, KV_STORE, "readwrite", function (os) { os.put({ key: key, value: value, updatedAt: nowIso() }); })
        .then(function () { db.close(); });
    });
  }
  function idbDeleteKv(key) {
    return openDb().then(function (db) {
      return idbTx(db, KV_STORE, "readwrite", function (os) { os.delete(key); }).then(function () { db.close(); });
    });
  }
  function parseJsonl(text) {
    var rows = [], errors = [];
    String(text || "").split(/\r?\n/).forEach(function (line, idx) {
      if (!line.trim()) return;
      try { rows.push(JSON.parse(line)); }
      catch (e) { errors.push({ line: idx + 1, error: String(e && e.message || e) }); }
    });
    return { rows: rows, errors: errors };
  }
  function isIcdRecord(r) {
    return !!r && (
      r.source_dataset === ICD_SOURCE ||
      r.recordType === ICD_RECORD_TYPE ||
      (r.code_valid !== undefined && r.source_sha256 && (r.code || r.code_raw) &&
        (r.chapter_name || r.section_name || r.category_name || r.subcategory_name || r.diagnosis_name || r.name))
    );
  }
  function isIcdPackage(files) {
    return (files || []).some(function (f) {
      var n = String(f.name || "").toLowerCase();
      if (/icd10.*(jsonl|json)$/.test(n)) return true;
      if (n.endsWith(".json")) {
        var j = safeParse(f.text);
        return j && (j.dataset_id === ICD_SOURCE || j.datasetId === ICD_SOURCE || j.source_dataset === ICD_SOURCE);
      }
      if (n.endsWith(".jsonl")) {
        var first = String(f.text || "").split(/\r?\n/).find(Boolean) || "";
        return first.indexOf(ICD_SOURCE) >= 0 || first.indexOf("code_valid") >= 0 && first.indexOf("source_sha256") >= 0;
      }
      return false;
    });
  }
  function safeParse(text) { try { return JSON.parse(text); } catch (e) { return null; } }
  function chapterPathOf(r) {
    return [r.chapter_name, r.section_name, r.category_name, r.subcategory_name]
      .map(function (x) { return String(x || "").trim(); }).filter(Boolean).join(" / ");
  }
  function activeName(r) {
    return String(r.name || r.diagnosis_name || r.subcategory_name || "").trim();
  }
  function normalizeIcdRow(r, meta) {
    var name = activeName(r);
    if (r.code_valid !== true || !name) return null;
    var chapterPath = chapterPathOf(r);
    var sourceSha = r.source_sha256 || (meta && meta.sourceSha256) || "";
    var id = String(r.record_id || "");
    if (!id) throw new Error("ICD 记录缺少 record_id");
    var data = Object.assign({}, r, {
      recordType: ICD_RECORD_TYPE,
      sourceId: ICD_SOURCE,
      sourceDataset: ICD_SOURCE,
      chapterPath: chapterPath,
      chapter: r.chapter_name || "",
      section: r.section_name || "",
      category: r.category_name || "",
      subcategory: r.subcategory_name || "",
      name: name,
      diagnosisName: r.diagnosis_name || name,
      code: String(r.code || ""),
      sourcePage: r.source_page,
      sourceSha256: sourceSha,
      evidenceHash: sourceSha + ":" + id,
      importStatus: "valid_imported_pending_doctor_check",
      doctorReviewRequired: true,
      aiCitationEligible: true
    });
    return {
      id: id,
      record_id: id,
      recordType: ICD_RECORD_TYPE,
      sourceId: ICD_SOURCE,
      sourceDataset: ICD_SOURCE,
      code: data.code,
      codeRaw: r.code_raw || "",
      name: name,
      diagnosisName: data.diagnosisName,
      chapterPath: chapterPath,
      chapterName: r.chapter_name || "",
      sectionName: r.section_name || "",
      categoryName: r.category_name || "",
      subcategoryName: r.subcategory_name || "",
      sourcePage: r.source_page,
      sourceSha256: sourceSha,
      evidenceHash: data.evidenceHash,
      importStatus: data.importStatus,
      doctorReviewRequired: true,
      aiCitationEligible: true,
      importedAt: nowIso(),
      data: data
    };
  }
  function normalizeReviewRow(r) {
    return Object.assign({}, r, {
      reviewId: String(r.record_id || ("review-" + Date.now() + "-" + Math.random().toString(16).slice(2))),
      recordType: ICD_RECORD_TYPE + "_review",
      sourceId: ICD_SOURCE,
      reviewStatus: "pending_doctor_confirmation",
      doctorReviewRequired: true,
      aiCitationEligible: false,
      queuedAt: nowIso()
    });
  }
  function indexFromRow(row) {
    var d = row.data || row;
    return {
      id: row.id,
      record_id: row.record_id || d.record_id,
      code: d.code || row.code || "",
      codeRaw: d.code_raw || "",
      name: d.name || row.name || "",
      diagnosisName: d.diagnosisName || "",
      chapterPath: d.chapterPath || "",
      chapterName: d.chapter_name || "",
      sectionName: d.section_name || "",
      categoryName: d.category_name || "",
      subcategoryName: d.subcategory_name || "",
      sourcePage: d.sourcePage || d.source_page || null
    };
  }
  function rebuildIndexFromRows(rows) {
    state.index = rows.filter(function (r) {
      var d = r.data || {};
      return r.sourceId === ICD_SOURCE || d.sourceId === ICD_SOURCE || d.recordType === ICD_RECORD_TYPE;
    }).map(indexFromRow);
  }
  function cursorIcdRows(db, mode, onRow) {
    return new Promise(function (resolve, reject) {
      var t = db.transaction(CENTER_STORE, mode);
      var os = t.objectStore(CENTER_STORE);
      var req = os.openCursor();
      t.oncomplete = function () { resolve(); };
      t.onerror = function () { reject(t.error); };
      t.onabort = function () { reject(t.error); };
      req.onsuccess = function (e) {
        var cursor = e.target.result;
        if (!cursor) return;
        var row = cursor.value;
        var d = row.data || {};
        if (row.sourceId === ICD_SOURCE || d.sourceId === ICD_SOURCE || d.recordType === ICD_RECORD_TYPE) onRow(cursor, row);
        cursor.continue();
      };
      req.onerror = function () { reject(req.error); };
    });
  }
  function loadIcdRows() {
    return openDb().then(function (db) {
      var rows = [];
      return cursorIcdRows(db, "readonly", function (cursor, row) { rows.push(row); })
        .then(function () { db.close(); rebuildIndexFromRows(rows); return rows; });
    });
  }
  function putRowsChunked(rows, onProgress) {
    var total = rows.length, done = 0, db = null;
    function chunk(i) {
      if (i >= total) return Promise.resolve(done);
      var part = rows.slice(i, i + CHUNK_SIZE);
      return idbTx(db, CENTER_STORE, "readwrite", function (os) {
        part.forEach(function (r) { os.put(r); });
      }).then(function () {
        done += part.length;
        if (onProgress) onProgress({ done: done, total: total, percent: Math.round(done * 100 / total) });
        return chunk(i + CHUNK_SIZE);
      });
    }
    return openDb().then(function (openedDb) {
      db = openedDb;
      return chunk(0);
    }).finally(function () {
      if (db) db.close();
    });
  }
  function backupAndClearIcd(backupKey) {
    return openDb().then(function (db) {
      var removed = [];
      return cursorIcdRows(db, "readwrite", function (cursor, row) {
        removed.push(row);
        cursor.delete();
      }).then(function () { db.close(); return removed; });
    }).then(function (rows) {
      return sha256Json({ rows: rows }).then(function (hash) {
        return idbSetKv(backupKey, { backupKey: backupKey, sourceId: ICD_SOURCE, backedUpAt: nowIso(), rowCount: rows.length, rows: rows, backupHash: hash })
          .then(function () { return { rows: rows, hash: hash }; });
      });
    });
  }
  function saveSourceStatus(meta) {
    return idbGetKv(ICD_KEY).catch(function () { return null; }).then(function (old) {
      var prev = old && old.value ? old.value : {};
      var source = Object.assign({}, prev, meta, {
        id: ICD_SOURCE,
        sourceId: ICD_SOURCE,
        datasetId: ICD_SOURCE,
        title: ICD_TITLE,
        recordType: ICD_RECORD_TYPE,
        updatedAt: nowIso()
      });
      return idbSetKv(ICD_KEY, source).then(function () { return source; });
    });
  }
  function getSourceStatus() {
    return idbGetKv(ICD_KEY).catch(function () { return null; }).then(function (v) { return v || null; });
  }
  function getReviewQueue() {
    return idbGetKv(REVIEW_KEY).catch(function () { return []; }).then(function (v) {
      state.review = Array.isArray(v) ? v : (v && Array.isArray(v.rows) ? v.rows : []);
      return state.review;
    });
  }
  function saveReviewQueue() {
    return idbSetKv(REVIEW_KEY, state.review);
  }

  function extractFiles(file) {
    if (window.__v532TextbookGuard && typeof window.__v532TextbookGuard.extractZipTextFiles === "function" && /\.zip$/i.test(file.name)) {
      return window.__v532TextbookGuard.extractZipTextFiles(file);
    }
    return file.text().then(function (text) { return [{ name: file.name, text: text }]; });
  }
  function parseIcdFiles(files) {
    var active = [], review = [], parseErrors = [], manifest = null, sourceSha256 = "", sourcePages = null;
    files.forEach(function (f) {
      var name = String(f.name || "");
      var lower = name.toLowerCase();
      if (lower.endsWith("manifest.json") || lower.endsWith("manifest")) {
        var mj = safeParse(f.text);
        if (mj && (mj.dataset_id === ICD_SOURCE || mj.datasetId === ICD_SOURCE || mj.source_dataset === ICD_SOURCE || String(mj.packageId || "").indexOf("icd10") >= 0)) {
          manifest = mj;
          sourceSha256 = mj.source_sha256 || sourceSha256;
          sourcePages = mj.source_pages || sourcePages;
        }
      }
      if (!lower.endsWith(".jsonl") && !lower.endsWith(".ndjson")) return;
      var parsed = parseJsonl(f.text);
      parseErrors.push.apply(parseErrors, parsed.errors.map(function (e) { return Object.assign({ file: name }, e); }));
      parsed.rows.forEach(function (r) {
        if (!isIcdRecord(r)) return;
        var isReview = r.import_status === "review" || r.code_valid === false ||
          (Array.isArray(r.validation_issues) && r.validation_issues.length > 0);
        if (isReview) {
          review.push(normalizeReviewRow(r));
        } else {
          var row = normalizeIcdRow(r, { sourceSha256: sourceSha256 });
          if (row) active.push(row);
        }
      });
    });
    var seen = {}, deduped = [];
    active.forEach(function (r) {
      if (seen[r.id]) return;
      seen[r.id] = true;
      deduped.push(r);
    });
    var reviewSeen = {};
    review = review.filter(function (r) {
      var key = r.record_id || r.reviewId;
      if (reviewSeen[key]) return false;
      reviewSeen[key] = true;
      return true;
    });
    return { active: deduped, review: review, parseErrors: parseErrors, manifest: manifest, sourceSha256: sourceSha256, sourcePages: sourcePages };
  }

  async function importIcdPackage(file, opts) {
    opts = opts || {};
    state.importing = true;
    var startedAt = Date.now();
    try {
      var zipHash = await sha256Bytes(await file.arrayBuffer());
      var files = await extractFiles(file);
      if (!isIcdPackage(files)) throw new Error("未识别为 ICD-10 医保2.0数据包");
      var parsed = parseIcdFiles(files);
      if (!parsed.active.length && !parsed.review.length) throw new Error("ICD 数据包没有可导入记录");
      var backupKey = BK_PREFIX + Date.now();
      var backup;
      try {
        backup = await backupAndClearIcd(backupKey);
      } catch (e) {
        if (/NotFound|No such|未找到/.test(String(e && e.message || e))) backup = { rows: [], hash: null };
        else throw e;
      }
      var imported = await putRowsChunked(parsed.active, opts.onProgress);
      state.index = parsed.active.map(indexFromRow);
      state.review = parsed.review;
      await saveReviewQueue();
      var codes = {};
      parsed.active.forEach(function (r) { codes[r.code] = (codes[r.code] || 0) + 1; });
      var duplicateCodeCount = Object.keys(codes).filter(function (c) { return codes[c] > 1; }).length;
      var source = {
        title: ICD_TITLE,
        status: "active_pending_doctor_review",
        importStatus: "valid_imported_pending_doctor_check",
        itemCount: imported,
        recordCount: imported,
        codeCount: Object.keys(codes).length,
        duplicateCodeCount: duplicateCodeCount,
        reviewCount: parsed.review.length,
        reviewQueueCount: parsed.review.length,
        parseErrorCount: parsed.parseErrors.length,
        skippedNameCount: 0,
        sourceSha256: parsed.sourceSha256 || (parsed.manifest && parsed.manifest.source_sha256) || "",
        zipSha256: zipHash,
        sourcePages: parsed.sourcePages || (parsed.manifest && parsed.manifest.source_pages) || null,
        sourceUrl: "https://aka.doubaocdn.com/s/lcyZAVWWoT",
        sourceFile: file.name,
        bundled: opts.bundled === true,
        parserVersion: (parsed.manifest && parsed.manifest.parser_version) || "icd10-mi-v2-parser-1.0.0",
        datasetVersion: (parsed.manifest && parsed.manifest.version) || "2.0",
        manifest: parsed.manifest,
        warnings: [
          "ICD-10 医保2.0解析包；不是 DRG/DIP 分组、ICD-9-CM-3 手术操作、收费或药品目录。",
          "导入条目仅用于本地编码核对/联想；不自动保存诊断编码，最终编码与诊断由医生确认。",
          parsed.review.length + " 条异常记录在待核对队列，未进入联想、AI引用或编码候选。"
        ],
        blockers: [],
        aiCitationEligible: true,
        doctorReviewRequired: true,
        backupKey: backupKey,
        backupRowCount: backup.rows.length,
        importedAt: nowIso(),
        elapsedMs: Date.now() - startedAt
      };
      await saveSourceStatus(source);
      state.source = source;
      state.lastResult = { ok: true, imported: imported, reviewCount: parsed.review.length, backupKey: backupKey, source: source, parseErrors: parsed.parseErrors.slice(0, 20) };
      return state.lastResult;
    } finally {
      state.importing = false;
    }
  }

  function searchIcd10(query, opts) {
    opts = opts || {};
    var q = String(query || "").trim().toLowerCase();
    if (!q) return [];
    var hits = [];
    state.index.forEach(function (r) {
      if (hits.length >= (opts.limit || SEARCH_LIMIT)) return;
      var hay = [r.code, r.codeRaw, r.name, r.diagnosisName, r.chapterPath, r.chapterName, r.sectionName, r.categoryName, r.subcategoryName]
        .join(" ").toLowerCase();
      if (hay.indexOf(q) < 0) return;
      var score = 1;
      if (String(r.code || "").toLowerCase().indexOf(q) === 0) score += 10;
      if (String(r.name || r.diagnosisName || "").toLowerCase().indexOf(q) >= 0) score += 5;
      if (r.chapterPath && r.chapterPath.toLowerCase().indexOf(q) >= 0) score += 1;
      hits.push({
        score: score,
        recordType: ICD_RECORD_TYPE,
        sourceId: ICD_SOURCE,
        code: r.code,
        codeRaw: r.codeRaw,
        name: r.name,
        diagnosisName: r.diagnosisName,
        chapterPath: r.chapterPath,
        sourcePage: r.sourcePage,
        doctorReviewRequired: true,
        scopeLabel: "ICD-10 医保2.0解析包，待医生核对；不自动写入编码"
      });
    });
    return hits.sort(function (a, b) { return b.score - a.score; }).slice(0, opts.limit || SEARCH_LIMIT);
  }
  function citationContext(query, limit) {
    return searchIcd10(query, { limit: limit || 3 }).map(function (h) {
      return "【ICD-10 医保2.0解析包·待医生核对·p" + (h.sourcePage || "?") + "】" +
        (h.code || "") + " " + (h.name || h.diagnosisName || "") +
        (h.chapterPath ? "（" + h.chapterPath + "）" : "") +
        "；同 code 多名称/dagger/扩展码需医生确认，不自动编码或替代诊断。";
    });
  }

  function deleteIcd10() {
    var backupKey = BK_PREFIX + Date.now();
    var sourceSnapshot = null;
    return backupAndClearIcd(backupKey).then(function (backup) {
      var reviewBackupKey = backupKey + "_review";
      return getSourceStatus().then(function (source) {
        sourceSnapshot = source;
        return idbSetKv(reviewBackupKey, { rows: state.review, backedUpAt: nowIso() }).catch(function () {});
      }).then(function () {
        return idbSetKv(backupKey + "_source", sourceSnapshot).catch(function () {});
      }).then(function () {
        return idbDeleteKv(ICD_KEY).then(function () { return idbDeleteKv(REVIEW_KEY); });
      }).then(function () {
        state.index = []; state.review = []; state.source = null;
        bundledIcdReady = false;
        bundledIcdStatus = null;
        bundledImportPromise = null;
        bundledImportStarted = false;
        icdLastError = "";
        icdImportProgress = { active: false, done: 0, total: 0, percent: 0, message: "" };
        try {
          if (typeof updateIcdState === "function") updateIcdState();
          if (window.__v541UpdateCenter && typeof window.__v541UpdateCenter.refreshMedicalModuleState === "function") {
            window.__v541UpdateCenter.refreshMedicalModuleState().catch(function () {});
          }
        } catch (e) {}
        return { deleted: backup.rows.length, backupKey: backupKey, reviewBackupKey: reviewBackupKey, sourceBackupKey: backupKey + "_source" };
      });
    });
  }
  function restoreIcd10Backup(backupKey) {
    return idbGetKv(backupKey).then(function (backup) {
      if (!backup || !Array.isArray(backup.rows)) throw new Error("ICD 备份不存在或已损坏");
      var expected = backup.backupHash;
      if (expected) {
        return sha256Json({ rows: backup.rows }).then(function (actual) {
          if (actual !== expected) throw new Error("ICD 备份哈希校验失败，已拒绝恢复");
          return backup;
        });
      }
      return backup;
    }).then(function (backup) {
      return backupAndClearIcd(backupKey + "_restore_tmp").catch(function () { return { rows: [] }; }).then(function () {
        return putRowsChunked(backup.rows, function () {});
      }).then(function () {
        return idbGetKv(backupKey + "_source").then(function (sourceBefore) {
          if (sourceBefore) return saveSourceStatus(sourceBefore);
          return null;
        });
      }).then(function () {
        return idbGetKv(backupKey + "_review").then(function (reviewBackup) {
          if (reviewBackup && Array.isArray(reviewBackup.rows)) {
            state.review = reviewBackup.rows;
            return saveReviewQueue();
          }
        });
      }).then(function () {
        return loadIcdRows();
      }).then(function () {
        return { restored: backup.rows.length, backupKey: backupKey };
      });
    });
  }
  function confirmReview(recordId) {
    var idx = state.review.findIndex(function (r) { return (r.record_id || r.reviewId) === recordId; });
    if (idx < 0) throw new Error("待核对记录不存在");
    var review = state.review[idx];
    var row = normalizeIcdRow(Object.assign({}, review, { code_valid: true, import_status: "doctor_confirmed_review" }), { sourceSha256: review.source_sha256 });
    if (!row) throw new Error("该记录仍缺少可用名称，不能确认入库");
    row.doctorConfirmed = true;
    row.importStatus = "doctor_confirmed_pending_code_check";
    row.aiCitationEligible = true;
    return openDb().then(function (db) {
      return idbTx(db, CENTER_STORE, "readwrite", function (os) { os.put(row); }).then(function () { db.close(); });
    }).then(function () {
      state.review.splice(idx, 1);
      return saveReviewQueue();
    }).then(function () { return loadIcdRows(); })
      .then(function () { return saveSourceStatus(Object.assign({}, state.source, { reviewCount: state.review.length, reviewQueueCount: state.review.length, itemCount: state.index.length, recordCount: state.index.length })); })
      .then(function () { return { confirmed: 1, recordId: recordId }; });
  }
  function rejectReview(recordId) {
    state.review = state.review.filter(function (r) { return (r.record_id || r.reviewId) !== recordId; });
    return saveReviewQueue().then(function () { return { rejected: 1 }; });
  }

  function modalRoot() {
    var content = document.querySelector("#v531Modal > div");
    if (content) return content;
    var v535 = document.getElementById("v535PackagePanel");
    if (v535 && v535.parentElement) return v535.parentElement;
    var input = document.getElementById("v531CenterFile");
    if (!input) return null;
    var styled = input.closest('[role="dialog"],.modal,.Modal,[class*="modal"],[class*="Modal"]');
    if (styled) return styled;
    var el = input;
    while (el && el.parentElement && el.parentElement !== document.body) {
      var p = el.parentElement;
      var cs = window.getComputedStyle(p);
      if (p.querySelectorAll("button").length >= 3 && (cs.position === "fixed" || /overlay|mask|modal/i.test(p.className || ""))) return p;
      el = p;
    }
    return input.closest("div") || null;
  }
  function icdIsImporting() {
    return !!(bundledImportStarted || bundledImportPromise || (icdImportProgress && icdImportProgress.active));
  }
  function icdSourceReady(s) {
    s = s || state.source || bundledIcdStatus;
    return !!(s && s.itemCount > 0);
  }
  function icdSourceCount(s) {
    s = s || state.source || bundledIcdStatus;
    return s && s.itemCount ? Number(s.itemCount) : (state.index ? state.index.length : 0);
  }
  function icdModel() {
    var s = state.source || bundledIcdStatus;
    var count = icdSourceCount(s);
    if (icdIsImporting()) {
      var pct = Math.max(0, Math.min(100, Math.round(icdImportProgress.percent || 0)));
      return {
        key: "loading",
        title: "正在首次导入内置 ICD 包，请稍候",
        detail: icdImportProgress.message || ("正在校验 ZIP 并分批写入本地 IndexedDB；已处理 " + (icdImportProgress.done || 0) + "/" + (icdImportProgress.total || 0) + " 条。"),
        percent: pct,
        done: icdImportProgress.done || 0,
        total: icdImportProgress.total || 0
      };
    }
    if (count > 0) {
      var review = s && s.reviewCount ? "；待核对 " + s.reviewCount + " 条" : (state.review && state.review.length ? "；待核对 " + state.review.length + " 条" : "");
      var bundled = !!(s && (s.bundled === true || s.zipSha256 === BUNDLED_ICD_SHA256));
      return {
        key: "success",
        title: bundled ? "✓ ICD-10 医保2.0 已内置导入" : "✓ ICD-10 本地包已导入",
        detail: count.toLocaleString() + " 条诊断编码可用于本地检索与联想" + review + "；不自动保存编码。"
      };
    }
    var err = icdLastError || window.__v536BundledIcdError || "";
    if (err) {
      return {
        key: "error",
        title: "内置 ICD 包导入失败，当前未显示为已导入",
        detail: "错误摘要：" + String(err).slice(0, 220) + "。系统会在后台自动重试，无需额外操作。"
      };
    }
    return {
      key: "empty",
      title: "ICD-10 医保2.0包等待自动导入",
      detail: "启动后会通过安装包原生资源通道自动读取并导入；失败时后台自动重试。此处仅显示只读状态和错误摘要。"
    };
  }
  function icdStateHtml(m) {
    var actions = "";
    if (m.key === "loading") {
      actions =
        '<div id="v536IcdStateProgress" style="height:8px;border-radius:999px;background:#dbeafe;overflow:hidden;margin-top:10px">' +
          '<div id="v536IcdStateBar" style="height:100%;width:' + m.percent + '%;background:#2563eb;border-radius:999px;transition:width .2s ease"></div>' +
        '</div>';
    }
    return '<div id="v536IcdStateCard" class="is-' + m.key + '">' +
      '<div id="v536IcdStateTitle">' + esc(m.title) + '</div>' +
      '<div id="v536IcdStateDetail">' + esc(m.detail) + '</div>' +
      actions +
    '</div>';
  }
  function updateIcdState() {
    var panel = document.getElementById("v536IcdPanel");
    var stateEl = panel && panel.querySelector("#v536IcdState");
    if (!panel || !stateEl) return;
    var m = icdModel();
    var sig = JSON.stringify([m.key, m.title, m.detail, m.percent, m.done, m.total, icdAdvancedOpen, !!state.source, state.review.length]);
    if (stateEl.dataset.sig !== sig) {
      stateEl.dataset.sig = sig;
      stateEl.innerHTML = icdStateHtml(m);
      var retryBtn = stateEl.querySelector("#v536IcdRetryBtn");
      if (retryBtn) retryBtn.addEventListener("click", function () {
        retryBundledIcd().catch(function () { /* 错误状态已由 updateIcdState 展示，避免事件处理器产生未处理 rejection */ });
      });
      var fileBtn = stateEl.querySelector("#v536IcdCompactFileBtn");
      if (fileBtn) fileBtn.addEventListener("click", function () {
        var input = panel.querySelector("#v536IcdFile");
        if (input) input.click();
      });
      var toggleBtn = stateEl.querySelector("#v536IcdAdvancedToggle");
      if (toggleBtn) toggleBtn.addEventListener("click", function () {
        icdAdvancedOpen = !icdAdvancedOpen;
        updateIcdState();
        if (icdAdvancedOpen && typeof icdRenderAdvanced === "function") icdRenderAdvanced();
      });
    } else if (m.key === "loading") {
      var bar = stateEl.querySelector("#v536IcdStateBar");
      if (bar) bar.style.width = m.percent + "%";
    }
    var advanced = panel.querySelector("#v536IcdAdvanced");
    if (advanced) advanced.hidden = !icdAdvancedOpen;
  }
  function renderPanel() {
    var root = modalRoot();
    if (!root) return;
    var existingIcd = document.getElementById("v536IcdPanel");
    if (existingIcd && existingIcd.parentElement !== root) {
      var icdFooter = root.querySelector(".v541-modal-footer");
      if (icdFooter && icdFooter.parentNode === root) root.insertBefore(existingIcd, icdFooter);
      else root.appendChild(existingIcd);
    }
    if (root.querySelector("#v536IcdPanel")) {
      updateIcdState();
      return;
    }
    var panel = document.createElement("div");
    panel.id = "v536IcdPanel";
    panel.style.cssText = "margin-top:10px;border:1px solid #b7d7c5;border-radius:14px;padding:14px;background:#fff";
    panel.innerHTML =
      '<div id="v536IcdState"></div>' +
      '<div id="v536IcdAdvanced" hidden>' +
      "<b style='font-size:13px;color:#176b4a'>v536 ICD-10 医保2.0解析包</b>" +
      "<div style='font-size:11.5px;color:#476357;margin:4px 0 8px'>ICD-10 诊断编码字典解析包，<b>待医生核对</b>；不是 DRG/DIP、ICD-9-CM-3 手术、收费或药品目录。默认仅导入 code_valid=true 且名称可用记录；9 条异常进入待核对队列，不自动编码、不自动保存候选。</div>" +
      "<div style='display:flex;gap:8px;flex-wrap:wrap;align-items:center'>" +
      "<label class='btn outline' style='padding:6px 10px;font-size:12px'>选择 ICD ZIP/JSONL<input id='v536IcdFile' type='file' accept='.zip,.jsonl,.ndjson,.json,application/zip,application/json' multiple style='display:none'></label>" +
      "<button id='v536IcdImportBtn' class='btn green' style='padding:6px 10px;font-size:12px'>导入/更新 ICD</button>" +
      "<button id='v536IcdRefreshBtn' class='btn outline' style='padding:6px 10px;font-size:12px'>刷新</button>" +
      "<button id='v536IcdDeleteBtn' class='btn outline' style='padding:6px 10px;font-size:12px'>删除/回滚</button>" +
      "</div>" +
      "<div id='v536IcdProgress' style='display:none;height:6px;background:#d9e8df;border-radius:4px;margin:8px 0;overflow:hidden'><div id='v536IcdBar' style='height:100%;width:0;background:#16a34a'></div></div>" +
      "<div id='v536IcdStatus' style='font-size:11.5px;color:#334155;margin-top:8px;white-space:pre-wrap'>读取中…</div>" +
      "<div style='display:flex;gap:6px;margin-top:8px'><input id='v536IcdSearch' placeholder='输入编码/诊断名核对，如 脑梗死、I63' style='flex:1;min-width:0;border:1px solid #cbd5e1;border-radius:8px;padding:6px 8px;font-size:12px'><button id='v536IcdSearchBtn' class='btn outline' style='padding:6px 10px;font-size:12px'>搜索</button></div>" +
      "<div id='v536IcdResults' style='margin-top:8px'></div>" +
      "<div id='v536IcdReview' style='margin-top:10px'></div>" +
      "</div>";
    var v535 = root.querySelector("#v535PackagePanel");
    var footer = root.querySelector(".v541-modal-footer");
    var inserted = false;
    if (v535 && v535.parentNode === root) {
      var anchor = v535.nextSibling;
      if (anchor && anchor.parentNode === root) {
        try { root.insertBefore(panel, anchor); inserted = true; } catch (e) {}
      }
    }
    if (!inserted && footer && footer.parentNode === root) {
      try { root.insertBefore(panel, footer); inserted = true; } catch (e) {}
    }
    if (!inserted) root.appendChild(panel);

    var statusEl = panel.querySelector("#v536IcdStatus");
    var progress = panel.querySelector("#v536IcdProgress");
    var bar = panel.querySelector("#v536IcdBar");
    var resultsEl = panel.querySelector("#v536IcdResults");
    var reviewEl = panel.querySelector("#v536IcdReview");

    function renderResults(q) {
      var hits = q ? searchIcd10(q, { limit: 8 }) : [];
      resultsEl.innerHTML = hits.length ? hits.map(function (h) {
        return "<div style='border:1px solid #d7e3dc;border-radius:8px;padding:6px;margin:5px 0;background:#fff'>" +
          "<b style='font-size:12px;color:#14532d'>" + esc(h.code) + " " + esc(h.name) + "</b>" +
          "<div style='font-size:10.5px;color:#64748b;margin-top:2px'>" + esc(h.chapterPath) + " · p" + esc(h.sourcePage) + "</div>" +
          "<div style='font-size:10px;color:#92400e;margin-top:3px'>待医生核对；仅检索展示，不自动写入诊断编码。</div></div>";
      }).join("") : "<div style='font-size:11px;color:#8a98ab'>输入编码或诊断名后显示本地核对结果。</div>";
    }
    function renderReview() {
      if (!state.review.length) { reviewEl.innerHTML = ""; return; }
      reviewEl.innerHTML = "<b style='font-size:12px;color:#92400e'>待核对队列（" + state.review.length + "）：确认前不进入联想/AI/编码候选</b>" +
        state.review.map(function (r) {
          return "<div style='border:1px solid #f0d48a;background:#fffaf0;border-radius:8px;padding:7px;margin-top:6px'>" +
            "<div style='font-size:11.5px;color:#7c2d12'><b>" + esc(r.code || r.code_raw || "异常编码") + "</b> " + esc(r.name || "") + "</div>" +
            "<div style='font-size:10.5px;color:#64748b;margin:3px 0'>p" + esc(r.source_page) + " · " + esc((r.validation_issues || []).join(",")) + "</div>" +
            "<div style='display:flex;gap:6px'><button data-v536-confirm='" + esc(r.record_id) + "' class='btn green' style='padding:3px 8px;font-size:11px'>逐条确认入库</button>" +
            "<button data-v536-reject='" + esc(r.record_id) + "' class='btn outline' style='padding:3px 8px;font-size:11px'>移出队列</button></div></div>";
        }).join("");
    }
    function renderAdvanced() {
      Promise.all([getSourceStatus(), getReviewQueue(), loadIcdRows()]).then(function (rs) {
        var s = rs[0], q = rs[1];
        state.source = s; state.review = q;
        var count = icdSourceCount(s);
        if (count > 0) {
          bundledIcdReady = true;
          bundledIcdStatus = s || { itemCount: count };
        } else {
          bundledIcdReady = false;
          bundledIcdStatus = null;
        }
        if (s && s.itemCount > 0) {
          statusEl.textContent = "已导入 " + (s.itemCount || state.index.length) + " 条；唯一编码 " + (s.codeCount || "-") +
            "；同码多名称/扩展码保留 " + (s.duplicateCodeCount || 0) + " 组；待核对 " + (s.reviewCount || q.length) +
            " 条；来源页 " + (s.sourcePages || "-") + "；解析器 " + (s.parserVersion || "-") +
            "。\n来源哈希：" + (s.sourceSha256 || "-") + "\nZIP哈希：" + (s.zipSha256 || "-") +
            "\n状态：" + (s.importStatus || s.status || "-") + "；旧全量 DRG/ICD 缓存仍保持下线，未恢复。";
        } else {
          statusEl.textContent = "当前无已导入来源。可使用上方内置重试，或手动选择已校验 ZIP/JSONL；9 条异常记录会进入待核对队列。";
        }
        renderReview();
        renderResults(panel.querySelector("#v536IcdSearch").value);
        updateIcdState();
        if (typeof refreshHomeWorkbench === "function") refreshHomeWorkbench();
      }).catch(function (e) {
        statusEl.textContent = "ICD 状态读取失败：" + (e && e.message || e);
        updateIcdState();
      });
    }
    icdRenderAdvanced = renderAdvanced;
    panel.querySelector("#v536IcdImportBtn").onclick = function () {
      var input = panel.querySelector("#v536IcdFile");
      var files = Array.prototype.slice.call(input.files || []);
      if (!files.length) { statusEl.textContent = "请先选择 ICD ZIP 或 JSONL。"; return; }
      progress.style.display = "block"; bar.style.width = "0%";
      statusEl.textContent = "正在分批写入 IndexedDB…";
      icdImportProgress = { active: true, done: 0, total: 0, percent: 0, message: "正在手动导入 ICD 包…" };
      updateIcdState();
      importIcdPackage(files[0], {
        onProgress: function (p) {
          bar.style.width = p.percent + "%";
          statusEl.textContent = "写入中 " + p.done + "/" + p.total + "（" + p.percent + "%）";
          icdImportProgress.done = p.done;
          icdImportProgress.total = p.total;
          icdImportProgress.percent = p.percent;
          updateIcdState();
        }
      }).then(function (r) {
        progress.style.display = "none"; input.value = "";
        icdImportProgress.active = false;
        statusEl.textContent = "导入完成：" + r.imported + " 条；待核对 " + r.reviewCount + " 条；备份键 " + r.backupKey + "。";
        renderAdvanced();
      }).catch(function (e) {
        progress.style.display = "none";
        icdImportProgress.active = false;
        statusEl.textContent = "ICD 导入失败，未宣称成功：" + (e && e.message || e);
        updateIcdState();
      });
    };
    panel.querySelector("#v536IcdRefreshBtn").onclick = renderAdvanced;
    panel.querySelector("#v536IcdDeleteBtn").onclick = function () {
      if (!confirm("将备份并删除 ICD-10 医保2.0本地条目？备份带 SHA256 校验，可通过 restoreIcd10Backup 恢复。")) return;
      deleteIcd10().then(function (r) {
        bundledIcdReady = false;
        bundledIcdStatus = null;
        bundledImportPromise = null;
        bundledImportStarted = false;
        icdLastError = "";
        icdImportProgress = { active: false, done: 0, total: 0, percent: 0, message: "" };
        icdAdvancedOpen = false;
        state.source = null; state.index = []; state.review = [];
        renderAdvanced();
        updateIcdState();
        if (typeof refreshHomeWorkbench === "function") refreshHomeWorkbench();
        alert("已删除 " + r.deleted + " 条；备份键 " + r.backupKey);
      })
        .catch(function (e) { alert("删除失败：" + (e && e.message || e)); });
    };
    panel.querySelector("#v536IcdSearchBtn").onclick = function () { renderResults(panel.querySelector("#v536IcdSearch").value); };
    panel.querySelector("#v536IcdSearch").addEventListener("keydown", function (e) { if (e.key === "Enter") renderResults(e.target.value); });
    reviewEl.addEventListener("click", function (e) {
      var confirmId = e.target.getAttribute && e.target.getAttribute("data-v536-confirm");
      var rejectId = e.target.getAttribute && e.target.getAttribute("data-v536-reject");
      if (confirmId) confirmReview(confirmId).then(renderAdvanced).catch(function (err) { alert(err.message || err); });
      if (rejectId) rejectReview(rejectId).then(renderAdvanced);
    });
    renderAdvanced();
    updateIcdState();
  }
  function ensurePanel() {
    var root = modalRoot();
    if (!root) return;
    if (document.getElementById("v536IcdPanel")) {
      updateIcdState();
      return;
    }
    renderPanel();
  }
  function retryBundledIcd() {
    if (bundledImportPromise) return bundledImportPromise;
    icdLastError = "";
    icdImportProgress = { active: true, done: 0, total: 0, percent: 0, message: "正在重新读取内置 ICD ZIP…" };
    bundledIcdReady = false;
    bundledIcdStatus = null;
    updateIcdState();
    if (typeof refreshHomeWorkbench === "function") refreshHomeWorkbench();
    return ensureBundledIcd().then(function (result) {
      updateIcdState();
      if (typeof refreshHomeWorkbench === "function") refreshHomeWorkbench();
      return result;
    }).catch(function (err) {
      updateIcdState();
      if (typeof refreshHomeWorkbench === "function") refreshHomeWorkbench();
      throw err;
    });
  }
  function installObservers() {
    setInterval(ensurePanel, 800);
    if (window.MutationObserver) new MutationObserver(ensurePanel).observe(document.body, { childList: true, subtree: true });
  }
  if (window.__v535DataImport) {
    window.__v535DataImport.openIcdManager = function () {
    try {
      if (window.__v531DataSafe && typeof window.__v531DataSafe.openDataModal === "function") window.__v531DataSafe.openDataModal();
      setTimeout(ensurePanel, 60);
      setTimeout(ensurePanel, 350);
      return true;
    } catch (e) { return false; }
  };
  }

  function patchFetchAiLabel() {
    if (window.__v536FetchPatched || typeof window.fetch !== "function") return;
    window.__v536FetchPatched = true;
    var prevFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      try {
        if (init && typeof init.body === "string" && init.body.indexOf("messages") >= 0) {
          var payload = JSON.parse(init.body);
          if (payload && Array.isArray(payload.messages)) {
            var last = null;
            for (var i = payload.messages.length - 1; i >= 0; i--) {
              if (payload.messages[i] && payload.messages[i].role === "user") { last = payload.messages[i]; break; }
            }
            if (last) {
              var text = typeof last.content === "string" ? last.content :
                Array.isArray(last.content) ? last.content.filter(function (c) { return c && c.type === "text"; }).map(function (c) { return c.text || ""; }).join("\n") : "";
              var ctx = citationContext(text, 2);
              if (ctx.length && text.indexOf("ICD-10 医保2.0解析包") < 0) {
                var block = "\n\n【ICD-10 医保2.0解析包·待医生核对】\n" + ctx.join("\n") +
                  "\n使用边界：仅作本地编码核对与检索提示；不得自动保存编码、替代医生诊断或医保/收费判定。";
                if (typeof last.content === "string") last.content += block;
                else if (Array.isArray(last.content)) {
                  var txt = last.content.filter(function (c) { return c && c.type === "text"; })[0];
                  if (txt) txt.text += block;
                }
                init = Object.assign({}, init, { body: JSON.stringify(payload) });
              }
            }
          }
        }
      } catch (e) {}
      return prevFetch(input, init);
    };
  }

  var api = window.__v535DataImport || {};
  api.v536Version = ICD_VERSION;
  api.importIcdPackage = importIcdPackage;
  api.searchIcd10 = searchIcd10;
  api.citationContextIcd10 = citationContext;
  api.icdSourceStatus = getSourceStatus;
  api.icdReviewQueue = getReviewQueue;
  api.deleteIcd10 = deleteIcd10;
  api.restoreIcd10Backup = restoreIcd10Backup;
  api.confirmIcdReview = confirmReview;
  api.rejectIcdReview = rejectReview;
  api.loadIcd10Runtime = loadIcdRows;
  api.retryBundledIcd = retryBundledIcd;
  api.ensureBundledIcd = ensureBundledIcd;
  api.bundledIcdState = function () {
    return {
      importing: icdIsImporting(),
      ready: !!bundledIcdReady,
      error: icdLastError || window.__v536BundledIcdError || "",
      progress: icdImportProgress || { active: false, percent: 0 },
      source: state.source || bundledIcdStatus || null
    };
  };
  api.ensureBundledTextbook = ensureBundledTextbook;
  api.retryBundledTextbook = retryBundledTextbook;
  api.bundledTextbookState = function () {
    return {
      importing: !!bundledTextbookPromise,
      error: textbookImportError || window.__v536BundledTextbookError || "",
      sourceStatus: null
    };
  };
  function triggerLazyTextbook(reason) {
    if (textbookReady) return Promise.resolve({ skipped: true, reason: "ready" });
    try {
      if (!textbookMissingHintShown && typeof window.toast === "function") {
        textbookMissingHintShown = true;
        window.toast("教材库正在从安装包自动解析，请稍候。", "#1e4fa3", 3200);
      }
      window.dispatchEvent(new CustomEvent("v535:textbook-lazy-import", { detail: { reason: reason || "use" } }));
    } catch (e) {}
    return ensureBundledTextbook().catch(function (err) {
      window.__v536BundledTextbookError = String((err && err.message) || err);
      return { ok: false, error: window.__v536BundledTextbookError };
    });
  }
  api.triggerLazyTextbookImport = triggerLazyTextbook;
  ["searchTextbooks", "searchGrassroots", "citationContext", "augmentChatPayload"].forEach(function (name) {
    var original = api[name];
    if (typeof original !== "function" || original.__v536LazyWrapped) return;
    var wrapped = function () {
      triggerLazyTextbook(name);
      var result = original.apply(this, arguments);
      if (name === "augmentChatPayload" && !textbookReady && result && Array.isArray(result.messages)) {
        try {
          var lastUser = null;
          for (var i = result.messages.length - 1; i >= 0; i--) {
            if (result.messages[i] && result.messages[i].role === "user") { lastUser = result.messages[i]; break; }
          }
          if (lastUser) {
            var txt = "";
            if (typeof lastUser.content === "string") txt = lastUser.content;
            else if (Array.isArray(lastUser.content)) txt = lastUser.content.filter(function (c) { return c && c.type === "text"; }).map(function (c) { return c.text || ""; }).join("\n");
            if (/教材|指南|鉴别|治疗原则|用药|剂量|并发症|诊疗方案/i.test(txt) && txt.indexOf("教材库未导入") < 0) {
              var hint = "\n\n【本地教材库状态】教材库正在从安装包自动解析；若尚未完成，本次不得声称已引用教材原文、页码或指南阈值，完成后可重新生成。";
              if (typeof lastUser.content === "string") lastUser.content += hint;
              else {
                var textPart = lastUser.content.filter(function (c) { return c && c.type === "text"; })[0];
                if (textPart) textPart.text += hint;
              }
            }
          }
        } catch (e) {}
      }
      return result;
    };
    wrapped.__v536LazyWrapped = true;
    api[name] = wrapped;
  });
  window.__v536DataImport = api;
  window.__v536Icd10Guard = api;
  window.__v536Icd10 = { ready: false, count: function () { return state.index.length; }, search: searchIcd10, citationContext: citationContext, source: function () { return state.source; } };

  var originalRestore = api.restoreBackup;
  if (typeof originalRestore === "function" && !originalRestore.__v536Patched) {
    api.restoreBackup = function (key) {
      if (String(key || "").indexOf(ICD_SOURCE) >= 0) return restoreIcd10Backup(key);
      return originalRestore(key);
    };
    api.restoreBackup.__v536Patched = true;
  }

  function ensureBundledIcd() {
    if (bundledImportPromise) return bundledImportPromise;
    bundledImportStarted = true;
    icdImportProgress = { active: true, done: 0, total: 0, percent: 0, message: "正在读取内置 ICD ZIP…" };
    icdLastError = "";
    updateIcdState();
    if (typeof refreshHomeWorkbench === "function") refreshHomeWorkbench();
    bundledImportPromise = getSourceStatus().then(function (s) {
      if (s && s.itemCount > 0 && (s.bundled === true || s.zipSha256 === BUNDLED_ICD_SHA256)) {
        bundledImportStarted = false;
        bundledImportPromise = null;
        icdImportProgress.active = false;
        icdImportProgress.percent = 100;
        bundledIcdReady = true;
        bundledIcdStatus = s;
        state.source = s;
        updateIcdState();
        if (typeof refreshHomeWorkbench === "function") refreshHomeWorkbench();
        return { skipped: true, source: s };
      }
      return window.readBundledAssetBlob(BUNDLED_ICD_FILE, function (done, total) {
        icdImportProgress.done = done;
        icdImportProgress.total = total;
        icdImportProgress.percent = total ? Math.round(done * 100 / total) : 0;
        icdImportProgress.message = "正在从安装包分块读取 ICD ZIP…";
        updateIcdState();
      }).then(function (blob) {
        var file = new File([blob], BUNDLED_ICD_FILE, { type: "application/zip" });
        return importIcdPackage(file, {
          bundled: true,
          onProgress: function (p) {
            icdImportProgress.done = p.done || 0;
            icdImportProgress.total = p.total || 0;
            icdImportProgress.percent = p.percent || 0;
            icdImportProgress.message = "正在分批写入 IndexedDB…";
            updateIcdState();
          }
        });
      }).then(function (result) {
        bundledImportStarted = false;
        bundledImportPromise = null;
        icdImportProgress.active = false;
        icdImportProgress.percent = 100;
        return getSourceStatus().then(function (s) {
          bundledIcdReady = !!(s && s.itemCount > 0);
          bundledIcdStatus = s || null;
          state.source = s || state.source;
          updateIcdState();
          if (typeof refreshHomeWorkbench === "function") refreshHomeWorkbench();
          return result;
        });
      }).catch(function (err) {
        bundledImportStarted = false;
        bundledImportPromise = null;
        icdImportProgress.active = false;
        icdLastError = String((err && err.message) || err);
        window.__v536BundledIcdError = icdLastError;
        updateIcdState();
        if (typeof refreshHomeWorkbench === "function") refreshHomeWorkbench();
        throw err;
      });
    });
    return bundledImportPromise;
  }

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
  function textbookCountFromStatuses(statuses) {
    return flattenTextbookStatuses(statuses).reduce(function (sum, s) {
      return sum + Number((s && (s.itemCount || s.count || s.records || s.imported)) || 0);
    }, 0);
  }
  function ensureBundledTextbook() {
    if (bundledTextbookPromise) return bundledTextbookPromise;
    if (!window.__v535DataImport || typeof window.__v535DataImport.sourceStatus !== "function") {
      return Promise.resolve({ skipped: true, reason: "textbook-importer-unavailable" });
    }
    bundledTextbookStarted = true;
    textbookImportError = "";
    try {
      if (window.__v541UpdateCenter && typeof window.__v541UpdateCenter.refreshMedicalModuleState === "function") {
        window.__v541UpdateCenter.refreshMedicalModuleState().catch(function () {});
      }
    } catch (e) {}
    bundledTextbookPromise = window.__v535DataImport.sourceStatus().then(function (statuses) {
      var books = flattenTextbookStatuses(statuses);
      var ready = textbookCountFromStatuses(statuses) > 0 || books.some(function (s) {
        return s && Number(s.itemCount || s.count || s.records || 0) > 0;
      });
      if (ready) {
        textbookImportError = "";
        window.__v536BundledTextbookError = "";
        bundledTextbookStarted = false;
        bundledTextbookPromise = null;
        textbookReady = true;
        try {
          if (window.__v541UpdateCenter && typeof window.__v541UpdateCenter.refreshMedicalModuleState === "function") {
            window.__v541UpdateCenter.refreshMedicalModuleState().catch(function () {});
          }
        } catch (e) {}
        return { skipped: true, count: textbookCountFromStatuses(statuses) };
      }
      return window.readBundledAssetBlob(BUNDLED_TEXTBOOK_FILE).then(function (blob) {
        var file = new File([blob], BUNDLED_TEXTBOOK_FILE, { type: "application/zip" });
        return window.__v535DataImport.importPackageFile(file);
      }).then(function (result) {
        bundledTextbookStarted = false;
        bundledTextbookPromise = null;
        textbookReady = true;
        if (typeof refreshHomeWorkbench === "function") refreshHomeWorkbench();
        try {
          if (window.__v541UpdateCenter && typeof window.__v541UpdateCenter.refreshMedicalModuleState === "function") {
            window.__v541UpdateCenter.refreshMedicalModuleState().catch(function () {});
          }
        } catch (e) {}
        return result;
      });
    }).catch(function (err) {
      bundledTextbookStarted = false;
      textbookReady = false;
      bundledTextbookPromise = null;
      textbookImportError = String((err && err.message) || err);
      window.__v536BundledTextbookError = textbookImportError;
      if (typeof refreshHomeWorkbench === "function") refreshHomeWorkbench();
      try {
        if (window.__v541UpdateCenter && typeof window.__v541UpdateCenter.refreshMedicalModuleState === "function") {
          window.__v541UpdateCenter.refreshMedicalModuleState().catch(function () {});
        }
      } catch (e) {}
      throw err;
    });
    return bundledTextbookPromise;
  }
  function retryBundledTextbook() {
    bundledTextbookPromise = null;
    bundledTextbookStarted = false;
    textbookImportError = "";
    return ensureBundledTextbook();
  }

  function boot() {
    installObservers();
    patchFetchAiLabel();
    loadIcdRows().then(function () { window.__v536Icd10.ready = true; }).catch(function () {});
    getReviewQueue().catch(function () {});
    ensureBundledIcd().then(function () {
      ensurePanel();
      if (typeof refreshHomeWorkbench === "function") refreshHomeWorkbench();
    }).catch(function () {});
    /* code190：教材/基层包改为首次使用或知识库手动触发时按需导入，不阻塞首启和普通病历保存。 */
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();


;

/* v537 药品说明书核心库独立增量层。
   数据仅用于检索、原文复制和医生核对；不自动写医嘱、处方、诊断或保存候选。
   独立 IndexedDB、独立来源、独立搜索池；不接入教材/ICD/DRG/DIP 结果池。 */
(function () {
  "use strict";

  var VERSION = "v537-drug-instructions-yaozs-core-v1-20270101";
  var DATASET = "drug_instructions_yaozs_core_v1";
  var TITLE = "药品副作用文库（仅不良反应原文）";
  var DB_NAME = "medrecord_v537_drug_instructions";
  var DB_VERSION = 1;
  var IDX_STORE = "drugIndex";
  var DETAIL_STORE = "drugDetails";
  var BACKUP_STORE = "drugBackupParts";
  var KV_STORE = "kv";
  var SOURCE_KEY = "__v537_drug_sources__";
  var META_KEY = "__v537_drug_meta__";
  var CHUNK_SIZE = 1000;
  var DETAIL_GROUP = 500;
  var SEARCH_LIMIT = 30;
  var WARNING = "原文未明确/缺失，不等于无风险；需核对最新说明书、患者情况和院内规范。";
  var DETAIL_FIELDS = [
    ["adverse_reactions", "不良反应（副作用说明原文）"], ["source_file", "来源文件"],
    ["source_row", "来源行号"], ["extract_version", "抽取版本"], ["source_sha256", "来源 SHA256"]
  ];
  var STATUS_FIELDS = [
    ["as", "不良反应"]
  ];

  var state = {
    rows: [],
    sources: {},
    activeSource: "all",
    categories: [],
    details: new Map(),
    importing: false,
    lastResult: null,
    panel: null
  };

  function nowIso() { return new Date().toISOString(); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function normText(s) {
    return String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\s_\-\/]/g, "");
  }
  function isMissingText(s) {
    var t = String(s == null ? "" : s).trim().toLowerCase();
    return !t || ["无", "尚不明确", "尚未明确", "未明确", "未知", "暂无", "不详", "无相关资料", "暂无相关资料"].indexOf(t) >= 0;
  }
  function sha256Bytes(buf) {
    return crypto.subtle.digest("SHA-256", buf).then(function (digest) {
      return Array.from(new Uint8Array(digest)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
    });
  }
  function sha256Json(obj) { return sha256Bytes(new TextEncoder().encode(JSON.stringify(obj))); }
  function openDb() {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(IDX_STORE)) db.createObjectStore(IDX_STORE, { keyPath: "id" });
        if (!db.objectStoreNames.contains(DETAIL_STORE)) db.createObjectStore(DETAIL_STORE, { keyPath: "chunkId" });
        if (!db.objectStoreNames.contains(BACKUP_STORE)) db.createObjectStore(BACKUP_STORE, { keyPath: "partKey" });
        if (!db.objectStoreNames.contains(KV_STORE)) db.createObjectStore(KV_STORE, { keyPath: "key" });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error("药品库 IndexedDB 打开失败")); };
    });
  }
  function tx(db, store, mode, fn) {
    return new Promise(function (resolve, reject) {
      var t = db.transaction(store, mode), os = t.objectStore(store), out;
      t.oncomplete = function () { resolve(out); };
      t.onerror = function () { reject(t.error || new Error("药品库事务失败")); };
      t.onabort = function () { reject(t.error || new Error("药品库事务中止")); };
      try { out = fn(os); } catch (e) { reject(e); }
    });
  }
  function kvGet(key) {
    return openDb().then(function (db) {
      return tx(db, KV_STORE, "readonly", function (os) {
        return new Promise(function (resolve, reject) {
          var r = os.get(key);
          r.onsuccess = function () { resolve(r.result ? r.result.value : null); };
          r.onerror = function () { reject(r.error); };
        });
      }).then(function (v) { db.close(); return v; });
    });
  }
  function kvSet(key, value) {
    return openDb().then(function (db) {
      return tx(db, KV_STORE, "readwrite", function (os) { os.put({ key: key, value: value, updatedAt: nowIso() }); })
        .then(function () { db.close(); });
    });
  }
  function kvDelete(key) {
    return openDb().then(function (db) {
      return tx(db, KV_STORE, "readwrite", function (os) { os.delete(key); }).then(function () { db.close(); });
    });
  }
  function parseJsonl(text) {
    var rows = [], errors = [];
    String(text || "").split(/\r?\n/).forEach(function (line, i) {
      if (!line.trim()) return;
      try { rows.push(JSON.parse(line)); }
      catch (e) { errors.push({ line: i + 1, error: String(e && e.message || e) }); }
    });
    return { rows: rows, errors: errors };
  }
  function chunkArray(arr, size) {
    var out = [];
    for (var i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
    return out;
  }
  async function gzipBytes(bytes) {
    if (typeof CompressionStream === "undefined") throw new Error("当前浏览器不支持 CompressionStream('gzip')，请使用优化 ZIP 包");
    var stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  async function gunzipBytes(bytes) {
    if (typeof DecompressionStream === "undefined") throw new Error("当前浏览器不支持 DecompressionStream('gzip')");
    var stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  /* Minimal ZIP reader: preserves .gz binary entries and supports deflate-raw. */
  async function extractZipEntries(file) {
    var buf = await file.arrayBuffer(), u8 = new Uint8Array(buf), dv = new DataView(buf);
    var eocd = -1;
    for (var i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error("ZIP 缺少 EOCD，可能不是完整 ZIP");
    var count = dv.getUint16(eocd + 10, true), p = dv.getUint32(eocd + 16, true);
    var dec = new TextDecoder("utf-8"), out = [];
    for (var n = 0; n < count; n++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      var method = dv.getUint16(p + 10, true), compSize = dv.getUint32(p + 20, true);
      var nameLen = dv.getUint16(p + 28, true), extraLen = dv.getUint16(p + 30, true), commentLen = dv.getUint16(p + 32, true);
      var name = dec.decode(u8.subarray(p + 46, p + 46 + nameLen));
      p += 46 + nameLen + extraLen + commentLen;
      if (name.endsWith("/")) continue;
      var lh = dv.getUint32(p - 46 - nameLen - extraLen - commentLen + 42, true);
      var lhNameLen = dv.getUint16(lh + 26, true), lhExtraLen = dv.getUint16(lh + 28, true);
      var start = lh + 30 + lhNameLen + lhExtraLen;
      var raw = u8.subarray(start, start + compSize), bytes = raw;
      if (method === 8) {
        var ds = new DecompressionStream("deflate-raw");
        bytes = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(ds)).arrayBuffer());
      } else if (method !== 0) {
        continue;
      }
      out.push({ name: name, bytes: bytes, text: /\.(json|jsonl|ndjson|txt|csv)$/i.test(name) ? dec.decode(bytes) : "" });
    }
    return out;
  }

  function pinyinOf(name, cache) {
    name = String(name || "");
    if (!name) return "";
    if (cache.has(name)) return cache.get(name);
    // 浏览器无拼音库时只做大小写/声调/空格归一；源包已有 pinyin 字段优先。
    var v = normText(name);
    cache.set(name, v);
    return v;
  }
  function indexFromRecord(r, pinyinCache, chunkNo) {
    var rawName = r.drug_name || r.n || "";
    var name = String(rawName || r.trade_name || r.t || r.approval_number || r.a || "原文未标注通用名").trim();
    var py = String(r.pinyin || r.p || "").trim().toLowerCase() || pinyinOf(name, pinyinCache);
    var q = r.quality_issues || r.q || [];
    if (typeof q === "string") q = q.split(/[,，]/).map(function (x) { return x.trim(); }).filter(Boolean);
    return {
      id: String(r.record_id || r.id || ""),
      n: name,
      nm: !!rawName,
      t: String(r.trade_name || r.t || ""),
      p: py,
      a: String(r.approval_number || r.a || ""),
      m: String(r.manufacturer || r.m || ""),
      s: String(r.specification || r.s || ""),
      c: String(r.drug_category || r.c || "未标注分类"),
      nat: String(r.drug_nature || r.nat || ""),
      b: r.source_batch != null ? r.source_batch : (r.b != null ? r.b : ""),
      row: r.source_row || r.row || "",
      sh: String(r.source_sha256 || r.sh || ""),
      as: String(r.adverse_reaction_status || r.as || ""),
      ds: String(r.dosage_status || r.ds || ""),
      cs: String(r.contraindication_status || r.cs || ""),
      q: Array.isArray(q) ? q : [],
      chunk: chunkNo || r.chunk || null
    };
  }
  function detailFromRecord(r) {
    var d = { id: r.record_id || r.id };
    DETAIL_FIELDS.forEach(function (f) {
      var v = r[f[0]];
      d[f[0]] = v == null ? "" : (typeof v === "object" ? JSON.stringify(v) : String(v));
    });
    return d;
  }
  function sourceIdFor(mode, value) {
    if (mode === "category") return DATASET + ":category:" + String(value || "未标注分类").slice(0, 80);
    if (mode === "subset") return DATASET + ":subset:" + String(value || "uploaded").slice(0, 80);
    return DATASET;
  }
  function sourceTitle(sourceId, meta) {
    if (sourceId === DATASET) return TITLE;
    if (sourceId.indexOf(DATASET + ":category:") === 0) return "药品说明书分类导入：" + decodeURIComponent(sourceId.split(":category:")[1] || "");
    if (sourceId.indexOf(DATASET + ":subset:") === 0) return "药品说明书用户清单导入（独立批次）";
    return TITLE;
  }
  function matchMode(idx, mode, value, subsetMap) {
    if (mode === "full" || !mode) return true;
    if (mode === "category") return idx.c === value;
    if (mode === "subset") {
      if (!subsetMap || !subsetMap.size) return false;
      return subsetMap.has(idx.id) || subsetMap.has(normText(idx.id)) ||
        (idx.n && (subsetMap.has(normText(idx.n)) || subsetMap.has(idx.n))) ||
        (idx.a && (subsetMap.has(normText(idx.a)) || subsetMap.has(idx.a))) ||
        (idx.t && (subsetMap.has(normText(idx.t)) || subsetMap.has(idx.t)));
    }
    return false;
  }
  function parseSubset(text) {
    var map = new Map();
    parseJsonl(text).rows.forEach(function (r) {
      ["record_id", "drug_name", "trade_name", "approval_number", "pinyin"].forEach(function (k) {
        var v = r[k];
        if (v != null && String(v).trim()) {
          var key = normText(v);
          if (key) map.set(key, k);
        }
      });
    });
    text.split(/\r?\n/).forEach(function (line) {
      var v = line.trim();
      if (!v || /^(record_id|drug_name|trade_name|approval_number|pinyin)\b/i.test(v)) return;
      v.split(/[,\t]/).forEach(function (cell) {
        cell = cell.trim();
        if (cell) { map.set(cell, "raw"); map.set(normText(cell), "raw"); }
      });
    });
    return map;
  }

  function loadSources() {
    return kvGet(SOURCE_KEY).catch(function () { return null; }).then(function (v) {
      state.sources = (v && typeof v === "object") ? v : {};
      return state.sources;
    });
  }
  function saveSources() { return kvSet(SOURCE_KEY, state.sources); }
  function loadIndexRows() {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var req = db.transaction(IDX_STORE, "readonly").objectStore(IDX_STORE).getAll();
        req.onsuccess = function () { db.close(); state.rows = req.result || []; resolve(state.rows); };
        req.onerror = function () { db.close(); reject(req.error); };
      });
    });
  }
  function putIndexBatch(rows) {
    var db;
    return openDb().then(function (opened) {
      db = opened;
      var i = 0;
      function next() {
        if (i >= rows.length) return;
        var part = rows.slice(i, i + CHUNK_SIZE);
        return tx(db, IDX_STORE, "readwrite", function (os) { part.forEach(function (r) { os.put(r); }); })
          .then(function () { i += part.length; return next(); });
      }
      return next();
    }).finally(function () { if (db) db.close(); });
  }
  function putDetailChunk(chunkId, blob, meta) {
    return openDb().then(function (db) {
      return tx(db, DETAIL_STORE, "readwrite", function (os) {
        os.put(Object.assign({ chunkId: chunkId, blob: blob, importedAt: nowIso() }, meta || {}));
      }).then(function () { db.close(); });
    });
  }

  async function verifyOptimizedManifest(files, zipHash) {
    var manifestFile = files.find(function (f) { return /drug_browser_manifest.*\.json$/i.test(f.name); });
    var indexFile = files.find(function (f) { return /drug_index_v1\.jsonl$/i.test(f.name); });
    if (!manifestFile || !indexFile) throw new Error("优化包缺少 drug_browser_manifest_v1.json 或 drug_index_v1.jsonl；原始全量 JSONL 请使用桌面高内存模式或改用优化包。");
    var manifest = JSON.parse(manifestFile.text);
    if (manifest.datasetId !== DATASET && manifest.sourceDataset !== DATASET) throw new Error("药品 manifest dataset_id 不匹配");
    var indexBytes = new TextEncoder().encode(indexFile.text);
    var indexHash = await sha256Bytes(indexBytes.buffer);
    if (manifest.indexFile && manifest.indexFile.sha256 && manifest.indexFile.sha256 !== indexHash) {
      throw new Error("药品索引 SHA256/哈希校验失败，已停止导入");
    }
    return { manifest: manifest, indexFile: indexFile, indexHash: indexHash, zipHash: zipHash };
  }

  async function importDrugPackage(file, opts) {
    opts = opts || {};
    if (state.importing) throw new Error("已有药品导入任务进行中");
    state.importing = true;
    var started = Date.now(), sourceId = opts.sourceId || sourceIdFor(opts.mode || "full", opts.category || opts.subsetKey);
    var progress = function (done, total, msg) { if (opts.onProgress) opts.onProgress({ done: done, total: total, percent: total ? Math.round(done * 100 / total) : 0, message: msg || "" }); };
    try {
      var zipHash = await sha256Bytes(await file.arrayBuffer());
      var files = await extractZipEntries(file);
      var isOptimized = files.some(function (f) { return /drug_browser_manifest.*\.json$/i.test(f.name); });
      var manifest, parsedIndex = [], detailMap = new Map(), indexHash = "", originalJsonlHash = "";
      if (isOptimized) {
        var verified = await verifyOptimizedManifest(files, zipHash);
        manifest = verified.manifest; indexHash = verified.indexHash;
        var parsed = parseJsonl(verified.indexFile.text);
        if (parsed.errors.length && parsed.rows.length === 0) throw new Error("药品索引解析失败：" + parsed.errors[0].error);
        parsedIndex = parsed.rows;
        originalJsonlHash = manifest.originalJsonl && manifest.originalJsonl.sha256 || "";
        var detailFiles = files.filter(function (f) { return /\/details\/[^/]+\.jsonl\.gz$/i.test(f.name) || /^details\/[^/]+\.jsonl\.gz$/i.test(f.name); });
        for (var di = 0; di < detailFiles.length; di++) {
          var df = detailFiles[di], base = df.name.split("/").pop(), chunkId = base.replace(/\.jsonl\.gz$/i, "");
          var dh = await sha256Bytes(df.bytes.buffer.slice(df.bytes.byteOffset, df.bytes.byteOffset + df.bytes.byteLength));
          var meta = (manifest.detailChunks.files || []).find(function (x) { return x.file === ("details/" + base) || x.file.endsWith(base); });
          var cid = (meta && meta.chunkId) || ("drug-details-" + String((base.match(/(\d+)\.jsonl\.gz$/) || [0, di + 1])[1]).padStart(5, "0"));
          if (meta && meta.sha256 && meta.sha256 !== dh) throw new Error("详情块哈希校验失败：" + base);
          detailMap.set(cid, { bytes: df.bytes, hash: dh, recordIds: meta ? meta.recordIds : [], sourceId: sourceId });
          progress(di + 1, detailFiles.length, "校验/写入详情块");
          await putDetailChunk(cid, new Blob([df.bytes], { type: "application/gzip" }), {
            sourceId: sourceId, bytes: df.bytes.length, sha256: dh, recordCount: meta ? meta.records : 0
          });
        }
      } else {
        var jsonlFiles = files.filter(function (f) { return /\.jsonl$/i.test(f.name) && /drug|yaozs|说明书/i.test(f.name); });
        var mf = files.find(function (f) { return /manifest.*\.json$/i.test(f.name); });
        if (mf) manifest = JSON.parse(mf.text);
        if (!jsonlFiles.length) throw new Error("未识别药品说明书 JSONL/优化 ZIP");
        var allRows = [];
        for (var ji = 0; ji < jsonlFiles.length; ji++) {
          var jf = jsonlFiles[ji];
          originalJsonlHash = await sha256Bytes(jf.bytes.buffer.slice(jf.bytes.byteOffset, jf.bytes.byteOffset + jf.bytes.byteLength));
          var pr = parseJsonl(jf.text);
          allRows.push.apply(allRows, pr.rows);
          progress(ji + 1, jsonlFiles.length, "解析 JSONL");
        }
        if (manifest && manifest.dataset_id && manifest.dataset_id !== DATASET) throw new Error("不是药品说明书核心包");
        var cache = new Map();
        var groups = chunkArray(allRows, DETAIL_GROUP);
        for (var gi = 0; gi < groups.length; gi++) {
          var idxRows = groups[gi].map(function (r, k) { return indexFromRecord(r, cache, gi + 1); });
          var detRows = groups[gi].map(detailFromRecord);
          var compressed = await gzipBytes(new TextEncoder().encode(detRows.map(function (r) { return JSON.stringify(r); }).join("\n") + "\n"));
          var cid = "drug-details-" + String(gi + 1).padStart(5, "0");
          var ch = await sha256Bytes(compressed.buffer);
          await putDetailChunk(cid, new Blob([compressed], { type: "application/gzip" }), { sourceId: sourceId, bytes: compressed.length, sha256: ch, recordCount: detRows.length });
          idxRows.forEach(function (x) { x.chunk = gi + 1; });
          parsedIndex.push.apply(parsedIndex, idxRows);
        }
      }

      var subsetMap = opts.subsetMap || new Map();
      var selected = parsedIndex.filter(function (r) {
        var idx = r.id ? r : indexFromRecord(r, new Map(), r.chunk);
        return matchMode(idx, opts.mode || "full", opts.category, subsetMap);
      }).map(function (r) { return r.id ? r : indexFromRecord(r, new Map(), r.chunk); });
      if (selected.some(function (r) { return !r.id; })) throw new Error("存在缺少 record_id 的药品记录，已停止导入；请修正源包后重试。");
      if (!selected.length) throw new Error("当前分类/清单筛选没有可导入记录；未写入成功状态。");

      var existing = new Map(state.rows.map(function (r) { return [r.id, r]; }));
      var now = nowIso(), imported = 0, added = 0, updated = 0, chunksTouched = new Set();
      var mergedRows = [];
      selected.forEach(function (r) {
        var old = existing.get(r.id);
        if (old) {
          var sources = Array.from(new Set((old.sources || []).concat([sourceId])));
          var next = Object.assign({}, old, r, { sources: sources, updatedAt: now });
          mergedRows.push(next); existing.set(r.id, next); updated++;
        } else {
          var row = Object.assign({}, r, { sources: [sourceId], importedAt: now, updatedAt: now });
          mergedRows.push(row); existing.set(r.id, row); added++;
        }
        if (r.chunk) chunksTouched.add(r.chunk);
      });
      for (var bi = 0; bi < mergedRows.length; bi += CHUNK_SIZE) {
        await putIndexBatch(mergedRows.slice(bi, bi + CHUNK_SIZE));
        imported += Math.min(CHUNK_SIZE, mergedRows.length - bi);
        progress(imported, selected.length, "分批写入紧凑索引");
      }
      await loadIndexRows();

      var cats = {}, statusCounts = { available: 0, missingOrUnknown: 0 }, issueCounts = {};
      selected.forEach(function (r) {
        cats[r.c] = (cats[r.c] || 0) + 1;
        ["as", "ds", "cs"].forEach(function (k) {
          if (r[k] === "available") statusCounts.available++;
          else statusCounts.missingOrUnknown++;
        });
        (r.q || []).forEach(function (q) { issueCounts[q] = (issueCounts[q] || 0) + 1; });
      });
      var source = {
        sourceId: sourceId, id: sourceId, datasetId: DATASET, title: sourceTitle(sourceId, opts),
        status: "active_doctor_review_only", importStatus: "active_doctor_review_only",
        mode: opts.mode || "full", category: opts.category || "", subsetKey: opts.subsetKey || "",
        subsetCount: opts.subsetMap ? opts.subsetMap.size : 0,
        itemCount: selected.length, added: added, updated: updated,
        indexCount: state.rows.length, detailChunkCount: chunksTouched.size,
        categoryCounts: cats, statusCounts: statusCounts, issueCounts: issueCounts,
        sourceBatch: manifest ? manifest.version : "",
        sourceSha256: originalJsonlHash || (manifest && manifest.originalJsonl && manifest.originalJsonl.sha256) || "",
        indexSha256: indexHash, zipSha256: zipHash,
        sourceFile: file.name, importedAt: now, elapsedMs: Date.now() - started,
        warnings: [WARNING, "仅可检索和复制原文辅助核对；不得自动生成医嘱、处方、已核实剂量、诊断或保存候选。", "同一通用名可对应多厂家/规格/批准文号，按 record_id 保留，不按药名/批准文号物理去重。"]
      };
      await loadSources();
      state.sources[sourceId] = source;
      await saveSources();
      state.lastResult = { ok: true, source: source, imported: imported, added: added, updated: updated };
      return state.lastResult;
    } finally {
      state.importing = false;
    }
  }

  function searchDrugs(query, opts) {
    opts = opts || {};
    var q = normText(query);
    if (!q) return [];
    var active = state.activeSource === "all" ? Object.keys(state.sources) : [state.activeSource];
    var hits = [];
    state.rows.forEach(function (r) {
      if (!r.sources || !r.sources.some(function (s) { return active.indexOf(s) >= 0; })) return;
      var hay = normText([r.n, r.t, r.p, r.a, r.m, r.s, r.c, r.b].join(" "));
      var idx = hay.indexOf(q);
      if (idx < 0) return;
      var score = 1;
      if (normText(r.n).indexOf(q) === 0) score += 10;
      if (normText(r.t).indexOf(q) === 0) score += 7;
      if (normText(r.a).indexOf(q) === 0) score += 8;
      if (normText(r.p).indexOf(q) === 0) score += 6;
      if (normText(r.m).indexOf(q) >= 0) score += 3;
      if (normText(r.s).indexOf(q) >= 0) score += 2;
      if (normText(r.c).indexOf(q) >= 0) score += 1;
      hits.push({ score: score, row: r });
    });
    return hits.sort(function (a, b) { return b.score - a.score; }).slice(0, opts.limit || SEARCH_LIMIT).map(function (h) { return h.row; });
  }
  async function getDetail(id) {
    var idx = state.rows.find(function (r) { return r.id === id; });
    if (!idx) throw new Error("未找到药品索引");
    var chunkId = "drug-details-" + String(idx.chunk || 1).padStart(5, "0");
    if (state.details.has(chunkId)) {
      var cached = state.details.get(chunkId);
      var found = cached.get(id);
      if (found) return { index: idx, detail: found };
    }
    var db = await openDb();
    var blob = await tx(db, DETAIL_STORE, "readonly", function (os) {
      return new Promise(function (resolve, reject) {
        var req = os.get(chunkId);
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      });
    });
    db.close();
    if (!blob || !blob.blob) throw new Error("详情块缺失：" + chunkId);
    var bytes = new Uint8Array(await blob.blob.arrayBuffer());
    var text = new TextDecoder("utf-8").decode(await gunzipBytes(bytes));
    var map = new Map();
    parseJsonl(text).rows.forEach(function (d) { map.set(d.id, d); });
    state.details.set(chunkId, map);
    var detail = map.get(id);
    if (!detail) throw new Error("详情记录不存在");
    return { index: idx, detail: detail };
  }

  async function deleteDrugSource(sourceId) {
    await loadSources();
    if (!state.sources[sourceId]) throw new Error("来源不存在或已删除");
    var backupId = "drug-backup-" + Date.now();
    var db = await openDb();
    var affected = [], chunkIds = new Set(), totalChunkRefs = {}, deletedChunkRefs = {};
    await new Promise(function (resolve, reject) {
      var req = db.transaction(IDX_STORE, "readonly").objectStore(IDX_STORE).openCursor();
      req.onsuccess = function (e) {
        var cursor = e.target.result;
        if (!cursor) return resolve();
        var r = cursor.value;
        if (r.chunk != null) {
          chunkIds.add(r.chunk);
          totalChunkRefs[r.chunk] = (totalChunkRefs[r.chunk] || 0) + 1;
        }
        if (r.sources && r.sources.indexOf(sourceId) >= 0) affected.push(r);
        cursor.continue();
      };
      req.onerror = function () { reject(req.error); };
    });
    var indexParts = chunkArray(affected, 1000);
    for (var i = 0; i < indexParts.length; i++) {
      var rows = indexParts[i], hash = await sha256Json({ rows: rows });
      await tx(db, BACKUP_STORE, "readwrite", function (os) {
        os.put({ partKey: backupId + ":index:" + i, backupId: backupId, kind: "index", seq: i, rows: rows, hash: hash, createdAt: nowIso() });
      });
    }
    var removedIndex = 0, updatedIndex = 0, deletedChunks = [];
    for (var j = 0; j < affected.length; j += CHUNK_SIZE) {
      var part = affected.slice(j, j + CHUNK_SIZE);
      await tx(db, IDX_STORE, "readwrite", function (os) {
        part.forEach(function (r) {
          r.sources = (r.sources || []).filter(function (s) { return s !== sourceId; });
          if (!r.sources.length) {
            os.delete(r.id); removedIndex++;
            if (r.chunk != null) deletedChunkRefs[r.chunk] = (deletedChunkRefs[r.chunk] || 0) + 1;
          }
          else { os.put(r); updatedIndex++; }
        });
      });
    }
    // 仅完整来源删除时回收详情块；分类/清单来源与全量共享详情，不能误删。
    if (sourceId === DATASET) {
      var deletableChunks = Array.from(chunkIds).filter(function (c) {
        return (totalChunkRefs[c] || 0) - (deletedChunkRefs[c] || 0) === 0;
      });
      for (var ci = 0; ci < deletableChunks.length; ci++) {
        var c = deletableChunks[ci];
        var cid = "drug-details-" + String(c).padStart(5, "0");
        var rec = await tx(db, DETAIL_STORE, "readonly", function (os) {
          return new Promise(function (resolve, reject) { var q = os.get(cid); q.onsuccess = function () { resolve(q.result); }; q.onerror = function () { reject(q.error); }; });
        });
        if (rec && rec.blob) {
          var h = await sha256Bytes(await rec.blob.arrayBuffer());
          await tx(db, BACKUP_STORE, "readwrite", function (os) {
            os.put({ partKey: backupId + ":detail:" + cid, backupId: backupId, kind: "detail", chunkId: cid, blob: rec.blob, hash: h, meta: { bytes: rec.bytes, recordCount: rec.recordCount }, createdAt: nowIso() });
          });
          await tx(db, DETAIL_STORE, "readwrite", function (os) { os.delete(cid); });
          deletedChunks.push(cid);
        }
      }
    }
    db.close();
    var sourceSnapshot = state.sources[sourceId] || null;
    await kvSet(backupId + "_source", sourceSnapshot);
    delete state.sources[sourceId];
    await saveSources();
    await loadIndexRows();
    // 内存索引同步剔除，避免只读快照/旧连接时序导致 UI 仍显示已删成员。
    state.rows = state.rows.filter(function (r) {
      return Array.isArray(r.sources) && r.sources.some(function (s) { return s !== sourceId; });
    });
    state.activeSource = "all";
    return { backupId: backupId, affected: affected.length, removedIndex: removedIndex, updatedIndex: updatedIndex, deletedChunks: deletedChunks.length, sourceBackupKey: backupId + "_source" };
  }

  async function restoreDrugBackup(backupId) {
    var db = await openDb();
    var parts = await new Promise(function (resolve, reject) {
      var req = db.transaction(BACKUP_STORE, "readonly").objectStore(BACKUP_STORE).getAll();
      req.onsuccess = function () { resolve((req.result || []).filter(function (p) { return p.backupId === backupId; })); };
      req.onerror = function () { reject(req.error); };
    });
    if (!parts.length) { db.close(); throw new Error("药品备份不存在"); }
    var indexParts = parts.filter(function (p) { return p.kind === "index"; }).sort(function (a, b) { return a.seq - b.seq; });
    var detailParts = parts.filter(function (p) { return p.kind === "detail"; });
    for (var i = 0; i < indexParts.length; i++) {
      var actual = await sha256Json({ rows: indexParts[i].rows });
      if (actual !== indexParts[i].hash) { db.close(); throw new Error("药品备份索引哈希篡改/损坏，已拒绝恢复：" + indexParts[i].partKey); }
    }
    for (var j = 0; j < detailParts.length; j++) {
      var dh = await sha256Bytes(await detailParts[j].blob.arrayBuffer());
      if (dh !== detailParts[j].hash) { db.close(); throw new Error("药品备份详情哈希篡改/损坏，已拒绝恢复：" + detailParts[j].chunkId); }
    }
    for (var k = 0; k < indexParts.length; k++) {
      var rows = indexParts[k].rows;
      await tx(db, IDX_STORE, "readwrite", function (os) { rows.forEach(function (r) { os.put(r); }); });
    }
    for (var d = 0; d < detailParts.length; d++) {
      var dp = detailParts[d];
      await tx(db, DETAIL_STORE, "readwrite", function (os) {
        os.put({ chunkId: dp.chunkId, blob: dp.blob, bytes: dp.meta && dp.meta.bytes, sha256: dp.hash, importedAt: nowIso() });
      });
    }
    db.close();
    var snap = await kvGet(backupId + "_source");
    if (snap) {
      await loadSources();
      state.sources[snap.sourceId || snap.id || DATASET] = snap;
      await saveSources();
    }
    await loadIndexRows();
    return { restoredIndex: indexParts.reduce(function (n, p) { return n + p.rows.length; }, 0), restoredDetails: detailParts.length, source: snap || null };
  }

  function citationContext(query, limit) {
    return searchDrugs(query, { limit: limit || 3 }).map(function (r) {
      return "【药品说明书原文辅助核对·未核实医嘱】" + r.n + (r.t ? "（商品名 " + r.t + "）" : "") +
        "，厂家 " + (r.m || "原文未标注") + "，规格 " + (r.s || "原文未标注") + "，批准文号 " + (r.a || "原文未标注") +
        "，批次 " + (r.b || "?") + "。" + WARNING + " 不得自动写成已核实剂量、处方或医嘱。";
    });
  }

  function renderPanel() {
    if (document.getElementById("v537DrugPanel")) return;
    var fab = document.createElement("button");
    fab.id = "v537DrugFab";
    fab.textContent = "药品副作用";
    fab.style.cssText = "display:none!important;position:fixed;right:10px;bottom:14px;z-index:99998;border:0;border-radius:999px;padding:10px 14px;background:#166534;color:#fff;font-size:12px;";
    document.body.appendChild(fab);
    var panel = document.createElement("div");
    panel.id = "v537DrugPanel";
    panel.style.cssText = "display:none;position:fixed;left:8px;right:8px;bottom:62px;max-height:72vh;overflow:auto;z-index:99999;background:#fff;border:1px solid #b7d7c5;border-radius:14px;padding:12px;box-shadow:0 12px 32px rgba(0,0,0,.25);font-size:12px;color:#1f2937";
    panel.innerHTML =
      "<div style='display:flex;justify-content:space-between;gap:8px;align-items:flex-start'><b style='color:#14532d;font-size:13px'>药品副作用文库（仅不良反应原文）</b><button id='v537Close' style='border:0;background:#eef2f7;border-radius:6px;padding:2px 8px'>收起</button></div>" +
      "<div style='margin:6px 0;padding:8px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;color:#166534;line-height:1.5'>仅收录说明书「不良反应」原文；由中心文库随包内置并自动通过 Git 在线升级，无需手动导入。</div>" +
      "<div style='display:flex;gap:6px;margin:8px 0'><select id='v537SourceFilter' style='flex:1;min-width:0;border:1px solid #cbd5e1;border-radius:8px;padding:6px;font-size:12px'></select><input id='v537Search' placeholder='通用名/商品名/批准文号/厂家' style='flex:2;min-width:0;border:1px solid #cbd5e1;border-radius:8px;padding:6px;font-size:12px'><button id='v537SearchBtn' style='padding:6px 10px;border:0;border-radius:8px;background:#166534;color:#fff'>搜索</button></div>" +
      "<div id='v537Status' style='white-space:pre-wrap;color:#475569;margin:8px 0'>读取中…</div>" +
      "<div id='v537Results'></div><div id='v537Detail'></div><div id='v537Sources' style='margin-top:10px'></div>";
    document.body.appendChild(panel);
    state.panel = panel;
    panel.querySelector("#v537Close").onclick = function () { panel.style.display = "none"; };
    panel.querySelector("#v537SearchBtn").onclick = doSearch;
    panel.querySelector("#v537Search").addEventListener("keydown", function (e) { if (e.key === "Enter") doSearch(); });
    panel.querySelector("#v537SourceFilter").onchange = function () { state.activeSource = this.value; doSearch(); };
    panel.querySelector("#v537Results").addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest("[data-drug-id]") : null;
      if (t) openDetail(t.getAttribute("data-drug-id"));
    });
    renderAll();
  }
  function setStatus(t) { var el = document.getElementById("v537Status"); if (el) el.textContent = t; }
  function renderSources() {
    var box = document.getElementById("v537Sources"); if (!box) return;
    var filter = document.getElementById("v537SourceFilter");
    if (filter) {
      filter.innerHTML = "<option value='all'>全部药品（" + state.rows.length + " 条）</option>";
      filter.value = "all";
    }
    box.innerHTML = "";
  }
  function renderCategories() {
    var sel = document.getElementById("v537Category"); if (!sel) return;
    var cats = Array.from(new Set(state.rows.map(function (r) { return r.c; }).filter(Boolean)));
    if (!cats.length) cats = ["化学药品", "中成药", "保健品", "中药", "生物制品", "未标注分类", "中草药", "药用辅料"];
    sel.innerHTML = cats.map(function (c) { return "<option>" + esc(c) + "</option>"; }).join("");
  }
  function doSearch() {
    var inp = document.getElementById("v537Search");
    if (!inp) return;
    var q = inp.value;
    var hits = searchDrugs(q, { limit: 20 });
    var box = document.getElementById("v537Results");
    if (!box) return;
    if (!q.trim()) { box.innerHTML = "<div style='color:#94a3b8;padding:6px 0'>输入药名、商品名、批准文号或厂家检索不良反应原文。</div>"; return; }
    if (!hits.length) { box.innerHTML = "<div style='color:#b45309;padding:6px 0'>未检索到匹配药品；本库仅收录不良反应说明，不跨库补结果。</div>"; return; }
    box.innerHTML = hits.map(function (r) {
      var missing = r.as !== "available";
      var metaLine = ["厂家：" + (r.m || "原文未标注"), "批准文号：" + (r.a || "原文未标注")];
      return "<button data-drug-id='" + esc(r.id) + "' style='width:100%;text-align:left;border:1px solid #d7e3dc;background:#fff;border-radius:9px;padding:8px;margin:6px 0;cursor:pointer'>" +
        "<b style='color:#14532d'>" + esc(r.n) + "</b>" + (r.t ? " <span style='color:#64748b'>" + esc(r.t) + "</span>" : "") +
        "<div style='color:#475569;margin-top:3px'>" + esc(metaLine.join("；")) + "</div>" +
        (missing ? "<div style='color:#9a3412;margin-top:4px'>" + WARNING + "</div>" : "") +
        "</button>";
    }).join("");
  }
  async function openDetail(id) {
    var box = document.getElementById("v537Detail");
    if (!box) return;
    box.innerHTML = "<div style='padding:8px;color:#64748b'>正在读取不良反应原文…</div>";
    try {
      var result = await getDetail(id), r = result.index, d = result.detail;
      var meta = [r.m || "厂家未标注", r.a || "批准文号未标注", r.c || "分类未标注"].join(" · ");
      var missing = r.as !== "available" || !String(d.adverse_reactions || "").trim();
      box.innerHTML = "<div style='border:1px solid #b7d7c5;border-radius:10px;background:#f8fdf9;padding:9px;margin-top:8px'>" +
        "<b style='color:#14532d;font-size:13px'>" + esc(r.n) + (r.t ? "（" + esc(r.t) + "）" : "") + "</b>" +
        "<div style='color:#64748b;margin:4px 0'>" + esc(meta) + "</div>" +
        "<div style='font-weight:700;color:#1f2937;margin-top:6px'>不良反应（副作用说明原文）" + (missing ? " <span style='color:#b91c1c;font-weight:600'>（原文未明确/缺失，不等于无不良反应）</span>" : "") + "</div>" +
        "<div style='white-space:pre-wrap;line-height:1.6;margin-top:4px;color:#334155'>" + (String(d.adverse_reactions || "").trim() ? esc(d.adverse_reactions) : "原文未标注具体不良反应内容。") + "</div>" +
        "<div style='color:#64748b;font-size:11px;margin-top:6px'>" + esc(WARNING) + "<br>来源：" + esc(d.source_file || "药品说明书 Excel") + (d.source_row ? " 第 " + esc(d.source_row) + " 行" : "") + "</div>" +
        "</div>";
    } catch (e) { box.innerHTML = "<div style='color:#b91c1c'>详情读取失败：" + esc(e.message || e) + "</div>"; }
  }
  async function renderAll() {
    await loadSources();
    await loadIndexRows();
    renderCategories(); renderSources();
    var el = document.getElementById("v537Status");
    if (el) {
      el.textContent = state.rows.length
        ? "已内置不良反应记录 " + state.rows.length + " 条（原文未明确/缺失状态也已原样标注）；支持随包离线检索与 Git 在线升级。"
        : "正在等待中心文库自动导入…";
    }
    doSearch();
  }

  function patchAiFetch() {
    if (window.__v537FetchPatched || typeof window.fetch !== "function") return;
    window.__v537FetchPatched = true;
    var prev = window.fetch.bind(window);
    window.fetch = function (input, init) {
      try {
        if (init && typeof init.body === "string" && init.body.indexOf("messages") >= 0 && /用药|处方|出院带药|说明书|剂量|禁忌/.test(init.body)) {
          var payload = JSON.parse(init.body);
          var last = Array.isArray(payload.messages) ? payload.messages[payload.messages.length - 1] : null;
          if (last) {
            var text = typeof last.content === "string" ? last.content : (Array.isArray(last.content) ? last.content.filter(function (c) { return c && c.type === "text"; }).map(function (c) { return c.text || ""; }).join("\n") : "");
            var ctx = citationContext(text, 2);
            if (ctx.length && text.indexOf("药品说明书核心字段库") < 0) {
              var block = "\n\n【药品说明书原文辅助核对·不得自动开处方】\n" + ctx.join("\n") + "\n最终剂量、适应症、禁忌、特殊人群和处方由医生结合最新说明书、患者情况及院内规范确认。";
              if (typeof last.content === "string") last.content += block;
              else if (Array.isArray(last.content)) {
                var txt = last.content.filter(function (c) { return c && c.type === "text"; })[0];
                if (txt) txt.text += block;
              }
              init = Object.assign({}, init, { body: JSON.stringify(payload) });
            }
          }
        }
      } catch (e) {}
      return prev(input, init);
    };
  }

  async function replaceAdrRows(allRows, meta) {
    if (state.importing) throw new Error("药品副作用库正在写入中");
    state.importing = true;
    try {
      var db = await openDb();
      await Promise.all([IDX_STORE, DETAIL_STORE, BACKUP_STORE].map(function (s) {
        return tx(db, s, "readwrite", function (os) { os.clear(); });
      }));
      db.close();
      state.details.clear();
      var cache = new Map();
      var groups = chunkArray(allRows, DETAIL_GROUP);
      var idxAll = [], chunkCount = 0;
      for (var gi = 0; gi < groups.length; gi++) {
        var idxRows = groups[gi].map(function (r) { return indexFromRecord(r, cache, gi + 1); });
        var detRows = groups[gi].map(detailFromRecord);
        var compressed = await gzipBytes(new TextEncoder().encode(detRows.map(function (r) { return JSON.stringify(r); }).join("\n") + "\n"));
        var cid = "drug-details-" + String(gi + 1).padStart(5, "0");
        var ch = await sha256Bytes(compressed.buffer);
        await putDetailChunk(cid, new Blob([compressed], { type: "application/gzip" }), { sourceId: DATASET, bytes: compressed.length, sha256: ch, recordCount: detRows.length });
        idxRows.forEach(function (x) { x.chunk = gi + 1; x.sources = [DATASET]; });
        idxAll.push.apply(idxAll, idxRows);
        chunkCount++;
        if (gi % 4 === 3) await new Promise(function (res) { setTimeout(res, 0); });
      }
      var now = nowIso();
      for (var bi = 0; bi < idxAll.length; bi += CHUNK_SIZE) {
        var part = idxAll.slice(bi, bi + CHUNK_SIZE).map(function (r) { r.importedAt = now; r.updatedAt = now; return r; });
        await putIndexBatch(part);
      }
      var avail = 0;
      idxAll.forEach(function (r) { if (r.as === "available") avail++; });
      var st = {
        sourceId: DATASET, id: DATASET, datasetId: DATASET, title: "药品副作用文库（仅不良反应原文）",
        status: "active_doctor_review_only", importStatus: "active_doctor_review_only", mode: "full",
        itemCount: allRows.length, indexCount: allRows.length, detailChunkCount: chunkCount,
        libraryVersionCode: Number((meta && meta.versionCode) || 0),
        statusCounts: { available: avail, missingOrUnknown: allRows.length - avail },
        sourceBatch: (meta && meta.version) || "", libraryVersion: (meta && meta.version) || "",
        sourceSha256: (meta && meta.sourceSha256) || "", originalJsonlSha256: (meta && meta.jsonlSha256) || "",
        extractVersion: (meta && meta.extractVersion) || "", sourceFile: (meta && meta.sourceFile) || "",
        importedAt: now, warnings: [WARNING]
      };
      state.sources = {}; state.sources[DATASET] = st;
      await saveSources();
      await loadIndexRows();
      state.activeSource = "all";
      if (document.getElementById("v537Results")) await renderAll();
      return st;
    } finally { state.importing = false; }
  }
  async function reloadDrugRuntime() {
    await loadSources(); await loadIndexRows(); state.details.clear();
    if (document.getElementById("v537Results")) { try { await renderAll(); } catch (e) {} }
    return state.rows.length;
  }

  var api = {
    version: VERSION, datasetId: DATASET, title: TITLE,
    importPackage: importDrugPackage, search: searchDrugs, getDetail: getDetail,
    sources: function () { return state.sources; }, rows: function () { return state.rows; },
    deleteSource: deleteDrugSource, restoreBackup: restoreDrugBackup,
    citationContext: citationContext, parseSubset: parseSubset, replaceAdrRows: replaceAdrRows, reload: reloadDrugRuntime,
    resetForTest: async function () {
      var db = await openDb();
      await Promise.all([IDX_STORE, DETAIL_STORE, BACKUP_STORE].map(function (s) { return tx(db, s, "readwrite", function (os) { os.clear(); }); }));
      db.close(); await kvDelete(SOURCE_KEY); await loadSources(); await loadIndexRows();
    }
  };
  window.__v537Drug = api;
  window.__v537DrugInstructions = api;

  function boot() {
    renderPanel();
    setInterval(renderPanel, 1200);
    loadSources().then(loadIndexRows).then(renderSources).catch(function () {});
    patchAiFetch();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();


;

/* v539 检验 CSV 导入核心：编码无关的纯解析、别名映射、幂等/冲突规划。
 * 浏览器端负责 UTF-8/GBK 解码与文件读取；本文件不访问 DOM、localStorage 或账号状态。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.__v539LabCsvCore = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  function pad2(n) { return String(n).padStart(2, "0"); }

  function normalizeHeader(h) {
    return String(h == null ? "" : h)
      .toLowerCase()
      .replace(/[\s_\-()（）:：]/g, "");
  }

  var HEADER_ALIASES = {
    reportDate: ["reportdate", "date", "报告日期", "日期", "检验日期"],
    sampleDate: ["sampledate", "采样日期", "标本日期", "采集日期"],
    reportTime: ["reporttime", "time", "报告时间", "检验时间"],
    department: ["department", "dept", "科室", "送检科室", "就诊科室"],
    clinicalDiagnosis: ["clinicaldiagnosis", "diagnosis", "clinicaldiagnosisname", "临床诊断", "诊断", "初步诊断"],
    itemName: ["itemname", "item", "name", "testname", "检验项目", "项目名称", "项目"],
    value: ["value", "result", "resultvalue", "数值", "结果数值", "检验结果", "结果"],
    unit: ["unit", "单位", "结果单位"],
    referenceRange: ["referencerange", "range", "refrange", "reference", "参考区间", "参考范围", "参考值"],
    abnormalFlag: ["abnormalflag", "flag", "abnormal", "resultflag", "异常标志", "异常提示", "标志"],
    specimenNo: ["specimenno", "specimen", "标本号", "标本编号", "样本号"],
    sourceFile: ["sourcefile", "source", "file", "reportfile", "filename", "来源文件", "来源", "报告文件", "文件名"],
    note: ["note", "remark", "memo", "备注", "说明"]
  };

  function buildHeaderMap(headers) {
    var map = {};
    var normalized = (headers || []).map(normalizeHeader);
    Object.keys(HEADER_ALIASES).forEach(function (field) {
      var aliases = HEADER_ALIASES[field].map(normalizeHeader);
      for (var i = 0; i < normalized.length; i++) {
        if (aliases.indexOf(normalized[i]) >= 0) {
          map[field] = i;
          break;
        }
      }
    });
    return map;
  }

  function parseCsvText(text) {
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    var rows = [];
    var row = [];
    var field = "";
    var inQuotes = false;
    var i = 0;
    var c, c2;
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else inQuotes = false;
        } else field += c;
      } else if (c === '"') {
        inQuotes = true;
      } else if (c === ",") {
        row.push(field); field = "";
      } else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field); rows.push(row); row = []; field = "";
      } else field += c;
    }
    if (field.length || row.length) { row.push(field); rows.push(row); }
    return rows.filter(function (r) {
      return r.some(function (v) { return String(v == null ? "" : v).trim() !== ""; });
    });
  }

  function normalizeDate(v) {
    var s = String(v == null ? "" : v).trim();
    if (!s) return "";
    var m = s.match(/^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?$/);
    if (m) return m[1] + "-" + pad2(m[2]) + "-" + pad2(m[3]);
    m = s.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (m) return m[1] + "-" + m[2] + "-" + m[3];
    return s;
  }

  function normalizeTime(v) {
    var s = String(v == null ? "" : v).trim();
    if (!s) return "";
    var m = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (m) return pad2(m[1]) + ":" + m[2];
    m = s.match(/^(\d{3,4})$/);
    if (m) {
      var hh = m[1].length === 3 ? m[1].slice(0, 1) : m[1].slice(0, 2);
      var mm = m[1].length === 3 ? m[1].slice(1) : m[1].slice(2);
      return pad2(hh) + ":" + mm;
    }
    return s;
  }

  function normalizeFlag(v) {
    var s = String(v == null ? "" : v).trim();
    if (!s) return "";
    if (/偏高|↑|high|^(h|hi)$/i.test(s)) return "偏高↑";
    if (/偏低|↓|low|^(l|lo)$/i.test(s)) return "偏低↓";
    return s;
  }

  function fnv1a(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return ("00000000" + h.toString(16)).slice(-8);
  }

  function stableStringify(obj) {
    if (obj === null || obj === undefined) return "";
    if (typeof obj !== "object") return JSON.stringify(obj);
    if (Array.isArray(obj)) return "[" + obj.map(stableStringify).join(",") + "]";
    return "{" + Object.keys(obj).sort().map(function (k) {
      return JSON.stringify(k) + ":" + stableStringify(obj[k]);
    }).join(",") + "}";
  }

  function normalizeRow(raw, index) {
    var out = { rowIndex: index + 2 };
    Object.keys(raw).forEach(function (k) {
      var v = raw[k];
      out[k] = v == null ? "" : String(v).trim();
    });
    out.reportDate = normalizeDate(out.reportDate);
    out.sampleDate = normalizeDate(out.sampleDate);
    out.reportTime = normalizeTime(out.reportTime);
    out.abnormalFlag = normalizeFlag(out.abnormalFlag);
    out.value = String(out.value == null ? "" : out.value).trim();
    out.itemName = String(out.itemName == null ? "" : out.itemName).trim();
    out.rowHash = fnv1a(stableStringify(out));
    out.dedupKey = [
      out.reportDate, out.sampleDate, out.reportTime, out.itemName,
      out.value, out.unit, out.sourceFile
    ].join("|").toLowerCase();
    return out;
  }

  function rowsFromCsv(text) {
    var grid = parseCsvText(text);
    if (!grid.length) return { rows: [], headers: [], headerMap: {}, errors: [{ row: 1, reason: "CSV 为空" }] };
    var headers = grid[0].map(function (h) { return String(h || "").trim(); });
    var map = buildHeaderMap(headers);
    var errors = [];
    var rows = [];
    for (var r = 1; r < grid.length; r++) {
      var cells = grid[r];
      var raw = {};
      Object.keys(map).forEach(function (field) {
        raw[field] = cells[map[field]] || "";
      });
      var row = normalizeRow(raw, r);
      if (!row.itemName || !row.value) {
        errors.push({ row: r + 1, reason: "缺少检验项目或结果数值", itemName: row.itemName, value: row.value });
        continue;
      }
      rows.push(row);
    }
    if (!map.itemName || !map.value) {
      errors.push({ row: 1, reason: "未识别到必需列：检验项目/结果数值（支持中英文表头）" });
    }
    return { rows: rows, headers: headers, headerMap: map, errors: errors };
  }

  function buildSeg(row) {
    var parts = [row.itemName, row.value];
    if (row.unit) parts.push(row.unit);
    var seg = parts.join(" ");
    if (row.abnormalFlag) seg += "（" + row.abnormalFlag + "）";
    return seg;
  }

  function buildItem(row, batchId, importId) {
    return {
      key: row.itemName,
      name: row.itemName,
      value: row.value,
      unit: row.unit || "",
      seg: buildSeg(row),
      reportDate: row.reportDate || "",
      sampleDate: row.sampleDate || "",
      reportTime: row.reportTime || "",
      department: row.department || "",
      clinicalDiagnosis: row.clinicalDiagnosis || "",
      referenceRange: row.referenceRange || "",
      abnormalFlag: row.abnormalFlag || "",
      specimenNo: row.specimenNo || "",
      sourceFile: row.sourceFile || "",
      note: row.note || "",
      csvRowHash: row.rowHash,
      csvDedupKey: row.dedupKey,
      csvBatchId: batchId,
      csvImportId: importId,
      csvImportedAt: new Date().toISOString(),
      source: "csv"
    };
  }

  function sameBusinessResult(a, row) {
    return !!a && (
      (a.csvDedupKey && a.csvDedupKey === row.dedupKey) ||
      (a.csvRowHash && a.csvRowHash === row.rowHash) ||
      (String(a.name || a.key || "") === row.itemName &&
       String(a.value || "") === row.value &&
       String(a.reportDate || "") === row.reportDate &&
       String(a.reportTime || "") === row.reportTime &&
       String(a.unit || "") === row.unit)
    );
  }

  function sameProjectTime(a, row) {
    return !!a &&
      String(a.name || a.key || "") === row.itemName &&
      String(a.reportDate || "") === row.reportDate &&
      String(a.reportTime || "") === row.reportTime;
  }

  function planImport(rows, currentItems, options) {
    options = options || {};
    var strategy = options.conflictStrategy === "append" ? "append" : "skip";
    var current = Array.isArray(currentItems) ? currentItems.slice() : [];
    var batchId = options.batchId || ("csv-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8));
    var added = [];
    var skipped = [];
    var conflicts = [];
    var seen = {};

    rows.forEach(function (row) {
      var importId = batchId + "-" + row.rowIndex + "-" + row.rowHash.slice(0, 8);
      var exact = current.some(function (it) { return sameBusinessResult(it, row); }) ||
        added.some(function (it) { return sameBusinessResult(it, row); }) ||
        !!seen[row.dedupKey + "|" + row.rowHash];
      if (exact) {
        skipped.push({ row: row.rowIndex, reason: "duplicate", itemName: row.itemName, value: row.value });
        return;
      }
      var conflict = current.some(function (it) {
        return sameProjectTime(it, row) && String(it.value || "") !== row.value;
      }) || added.some(function (it) {
        return sameProjectTime(it, row) && String(it.value || "") !== row.value;
      });
      if (conflict && strategy === "skip") {
        conflicts.push({ row: row.rowIndex, reason: "value_conflict_skipped", itemName: row.itemName, value: row.value });
        return;
      }
      var item = buildItem(row, batchId, importId);
      if (conflict) item.csvConflict = true;
      added.push(item);
      seen[row.dedupKey + "|" + row.rowHash] = true;
    });

    return {
      batchId: batchId,
      items: current.concat(added),
      added: added,
      skipped: skipped,
      conflicts: conflicts,
      strategy: strategy,
      summary: {
        total: rows.length,
        added: added.length,
        skipped: skipped.length,
        conflicts: conflicts.length
      }
    };
  }

  function undoBatch(items, batchId) {
    var remaining = [];
    var removed = [];
    var editedSkipped = [];
    (Array.isArray(items) ? items : []).forEach(function (it) {
      if (it && it.csvBatchId === batchId) {
        if (it.csvEdited === true) {
          editedSkipped.push(it);
          remaining.push(it);
        } else {
          removed.push(it);
        }
      } else remaining.push(it);
    });
    return { items: remaining, removed: removed, editedSkipped: editedSkipped };
  }

  function toCsv(rows) {
    var headers = ["报告日期", "采样日期", "报告时间", "科室", "临床诊断", "检验项目", "结果数值", "单位", "参考区间", "异常标志", "标本号(可选)", "来源文件", "备注"];
    var keys = ["reportDate", "sampleDate", "reportTime", "department", "clinicalDiagnosis", "itemName", "value", "unit", "referenceRange", "abnormalFlag", "specimenNo", "sourceFile", "note"];
    function esc(v) {
      v = String(v == null ? "" : v);
      return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
    }
    var lines = [headers.join(",")];
    (rows || []).forEach(function (r) { lines.push(keys.map(function (k) { return esc(r[k]); }).join(",")); });
    return "\uFEFF" + lines.join("\r\n");
  }

  return {
    parseCsvText: parseCsvText,
    rowsFromCsv: rowsFromCsv,
    normalizeHeader: normalizeHeader,
    buildHeaderMap: buildHeaderMap,
    normalizeDate: normalizeDate,
    normalizeTime: normalizeTime,
    normalizeFlag: normalizeFlag,
    buildSeg: buildSeg,
    buildItem: buildItem,
    planImport: planImport,
    undoBatch: undoBatch,
    toCsv: toCsv,
    stableStringify: stableStringify
  };
});


;

/* v539 检验 CSV 导入 UI 与账号内批次状态。
 * 仅通过既有 __emLabOpsV519.replace 写入当前门急诊 state.labItems，
 * 不直接把 CSV 文本写入 emAux；派生辅助检查文本仍由原有同步函数处理。
 */
(function () {
  "use strict";
  var CORE = window.__v539LabCsvCore;
  var STORE_KEY = "__v539_lab_csv_batches_v1";
  var mounted = false;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function ops() { return window.__emLabOpsV519 || null; }
  function currentItems() {
    var o = ops();
    return o && typeof o.list === "function" ? (o.list() || []) : [];
  }
  function saveDraft() {
    try {
      if (window.__emV360DraftApi && typeof window.__emV360DraftApi.savePlain === "function") {
        window.__emV360DraftApi.savePlain();
      }
    } catch (e) {}
  }
  function loadBatches() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var data = raw ? JSON.parse(raw) : {};
      if (!Array.isArray(data.batches)) data.batches = [];
      return data;
    } catch (e) { return { version: 1, batches: [] }; }
  }
  function saveBatches(data) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch (e) {}
  }
  function setStatus(msg, kind) {
    var el = $("v539CsvStatus");
    if (!el) return;
    el.style.color = kind === "err" ? "#b91c1c" : (kind === "ok" ? "#047857" : "#475569");
    el.textContent = msg || "";
  }
  function summarize(result) {
    var s = result.summary;
    return "导入 " + s.added + " 项；重复跳过 " + s.skipped + " 项；冲突跳过 " + s.conflicts + " 项。";
  }

  function importRows(rows, options) {
    options = options || {};
    if (!CORE) return Promise.reject(new Error("CSV 解析核心未加载"));
    if (!ops()) return Promise.reject(new Error("检验录入接口未就绪，请进入门急诊接诊页后重试"));
    if (!Array.isArray(rows) || !rows.length) return Promise.reject(new Error("没有可导入的有效检验行"));

    var current = currentItems();
    var plan = CORE.planImport(rows, current, {
      conflictStrategy: options.conflictStrategy || "skip",
      batchId: options.batchId
    });
    ops().replace(plan.items);
    saveDraft();

    var store = loadBatches();
    var batch = {
      batchId: plan.batchId,
      fileName: options.fileName || "手动导入",
      importedAt: new Date().toISOString(),
      strategy: plan.strategy,
      summary: plan.summary,
      addedCount: plan.added.length,
      skippedCount: plan.skipped.length,
      conflictCount: plan.conflicts.length,
      itemIds: plan.added.map(function (it) { return it.csvImportId; }),
      undone: false
    };
    store.batches.unshift(batch);
    store.batches = store.batches.slice(0, 100);
    saveBatches(store);

    try {
      window.dispatchEvent(new CustomEvent("v539:lab-csv-imported", {
        detail: { batch: batch, plan: plan }
      }));
    } catch (e) {}
    return Promise.resolve({ ok: true, batch: batch, plan: plan });
  }

  function importText(text, options) {
    var parsed = CORE.rowsFromCsv(text);
    if (parsed.errors.length && !parsed.rows.length) {
      return Promise.reject(new Error(parsed.errors[0].reason || "CSV 无有效行"));
    }
    return importRows(parsed.rows, options).then(function (r) {
      r.parseErrors = parsed.errors;
      r.headers = parsed.headers;
      return r;
    });
  }

  function undoBatch(batchId) {
    var o = ops();
    if (!o) return Promise.reject(new Error("检验录入接口未就绪"));
    var targetId = batchId;
    var store = loadBatches();
    if (!targetId) {
      var latest = store.batches.filter(function (b) { return !b.undone && b.addedCount > 0; })[0];
      if (!latest) return Promise.reject(new Error("没有可撤销的 CSV 批次"));
      targetId = latest.batchId;
    }
    var undo = CORE.undoBatch(currentItems(), targetId);
    o.replace(undo.items);
    saveDraft();
    var batch = store.batches.filter(function (b) { return b.batchId === targetId; })[0];
    if (batch) {
      batch.undone = true;
      batch.undoneAt = new Date().toISOString();
      batch.removedCount = undo.removed.length;
      batch.editedSkippedCount = undo.editedSkipped.length;
      saveBatches(store);
    }
    try {
      window.dispatchEvent(new CustomEvent("v539:lab-csv-undone", {
        detail: { batchId: targetId, removed: undo.removed.length, editedSkipped: undo.editedSkipped.length }
      }));
    } catch (e) {}
    return {
      ok: true,
      batchId: targetId,
      removed: undo.removed.length,
      editedSkipped: undo.editedSkipped.length
    };
  }

  function downloadTemplate() {
    var csv = CORE.toCsv([]);
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "检验录入模板_v539.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  function decodeFile(file) {
    return file.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf);
      try {
        return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      } catch (e) {
        try { return new TextDecoder("gb18030").decode(bytes); }
        catch (e2) { return new TextDecoder("utf-8").decode(bytes); }
      }
    });
  }

  function mount() {
    var anchor = $("emLabResultRows");
    if (!anchor || $("v539CsvBar")) return;
    var bar = document.createElement("div");
    bar.id = "v539CsvBar";
    bar.style.cssText = "margin:8px 0 4px;padding:9px 10px;border:1px solid #99d5c2;border-radius:10px;background:#f0fdfa;box-sizing:border-box";
    bar.innerHTML =
      '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
        '<b style="font-size:12.5px;color:#0f766e">CSV检验导入</b>' +
        '<button type="button" id="v539CsvPick" class="btn sm green" style="padding:5px 9px;font-size:12px;margin:0">选择CSV</button>' +
        '<input type="file" id="v539CsvFile" accept=".csv,text/csv" style="display:none">' +
        '<select id="v539CsvStrategy" title="同项目同时间但结果不同时的处理" style="padding:5px 6px;font-size:11.5px;border:1px solid #99d5c2;border-radius:7px;background:#fff;max-width:170px">' +
          '<option value="skip">冲突默认跳过</option>' +
          '<option value="append">冲突时仍追加</option>' +
        '</select>' +
        '<button type="button" id="v539CsvUndo" class="btn sm" style="padding:5px 9px;font-size:12px;margin:0;border:1px solid #99d5c2;background:#fff;color:#0f766e">撤销最近批次</button>' +
        '<button type="button" id="v539CsvTpl" class="btn sm" style="padding:5px 9px;font-size:12px;margin:0;border:1px solid #99d5c2;background:#fff;color:#0f766e">下载模板</button>' +
      '</div>' +
      '<div id="v539CsvStatus" style="font-size:11px;color:#475569;line-height:1.45;margin-top:5px">支持 UTF-8/GBK、BOM、引号逗号和中英文表头；仅追加到当前账号检验结果，重复行自动跳过，不覆盖手工修改。</div>';
    anchor.parentNode.insertBefore(bar, anchor);

    $("v539CsvPick").onclick = function () { $("v539CsvFile").click(); };
    $("v539CsvTpl").onclick = downloadTemplate;
    $("v539CsvUndo").onclick = function () {
      undoBatch().then(function (r) {
        setStatus("已撤销批次 " + r.batchId.slice(-8) + "：移除 " + r.removed + " 项" +
          (r.editedSkipped ? "，保留已修改 " + r.editedSkipped + " 项" : "") + "。", "ok");
      }).catch(function (e) { setStatus(e.message || "撤销失败", "err"); });
    };
    $("v539CsvFile").addEventListener("change", function (ev) {
      var file = ev.target.files && ev.target.files[0];
      if (!file) return;
      setStatus("正在读取并校验 " + file.name + " …");
      decodeFile(file).then(function (text) {
        return importText(text, {
          fileName: file.name,
          conflictStrategy: $("v539CsvStrategy").value
        });
      }).then(function (r) {
        var extra = r.parseErrors && r.parseErrors.length ? ("；" + r.parseErrors.length + " 行无效已忽略") : "";
        setStatus("✓ " + summarize(r) + extra + "。批次 " + r.batch.batchId.slice(-8) + " 已保存，可点撤销最近批次。", "ok");
      }).catch(function (e) {
        setStatus("导入失败，未覆盖现有检验：" + (e.message || e), "err");
      }).finally(function () { ev.target.value = ""; });
    });
    mounted = true;
  }

  function start() {
    if (mounted) return;
    mount();
    if (window.MutationObserver) {
      var mo = new MutationObserver(function () { mount(); });
      mo.observe(document.documentElement, { childList: true, subtree: true });
    }
    setInterval(mount, 1200);
  }

  window.__v539LabCsv = {
    version: "5.39",
    core: CORE,
    parseText: function (text) { return CORE.rowsFromCsv(text); },
    importText: importText,
    importRows: importRows,
    undoBatch: undoBatch,
    listBatches: function () { return loadBatches().batches; },
    downloadTemplate: downloadTemplate
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();


;

/* code193：部分 Android WebView 对 file:///android_asset 的 fetch 会直接 Failed to fetch。
   优先使用 Kotlin 分块 asset bridge；浏览器/HTTP QA 环境保留 fetch 兜底。 */
(function () {
  "use strict";
  var CHUNK_SIZE = 512 * 1024;
  function nativeBridge() { return window.MedAssetBridge || null; }
  function normalizeName(name) {
    var p = String(name || "").trim();
    if (p.indexOf("assets/") === 0) p = p.slice("assets/".length);
    if (p.charAt(0) === "/") p = p.slice(1);
    if (!p || p.indexOf("..") >= 0 || p.indexOf("\\") >= 0) throw new Error("非法资产名");
    return p;
  }
  function base64ToBytes(b64) {
    var binary = atob(String(b64).replace(/\s+/g, ""));
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }
  function concatChunks(chunks, total) {
    var out = new Uint8Array(total);
    var offset = 0;
    chunks.forEach(function (chunk) {
      out.set(chunk, offset);
      offset += chunk.length;
    });
    if (offset !== total) throw new Error("资产分块读取长度不一致");
    return out;
  }
  function readBytesViaNative(name, onProgress) {
    var bridge = nativeBridge();
    if (!bridge || typeof bridge.assetSize !== "function" || typeof bridge.readAssetChunk !== "function") {
      return Promise.reject(new Error("原生 asset bridge 不可用"));
    }
    var path = normalizeName(name);
    var size = Number(bridge.assetSize(path));
    if (!Number.isFinite(size) || size <= 0) throw new Error("资产大小无效");
    var chunks = [];
    var offset = 0;
    return new Promise(function (resolve, reject) {
      function next() {
        try {
          if (offset >= size) {
            resolve(concatChunks(chunks, size));
            return;
          }
          var length = Math.min(CHUNK_SIZE, size - offset);
          var b64 = bridge.readAssetChunk(path, offset, length);
          if (b64 === null || b64 === undefined || b64 === "") {
            if (offset < size) throw new Error("资产分块读取失败：" + offset);
          }
          var bytes = base64ToBytes(b64);
          if (bytes.length !== length) throw new Error("资产分块长度不一致");
          chunks.push(bytes);
          offset += bytes.length;
          if (typeof onProgress === "function") onProgress(offset, size);
          setTimeout(next, 0);
        } catch (err) { reject(err); }
      }
      next();
    });
  }
  function readBytesViaFetch(name) {
    var candidates = [];
    try {
      if (/^https?:$/.test(location.protocol)) candidates.push(new URL(name, location.href).href);
      else candidates.push(new URL(name, "https://medtool-release.github.io/medtool-record-release/web-code194/assets/").href);
    } catch (e) {}
    var fallback = "https://medtool-release.github.io/medtool-record-release/web-code194/assets/" + encodeURIComponent(name);
    if (candidates.indexOf(fallback) < 0) candidates.push(fallback);
    var idx = 0;
    function attempt() {
      var u = candidates[idx++];
      return fetch(u, { credentials: "omit", cache: "force-cache" }).then(function (r) {
        if (!r.ok) throw new Error("内置资源读取失败：HTTP " + r.status);
        return r.arrayBuffer();
      }).then(function (buf) { return new Uint8Array(buf); }).catch(function (err) {
        if (idx < candidates.length) return attempt();
        throw err;
      });
    }
    return attempt();
  }
  function readAssetBytes(name, onProgress) {
    var bridge = nativeBridge();
    if (bridge) {
      return readBytesViaNative(name, onProgress).catch(function (nativeErr) {
        return readBytesViaFetch(name).catch(function () { throw nativeErr; });
      });
    }
    return readBytesViaFetch(name);
  }
  function readAssetBlob(name, type, onProgress) {
    return readAssetBytes(name, onProgress).then(function (bytes) {
      return new Blob([bytes], { type: type || "application/zip" });
    });
  }
  window.__v544AssetBridge = {
    available: function () { return !!nativeBridge(); },
    readBytes: readAssetBytes,
    readBlob: readAssetBlob
  };
  window.readBundledAssetBlob = function (name, onProgress) {
    return readAssetBlob(name, "application/zip", onProgress);
  };
})();

;

/* code190：检验示例模板、DRG3.0 原始字典、DIP 第一批子集随 APK 内置。
   code193：改为启动后自动读取/校验/保存，不再提供手动 ZIP 或手动导入入口。
   这里只做 ZIP 校验、文本提取、行数统计和本机状态保存；不宣称完成医保分组/映射/真实检验目录适配。 */
(function () {
  "use strict";
  var DB_NAME = "medrecord_v542_bundled_resources";
  var STORE = "kv";
  var STATUS_KEY = "__v542_bundled_resource_status__";
  var ASSETS = {
    lab_templates: {
      file: "lab-entry-templates-20270101.zip",
      sha256: "82cc0f61951ece72205b8d11365f880868ecea0ad184b810c729592beef4f834",
      size: 2377,
      title: "检验录入示例速录模板",
      note: "内置示例速录模板，可导入后手动增删改；不是用户医院真实检验项目目录，也不会覆盖已录入检验项。"
    },
    drg: {
      file: "drg30-core-dictionary-20270101.zip",
      sha256: "fe9a1140dd954896d2a941e46a5dc8bd306c79abed40f09ad1276988c4cb9dd8",
      size: 76386,
      title: "DRG3.0 核心字典原始包",
      note: "资产已内置并可保存/导入原始字典；当前版本不提供完整 DRG→ICD 映射、医保分组计算或自动编码。"
    },
    dip: {
      file: "dip-grassroots-first-batch-20261008.zip",
      sha256: "eddfce08ae0cab6308e99f376b994e90c2a115b6f55fbd8586c508ce431cd93d",
      size: 16386,
      title: "DIP 基层第一批子集",
      note: "仅 127 条基层第一批示例/子集，不是完整 DIP 字典；不能替代医保分组、编码审核或正式医保目录。"
    }
  };
  var memoryStatus = {};
  var runtimeStatus = {};
  var importLocks = {};

  function decorateStatus(all) {
    Object.keys(runtimeStatus).forEach(function (kind) {
      var current = all[kind] || {};
      all[kind] = Object.assign({}, current, runtimeStatus[kind]);
    });
    return all;
  }

  function openDb() {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "key" });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function idbGet(key) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, "readonly"), req = tx.objectStore(STORE).get(key);
        req.onsuccess = function () { db.close(); resolve(req.result ? req.result.value : null); };
        req.onerror = function () { db.close(); reject(req.error); };
      });
    }).catch(function () { return null; });
  }
  function idbSet(value) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put({ key: STATUS_KEY, value: value, updatedAt: new Date().toISOString() });
        tx.oncomplete = function () { db.close(); resolve(); };
        tx.onerror = function () { db.close(); reject(tx.error); };
      });
    });
  }
  function sha256Blob(blob) {
    return blob.arrayBuffer().then(function (buffer) {
      return crypto.subtle.digest("SHA-256", buffer);
    }).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, "0"); }).join("");
    });
  }
  function countLines(text) {
    return String(text || "").split(/\r?\n/).filter(function (line) { return line.trim(); }).length;
  }
  function extractZip(file) {
    var guard = window.__v532TextbookGuard;
    if (!guard || typeof guard.extractZipTextFiles !== "function") {
      return Promise.reject(new Error("当前 WebView 缺少 ZIP 解压组件，可手动选择已解压文件或 ZIP"));
    }
    return guard.extractZipTextFiles(file);
  }
  function status() {
    if (Object.keys(memoryStatus).length) return Promise.resolve(decorateStatus(memoryStatus));
    return idbGet(STATUS_KEY).then(function (saved) {
      memoryStatus = saved && saved.modules ? saved.modules : {};
      return decorateStatus(memoryStatus);
    });
  }
  function importAsset(kind) {
    var meta = ASSETS[kind];
    if (!meta) return Promise.reject(new Error("未知内置资源：" + kind));
    if (importLocks[kind]) return importLocks[kind];
    importLocks[kind] = status().then(function (all) {
      var existing = all && all[kind];
      if (existing && existing.importedAt && existing.sha256 === meta.sha256 && Number(existing.size) === meta.size) {
        runtimeStatus[kind] = { importing: false, error: "", skipped: true, updatedAt: new Date().toISOString() };
        return existing;
      }
      var startedAt = new Date().toISOString();
      runtimeStatus[kind] = { importing: true, error: "", startedAt: startedAt };
      return window.readBundledAssetBlob(meta.file).then(function (blob) {
        if (blob.size !== meta.size) throw new Error("内置资源大小不一致：" + blob.size + " ≠ " + meta.size);
        return sha256Blob(blob).then(function (actualSha) {
          if (actualSha.toLowerCase() !== meta.sha256.toLowerCase()) throw new Error("内置资源 SHA256 校验失败");
          return { blob: blob, sha: actualSha };
        });
      }).then(function (loaded) {
        var file = new File([loaded.blob], meta.file, { type: "application/zip" });
        return extractZip(file).then(function (files) {
          var fileSummaries = files.map(function (f) {
            var lines = countLines(f.text);
            var jsonlRecords = /\.jsonl$/i.test(f.name) ? lines : 0;
            return { name: f.name, lines: lines, lineCount: lines, jsonlRecords: jsonlRecords, bytes: f.text.length, text: f.text };
          });
          var allTextLines = fileSummaries.reduce(function (sum, f) { return sum + f.lines; }, 0);
          var jsonlRecords = fileSummaries.reduce(function (sum, f) { return sum + f.jsonlRecords; }, 0);
          var countBreakdown = {};
          var businessRecordCount = allTextLines;
          var recordCountLabel = allTextLines + " 个文本行";
          if (kind === "dip") {
            businessRecordCount = jsonlRecords;
            countBreakdown = { dipGrassrootsRecords: jsonlRecords };
            recordCountLabel = jsonlRecords + " 条 DIP 基层病种记录（ZIP 内另有解析/清单文本）";
          } else if (kind === "drg") {
            fileSummaries.forEach(function (f) {
              var base = String(f.name || "").split("/").pop().toLowerCase();
              if (/drg30_drg\.jsonl$/.test(base)) countBreakdown.drg = f.jsonlRecords;
              if (/drg30_adrg\.jsonl$/.test(base)) countBreakdown.adrg = f.jsonlRecords;
              if (/drg30_mdc\.jsonl$/.test(base)) countBreakdown.mdc = f.jsonlRecords;
            });
            businessRecordCount = jsonlRecords;
            recordCountLabel = jsonlRecords + " 条 JSONL 字典记录（DRG " + (countBreakdown.drg || 0) + " / ADRG " + (countBreakdown.adrg || 0) + " / MDC " + (countBreakdown.mdc || 0) + "；ZIP 内另有解析/清单文本）";
          } else if (kind === "lab_templates") {
            recordCountLabel = allTextLines + " 行 CSV/TXT 示例模板文本";
          }
          var saved = {
            version: "code193-bundled-auto-import-count-v1",
            kind: kind,
            title: meta.title,
            file: meta.file,
            size: meta.size,
            sha256: loaded.sha,
            importedAt: new Date().toISOString(),
            startedAt: startedAt,
            fileCount: files.length,
            recordCount: businessRecordCount,
            textLineCount: allTextLines,
            countBreakdown: countBreakdown,
            recordCountLabel: recordCountLabel,
            files: fileSummaries,
            rawOnly: true,
            note: meta.note,
            unsupported: kind === "drg" ? "当前版本未适配 DRG3.0 独立解析、完整 DRG→ICD 映射或分组计算；仅保存原始字典文件。" :
              kind === "dip" ? "当前仅保存基层第一批 127 条子集；不是完整 DIP 字典或医保审核结果。" :
              "当前仅保存/恢复示例速录模板；不会覆盖用户已录入检验项，也不代表真实医院检验目录。"
          };
          delete runtimeStatus[kind];
          return status().then(function (all) {
            all[kind] = saved;
            memoryStatus = all;
            return idbSet({ modules: all }).then(function () { return saved; });
          });
        });
      }).catch(function (err) {
        runtimeStatus[kind] = { importing: false, error: String((err && err.message) || err), updatedAt: new Date().toISOString() };
        throw err;
      });
    }).catch(function (err) {
      importLocks[kind] = null;
      throw err;
    });
    importLocks[kind].catch(function () { importLocks[kind] = null; });
    return importLocks[kind];
  }
  function clearImport(kind) {
    return status().then(function (all) {
      delete all[kind];
      memoryStatus = all;
      return idbSet({ modules: all });
    });
  }
  window.__v542BundledResources = {
    assets: ASSETS,
    status: status,
    importAsset: importAsset,
    clearImport: clearImport
  };
})();

;

/* code193：ICD 优先；完成或失败后继续检验模板/DRG/DIP；教材空闲或首次引用时自动解析。
   全部幂等，失败仅有限后台退避重试；UI 不提供手动入口。 */
(function () {
  "use strict";
  var started = false;
  var icdAttempts = 0;
  var textbookAttempts = 0;
  var resourceAttempts = {};
  var RESOURCE_KINDS = ["lab_templates", "drg", "dip"];

  function wait(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }
  function refreshUi() {
    try {
      if (window.__v541UpdateCenter && typeof window.__v541UpdateCenter.refreshMedicalModuleState === "function") {
        window.__v541UpdateCenter.refreshMedicalModuleState().catch(function () {});
      }
    } catch (e) {}
    try {
      if (typeof refreshHomeWorkbench === "function") refreshHomeWorkbench();
    } catch (e) {}
  }
  function runResource(kind) {
    var api = window.__v542BundledResources;
    if (!api || typeof api.importAsset !== "function") return Promise.resolve();
    return Promise.resolve(api.importAsset(kind)).then(function () {
      resourceAttempts[kind] = 0;
      refreshUi();
    }).catch(function () {
      resourceAttempts[kind] = (resourceAttempts[kind] || 0) + 1;
      refreshUi();
      if (resourceAttempts[kind] < 4) {
        return wait(3000 * resourceAttempts[kind]).then(function () { return runResource(kind); });
      }
    });
  }
  function runResources() {
    return RESOURCE_KINDS.reduce(function (chain, kind) {
      return chain.then(function () { return runResource(kind); });
    }, Promise.resolve());
  }
  function runIcd() {
    var api = window.__v536DataImport || {};
    if (typeof api.ensureBundledIcd !== "function") {
      runResources().then(scheduleTextbook);
      return;
    }
    Promise.resolve(api.ensureBundledIcd()).then(function () {
      icdAttempts = 0;
      refreshUi();
      return runResources();
    }).then(function () {
      scheduleTextbook();
    }).catch(function () {
      icdAttempts += 1;
      refreshUi();
      if (icdAttempts < 4) {
        wait(3000 * icdAttempts).then(runIcd);
      } else {
        runResources().then(scheduleTextbook);
      }
    });
  }
  function runTextbook() {
    var api = window.__v535DataImport || {};
    if (typeof api.ensureBundledTextbook !== "function") return;
    Promise.resolve(api.ensureBundledTextbook()).then(function () {
      textbookAttempts = 0;
      refreshUi();
    }).catch(function () {
      textbookAttempts += 1;
      refreshUi();
      if (textbookAttempts < 3) wait(5000 * textbookAttempts).then(runTextbook);
    });
  }
  function scheduleTextbook() {
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(runTextbook, { timeout: 8000 });
    } else {
      setTimeout(runTextbook, 2500);
    }
  }
  function start() {
    if (started) return;
    started = true;
    setTimeout(runIcd, 300);
  }
  window.__v544AutoImport = { start: start };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else setTimeout(start, 0);
})();

;

/* code191：OCR 模型/中文语言包/WASM/ONNX/Tesseract 运行时不进入主 APK，也不首启下载。
   当前没有已发布、已签名且完成运行时适配的离线 OCR 包；手动 ZIP 只做完整性/元数据校验，
   未通过官方验签或运行时适配时不得作为可识别资源启用。 */
(function () {
  "use strict";
  var DB_NAME = "medrecord_v543_ocr_resources";
  var STORE = "kv";
  var STATUS_KEY = "__v543_ocr_resource_status__";
  var PUBLISHED = false;
  var MANIFEST_URL = "";
  var EXPECTED_SHA256 = "";
  var state = {
    published: PUBLISHED,
    availability: "unpublished",
    runtimeReady: false,
    importing: false,
    lastError: "",
    package: null,
    updatedAt: null
  };
  var loaded = false;
  var fileInput = null;
  var modal = null;
  var originalInputClick = null;

  function openDb() {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "key" });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function idbGet() {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, "readonly");
        var req = tx.objectStore(STORE).get(STATUS_KEY);
        req.onsuccess = function () { db.close(); resolve(req.result ? req.result.value : null); };
        req.onerror = function () { db.close(); reject(req.error); };
      });
    }).catch(function () { return null; });
  }
  function idbSet(value) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put({ key: STATUS_KEY, value: value, updatedAt: new Date().toISOString() });
        tx.oncomplete = function () { db.close(); resolve(); };
        tx.onerror = function () { db.close(); reject(tx.error); };
      });
    });
  }
  function sha256Blob(blob) {
    return blob.arrayBuffer().then(function (buffer) {
      return crypto.subtle.digest("SHA-256", buffer);
    }).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, "0"); }).join("");
    });
  }
  function formatBytes(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + " B";
    if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
    return (n / 1048576).toFixed(2) + " MB";
  }
  function safeText(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function refreshCenter() {
    try {
      if (window.__v541UpdateCenter && typeof window.__v541UpdateCenter.refreshMedicalModuleState === "function") {
        window.__v541UpdateCenter.refreshMedicalModuleState().catch(function () {});
      }
    } catch (e) {}
  }
  function persist() {
    state.updatedAt = new Date().toISOString();
    return idbSet(state).catch(function () {});
  }
  function status() {
    if (!loaded) {
      loaded = true;
      return idbGet().then(function (saved) {
        if (saved && typeof saved === "object") state = Object.assign(state, saved);
        return state;
      });
    }
    return Promise.resolve(state);
  }
  function ensureFileInput() {
    if (fileInput) return fileInput;
    fileInput = document.createElement("input");
    fileInput.id = "v543OcrFile";
    fileInput.type = "file";
    fileInput.accept = ".zip,application/zip,application/x-zip-compressed";
    fileInput.style.position = "fixed";
    fileInput.style.left = "-9999px";
    fileInput.style.top = "-9999px";
    fileInput.setAttribute("aria-hidden", "true");
    fileInput.addEventListener("change", function () {
      var f = fileInput.files && fileInput.files[0];
      fileInput.value = "";
      if (f) importFile(f).catch(function () { /* 错误已写入状态与弹窗 */ });
    });
    document.body.appendChild(fileInput);
    return fileInput;
  }
  function pickImportFile() {
    ensureFileInput().click();
  }
  function modalShell(inner) {
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
    modal = document.createElement("div");
    modal.id = "v543OcrResourceModal";
    modal.style.cssText = "position:fixed;inset:0;z-index:2147483646;background:rgba(15,23,42,.46);display:flex;align-items:flex-end;justify-content:center;padding:0;";
    modal.innerHTML =
      '<div role="dialog" aria-modal="true" style="width:100%;max-width:460px;max-height:88vh;overflow-y:auto;background:#fff;border-radius:18px 18px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -10px 36px rgba(15,23,42,.24);box-sizing:border-box;">' + inner + "</div>";
    document.body.appendChild(modal);
    modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
    return modal;
  }
  function closeModal() {
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
    modal = null;
  }
  function packageRows(pkg) {
    if (!pkg) return "";
    var verify = pkg.verification || {};
    return '<div style="margin:10px 0;padding:10px;border:1px solid #e2e8f0;border-radius:12px;background:#f8fafc;font-size:12px;line-height:1.65;color:#334155;word-break:break-all">' +
      "<b>版本：</b>" + safeText(pkg.version || "未知") + "<br>" +
      "<b>大小：</b>" + formatBytes(pkg.size) + "<br>" +
      "<b>SHA256：</b>" + safeText(pkg.sha256 || "—") + "<br>" +
      "<b>本地完整性：</b>" + (verify.localSha256 ? "已计算" : "未完成") + "<br>" +
      "<b>官方验签/期望 SHA：</b>" + (verify.officialSignature ? "通过" : "未配置/未通过") + "<br>" +
      "<b>运行时适配：</b>" + (verify.runtimeReady ? "已适配" : "未适配/未验证") + "<br>" +
      "<b>启用状态：</b>" + (pkg.enabled ? "可启用" : "不可启用") +
      (pkg.note ? "<br><b>说明：</b>" + safeText(pkg.note) : "") +
      "</div>";
  }
  function openStatus() {
    var pkg = state.package;
    var err = state.lastError ? '<div style="margin:10px 0;padding:10px;border-radius:12px;background:#fef2f2;color:#991b1b;border:1px solid #fecaca;font-size:12.5px;line-height:1.55">'+ safeText(state.lastError) + "</div>" : "";
    var body =
      '<div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;margin-bottom:8px">' +
        '<div style="font-size:17px;font-weight:800;color:#0f172a">OCR 可选资源</div>' +
        '<button data-v543-close style="border:0;background:#f1f5f9;width:30px;height:30px;border-radius:50%;font-size:16px;color:#475569">×</button>' +
      "</div>" +
      '<div style="font-size:13px;line-height:1.65;color:#334155">当前没有随主 APK 发布、完成官方校验和运行时适配的 OCR 模型/中文语言包/WASM/ONNX/Tesseract 资源。未安装不影响手写病历、检验速录和保存；不会首启自动下载或后台重试。</div>' +
      (state.importing ? '<div style="margin:10px 0;padding:10px;border-radius:12px;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;font-size:12.5px">正在校验本地资源包…</div>' : "") +
      err + packageRows(pkg) +
      (pkg && !pkg.enabled ? '<div style="margin:8px 0;padding:10px;border-radius:12px;background:#fffbeb;color:#92400e;border:1px solid #fde68a;font-size:12.5px;line-height:1.55">已保存的原始包不能作为可识别 OCR 启用：缺少已发布模型/运行时适配、官方签名或期望 SHA 校验。校验失败的包不会解压启用。</div>' : "") +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px">' +
        '<button data-v543-import style="flex:1 1 150px;min-height:42px;border:0;border-radius:12px;background:#0f766e;color:#fff;font-weight:700;font-size:13.5px">手动导入本地 ZIP</button>' +
        '<button data-v543-close style="flex:1 1 120px;min-height:42px;border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:12px;font-weight:700;font-size:13.5px">关闭</button>' +
      "</div>";
    modalShell(body);
    modal.querySelector("[data-v543-close]").addEventListener("click", closeModal);
    modal.querySelector("[data-v543-import]").addEventListener("click", pickImportFile);
  }
  function openGate() {
    var err = state.lastError ? '<div style="margin:10px 0;padding:10px;border-radius:12px;background:#fef2f2;color:#991b1b;border:1px solid #fecaca;font-size:12.5px;line-height:1.55">'+ safeText(state.lastError) + "</div>" : "";
    var body =
      '<div style="font-size:17px;font-weight:800;color:#0f172a;margin-bottom:8px">拍照识别资源尚未就绪</div>' +
      '<div style="font-size:13px;line-height:1.65;color:#334155">当前版本未内置已校验的 OCR 模型、中文语言包或识别运行时。你仍可继续手动录入、使用检验速录和保存；OCR 不会阻塞病历保存。</div>' +
      err + packageRows(state.package) +
      '<div style="display:grid;gap:8px;margin-top:14px">' +
        '<button data-v543-online disabled style="min-height:44px;border:1px solid #cbd5e1;background:#f1f5f9;color:#64748b;border-radius:12px;font-weight:700;font-size:13.5px;opacity:.75">联网下载已校验资源包（尚未发布）</button>' +
        '<button data-v543-import style="min-height:44px;border:0;border-radius:12px;background:#0f766e;color:#fff;font-weight:700;font-size:13.5px">手动选择本地 ZIP/资源包</button>' +
        '<button data-v543-manual style="min-height:44px;border:1px solid #cbd5e1;background:#fff;color:#0f766e;border-radius:12px;font-weight:700;font-size:13.5px">继续手动录入</button>' +
        '<button data-v543-cancel style="min-height:38px;border:0;background:transparent;color:#64748b;font-size:12.5px">取消</button>' +
      "</div>";
    modalShell(body);
    modal.querySelector("[data-v543-import]").addEventListener("click", pickImportFile);
    modal.querySelector("[data-v543-manual]").addEventListener("click", function () { closeModal(); });
    modal.querySelector("[data-v543-cancel]").addEventListener("click", closeModal);
  }
  function readModuleMeta(file) {
    var guard = window.__v532TextbookGuard;
    if (!guard || typeof guard.extractZipTextFiles !== "function") {
      return Promise.reject(new Error("当前 WebView 缺少 ZIP 文本读取组件，无法校验资源包元数据"));
    }
    return guard.extractZipTextFiles(file).then(function (files) {
      var metaFile = files.filter(function (f) { return /(^|\/)module\.json$/i.test(f.name); })[0];
      if (!metaFile) throw new Error("资源包缺少 module.json，不能作为 OCR 资源启用");
      var meta;
      try { meta = JSON.parse(metaFile.text); } catch (e) { throw new Error("module.json 解析失败"); }
      if (!meta || meta.id !== "ocr") throw new Error("module.json 的 id 不是 ocr");
      if (!meta.version) throw new Error("module.json 缺少 version");
      return { meta: meta, fileCount: files.length };
    });
  }
  function importFile(file) {
    if (!file) return Promise.resolve();
    state.importing = true;
    state.lastError = "";
    refreshCenter();
    if (modal) openStatus();
    var sha = "";
    return sha256Blob(file).then(function (actualSha) {
      sha = actualSha;
      if (EXPECTED_SHA256 && actualSha.toLowerCase() !== EXPECTED_SHA256.toLowerCase()) {
        throw new Error("SHA256 与发布清单不一致，已拒绝启用");
      }
      return file.arrayBuffer().then(function (buf) {
        var u8 = new Uint8Array(buf);
        if (u8.length < 4 || u8[0] !== 0x50 || u8[1] !== 0x4b) throw new Error("文件不是有效 ZIP 资源包");
      });
    }).then(function () {
      return readModuleMeta(file);
    }).then(function (result) {
      var meta = result.meta || {};
      var runtimeReady = false;
      var officialSignature = !!EXPECTED_SHA256;
      var pkg = {
        version: String(meta.version || "未知"),
        size: file.size,
        sha256: sha,
        sourceName: file.name,
        importedAt: new Date().toISOString(),
        fileCount: result.fileCount,
        enabled: false,
        runtimeReady: runtimeReady,
        verification: {
          localSha256: true,
          expectedSha256: EXPECTED_SHA256 || "",
          officialSignature: officialSignature,
          runtimeReady: runtimeReady
        },
        note: "仅完成本地 ZIP 完整性和 module.json 元数据检查；当前版本未完成模型/语言包/运行时适配，也没有官方签名清单，因此不能启用识别。"
      };
      state.package = pkg;
      state.availability = "manual-saved-not-enabled";
      state.runtimeReady = false;
      state.importing = false;
      state.lastError = "";
      return persist().then(function () {
        refreshCenter();
        openStatus();
        return pkg;
      });
    }).catch(function (err) {
      state.importing = false;
      state.runtimeReady = false;
      state.availability = "import-failed";
      state.lastError = (err && err.message) || String(err);
      return persist().then(function () {
        refreshCenter();
        openStatus();
        throw err;
      });
    });
  }
  function installImageInputGuard() {
    if (originalInputClick || !HTMLInputElement || !HTMLInputElement.prototype.click) return;
    originalInputClick = HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click = function () {
      var input = this;
      var isImage = input && input.type === "file" && /image|jpeg|jpg|png|webp|heic/i.test(String(input.accept || ""));
      if (isImage && !state.runtimeReady) {
        openGate();
        return;
      }
      return originalInputClick.apply(input, arguments);
    };
  }
  window.__v543OcrResources = {
    version: "code191-optional-ocr-v1",
    published: PUBLISHED,
    manifestUrl: MANIFEST_URL,
    expectedSha256: EXPECTED_SHA256,
    status: status,
    pickImportFile: pickImportFile,
    importFile: importFile,
    openGate: openGate,
    openStatus: openStatus,
    closeModal: closeModal,
    canUseManualEntry: function () { return true; },
    isRuntimeReady: function () { return !!state.runtimeReady; }
  };
  status().then(function () {
    installImageInputGuard();
    refreshCenter();
  });
})();

;

(function () {
  'use strict';
  if (window.__entryExperienceV543) return;
  window.__entryExperienceV543 = true;

  var BRAND_SVG = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="#1d4ed8"/><path d="M12 7v10M7 12h10" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>';
  var INP_SVG = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 20V6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5V20" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M2.5 20h19M9 8.5h6M12 5.5v6M8 20v-4.5h8V20" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var EM_SVG = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 4v5a6 6 0 0 0 12 0V4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M4 4h4M16 4h4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M12 15v1.5a4 4 0 0 0 8 0V15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="20" cy="13.5" r="1.8" fill="currentColor"/></svg>';

  function $(id) { return document.getElementById(id); }
  function injectStyle() {
    if ($('entryExperienceV543Css')) return;
    var st = document.createElement('style');
    st.id = 'entryExperienceV543Css';
    st.textContent = [
      'html.v543-portal-html{height:auto!important;overflow-x:hidden!important;overflow-y:auto!important;}',
      'body.v543-portal-active{background:#f3f6fa!important;height:auto!important;min-height:100vh!important;overflow-x:hidden!important;overflow-y:auto!important;}',
      'body.v543-portal-active main{height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;padding:calc(8px + env(safe-area-inset-top,0px)) 12px calc(14px + env(safe-area-inset-bottom,0px))!important;background:transparent!important;}',
      'body.v543-portal-active #view-pat{height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;}',
      'html.v543-portal-html body.v543-portal-active #view-pat #pageList{max-width:960px!important;width:100%!important;margin-left:auto!important;margin-right:auto!important;min-height:0!important;height:auto!important;max-height:none!important;overflow:visible!important;padding-top:0!important;padding-bottom:calc(20px + env(safe-area-inset-bottom,0px))!important;box-sizing:border-box!important;}',
      'html.v543-portal-html body.v543-portal-active.v543-subpage #view-pat #pageList{padding-bottom:calc(72px + env(safe-area-inset-bottom,0px))!important;}',
      '.v538-mask{z-index:1200000!important;}',
      'body.v543-portal-active #v538MigrationBanner,body.v543-portal-active #v538EmptyMigrationBanner{display:none!important;}',

      /* Unified portal header: brand + account pill in normal flow + inline trial state */
      '#portalAppHeader{box-sizing:border-box;background:linear-gradient(135deg,#ffffff 0%,#eef5ff 100%);border:1px solid #d6e5fb;border-radius:18px;padding:11px 12px;margin:0 0 12px;box-shadow:0 4px 14px rgba(30,64,175,.05);}',
      '#portalAppHeader .pa-main{display:flex;align-items:center;gap:10px;min-width:0;}',
      '#portalAppHeader .pa-logo{width:40px;height:40px;flex:none;display:flex;align-items:center;justify-content:center;}',
      '#portalAppHeader .pa-logo svg{width:40px;height:40px;display:block;}',
      '#portalAppHeader .pa-brand{flex:1;min-width:0;}',
      '#portalAppHeader .pa-title{font-size:18px;font-weight:900;color:#0f2f66;line-height:1.25;letter-spacing:.2px;}',
      '#portalAppHeader .pa-sub{font-size:11px;color:#64748b;margin-top:3px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '#portalAppHeader .pa-acct-slot{flex:none;display:flex;align-items:center;}',
      'body.v543-portal-active #portalAppHeader #v538AccountPill{position:static!important;left:auto!important;right:auto!important;top:auto!important;margin:0!important;max-width:128px!important;min-height:34px!important;height:auto!important;padding:8px 10px!important;font-size:11px!important;line-height:1.15!important;border-radius:999px!important;background:#eef5ff!important;color:#1d4ed8!important;border:1px solid #c9ddff!important;box-shadow:none!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;}',
      'body.v543-portal-active.v543-trial #portalAppHeader #v538AccountPill{background:#fff7e6!important;border-color:#fcd34d!important;color:#92400e!important;}',
      '#paTrialStrip{display:flex;align-items:center;gap:7px;margin-top:9px;padding:7px 9px;background:#fffbeb;border:1px solid #fde68a;border-radius:10px;font-size:11.5px;color:#92400e;line-height:1.3;}',
      '#paTrialStrip .pa-trial-dot{width:7px;height:7px;border-radius:50%;background:#d97706;flex:none;}',
      '#paTrialStrip .pa-trial-text{flex:1;min-width:0;}',
      '#paVerifyBtn{flex:none;border:1px solid #f59e0b;background:#fff;color:#92400e;border-radius:8px;min-height:30px!important;min-width:0!important;padding:4px 9px!important;font-size:11px;font-weight:800;cursor:pointer;font-family:inherit;}',

      /* Primary landing cards */
      'body.v543-portal-active #portalHeader{padding:0!important;margin:0!important;background:transparent!important;border:0!important;border-radius:0!important;}',
      '#portalHeader .p1-section-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 2px;margin:2px 0 8px;font-size:12.5px;font-weight:800;color:#475569;}',
      '#portalHeader .p1-local-tag{font-size:11px;font-weight:700;color:#0f766e;background:#ecfdf5;border:1px solid #bbf7d0;padding:3px 8px;border-radius:999px;}',
      'body.v543-portal-active #portalHeader .p1-cols{grid-template-columns:1fr!important;gap:10px!important;}',
      'body.v543-portal-active #portalHeader .p1-card{position:relative;display:grid!important;grid-template-columns:48px minmax(0,1fr) auto!important;grid-template-rows:auto!important;align-items:center!important;gap:11px!important;min-height:104px!important;padding:14px!important;border-radius:16px!important;border:1px solid #d9e5f6!important;border-top:1px solid #d9e5f6!important;box-shadow:0 4px 14px rgba(15,23,42,.05)!important;overflow:hidden!important;outline:none;}',
      'body.v543-portal-active #portalHeader .p1-card::before{content:"";position:absolute;left:0;top:18px;bottom:18px;width:4px;border-radius:0 4px 4px 0;}',
      'body.v543-portal-active #portalHeader #cardPortalInp{background:linear-gradient(135deg,#ffffff 0%,#f5f9ff 100%)!important;}',
      'body.v543-portal-active #portalHeader #cardPortalEm{background:linear-gradient(135deg,#ffffff 0%,#f3fcfa 100%)!important;}',
      'body.v543-portal-active #portalHeader #cardPortalInp::before{background:#2563eb;}',
      'body.v543-portal-active #portalHeader #cardPortalEm::before{background:#0d9488;}',
      'body.v543-portal-active #portalHeader .p1-card:active{transform:scale(.99)!important;}',
      'body.v543-portal-active #portalHeader .p1-card:focus-visible{box-shadow:0 0 0 3px rgba(37,99,235,.22)!important;}',
      'body.v543-portal-active #portalHeader .p1-ico{width:48px!important;height:48px!important;margin:0!important;border-radius:14px!important;display:flex!important;align-items:center;justify-content:center;font-size:0!important;line-height:1!important;}',
      'body.v543-portal-active #portalHeader .p1-ico svg{width:27px;height:27px;display:block;}',
      '#cardPortalInp .p1-ico{background:#eaf2ff!important;color:#1d4ed8;}',
      '#cardPortalEm .p1-ico{background:#dff7f2!important;color:#0f766e;}',
      '#portalHeader .p1-copy{min-width:0;}',
      '#portalHeader .p1-tag{font-size:10.5px;font-weight:800;line-height:1.25;margin-bottom:3px;letter-spacing:.2px;}',
      '#cardPortalInp .p1-tag{color:#2563eb;}#cardPortalEm .p1-tag{color:#0f766e;}',
      'body.v543-portal-active #portalHeader .p1-title{font-size:19px!important;font-weight:900;line-height:1.25!important;letter-spacing:0!important;}',
      'body.v543-portal-active #portalHeader .p1-sub{font-size:11.5px!important;margin-top:4px!important;line-height:1.35!important;color:#64748b!important;}',
      'body.v543-portal-active #portalHeader .p1-go{margin:0!important;padding:6px 9px!important;border-radius:999px!important;font-size:11.5px!important;font-weight:800!important;white-space:nowrap;line-height:1.2;display:inline-flex!important;align-items:center;}',
      '#cardPortalInp .p1-go{background:#eaf2ff;color:#1d4ed8!important;}#cardPortalEm .p1-go{background:#e2f7f2;color:#0f766e!important;}',

      /* Compact home workbench: no 360px single-column stacking, no clipping */
      'body.v543-portal-active #v542HomeWorkbench{margin:10px 0 0!important;padding:12px!important;border-radius:16px!important;background:#fff!important;border:1px solid #dbe7f5!important;box-shadow:0 3px 12px rgba(15,23,42,.04)!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;box-sizing:border-box!important;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-head{display:flex!important;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px!important;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-head b{font-size:14px!important;color:#17325d;font-weight:900;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-head span{font-size:10.5px!important;color:#0f766e;background:#f0fdfa;padding:3px 7px;border-radius:999px;white-space:nowrap;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-steps{display:none!important;margin:0!important;padding:0!important;border:0!important;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-step{min-height:40px;padding:5px 2px!important;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f5f8ff!important;border:1px solid #e3ecff!important;border-radius:9px!important;font-size:10px!important;line-height:1.2!important;color:#475569!important;box-sizing:border-box;text-align:center;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-step b{display:block;font-size:11px!important;color:#2563eb!important;margin-bottom:2px!important;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-status{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important;margin-bottom:10px!important;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-stat{position:relative;min-height:52px;padding:7px 9px!important;border-radius:10px!important;border:1px solid #e5edf7!important;background:#fbfdff!important;display:flex;flex-direction:column;justify-content:center;box-sizing:border-box;min-width:0;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-stat:nth-child(3){order:1;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-stat:nth-child(4){order:2;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-stat:nth-child(1){order:3;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-stat:nth-child(2){order:4;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-stat .k{font-size:10.5px!important;line-height:1.2!important;color:#64748b!important;padding-right:26px;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-stat .v{font-size:12.5px!important;line-height:1.3!important;margin-top:3px!important;color:#1e3a8a!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-stat .s{display:none!important;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-stat.hw-clickable{cursor:pointer;background:#f6faff!important;border-color:#dbeafe!important;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-stat.hw-clickable::after{content:"详情 ›";position:absolute;right:8px;top:8px;font-size:9.5px;font-weight:800;color:#2563eb;}',

      /* Three distinct tools; update/knowledge entry moved to compact status bar & clickable knowledge cards */
      'body.v543-portal-active #v542HomeWorkbench .hw-actions{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:6px!important;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-actions button{min-height:42px!important;margin:0!important;padding:7px 5px!important;border-radius:10px!important;font-size:11.5px!important;font-weight:800!important;border:1px solid #d6e2f2!important;background:#f8fafc!important;color:#1e40af!important;line-height:1.25;font-family:inherit;cursor:pointer;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-actions [data-act="update"]{display:none!important;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-actions [data-act="ocr"]{order:1;background:#1d4ed8!important;border-color:#1d4ed8!important;color:#fff!important;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-actions [data-act="drug"]{order:2;}',
      'body.v543-portal-active #v542HomeWorkbench .hw-actions [data-act="data"]{order:3;}',

      /* Single subtle update button at bottom; hide duplicate standalone knowledge button */
      '#v543SystemFooter{margin:12px 0 0;}',
      'body.v543-portal-active #v543SystemFooter #v541CheckUpdateBtn{display:block!important;width:100%!important;margin:0!important;min-height:36px!important;height:36px!important;padding:6px 10px!important;border:1px dashed #cbd5e1!important;border-radius:10px!important;background:rgba(255,255,255,.65)!important;color:#64748b!important;font-size:11.5px!important;font-weight:600!important;box-shadow:none!important;}',
      'body.v543-portal-active #pageList > #v541ModuleCenterBtn,body.v543-portal-active #v543SystemFooter > #v541ModuleCenterBtn{display:none!important;}',

      /* Secondary entry menus */
      'body.v543-portal-active #portalInpMenu,body.v543-portal-active #portalEmMenu{margin:0!important;width:100%!important;}',
      'body.v543-portal-active .pm-bar{display:grid!important;grid-template-columns:auto minmax(0,1fr)!important;align-items:center;column-gap:11px;row-gap:2px;margin:0 0 11px!important;padding:11px 12px!important;background:#fff;border:1px solid #dbe7f5;border-radius:15px;box-shadow:0 3px 10px rgba(15,23,42,.04);}',
      'body.v543-portal-active .pm-bar .pm-back{grid-row:1/3!important;grid-column:1!important;min-height:38px;padding:8px 11px!important;border-radius:10px!important;border:1px solid #d4dfee!important;background:#f8fafc!important;color:#334155!important;font-size:12.5px!important;}',
      'body.v543-portal-active .pm-bar .pm-title{grid-column:2;grid-row:1;font-size:18px!important;line-height:1.25;font-weight:900;}',
      'body.v543-portal-active .pm-bar .pm-sub{grid-column:2;grid-row:2;font-size:11px;color:#64748b;line-height:1.3;}',
      'body.v543-portal-active .pm-opts{gap:10px!important;}',
      'body.v543-portal-active .pm-opt{position:relative;width:100%!important;min-height:88px!important;padding:14px 42px 14px 14px!important;border-radius:16px!important;display:flex!important;align-items:center;gap:12px!important;box-sizing:border-box;border-width:1px!important;box-shadow:0 3px 10px rgba(15,23,42,.04)!important;text-align:left;}',
      'body.v543-portal-active .pm-opt::after{content:"›";position:absolute;right:15px;top:50%;transform:translateY(-50%);font-size:24px;font-weight:500;color:#64748b;line-height:1;}',
      'body.v543-portal-active .pm-opt-ico{width:44px!important;height:44px!important;flex:none;display:flex!important;align-items:center;justify-content:center;border-radius:12px;background:rgba(255,255,255,.88)!important;font-size:23px!important;text-align:center!important;margin:0!important;}',
      'body.v543-portal-active .pm-opt-t{font-size:16.5px!important;font-weight:900;line-height:1.3!important;}',
      'body.v543-portal-active .pm-opt-s{font-size:11.5px!important;margin-top:5px!important;line-height:1.4!important;}',
      'body.v543-portal-active #portalInpMenu #btnPortalNewPat{background:linear-gradient(135deg,#2b6de8,#1d4ed8)!important;border-color:#1d4ed8!important;}',
      'body.v543-portal-active #portalInpMenu #btnPortalNewPat .pm-opt-t{color:#fff!important;}',
      'body.v543-portal-active #portalInpMenu #btnPortalNewPat .pm-opt-s{color:#e0ebff!important;}',
      'body.v543-portal-active #portalInpMenu #btnPortalNewPat::after{color:#dbeafe;}',
      'body.v543-portal-active #portalEmMenu #btnPortalEmNew{background:linear-gradient(135deg,#0f9488,#0f766e)!important;border-color:#0f766e!important;}',
      'body.v543-portal-active #portalEmMenu #btnPortalEmNew .pm-opt-t{color:#fff!important;}',
      'body.v543-portal-active #portalEmMenu #btnPortalEmNew .pm-opt-s{color:#e2fffa!important;}',
      'body.v543-portal-active #portalEmMenu #btnPortalEmNew::after{color:#ccfbf1;}',
      'body.v543-portal-active #portalHistBar{margin:0 0 10px!important;padding:10px 12px!important;background:#fff;border:1px solid #dbe7f5;border-radius:14px;box-sizing:border-box;}',

      /* Avoid bottom floating-button pile-ups on entry screens */
      'body.v543-portal-active #v529UnifiedOcrFab,body.v543-portal-active #v537DrugFab,body.v543-portal-active #v531DataFab{display:none!important;}',
      'body.v542-home-root #careDockV494{display:none!important;}',
      'body.v543-portal-active.v543-subpage #careDockV494{display:block!important;position:fixed!important;left:auto!important;right:12px!important;width:auto!important;max-width:calc(100vw - 24px)!important;bottom:calc(12px + env(safe-area-inset-bottom,0px))!important;z-index:880!important;}',
      'body.v543-portal-active.v543-subpage #careDockV494 > button,#careDockOpenBtnV494{min-height:40px!important;border-radius:999px!important;font-size:12px!important;padding:8px 13px!important;box-shadow:0 4px 14px rgba(15,118,110,.2)!important;}',

      '@media (max-width:350px){',
      '  #portalAppHeader{padding:10px!important;}',
      '  #portalAppHeader .pa-logo,#portalAppHeader .pa-logo svg{width:34px!important;height:34px!important;}',
      '  #portalAppHeader .pa-title{font-size:16.5px!important;}',
      '  #portalAppHeader .pa-sub{display:none!important;}',
      '  body.v543-portal-active #portalAppHeader #v538AccountPill{max-width:104px!important;padding:8px!important;font-size:10.5px!important;}',
      '  #paTrialStrip .pa-trial-text{font-size:10.5px;}',
      '  body.v543-portal-active #portalHeader .p1-card{grid-template-columns:42px minmax(0,1fr) auto!important;gap:8px!important;padding:12px 10px!important;}',
      '  body.v543-portal-active #portalHeader .p1-ico{width:42px!important;height:42px!important;}',
      '  body.v543-portal-active #portalHeader .p1-title{font-size:17.5px!important;}',
      '  body.v543-portal-active #portalHeader .p1-go{padding:5px 7px!important;font-size:10.5px!important;}',
      '  body.v543-portal-active #v542HomeWorkbench .hw-step{font-size:9.5px!important;}',
      '}',
      '@media (min-width:768px){',
      '  body.v543-portal-active #portalHeader .p1-cols{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:14px!important;}',
      '  body.v543-portal-active #portalHeader .p1-card{min-height:124px!important;padding:20px 18px!important;}',
      '  body.v543-portal-active #portalHeader .p1-title{font-size:22px!important;}',
      '  body.v543-portal-active #portalHeader .p1-sub{font-size:12.5px!important;}',
      '}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function ensurePortalHeader(pl) {
    var h = $('portalAppHeader');
    if (!h) {
      h = document.createElement('header');
      h.id = 'portalAppHeader';
      h.innerHTML =
        '<div class="pa-main">' +
          '<div class="pa-logo">' + BRAND_SVG + '</div>' +
          '<div class="pa-brand"><div class="pa-title">病历文书助手</div><div class="pa-sub">本地存储 · 规范文书</div></div>' +
          '<div class="pa-acct-slot" id="paAcctSlot"></div>' +
        '</div>' +
        '<div class="pa-trial" id="paTrialStrip">' +
          '<span class="pa-trial-dot"></span>' +
          '<span class="pa-trial-text">当前仅可试用 · 数据仅存本机</span>' +
          '<button type="button" id="paVerifyBtn">输入开通码</button>' +
        '</div>';
      pl.insertBefore(h, pl.firstChild);
      $('paVerifyBtn').addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var pill = $('v538AccountPill');
        if (pill) pill.click();
        setTimeout(function () {
          var input = $('v538ActivationCode');
          if (input && input.focus) {
            try { input.focus({ preventScroll: false }); input.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) { input.focus(); }
          }
        }, 320);
      });
    }
    return h;
  }

  function enhancePrimaryCards() {
    var inp = $('cardPortalInp');
    if (inp && inp.getAttribute('data-entry-v543') !== '1') {
      inp.setAttribute('data-entry-v543', '1');
      inp.innerHTML =
        '<div class="p1-ico">' + INP_SVG + '</div>' +
        '<div class="p1-copy"><div class="p1-tag">住院接诊 · 核心文书</div><div class="p1-title">住院病历</div><div class="p1-sub">新建住院接诊，或调阅病历档案室</div></div>' +
        '<div class="p1-go">进入 ›</div>';
    }
    var em = $('cardPortalEm');
    if (em && em.getAttribute('data-entry-v543') !== '1') {
      em.setAttribute('data-entry-v543', '1');
      em.innerHTML =
        '<div class="p1-ico">' + EM_SVG + '</div>' +
        '<div class="p1-copy"><div class="p1-tag">门诊 · 急诊 · 抢救 · 留观</div><div class="p1-title">门/急诊病历</div><div class="p1-sub">门急诊初复诊与留观接诊、按人次归档</div></div>' +
        '<div class="p1-go">进入 ›</div>';
    }
    [inp, em].forEach(function (card) {
      if (card && card.getAttribute('data-kbd-v543') !== '1') {
        card.setAttribute('data-kbd-v543', '1');
        card.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.click(); }
        });
      }
    });
    var hd = $('portalHeader');
    if (hd && !$('portalSectionHead') && hd.querySelector('.p1-cols')) {
      var sh = document.createElement('div');
      sh.id = 'portalSectionHead';
      sh.className = 'p1-section-head';
      sh.innerHTML = '<span>选择接诊类型</span><span class="p1-local-tag">病历仅存本机</span>';
      hd.insertBefore(sh, hd.firstChild);
    }

    // Secondary menu subtitles and consistent compact labels (ids & handlers untouched).
    var ib = $('portalInpMenu') && $('portalInpMenu').querySelector('.pm-bar');
    if (ib && !ib.querySelector('.pm-sub')) {
      var is = document.createElement('div'); is.className = 'pm-sub'; is.textContent = '新病人接诊，或调阅已归档病历';
      ib.appendChild(is);
    }
    var eb = $('portalEmMenu') && $('portalEmMenu').querySelector('.pm-bar');
    if (eb && !eb.querySelector('.pm-sub')) {
      var es = document.createElement('div'); es.className = 'pm-sub'; es.textContent = '初诊 / 复诊 / 急诊抢救 / 急诊留观';
      eb.appendChild(es);
    }
  }

  function enhanceWorkbench() {
    var card = $('v542HomeWorkbench');
    if (!card) return;
    var span = card.querySelector('.hw-head span');
    if (span && span.textContent !== '数据仅存本机 · 自动导入知识库') {
      span.textContent = '数据仅存本机';
    }
    card.querySelectorAll('.hw-stat').forEach(function (el) {
      if (el.querySelector('#hwIcd') || el.querySelector('#hwTextbook')) el.classList.add('hw-clickable');
    });
    var labels = { ocr: '拍照 / OCR' };
    Object.keys(labels).forEach(function (act) {
      var b = card.querySelector('.hw-actions [data-act="' + act + '"]');
      if (b && b.textContent.trim() !== labels[act]) b.textContent = labels[act];
    });
    if (card.getAttribute('data-kb-click-v543') !== '1') {
      card.setAttribute('data-kb-click-v543', '1');
      card.addEventListener('click', function (e) {
        var stat = e.target && e.target.closest ? e.target.closest('.hw-stat.hw-clickable') : null;
        if (!stat) return;
        e.preventDefault();
        var btn = $('v541ModuleCenterBtn') || $('v541CheckUpdateBtn');
        if (btn) btn.click();
      });
    }
  }

  function isUnverified() {
    try {
      var api = window.__v538Accounts;
      if (api && typeof api.currentAccount === 'function' && typeof api.isAccountVerified === 'function') {
        var acc = api.currentAccount();
        if (acc) return !api.isAccountVerified(acc);
      }
    } catch (_) {}
    var pill = $('v538AccountPill');
    return !!(pill && pill.textContent.indexOf('试用') >= 0);
  }

  function isAnyModalOpen() {
    try {
      var am = $('v538AccountMask');
      if (am && (am.classList.contains('show') || (getComputedStyle(am).display !== 'none' && am.getBoundingClientRect().height > 100))) return true;
      var ids = ['v541UpdateModal', 'v531Modal', 'uOcrMask', 'v529UnifiedOcrModal', 'mrArchiveRoomModalV490', 'emModalMask'];
      for (var i = 0; i < ids.length; i++) {
        var el = $(ids[i]);
        if (el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 80) return true;
      }
    } catch (_) {}
    return false;
  }

  function isPortalVisible(pl) {
    if (!pl || getComputedStyle(pl).display === 'none') return false;
    var emOpen = false;
    try { emOpen = !!(window.__emWorkbench && window.__emWorkbench.isOpen()); } catch (_) {}
    var otherPage = false;
    try { otherPage = !!(window.__uiScopeRef && window.__uiScopeRef.page !== 'list'); } catch (_) {}
    return !emOpen && !otherPage;
  }

  var ticking = false;
  function sync() {
    try { var ws = document.querySelectorAll('#v542HomeWorkbench .hw-steps'); for (var i = 0; i < ws.length; i++) if (ws[i].parentNode) ws[i].parentNode.removeChild(ws[i]); } catch (e) {}
    ticking = false;
    injectStyle();
    var pl = $('pageList');
    if (!pl) return;
    var active = isPortalVisible(pl);
    var body = document.body;
    body.classList.toggle('v543-portal-active', active);
    document.documentElement.classList.toggle('v543-portal-html', active);

    // Remove legacy floating migration prompts and body lock class.
    ['v538MigrationBanner', 'v538EmptyMigrationBanner'].forEach(function (id) {
      var el = $(id); if (el && el.parentNode) el.parentNode.removeChild(el);
    });
    body.classList.remove('v538-empty-migration-visible');

    var pill = $('v538AccountPill');
    if (!active) {
      if (pill && pill.parentNode && pill.parentNode.id === 'paAcctSlot') document.body.appendChild(pill);
      if (pill) pill.style.visibility = '';
      var dock0 = $('careDockV494'); if (dock0) dock0.style.visibility = '';
      var foot0 = $('v543SystemFooter'); if (foot0) foot0.style.display = 'none';
      return;
    }

    var appHeader = ensurePortalHeader(pl);
    enhancePrimaryCards();
    enhanceWorkbench();

    // Deterministic visual order: app header -> primary cards -> workbench -> secondary menus -> legacy nodes -> system footer.
    var ph = $('portalHeader');
    if (ph && appHeader.nextSibling !== ph) pl.insertBefore(appHeader, ph);
    else if (!ph && pl.firstElementChild !== appHeader) pl.insertBefore(appHeader, pl.firstChild);
    var work = $('v542HomeWorkbench');
    if (ph && work && ph.nextSibling !== work) pl.insertBefore(work, ph.nextSibling);

    // Account pill lives inside header flow, never overlapping secondary titles or open dialogs.
    pill = $('v538AccountPill');
    var slot = $('paAcctSlot');
    if (pill && slot && pill.parentNode !== slot) slot.appendChild(pill);

    var unverified = isUnverified();
    body.classList.toggle('v543-trial', unverified);
    if (pill && unverified) {
      var accName = '本机账号';
      try {
        var cur = window.__v538Accounts.currentAccount();
        if (cur && cur.name) {
          var rawName = String(cur.name);
          accName = (/迁移|默认账号|^账号$/.test(rawName)) ? '本机账号' : rawName.slice(0, 6);
        }
      } catch (_) {}
      var shortLabel = accName + ' · 试用';
      if (pill.textContent.trim() !== shortLabel) pill.textContent = shortLabel;
    }
    var modalNow = isAnyModalOpen();
    if (pill) pill.style.visibility = modalNow ? 'hidden' : 'visible';
    var dockEl = $('careDockV494');
    if (dockEl) dockEl.style.visibility = modalNow ? 'hidden' : 'visible';
    var strip = $('paTrialStrip');
    if (strip) strip.style.display = unverified ? 'flex' : 'none';

    var level = 'root';
    try { if (window.__homePortalNav && window.__homePortalNav.getLevel) level = window.__homePortalNav.getLevel(); } catch (_) {}
    var sub = level !== 'root';
    body.classList.toggle('v543-subpage', sub);

    var footer = $('v543SystemFooter');
    if (!footer) {
      footer = document.createElement('div');
      footer.id = 'v543SystemFooter';
      pl.appendChild(footer);
    }
    footer.style.display = 'block';
    if (pl.lastElementChild !== footer) pl.appendChild(footer);
    var upd = $('v541CheckUpdateBtn');
    if (upd && upd.parentNode !== footer) footer.appendChild(upd);
    var mod = $('v541ModuleCenterBtn');
    if (mod && mod.parentNode !== footer) footer.appendChild(mod);
  }

  function scheduleSync(delay) {
    setTimeout(function () {
      if (ticking) return;
      ticking = true;
      setTimeout(sync, 0);
    }, delay || 0);
  }

  function start() {
    sync();
    [120, 350, 800, 1500, 3000].forEach(function (d) { setTimeout(sync, d); });
    setInterval(sync, 1200);
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('#cardPortalInp,#cardPortalEm,.pm-back,#btnPortalHistBack,[data-tab="pat"],#btnInqToList') : null;
      if (t) { setTimeout(sync, 20); setTimeout(sync, 160); setTimeout(sync, 450); }
    }, true);
    if (window.MutationObserver) {
      var lastChild = null;
      var mo = new MutationObserver(function () {
        var pl = $('pageList');
        if (!pl) return;
        var active = isPortalVisible(pl);
        var stateChanged = active !== document.body.classList.contains('v543-portal-active');
        var pillMisplaced = active && $('v538AccountPill') && $('paAcctSlot') && $('v538AccountPill').parentNode !== $('paAcctSlot');
        var footMissing = active && (!$('v543SystemFooter') || !$('v541CheckUpdateBtn') || $('v541CheckUpdateBtn').parentNode !== $('v543SystemFooter') || pl.lastElementChild !== $('v543SystemFooter'));
        var modalStateChanged = $('v538AccountPill') && (($('v538AccountPill').style.visibility === 'hidden') !== isAnyModalOpen());
        if (stateChanged || pillMisplaced || footMissing || modalStateChanged) scheduleSync(40);
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

;

(function () {
  if (window.__speechFeatureDisabledV544) return;
  window.__speechFeatureDisabledV544 = true;
  var noopVoice = function () { return false; };
  try {
    var st = document.createElement('style');
    st.id = 'speechDisabledV544Css';
    st.textContent = '.voice-btn,#nvLabPasteVoiceBtn,#voiceFloatBar{display:none!important}';
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
  ['SpeechRecognition', 'webkitSpeechRecognition'].forEach(function (k) {
    try { Object.defineProperty(window, k, { configurable: true, get: function () { return undefined; }, set: function () {} }); } catch (e) {}
  });
  try { Object.defineProperty(window, '__openSmartVoice', { configurable: true, get: function () { return noopVoice; }, set: function () {} }); } catch (e) {}
  function lockBridge() {
    try {
      var b = window.MedBtBridge;
      if (!b) return;
      if (typeof b.startVoiceInput === 'function') b.startVoiceInput = noopVoice;
      if (typeof b.startContinuousVoice === 'function') b.startContinuousVoice = noopVoice;
      if (typeof b.startSystemVoiceInput === 'function') b.startSystemVoiceInput = noopVoice;
    } catch (e) {}
  }
  lockBridge();
  window.onMedVoiceEv = function () {};
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var hit = t.closest('.voice-btn,#nvLabPasteVoiceBtn,#voiceFloatBar');
    if (!hit && t.closest('button')) {
      var btn = t.closest('button');
      var txt = (btn.textContent || '').trim();
      if (/^🎤/.test(txt) || /^🎤/.test(btn.getAttribute('aria-label') || '')) hit = btn;
    }
    if (hit) { e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation(); }
  }, true);
  function clean() {
    lockBridge();
    try {
      var list = document.querySelectorAll('.voice-btn,#nvLabPasteVoiceBtn,#voiceFloatBar,#voiceHintToast');
      for (var i = 0; i < list.length; i++) if (list[i].parentNode) list[i].parentNode.removeChild(list[i]);
    } catch (e) {}
  }
  clean();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', clean);
  else clean();
  setTimeout(clean, 500); setTimeout(clean, 2000); setTimeout(clean, 5000);
  setInterval(clean, 3000);
  try {
    var deb = null;
    new MutationObserver(function () {
      if (deb) return;
      deb = setTimeout(function () { deb = null; clean(); }, 200);
    }).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
})();

;

/* REMOVE_HOME_BOXES_V544_BEGIN */
(function(){
  if (window.__removeHomeBoxesV544Installed) return;
  window.__removeHomeBoxesV544Installed = true;
  function clean(){
    var card = document.getElementById('v542HomeWorkbench');
    if (!card) return;
    card.querySelectorAll('.hw-stat').forEach(function(el){
      if (el.querySelector('#hwIcd') || el.querySelector('#hwTextbook')) el.remove();
    });
    card.querySelectorAll('.hw-actions [data-act="data"], .hw-actions [data-act="drug"]').forEach(function(b){ b.remove(); });
  }
  clean();
  var n = 0, t = setInterval(function(){ clean(); if (++n >= 30) clearInterval(t); }, 300);
  try {
    var mo = new MutationObserver(function(){ clean(); });
    mo.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(function(){ try { mo.disconnect(); } catch(_){} }, 15000);
  } catch(_){}
})();
/* REMOVE_HOME_BOXES_V544_END */

;

/* CENTER_LIBRARY_V544_BEGIN */
(function () {
  "use strict";
  if (window.__centerLibrary && window.__centerLibrary.__installed) return;

  var EMBEDDED = {"schemaVersion": 1, "libraryVersion": "20270102.1", "versionCode": 2027010201, "updatedAt": "2027-01-02T01:22:02Z", "note": "中心文库在线升级清单：14本教材章节条目 + 药品副作用（仅不良反应）原文；不含患者数据或病历。", "textbooks": {"version": "20270102.1", "versionCode": 2027010201, "file": "textbooks/textbooks-14books-20270102.1.zip", "bundledFile": "textbook-grassroots-v2-14books-20270101.zip", "bundledSha256": "3864689f12fdc3f131c647049e8899ae6e92043f49adb533bf28782b552d2e6f", "sha256": "3864689f12fdc3f131c647049e8899ae6e92043f49adb533bf28782b552d2e6f", "size": 10598730, "bookCount": 14, "recordCount": 9199, "sourcePdfSha256": {"obstetrics_gynecology_v10": "cb2b0a63bc6c4a80562dedd29941d9875ae51cba281ae3ab3a6b1bea1ff32374", "doctor_patient_communication_v3": "f5b42353c49b77d80ead89cfd6ce197f0f4d4289b1947c4a62bb12a23d651030", "diagnostics_v10": "5c5198d99664db5bfe46029702d5e67f6be4b0fac8fe4f6ca986754b2c46b96d", "pediatrics_v10": "f7a625ecbcdbb29fc9fe09952b7b4f2d47c7918337ebe6dd59c670956573082e", "emergency_disaster_medicine_v4": "55ab2382278b9b7b514f4bbb342a2d91560d69643598527c2830537eff5c86ed", "chinese_medicine_v10": "e8c630b1a1612f3fec299498d962016c3aacd42c0f2d0a898ab04ce3be8c6c46", "dermatology_v10": "49313784a7b20ea26e41e456b8b407aa67ee4192a96324517ce1a8a0d0fc926c", "pathology_v10": "ab05b412123d4f7d71379adc39d0c96fbc300d8339b71a52407d6560872f19a1", "internal_medicine_v10": "c0bb559fa2c8448a54612f7edf751c9342df584d15ce90d0cf7e4f97bf852d78", "surgery_v10": "6dcb90c23d1fa2c408f089943a2f9a68c76f712a1c97d5f05143693a74dc9624", "clinical_pharmacology_v7": "1661d12609d5eb91d6a5267eb8702944aac560c0a14bcb35d7615c61020ca463", "infectious_diseases_v10": "ac9147c7e3db8603dddf785a0b892cbbce5f3725f2ef079c647a48576cc17ece", "psychiatry_v9": "c0ee049e050091448ba9c907119e02aa871d6c0488f1493ef2ef5d9d54e27d7c", "anesthesiology_v5": "a53b1e06659759772b5a94d0e2329faf7d4678a2602a34305ec97f98e51efc6d"}}, "drugAdr": {"version": "20270102.1", "versionCode": 2027010201, "file": "drug-adr/drug-adr-20270102.1.jsonl.gz", "bundledFile": "drug-adr-20270102.1.jsonl.gz", "bundledSha256": "5986af4321ca7a465d394e8d6fe5ba51f40a8c7734e695e8046d82da2b8c26cf", "sha256": "5986af4321ca7a465d394e8d6fe5ba51f40a8c7734e695e8046d82da2b8c26cf", "size": 1368134, "jsonlSha256": "e27949f3f219443996d6016a7c953d6e57dc223204bfac7adcdba0b2d1c9d68d", "recordCount": 15445, "availableCount": 8478, "unknownOrMissingCount": 6967, "extractVersion": "adr-only-excel-v1-20270102", "sourceExcelSha256": "79c3a086f7d71916891a21d21bfda84c5b51aecb8039edae4203b5ff3dffb58d", "scope": "仅不良反应（副作用说明）原文"}};
  var DRUG_DATASET = "drug_instructions_yaozs_core_v1";
  var LS_LAST_GIT_SYNC = "__centerLib_last_git_sync_at";
  var LS_GIT_VERSION = "__centerLib_git_version";

  var state = {
    phase: "idle",           // idle | syncing | git-checking | error
    lastError: "",
    lastGitCheckAt: 0,
    lastGitSyncAt: Number(localStorage.getItem(LS_LAST_GIT_SYNC) || 0),
    gitVersion: localStorage.getItem(LS_GIT_VERSION) || "",
    syncedParts: []
  };
  var ui = { q: "", tab: "all", html: "", searching: false, seq: 0 };
  var syncPromise = null;
  var retryTimer = null;
  var retryCount = 0;
  var bootStarted = false;

  function lsGet(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function lsSet(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function sha256Hex(buf) {
    return crypto.subtle.digest("SHA-256", buf).then(function (d) {
      return Array.from(new Uint8Array(d)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
    });
  }
  function bytesOf(arrOrBlob) {
    if (arrOrBlob instanceof Uint8Array) return Promise.resolve(arrOrBlob);
    if (arrOrBlob instanceof ArrayBuffer) return Promise.resolve(new Uint8Array(arrOrBlob));
    return arrOrBlob.arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  async function gunzipToText(u8) {
    var stream = new Blob([u8]).stream().pipeThrough(new DecompressionStream("gzip"));
    var ab = await new Response(stream).arrayBuffer();
    return new TextDecoder("utf-8").decode(ab);
  }
  function parseJsonlRows(text) {
    var out = [];
    String(text || "").split(/\r?\n/).forEach(function (line) {
      if (!line.trim()) return;
      out.push(JSON.parse(line));
    });
    return out;
  }
  function refreshCenterUI() {
    try { renderCenterCard(true); } catch (e) {}
  }

  // --- IndexedDB actual state readers (persistent, independent of localStorage) ---
  function readTextbookState() {
    return window.__v535DataImport.sourceStatus().then(function (st) {
      var tbGroup = (Array.isArray(st) && Array.isArray(st[0])) ? { sources: st[0] } : (st && st[0]) || {};
      var srcs = tbGroup.sources || [];
      var count = 0, books = 0, versions = {};
      srcs.forEach(function (s) {
        if (!s || !s.bookId || s.bookId === "grassroots-first-batch-20261008") return;
        books++;
        count += Number(s.itemCount || 0);
        if (s.libraryVersion) versions[s.libraryVersion] = (versions[s.libraryVersion] || 0) + 1;
      });
      var libVer = Object.keys(versions).sort(function (a, b) { return versions[b] - versions[a]; })[0] || "";
      var vc = 0;
      srcs.forEach(function (s) { if (s && s.bookId && s.bookId !== "grassroots-first-batch-20261008" && Number(s.libraryVersionCode || 0) > vc) vc = Number(s.libraryVersionCode || 0); });
      return { books: books, count: count, libraryVersion: libVer, versionCode: vc };
    });
  }
  function readAdrState() {
    var api = window.__v537Drug;
    if (!api) return Promise.resolve({ count: 0, libraryVersion: "", versionCode: 0 });
    var pre = typeof api.reload === "function" ? api.reload().catch(function () {}) : Promise.resolve();
    return Promise.resolve(pre).then(function () {
      var srcs = api.sources() || {};
      var src = srcs[DRUG_DATASET] || {};
      return { count: (api.rows() || []).length, libraryVersion: src.libraryVersion || "", versionCode: Number(src.libraryVersionCode || 0) };
    });
  }

  // --- Fetch helpers (bundled native-asset bridge first, Git fetch second) ---
  async function readBundledBytes(name, expectedSha) {
    var urls = [];
    try { urls.push(new URL(name, location.href).href); } catch (e) {}
    urls.push("https://medtool-release.github.io/medtool-record-release/web-code194/assets/" + encodeURIComponent(name));
    urls.push("https://raw.githubusercontent.com/medtool-release/medtool-record-release/main/web-code194/assets/" + encodeURIComponent(name));
    urls = urls.filter(function (u, i, arr) { return arr.indexOf(u) === i; });
    var tried = [];
    if (window.__v544AssetBridge && typeof window.__v544AssetBridge.readBytes === "function") {
      try {
        var b0 = await window.__v544AssetBridge.readBytes(name);
        b0 = await bytesOf(b0);
        if (!expectedSha || await sha256Hex(b0.buffer.slice(b0.byteOffset, b0.byteOffset + b0.byteLength)) === expectedSha) return b0;
        tried.push("native-sha-mismatch");
      } catch (e0) { tried.push("bridge:" + (e0 && e0.message || e0)); }
    }
    for (var i = 0; i < urls.length; i++) {
      try {
        var r = await fetch(urls[i] + (urls[i].indexOf("?") >= 0 ? "&" : "?") + "cb=" + Date.now(), { cache: "no-store", credentials: "omit" });
        if (!r.ok) { tried.push("HTTP " + r.status); continue; }
        var buf = await r.arrayBuffer();
        var u8 = new Uint8Array(buf);
        var h = await sha256Hex(u8.buffer);
        if (expectedSha && h !== expectedSha) { tried.push("sha-mismatch"); continue; }
        return u8;
      } catch (e) { tried.push(String(e && e.message || e).slice(0, 40)); }
    }
    throw new Error("内置资源读取失败（" + tried.slice(-3).join("；") + "），将尝试从 Git 在线文库自动补拉");
  }
  function gitManifestUrls() {
    var urls = [];
    if (window.__centerLibraryManifestUrl) urls.push(window.__centerLibraryManifestUrl);
    try { urls.push(new URL("../../kb/manifest.json", location.href).href); } catch (e) {}
    urls.push("https://medtool-release.github.io/medtool-record-release/kb/manifest.json");
    return urls.filter(function (u, i, arr) { return u && arr.indexOf(u) === i; });
  }
  function resolveGitUrl(manifestUrl, rel) {
    if (/^https?:\/\//i.test(rel)) return rel;
    try { return new URL(rel, manifestUrl).href; } catch (e) { return rel; }
  }
  async function fetchJsonFresh(url) {
    var sep = url.indexOf("?") >= 0 ? "&" : "?";
    var r = await fetch(url + sep + "kbts=" + Date.now(), { cache: "no-store" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return await r.json();
  }
  async function fetchGitManifest() {
    var urls = gitManifestUrls(), lastErr = null;
    for (var i = 0; i < urls.length; i++) {
      try {
        var m = await fetchJsonFresh(urls[i]);
        if (!m || m.schemaVersion !== 1 || !m.textbooks || !m.drugAdr) throw new Error("清单格式不符");
        return { manifest: m, url: urls[i] };
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error("无法读取 Git 知识库清单");
  }
  async function fetchVerified(url, expectedSha, expectedSize) {
    var urls = [url];
    try {
      var m = url.match(/^(https?:\/\/[^/]+\/medtool-record-release\/)(?:[^/]+\/)?(kb\/.+)$/);
      if (m) urls.push("https://raw.githubusercontent.com/medtool-release/medtool-record-release/main/" + m[2]);
    } catch (e) {}
    var lastErr = null;
    for (var i = 0; i < urls.length; i++) {
      try {
        var r = await fetch(urls[i], { cache: i === 0 ? "force-cache" : "no-store" });
        if (!r.ok) { lastErr = new Error("知识库文件下载失败（HTTP " + r.status + "）"); continue; }
        var buf = await r.arrayBuffer();
        if (expectedSize && buf.byteLength !== expectedSize) { lastErr = new Error("知识库文件大小校验不符"); continue; }
        var h = await sha256Hex(buf);
        if (expectedSha && h !== expectedSha) { lastErr = new Error("知识库文件 SHA256 校验不符，已拒绝写入"); continue; }
        return new Uint8Array(buf);
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error("知识库文件下载失败");
  }

  // --- Textbook import (replace by bookId via existing module) ---
  async function importTextbookZipBytes(bytes, fileLabel) {
    var f = new File([bytes], fileLabel || "textbooks.zip", { type: "application/zip" });
    var res = await window.__v535DataImport.importPackageFile(f);
    await window.__v535DataImport.refreshRuntime();
    return res;
  }

  // --- ADR import (only adverse_reactions text + identity/provenance fields) ---
  function parseAdrJsonl(text) {
    var out = parseJsonlRows(text);
    return out.map(function (r) {
      return {
        record_id: r.record_id || r.id,
        drug_name: r.drug_name || "",
        trade_name: r.trade_name || "",
        approval_number: r.approval_number || "",
        manufacturer: r.manufacturer || "",
        drug_category: r.drug_category || "未标注分类",
        adverse_reactions: typeof r.adverse_reactions === "string" ? r.adverse_reactions : "",
        adverse_reaction_status: r.adverse_reaction_status || "missing",
        dosage_status: "not_collected",
        contraindication_status: "not_collected",
        source_file: r.source_file || "",
        source_row: r.source_row || "",
        source_sha256: r.source_sha256 || "",
        extract_version: r.extract_version || "",
        library_version: r.library_version || ""
      };
    });
  }
  async function importAdrGzBytes(gzBytes, partMeta, fallbackVersion) {
    var text = await gunzipToText(gzBytes);
    var rows = parseAdrJsonl(text);
    if (partMeta && partMeta.recordCount && rows.length !== partMeta.recordCount) {
      throw new Error("药品副作用条数与清单不符（" + rows.length + " ≠ " + partMeta.recordCount + "）");
    }
    var ver = (partMeta && partMeta.version) || fallbackVersion || EMBEDDED.libraryVersion;
    await window.__v537Drug.replaceAdrRows(rows, {
      version: ver,
      versionCode: (partMeta && partMeta.versionCode) || EMBEDDED.drugAdr.versionCode,
      sourceSha256: (partMeta && partMeta.sourceExcelSha256) || EMBEDDED.drugAdr.sourceExcelSha256,
      jsonlSha256: (partMeta && partMeta.jsonlSha256) || "",
      extractVersion: (partMeta && partMeta.extractVersion) || EMBEDDED.drugAdr.extractVersion,
      sourceFile: "药品说明书数据库_医药数据查询(5).xlsx"
    });
    return rows.length;
  }

  // --- Bundled first sync (offline-first, replaces stale/duplicate versions) ---
  async function ensureBundledSynced(onStep) {
    var tbPart = EMBEDDED.textbooks, adrPart = EMBEDDED.drugAdr;
    var tb = await readTextbookState();
    var needTb = !(tb.books >= 14 && tb.count >= Math.floor(tbPart.recordCount * 0.99) && Number(tb.versionCode || 0) >= tbPart.versionCode);
    var adr = await readAdrState();
    var needAdr = !(adr.count >= Math.floor(adrPart.recordCount * 0.95) && Number(adr.versionCode || 0) >= adrPart.versionCode);
    if (needTb) {
      if (onStep) onStep("正在导入随包教材（14 本）…");
      var tbBytes = await readBundledBytes(tbPart.bundledFile, tbPart.bundledSha256);
      await importTextbookZipBytes(tbBytes, tbPart.bundledFile);
      state.syncedParts.push("textbooks-bundled");
    }
    if (needAdr) {
      if (onStep) onStep("正在导入药品副作用原文…");
      var adrBytes = await readBundledBytes(adrPart.bundledFile, adrPart.bundledSha256);
      await importAdrGzBytes(adrBytes, adrPart, adrPart.version);
      state.syncedParts.push("drugAdr-bundled");
    }
  }

  // --- Git online upgrade (versioned, SHA256 verified, only replaces outdated parts) ---
  async function doSync(manual) {
    state.phase = "syncing";
    state.lastError = "";
    refreshCenterUI();
    var localErrors = [];
    try {
      await ensureBundledSynced(function (msg) { state.phaseMsg = msg; refreshCenterUI(); });
    } catch (e) {
      localErrors.push("本机随包导入异常：" + (e && e.message || e));
    }
    state.phaseMsg = "正在检查 Git 中心文库更新…";
    state.phase = "git-checking";
    refreshCenterUI();

    var mres = await fetchGitManifest();
    var m = mres.manifest, mUrl = mres.url;
    state.lastGitCheckAt = Date.now();
    var applied = [];

    // Textbooks update (never downgrade below bundled versionCode)
    var tPart = m.textbooks;
    if (tPart.versionCode && tPart.versionCode >= EMBEDDED.textbooks.versionCode) {
      var curTb = await readTextbookState();
      var tbLocalStale = (curTb.books < 14 || curTb.count < Math.floor(tPart.recordCount * 0.99)) && Number(curTb.versionCode || 0) <= tPart.versionCode;
      if (tPart.versionCode > EMBEDDED.textbooks.versionCode ? (curTb.libraryVersion !== tPart.version || tbLocalStale) : (tPart.versionCode === EMBEDDED.textbooks.versionCode && tbLocalStale)) {
        state.phaseMsg = "正在从 Git 更新教材文库…";
        refreshCenterUI();
        var url1 = resolveGitUrl(mUrl, tPart.file);
        var b1 = await fetchVerified(url1, tPart.sha256, tPart.size);
        await importTextbookZipBytes(b1, tPart.file.split("/").pop());
        applied.push("textbooks");
      }
    }
    // Drug ADR update
    var aPart = m.drugAdr;
    if (aPart.versionCode && aPart.versionCode >= EMBEDDED.drugAdr.versionCode) {
      var curAdr = await readAdrState();
      var adrLocalStale = curAdr.count < Math.floor(aPart.recordCount * 0.95) && Number(curAdr.versionCode || 0) <= aPart.versionCode;
      if (aPart.versionCode > EMBEDDED.drugAdr.versionCode ? (curAdr.libraryVersion !== aPart.version || adrLocalStale) : (aPart.versionCode === EMBEDDED.drugAdr.versionCode && adrLocalStale)) {
        state.phaseMsg = "正在从 Git 更新药品副作用原文…";
        refreshCenterUI();
        var url2 = resolveGitUrl(mUrl, aPart.file);
        var b2 = await fetchVerified(url2, aPart.sha256, aPart.size);
        await importAdrGzBytes(b2, aPart, m.libraryVersion);
        applied.push("drugAdr");
      }
    }
    if (m.libraryVersion) {
      state.gitVersion = m.libraryVersion;
      lsSet(LS_GIT_VERSION, m.libraryVersion);
    }
    state.lastGitSyncAt = Date.now();
    lsSet(LS_LAST_GIT_SYNC, state.lastGitSyncAt);
    var finalTb = await readTextbookState().catch(function(){ return null; });
    var finalAdr = await readAdrState().catch(function(){ return null; });
    var dbHealthy = !!(finalTb && finalAdr && finalTb.books >= 14 && finalTb.count >= Math.floor(m.textbooks.recordCount * 0.95) && finalAdr.count >= Math.floor(m.drugAdr.recordCount * 0.95));
    state.lastError = dbHealthy ? "" : localErrors.join("；");
    state.phase = (dbHealthy && !localErrors.length) ? "ok" : (dbHealthy ? "ok" : "partial");
    state.phaseMsg = "";
    retryCount = 0;
    refreshCenterUI();
    return { ok: !state.lastError, libraryVersion: m.libraryVersion, applied: applied, manual: !!manual };
  }

  function scheduleRetry() {
    if (retryTimer || retryCount >= 4) return;
    var delays = [45, 120, 300, 900];
    var sec = delays[Math.min(retryCount, delays.length - 1)];
    retryCount++;
    retryTimer = setTimeout(function () {
      retryTimer = null;
      checkGitUpdate(false).catch(function () {});
    }, sec * 1000);
  }

  function checkGitUpdate(manual) {
    if (syncPromise) return syncPromise;
    syncPromise = doSync(manual).catch(function (e) {
      state.phase = "error";
      state.phaseMsg = "";
      var msg = String((e && e.message) || e || "网络暂不可达");
      if (/HTTP 404/.test(msg)) state.lastError = "Git 知识库清单尚未发布或暂不可达，已使用本机随包文库，后台自动重试";
      else if (/SHA256|校验/.test(msg)) state.lastError = msg + "；已保留本机原数据，后台自动重试";
      else state.lastError = "Git 在线升级暂未完成（" + msg.slice(0, 60) + "），不影响本机文库使用，后台自动重试";
      scheduleRetry();
      refreshCenterUI();
      return { ok: false, error: msg };
    }).finally(function () { syncPromise = null; });
    return syncPromise;
  }

  // --- Local search over textbooks & ADR (read-only, no cross-library fabrication) ---
  function searchTextbookLocal(q, limit) {
    var rows = (window.__v534Textbooks && window.__v534Textbooks.records) || [];
    var terms = String(q || "").toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length || !rows.length) return [];
    var out = [];
    for (var i = 0; i < rows.length; i++) {
      var wrap = rows[i], d = wrap.data || wrap;
      var title = String(d.sourceName || wrap.sourceName || d.bookId || "教材");
      var chap = String(d.chapterPath || d.title || "");
      var text = String(d.text || "");
      var head = (title + " " + chap).toLowerCase();
      var body = text.toLowerCase();
      var score = 0, okAll = true;
      for (var t = 0; t < terms.length; t++) {
        var term = terms[t];
        var hi = head.indexOf(term), bi = body.indexOf(term);
        if (hi < 0 && bi < 0) { okAll = false; break; }
        if (hi >= 0) score += 30;
        if (bi >= 0) score += (t === 0 ? 10 : 3) + Math.max(0, 5 - Math.min(5, Math.floor(bi / 400)));
      }
      if (!okAll) continue;
      out.push({ score: score, book: title, chapter: chap || title, text: text, sha: String(d.fileHash || wrap.sha256 || "").slice(0, 12) });
    }
    out.sort(function (a, b) { return b.score - a.score; });
    return out.slice(0, limit || 5);
  }

  async function runSearchInCard() {
    var box = document.getElementById("v544ClResults");
    if (!box) return;
    var q = String(ui.q || "").trim();
    if (!q) { ui.html = "<div class='cl-empty'>输入教材病名/主题或药品通用名、批准文号，检索本机中心文库原文。</div>"; box.innerHTML = ui.html; return; }
    var seq = ++ui.seq;
    box.innerHTML = "<div class='cl-empty'>正在检索中心文库…</div>";
    try {
      var parts = [];
      var tbLimit = ui.tab === "tb" ? 8 : (ui.tab === "all" ? 4 : 0);
      var adrLimit = ui.tab === "adr" ? 8 : (ui.tab === "all" ? 4 : 0);
      if (tbLimit) {
        var thits = searchTextbookLocal(q, tbLimit);
        if (thits.length) {
          parts.push("<div class='cl-group'>教材文库原文（" + thits.length + "）</div>" + thits.map(function (h) {
            return "<details class='cl-item'><summary><b>《" + esc(h.book.replace(/[《》]/g, "")) + "》</b><span>" + esc(h.chapter.slice(0, 42)) + "</span></summary><div class='cl-body'>" + esc(h.text.replace(/\s+/g, " ")) + "</div><div class='cl-src'>来源教材哈希前缀 " + esc(h.sha) + " · 仅供医生核对原文</div></details>";
          }).join(""));
        }
      }
      if (adrLimit && window.__v537Drug) {
        var ahits = window.__v537Drug.search(q, { limit: adrLimit }) || [];
        if (ahits.length) {
          var details = await Promise.all(ahits.map(function (r) { return window.__v537Drug.getDetail(r.id).catch(function () { return null; }); }));
          if (seq !== ui.seq) return;
          var cards = ahits.map(function (r, i) {
            var det = details[i] && details[i].detail || {};
            var txt = String(det.adverse_reactions || "").trim();
            var missing = r.as !== "available" || !txt;
            return "<details class='cl-item'><summary><b>" + esc(r.n) + "</b><span>" + esc(r.a || "批准文号未标注") + (r.m ? " · " + esc(r.m) : "") + "</span></summary>" +
              "<div class='cl-adr-label'>不良反应（副作用说明原文）" + (missing ? "<em>原文未明确/缺失 · 不等于无不良反应</em>" : "") + "</div>" +
              "<div class='cl-body'>" + (txt ? esc(txt) : "原文未标注具体不良反应内容。") + "</div>" +
              "<div class='cl-src'>来源 Excel 第 " + esc(r.row || "-") + " 行 · 仅核对原文，不自动生成处方或剂量</div></details>";
          }).join("");
          parts.push("<div class='cl-group'>药品副作用原文（仅不良反应，" + ahits.length + "）</div>" + cards);
        }
      }
      ui.html = parts.length ? parts.join("") : "<div class='cl-empty'>中心文库未检索到匹配内容（可换通用名或更短关键词）。</div>";
      if (seq === ui.seq) box.innerHTML = ui.html;
    } catch (e) {
      box.innerHTML = "<div class='cl-empty'>检索异常：" + esc(e.message || e) + "</div>";
    }
  }

  function statusSnapshotText() {
    var s = window.__v535DataImport ? null : null;
    return "";
  }

  function renderCenterCard(force) {
    var host = document.getElementById("v544CenterLibraryBox");
    if (!host) return;
    if (host.getAttribute("data-built") === "1") {
      // Update status lines in place without touching search input focus
      updateCardStatusText();
      if (ui.html && !document.getElementById("v544ClResults").getAttribute("data-populated")) {
        document.getElementById("v544ClResults").innerHTML = ui.html;
        document.getElementById("v544ClResults").setAttribute("data-populated", "1");
      }
      return;
    }
    host.setAttribute("data-built", "1");
    host.innerHTML =
      "<div class='cl-card'>" +
        "<div class='cl-top'><b>中心文库</b><span class='cl-pill' id='v544ClPill'>初始化中…</span></div>" +
        "<div class='cl-stats' id='v544ClStats'>正在统计本机文库…</div>" +
        "<div class='cl-git' id='v544ClGit'></div>" +
        "<div class='cl-err' id='v544ClErr' style='display:none'></div>" +
        "<div class='cl-search'>" +
          "<input id='v544ClQ' type='search' placeholder='搜教材病名 / 药品不良反应（药名、批准文号）' value='" + esc(ui.q) + "'>" +
        "</div>" +
        "<div class='cl-tabs'>" +
          "<button type='button' data-cl-tab='all' class='" + (ui.tab === "all" ? "on" : "") + "'>综合</button>" +
          "<button type='button' data-cl-tab='tb' class='" + (ui.tab === "tb" ? "on" : "") + "'>教材</button>" +
          "<button type='button' data-cl-tab='adr' class='" + (ui.tab === "adr" ? "on" : "") + "'>药品副作用</button>" +
        "</div>" +
        "<div id='v544ClResults' class='cl-results' data-populated='" + (ui.html ? "1" : "0") + "'>" + (ui.html || "<div class='cl-empty'>输入关键词即可检索教材原文与药品副作用原文。</div>") + "</div>" +
      "</div>";
    var inp = document.getElementById("v544ClQ");
    var timer = null;
    inp.addEventListener("input", function () {
      ui.q = inp.value;
      if (timer) clearTimeout(timer);
      timer = setTimeout(runSearchInCard, 320);
    });
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { if (timer) clearTimeout(timer); runSearchInCard(); } });
    host.querySelectorAll("[data-cl-tab]").forEach(function (b) {
      b.addEventListener("click", function () {
        ui.tab = b.getAttribute("data-cl-tab");
        host.querySelectorAll("[data-cl-tab]").forEach(function (x) { x.classList.toggle("on", x === b); });
        if (!ui.q.trim()) { ui.q = ui.tab === "adr" ? "阿莫西林" : (ui.tab === "tb" ? "高血压" : "阿莫西林"); inp.value = ui.q; }
        runSearchInCard();
      });
    });
    updateCardStatusText();
    // Prime counts asynchronously
    Promise.all([readTextbookState().catch(function () { return null; }), readAdrState().catch(function () { return null; })]).then(function (r) {
      state._tb = r[0]; state._adr = r[1];
      updateCardStatusText();
    });
  }

  function updateCardStatusText() {
    var pill = document.getElementById("v544ClPill");
    if (!pill) return;
    if (state._tbCount === undefined || state._forceCountRefresh) {
      state._forceCountRefresh = false;
      Promise.all([readTextbookState().catch(function () { return null; }), readAdrState().catch(function () { return null; })]).then(function (r) {
        state._tb = r[0]; state._adr = r[1];
        applyCounts();
      });
    } else {
      applyCounts();
    }
    function applyCounts() {
      var tb = state._tb, adr = state._adr;
      var st = document.getElementById("v544ClStats"), git = document.getElementById("v544ClGit"), err = document.getElementById("v544ClErr");
      if (tb && adr && st) {
        st.textContent = "教材 14 本（本机 " + tb.count.toLocaleString() + " 段） · 药品副作用原文 " + adr.count.toLocaleString() + " 条（仅不良反应）";
      }
      if (pill) {
        if (state.phase === "syncing" || state.phase === "git-checking") { pill.textContent = "同步中…"; pill.className = "cl-pill busy"; }
        else if (state.lastError) { pill.textContent = "本机可用 · Git 待重试"; pill.className = "cl-pill warn"; }
        else { pill.textContent = "随包内置 + Git 已开启"; pill.className = "cl-pill ok"; }
      }
      if (git) {
        var timeTxt = state.lastGitCheckAt ? new Date(state.lastGitCheckAt).toLocaleTimeString("zh-CN", { hour12: false, hour: "2-digit", minute: "2-digit" }) : (state.lastGitSyncAt ? new Date(state.lastGitSyncAt).toLocaleTimeString("zh-CN", { hour12: false, hour: "2-digit", minute: "2-digit" }) : "随包版");
        git.textContent = state.phaseMsg ? ("正在升级：" + state.phaseMsg) : ("Git 在线升级版本 " + (state.gitVersion || EMBEDDED.libraryVersion) + " · 最近检查 " + timeTxt);
      }
      if (err) {
        if (state.lastError && state.phase === "error") { err.style.display = "block"; err.textContent = state.lastError; }
        else { err.style.display = "none"; err.textContent = ""; }
      }
    }
  }

  var css = [
    "#v544CenterLibraryBox{margin:0 0 10px;}",
    "#v544CenterLibraryBox .cl-card{background:#f8fbff;border:1px solid #dbeafe;border-radius:12px;padding:11px;box-sizing:border-box;}",
    "#v544CenterLibraryBox .cl-top{display:flex;justify-content:space-between;align-items:center;gap:8px;}",
    "#v544CenterLibraryBox .cl-top b{font-size:14px;color:#0f172a;}",
    "#v544CenterLibraryBox .cl-pill{font-size:10.5px;font-weight:700;padding:3px 8px;border-radius:999px;background:#ecfdf5;color:#047857;}",
    "#v544CenterLibraryBox .cl-pill.busy{background:#eff6ff;color:#1d4ed8;}",
    "#v544CenterLibraryBox .cl-pill.warn{background:#fff7ed;color:#c2410c;}",
    "#v544CenterLibraryBox .cl-stats{font-size:12px;color:#1e3a8a;font-weight:700;margin-top:6px;line-height:1.4;}",
    "#v544CenterLibraryBox .cl-git{font-size:11px;color:#64748b;margin-top:3px;line-height:1.4;}",
    "#v544CenterLibraryBox .cl-err{font-size:11px;color:#b45309;background:#fffbeb;border-radius:6px;padding:5px 7px;margin-top:6px;line-height:1.4;}",
    "#v544CenterLibraryBox .cl-search{margin-top:9px;}",
    "#v544CenterLibraryBox .cl-search input{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:9px;padding:9px 10px;font-size:13px;background:#fff;font-family:inherit;}",
    "#v544CenterLibraryBox .cl-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:7px;}",
    "#v544CenterLibraryBox .cl-tabs button{border:1px solid #dbe4f0;background:#fff;color:#334155;border-radius:8px;padding:6px 4px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;}",
    "#v544CenterLibraryBox .cl-tabs button.on{background:#1d4ed8;border-color:#1d4ed8;color:#fff;}",
    "#v544CenterLibraryBox .cl-results{margin-top:8px;max-height:46vh;overflow:auto;}",
    "#v544CenterLibraryBox .cl-group{font-size:11.5px;font-weight:800;color:#475569;margin:6px 0 4px;}",
    "#v544CenterLibraryBox .cl-empty{font-size:11.5px;color:#64748b;padding:6px 0;line-height:1.5;}",
    "#v544CenterLibraryBox details.cl-item{border:1px solid #e2e8f0;border-radius:9px;background:#fff;margin-bottom:6px;padding:7px 8px;}",
    "#v544CenterLibraryBox details.cl-item summary{cursor:pointer;display:flex;flex-direction:column;gap:2px;list-style:none;}",
    "#v544CenterLibraryBox details.cl-item summary::-webkit-details-marker{display:none;}",
    "#v544CenterLibraryBox details.cl-item summary b{font-size:12.5px;color:#0f172a;}",
    "#v544CenterLibraryBox details.cl-item summary span{font-size:11px;color:#475569;line-height:1.35;}",
    "#v544CenterLibraryBox .cl-body{white-space:pre-wrap;line-height:1.6;font-size:12px;color:#1f2937;margin-top:6px;word-break:break-word;}",
    "#v544CenterLibraryBox .cl-adr-label{font-size:11px;font-weight:700;color:#1e40af;margin-top:7px;}",
    "#v544CenterLibraryBox .cl-adr-label em{font-style:normal;color:#b45309;margin-left:5px;}",
    "#v544CenterLibraryBox .cl-src{font-size:10.5px;color:#94a3b8;margin-top:6px;}",
    "#v537DrugFab{display:none!important;}"
  ].join("\n");
  var styleEl = document.createElement("style");
  styleEl.id = "centerLibraryV544Css";
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  // Public API for software linkage & verification
  window.__centerLibrary = {
    __installed: true,
    version: EMBEDDED.libraryVersion,
    embedded: EMBEDDED,
    status: function () {
      return Promise.all([readTextbookState().catch(function () { return null; }), readAdrState().catch(function () { return null; })]).then(function (r) {
        return { phase: state.phase, lastError: state.lastError, lastGitCheckAt: state.lastGitCheckAt, gitVersion: state.gitVersion || EMBEDDED.libraryVersion, textbooks: r[0], drugAdr: r[1], syncedParts: state.syncedParts.slice() };
      });
    },
    checkGitUpdate: function (manual) { state._forceCountRefresh = true; return checkGitUpdate(!!manual); },
    ensureBundled: function () { state._forceCountRefresh = true; return checkGitUpdate(false); },
    renderCenterCard: function (force) { return renderCenterCard(!!force); },
    searchTextbooks: function (q, n) { return searchTextbookLocal(q, n || 8); },
    searchDrugs: function (q, n) { return window.__v537Drug ? window.__v537Drug.search(q, { limit: n || 8 }) : []; },
    openCenter: function () { if (window.__v541UpdateCenter) window.__v541UpdateCenter.openCenter(); }
  };

  // Hook home bottom 检查更新 button so it also refreshes 中心文库 Git manifest (capture, non-blocking)
  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#v541CheckUpdateBtn, button[aria-label="查看知识库自动导入状态"]') : null;
    if (t) { checkGitUpdate(false).catch(function () {}); }
  }, true);

  function startBoot() {
    if (bootStarted) return;
    if (!window.__v535DataImport || !window.__v537Drug || !(window.__v544AssetBridge || window.readBundledAssetBlob)) {
      setTimeout(startBoot, 600); return;
    }
    bootStarted = true;
    setTimeout(function () {
      checkGitUpdate(false).then(function () {
        if (document.getElementById("v544CenterLibraryBox")) renderCenterCard(true);
      }).catch(function () {});
    }, 1800);
    // Periodic automatic Git check while app stays open (every 30 min when visible)
    setInterval(function () {
      if (document.visibilityState === "hidden") return;
      if (Date.now() - Number(state.lastGitCheckAt || 0) < 28 * 60 * 1000) return;
      checkGitUpdate(false).catch(function () {});
    }, 30 * 60 * 1000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startBoot);
  else startBoot();
})();
/* CENTER_LIBRARY_V544_END */

