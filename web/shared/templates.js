function button(className, text, attributes = {}) {
  const node = document.createElement('button');
  node.className = className;
  node.type = 'button';
  node.textContent = text;
  Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
  return node;
}

export function createHome({ games, lastGameId, themeMode, onGameSelect, onThemeMode }) {
  const page = document.createElement('section');
  page.id = 'home-page';
  page.className = 'view arcade-home';

  const hero = document.createElement('section');
  hero.className = 'hero';
  const heroCopy = document.createElement('div');
  const kicker = document.createElement('span');
  kicker.className = 'hero-kicker';
  kicker.textContent = 'Signal Arcade / 16 jeux';
  const title = document.createElement('h2');
  title.textContent = 'Une partie. Une pause. Un signal.';
  const text = document.createElement('p');
  text.textContent = 'Des jeux courts, accessibles et sans installation, pour faire une pause où que vous soyez.';
  const actions = document.createElement('div');
  actions.className = 'hero-actions';
  const discover = button('btn-primary hero-btn-primary', 'Découvrir les jeux →', { 'aria-label': 'Voir les jeux' });
  discover.addEventListener('click', () =>
    document.getElementById('games-grid-container')?.scrollIntoView({ behavior: 'smooth' })
  );
  const mode = button(
    'btn-secondary hero-theme-mode-btn',
    themeMode === 'random' ? 'Mode : Aléatoire' : 'Mode : Fixe',
    { 'aria-pressed': String(themeMode === 'random') }
  );
  mode.id = 'theme-mode-btn';
  mode.addEventListener('click', () => onThemeMode());
  actions.append(discover, mode);
  heroCopy.append(kicker, title, text, actions);
  const signal = document.createElement('div');
  signal.className = 'hero-signal';
  const count = document.createElement('strong');
  count.textContent = String(games.length).padStart(2, '0');
  const label = document.createElement('span');
  label.textContent = 'jeux prêts à jouer, en local et hors ligne.';
  signal.append(count, label);
  hero.append(heroCopy, signal);
  page.append(hero);

  const featured = games.find((game) => game.id === lastGameId) || games[0];
  const featuredSection = document.createElement('section');
  featuredSection.id = 'featured-game';
  featuredSection.className = 'featured-game';
  const featuredKicker = document.createElement('span');
  featuredKicker.className = 'section-kicker';
  featuredKicker.textContent = lastGameId ? 'Reprendre la session' : 'À la une';
  const featuredTitle = document.createElement('h2');
  featuredTitle.textContent = `${featured.icon} ${featured.name}`;
  const featuredText = document.createElement('p');
  featuredText.textContent = featured.description;
  const featuredAction = button('btn-primary featured-cta', lastGameId ? 'Reprendre →' : 'Jouer maintenant →', {
    'aria-label': `Jouer à ${featured.name}`,
  });
  featuredAction.addEventListener('click', () => onGameSelect(featured.id));
  featuredSection.append(featuredKicker, featuredTitle, featuredText, featuredAction);
  page.append(featuredSection);

  const catalogue = document.createElement('section');
  catalogue.id = 'games-grid-container';
  catalogue.className = 'catalogue-section';
  const heading = document.createElement('div');
  heading.className = 'section-heading';
  const headingCopy = document.createElement('div');
  const sectionKicker = document.createElement('span');
  sectionKicker.className = 'section-kicker';
  sectionKicker.textContent = 'Le catalogue';
  const sectionTitle = document.createElement('h2');
  sectionTitle.textContent = 'Choisissez votre rythme.';
  headingCopy.append(sectionKicker, sectionTitle);
  heading.append(headingCopy);
  const grid = document.createElement('div');
  grid.className = 'games-grid';
  games.forEach((game) => {
    const card = document.createElement('article');
    card.className = `game-card${game.id === featured.id ? ' is-featured' : ''}`;
    card.dataset.id = game.id;
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Lancer le jeu ${game.name}`);
    const icon = document.createElement('span');
    icon.className = 'game-card-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = game.icon;
    const name = document.createElement('h3');
    name.textContent = game.name;
    const description = document.createElement('p');
    description.textContent = game.description;
    const meta = document.createElement('span');
    meta.className = 'game-card-meta';
    meta.textContent = game.difficulty;
    card.append(icon, name, description, meta);
    const activate = (event) => {
      if (event.type === 'keydown' && !['Enter', ' '].includes(event.key)) return;
      event.preventDefault();
      onGameSelect(game.id);
    };
    card.addEventListener('click', activate);
    card.addEventListener('keydown', activate);
    grid.append(card);
  });
  catalogue.append(heading, grid);
  page.append(catalogue);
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
