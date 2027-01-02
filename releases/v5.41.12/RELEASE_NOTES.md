# v5.41.12（versionCode 179）

本次修复云电脑走查发现的更新检查与首屏渲染问题：

- 修复更新清单中 `packageManifest` 为字符串路径时被误判为无效的问题。
- 修复 `manual-file-import`、`manual-csv-import`、`ocr-resource-download` 等真实模块策略被旧白名单拦截的问题。
- 未发布、仅用于说明缺口的 OCR/DIP/DRG-ICD 占位模块不再阻止正式清单校验。
- 修复清单签名校验：规范串删除签名字段，并兼容原始 R||S 与 DER 两种 ECDSA 编码。
- WebView 启用软件渲染兼容层，降低部分新机型 GPU 合成层导致蓝启动页后白屏的概率。
- 保留 178 的启动看门狗二次确认、页面恢复自动关闭和“继续查看”。

## 校验

- APK SHA-256：`df0a14b2ab85118c27c0539de9e713a50889f9499555a746cad5f08f7ed90fd7`
- APK 大小：4039944 bytes
- 签名证书 SHA-256：`4eebeb77f79f0f3c2e2ac5899e5cb5e42571f986c794dc02d742677173e22ff1`

更新检查和公共资源下载不传输病历、患者信息、草稿或账号数据。
