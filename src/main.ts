import './styles/main.css';
import { bindGlobalAudio, stopAudio } from './lib/audio';
import { esc, icons } from './lib/dom';
import { currentRoute, type Route } from './lib/router';
import { renderAbout, mountAbout } from './views/about';
import { renderHome } from './views/home';
import { renderKana, mountKana } from './views/kana';
import { renderLevel, mountLevel } from './views/level';

const LEVELS = ['n5', 'n4', 'n3', 'n2', 'n1'] as const;

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app not found');

app.innerHTML = `
  <a class="skip-link" href="#main">跳到正文</a>
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="#/" aria-label="言之道 Kotoba Path 首页">
        <span class="brand-seal" aria-hidden="true">言</span>
        <span class="brand-text">
          <strong>言之道</strong>
          <small>Kotoba Path</small>
        </span>
      </a>
      <button type="button" class="menu-toggle" aria-expanded="false" aria-controls="site-nav" aria-label="打开导航菜单">
        <span></span><span></span><span></span>
      </button>
      <nav class="site-nav" id="site-nav" aria-label="主导航">
        <a href="#/" data-nav="home">首页</a>
        <a href="#/kana/hiragana/seion" data-nav="kana">五十音</a>
        <span class="nav-sep" aria-hidden="true"></span>
        ${LEVELS.map((lv) => `<a href="#/level/${lv}/vocab" data-nav="${lv}">${lv.toUpperCase()}</a>`).join('')}
        <span class="nav-sep" aria-hidden="true"></span>
        <a href="#/about" data-nav="about">关于</a>
      </nav>
    </div>
  </header>
  <main id="main" tabindex="-1"></main>
  <footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-brand">
        <span class="brand-seal brand-seal--sm" aria-hidden="true">言</span>
        <div>
          <strong>言之道 Kotoba Path</strong>
          <p>从五十音到 JLPT N1，把日语学习走成一条清晰的路。</p>
        </div>
      </div>
      <div class="footer-cols">
        <div>
          <span class="footer-title">学习模块</span>
          <a href="#/kana/hiragana/seion">五十音</a>
          <a href="#/level/n5/vocab">N5 入门</a>
          <a href="#/level/n4/vocab">N4 基础</a>
          <a href="#/level/n3/vocab">N3 进阶</a>
          <a href="#/level/n2/vocab">N2 高阶</a>
          <a href="#/level/n1/vocab">N1 精通</a>
        </div>
        <div>
          <span class="footer-title">站点</span>
          <a href="#/about">关于与数据来源</a>
          <a href="https://github.com/SeupLio/kotoba-jlpt" target="_blank" rel="noopener noreferrer">Kotoba 开源数据</a>
          <a href="https://kanjivg.tagaini.net/" target="_blank" rel="noopener noreferrer">KanjiVG 笔顺</a>
        </div>
      </div>
      <p class="footer-copy">© ${new Date().getFullYear()} 言之道 Kotoba Path · 内容采用 CC BY-SA 4.0 许可 · 词汇语法种子 CC BY-SA 4.0 · 笔顺图 KanjiVG CC BY-SA 3.0 · 静态部署于 GitHub Pages</p>
    </div>
  </footer>
`;

const main = app.querySelector<HTMLElement>('main')!;
const menuToggle = app.querySelector<HTMLButtonElement>('.menu-toggle')!;
const nav = app.querySelector<HTMLElement>('.site-nav')!;

function closeMenu(): void {
  menuToggle.setAttribute('aria-expanded', 'false');
  nav.classList.remove('is-open');
}

menuToggle.addEventListener('click', () => {
  const open = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', open ? 'false' : 'true');
  nav.classList.toggle('is-open', !open);
});
nav.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('a')) closeMenu();
});

function setActiveNav(route: Route): void {
  const key =
    route.name === 'home'
      ? 'home'
      : route.name === 'kana'
        ? 'kana'
        : route.name === 'about'
          ? 'about'
          : route.name === 'level'
            ? route.level
            : '';
  nav.querySelectorAll<HTMLAnchorElement>('a[data-nav]').forEach((a) => {
    const active = a.dataset.nav === key;
    a.classList.toggle('is-active', active);
    if (active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

function render(): void {
  const route = currentRoute();
  stopAudio();
  setActiveNav(route);
  closeMenu();

  let title = '言之道 Kotoba Path';
  if (route.name === 'home') {
    main.innerHTML = renderHome();
  } else if (route.name === 'kana') {
    title = `五十音 · ${route.script === 'hiragana' ? '平假名' : '片假名'} · 言之道`;
    main.innerHTML = renderKana(route.script, route.tab);
    mountKana(main, route.script, route.tab);
  } else if (route.name === 'level') {
    title = `${route.level.toUpperCase()} ${route.tab === 'vocab' ? '词汇' : route.tab === 'grammar' ? '语法' : route.tab === 'texts' ? '课文' : '练习'} · 言之道`;
    main.innerHTML = renderLevel(route.level, route.tab, route.textId);
    mountLevel(main, route.level, route.tab, route.textId);
  } else if (route.name === 'about') {
    title = '关于 · 言之道';
    main.innerHTML = renderAbout();
    mountAbout(main);
  } else {
    title = '页面未找到 · 言之道';
    main.innerHTML = `
      <section class="page">
        <div class="empty-state">
          <p class="empty-jp">道に迷いました</p>
          <h3>页面未找到</h3>
          <p>地址 <code>${esc(route.raw)}</code> 没有对应的页面。可能是链接写错了。</p>
          <a class="btn btn-primary" href="#/">回到首页 ${icons.arrow}</a>
        </div>
      </section>`;
  }
  document.title = title;
  window.scrollTo({ top: 0, behavior: 'auto' });
}

bindGlobalAudio();
window.addEventListener('hashchange', render);
if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', render);
else render();
