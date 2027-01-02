病历文书助手 · web-code194 单文件提速与自动更新正式版（versionCode 197 / v5.41.28）

1. 入口：index.html 跳转至 ./assets/medical-record-v541.html?v=20270102-localfast3。
2. 单文件内联：全部脚本与样式内联于单一 HTML，0 外部 script 请求。
3. 自动更新：冷启动 1.5 秒自动检查 latest/release-manifest.json（校验 ECDSA P-256 签名与 APK SHA-256），发现更高版本立即弹窗，不受 24 小时检查间隔限制；当前版本 197 不弹自身更新。
4. 适配修复：修复部分手机 WebView 容器高度测量过小导致的卡片水平截断与下方大片空白，门户页与二级入口按视口高度合理分布。
5. 公共医学库与隐私：14 本教材（9,199 段）、药品不良反应原文（15,445 条）等随包自动离线导入并支持 kb/manifest.json 在线升级；不含患者病历、迁移包或私钥。
