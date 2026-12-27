# 交接文档 · HANDOFF

> 最后更新：2026-12-27（五十音例词罗马音标注提交时）。项目目录：`/Users/xiaoyyu/GithubProjects/kotoba-path`（git 分支 `main`，远端 `origin https://github.com/seecrazy/kotoba-path.git`）。
> 相关文档：[README](../README.md) · [DESIGN](DESIGN.md) · [PROGRESS](PROGRESS.md)。

## 1. 当前状态

**全部内容、前端、音频与文档已完成并通过验收，仓库处于可部署状态，`main` 已推送到远端。** 仓库外仅剩在 GitHub 上确认 Pages 设置与工作流成功。

| 维度 | 状态 | 关键数据 |
| --- | --- | --- |
| 五十音 | ✅ 完成 | 平/片假名各 104 条，共 208 条；208 条例词逐假名罗马音共 622 个读音块（平 300 / 片 322）；笔顺 SVG 148 个；测验 102 题；音频 208 条 |
| 五十音例词罗马音 | ✅ 完成 | 例词以 `<ruby class="ex-ruby">` 逐读音块标注（拗音合并、促音并入后块、长音符沿用前一元音）；表格与笔顺弹窗同步展示；Schema / 生成 / 校验 / 冒烟测试覆盖 |
| N5–N1 | ✅ 完成 | 每级词汇 200、语法 30（60 例句）、课文 10、练习 50；共 5 级 |
| 译文与罗马音 | ✅ 完成 | 50 篇课文共 352 段、856 句逐句中文翻译；2508 条罗马音（词汇例句 1000 + 语法例句 300 + 课文段落 352 + 课文分句 856）；首页今日一词例句亦显示罗马音 |
| 按句播放与逐词对齐 | ✅ 完成 | 全部 50 篇课文按 `sentenceGroups` 逐句渲染；856 句各有单句音频与干净译文；11,263 个词块以 ruby 方式逐词对齐假名 / 汉字与罗马音；工具栏「按句播放」连续播放并高亮 / 自动滚动当前句，支持单句独立播放；全文朗读可中断队列 |
| 音频 | ✅ 完成 | 3414 个 MP3，非空，按字节合计 86.1 MB（`ja-JP-NanamiNeural`）；含 856 条课文逐句音频，原有 2558 条未重生成 |
| 前端 | ✅ 完成 | 首页 / 五十音 / 五级四 Tab / 关于 / 404；桌面与移动端响应式 |
| 内容流水线 | ✅ 完成 | 5 类 Schema、生成 / 校验 / 音频脚本、可复现种子（`paragraphSentences` 固化逐句译文、罗马音与 `chunks`） |
| 验收 `npm run validate` | ✅ 通过 | 61 项指标全部达标（`--skip-audio` 为 60 项），exit 0；音频引用 3414 个均存在且非空 |
| 构建 `npm run build` | ✅ 通过 | `tsc --noEmit` + `vite build`，JS 1,574.93 kB（gzip 351.62 kB），CSS 56.37 kB（gzip 11.66 kB）；`npm run check` exit 0 |
| 冒烟测试 | ✅ 通过 | `scripts/smoke-test.py`：187 项 PASS，0 FAIL；截图 12 张 |
| 文档 | ✅ 完成 | `README.md`、`docs/DESIGN.md`、`docs/PROGRESS.md`、`docs/HANDOFF.md` |
| 部署配置 | ✅ 就绪 | `.github/workflows/deploy.yml`；`origin main` 已推送（未在本地验证 GitHub Pages 线上部署结果） |

### 提交历史

| 提交 | 说明 |
| --- | --- |
| `c70c43a` | `chore: 初始化脚手架、Schema、种子数据与内容流水线`（Vite + TS、样式、视图、脚本、种子、文档骨架） |
| `a1d0732` | `feat(kana): 完成五十音模块（208 条、笔顺、音频与 102 题测验）` |
| `dbad004` | `feat(n5): 完成 N5 模块（词汇 200、语法 30、课文 10、练习 50 与音频）` |
| `8265c18` | `feat(n4): 完成 N4 模块（词汇 200、语法 30、课文 10、练习 50 与音频）` |
| `f0fb11a` | `feat(n3): 完成 N3 模块（词汇 200、语法 30、课文 10、练习 50 与音频）` |
| `3196ec6` | `feat(n2): 完成 N2 模块（词汇 200、语法 30、课文 10、练习 50 与音频）` |
| `54dbd4c` | `feat(n1): 完成 N1 模块（词汇 200、语法 30、课文 10、练习 50 与音频）` |
| `6cf39ad` | `docs: 补全 README、设计文档、交接文档与项目截图`（本文件、README、DESIGN、PROGRESS、截图、`scripts/smoke-test.py` 与页面文案微调） |
| `849b63f` | `feat: 为全部课文补充中文翻译与全文/例句罗马音`（种子、Schema、生成与校验、前端阅读器/工具栏开关、偏好持久化、测试、截图与文档） |
| `8afcdca` | `feat: 课文支持按句播放与逐词对齐罗马音`（`paragraphSentences` 种子、`sentenceGroups` Schema/类型/生成/校验、856 条逐句音频、`audio.ts` 回调、阅读器按句队列/高亮/ruby 对齐/样式、182 项冒烟、截图与文档） |
| 最新 `feat:` 提交 | `feat: 五十音例词支持逐假名罗马音标注`（`splitKanaChunks()` 生成 `example.romaji` / `example.chunks`、Schema/类型/校验「例词罗马音标注」指标、表格与笔顺弹窗 ruby 样式、修正 びゃ/ぴゃ 片假名例词并重生成 k-099 / k-102 音频、187 项冒烟、截图与文档） |

## 2. 未完成项

**代码 / 内容侧无未完成项。** 远端 `origin` 已配置为 `https://github.com/seecrazy/kotoba-path.git`，`main` 已推送；以下为需要仓库所有者在 GitHub 上手动完成的外步骤：

1. 确认远端 `main` 已同步：`git status` 显示与 `origin/main` 一致，或 `git push origin main`（本次交付已执行）。
2. 仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**；等待 `Deploy to GitHub Pages` 工作流成功（可在 Actions 查看 `validate → build → deploy-pages`）。
3. 如需公开演示，把 [README.md](../README.md)「在线演示」中的 `https://<your-github-username>.github.io/kotoba-path/` 占位替换为实际地址（若仓库名不同或采用用户站点 `*.github.io`，按实际地址与子路径调整）。
4. （可选）配置自定义域名：需在 Pages 设置中填写域名，并把 `deploy.yml` 的 `Resolve BASE_PATH` 步骤改为输出 `value=/`（或按域名根路径构建）。
5. （可选）如需 GIF 演示，可在部署后用录屏工具补充；当前已提供 12 张实际截图覆盖所有主要页面及按句播放 / 逐词对齐罗马音样式。

## 3. 已知问题与限制

1. **音频仅做文件级验收，未做人工听审**：已确认 3414 个引用路径均存在、非空（≥ 200 字节，按字节合计 86.1 MB），并在无头浏览器中确认页面渲染与交互正常；但 headless 环境无法确认实际出声、语调/停顿/多音字读法。音频由 edge-tts `ja-JP-NanamiNeural` 合成，个别词条（专名、数字、助词）可能有读法偏差，建议上线后抽听并替换问题 MP3。本次新增 856 条课文逐句 MP3（使用去掉说话人前缀与外层引号的干净句子文本），原有 2558 条（含 50 条整篇朗读）未重新生成。
2. **部分拗音例词较特殊**：为覆盖全部 33 个拗音，个别例词使用了外来语或特殊表记，例如 びゅ→「びゅっふぇ」、ぴゅ→「ぴゅあ」、ぴゃ→「さんぴゃく」、みゅ→「みゅーじっく」；びゃ / ぴゃ 的片假名例词原为不规范的 ビャク / ピャク（读音 ひゃく），本轮已修正为 ビャクヤ（白夜）/ ハッピャク（八百）并重生成 k-099 / k-102 音频。这些条目用于练读拗音，但并非最常用的标准写法，后续可替换为更自然的例词（修改 `data/seeds/kana.json` → 重新生成 → 删除对应 MP3 → 重新生成音频）。
3. **词汇例句无中文翻译**：词汇例句仅有日文、罗马音与数据源自带的英文参考（`example.en`），中文仅到词条释义粒度与语法例句粒度；如需逐例句中文解析，需要扩展种子字段与 Schema。
4. **句子级罗马音与逐词对齐未逐句人工审校**：50 篇课文的逐段（352 段）与逐句（856 句）中文翻译已补齐；句子层面的罗马音（词汇例句 1000、语法例句 300、课文段落 352、课文分句 856）由分词与规则一次性生成并固化到种子，按 Hepburn 简版转写，数字、量词、专有名词与多音词可能存在读法偏差；生成器 `toRomaji()` 用于五十音与词条读音（含促音、拗音、长音与 `ん` 的撇号处理），句子罗马音不参与运行时换算。`chunks` 逐词对齐基于 Kuromoji 分词，粒度与教学用词切分可能略有差异（如复合词、助词组合）；分句在嵌入式引号 `？」と聞いてくる` 处不误拆，3 处段落中文译文按句人工切分、n1-t09 首段按 4 句重新切分罗马音，建议上线后抽检并在种子中修正。
5. **N2/N1 部分语法为自写**：每级 30 条语法中 25 条来自 `SeupLio/kotoba-jlpt`，N2/N1 各补写 5 条；所有内容通过 Schema 与结构校验，但未做专业日语教师逐条审校。
6. **冒烟测试仅覆盖 N5 与公共页面**：`scripts/smoke-test.py` 覆盖首页、五十音（平假名清音 46 行例词逐假名罗马音 ruby 与数据逐项一致、笔顺弹窗例词同步标注）、测验、N5 词汇 / 语法 / 课文（含 187 项断言：逐词 ruby 与标点数、单句播放高亮与停止、按句队列自动切句与停止、全文音频中断队列、译文与罗马音开关及偏好持久化、字号）/ 练习、进度持久化与关于页重置；N4–N1 页面与 N5 共用模板且数据通过统一校验，但未逐级做端到端断言。其余等级建议上线后手动抽查（以及抽听其音频、抽检罗马音）。
7. **演示链接为占位**：仓库已有远端 `seecrazy/kotoba-path`，但 README 仍使用 `https://<your-github-username>.github.io/kotoba-path/` 占位，部署后按实际地址替换。
8. **单 JS 包较大（预期行为）**：全站数据（含逐句译文、罗马音、11,263 个对齐词块与 622 个例词读音块）内嵌导致主包约 1.57 MB（gzip 351.62 kB），已把 Vite `chunkSizeWarningLimit` 调至 1200 避免警告；未来内容大幅扩充时建议改为按级别动态加载。
9. **移动端音频播放受浏览器手势策略约束**：MP3 走同源静态文件，不走外链；部分移动浏览器要求用户手势后才能播放，本站在按钮点击事件中创建并播放 `Audio` 以满足该要求。按句连续播放的后续句子在 `ended` 回调中切换 `new Audio()`，个别移动浏览器可能限制无手势自动续播，尚未在真机 Safari / 微信内置浏览器上验证；MP3 由微软 Edge 在线 TTS 生成，商用需自行评估条款。
10. **本地 npm 环境备注**：该机器系统 npm 缓存目录曾有权限问题，安装依赖时使用了可写缓存（`--cache /private/var/folders/.../npm-cache`）；这是环境问题，不影响仓库与 CI（`npm ci` 在 Actions 的 Ubuntu 环境中执行）。
11. **未创建 LICENSE 文件**：许可条款完整写在 README 的 License 节与 `public/strokes/NOTICE.txt`；如希望 GitHub 自动识别许可，可后续追加 `LICENSE`（CC BY-SA 4.0 全文）。
12. **`kana` 测验题库平/片共用**：不管从平假名还是片假名 Tab 进入测验，均使用同一 102 题池（按题型筛选，每轮抽 10 题）；页面脚注已说明这一点。

## 4. 下一步建议

1. **立即**：确认 `origin/main` 已推送并启用 Pages，确认工作流 `Validate content → Build → Deploy` 全绿，并打开线上地址检查 `/kotoba-path/audio/...`（含 `/audio/n5/texts/sentences/n5-t01-s01.mp3`）与 `/kotoba-path/strokes/...` 可访问。
2. **上线后抽检**：每个级别抽听 3–5 条词条/例句/课文全文与逐句音频，并抽检课文译文、逐词 ruby 对齐与例句 / 课文罗马音（尤其数字、量词、专名、n1-t09 首段及 3 处逐句译文 override）；完成一次五十音听音题、一次 N4 练习排序题，确认交互无差异；在真机移动浏览器测试按句连续播放的自动续播与滚动。
3. **内容打磨**：替换已知不自然的拗音例词；为高频词汇补充中文例句翻译；修正抽检发现的罗马音 / 分句 / 词块切分问题；特别是 N2/N1 自写语法请日语教师或有经验学习者审校。
4. **可扩展**：可加入「错题本」「学习日历」「收藏夹」等本地功能，但仍应遵守无后端、`localStorage` 为主的设计；若引入新内容字段，按 `docs/DESIGN.md` 第 8 节同步 Schema / 类型 / 文档。
5. **文档维护**：每次内容变更后运行 `npm run validate && npm run build`，并在 `docs/PROGRESS.md` 记录变更与提交。

## 5. 运行命令速查

```bash
# 安装与开发
npm install
npm run dev                                # http://localhost:5173/kotoba-path/

# 构建与预览（根路径示例：BASE_PATH=/ npm run build）
npm run build
npm run preview                            # http://localhost:4173/kotoba-path/

# 内容流水线
node scripts/generate-content.mjs                       # 全量生成
node scripts/generate-content.mjs --module kana         # 仅五十音
node scripts/generate-content.mjs --module n5           # 仅 N5
node scripts/generate-audio.mjs --dry-run               # 统计音频任务
node scripts/generate-audio.mjs --module n5             # 补齐某模块音频（已存在跳过）
node scripts/generate-audio.mjs --concurrency 12        # 全量补齐，并发 12

# 验收与测试
npm run validate                           # 全量（内容 + 音频），不达标 exit 1
node scripts/validate-content.mjs --module kana
node scripts/validate-content.mjs --module n5
node scripts/validate-content.mjs --skip-audio
npm run check                              # validate + build
python3 scripts/smoke-test.py              # 需先启动 preview --port 4173

# 依赖
pip install edge-tts                       # Python 3.9+，音频生成用
pip install playwright && playwright install chromium   # 冒烟测试用（可选）
```

> 修改文本后重生成音频：因为 `generate-audio.mjs` 与 worker 都会跳过已存在且 ≥ 200 字节的文件，需先删除对应 MP3，再运行生成脚本。

## 6. 收尾自检

- [x] **各模块数量达标并贴 validate 输出**：61 项指标全部达标（见下方完整输出与第 1 节统计）。
- [x] **所有词条 / 例句 / 课文全文与逐句均有对应 MP3 且非空**：校验报告显示音频引用 3414 个均存在且非空；独立复核 `find public/audio -name '*.mp3' -size -200c | wc -l` = `0`，文件总数 `3414`，按字节合计 86.1 MB。
- [x] **`npm run build` 成功，`dist/` 可通过 preview 访问**：见 6.2 构建输出；启动 `npm run preview -- --port 4173` 后 `curl` 返回 `200`，Playwright 走查 187 项 PASS、0 FAIL，并生成 12 张截图（`docs/screenshots/`）。`dist/` 含 `index.html`、`assets/`、`audio/`、`strokes/`、`favicon.svg`、`robots.txt`、`.nojekyll`。
- [x] **GitHub Actions 配置正确、base 逻辑正确**：`.github/workflows/deploy.yml` 监听 `main` 与手动触发；权限 `contents: read / pages: write / id-token: write`；流程为 `npm ci → npm run validate → actions/configure-pages → Resolve BASE_PATH → npm run build → upload-pages-artifact → deploy-pages`。`Resolve BASE_PATH`：仓库名为 `${owner}.github.io` 时 `/`，否则 `/${repo}/`；`vite.config.ts` 的 `normalizeBase(process.env.BASE_PATH)` 未设置时默认 `/kotoba-path/`，`/` 时保持根路径。本地已验证默认 base 构建与预览（子路径 200），根路径构建命令为 `BASE_PATH=/ npm run build`。
- [x] **四份文档齐全且与实际一致**：`README.md`（简介、特性、演示链接占位、截图、技术栈、目录结构、快速开始、数量统计、音频说明、部署、贡献、License）、`docs/DESIGN.md`（架构图、数据模型与新增字段、显示偏好键、路由、音频管线、扩展方式、约束）、`docs/PROGRESS.md`（各模块计划 / 完成 / 状态、例词罗马音与逐句对齐及音频统计、提交记录）、`docs/HANDOFF.md`（本文件：状态、未完成项、已知问题、下一步、命令、自检）。
- [x] **git log 有分批提交记录**：`c70c43a`（脚手架）→ `a1d0732`（五十音）→ `dbad004`（N5）→ `8265c18`（N4）→ `f0fb11a`（N3）→ `3196ec6`（N2）→ `54dbd4c`（N1）→ `6cf39ad`（收尾文档与截图）→ `849b63f`（全部课文中文翻译与全文 / 例句罗马音）→ `8afcdca`（按句播放与逐词对齐罗马音）→ 本次 `feat:`（五十音例词逐假名罗马音标注），见 `git log --oneline`。
- [x] **本地提交完成、工作区干净并推送到远端**：`git status` 无未提交变更（`.gitignore` 已忽略 `node_modules/`、`dist/`、`*.log` 等）；`main` 已推送到 `origin`（`https://github.com/seecrazy/kotoba-path.git`）。

### 6.1 `npm run validate` 完整输出（2026-12-27 实测）

```text
言之道 Kotoba Path · 内容验收报告
──────────────────────────────────────────────────────────────────────────────────────
模块        类别                        计划      完成        状态      备注
──────────────────────────────────────────────────────────────────────────────────────
五十音       平假名·清音                    46      46        ✅
五十音       平假名·浊音                    20      20        ✅
五十音       平假名·半浊音                   5       5         ✅
五十音       平假名·拗音                    33      33        ✅
五十音       平假名合计                     104     104       ✅
五十音       片假名·清音                    46      46        ✅
五十音       片假名·浊音                    20      20        ✅
五十音       片假名·半浊音                   5       5         ✅
五十音       片假名·拗音                    33      33        ✅
五十音       片假名合计                     104     104       ✅
五十音       例词罗马音标注                   208     208       ✅       共 622 个读音块
五十音       专项测验                      102     102       ✅
五十音       测验·kana-to-romaji         36      36        ✅
五十音       测验·romaji-to-kana         34      34        ✅
五十音       测验·listening              32      32        ✅
N5        词汇                        200     200       ✅
N5        语法                        30      30        ✅
N5        课文                        10      10        ✅
N5        课文译文·逐段                   91      91        ✅       共 91 段
N5        课文分句·逐句译文                 198     198       ✅       共 198 句
N5        课文分句·逐词对齐                 198     198       ✅       共 1760 个词块
N5        罗马音·例句与课文                 549     549       ✅       词汇例句 / 语法例句 / 课文逐段与逐句
N5        练习                        50      50        ✅
N5        练习·选择/填空/排序               各 ≥ 1   20/15/15  ✅
N4        词汇                        200     200       ✅
N4        语法                        30      30        ✅
N4        课文                        10      10        ✅
N4        课文译文·逐段                   76      76        ✅       共 76 段
N4        课文分句·逐句译文                 173     173       ✅       共 173 句
N4        课文分句·逐词对齐                 173     173       ✅       共 1965 个词块
N4        罗马音·例句与课文                 509     509       ✅       词汇例句 / 语法例句 / 课文逐段与逐句
N4        练习                        50      50        ✅
N4        练习·选择/填空/排序               各 ≥ 1   20/15/15  ✅
N3        词汇                        200     200       ✅
N3        语法                        30      30        ✅
N3        课文                        10      10        ✅
N3        课文译文·逐段                   71      71        ✅       共 71 段
N3        课文分句·逐句译文                 180     180       ✅       共 180 句
N3        课文分句·逐词对齐                 180     180       ✅       共 2405 个词块
N3        罗马音·例句与课文                 511     511       ✅       词汇例句 / 语法例句 / 课文逐段与逐句
N3        练习                        50      50        ✅
N3        练习·选择/填空/排序               各 ≥ 1   20/15/15  ✅
N2        词汇                        200     200       ✅
N2        语法                        30      30        ✅
N2        课文                        10      10        ✅
N2        课文译文·逐段                   61      61        ✅       共 61 段
N2        课文分句·逐句译文                 143     143       ✅       共 143 句
N2        课文分句·逐词对齐                 143     143       ✅       共 2426 个词块
N2        罗马音·例句与课文                 464     464       ✅       词汇例句 / 语法例句 / 课文逐段与逐句
N2        练习                        50      50        ✅
N2        练习·选择/填空/排序               各 ≥ 1   20/15/15  ✅
N1        词汇                        200     200       ✅
N1        语法                        30      30        ✅
N1        课文                        10      10        ✅
N1        课文译文·逐段                   53      53        ✅       共 53 段
N1        课文分句·逐句译文                 162     162       ✅       共 162 句
N1        课文分句·逐词对齐                 162     162       ✅       共 2707 个词块
N1        罗马音·例句与课文                 475     475       ✅       词汇例句 / 语法例句 / 课文逐段与逐句
N1        练习                        50      50        ✅
N1        练习·选择/填空/排序               各 ≥ 1   20/15/15  ✅
音频        非空 mp3 文件                 3414    3414      ✅       86.1 MB
──────────────────────────────────────────────────────────────────────────────────────

✅ 验收通过：61 项指标全部达标；音频引用 3414 个均存在且非空。
```

### 6.2 `npm run build` 输出（2026-12-27 实测）

```text
> kotoba-path@1.0.0 build
> tsc --noEmit && vite build

vite v7.3.8 building client environment for production...
transforming...
✓ 36 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     1.01 kB │ gzip:   0.67 kB
dist/assets/index-D_wSCBn_.css     56.37 kB │ gzip:  11.66 kB
dist/assets/index-B3mv0NqZ.js   1,574.93 kB │ gzip: 351.62 kB

(!) Some chunks are larger than 1200 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rollupOptions.output.manualChunks to improve chunking: https://rollupjs.org/configuration-options/#output-manualchunks
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 1.17s
```

`npm run check`（`npm run validate && npm run build`）exit 0；此前已验证 `BASE_PATH=/` 根路径构建逻辑（产物 `index.html` 中资源前缀为 `/assets/…`、`/favicon.svg`；默认构建为 `/kotoba-path/…`）。

### 6.3 运行时走查（`vite preview` + Playwright）

- `curl -sS -o /dev/null -w "%{http_code}" http://localhost:4173/kotoba-path/` → `200`。
- `python3 scripts/smoke-test.py` → **187 PASS / 0 FAIL，exit 0**；覆盖：首页今日一词例句罗马音、CTA 跳转、五十音清音 46 行与数据一致且每条例词逐假名 ruby 罗马音与 `example.chunks` 逐项一致、笔顺弹窗开关 / SVG 加载 / 例词 ruby 同步、五十音测验 10 题流程 / 成绩持久化 / 重开、词汇搜索 / 掌握 / 刷新持久化 / 只看未掌握 / 分页 / 例句罗马音开关与持久化、语法 30 张卡片 / 搜索含罗马音 / 例句罗马音开关与过滤保持 / 填空折叠 / 索引高亮、课文列表 / 阅读器逐句渲染（`.reader-sentence` 数量与 `sentenceGroups` 一致）/ 逐词 ruby 与标点词块数量与数据一致 / 单句播放高亮当前句与停止清除高亮 / 按句连续播放启动、按钮文案切「停止」、自动切到下一句与停止 / 全文朗读中断队列并清除高亮 / 逐句中文翻译与 ruby 罗马音开关 / 偏好持久化 / 字号 / 下一篇对话气泡与说话人、练习 20 题选择填空反馈与解析 / 15 题排序全对满分 / 最佳成绩记录 / 答案速览 15 与 50 题 / 清除本机进度（显示偏好保留）。
- 本轮额外浏览器实测（Playwright）：五十音平假名清音 46 行共 123 个 `.ex-ruby` 与数据一致；笔顺弹窗例词同步展示 ruby 罗马音；手机视口 390×844 下五十音表（例词 ruby 开启）无横向溢出（`scrollWidth === 390`），控制台 0 错误。
- 截图生成：`docs/screenshots/` 共 12 张（`home`、`kana`、`kana-yoon`、`quiz`、`vocab`、`grammar`、`texts`、`reader`、`practice`、`mobile-home`、`mobile-kana`、`mobile-reader`），桌面 1440px + 移动端 390px（2x 输出 780×1688），全页无横向溢出（移动端 `scrollWidth === 390`），控制台 0 错误。本轮重拍 `kana`、`kana-yoon`、`mobile-kana` 与 `quiz`，以反映五十音例词逐假名罗马音 ruby 与更新后的页头文案。

### 6.4 环境备注

- 本机：macOS，Node v24.14.0，npm 11.9.0，Python 3.9.2，edge-tts 7.3.1，Playwright 1.66.1（Chromium）。CI 使用 Node 22。
- 预览服务器可通过 `pkill -f "vite preview"` 关闭；仓库内不包含 `node_modules/` 与 `dist/`。

## 7. 交接建议

接手者只需先读 `docs/PROGRESS.md` 与本文第 1–3 节即可了解全貌。若要继续迭代，推荐顺序：确认线上部署 → 人工抽听全文与逐句音频、抽检逐词对齐 / 罗马音与审校 N2/N1 自写语法 → 打磨拗音例词与补充词汇例句中文翻译 → 再考虑功能扩展。
