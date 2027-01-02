# code197 原生安卓 WebView 壳源码（Kotlin）

对应 v5.41.28（versionCode 197）APK 使用的原生壳源码，共 14 个 Kotlin 文件。

- 本目录修复：`switchTab` 给 WebView 外层容器传入 `LinearLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT)`，解决 code196 默认 `WRAP_CONTENT` 导致子 View 高度塌缩、画面横切与下方大片空白。
- `build.gradle` 中的签名密码已替换为环境变量引用，仓库不保存 keystore 文件、签名密码或任何私钥。
