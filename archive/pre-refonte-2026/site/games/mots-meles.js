/**
 * Mots Mêlés Module
 */

window.initMotsMeles = function (container) {
    const game = new WordSearchGame(container);
    window._wordSearchGame = game;
    game.showStartScreen();
}

class WordSearchGame {
    constructor(container) {
        this.container = container;
        this.difficulty = 'medium';
        this.gridSize = 10;
        this.wordsToFind = [];
        this.wordCount = 9;
        this.foundWords = new Set();
        this.grid = [];
        this.isSelecting = false;
        this.keyboardSelecting = false;
        this.selectionStart = null; // {r, c}
        this.selectionEnd = null;   // {r, c}

        this.wordList = [
            "AVION", "BALLON", "SOLEIL", "BATEAU", "CHAT", "CHIEN", "POMME", "FRAISE",
            "MANGER", "DORMIR", "JOUER", "ECOLE", "LIVRE", "CRAYON", "FORÊT", "MER",
            "MONTAGNE", "FLEUVE", "ROUGE", "BLEU", "VERT", "JAUNE", "AMIS", "PAIN",
            "ESPACE", "ETOILE", "PLANETE", "FUSEE", "ORDINATEUR", "SOURIS", "CLAVIER", "ECRAN",
            "MUSIQUE", "GUITARE", "PIANO", "DANSE", "CHÂTEAU", "ROI", "REINE", "CHEVALIER",
            "VOITURE", "VELO", "TRAIN", "ROUTE", "JARDIN", "FLEUR", "ARBRE", "PLAGE",
            "HIVER", "ETE", "AUTOMNE", "PRINTEMPS", "NEIGE", "PLUIE", "SOLEIL", "NUAGE",
            "GATEAU", "CHOCOLAT", "CUISINE", "TABLE", "CHAISE", "FENÊTRE", "PORTE", "MAISON"
        ];
        this.fullDictionary = [];
        this.isDictionaryLoaded = false;
    }

    showStartScreen() {
        const self = this;
        this.renderLayout();
        window.arcade.showStartModal({
            title: 'Mots Mêlés',
            icon: '🔍',
            description: 'Trouvez tous les mots cachés dans la grille !',
            controls: [
                { icon: '👆', desktop: 'Cliquez-glissez pour sélectionner un mot', mobile: 'Glissez pour sélectionner un mot' }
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
                const select = document.getElementById('ws-diff-select');
                if (select) select.value = self.difficulty;
                self.newGame();
            },
            onQuit: function () { window.arcade.renderHome(); }
        });
    }

    async start() {
        this.renderLayout();
        await this.newGame();
    }

    applyDifficulty() {
        const select = document.getElementById('ws-diff-select');
        if (select) {
            this.difficulty = select.value;
            if (this.difficulty === 'easy') {
                this.gridSize = 8;
                this.wordCount = 6;
            } else if (this.difficulty === 'medium') {
                this.gridSize = 10;
                this.wordCount = 9;
            } else {
                this.gridSize = 12;
                this.wordCount = 12;
            }
        }
    }

    async newGame() {
        this.applyDifficulty();
        this.foundWords.clear();
        this.updateStatus('Génération de la grille…');

        const wsGrid = document.getElementById('ws-grid');
        if (wsGrid) {
            wsGrid.style.gridTemplateColumns = '1fr';
            wsGrid.setAttribute('aria-busy', 'true');
            wsGrid.innerHTML = '<div class="loading-state">Génération en cours...</div>';
        }

        await this.loadDictionary();

        this.generateGrid();
        this.renderGrid();
        this.renderWordList();
        this.updateStatus('Glissez sur une ligne pour sélectionner un mot.');
    }

    async loadDictionary() {
        if (this.isDictionaryLoaded) return;
        try {
            const btn = document.getElementById('ws-btn-new');
            const select = document.getElementById('ws-diff-select');
            if (btn) {
                btn.textContent = "Chargement...";
                btn.disabled = true;
            }
            if (select) select.disabled = true;

            const words = await window.arcade.dictionaryCache.getWords();

            this.fullDictionary = [];
            for (let word of words) {
                word = word.trim().toUpperCase();
                if (word.length >= 3 && word.length <= 12 && /^[A-Z]+$/.test(word)) {
                    this.fullDictionary.push(word);
                }
            }
            this.isDictionaryLoaded = true;

            if (btn) {
                btn.textContent = "Nouveau";
                btn.disabled = false;
            }
            if (select) select.disabled = false;
        } catch (error) {
            console.error("Erreur chargement dico:", error);
            const btn = document.getElementById('ws-btn-new');
            const select = document.getElementById('ws-diff-select');
            if (btn) {
                btn.textContent = "Nouveau";
                btn.disabled = false;
            }
            if (select) select.disabled = false;
        }
    }

    generateGrid() {
        // Longueurs min/max selon la difficulté
        let minLen, maxLen;
        if (this.difficulty === 'easy') {
            minLen = 3; maxLen = 6;
        } else if (this.difficulty === 'medium') {
            minLen = 4; maxLen = 8;
        } else {
            minLen = 5; maxLen = 10;
        }

        // Sélectionner les mots aléatoires
        let pool = this.wordList.filter(w => w.length >= minLen && w.length <= maxLen);
        if (this.isDictionaryLoaded) {
            pool = this.fullDictionary.filter(w => w.length >= minLen && w.length <= maxLen);
        }

        this.wordsToFind = [];
        if (pool.length > 0) {
            const pickedIndices = new Set();
            while (this.wordsToFind.length < this.wordCount && pickedIndices.size < pool.length) {
                const idx = Math.floor(Math.random() * pool.length);
                if (!pickedIndices.has(idx)) {
                    pickedIndices.add(idx);
                    this.wordsToFind.push(pool[idx]);
                }
            }
        }

        // Initialiser grille vide
        this.grid = Array(this.gridSize).fill().map(() => Array(this.gridSize).fill(''));

        // Placer les mots — retirer ceux qui ne peuvent pas être placés
        const placedWords = [];
        for (let word of this.wordsToFind) {
            let placed = false;
            let attempts = 0;
            while (!placed && attempts < 200) {
                const direction = Math.floor(Math.random() * 3); // 0: H, 1: V, 2: D
                const row = Math.floor(Math.random() * this.gridSize);
                const col = Math.floor(Math.random() * this.gridSize);

                if (this.canPlaceWord(word, row, col, direction)) {
                    this.placeWord(word, row, col, direction);
                    placed = true;
                }
                attempts++;
            }
            if (placed) {
                placedWords.push(word);
            } else {
                // Mot non plaçable, on l'ignore
            }
        }
        this.wordsToFind = placedWords;

        // Remplir le reste avec des lettres aléatoires
        const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        for (let r = 0; r < this.gridSize; r++) {
            for (let c = 0; c < this.gridSize; c++) {
                if (this.grid[r][c] === '') {
                    this.grid[r][c] = letters[Math.floor(Math.random() * letters.length)];
                }
            }
        }
    }

    canPlaceWord(word, r, c, dir) {
        let dr = 0, dc = 0;
        if (dir === 0) dc = 1;      // H
        if (dir === 1) dr = 1;      // V
        if (dir === 2) { dr = 1; dc = 1; } // D

        if (r + dr * (word.length - 1) >= this.gridSize || c + dc * (word.length - 1) >= this.gridSize) return false;

        for (let i = 0; i < word.length; i++) {
            const char = word[i];
            const current = this.grid[r + dr * i][c + dc * i];
            if (current !== '' && current !== char) return false;
        }
        return true;
    }

    placeWord(word, r, c, dir) {
        let dr = 0, dc = 0;
        if (dir === 0) dc = 1;
        if (dir === 1) dr = 1;
        if (dir === 2) { dr = 1; dc = 1; }

        for (let i = 0; i < word.length; i++) {
            this.grid[r + dr * i][c + dc * i] = word[i];
        }
    }


    renderLayout() {
        this.container.innerHTML = `
            <div class="ws-game-container">
                <div id="ws-topbar"></div>
                <section class="ws-playfield" aria-labelledby="ws-title">
                    <div class="ws-board-heading">
                        <span class="ws-kicker">WORD TRACE / GRID SEARCH</span>
                        <h2 id="ws-title">Repérez les mots.</h2>
                        <p>Suivez une ligne horizontale, verticale ou diagonale pour révéler les mots cachés.</p>
                    </div>
                    <div class="ws-progress-block" aria-label="Progression de la partie">
                        <div class="ws-progress-meta">
                            <span class="ws-kicker">PROGRESS</span>
                            <span id="ws-progress-label">0 / 0 trouvés</span>
                        </div>
                        <div class="ws-progress" aria-hidden="true"><span id="ws-progress-bar"></span></div>
                    </div>
                    <div id="ws-grid" class="ws-grid" aria-label="Grille de recherche de mots" aria-busy="false"></div>
                </section>

                <aside class="ws-side-panel" aria-label="Mots à trouver et contrôles">
                    <div class="ws-words-container">
                        <div class="ws-words-heading">
                            <span class="ws-kicker">TARGET LIST</span>
                            <span class="ws-words-hint">Touchez ou glissez</span>
                        </div>
                        <div id="ws-word-list" class="ws-word-list" role="list" aria-label="Liste des mots à trouver"></div>
                        <div id="ws-status" class="ws-status" role="status" aria-live="polite">Lancez une manche pour commencer.</div>
                    </div>
                    <div class="ws-header">
                        <div class="ws-controls">
                            <button id="ws-btn-new" class="btn-secondary" type="button">Nouvelle grille</button>
                        </div>
                    </div>
                </aside>
            </div>
        `;

        window.arcade.renderGameTopbar('#ws-topbar', {
            id: 'mots-meles-topbar',
            icon: '🔍',
            title: 'Mots Mêlés',
            statLabel: 'Mots trouvés',
            statValue: `${this.foundWords.size} / ${this.wordsToFind.length || this.wordCount}`,
            difficulty: {
                selectId: 'ws-diff-select',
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

        document.getElementById('ws-btn-new').onclick = () => this.newGame();
    }

    renderGrid() {
        const gridEl = document.getElementById('ws-grid');
        if (!gridEl) return;
        gridEl.innerHTML = '';
        gridEl.style.gridTemplateColumns = `repeat(${this.gridSize}, 1fr)`;
        gridEl.setAttribute('aria-busy', 'false');

        for (let r = 0; r < this.gridSize; r++) {
            for (let c = 0; c < this.gridSize; c++) {
                const cell = document.createElement('button');
                cell.type = 'button';
                cell.className = 'ws-cell';
                cell.textContent = this.grid[r][c];
                cell.dataset.r = r;
                cell.dataset.c = c;
                cell.setAttribute('aria-label', `Ligne ${r + 1}, colonne ${c + 1}, lettre ${this.grid[r][c]}`);
                cell.setAttribute('aria-pressed', 'false');

                cell.onmousedown = (e) => this.handleStart(r, c);
                cell.onmouseenter = (e) => this.handleMove(r, c);
                cell.onmouseup = (e) => this.handleEnd();

                // Support Mobile
                cell.ontouchstart = (e) => { e.preventDefault(); this.handleStart(r, c); };
                cell.ontouchmove = (e) => {
                    const touch = e.touches[0];
                    const target = document.elementFromPoint(touch.clientX, touch.clientY);
                    if (target && target.classList.contains('ws-cell')) {
                        this.handleMove(parseInt(target.dataset.r), parseInt(target.dataset.c));
                    }
                };
                cell.ontouchend = () => this.handleEnd();
                cell.onkeydown = (e) => this.handleKeyboardSelection(e, r, c);

                gridEl.appendChild(cell);
            }
        }
        window.onmouseup = () => { if (this.isSelecting) this.handleEnd(); };
    }

    renderWordList() {
        const listEl = document.getElementById('ws-word-list');
        if (!listEl) return;
        listEl.innerHTML = this.wordsToFind.map(w => `<span class="ws-word ${this.foundWords.has(w) ? 'found' : ''}" data-word="${w}" role="listitem" aria-label="${w}${this.foundWords.has(w) ? ', trouvé' : ', à trouver'}">${w}</span>`).join('');
        window.arcade.updateGameTopbarStat('mots-meles-topbar', `${this.foundWords.size} / ${this.wordsToFind.length}`);
        const progressLabel = document.getElementById('ws-progress-label');
        if (progressLabel) progressLabel.textContent = `${this.foundWords.size} / ${this.wordsToFind.length} trouvés`;
        const progressBar = document.getElementById('ws-progress-bar');
        if (progressBar) progressBar.style.width = `${this.wordsToFind.length ? (this.foundWords.size / this.wordsToFind.length) * 100 : 0}%`;
    }

    handleStart(r, c) {
        this.isSelecting = true;
        this.keyboardSelecting = false;
        this.selectionStart = { r, c };
        this.selectionEnd = { r, c };
        this.updateSelectionUI();
    }

    handleMove(r, c) {
        if (!this.isSelecting) return;

        // Verrouiller en ligne droite (H, V ou D 45°)
        const dr = Math.abs(r - this.selectionStart.r);
        const dc = Math.abs(c - this.selectionStart.c);

        if (r === this.selectionStart.r || c === this.selectionStart.c || dr === dc) {
            this.selectionEnd = { r, c };
            this.updateSelectionUI();
        }
    }

    handleEnd() {
        if (!this.isSelecting) return;
        this.isSelecting = false;
        this.keyboardSelecting = false;

        const selectedWord = this.getSelectedWord();
        const reversedWord = selectedWord.split('').reverse().join('');
        let foundWord = null;

        if (this.wordsToFind.includes(selectedWord) && !this.foundWords.has(selectedWord)) {
            this.foundWords.add(selectedWord);
            foundWord = selectedWord;
            this.markFoundWord();
        } else if (this.wordsToFind.includes(reversedWord) && !this.foundWords.has(reversedWord)) {
            this.foundWords.add(reversedWord);
            foundWord = reversedWord;
            this.markFoundWord();
        }

        this.selectionStart = null;
        this.selectionEnd = null;
        this.updateSelectionUI();
        this.renderWordList();
        this.updateStatus(foundWord
            ? `Mot trouvé : ${foundWord}.`
            : 'Sélection non valide. Essayez une autre ligne.');
        this.checkWin();
    }

    handleKeyboardSelection(event, r, c) {
        const key = event.key;

        if (key === 'Escape' && this.isSelecting) {
            event.preventDefault();
            this.isSelecting = false;
            this.keyboardSelecting = false;
            this.selectionStart = null;
            this.selectionEnd = null;
            this.updateSelectionUI();
            this.updateStatus('Sélection annulée.');
            return;
        }

        if (key === 'Enter' || key === ' ') {
            event.preventDefault();
            if (!this.isSelecting) {
                this.keyboardSelecting = true;
                this.handleStart(r, c);
                this.keyboardSelecting = true;
                this.updateStatus('Départ enregistré. Utilisez les flèches puis validez.');
            } else {
                this.handleEnd();
            }
            return;
        }

        if (!this.isSelecting || !this.keyboardSelecting || !key.startsWith('Arrow')) return;

        event.preventDefault();
        const next = { r: this.selectionEnd.r, c: this.selectionEnd.c };
        if (key === 'ArrowUp') next.r--;
        if (key === 'ArrowDown') next.r++;
        if (key === 'ArrowLeft') next.c--;
        if (key === 'ArrowRight') next.c++;
        if (next.r >= 0 && next.r < this.gridSize && next.c >= 0 && next.c < this.gridSize) {
            this.handleMove(next.r, next.c);
            const nextCell = document.querySelector(`.ws-cell[data-r="${next.r}"][data-c="${next.c}"]`);
            if (nextCell) nextCell.focus();
        }
    }

    getSelectedWord() {
        if (!this.selectionStart || !this.selectionEnd) return "";

        let word = "";
        const steps = Math.max(
            Math.abs(this.selectionEnd.r - this.selectionStart.r),
            Math.abs(this.selectionEnd.c - this.selectionStart.c)
        );

        const dr = Math.sign(this.selectionEnd.r - this.selectionStart.r);
        const dc = Math.sign(this.selectionEnd.c - this.selectionStart.c);

        for (let i = 0; i <= steps; i++) {
            word += this.grid[this.selectionStart.r + i * dr][this.selectionStart.c + i * dc];
        }
        return word;
    }

    updateSelectionUI() {
        document.querySelectorAll('.ws-cell').forEach(el => el.classList.remove('selected'));
        document.querySelectorAll('.ws-cell').forEach(el => el.setAttribute('aria-pressed', 'false'));

        if (this.isSelecting && this.selectionStart && this.selectionEnd) {
            const steps = Math.max(
                Math.abs(this.selectionEnd.r - this.selectionStart.r),
                Math.abs(this.selectionEnd.c - this.selectionStart.c)
            );
            const dr = Math.sign(this.selectionEnd.r - this.selectionStart.r);
            const dc = Math.sign(this.selectionEnd.c - this.selectionStart.c);

            for (let i = 0; i <= steps; i++) {
                const r = this.selectionStart.r + i * dr;
                const c = this.selectionStart.c + i * dc;
                const cell = document.querySelector(`.ws-cell[data-r="${r}"][data-c="${c}"]`);
                if (cell) {
                    cell.classList.add('selected');
                    cell.setAttribute('aria-pressed', 'true');
                }
            }
        }
    }

    markFoundWord() {
        // Ajouter une classe permanente aux cellules trouvées
        const steps = Math.max(
            Math.abs(this.selectionEnd.r - this.selectionStart.r),
            Math.abs(this.selectionEnd.c - this.selectionStart.c)
        );
        const dr = Math.sign(this.selectionEnd.r - this.selectionStart.r);
        const dc = Math.sign(this.selectionEnd.c - this.selectionStart.c);

        for (let i = 0; i <= steps; i++) {
            const r = this.selectionStart.r + i * dr;
            const c = this.selectionStart.c + i * dc;
            const cell = document.querySelector(`.ws-cell[data-r="${r}"][data-c="${c}"]`);
            if (cell) {
                cell.classList.add('permanently-found');
                cell.setAttribute('aria-label', `Ligne ${r + 1}, colonne ${c + 1}, lettre ${this.grid[r][c]}, mot trouvé`);
            }
        }
    }

    checkWin() {
        if (this.foundWords.size === this.wordsToFind.length) {
            this.updateStatus('Grille terminée !');
            setTimeout(() => {
                this.showWinModal();
            }, 500);
        }
    }

    showWinModal() {
        const self = this;
        window.arcade.showGameOverModal({
            title: 'mots-meles',
            gameStatus: 'Bravo !',
            icon: '🎉',
            stats: [
                { label: 'Mots trouvés', value: `${this.foundWords.size} / ${this.wordsToFind.length}` },
                { label: 'Difficulté', value: { 'easy': 'Facile', 'medium': 'Moyen', 'hard': 'Difficile' }[this.difficulty] }
            ],
            onReplay: function () { self.newGame(); },
            onQuit: function () { window.arcade.renderHome(); }
        });
    }

    updateStatus(message) {
        const statusEl = document.getElementById('ws-status');
        if (statusEl) statusEl.textContent = message;
    }
}
