const DEFAULT_PREFIX = 'arcade_v2';

export function createStorage(prefix = DEFAULT_PREFIX, backend = window.localStorage) {
  const key = (name) => `${prefix}_${name}`;
  return {
    prefix,
    get(name, fallback = null) {
      try {
        const raw = backend.getItem(key(name));
        if (raw === null) return fallback;
        return JSON.parse(raw);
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
