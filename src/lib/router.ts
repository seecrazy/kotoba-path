import type { KanaScript, KanaTab, LevelId } from './types';

export type LevelTab = 'vocab' | 'grammar' | 'texts' | 'practice';

export type Route =
  | { name: 'home' }
  | { name: 'kana'; script: KanaScript; tab: KanaTab }
  | { name: 'level'; level: LevelId; tab: LevelTab; textId?: string }
  | { name: 'about' }
  | { name: 'not-found'; raw: string };

const LEVELS: LevelId[] = ['n5', 'n4', 'n3', 'n2', 'n1'];
const KANA_TABS: KanaTab[] = ['seion', 'dakuon', 'yoon', 'quiz'];
const LEVEL_TABS: LevelTab[] = ['vocab', 'grammar', 'texts', 'practice'];

export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#\/?/, '').replace(/\/+$/, '');
  const raw = hash;
  if (!clean) return { name: 'home' };
  const parts = clean.split('/').map((p) => decodeURIComponent(p));
  if (parts[0] === 'about') return { name: 'about' };
  if (parts[0] === 'kana') {
    const script: KanaScript = parts[1] === 'katakana' ? 'katakana' : 'hiragana';
    const tab = KANA_TABS.includes(parts[2] as KanaTab) ? (parts[2] as KanaTab) : 'seion';
    return { name: 'kana', script, tab };
  }
  if (parts[0] === 'level' && LEVELS.includes(parts[1] as LevelId)) {
    const level = parts[1] as LevelId;
    const tab = LEVEL_TABS.includes(parts[2] as LevelTab) ? (parts[2] as LevelTab) : 'vocab';
    const textId = tab === 'texts' && parts[3] ? parts[3] : undefined;
    return { name: 'level', level, tab, textId };
  }
  return { name: 'not-found', raw };
}

export function navigate(hash: string): void {
  if (location.hash === hash) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    location.hash = hash;
  }
}

export function hrefFor(route: Route): string {
  switch (route.name) {
    case 'home':
      return '#/';
    case 'kana':
      return `#/kana/${route.script}/${route.tab}`;
    case 'level':
      return `#/level/${route.level}/${route.tab}${route.textId ? `/${route.textId}` : ''}`;
    case 'about':
      return '#/about';
    default:
      return '#/';
  }
}

export function currentRoute(): Route {
  return parseHash(location.hash || '#/');
}
