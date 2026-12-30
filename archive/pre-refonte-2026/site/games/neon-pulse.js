class NeonPulseGame {
    constructor(container) {
        this.container = container;
        this.gameState = 'start'; // start, playing, gameover, win
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.maxLevel = 10;
        
        // Configuration Canvas
        this.width = 800;
        this.height = 600;
        
        // Entités
        this.paddle = {
            w: 120, h: 15,
            x: this.width / 2 - 60,
            y: this.height - 30,
            speed: 8,
            dx: 0
        };
        this.balls = []; // Gestion multi-balles prévue
        
        this.keys = { ArrowLeft: false, ArrowRight: false, q: false, d: false };
        this.lastTime = 0;
        this.animationFrame = null;
        
        this.bricks = [];
        this.brickRows = 0;
        this.brickCols = 0;
        
        this.particles = [];
        this.powerups = [];
        this.lasers = [];
        this.paddleTimeout = null;
        this.laserTimeout = null;
        this._mobileLaserBtn = null;
        
        this.defineLevels();

        // Détection mobile (doit être avant renderLayout)
        this.isMobile = window.innerWidth <= 950 || ('ontouchstart' in window);

        this.renderLayout();
        this.bindEvents();
    }

    defineLevels() {
        // Types: 0=vide, 1=classique(1HP), 2=renforcé(2PHP), 9=mur(incassable)
        this.levelsData = [
            // Level 1
            [
                [1,1,1,1,1,1,1,1,1,1],
                [1,1,1,1,1,1,1,1,1,1],
                [1,1,1,1,1,1,1,1,1,1]
            ],
            // Level 2
            [
                [1,0,1,0,1,0,1,0,1,0],
                [0,1,0,1,0,1,0,1,0,1],
                [1,0,1,0,1,0,1,0,1,0],
                [0,1,0,1,0,1,0,1,0,1]
            ],
            // Level 3
            [
                [2,2,2,2,2,2,2,2,2,2],
                [1,1,1,1,1,1,1,1,1,1],
                [1,1,1,1,1,1,1,1,1,1]
            ],
            // Level 4
            [
                [2,1,2,1,2,1,2,1,2,1],
                [1,2,1,2,1,2,1,2,1,2],
                [9,9,1,1,1,1,1,1,9,9]
            ],
            // Level 5
            [
                [0,0,0,0,2,2,0,0,0,0],
                [0,0,0,1,1,1,1,0,0,0],
                [0,0,1,1,1,1,1,1,0,0],
                [0,1,1,1,9,9,1,1,1,0],
                [1,1,1,1,1,1,1,1,1,1]
            ],
            // Level 6
            [
                [9,1,1,9,1,1,9,1,1,9],
                [1,2,2,1,2,2,1,2,2,1],
                [1,2,2,1,2,2,1,2,2,1],
                [9,1,1,9,1,1,9,1,1,9]
            ],
            // Level 7
            [
                [2,2,2,2,2,2,2,2,2,2],
                [9,0,0,0,0,0,0,0,0,9],
                [2,2,2,2,2,2,2,2,2,2],
                [1,1,1,1,1,1,1,1,1,1]
            ],
            // Level 8
            [
                [1,2,1,2,9,9,2,1,2,1],
                [1,1,1,1,2,2,1,1,1,1],
                [2,2,2,2,1,1,2,2,2,2],
                [1,1,1,1,1,1,1,1,1,1]
            ],
            // Level 9
            [
                [9,2,9,2,9,2,9,2,9,2],
                [1,1,1,1,1,1,1,1,1,1],
                [2,9,2,9,2,9,2,9,2,9],
                [1,1,1,1,1,1,1,1,1,1]
            ],
            // Level 10
            [
                [2,2,2,2,2,2,2,2,2,2],
                [2,9,9,2,2,2,2,9,9,2],
                [2,9,9,2,2,2,2,9,9,2],
                [2,2,2,2,2,2,2,2,2,2],
                [1,1,1,1,1,1,1,1,1,1],
                [1,1,1,1,1,1,1,1,1,1]
            ]
        ];
    }

    renderLayout() {
        this.container.innerHTML = `
            <div id="view-neon-pulse" class="np-container">
                <div id="np-topbar"></div>
                <main class="np-game" aria-labelledby="np-title">
                    <header class="np-session-header">
                        <div class="np-session-heading">
                            <p class="np-kicker">SIGNAL / BREAKER PROTOCOL</p>
                            <div class="np-title-row">
                                <h1 id="np-title">Gardez le signal en mouvement.</h1>
                                <span class="np-level-index">10 niveaux</span>
                            </div>
                            <p class="np-session-copy">Déplacez la raquette, lisez les rebonds et exploitez les bonus avant que la balle ne quitte le terrain.</p>
                        </div>
                        <div class="np-session-readout">
                            <span class="np-readout-label">État</span>
                            <strong id="np-state-value">PRÊT</strong>
                            <span id="np-status" class="np-status" role="status" aria-live="polite">Préparez votre première trajectoire.</span>
                        </div>
                    </header>

                    <div class="np-workspace">
                        <section class="np-board-panel" aria-labelledby="np-board-title">
                            <div class="np-panel-heading">
                                <div>
                                    <p class="np-panel-kicker">Zone de jeu</p>
                                    <h2 id="np-board-title">Lisez les rebonds.</h2>
                                </div>
                                <span class="np-board-count">800 × 600</span>
                            </div>
                            <div class="np-canvas-container" id="np-canvas-container">
                                <canvas id="np-canvas" width="${this.width}" height="${this.height}" role="img" aria-label="Terrain Neon Pulse : raquette, balle, briques et bonus" tabindex="0"></canvas>
                            </div>
                            <div class="np-board-footer">
                                <span>Les briques renforcées demandent deux impacts.</span>
                                <span class="np-board-legend"><span class="np-legend-dot np-legend-dot-ball"></span> balle <span class="np-legend-dot np-legend-dot-paddle"></span> raquette</span>
                            </div>
                        </section>

                        <aside class="np-side-panel" aria-label="Télémétrie et commandes Neon Pulse">
                            <section class="np-telemetry-panel" aria-labelledby="np-telemetry-title">
                                <div class="np-side-heading">
                                    <p class="np-panel-kicker">Télémétrie</p>
                                    <h2 id="np-telemetry-title">Surveillez le signal.</h2>
                                </div>
                                <div class="np-stats-grid" aria-label="Statistiques de partie">
                                    <div class="np-stat-box"><span class="np-stat-label">Score</span><strong id="np-score" class="np-stat-value">0</strong></div>
                                    <div class="np-stat-box"><span class="np-stat-label">Niveau</span><strong id="np-level" class="np-stat-value">1 / 10</strong></div>
                                    <div class="np-stat-box"><span class="np-stat-label">Vies</span><strong id="np-lives" class="np-stat-value">3</strong></div>
                                    <div class="np-stat-box"><span class="np-stat-label">Briques</span><strong id="np-bricks" class="np-stat-value">0</strong></div>
                                </div>
                                <div id="np-powerup" class="np-powerup-readout" role="status" aria-live="polite">Aucun bonus actif.</div>
                            </section>

                            <section class="np-control-panel" aria-labelledby="np-controls-title">
                                <div class="np-side-heading">
                                    <p class="np-panel-kicker">Commandes</p>
                                    <h2 id="np-controls-title">Pilotez la raquette.</h2>
                                </div>
                                <div class="np-controls-copy">
                                    <span><kbd>←</kbd><kbd>→</kbd> ou <kbd>Q</kbd><kbd>D</kbd> déplacer</span>
                                    <span><kbd>Espace</kbd> / clic tirer le laser si disponible</span>
                                </div>
                                <p class="np-mobile-help">Glissez directement sur le terrain pour suivre la raquette.</p>
                            </section>

                            <div class="np-rules">
                                <span class="np-panel-kicker">Règle express</span>
                                <p>Trois vies par niveau. Détruisez toutes les briques pour ouvrir le niveau suivant ; le laser, la multiballe et la raquette large tombent comme bonus.</p>
                            </div>
                        </aside>
                    </div>
                </main>
            </div>
        `;

        window.arcade.renderGameTopbar('#np-topbar', {
            id: 'neon-pulse-topbar',
            icon: '☄️',
            title: 'Neon Pulse',
            statLabel: 'Niveau / Vies',
            statValue: `${this.level} • ${'❤️'.repeat(this.lives)}`
        });

        this.canvas = this.container.querySelector('#np-canvas');
        this.ctx = this.canvas.getContext('2d');

        if (window.arcade && window.arcade.showStartModal) {
            window.arcade.showStartModal({
                title: "Neon Pulse",
                icon: "🎮",
                description: "Détruisez les briques et accumulez les bonus ! (3 vies par niveau)",
                controls: [
                    { icon: '⌨️', desktop: 'Flèches / Q D', mobile: 'Glisser' },
                    { icon: '🖱️', desktop: 'Souris', mobile: 'Tactile' },
                    { icon: '🔥', desktop: 'Clic / Espace (Laser)', mobile: 'Toucher (Laser)' }
                ],
                onStart: () => this.startGame()
            });
        } else {
            this.startGame();
        }
    }

    bindEvents() {
        // --- Détection mobile ---
        this.isMobile = window.innerWidth <= 950 || ('ontouchstart' in window);

        // --- Conversion coordonnées CSS vers coordonnées Canvas internes ---
        this._touchToCanvasX = (clientX) => {
            const rect = this.canvas.getBoundingClientRect();
            const ratio = this.width / rect.width;
            return (clientX - rect.left) * ratio;
        };

        // --- Clavier (Desktop) ---
        this.keydownHandler = (e) => {
            const key = e.key.toLowerCase();
            if (e.key === 'ArrowLeft' || key === 'q') this.keys.ArrowLeft = true;
            if (e.key === 'ArrowRight' || key === 'd') this.keys.ArrowRight = true;
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || key === 'q' || key === 'd' || e.code === 'Space') {
                e.preventDefault();
            }
            if (e.code === 'Space' && this.paddle.laser && this.gameState === 'playing') this.shootLaser();
        };
        this.keyupHandler = (e) => {
            const key = e.key.toLowerCase();
            if (e.key === 'ArrowLeft' || key === 'q') this.keys.ArrowLeft = false;
            if (e.key === 'ArrowRight' || key === 'd') this.keys.ArrowRight = false;
        };
        window.addEventListener('keydown', this.keydownHandler);
        window.addEventListener('keyup', this.keyupHandler);

        // --- Souris (Desktop) ---
        this.mouseMoveHandler = (e) => {
            const x = this._touchToCanvasX(e.clientX);
            this.paddle.x = Math.max(0, Math.min(this.width - this.paddle.w, x - this.paddle.w / 2));
        };
        this.mouseDownHandler = (e) => {
            e.preventDefault();
            if (this.paddle.laser && this.gameState === 'playing') this.shootLaser();
        };
        this.canvas.addEventListener('mousemove', this.mouseMoveHandler);
        this.canvas.addEventListener('mousedown', this.mouseDownHandler);

        // --- Tactile (Mobile) ---
        this.touchStartHandler = (e) => {
            e.preventDefault();
            if (!e.touches[0]) return;
            const x = this._touchToCanvasX(e.touches[0].clientX);
            this.paddle.x = Math.max(0, Math.min(this.width - this.paddle.w, x - this.paddle.w / 2));
        };
        this.touchMoveHandler = (e) => {
            e.preventDefault();
            if (!e.touches[0]) return;
            const x = this._touchToCanvasX(e.touches[0].clientX);
            this.paddle.x = Math.max(0, Math.min(this.width - this.paddle.w, x - this.paddle.w / 2));
        };
        this.canvas.addEventListener('touchstart', this.touchStartHandler, { passive: false });
        this.canvas.addEventListener('touchmove', this.touchMoveHandler, { passive: false });

        // --- Bouton Laser Mobile ---
        if (this.isMobile) {
            this._setupMobileLaserBtn();
        }
    }

    // Crée un bouton de tir laser flottant dédié au mobile
    _setupMobileLaserBtn() {
        const btn = document.createElement('button');
        btn.id = 'np-mobile-laser-btn';
        btn.type = 'button';
        btn.className = 'np-mobile-laser-btn';
        btn.textContent = '🔥';
        btn.setAttribute('aria-label', 'Tirer le laser');
        document.body.appendChild(btn);
        this._mobileLaserBtn = btn;

        this.laserBtnHandler = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (this.paddle.laser && this.gameState === 'playing') this.shootLaser();
        };
        btn.addEventListener('click', this.laserBtnHandler);

        // Affichage conditionnel via le cycle de powerup
        this._updateMobileLaserBtnVisibility();
    }

    // Gère l'affichage/masquage du bouton laser mobile
    _updateMobileLaserBtnVisibility() {
        if (this._mobileLaserBtn) {
            this._mobileLaserBtn.style.display = this.paddle.laser ? 'flex' : 'none';
            this._mobileLaserBtn.setAttribute('aria-hidden', this.paddle.laser ? 'false' : 'true');
        }
    }

    unbindEvents() {
        if (this.keydownHandler) window.removeEventListener('keydown', this.keydownHandler);
        if (this.keyupHandler) window.removeEventListener('keyup', this.keyupHandler);
        if (this.canvas) {
            if (this.mouseMoveHandler) this.canvas.removeEventListener('mousemove', this.mouseMoveHandler);
            if (this.mouseDownHandler) this.canvas.removeEventListener('mousedown', this.mouseDownHandler);
            if (this.touchStartHandler) this.canvas.removeEventListener('touchstart', this.touchStartHandler);
            if (this.touchMoveHandler) this.canvas.removeEventListener('touchmove', this.touchMoveHandler);
        }
        if (this._mobileLaserBtn && this.laserBtnHandler) {
            this._mobileLaserBtn.removeEventListener('click', this.laserBtnHandler);
        }
        this.keys.ArrowLeft = false;
        this.keys.ArrowRight = false;
    }

    initBall() {
        this.balls = [{
            x: this.width / 2,
            y: this.paddle.y - 15,
            r: 8,
            speed: 6,
            dx: 4 * (Math.random() > 0.5 ? 1 : -1),
            dy: -6, // vers le haut
            laser: false,
            trail: []
        }];
    }

    startGame() {
        if (this.animationFrame) cancelAnimationFrame(this.animationFrame);
        clearTimeout(this.paddleTimeout);
        clearTimeout(this.laserTimeout);
        this.paddleTimeout = null;
        this.laserTimeout = null;
        this.gameState = 'playing';
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.keys.ArrowLeft = false;
        this.keys.ArrowRight = false;
        this.initLevel();
        this.paddle.x = this.width / 2 - this.paddle.w / 2;
        this.initBall();
        this.updateHUD();
        this.setStatus('Manche active. Gardez la balle en mouvement.');
        
        this.lastTime = performance.now();
        this.animationFrame = requestAnimationFrame((t) => this.loop(t));
    }

    initLevel() {
        this.bricks = [];
        this.powerups = [];
        this.lasers = [];
        this.paddle.w = 100;
        this.paddle.laser = false;
        
        // Clmap du niveau
        const lvlIdx = Math.min(this.level - 1, this.levelsData.length - 1);
        const layout = this.levelsData[lvlIdx];
        
        this.brickRows = layout.length;
        this.brickCols = layout[0].length;
        
        const padding = 10;
        const offsetTop = 60;
        const offsetLeft = 40;
        
        const bw = (this.width - offsetLeft * 2 - padding * (this.brickCols - 1)) / this.brickCols;
        const bh = 25;
        
        for (let r = 0; r < this.brickRows; r++) {
            for (let c = 0; c < this.brickCols; c++) {
                let type = layout[r][c];
                if (type === 0) continue;
                
                let hp = type === 2 ? 2 : (type === 9 ? Infinity : 1);
                
                this.bricks.push({
                    x: offsetLeft + c * (bw + padding),
                    y: offsetTop + r * (bh + padding),
                    w: bw,
                    h: bh,
                    type: type, // 1, 2, 9
                    hp: hp,
                    maxHp: hp
                });
            }
        }
    }

    nextLevel() {
        this.level++;
        if (this.level > this.maxLevel) {
            this.gameWin();
            return;
        }
        this.initLevel();
        this.initBall();
        this.updateHUD();
        this.setStatus(`Niveau ${this.level}. Nouveau couloir chargé.`);
    }

    updateHUD() {
        window.arcade.updateGameTopbarStat('neon-pulse-topbar', `${this.level} • ${'❤️'.repeat(this.lives)}`);
        const values = {
            '#np-score': this.score,
            '#np-level': `${this.level} / ${this.maxLevel}`,
            '#np-lives': this.lives,
            '#np-bricks': this.bricks.filter((brick) => brick.type !== 9).length
        };
        Object.entries(values).forEach(([selector, value]) => {
            const element = this.container.querySelector(selector);
            if (element) element.textContent = value;
        });
        const powerup = this.container.querySelector('#np-powerup');
        if (powerup) {
            if (this.paddle.laser) powerup.textContent = 'Laser actif — tirez avec Espace ou le bouton.';
            else if (this.paddle.w > 100) powerup.textContent = 'Raquette large active.';
            else if (this.balls.length > 1) powerup.textContent = `${this.balls.length} balles actives.`;
            else powerup.textContent = 'Aucun bonus actif.';
        }
    }

    setStatus(message) {
        const status = this.container.querySelector('#np-status');
        if (status) status.textContent = message;
        const state = this.container.querySelector('#np-state-value');
        if (state) {
            const labels = { playing: 'ACTIF', gameover: 'ÉCHEC', win: 'GAGNÉ', start: 'PRÊT', stopped: 'PAUSE' };
            state.textContent = labels[this.gameState] || this.gameState.toUpperCase();
        }
    }

    loop(timestamp) {
        if (this.gameState !== 'playing') return;
        
        // deltaTime pour rendre la vitesse indépendante du framerate si besoin
        const dt = (timestamp - this.lastTime) / 16.66; // basé sur 60fps
        this.lastTime = timestamp;

        this.update(dt);
        this.draw();
        
        if (this.gameState === 'playing') {
            this.animationFrame = requestAnimationFrame((t) => this.loop(t));
        }
    }

    update(dt) {
        // Déplacement Paddle (clavier)
        if (this.keys.ArrowLeft) this.paddle.x -= this.paddle.speed * dt;
        if (this.keys.ArrowRight) this.paddle.x += this.paddle.speed * dt;
        // Contraintes murs
        this.paddle.x = Math.max(0, Math.min(this.width - this.paddle.w, this.paddle.x));

        // Powerups (Descente et ramassage)
        for (let i = this.powerups.length - 1; i >= 0; i--) {
            let p = this.powerups[i];
            p.y += p.dy * dt;
            if (p.y > this.height) {
                this.powerups.splice(i, 1);
                continue;
            }
            if (p.x < this.paddle.x + this.paddle.w && p.x + p.w > this.paddle.x &&
                p.y < this.paddle.y + this.paddle.h && p.y + p.h > this.paddle.y) {
                this.applyPowerup(p.type);
                this.powerups.splice(i, 1);
            }
        }

        // Lasers
        for (let i = this.lasers.length - 1; i >= 0; i--) {
            let l = this.lasers[i];
            l.y += l.dy * dt;
            let hit = false;
            
            if (l.y < 0) { hit = true; } // Hors écran
            else {
                for (let j = this.bricks.length - 1; j >= 0; j--) {
                    let br = this.bricks[j];
                    if (l.y < br.y + br.h && l.y + l.h > br.y &&
                        l.x < br.x + br.w && l.x + l.w > br.x) {
                        
                        hit = true;
                        if (br.type !== 9) {
                            br.hp--;
                            if (br.hp <= 0) {
                                this.score += (br.maxHp * 10);
                                this.createExplosion(br.x + br.w/2, br.y + br.h/2, this.getBrickColor(br.type, br.maxHp));
                                this.spawnPowerup(br.x + br.w/2, br.y + br.h/2);
                                this.bricks.splice(j, 1);
                                this.updateHUD();
                            }
                        }
                        if (window.arcade && window.arcade.audio) window.arcade.audio.playTone(300, 'square', 0.05);
                        break;
                    }
                }
            }
            if (hit) this.lasers.splice(i, 1);
        }

        // Boucle Balles (Update)
        for (let i = this.balls.length - 1; i >= 0; i--) {
            let b = this.balls[i];
            
            b.x += b.dx * dt;
            b.y += b.dy * dt;
            
            // Trail
            b.trail.push({x: b.x, y: b.y});
            if (b.trail.length > 15) b.trail.shift();
            
            // Collisions Box (Murs Haut/Gauche/Droite)
            if (b.x - b.r < 0) { b.x = b.r; b.dx *= -1; }
            else if (b.x + b.r > this.width) { b.x = this.width - b.r; b.dx *= -1; }
            if (b.y - b.r < 0) { b.y = b.r; b.dy *= -1; }
            
            // Collision bas (Perte de balle)
            if (b.y + b.r > this.height) {
                this.balls.splice(i, 1);
                continue;
            }
            
            // Collision Paddle (Cercle / Rectangle)
            if (
                b.y + b.r >= this.paddle.y && b.y - b.r <= this.paddle.y + this.paddle.h &&
                b.x + b.r >= this.paddle.x && b.x - b.r <= this.paddle.x + this.paddle.w
            ) {
                // Rebond
                b.y = this.paddle.y - b.r;
                b.dy = -Math.abs(b.dy); // Force la montée
                
                // Angle dynamique calculé (Distance par rapport au centre)
                const hitPoint = b.x - (this.paddle.x + this.paddle.w / 2);
                // ratio de -1 à 1
                const ratio = hitPoint / (this.paddle.w / 2);
                
                // Max angle (e.g. 60 degrés) => modifie la vélocité x
                b.dx = ratio * b.speed * 1.2;
                // Normalisation pour conserver le speed constant
                const currentSpeedStr = Math.sqrt(b.dx*b.dx + b.dy*b.dy);
                b.dx = (b.dx / currentSpeedStr) * b.speed;
                b.dy = (b.dy / currentSpeedStr) * b.speed;
                
                if (window.arcade && window.arcade.audio) {
                    window.arcade.audio.playTone(300, 'sine', 0.1);
                }
            }
            
            // Collisions Balles / Briques
            for (let j = this.bricks.length - 1; j >= 0; j--) {
                let br = this.bricks[j];
                // Check AABB collision
                if (
                    b.y + b.r > br.y && b.y - b.r < br.y + br.h &&
                    b.x + b.r > br.x && b.x - b.r < br.x + br.w
                ) {
                    // Calcul si on tape verticalement ou horizontalement
                    // On vérifie de quel côté on a traversé
                    let OverlapLeft = b.x + b.r - br.x;
                    let OverlapRight = br.x + br.w - (b.x - b.r);
                    let OverlapTop = b.y + b.r - br.y;
                    let OverlapBottom = br.y + br.h - (b.y - b.r);
                    
                    let minOverlap = Math.min(OverlapLeft, OverlapRight, OverlapTop, OverlapBottom);
                    
                    // Si pas mode laser, on rebondit
                    if (!b.laser) {
                        if (minOverlap === OverlapLeft || minOverlap === OverlapRight) {
                            b.dx *= -1;
                        } else {
                            b.dy *= -1;
                        }
                    }

                    // Dégâts
                    if (br.type !== 9) {
                        br.hp--;
                        if (window.arcade && window.arcade.audio) {
                            window.arcade.audio.playTone(br.hp === 0 ? 600 : 400, 'square', 0.1);
                        }
                        
                        if (br.hp <= 0) {
                            this.score += (br.maxHp * 10);
                            this.updateHUD();
                            this.createExplosion(br.x + br.w/2, br.y + br.h/2, this.getBrickColor(br.type, br.maxHp));
                            this.spawnPowerup(br.x + br.w/2 - 10, br.y + br.h/2 - 10);
                            this.bricks.splice(j, 1);
                            this.shakeScreen(false); // Léger shake
                        }
                    } else {
                        // Mur incassable
                        if (window.arcade && window.arcade.audio) window.arcade.audio.playTone(150, 'sawtooth', 0.1);
                    }
                    
                    // Si on touche un bloc on continue pas la détection pour cette frame
                    break; 
                }
            }
        }
        
        // Update particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            let p = this.particles[i];
            p.x += p.dx * dt;
            p.y += p.dy * dt;
            p.life -= 0.05 * dt;
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
        
        // Check win condition (no breakable bricks left)
        let breakableLeft = this.bricks.filter(br => br.type !== 9).length;
        if (breakableLeft === 0 && this.gameState === 'playing') {
            this.nextLevel();
        }

        // Gestion de perte de vue (toutes les balles tombées)
        if (this.balls.length === 0) {
            this.handleLifeLost();
        }
    }

    shakeScreen(heavy = false) {
        const cw = this.container.querySelector('#np-canvas-container');
        if (cw) {
            // Pour ré-trigger l'animation
            cw.classList.remove('np-shake-active');
            void cw.offsetWidth;
            cw.style.animationDuration = heavy ? '0.4s' : '0.15s';
            // Le class de base np-shake-active est dans CSS
            cw.classList.add('np-shake-active');
        }
    }

    createExplosion(x, y, color) {
        for (let i = 0; i < 15; i++) {
            this.particles.push({
                x, y,
                dx: (Math.random() - 0.5) * 8,
                dy: (Math.random() - 0.5) * 8,
                life: 1.0,
                color: color
            });
        }
    }

    getBrickColor(type, hp) {
        if (type === 9) return '#475569';
        if (type === 2) return hp === 2 ? '#c084fc' : '#a855f7';
        return '#34d399';
    }

    spawnPowerup(x, y) {
        if (Math.random() < 0.15) {
            let type;
            if (Math.random() < 0.05) { // 5% de chance parmi les 15%, très rare
                type = 'life';
            } else {
                const types = ['multiball', 'largepaddle', 'laser'];
                type = types[Math.floor(Math.random() * types.length)];
            }
            this.powerups.push({ x, y, w: 24, h: 24, dy: 15, type });
        }
    }

    applyPowerup(type) {
        if (window.arcade && window.arcade.audio) window.arcade.audio.playTone(800, 'square', 0.1);
        
        if (type === 'life') {
            this.lives = Math.min(3, this.lives + 1); // Capped at 3 relative to request "limite de 3 vies par niveau"
        } else if (type === 'multiball') {
            const b = this.balls[0] || { x: this.paddle.x + this.paddle.w/2, y: this.paddle.y - 10, r: 5 };
            this.balls.push({ x: b.x, y: b.y, dx: -200, dy: -300, r: b.r, speed: 360, trail: [] });
            this.balls.push({ x: b.x, y: b.y, dx: 200, dy: -300, r: b.r, speed: 360, trail: [] });
        } else if (type === 'largepaddle') {
            this.paddle.w = 150;
            clearTimeout(this.paddleTimeout);
            this.paddleTimeout = setTimeout(() => {
                this.paddle.w = 100;
                this.updateHUD();
            }, 10000);
        } else if (type === 'laser') {
            this.paddle.laser = true;
            this._updateMobileLaserBtnVisibility();
            clearTimeout(this.laserTimeout);
            this.laserTimeout = setTimeout(() => {
                this.paddle.laser = false;
                this._updateMobileLaserBtnVisibility();
                this.updateHUD();
            }, 8000);
        }
        const labels = {
            life: 'Vie récupérée.',
            multiball: 'Multiballe active.',
            largepaddle: 'Raquette large active.',
            laser: 'Laser actif. Tirez avec Espace ou le bouton.'
        };
        this.updateHUD();
        this.setStatus(labels[type] || 'Bonus récupéré.');
    }

    shootLaser() {
        // Anti spam 300ms
        const now = performance.now();
        if (!this.lastShoot || now - this.lastShoot > 300) {
            if (window.arcade && window.arcade.audio) window.arcade.audio.playTone(600, 'square', 0.05);
            this.lasers.push({ x: this.paddle.x + 5, y: this.paddle.y, w: 4, h: 15, dy: -600 });
            this.lasers.push({ x: this.paddle.x + this.paddle.w - 9, y: this.paddle.y, w: 4, h: 15, dy: -600 });
            this.lastShoot = now;
        }
    }

    handleLifeLost() {
        this.lives--;
        this.paddle.laser = false;
        this.paddle.w = 100;
        this._updateMobileLaserBtnVisibility();
        this.updateHUD();
        
        this.shakeScreen(true); // Gros shake

        if (this.lives > 0) {
            this.setStatus(`Balle perdue. ${this.lives} vie${this.lives > 1 ? 's' : ''} restante${this.lives > 1 ? 's' : ''}.`);
            this.initBall();
        } else {
            this.gameOver();
        }
    }

    draw() {
        this.clearCanvas();
        
        // Mode de composition pour effets néon
        this.ctx.globalCompositeOperation = 'lighter';
        
        // Traînées balles (Trails)
        this.balls.forEach(b => {
            if (b.trail.length > 0) {
                this.ctx.beginPath();
                this.ctx.moveTo(b.trail[0].x, b.trail[0].y);
                for (let i = 1; i < b.trail.length; i++) {
                    this.ctx.lineTo(b.trail[i].x, b.trail[i].y);
                }
                this.ctx.strokeStyle = `rgba(244, 114, 182, 0.4)`;
                this.ctx.lineWidth = b.r * 2;
                this.ctx.lineCap = 'round';
                this.ctx.lineJoin = 'round';
                this.ctx.shadowBlur = 10;
                this.ctx.shadowColor = '#f472b6';
                this.ctx.stroke();
            }
        });
        
        this.ctx.globalCompositeOperation = 'source-over';
        
        // Dessin Paddle
        const paddleGradient = this.ctx.createLinearGradient(this.paddle.x, this.paddle.y, this.paddle.x + this.paddle.w, this.paddle.y + this.paddle.h);
        paddleGradient.addColorStop(0, '#b5f7ff');
        paddleGradient.addColorStop(0.42, '#38bdf8');
        paddleGradient.addColorStop(1, '#1474cf');
        this.ctx.fillStyle = paddleGradient;
        this.ctx.shadowColor = '#38bdf8';
        this.ctx.shadowBlur = 15;
        this.drawRoundedRect(this.paddle.x, this.paddle.y, this.paddle.w, this.paddle.h, 5);
        this.ctx.fill();
        // Canons laser visuels
        if (this.paddle.laser) {
            this.ctx.fillStyle = '#ef4444'; // Rouge
            this.ctx.fillRect(this.paddle.x + 2, this.paddle.y - 5, 8, 5);
            this.ctx.fillRect(this.paddle.x + this.paddle.w - 10, this.paddle.y - 5, 8, 5);
        }
        
        // Lasers
        this.ctx.fillStyle = '#ef4444';
        this.ctx.shadowColor = '#ef4444';
        this.ctx.shadowBlur = 10;
        this.lasers.forEach(l => {
            this.ctx.fillRect(l.x, l.y, l.w, l.h);
        });
        
        // Briques
        this.bricks.forEach(br => {
            const color = this.getBrickColor(br.type, br.hp);
            this.ctx.fillStyle = color;
            this.ctx.shadowColor = br.type !== 9 ? color : 'transparent';
            this.ctx.shadowBlur = br.type !== 9 ? 10 : 0;
            
            this.drawRoundedRect(br.x, br.y, br.w, br.h, 5);
            this.ctx.fill();
            this.ctx.strokeStyle = 'rgba(255,255,255,0.3)';
            this.ctx.lineWidth = 1;
            this.drawRoundedRect(br.x, br.y, br.w, br.h, 5);
            this.ctx.stroke();
        });

        // Particules
        this.particles.forEach(p => {
            this.ctx.globalAlpha = p.life;
            this.ctx.fillStyle = p.color;
            this.ctx.shadowColor = p.color;
            this.ctx.shadowBlur = 10;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, 4 * p.life, 0, Math.PI * 2);
            this.ctx.fill();
        });
        this.ctx.globalAlpha = 1.0;

        // Powerups
        this.powerups.forEach(p => {
            this.ctx.fillStyle = '#1e293b';
            this.ctx.shadowBlur = 0;
            this.drawRoundedRect(p.x, p.y, p.w, p.h, 5);
            this.ctx.fill();
            this.ctx.lineWidth = 2;
            
            this.ctx.shadowBlur = 8;
            if (p.type === 'multiball') {
                this.ctx.strokeStyle = '#f472b6';
                this.ctx.shadowColor = '#f472b6';
            } else if (p.type === 'largepaddle') {
                this.ctx.strokeStyle = '#38bdf8';
                this.ctx.shadowColor = '#38bdf8';
            } else if (p.type === 'laser') {
                this.ctx.strokeStyle = '#ef4444';
                this.ctx.shadowColor = '#ef4444';
            } else if (p.type === 'life') {
                this.ctx.strokeStyle = '#10b981';
                this.ctx.shadowColor = '#10b981';
            }
            this.drawRoundedRect(p.x, p.y, p.w, p.h, 5);
            this.ctx.stroke();
            this.ctx.fillStyle = this.ctx.strokeStyle;
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.font = 'bold 14px "Press Start 2P"';
            this.ctx.fillText(p.type[0].toUpperCase(), p.x + p.w/2, p.y + p.h/2 + 2);
        });

        // Dessin Balle(s)
        this.ctx.fillStyle = '#f472b6'; // Rose pulse
        this.ctx.shadowColor = '#f472b6';
        this.ctx.shadowBlur = 10;
        
        this.balls.forEach(b => {
            this.ctx.beginPath();
            this.ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            this.ctx.fill();
        });
        
        // Reset shadow
        this.ctx.shadowBlur = 0;
    }

    clearCanvas() {
        const background = this.ctx.createLinearGradient(0, 0, this.width, this.height);
        background.addColorStop(0, '#06152d');
        background.addColorStop(0.52, '#091f3d');
        background.addColorStop(1, '#120c2e');
        this.ctx.fillStyle = background;
        this.ctx.fillRect(0, 0, this.width, this.height);
        this.ctx.strokeStyle = 'rgba(101, 212, 234, 0.08)';
        this.ctx.lineWidth = 1;
        for (let x = 40; x < this.width; x += 40) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.height);
            this.ctx.stroke();
        }
        for (let y = 40; y < this.height; y += 40) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.width, y);
            this.ctx.stroke();
        }
    }

    drawRoundedRect(x, y, width, height, radius) {
        const r = Math.min(radius, width / 2, height / 2);
        this.ctx.beginPath();
        this.ctx.moveTo(x + r, y);
        this.ctx.lineTo(x + width - r, y);
        this.ctx.quadraticCurveTo(x + width, y, x + width, y + r);
        this.ctx.lineTo(x + width, y + height - r);
        this.ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
        this.ctx.lineTo(x + r, y + height);
        this.ctx.quadraticCurveTo(x, y + height, x, y + height - r);
        this.ctx.lineTo(x, y + r);
        this.ctx.quadraticCurveTo(x, y, x + r, y);
        this.ctx.closePath();
    }
    
    gameWin() {
        this.gameState = 'win';
        this.setStatus('Tous les niveaux sont franchis. Victoire totale.');
        if (window.arcade && window.arcade.showGameOverModal) {
            window.arcade.showGameOverModal({
                title: "neon-pulse",
                gameStatus: "Victoire Totale !",
                icon: "🏆",
                stats: [
                    { label: "Niveau Atteint", value: this.level }
                ],
                score: this.level,
                onReplay: () => this.startGame()
            });
        }
    }

    gameOver() {
        this.gameState = 'gameover';
        this.setStatus('Toutes les vies sont perdues. Partie terminée.');
        if (window.arcade && window.arcade.showGameOverModal) {
            window.arcade.showGameOverModal({
                title: "neon-pulse",
                gameStatus: "Game Over",
                icon: "💥",
                stats: [
                    { label: "Niveau Atteint", value: this.level }
                ],
                score: this.level,
                onReplay: () => this.startGame()
            });
        }
    }

    stop() {
        this.gameState = 'stopped';
        if (this.animationFrame) cancelAnimationFrame(this.animationFrame);
        this.animationFrame = null;
        clearTimeout(this.paddleTimeout);
        clearTimeout(this.laserTimeout);
        this.paddleTimeout = null;
        this.laserTimeout = null;
        // Nettoyage bouton laser mobile
        if (this._mobileLaserBtn) {
            this._mobileLaserBtn.remove();
            this._mobileLaserBtn = null;
        }
        this.unbindEvents();
    }
}

// Point d'entrée pour l'Arcade
window.initNeonPulse = function (container) {
    const game = new NeonPulseGame(container);
    window._neonPulseGame = game;
    const observer = new MutationObserver((mutations) => {
        if (!document.body.contains(container)) {
            game.stop();
            observer.disconnect();
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    if (window.arcade.registerGameCleanup) {
        window.arcade.registerGameCleanup(() => {
            game.stop();
            observer.disconnect();
        }, 'neon-pulse');
    }
};
