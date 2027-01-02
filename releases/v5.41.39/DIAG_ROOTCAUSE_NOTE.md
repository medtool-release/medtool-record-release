# 真机诊断日志根因记录

- 设备环境：Android WebView（RMX3888），报告版本 5.41.36（205），URL `file:///android_asset/medical-record-v541.html`。
- 报错：`Uncaught ReferenceError: BUILD_NAME is not defined`，栈 `renderModal`（本机账号面板渲染）→ `openModal`。
- 定位：`web-code205/assets/medical-record-v541.html` 第 2010 行按钮模板 `'检查更新 · 当前 v' + BUILD_NAME + '</button>'`（第 1926 行为 openModal 调用 renderModal），而 BUILD_NAME 定义在后方另一个 IIFE 闭包内未导出到 window。
