病历文书助手 · web-code194 单文件提速正式版（versionCode 196 / v5.41.27）

1. 入口：index.html 跳转至 ./assets/medical-record-v541.html?v=20270102-localfast2。
2. 单文件内联：medical-record-v541.html 内置全部脚本与样式（0 外部 script 请求），加载路径短、冷启动直接进入干净首页，不再闪现旧页面结构。
3. 更新中心：BUILD_CODE 与原生 APK versionCode 统一为 196；检查 latest/release-manifest.json 并校验 ECDSA P-256 签名与 APK SHA-256。
4. 公共医学库：14 本教材（9,199 段）、药品不良反应原文（15,445 条，仅不良反应字段）、ICD-10 医保2.0、检验示例模板、DRG3.0 原始字典、DIP 基层第一批子集随包自动校验导入，不暴露手动选 ZIP / 重试按钮，同时支持 kb/manifest.json 在线知识库更新。
5. 隐私：不含患者病历数据、迁移包或任何私钥；病历仅保存在使用者本机。
6. 本目录文件哈希见 SHA256SUMS.txt。
