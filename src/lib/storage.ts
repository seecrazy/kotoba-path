import type { LevelId } from './types';

const STORAGE_KEY = 'kotoba-path-progress-v1';
const DISPLAY_KEY = 'kotoba-path-display-v1';

export interface DisplayPrefs {
  translation: boolean;
  romaji: boolean;
}

const defaultDisplayPrefs = (): DisplayPrefs => ({ translation: true, romaji: false });

export function loadDisplayPrefs(): DisplayPrefs {
  try {
    const raw = localStorage.getItem(DISPLAY_KEY);
    if (!raw) return defaultDisplayPrefs();
    const parsed = JSON.parse(raw) as Partial<DisplayPrefs>;
    return {
      translation: typeof parsed.translation === 'boolean' ? parsed.translation : true,
      romaji: typeof parsed.romaji === 'boolean' ? parsed.romaji : false,
    };
  } catch {
    return defaultDisplayPrefs();
  }
}

export function saveDisplayPrefs(prefs: DisplayPrefs): void {
  try {
    localStorage.setItem(DISPLAY_KEY, JSON.stringify(prefs));
  } catch {
    /* 无痕模式或存储已满时静默降级 */
  }
}

export interface PracticeRecord {
  best: number;
  total: number;
  attempts: number;
  updatedAt: string;
}

export interface ProgressState {
  vocabMastered: Record<LevelId, string[]>;
  kanaMastered: string[];
  kanaQuiz: { best: number; rounds: number; lastTotal: number };
  practice: Partial<Record<LevelId, PracticeRecord>>;
}

const emptyState = (): ProgressState => ({
  vocabMastered: { n5: [], n4: [], n3: [], n2: [], n1: [] },
  kanaMastered: [],
  kanaQuiz: { best: 0, rounds: 0, lastTotal: 10 },
  practice: {},
});

export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    const base = emptyState();
    return {
      vocabMastered: { ...base.vocabMastered, ...(parsed.vocabMastered ?? {}) },
      kanaMastered: Array.isArray(parsed.kanaMastered) ? parsed.kanaMastered : [],
      kanaQuiz: { ...base.kanaQuiz, ...(parsed.kanaQuiz ?? {}) },
      practice: parsed.practice ?? {},
    };
  } catch {
    return emptyState();
  }
}

export function saveProgress(state: ProgressState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* 无痕模式或存储已满时静默降级 */
  }
}

export function isVocabMastered(level: LevelId, id: string): boolean {
  return loadProgress().vocabMastered[level].includes(id);
}

export function toggleVocabMastered(level: LevelId, id: string): boolean {
  const state = loadProgress();
  const list = state.vocabMastered[level];
  const idx = list.indexOf(id);
  let mastered: boolean;
  if (idx >= 0) {
    list.splice(idx, 1);
    mastered = false;
  } else {
    list.push(id);
    mastered = true;
  }
  saveProgress(state);
  return mastered;
}

export function masteredCount(level: LevelId): number {
  return loadProgress().vocabMastered[level].length;
}

export function totalMastered(): number {
  const state = loadProgress();
  return Object.values(state.vocabMastered).reduce((sum, list) => sum + list.length, 0);
}

export function recordKanaQuiz(correct: number, total: number): void {
  const state = loadProgress();
  state.kanaQuiz.rounds += 1;
  state.kanaQuiz.best = Math.max(state.kanaQuiz.best, correct);
  state.kanaQuiz.lastTotal = total;
  saveProgress(state);
}

export function recordPractice(level: LevelId, correct: number, total: number): PracticeRecord {
  const state = loadProgress();
  const prev = state.practice[level];
  const next: PracticeRecord = {
    best: Math.max(prev?.best ?? 0, correct),
    total,
    attempts: (prev?.attempts ?? 0) + 1,
    updatedAt: new Date().toISOString(),
  };
  state.practice[level] = next;
  saveProgress(state);
  return next;
}

export function resetProgress(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
