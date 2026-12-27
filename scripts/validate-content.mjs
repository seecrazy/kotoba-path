#!/usr/bin/env node
/**
 * 内容验收脚本：统计五十音与 N5–N1 各类内容数量，校验 JSON Schema、文本字数与 mp3 音频。
 * 任意硬指标不达标或音频缺失/为空时 exit 1。
 *
 * 用法:
 *   node scripts/validate-content.mjs                  # 全量验收（默认）
 *   node scripts/validate-content.mjs --module kana    # 只验收五十音
 *   node scripts/validate-content.mjs --module n5      # 验收五十音 + N5
 *   node scripts/validate-content.mjs --skip-audio     # 仅内容检查（生成音频前调试用）
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const PUBLIC = path.join(ROOT, 'public');
const LEVELS = ['n5', 'n4', 'n3', 'n2', 'n1'];
const args = process.argv.slice(2);
const argValue = (name, fallback = null) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const requested = (argValue('--module', 'all') || 'all').toLowerCase();
const skipAudio = args.includes('--skip-audio');
const manifest = readJSON(path.join(DATA, 'seeds', 'manifest.json'));
const targets = manifest.targets;

const failures = [];
const rows = [];
const audioRefs = new Map(); // absolute path -> referenced by label
function fail(message) {
  failures.push(message);
}
function readJSON(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}
function exists(file) {
  return fs.existsSync(file);
}
function status(ok) {
  return ok ? '✅ 达标' : '❌ 未达标';
}
function addRow(module, category, planned, actual, ok, note = '') {
  rows.push({ module, category, planned, actual, ok, note });
  if (!ok) fail(`${module} / ${category}：计划 ${planned}，实际 ${actual}${note ? `（${note}）` : ''}`);
}
function referenceAudio(relPath, label) {
  if (typeof relPath !== 'string' || !relPath.startsWith('/audio/')) {
    fail(`音频路径非法：${label} → ${relPath}`);
    return;
  }
  if (!audioRefs.has(relPath)) audioRefs.set(relPath, label);
}
function isPureRomaji(value) {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value === value.trim() &&
    !/\s{2,}/.test(value) &&
    /[A-Za-z]/.test(value) &&
    !/[\u3040-\u30ff\u4e00-\u9fff0-9０-９]/.test(value)
  );
}
function isChineseText(value) {
  return typeof value === 'string' && value.trim().length > 0 && /[\u4e00-\u9fff]/.test(value);
}

const ajv = new Ajv2020({ allErrors: true, strict: false });
const schemaFiles = {
  kana: 'kana.schema.json',
  vocab: 'vocab.schema.json',
  grammar: 'grammar.schema.json',
  text: 'text.schema.json',
  exercise: 'exercise.schema.json',
};
const validators = Object.fromEntries(
  Object.entries(schemaFiles).map(([key, file]) => [key, ajv.compile(readJSON(path.join(DATA, 'schema', file)))]),
);
function schemaCheck(key, data, label) {
  const ok = validators[key](data);
  if (!ok) {
    for (const err of validators[key].errors || []) {
      fail(`Schema ${label} ${err.instancePath || '/'}：${err.message}`);
    }
  }
  return ok;
}

/* ------------------------------ 五十音 ------------------------------ */
const includeKana = requested === 'all' || requested === 'kana' || LEVELS.includes(requested);
if (includeKana) {
  const file = path.join(DATA, 'kana.json');
  if (!exists(file)) {
    fail('缺少 data/kana.json，请先运行 node scripts/generate-content.mjs --module kana');
    addRow('五十音', '数据集', targets.kana.items, 0, false);
  } else {
    const kana = readJSON(file);
    schemaCheck('kana', kana, 'data/kana.json');
    let exampleTotal = 0;
    let exampleRomajiOk = 0;
    let exampleChunkTotal = 0;
    for (const script of kana.scripts || []) {
      const counts = { seion: 0, dakuon: 0, handakuon: 0, yoon: 0 };
      for (const item of script.items || []) {
        counts[item.group] = (counts[item.group] || 0) + 1;
        referenceAudio(item.audio, `kana ${script.id}/${item.id}`);
        for (const cp of item.stroke?.codepoints || []) {
          const strokeFile = path.join(PUBLIC, 'strokes', `${cp}.svg`);
          if (!exists(strokeFile) || fs.statSync(strokeFile).size < 200) {
            fail(`缺少笔顺 SVG：public/strokes/${cp}.svg（${item.kana}）`);
          }
        }
        exampleTotal += 1;
        const ex = item.example || {};
        const chunks = Array.isArray(ex.chunks) ? ex.chunks : [];
        exampleChunkTotal += chunks.length;
        const exampleOk =
          chunks.length > 0 &&
          chunks.every(
            (c) =>
              c &&
              typeof c.kana === 'string' &&
              c.kana.length > 0 &&
              typeof c.romaji === 'string' &&
              /^[a-z']+$/.test(c.romaji),
          ) &&
          chunks.map((c) => c.kana).join('') === ex.word &&
          chunks.map((c) => c.romaji).join('') === ex.romaji &&
          typeof ex.romaji === 'string' &&
          /^[a-z']+$/.test(ex.romaji);
        if (exampleOk) exampleRomajiOk += 1;
        else fail(`五十音例词罗马音标注非法：${script.id}/${item.id}（${ex.word || '?'}）`);
      }
      const label = script.id === 'hiragana' ? '平假名' : '片假名';
      const total = (script.items || []).length;
      addRow('五十音', `${label}·清音`, targets.kana.seionPerScript, counts.seion, counts.seion >= targets.kana.seionPerScript);
      addRow('五十音', `${label}·浊音`, targets.kana.dakuonPerScript, counts.dakuon, counts.dakuon >= targets.kana.dakuonPerScript);
      addRow('五十音', `${label}·半浊音`, targets.kana.handakuonPerScript, counts.handakuon, counts.handakuon >= targets.kana.handakuonPerScript);
      addRow('五十音', `${label}·拗音`, targets.kana.yoonPerScript, counts.yoon, counts.yoon >= targets.kana.yoonPerScript);
      addRow('五十音', `${label}合计`, targets.kana.perScript, total, total >= targets.kana.perScript);
    }
    addRow(
      '五十音',
      '例词罗马音标注',
      targets.kana.items,
      exampleRomajiOk,
      exampleTotal >= targets.kana.items && exampleRomajiOk === exampleTotal,
      `共 ${exampleChunkTotal} 个读音块`,
    );
    const quiz = kana.quiz || [];
    const modeCounts = { 'kana-to-romaji': 0, 'romaji-to-kana': 0, listening: 0 };
    for (const q of quiz) {
      modeCounts[q.mode] = (modeCounts[q.mode] || 0) + 1;
      if (q.audio) referenceAudio(q.audio, `kana quiz ${q.id}`);
      if (!Array.isArray(q.options) || q.options.length !== 4 || q.answer < 0 || q.answer > 3) {
        fail(`五十音测验题目非法：${q.id}`);
      }
    }
    addRow('五十音', '专项测验', targets.kana.quiz, quiz.length, quiz.length >= targets.kana.quiz);
    for (const [mode, minimum] of Object.entries(manifest.textConstraints.quizPerMode)) {
      addRow('五十音', `测验·${mode}`, minimum, modeCounts[mode] || 0, (modeCounts[mode] || 0) >= minimum);
    }
  }
}

/* ------------------------------ JLPT 级别 ------------------------------ */
const levelsToCheck = requested === 'all' ? LEVELS : LEVELS.includes(requested) ? [requested] : [];
for (const lv of levelsToCheck) {
  const lvTarget = targets.levels[lv];
  const title = lv.toUpperCase();
  const dir = path.join(DATA, lv);
  let romajiExpected = 0;
  let romajiValid = 0;
  let textParagraphs = 0;
  let textZhValid = 0;
  let textSentences = 0;
  let textSentenceZhValid = 0;
  let textSentenceAlignValid = 0;
  let textChunkCount = 0;

  // 词汇
  const vocabFile = path.join(dir, 'vocab.json');
  if (!exists(vocabFile)) {
    fail(`缺少 data/${lv}/vocab.json`);
    addRow(title, '词汇', lvTarget.vocab, 0, false);
  } else {
    const data = readJSON(vocabFile);
    schemaCheck('vocab', data, `data/${lv}/vocab.json`);
    const count = data.items?.length || 0;
    addRow(title, '词汇', lvTarget.vocab, count, count >= lvTarget.vocab);
    const ids = new Set();
    for (const item of data.items || []) {
      if (ids.has(item.id)) fail(`${title} 词汇 ID 重复：${item.id}`);
      ids.add(item.id);
      if (!item.kana && !item.word && !item.reading) fail(`${title} 词汇字段缺失：${item.id}`);
      referenceAudio(item.audio, `${title} 词汇 ${item.id} 单词`);
      referenceAudio(item.example?.audio, `${title} 词汇 ${item.id} 例句`);
      romajiExpected += 1;
      if (isPureRomaji(item.example?.romaji)) romajiValid += 1;
      else fail(`${title} 词汇 ${item.id} 例句罗马音缺失或非法：${JSON.stringify(item.example?.romaji)}`);
    }
  }

  // 语法
  const grammarFile = path.join(dir, 'grammar.json');
  if (!exists(grammarFile)) {
    fail(`缺少 data/${lv}/grammar.json`);
    addRow(title, '语法', lvTarget.grammar, 0, false);
  } else {
    const data = readJSON(grammarFile);
    schemaCheck('grammar', data, `data/${lv}/grammar.json`);
    const count = data.items?.length || 0;
    addRow(title, '语法', lvTarget.grammar, count, count >= lvTarget.grammar);
    for (const item of data.items || []) {
      if ((item.examples || []).length < manifest.textConstraints.minGrammarExamples) {
        fail(`${title} 语法 ${item.id} 例句不足 2 个`);
      }
      if (!item.cloze?.sentence?.includes('____')) fail(`${title} 语法 ${item.id} 缺少 cloze`);
      for (const [i, ex] of (item.examples || []).entries()) {
        referenceAudio(ex.audio, `${title} 语法 ${item.id} 例句 ${i + 1}`);
        romajiExpected += 1;
        if (isPureRomaji(ex.romaji)) romajiValid += 1;
        else fail(`${title} 语法 ${item.id} 例句 ${i + 1} 罗马音缺失或非法：${JSON.stringify(ex.romaji)}`);
      }
    }
  }

  // 课文
  const textsFile = path.join(dir, 'texts.json');
  if (!exists(textsFile)) {
    fail(`缺少 data/${lv}/texts.json`);
    addRow(title, '课文', lvTarget.texts, 0, false);
  } else {
    const data = readJSON(textsFile);
    schemaCheck('text', data, `data/${lv}/texts.json`);
    const count = data.items?.length || 0;
    addRow(title, '课文', lvTarget.texts, count, count >= lvTarget.texts);
    for (const item of data.items || []) {
      const actual = (item.body || []).join('').replace(/\s+/g, '').length;
      if (actual < manifest.textConstraints.minCharsNonWhitespace) {
        fail(`${title} 课文 ${item.id} 仅 ${actual} 字，低于 300 字`);
      }
      if (actual !== item.charCount) {
        fail(`${title} 课文 ${item.id} charCount=${item.charCount} 与实际 ${actual} 不一致`);
      }
      referenceAudio(item.audio, `${title} 课文 ${item.id}`);
      const paragraphCount = (item.body || []).length;
      textParagraphs += paragraphCount;
      if (!Array.isArray(item.bodyZh) || item.bodyZh.length !== paragraphCount) {
        fail(`${title} 课文 ${item.id} 译文段数与正文不一致（${item.bodyZh?.length ?? 0}/${paragraphCount}）`);
      } else {
        for (const [i, zh] of item.bodyZh.entries()) {
          if (isChineseText(zh)) textZhValid += 1;
          else fail(`${title} 课文 ${item.id} 第 ${i + 1} 段缺少中文译文`);
        }
      }
      romajiExpected += paragraphCount;
      if (!Array.isArray(item.bodyRomaji) || item.bodyRomaji.length !== paragraphCount) {
        fail(`${title} 课文 ${item.id} 罗马音段数与正文不一致（${item.bodyRomaji?.length ?? 0}/${paragraphCount}）`);
      } else {
        for (const [i, romaji] of item.bodyRomaji.entries()) {
          if (isPureRomaji(romaji)) romajiValid += 1;
          else fail(`${title} 课文 ${item.id} 第 ${i + 1} 段罗马音缺失或非法：${JSON.stringify(romaji)}`);
        }
      }
      const groups = item.sentenceGroups;
      if (!Array.isArray(groups) || groups.length !== paragraphCount) {
        fail(`${title} 课文 ${item.id} 分句组数与正文段数不一致（${groups?.length ?? 0}/${paragraphCount}）`);
      } else {
        for (const [gi, group] of groups.entries()) {
          const para = item.body[gi] || '';
          const dm = para.match(/^([^：:」]{1,10})[：:](.+)$/);
          const expectedSpeaker = dm ? dm[1].trim() : '';
          if (expectedSpeaker && group.speaker !== expectedSpeaker) {
            fail(`${title} 课文 ${item.id} 第 ${gi + 1} 段说话人不一致（${group.speaker ?? '缺失'}/${expectedSpeaker}）`);
          } else if (!expectedSpeaker && group.speaker) {
            fail(`${title} 课文 ${item.id} 第 ${gi + 1} 段旁白不应带说话人（${group.speaker}）`);
          }
          let content = (dm ? dm[2] : para).trim();
          if ((content.startsWith('「') && content.endsWith('」')) || (content.startsWith('『') && content.endsWith('』'))) {
            content = content.slice(1, -1).trim();
          }
          const sentences = group.sentences || [];
          if (sentences.length === 0) {
            fail(`${title} 课文 ${item.id} 第 ${gi + 1} 段缺少分句`);
            continue;
          }
          const joinedJa = sentences.map((s) => s.ja).join('').replace(/\s+/g, '');
          if (joinedJa !== content.replace(/\s+/g, '')) {
            fail(`${title} 课文 ${item.id} 第 ${gi + 1} 段分句无法拼回原文`);
          }
          for (const s of sentences) {
            textSentences += 1;
            referenceAudio(s.audio, `${title} 课文 ${item.id} 分句 ${s.id}`);
            if (isChineseText(s.zh)) textSentenceZhValid += 1;
            else fail(`${title} 课文 ${item.id} 分句 ${s.id} 缺少中文译文`);
            romajiExpected += 1;
            if (isPureRomaji(s.romaji)) romajiValid += 1;
            else fail(`${title} 课文 ${item.id} 分句 ${s.id} 罗马音缺失或非法：${JSON.stringify(s.romaji)}`);
            const chunks = s.chunks || [];
            let alignOk = chunks.length > 0 && chunks.map((c) => c.ja).join('').replace(/\s+/g, '') === s.ja.replace(/\s+/g, '');
            if (!alignOk) {
              fail(`${title} 课文 ${item.id} 分句 ${s.id} 逐词对齐无法拼回原句`);
            }
            for (const [ci, chunk] of chunks.entries()) {
              textChunkCount += 1;
              if (!chunk.ja || typeof chunk.ja !== 'string') {
                alignOk = false;
                fail(`${title} 课文 ${item.id} 分句 ${s.id} 词块 ${ci + 1} 缺少日文`);
                continue;
              }
              if (typeof chunk.romaji !== 'string') {
                alignOk = false;
                fail(`${title} 课文 ${item.id} 分句 ${s.id} 词块 ${ci + 1} 缺少罗马音`);
                continue;
              }
              const punctuationOnly = /^[^\p{L}\p{N}]+$/u.test(chunk.ja);
              if (!punctuationOnly && !isPureRomaji(chunk.romaji)) {
                alignOk = false;
                fail(`${title} 课文 ${item.id} 分句 ${s.id} 词块「${chunk.ja}」罗马音非法：${JSON.stringify(chunk.romaji)}`);
              }
            }
            if (alignOk) textSentenceAlignValid += 1;
          }
        }
      }
    }
    addRow(
      title,
      '课文译文·逐段',
      textParagraphs,
      textZhValid,
      textParagraphs > 0 && textZhValid === textParagraphs,
      textParagraphs > 0 ? `共 ${textParagraphs} 段` : '',
    );
    addRow(
      title,
      '课文分句·逐句译文',
      textSentences,
      textSentenceZhValid,
      textSentences > 0 && textSentenceZhValid === textSentences,
      textSentences > 0 ? `共 ${textSentences} 句` : '',
    );
    addRow(
      title,
      '课文分句·逐词对齐',
      textSentences,
      textSentenceAlignValid,
      textSentences > 0 && textSentenceAlignValid === textSentences,
      textSentences > 0 ? `共 ${textChunkCount} 个词块` : '',
    );
    addRow(
      title,
      '罗马音·例句与课文',
      romajiExpected,
      romajiValid,
      romajiExpected > 0 && romajiValid === romajiExpected,
      '词汇例句 / 语法例句 / 课文逐段与逐句',
    );
  }

  // 练习
  const exFile = path.join(dir, 'exercises.json');
  if (!exists(exFile)) {
    fail(`缺少 data/${lv}/exercises.json`);
    addRow(title, '练习', lvTarget.exercises, 0, false);
  } else {
    const data = readJSON(exFile);
    schemaCheck('exercise', data, `data/${lv}/exercises.json`);
    const count = data.items?.length || 0;
    addRow(title, '练习', lvTarget.exercises, count, count >= lvTarget.exercises);
    const typeCounts = { choice: 0, fill: 0, order: 0 };
    for (const item of data.items || []) {
      typeCounts[item.type] = (typeCounts[item.type] || 0) + 1;
      if (item.type === 'order') {
        if (!Array.isArray(item.answer) || item.answer.length !== item.options.length) {
          fail(`${title} 排序题 ${item.id} 答案结构非法`);
        } else if (new Set(item.answer).size !== item.answer.length || item.answer.some((x) => x < 0 || x >= item.options.length)) {
          fail(`${title} 排序题 ${item.id} 答案索引越界或重复`);
        }
      } else if (!Number.isInteger(item.answer) || item.answer < 0 || item.answer >= item.options.length) {
        fail(`${title} 选择题 ${item.id} 答案索引越界`);
      }
    }
    if (typeCounts.choice < 1 || typeCounts.fill < 1 || typeCounts.order < 1) {
      fail(`${title} 练习题型不完整：${JSON.stringify(typeCounts)}`);
    }
    addRow(title, '练习·选择/填空/排序', '各 ≥ 1', `${typeCounts.choice}/${typeCounts.fill}/${typeCounts.order}`, typeCounts.choice > 0 && typeCounts.fill > 0 && typeCounts.order > 0);
  }
}

/* ------------------------------ 音频文件 ------------------------------ */
let nonEmptyAudio = 0;
let totalBytes = 0;
const missingAudio = [];
if (!skipAudio) {
  for (const [relPath, label] of audioRefs.entries()) {
    const file = path.join(PUBLIC, relPath.replace(/^\//, ''));
    if (!exists(file)) {
      missingAudio.push(`${relPath}（${label}）`);
      continue;
    }
    const size = fs.statSync(file).size;
    if (size < 200) {
      missingAudio.push(`${relPath}（${label}，文件过小 ${size}B）`);
      continue;
    }
    nonEmptyAudio += 1;
    totalBytes += size;
  }
  for (const m of missingAudio.slice(0, 20)) fail(`音频缺失或为空：${m}`);
  if (missingAudio.length > 20) fail(`另有 ${missingAudio.length - 20} 个音频缺失或为空`);
  rows.push({
    module: '音频',
    category: '非空 mp3 文件',
    planned: audioRefs.size,
    actual: nonEmptyAudio,
    ok: missingAudio.length === 0,
    note: `${(totalBytes / 1024 / 1024).toFixed(1)} MB`,
  });
  if (missingAudio.length > 0) fail(`音频总数：应有 ${audioRefs.size}，合格 ${nonEmptyAudio}，缺失/为空 ${missingAudio.length}`);
}

/* ------------------------------ 输出报告 ------------------------------ */
console.log('\n言之道 Kotoba Path · 内容验收报告');
console.log('─'.repeat(86));
console.log(`${'模块'.padEnd(10)}${'类别'.padEnd(26)}${'计划'.padEnd(8)}${'完成'.padEnd(10)}${'状态'.padEnd(8)}备注`);
console.log('─'.repeat(86));
for (const r of rows) {
  console.log(
    `${String(r.module).padEnd(10)}${String(r.category).padEnd(26)}${String(r.planned).padEnd(8)}${String(r.actual).padEnd(10)}${(r.ok ? '✅' : '❌').padEnd(8)}${r.note || ''}`,
  );
}
console.log('─'.repeat(86));
if (failures.length > 0) {
  console.error(`\n验收未通过，共 ${failures.length} 项问题：`);
  for (const f of failures) console.error(`  ❌ ${f}`);
  console.error('\n请运行 npm run content 与 npm run audio 补齐后重试。');
  process.exit(1);
}
console.log(`\n✅ 验收通过：${rows.filter((r) => r.ok).length} 项指标全部达标；音频引用 ${audioRefs.size} 个均存在且非空。`);
if (requested !== 'all') {
  console.log(`ℹ️  当前为增量验收（--module ${requested}）；最终交付请运行不带参数的 npm run validate。`);
}
process.exit(0);
