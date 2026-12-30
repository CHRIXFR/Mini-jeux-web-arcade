function button(className, text, attributes = {}) {
  const node = document.createElement('button');
  node.className = className;
  node.type = 'button';
  node.textContent = text;
  Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
  return node;
}

function cloneTemplate(id) {
  return document.getElementById(id).content.firstElementChild.cloneNode(true);
}

export function showInfo(title, text) {
  const dialog = document.getElementById('arcade-info');
  dialog.querySelector('#info-title').textContent = title;
  dialog.querySelector('#info-text').textContent = text;
  dialog.showModal();
}

function enableSorting(grid, onOrder) {
  function numberCards() {
    Array.from(grid.children).forEach((card, index) => {
      card.querySelector('.game-index').textContent = String(index + 1).padStart(2, '0');
    });
  }
  numberCards();

  function move(card, dest) {
    const cards = Array.from(grid.children);
    const from = cards.indexOf(card);
    if (!cards[dest] || from === dest) return;
    grid.insertBefore(card, dest < from ? cards[dest] : cards[dest].nextSibling);
    numberCards();
    onOrder(Array.from(grid.children, (node) => node.dataset.id));
    card.querySelector('.drag-handle').focus({ preventScroll: true });
    card.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  for (const card of grid.children) {
    const handle = card.querySelector('.drag-handle');
    let dragged = false;
    handle.addEventListener('keydown', (event) => {
      const offset = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
      if (!offset) return;
      event.preventDefault();
      move(card, Array.from(grid.children).indexOf(card) + offset);
    });
    handle.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      dragged = false;
      handle.setPointerCapture(event.pointerId);
      card.classList.add('is-moving');
    });
    handle.addEventListener('lostpointercapture', () => card.classList.remove('is-moving'));
    handle.addEventListener('pointerup', (event) => {
      if (!handle.hasPointerCapture(event.pointerId)) return;
      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('.game-card');
      dragged = target !== card;
      if (!target || !dragged) return;
      card.classList.remove('is-moving');
      move(card, Array.from(grid.children).indexOf(target));
    });
    handle.addEventListener('click', (event) => {
      if (event.detail === 0 || !dragged) move(card, 0);
    });
  }
}

export function createHome({ games, lastGameId, getRecord, onOrder, onGameSelect, onThemeMode }) {
  const page = cloneTemplate('home-template');
  const video = page.querySelector('#avatar-changelog video');
  // Le portrait reste visible si la vidéo est indisponible ou les animations désactivées.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && video.canPlayType('video/mp4')) {
    video.muted = true;
    video.addEventListener('playing', () => video.classList.add('is-playing'));
    video.addEventListener('error', () => video.classList.remove('is-playing'));
    video.src = './images/avatar/salut.mp4';
    video.autoplay = true;
  }
  page.querySelectorAll('[data-count]').forEach((node) => (node.textContent = games.length));
  const last = games.find((game) => game.id === lastGameId);
  if (last) {
    const resume = button('btn-secondary hero-btn-secondary', 'Reprendre ' + last.name);
    resume.addEventListener('click', () => onGameSelect(last.id));
    page.querySelector('.hero-actions').append(resume);
  }
  page.querySelector('#theme-mode-btn').addEventListener('click', onThemeMode);
  page
    .querySelector('#avatar-changelog')
    .addEventListener('click', () =>
      showInfo(
        'Nouveautés',
        'La borne d’arcade et les records locaux sont de retour. Retrouvez votre dernier jeu depuis l’accueil et jouez hors ligne après le premier chargement.'
      )
    );

  const featured = games.find((game) => game.id === 'tetris') || games[0];
  page.querySelector('#featured-title').textContent = featured.name;
  page.querySelector('.featured-description').textContent = featured.description;
  page.querySelectorAll('[data-mode]').forEach((node) => (node.textContent = featured.difficulty));
  page.querySelector('[data-icon]').textContent = featured.icon;
  page.querySelector('[data-record]').textContent = getRecord(featured.id) ?? 'À établir';
  const play = page.querySelector('.featured-cta');
  play.setAttribute('aria-label', 'Jouer à ' + featured.name);
  play.addEventListener('click', () => onGameSelect(featured.id));

  const grid = page.querySelector('.games-grid');
  for (const game of games) {
    const card = cloneTemplate('card-template');
    card.dataset.id = game.id;
    card.querySelector('.game-icon').textContent = game.icon;
    card.querySelector('h3').textContent = game.name;
    card.querySelector('p').textContent = game.description;
    card.querySelector('.difficulty').textContent = game.difficulty;
    const record = getRecord(game.id);
    if (record !== null) {
      const badge = document.createElement('span');
      badge.className = 'hs-badge';
      badge.textContent = '⭐ ' + record;
      badge.title = 'Record local';
      card.append(badge);
    }
    const handle = card.querySelector('.drag-handle');
    handle.setAttribute('aria-label', 'Réorganiser ' + game.name);
    handle.title = 'Glisser, utiliser les flèches ou cliquer pour placer en premier';
    const launch = card.querySelector('.game-cta');
    launch.setAttribute('aria-label', 'Lancer le jeu ' + game.name);
    launch.addEventListener('click', () => onGameSelect(game.id));
    grid.append(card);
  }
  enableSorting(grid, onOrder);
  return page;
}

export function createGameView({ onHome }) {
  const view = document.createElement('section');
  view.className = 'game-view';
  const back = button('btn-secondary game-back-button', '← Retour', { 'aria-label': "Retour à l'accueil" });
  back.addEventListener('click', onHome);
  const mount = document.createElement('div');
  mount.id = 'game-mount';
  mount.dataset.role = 'game-mount';
  view.append(back, mount);
  return { view, mount };
}
