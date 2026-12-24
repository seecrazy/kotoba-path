import { levelData } from '../lib/data';
import { esc, icons } from '../lib/dom';
import { loadProgress, recordPractice } from '../lib/storage';
import { clozeHtml } from '../lib/text';
import type { ExerciseItem, LevelId } from '../lib/types';

type Filter = 'all' | 'choice' | 'fill' | 'order';

interface Attempt {
  item: ExerciseItem;
  correct: boolean;
  given: number | number[] | null;
}

interface PState {
  filter: Filter;
  mode: 'intro' | 'run' | 'result';
  showOverview: boolean;
  items: ExerciseItem[];
  index: number;
  selectedChoice: number | null;
  selectedOrder: number[];
  submitted: boolean;
  attempts: Attempt[];
}

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: '全部题型' },
  { id: 'choice', label: '选择' },
  { id: 'fill', label: '填空' },
  { id: 'order', label: '排序' },
];

const TYPE_LABEL: Record<ExerciseItem['type'], string> = {
  choice: '选择',
  fill: '填空',
  order: '排序',
};

function shuffle<T>(input: T[]): T[] {
  const arr = [...input];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function answerText(item: ExerciseItem): string {
  if (item.type === 'order') {
    return (item.answer as number[]).map((i) => item.options[i]).join('');
  }
  return item.options[item.answer as number];
}

function formatGiven(item: ExerciseItem, given: number | number[] | null): string {
  if (given === null) return '未作答';
  if (item.type === 'order') {
    const seq = given as number[];
    if (!seq.length) return '未作答';
    return seq.map((i) => item.options[i]).join('');
  }
  return item.options[given as number] ?? '未作答';
}

function sameOrder(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function promptHtml(item: ExerciseItem): string {
  return item.type === 'fill' ? clozeHtml(item.prompt.replace(/^选择最合适的选项填入横线：/, '')) : esc(item.prompt);
}

function optionLetter(i: number): string {
  return String.fromCharCode(65 + i);
}

export function renderPracticeShell(level: LevelId): string {
  const items = levelData[level].exercises;
  const counts = {
    choice: items.filter((x) => x.type === 'choice').length,
    fill: items.filter((x) => x.type === 'fill').length,
    order: items.filter((x) => x.type === 'order').length,
  };
  return `
    <div class="practice" data-practice-root>
      <div class="practice-head">
        <div class="practice-types">
          ${FILTERS.map(
            (f) => `<span class="type-chip type-chip--${f.id}">${esc(f.label)} · ${f.id === 'all' ? items.length : counts[f.id]}</span>`,
          ).join('')}
        </div>
        <p class="muted">选择、填空与排序混合训练；提交后立即判分并显示解析。</p>
      </div>
      <div data-practice-stage></div>
    </div>
  `;
}

export function mountPractice(root: HTMLElement, level: LevelId): void {
  const allItems = levelData[level].exercises;
  const stageEl = root.querySelector<HTMLElement>('[data-practice-stage]');
  if (!stageEl) return;
  const stage: HTMLElement = stageEl;

  let state: PState = {
    filter: 'all',
    mode: 'intro',
    showOverview: false,
    items: allItems,
    index: 0,
    selectedChoice: null,
    selectedOrder: [],
    submitted: false,
    attempts: [],
  };

  function startRun(filter: Filter) {
    const pool = filter === 'all' ? allItems : allItems.filter((x) => x.type === filter);
    state = {
      filter,
      mode: 'run',
      showOverview: false,
      items: shuffle(pool),
      index: 0,
      selectedChoice: null,
      selectedOrder: [],
      submitted: false,
      attempts: [],
    };
    render();
    stage?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderIntro() {
    const record = loadProgress().practice[level];
    const countFor = (f: Filter) => (f === 'all' ? allItems.length : allItems.filter((x) => x.type === f).length);
    const filtered = state.filter === 'all' ? allItems : allItems.filter((x) => x.type === state.filter);
    stage!.innerHTML = `
      <div class="practice-intro">
        <div class="practice-intro-main">
          <span class="section-kicker">Practice</span>
          <h3>${level.toUpperCase()} 综合练习</h3>
          <p>共 ${allItems.length} 题，覆盖读音、词义、语法接续与句子语序。每次开始会打乱题目顺序，答完自动记录最佳成绩。</p>
          <div class="practice-start-row">
            <div class="segmented" role="group" aria-label="选择题型范围">
              ${FILTERS.map(
                (f) => `<button type="button" class="seg-btn ${state.filter === f.id ? 'is-active' : ''}" data-p-filter="${f.id}">${esc(f.label)} <small>${countFor(f.id)}</small></button>`,
              ).join('')}
            </div>
            <button type="button" class="btn btn-primary" data-p-start>开始练习（${filtered.length} 题） ${icons.arrow}</button>
          </div>
          ${
            record
              ? `<p class="practice-record">${icons.check} 历史最佳 <strong>${record.best}/${record.total}</strong> · 已练 ${record.attempts} 次 · 最近更新 ${new Date(record.updatedAt).toLocaleDateString('zh-CN')}</p>`
              : `<p class="practice-record muted">还没有练习记录，完成一轮后会自动保存在本机。</p>`
          }
        </div>
        <div class="practice-intro-side">
          <button type="button" class="btn btn-ghost" data-p-overview>${state.showOverview ? '收起答案速览' : '查看答案速览'}</button>
          <p class="muted">答案速览包含当前范围 ${filtered.length} 题的正确答案与解析，适合先复习再练习。</p>
        </div>
      </div>
      ${
        state.showOverview
          ? `
        <div class="answer-sheet">
          <h4>${level.toUpperCase()} 练习答案与解析（${filtered.length} 题）</h4>
          <ol>
            ${filtered
              .map(
                (item) => `
              <li class="answer-item">
                <div class="answer-item-head">
                  <span class="type-chip type-chip--${item.type}">${TYPE_LABEL[item.type]}</span>
                  <p class="answer-prompt">${item.type === 'fill' ? clozeHtml(item.prompt.replace(/^选择最合适的选项填入横线：/, '')) : esc(item.prompt)}</p>
                </div>
                ${
                  item.type === 'order'
                    ? `<p class="answer-options order-options">${item.options.map((o, i) => `<span>${optionLetter(i)}. ${esc(o)}</span>`).join('')}</p>`
                    : `<p class="answer-options">${item.options.map((o, i) => `<span class="${i === item.answer ? 'is-answer' : ''}">${optionLetter(i)}. ${esc(o)}</span>`).join('')}</p>`
                }
                <p class="answer-line">答案：<strong>${esc(answerText(item))}</strong></p>
                <p class="answer-explain">解析：${esc(item.explanation)}</p>
              </li>`,
              )
              .join('')}
          </ol>
        </div>`
          : ''
      }
    `;
    stage!.querySelectorAll<HTMLButtonElement>('[data-p-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filter = (btn.dataset.pFilter || 'all') as Filter;
        renderIntro();
      });
    });
    stage!.querySelector<HTMLButtonElement>('[data-p-start]')?.addEventListener('click', () => startRun(state.filter));
    stage!.querySelector<HTMLButtonElement>('[data-p-overview]')?.addEventListener('click', () => {
      state.showOverview = !state.showOverview;
      renderIntro();
    });
  }

  function renderRun() {
    const item = state.items[state.index];
    const isOrder = item.type === 'order';
    const given = isOrder ? state.selectedOrder : state.selectedChoice;
    const canSubmit = isOrder ? state.selectedOrder.length === item.options.length : state.selectedChoice !== null;
    const attempt = state.submitted ? state.attempts[state.attempts.length - 1] : null;

    let interaction = '';
    if (isOrder) {
      const build = state.selectedOrder
        .map(
          (optIdx, pos) => `
          <button type="button" class="order-token order-token--built" data-p-remove="${pos}" ${state.submitted ? 'disabled' : ''} aria-label="移除第 ${pos + 1} 个片段">
            <span class="order-pos">${pos + 1}</span><span>${esc(item.options[optIdx])}</span>${state.submitted ? '' : `<span class="order-x">×</span>`}
          </button>`,
        )
        .join('');
      const pool = item.options
        .map((opt, i) => ({ opt, i }))
        .filter(({ i }) => !state.selectedOrder.includes(i))
        .map(
          ({ opt, i }) => `
          <button type="button" class="order-token order-token--pool" data-p-pick="${i}" ${state.submitted ? 'disabled' : ''}>${esc(opt)}</button>`,
        )
        .join('');
      interaction = `
        <div class="order-area">
          <div class="order-build ${state.submitted ? 'is-locked' : ''}" aria-label="已排列的句子">
            ${build || `<span class="order-placeholder">按正确语序依次点击下方片段，组成完整的日语句子</span>`}
          </div>
          <div class="order-pool" aria-label="可选片段">${pool}</div>
          ${
            state.submitted
              ? ''
              : `<div class="order-actions">
                  <button type="button" class="btn btn-ghost btn-sm" data-p-reset ${state.selectedOrder.length === 0 ? 'disabled' : ''}>重新排列</button>
                  <span class="muted">已选 ${state.selectedOrder.length} / ${item.options.length} 段</span>
                </div>`
          }
        </div>`;
    } else {
      interaction = `
        <div class="quiz-options practice-options" role="group" aria-label="选项">
          ${item.options
            .map((opt, i) => {
              let cls = '';
              if (state.submitted && attempt) {
                if (i === (item.answer as number)) cls = 'is-correct';
                else if (i === state.selectedChoice) cls = 'is-wrong';
                else cls = 'is-dim';
              } else if (!state.submitted && state.selectedChoice === i) {
                cls = 'is-selected';
              }
              return `<button type="button" class="quiz-option ${cls}" data-p-choice="${i}" ${state.submitted ? 'disabled' : ''}>
                <span class="option-index">${optionLetter(i)}</span>
                <span class="option-text">${esc(opt)}</span>
              </button>`;
            })
            .join('')}
        </div>`;
    }

    stage!.innerHTML = `
      <div class="quiz-card practice-card">
        <div class="quiz-progress-row">
          <span class="quiz-counter">第 <strong>${state.index + 1}</strong> / ${state.items.length} 题</span>
          <span class="quiz-mode-tag">${TYPE_LABEL[item.type]} · ${item.skill === 'vocabulary' ? '词汇' : '语法'}</span>
          <button type="button" class="link-btn" data-p-quit>退出练习</button>
          <div class="bar quiz-bar"><span style="width:${Math.round((state.index / state.items.length) * 100)}%"></span></div>
        </div>
        <div class="practice-question">
          <span class="type-chip type-chip--${item.type}">${TYPE_LABEL[item.type]}</span>
          <h3 class="practice-prompt">${isOrder ? esc(item.prompt) : promptHtml(item)}</h3>
        </div>
        ${interaction}
        ${
          state.submitted && attempt
            ? `<div class="quiz-feedback ${attempt.correct ? 'is-correct' : 'is-wrong'}">
                <p class="feedback-title">${attempt.correct ? `${icons.check} 回答正确` : `回答有误 · 正确答案：${esc(answerText(item))}`}</p>
                ${!attempt.correct && isOrder ? `<p class="feedback-given">你的排列：${esc(formatGiven(item, given))}</p>` : ''}
                <p class="feedback-explain">${esc(item.explanation)}</p>
                <button type="button" class="btn btn-primary" data-p-next>${state.index + 1 >= state.items.length ? '查看成绩' : '下一题'} ${icons.arrow}</button>
              </div>`
            : `<div class="practice-submit-row">
                ${isOrder ? '' : `<span class="muted">${state.selectedChoice === null ? '请选择一个选项' : '已选择，确认后提交'}</span>`}
                <button type="button" class="btn btn-primary" data-p-submit ${canSubmit ? '' : 'disabled'}>提交答案</button>
              </div>`
        }
      </div>
    `;

    stage!.querySelectorAll<HTMLButtonElement>('[data-p-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.submitted) return;
        state.selectedChoice = Number(btn.dataset.pChoice);
        renderRun();
      });
    });
    stage!.querySelectorAll<HTMLButtonElement>('[data-p-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.submitted) return;
        state.selectedOrder.push(Number(btn.dataset.pPick));
        renderRun();
      });
    });
    stage!.querySelectorAll<HTMLButtonElement>('[data-p-remove]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.submitted) return;
        state.selectedOrder.splice(Number(btn.dataset.pRemove), 1);
        renderRun();
      });
    });
    stage!.querySelector<HTMLButtonElement>('[data-p-reset]')?.addEventListener('click', () => {
      state.selectedOrder = [];
      renderRun();
    });
    stage!.querySelector<HTMLButtonElement>('[data-p-quit]')?.addEventListener('click', () => {
      state.mode = 'intro';
      render();
    });
    stage!.querySelector<HTMLButtonElement>('[data-p-submit]')?.addEventListener('click', () => {
      if (state.submitted) return;
      let correct: boolean;
      let givenAns: number | number[];
      if (isOrder) {
        correct = sameOrder(state.selectedOrder, item.answer as number[]);
        givenAns = [...state.selectedOrder];
      } else {
        if (state.selectedChoice === null) return;
        correct = state.selectedChoice === (item.answer as number);
        givenAns = state.selectedChoice;
      }
      state.attempts.push({ item, correct, given: givenAns });
      state.submitted = true;
      renderRun();
    });
    stage!.querySelector<HTMLButtonElement>('[data-p-next]')?.addEventListener('click', () => {
      if (state.index + 1 >= state.items.length) {
        const correct = state.attempts.filter((a) => a.correct).length;
        recordPractice(level, correct, state.items.length);
        state.mode = 'result';
        render();
        stage?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      state.index += 1;
      state.selectedChoice = null;
      state.selectedOrder = [];
      state.submitted = false;
      renderRun();
      stage?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  function renderResult() {
    const total = state.items.length;
    const correct = state.attempts.filter((a) => a.correct).length;
    const rate = total ? Math.round((correct / total) * 100) : 0;
    const record = loadProgress().practice[level];
    const wrong = state.attempts.filter((a) => !a.correct);
    const message =
      rate >= 90 ? '非常出色，这个级别的内容已经基本掌握。' : rate >= 70 ? '基础扎实，把错题弄懂就能再上一个台阶。' : '别灰心，先回到词汇与语法页复习，再练一轮。';
    stage!.innerHTML = `
      <div class="quiz-result practice-result">
        <div class="score-ring" style="--score:${rate}">
          <div><strong>${correct}</strong><span>/ ${total}</span></div>
        </div>
        <div class="quiz-result-copy">
          <span class="section-kicker">${level.toUpperCase()} 练习完成 · ${FILTERS.find((f) => f.id === state.filter)?.label}</span>
          <h3>${message}</h3>
          <p class="muted">正确率 ${rate}%${record ? ` · 历史最佳 ${record.best}/${record.total}` : ''}。</p>
          <div class="quiz-result-actions">
            <button type="button" class="btn btn-primary" data-p-restart>再练一组 ${icons.arrow}</button>
            <button type="button" class="btn btn-ghost" data-p-back>返回练习首页</button>
          </div>
        </div>
      </div>
      ${
        wrong.length
          ? `<div class="quiz-review"><h4>错题回顾（${wrong.length}）</h4><ul>${wrong
              .map(
                (a) => `
              <li>
                <p class="qr-prompt"><span class="type-chip type-chip--${a.item.type}">${TYPE_LABEL[a.item.type]}</span> ${a.item.type === 'order' ? esc(a.item.prompt) : promptHtml(a.item)}</p>
                <p>你的答案：<span class="wrong-answer">${esc(formatGiven(a.item, a.given))}</span> · 正确答案：<span class="right-answer">${esc(answerText(a.item))}</span></p>
                <p class="qr-explain">${esc(a.item.explanation)}</p>
              </li>`,
              )
              .join('')}</ul></div>`
          : `<div class="quiz-review quiz-review--perfect"><p>${icons.spark} 全部答对，没有错题。</p></div>`
      }
    `;
    stage!.querySelector<HTMLButtonElement>('[data-p-restart]')?.addEventListener('click', () => startRun(state.filter));
    stage!.querySelector<HTMLButtonElement>('[data-p-back]')?.addEventListener('click', () => {
      state.mode = 'intro';
      state.showOverview = false;
      render();
    });
  }

  function render() {
    if (state.mode === 'intro') renderIntro();
    else if (state.mode === 'run') renderRun();
    else renderResult();
  }

  render();
}
