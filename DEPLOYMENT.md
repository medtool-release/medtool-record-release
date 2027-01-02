# 部署说明：v542 静态更新中心

> **2027-01-01 路线：推荐 GitHub Releases（二进制资产）+ GitHub Pages/raw（manifest/页面）。**
> 完整步骤、资产清单、私有仓库限制与确认项见 [`GITHUB_RELEASE_CHECKLIST.md`](GITHUB_RELEASE_CHECKLIST.md)。
> 下文 R2/COS/OSS 与自定义域名仅作为**可选备用/国内加速**方案；在没有真实账号与上传成功证据前，
> 工程内所有 URL 均为占位或 `pending-publication`，不得声称已发布、可下载或已上线。

本文件描述如何把本目录发布为**固定 HTTPS 静态源**。当前工程**尚未上线、未上传、未声称发布成功**；所有域名、账号、对象存储、备案与付费资源均需运维/负责人提供。

## 0. 推荐：GitHub Releases + Pages/raw

- 二进制（APK、模块 ZIP）走 GitHub Release 资产，版本化、不可变、带下载计数与 HTTPS。
- manifest、下载页、模块侧车与校验和走 GitHub Pages 或 raw（`main` 分支），固定入口
  `latest/release-manifest.json`。
- 一键本地组装：`python3 scripts/build_github_release.py`；发布：`scripts/github_release.sh --execute`（默认 dry-run）；Pages：`scripts/github_pages_deploy.sh`（默认 dry-run）。
- **私有仓库限制**：private 仓库的 Release 资产下载通常要求登录授权，Android App 无法内置匿名 token；
  面向终端用户的直接更新必须使用 public 仓库/资产，或公共 CDN/对象存储/签名下载后端。
- 上传并远端核验后，用 `--url-status published` 重新生成签名 manifest 并刷新 Pages/raw。

## 1. 必须满足的发布形态

1. **固定 manifest 入口**：`https://<正式域名>/latest/release-manifest.json`，App 内更新检查只配置这一个稳定 URL（或其镜像）。
2. **不可变版本化路径**：
   - APK：`/releases/<versionName>/<明确文件名>.apk`
   - 版本 manifest：`/releases/<versionName>/release-manifest.json`
   - 模块包：`/modules/<id>-<version>.zip`
   同一版本文件发布后不得覆盖；修复请发新版本号。
3. **模块与 APK 同域或受控跨域**：CORS 允许 `GET/HEAD`（见第 6 节），支持 `Range` 请求（断点续传/弱网重试）。
4. **HTTPS 与证书一致性**：manifest 中 `signingCertificateSha256` 必须与 code176 APK 实际签名证书一致；`verify_update_manifest.py --cert-sha256` 会比对（冒号/连字符/大小写均归一化）。
   - code176 已固化指纹：`4E:EB:EB:77:F7:9F:0F:3C:2E:2A:C5:89:9E:5C:B5:E4:25:71:F9:86:C7:94:DC:02:D7:42:67:71:73:E2:2F:F1`，与提供的无冒号小写串 `4eebeb77f79f0f3c2e2ac5899e5cb5e42571f986c794dc02d742677173e22ff1` 为同一指纹，**不存在实际不一致**。
   - code176 APK 为 v2 签名（`META-INF/` 无 v1 证书块），`keytool -printcert -jarfile` 无输出属正常；签名有效性最终以 App 安装校验/构建单元为准。
5. **私钥与凭据隔离**：签名 JWK、APK keystore 及密码、对象存储/CDN 密钥只存在于构建机或 CI Secret，不进入本目录、Git、HTML、日志、截图、APK 或发布压缩包。

> 实测记录（2027-01-01，仅用于说明风险，不保存会过期的签名 URL）：旧短链
> `https://ecn1fsty3kg1.doubao.link/app/app_17n0gmzsjqg/updates/release-manifest.json`
> 返回 `302` 到对象存储临时签名地址（`X-Tos-Expires=600`，约 10 分钟过期），最终 JSON 为 `versionCode 167 / 5.41.1`，响应头含 `Access-Control-Allow-Origin: *`。
>
> **结论：豆包临时短链/带签名的 TOS 地址不能作为长期 manifest 或模块源**：签名过期后更新检查直接失败；短链域名也不受我方控制，无法保证 CORS、缓存、Range、版本不可变与审计。临时文件分发（一次性下载二维码/聊天附件）可以使用，但必须明确“短期有效”，且不得写入 App 长期更新配置或印刷二维码。

### 1.1 code176 固化状态（2027-01-01）

- 已把 APK 硬链接到 `releases/v5.41.9/medtool-record-v5.41.9-code176-release.apk`（4,039,040 B，SHA-256 `0645c715…03a9f`），`latest/` 与 `releases/v5.41.9/` manifest 为 release 清单并通过签名/验签/哈希检查。
- 清单内 `apkUrl` 与各模块 URL 当前使用**保留占位域名** `https://stable.example/...`（`apkUrlStatus=placeholder-not-published`），**不是可下载地址，也不代表已上线**；同时写入 `apkRelativePath`/模块 `packagePath`，随静态目录整体托管或本地起服务时，下载页可用相对路径直接取包。
- 正式部署时：把整个目录上传到固定域名/对象存储，用真实 HTTPS 域名重跑 `release_after_apk.sh`（APK/模块哈希不变，仅 URL 变化，需重新签名），重新生成二维码，并按第 10 节公网验收。不要把 `stable.example` 或豆包临时短链写进 App 长期配置。

## 2. 目录与缓存策略

| 路径 | 缓存建议 | 原因 |
|---|---|---|
| `latest/release-manifest.json` | `Cache-Control: no-cache`（或 `max-age=60, must-revalidate`） | 客户端要尽快看到新版本；禁止长缓存 |
| `releases/<version>/*`（APK、版本 manifest、说明） | `public, max-age=31536000, immutable` | 版本化且不可变；文件名带版本/哈希更佳 |
| `modules/*.zip`、`modules/*.module.json` | `public, max-age=31536000, immutable` | 文件名含版本；内容变更必须换文件名 |
| `modules/index.html`、根 `index.html` | `max-age=300` | 下载页可短缓存 |
| `assets/*`（二维码等） | `max-age=86400` | 变更不频繁 |
| `SHA256SUMS.txt` | `no-cache` | 校验清单需最新 |

注意：

- manifest 内模块 URL 必须与实际上传路径完全一致（含 `/modules/` 前缀与文件名）；生成器默认拼 `<baseUrl>/modules/<packageFile>`。
- ZIP/APK 不要开启压缩（`Content-Encoding: gzip/br` 对已压缩二进制无收益，还可能影响 Range 与校验）。
- 确保对象存储/CDN 对 `Range: bytes=...` 返回 `206 Partial Content` 与 `Content-Range`；若做断点续传，拼接后必须重新校验整体 SHA-256（App 侧已要求）。

## 3. 方案 A：GitHub Pages + GitHub Releases（最省事，适合海外/内测）

1. 新建仓库（或在现有仓库），把本目录内容提交到 `gh-pages` 分支（或 `/docs` 目录并开启 Pages）。
2. 仓库 Settings → Pages → Source 选择对应分支与根目录；得到 `https://<user>.github.io/<repo>/`。
3. 固定入口即：
   `https://<user>.github.io/<repo>/latest/release-manifest.json`
4. APK 作为 **GitHub Release 资产**上传（不要塞进 Pages 目录也可以，但建议同时保留 `releases/<version>/` 副本与 `SHA256SUMS.txt`）：
   ```bash
   gh release create v5.41.9 \
     "releases/v5.41.9/medtool-record-v5.41.9-code176-release.apk" \
     --title "v5.41.9 (code176)" \
     --notes-file releases/v5.41.9/RELEASE_NOTES.md
   ```
5. 若使用自定义域名：在 Pages 设置配置域名并开启 Enforce HTTPS；GitHub 自动签发证书。
6. GitHub Pages 对单文件大小、仓库容量与流量有上限；**31 MB 药品模块与后续更大的 OCR 资源不适合长期依赖 Pages**，应放对象存储（方案 B/C），manifest 中 URL 指向对象存储/CDN 域名。

> 注意：GitHub 仓库公开后，目录内任何私钥/密码都会泄漏。提交前确认 `.gitignore` 生效（见第 8 节），且本目录不含 `secrets/`。

## 4. 方案 B：Cloudflare R2（S3 兼容，适合大模块与 CDN）

1. 创建 R2 bucket（如 `medtool-release`），关闭公开列举或按前缀授权；配置**自定义公开域名**（如 `https://update.example.com`）或使用 `r2.dev` 临时域（不建议长期）。
2. 本机安装 `rclone`，用 S3 兼容配置接入；密钥只写在 `~/.config/rclone/rclone.conf`（权限 600）或 CI Secret。
3. 上传并设置缓存头（脚本仅打印命令，不执行）：
   ```bash
   python3 scripts/publish_static_directory.py --print-commands \
     --domain update.example.com --bucket medtool-release
   ```
   核心命令：
   ```bash
   # manifest：短缓存
   rclone copy latest/ r2:medtool-release/latest/ \
     --header "Cache-Control:public,max-age=60"
   # 版本化产物：长缓存、不可变
   rclone copy releases/ r2:medtool-release/releases/ \
     --header "Cache-Control:public,max-age=31536000,immutable"
   rclone copy modules/ r2:medtool-release/modules/ \
     --header "Cache-Control:public,max-age=31536000,immutable"
   rclone copy index.html r2:medtool-release/index.html \
     --header "Cache-Control:public,max-age=300"
   ```
4. 在 Cloudflare 为自定义域名开启 CDN 缓存、HTTPS、Range 支持；确认 CORS 策略允许 App 源（`Origin: null` 或具体 App 源）的 `GET/HEAD`。
5. 上传后用 `curl -I` 与 `curl -r 0-1023` 验证 200/206、`Content-Length`、`Cache-Control`、`Access-Control-Allow-Origin`。

## 5. 方案 C：腾讯云 COS + 国内 CDN（国内手机访问，需备案）

1. 开通 COS，创建存储桶（如 `medtool-release`），上传本目录；建议使用**自定义域名**并接入国内 CDN。
2. **国内 CDN/自定义域名必须完成 ICP 备案**（域名、主体、备案号），未备案域名在国内无法稳定提供 HTTP 服务；备案与 CDN 开通周期需提前安排。
3. COS 配置：
   - 跨域访问 CORS：允许来源为 App 实际 Origin（无网页源时可仅对 `GET/HEAD` 配置 `*`，但不得允许带凭据的任意源）；允许方法 `GET,HEAD`，暴露 `Content-Length`、`Content-Range`、`ETag`。
   - 缓存：在 CDN 控制台按路径配置（manifest 不缓存/短缓存，`releases/`、`modules/` 长缓存）。
   - 权限：APK/模块可公开读（无患者数据），但**写权限与密钥严格隔离**；不要开启公开写。
   - Range：COS 默认支持范围请求；如经 CDN，确认 CDN 开启 Range 回源。
4. 使用 `coscmd` 上传（密钥走环境变量/配置文件，不写入脚本）：
   ```bash
   COS_SECRET_ID="$COS_SECRET_ID" COS_SECRET_KEY="$COS_SECRET_KEY" \
     coscmd upload -r latest/ medtool-release/latest/
   COS_SECRET_ID="$COS_SECRET_ID" COS_SECRET_KEY="$COS_SECRET_KEY" \
     coscmd upload -r releases/ medtool-release/releases/
   COS_SECRET_ID="$COS_SECRET_ID" COS_SECRET_KEY="$COS_SECRET_KEY" \
     coscmd upload -r modules/ medtool-release/modules/
   COS_SECRET_ID="$COS_SECRET_ID" COS_SECRET_KEY="$COS_SECRET_KEY" \
     coscmd upload index.html medtool-release/index.html
   ```
5. 上传后验证：
   ```bash
   curl -sSI https://update.example.com/latest/release-manifest.json | grep -iE 'HTTP/|cache-control|access-control-allow-origin|content-type'
   curl -sI -r 0-1023 https://update.example.com/modules/<pkg>.zip | grep -iE 'HTTP/|content-range|content-length'
   ```

## 6. CORS / Range / HTTPS 验收清单

- [ ] `latest/release-manifest.json` 与模块 URL 均为 HTTPS（App 只接受 https）。
- [ ] 预检/简单请求返回正确 `Access-Control-Allow-Origin`；若 App 为原生请求，CORS 主要影响网页更新中心，仍建议配置。
- [ ] `HEAD/GET` 可用，`Content-Length` 与本地 `SHA256SUMS.txt`/manifest 一致。
- [ ] Range 请求返回 `206` 与 `Content-Range`；不支持时 App 降级为整包下载（不得把断点续传拼接当已校验）。
- [ ] manifest 缓存 ≤ 60s 或 `no-cache`；版本化资源 `immutable` 长缓存。
- [ ] 下载页在手机浏览器可打开，二维码指向正式域名（不是临时短链）。

## 7. 二维码与下载页

- 上线域名确定后重新生成（当前 `assets/download-qr.png` 编码的是保留占位域名 `https://stable.example/latest/index.html`，**仅用于排版验证**）：
  ```bash
  python3 scripts/generate_download_qr.py \
    "https://<正式域名>/latest/index.html" assets/download-qr.png
  ```
- 二维码内容必须是长期固定页面；不要把带签名的对象直链、豆包短链编码进印刷二维码。
- 下载页 `index.html` 从 `latest/release-manifest.json` 渲染；直接双击文件（`file://`）时 fetch 会被浏览器拦截，属于预期，可用 `python3 -m http.server` 或正式托管验证。

## 8. 密钥、keystore 与 CI 保管

- 签名 JWK：`../medical-center-db/secrets/v541_update_signing_jwk.json`（本地 0600）。**只在生成 manifest 的构建机使用**；manifest 只包含公钥可推导的签名，不包含私钥。
- APK keystore：`../medical-center-db/secrets/v541_release_keystore.jks` 与密码文件、`v541_release_signing.env`；与 code175/code176 同证书（证书指纹见 `v541_release_keystore.metadata.json`，该指纹是公开信息，可写入 manifest）。
- 对象存储/CDN 密钥：仅放 CI Secret、本机环境变量或受控配置文件；禁止 `git add`、禁止写进 `index.html`/README/日志/截图/发布 ZIP。
- 建议 `.gitignore`：
  ```gitignore
  *.jks
  *.keystore
  *.pem
  *.key
  *.env
  secrets/
  **/secrets/
  ```
- 密钥轮换：若怀疑泄漏，立即在对象存储/CDN/签名侧轮换；ECDSA 密钥轮换需要 App 内置新公钥并走兼容过渡，不能静默更换导致旧客户端验签失败。
- 本工程不包含、也不会上传任何密钥；`publish_static_directory.py` 只打印命令，不读取或上传凭据。

## 9. 正式上线前需要负责人提供的输入

1. **固定域名**（如 `update.xxx.com`）与 HTTPS 证书；国内访问需完成 **ICP 备案**。
2. **托管账号与资源**：GitHub Pages/仓库，或 Cloudflare R2（账号、bucket、自定义域），或腾讯云 COS + CDN（APPID、bucket、SecretId/SecretKey、备案域名）。
3. **APK 构建产物**：code176 正式 release APK、版本号/versionCode、发布说明、与 code175 一致的签名证书指纹。
4. **模块发布确认**：药品说明书等大模块的导入方式告知文案；DRG/DIP/OCR 若暂不发布，保留 `sourceAvailable=false` 与生成步骤，不填占位 URL 冒充已发布。
5. **缓存与 CORS 策略确认**：manifest 短缓存、版本资源长缓存、Range 与 CORS 配置责任人。
6. **更新开关与回滚**：确认 App 端“自动检查更新”开关、手动检查、失败重试、保留最近版本与手动导入入口已随 code176 实现（见规格 §3）。
7. **发布窗口与灰度**：channel（beta/stable）、是否强制更新、最低支持 versionCode、灰度范围。

## 10. 上线后验证

```bash
# 1) 公网 manifest 可访问且为最新版本
curl -sS https://<域名>/latest/release-manifest.json -o /tmp/manifest.json
python3 scripts/verify_update_manifest.py --manifest /tmp/manifest.json \
  --cert-sha256 <CERT_SHA256>

# 2) APK 与模块可达、大小/哈希一致（把 URL 下载到本地后用 --apk 校验）
curl -sS -o /tmp/app.apk https://<域名>/releases/v5.41.9/<apk>
python3 scripts/verify_update_manifest.py --manifest /tmp/manifest.json --apk /tmp/app.apk

# 3) Range/CORS/缓存头
curl -sI https://<域名>/latest/release-manifest.json
curl -sI -r 0-1023 https://<域名>/modules/<pkg>.zip
```

- 用真机验证：检查更新→下载→校验→安装→覆盖安装（同证书）；模块下载/校验/手动导入/回滚；关闭自动检查后不再请求 manifest。
- 若使用 CDN，发布后对 `latest/release-manifest.json` 做主动刷新；版本化资源无需刷新（不可变）。

## 11. 明确不做的事

- 不把豆包临时短链、TOS 签名 URL、聊天附件链接作为长期更新源。
- 不在没有真实文件时填写模块 URL、SHA-256、大小、版本或“已发布”状态。
- 不自动上传、不代填对象存储密钥、不声称已上线/已托管/已发布。
- 不修改安卓源码、不运行 Gradle、不读取或搬运构建目录中的 APK（APK 由独立构建单元交付后，通过一键脚本计算哈希）。
