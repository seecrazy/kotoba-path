import { levelTotals } from '../lib/data';
import { esc, icons } from '../lib/dom';
import { loadProgress, resetProgress, totalMastered } from '../lib/storage';

export function renderAbout(): string {
  const mastered = totalMastered();
  const state = loadProgress();
  const audioTotal = levelTotals.kanaItems + levelTotals.vocab * 2 + levelTotals.grammar * 2 + levelTotals.texts;
  return `
    <section class="page page--about">
      <header class="page-head">
        <div>
          <span class="section-kicker">关于 · About</span>
          <h1>关于言之道 Kotoba Path</h1>
          <p class="page-lead">一个可部署在 GitHub Pages 的纯静态日语学习站点：无需后端、无需登录，覆盖从五十音到 JLPT N1 的系统学习内容。</p>
        </div>
      </header>

      <div class="about-grid">
        <article class="about-card">
          <h2>${icons.spark} 内容体系</h2>
          <p>站点内容由种子数据经脚本分批生成，并通过 JSON Schema 校验后写入 <code>data/</code>。全部音频由 <code>edge-tts</code> 以固定音色 <code>ja-JP-NanamiNeural</code> 生成，存放在 <code>public/audio/</code>。</p>
          <ul class="about-list">
            <li><strong>五十音</strong>：平假名 / 片假名各 ${levelTotals.kanaItems / 2} 条（清音、浊音、半浊音、拗音），配套笔顺 SVG 与 ${levelTotals.kanaQuiz} 道专项测验。</li>
            <li><strong>N5–N1</strong>：每级 ${levelTotals.vocab / 5} 个词汇、${levelTotals.grammar / 5} 个语法点、${levelTotals.texts / 5} 篇课文（每篇 ≥ 300 字）、${levelTotals.exercises / 5} 道练习。</li>
            <li><strong>音频</strong>：合计 ${audioTotal.toLocaleString('en-US')} 个 MP3，覆盖五十音、词汇单词与例句、语法例句、课文全文。</li>
            <li><strong>辅助文本</strong>：全部 50 篇课文均配逐段中文翻译；词汇例句、语法例句与课文正文支持切换显示罗马音，开关偏好保存在本机。</li>
          </ul>
        </article>

        <article class="about-card">
          <h2>技术栈</h2>
          <ul class="about-list">
            <li><strong>前端</strong>：Vite + TypeScript（无框架），Hash 路由适配 GitHub Pages 静态托管。</li>
            <li><strong>数据</strong>：JSON Schema（Ajv 2020）约束五类内容，<code>npm run content</code> 生成、<code>npm run validate</code> 验收。</li>
            <li><strong>音频</strong>：Node 脚本收集文本 → Python <code>edge-tts</code> 并发合成 → 已存在自动跳过、失败自动重试。</li>
            <li><strong>进度与偏好</strong>：仅使用浏览器 <code>localStorage</code>（学习进度 <code>kotoba-path-progress-v1</code>、显示偏好 <code>kotoba-path-display-v1</code>），不会上传到任何服务器。</li>
          </ul>
        </article>

        <article class="about-card">
          <h2>数据来源与许可</h2>
          <ul class="about-list">
            <li><strong>词汇与语法种子</strong>：部分源自开源项目 <a href="https://github.com/SeupLio/kotoba-jlpt" target="_blank" rel="noopener noreferrer">SeupLio/kotoba-jlpt</a> 的 JLPT 数据（CC BY-SA 4.0），经筛选、抽样、补充中文释义与例句后使用。</li>
            <li><strong>笔顺图</strong>：来自 <a href="https://kanjivg.tagaini.net/" target="_blank" rel="noopener noreferrer">KanjiVG</a>（Copyright Ulrich Apel，CC BY-SA 3.0），文件位于 <code>public/strokes/</code>。</li>
            <li><strong>课文、练习、N2/N1 补充语法与第二例句</strong>：为本项目原创编写，供学习使用。</li>
            <li><strong>整体内容</strong>：如无特别说明，采用 <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.zh" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> 许可。</li>
            <li><strong>音频说明</strong>：由 Microsoft Edge 在线语音合成服务生成，仅用于个人学习与朗读练习；如需商用请自行评估服务条款并替换为自有录音。</li>
          </ul>
        </article>

        <article class="about-card">
          <h2>本机学习进度</h2>
          <p>当前这台设备已掌握 <strong>${mastered}</strong> 个词条；五十音测验已进行 <strong>${state.kanaQuiz.rounds}</strong> 轮（最佳 ${state.kanaQuiz.best}/${state.kanaQuiz.lastTotal}）；练习记录：
            ${
              Object.entries(state.practice).length
                ? Object.entries(state.practice)
                    .map(([lv, r]) => `${lv!.toUpperCase()} 最佳 ${r!.best}/${r!.total}`)
                    .join('、')
                : '暂无'
            }。
          </p>
          <p class="muted">进度只保存在当前浏览器中，清除站点数据或更换设备后不会同步。</p>
          <button type="button" class="btn btn-ghost btn-danger" data-reset-progress>清除本机学习进度</button>
        </article>
      </div>

      <div class="about-contact">
        <h2>反馈与贡献</h2>
        <p>发现错别字、音频问题或有新的内容建议？欢迎在 GitHub 仓库提交 Issue 或 Pull Request。数据更新后运行 <code>npm run content &amp;&amp; npm run audio &amp;&amp; npm run validate</code> 即可重新生成并验收。</p>
      </div>
    </section>
  `;
}

export function mountAbout(root: HTMLElement): void {
  const btn = root.querySelector<HTMLButtonElement>('[data-reset-progress]');
  btn?.addEventListener('click', () => {
    if (window.confirm('确定要清除本机保存的全部学习进度吗？此操作不可恢复。')) {
      resetProgress();
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
  });
}
