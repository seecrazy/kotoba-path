/** 轻量 DOM / 转义 / 图标辅助，无第三方依赖 */

export function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function assetUrl(rel: string): string {
  const base = import.meta.env.BASE_URL || '/';
  return `${base}${rel.replace(/^\/+/, '')}`;
}

export const icons = {
  play: `<svg viewBox="0 0 24 24" aria-hidden="true" class="icon icon-play"><path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" aria-hidden="true" class="icon icon-pause"><path d="M7 5h3.5v14H7V5Zm6.5 0H17v14h-3.5V5Z" fill="currentColor"/></svg>`,
  speaker: `<svg viewBox="0 0 24 24" aria-hidden="true" class="icon"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4Zm10.5.3a3.2 3.2 0 0 1 0 4.4M17 7.5a6.4 6.4 0 0 1 0 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  check: `<svg viewBox="0 0 24 24" aria-hidden="true" class="icon"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  arrow: `<svg viewBox="0 0 24 24" aria-hidden="true" class="icon"><path d="M5 12h14m-5-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  search: `<svg viewBox="0 0 24 24" aria-hidden="true" class="icon"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m16 16 4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  spark: `<svg viewBox="0 0 24 24" aria-hidden="true" class="icon"><path d="M12 2.5c.6 4.6 2.9 6.9 7.5 7.5-4.6.6-6.9 2.9-7.5 7.5-.6-4.6-2.9-6.9-7.5-7.5 4.6-.6 6.9-2.9 7.5-7.5ZM19 16c.3 2 1.2 2.9 3 3.2-1.8.3-2.7 1.2-3 3.2-.3-2-1.2-2.9-3-3.2 1.8-.3 2.7-1.2 3-3.2Z" fill="currentColor"/></svg>`,
  close: `<svg viewBox="0 0 24 24" aria-hidden="true" class="icon"><path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
};

export function audioButton(src: string, label = '播放', extraClass = ''): string {
  return `<button type="button" class="audio-btn ${extraClass}" data-audio="${esc(src)}" aria-label="${esc(label)}" title="${esc(label)}"><span class="audio-btn-icons">${icons.play}${icons.pause}</span></button>`;
}

export function audioButtonWithText(src: string, text: string, extraClass = ''): string {
  return `<button type="button" class="audio-btn audio-btn--labeled ${extraClass}" data-audio="${esc(src)}" aria-label="${esc(text)}"><span class="audio-btn-icons">${icons.play}${icons.pause}</span><span>${esc(text)}</span></button>`;
}

export function levelPillClass(level: string): string {
  return `pill pill--${level.toLowerCase()}`;
}
