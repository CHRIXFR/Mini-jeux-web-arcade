const DEFAULT_PREFIX = 'arcade_v2';

export function createStorage(prefix = DEFAULT_PREFIX, backend = window.localStorage) {
  const key = (name) => `${prefix}_${name}`;
  return {
    prefix,
    get(name, fallback = null, { rawText = false } = {}) {
      try {
        const raw = backend.getItem(key(name));
        if (raw === null) return fallback;
        return rawText ? raw : JSON.parse(raw);
      } catch (_error) {
        return fallback;
      }
    },
    set(name, value) {
      backend.setItem(key(name), JSON.stringify(value));
      return value;
    },
    remove(name) {
      backend.removeItem(key(name));
    },
    has(name) {
      return backend.getItem(key(name)) !== null;
    },
  };
}

// L'ancien site reste en lecture seule. La v2 conserve ses propres clés.
export function createCatalogue(storage, previous = createStorage('arcade')) {
  const legacyId = (id) => (id === 'pendu' ? 'hangman' : id);
  function record(id) {
    const value = storage.get('hs_' + id) ?? previous.get('hs_' + legacyId(id));
    return Number.isFinite(value?.score) && value.score >= 0 ? value : null;
  }
  return {
    record,
    saveRecord(id, { score, scoreType = 'points' }) {
      if (!id || !Number.isFinite(score) || score < 0) return;
      const best = record(id);
      if (best && (scoreType === 'time' ? score >= best.score : score <= best.score)) return;
      storage.set('hs_' + id, { score, type: scoreType });
    },
    lastGame() {
      const id = storage.get('last-game') ?? previous.get('last_game', null, { rawText: true });
      return id === 'hangman' ? 'pendu' : id;
    },
    order(games) {
      const ids = storage.get('custom_order') ?? previous.get('custom_order');
      if (!Array.isArray(ids)) return games;
      const rank = (game) => {
        const index = ids.findIndex((id) => id === game.id || id === legacyId(game.id));
        return index === -1 ? ids.length : index;
      };
      return [...games].sort((a, b) => rank(a) - rank(b));
    },
  };
}
