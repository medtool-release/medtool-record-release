# GitHub Releases + Pages/raw 发布清单（v5.41.9 / code176）

> 状态：**待用户确认，尚未上传、尚未创建 Release、尚未推送 Git**。
> 本工程只在本地生成暂存目录 `dist/github-release-v5.41.9/` 与 Pages 目录 `site/`。

## 0. 必须由用户确认的发布项

1. **版本与 tag**：`v5.41.9` / versionCode `176`，渠道 beta，最低支持 175。
2. **Release notes**：`dist/github-release-v5.41.9/RELEASE_NOTES.md`（可改）。
3. **资产清单**：下面 7 个二进制是否全部随 Release 发布；药品包 31MB、教材 14MB 等是否接受。
4. **仓库可见性（关键）**：仓库 `medtool-release/medtool-record-release` 是 **public 还是 private**。
   - 若为 **private**：GitHub Release 资产下载通常要求登录授权，**Android App 无法内置匿名 token 直接下载**，不能把私有 Release 当成 App 可直接更新的源。
   - 若终端用户要在 App 内直接更新：必须把仓库与 Release 资产设为 **public**，或改用公共 CDN/对象存储/带签名下载后端（OSS 仅为可选备用，见文末）。
5. **Pages 与自定义域名**：是否启用 GitHub Pages、用 `gh-pages` 还是 `main` 根目录、是否绑定自定义域名/HTTPS/CDN。
6. **raw manifest 入口**：是否接受
   `https://raw.githubusercontent.com/medtool-release/medtool-record-release/main/latest/release-manifest.json`
   作为 App 默认/手动填写源；raw 有缓存，正式更新建议用固定域名或加 `?t=` 之外的版本化策略。
7. **更新开关与回滚**：确认 App 端自动检查开关、手动填源、失败重试、模块手动导入/回滚已随 code176 实现。

## 1. 待上传资产（dist/github-release-v5.41.9/）

| 大小(bytes) | 文件 | SHA-256 |
|---:|---|---|
| 4,039,040 | medtool-record-v5.41.9-code176-release.apk | `0645c715a03dc012f6f4a5b5a812f01746ce64f3027ad0849b2276c258c03a9f` |
| 13,970,754 | textbook-grassroots-v2-14books-20270101.zip | `cea663476b9853d0e6b330e493ea3ecba558fd3bdd3aac127f74e7785d9c7010` |
| 3,331,497 | icd10-medical-insurance-v2-20270101.zip | `e3de07ba70265398e661202c38fc447fff709f8b45a7a23dfef55debfdd1d8ee` |
| 31,319,259 | drug-instructions-core-yaozs-v1-20270101.zip | `a1a1dd33a313c0daf582525f52cdc3ee1d248aa7fa70fca23c4de1a793d7e944` |
| 2,377 | lab-entry-templates-20270101.zip | `82cc0f61951ece72205b8d11365f880868ecea0ad184b810c729592beef4f834` |
| 76,386 | drg30-core-dictionary-20270101.zip | `fe9a1140dd954896d2a941e46a5dc8bd306c79abed40f09ad1276988c4cb9dd8` |
| 16,386 | dip-grassroots-first-batch-20261008.zip | `eddfce08ae0cab6308e99f376b994e90c2a115b6f55fbd8586c508ce431cd93d` |

统一校验和：`dist/github-release-v5.41.9/SHA256SUMS.txt`（`sha256sum -c` 已在脚本中执行）。
另有 `release-manifest.json`（已用本地 ECDSA JWK 签名，`publicationStatus=pending-publication`）、`RELEASE_NOTES.md`。

> 完整 DIP30、DRG-ICD 映射、OCR 无真实包，manifest 中保持 `package-script-only`/`missing`，未伪造 URL、哈希或版本。

## 2. 发布步骤（确认后执行；默认 dry-run）

```bash
cd /home/user/Doubao/chats/38462738330906626/release-update-center-v542

# 本地组装 + 校验（不联网）
bash scripts/github_release.sh

# 确认后真正创建/上传（gh 会使用本机已登录凭据；脚本不读取/打印 token）
bash scripts/github_release.sh --execute --yes \
  --repo medtool-release/medtool-record-release \
  --tag v5.41.9
```

无 `gh` 时的纯 API 备选（**不要把 token 写进脚本/日志/历史**；运行时注入，命令中用环境变量展开，回显时脱敏）：

```bash
# 仅示例：token 只存在于当前 shell 环境变量，不入库、不入产物
: "${GITHUB_TOKEN:?请先 export GITHUB_TOKEN}"
REPO=medtool-release/medtool-record-release
TAG=v5.41.9
# 1) 创建 Release（若已存在则跳过/改用 PATCH）
curl -sS -X POST -H "Authorization: Bearer $GITHUB_TOKEN" \
  -H "Accept: application/vnd.github+json" \
  "https://api.github.com/repos/$REPO/releases" \
  -d "{\"tag_name\":\"$TAG\",\"name\":\"$TAG\",\"body\":$(python3 -c 'import json,sys;print(json.dumps(open("dist/github-release-v5.41.9/RELEASE_NOTES.md").read()))')}"
# 2) 逐个上传资产（upload_url 由创建响应获得，带 name= 参数）
#    curl -X POST -H "Authorization: Bearer $GITHUB_TOKEN" \
#      -H "Content-Type: application/octet-stream" \
#      "https://uploads.github.com/repos/$REPO/releases/<id>/assets?name=<file>" \
#      --data-binary "@dist/github-release-v5.41.9/<file>"
```

## 3. Pages / raw 站点

`site/` 是**轻量目录**：`index.html`、`latest/release-manifest.json`、`releases/v5.41.9/release-manifest.json`、
`modules/module-catalog.json` 与各 `.module.json` 侧车、`SHA256SUMS.txt`、发布说明；**不含大 ZIP/APK**。

```bash
bash scripts/github_pages_deploy.sh            # dry-run，只打印 git 命令
bash scripts/github_pages_deploy.sh --execute --i-understand-push --layout gh-pages
```

- raw 固定入口（提交到 main 后）：
  `https://raw.githubusercontent.com/medtool-release/medtool-record-release/main/latest/release-manifest.json`
- Pages 入口（启用后）：
  `https://medtool-release.github.io/medtool-record-release/latest/index.html`
- 缓存：`latest/release-manifest.json`、`SHA256SUMS.txt`、`index.html` 设 `no-cache`/短缓存；
  版本化 APK/ZIP 在 Release 域名，可长缓存。自定义域名需 HTTPS 与 CORS（`Access-Control-Allow-Origin: *`）、Range 支持。

## 4. 上传后必须做的远端核验与状态翻转

1. 对每个资产 `curl -sIL` 检查 HTTP 200 与 `Content-Length` 等于本地大小；APK 与小模块可下载后 `sha256sum` 比对。
2. 用远端 manifest 独立验签（下载到临时文件）：
   ```bash
   curl -sSL -o /tmp/remote-manifest.json \
     "https://raw.githubusercontent.com/medtool-release/medtool-record-release/main/latest/release-manifest.json"
   python3 scripts/verify_update_manifest.py --manifest /tmp/remote-manifest.json \
     --modules-dir modules --cert-sha256 4eebeb77f79f0f3c2e2ac5899e5cb5e42571f986c794dc02d742677173e22ff1
   ```
3. 远端可达且哈希一致后，把 URL 状态从 `pending-publication` 翻为 `published` 并重新签名、更新 Pages/raw：
   ```bash
   python3 scripts/build_github_release.py --url-status published
   ```
   该命令对同一 APK/模块重生成（哈希不变、重新签名），并刷新 `site/`、`latest/` 与版本副本；
   随后重新提交/部署 Pages 与 raw manifest。
4. 重新生成下载页二维码（正式 Pages/自定义域名确定后），更新 `index.html` 与 `assets/download-qr.png`。

## 5. 隐私与密钥红线

只上传：APK、公共医学/模板/OCR 资源、manifest、校验和、发布说明、页面。
**禁止**上传：病历、患者信息、草稿、迁移包、附件、`keystore/.jks`、更新私钥 JWK、管理员私钥、`.env`、对象存储/GitHub token。
签名 JWK 仅在本地用于 manifest 签名，不进入 Git、Release、日志、截图或交付 ZIP。

## 6. OSS 可选备用（非主路径）

GitHub Releases/Pages 为推荐正式方向。若未来需要国内 CDN/大文件分发或私有仓库匿名下载，
再评估阿里云 OSS/腾讯云 COS：公共读桶 + 私有写、RAM 子账号或运行时环境变量、CORS/Range/缓存、
自定义域名备案；不得把临时豆包短链或带签名的 TOS 地址作为长期源。当前工程未包含可执行 OSS 上传脚本，
需要时再按 `DEPLOYMENT.md` 第 5 节实现并评审。
