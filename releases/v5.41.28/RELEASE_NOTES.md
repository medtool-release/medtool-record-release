# v5.41.28（versionCode 197）发布说明

## 修复与改进
- 修复部分手机原生 WebView 容器高度测量过小导致的「首页住院病历卡片被截断、下方大片空白」。
- 冷启动 1.5 秒内自动检测更新并立即弹窗提醒，移除旧版 24 小时跳过与 10 秒延迟限制；返回前台每 10 分钟检查。
- 保留非强制更新（forceUpdate=false），避免弱网下无法进入病历工作。

## 安装与数据安全
- 包名 `com.medtool.record`，正式签名证书 SHA-256 前缀 `4eebeb77…`，同签名覆盖安装保留本机病历、草稿、账号和设置。
- APK 托管于 GitHub Release v5.41.28：`https://github.com/medtool-release/medtool-record-release/releases/download/v5.41.28/medtool-record-v5.41.28-code197-release.apk`
- APK SHA-256：`f25bb7809193f7241515865dcad5750b0d53eb93d1ccdcef0374528b4e03d8fa`，大小：`19458918` 字节。

## 源码位置
- 在线与源码目录：`web-code197/`（`web-code194/` 保持原链接兼容）。
- 历史 code196 源码：`web-code196/`。
