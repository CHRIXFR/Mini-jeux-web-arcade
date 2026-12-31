const FLEET = [
  { name: 'Porte-avions', size: 5 },
  { name: 'Croiseur', size: 4 },
  { name: 'Contre-torpilleur', size: 3 },
  { name: 'Sous-marin', size: 3 },
  { name: 'Torpilleur', size: 2 },
];
const SIZE = 10;
const coordinate = (index) => `${String.fromCharCode(65 + Math.floor(index / SIZE))}${(index % SIZE) + 1}`;
const createBoard = () => ({ ships: [], shots: new Set() });

function placement(board, start, size, vertical) {
  const row = Math.floor(start / SIZE);
  const col = start % SIZE;
  if ((vertical ? row : col) + size > SIZE) return null;
  const cells = Array.from({ length: size }, (_, i) => start + i * (vertical ? SIZE : 1));
  return board.ships.some((ship) => ship.cells.some((cell) => cells.includes(cell))) ? null : cells;
}

function randomFleet() {
  const board = createBoard();
  for (const ship of FLEET) {
    let cells;
    do {
      cells = placement(board, Math.floor(Math.random() * 100), ship.size, Math.random() < 0.5);
    } while (!cells);
    board.ships.push({ ...ship, cells });
  }
  return board;
}

function shotResult(board, cell) {
  if (board.shots.has(cell)) return null;
  board.shots.add(cell);
  const ship = board.ships.find((item) => item.cells.includes(cell));
  const sunk = ship && ship.cells.every((index) => board.shots.has(index));
  return { ship, sunk, won: board.ships.every((item) => item.cells.every((index) => board.shots.has(index))) };
}

class NavalGame {
  constructor(root, services) {
    this.root = root;
    this.services = services;
    this.timer = null;
    this.paused = false;
    root.innerHTML =
      '<div class="bn-shell"><div id="bn-topbar"></div><main id="bn-content" class="bn-content"></main></div>';
    this.content = root.querySelector('#bn-content');
    services.topbar.render('#bn-topbar', {
      id: 'bn-topbar',
      icon: '🚢',
      title: 'Bataille navale',
      statLabel: 'Partie',
      statValue: 'Préparation',
    });
    this.content.addEventListener('click', (event) => this.handleClick(event));
    this.startScreen();
  }

  startScreen() {
    clearTimeout(this.timer);
    this.phase = 'idle';
    this.content.innerHTML = '<p class="bn-intro">Préparez votre flotte et prenez la mer.</p>';
    this.services.modal.start({
      title: 'Bataille navale',
      icon: '🚢',
      description: 'Placez vos cinq navires, puis trouvez et coulez toute la flotte adverse.',
      controls: [
        { icon: '🎯', desktop: 'Un tir par joueur à chaque tour.' },
        { icon: '👥', desktop: 'À deux, passez l’appareil à chaque changement de joueur.' },
      ],
      difficulty: {
        options: [
          { value: 'solo', label: 'Contre l’ordinateur' },
          { value: 'duo', label: '2 joueurs' },
        ],
        default: 'solo',
      },
      onStart: (mode) => this.newGame(mode),
      onQuit: () => this.services.router.navigateHome(),
    });
  }

  newGame(mode) {
    clearTimeout(this.timer);
    this.mode = mode;
    this.boards = [createBoard(), mode === 'solo' ? randomFleet() : createBoard()];
    this.player = 0;
    this.aiHits = new Set();
    this.vertical = false;
    this.phase = 'placement';
    this.message = 'Choisissez une case pour placer votre premier navire.';
    this.render();
  }

  playerName(index) {
    return index === 1 && this.mode === 'solo' ? 'Ordinateur' : `Joueur ${index + 1}`;
  }

  handleClick(event) {
    const button = event.target.closest('button');
    if (!button || !this.content.contains(button) || this.paused) return;
    const action = button.dataset.action;
    if (action === 'restart') return this.startScreen();
    if (action === 'pass' && this.phase === 'result') {
      this.player = 1 - this.player;
      return this.handoff('battle');
    }
    if (action === 'ready' && this.phase === 'handoff') {
      this.phase = this.nextPhase;
      this.message =
        this.phase === 'placement'
          ? 'Placez vos navires à l’abri des regards.'
          : 'Choisissez une case sur la grille adverse.';
      return this.render();
    }
    if (this.phase === 'placement') {
      const board = this.boards[this.player];
      if (action === 'rotate') this.vertical = !this.vertical;
      if (action === 'random') this.boards[this.player] = randomFleet();
      if (action === 'clear') this.boards[this.player] = createBoard();
      if (action === 'place' && board.ships.length < FLEET.length) {
        const ship = FLEET[board.ships.length];
        const cells = placement(board, Number(button.dataset.cell), ship.size, this.vertical);
        if (cells) {
          board.ships.push({ ...ship, cells });
          this.message = `${ship.name} placé. ${board.ships.length === FLEET.length ? 'Votre flotte est prête.' : 'Placez le navire suivant.'}`;
        } else this.message = 'Placement impossible : vérifiez les limites et les autres navires.';
      }
      if (action === 'confirm' && board.ships.length === FLEET.length) {
        if (this.mode === 'duo' && this.player === 0) {
          this.player = 1;
          return this.handoff('placement');
        }
        this.player = 0;
        if (this.mode === 'duo') return this.handoff('battle');
        this.phase = 'battle';
        this.message = 'Choisissez une case sur la grille adverse.';
      }
      this.render();
    } else if (this.phase === 'battle' && action === 'fire' && !(this.mode === 'solo' && this.player === 1)) {
      this.fire(Number(button.dataset.cell));
    }
  }

  handoff(nextPhase) {
    this.phase = 'handoff';
    this.nextPhase = nextPhase;
    this.render();
    this.content.querySelector('[data-action="ready"]')?.focus();
  }

  fire(cell) {
    const target = this.boards[1 - this.player];
    const result = shotResult(target, cell);
    if (!result) return;
    if (this.mode === 'solo' && this.player === 1 && result.ship) {
      this.aiHits.add(cell);
      if (result.sunk) result.ship.cells.forEach((index) => this.aiHits.delete(index));
    }
    const outcome = result.sunk ? `Coulé : ${result.ship.name} !` : result.ship ? 'Touché !' : 'À l’eau.';
    this.message = `${this.playerName(this.player)} tire en ${coordinate(cell)} : ${outcome}`;
    if (result.won) {
      this.phase = 'finished';
      this.message = `${this.playerName(this.player)} remporte la partie ! Toute la flotte adverse est coulée.`;
      this.render();
      return;
    }
    if (this.mode === 'duo') {
      this.phase = 'result';
      return this.render();
    }
    this.player = 1 - this.player;
    this.render();
    if (this.player === 1) this.scheduleComputer();
  }

  scheduleComputer() {
    clearTimeout(this.timer);
    if (this.paused || this.phase !== 'battle' || this.player !== 1) return;
    this.timer = setTimeout(() => {
      const board = this.boards[0];
      const candidates = [];
      // L'ordinateur ne connaît que les tirs déjà effectués et leurs résultats.
      for (const cell of this.aiHits) {
        for (const [dr, dc] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ]) {
          const row = Math.floor(cell / SIZE) + dr;
          const col = (cell % SIZE) + dc;
          if (row >= 0 && row < SIZE && col >= 0 && col < SIZE && !board.shots.has(row * SIZE + col))
            candidates.push(row * SIZE + col);
        }
      }
      const available = candidates.length
        ? candidates
        : Array.from({ length: 100 }, (_, i) => i).filter((i) => !board.shots.has(i));
      this.fire(available[Math.floor(Math.random() * available.length)]);
    }, 500);
  }

  grid(board, kind) {
    const isTarget = kind === 'target';
    let html = '<div class="bn-grid" role="group" aria-label="' + (isTarget ? 'Grille adverse' : 'Votre grille') + '">';
    html += '<span class="bn-axis" aria-hidden="true"></span>';
    for (let col = 1; col <= SIZE; col++) html += `<span class="bn-axis" aria-hidden="true">${col}</span>`;
    for (let row = 0; row < SIZE; row++) {
      html += `<span class="bn-axis" aria-hidden="true">${String.fromCharCode(65 + row)}</span>`;
      for (let col = 0; col < SIZE; col++) {
        const cell = row * SIZE + col;
        const ship = board.ships.find((item) => item.cells.includes(cell));
        const hit = board.shots.has(cell);
        const visibleShip = ship && (!isTarget || hit);
        const state = hit ? (ship ? 'hit' : 'miss') : visibleShip ? 'ship' : 'water';
        const label = hit ? (ship ? 'touché' : 'à l’eau') : visibleShip ? ship.name : 'inconnue';
        const action =
          this.phase === 'placement' && !isTarget
            ? 'place'
            : isTarget && this.phase === 'battle' && (this.player === 0 || this.mode === 'duo')
              ? 'fire'
              : '';
        const disabled = !action || (isTarget && hit) || (action === 'place' && board.ships.length === FLEET.length);
        html += `<button type="button" class="bn-cell bn-${state}" data-action="${action}" data-cell="${cell}" aria-label="${coordinate(cell)}, ${label}" ${disabled ? 'disabled' : ''}>${hit ? (ship ? '×' : '•') : ''}</button>`;
      }
    }
    return html + '</div>';
  }

  render() {
    this.services.topbar.update(
      'bn-topbar',
      this.phase === 'placement'
        ? 'Placement'
        : this.phase === 'finished'
          ? 'Partie terminée'
          : this.phase === 'handoff'
            ? 'Relais'
            : 'Combat'
    );
    if (this.phase === 'handoff') {
      this.content.innerHTML = `<section class="bn-handoff" aria-labelledby="bn-handoff-title"><span class="bn-eyebrow">Changement de joueur</span><h1 id="bn-handoff-title">Au tour de ${this.playerName(this.player)}</h1><p>Passez l’appareil sans montrer votre écran à l’adversaire.</p><button class="btn-primary" data-action="ready">Je suis prêt</button></section>`;
      return;
    }
    const viewer = this.mode === 'solo' ? 0 : this.player;
    const board = this.boards[viewer];
    if (this.phase === 'placement') {
      const next = FLEET[board.ships.length];
      this.content.innerHTML = `<header class="bn-heading"><div><span class="bn-eyebrow">Préparation · ${this.playerName(this.player)}</span><h1>Placez votre flotte</h1><p>Cinq navires, une seule mission.</p></div><button class="btn-secondary" data-action="restart">Nouvelle partie</button></header>
        <p class="bn-status" role="status">${this.message}</p><div class="bn-layout"><section class="bn-board-panel"><div class="bn-board-heading"><h2>Votre flotte</h2><span>${board.ships.length} / 5 navires</span></div>${this.grid(board, 'own')}</section>
        <aside class="bn-sidebar"><span class="bn-eyebrow">Prochain navire</span><h2>${next ? next.name : 'Flotte prête'}</h2><p>${next ? `${next.size} cases · ${this.vertical ? 'vertical' : 'horizontal'}` : 'Tout est en place.'}</p><div class="bn-actions"><button class="btn-secondary" data-action="rotate">Pivoter : ${this.vertical ? 'vertical' : 'horizontal'}</button><button class="btn-secondary" data-action="random">Placement aléatoire</button><button class="btn-secondary" data-action="clear">Effacer la flotte</button><button class="btn-primary" data-action="confirm" ${next ? 'disabled' : ''}>Confirmer la flotte</button></div><p class="bn-note">Les navires peuvent se toucher, mais ne peuvent pas se chevaucher.</p></aside></div>`;
    } else {
      const target = this.boards[1 - viewer];
      const own = this.boards[viewer];
      this.content.innerHTML = `<header class="bn-heading"><div><span class="bn-eyebrow">${this.mode === 'solo' ? 'Contre l’ordinateur' : 'Duel local'} · ${this.phase === 'finished' ? 'Fin de partie' : `Tour de ${this.playerName(this.player)}`}</span><h1>${this.phase === 'finished' ? 'Partie terminée' : 'À l’attaque'}</h1><p>Un tir par tour. Coulez les cinq navires adverses.</p></div><button class="btn-secondary" data-action="restart">Nouvelle partie</button></header><p class="bn-status" role="status">${this.message}</p>${this.phase === 'result' ? '<button class="btn-primary bn-pass" data-action="pass">Passer au joueur suivant</button>' : ''}<div class="bn-battle"><section class="bn-board-panel"><div class="bn-board-heading"><h2>Grille adverse</h2><span>Vos tirs</span></div>${this.grid(target, 'target')}</section><section class="bn-board-panel"><div class="bn-board-heading"><h2>Votre flotte</h2><span>Les tirs reçus</span></div>${this.grid(own, 'own')}</section></div><p class="bn-legend"><span>■ Navire</span><span>× Touché</span><span>• À l’eau</span></p>`;
    }
  }

  pause() {
    this.paused = true;
    clearTimeout(this.timer);
  }
  resume() {
    this.paused = false;
    if (this.mode === 'solo' && this.player === 1) this.scheduleComputer();
  }
  destroy() {
    clearTimeout(this.timer);
    this.root.replaceChildren();
  }
}

export function mount({ root, services }) {
  const game = new NavalGame(root, services);
  return { pause: () => game.pause(), resume: () => game.resume(), destroy: () => game.destroy() };
}
