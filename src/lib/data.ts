import type {
  ExerciseItem,
  GrammarItem,
  KanaData,
  LevelData,
  LevelId,
  LevelMeta,
  TextItem,
  VocabItem,
} from './types';

/**
 * 内容数据加载
 * 通过 import.meta.glob 在构建时收集 data/ 下的成品 JSON：
 * - data/kana.json
 * - data/n{1..5}/{vocab,grammar,texts,exercises}.json
 * 新增模块数据后无需手动维护 import 列表。
 * 某个模块的数据尚未生成时自动回退为空列表，保证脚手架阶段也能正常构建与预览。
 */
const kanaModules = import.meta.glob('../../data/kana.json', { eager: true, import: 'default' });
const levelModules = import.meta.glob('../../data/n[1-5]/*.json', { eager: true, import: 'default' });

const emptyKana = (): KanaData => ({
  version: 1,
  scripts: [
    { id: 'hiragana', name: '平假名', items: [] },
    { id: 'katakana', name: '片假名', items: [] },
  ],
  quiz: [],
});

export const kanaData: KanaData =
  (Object.values(kanaModules)[0] as KanaData | undefined) ?? emptyKana();

function getItems<T>(relPath: string): T[] {
  const raw = levelModules[`../../data/${relPath}`] as { items?: T[] } | undefined;
  return Array.isArray(raw?.items) ? raw.items : [];
}

function loadLevel(id: LevelId): LevelData {
  return {
    vocab: getItems<VocabItem>(`${id}/vocab.json`),
    grammar: getItems<GrammarItem>(`${id}/grammar.json`),
    texts: getItems<TextItem>(`${id}/texts.json`),
    exercises: getItems<ExerciseItem>(`${id}/exercises.json`),
  };
}

export const LEVEL_IDS: LevelId[] = ['n5', 'n4', 'n3', 'n2', 'n1'];

export const LEVEL_META: Record<LevelId, LevelMeta> = {
  n5: {
    id: 'n5',
    label: 'N5',
    kanji: '初',
    tagline: '打好日语的地基',
    description: '从自我介绍、点餐、问路到日常作息，掌握最常用的词汇与基础句型，能听懂并说出简单的日常日语。',
    accent: '#2f7d61',
  },
  n4: {
    id: 'n4',
    label: 'N4',
    kanji: '歩',
    tagline: '把日常表达连成句子',
    description: '学习条件、授受、被动与使役等核心语法，能阅读篇幅较长的日常文章，应对旅行、打工与校园生活。',
    accent: '#1e7f95',
  },
  n3: {
    id: 'n3',
    label: 'N3',
    kanji: '進',
    tagline: '从“会说”走向“会读”',
    description: '承上启下的中级阶段：积累抽象词汇，掌握原因、限定、传闻与敬语表达，能读懂一般性的报纸标题与说明文。',
    accent: '#3d5fa8',
  },
  n2: {
    id: 'n2',
    label: 'N2',
    kanji: '翔',
    tagline: '进入商务与新闻日语',
    description: '学习书面语连接、逻辑对比与高阶句型，能读懂评论、新闻与商务文书，在正式场合表达自己的观点。',
    accent: '#6b4aa0',
  },
  n1: {
    id: 'n1',
    label: 'N1',
    kanji: '極',
    tagline: '读懂日语背后的逻辑与温度',
    description: '掌握书面语高级表达与惯用句型，阅读评论、随笔与文学作品，理解言外之意，用更精准的日语进行思辨与表达。',
    accent: '#a13d5c',
  },
};

export const levelData: Record<LevelId, LevelData> = {
  n5: loadLevel('n5'),
  n4: loadLevel('n4'),
  n3: loadLevel('n3'),
  n2: loadLevel('n2'),
  n1: loadLevel('n1'),
};

export const levelTotals = {
  kanaItems: kanaData.scripts.reduce((sum, s) => sum + s.items.length, 0),
  kanaQuiz: kanaData.quiz.length,
  vocab: LEVEL_IDS.reduce((sum, id) => sum + levelData[id].vocab.length, 0),
  grammar: LEVEL_IDS.reduce((sum, id) => sum + levelData[id].grammar.length, 0),
  texts: LEVEL_IDS.reduce((sum, id) => sum + levelData[id].texts.length, 0),
  exercises: LEVEL_IDS.reduce((sum, id) => sum + levelData[id].exercises.length, 0),
};

export function getKanaItems(script: 'hiragana' | 'katakana'): KanaData['scripts'][number]['items'] {
  return kanaData.scripts.find((s) => s.id === script)?.items ?? [];
}

export function dailyWord(): { level: LevelId; item: VocabItem } | null {
  const candidates = LEVEL_IDS.map((id) => ({ id, items: levelData[id].vocab })).filter((x) => x.items.length > 0);
  if (candidates.length === 0) return null;
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const day = Math.floor((now.getTime() - start.getTime()) / 86400000);
  const picked = candidates[day % candidates.length];
  return { level: picked.id, item: picked.items[(day * 7 + 3) % picked.items.length] };
}
