import { loadRegistry, findGame } from './registry.js';
import { createRouter } from './router.js';
import { createStorage } from './storage.js';
import { createServices } from './services.js';
import { createGameView, createHome } from '../shared/templates.js';

const app = document.getElementById('app-container');
const storage = createStorage();
let games = [];
let active = null;
let activeStyle = null;
let renderToken = 0;
let activeGameClass = null;
const testMode = new URLSearchParams(location.search).has('test');

function setTheme(theme) {
  storage.set('theme', theme);
  document.body.classList.toggle('light-mode', theme === 'light');
  document.body.classList.toggle('dark-mode', theme !== 'light');
  const button = document.getElementById('theme-btn');
  if (button) button.textContent = theme === 'light' ? '☀️' : '🌙';
}

function toggleMobileNav() {
  const open = document.body.classList.toggle('mobile-nav-open');
  document.getElementById('mobile-menu-btn')?.setAttribute('aria-expanded', String(open));
}

function toggleTheme() {
  setTheme(storage.get('theme', 'dark') === 'dark' ? 'light' : 'dark');
}

function toggleAudio() {
  const muted = services.audio.toggleMute();
  const button = document.getElementById('audio-btn');
  if (button) button.textContent = muted ? '🔇' : '🔊';
}

function toggleThemeMode() {
  const next = storage.get('theme-mode', 'fixed') === 'fixed' ? 'random' : 'fixed';
  storage.set('theme-mode', next);
  renderHome();
}

function bindChrome() {
  document.getElementById('theme-btn')?.addEventListener('click', toggleTheme);
  document.getElementById('audio-btn')?.addEventListener('click', toggleAudio);
  document.getElementById('mobile-menu-btn')?.addEventListener('click', toggleMobileNav);
  document
    .querySelectorAll('[data-nav-home]')
    .forEach((node) => node.addEventListener('click', () => router.navigateHome()));
  document.querySelectorAll('[data-nav-catalogue]').forEach((node) =>
    node.addEventListener('click', (event) => {
      event.preventDefault();
      document.getElementById('games-grid-container')?.scrollIntoView({ behavior: 'smooth' });
    })
  );
}

function removeGameStyle() {
  if (activeStyle) {
    activeStyle.remove();
    activeStyle = null;
  }
}

async function addGameStyle(game) {
  removeGameStyle();
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL(`../${game.stylesheet}`, import.meta.url).href;
  link.dataset.gameStyle = game.id;
  document.head.append(link);
  activeStyle = link;
  await new Promise((resolve) => {
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', resolve, { once: true });
  });
}

function renderHome() {
  renderToken += 1;
  if (active) {
    active.destroy?.();
    active = null;
  }
  removeGameStyle();
  document.querySelectorAll('#game-start-modal, #game-over-modal').forEach((node) => node.remove());
  document.body.classList.remove('in-game', 'mobile-nav-open');
  if (activeGameClass) {
    document.body.classList.remove(activeGameClass);
    activeGameClass = null;
  }
  setTheme(storage.get('theme', 'dark'));
  app.replaceChildren(
    createHome({
      games,
      lastGameId: storage.get('last-game', null),
      themeMode: storage.get('theme-mode', 'fixed'),
      onGameSelect: (id) => router.navigateGame(id),
      onThemeMode: toggleThemeMode,
    })
  );
  services.audio.setContext('base');
}

async function renderGame(route) {
  const game = findGame(games, route.id);
  if (!game) {
    services.toast('Jeu introuvable.');
    router.navigateHome();
    return;
  }
  const token = ++renderToken;
  if (active) {
    active.destroy?.();
    active = null;
  }
  document.body.classList.add('in-game');
  document.body.classList.remove('mobile-nav-open');
  if (activeGameClass) document.body.classList.remove(activeGameClass);
  activeGameClass = `game-${game.id}`;
  document.body.classList.add(activeGameClass);
  storage.set('last-game', game.id);
  document.title = `${game.name} — Arcade Minimaliste`;
  const view = createGameView({ onHome: () => router.navigateHome() });
  app.replaceChildren(view.view);
  window.scrollTo(0, 0);
  await addGameStyle(game);
  if (token !== renderToken) return;
  try {
    const module = await import(new URL(`../${game.module}`, import.meta.url));
    if (token !== renderToken) return;
    const mounted = await module.mount({ root: view.mount, game, services });
    if (token !== renderToken) {
      mounted?.destroy?.();
      return;
    }
    active = mounted;
    services.audio.setContext(game.id);
  } catch (error) {
    console.error(error);
    view.mount.replaceChildren();
    services.toast('Impossible de charger ce jeu.');
  }
}

const router = createRouter((route) => {
  if (route.name === 'home') {
    renderHome();
    return;
  }
  if (route.name === 'invalid') {
    router.navigateHome();
    return;
  }
  renderGame(route);
});
const services = createServices({ storage, router });

async function start() {
  try {
    games = await loadRegistry();
  } catch (error) {
    app.textContent = 'Le catalogue est indisponible.';
    console.error(error);
    return;
  }
  bindChrome();
  setTheme(storage.get('theme', 'dark'));
  router.start();
  if ('serviceWorker' in navigator && !testMode)
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
}

start();
