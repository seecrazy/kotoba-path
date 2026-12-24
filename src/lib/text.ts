import { LEVEL_META } from './data';
import { esc } from './dom';
import type { KanaGroup, LevelId } from './types';

export const KANA_GROUP_META: Record<KanaGroup, { label: string; short: string }> = {
  seion: { label: '清音', short: '清' },
  dakuon: { label: '浊音', short: '浊' },
  handakuon: { label: '半浊音', short: '半浊' },
  yoon: { label: '拗音', short: '拗' },
};

export const POS_ZH: Record<string, string> = {
  noun: '名词',
  verb: '动词',
  'godan verb': '五段动词',
  'ichidan verb': '一段动词',
  'suru verb': 'サ变动词',
  'transitive verb': '他动词',
  'intransitive verb': '自动词',
  'adjective': '形容词',
  'i-adjective': 'い形容词',
  'na-adjective': 'な形容词',
  adverb: '副词',
  'adverbial noun': '副词性名词',
  particle: '助词',
  conjunction: '接续词',
  interjection: '感叹词',
  pronoun: '代词',
  'counter': '量词',
  prefix: '前缀',
  suffix: '后缀',
  expression: '固定表达',
  'auxiliary verb': '助动词',
  'auxiliary adjective': '助形容词',
  'proper noun': '专有名词',
  'numeric': '数词',
  'number': '数词',
  'noun or participle which takes the aux. verb suru': 'サ变名词',
  'noun, used as a suffix': '名词（后缀）',
  'noun, used as a prefix': '名词（前缀）',
  'noun (common) (futsuumeishi)': '名词',
};

export function posLabel(raw: string): string {
  const key = raw.trim();
  const lower = key.toLowerCase();
  if (POS_ZH[lower]) return POS_ZH[lower];
  if (POS_ZH[key]) return POS_ZH[key];
  if (lower.includes('godan')) return '五段动词';
  if (lower.includes('ichidan')) return '一段动词';
  if (lower.includes('suru')) return 'サ变动词';
  if (lower.includes('adjective')) return '形容词';
  if (lower.includes('adverb')) return '副词';
  if (lower.includes('noun')) return '名词';
  if (lower.includes('verb')) return '动词';
  if (lower.includes('particle')) return '助词';
  if (lower.includes('conjunction')) return '接续词';
  return key;
}

export function levelLabel(level: LevelId): string {
  return LEVEL_META[level].label;
}

export function boldFocus(sentence: string, focus: string): string {
  if (!focus) return esc(sentence);
  return sentence
    .split(focus)
    .map((part) => esc(part))
    .join(`<mark class="focus-mark">${esc(focus)}</mark>`);
}

export function clozeHtml(sentence: string): string {
  return esc(sentence).replace(/____/g, '<span class="cloze-blank">＿＿＿＿</span>');
}

export function pct(done: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((done / total) * 100));
}
