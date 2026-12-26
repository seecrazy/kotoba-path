import { assetUrl, icons } from './dom';

let currentAudio: HTMLAudioElement | null = null;
let currentButton: HTMLElement | null = null;
let currentOptions: PlayAudioOptions | null = null;

export interface PlayAudioOptions {
  onEnded?: () => void;
  onError?: () => void;
  onStop?: () => void;
}

function setButtonPlaying(button: HTMLElement | null, playing: boolean): void {
  if (!button) return;
  button.classList.toggle('is-playing', playing);
  button.setAttribute('aria-pressed', playing ? 'true' : 'false');
}

function stopCurrent(notify = true): void {
  const options = currentOptions;
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  setButtonPlaying(currentButton, false);
  currentButton = null;
  currentOptions = null;
  if (notify) options?.onStop?.();
}

function showAudioToast(message: string): void {
  let el = document.querySelector<HTMLElement>('.audio-toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'audio-toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add('is-visible');
  window.clearTimeout(Number(el.dataset.timer || 0));
  const timer = window.setTimeout(() => el?.classList.remove('is-visible'), 2600);
  el.dataset.timer = String(timer);
}

export function playAudio(src: string, button: HTMLElement | null, options: PlayAudioOptions = {}): void {
  if (currentButton === button && currentAudio && !currentAudio.paused) {
    stopCurrent();
    return;
  }
  stopCurrent();
  const url = assetUrl(src);
  const audio = new Audio(url);
  audio.preload = 'auto';
  currentAudio = audio;
  currentButton = button;
  currentOptions = options;
  setButtonPlaying(button, true);

  const fail = () => {
    if (currentAudio !== audio) return;
    setButtonPlaying(button, false);
    currentButton = null;
    currentAudio = null;
    const opts = currentOptions;
    currentOptions = null;
    showAudioToast('音频加载失败，请检查网络或稍后重试');
    button?.classList.add('is-error');
    window.setTimeout(() => button?.classList.remove('is-error'), 1200);
    opts?.onError?.();
  };
  audio.addEventListener('ended', () => {
    if (currentAudio === audio) {
      setButtonPlaying(button, false);
      currentButton = null;
      currentAudio = null;
      const opts = currentOptions;
      currentOptions = null;
      opts?.onEnded?.();
    }
  });
  audio.addEventListener('error', fail);
  audio.play().catch(fail);
}

/** 供视图刷新图标时使用 */
export function refreshAudioIcons(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('.audio-btn-icons').forEach((el) => {
    if (!el.dataset.ready) {
      el.innerHTML = `${icons.play}${icons.pause}`;
      el.dataset.ready = '1';
    }
  });
}

export function bindGlobalAudio(): void {
  document.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    const button = target?.closest<HTMLElement>('[data-audio]');
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    playAudio(button.dataset.audio || '', button);
  });
}

export function stopAudio(): void {
  stopCurrent();
}
