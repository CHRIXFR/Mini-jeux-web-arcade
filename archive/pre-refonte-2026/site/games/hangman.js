/**
 * Le Pendu - Modèle Arcade
 */

window.initHangman = function (container) {
    const game = new HangmanGame(container);
    window._hangmanGame = game;
    game.showStartScreen();
};

class HangmanGame {
    constructor(container) {
        this.container = container;
        this.words = [
            "AVENTURE", "BALEINE", "CHOCOLAT", "DAUPHIN", "ELEPHANT",
            "FROMAGE", "GUITARE", "HORLOGE", "IGLOO", "JARDIN",
            "KANGOUROU", "LUMIERE", "MONTAGNE", "NUAGE", "ORANGE",
            "PAPILLON", "QUARTIER", "REQUIN", "SOLEIL", "TORTUE",
            "UNIVERS", "VOITURE", "WAGON", "XYLOPHONE", "YAOURT", "ZEBRE"
        ];
        this.fullDictionary = [];
        this.isDictionaryLoaded = false;
        this.word = "";
        this.guessedLetters = new Set();
        this.wrongGuesses = 0;
        this.maxWrong = 9;
        this.isGameOver = false;
    }

    showStartScreen() {
        this.renderLayout();
        const self = this;
        window.arcade.showStartModal({
            title: 'Le Pendu',
            icon: '😵',
            description: 'Devinez le mot secret avant qu\'il ne soit trop tard !',
            controls: [
                { icon: '⌨️', desktop: 'Cliquez sur les lettres du clavier', mobile: 'Touchez les lettres' }
            ],
            onStart: function () { self.start(); },
            onQuit: function () { window.arcade.renderHome(); }
        });
    }

    async start() {
        this.guessedLetters.clear();
        this.wrongGuesses = 0;
        this.isGameOver = false;

        this.renderLayout();
        this.updateStatus('Chargement des mots…');

        const btnReset = document.getElementById('hg-btn-reset');
        if (btnReset) btnReset.disabled = true;
        document.querySelectorAll('.hg-key').forEach(k => k.disabled = true);

        await this.loadDictionary();

        const dict = (this.isDictionaryLoaded && this.fullDictionary.length > 0) ? this.fullDictionary : this.words;
        this.word = dict[Math.floor(Math.random() * dict.length)];

        this.renderKeyboard();
        if (btnReset) btnReset.disabled = false;

        this.updateWordDisplay();
        this.updateDrawing();
        this.updateStatus('Choisissez une lettre.');
    }

    async loadDictionary() {
        if (this.isDictionaryLoaded) return;
        try {
            const btn = document.getElementById('hg-btn-reset');
            if (btn) btn.textContent = "Chargement dico...";

            const words = await window.arcade.dictionaryCache.getWords();

            this.fullDictionary = [];
            for (let word of words) {
                word = word.trim().toUpperCase();
                // Filtrer les mots : longueur entre 5 et 10, caractères A-Z uniquement
                if (word.length >= 5 && word.length <= 10 && /^[A-Z]+$/.test(word)) {
                    this.fullDictionary.push(word);
                }
            }
            this.isDictionaryLoaded = true;
            if (btn) btn.textContent = "Nouveau Mot";
        } catch (error) {
            console.error("Erreur chargement dico:", error);
            const btn = document.getElementById('hg-btn-reset');
            if (btn) btn.textContent = "Nouveau Mot";
        }
    }

    renderLayout() {
        this.container.innerHTML = `
            <div class="hg-game-container">
                <div id="hg-topbar"></div>
                <section class="hg-playfield" aria-labelledby="hg-title">
                    <div class="hg-drawing-column">
                        <div class="hg-section-heading">
                            <span class="hg-kicker">ERROR TRACE / 09</span>
                            <span class="hg-lives-label">09 VIES</span>
                        </div>
                        <div class="hg-drawing-container" role="img" aria-label="Dessin du pendu : 0 erreur sur 9">
                            <div class="hg-part hg-gallows-v" data-step="1"></div>
                            <div class="hg-part hg-gallows-h" data-step="2"></div>
                            <div class="hg-part hg-rope" data-step="3"></div>
                            <div class="hg-part hg-head" data-step="4"></div>
                            <div class="hg-part hg-body" data-step="5"></div>
                            <div class="hg-part hg-arm-l" data-step="6"></div>
                            <div class="hg-part hg-arm-r" data-step="7"></div>
                            <div class="hg-part hg-leg-l" data-step="8"></div>
                            <div class="hg-part hg-leg-r" data-step="9"></div>
                        </div>
                        <div class="hg-progress" aria-hidden="true"><span id="hg-progress-bar"></span></div>
                        <p id="hg-progress-label" class="hg-progress-label" aria-live="polite">0 erreur sur 9</p>
                    </div>

                    <section class="hg-word-column" aria-labelledby="hg-title">
                        <span class="hg-kicker">SECRET WORD</span>
                        <h2 id="hg-title">Déchiffrez le mot.</h2>
                        <p class="hg-intro">Chaque lettre correcte révèle un fragment. Les erreurs construisent le signal d’alerte.</p>
                        <div id="hg-word" class="hg-word-display" role="group" aria-label="Mot secret"></div>
                        <div id="hg-status" class="hg-status" role="status" aria-live="polite">Lancez une manche pour commencer.</div>
                    </section>

                    <section class="hg-input-panel" aria-labelledby="hg-keyboard-title">
                        <div class="hg-input-heading">
                            <span id="hg-keyboard-title" class="hg-kicker">LETTER GRID</span>
                            <span class="hg-input-hint">Une lettre par essai</span>
                        </div>
                        <div id="hg-keyboard" class="hg-keyboard" role="group" aria-label="Clavier de lettres"></div>
                    </section>

                    <div class="hg-controls">
                        <button id="hg-btn-reset" class="btn-secondary" type="button">Nouveau Mot</button>
                    </div>
                </section>
            </div>
        `;

        window.arcade.renderGameTopbar('#hg-topbar', {
            id: 'hangman-topbar',
            icon: '😵',
            title: 'Le Pendu',
            statLabel: 'Erreurs',
            statValue: `${this.wrongGuesses} / ${this.maxWrong}`
        });

        this.renderKeyboard();
        document.getElementById('hg-btn-reset').onclick = () => this.start();
    }

    renderKeyboard() {
        const keyboardEl = document.getElementById('hg-keyboard');
        const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        keyboardEl.innerHTML = alphabet.split('').map(letter => `
            <button class="hg-key" type="button" data-letter="${letter}" aria-label="Lettre ${letter}" aria-pressed="false">${letter}</button>
        `).join('');

        keyboardEl.querySelectorAll('.hg-key').forEach(btn => {
            btn.onclick = () => this.handleGuess(btn.dataset.letter);
        });
    }

    handleGuess(letter) {
        if (this.isGameOver || this.guessedLetters.has(letter)) return;

        this.guessedLetters.add(letter);
        const btn = document.querySelector(`.hg-key[data-letter="${letter}"]`);
        if (!btn) return;
        btn.disabled = true;
        btn.setAttribute('aria-pressed', 'true');

        if (this.word.includes(letter)) {
            btn.classList.add('correct');
            btn.setAttribute('aria-label', `Lettre ${letter}, correcte`);
            this.updateStatus(`Bonne lettre : ${letter}.`);
            this.updateWordDisplay();
            this.checkWin();
        } else {
            btn.classList.add('wrong');
            btn.setAttribute('aria-label', `Lettre ${letter}, erreur`);
            this.updateStatus(`Lettre ${letter} incorrecte.`);
            this.wrongGuesses++;
            window.arcade.updateGameTopbarStat('hangman-topbar', `${this.wrongGuesses} / ${this.maxWrong}`);
            this.updateDrawing();
            this.checkLoss();
        }
    }

    updateWordDisplay() {
        const wordEl = document.getElementById('hg-word');
        if (!wordEl) return;
        const visibleWord = this.word.split('').map(letter => this.guessedLetters.has(letter) ? letter : 'case vide');
        wordEl.setAttribute('aria-label', `Mot secret : ${visibleWord.join(', ')}`);
        wordEl.innerHTML = this.word.split('').map(letter => `
            <div class="hg-letter-slot">${this.guessedLetters.has(letter) ? letter : ""}</div>
        `).join('');
    }

    updateDrawing() {
        for (let i = 1; i <= this.maxWrong; i++) {
            const part = document.querySelector(`.hg-part[data-step="${i}"]`);
            if (part) {
                if (i <= this.wrongGuesses) {
                    part.classList.add('visible');
                } else {
                    part.classList.remove('visible');
                }
            }
        }
        const drawing = document.querySelector('.hg-drawing-container');
        if (drawing) {
            const errorLabel = this.wrongGuesses === 1 ? 'erreur' : 'erreurs';
            drawing.setAttribute('aria-label', `Dessin du pendu : ${this.wrongGuesses} ${errorLabel} sur ${this.maxWrong}`);
        }
        const progressLabel = document.getElementById('hg-progress-label');
        if (progressLabel) progressLabel.textContent = `${this.wrongGuesses} erreur${this.wrongGuesses === 1 ? '' : 's'} sur ${this.maxWrong}`;
        const progressBar = document.getElementById('hg-progress-bar');
        if (progressBar) progressBar.style.width = `${(this.wrongGuesses / this.maxWrong) * 100}%`;
    }

    checkWin() {
        const isWon = this.word.split('').every(letter => this.guessedLetters.has(letter));
        if (isWon) {
            this.isGameOver = true;
            this.updateStatus(`Mot trouvé : ${this.word}.`);
            setTimeout(() => {
                window.arcade.showToast('Gagné !');
                this.showEndModal(true);
            }, 500);
        }
    }

    checkLoss() {
        if (this.wrongGuesses >= this.maxWrong) {
            this.isGameOver = true;
            this.updateStatus(`Fin de partie. Le mot était ${this.word}.`);
            setTimeout(() => {
                window.arcade.showToast(`Perdu... Le mot était ${this.word}`);
                this.showEndModal(false);
            }, 500);
        }
    }

    showEndModal(win) {
        const self = this;
        window.arcade.showGameOverModal({
            title: 'hangman',
            gameStatus: win ? 'Félicitations !' : 'Dommage...',
            icon: win ? '🎉' : '😔',
            stats: [
                { label: 'Mot', value: this.word },
                { label: 'Erreurs', value: `${this.wrongGuesses} / ${this.maxWrong}` }
            ],
            onReplay: function () { self.start(); },
            onQuit: function () { window.arcade.renderHome(); }
        });
    }

    updateStatus(message) {
        const statusEl = document.getElementById('hg-status');
        if (statusEl) statusEl.textContent = message;
    }
}
