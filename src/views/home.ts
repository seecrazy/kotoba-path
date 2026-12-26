import { dailyWord, kanaData, LEVEL_IDS, LEVEL_META, levelData, levelTotals } from '../lib/data';
import { audioButton, esc, icons } from '../lib/dom';
import { loadProgress, totalMastered } from '../lib/storage';
import { pct } from '../lib/text';
import type { LevelId } from '../lib/types';

function levelCard(id: LevelId): string {
  const meta = LEVEL_META[id];
  const data = levelData[id];
  const mastered = loadProgress().vocabMastered[id].length;
  const percent = pct(mastered, data.vocab.length);
  return `
    <a class="path-card" href="#/level/${id}/vocab" style="--accent:${meta.accent}">
      <div class="path-card-head">
        <span class="seal">${esc(meta.kanji)}</span>
        <div>
          <span class="path-level">${meta.label}</span>
          <h3>${esc(meta.tagline)}</h3>
        </div>
      </div>
      <p class="path-desc">${esc(meta.description)}</p>
      <ul class="path-counts">
        <li><strong>${data.vocab.length}</strong><span>词汇</span></li>
        <li><strong>${data.grammar.length}</strong><span>语法</span></li>
        <li><strong>${data.texts.length}</strong><span>课文</span></li>
        <li><strong>${data.exercises.length}</strong><span>练习</span></li>
      </ul>
      <div class="path-progress">
        <div class="bar"><span style="width:${percent}%"></span></div>
        <span class="path-progress-label">已掌握 ${mastered}/${data.vocab.length}</span>
      </div>
      <span class="path-go">进入 ${meta.label} 学习 ${icons.arrow}</span>
    </a>
  `;
}

export function renderHome(): string {
  const progress = loadProgress();
  const mastered = totalMastered();
  const daily = dailyWord();
  const kanaMastered = progress.kanaQuiz.rounds > 0 ? `测验最佳 ${progress.kanaQuiz.best}/${progress.kanaQuiz.lastTotal}` : '尚未测验';
  const hiraCount = kanaData.scripts.find((s) => s.id === 'hiragana')?.items.length ?? 0;
  const kataCount = kanaData.scripts.find((s) => s.id === 'katakana')?.items.length ?? 0;
  const audioTotal = levelTotals.kanaItems + levelTotals.vocab * 2 + levelTotals.grammar * 2 + levelTotals.texts;
  const dailyCard = daily
    ? `
      <aside class="daily-card" aria-label="今日一词">
        <div class="daily-top">
          <span class="daily-tag">今日一词 · ${daily.level.toUpperCase()}</span>
          ${audioButton(daily.item.audio, '播放单词读音')}
        </div>
        <p class="daily-word">${esc(daily.item.word)}</p>
        <p class="daily-reading">${esc(daily.item.reading)} <span>/ ${esc(daily.item.romaji)} /</span></p>
        <p class="daily-meaning">${esc(daily.item.zh.join('；'))}</p>
        <div class="daily-example">
          <p>${esc(daily.item.example.ja)}</p>
          <p class="daily-romaji">${esc(daily.item.example.romaji)}</p>
          ${daily.item.example.en ? `<p class="en">${esc(daily.item.example.en)}</p>` : ''}
          <div class="daily-example-foot">
            ${audioButton(daily.item.example.audio, '播放例句')}
            <a href="#/level/${daily.level}/vocab">查看 ${daily.level.toUpperCase()} 词汇 ${icons.arrow}</a>
          </div>
        </div>
      </aside>`
    : `
      <aside class="daily-card" aria-label="开始学习">
        <div class="daily-top"><span class="daily-tag">Kotoba Path</span></div>
        <p class="daily-word">はじめよう</p>
        <p class="daily-reading">从五十音开始，每天进步一点。</p>
        <div class="daily-example">
          <p>先熟悉平假名与片假名的字形、读音和笔顺，再进入 N5 词汇与语法。</p>
          <div class="daily-example-foot">
            <a href="#/kana/hiragana/seion">进入五十音 ${icons.arrow}</a>
          </div>
        </div>
      </aside>`;
  const continueHref = mastered > 0
    ? (() => {
        const found = LEVEL_IDS.find((id) => loadProgress().vocabMastered[id].length > 0);
        return found ? `#/level/${found}/vocab` : '#/kana/hiragana/seion';
      })()
    : '#/kana/hiragana/seion';

  return `
    <section class="hero">
      <div class="hero-bg" aria-hidden="true">
        <span>あ</span><span>ア</span><span>言</span><span>道</span><span>か</span><span>カ</span><span>の</span><span>ノ</span>
      </div>
      <div class="hero-copy">
        <span class="eyebrow">${icons.spark} 从五十音到 JLPT N1 的系统日语学习站</span>
        <h1>言之道 <span class="hero-latin">Kotoba Path</span></h1>
        <p class="hero-lead">
          把日语学习拆成一条清晰的路：<strong>五十音 → N5 → N4 → N3 → N2 → N1</strong>。
          每个词条、例句与课文都配有日语女声音频；课文附逐段中文翻译，例句与课文可切换查看罗马音，边听边读、边练边记，一步一步走稳。
        </p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="#/kana/hiragana/seion">从五十音开始 ${icons.arrow}</a>
          <a class="btn btn-ghost" href="${continueHref}">继续学习</a>
        </div>
        <div class="hero-meta">
          <span>${icons.check} 纯静态 · 无需注册</span>
          <span>${icons.check} 学习进度保存在本机</span>
          <span>${icons.check} 2558 条配套音频 · 逐句跟读</span>
        </div>
      </div>
      ${dailyCard}
    </section>

    <section class="stats-strip" aria-label="内容规模">
      <div class="stat"><strong>${levelTotals.kanaItems}</strong><span>五十音条目（平 ${hiraCount} / 片 ${kataCount}）</span></div>
      <div class="stat"><strong>${levelTotals.kanaQuiz}</strong><span>五十音专项测验题</span></div>
      <div class="stat"><strong>${levelTotals.vocab}</strong><span>N5–N1 词汇</span></div>
      <div class="stat"><strong>${levelTotals.grammar}</strong><span>核心语法点</span></div>
      <div class="stat"><strong>${levelTotals.texts}</strong><span>课文与会话</span></div>
      <div class="stat"><strong>${audioTotal.toLocaleString('en-US')}</strong><span>配套 MP3 音频</span></div>
    </section>

    <section class="section">
      <div class="section-head">
        <div>
          <span class="section-kicker">Learning Path</span>
          <h2>一条从入门到高阶的路线</h2>
        </div>
        <p class="section-sub">六个模块按难度递进，每个模块都有「学 → 读 → 练」闭环。已掌握词汇 <strong>${mastered}</strong> / ${levelTotals.vocab}。</p>
      </div>
      <div class="path-grid">
        <a class="path-card path-card--kana" href="#/kana/hiragana/seion" style="--accent:#b8452f">
          <div class="path-card-head">
            <span class="seal">あ</span>
            <div>
              <span class="path-level">五十音</span>
              <h3>平假名 · 片假名 · 拗音 · 笔顺</h3>
            </div>
          </div>
          <p class="path-desc">清音、浊音、半浊音、拗音共 208 条，配 KanjiVG 笔顺图、例词与音频；内置 102 道看/读/听三类测验。</p>
          <ul class="path-counts">
            <li><strong>${hiraCount}</strong><span>平假名</span></li>
            <li><strong>${kataCount}</strong><span>片假名</span></li>
            <li><strong>${levelTotals.kanaQuiz}</strong><span>测验题</span></li>
            <li><strong>${levelTotals.kanaItems}</strong><span>音频</span></li>
          </ul>
          <div class="path-progress">
            <div class="bar"><span style="width:${progress.kanaQuiz.rounds > 0 ? Math.min(100, pct(progress.kanaQuiz.best, 10)) : 0}%"></span></div>
            <span class="path-progress-label">${kanaMastered}</span>
          </div>
          <span class="path-go">进入五十音 ${icons.arrow}</span>
        </a>
        ${LEVEL_IDS.map(levelCard).join('')}
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div>
          <span class="section-kicker">How It Works</span>
          <h2>每个模块都这样学</h2>
        </div>
        <p class="section-sub">不追求花哨的玩法，而是把「听、读、写、练」四件事做扎实。</p>
      </div>
      <div class="feature-grid">
        <article class="feature">
          <span class="feature-no">01</span>
          <h3>听音跟读，逐条音频</h3>
          <p>五十音读「假名＋例词」，词汇读单词与例句，语法读两条例句，课文支持整篇朗读。音色统一为日语女声 Nanami；课文附逐段中文翻译，词汇与语法例句可一键显示罗马音，适合反复模仿语调。</p>
        </article>
        <article class="feature">
          <span class="feature-no">02</span>
          <h3>笔顺拆解，写对每一笔</h3>
          <p>五十音每一条都附带 KanjiVG 开源笔顺 SVG 与字形要点说明；拗音拆分展示两个组成假名，避免把「きゃ」写成「きや」。</p>
        </article>
        <article class="feature">
          <span class="feature-no">03</span>
          <h3>三种题型，及时解析</h3>
          <p>每级 50 道练习：读音选择、词义选择、语法填空与句子排序；作答后立刻显示答案与解析，并记录本机最佳成绩。</p>
        </article>
        <article class="feature">
          <span class="feature-no">04</span>
          <h3>本地进度，轻量持久</h3>
          <p>用 localStorage 记录已掌握词汇、五十音测验最佳成绩与各级练习记录。不登录、不上传，清除浏览器数据前都会一直保留在本机。</p>
        </article>
      </div>
    </section>
  `;
}
