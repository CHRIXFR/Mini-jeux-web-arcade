/**
 * Sudoku Module - Version Avancée & Peaufinée
 */

window.initSudoku = function (container) {
    const sudoku = new SudokuGame(container);
    window._sudokuGame = sudoku;
    window.arcade.registerGameCleanup(() => sudoku.stop(), 'sudoku');
    sudoku.showStartScreen();
};

class SudokuGame {
    constructor(container) {
        this.container = container;
        this.grid = Array(9).fill().map(() => Array(9).fill(0));
        this.solution = Array(9).fill().map(() => Array(9).fill(0));
        this.initial = Array(9).fill().map(() => Array(9).fill(false));
        this.notes = Array(9 * 9).fill().map(() => new Set());
        this.selectedCell = null;
        this.isNoteMode = false;
        this.difficulty = 'medium';
        this.timer = 0;
        this.timerInterval = null;
    }

    showStartScreen() {
        const self = this;
        this.renderLayout();
        window.arcade.showStartModal({
            title: 'Sudoku',
            icon: '🧩',
            description: 'Le classique jeu de chiffres avec notes et indices.',
            controls: [
                { icon: '🖱️', desktop: 'Cliquez sur une case puis un chiffre', mobile: 'Touchez une case puis un chiffre' },
                { icon: '📝', desktop: 'Mode Notes pour vos hypothèses', mobile: 'Mode Notes pour vos hypothèses' }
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
                const select = document.getElementById('diff-select');
                if (select) select.value = self.difficulty;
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
        this.generatePuzzle();
        this.timer = 0;
        clearInterval(this.timerInterval);
        this.timerInterval = setInterval(() => {
            this.timer++;
            this.updateTimerDisplay();
        }, 1000);
        this.renderGrid();
        this.updateNumberStatus();
        this.updateStatus('Grille prête. Sélectionnez une case puis choisissez un chiffre.', 'neutral');
    }

    stop() {
        clearInterval(this.timerInterval);
        this.timerInterval = null;
    }

    generatePuzzle() {
        this.fillGrid(this.solution);
        for (let i = 0; i < 9; i++) {
            for (let j = 0; j < 9; j++) {
                this.grid[i][j] = this.solution[i][j];
            }
        }
        const attempts = { 'easy': 30, 'medium': 45, 'hard': 55 }[this.difficulty];
        let removed = 0;
        while (removed < attempts) {
            let row = Math.floor(Math.random() * 9);
            let col = Math.floor(Math.random() * 9);
            if (this.grid[row][col] !== 0) {
                this.grid[row][col] = 0;
                removed++;
            }
        }
        for (let i = 0; i < 9; i++) {
            for (let j = 0; j < 9; j++) {
                this.initial[i][j] = (this.grid[i][j] !== 0);
            }
        }
    }

    fillGrid(grid) {
        const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];
        for (let i = 0; i < 81; i++) {
            let row = Math.floor(i / 9);
            let col = i % 9;
            if (grid[row][col] === 0) {
                this.shuffle(numbers);
                for (let num of numbers) {
                    if (this.isSafe(grid, row, col, num)) {
                        grid[row][col] = num;
                        if (this.checkGrid(grid)) return true;
                        if (this.fillGrid(grid)) return true;
                    }
                }
                grid[row][col] = 0;
                return false;
            }
        }
        return true;
    }

    shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    isSafe(grid, row, col, num) {
        for (let i = 0; i < 9; i++) {
            if (grid[row][i] === num || grid[i][col] === num) return false;
        }
        let startRow = Math.floor(row / 3) * 3;
        let startCol = Math.floor(col / 3) * 3;
        for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 3; j++) {
                if (grid[startRow + i][startCol + j] === num) return false;
            }
        }
        return true;
    }

    checkGrid(grid) {
        for (let row = 0; row < 9; row++) {
            for (let col = 0; col < 9; col++) {
                if (grid[row][col] === 0) return false;
            }
        }
        return true;
    }

    renderLayout() {
        this.container.innerHTML = `
            <div class="sudoku-container">
                <div id="sdk-topbar"></div>
                <main class="sdk-playfield">
                    <header class="sdk-header">
                        <div class="sdk-heading">
                            <span class="sdk-kicker">Grid lab / number logic</span>
                            <h2>Construisez la solution.</h2>
                            <p>Remplissez chaque ligne, colonne et bloc 3×3 sans répéter un chiffre.</p>
                        </div>
                        <div class="sdk-session-readout">
                            <span class="sdk-readout-label">Cases correctes</span>
                            <strong id="sdk-filled-value">0/81</strong>
                        </div>
                    </header>

                    <div class="sdk-progress-block" aria-label="Progression du Sudoku">
                        <div class="sdk-progress-meta">
                            <span id="sdk-progress-label">0/81 cases</span>
                            <span id="sdk-progress-value">0%</span>
                        </div>
                        <div class="sdk-progress" role="progressbar" aria-valuemin="0" aria-valuemax="81" aria-valuenow="0" aria-label="Cases correctement remplies">
                            <span id="sdk-progress-bar"></span>
                        </div>
                    </div>

                    <div class="sdk-board-row">
                        <section class="sdk-board-column" aria-label="Grille de Sudoku">
                            <div id="sudoku-grid" class="grid-9x9" role="grid" aria-label="Grille de Sudoku 9 par 9" aria-rowcount="9" aria-colcount="9"></div>
                        </section>

                        <aside class="sdk-side-panel">
                            <div id="sdk-selection-status" class="sdk-selection-status" role="status" aria-live="polite">Sélectionnez une case.</div>

                            <div class="sdk-tool-heading">
                                <span class="sdk-side-kicker">Input deck</span>
                                <h3>Outils de saisie</h3>
                            </div>
                            <div class="sudoku-controls">
                                <button id="btn-note" class="control-btn" type="button" aria-pressed="false">📝 Notes : OFF</button>
                                <button id="btn-erase" class="control-btn" type="button">⌫ Effacer</button>
                                <button id="btn-hint" class="control-btn pulse-hint" type="button">💡 Indice</button>
                            </div>

                            <div class="sdk-number-heading">
                                <span class="sdk-side-kicker">Numbers</span>
                                <span>Choisir un chiffre</span>
                            </div>
                            <div class="number-pad" role="group" aria-label="Pavé numérique">
                                ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button class="num-btn" type="button" data-num="${n}" aria-label="Placer le chiffre ${n}">${n}</button>`).join('')}
                            </div>
                            <p class="sdk-side-note">Clavier : flèches pour se déplacer, chiffres pour remplir, retour arrière pour effacer.</p>
                        </aside>
                    </div>

                    <div id="sdk-status" class="sdk-status" aria-live="polite" data-state="neutral">Sélectionnez une case pour commencer.</div>
                </main>
            </div>
        `;

        window.arcade.renderGameTopbar('#sdk-topbar', {
            id: 'sudoku-topbar',
            icon: '🧩',
            title: 'Sudoku',
            statLabel: 'Temps',
            statValue: window.arcade.formatTime(this.timer),
            difficulty: {
                selectId: 'diff-select',
                value: this.difficulty,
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

        document.getElementById('btn-note').addEventListener('click', (e) => {
            this.isNoteMode = !this.isNoteMode;
            e.target.textContent = `📝 Notes : ${this.isNoteMode ? 'ON' : 'OFF'}`;
            e.target.setAttribute('aria-pressed', String(this.isNoteMode));
            e.target.classList.toggle('active', this.isNoteMode);
        });

        document.querySelectorAll('.num-btn').forEach(btn => {
            btn.addEventListener('click', () => this.handleNumberInput(parseInt(btn.dataset.num)));
        });

        document.getElementById('btn-erase').addEventListener('click', () => this.handleNumberInput(0));

        document.getElementById('btn-hint').addEventListener('click', () => this.useHint());
    }

    renderGrid() {
        const gridEl = document.getElementById('sudoku-grid');
        gridEl.innerHTML = '';
        for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 9; c++) {
                const cell = document.createElement('div');
                cell.className = 'grid-cell';
                cell.tabIndex = 0;
                cell.setAttribute('role', 'gridcell');
                cell.setAttribute('aria-selected', 'false');
                if (this.initial[r][c]) {
                    cell.classList.add('fixed');
                    cell.setAttribute('aria-readonly', 'true');
                }
                if ((Math.floor(r / 3) + Math.floor(c / 3)) % 2 === 0) cell.classList.add('alt-block');
                cell.dataset.row = r;
                cell.dataset.col = c;
                this.updateCellDisplay(cell, r, c);
                cell.addEventListener('click', () => this.selectCell(cell, r, c));
                cell.addEventListener('keydown', (e) => this.handleKeyDown(e, r, c));
                gridEl.appendChild(cell);
            }
        }
    }

    updateCellDisplay(cellEl, r, c) {
        const val = this.grid[r][c];
        cellEl.innerHTML = '';
        if (val !== 0) {
            cellEl.textContent = val;
            if (val !== this.solution[r][c] && !this.initial[r][c]) {
                cellEl.classList.add('error');
            } else {
                cellEl.classList.remove('error');
            }
        } else {
            const notes = this.notes[r * 9 + c];
            if (notes.size > 0) {
                const notesGrid = document.createElement('div');
                notesGrid.className = 'notes-grid';
                for (let i = 1; i <= 9; i++) {
                    const n = document.createElement('span');
                    n.textContent = notes.has(i) ? i : '';
                    notesGrid.appendChild(n);
                }
                cellEl.appendChild(notesGrid);
            }
        }
        const cellType = this.initial[r][c] ? 'chiffre fixe' : 'case modifiable';
        const valueLabel = val === 0 ? 'vide' : `chiffre ${val}`;
        cellEl.setAttribute('aria-label', `Case ligne ${r + 1} colonne ${c + 1}, ${valueLabel}, ${cellType}`);
    }

    handleKeyDown(e, r, c) {
        let nr = r, nc = c;
        if (e.key === 'ArrowUp') nr = Math.max(0, r - 1);
        else if (e.key === 'ArrowDown') nr = Math.min(8, r + 1);
        else if (e.key === 'ArrowLeft') nc = Math.max(0, c - 1);
        else if (e.key === 'ArrowRight') nc = Math.min(8, c + 1);
        else if (e.key >= '1' && e.key <= '9') {
            this.handleNumberInput(parseInt(e.key));
            return;
        } else if (e.key === 'Backspace' || e.key === 'Delete') {
            this.handleNumberInput(0);
            return;
        } else return;

        e.preventDefault();
        const nextCell = document.querySelector(`.grid-cell[data-row="${nr}"][data-col="${nc}"]`);
        if (nextCell) {
            nextCell.focus();
            this.selectCell(nextCell, nr, nc);
        }
    }

    selectCell(cellEl, r, c) {
        document.querySelectorAll('.grid-cell').forEach(el => {
            el.classList.remove('selected', 'highlight', 'same-num');
            el.setAttribute('aria-selected', 'false');
        });
        cellEl.classList.add('selected');
        cellEl.setAttribute('aria-selected', 'true');
        this.selectedCell = { el: cellEl, r, c };
        const selectedVal = this.grid[r][c];
        document.querySelectorAll('.grid-cell').forEach(el => {
            const er = parseInt(el.dataset.row);
            const ec = parseInt(el.dataset.col);
            const evalue = this.grid[er][ec];
            if (er === r || ec === c || (Math.floor(er / 3) === Math.floor(r / 3) && Math.floor(ec / 3) === Math.floor(c / 3))) {
                el.classList.add('highlight');
            }
            if (selectedVal !== 0 && evalue === selectedVal) {
                el.classList.add('same-num');
            }
        });
        this.updateSelectionStatus();
    }

    handleNumberInput(num) {
        if (!this.selectedCell) {
            this.updateStatus('Sélectionnez une case avant de saisir un chiffre.', 'hint');
            return;
        }
        if (this.initial[this.selectedCell.r][this.selectedCell.c]) {
            this.updateStatus('Cette case est fixe et ne peut pas être modifiée.', 'hint');
            return;
        }
        const { r, c, el } = this.selectedCell;
        if (this.isNoteMode && num !== 0) {
            const notes = this.notes[r * 9 + c];
            if (notes.has(num)) notes.delete(num); else notes.add(num);
            this.grid[r][c] = 0;
            this.updateStatus(`Note ${num} ${notes.has(num) ? 'ajoutée' : 'retirée'} en ligne ${r + 1}, colonne ${c + 1}.`, 'neutral');
        } else {
            this.grid[r][c] = num;
            this.notes[r * 9 + c].clear();
            this.updateStatus(num === 0 ? 'Case effacée.' : `Chiffre ${num} placé en ligne ${r + 1}, colonne ${c + 1}.`, num === 0 ? 'neutral' : 'success');
        }
        this.updateCellDisplay(el, r, c);
        this.updateSelectionStatus();
        this.updateNumberStatus();
        this.checkWin();
    }

    updateNumberStatus() {
        // Compter les occurrences de chaque chiffre
        const counts = Array(10).fill(0);
        for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 9; c++) {
                const val = this.grid[r][c];
                if (val !== 0 && val === this.solution[r][c]) {
                    counts[val]++;
                }
            }
        }

        document.querySelectorAll('.num-btn').forEach(btn => {
            const num = parseInt(btn.dataset.num);
            if (counts[num] === 9) {
                btn.classList.add('completed');
            } else {
                btn.classList.remove('completed');
            }
        });
        this.updateProgressDisplay();
    }

    getCorrectFilledCount() {
        let count = 0;
        for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 9; c++) {
                if (this.grid[r][c] !== 0 && this.grid[r][c] === this.solution[r][c]) count++;
            }
        }
        return count;
    }

    updateProgressDisplay() {
        const filled = this.getCorrectFilledCount();
        const percentage = Math.round((filled / 81) * 100);
        const label = document.getElementById('sdk-progress-label');
        const value = document.getElementById('sdk-progress-value');
        const bar = document.getElementById('sdk-progress-bar');
        const progress = document.querySelector('.sdk-progress');
        const filledValue = document.getElementById('sdk-filled-value');
        if (label) label.textContent = `${filled}/81 cases`;
        if (value) value.textContent = `${percentage}%`;
        if (bar) bar.style.width = `${percentage}%`;
        if (filledValue) filledValue.textContent = `${filled}/81`;
        if (progress) progress.setAttribute('aria-valuenow', String(filled));
    }

    updateSelectionStatus() {
        const status = document.getElementById('sdk-selection-status');
        if (!status || !this.selectedCell) return;
        const { r, c } = this.selectedCell;
        const value = this.grid[r][c];
        status.textContent = this.initial[r][c]
            ? `Ligne ${r + 1}, colonne ${c + 1} · chiffre fixe ${value}`
            : `Ligne ${r + 1}, colonne ${c + 1} · ${value === 0 ? 'case vide' : `chiffre ${value}`}`;
    }

    updateStatus(message, state = 'neutral') {
        const status = document.getElementById('sdk-status');
        if (!status) return;
        status.textContent = message;
        status.dataset.state = state;
    }

    useHint() {
        const costs = { 'easy': 10, 'medium': 25, 'hard': 50 };
        const cost = costs[this.difficulty];

        // Pas de système d'XP, le hint coûte juste du temps (+30s de malus par exemple)
        this.timer += 30;

        // Trouver une case vide ou fausse
        const possibleHints = [];
        for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 9; c++) {
                if (this.grid[r][c] !== this.solution[r][c]) {
                    possibleHints.push({ r, c });
                }
            }
        }

        if (possibleHints.length > 0) {
            const hint = possibleHints[Math.floor(Math.random() * possibleHints.length)];
            this.grid[hint.r][hint.c] = this.solution[hint.r][hint.c];
            this.initial[hint.r][hint.c] = true; // Fixé pour l'indice
            this.renderGrid();
            this.updateNumberStatus();
            this.updateStatus('Indice utilisé : une case a été révélée, +30 secondes.', 'hint');
            this.checkWin();
            window.arcade.showToast(`Indice utilisé : +30s de malus`);
        }
    }

    updateTimerDisplay() {
        window.arcade.updateGameTopbarStat('sudoku-topbar', window.arcade.formatTime(this.timer));
    }

    checkWin() {
        for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 9; c++) {
                if (this.grid[r][c] !== this.solution[r][c]) return;
            }
        }
        clearInterval(this.timerInterval);
        this.showWinModal();
    }

    showWinModal() {
        const min = Math.floor(this.timer / 60);
        const sec = this.timer % 60;
        const self = this;

        window.arcade.showGameOverModal({
            title: 'sudoku',
            gameStatus: 'Félicitations !',
            icon: '🎉',
            stats: [
                { label: 'Temps', value: `${min}m ${sec}s` },
                { label: 'Difficulté', value: { 'easy': 'Facile', 'medium': 'Moyen', 'hard': 'Difficile' }[this.difficulty] }
            ],
            score: this.timer,
            scoreType: 'time',
            onReplay: function () { self.newGame(); },
            onQuit: function () { window.arcade.renderHome(); }
        });
    }
}
