import { levelData, LEVEL_META } from '../lib/data';
import { audioButton, audioButtonWithText, esc, icons } from '../lib/dom';
import { playAudio, stopAudio } from '../lib/audio';
import { loadDisplayPrefs, loadProgress, saveDisplayPrefs, toggleVocabMastered } from '../lib/storage';
import { boldFocus, clozeHtml, pct, posLabel } from '../lib/text';
import type { GrammarItem, LevelId, SentenceGroup, TextItem, TextSentence, VocabItem } from '../lib/types';
import type { LevelTab } from '../lib/router';
import { mountPractice, renderPracticeShell } from './practice';

const VOCAB_PAGE_SIZE = 20;

const TABS: { id: LevelTab; label: string; jp: string; unit: string; count: (lv: LevelId) => number }[] = [
  { id: 'vocab', label: '词汇', jp: '単語', unit: '条', count: (lv) => levelData[lv].vocab.length },
  { id: 'grammar', label: '语法', jp: '文法', unit: '点', count: (lv) => levelData[lv].grammar.length },
  { id: 'texts', label: '课文', jp: '読解', unit: '篇', count: (lv) => levelData[lv].texts.length },
  { id: 'practice', label: '练习', jp: '練習', unit: '题', count: (lv) => levelData[lv].exercises.length },
];

function levelHeader(level: LevelId, tab: LevelTab): string {
  const meta = LEVEL_META[level];
  const data = levelData[level];
  const mastered = loadProgress().vocabMastered[level].length;
  const percent = pct(mastered, data.vocab.length);
  const totalChars = data.texts.reduce((sum, t) => sum + t.charCount, 0);
  return `
    <header class="level-hero" style="--accent:${meta.accent}">
      <div class="level-hero-main">
        <span class="seal seal--lg">${esc(meta.kanji)}</span>
        <div>
          <span class="section-kicker">JLPT ${meta.label} · ${esc(meta.tagline)}</span>
          <h1>${meta.label} <span class="level-tagline">${esc(meta.tagline)}</span></h1>
          <p class="page-lead">${esc(meta.description)}</p>
          <div class="level-progress">
            <div class="bar"><span style="width:${percent}%"></span></div>
            <span class="muted">词汇掌握 ${mastered}/${data.vocab.length}（${percent}%）</span>
          </div>
        </div>
      </div>
      <dl class="level-facts">
        <div><dt>词汇</dt><dd>${data.vocab.length}</dd><small>条</small></div>
        <div><dt>语法</dt><dd>${data.grammar.length}</dd><small>点</small></div>
        <div><dt>课文</dt><dd>${data.texts.length}</dd><small>篇 · ${totalChars.toLocaleString('en-US')} 字</small></div>
        <div><dt>练习</dt><dd>${data.exercises.length}</dd><small>题</small></div>
      </dl>
    </header>
  `;
}

function levelNav(level: LevelId, tab: LevelTab, textId?: string): string {
  return `
    <nav class="tabs" aria-label="${level.toUpperCase()} 学习模块">
      ${TABS.map(
        (t) => `
          <a class="tab ${t.id === tab ? 'is-active' : ''}" href="#/level/${level}/${t.id}" ${t.id === tab ? 'aria-current="page"' : ''}>
            <span class="tab-label">${t.label} <small>${t.jp}</small></span>
            <span class="tab-hint">${t.count(level)} ${t.unit}</span>
          </a>`,
      ).join('')}
    </nav>
    ${textId ? `<p class="breadcrumb"><a href="#/level/${level}/texts">← 返回 ${level.toUpperCase()} 课文列表</a></p>` : ''}
  `;
}

/* ------------------------------ 词汇 ------------------------------ */
function renderVocabShell(level: LevelId): string {
  const items = levelData[level].vocab;
  const posList = [...new Set(items.flatMap((x) => x.pos))];
  const prefs = loadDisplayPrefs();
  return `
    <div class="vocab${prefs.romaji ? '' : ' is-romaji-hidden'}" data-vocab-root>
      <div class="toolbar">
        <label class="search-box">
          <span class="search-icon">${icons.search}</span>
          <input type="search" placeholder="搜索汉字、假名、罗马音或中文释义…" data-vocab-search autocomplete="off" />
        </label>
        <label class="select-box">
          <span>词性</span>
          <select data-vocab-pos>
            <option value="all">全部词性</option>
            ${posList.map((p) => `<option value="${esc(p)}">${esc(posLabel(p))}</option>`).join('')}
          </select>
        </label>
        <label class="check-box">
          <input type="checkbox" data-vocab-unmastered />
          <span>只看未掌握</span>
        </label>
        <button type="button" class="toggle-btn" data-vocab-romaji aria-pressed="${prefs.romaji}" title="${prefs.romaji ? '隐藏例句罗马音' : '显示例句罗马音'}">罗马音</button>
        <span class="toolbar-count" data-vocab-count></span>
      </div>
      <div data-vocab-results></div>
      <div class="pagination" data-vocab-pagination></div>
    </div>
  `;
}

function vocabCard(item: VocabItem, mastered: boolean): string {
  const hasExample = Boolean(item.example?.ja);
  return `
    <article class="vocab-card ${mastered ? 'is-mastered' : ''}">
      <div class="vocab-main">
        <div class="vocab-head">
          <h3 class="vocab-word">${esc(item.word)}</h3>
          <span class="vocab-reading">${esc(item.reading)}</span>
          <span class="vocab-romaji">/ ${esc(item.romaji)} /</span>
          <div class="vocab-pos">${item.pos.map((p) => `<span class="tag">${esc(posLabel(p))}</span>`).join('')}</div>
        </div>
        <p class="vocab-zh">${item.zh.map(esc).join('；')}</p>
        ${
          hasExample
            ? `<div class="vocab-example">
                <div class="example-text">
                  <p class="example-ja">${esc(item.example.ja)}</p>
                  <p class="example-romaji">${esc(item.example.romaji)}</p>
                  ${item.example.zh ? `<p class="example-zh">${esc(item.example.zh)}</p>` : ''}
                  ${item.example.en ? `<p class="example-en">${esc(item.example.en)}</p>` : ''}
                </div>
                ${audioButton(item.example.audio, '播放例句', 'audio-btn--example')}
              </div>`
            : ''
        }
      </div>
      <div class="vocab-side">
        ${audioButton(item.audio, `播放单词 ${item.word} 的读音`, 'audio-btn--lg')}
        <button type="button" class="mastered-btn ${mastered ? 'is-active' : ''}" data-mastered-id="${esc(item.id)}" aria-pressed="${mastered ? 'true' : 'false'}">
          ${mastered ? `${icons.check} 已掌握` : '标记掌握'}
        </button>
      </div>
    </article>
  `;
}

function mountVocab(root: HTMLElement, level: LevelId): void {
  const all = levelData[level].vocab;
  const resultsEl = root.querySelector<HTMLElement>('[data-vocab-results]');
  const paginationEl = root.querySelector<HTMLElement>('[data-vocab-pagination]');
  const countElEl = root.querySelector<HTMLElement>('[data-vocab-count]');
  const searchElEl = root.querySelector<HTMLInputElement>('[data-vocab-search]');
  const posElEl = root.querySelector<HTMLSelectElement>('[data-vocab-pos]');
  const unmasteredElEl = root.querySelector<HTMLInputElement>('[data-vocab-unmastered]');
  const vocabRoot = root.querySelector<HTMLElement>('[data-vocab-root]');
  const romajiBtn = root.querySelector<HTMLButtonElement>('[data-vocab-romaji]');
  if (!resultsEl || !paginationEl || !countElEl || !searchElEl || !posElEl || !unmasteredElEl) return;
  const results: HTMLElement = resultsEl;
  const pagination: HTMLElement = paginationEl;
  const countEl: HTMLElement = countElEl;
  const searchEl: HTMLInputElement = searchElEl;
  const posEl: HTMLSelectElement = posElEl;
  const unmasteredEl: HTMLInputElement = unmasteredElEl;

  let mastered = new Set(loadProgress().vocabMastered[level]);
  let query = '';
  let pos = 'all';
  let onlyUnmastered = false;
  let page = 1;

  const filtered = () => {
    const q = query.trim().toLowerCase();
    return all.filter((it) => {
      if (onlyUnmastered && mastered.has(it.id)) return false;
      if (pos !== 'all' && !it.pos.includes(pos)) return false;
      if (!q) return true;
      const hay = [it.word, it.reading, it.romaji, ...it.zh].join(' ').toLowerCase();
      return hay.includes(q);
    });
  };

  function updateHeaderProgress() {
    const pageEl = root.querySelector<HTMLElement>('.page') ?? root;
    const bar = pageEl.querySelector<HTMLElement>('.level-progress .bar span');
    const label = pageEl.querySelector<HTMLElement>('.level-progress .muted');
    const percent = pct(mastered.size, all.length);
    if (bar) bar.style.width = `${percent}%`;
    if (label) label.textContent = `词汇掌握 ${mastered.size}/${all.length}（${percent}%）`;
  }

  function renderResults() {
    const list = filtered();
    const totalPages = Math.max(1, Math.ceil(list.length / VOCAB_PAGE_SIZE));
    if (page > totalPages) page = totalPages;
    const start = (page - 1) * VOCAB_PAGE_SIZE;
    const slice = list.slice(start, start + VOCAB_PAGE_SIZE);
    countEl.textContent = `共 ${list.length} 条${list.length !== all.length ? ` / ${all.length}` : ''} · 已掌握 ${mastered.size}`;
    results.innerHTML = slice.length
      ? `<div class="vocab-list">${slice.map((it) => vocabCard(it, mastered.has(it.id))).join('')}</div>`
      : `<div class="empty-state">
          <p class="empty-jp">見つかりません</p>
          <h3>没有符合条件的词条</h3>
          <p>试试更换关键词、词性，或取消「只看未掌握」。</p>
        </div>`;
    if (list.length <= VOCAB_PAGE_SIZE) {
      pagination.innerHTML = '';
    } else {
      const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
      pagination.innerHTML = `
        <button type="button" class="page-btn" data-vnav="prev" ${page === 1 ? 'disabled' : ''} aria-label="上一页">‹</button>
        ${pages
          .map((p) => `<button type="button" class="page-btn ${p === page ? 'is-active' : ''}" data-vpage="${p}" ${p === page ? 'aria-current="page"' : ''}>${p}</button>`)
          .join('')}
        <button type="button" class="page-btn" data-vnav="next" ${page === totalPages ? 'disabled' : ''} aria-label="下一页">›</button>
        <span class="page-info">第 ${page} / ${totalPages} 页</span>`;
    }
    results.querySelectorAll<HTMLButtonElement>('[data-mastered-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.masteredId;
        if (!id) return;
        const now = toggleVocabMastered(level, id);
        if (now) mastered.add(id);
        else mastered.delete(id);
        updateHeaderProgress();
        renderResults();
      });
    });
    const goPage = (next: number) => {
      if (next >= 1 && next <= totalPages && next !== page) {
        page = next;
        renderResults();
        results.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    pagination.querySelectorAll<HTMLButtonElement>('[data-vpage]').forEach((btn) => {
      btn.addEventListener('click', () => goPage(Number(btn.dataset.vpage)));
    });
    pagination.querySelectorAll<HTMLButtonElement>('[data-vnav]').forEach((btn) => {
      btn.addEventListener('click', () => goPage(btn.dataset.vnav === 'prev' ? page - 1 : page + 1));
    });
  }

  searchEl.addEventListener('input', () => {
    query = searchEl.value;
    page = 1;
    renderResults();
  });
  posEl.addEventListener('change', () => {
    pos = posEl.value;
    page = 1;
    renderResults();
  });
  unmasteredEl.addEventListener('change', () => {
    onlyUnmastered = unmasteredEl.checked;
    page = 1;
    renderResults();
  });
  if (vocabRoot && romajiBtn) {
    romajiBtn.addEventListener('click', () => {
      const prefs = loadDisplayPrefs();
      prefs.romaji = !prefs.romaji;
      saveDisplayPrefs(prefs);
      vocabRoot.classList.toggle('is-romaji-hidden', !prefs.romaji);
      romajiBtn.setAttribute('aria-pressed', String(prefs.romaji));
      romajiBtn.title = prefs.romaji ? '隐藏例句罗马音' : '显示例句罗马音';
    });
  }
  renderResults();
}

/* ------------------------------ 语法 ------------------------------ */
function renderGrammarShell(level: LevelId): string {
  const prefs = loadDisplayPrefs();
  return `
    <div class="grammar${prefs.romaji ? '' : ' is-romaji-hidden'}" data-grammar-root>
      <div class="toolbar">
        <label class="search-box">
          <span class="search-icon">${icons.search}</span>
          <input type="search" placeholder="搜索语法句型、中文释义或说明…" data-grammar-search autocomplete="off" />
        </label>
        <button type="button" class="toggle-btn" data-grammar-romaji aria-pressed="${prefs.romaji}" title="${prefs.romaji ? '隐藏例句罗马音' : '显示例句罗马音'}">罗马音</button>
        <span class="toolbar-count" data-grammar-count></span>
      </div>
      <div data-grammar-results></div>
    </div>
  `;
}

function grammarCard(g: GrammarItem, index: number): string {
  return `
    <article class="grammar-card" id="grammar-${esc(g.id)}">
      <div class="grammar-head">
        <span class="grammar-no">${String(index + 1).padStart(2, '0')}</span>
        <div class="grammar-title">
          <h3>${esc(g.pattern)}</h3>
          <p class="grammar-meaning">${esc(g.meaning)}</p>
        </div>
        <span class="grammar-id">${esc(g.id)}</span>
      </div>
      <div class="grammar-meta">
        <div><span class="meta-label">接续</span><p>${esc(g.formation)}</p></div>
        <div><span class="meta-label">说明</span><p>${esc(g.note)}</p></div>
      </div>
      <ul class="grammar-examples">
        ${g.examples
          .map(
            (ex, i) => `
          <li>
            <span class="ex-no">例 ${i + 1}</span>
            <div class="ex-body">
              <p class="ex-ja">${boldFocus(ex.ja, g.focus)}</p>
              <p class="ex-romaji">${esc(ex.romaji)}</p>
              <p class="ex-zh">${esc(ex.zh)}</p>
            </div>
            ${audioButton(ex.audio, `播放例句 ${i + 1}`)}
          </li>`,
          )
          .join('')}
      </ul>
      <details class="cloze-box">
        <summary><span class="cloze-label">填空自测</span>${clozeHtml(g.cloze.sentence)}</summary>
        <p class="cloze-answer">答案：<strong>${esc(g.cloze.answer)}</strong> <span class="muted">· 接续：${esc(g.formation)}</span></p>
      </details>
    </article>
  `;
}

function mountGrammar(root: HTMLElement, level: LevelId): void {
  const all = levelData[level].grammar;
  const resultsEl = root.querySelector<HTMLElement>('[data-grammar-results]');
  const countElEl = root.querySelector<HTMLElement>('[data-grammar-count]');
  const searchElEl = root.querySelector<HTMLInputElement>('[data-grammar-search]');
  const grammarRoot = root.querySelector<HTMLElement>('[data-grammar-root]');
  const romajiBtn = root.querySelector<HTMLButtonElement>('[data-grammar-romaji]');
  if (!resultsEl || !countElEl || !searchElEl) return;
  const results: HTMLElement = resultsEl;
  const countEl: HTMLElement = countElEl;
  const searchEl: HTMLInputElement = searchElEl;

  function renderList() {
    const q = searchEl!.value.trim().toLowerCase();
    const list = all.filter((g) => {
      if (!q) return true;
      return [g.pattern, g.meaning, g.note, g.formation, ...g.examples.flatMap((e) => [e.ja, e.zh, e.romaji])]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
    countEl!.textContent = `共 ${list.length} 个语法点${list.length !== all.length ? ` / ${all.length}` : ''}`;
    if (!list.length) {
      results!.innerHTML = `<div class="empty-state"><p class="empty-jp">見つかりません</p><h3>没有匹配的语法点</h3><p>试试搜索「〜ば」「假定」或「原因」等关键词。</p></div>`;
      return;
    }
    results!.innerHTML = `
      <div class="grammar-index" aria-label="语法索引">
        ${list.map((g) => `<button type="button" class="chip" data-grammar-jump="${esc(g.id)}">${esc(g.pattern)}</button>`).join('')}
      </div>
      <div class="grammar-list">${list.map((g, i) => grammarCard(g, all.indexOf(g) >= 0 ? all.indexOf(g) : i)).join('')}</div>
    `;
    results!.querySelectorAll<HTMLButtonElement>('[data-grammar-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(`grammar-${btn.dataset.grammarJump}`);
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        target?.classList.remove('flash');
        // 触发重排以重启动画
        void target?.offsetWidth;
        target?.classList.add('flash');
      });
    });
  }
  searchEl.addEventListener('input', renderList);
  if (grammarRoot && romajiBtn) {
    romajiBtn.addEventListener('click', () => {
      const prefs = loadDisplayPrefs();
      prefs.romaji = !prefs.romaji;
      saveDisplayPrefs(prefs);
      grammarRoot.classList.toggle('is-romaji-hidden', !prefs.romaji);
      romajiBtn.setAttribute('aria-pressed', String(prefs.romaji));
      romajiBtn.title = prefs.romaji ? '隐藏例句罗马音' : '显示例句罗马音';
    });
  }
  renderList();
}

/* ------------------------------ 课文列表 ------------------------------ */
function textCard(item: TextItem, index: number, level: LevelId): string {
  return `
    <article class="text-card">
      <div class="text-card-top">
        <span class="text-no">${String(index + 1).padStart(2, '0')}</span>
        <span class="text-type text-type--${item.type === '会話' ? 'dialog' : 'essay'}">${esc(item.type)}</span>
        <span class="text-chars">${item.charCount} 字</span>
      </div>
      <h3 class="text-title">${esc(item.title)}</h3>
      <p class="text-title-zh">${esc(item.titleZh)}</p>
      <p class="text-summary">${esc(item.summaryZh)}</p>
      <div class="text-card-foot">
        <a class="btn btn-ghost btn-sm" href="#/level/${level}/texts/${item.id}">阅读全文 ${icons.arrow}</a>
        ${audioButtonWithText(item.audio, '听全文')}
      </div>
    </article>
  `;
}

function renderTextsList(level: LevelId): string {
  const items = levelData[level].texts;
  const dialogues = items.filter((t) => t.type === '会話').length;
  return `
    <div class="texts">
      <p class="texts-intro">共 ${items.length} 篇：${dialogues} 篇会话、${items.length - dialogues} 篇文章，每篇不少于 300 字，均配整篇朗读与按句播放音频、逐句中文翻译、逐句罗马音与逐词对齐标注、中文摘要。</p>
      <div class="text-grid">${items.map((t, i) => textCard(t, i, level)).join('')}</div>
    </div>
  `;
}

/* ------------------------------ 课文详情 ------------------------------ */
function sentenceChunksHtml(sentence: TextSentence): string {
  return sentence.chunks
    .map((chunk) => {
      const punctuationOnly = /^[^\p{L}\p{N}]+$/u.test(chunk.ja);
      if (punctuationOnly) return `<span class="jp-punct">${esc(chunk.ja)}</span>`;
      return `<ruby class="jp-word">${esc(chunk.ja)}<rt class="reader-romaji">${esc(chunk.romaji)}</rt></ruby>`;
    })
    .join('');
}

function sentenceHtml(sentence: TextSentence): string {
  return `
    <div class="reader-sentence" data-sentence-id="${esc(sentence.id)}" data-sentence-audio="${esc(sentence.audio)}">
      <button type="button" class="audio-btn audio-btn--sentence" data-sentence-play aria-label="播放本句" title="播放本句">
        <span class="audio-btn-icons">${icons.play}${icons.pause}</span>
      </button>
      <div class="sentence-main">
        <p class="sentence-ja">${sentenceChunksHtml(sentence)}</p>
        <p class="sentence-zh reader-zh">${esc(sentence.zh)}</p>
      </div>
    </div>`;
}

function dialogueHtml(groups: SentenceGroup[]): string {
  return groups
    .map((group) => {
      if (group.speaker) {
        return `
          <div class="dialogue-line">
            <span class="dialogue-avatar" aria-hidden="true">${esc(group.speaker.slice(0, 1))}</span>
            <div class="dialogue-bubble">
              <span class="dialogue-speaker">${esc(group.speaker)}</span>
              ${group.sentences.map(sentenceHtml).join('')}
            </div>
          </div>`;
      }
      return `
        <div class="dialogue-narration">
          ${group.sentences.map(sentenceHtml).join('')}
        </div>`;
    })
    .join('');
}

function essayHtml(groups: SentenceGroup[]): string {
  return groups
    .map(
      (group) => `
        <div class="essay-block">
          ${group.sentences.map(sentenceHtml).join('')}
        </div>`,
    )
    .join('');
}

function renderTextDetail(level: LevelId, textId: string): string {
  const items = levelData[level].texts;
  const idx = items.findIndex((t) => t.id === textId);
  if (idx < 0) {
    return `
      <div class="empty-state">
        <p class="empty-jp">見つかりません</p>
        <h3>没有找到这篇课文</h3>
        <p><a class="btn btn-primary" href="#/level/${level}/texts">返回课文列表 ${icons.arrow}</a></p>
      </div>`;
  }
  const item = items[idx];
  const prev = idx > 0 ? items[idx - 1] : null;
  const next = idx < items.length - 1 ? items[idx + 1] : null;
  const prefs = loadDisplayPrefs();
  return `
    <article class="reader${prefs.translation ? '' : ' is-translation-hidden'}${prefs.romaji ? '' : ' is-romaji-hidden'}" data-reader>
      <header class="reader-head">
        <div class="reader-meta">
          <span class="text-type text-type--${item.type === '会話' ? 'dialog' : 'essay'}">${esc(item.type)}</span>
          <span class="muted">${level.toUpperCase()} · 第 ${idx + 1} / ${items.length} 篇 · ${item.charCount} 字</span>
        </div>
        <h2 class="reader-title">${esc(item.title)}</h2>
        <p class="reader-title-zh">${esc(item.titleZh)}</p>
        <div class="reader-tools">
          <div class="reader-audio-group">
            ${audioButtonWithText(item.audio, '播放全文朗读', 'audio-btn--lg reader-full-audio')}
            <button type="button" class="audio-btn audio-btn--labeled audio-btn--lg reader-play-all" data-reader-play-sentences aria-pressed="false" aria-label="按句播放" title="从第一句开始连续播放">
              <span class="audio-btn-icons">${icons.play}${icons.pause}</span>
              <span data-reader-play-label>按句播放</span>
            </button>
          </div>
          <div class="reader-toggles" role="group" aria-label="显示或隐藏辅助文本">
            <button type="button" class="toggle-btn" data-reader-translation aria-pressed="${prefs.translation}" title="${prefs.translation ? '隐藏中文翻译' : '显示中文翻译'}">中文翻译</button>
            <button type="button" class="toggle-btn" data-reader-romaji aria-pressed="${prefs.romaji}" title="${prefs.romaji ? '隐藏罗马音' : '显示罗马音'}">罗马音</button>
          </div>
          <div class="reader-font" role="group" aria-label="调整正文字号">
            <button type="button" class="font-btn" data-reader-font="dec" aria-label="缩小字号">A−</button>
            <button type="button" class="font-btn" data-reader-font="reset" aria-label="重置字号">A</button>
            <button type="button" class="font-btn" data-reader-font="inc" aria-label="放大字号">A＋</button>
          </div>
        </div>
      </header>
      <details class="reader-summary" open>
        <summary>中文摘要</summary>
        <p>${esc(item.summaryZh)}</p>
      </details>
      <div class="reader-body ${item.type === '会話' ? 'reader-body--dialog' : 'reader-body--essay'}" data-reader-body>
        ${item.type === '会話' ? dialogueHtml(item.sentenceGroups) : essayHtml(item.sentenceGroups)}
      </div>
      <footer class="reader-foot">
        ${
          prev
            ? `<a class="reader-nav reader-nav--prev" href="#/level/${level}/texts/${prev.id}"><span>← 上一篇</span><strong>${esc(prev.title)}</strong></a>`
            : `<span></span>`
        }
        ${
          next
            ? `<a class="reader-nav reader-nav--next" href="#/level/${level}/texts/${next.id}"><span>下一篇 →</span><strong>${esc(next.title)}</strong></a>`
            : `<span></span>`
        }
      </footer>
    </article>
  `;
}

function mountReader(root: HTMLElement): void {
  const reader = root.querySelector<HTMLElement>('[data-reader]');
  const body = root.querySelector<HTMLElement>('[data-reader-body]');
  if (!reader || !body) return;
  const prefs = loadDisplayPrefs();
  const syncToggles = () => {
    reader.classList.toggle('is-translation-hidden', !prefs.translation);
    reader.classList.toggle('is-romaji-hidden', !prefs.romaji);
    const translationBtn = reader.querySelector<HTMLButtonElement>('[data-reader-translation]');
    const romajiBtn = reader.querySelector<HTMLButtonElement>('[data-reader-romaji]');
    if (translationBtn) {
      translationBtn.setAttribute('aria-pressed', String(prefs.translation));
      translationBtn.title = prefs.translation ? '隐藏中文翻译' : '显示中文翻译';
    }
    if (romajiBtn) {
      romajiBtn.setAttribute('aria-pressed', String(prefs.romaji));
      romajiBtn.title = prefs.romaji ? '隐藏罗马音' : '显示罗马音';
    }
  };
  reader.querySelector<HTMLButtonElement>('[data-reader-translation]')?.addEventListener('click', () => {
    prefs.translation = !prefs.translation;
    saveDisplayPrefs(prefs);
    syncToggles();
  });
  reader.querySelector<HTMLButtonElement>('[data-reader-romaji]')?.addEventListener('click', () => {
    prefs.romaji = !prefs.romaji;
    saveDisplayPrefs(prefs);
    syncToggles();
  });
  syncToggles();

  const sentenceEls = Array.from(body.querySelectorAll<HTMLElement>('[data-sentence-id]'));
  const playAllBtn = reader.querySelector<HTMLButtonElement>('[data-reader-play-sentences]');
  const playAllLabel = reader.querySelector<HTMLElement>('[data-reader-play-label]');
  const fullAudioBtn = reader.querySelector<HTMLButtonElement>('.reader-full-audio');
  let queueActive = false;
  let activeSentence: HTMLElement | null = null;

  const setActiveSentence = (el: HTMLElement | null) => {
    if (activeSentence === el) return;
    activeSentence?.classList.remove('is-active');
    activeSentence = el;
    activeSentence?.classList.add('is-active');
  };
  const syncPlayAll = () => {
    if (!playAllBtn) return;
    playAllBtn.classList.toggle('is-queueing', queueActive);
    playAllBtn.setAttribute('aria-pressed', String(queueActive));
    const label = queueActive ? '停止按句播放' : '按句播放';
    playAllBtn.setAttribute('aria-label', label);
    playAllBtn.title = queueActive ? '停止按句播放' : '从第一句开始连续播放';
    if (playAllLabel) playAllLabel.textContent = label;
  };
  const stopQueue = (clearHighlight = true) => {
    const changed = queueActive || (clearHighlight && activeSentence !== null);
    queueActive = false;
    if (clearHighlight) setActiveSentence(null);
    if (changed) syncPlayAll();
  };
  const revealSentence = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < 90 || rect.bottom > window.innerHeight - 60) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };
  const playSentenceAt = (index: number, fromQueue: boolean) => {
    const el = sentenceEls[index];
    if (!el) {
      stopQueue(true);
      return;
    }
    const btn = el.querySelector<HTMLButtonElement>('[data-sentence-play]');
    const src = el.dataset.sentenceAudio || '';
    setActiveSentence(el);
    if (fromQueue) revealSentence(el);
    playAudio(src, btn, {
      onEnded: () => {
        if (fromQueue && queueActive) {
          if (index + 1 < sentenceEls.length) playSentenceAt(index + 1, true);
          else stopQueue(true);
        } else if (activeSentence === el) {
          setActiveSentence(null);
        }
      },
      onError: () => {
        if (fromQueue) stopQueue(true);
        else if (activeSentence === el) setActiveSentence(null);
      },
      onStop: () => {
        if (fromQueue && queueActive) stopQueue(true);
        else if (!fromQueue && activeSentence === el) setActiveSentence(null);
      },
    });
  };
  sentenceEls.forEach((el, index) => {
    const btn = el.querySelector<HTMLButtonElement>('[data-sentence-play]');
    btn?.addEventListener('click', () => {
      if (queueActive) {
        queueActive = false;
        syncPlayAll();
      }
      playSentenceAt(index, false);
    });
  });
  playAllBtn?.addEventListener('click', () => {
    if (queueActive) {
      stopAudio();
      stopQueue(true);
      return;
    }
    if (sentenceEls.length === 0) return;
    queueActive = true;
    syncPlayAll();
    playSentenceAt(0, true);
  });
  fullAudioBtn?.addEventListener('click', () => {
    if (queueActive) stopQueue(true);
  });

  const sizes = [1.05, 1.15, 1.28, 1.42, 1.58];
  let sizeIdx = 0;
  const apply = () => {
    body.style.fontSize = `${sizes[sizeIdx]}rem`;
  };
  root.querySelectorAll<HTMLButtonElement>('[data-reader-font]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.readerFont;
      if (action === 'inc') sizeIdx = Math.min(sizes.length - 1, sizeIdx + 1);
      else if (action === 'dec') sizeIdx = Math.max(0, sizeIdx - 1);
      else sizeIdx = 0;
      apply();
    });
  });
  apply();
}

/* ------------------------------ 入口 ------------------------------ */
export function renderLevel(level: LevelId, tab: LevelTab, textId?: string): string {
  let body = '';
  if (tab === 'vocab') body = renderVocabShell(level);
  else if (tab === 'grammar') body = renderGrammarShell(level);
  else if (tab === 'texts') body = textId ? renderTextDetail(level, textId) : renderTextsList(level);
  else body = renderPracticeShell(level);

  return `
    <section class="page page--level" style="--accent:${LEVEL_META[level].accent}">
      ${levelHeader(level, tab)}
      ${levelNav(level, tab, textId)}
      <div class="tab-body">${body}</div>
    </section>
  `;
}

export function mountLevel(root: HTMLElement, level: LevelId, tab: LevelTab, textId?: string): void {
  if (tab === 'vocab') mountVocab(root, level);
  else if (tab === 'grammar') mountGrammar(root, level);
  else if (tab === 'texts') {
    if (textId) mountReader(root);
  } else mountPractice(root, level);
}
