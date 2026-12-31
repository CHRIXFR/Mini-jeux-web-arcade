const COLORS = [
  { id: 'rouge', name: 'Rouge', symbol: 'R' },
  { id: 'bleu', name: 'Bleu', symbol: 'B' },
  { id: 'vert', name: 'Vert', symbol: 'V' },
  { id: 'jaune', name: 'Jaune', symbol: 'J' },
  { id: 'violet', name: 'Violet', symbol: 'Vi' },
  { id: 'orange', name: 'Orange', symbol: 'O' },
];
const CODE_SIZE = 4;
const MAX_ATTEMPTS = 10;

export function scoreGuess(secret, guess) {
  let exact = 0;
  const remainingSecret = [];
  const remainingGuess = [];
  secret.forEach((color, index) => {
    if (color === guess[index]) exact += 1;
    else {
      remainingSecret.push(color);
      remainingGuess.push(guess[index]);
    }
  });
  let misplaced = 0;
  for (const color of remainingGuess) {
    const index = remainingSecret.indexOf(color);
    if (index !== -1) {
      misplaced += 1;
      remainingSecret.splice(index, 1);
    }
  }
  return { exact, misplaced };
}

const findColor = (id) => COLORS.find((color) => color.id === id);
const blankCode = () => Array(CODE_SIZE).fill(null);
const randomCode = () => Array.from({ length: CODE_SIZE }, () => COLORS[Math.floor(Math.random() * COLORS.length)].id);

class Mastermind {
  constructor(root, services) {
    this.root = root;
    this.services = services;
    this.paused = false;
    root.innerHTML = '<div class="mmind-shell"><div id="mmind-topbar"></div><main class="mmind-content"></main></div>';
    this.content = root.querySelector('.mmind-content');
    services.topbar.render('#mmind-topbar', {
      id: 'mastermind-topbar',
      icon: '🎯',
      title: 'Mastermind',
      statLabel: 'Essais',
      statValue: '0 / 10',
    });
    this.content.addEventListener('click', (event) => this.onClick(event));
    this.startScreen();
  }

  startScreen() {
    this.phase = 'idle';
    this.content.innerHTML = '<p class="mmind-intro">Prêt à déchiffrer le code ?</p>';
    this.services.modal.start({
      title: 'Mastermind',
      icon: '🎯',
      description: 'Trouvez les quatre couleurs secrètes en dix essais. Une couleur peut apparaître plusieurs fois.',
      controls: [
        { icon: '●', desktop: 'Bien placé : bonne couleur à la bonne position.' },
        { icon: '○', desktop: 'Mal placé : bonne couleur à une autre position.' },
      ],
      difficulty: {
        options: [
          { value: 'solo', label: 'Solo' },
          { value: 'duo', label: '2 joueurs' },
        ],
        default: 'solo',
      },
      onStart: (mode) => this.newGame(mode),
      onQuit: () => this.services.router.navigateHome(),
    });
  }

  newGame(mode) {
    this.mode = mode === 'duo' ? 'duo' : 'solo';
    this.secret = this.mode === 'solo' ? randomCode() : null;
    this.draft = blankCode();
    this.activeSlot = 0;
    this.attempts = [];
    this.phase = this.mode === 'duo' ? 'setup' : 'playing';
    this.message =
      this.phase === 'setup' ? 'Joueur 1, composez votre code à l’abri des regards.' : 'Composez votre premier essai.';
    this.render();
  }

  onClick(event) {
    const button = event.target.closest('button');
    if (!button || !this.content.contains(button) || this.paused) return;
    const action = button.dataset.action;
    if (action === 'restart') return this.startScreen();
    if (action === 'ready' && this.phase === 'handoff') {
      this.phase = 'playing';
      this.message = 'Joueur 2, décodez la combinaison secrète.';
      this.render();
      this.content.querySelector('[data-action="slot"]')?.focus();
      return;
    }
    if (this.phase !== 'setup' && this.phase !== 'playing') return;
    if (action === 'slot') {
      this.activeSlot = Number(button.dataset.index);
      this.render();
      this.content.querySelector(`[data-action="slot"][data-index="${this.activeSlot}"]`)?.focus();
      return;
    }
    if (action === 'color') {
      const color = button.dataset.color;
      this.draft[this.activeSlot] = color;
      const next = this.draft.findIndex((value, index) => index > this.activeSlot && value === null);
      const firstEmpty = this.draft.indexOf(null);
      if (next !== -1) this.activeSlot = next;
      else if (firstEmpty !== -1) this.activeSlot = firstEmpty;
      this.render();
      this.content.querySelector(`[data-action="color"][data-color="${color}"]`)?.focus();
      return;
    }
    if (action === 'clear') {
      this.draft = blankCode();
      this.activeSlot = 0;
      this.message = 'La combinaison a été effacée.';
      this.render();
      this.content.querySelector('[data-action="slot"]')?.focus();
      return;
    }
    if (action === 'submit' && this.draft.every(Boolean)) {
      if (this.phase === 'setup') {
        this.secret = [...this.draft];
        this.draft = blankCode();
        this.activeSlot = 0;
        this.phase = 'handoff';
        this.render();
        this.content.querySelector('[data-action="ready"]')?.focus();
      } else {
        const score = scoreGuess(this.secret, this.draft);
        this.attempts.push({ colors: [...this.draft], ...score });
        this.draft = blankCode();
        this.activeSlot = 0;
        if (score.exact === CODE_SIZE) {
          this.phase = 'won';
          this.message = `Bravo ! Code trouvé en ${this.attempts.length} ${this.attempts.length === 1 ? 'essai' : 'essais'}.`;
        } else if (this.attempts.length === MAX_ATTEMPTS) {
          this.phase = 'lost';
          this.message = 'Les dix essais sont utilisés. Voici la combinaison secrète.';
        } else {
          this.message = `${score.exact} bien placé${score.exact > 1 ? 's' : ''}, ${score.misplaced} mal placé${score.misplaced > 1 ? 's' : ''}.`;
        }
        this.render();
        this.content
          .querySelector(this.phase === 'playing' ? '[data-action="slot"]' : '[data-action="restart"]')
          ?.focus();
      }
    }
  }

  token(id, extra = '') {
    const color = findColor(id);
    return `<span class="mmind-token ${color ? `mmind-${color.id}` : 'mmind-empty'} ${extra}" aria-hidden="true">${color ? color.symbol : '·'}</span>`;
  }

  render() {
    this.services.topbar.update('mastermind-topbar', `${this.attempts?.length || 0} / ${MAX_ATTEMPTS}`);
    if (this.phase === 'handoff') {
      this.content.innerHTML = `<section class="mmind-handoff" aria-labelledby="mmind-handoff-title"><span class="mmind-kicker">Changement de joueur</span><h1 id="mmind-handoff-title">À vous, joueur 2</h1><p>Le code est caché. Passez l’appareil au joueur qui va le deviner.</p><button class="btn-primary" data-action="ready">Je suis prêt</button></section>`;
      return;
    }
    const setup = this.phase === 'setup';
    const finished = this.phase === 'won' || this.phase === 'lost';
    const heading = setup
      ? 'Créez le code secret'
      : finished
        ? this.phase === 'won'
          ? 'Code déchiffré !'
          : 'Partie terminée'
        : 'Déchiffrez le code';
    const kicker = setup
      ? 'Joueur 1 · Code secret'
      : this.mode === 'duo'
        ? 'Joueur 2 · Décodeur'
        : 'Solo · Code secret';
    const slots = this.draft
      .map((id, index) => {
        const name = id ? findColor(id).name : 'vide';
        return `<button type="button" class="mmind-slot ${this.activeSlot === index ? 'is-selected' : ''}" data-action="slot" data-index="${index}" aria-label="Position ${index + 1}, ${name}" aria-pressed="${this.activeSlot === index}">${this.token(id)}</button>`;
      })
      .join('');
    const palette = COLORS.map(
      (color) =>
        `<button type="button" data-action="color" data-color="${color.id}" aria-label="Choisir ${color.name}">${this.token(color.id)}<span>${color.name}</span></button>`
    ).join('');
    const history = this.attempts
      .map((attempt, index) => {
        const names = attempt.colors.map((id) => findColor(id).name).join(', ');
        return `<li class="mmind-history-row" aria-label="Essai ${index + 1} : ${names}. ${attempt.exact} bien placé${attempt.exact > 1 ? 's' : ''}, ${attempt.misplaced} mal placé${attempt.misplaced > 1 ? 's' : ''}."><span class="mmind-row-number">${String(index + 1).padStart(2, '0')}</span><span class="mmind-history-tokens">${attempt.colors.map((id) => this.token(id)).join('')}</span><span class="mmind-feedback"><span><b>● ${attempt.exact}</b> bien placé${attempt.exact > 1 ? 's' : ''}</span><span><b>○ ${attempt.misplaced}</b> mal placé${attempt.misplaced > 1 ? 's' : ''}</span></span></li>`;
      })
      .reverse()
      .join('');
    this.content.innerHTML = `<header class="mmind-heading"><div><span class="mmind-kicker">${kicker}</span><h1>${heading}</h1><p>${setup ? 'Choisissez quatre couleurs, sans les montrer au joueur 2.' : 'Quatre positions. Dix essais pour trouver la combinaison.'}</p></div><button class="btn-secondary" data-action="restart">Nouvelle partie</button></header>
      <p class="mmind-status" role="status" aria-live="polite">${this.message}</p>
      <div class="mmind-layout"><section class="mmind-workspace" aria-labelledby="mmind-workspace-title">
        ${finished ? `<div class="mmind-secret"><h2 id="mmind-workspace-title" class="mmind-kicker">Combinaison secrète</h2><div class="mmind-secret-row" role="group" aria-label="Combinaison secrète : ${this.secret.map((id) => findColor(id).name).join(', ')}">${this.secret.map((id) => this.token(id)).join('')}</div><button class="btn-primary" data-action="restart">Rejouer</button></div>` : `<div class="mmind-row-heading"><div><span class="mmind-kicker">${setup ? 'Votre code' : `Essai ${this.attempts.length + 1} / ${MAX_ATTEMPTS}`}</span><h2 id="mmind-workspace-title">${setup ? 'Composez en secret' : 'Votre proposition'}</h2></div><span class="mmind-counter">${this.draft.filter(Boolean).length} / 4</span></div><div class="mmind-slots" role="group" aria-label="Positions de la combinaison">${slots}</div><p class="mmind-hint">Sélectionnez une position puis une couleur. Les doublons sont autorisés.</p><div class="mmind-palette" role="group" aria-label="Choisir une couleur">${palette}</div><div class="mmind-actions"><button class="btn-secondary" data-action="clear">Effacer</button><button class="btn-primary" data-action="submit" ${this.draft.some((color) => !color) ? 'disabled' : ''}>${setup ? 'Cacher le code' : 'Valider l’essai'}</button></div>`}
      </section><aside class="mmind-side"><span class="mmind-kicker">Comment lire les indices</span><h2>Chaque pion compte.</h2><p><strong>● Bien placé</strong><br>La couleur et la position sont correctes.</p><p><strong>○ Mal placé</strong><br>La couleur existe dans le code, à une autre position.</p><p class="mmind-side-note">Chaque couleur du code ne peut être comptée qu’une fois. Les indices ne correspondent pas à l’ordre des pions.</p></aside></div>
      ${!setup ? `<section class="mmind-history" aria-labelledby="mmind-history-title"><div class="mmind-history-heading"><div><span class="mmind-kicker">Journal de décryptage</span><h2 id="mmind-history-title">Vos essais</h2></div><span>${this.attempts.length} / ${MAX_ATTEMPTS}</span></div>${history ? `<ol class="mmind-history-list">${history}</ol>` : '<p class="mmind-history-empty">Vos indices apparaîtront ici après votre premier essai.</p>'}</section>` : ''}`;
  }

  pause() {
    this.paused = true;
  }
  resume() {
    this.paused = false;
  }
  destroy() {
    this.root.replaceChildren();
  }
}

export function mount({ root, services }) {
  const game = new Mastermind(root, services);
  return { pause: () => game.pause(), resume: () => game.resume(), destroy: () => game.destroy() };
}
