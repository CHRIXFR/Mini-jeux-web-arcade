/**
 * Jeu Match-3
 * Logique avec Joyaux Spéciaux et Combos
 */

window.initMatch3 = function (container) {
    const game = new Match3Game(container);
    window._match3Game = game;
    window.arcade.registerGameCleanup(() => game.stop(), 'match-3');
    game.showStartScreen();
};

class Match3Game {
    constructor(container) {
        this.container = container;
        this.gridSize = 8;
        this.gemTypes = [
            { id: 0, icon: '💎', label: 'diamant' },
            { id: 1, icon: '🍎', label: 'pomme' },
            { id: 2, icon: '⭐', label: 'étoile' },
            { id: 3, icon: '🍀', label: 'trèfle' },
            { id: 4, icon: '🔥', label: 'flamme' },
            { id: 5, icon: '❄️', label: 'flocon' }
        ];
        this.grid = []; // Stocke { typeId, specialType }
        this.score = 0;
        this.moves = 20;
        this.selectedCell = null; // {r, c}
        this.isAnimating = false;
        this.comboStats = { line: 0, cross: 0, color: 0 };

        // Types Spéciaux :
        // null : normal
        // 'horizontal' : nettoie la ligne (combo 4)
        // 'vertical' : nettoie la colonne (combo 4)
        // 'cross' : nettoie ligne & colonne (combo 5)
        // 'color' : nettoie tous les joyaux de la même couleur (combo 6)
        // 'omega' : nettoie toute la grille (combinaison de 2 joyaux couleur)
    }

    showStartScreen() {
        const self = this;
        this.renderLayout();
        window.arcade.showStartModal({
            title: 'Match-3',
            icon: '💎',
            description: 'Alignez les gemmes pour exploser les scores !',
            controls: [
                { icon: '👆', desktop: 'Échangez deux gemmes adjacentes', mobile: 'Touchez pour échanger' },
                { icon: '💥', desktop: 'Alignez 4+ gemmes pour des combos spéciaux', mobile: 'Alignez 4+ pour des combos' }
            ],
            difficulty: {
                options: [
                    { value: 'easy', label: 'Facile' },
                    { value: 'medium', label: 'Moyen' },
                    { value: 'hard', label: 'Difficile' }
                ],
                default: 'medium'
            },
            onStart: function (diff) {
                self.difficulty = diff || 'medium';
                self.newGame();
            },
            onQuit: function () { window.arcade.renderHome(); }
        });
    }

    start() {
        this.renderLayout();
        this.newGame();
    }

    newGame() {
        this.score = 0;
        this.comboStats = { line: 0, cross: 0, color: 0 };

        // Configuration selon difficulté
        const moveConfigs = { 'easy': 30, 'medium': 20, 'hard': 15 };
        this.moves = moveConfigs[this.difficulty] || 20;

        const select = document.getElementById('jb-diff-select');
        if (select) select.value = this.difficulty;

        this.updateStats();
        this.generateInitialGrid();
        this.renderGrid();
        this.setStatus('Sélectionnez une gemme, puis une gemme adjacente.');
    }

    generateInitialGrid() {
        this.grid = Array(this.gridSize).fill().map(() => Array(this.gridSize).fill(null));

        for (let r = 0; r < this.gridSize; r++) {
            for (let c = 0; c < this.gridSize; c++) {
                let validIds = this.gemTypes.map(t => t.id);

                if (c >= 2 && this.grid[r][c - 1]?.typeId === this.grid[r][c - 2]?.typeId) {
                    validIds = validIds.filter(id => id !== this.grid[r][c - 1].typeId);
                }

                if (r >= 2 && this.grid[r - 1][c]?.typeId === this.grid[r - 2][c]?.typeId) {
                    validIds = validIds.filter(id => id !== this.grid[r - 1][c].typeId);
                }

                const typeId = validIds[Math.floor(Math.random() * validIds.length)];
                this.grid[r][c] = { typeId, special: null };
            }
        }
    }

    renderLayout() {
        this.container.innerHTML = `
            <div class="m3-playfield">
                <div id="m3-topbar"></div>

                <main id="m3-game" class="m3-game">
                    <header class="m3-session-header">
                        <div class="m3-session-heading">
                            <p class="m3-kicker">JEWEL / CASCADE PROTOCOL</p>
                            <div class="m3-title-row">
                                <h1>Construisez une cascade.</h1>
                                <span class="m3-grid-index">8 × 8</span>
                            </div>
                            <p class="m3-session-copy">Alignez trois gemmes ou plus. Les séries longues déclenchent des pièces spéciales.</p>
                        </div>
                        <div class="m3-session-readout">
                            <span class="m3-readout-label">Coups restants</span>
                            <strong id="jb-moves">20</strong>
                            <span id="m3-status" class="m3-status" role="status" aria-live="polite">Préparez votre premier échange.</span>
                        </div>
                    </header>

                    <div class="m3-workspace">
                        <section class="m3-board-panel" aria-labelledby="m3-board-title">
                            <div class="m3-panel-heading">
                                <div>
                                    <p class="m3-panel-kicker">Zone de jeu</p>
                                    <h2 id="m3-board-title">Choisissez votre trajectoire.</h2>
                                </div>
                                <span class="m3-board-count">64 cellules</span>
                            </div>
                            <div id="jb-grid" class="m3-grid" role="grid" aria-label="Grille Match-3 de 8 par 8" aria-rowcount="8" aria-colcount="8"></div>
                            <div class="m3-board-footer">
                                <span id="m3-selection-hint">Aucune gemme sélectionnée.</span>
                                <span class="m3-board-legend"><span class="m3-legend-dot"></span> sélection active</span>
                            </div>
                        </section>

                        <aside class="m3-side-panel" aria-label="Commandes et combos">
                            <div class="m3-side-heading">
                                <p class="m3-panel-kicker">Combo log</p>
                                <h2>Boosts débloqués</h2>
                                <p>Chaque alignement spécial est comptabilisé pendant la session.</p>
                            </div>
                            <div class="m3-combo-list">
                                <div class="m3-combo-row">
                                    <span class="m3-combo-icon" aria-hidden="true">↔</span>
                                    <span><strong>Ligne / colonne</strong><small>4 gemmes · fusion ×2 → croix</small></span>
                                    <b id="count-line">0</b>
                                </div>
                                <div class="m3-combo-row">
                                    <span class="m3-combo-icon" aria-hidden="true">✣</span>
                                    <span><strong>Explosion croix</strong><small>5 gemmes ou forme L/T</small></span>
                                    <b id="count-cross">0</b>
                                </div>
                                <div class="m3-combo-row">
                                    <span class="m3-combo-icon" aria-hidden="true">✦</span>
                                    <span><strong>Nettoyage couleur</strong><small>6+ gemmes · croix ×2</small></span>
                                    <b id="count-color">0</b>
                                </div>
                            </div>
                            <div class="m3-rules">
                                <span class="m3-panel-kicker">Règle express</span>
                                <p>Un L/T crée une croix. Échangez deux boosts de même niveau pour les fusionner.</p>
                            </div>
                            <button id="jb-btn-new" type="button" class="btn-secondary m3-new-game">Nouvelle partie <span aria-hidden="true">↻</span></button>
                        </aside>
                    </div>
                </main>
            </div>
        `;

        window.arcade.renderGameTopbar('#m3-topbar', {
            id: 'match3-topbar',
            icon: '💎',
            title: 'Match-3',
            statLabel: 'Score',
            statValue: this.score,
            difficulty: {
                selectId: 'jb-diff-select',
                value: this.difficulty || 'medium',
                options: [
                    { value: 'easy', label: 'Facile' },
                    { value: 'medium', label: 'Moyen' },
                    { value: 'hard', label: 'Difficile' }
                ],
                onChange: (newDiff) => {
                    this.difficulty = newDiff;
                    this.newGame();
                }
            }
        });

        const btnNew = document.getElementById('jb-btn-new');
        if (btnNew) btnNew.onclick = () => this.newGame();
    }

    renderGrid() {
        const gridEl = document.getElementById('jb-grid');
        gridEl.innerHTML = '';
        gridEl.style.gridTemplateColumns = `repeat(${this.gridSize}, 1fr)`;
        gridEl.style.gridTemplateRows = `repeat(${this.gridSize}, 1fr)`;

        for (let r = 0; r < this.gridSize; r++) {
            for (let c = 0; c < this.gridSize; c++) {
                const cell = document.createElement('button');
                cell.type = 'button';
                cell.className = 'm3-cell';
                cell.setAttribute('role', 'gridcell');
                cell.setAttribute('aria-rowindex', String(r + 1));
                cell.setAttribute('aria-colindex', String(c + 1));
                cell.setAttribute('aria-selected', 'false');
                const gemData = this.grid[r][c];

                if (gemData) {
                    const gemType = this.gemTypes.find(t => t.id === gemData.typeId);
                    let specialClass = '';
                    let specialOverlay = '';
                    const specialLabel = gemData.special ? `, boost ${gemData.special}` : '';

                    if (gemData.special) {
                        specialClass = ` is-${gemData.special}`;
                        if (gemData.special === 'horizontal') specialOverlay = '<span class="m3-special-mark" aria-hidden="true">↔</span>';
                        if (gemData.special === 'vertical') specialOverlay = '<span class="m3-special-mark" aria-hidden="true">↕</span>';
                        if (gemData.special === 'cross') specialOverlay = '<span class="m3-special-mark" aria-hidden="true">✣</span>';
                        if (gemData.special === 'color') specialOverlay = '<span class="m3-special-mark" aria-hidden="true">✦</span>';
                    }

                    cell.innerHTML = `
                        <span class="jb-gem${specialClass}">${gemType.icon}</span>
                        ${specialOverlay}
                    `;
                    cell.setAttribute('aria-label', `Ligne ${r + 1}, colonne ${c + 1} : ${gemType.label}${specialLabel}`);
                } else {
                    cell.setAttribute('aria-label', `Ligne ${r + 1}, colonne ${c + 1} : cellule vide`);
                }

                cell.dataset.r = r;
                cell.dataset.c = c;
                cell.onclick = () => this.handleCellClick(r, c);
                gridEl.appendChild(cell);
            }
        }
        this.updateSelectedUI();
    }

    handleCellClick(r, c) {
        if (this.isAnimating || this.moves <= 0) return;

        if (!this.selectedCell) {
            this.selectedCell = { r, c };
            this.updateSelectedUI();
            this.setStatus(`Gemme sélectionnée. Choisissez une voisine de la ligne ${r + 1}, colonne ${c + 1}.`);
        } else {
            const r2 = this.selectedCell.r;
            const c2 = this.selectedCell.c;
            const isAdjacent = (Math.abs(r - r2) === 1 && c === c2) || (Math.abs(c - c2) === 1 && r === r2);

            if (isAdjacent) {
                this.swapGems(r, c, r2, c2);
            } else {
                this.selectedCell = { r, c };
                this.updateSelectedUI();
                this.setStatus('Ces gemmes ne sont pas voisines. Nouvelle sélection active.');
            }
        }
    }

    async swapGems(r1, c1, r2, c2) {
        this.isAnimating = true;
        this.selectedCell = null;
        this.updateSelectedUI();
        this.setStatus('Échange en cours…');

        const g1 = this.grid[r1][c1];
        const g2 = this.grid[r2][c2];

        // Combo Omega : Arc-en-ciel + Arc-en-ciel
        if (g1.special === 'color' && g2.special === 'color') {
            this.moves--;
            this.updateStats();
            await this.clearGridOmega();
            this.isAnimating = false;
            this.setStatus('Ultra combo activé. La grille est renouvelée.');
            this.checkGameOver();
            return;
        }

        // Nettoyage de couleur : Arc-en-ciel + N'importe quoi
        if (g1.special === 'color' || g2.special === 'color') {
            this.moves--;
            this.updateStats();
            const colorToClear = (g1.special === 'color') ? g2.typeId : g1.typeId;
            const rainbowPos = (g1.special === 'color') ? { r: r1, c: c1 } : { r: r2, c: c2 };
            await this.clearColor(colorToClear, rainbowPos);
            this.isAnimating = false;
            this.setStatus('Combo couleur activé. Les gemmes ciblées sont nettoyées.');
            this.checkGameOver();
            return;
        }

        if (await this.fuseSpecials(r1, c1, r2, c2)) {
            return;
        }

        // Échange normal
        this.grid[r1][c1] = g2;
        this.grid[r2][c2] = g1;
        this.renderGrid();
        await new Promise(res => setTimeout(res, 250));

        const matches = this.findMatches();
        if (matches.length > 0) {
            this.moves--;
            this.updateStats();
            await this.handleMatches(matches);
            this.setStatus('Cascade validée. Préparez le prochain échange.');
        } else {
            // Annuler l'échange
            this.grid[r1][c1] = g1;
            this.grid[r2][c2] = g2;
            this.renderGrid();
            this.setStatus('Aucune combinaison. L’échange a été annulé.');
        }

        this.isAnimating = false;
        this.checkGameOver();
    }

    findMatches() {
        const matches = [];
        const horizontalMatches = [];
        const verticalMatches = [];

        // Trouver les séquences horizontales
        for (let r = 0; r < this.gridSize; r++) {
            let count = 1;
            for (let c = 1; c <= this.gridSize; c++) {
                if (c < this.gridSize && this.grid[r][c]?.typeId === this.grid[r][c - 1]?.typeId) {
                    count++;
                } else {
                    if (count >= 3) {
                        horizontalMatches.push({ r, cStart: c - count, count });
                    }
                    count = 1;
                }
            }
        }

        // Trouver les séquences verticales
        for (let c = 0; c < this.gridSize; c++) {
            let count = 1;
            for (let r = 1; r <= this.gridSize; r++) {
                if (r < this.gridSize && this.grid[r][c]?.typeId === this.grid[r - 1][c]?.typeId) {
                    count++;
                } else {
                    if (count >= 3) {
                        verticalMatches.push({ c, rStart: r - count, count });
                    }
                    count = 1;
                }
            }
        }

        const groups = [
            ...horizontalMatches.map(m => ({
                cells: Array.from({ length: m.count }, (_, i) => ({ r: m.r, c: m.cStart + i })),
                typeId: this.grid[m.r][m.cStart].typeId,
                orientation: 'horizontal',
                count: m.count
            })),
            ...verticalMatches.map(m => ({
                cells: Array.from({ length: m.count }, (_, i) => ({ r: m.rStart + i, c: m.c })),
                typeId: this.grid[m.rStart][m.c].typeId,
                orientation: 'vertical',
                count: m.count
            }))
        ];

        // Une intersection entre une ligne et une colonne forme un L ou un T.
        // Elle doit produire une seule croix, au point de rencontre, plutôt que
        // deux bonus linéaires concurrents.
        const intersectionCreators = new Map();
        const suppressedSpecials = new Set();
        groups.forEach((group, groupIndex) => {
            groups.slice(groupIndex + 1).forEach((otherGroup, otherIndexOffset) => {
                const otherIndex = groupIndex + 1 + otherIndexOffset;
                if (group.orientation === otherGroup.orientation) return;

                const intersection = group.cells.find(cell => otherGroup.cells.some(otherCell => (
                    cell.r === otherCell.r && cell.c === otherCell.c
                )));
                if (!intersection) return;

                const intersectionSpecial = group.count >= 6 || otherGroup.count >= 6 ? 'color' : 'cross';
                let creatorIndex;
                if (intersectionCreators.has(groupIndex)) creatorIndex = groupIndex;
                else if (intersectionCreators.has(otherIndex)) creatorIndex = otherIndex;
                else creatorIndex = groupIndex;

                const existing = intersectionCreators.get(creatorIndex);
                if (!existing || (intersectionSpecial === 'color' && existing.special !== 'color')) {
                    intersectionCreators.set(creatorIndex, {
                        special: intersectionSpecial,
                        creationPos: intersection
                    });
                }
                suppressedSpecials.add(creatorIndex === groupIndex ? otherIndex : groupIndex);
            });
        });

        groups.forEach((group, groupIndex) => {
            let special = null;
            let creationPos = group.cells[0];
            const intersection = intersectionCreators.get(groupIndex);

            if (intersection) {
                special = intersection.special;
                creationPos = intersection.creationPos;
            } else if (!suppressedSpecials.has(groupIndex)) {
                if (group.count >= 6) special = 'color';
                else if (group.count === 5) special = 'cross';
                else if (group.count === 4) special = group.orientation;
            }

            matches.push({
                cells: group.cells,
                typeId: group.typeId,
                special,
                creationPos
            });
        });

        return matches;
    }

    async handleMatches(matchGroups) {
        this.setStatus('Cascade en cours…');
        while (matchGroups.length > 0) {
            const cellsToClear = new Set();
            const specialsToCreate = [];

            matchGroups.forEach(group => {
                group.cells.forEach(cell => cellsToClear.add(`${cell.r},${cell.c}`));
                if (group.special) {
                    specialsToCreate.push({ pos: group.creationPos, typeId: group.typeId, special: group.special });
                }
            });

            // Gérer les effets de destruction des joyaux spéciaux
            const finalBlast = this.calculateBlasts(cellsToClear);

            // Animation : Secouer la grille
            document.getElementById('jb-grid').classList.add('shake');
            setTimeout(() => document.getElementById('jb-grid').classList.remove('shake'), 300);

            // Exécuter la destruction
            finalBlast.forEach(posKey => {
                const [r, c] = posKey.split(',').map(Number);
                if (this.grid[r][c]) {
                    this.score += 15;
                    this.grid[r][c] = null;
                }
            });

            // Créer de nouveaux joyaux spéciaux
            specialsToCreate.forEach(s => {
                this.grid[s.pos.r][s.pos.c] = { typeId: s.typeId, special: s.special };
                this.score += 50;

                // Stats
                if (s.special === 'horizontal' || s.special === 'vertical') this.comboStats.line++;
                if (s.special === 'cross') this.comboStats.cross++;
                if (s.special === 'color') this.comboStats.color++;
            });

            this.updateStats();
            this.renderGrid();
            await new Promise(res => setTimeout(res, 500)); // Ralenti

            await this.refillGrid();

            matchGroups = this.findMatches();
            if (matchGroups.length > 0) window.arcade.showToast("Combo !");
        }
    }

    calculateBlasts(initialCells) {
        const toBlast = new Set(initialCells);
        let expanded = true;

        while (expanded) {
            expanded = false;
            const currentSize = toBlast.size;

            for (const posKey of toBlast) {
                const [r, c] = posKey.split(',').map(Number);
                const gem = this.grid[r][c];

                if (gem?.special) {
                    if (gem.special === 'horizontal' || gem.special === 'cross' || gem.special === 'color') {
                        for (let i = 0; i < this.gridSize; i++) {
                            const key = `${r},${i}`;
                            if (!toBlast.has(key)) { toBlast.add(key); expanded = true; }
                        }
                    }
                    if (gem.special === 'vertical' || gem.special === 'cross' || gem.special === 'color') {
                        for (let i = 0; i < this.gridSize; i++) {
                            const key = `${i},${c}`;
                            if (!toBlast.has(key)) { toBlast.add(key); expanded = true; }
                        }
                    }
                }
            }
        }
        return toBlast;
    }

    async clearColor(typeId, rainbowPos) {
        this.grid[rainbowPos.r][rainbowPos.c] = null;
        for (let r = 0; r < this.gridSize; r++) {
            for (let c = 0; c < this.gridSize; c++) {
                if (this.grid[r][c]?.typeId === typeId) {
                    this.grid[r][c] = null;
                    this.score += 20;
                }
            }
        }
        this.updateStats();
        this.renderGrid();
        await this.refillAndResolveMatches();
    }

    async clearGridOmega() {
        window.arcade.showToast("ULTRA COMBO !");
        for (let r = 0; r < this.gridSize; r++) {
            for (let c = 0; c < this.gridSize; c++) {
                this.grid[r][c] = null;
                this.score += 30;
            }
        }
        this.updateStats();
        this.renderGrid();
        await this.refillAndResolveMatches();
    }

    async refillGrid() {
        this.dropGems();
        this.renderGrid();
        await new Promise(res => setTimeout(res, 350));

        this.fillEmpty();
        this.renderGrid();
        await new Promise(res => setTimeout(res, 350));
    }

    async refillAndResolveMatches() {
        await this.refillGrid();
        const matches = this.findMatches();
        if (matches.length > 0) {
            window.arcade.showToast('Combo !');
            await this.handleMatches(matches);
        }
    }

    getSpecialTier(special) {
        if (special === 'horizontal' || special === 'vertical') return 4;
        if (special === 'cross') return 5;
        if (special === 'color') return 6;
        return 0;
    }

    async fuseSpecials(r1, c1, r2, c2) {
        const first = this.grid[r1][c1];
        const second = this.grid[r2][c2];
        const firstTier = this.getSpecialTier(first?.special);
        const secondTier = this.getSpecialTier(second?.special);
        const sameTier = firstTier === secondTier && (firstTier === 4 || firstTier === 5);
        if (!sameTier) return false;

        const mergedSpecial = firstTier === 4 ? 'cross' : 'color';
        const mergedLabel = firstTier === 4 ? 'deux boosts ligne deviennent une explosion croix' : 'deux explosions croix deviennent un nettoyage couleur';
        this.moves--;
        this.grid[r1][c1] = null;
        this.grid[r2][c2] = { typeId: first.typeId, special: mergedSpecial };
        if (mergedSpecial === 'cross') this.comboStats.cross++;
        if (mergedSpecial === 'color') this.comboStats.color++;
        this.updateStats();
        this.renderGrid();
        await new Promise(res => setTimeout(res, 350));
        await this.refillAndResolveMatches();
        this.isAnimating = false;
        this.setStatus(`Fusion activée : ${mergedLabel}.`);
        this.checkGameOver();
        return true;
    }

    dropGems() {
        for (let c = 0; c < this.gridSize; c++) {
            let emptyIdx = this.gridSize - 1;
            for (let r = this.gridSize - 1; r >= 0; r--) {
                if (this.grid[r][c]) {
                    const gem = this.grid[r][c];
                    this.grid[r][c] = null;
                    this.grid[emptyIdx][c] = gem;
                    emptyIdx--;
                }
            }
        }
    }

    fillEmpty() {
        for (let r = 0; r < this.gridSize; r++) {
            for (let c = 0; c < this.gridSize; c++) {
                if (!this.grid[r][c]) {
                    let validIds = this.gemTypes.map(t => t.id);

                    if (c >= 2 && this.grid[r][c - 1]?.typeId === this.grid[r][c - 2]?.typeId) {
                        validIds = validIds.filter(id => id !== this.grid[r][c - 1].typeId);
                    }

                    if (r >= 2 && this.grid[r - 1][c]?.typeId === this.grid[r - 2][c]?.typeId) {
                        validIds = validIds.filter(id => id !== this.grid[r - 1][c].typeId);
                    }

                    const typeId = validIds[Math.floor(Math.random() * validIds.length)];
                    this.grid[r][c] = { typeId, special: null };
                }
            }
        }
    }

    updateStats() {
        const m = document.getElementById('jb-moves');
        window.arcade.updateGameTopbarStat('match3-topbar', this.score);
        if (m) m.textContent = this.moves;

        const cl = document.getElementById('count-line');
        const cr = document.getElementById('count-cross');
        const cc = document.getElementById('count-color');
        if (cl) cl.textContent = this.comboStats.line;
        if (cr) cr.textContent = this.comboStats.cross;
        if (cc) cc.textContent = this.comboStats.color;
    }

    setStatus(message) {
        const status = document.getElementById('m3-status');
        if (status) status.textContent = message;
    }

    updateSelectedUI() {
        document.querySelectorAll('.m3-cell').forEach(el => {
            el.classList.remove('selected');
            el.setAttribute('aria-selected', 'false');
        });
        const hint = document.getElementById('m3-selection-hint');
        if (this.selectedCell) {
            const el = document.querySelector(`.m3-cell[data-r="${this.selectedCell.r}"][data-c="${this.selectedCell.c}"]`);
            if (el) {
                el.classList.add('selected');
                el.setAttribute('aria-selected', 'true');
            }
            if (hint) hint.textContent = `Sélection : ligne ${this.selectedCell.r + 1}, colonne ${this.selectedCell.c + 1}.`;
        } else if (hint) {
            hint.textContent = 'Aucune gemme sélectionnée.';
        }
    }

    stop() {
        this.isAnimating = true;
        this.selectedCell = null;
    }

    checkGameOver() {
        if (this.moves <= 0) {
            this.showGameOverModal();
        }
    }

    showGameOverModal() {
        const self = this;
        window.arcade.showGameOverModal({
            title: 'match-3',
            gameStatus: 'Fin !',
            icon: '💎',
            stats: [
                { label: 'Score final', value: this.score },
                { label: 'Combos Ligne', value: this.comboStats.line },
                { label: 'Combos Croix', value: this.comboStats.cross },
                { label: 'Combos Couleur', value: this.comboStats.color }
            ],
            score: this.score,
            scoreType: 'points',
            onReplay: function () { self.newGame(); },
            onQuit: function () { window.arcade.renderHome(); }
        });
    }
}
