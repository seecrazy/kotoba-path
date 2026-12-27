export type LevelId = 'n5' | 'n4' | 'n3' | 'n2' | 'n1';
export type KanaScript = 'hiragana' | 'katakana';
export type KanaGroup = 'seion' | 'dakuon' | 'handakuon' | 'yoon';
export type KanaTab = 'seion' | 'dakuon' | 'yoon' | 'quiz';
export type QuizMode = 'kana-to-romaji' | 'romaji-to-kana' | 'listening';

export interface KanaExampleChunk {
  kana: string;
  romaji: string;
}

export interface KanaExample {
  word: string;
  reading: string;
  romaji: string;
  zh: string;
  chunks: KanaExampleChunk[];
}

export interface KanaItem {
  id: string;
  script: KanaScript;
  group: KanaGroup;
  row: string;
  kana: string;
  romaji: string;
  example: KanaExample;
  audio: string;
  stroke: { codepoints: string[]; note: string };
}

export interface KanaScriptData {
  id: KanaScript;
  name: string;
  items: KanaItem[];
}

export interface KanaQuizItem {
  id: string;
  mode: QuizMode;
  script: KanaScript;
  prompt: string;
  audio?: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface KanaData {
  version: number;
  scripts: KanaScriptData[];
  quiz: KanaQuizItem[];
}

export interface VocabItem {
  id: string;
  word: string;
  reading: string;
  romaji: string;
  pos: string[];
  zh: string[];
  example: { ja: string; romaji: string; zh?: string; en?: string; audio: string };
  audio: string;
}

export interface GrammarExample {
  ja: string;
  zh: string;
  romaji: string;
  audio: string;
}

export interface GrammarItem {
  id: string;
  pattern: string;
  formation: string;
  meaning: string;
  note: string;
  focus: string;
  examples: GrammarExample[];
  cloze: { sentence: string; answer: string };
}

export interface SentenceChunk {
  ja: string;
  romaji: string;
}

export interface TextSentence {
  id: string;
  ja: string;
  zh: string;
  romaji: string;
  chunks: SentenceChunk[];
  audio: string;
}

export interface SentenceGroup {
  speaker?: string;
  sentences: TextSentence[];
}

export interface TextItem {
  id: string;
  title: string;
  titleZh: string;
  type: '会話' | '文章';
  summaryZh: string;
  body: string[];
  bodyZh: string[];
  bodyRomaji: string[];
  sentenceGroups: SentenceGroup[];
  charCount: number;
  audio: string;
}

export interface ExerciseItem {
  id: string;
  type: 'choice' | 'fill' | 'order';
  skill: 'vocabulary' | 'grammar' | 'reading';
  prompt: string;
  options: string[];
  answer: number | number[];
  explanation: string;
}

export interface LevelData {
  vocab: VocabItem[];
  grammar: GrammarItem[];
  texts: TextItem[];
  exercises: ExerciseItem[];
}

export interface LevelMeta {
  id: LevelId;
  label: string;
  kanji: string;
  tagline: string;
  description: string;
  accent: string;
}
