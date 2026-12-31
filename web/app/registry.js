const registryUrl = new URL('./game-registry.json', import.meta.url);

export async function loadRegistry() {
  const response = await fetch(registryUrl, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`Registre indisponible (${response.status})`);
  const games = await response.json();
  validateRegistry(games);
  return games;
}

export function validateRegistry(games) {
  if (!Array.isArray(games) || games.length === 0) throw new Error('Le registre doit contenir au moins un jeu.');
  const ids = new Set();
  for (const game of games) {
    if (!game || !/^[a-z0-9-]+$/.test(game.id)) throw new Error('Identifiant de jeu invalide.');
    if (ids.has(game.id)) throw new Error(`Identifiant dupliqué : ${game.id}`);
    ids.add(game.id);
    for (const field of ['name', 'icon', 'description', 'module', 'stylesheet', 'testId']) {
      if (typeof game[field] !== 'string' || !game[field].trim())
        throw new Error(`Champ manquant : ${game.id}.${field}`);
    }
    if (!Array.isArray(game.assets)) throw new Error(`Assets invalides : ${game.id}`);
  }
  return games;
}

export function findGame(games, id) {
  return games.find((game) => game.id === id) || null;
}
