import { getKanaItems, kanaData } from '../lib/data';
import { assetUrl, audioButton, esc, icons } from '../lib/dom';
import { loadProgress, recordKanaQuiz } from '../lib/storage';
import { KANA_GROUP_META } from '../lib/text';
import type { KanaExample, KanaGroup, KanaItem, KanaQuizItem, KanaScript, KanaTab, QuizMode } from '../lib/types';

const GROUP_TABS: { id: KanaTab; label: string; hint: string }[] = [
  { id: 'seion', label: '清音', hint: '46 音' },
  { id: 'dakuon', label: '浊音 · 半浊音', hint: '25 音' },
  { id: 'yoon', label: '拗音', hint: '33 音' },
  { id: 'quiz', label: '专项测验', hint: `${kanaData.quiz.length} 题题库` },
];

const QUIZ_MODES: { id: QuizMode | 'all'; label: string }[] = [
  { id: 'all', label: '混合测验' },
  { id: 'kana-to-romaji', label: '看假名选读音' },
  { id: 'romaji-to-kana', label: '看读音选假名' },
  { id: 'listening', label: '听音选假名' },
];

const ROUND_SIZE = 10;

function shuffle<T>(input: T[]): T[] {
  const arr = [...input];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function matchesTab(item: KanaItem, tab: KanaTab): boolean {
  if (tab === 'seion') return item.group === 'seion';
  if (tab === 'dakuon') return item.group === 'dakuon' || item.group === 'handakuon';
  if (tab === 'yoon') return item.group === 'yoon';
  return false;
}

function strokeThumbs(item: KanaItem): string {
  return item.stroke.codepoints
    .map(
      (cp, i) => `
        <img class="stroke-thumb" src="${assetUrl(`strokes/${cp}.svg`)}" alt="${esc(item.kana)} 笔顺 ${i + 1}" width="40" height="40" loading="lazy" />
      `,
    )
    .join('');
}

function exampleRuby(example: KanaExample): string {
  const chunks = example.chunks
    .map((chunk) => `<ruby class="ex-ruby">${esc(chunk.kana)}<rt>${esc(chunk.romaji)}</rt></ruby>`)
    .join('');
  return `<span class="ex-word" title="${esc(example.word)}（${esc(example.romaji)}）">${chunks}</span>`;
}

function itemRow(item: KanaItem): string {
  const groupBadge =
    item.group === 'handakuon' || item.group === 'dakuon'
      ? `<span class="kana-group-tag kana-group-tag--${item.group}">${KANA_GROUP_META[item.group].short}</span>`
      : '';
  return `
    <div class="kana-row" role="row" data-kana-id="${esc(item.id)}">
      <div class="kana-cell kana-cell--kana" role="cell">
        <span class="kana-glyph">${esc(item.kana)}</span>${groupBadge}
      </div>
      <div class="kana-cell kana-cell--romaji" role="cell">
        <span class="romaji">${esc(item.romaji)}</span>
      </div>
      <div class="kana-cell kana-cell--example" role="cell">
        ${exampleRuby(item.example)}
        <span class="ex-zh">${esc(item.example.zh)}</span>
      </div>
      <div class="kana-cell kana-cell--stroke" role="cell">
        <button type="button" class="stroke-open" data-stroke-id="${esc(item.id)}" aria-label="查看 ${esc(item.kana)} 的笔顺">
          <span class="stroke-thumbs">${strokeThumbs(item)}</span>
          <span class="stroke-open-label">笔顺</span>
        </button>
      </div>
      <div class="kana-cell kana-cell--audio" role="cell">
        ${audioButton(item.audio, `播放 ${item.kana} 和例词 ${item.example.word}`, 'audio-btn--lg')}
      </div>
    </div>
  `;
}

function renderKanaList(script: KanaScript, tab: KanaTab): string {
  const all = getKanaItems(script);
  const items = all.filter((item) => matchesTab(item, tab));
  const isYoon = tab === 'yoon';
  let lastRow = '';
  const rows: string[] = [];
  for (const item of items) {
    if (!isYoon && item.row !== lastRow) {
      lastRow = item.row;
      rows.push(`<div class="kana-rowlabel" aria-hidden="true"><span>${esc(item.row)}</span></div>`);
    }
    rows.push(itemRow(item));
  }
  const groupCounts = items.reduce<Record<string, number>>((acc, it) => {
    acc[it.group] = (acc[it.group] || 0) + 1;
    return acc;
  }, {});
  const summary = Object.entries(groupCounts)
    .map(([g, n]) => `${KANA_GROUP_META[g as KanaGroup].label} ${n}`)
    .join(' · ');
  return `
    <div class="kana-panel-head">
      <p class="kana-panel-title">${script === 'hiragana' ? '平假名' : '片假名'} · ${GROUP_TABS.find((t) => t.id === tab)?.label} <span class="muted">共 ${items.length} 条（${summary}）</span></p>
      <p class="kana-tip">例词下方小字为逐假名罗马音标注；点击播放「假名＋例词」音频；点击笔顺缩略图查看放大笔顺与书写要点。</p>
    </div>
    <div class="kana-table" role="table" aria-label="${script === 'hiragana' ? '平假名' : '片假名'}${GROUP_TABS.find((t) => t.id === tab)?.label}表" style="${isYoon ? '--kana-cols: 1.1fr 0.7fr 1.9fr 1.1fr 0.55fr' : ''}">
      <div class="kana-thead" role="row">
        <div role="columnheader">假名</div>
        <div role="columnheader">罗马音</div>
        <div role="columnheader">例词</div>
        <div role="columnheader">笔顺</div>
        <div role="columnheader">听音</div>
      </div>
      <div role="rowgroup">${rows.join('')}</div>
    </div>
  `;
}

function renderQuizShell(script: KanaScript): string {
  const best = loadProgress().kanaQuiz;
  return `
    <div class="quiz-shell" data-quiz-root>
      <div class="quiz-toolbar">
        <div class="quiz-modes" role="tablist" aria-label="测验题型">
          ${QUIZ_MODES.map(
            (m) => `<button type="button" class="chip" role="tab" data-quiz-mode="${m.id}">${esc(m.label)}</button>`,
          ).join('')}
        </div>
        <div class="quiz-best">最佳成绩 <strong>${best.best}</strong>/${best.lastTotal} <span class="muted">· 已测 ${best.rounds} 轮</span></div>
      </div>
      <div class="quiz-stage" data-quiz-stage></div>
      <p class="quiz-footnote">每次从题库随机抽取 ${ROUND_SIZE} 题，选项顺序也会打乱；${script === 'hiragana' ? '当前题型覆盖平假名与片假名全部条目' : '与平假名共用题库'}。听音题需要先点击播放按钮。</p>
    </div>
  `;
}

export function renderKana(script: KanaScript, tab: KanaTab): string {
  const visibleCount = kanaData.scripts.find((s) => s.id === script)?.items.length ?? 0;
  return `
    <section class="page page--kana">
      <header class="page-head kana-head">
        <div>
          <span class="section-kicker">五十音 · Kana</span>
          <h1>五十音图与发音入门</h1>
          <p class="page-lead">平假名与片假名各 ${visibleCount} 条：清音 46、浊音 20、半浊音 5、拗音 33。每一条都配罗马音、逐假名标注罗马音的例词、笔顺图与音频。</p>
        </div>
        <div class="script-switch" role="group" aria-label="切换假名类型">
          <a class="script-btn ${script === 'hiragana' ? 'is-active' : ''}" href="#/kana/hiragana/${tab}">
            <span class="script-sample">あ</span>
            <span><strong>平假名</strong><small>ひらがな</small></span>
          </a>
          <a class="script-btn ${script === 'katakana' ? 'is-active' : ''}" href="#/kana/katakana/${tab}">
            <span class="script-sample">ア</span>
            <span><strong>片假名</strong><small>カタカナ</small></span>
          </a>
        </div>
      </header>

      <nav class="tabs" aria-label="五十音分区">
        ${GROUP_TABS.map(
          (t) => `
            <a class="tab ${t.id === tab ? 'is-active' : ''}" href="#/kana/${script}/${t.id}" ${t.id === tab ? 'aria-current="page"' : ''}>
              <span class="tab-label">${esc(t.label)}</span>
              <span class="tab-hint">${esc(t.hint)}</span>
            </a>
          `,
        ).join('')}
      </nav>

      <div class="tab-body">
        ${tab === 'quiz' ? renderQuizShell(script) : renderKanaList(script, tab)}
      </div>

      <dialog class="stroke-dialog" data-stroke-dialog>
        <button type="button" class="dialog-close" data-stroke-close aria-label="关闭">${icons.close}</button>
        <div class="stroke-dialog-body" data-stroke-body></div>
      </dialog>
    </section>
  `;
}

export function mountKana(root: HTMLElement, script: KanaScript, tab: KanaTab): void {
  // 笔顺弹窗
  const dialog = root.querySelector<HTMLDialogElement>('[data-stroke-dialog]');
  const dialogBody = root.querySelector<HTMLElement>('[data-stroke-body]');
  if (dialog && dialogBody) {
    root.querySelectorAll<HTMLButtonElement>('[data-stroke-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const all = [...getKanaItems('hiragana'), ...getKanaItems('katakana')];
        const item = all.find((it) => it.id === btn.dataset.strokeId);
        if (!item) return;
        dialogBody.innerHTML = `
          <div class="stroke-dialog-head">
            <span class="stroke-big-kana">${esc(item.kana)}</span>
            <div>
              <p class="stroke-romaji">${esc(item.romaji)} <span class="kana-group-tag kana-group-tag--${item.group}">${KANA_GROUP_META[item.group].label}</span></p>
              <p class="stroke-ex">例词：${exampleRuby(item.example)}<span class="stroke-ex-zh">${esc(item.example.zh)}</span></p>
            </div>
          </div>
          <div class="stroke-figures">
            ${item.stroke.codepoints
              .map(
                (cp, i) => `
                  <figure class="stroke-figure">
                    <div class="stroke-svg-box"><img src="${assetUrl(`strokes/${cp}.svg`)}" alt="${esc(item.kana)} 笔顺部件 ${i + 1}" /></div>
                    <figcaption>${item.stroke.codepoints.length > 1 ? `第 ${i + 1} 个假名` : '笔顺图'}</figcaption>
                  </figure>
                `,
              )
              .join('')}
          </div>
          <p class="stroke-note">${icons.spark} ${esc(item.stroke.note)}</p>
          <p class="stroke-source">笔顺图来自 <a href="https://kanjivg.tagaini.net/" target="_blank" rel="noopener noreferrer">KanjiVG</a>（CC BY-SA 3.0）；红色数字与线条标示起笔与运笔方向。</p>
        `;
        dialog.showModal();
      });
    });
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
    dialog.querySelector('[data-stroke-close]')?.addEventListener('click', () => dialog.close());
  }

  if (tab !== 'quiz') return;

  const stageEl = root.querySelector<HTMLElement>('[data-quiz-stage]');
  if (!stageEl) return;
  const stage: HTMLElement = stageEl;

  interface QuizState {
    mode: QuizMode | 'all';
    questions: KanaQuizItem[];
    index: number;
    chosen: number | null;
    correct: number;
    wrong: { q: KanaQuizItem; chosen: number }[];
    finished: boolean;
  }

  let state: QuizState = {
    mode: 'all',
    questions: [],
    index: 0,
    chosen: null,
    correct: 0,
    wrong: [],
    finished: false,
  };

  const modeLabel = (mode: QuizMode | 'all') => QUIZ_MODES.find((m) => m.id === mode)?.label ?? '';

  function start(mode: QuizMode | 'all') {
    const pool = mode === 'all' ? kanaData.quiz : kanaData.quiz.filter((q) => q.mode === mode);
    const questions = shuffle(pool).slice(0, Math.min(ROUND_SIZE, pool.length));
    state = { mode, questions, index: 0, chosen: null, correct: 0, wrong: [], finished: false };
    render();
  }

  function renderResult() {
    const total = state.questions.length;
    const rate = total ? Math.round((state.correct / total) * 100) : 0;
    const message =
      rate >= 90 ? '完美！这组假名已经非常稳了。' : rate >= 70 ? '不错！再针对错题巩固一下。' : '别急，回到假名表再读一遍，然后重试。';
    stage.innerHTML = `
      <div class="quiz-result">
        <div class="score-ring" style="--score:${rate}">
          <div><strong>${state.correct}</strong><span>/ ${total}</span></div>
        </div>
        <div class="quiz-result-copy">
          <span class="section-kicker">${esc(modeLabel(state.mode))} · 完成</span>
          <h3>${message}</h3>
          <p class="muted">正确率 ${rate}%。最佳成绩已记录在本机。</p>
          <div class="quiz-result-actions">
            <button type="button" class="btn btn-primary" data-quiz-restart>再来一组 ${icons.arrow}</button>
            <a class="btn btn-ghost" href="#/kana/${script}/seion">复习假名表</a>
          </div>
        </div>
      </div>
      ${
        state.wrong.length
          ? `<div class="quiz-review"><h4>错题回顾（${state.wrong.length}）</h4><ul>${state.wrong
              .map(
                ({ q, chosen }) => `
                  <li>
                    <p class="qr-prompt">${esc(q.prompt)}</p>
                    <p>你的选择：<span class="wrong-answer">${esc(q.options[chosen] ?? '—')}</span> · 正确答案：<span class="right-answer">${esc(q.options[q.answer])}</span></p>
                    <p class="qr-explain">${esc(q.explanation)}</p>
                  </li>
                `,
              )
              .join('')}</ul></div>`
          : ''
      }
    `;
    stage.querySelector('[data-quiz-restart]')?.addEventListener('click', () => start(state.mode));
  }

  function render() {
    root.querySelectorAll<HTMLButtonElement>('[data-quiz-mode]').forEach((btn) => {
      const active = btn.dataset.quizMode === state.mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    if (state.finished) {
      renderResult();
      return;
    }
    const q = state.questions[state.index];
    if (!q) {
      start(state.mode);
      return;
    }
    const answered = state.chosen !== null;
    const isCorrect = state.chosen === q.answer;
    const modeHint =
      q.mode === 'kana-to-romaji' ? '看假名选读音' : q.mode === 'romaji-to-kana' ? '看读音选假名' : '听音选假名';
    const playback = q.audio
      ? `<div class="quiz-audio"><button type="button" class="btn btn-primary audio-btn--quiz" data-audio="${esc(q.audio)}" aria-label="播放听音题音频"><span class="audio-btn-icons">${icons.play}${icons.pause}</span><span>播放音频（假名＋例词）</span></button></div>`
      : '';
    stage.innerHTML = `
      <div class="quiz-card">
        <div class="quiz-progress-row">
          <span class="quiz-counter">第 <strong>${state.index + 1}</strong> / ${state.questions.length} 题</span>
          <span class="quiz-mode-tag">${esc(modeHint)} · ${q.script === 'hiragana' ? '平假名' : '片假名'}</span>
          <div class="bar quiz-bar"><span style="width:${Math.round((state.index / state.questions.length) * 100)}%"></span></div>
        </div>
        <h3 class="quiz-prompt">${esc(q.prompt)}</h3>
        ${playback}
        <div class="quiz-options" role="group" aria-label="选项">
          ${q.options
            .map((opt, i) => {
              let cls = '';
              if (answered) {
                if (i === q.answer) cls = 'is-correct';
                else if (i === state.chosen) cls = 'is-wrong';
                else cls = 'is-dim';
              }
              const isKana = q.mode !== 'kana-to-romaji';
              return `<button type="button" class="quiz-option ${cls}" data-option="${i}" ${answered ? 'disabled' : ''}>
                <span class="option-index">${String.fromCharCode(65 + i)}</span>
                <span class="option-text ${isKana ? 'option-kana' : 'option-romaji'}">${esc(opt)}</span>
              </button>`;
            })
            .join('')}
        </div>
        ${
          answered
            ? `<div class="quiz-feedback ${isCorrect ? 'is-correct' : 'is-wrong'}">
                <p class="feedback-title">${isCorrect ? `${icons.check} 回答正确` : `正确答案：${esc(q.options[q.answer])}`}</p>
                <p class="feedback-explain">${esc(q.explanation)}</p>
                <button type="button" class="btn btn-primary" data-quiz-next>${state.index + 1 >= state.questions.length ? '查看成绩' : '下一题'} ${icons.arrow}</button>
              </div>`
            : ''
        }
      </div>
    `;
    stage.querySelectorAll<HTMLButtonElement>('[data-option]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.chosen !== null) return;
        const choice = Number(btn.dataset.option);
        state.chosen = choice;
        const q2 = state.questions[state.index];
        if (choice === q2.answer) state.correct += 1;
        else state.wrong.push({ q: q2, chosen: choice });
        render();
      });
    });
    stage.querySelector<HTMLButtonElement>('[data-quiz-next]')?.addEventListener('click', () => {
      if (state.index + 1 >= state.questions.length) {
        state.finished = true;
        recordKanaQuiz(state.correct, state.questions.length);
        const bestEl = root.querySelector<HTMLElement>('.quiz-best');
        const best = loadProgress().kanaQuiz;
        if (bestEl) bestEl.innerHTML = `最佳成绩 <strong>${best.best}</strong>/${best.lastTotal} <span class="muted">· 已测 ${best.rounds} 轮</span>`;
      } else {
        state.index += 1;
        state.chosen = null;
      }
      render();
    });
  }

  root.querySelectorAll<HTMLButtonElement>('[data-quiz-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = (btn.dataset.quizMode || 'all') as QuizMode | 'all';
      start(mode);
    });
  });
  start('all');
}
