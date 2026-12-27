# 言之道 · Kotoba Path

> 从五十音到 JLPT N1 的纯静态日语学习站点 —— Vite + TypeScript，无后端、无需登录，所有词条、例句与课文均配有 MP3 朗读；全部课文支持逐句播放、逐句中文翻译与逐词对齐的假名 / 汉字 + 罗马音标注，例句与课文可切换查看罗马音。

[![Vite](https://img.shields.io/badge/Vite-7.x-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-CC%20BY--SA%204.0-green.svg)](https://creativecommons.org/licenses/by-sa/4.0/deed.zh)

## 项目简介

**言之道 Kotoba Path** 是一条清晰的日语学习路径：**五十音 → N5 → N4 → N3 → N2 → N1**。它不是题库拼盘，而是一个「学 → 读 → 练」闭环的自学站点：

- 在**五十音**阶段打好假名基础：平/片假名 208 条，配逐假名标注罗马音的例词、笔顺 SVG、朗读音频，以及看/读/听三类专项测验。
- 在 **N5–N1** 阶段逐级进阶：每级 200 个词汇、30 个语法点、10 篇课文、50 道练习，全部内容配套音频，可听音跟读、搜索筛选、标记掌握、即时判分与解析；课文可整篇朗读或按句连续播放，提供逐句中文翻译与逐词对齐的罗马音标注，词汇例句、语法例句与课文正文均可切换查看罗马音。
- 学习进度只保存在浏览器 `localStorage` 中，不上传到任何服务器；站点构建为纯静态文件，可直接部署到 GitHub Pages。

> 设计文档见 [docs/DESIGN.md](docs/DESIGN.md)，模块交付记录见 [docs/PROGRESS.md](docs/PROGRESS.md)，交接说明与收尾自检见 [docs/HANDOFF.md](docs/HANDOFF.md)。

## 在线演示

项目尚未创建远程仓库，部署后访问地址格式为：

```
https://<your-github-username>.github.io/kotoba-path/
```

> 首次推送到 GitHub 并启用 Actions 后，请把上面的 `<your-github-username>` 替换为你的 GitHub 用户名（若仓库名不是 `kotoba-path`，同步替换路径）。用户站点（`<username>.github.io` 仓库）则会部署在 `https://<your-github-username>.github.io/`。

部署步骤见下方[部署指南](#部署指南)。

## 截图

| 首页 · 学习路径与今日一词 | 五十音 · 平假名表（例词逐假名罗马音、笔顺与音频） |
| --- | --- |
| ![首页](docs/screenshots/home.png) | ![五十音表](docs/screenshots/kana.png) |
| **五十音 · 片假名拗音** | **五十音 · 专项测验** |
| ![片假名拗音](docs/screenshots/kana-yoon.png) | ![五十音测验](docs/screenshots/quiz.png) |
| **N5 · 词汇（开启例句罗马音）** | **N5 · 语法（接续、释义、例句与罗马音）** |
| ![N5 词汇](docs/screenshots/vocab.png) | ![N5 语法](docs/screenshots/grammar.png) |
| **N3 · 课文列表** | **课文阅读（逐词对齐罗马音与逐句播放）** |
| ![课文列表](docs/screenshots/texts.png) | ![课文阅读](docs/screenshots/reader.png) |
| **移动端 · 课文阅读（按句播放与逐词对齐）** | **N5 · 练习（选择 / 填空 / 排序）** |
| ![移动端课文阅读](docs/screenshots/mobile-reader.png) | ![练习](docs/screenshots/practice.png) |

移动端首页见 [`docs/screenshots/mobile-home.png`](docs/screenshots/mobile-home.png)，移动端五十音表见 [`docs/screenshots/mobile-kana.png`](docs/screenshots/mobile-kana.png)。截图由 Playwright 在 `vite preview` 产物上实际访问生成，共 12 张，位于 `docs/screenshots/`。

## 功能特性

- **五十音完整体系**：平假名与片假名各 104 条（清音 46、浊音 20、半浊音 5、拗音 33），按清音 / 浊音 / 拗音分 Tab 展示；每条含罗马音、例词（写法 + 逐假名罗马音 ruby 标注 + 中文释义；读音另存用于朗读音频）、朗读音频与 KanjiVG 笔顺 SVG。208 条例词共 622 个读音块，拗音合并、促音并入后块、长音符沿用前一元音；拗音拆分展示两个组成假名，并附字形要点说明。
- **102 道专项测验**：看假名选读音 36 题、看读音选假名 34 题、听音选假名 32 题；选项经同音假名排重（如 じ/ぢ、ず/づ），前端每轮随机抽 10 题，即时反馈、计分、错题回顾，并记录本机最佳成绩。
- **五级 JLPT 内容**：N5–N1 每级 200 词汇、30 语法点、10 篇课文、50 道练习；支持跨模块内容联动（如语法重点词高亮、课文上下篇切换）。
- **词汇模块**：按假名、汉字、中文释义、罗马音搜索；按词性筛选；仅看未掌握；分页浏览；单词与例句逐条音频；工具栏「罗马音」开关可显示 / 隐藏全部例句罗马音；一键标记 / 取消掌握，首页与级别页进度条同步。
- **语法模块**：展示句型、接续、中文释义、补充说明与 2 条例句（日文 + 罗马音 + 中文 + 音频），例句重点词高亮，工具栏「罗马音」开关可显示 / 隐藏例句罗马音，附「语法填空」折叠答案；支持关键词搜索与索引快速跳转（带闪烁定位）。
- **课文阅读器**：每级 10 篇原创日文（会話 / 文章），每篇非空白字符数 ≥ 300；全部 50 篇课文共 352 段、856 句，均提供逐句中文翻译、逐句罗马音与逐词对齐词块（ruby 式标注假名 / 汉字与对应罗马音，共 11,263 个词块）；阅读器内置「中文翻译」「罗马音」开关（默认显示译文、隐藏罗马音，偏好保存在本机）；会话以气泡呈现；支持整篇朗读、**按句连续播放**（当前句高亮并自动滚动到可视区）、单句独立播放、字号调节、摘要折叠、上一篇 / 下一篇切换。
- **练习系统**：每级 50 题（20 题选择、15 题语法填空、15 题句子排序），可按题型筛选；排序题点击词块拼句并可撤回；逐题判分、显示解析，结束后给出成绩环、错题回顾与本机最佳记录；另提供「答案速览」按题型查看全部答案与解析。
- **全站音频**：3414 个非空 MP3（86.1 MB），统一日语女声 `ja-JP-NanamiNeural`；全局互斥播放、播放中按钮动效、失败提示 toast、切页自动停止；每篇课文含整篇朗读与全部句子逐句音频。
- **纯静态与本地化**：Hash 路由适配 GitHub Pages 子路径；进度保存于 `localStorage`（`kotoba-path-progress-v1`），翻译 / 罗马音开关偏好保存于 `kotoba-path-display-v1`；无后端、无第三方运行时依赖；响应式布局覆盖桌面与手机。
- **可复现的内容流水线**：种子 JSON → 分批生成 → JSON Schema 校验 → 写入 `data/`；验收脚本检查数量、Schema、字数、逐段与逐句中文翻译、逐词对齐、罗马音、笔顺 SVG 与 MP3 引用，任一项不达标以 exit 1 退出。

## 技术栈

| 层次 | 选型 | 说明 |
| --- | --- | --- |
| 前端 | Vanilla TypeScript 5.9 + Vite 7 | 无 UI 框架，字符串模板渲染 + 手写事件绑定 |
| 路由 | Hash 路由（`src/lib/router.ts`） | `#/kana/...`、`#/level/...`、`#/about`，刷新不依赖 404 回退 |
| 样式 | 原生 CSS（`src/styles/main.css`） | 和纸底色 + 墨色 + 朱红点缀的日式配色，CSS 变量与媒体查询 |
| 内容校验 | Ajv 8（JSON Schema 2020-12） | 五类 Schema：`kana` / `vocab` / `grammar` / `text` / `exercise` |
| 内容生成 | Node ESM 脚本 + tiny-segmenter | 读取种子分批生成、拆句排序、固定种子可复现 |
| 音频合成 | Python 3 + edge-tts 7.x | 并发合成、失败重试、临时文件原子替换、已存在跳过 |
| 笔顺图 | KanjiVG（SVG） | 148 个假名 / 拗音部件 SVG，静态存放于 `public/strokes/` |
| 本地存储 | `localStorage` | 词汇掌握列表、五十音测验成绩、各级练习记录、翻译 / 罗马音显示偏好 |
| 部署 | GitHub Actions + GitHub Pages | 构建前校验内容，自动解析子路径并发布 `dist/` |

## 目录结构

```text
kotoba-path/
├── .github/workflows/deploy.yml   # GitHub Actions：校验 → 构建 → 部署 GitHub Pages
├── data/
│   ├── schema/                    # 五类 JSON Schema（kana/vocab/grammar/text/exercise）
│   ├── seeds/                     # 种子数据与 manifest.json
│   │   ├── kana.json              # 五十音 104 组（含平/片假名、例词）
│   │   ├── manifest.json          # 目标数量、批大小、音色、字数下限
│   │   ├── vocab/n5.json…n1.json  # 每级 200 词种子
│   │   ├── grammar/n5.json…n1.json# 每级 30 语法种子
│   │   └── texts/n5.json…n1.json  # 每级 10 篇课文种子
│   ├── kana.json                  # 生成产物：五十音 208 条 + 测验 102 题
│   └── n5/ … n1/                  # 生成产物：vocab / grammar / texts / exercises.json
├── docs/
│   ├── DESIGN.md                  # 架构、数据模型、路由、音频管线、扩展方式
│   ├── PROGRESS.md                # 各模块计划数 / 完成数 / 校验状态 / 提交记录
│   ├── HANDOFF.md                 # 当前状态、已知问题、下一步与收尾自检
│   └── screenshots/               # 站点截图（桌面与移动端）
├── public/
│   ├── audio/                     # 生成产物：kana/ 与 n5/…n1/ 下的 MP3（3414 个，含课文逐句音频）
│   ├── strokes/                   # KanjiVG 笔顺 SVG（148 个）与 NOTICE.txt
│   ├── favicon.svg
│   ├── robots.txt
│   └── .nojekyll                  # 关闭 GitHub Pages 的 Jekyll 处理
├── scripts/
│   ├── generate-content.mjs       # 种子 → 分批生成 → Schema 校验 → 写入 data/
│   ├── validate-content.mjs       # 数量 / Schema / 字数 / 笔顺 / 音频验收（失败 exit 1）
│   ├── generate-audio.mjs         # 遍历内容，收集文本并调用 edge-tts 补齐 MP3
│   └── edge_tts_batch.py          # 并发合成 worker（重试 + 原子写入）
├── src/
│   ├── main.ts                    # 布局、导航、Hash 路由分发与页面标题
│   ├── lib/                       # types / data / router / storage / audio / dom / text
│   ├── views/                     # home / kana / level / practice / about
│   └── styles/main.css            # 全站样式与响应式规则
├── index.html
├── vite.config.ts                 # base 子路径适配、构建与预览配置
├── package.json / package-lock.json
└── tsconfig.json
```

> `data/` 下的成品 JSON 与 `public/audio/` 下的 MP3 均随仓库提交，因此构建与部署**不需要**重新生成内容或联网合成音频。

## 快速开始

环境要求：**Node.js ≥ 20**（开发使用 Node 24.14.0）；仅当需要重新生成音频时需 **Python 3.9+** 与 `edge-tts`（开发使用 7.3.1）。

```bash
# 1. 安装前端依赖
npm install

# 2. 启动开发服务器（默认 http://localhost:5173/kotoba-path/）
npm run dev

# 3. 构建生产产物到 dist/
npm run build

# 4. 本地预览生产构建（默认 http://localhost:4173/kotoba-path/）
npm run preview
```

其他脚本：

```bash
npm run content    # 种子 → 分批生成 → Schema 校验 → 写入 data/
npm run validate   # 全量验收数量、Schema、字数、翻译、逐词对齐、罗马音、笔顺 SVG 与 MP3（不达标 exit 1）
npm run audio      # 用 edge-tts 补齐缺失音频（已存在且 ≥200B 自动跳过）
npm run check      # 等价于 npm run validate && npm run build
```

> 本地预览根路径：`BASE_PATH=/ npm run build && npm run preview`。开发时若系统 npm 缓存目录权限异常，可指定可写缓存目录（例如 `npm install --cache /tmp/npm-cache`）。

可选的端到端冒烟测试（需要 `npm run preview -- --port 4173` 运行中，且安装 `pip install playwright && playwright install chromium`）：

```bash
python3 scripts/smoke-test.py   # 187 项断言：首页/五十音（含例词逐假名罗马音 ruby）/测验/词汇/语法/课文（含逐词对齐、单句与按句连续播放、译文与罗马音开关）/练习/重置进度
```

### 内容流水线用法

```bash
# 重新生成全部内容（五十音 + N5..N1），脚本会分批打印进度
node scripts/generate-content.mjs

# 只生成某个模块
node scripts/generate-content.mjs --module kana
node scripts/generate-content.mjs --module n5

# 只验收某个模块（n5..n1 会连同五十音一起验收）
node scripts/validate-content.mjs --module kana
node scripts/validate-content.mjs --module n5
node scripts/validate-content.mjs --skip-audio      # 仅校验内容与引用，不检查 mp3 文件

# 音频：预览任务 / 只处理某模块 / 限制数量 / 调整并发
node scripts/generate-audio.mjs --dry-run
node scripts/generate-audio.mjs --module n5 --concurrency 10
node scripts/generate-audio.mjs --limit 20
```

验收脚本会输出表格化报告（计划数 / 完成数 / 状态 / 备注）与音频合计大小；数量不足、Schema 不符、课文不足 300 字或缺逐段 / 逐句译文、逐词对齐无法拼回原句、罗马音缺失或非法、笔顺 SVG 缺失或 MP3 缺失 / 小于 200 字节时以 **exit 1** 退出。

## 内容体系数量统计

### 五十音

| 类别 | 平假名 | 片假名 | 说明 |
| --- | ---: | ---: | --- |
| 清音 | 46 | 46 | 五十音图基础行 |
| 浊音 | 20 | 20 | が ざ だ ば 行 |
| 半浊音 | 5 | 5 | ぱ 行 |
| 拗音 | 33 | 33 | きゃ / しゃ / ちゃ…等组合 |
| **合计** | **104** | **104** | 全表共 **208** 条，每条配例词、音频与笔顺说明 |
| 例词罗马音标注 | 300 块 | 322 块 | 208 条例词共切分为 **622** 个读音块，逐块用 `<ruby>` 标注罗马音 |
| 笔顺 SVG | 148 个文件 | — | 按 Unicode 码位命名；拗音拆成两个部件 |
| 专项测验 | 102 题 | — | 看假名选读音 36 / 看读音选假名 34 / 听音选假名 32 |

### N5–N1

| 级别 | 词汇 | 语法点（例句） | 课文（会話 / 文章） | 课文非空白字数 | 课文句数（词块） | 练习（选择 / 填空 / 排序） | 配套音频 |
| --- | ---: | ---: | --- | --- | ---: | --- | ---: |
| N5 | 200 | 30（60 句） | 10（5 / 5） | 3656 字，单篇 316–425 字 | 198（1760） | 50（20 / 15 / 15） | 470 + 198 = 668 |
| N4 | 200 | 30（60 句） | 10（4 / 6） | 3963 字，单篇 314–525 字 | 173（1965） | 50（20 / 15 / 15） | 470 + 173 = 643 |
| N3 | 200 | 30（60 句） | 10（4 / 6） | 4640 字，单篇 375–590 字 | 180（2405） | 50（20 / 15 / 15） | 470 + 180 = 650 |
| N2 | 200 | 30（60 句） | 10（3 / 7） | 4607 字，单篇 398–580 字 | 143（2426） | 50（20 / 15 / 15） | 470 + 143 = 613 |
| N1 | 200 | 30（60 句） | 10（2 / 8） | 4974 字，单篇 447–617 字 | 162（2707） | 50（20 / 15 / 15） | 470 + 162 = 632 |
| **小计** | **1000** | **150（300 句）** | **50（18 / 32）** | **21840 字** | **856（11263）** | **250（100 / 75 / 75）** | **3206** |

### 全站合计

| 内容 | 数量 |
| --- | ---: |
| 五十音条目 | 208 |
| 五十音例词罗马音标注 | 622 个读音块（208 条例词） |
| 五十音笔顺 SVG | 148 |
| 五十音专项测验题 | 102 |
| 词汇（N5–N1） | 1000 |
| 语法点（含例句） | 150（300 句） |
| 课文 | 50 篇（每篇 ≥ 300 字） |
| 练习题 | 250 |
| 课文逐段中文翻译 | 352 段（N5 91 / N4 76 / N3 71 / N2 61 / N1 53） |
| 课文逐句中文翻译 | 856 句（N5 198 / N4 173 / N3 180 / N2 143 / N1 162） |
| 课文逐词对齐词块 | 11,263 个（含词块日文与对应罗马音） |
| 例句与课文罗马音 | 2508 条（词汇例句 1000 + 语法例句 300 + 课文段落 352 + 课文分句 856） |
| **MP3 音频** | **3414 个，共 86.1 MB** |

音频数量核算：五十音 208 条 + N5–N1 每级（词汇单词 200 + 词汇例句 200 + 语法例句 60 + 课文全文 10 + 课文逐句 198/173/180/143/162 = 668/643/650/613/632）= 208 + 3206 = **3414**。`npm run validate` 全量验收共 61 项指标全部达标（含五十音新增的「例词罗马音标注」指标、五级逐句译文与逐词对齐指标，以及罗马音与音频引用检查）。

## 音频生成说明

- **音色**：固定为 `ja-JP-NanamiNeural`（记录在 `data/seeds/manifest.json` 的 `voice` 字段）。
- **合成文本**：
  - 五十音：读「假名、例词读音」，如 `あ、あめ`；
  - 词汇：单词读 `reading`，例句读 `example.ja`；
  - 语法：每个语法点的两条例句分别读 `examples[].ja`；
  - 课文：按 `body` 段落以换行连接后整篇朗读；另对全部 856 句逐句朗读（使用去掉说话人前缀与外层引号的干净句子文本）。
- **文件位置**：`public/audio/{kana|n5..n1}/...`，数据中保存相对路径（如 `/audio/n5/vocab/n5-001-word.mp3`、`/audio/n5/texts/sentences/n5-t01-s01.mp3`）。这些路径在站点中由 Vite `base` 自动加前缀；整篇 / 单词按钮通过 `[data-audio]` 事件委托播放，阅读器句级按钮调用 `playAudio()` 并带播放结束 / 停止回调实现连续播放。
- **执行方式**：
  - `scripts/generate-audio.mjs` 从 `data/` 收集全部任务文本，先过滤「已存在且 ≥ 200 字节」的文件，再生成 JSONL 任务清单调用 `scripts/edge_tts_batch.py`。
  - Python worker 使用 `edge-tts` 并发合成（默认并发 8，可用 `--concurrency` 调整），失败自动重试最多 4 次，先写临时文件再原子重命名，避免产生半截 MP3。
  - 具备断点续跑能力：中断后重新运行会跳过已完成的文件；有失败时脚本以非零状态退出。
- **重生成规则**：因为「已存在即跳过」，修改某条文本后需要先删除对应的 MP3 文件，再运行 `npm run audio`（或 `--module` 指定模块）。
- **实测**：全量 3414 条；首轮生成 2558 条约 342 秒（并发 12，含五十音 208 条与五级 2350 条），本次新增 856 条课文逐句 MP3 约 127 秒（并发 12）；再次运行显示「全部音频已就绪，无需生成」；产物合计 86.1 MB。
- **说明**：音频由 Microsoft Edge 在线语音合成服务生成，仅用于个人学习与朗读练习；如需商用请自行评估服务条款并替换为自有录音。

## 部署指南

### GitHub Pages（推荐）

1. 在 GitHub 创建仓库（默认名为 `kotoba-path`），推送 `main` 分支：

   ```bash
   git remote add origin https://github.com/<your-github-username>/kotoba-path.git
   git push -u origin main
   ```

2. 打开仓库 **Settings → Pages**，将 **Build and deployment → Source** 设为 **GitHub Actions**。
3. 推送到 `main` 后，[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) 会自动执行：
   - `npm ci` 安装依赖（Node 22）；
   - `npm run validate` 校验内容与音频数量；
   - `actions/configure-pages` 并解析 `BASE_PATH`：
     - 仓库名为 `<owner>.github.io`（用户 / 组织站点）→ `BASE_PATH=/`；
     - 其他仓库（项目页）→ `BASE_PATH=/<repo>/`（如 `/kotoba-path/`）；
   - `npm run build` 产出 `dist/`（`vite.config.ts` 通过 `normalizeBase(process.env.BASE_PATH)` 设置 `base`，未设置时默认 `/kotoba-path/`）；
   - 上传 Pages artifact 并由 `actions/deploy-pages` 发布。
4. 部署完成后，在 Actions 的 `deploy` job 输出或仓库 Pages 设置中查看访问地址（形如 `https://<your-github-username>.github.io/kotoba-path/`）。

> 由于全站使用 Hash 路由，页面跳转均在 `#/...` 内完成，无需额外配置 404 回退；`public/.nojekyll` 会随构建复制到 `dist/`，避免 Jekyll 忽略静态资源。

### 自定义域名 / 用户站点

- 若使用自定义域名（CNAME），请在仓库 Pages 设置中配置域名，并在工作流中把 `BASE_PATH` 显式设为 `/`（例如在 `Resolve BASE_PATH` 步骤中改为 `echo "value=/" >> "$GITHUB_OUTPUT"`）。
- 本地验证根路径构建：`BASE_PATH=/ npm run build && npm run preview`，访问 `http://localhost:4173/`。

### 其他静态托管

`npm run build` 生成的 `dist/` 为完整静态产物（`index.html`、`assets/`、`audio/`、`strokes/`、`favicon.svg` 等）。部署到任意静态服务器时，若站点不在域名根路径，先以对应 `BASE_PATH=/<子路径>/` 重新构建即可。

> 注：全量 `dist/` 约 97 MB（磁盘占用），其中音频文件按字节合计 86.1 MB；发布时由 GitHub Pages 直接托管静态文件，不需要后端或数据库。

## 贡献指南

欢迎修正错别字、改进例句 / 课文、更正音频或提出新功能建议：

1. **内容修正优先改种子**：编辑 `data/seeds/` 下对应文件（`kana.json`、`vocab/nX.json`、`grammar/nX.json`、`texts/nX.json`），不要手改 `data/` 下的成品 JSON。
2. 修改文本后依次运行：

   ```bash
   node scripts/generate-content.mjs --module <kana|n5|n4|n3|n2|n1>
   # 文本有变化的条目需先删除对应 MP3，再补齐音频
   node scripts/generate-audio.mjs --module <kana|n5|n4|n3|n2|n1>
   node scripts/validate-content.mjs
   npm run build
   ```

3. 若新增字段或题型，请同步更新 `data/schema/` 下的 JSON Schema 与 `src/lib/types.ts`，并在 `docs/DESIGN.md` 中记录。
4. 遵循现有目录结构与代码风格；提交信息建议使用 `feat(<module>)` / `fix(<module>)` / `docs` / `chore` 前缀。
5. 提交 Pull Request 前请确认 `npm run validate` 与 `npm run build` 均通过，并说明改动范围与测试情况。

数据来源与致谢：

- 词汇与语法种子部分源自 [SeupLio/kotoba-jlpt](https://github.com/SeupLio/kotoba-jlpt)（CC BY-SA 4.0），经筛选、抽样、补齐中文释义与例句后使用；N2 / N1 各补充 5 个自写语法点。
- 笔顺 SVG 来自 [KanjiVG](https://kanjivg.tagaini.net/)（Copyright © 2009–2011 Ulrich Apel，CC BY-SA 3.0），文件修改与署名见 [`public/strokes/NOTICE.txt`](public/strokes/NOTICE.txt)。
- 课文、练习题、N2 / N1 补充语法与第二条例句为项目原创编写。

## License

- 除另有说明外，本项目原创内容（课文、练习、说明文本等）与代码以 **Creative Commons Attribution-ShareAlike 4.0 International（CC BY-SA 4.0）** 许可发布：<https://creativecommons.org/licenses/by-sa/4.0/deed.zh>。
- 源自 `SeupLio/kotoba-jlpt` 的词汇与语法数据沿用 **CC BY-SA 4.0**，并保留署名。
- `public/strokes/` 下的修改版笔顺 SVG 沿用 **CC BY-SA 3.0**，署名与修改说明见 `public/strokes/NOTICE.txt`。
- MP3 音频由 Microsoft Edge 在线语音合成服务生成，仅用于个人学习与朗读练习；商用前请自行评估并遵守相关服务条款。

如有转载或再分发，请保留上述署名、许可链接与修改说明，并以相同方式共享。
