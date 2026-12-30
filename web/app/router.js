export function parseHash(hash = window.location.hash) {
  const value = String(hash || '').replace(/^#/, '');
  if (value === '' || value === '/') return { name: 'home' };
  const match = value.match(/^\/jeu\/([a-z0-9-]+)$/);
  if (match) return { name: 'game', id: match[1] };
  return { name: 'invalid', value };
}

export function createRouter(onRoute) {
  let started = false;
  const handleChange = () => onRoute(parseHash());
  return {
    start() {
      if (started) return;
      started = true;
      window.addEventListener('hashchange', handleChange);
      handleChange();
    },
    stop() {
      window.removeEventListener('hashchange', handleChange);
      started = false;
    },
    navigateHome() {
      if (window.location.hash !== '#/') window.location.hash = '#/';
      else handleChange();
    },
    navigateGame(id) {
      const next = `#/jeu/${encodeURIComponent(id)}`;
      if (window.location.hash !== next) window.location.hash = next;
      else handleChange();
    },
    parse: parseHash,
  };
}
