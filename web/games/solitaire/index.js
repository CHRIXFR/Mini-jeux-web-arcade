const SUITS = [
  { id: 'pique', name: 'pique', symbol: '♠', color: 'black' },
  { id: 'coeur', name: 'cœur', symbol: '♥', color: 'red' },
  { id: 'trefle', name: 'trèfle', symbol: '♣', color: 'black' },
  { id: 'carreau', name: 'carreau', symbol: '♦', color: 'red' },
];
const suitFor = (id) => SUITS.find((suit) => suit.id === id);
const rankLabel = (rank) => ({ 1: 'A', 11: 'V', 12: 'D', 13: 'R' })[rank] || String(rank);
const rankName = (rank) => ({ 1: 'As', 11: 'Valet', 12: 'Dame', 13: 'Roi' })[rank] || String(rank);
const cardName = (card) => `${rankName(card.rank)} de ${suitFor(card.suit).name}`;
const clone = (value) => JSON.parse(JSON.stringify(value));

export class SolitaireGame {
  constructor(random = Math.random) {
    const deck = SUITS.flatMap((suit) =>
      Array.from({ length: 13 }, (_, index) => ({ suit: suit.id, rank: index + 1, faceUp: false }))
    );
    for (let index = deck.length - 1; index > 0; index--) {
      const selected = Math.floor(random() * (index + 1));
      [deck[index], deck[selected]] = [deck[selected], deck[index]];
    }
    const tableau = Array.from({ length: 7 }, () => []);
    tableau.forEach((column, index) => {
      for (let i = 0; i <= index; i++) {
        const card = deck.pop();
        card.faceUp = i === index;
        column.push(card);
      }
    });
    this.state = { stock: deck, waste: [], tableau, foundations: SUITS.map(() => []), moves: 0 };
    this.history = [];
  }

  pile(source) {
    if (source?.type === 'waste') return this.state.waste;
    if (source?.type === 'tableau' && Number.isInteger(source.column)) return this.state.tableau[source.column];
    if (source?.type === 'foundation' && Number.isInteger(source.column)) return this.state.foundations[source.column];
    return null;
  }

  selectedCards(source) {
    const pile = this.pile(source);
    if (!pile || !Number.isInteger(source.index) || source.index < 0 || source.index >= pile.length) return [];
    if (source.type !== 'tableau' && source.index !== pile.length - 1) return [];
    const cards = pile.slice(source.index);
    if (cards.some((card) => !card.faceUp)) return [];
    for (let i = 1; i < cards.length; i++) {
      if (cards[i - 1].rank !== cards[i].rank + 1 || suitFor(cards[i - 1].suit).color === suitFor(cards[i].suit).color)
        return [];
    }
    return cards;
  }

  canMove(source, destination) {
    if (!source || !destination || (source.type === destination.type && source.column === destination.column))
      return false;
    if (!['tableau', 'foundation'].includes(destination.type)) return false;
    const cards = this.selectedCards(source);
    const target = this.pile(destination);
    if (!cards.length || !target) return false;
    const card = cards[0];
    const top = target.at(-1);
    if (destination.type === 'foundation') {
      return cards.length === 1 && card.suit === SUITS[destination.column]?.id && card.rank === (top?.rank || 0) + 1;
    }
    if (!top) return card.rank === 13;
    return top.faceUp && top.rank === card.rank + 1 && suitFor(top.suit).color !== suitFor(card.suit).color;
  }

  remember() {
    this.history.push(clone(this.state));
  }

  move(source, destination) {
    if (!this.canMove(source, destination)) return false;
    this.remember();
    const from = this.pile(source);
    const to = this.pile(destination);
    to.push(...from.splice(source.index));
    if (source.type === 'tableau' && from.length) from.at(-1).faceUp = true;
    this.state.moves++;
    return true;
  }

  draw() {
    const { stock, waste } = this.state;
    if (!stock.length && !waste.length) return false;
    this.remember();
    if (stock.length) {
      const card = stock.pop();
      card.faceUp = true;
      waste.push(card);
    } else {
      while (waste.length) {
        const card = waste.pop();
        card.faceUp = false;
        stock.push(card);
      }
    }
    this.state.moves++;
    return true;
  }

  undo() {
    if (!this.history.length) return false;
    this.state = this.history.pop();
    return true;
  }

  get won() {
    return this.state.foundations.every((pile) => pile.length === 13);
  }
}

class SolitaireUI {
  constructor(root, services) {
    this.root = root;
    this.services = services;
    this.paused = false;
    root.innerHTML = '<div class="sol-shell"><div id="sol-topbar"></div><main class="sol-content"></main></div>';
    this.content = root.querySelector('.sol-content');
    services.topbar.render('#sol-topbar', {
      id: 'solitaire-topbar',
      icon: '♠️',
      title: 'Solitaire',
      statLabel: 'Coups',
      statValue: '0',
    });
    this.content.addEventListener('click', (event) => this.onClick(event));
    this.startScreen();
  }

  startScreen() {
    this.content.innerHTML = '<p>Préparez votre partie de Solitaire.</p>';
    this.services.modal.start({
      title: 'Solitaire',
      icon: '♠️',
      description: 'Rangez les 52 cartes dans les fondations, de l’as au roi et par enseigne.',
      controls: [
        { icon: '👆', desktop: 'Sélectionnez une carte ou une suite, puis sa destination.' },
        { icon: '♣', desktop: 'Dans les colonnes : ordre décroissant et couleurs alternées.' },
        { icon: '↻', desktop: 'La pioche se retourne autant de fois que nécessaire.' },
      ],
      difficulty: { options: [{ value: 'classic', label: 'Pioche à 1 carte' }], default: 'classic' },
      onStart: () => this.newGame(),
      onQuit: () => this.services.router.navigateHome(),
    });
  }

  newGame() {
    this.game = new SolitaireGame();
    this.selection = null;
    this.message = 'Sélectionnez une carte puis sa destination, ou tirez une carte de la pioche.';
    this.render();
  }

  pick(source) {
    const cards = this.game.selectedCards(source);
    if (!cards.length) return;
    if (
      this.selection &&
      this.selection.type === source.type &&
      this.selection.column === source.column &&
      this.selection.index === source.index
    ) {
      this.selection = null;
      this.message = 'Sélection annulée.';
    } else {
      this.selection = source;
      this.message = `${cardName(cards[0])} sélectionné${cards.length > 1 ? `, avec ${cards.length - 1} carte${cards.length > 2 ? 's' : ''}` : ''}. Choisissez une destination.`;
    }
    this.render();
    const selector =
      source.type === 'foundation'
        ? `[data-action="foundation"][data-column="${source.column}"]`
        : `[data-action="card"][data-type="${source.type}"][data-column="${source.column}"][data-index="${source.index}"]`;
    this.content.querySelector(selector)?.focus({ preventScroll: true });
  }

  moveTo(destination) {
    if (!this.selection || !this.game.canMove(this.selection, destination)) return false;
    const card = this.game.selectedCards(this.selection)[0];
    this.game.move(this.selection, destination);
    this.selection = null;
    this.message = this.game.won ? 'Bravo ! Les quatre fondations sont complètes.' : `${cardName(card)} déplacé.`;
    this.render();
    const selector =
      destination.type === 'foundation'
        ? `[data-action="foundation"][data-column="${destination.column}"]`
        : `.sol-column:nth-child(${destination.column + 1}) [data-action="card"]:last-child`;
    this.content.querySelector(selector)?.focus({ preventScroll: true });
    return true;
  }

  onClick(event) {
    const button = event.target.closest('button');
    if (!button || !this.content.contains(button) || this.paused) return;
    const action = button.dataset.action;
    if (action === 'restart') return this.startScreen();
    if (action === 'undo') {
      if (this.game.undo()) {
        this.selection = null;
        this.message = 'Dernier coup annulé.';
        this.render();
        const undo = this.content.querySelector('[data-action="undo"]');
        (undo.disabled ? this.content.querySelector('[data-action="stock"]') : undo)?.focus({ preventScroll: true });
      }
      return;
    }
    if (this.game.won) return;
    if (action === 'stock') {
      const wasEmpty = this.game.state.stock.length === 0;
      if (this.game.draw()) {
        this.selection = null;
        this.message = wasEmpty
          ? 'La défausse est replacée dans la pioche.'
          : `${cardName(this.game.state.waste.at(-1))} tiré.`;
        this.render();
        this.content.querySelector('[data-action="stock"]')?.focus();
      }
      return;
    }
    if (action === 'auto' && this.selection) {
      const index = SUITS.findIndex((_, column) => this.game.canMove(this.selection, { type: 'foundation', column }));
      if (index !== -1) this.moveTo({ type: 'foundation', column: index });
      return;
    }
    if (action === 'empty' || action === 'foundation') {
      const destination = { type: button.dataset.type, column: Number(button.dataset.column) };
      if (this.moveTo(destination)) return;
      const pile = this.game.pile(destination);
      if (destination.type === 'foundation' && pile?.length)
        return this.pick({ ...destination, index: pile.length - 1 });
      if (this.selection) {
        this.message = 'Déplacement impossible pour cette carte.';
        this.render();
        this.content
          .querySelector(`[data-action="${action}"][data-column="${destination.column}"]`)
          ?.focus({ preventScroll: true });
      }
      return;
    }
    if (action === 'card') {
      const source = {
        type: button.dataset.type,
        column: Number(button.dataset.column),
        index: Number(button.dataset.index),
      };
      const pile = this.game.pile(source);
      if (
        source.type === 'tableau' &&
        source.index === pile.length - 1 &&
        this.moveTo({ type: 'tableau', column: source.column })
      )
        return;
      this.pick(source);
    }
  }

  card(card, source, index, offset = null) {
    if (!card.faceUp)
      return `<div class="sol-card sol-card-back" style="--i:${offset}" role="img" aria-label="Carte cachée"></div>`;
    const suit = suitFor(card.suit);
    const selected =
      this.selection &&
      this.selection.type === source.type &&
      this.selection.column === source.column &&
      index >= this.selection.index;
    const style = offset === null ? '' : ` style="--i:${offset}"`;
    return `<button type="button" class="sol-card sol-card-face sol-${suit.color}${selected ? ' is-selected' : ''}" data-action="card" data-type="${source.type}" data-column="${source.column ?? 0}" data-index="${index}" aria-label="${cardName(card)}${selected ? ', sélectionné' : ''}"${style}><span class="sol-card-corner">${rankLabel(card.rank)}<span>${suit.symbol}</span></span><span class="sol-card-center" aria-hidden="true">${suit.symbol}</span></button>`;
  }

  render() {
    const { stock, waste, tableau, foundations, moves } = this.game.state;
    const canAuto =
      this.selection && SUITS.some((_, column) => this.game.canMove(this.selection, { type: 'foundation', column }));
    this.services.topbar.update('solitaire-topbar', moves);
    const stockText = stock.length
      ? `${stock.length} cartes dans la pioche`
      : waste.length
        ? 'Retourner la défausse'
        : 'Pioche vide';
    const foundationHtml = foundations
      .map((pile, column) => {
        const card = pile.at(-1);
        const suit = SUITS[column];
        const selected = this.selection?.type === 'foundation' && this.selection.column === column;
        return `<button type="button" class="sol-foundation ${card ? `sol-card-face sol-${suit.color}` : ''}${selected ? ' is-selected' : ''}" data-action="foundation" data-type="foundation" data-column="${column}" aria-label="Fondation ${suit.name}${card ? `, ${cardName(card)}${selected ? ', sélectionné' : ''}` : ', vide'}">${card ? `<span class="sol-card-corner">${rankLabel(card.rank)}<span>${suit.symbol}</span></span><span class="sol-card-center" aria-hidden="true">${suit.symbol}</span>` : `<span aria-hidden="true">${suit.symbol}</span>`}</button>`;
      })
      .join('');
    const tableauHtml = tableau
      .map(
        (pile, column) =>
          `<div class="sol-column" style="--count:${pile.length}" aria-label="Colonne ${column + 1}"><button type="button" class="sol-empty" data-action="empty" data-type="tableau" data-column="${column}" aria-label="Colonne ${column + 1}, emplacement vide" ${pile.length ? 'disabled' : ''}>${pile.length ? '' : 'R'}</button>${pile.map((card, index) => this.card(card, { type: 'tableau', column }, index, index)).join('')}</div>`
      )
      .join('');
    this.content.innerHTML = `<header class="sol-heading"><div><span class="sol-kicker">Klondike · 1 carte</span><h1>Solitaire</h1><p>Construisez les quatre fondations, de l’as au roi.</p></div><div class="sol-controls"><button class="btn-secondary" data-action="undo" ${this.game.history.length ? '' : 'disabled'}>Annuler</button><button class="btn-secondary" data-action="restart">Nouvelle partie</button></div></header>
      <p class="sol-status" role="status" aria-live="polite">${this.message}</p><div class="sol-board"><div class="sol-top-row"><div class="sol-draw-group"><div class="sol-pile"><span class="sol-pile-label">Pioche · ${stock.length}</span><button type="button" class="sol-stock ${stock.length ? 'has-cards' : ''}" data-action="stock" aria-label="${stockText}" ${!stock.length && !waste.length ? 'disabled' : ''}><span aria-hidden="true">${stock.length ? '◆' : '↻'}</span></button></div><div class="sol-pile sol-waste"><span class="sol-pile-label">Défausse</span>${waste.length ? this.card(waste.at(-1), { type: 'waste', column: 0 }, waste.length - 1) : '<span class="sol-placeholder" aria-label="Défausse vide"></span>'}</div></div><div class="sol-foundations" aria-label="Fondations">${foundationHtml}</div></div><div class="sol-tableau" aria-label="Colonnes de jeu">${tableauHtml}</div></div>
      <div class="sol-bottom"><button class="btn-secondary" data-action="auto" ${canAuto && !this.game.won ? '' : 'disabled'}>Vers les fondations</button><p>Colonnes : alternez rouge et noir en ordre décroissant. Un roi peut occuper une colonne vide.</p></div>`;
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
  const game = new SolitaireUI(root, services);
  return { pause: () => game.pause(), resume: () => game.resume(), destroy: () => game.destroy() };
}
