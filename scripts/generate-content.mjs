#!/usr/bin/env node
/**
 * 言之道 Kotoba Path 内容生成器
 * 读取 data/seeds/manifest.json 与各模块种子 → 分批生成 → JSON Schema 校验 → 写入 data/
 *
 * 用法:
 *   node scripts/generate-content.mjs                 # 全部模块
 *   node scripts/generate-content.mjs --module kana   # 只生成五十音
 *   node scripts/generate-content.mjs --module n5     # 只生成 N5
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import TinySegmenter from 'tiny-segmenter';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const SCHEMA_DIR = path.join(DATA, 'schema');
const SEED_DIR = path.join(DATA, 'seeds');
const LEVELS = ['n5', 'n4', 'n3', 'n2', 'n1'];

const args = process.argv.slice(2);
function argValue(name, fallback = null) {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
}
const requested = (argValue('--module', 'all') || 'all').toLowerCase();
if (requested !== 'all' && requested !== 'kana' && !LEVELS.includes(requested)) {
  console.error(`未知模块: ${requested}（可选 kana / n5..n1 / all）`);
  process.exit(1);
}

const manifest = readJSON(path.join(SEED_DIR, 'manifest.json'));

function readJSON(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}
function writeJSON(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n', 'utf8');
}
function pad(n, width) {
  return String(n).padStart(width, '0');
}
function makeValidators() {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const schema = (name) => readJSON(path.join(SCHEMA_DIR, name));
  const validate = {};
  for (const [key, file] of Object.entries({
    kana: 'kana.schema.json',
    vocab: 'vocab.schema.json',
    grammar: 'grammar.schema.json',
    text: 'text.schema.json',
    exercise: 'exercise.schema.json',
  })) {
    validate[key] = ajv.compile(schema(file));
  }
  return validate;
}
const validators = makeValidators();

function assertValid(key, data, label) {
  const ok = validators[key](data);
  if (!ok) {
    console.error(`\n[Schema 校验失败] ${label} (${key})`);
    for (const err of validators[key].errors || []) {
      console.error(`  - ${err.instancePath || '/'}: ${err.message}`);
    }
    process.exit(1);
  }
}

/* ------------------------------------------------------------------ */
/* 工具: 假名 → 罗马音（Hepburn 简版，用于词汇词条）                    */
/* ------------------------------------------------------------------ */
const DIGRAPHS = {
  きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo', しゃ: 'sha', しゅ: 'shu', しょ: 'sho',
  ちゃ: 'cha', ちゅ: 'chu', ちょ: 'cho', にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo',
  ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo', みゃ: 'mya', みゅ: 'myu', みょ: 'myo',
  りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo', ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo',
  じゃ: 'ja', じゅ: 'ju', じょ: 'jo', びゃ: 'bya', びゅ: 'byu', びょ: 'byo',
  ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo', ぢゃ: 'ja', ぢゅ: 'ju', ぢょ: 'jo',
  ふぁ: 'fa', ふぃ: 'fi', ふぇ: 'fe', ふぉ: 'fo', てぃ: 'ti', でぃ: 'di',
  うぃ: 'wi', うぇ: 'we', うぉ: 'wo', しぇ: 'she', じぇ: 'je', ちぇ: 'che',
};
const SINGLES = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o',
  か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so',
  た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no',
  は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo',
  や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro',
  わ: 'wa', ゐ: 'i', ゑ: 'e', を: 'o', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go',
  ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do',
  ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
  ゔ: 'vu', ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o',
  ゃ: 'ya', ゅ: 'yu', ょ: 'yo', ゎ: 'wa',
};
function katakanaToHiragana(str) {
  return Array.from(str, (ch) => {
    const code = ch.codePointAt(0);
    return code >= 0x30a1 && code <= 0x30f6 ? String.fromCodePoint(code - 0x60) : ch;
  }).join('');
}
function toRomaji(reading) {
  const s = katakanaToHiragana(reading.normalize('NFKC'));
  let out = '';
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === 'っ') {
      const next = s.slice(i + 1, i + 3);
      let nextRomaji = DIGRAPHS[next] || SINGLES[next[0]] || '';
      if (nextRomaji.startsWith('ch')) nextRomaji = 'tch';
      out += nextRomaji[0] || '';
      i += 1;
      continue;
    }
    const pair = s.slice(i, i + 2);
    if (DIGRAPHS[pair]) {
      out += DIGRAPHS[pair];
      i += 2;
      continue;
    }
    if (SINGLES[ch]) {
      if (ch === 'ん') {
        const next = s[i + 1] || '';
        out += /[あいうえおやゆよ]/.test(next) ? "n'" : 'n';
      } else {
        out += SINGLES[ch];
      }
      i += 1;
      continue;
    }
    if (ch === 'ー') {
      const last = out.match(/[aeiou]$/);
      out += last ? last[0] : '';
      i += 1;
      continue;
    }
    i += 1;
  }
  return (out || 'n').toLowerCase().replace(/[^a-z']/g, '') || 'n';
}

/**
 * 五十音例词假名切分，为每个读音块标注罗马音：
 * - 拗音与外来语合字（きょ、ファ、ティ 等）按 DIGRAPHS 合并为一块；
 * - 促音「っ」并入后一个读音块（がっこう → が / っこ / う = ga / kko / u），
 *   若位于词尾（ギュッ）则并入前一块；
 * - 长音符「ー」单列一块，罗马音沿用前一块的末元音（コート → ko / o / to）。
 * 返回 [{ kana, romaji }]，所有 kana 拼接后严格等于原词。
 */
function splitKanaChunks(word) {
  const chars = Array.from(word.normalize('NFKC'));
  const units = [];
  let i = 0;
  while (i < chars.length) {
    const ch = chars[i];
    if (ch === 'ー') {
      units.push(ch);
      i += 1;
      continue;
    }
    if (ch === 'っ' || ch === 'ッ') {
      if (i + 1 < chars.length) {
        const pair = katakanaToHiragana(chars[i + 1] + (chars[i + 2] || ''));
        const len = DIGRAPHS[pair] ? 2 : 1;
        units.push(chars.slice(i, i + 1 + len).join(''));
        i += 1 + len;
      } else {
        if (units.length === 0) throw new Error(`促音不能作为例词开头：${word}`);
        units[units.length - 1] += ch;
        i += 1;
      }
      continue;
    }
    const pair = katakanaToHiragana(ch + (chars[i + 1] || ''));
    const len = DIGRAPHS[pair] ? 2 : 1;
    units.push(chars.slice(i, i + len).join(''));
    i += len;
  }
  let prevVowel = '';
  return units.map((kana, idx) => {
    let romaji;
    if (kana === 'ー') {
      if (!prevVowel) throw new Error(`长音符 ー 前缺少可延长的元音：${word}`);
      romaji = prevVowel;
    } else if (katakanaToHiragana(kana) === 'ん') {
      const nextUnit = units[idx + 1] || '';
      const nextFirst = nextUnit ? katakanaToHiragana(Array.from(nextUnit)[0]) : '';
      romaji = /[あいうえおやゆよ]/.test(nextFirst) ? "n'" : 'n';
    } else {
      romaji = toRomaji(kana);
    }
    const vowel = romaji.match(/[aeiou](?=[^aeiou]*$)/);
    if (vowel) prevVowel = vowel[0];
    return { kana, romaji };
  });
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rng) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function sampleDistinct(pool, count, rng) {
  return shuffle(pool, rng).slice(0, count);
}
function nonWhitespaceLength(text) {
  return text.replace(/\s+/g, '').length;
}

/* ------------------------------------------------------------------ */
/* 五十音                                                              */
/* ------------------------------------------------------------------ */
function kanaStrokeNote(unit, script, kana) {
  const smallMap = { ゃ: 'ゃ', ゅ: 'ゅ', ょ: 'ょ', ャ: 'ャ', ュ: 'ュ', ョ: 'ョ' };
  if (unit.group === 'yoon') {
    const chars = Array.from(kana);
    return `由「${chars[0]}」与较小的「${chars[1]}」组成；小假名写在右下方，约占一格的三分之二，注意与「${chars[0]}${script === 'hiragana' ? ({ ゃ: 'や', ゅ: 'ゆ', ょ: 'よ' })[chars[1]] : ({ ャ: 'ヤ', ュ: 'ユ', ョ: 'ヨ' })[chars[1]]}」区分。`;
  }
  if (unit.group === 'dakuon') {
    return `按笔顺图逐笔书写「${kana}」；右上角的浊点「゛」最后添加，注意与清音区分。`;
  }
  if (unit.group === 'handakuon') {
    return `按笔顺图逐笔书写「${kana}」；右上角的半浊点「゜」最后添加，注意与浊音区分。`;
  }
  if (kana === 'を' || kana === 'ヲ') {
    return `按笔顺图逐笔书写「${kana}」；现代日语中主要用作助词，读音与「お／オ」相同。`;
  }
  if (kana === 'ん' || kana === 'ン') {
    return `按笔顺图逐笔书写「${kana}」；这是唯一的拨音，不能单独位于词首，发音时长约一拍。`;
  }
  return `按笔顺图逐笔书写「${kana}」，注意起笔位置、弧度与收笔方向，并在四线格中保持大小均衡。`;
}

function buildKana() {
  const seed = readJSON(path.join(SEED_DIR, 'kana.json'));
  const batchSize = manifest.batchSizes.kana;
  const scripts = [
    { id: 'hiragana', name: '平假名', field: 'hiragana', exampleField: 'hiraExample', prefix: 'h' },
    { id: 'katakana', name: '片假名', field: 'katakana', exampleField: 'kataExample', prefix: 'k' },
  ];
  const outScripts = scripts.map((sc) => ({ id: sc.id, name: sc.name, items: [] }));
  const totalBatches = Math.ceil(seed.units.length / batchSize);
  console.log(`[kana] 种子 ${seed.units.length} 组，共 ${totalBatches} 批（每批 ${batchSize} 组）`);

  for (let b = 0; b < totalBatches; b++) {
    const chunk = seed.units.slice(b * batchSize, (b + 1) * batchSize);
    for (const unit of chunk) {
      for (let si = 0; si < scripts.length; si++) {
        const sc = scripts[si];
        const kana = unit[sc.field];
        const ex = unit[sc.exampleField];
        const index = outScripts[si].items.length + 1;
        const id = `${sc.prefix}-${pad(index, 3)}`;
        const codepoints = Array.from(kana, (ch) => ch.codePointAt(0).toString(16).padStart(5, '0'));
        const exampleChunks = splitKanaChunks(ex.word);
        const exampleRomaji = exampleChunks.map((c) => c.romaji).join('');
        outScripts[si].items.push({
          id,
          script: sc.id,
          group: unit.group,
          row: unit.row,
          kana,
          romaji: unit.romaji,
          example: { word: ex.word, reading: ex.reading, romaji: exampleRomaji, zh: ex.zh, chunks: exampleChunks },
          audio: `/audio/kana/${id}.mp3`,
          stroke: { codepoints, note: kanaStrokeNote(unit, sc.id, kana) },
        });
      }
    }
    console.log(`  [kana] 批次 ${b + 1}/${totalBatches} 完成（累计 ${Math.min((b + 1) * batchSize, seed.units.length)} 组）`);
  }

  // 测验题：三类题型共 102 题
  const rng = mulberry32(20260518);
  const allByScript = Object.fromEntries(outScripts.map((s) => [s.id, s.items]));
  const modes = manifest.textConstraints.quizPerMode;
  const quiz = [];
  let qNo = 0;
  for (const [mode, count] of Object.entries(modes)) {
    const half = Math.ceil(count / 2);
    const quotas = [
      ['hiragana', half],
      ['katakana', count - half],
    ];
    for (const [scriptId, quota] of quotas) {
      const items = allByScript[scriptId];
      const picked = shuffle(items, rng).slice(0, quota);
      for (const target of picked) {
        let prompt, options, answer, explanation, audio;
        if (mode === 'kana-to-romaji') {
          prompt = `假名「${target.kana}」的罗马音是？`;
          const distractors = sampleDistinct(
            items.filter((x) => x.romaji !== target.romaji).map((x) => x.romaji),
            3,
            rng,
          );
          options = shuffle([target.romaji, ...distractors], rng);
          answer = options.indexOf(target.romaji);
          explanation = `「${target.kana}」读作 ${target.romaji}。例词：${target.example.word}（${target.example.zh}）。`;
        } else if (mode === 'romaji-to-kana') {
          prompt = `罗马音「${target.romaji}」对应哪个${scriptId === 'hiragana' ? '平假名' : '片假名'}？`;
          // 排除同音假名（如 じ/ぢ、ず/づ、お/を），避免出现两个都正确的选项
          const distractors = sampleDistinct(
            items.filter((x) => x.kana !== target.kana && x.romaji !== target.romaji).map((x) => x.kana),
            3,
            rng,
          );
          options = shuffle([target.kana, ...distractors], rng);
          answer = options.indexOf(target.kana);
          explanation = `${target.romaji} 对应「${target.kana}」。例词：${target.example.word}（${target.example.zh}）。`;
        } else {
          prompt = '听音频，选出你听到的假名（音频依次朗读“假名＋例词”）。';
          audio = target.audio;
          const distractors = sampleDistinct(
            items.filter((x) => x.kana !== target.kana).map((x) => x.kana),
            3,
            rng,
          );
          options = shuffle([target.kana, ...distractors], rng);
          answer = options.indexOf(target.kana);
          explanation = `音频开头读的是「${target.kana}」（${target.romaji}），例词是「${target.example.word}」。`;
        }
        qNo += 1;
        quiz.push({
          id: `kq-${pad(qNo, 3)}`,
          mode,
          script: scriptId,
          prompt,
          ...(audio ? { audio } : {}),
          options,
          answer,
          explanation,
        });
      }
    }
  }

  const data = { version: 1, scripts: outScripts, quiz };
  assertValid('kana', data, 'data/kana.json');
  writeJSON(path.join(DATA, 'kana.json'), data);
  console.log(`[kana] 写入 data/kana.json：${outScripts.map((s) => `${s.name} ${s.items.length}`).join(' / ')}，测验 ${quiz.length} 题`);
}

/* ------------------------------------------------------------------ */
/* N5–N1                                                               */
/* ------------------------------------------------------------------ */
function buildVocab(lv) {
  const seed = readJSON(path.join(SEED_DIR, 'vocab', `${lv}.json`));
  const batchSize = manifest.batchSizes.vocab;
  const items = [];
  const batches = Math.ceil(seed.items.length / batchSize);
  console.log(`[${lv}] 词汇种子 ${seed.items.length} 条，分 ${batches} 批`);
  for (let b = 0; b < batches; b++) {
    for (const raw of seed.items.slice(b * batchSize, (b + 1) * batchSize)) {
      const id = `${lv}-${pad(items.length + 1, 3)}`;
      const example = { ja: raw.example.ja, romaji: raw.example.romaji };
      if (raw.example.zh) example.zh = raw.example.zh;
      if (raw.example.en) example.en = raw.example.en;
      example.audio = `/audio/${lv}/vocab/${id}-example.mp3`;
      items.push({
        id,
        word: raw.word,
        reading: raw.reading,
        romaji: toRomaji(raw.reading),
        pos: raw.pos,
        zh: raw.zh,
        example,
        audio: `/audio/${lv}/vocab/${id}-word.mp3`,
      });
    }
    console.log(`  [${lv}] vocab 批次 ${b + 1}/${batches} 完成`);
  }
  const data = { level: lv.toUpperCase(), items };
  assertValid('vocab', data, `data/${lv}/vocab.json`);
  return data;
}

function buildGrammar(lv) {
  const seed = readJSON(path.join(SEED_DIR, 'grammar', `${lv}.json`));
  const batchSize = manifest.batchSizes.grammar;
  const items = [];
  const batches = Math.ceil(seed.items.length / batchSize);
  console.log(`[${lv}] 语法种子 ${seed.items.length} 条，分 ${batches} 批`);
  for (let b = 0; b < batches; b++) {
    for (const raw of seed.items.slice(b * batchSize, (b + 1) * batchSize)) {
      const id = raw.id;
      if (!raw.examples || raw.examples.length !== 2) {
        throw new Error(`${id} 需要恰好 2 个例句`);
      }
      items.push({
        id,
        pattern: raw.pattern,
        formation: raw.formation,
        meaning: raw.meaning,
        note: raw.note,
        focus: raw.focus,
        examples: raw.examples.map(([ja, zh, romaji], i) => ({
          ja,
          zh,
          romaji,
          audio: `/audio/${lv}/grammar/${id}-ex${i + 1}.mp3`,
        })),
        cloze: { sentence: raw.blank.s, answer: raw.blank.a },
      });
    }
    console.log(`  [${lv}] grammar 批次 ${b + 1}/${batches} 完成`);
  }
  const data = { level: lv.toUpperCase(), items };
  assertValid('grammar', data, `data/${lv}/grammar.json`);
  return data;
}

function buildTexts(lv) {
  const seed = readJSON(path.join(SEED_DIR, 'texts', `${lv}.json`));
  const batchSize = manifest.batchSizes.texts;
  const minChars = manifest.textConstraints.minCharsNonWhitespace;
  const items = [];
  const batches = Math.ceil(seed.items.length / batchSize);
  console.log(`[${lv}] 课文种子 ${seed.items.length} 篇，分 ${batches} 批`);
  for (let b = 0; b < batches; b++) {
    for (const raw of seed.items.slice(b * batchSize, (b + 1) * batchSize)) {
      const id = raw.id || `${lv}-t${pad(items.length + 1, 2)}`;
      const body = raw.paragraphs.map((p) => p.trim()).filter(Boolean);
      const bodyZh = (raw.paragraphsZh || []).map((p) => p.trim());
      const bodyRomaji = (raw.paragraphsRomaji || []).map((p) => p.trim());
      if (body.length !== raw.paragraphs.length) {
        throw new Error(`${id}《${raw.title}》存在空段落，无法对齐译文与罗马音`);
      }
      if (bodyZh.length !== body.length || bodyRomaji.length !== body.length) {
        throw new Error(`${id}《${raw.title}》译文/罗马音段数与正文不一致（${bodyZh.length}/${bodyRomaji.length}/${body.length}）`);
      }
      const charCount = nonWhitespaceLength(body.join(''));
      if (charCount < minChars) {
        throw new Error(`${id}《${raw.title}》仅 ${charCount} 字，未达到 ${minChars} 字下限`);
      }
      if (!Array.isArray(raw.paragraphSentences) || raw.paragraphSentences.length !== body.length) {
        throw new Error(`${id}《${raw.title}》分句种子与正文段数不一致（${raw.paragraphSentences?.length ?? 0}/${body.length}）`);
      }
      let sentenceSeq = 0;
      const sentenceGroups = raw.paragraphSentences.map((group, gi) => {
        if (!group || !Array.isArray(group.sentences) || group.sentences.length === 0) {
          throw new Error(`${id}《${raw.title}》第 ${gi + 1} 段缺少分句数据`);
        }
        const sentences = group.sentences.map((s) => {
          if (!s || !s.ja || !s.zh || !s.romaji || !Array.isArray(s.chunks) || s.chunks.length === 0) {
            throw new Error(`${id}《${raw.title}》第 ${gi + 1} 段分句字段不完整`);
          }
          sentenceSeq += 1;
          const sid = `${id}-s${pad(sentenceSeq, 2)}`;
          return {
            id: sid,
            ja: s.ja.trim(),
            zh: s.zh.trim(),
            romaji: s.romaji.trim(),
            chunks: s.chunks.map((c) => ({ ja: c.ja, romaji: c.romaji })),
            audio: `/audio/${lv}/texts/sentences/${sid}.mp3`,
          };
        });
        const speaker = group.speaker ? String(group.speaker).trim() : '';
        return speaker ? { speaker, sentences } : { sentences };
      });
      items.push({
        id,
        title: raw.title,
        titleZh: raw.titleZh,
        type: raw.type,
        summaryZh: raw.summaryZh,
        body,
        bodyZh,
        bodyRomaji,
        sentenceGroups,
        charCount,
        audio: `/audio/${lv}/texts/${id}.mp3`,
      });
    }
    console.log(`  [${lv}] texts 批次 ${b + 1}/${batches} 完成`);
  }
  const data = { level: lv.toUpperCase(), items };
  assertValid('text', data, `data/${lv}/texts.json`);
  return data;
}

const ATTACH_TOKENS = new Set([
  // 助词
  'は', 'が', 'を', 'に', 'で', 'と', 'へ', 'も', 'の', 'や', 'か', 'ね', 'よ', 'て', 'ば', 'し', 'たり', 'だり',
  'から', 'まで', 'より', 'など', 'だけ', 'しか', 'こそ', 'さえ', 'ながら', 'のに', 'ので', 'ても', 'でも',
  'けど', 'けれど', 'けれども', 'な', 'ぞ', 'わ', 'さ',
  // 助动词、动词后缀与常见句尾
  'ます', 'ました', 'ません', 'ませんでした', 'です', 'でした', 'だ', 'だった', 'た', 'て', 'で',
  'ではない', 'じゃない', 'くない', 'くなかった', 'かった', 'ない', 'なかった', 'なかっ', 'たい', 'たく',
  'ください', 'いる', 'います', 'いた', 'いました', 'い', 'ある', 'あります', 'あった', 'ありました', 'あり',
  'しまう', 'しまった', 'しまいました', 'しまっ', 'みる', 'みて', 'みた', 'み', 'おく', 'おいて', 'おいた',
  'おきました', 'おい', 'くる', 'なる', 'なった', 'なりました', 'なっ', 'そう', 'らしい', 'みたい',
  'かもしれない', 'はず', 'べき', 'わけ', 'つもり', 'ところ', 'ばかり', 'でしょう', 'ましょう',
  'れる', 'られる', 'せる', 'させる', 'ちゃ', 'じゃ',
]);
const tinySegmenter = new TinySegmenter();
function chunkSentence(sentence) {
  const tokens = tinySegmenter.segment(sentence).filter((s) => s.trim());
  if (tokens.length < 3) return null;
  const chunks = [];
  let current = '';
  for (const token of tokens) {
    const isPunct = /^[、。，．！？!?「」『』（）()…ー〜・：:]+$/.test(token);
    const attach = current && (isPunct || ATTACH_TOKENS.has(token));
    if (attach) {
      current += token;
    } else {
      if (current) chunks.push(current);
      current = token;
    }
  }
  if (current) chunks.push(current);
  if (chunks.length < 3 || chunks.length > 5) return null;
  if (chunks.join('') !== sentence) return null;
  if (new Set(chunks).size !== chunks.length) return null;
  if (chunks.some((c) => !c.trim())) return null;
  return chunks;
}

function buildExercises(lv, vocab, grammar, texts) {
  const rng = mulberry32(Number.parseInt(lv.slice(1), 10) * 7919 + 17);
  const items = [];
  const vocabItems = vocab.items;
  const grammarItems = grammar.items;
  const push = (item) => items.push({ id: `${lv}-e${pad(items.length + 1, 2)}`, ...item });

  // 1) 读音选择 × 10
  const readingPicks = Array.from({ length: 10 }, (_, i) => vocabItems[i * 19]);
  for (const w of readingPicks) {
    const pool = vocabItems.filter((x) => x.id !== w.id && x.reading !== w.reading).map((x) => x.reading);
    const options = shuffle([w.reading, ...sampleDistinct(pool, 3, rng)], rng);
    push({
      type: 'choice',
      skill: 'vocabulary',
      prompt: `「${w.word}」的正确读音是？`,
      options,
      answer: options.indexOf(w.reading),
      explanation: `「${w.word}」读作「${w.reading}」，意思是：${w.zh.join('；')}。`,
    });
  }

  // 2) 词义选择 × 10
  const meaningPicks = Array.from({ length: 10 }, (_, i) => vocabItems[9 + i * 19]);
  for (const w of meaningPicks) {
    const correct = w.zh.join('；');
    const pool = vocabItems
      .filter((x) => x.id !== w.id)
      .map((x) => x.zh.join('；'))
      .filter((z) => z !== correct);
    const options = shuffle([correct, ...sampleDistinct([...new Set(pool)], 3, rng)], rng);
    push({
      type: 'choice',
      skill: 'vocabulary',
      prompt: `「${w.word}」（${w.reading}）的意思是？`,
      options,
      answer: options.indexOf(correct),
      explanation: `「${w.word}」读作「${w.reading}」，意为“${correct}”。例句：${w.example.ja}`,
    });
  }

  // 3) 语法填空 × 15（从 30 个语法点中均匀抽取）
  const fillPicks = Array.from({ length: 15 }, (_, i) => grammarItems[i * 2]);
  for (const g of fillPicks) {
    const answer = g.cloze.answer;
    const otherAnswers = grammarItems
      .filter((x) => x.id !== g.id && x.cloze.answer !== answer)
      .map((x) => x.cloze.answer);
    const distractors = [];
    for (const candidate of shuffle([...new Set(otherAnswers)], rng)) {
      if (distractors.length >= 3) break;
      if (Math.abs(candidate.length - answer.length) <= 4) distractors.push(candidate);
    }
    for (const candidate of shuffle([...new Set(otherAnswers)], rng)) {
      if (distractors.length >= 3) break;
      if (!distractors.includes(candidate)) distractors.push(candidate);
    }
    const options = shuffle([answer, ...distractors], rng);
    push({
      type: 'fill',
      skill: 'grammar',
      prompt: `选择最合适的选项填入横线：${g.cloze.sentence}`,
      options,
      answer: options.indexOf(answer),
      explanation: `本题考查「${g.pattern}」（${g.meaning}）。接续：${g.formation}。完整句子：${g.cloze.sentence.replace('____', answer)}`,
    });
  }

  // 4) 句子排序 × 15
  const candidates = [];
  for (const g of grammarItems) {
    for (const ex of g.examples) candidates.push({ ja: ex.ja, zh: ex.zh, source: `语法 ${g.pattern}` });
  }
  for (const w of vocabItems) {
    candidates.push({ ja: w.example.ja, zh: '', source: `词汇 ${w.word}（${w.zh.join('；')}）`, en: w.example.en });
  }
  const orderCandidates = shuffle(candidates, rng);
  let orderCount = 0;
  const usedSentences = new Set();
  for (const c of orderCandidates) {
    if (orderCount >= 15) break;
    if (usedSentences.has(c.ja)) continue;
    const chunks = chunkSentence(c.ja);
    if (!chunks) continue;
    let shuffled = shuffle(chunks, rng);
    if (shuffled.join('') === chunks.join('')) shuffled = [...shuffled.slice(1), shuffled[0]];
    const answer = chunks.map((chunk) => shuffled.indexOf(chunk));
    if (new Set(answer).size !== answer.length) continue;
    usedSentences.add(c.ja);
    orderCount += 1;
    push({
      type: 'order',
      skill: 'grammar',
      prompt: '把下列词语排列成通顺的句子。',
      options: shuffled,
      answer,
      explanation: `正确顺序：${chunks.join('')}${/[。！？!?]$/.test(chunks.join('')) ? '' : '。'}${c.zh ? `参考译文：${c.zh} ` : c.en ? `参考英文：${c.en} ` : ''}（对应：${c.source}）`,
    });
  }
  if (orderCount < 15) throw new Error(`${lv} 排序题仅生成 ${orderCount} 题`);

  const data = { level: lv.toUpperCase(), items };
  assertValid('exercise', data, `data/${lv}/exercises.json`);
  return data;
}

function buildLevel(lv) {
  fs.mkdirSync(path.join(DATA, lv), { recursive: true });
  const vocab = buildVocab(lv);
  writeJSON(path.join(DATA, lv, 'vocab.json'), vocab);
  const grammar = buildGrammar(lv);
  writeJSON(path.join(DATA, lv, 'grammar.json'), grammar);
  const texts = buildTexts(lv);
  writeJSON(path.join(DATA, lv, 'texts.json'), texts);
  const exercises = buildExercises(lv, vocab, grammar, texts);
  writeJSON(path.join(DATA, lv, 'exercises.json'), exercises);
  console.log(
    `[${lv}] 写入完成：词汇 ${vocab.items.length} / 语法 ${grammar.items.length} / 课文 ${texts.items.length} / 练习 ${exercises.items.length}`,
  );
}

const t0 = Date.now();
if (requested === 'kana' || requested === 'all') buildKana();
for (const lv of LEVELS) {
  if (requested === lv || requested === 'all') buildLevel(lv);
}
console.log(`\n内容生成完成，用时 ${((Date.now() - t0) / 1000).toFixed(1)}s`);
