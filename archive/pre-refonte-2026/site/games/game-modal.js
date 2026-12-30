/**
 * Système de Modales Standardisé — Arcade
 * Fonctions utilitaires pour les écrans de démarrage et de fin de jeu.
 */

(function () {
    if (!window.arcade) window.arcade = {};

    function safeJsonParse(rawValue, fallback = null) {
        if (!rawValue) return fallback;
        try {
            return JSON.parse(rawValue);
        } catch (error) {
            console.warn('Donnée locale ignorée car JSON invalide:', error);
            return fallback;
        }
    }

    function removeModal(modal) {
        if (!modal) return;
        if (typeof modal.__arcadeModalCleanup === 'function') {
            modal.__arcadeModalCleanup();
        }
        modal.remove();
    }

    function enhanceModalAccessibility(modal, onEscape) {
        const previousFocus = document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        const title = modal.querySelector('h2');
        const description = modal.querySelector('.modal-description');
        if (title) {
            title.id = title.id || `${modal.id}-title`;
            modal.setAttribute('aria-labelledby', title.id);
        }
        if (description) {
            description.id = description.id || `${modal.id}-description`;
            modal.setAttribute('aria-describedby', description.id);
        }
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');

        const getFocusable = () => Array.from(modal.querySelectorAll(
            'button:not([disabled]), [href], select:not([disabled]), input:not([disabled]), textarea:not([disabled])'
        ));

        const onKeydown = (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                removeModal(modal);
                if (onEscape) onEscape();
                return;
            }
            if (event.key !== 'Tab') return;
            const focusable = getFocusable();
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener('keydown', onKeydown);
        modal.__arcadeModalCleanup = () => {
            document.removeEventListener('keydown', onKeydown);
            if (previousFocus && previousFocus.isConnected && typeof previousFocus.focus === 'function') {
                previousFocus.focus({ preventScroll: true });
            }
        };

        const focusFirstControl = () => {
            const firstFocusable = modal.querySelector('#modal-btn-start, #modal-btn-replay') || getFocusable()[0];
            if (firstFocusable) {
                firstFocusable.focus();
            }
        };
        focusFirstControl();
        requestAnimationFrame(focusFirstControl);
    }

    function ensureGameTopbarStyles() {
        if (document.getElementById('arcade-game-topbar-styles')) return;
        const style = document.createElement('style');
        style.id = 'arcade-game-topbar-styles';
        style.textContent = `
            .game-topbar {
                display: flex;
                flex-direction: column;
                align-items: stretch;
                gap: 0.6rem;
                padding: 0.85rem 0.95rem;
                margin-bottom: 0.75rem;
                border: 1px solid var(--border);
                background: var(--glass-bg, var(--card-bg));
                border-radius: var(--radius);
                backdrop-filter: blur(10px);
                -webkit-backdrop-filter: blur(10px);
            }
            .game-topbar-left {
                display: flex;
                align-items: flex-start;
                gap: 0.6rem;
                min-width: 0;
            }
            .game-topbar-icon {
                font-size: 1.3rem;
                line-height: 1;
            }
            .game-topbar-title {
                margin: 0;
                font-size: 1.1rem;
                color: var(--text-primary);
                line-height: 1.15;
                white-space: normal;
                word-break: break-word;
                overflow-wrap: anywhere;
                max-width: 100%;
            }
            .game-topbar-right {
                display: grid;
                grid-template-columns: 1fr;
                gap: 0.45rem;
                width: 100%;
            }
            .game-topbar-difficulty {
                display: flex;
                align-items: center;
                gap: 0.5rem;
                justify-content: space-between;
                width: 100%;
            }
            .game-topbar-difficulty label {
                font-size: 0.74rem;
                text-transform: uppercase;
                letter-spacing: 0.06em;
                color: var(--text-secondary);
                font-weight: 600;
            }
            .game-topbar-difficulty select {
                background: var(--card-bg-alt);
                color: var(--text-primary);
                border: 1px solid var(--border);
                border-radius: 8px;
                font-family: inherit;
                height: var(--control-height, var(--btn-height));
                padding: 0 0.6rem;
            }
            .game-topbar-stat {
                display: flex;
                align-items: center;
                gap: 0.5rem;
                justify-content: space-between;
                width: 100%;
            }
            .game-topbar-stat-label {
                font-size: 0.74rem;
                text-transform: uppercase;
                letter-spacing: 0.06em;
                color: var(--text-secondary);
                font-weight: 600;
            }
            .game-topbar-stat-value {
                font-weight: 700;
                color: var(--accent);
                font-variant-numeric: tabular-nums;
                max-width: 100%;
                overflow-wrap: anywhere;
                text-align: right;
                line-height: 1.25;
                min-height: 1.25rem;
            }
            @media (min-width: 900px) {
                .game-topbar {
                    grid-template-columns: minmax(0, 1fr) minmax(260px, auto);
                    display: grid;
                    align-items: center;
                }
            }
            @media (max-width: 520px) {
                .game-topbar {
                    gap: 0.36rem;
                    min-height: 0;
                    margin: 0.1rem 0 0.42rem;
                    padding: 0.5rem 0.56rem 0.5rem 2.35rem;
                    border-radius: 14px;
                }
                .game-topbar-left {
                    align-items: center;
                    gap: 0.42rem;
                }
                .game-topbar-icon {
                    font-size: 1.05rem;
                }
                .game-topbar-title {
                    font-size: 0.9rem;
                    line-height: 1.08;
                }
                .game-topbar-right {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 0.3rem;
                }
                .game-topbar-difficulty,
                .game-topbar-stat {
                    justify-content: space-between;
                    width: 100%;
                    min-width: 0;
                    gap: 0.25rem;
                }
                .game-topbar-difficulty label,
                .game-topbar-stat-label {
                    font-size: 0.62rem;
                    letter-spacing: 0.035em;
                }
                .game-topbar-difficulty select {
                    width: 100%;
                    max-width: 100%;
                    height: 30px;
                    padding: 0 0.36rem;
                    font-size: 0.76rem;
                }
                .game-topbar-stat-value {
                    font-size: 0.78rem;
                    line-height: 1.12;
                    min-height: 1rem;
                }
            }
        `;
        document.head.appendChild(style);
    }

    /**
     * Crée une topbar standardisée de jeu.
     * @param {HTMLElement|string} target - Node ou sélecteur CSS de montage.
     * @param {Object} config
     */
    window.arcade.renderGameTopbar = function (target, config) {
        ensureGameTopbarStyles();
        const mountNode = typeof target === 'string' ? document.querySelector(target) : target;
        if (!mountNode || !config) return null;

        const barId = config.id || `topbar-${Date.now()}`;
        const difficulty = config.difficulty || null;
        const hasDifficulty = !!(difficulty && Array.isArray(difficulty.options) && difficulty.options.length > 0);
        const diffSelectId = hasDifficulty ? (difficulty.selectId || `${barId}-difficulty`) : null;

        const difficultyHTML = hasDifficulty
            ? `
                <div class="game-topbar-difficulty">
                    <label for="${diffSelectId}">Difficulté</label>
                    <select id="${diffSelectId}" data-role="difficulty-select">
                        ${difficulty.options.map(opt => `<option value="${opt.value}" ${opt.value === difficulty.value ? 'selected' : ''}>${opt.label}</option>`).join('')}
                    </select>
                </div>
              `
            : '';

        mountNode.innerHTML = `
            <div class="game-topbar card" data-topbar-id="${barId}" role="region" aria-label="Informations de la partie : ${config.title || 'Jeu'}">
                <div class="game-topbar-left">
                    <span class="game-topbar-icon" aria-hidden="true">${config.icon || '🎮'}</span>
                    <h2 class="game-topbar-title">${config.title || 'Jeu'}</h2>
                </div>
                <div class="game-topbar-right">
                    ${difficultyHTML}
                    <div class="game-topbar-stat">
                        <span class="game-topbar-stat-label" data-role="stat-label">${config.statLabel || 'Score'}</span>
                        <span class="game-topbar-stat-value" data-role="stat-value" aria-live="polite">${config.statValue || '0'}</span>
                    </div>
                </div>
            </div>
        `;

        if (hasDifficulty && typeof difficulty.onChange === 'function') {
            const diffSelect = mountNode.querySelector(`#${diffSelectId}`);
            if (diffSelect) {
                diffSelect.addEventListener('change', (e) => difficulty.onChange(e.target.value));
            }
        }

        return mountNode.querySelector(`[data-topbar-id="${barId}"]`);
    };

    window.arcade.updateGameTopbarStat = function (barId, value) {
        const bar = document.querySelector(`[data-topbar-id="${barId}"]`);
        if (!bar) return;
        const statNode = bar.querySelector('[data-role="stat-value"]');
        if (statNode) statNode.textContent = value;
    };

    window.arcade.updateGameTopbarDifficulty = function (barId, value) {
        const bar = document.querySelector(`[data-topbar-id="${barId}"]`);
        if (!bar) return;
        const select = bar.querySelector('[data-role="difficulty-select"]');
        if (select) select.value = value;
    };

    /**
     * Affiche la modale de démarrage d'un jeu.
     * @param {Object} config
     * @param {string} config.title - Nom du jeu
     * @param {string} config.icon - Emoji du jeu
     * @param {string} config.description - Phrase d'accroche
     * @param {Array} [config.controls] - Liste { icon, desktop, mobile }
     * @param {Object|null} [config.difficulty] - { options: [{value, label}], default: string }
     * @param {Object|null} [config.settings] - { groups: [{ id, label, options: [{ key, label, default, help }] }] }
     * @param {Function} config.onStart - Callback(difficulty, settings) au clic "Commencer"
     * @param {Function} [config.onQuit] - Callback au clic "Menu Principal"
     */
    window.arcade.showStartModal = function (config) {
        const existingModal = document.getElementById('game-start-modal');
        if (existingModal) removeModal(existingModal);

        const isMobile = window.innerWidth <= 950 || ('ontouchstart' in window);

        // Construction du HTML des contrôles
        let controlsHTML = '';
        if (config.controls && config.controls.length > 0) {
            const items = config.controls.map(ctrl => {
                const text = isMobile ? (ctrl.mobile || ctrl.desktop) : ctrl.desktop;
                return `<li><span class="modal-ctrl-icon">${ctrl.icon || ''}</span> ${text}</li>`;
            }).join('');
            controlsHTML = `
                <div class="modal-controls-section">
                    <span class="modal-section-label">Contrôles</span>
                    <ul class="modal-controls-list">${items}</ul>
                </div>
            `;
        }

        // Construction du sélecteur de difficulté
        let difficultyHTML = '';
        let selectedDifficulty = config.difficulty ? config.difficulty.default : null;

        if (config.difficulty && config.difficulty.options.length > 0) {
            const buttons = config.difficulty.options.map(opt => {
                const isDefault = opt.value === config.difficulty.default;
                return `<button class="modal-diff-btn ${isDefault ? 'active' : ''}" data-diff="${opt.value}">${opt.label}</button>`;
            }).join('');
            difficultyHTML = `
                <div class="modal-difficulty-section">
                    <span class="modal-section-label">Difficulté</span>
                    <div class="modal-difficulty-selector">${buttons}</div>
                </div>
            `;
        }

        // Construction des réglages optionnels (toggles/checkbox)
        let settingsHTML = '';
        const selectedSettings = {};
        if (config.settings && Array.isArray(config.settings.groups) && config.settings.groups.length > 0) {
            const groupsHTML = config.settings.groups.map((group) => {
                const options = Array.isArray(group.options) ? group.options : [];
                const optionsHTML = options.map((opt) => {
                    const key = String(opt.key || '').trim();
                    if (!key) return '';
                    const checked = opt.default === true;
                    selectedSettings[key] = checked;
                    const help = opt.help ? `<span class="modal-setting-help">${opt.help}</span>` : '';
                    return `
                        <label class="modal-setting-item">
                            <input type="checkbox" class="modal-setting-checkbox" data-setting-key="${key}" ${checked ? 'checked' : ''}>
                            <span class="modal-setting-label">${opt.label || key}</span>
                            ${help}
                        </label>
                    `;
                }).join('');
                return `
                    <div class="modal-settings-group" data-settings-group="${group.id || ''}">
                        <span class="modal-section-label">${group.label || 'Réglages'}</span>
                        <div class="modal-settings-options">${optionsHTML}</div>
                    </div>
                `;
            }).join('');
            settingsHTML = `<div class="modal-settings-section">${groupsHTML}</div>`;
        }

        // Affichage du meilleur score si existant
        let bestScoreHTML = '';
        const savedScoreRaw = localStorage.getItem(`arcade_hs_${config.title}`);
        if (savedScoreRaw) {
            const savedData = safeJsonParse(savedScoreRaw, null);
            if (savedData) {
                const scoreLabel = savedData.type === 'time' ? 'Meilleur Temps' : 'Meilleur Score';
                const scoreValue = savedData.type === 'time' ? formatTime(savedData.score) : savedData.score;
                bestScoreHTML = `
                    <div class="modal-best-score" style="margin-top: 1rem; padding: 0.5rem; background: var(--card-bg-alt); border-radius: var(--radius); text-align: center; border: 1px solid var(--border);">
                        <span style="font-size: 0.8rem; color: var(--text-secondary); text-transform: uppercase;">🏆 ${scoreLabel}</span>
                        <div style="font-size: 1.2rem; font-weight: bold; color: var(--accent);">${scoreValue}</div>
                    </div>
                `;
            }
        }


        const modal = document.createElement('div');
        modal.className = 'modal-overlay game-modal-overlay';
        modal.id = 'game-start-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-game-icon">${config.icon || '🎮'}</div>
                <h2>${config.title || 'Jeu'}</h2>
                <p class="modal-description">${config.description || ''}</p>
                ${bestScoreHTML}
                ${controlsHTML}
                ${difficultyHTML}
                ${settingsHTML}
                <div class="modal-actions">
                    <button id="modal-btn-start" class="btn-primary" autofocus>Commencer</button>
                    <button id="modal-btn-quit" class="btn-secondary">Menu Principal</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        enhanceModalAccessibility(modal, () => {
            if (config.onQuit) config.onQuit();
            else window.arcade.renderHome();
        });

        // Gestion des boutons de difficulté
        if (config.difficulty) {
            modal.querySelectorAll('.modal-diff-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    modal.querySelectorAll('.modal-diff-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    selectedDifficulty = btn.dataset.diff;
                });
            });
        }

        modal.querySelectorAll('.modal-setting-checkbox').forEach((checkbox) => {
            checkbox.addEventListener('change', () => {
                const key = checkbox.dataset.settingKey;
                if (!key) return;
                selectedSettings[key] = !!checkbox.checked;
            });
        });

        document.getElementById('modal-btn-start').addEventListener('click', () => {
            removeModal(modal);
            if (config.onStart) config.onStart(selectedDifficulty, selectedSettings);
        });

        document.getElementById('modal-btn-quit').addEventListener('click', () => {
            removeModal(modal);
            if (config.onQuit) {
                config.onQuit();
            } else {
                window.arcade.renderHome();
            }
        });
    };

    /**
     * Helper pour formater le temps en MM:SS
     */
    function formatTime(seconds) {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    }

    /**
     * Affiche la modale de fin de jeu avec gestion des High Scores locaux.
     * @param {Object} config
     * @param {string} config.title - Titre du jeu (utilisé comme clé de sauvegarde, ex: "Sudoku")
     * @param {string} config.gameStatus - "Victoire !", "Game Over", etc.
     * @param {string} [config.icon] - Emoji de contexte
     * @param {Array} [config.stats] - [{ label, value }] (Statistiques détaillées optionnelles)
     * @param {number} [config.score] - Score principal ou temps de la partie
     * @param {string} [config.scoreType] - 'points' ou 'time' (défaut: 'points')
     * @param {Function} config.onReplay - Callback "Rejouer"
     * @param {Function} [config.onQuit] - Callback "Menu Principal"
     */
    window.arcade.showGameOverModal = function (config) {
        const activeGameId = window.arcade && window.arcade.state ? window.arcade.state.currentView : null;
        const modalGameId = config && (config.gameId || config.title);
        if (activeGameId && activeGameId !== 'home' && modalGameId && modalGameId !== activeGameId) {
            return;
        }

        const existingModal = document.getElementById('game-over-modal');
        if (existingModal) removeModal(existingModal);

        let newRecordHTML = '';
        let isNewRecord = false;
        const scoreType = config.scoreType || 'points';

        // Gestion du High Score Local si un score est fourni
        if (config.score !== undefined && config.title) {
            const storageKey = `arcade_hs_${config.title}`;
            const savedScoreRaw = localStorage.getItem(storageKey);
            let savedData = safeJsonParse(savedScoreRaw, null);

            if (!savedData) {
                // Premier score enregistré
                isNewRecord = true;
                localStorage.setItem(storageKey, JSON.stringify({ score: config.score, type: scoreType, date: new Date().toISOString() }));
            } else {
                // Comparaison (si points: plus grand c'est mieux. si temps: plus petit c'est mieux)
                if (scoreType === 'points' && config.score > savedData.score) {
                    isNewRecord = true;
                    localStorage.setItem(storageKey, JSON.stringify({ score: config.score, type: scoreType, date: new Date().toISOString() }));
                } else if (scoreType === 'time' && config.score < savedData.score) {
                    isNewRecord = true;
                    localStorage.setItem(storageKey, JSON.stringify({ score: config.score, type: scoreType, date: new Date().toISOString() }));
                }
            }
        }

        if (isNewRecord) {
            newRecordHTML = `
                <div class="new-record-badge" style="background: var(--success); color: white; padding: 0.5rem 1rem; border-radius: 20px; font-weight: bold; font-size: 0.9rem; margin-bottom: 1rem; display: inline-block; animation: pop 0.4s cubic-bezier(.175,.885,.32,1.275);">
                    🎉 NOUVEAU RECORD !
                </div>
            `;
        }

        // Construction des stats détaillées
        let statsHTML = '';
        if (config.stats && config.stats.length > 0) {
            const rows = config.stats.map(s =>
                `<div class="modal-stat-row">
                    <span class="modal-stat-label">${s.label}</span>
                    <span class="modal-stat-value">${s.value}</span>
                </div>`
            ).join('');
            statsHTML = `<div class="modal-stats-grid">${rows}</div>`;
        }

        const modal = document.createElement('div');
        modal.className = 'modal-overlay game-modal-overlay';
        modal.id = 'game-over-modal';
        modal.innerHTML = `
            <div class="modal-content">
                ${config.icon ? `<div class="modal-game-icon">${config.icon}</div>` : ''}
                <h2>${config.gameStatus || 'Fin'}</h2>
                ${newRecordHTML}
                ${statsHTML}
                <div class="modal-actions">
                    <button id="modal-btn-replay" class="btn-primary" autofocus>Rejouer</button>
                    ${config.extraButton ? `<button id="modal-btn-extra" class="btn-secondary">${config.extraButton.label}</button>` : ''}
                    <button id="modal-btn-home" class="btn-secondary">Menu Principal</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        enhanceModalAccessibility(modal, () => {
            if (config.onQuit) config.onQuit();
            else window.arcade.renderHome();
        });

        document.getElementById('modal-btn-replay').addEventListener('click', () => {
            removeModal(modal);
            if (config.onReplay) config.onReplay();
        });

        if (config.extraButton) {
            document.getElementById('modal-btn-extra').addEventListener('click', () => {
                // On peut choisir de fermer la modale ou non, ici on ferme avant d'exécuter l'action
                removeModal(modal);
                if (config.extraButton.onClick) config.extraButton.onClick();
            });
        }

        document.getElementById('modal-btn-home').addEventListener('click', () => {
            removeModal(modal);
            if (config.onQuit) {
                config.onQuit();
            } else {
                window.arcade.renderHome();
            }
        });
    };
})();
