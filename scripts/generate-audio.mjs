#!/usr/bin/env node
/**
 * 音频生成器：遍历 data/ 内容，用 edge-tts 生成 public/audio/ 下的 mp3。
 * - 已存在且大小 ≥ 200B 的文件自动跳过（可断点续跑）
 * - 音色固定为 ja-JP-NanamiNeural
 * - 内容文本与路径均从已校验的数据派生，不手工维护清单
 *
 * 依赖：Python 3 与 `pip install edge-tts`（见 README）
 * 用法:
 *   node scripts/generate-audio.mjs                    # 补齐全部模块
 *   node scripts/generate-audio.mjs --module kana      # 只处理五十音
 *   node scripts/generate-audio.mjs --module n5        # 只处理 N5
 *   node scripts/generate-audio.mjs --dry-run          # 只统计，不调用 edge-tts
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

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
const concurrency = Number.parseInt(argValue('--concurrency', '8'), 10) || 8;
const limit = Number.parseInt(argValue('--limit', '0'), 10) || 0;
const dryRun = args.includes('--dry-run');
const manifest = JSON.parse(fs.readFileSync(path.join(DATA, 'seeds', 'manifest.json'), 'utf8'));
const voice = manifest.voice || 'ja-JP-NanamiNeural';

const readJSON = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const jobs = [];
function addJob(relAudioPath, text, label) {
  if (!relAudioPath || !relAudioPath.startsWith('/audio/')) {
    throw new Error(`非法音频路径：${label} → ${relAudioPath}`);
  }
  const abs = path.join(PUBLIC, relAudioPath.replace(/^\//, ''));
  jobs.push({ text, path: abs, label, rel: relAudioPath });
}

/* 五十音：读「假名＋例词」 */
if (requested === 'all' || requested === 'kana' || LEVELS.includes(requested)) {
  const kanaFile = path.join(DATA, 'kana.json');
  if (fs.existsSync(kanaFile)) {
    const kana = readJSON(kanaFile);
    for (const script of kana.scripts) {
      for (const item of script.items) {
        addJob(item.audio, `${item.kana}、${item.example.reading}`, `kana/${item.id}`);
      }
    }
  }
}

/* JLPT 各级：词汇单词/例句、语法例句、课文全文 */
for (const lv of LEVELS) {
  if (!(requested === 'all' || requested === lv)) continue;
  const dir = path.join(DATA, lv);
  const vocabFile = path.join(dir, 'vocab.json');
  if (fs.existsSync(vocabFile)) {
    for (const item of readJSON(vocabFile).items) {
      addJob(item.audio, item.reading, `${lv}/vocab/${item.id} word`);
      addJob(item.example.audio, item.example.ja, `${lv}/vocab/${item.id} example`);
    }
  }
  const grammarFile = path.join(dir, 'grammar.json');
  if (fs.existsSync(grammarFile)) {
    for (const item of readJSON(grammarFile).items) {
      for (const [i, ex] of item.examples.entries()) {
        addJob(ex.audio, ex.ja, `${lv}/grammar/${item.id} ex${i + 1}`);
      }
    }
  }
  const textsFile = path.join(dir, 'texts.json');
  if (fs.existsSync(textsFile)) {
    for (const item of readJSON(textsFile).items) {
      addJob(item.audio, item.body.join('\n'), `${lv}/texts/${item.id}`);
      for (const group of item.sentenceGroups || []) {
        for (const sentence of group.sentences || []) {
          addJob(sentence.audio, sentence.ja, `${lv}/texts/${item.id}/${sentence.id}`);
        }
      }
    }
  }
}

const isReady = (abs) => fs.existsSync(abs) && fs.statSync(abs).size >= 200;
const already = jobs.filter((j) => isReady(j.path));
const pending = jobs.filter((j) => !isReady(j.path));
const selected = limit > 0 ? pending.slice(0, limit) : pending;

console.log(`音色：${voice}`);
console.log(`音频任务总数 ${jobs.length}，已存在 ${already.length}，待生成 ${pending.length}${limit > 0 ? `（本次限制 ${selected.length}）` : ''}`);
if (dryRun) {
  for (const j of selected.slice(0, 15)) console.log(`  · ${j.label} → ${j.rel}  「${j.text.replace(/\s+/g, ' ').slice(0, 32)}…」`);
  if (selected.length > 15) console.log(`  … 另有 ${selected.length - 15} 条`);
  process.exit(0);
}
if (selected.length === 0) {
  console.log('全部音频已就绪，无需生成。');
  process.exit(0);
}

const tmpFile = path.join(os.tmpdir(), `kotoba-path-audio-${process.pid}.jsonl`);
fs.writeFileSync(tmpFile, selected.map((j) => JSON.stringify({ text: j.text, path: j.path })).join('\n') + '\n', 'utf8');
const helper = path.join(ROOT, 'scripts', 'edge_tts_batch.py');
const started = Date.now();
const result = spawnSync('python3', [helper, '--jobs', tmpFile, '--voice', voice, '--concurrency', String(concurrency)], {
  stdio: 'inherit',
});
try {
  fs.unlinkSync(tmpFile);
} catch {
  /* ignore */
}
if (result.error) {
  console.error(`无法启动 edge-tts worker：${result.error.message}`);
  console.error('请先安装：pip install edge-tts');
  process.exit(1);
}
if (result.status !== 0) {
  console.error(`音频生成存在失败（exit ${result.status}）。已生成的文件会被保留，重新运行本脚本会自动续跑。`);
  process.exit(result.status || 1);
}

const stillMissing = jobs.filter((j) => !isReady(j.path));
console.log(`\n音频生成完成：本次补齐 ${selected.length} 条，用时 ${((Date.now() - started) / 1000).toFixed(1)}s；累计就绪 ${jobs.length - stillMissing.length}/${jobs.length}。`);
if (stillMissing.length > 0) {
  console.error(`仍有 ${stillMissing.length} 条未生成，请重新运行 npm run audio。`);
  process.exit(1);
}
