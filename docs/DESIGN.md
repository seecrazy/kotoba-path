# 架构设计文档 · DESIGN

> 对应版本：`kotoba-path` v1.0.0（纯静态 Vite + TypeScript 站点）。本文说明整体架构、数据模型与 Schema、页面路由、音频管线、构建部署与扩展方式。

## 1. 总体架构

站点分为「离线内容流水线」和「运行时静态前端」两层。内容与音频在提交前生成并入库，运行时不访问任何后端；浏览器只加载打包后的 JS/CSS 与静态 MP3/SVG。

```mermaid
flowchart TB
  subgraph Pipeline["离线内容流水线（本地 / 维护者）"]
    A["data/seeds/*<br/>种子数据 + manifest"] --> B["scripts/generate-content.mjs<br/>分批生成 + Ajv 校验"]
    S["data/schema/*.schema.json<br/>五类 JSON Schema"] --> B
    B --> C["data/kana.json<br/>data/n{5..1}/*.json"]
    C --> D["scripts/generate-audio.mjs<br/>收集文本、跳过已存在"]
    D --> E["scripts/edge_tts_batch.py<br/>edge-tts 并发合成 + 重试 + 原子写入"]
    E --> F["public/audio/**.mp3"]
    C --> V["scripts/validate-content.mjs<br/>数量 / Schema / 字数 / SVG / MP3"]
    F --> V
    G["KanjiVG SVG<br/>public/strokes/*.svg"] --> V
  end

  subgraph Build["构建与部署"]
    C --> H["src/lib/data.ts<br/>import.meta.glob 静态内嵌"]
    F --> I["public/ 原样复制到 dist/"]
    G --> I
    H --> J["src/views/* + src/lib/*<br/>字符串模板渲染"]
    J --> K["tsc --noEmit && vite build<br/>dist/"]
    I --> K
    K --> L["GitHub Actions（deploy.yml）<br/>validate → build → deploy-pages"]
    V --> L
  end

  subgraph Runtime["运行时（浏览器）"]
    K --> M["index.html + assets/*.js / *.css"]
    M --> N["Hash 路由 → 视图渲染"]
    N --> O["HTMLAudioElement 播放 /audio/**<br/>localStorage 保存进度"]
  end
```

关键设计取舍：

- **无后端、无运行时数据请求**：所有 JSON 通过 `import.meta.glob(..., { eager: true })` 在构建时内嵌进 JS 单包；页面切换不产生数据请求，离线式反复听读体验稳定。
- **内容即代码资产**：`data/` 成品与 `public/audio/` MP3 随仓库提交，CI 只需 `npm ci → validate → build`，无需 Python / edge-tts / 外网。
- **种子与成品分离**：种子是人工维护的输入；成品由脚本确定性生成（固定随机种子），可按模块重跑。
- **Hash 路由**：`#/kana/...`、`#/level/...`，静态托管不需要服务端 rewrite，子路径部署无额外配置。

## 2. 内容流水线

### 2.1 种子与目标数量

`data/seeds/manifest.json` 定义全局目标与约束：

| 配置 | 值 |
| --- | --- |
| `voice` | `ja-JP-NanamiNeural` |
| `order` | `kana → n5 → n4 → n3 → n2 → n1` |
| `targets.kana` | 平/片各 104 条（清音 46、浊音 20、半浊音 5、拗音 33）；共 208 条；测验 102 题 |
| `targets.levels.n5…n1` | 每级 `vocab 200 / grammar 30 / texts 10 / exercises 50` |
| `batchSizes` | `kana 26 / vocab 25 / grammar 10 / texts 5 / exercises 25` |
| `textConstraints` | 课文非空白字符 ≥ 300；每语法点恰好 2 例句；测验每题型 ≥ `kana-to-romaji 36 / romaji-to-kana 34 / listening 32` |

种子位置：`data/seeds/kana.json`（104 个单位，每个单位含平/片假名或拗音组合、罗马音、平/片例词）、`data/seeds/vocab/nX.json`（200 词）、`data/seeds/grammar/nX.json`（30 语法点）、`data/seeds/texts/nX.json`（10 篇课文）。

### 2.2 生成步骤（`scripts/generate-content.mjs`）

1. **分批读取**：按 `manifest.batchSizes` 将种子切片，逐批转换并打印批次进度。
2. **五十音**：每单位生成 `hiragana` 与 `katakana` 两条 `KanaItem`；`toRomaji()` 由读音计算罗马音；例词经 `splitKanaChunks(example.word)` 切分为读音块（拗音 / 外来语合字按 `DIGRAPHS` 合并，促音 `っ` 并入后一块、词尾促音并入前一块，长音符 `ー` 单列并沿用前一块末元音，拨音 `ん` 在元音 / y 前加撇号），写入 `example.romaji` 与 `example.chunks[{kana, romaji}]`，208 条例词共 622 块；笔顺说明 `kanaStrokeNote()` 按清音 / 浊音 / 半浊音 / 拗音生成（拗音拆成两个 Unicode 码位，如 `きゃ → 0304d + 03083`）；由假名池生成 102 道测验题（看假名选读音 36、看读音选假名 34、听音选假名 32），选项排重并排除同音假名（如 じ/ぢ）。
3. **词汇**：`buildVocab()` 将种子转为 `VocabItem`，派生 `romaji`（`toRomaji(reading)`，支持促音、拗音、长音及 `ん` 在元音 / y 前加撇号如 `gen'in`）、透传例句 `example.romaji`、生成音频路径（`{id}-word.mp3`、`{id}-example.mp3`），按 25 条一批校验。
4. **语法**：`buildGrammar()` 为每个语法点生成 2 条例句（种子三元组 `[ja, zh, romaji]` → 含 `zh`、`romaji` 与音频 `{id}-ex{1|2}.mp3`）与 `cloze` 填空；每 10 条一批校验。
5. **课文**：`buildTexts()` 将种子 `paragraphs` / `paragraphsZh` / `paragraphsRomaji` 对齐为等长的 `body` / `bodyZh` / `bodyRomaji`（长度不一致直接抛错），并从种子 `paragraphSentences` 生成与段落一一对应的 `sentenceGroups`（每组含可选 `speaker` 与 `sentences[]`；每句含 `id`、`ja`、`zh`、`romaji`、逐词对齐 `chunks[{ja, romaji}]` 与音频路径 `/audio/{lv}/texts/sentences/{sentenceId}.mp3`）；计算 `charCount = 去空白字符数`，不足 300、分段分句字段缺失或句数不齐直接抛错；每 5 篇一批。
6. **练习**：`buildExercises()` 使用确定性随机数 `mulberry32(level×7919+17)`：
   - 读音选择 10 题：`vocab[i*19]`，正确项为 `reading`，干扰项取其他词读音；
   - 词义选择 10 题：`vocab[9+i*19]`，正确项为 `zh.join('；')`；
   - 语法填空 15 题：`grammar[i*2]` 的 `cloze`，干扰项来自其他语法点答案；解析包含句型、释义、接续与完整句子；
   - 句子排序 15 题：语法的 60 条例句 + 词汇 200 条例句打乱后作候选，使用 `tiny-segmenter` 分词并合并助词/助动词/标点（`ATTACH_TOKENS`）得到词块，打乱且保证顺序与原文不同；解析给出正确句与参考译文/英文。
7. **写入**：每类产物通过 Ajv 2020 校验后才 `writeJSON()` 到 `data/`；任一模块可用 `--module kana|n5|…|n1` 单独生成。

> 罗马音与对齐约定：五十音 `romaji` 与词汇词条 `romaji` 由生成器 `toRomaji()` 从读音即时换算；五十音例词 `example.romaji` 与逐假名 `example.chunks[{kana, romaji}]` 在生成阶段由 `splitKanaChunks(example.word)` 自动切分并写入成品（种子只维护 `word` / `reading` / `zh`；所有块 `kana` 拼接严格等于 `word`，`romaji` 拼接严格等于 `example.romaji`）。句子层面的罗马音（词汇例句、语法例句、课文逐段 `paragraphsRomaji`、课文逐句 `paragraphSentences[].sentences[].romaji`）在维护种子时一次性生成并写入种子（`example.romaji`、`examples[2]`），生成器只做透传与结构校验，因此 `npm run content` / `npm run validate` 不依赖任何分词库。句子罗马音采用 Hepburn 简版并按词切分，数字与量词、专名等已作规则处理，但未逐句人工审校。课文逐词对齐 `chunks`（`ja` 与对应 `romaji`）由临时维护脚本借助 Kuromoji 一次性生成并固化到 `data/seeds/texts/nX.json` 的 `paragraphSentences`；句级 `romaji` 从原段落罗马音按句切分（保留既有拼写与空格），3 处段落中文译文按句人工 override，保证 `chunks` 日文拼接（忽略空白）严格等于句子 `ja`。运行时不做分词或罗马音转换。

### 2.3 验收（`scripts/validate-content.mjs`）

对所有成品做硬性验收，记录在 `rows[]` 中并渲染为报告表格；有任意失败项时 `process.exit(1)`：

- 五类 Schema 校验（`kana` / `vocab` / `grammar` / `text` / `exercise`）；
- 数量下限：五十音按脚本统计清音/浊音/半浊音/拗音与合计，并校验每条例词的「例词罗马音标注」（`chunks` 非空、`kana` 拼接等于 `example.word`、逐块及整词 `romaji` 为纯小写拉丁字母 / 撇号、逐块 `romaji` 拼接等于 `example.romaji`）；每级 vocab/grammar/texts/exercises 及练习题型分布（选择、填空、排序均 ≥ 1，实际 20/15/15）；测验各题型下限；
- 文本约束：语法点例句 ≥ 2；课文 `charCount` 与重新计算的去空白字符数一致且 ≥ 300；
- 辅助文本：每级统计「课文译文·逐段」（`bodyZh` 与 `body` 等长、逐段含中文）、「课文分句·逐句译文」（`sentenceGroups` 与正文段数一致、说话人与段落前缀一致、分句 `ja` 拼接（忽略空白）等于段落正文（去掉说话人与外层引号）、每句 `zh` 含中文）、「课文分句·逐词对齐」（每句 `chunks` 非空且日文拼接等于 `ja`，非标点词块 `romaji` 为纯拉丁字符）与「罗马音·例句与课文」（词汇 `example.romaji`、语法 `examples[].romaji`、课文 `bodyRomaji` 与正文等长且逐段非空、逐句 `romaji` 非空，均为纯拉丁字符 + 空格/标点，不含假名、汉字或数字）；
- 笔顺：`stroke.codepoints` 对应 `public/strokes/{code}.svg` 存在且 ≥ 200 字节；
- 音频：遍历所有 `audio` 字段（含测验听力题、课文全文与逐句 `sentenceGroups[].sentences[].audio`）收集引用，检查 `public/` 下文件存在且 ≥ 200 字节，并汇总 MB 数；
- 选项与答案结构：测验 `options.length === 4` 且 `answer ∈ [0,3]`；练习 `choice` 答案为整数下标、`order` 答案为排列（`number[]`）。

当前实测（`npm run validate`）：**61 项指标全部达标**（`--skip-audio` 为 60 项），音频引用 3414 个均存在且非空（86.1 MB）；五十音 208 条例词共 622 个读音块全部通过「例词罗马音标注」指标，每级包含「课文译文·逐段」「课文分句·逐句译文」「课文分句·逐词对齐」「罗马音·例句与课文」等指标。支持 `--module <kana|nX>` 只验收单个模块（`nX` 会连同五十音；含音频共 25 项，`--skip-audio` 为 24 项；`kana` 含音频 16 项、`--skip-audio` 为 15 项），`--skip-audio` 用于生成音频前调试。

### 2.4 可复现性说明

- 生成脚本对内容随机性使用固定种子，重复运行产物一致（不含时间戳）。
- 例外：`data/kana.json` / 各级 JSON 的初始抽样来自种子文件本身；只要种子不变，生成结果稳定。
- 课文与音频生成依赖本地网络（仅首次生成音频需要联网调用 edge-tts）。

## 3. 数据模型

TypeScript 类型定义在 `src/lib/types.ts`，与 `data/schema/*.schema.json` 对应：

| Schema | 顶层结构 | 核心字段 |
| --- | --- | --- |
| `kana.schema.json` | `{ version, scripts[], quiz[] }` | `KanaItem`: `id, script, group(seion/dakuon/handakuon/yoon), row, kana, romaji, example{word, reading, romaji, zh, chunks[{kana, romaji}]}, audio, stroke{codepoints[],note}`；`KanaQuizItem`: `id, mode(kana-to-romaji/romaji-to-kana/listening), script, prompt, audio?, options[4], answer, explanation` |
| `vocab.schema.json` | `{ level, items[] }` | `VocabItem`: `id, word, reading, romaji, pos[], zh[], example{ja, romaji, en?, zh?, audio}, audio` |
| `grammar.schema.json` | `{ level, items[] }` | `GrammarItem`: `id, pattern, formation, meaning, note, focus, examples[{ja, zh, romaji, audio}], cloze{sentence, answer}` |
| `text.schema.json` | `{ level, items[] }` | `TextItem`: `id, title, titleZh, type(会話/文章), summaryZh, body[], bodyZh[], bodyRomaji[], sentenceGroups[], charCount, audio`；`SentenceGroup`: `{ speaker?, sentences[] }`；`TextSentence`: `id, ja, zh, romaji, chunks[{ja, romaji}], audio` |
| `exercise.schema.json` | `{ level, items[] }` | `ExerciseItem`: `id, type(choice/fill/order), skill(vocabulary/grammar/reading), prompt, options[], answer(number | number[]), explanation` |

字段约定：

- 所有 `audio` 存以 `/audio/` 开头的相对路径（如 `/audio/kana/h-001.mp3`、`/audio/n5/texts/n5-t01.mp3`、`/audio/n5/texts/sentences/n5-t01-s01.mp3`）；构建时 `assetUrl()` 拼接 `import.meta.env.BASE_URL`（Vite 已按 `base` 注入前缀）。
- `VocabItem.example.romaji` 为必填句子罗马音；`example.en` 为数据源自带的英文参考，`zh` 可选（当前词汇例句仍不强制中文翻译，语法例句均带 `zh`）。
- `GrammarItem.focus` 用于在例句中高亮目标词；`examples[].romaji` 必填；`cloze` 用于语法卡片答案折叠与练习填空题源。
- `TextItem.body` 为段落数组；`bodyZh`（逐段中文翻译）与 `bodyRomaji`（逐段罗马音）为与 `body` 严格等长的平行数组；`sentenceGroups` 与 `body` 段落一一对应，供阅读器按句渲染与播放：对话段带 `speaker`、旁白段省略；`sentences[].id` 在篇内按序编号（`n5-t01-s01`），`ja` / `zh` 为去掉说话人前缀与外层「」引号后的干净句子，`romaji` 为该句整句罗马音，`chunks` 为逐词 / 标点块对齐（`ja` 为词块原文，`romaji` 为对应读音，标点块 `romaji` 仅作占位，UI 只渲染标点），`audio` 为该句独立 MP3；`charCount` 统一按去除空白后的字符数统计。
- 种子字段对应关系：`vocab/nX.json` 的 `example.romaji` 直接透传；`grammar/nX.json` 的 `examples` 为 `[ja, zh, romaji]` 三元组；`texts/nX.json` 的 `paragraphs` / `paragraphsZh` / `paragraphsRomaji` / `paragraphSentences` 一一对应（`paragraphSentences[].sentences[]` 含 `ja`、`zh`、`romaji`、`chunks`，由生成器补齐 `id` 与 `audio`）。

### 3.1 前端数据加载（`src/lib/data.ts`）

```ts
const kanaModules = import.meta.glob('../../data/kana.json', { eager: true, import: 'default' });
const levelModules = import.meta.glob('../../data/n[1-5]/*.json', { eager: true, import: 'default' });
```

- 导出 `kanaData`、`levelData`（按 `n5..n1`）、`LEVEL_META`（级别名、印章汉字、标语、描述与主题色）、`levelTotals` 汇总统计、`dailyWord()`（按日期为每个级别轮流挑选「今日一词」）。
- 若某模块产物缺失则回退为空列表，保证脚手架阶段也可构建预览；当前所有模块均已就绪。

### 3.2 本地进度模型（`src/lib/storage.ts`）

存储键：`kotoba-path-progress-v1`（学习进度）与 `kotoba-path-display-v1`（显示偏好），均为 `localStorage`。读取失败或旧版本字段缺失时回退默认值。

```ts
interface ProgressState {
  vocabMastered: Record<'n5'|'n4'|'n3'|'n2'|'n1', string[]>; // 已掌握词条 id
  kanaMastered: string[];                              // 预留字段，当前未写入
  kanaQuiz: { best: number; rounds: number; lastTotal: number }; // 10 题一轮
  practice: Partial<Record<LevelId, { best: number; total: number; attempts: number; updatedAt: string }>>;
}
```

写入时机：点击「掌握了」/取消、五十音测验最后一题提交、练习成绩页到达；关于页提供「清除本机学习进度」（确认后移除进度键并重渲染，显示偏好保留）。不采集任何个人信息。

显示偏好键 `kotoba-path-display-v1` 保存 `{ translation: boolean; romaji: boolean }`，默认 `{ translation: true, romaji: false }`：`translation` 控制课文逐句中文翻译显示，`romaji` 控制词汇例句、语法例句与课文正文（逐词 ruby 罗马音）的显示（各视图工具栏 / 阅读器内的开关共享同一偏好并即时持久化）。

## 4. 页面与路由

入口 `src/main.ts` 负责常驻头部/导航/页脚、导航高亮、移动端菜单、路由分发、`document.title` 与到顶滚动。路由解析在 `src/lib/router.ts`，`hashchange` 触发重新渲染；每次渲染前 `stopAudio()` 停止上一页音频。

| Hash 路由 | 视图与挂载 | 功能 |
| --- | --- | --- |
| `#/`（空 hash） | `renderHome()` | Hero、今日一词卡片（单词展示读音 / 罗马音、例句音频与例句罗马音）、统计条、学习路径卡片（进度条与掌握数）、学习方式特性 |
| `#/kana/:script/:tab` | `renderKana()` + `mountKana()` | `script ∈ hiragana|katakana`；`tab ∈ seion|dakuon|yoon|quiz`（`handakuon` 并入浊音 Tab，与多数五十音教学表一致；`dakuon` Tab 同时展示浊音与半浊音） |
| `#/level/:level/:tab/:textId?` | `renderLevel()` + `mountLevel()` | `level ∈ n5|n4|n3|n2|n1`；`tab ∈ vocab|grammar|texts|practice`；`textId` 仅在 `texts` 下生效 |
| `#/about` | `renderAbout()` + `mountAbout()` | 内容体系、技术栈、数据来源与许可、本机进度与清除 |
| 其他 hash | `not-found` 视图 | 「页面未找到」与返回首页按钮 |

### 4.1 各视图要点

- **五十音（`src/views/kana.ts`）**
  - 顶部切换平假名 / 片假名；Tab 为清音、浊音（含半浊音）、拗音、专项测验。
  - 表格行：假名（带分类标签）、罗马音、例词（写法以 `<ruby class="ex-ruby">` 逐读音块下置标注罗马音 + 中文释义）、笔顺缩略图 + 弹窗、音频按钮；行分组标签按 `row`（如 あ行、きゃ行）。例词下方小字即逐假名罗马音（如 `あめ → あ(a) め(me)`、`コート → コ(ko) ー(o) ト(to)`），`title` 提供整词罗马音。笔顺弹窗用原生 `<dialog>`，展示大号假名、音标、同样带 ruby 罗马音的例词、1–2 张 SVG 与文字要点（拗音拆分两个组成假名）；`public/strokes/NOTICE.txt` 记录 KanjiVG 修改与署名。
  - 测验：可按「混合 / 看假名选读音 / 看读音选假名 / 听音选假名」筛选题型，每次从对应题库随机抽 10 题并打乱；题库在生成阶段按题型与平/片假名配额（`Math.ceil` 拆分后分组打乱）构建，因此每轮大致覆盖两种假名。选项按钮即时判定正误并高亮正确答案；反馈区给出正确答案与文字解析；听音题在题干下方提供音频播放按钮；10 题后展示成绩环、最佳纪录、错题回顾；`recordKanaQuiz()` 记录轮次、最佳分数与题目数；可重新开始。
- **级别页头（`src/views/level.ts`）**
  - `LEVEL_META` 提供级别色 `--accent`，展示印章、级别、标语、描述与统计卡（词汇 / 语法 / 课文 / 练习）。
  - 进度条随词汇掌握数更新；`updateHeaderProgress()` 从 `.page` 内更新（模块级事件绑定，不随局部刷新丢失）。
- **词汇（`level.ts`）**：搜索框（假名 / 汉字 / 中文 / 罗马音，忽略大小写）、词性下拉框（从词条 `pos` 动态汇总）、「只看未掌握」开关、「罗马音」开关（`data-vocab-romaji`，`aria-pressed` 标注状态）、结果计数；每页 20 条卡片（词形、读音、罗马音、词性标签、中文释义、例句日文 + 罗马音 + 参考英文 + 音频、掌握按钮）；分页条含上一页 / 下一页与页码；按钮切换后局部刷新列表、计数与级别进度，并持久化到 `localStorage`。
- **语法（`level.ts`）**：搜索（按句型、释义、说明、例句文本与例句罗马音）与语法索引（点击滚动到对应卡片并加 `.flash` 高亮，`scroll-margin-top` 避开吸顶头部）；工具栏「罗马音」开关（`data-grammar-romaji`）；卡片展示编号、句型、中文释义、接续、说明、两条例句（`boldFocus()` 高亮目标词 + 罗马音 + 中文 + 音频）与 `<details>` 语法填空答案（`clozeHtml()` 将 `____` 渲染为空白占位）。
- **课文（`level.ts`）**：列表卡片显示编号、类型（会话 / 文章）、字数、日文标题、中文标题、摘要与整篇音频按钮；`textId` 进入阅读器：返回链接、元信息、日文/中文标题、「播放全文朗读」与「按句播放」按钮、单句播放按钮、「中文翻译」与「罗马音」开关（`data-reader-translation` / `data-reader-romaji`，`aria-pressed` 标注状态）、字号调节（`data-reader-font="dec|reset|inc"`，五档 `rem` 字号）、「内容摘要」折叠、按 `sentenceGroups` 渲染的逐句正文（会话为气泡 + 旁白，文章为段落块；每句 `.reader-sentence` 带 `data-sentence-id` / `data-sentence-audio`，内含单句播放按钮、`.sentence-ja` 的 chunk 级 `<ruby class="jp-word">` + `<rt class="reader-romaji">` 或 `.jp-punct`、以及 `.sentence-zh.reader-zh`），以及上一篇 / 下一篇导航。按句连续播放（`data-reader-play-sentences`）从第一句开始顺序播放，当前句加 `.is-active` 并自动滚动到可视区，按钮切换为「停止按句播放」；单句播放可独立开始 / 停止，全文播放或切页会中断队列并清理高亮。阅读器根元素通过 `.is-romaji-hidden` 控制逐词与句级罗马音显隐；保留 `.reader-romaji` / `.reader-zh` 类名供测试与样式兼容。
- **练习（`src/views/practice.ts`）**：
  - 进入后为练习说明页：题型筛选分段按钮（全部 50 / 选择 20 / 填空 15 / 排序 15）、本机最佳与次数、开始按钮；同步提供「答案速览」列出当前范围所有题目、选项、正确答案（选择 / 填空高亮正确项，排序展示正确顺序）与解析。
  - 作答：选择题与填空题点选项即时判定；排序题在词块池点击词块添加到答题区（带序号），可点击已选词块撤回或清空，提交后按 `answer` 排列与选择顺序比对；每题作答后显示正误、正确答案、解析并可继续；底部进度条与 `第 n / N 题`。全部完成后记录 `recordPractice()`，展示成绩环、最佳分数、错题回顾、返回与重新练习。
- **首页 / 关于**：静态渲染 + 头部统计动态读取本地进度；首页「今日一词」与级别卡片进度条在每次路由渲染时重新计算。

### 4.2 音频播放（`src/lib/audio.ts`）

- 事件委托：`document` 单击任意 `[data-audio]` 按钮 → `playAudio(src, button)`；阅读器句级按钮不使用 `data-audio`，而是在 `mountReader()` 中直接调用 `playAudio(src, button, { onEnded, onError, onStop })`。
- 单例播放：`currentAudio` / `currentButton` / `currentOptions` 保证同一时刻仅播放一条；再次点击同一按钮则停止并通过 `onStop` 通知调用方；播放结束恢复按钮图标并触发 `onEnded`；`error` 或 `play()` 拒绝时展示底部 toast「音频加载失败，请检查网络或稍后重试」、抖动按钮并触发 `onError`；被其他音频抢占时通过 `onStop` 清理旧状态。
- 按钮通过 `.is-playing` 在播放图标与暂停图标间切换（纯 CSS）；路由切换与组件卸载前调用 `stopAudio()`（内部触发当前播放的 `onStop`）。

## 5. 音频管线

```text
data/**/*.json ──► scripts/generate-audio.mjs
                     │ 1. 收集任务 {text, path, label}
                     │ 2. isReady(): 文件存在且 size >= 200 字节则跳过
                     │ 3. 写 JSONL 临时清单到 os.tmpdir()
                     ▼
                  scripts/edge_tts_batch.py
                     │ asyncio.Semaphore(concurrency) 并发（默认 8）
                     │ 每条: edge_tts.Communicate(text, voice).save(tmp)
                     │      超时 90s；失败重试 4 次（指数退避+抖动）
                     │      校验 >=200B 后 os.replace(tmp, path) 原子落盘
                     ▼
                public/audio/{kana,n5..n1}/**.mp3
```

- **文本规则**（`generate-audio.mjs`）：五十音 `假名、例词读音`；词汇 `reading` 与 `example.ja` 两条；语法每个 `examples[].ja` 一条；课文 `body.join('\n')` 整篇一条，另遍历 `sentenceGroups[].sentences[]` 以干净句子 `sentence.ja` 逐句各一条。
- **路径规则**：`/audio/kana/{kanaId}.mp3`；`/audio/{lv}/vocab/{id}-word.mp3` / `-example.mp3`；`/audio/{lv}/grammar/{id}-ex1.mp3` / `-ex2.mp3`；`/audio/{lv}/texts/{textId}.mp3`；`/audio/{lv}/texts/sentences/{sentenceId}.mp3`。测试题的听力题复用对应假名的 `kana` 音频。
- **幂等与续跑**：已存在且 ≥ 200 字节的文件被跳过；失败任务保留成功产物，再次运行自动补齐；脚本在所有任务完成后检查是否仍有缺失，若有则以非零退出。
- **生成记录**：全量 3414 条（五十音 208 + 五级整篇/词汇/语法 2350 + 课文逐句 856）；首轮补齐 2350 条约 342 s（并发 12），本次补齐 856 条逐句音频约 127 s（并发 12），按字节合计 86.1 MB。

## 6. 前端结构与样式

- `src/views/*.ts`：每个页面导出 `renderXxx(...): string`（返回 HTML 字符串）与可选的 `mountXxx(root, ...)`（绑定事件 / 局部刷新）。模板中所有动态文本经 `esc()` 转义。
- `src/lib/`：`types`（类型）、`data`（数据加载与统计）、`router`（解析 / 导航）、`storage`（进度）、`audio`（全局播放器）、`dom`（转义、图标、音频按钮、`assetUrl`）、`text`（KANA 分组元数据、`posLabel`、`boldFocus`、`clozeHtml`、`pct`）。
- `src/styles/main.css`：CSS 变量设计令牌（纸色 `--paper`、墨色 `--ink`、朱红 `--vermilion` 与各级 `--accent`），组件类 + 四个响应式断点（1040 / 920 / 760 / 480 px），移动端五十音表转为卡片式 Grid Areas，支持 `prefers-reduced-motion`；译文 / 罗马音与开关按钮样式（`.reader-zh`、`.reader-romaji`、`.example-romaji`、`.ex-romaji`、`.toggle-btn`）在 760px 以下自动换行并均分宽度；五十音例词样式 `.ex-word` + ruby 下置罗马音 `.ex-ruby` / `.ex-ruby rt`（朱红小字，长音与拗音块自适应宽度），笔顺弹窗 `.stroke-ex .ex-word` 放大展示；阅读器句级样式包含 `.reader-sentence` / `.is-active` 高亮、`.audio-btn--sentence`、`.sentence-ja` 的 ruby 下置罗马音（`.jp-word` + `rt.reader-romaji`，隐藏时 `.is-romaji-hidden rt` 不占位并收紧行高）与 `.jp-punct`。
- 无障碍：跳转正文链接 `.skip-link`、语义地标（`header/nav/main/footer`）、`aria-current`、`aria-expanded`、`aria-pressed`、音频按钮 `aria-label`、`<dialog>` 焦点与 Esc 关闭、可见 `:focus-visible`。

## 7. 构建与部署

- `vite.config.ts`：`base = normalizeBase(process.env.BASE_PATH)`；未设时默认 `/kotoba-path/`，`BASE_PATH=/` 时为根路径；`build.chunkSizeWarningLimit = 1200`（全站数据内嵌，单包约 1.57 MB / gzip 352 KB，属预期）。
- `npm run build` = `tsc --noEmit && vite build`；`dist/` 包含 `index.html`、`assets/`、`audio/`、`strokes/`、`favicon.svg`、`robots.txt`、`.nojekyll`。
- `.github/workflows/deploy.yml`：触发条件 `push main` 与 `workflow_dispatch`；权限 `contents: read`、`pages: write`、`id-token: write`；`build` job 执行 `npm ci → npm run validate → configure-pages → Resolve BASE_PATH → npm run build → upload-pages-artifact`，`deploy` job 由 `actions/deploy-pages` 发布。
- `Resolve BASE_PATH` 规则：`REPO_NAME == "${GITHUB_REPOSITORY_OWNER}.github.io"` → `BASE_PATH=/`；否则 `BASE_PATH=/${REPO_NAME}/`。

## 8. 扩展方式

### 8.1 修改 / 补充现有内容

1. 编辑对应种子文件（`data/seeds/...`）；若改动日文课文或例句，需同步更新对应的 `paragraphsZh` / `paragraphsRomaji` / `paragraphSentences`（含 `chunks` 逐词对齐）、`example.romaji` 或 `examples` 三元组，保持数组等长、分句可拼回段落、词块可拼回句子且罗马音为纯拉丁字符。
2. 运行 `node scripts/generate-content.mjs --module <kana|nX>` 重新生成成品并通过 Schema 校验。
3. 若日文文本发生变化，删除对应 MP3（例如 `rm public/audio/n5/vocab/n5-001-*.mp3`、`rm public/audio/n5/texts/sentences/n5-t01-s*.mp3`）后运行 `node scripts/generate-audio.mjs --module n5` 补齐；仅修改译文 / 罗马音不影响音频。
4. 运行 `node scripts/validate-content.mjs` 全量验收，`npm run build` 验证前端。

### 8.2 扩展新级别（例如 N0 或自定义课程）

1. 在 `data/seeds/` 增加种子文件与 `manifest.json` 的 `targets`；扩展 `scripts/generate-content.mjs` 的 `LEVELS`。
2. 在 `data/schema/` 复用现有五类 Schema（均以 `level` 字段描述级别）。
3. 更新 `src/lib/types.ts` 的 `LevelId`、`src/lib/data.ts` 的 `LEVEL_IDS` 与 `LEVEL_META`、`src/lib/router.ts` 的 `LEVELS`、`src/main.ts` 导航列表。
4. 运行内容生成、音频生成、`validate` 与 `build`，并同步更新 `README.md`、`docs/PROGRESS.md` 的统计表。

### 8.3 新增页面

1. 在 `src/lib/router.ts` 增加 `Route` 分支与 `parseHash` 解析规则（或参数），在 `src/views/` 新建 `renderXxx` / `mountXxx`。
2. 在 `src/main.ts` 的 `render()` 分发并设置标题；导航入口可加到头部或页面内链接。
3. 样式放入 `src/styles/main.css`（沿用设计令牌）；需要音频时使用 `audioButton()` / `data-audio`。

### 8.4 新增题型

1. 在 `data/schema/exercise.schema.json` 增加 `type` 枚举与字段约束；更新 `src/lib/types.ts`。
2. 在 `scripts/generate-content.mjs` 的 `buildExercises()` 生成题目与答案解析。
3. 在 `src/views/practice.ts` 的渲染、作答判定、答案速览与 `recordPractice()` 流程中支持新题型。

### 8.5 更换音色或重新录制

修改 `data/seeds/manifest.json` 的 `voice`；删除旧音频文件（或清理对应模块目录）后运行 `node scripts/generate-audio.mjs --module all`。也可保留路径不变，直接用自行录制的等长或不等长 MP3 覆盖 `public/audio/` 下同名文件（校验只要求存在且 ≥ 200 字节）。

## 9. 已知约束

- 全站内容一次性打包进单个 JS（约 1.57 MB，gzip 约 352 KB），换来零运行时数据请求；若未来扩充到数万词条，应改为按级别动态 `import()` 或外部 JSON 懒加载。
- 站点无服务端与账号系统，进度与显示偏好仅存于当前浏览器 `localStorage`。
- 音频依赖外部 TTS 服务生成；仓库仅提交成品 MP3，不在 CI 中重新合成。
- 词汇例句的参考翻译以英文为主（来源数据限制），本轮已补齐 50 篇课文逐段中文翻译与全部例句 / 课文罗马音，但词汇例句仍未配中文翻译；中文讲解见词条 `zh` 与语法例句 `zh`。
- 句子级罗马音与逐词对齐由分词与规则自动生成（种子中已固化），未逐句人工审校；多音词、专有名词与个别数量词读法可能存在偏差，上线后建议抽检。逐词对齐词块以 Kuromoji 分词为基础，词语切分粒度可能与教学用词略有差异。
