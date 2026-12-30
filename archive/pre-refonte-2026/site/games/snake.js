window.initSnake = function (container) {
    const game = new SnakeGame(container);
    window._snakeGame = game;
    if (window.arcade.registerGameCleanup) {
        window.arcade.registerGameCleanup(() => game.cleanup(), 'snake');
    }
    game.showStartScreen();
};

class SnakeGame {
    constructor(container) {
        this.container = container;
        this.gridSize = 20;
        this.baseSpeed = 160;
        
        this.level = 1;
        this.applesEaten = 0;
        this.applesInLevel = 0;
        this.applesToNextLevel = 5;
        
        this.snake = [];
        this.apple = { x: 0, y: 0 };
        this.walls = [];
        
        this.direction = { x: 1, y: 0 };
        this.nextDirection = { x: 1, y: 0 };
        
        this.gameInterval = null;
        this.flashTimeout = null;
        this.resumeTimeout = null;
        this.isPlaying = false;
        
        this.boundKeydown = this.handleKeydown.bind(this);
        this.renderLayout();
    }

    renderLayout() {
        this.container.innerHTML = `
            <div id="view-snake" class="sk-game-container">
                <div id="sk-topbar"></div>
                <main class="sk-game" aria-labelledby="sk-title">
                    <header class="sk-session-header">
                        <div class="sk-session-heading">
                            <p class="sk-kicker">ROUTE / GROWTH PROTOCOL</p>
                            <div class="sk-title-row">
                                <h1 id="sk-title">Tracez une trajectoire sans collision.</h1>
                                <span class="sk-grid-index">20 × 20</span>
                            </div>
                            <p class="sk-session-copy">Mangez les pommes, allongez votre trace et franchissez cinq fruits pour accélérer la partie.</p>
                        </div>
                        <div class="sk-session-readout">
                            <span class="sk-readout-label">Niveau</span>
                            <strong id="sk-level">1</strong>
                            <span id="sk-status" class="sk-status" role="status" aria-live="polite">Préparez votre première trajectoire.</span>
                        </div>
                    </header>

                    <div class="sk-workspace">
                        <section class="sk-board-panel" aria-labelledby="sk-board-title">
                            <div class="sk-panel-heading">
                                <div>
                                    <p class="sk-panel-kicker">Zone de jeu</p>
                                    <h2 id="sk-board-title">Gardez le cap.</h2>
                                </div>
                                <span class="sk-board-count">400 cellules</span>
                            </div>
                            <div id="sk-grid" class="sk-grid" role="grid" aria-label="Grille Snake de 20 colonnes par 20 lignes" aria-rowcount="20" aria-colcount="20" tabindex="0"></div>
                            <div class="sk-board-footer">
                                <span>Évitez les bords, les murs et votre propre trajectoire.</span>
                                <span class="sk-board-legend"><span class="sk-legend-dot sk-legend-dot-head"></span> tête <span class="sk-legend-dot sk-legend-dot-apple"></span> pomme</span>
                            </div>
                        </section>

                        <aside class="sk-side-panel" aria-label="Télémétrie et commandes Snake">
                            <section class="sk-telemetry-panel" aria-labelledby="sk-telemetry-title">
                                <div class="sk-side-heading">
                                    <p class="sk-panel-kicker">Télémétrie</p>
                                    <h2 id="sk-telemetry-title">Suivez votre trace.</h2>
                                </div>
                                <div class="sk-stats-grid" aria-label="Statistiques de partie">
                                    <div class="sk-stat-box">
                                        <span class="sk-stat-label">Pommes</span>
                                        <strong id="sk-apples-total" class="sk-stat-value">0</strong>
                                    </div>
                                    <div class="sk-stat-box">
                                        <span class="sk-stat-label">Palier</span>
                                        <strong id="sk-apples-level" class="sk-stat-value">0 / 5</strong>
                                    </div>
                                    <div class="sk-stat-box">
                                        <span class="sk-stat-label">Longueur</span>
                                        <strong id="sk-length" class="sk-stat-value">3</strong>
                                    </div>
                                    <div class="sk-stat-box">
                                        <span class="sk-stat-label">Vitesse</span>
                                        <strong id="sk-speed" class="sk-stat-value">1×</strong>
                                    </div>
                                </div>
                            </section>

                            <section class="sk-control-panel" aria-labelledby="sk-controls-title">
                                <div class="sk-side-heading">
                                    <p class="sk-panel-kicker">Commandes</p>
                                    <h2 id="sk-controls-title">Pilotez la trajectoire.</h2>
                                </div>
                                <div class="sk-controls-copy">
                                    <span><kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd><kbd>↓</kbd> ou <kbd>ZQSD</kbd></span>
                                    <span>Le D-Pad reste actif sur tous les écrans.</span>
                                </div>
                                <div class="sk-controls">
                                    <div class="sk-dpad" aria-label="D-Pad Snake">
                                        <button type="button" class="control-btn sk-btn-up" data-dir="up" aria-label="Diriger vers le haut">▲</button>
                                        <button type="button" class="control-btn sk-btn-left" data-dir="left" aria-label="Diriger vers la gauche">◀</button>
                                        <button type="button" class="control-btn sk-btn-right" data-dir="right" aria-label="Diriger vers la droite">▶</button>
                                        <button type="button" class="control-btn sk-btn-down" data-dir="down" aria-label="Diriger vers le bas">▼</button>
                                    </div>
                                </div>
                            </section>

                            <div class="sk-rules">
                                <span class="sk-panel-kicker">Règle express</span>
                                <p>Cinq pommes font monter d’un niveau. Chaque palier ajoute des murs et accélère la trace.</p>
                            </div>
                        </aside>
                    </div>
                </main>
            </div>
        `;
        window.arcade.renderGameTopbar('#sk-topbar', {
            id: 'snake-topbar',
            icon: '🐍',
            title: 'Snake',
            statLabel: 'Niveau / Pommes',
            statValue: `${this.level} • ${this.applesInLevel}/${this.applesToNextLevel}`
        });
        this.createGridCells();
        this.bindEvents();
    }

    createGridCells() {
        const grid = this.container.querySelector('#sk-grid');
        const cells = document.createDocumentFragment();
        grid.style.gridTemplateColumns = `repeat(${this.gridSize}, 1fr)`;
        grid.style.gridTemplateRows = `repeat(${this.gridSize}, 1fr)`;
        
        for (let y = 0; y < this.gridSize; y++) {
            for (let x = 0; x < this.gridSize; x++) {
                const cell = document.createElement('div');
                cell.className = 'sk-cell';
                cell.id = `sk-cell-${x}-${y}`;
                cell.setAttribute('role', 'gridcell');
                cell.setAttribute('aria-label', `Case ${x + 1}, ${y + 1}`);
                cell.dataset.x = x;
                cell.dataset.y = y;
                cells.appendChild(cell);
            }
        }
        grid.replaceChildren(cells);
    }

    bindEvents() {
        // Au cas où le jeu est rechargé, on le nettoie
        document.removeEventListener('keydown', this.boundKeydown);
        document.addEventListener('keydown', this.boundKeydown);

        const dpadBtns = this.container.querySelectorAll('.sk-dpad .control-btn');
        dpadBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                this.handleDpad(btn.dataset.dir);
            });
        });
    }

    handleKeydown(e) {
        if (!this.isPlaying) return;
        
        const key = e.key.toLowerCase();
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'z', 'q', 's', 'd', 'w', 'a'].includes(key)) {
            e.preventDefault();
        }

        switch (key) {
            case 'arrowup':
            case 'z':
            case 'w':
                if (this.direction.y !== 1) this.nextDirection = { x: 0, y: -1 };
                break;
            case 'arrowdown':
            case 's':
                if (this.direction.y !== -1) this.nextDirection = { x: 0, y: 1 };
                break;
            case 'arrowleft':
            case 'q':
            case 'a':
                if (this.direction.x !== 1) this.nextDirection = { x: -1, y: 0 };
                break;
            case 'arrowright':
            case 'd':
                if (this.direction.x !== -1) this.nextDirection = { x: 1, y: 0 };
                break;
        }
    }

    handleDpad(dir) {
        if (!this.isPlaying) return;
        switch (dir) {
            case 'up':
                if (this.direction.y !== 1) this.nextDirection = { x: 0, y: -1 };
                break;
            case 'down':
                if (this.direction.y !== -1) this.nextDirection = { x: 0, y: 1 };
                break;
            case 'left':
                if (this.direction.x !== 1) this.nextDirection = { x: -1, y: 0 };
                break;
            case 'right':
                if (this.direction.x !== -1) this.nextDirection = { x: 1, y: 0 };
                break;
        }
    }

    showStartScreen() {
        const self = this;
        window.arcade.showStartModal({
            title: 'Snake',
            icon: '🐍',
            description: 'Dirigez le serpent, mangez des pommes et évitez les murs.',
            controls: [
                { icon: '⌨️', desktop: 'Flèches / ZQSD', mobile: 'D-Pad Tactile' }
            ],
            onStart: function () {
                self.newGame();
            },
            onQuit: function () { 
                document.removeEventListener('keydown', self.boundKeydown);
                window.arcade.renderHome(); 
            }
        });
    }

    newGame() {
        this.clearTimers();
        if (this.gameInterval) clearInterval(this.gameInterval);
        this.gameInterval = null;
        if (window.arcade.audio) {
            window.arcade.audio.setContext('snake');
        }

        this.level = 1;
        this.applesEaten = 0;
        this.applesInLevel = 0;
        this.walls = [];
        this.direction = { x: 1, y: 0 };
        this.nextDirection = { x: 1, y: 0 };
        
        // Start in middle
        const mid = Math.floor(this.gridSize / 2);
        this.snake = [
            { x: mid, y: mid },
            { x: mid - 1, y: mid },
            { x: mid - 2, y: mid }
        ];

        this.updateStatsUI();
        this.setStatus('Trajectoire active. Mangez une pomme.');
        this.placeApple();
        this.draw();
        
        this.isPlaying = true;
        this.startGameLoop();
    }

    startGameLoop() {
        if (this.gameInterval) clearInterval(this.gameInterval);
        
        // La vitesse augmente (le délai diminue) par tranche jusqu'à un minimum
        const currentSpeed = Math.max(60, this.baseSpeed - (this.level - 1) * 8);
        
        this.gameInterval = setInterval(() => this.update(), currentSpeed);
    }

    update() {
        if (!this.isPlaying) return;

        this.direction = this.nextDirection;

        const head = { ...this.snake[0] };
        head.x += this.direction.x;
        head.y += this.direction.y;

        // Collision mur extérieur
        if (head.x < 0 || head.x >= this.gridSize || head.y < 0 || head.y >= this.gridSize) {
            return this.gameOver();
        }

        // Collision soi-même
        if (this.snake.some(segment => segment.x === head.x && segment.y === head.y)) {
            return this.gameOver();
        }

        // Collision murs générés aléatoirement
        if (this.walls.some(wall => wall.x === head.x && wall.y === head.y)) {
            return this.gameOver();
        }

        this.snake.unshift(head);

        // Pomme mangée ?
        if (head.x === this.apple.x && head.y === this.apple.y) {
            this.applesEaten++;
            this.applesInLevel++;
            
            if (window.arcade.audio) {
                window.arcade.audio.playTone(600, 'sine', 0.1, 0.1);
            }
            
            this.updateStatsUI();
            this.setStatus(`Pomme collectée. ${this.applesInLevel}/${this.applesToNextLevel} avant le prochain niveau.`);

            if (this.applesInLevel >= this.applesToNextLevel) {
                this.levelUp();
            } else {
                this.placeApple();
            }
        } else {
            this.snake.pop(); // Remove tail if no apple eaten
        }

        this.draw();
    }

    levelUp() {
        this.isPlaying = false;
        this.level++;
        this.applesInLevel = 0;
        
        if (window.arcade.audio) {
            window.arcade.audio.playTone(800, 'triangle', 0.2, 0.2);
            setTimeout(() => window.arcade.audio.playTone(1000, 'triangle', 0.3, 0.2), 200);
        }

        this.updateStatsUI();
        this.setStatus(`Niveau ${this.level}. Les murs arrivent, la vitesse augmente.`);
        
        // Reset la grille, on garde le serpent positionné au milieu
        const mid = Math.floor(this.gridSize / 2);
        this.snake = [
            { x: mid, y: mid },
            { x: mid - 1, y: mid },
            { x: mid - 2, y: mid }
        ];
        this.direction = { x: 1, y: 0 };
        this.nextDirection = { x: 1, y: 0 };
        this.updateStatsUI();
        
        this.generateWalls();
        this.placeApple();
        this.draw();

        // Flash de palier puis reprise courte pour laisser lire le feedback.
        const grid = this.container.querySelector('#sk-grid');
        grid.classList.add('level-up');
        this.flashTimeout = setTimeout(() => {
            grid.classList.remove('level-up');
        }, 260);
        this.resumeTimeout = setTimeout(() => {
            this.isPlaying = true;
            this.startGameLoop();
        }, 800);
    }

    generateWalls() {
        this.walls = [];
        // Nombre de murs augmente avec le niveau, max 20 murs
        const numWalls = Math.min(20, (this.level - 1) * 3);
        
        for (let i = 0; i < numWalls; i++) {
            let x, y;
            let secure = false;
            let attempts = 0;
            
            while (!secure && attempts < 50) {
                x = Math.floor(Math.random() * this.gridSize);
                y = Math.floor(Math.random() * this.gridSize);
                
                // Vérifier que ça ne spawn pas sur le serpent (qui sera toujours réinitialisé au milieu lors du levelup)
                // Ou trop proche du centre (sécurité 5x5 au centre)
                const mid = Math.floor(this.gridSize / 2);
                if (x >= mid - 3 && x <= mid + 3 && y >= mid - 3 && y <= mid + 3) {
                    attempts++;
                    continue;
                }

                // Vérifier s'il n'y a pas déjà un mur là
                if (this.walls.some(w => w.x === x && w.y === y)) {
                    attempts++;
                    continue;
                }

                secure = true;
                this.walls.push({ x, y });
            }
        }
    }

    placeApple() {
        let secure = false;
        let attempts = 0;

        while (!secure && attempts < 100) {
            this.apple.x = Math.floor(Math.random() * this.gridSize);
            this.apple.y = Math.floor(Math.random() * this.gridSize);

            // Pas sur le serpent
            let onSnake = this.snake.some(segment => segment.x === this.apple.x && segment.y === this.apple.y);
            // Pas sur un mur
            let onWall = this.walls.some(wall => wall.x === this.apple.x && wall.y === this.apple.y);

            if (!onSnake && !onWall) secure = true;
            attempts++;
        }
    }

    draw() {
        // Nettoyer la grille
        this.container.querySelectorAll('.sk-cell').forEach(c => {
            c.className = 'sk-cell'; // reset
            c.setAttribute('aria-label', `Case ${Number(c.dataset.x) + 1}, ${Number(c.dataset.y) + 1}`);
        });

        // Les murs
        this.walls.forEach(w => {
            const el = this.container.querySelector(`#sk-cell-${w.x}-${w.y}`);
            if (el) {
                el.classList.add('wall');
                el.setAttribute('aria-label', `Mur, case ${w.x + 1}, ${w.y + 1}`);
            }
        });

        // La pomme
        const aEl = this.container.querySelector(`#sk-cell-${this.apple.x}-${this.apple.y}`);
        if (aEl) {
            aEl.classList.add('apple');
            aEl.setAttribute('aria-label', `Pomme, case ${this.apple.x + 1}, ${this.apple.y + 1}`);
        }

        // Le serpent
        this.snake.forEach((s, i) => {
            const el = this.container.querySelector(`#sk-cell-${s.x}-${s.y}`);
            if (el) {
                el.classList.add('snake');
                if (i === 0) {
                    el.classList.add('head');
                    el.setAttribute('aria-label', `Tête du serpent, case ${s.x + 1}, ${s.y + 1}`);
                } else {
                    el.setAttribute('aria-label', `Serpent, case ${s.x + 1}, ${s.y + 1}`);
                }
            }
        });
    }

    updateStatsUI() {
        window.arcade.updateGameTopbarStat('snake-topbar', `${this.level} • ${this.applesInLevel}/${this.applesToNextLevel}`);
        const values = {
            '#sk-level': this.level,
            '#sk-apples-total': this.applesEaten,
            '#sk-apples-level': `${this.applesInLevel} / ${this.applesToNextLevel}`,
            '#sk-length': this.snake.length,
            '#sk-speed': `${(this.baseSpeed / Math.max(60, this.baseSpeed - (this.level - 1) * 8)).toFixed(1)}×`
        };
        Object.entries(values).forEach(([selector, value]) => {
            const element = this.container.querySelector(selector);
            if (element) element.textContent = value;
        });
    }

    setStatus(message) {
        const status = this.container.querySelector('#sk-status');
        if (status) status.textContent = message;
    }

    clearTimers() {
        if (this.flashTimeout) clearTimeout(this.flashTimeout);
        if (this.resumeTimeout) clearTimeout(this.resumeTimeout);
        this.flashTimeout = null;
        this.resumeTimeout = null;
    }

    gameOver() {
        this.isPlaying = false;
        clearInterval(this.gameInterval);
        this.gameInterval = null;
        this.setStatus('Collision détectée. Partie terminée.');

        if (window.arcade.audio) {
            window.arcade.audio.playTone(150, 'sawtooth', 0.5, 0.4);
            const grid = this.container.querySelector('#sk-grid');
            grid.classList.add('shake');
            this.flashTimeout = setTimeout(() => grid.classList.remove('shake'), 400);
        }

        const self = this;
        // Le titre doit être 'snake' pour coïncider avec l'ID du jeu 
        // Et on sauvegarde 'level' comme le score.
        window.arcade.showGameOverModal({
            title: 'snake',
            gameStatus: 'Partie terminée !',
            icon: '💥',
            stats: [
                { label: 'Niveau atteint', value: this.level },
                { label: 'Pommes totales', value: this.applesEaten }
            ],
            score: this.level,
            scoreType: 'points',
            onReplay: function () { self.newGame(); },
            onQuit: function () { 
                document.removeEventListener('keydown', self.boundKeydown);
                window.arcade.renderHome(); 
            }
        });
    }

    cleanup() {
        document.removeEventListener('keydown', this.boundKeydown);
        if (this.gameInterval) clearInterval(this.gameInterval);
        this.gameInterval = null;
        this.clearTimers();
        this.isPlaying = false;
    }
}
