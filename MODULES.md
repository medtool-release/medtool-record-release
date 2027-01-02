# 模块清点、打包与离线导入说明

> 真实哈希、大小、文件清单以 [`modules/module-catalog.json`](modules/module-catalog.json)
> 与 [`modules/SHA256SUMS.txt`](modules/SHA256SUMS.txt) 为准；每个 ZIP 旁的
> `<package>.module.json` 是该包的侧车元数据。本文不复制会随重建变化的长哈希。

## 1. 状态总览

| 模块 ID | 类型 | 版本 | 状态 | 导入方式 | 说明 |
|---|---|---|---|---|---|
| `textbook-grassroots-v2` | textbook | v2-14books-20270101 | **ready**（既有 ZIP 硬链接） | existing-jsonl-import | 14 本基层教材；包内自带 `manifest.json`/`summary.json` |
| `icd10-medical-insurance-v2` | icd10 | 2.0-20270101 | **ready**（既有 ZIP 硬链接） | existing-jsonl-import | 34181 条有效 JSONL；9 条待复核保留在 review 文件 |
| `drug-instructions-core-yaozs-v1` | drug_instructions | v1-20270101 | **ready**（既有 ZIP 硬链接，未二次压缩） | **manual-file-import** | 压缩包约 30 MB，解压 JSONL 约 369 MB；手动导入过渡方案 |
| `lab-entry-templates` | lab_templates | 20270101 | **ready**（既有 ZIP 硬链接） | manual-csv-import | 空白/示例 CSV 与逐行粘贴文本 |
| `drg30-core-dictionary` | drg | 3.0-core-20270101 | **ready**（本次新打包） | existing-jsonl-import | DRG 870 / ADRG 537 / MDC 27；**不含** DRG→ICD 映射 |
| `dip-grassroots-first-batch` | dip | grassroots-20261008 | **ready-partial**（本次新打包，子集） | existing-jsonl-import | 仅基层第一批 127 条；`isFullDipDictionary=false`，不是完整 DIP 字典 |
| `dip30-full` | dip | — | **package-script-only** | 规范化后导入 | 原始 `dip30_raw_rows.jsonl` 为分块解析行，需先规范化 |
| `drg-icd-mapping` | drg | — | **package-script-only**（待重传校验） | 规范化后导入 | 官方工作簿无稳定映射；ICD 集合此前移除待重传 |
| `ocr-resources` | ocr | — | **missing**（无本地模型包） | ocr-resource-download | 仅示例清单与下载校验脚本；无虚构 CDN 地址 |

状态词汇：

- `ready`：本地有真实包、真实 SHA-256/大小与侧车元数据，部署到固定域名并替换占位 URL 后可发布。
- `package-script-only`：有原始来源或解析脚本，但尚未形成可发布的规范化包；manifest 中 `sourceAvailable=false`。
- `missing`：本地无模型/数据；只提供清单示例、下载器与生成步骤。

## 2. 打包与重建

```bash
# 幂等：已存在且同大小的包走硬链接（同文件系统，不额外占盘），不重复压缩
python3 scripts/build_module_packages.py

# 只重建某个模块
python3 scripts/build_module_packages.py --only icd10-medical-insurance-v2

# DRG 额外包含完整解析/CC/排除大表（默认只打 DRG/ADRG/MDC 核心字典）
python3 scripts/build_module_packages.py --drg-full

# 药品：默认不重新压缩 369MB 解压数据；如需从解压目录重建：
python3 scripts/build_module_packages.py --rebuild-drug-from <解压目录>

# DIP30 等规范化 JSONL 就绪后的通用打包入口：
python3 scripts/build_module_packages.py \
  --package-jsonl dip30-full dip 20270101 \
  medical-center-db/processed/<规范化文件>.jsonl \
  --title "DIP 3.0 完整字典" --install-strategy existing-jsonl-import
```

每个新打 ZIP 的根目录含 `module.json`（`id/type/version/versionCode/files`）；
包外侧车 `<zip>.module.json` 额外记录外层 `packageSha256/packageSize`、来源、记录数与导入策略。

## 3. 药品说明书大模块（手动导入过渡）

- 现状：`drug-instructions-core-yaozs-v1-20270101.zip` 约 30 MB，内部主 JSONL 解压后约 369 MB / 114329 条。
- 策略（规格 §3.2）：**下载校验并保存 → 用户在现有医学库导入页选择已下载文件**。
  不得宣称已自动替换本地药品库；App 文案应明确“手动导入”。
- 导入前必须告知：“将替换/追加对应公共医学库，病历与草稿不受影响”；若无法自动备份该公共库，要求用户确认已备份或接受重建。
- 替换类导入先写临时库/临时目录，成功后再切换；失败保留旧库，不得半写入后删除旧数据。

## 4. DRG / DIP 的边界

- `drg30-core-dictionary` 仅包含核心分组字典（DRG/ADRG/MDC），来源为国家医保局 DRG 3.0 配置工作簿，
  包内附解析报告与来源文件 SHA-256。解析报告明确：官方工作簿在现有 sheet 中**没有稳定的国家 DRG→ICD 映射**，
  因此 `drg-icd-mapping` 标记为待重新上传/校验，不随核心包发布。
- `dip-grassroots-first-batch` 是基层第一批**子集**（127 条），每条带 `evidenceHash` 与来源 PDF 哈希；
  不能替代完整 DIP 病种/手术字典。完整 DIP30 需先把 `dip30_raw_rows.jsonl` 规范化（字段：病种编码/名称、
  主要手术编码/名称、分组规则等），通过非空与编码校验后再用 `--package-jsonl` 打包。
- 禁止把未校验、含 `undefined`、纸书页码或来源不明的数据作为模块发布；禁止编造版本号、哈希或下载地址。

## 5. OCR 资源

- 工程内**没有** OCR 模型、语言数据、WASM/worker 包，也没有可用 CDN 地址。
- 示例：[`modules/ocr/ocr-resource-manifest.example.json`](modules/ocr/ocr-resource-manifest.example.json)。
- 下载校验器（默认 dry-run，不会访问任何虚构地址）：

  ```bash
  python3 scripts/download_ocr_resources.py \
    --manifest modules/ocr/ocr-resource-manifest.example.json
  ```

- 真实资源发布流程：取得与 OCR 引擎匹配且可分发的文件 → 固定域名上传并计算 SHA-256/大小 →
  填写清单（可用同一 ECDSA 密钥签名）→ 加入顶层 manifest 的 `modules`（`sourceAvailable=true`）。
- OCR 资源失败时回退现有本地引擎/手动导入，不阻塞病历；图片默认不外发，自填 OCR 保持主动触发与明确告知。

## 6. 离线导入时的用户确认（App 侧必须展示）

1. 来源（固定域名/局域网/本地文件）、版本、大小、SHA-256 前若干位；
2. 校验结果（通过/失败）；失败时禁止导入并提示重新下载；
3. 导入类型与影响范围：“仅更新公共医学库/模板，病历、草稿、账号、迁移包、附件不受影响”；
4. 替换类操作的备份确认；导入中不可杀进程，失败保留旧库；
5. 支持回滚到最近一个已安装版本；模块安装不触碰 `localStorage`/IndexedDB 病历库。

## 7. 模块签名与顶层覆盖

- 在线清单中的每个模块都由顶层 `release-manifest.json` 的 ECDSA 签名覆盖（签名对象为删除 `signature` 的规范 JSON）。
- 若 ZIP 根目录内带 `module.json` 签名，使用同一 ECDSA P-256 私钥；验签公钥可从发布密钥的 `publicJwk` 派生。
- 离线导入若用户选择的是未在线校验的本地 ZIP，App 仍应展示包内 `module.json` 与用户手动核对的哈希/来源；
  离线包不得被描述为“官方已验证更新”，除非其签名可由内置公钥验证通过。
