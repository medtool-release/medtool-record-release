# v5.41.31（code200）

1）修复更新下载卡死：去掉点「立即更新」后主线程全量病历快照 `saveAutoSnapshot()`；原生 `startDownload` 已有包校验与 `installDownload` 哈希/签名校验全部移到 `io` 后台线程，主线程立即返回。
2）更新过程可退出：关闭弹窗、退后台或继续写病历不影响下载；支持 HTTP Range 断点续传；杀进程后下次启动 `resumeInterruptedDownload()` 自动续传。下载完成同时弹应用内悬浮安装提醒条与系统通知（`POST_NOTIFICATIONS`）。
3）账号胶囊：未激活红底闪动提醒（点按直达开通弹窗），激活后显示个人昵称。
4）本机账号页：个人昵称设置（首次可设，之后每 30 天限改一次并提示下次可改时间）；开通码 textarea 加 `v-no-float-edit` 豁免悬浮编辑器、可直接输入/粘贴/修改，支持一键从剪贴板填入；「设备申请码」默认展开并移到开通码框上方，附 1→2→3 步骤提示。
5）说明：用户提供的 `version: 5.41.26（193）` 日志来自 code198 包内旧版 `startup-diag.html` 写死字段；code200 包内 `startup-diag.html` 读取真实 BuildConfig 版本并以 `apkVersion` 输出。
