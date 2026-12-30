// games/capitales.js
(function () {
    const STATE = {
        countries: [],
        currentQuestion: null,
        mode: null, // 'pays', 'capitale', 'mixte'
        currentSubMode: null,
        score: 0,
        questionsAsked: 0,
        totalQuestions: 10,
        options: [],
        mapWidget: null
    };

    const DOM = {};
    const FLAG_BASE_PATH = 'images/flags/4x3';

    function initCapitales(mountPoint) {
        mountPoint.innerHTML = `
            <div id="capitales-app" class="capitales-container cap-playfield fade-in">
                <div id="cap-topbar"></div>

                <main id="cap-game" class="cap-game" style="display: none;">
                    <header class="cap-session-header">
                        <div class="cap-session-heading">
                            <p class="cap-kicker">ATLAS / SESSION ACTIVE</p>
                            <div class="cap-title-row">
                                <h1>Jeu des Capitales</h1>
                                <span id="cap-question-index" class="cap-question-index">01 / 10</span>
                            </div>
                            <p id="cap-session-copy" class="cap-session-copy">Identifiez le pays, puis vérifiez sa position sur la carte.</p>
                        </div>
                        <div class="cap-progress-wrap">
                            <div class="cap-progress-meta">
                                <span>Progression</span>
                                <strong id="cap-progress-label">Question 01 / 10</strong>
                            </div>
                            <div id="cap-progress" class="cap-progress" role="progressbar" aria-label="Progression de la partie" aria-valuemin="0" aria-valuemax="10" aria-valuenow="0">
                                <span id="cap-progress-bar" class="cap-progress-bar"></span>
                            </div>
                        </div>
                    </header>

                    <section class="cap-main-grid" aria-labelledby="cap-question-text">
                        <div class="cap-prompt-column">
                            <div class="cap-flag-container">
                                <div class="cap-visual-meta">
                                    <span>Drapeau mystère</span>
                                    <span id="cap-flag-status">En attente de votre réponse</span>
                                </div>
                                <picture id="cap-flag-pic" role="img" aria-label="Drapeau à identifier"></picture>
                            </div>
                            <div class="cap-question-block">
                                <p class="cap-question-kicker">Question géographique</p>
                                <h2 id="cap-question-text" class="cap-question">Quel est ce pays ?</h2>
                            </div>
                        </div>

                        <div class="cap-answer-column">
                            <div class="cap-answer-head">
                                <div>
                                    <p class="cap-question-kicker">Poste de décision</p>
                                    <h2>Choisissez une réponse</h2>
                                </div>
                                <span class="cap-answer-count">5 options</span>
                            </div>
                            <div id="cap-options" class="cap-options-grid" role="group" aria-label="Réponses possibles"></div>
                            <div id="cap-feedback" class="cap-feedback" role="status" aria-live="polite" data-state="neutral"></div>
                            <button id="cap-next-btn" type="button" class="btn-secondary cap-next" style="display:none;">Question suivante <span aria-hidden="true">→</span></button>
                        </div>
                    </section>

                    <div id="cap-map-container" class="cap-map-root" aria-live="polite"></div>
                </main>
            </div>
        `;


        DOM.game = document.getElementById('cap-game');
        DOM.flagPic = document.getElementById('cap-flag-pic');
        DOM.questionText = document.getElementById('cap-question-text');
        DOM.mapContainer = document.getElementById('cap-map-container');
        DOM.optionsContainer = document.getElementById('cap-options');
        DOM.nextBtn = document.getElementById('cap-next-btn');
        DOM.topbar = document.getElementById('cap-topbar');
        DOM.questionIndex = document.getElementById('cap-question-index');
        DOM.sessionCopy = document.getElementById('cap-session-copy');
        DOM.progressLabel = document.getElementById('cap-progress-label');
        DOM.progress = document.getElementById('cap-progress');
        DOM.progressBar = document.getElementById('cap-progress-bar');
        DOM.flagStatus = document.getElementById('cap-flag-status');
        DOM.feedback = document.getElementById('cap-feedback');
        if (window.CapitalesMap && typeof window.CapitalesMap.create === 'function') {
            STATE.mapWidget = window.CapitalesMap.create(DOM.mapContainer);
        }

        DOM.nextBtn.addEventListener('click', generateQuestion);
        loadData();

        window._capitalesGame = {
            state: STATE,
            generateQuestion,
            startGame,
            stop: () => STATE.mapWidget?.destroy?.()
        };
        window.arcade.registerGameCleanup(() => window._capitalesGame?.stop?.(), 'capitales');

        // Afficher la modale de start après le chargement des données
        showStartScreen();
    }

    async function loadData() {
        if (STATE.countries.length > 0) return;
        try {
            const response = await fetch('games/data/capitales.json');
            if (!response.ok) throw new Error("Erreur chargement données");
            STATE.countries = await response.json();
        } catch (error) {
            window.arcade.showToast("Erreur lors du chargement des pays.");
        }
    }

    function showStartScreen() {
        window.arcade.showStartModal({
            title: 'Capitales',
            icon: '🌍',
            description: 'Testez vos connaissances en géographie !',
            controls: [
                { icon: '🏳️', desktop: 'Choisissez parmi 5 réponses possibles', mobile: 'Touchez la bonne réponse' }
            ],
            difficulty: {
                options: [
                    { value: 'pays', label: '🏳️ Nommer le Pays' },
                    { value: 'capitale', label: '🏙️ Nommer la Capitale' },
                    { value: 'mixte', label: '🎲 Mode Mixte' }
                ],
                default: 'pays'
            },
            onStart: function (mode) { startGame(mode || 'pays'); },
            onQuit: function () { window.arcade.renderHome(); }
        });
    }

    function startGame(mode) {
        if (STATE.countries.length < 5) {
            window.arcade.showToast("Les données ne sont pas encore prêtes.");
            return;
        }
        STATE.mode = mode;
        STATE.currentSubMode = null;
        STATE.score = 0;
        STATE.questionsAsked = 0;
        updateProgressUi();
        setFeedback('La session est prête. Identifiez le drapeau.', 'neutral');
        window.arcade.renderGameTopbar(DOM.topbar, {
            id: 'capitales-topbar',
            icon: '🌍',
            title: 'Jeu des Capitales',
            statLabel: 'Score',
            statValue: `0 / ${STATE.totalQuestions}`,
            difficulty: {
                selectId: 'cap-diff-select',
                value: STATE.mode,
                options: [
                    { value: 'pays', label: 'Nommer le Pays' },
                    { value: 'capitale', label: 'Nommer la Capitale' },
                    { value: 'mixte', label: 'Mode Mixte' }
                ],
                onChange: (newMode) => startGame(newMode)
            }
        });
        updateScoreBoard();

        DOM.game.style.display = 'flex';
        if (STATE.mapWidget && typeof STATE.mapWidget.clear === 'function') {
            STATE.mapWidget.clear();
        }

        generateQuestion();
    }

    function generateQuestion() {
        STATE.questionsAsked++;
        if (STATE.questionsAsked > STATE.totalQuestions) {
            endGame();
            return;
        }

        DOM.nextBtn.style.display = 'none';
        DOM.optionsContainer.innerHTML = '';
        DOM.optionsContainer.classList.remove('cap-options-grid-compact-mobile');
        DOM.flagPic.classList.remove('answered');
        DOM.flagPic.setAttribute('aria-label', 'Drapeau à identifier');
        setFeedback('Choisissez l’option qui correspond au drapeau.', 'neutral');
        if (DOM.flagStatus) DOM.flagStatus.textContent = 'En attente de votre réponse';
        if (STATE.mapWidget && typeof STATE.mapWidget.clear === 'function') {
            STATE.mapWidget.clear();
        }

        // Sélectionner 5 pays uniques aléatoirement
        const shuffled = [...STATE.countries].sort(() => 0.5 - Math.random());
        const selectedCountries = shuffled.slice(0, 5);

        // La bonne réponse est le premier des 5
        STATE.currentQuestion = selectedCountries[0];
        STATE.options = selectedCountries.sort(() => 0.5 - Math.random()); // Mélanger les options

        // Déterminer le sous-mode pour cette question si on est en mixte
        let currentSubMode = STATE.mode;
        if (currentSubMode === 'mixte') {
            currentSubMode = Math.random() > 0.5 ? 'pays' : 'capitale';
        }
        STATE.currentSubMode = currentSubMode;
        updateProgressUi();

        renderQuestion(currentSubMode);
    }

    function renderQuestion(mode) {
        const country = STATE.currentQuestion;

        renderFlag(country);

        if (mode === 'pays') {
            DOM.questionText.textContent = "À quel pays appartient ce drapeau ?";
        } else {
            DOM.questionText.textContent = `Quelle est la capitale de ce pays (${country.nom}) ?`;
        }

        // Créer les boutons d'options
        STATE.options.forEach(opt => {
            const btn = document.createElement('button');
            btn.className = 'cap-option-btn';
            btn.type = 'button';
            btn.textContent = mode === 'pays' ? opt.nom : opt.capitale;
            btn.setAttribute('aria-label', `Réponse : ${btn.textContent}`);
            btn.setAttribute('aria-pressed', 'false');
            btn.onclick = () => handleAnswer(opt, btn, mode);
            DOM.optionsContainer.appendChild(btn);
        });
    }

    function renderFlag(country) {
        const iso = String(country.iso || '').toLowerCase();
        const flagPath = `${FLAG_BASE_PATH}/${iso}.svg`;
        const img = document.createElement('img');
        img.src = flagPath;
        img.height = 120;
        img.alt = `Drapeau de ${country.nom}`;
        img.className = 'cap-flag-img';
        img.loading = 'eager';
        img.decoding = 'async';
        img.onerror = () => {
            const fallback = document.createElement('span');
            fallback.className = 'cap-flag-fallback';
            fallback.setAttribute('role', 'img');
            fallback.setAttribute('aria-label', `Drapeau indisponible pour ${country.nom}`);
            fallback.textContent = iso.toUpperCase();
            DOM.flagPic.replaceChildren(fallback);
        };

        DOM.flagPic.replaceChildren(img);
        DOM.flagPic.setAttribute('aria-label', img.alt);
    }

    function isCompactMobileView() {
        return typeof window !== 'undefined'
            && typeof window.matchMedia === 'function'
            && window.matchMedia('(max-width: 700px)').matches;
    }

    function hideWrongAnswersOnMobile(allBtns) {
        if (!isCompactMobileView()) return;
        allBtns.forEach((btn) => {
            if (!btn.classList.contains('correct')) {
                btn.classList.add('cap-option-hidden-mobile');
                btn.setAttribute('aria-hidden', 'true');
            }
        });
        DOM.optionsContainer.classList.add('cap-options-grid-compact-mobile');
    }

    function handleAnswer(selectedOpt, clickedBtn, mode) {
        // Désactiver tous les boutons
        const allBtns = DOM.optionsContainer.querySelectorAll('.cap-option-btn');
        allBtns.forEach(btn => {
            btn.disabled = true;
            btn.setAttribute('aria-pressed', 'false');
        });
        clickedBtn.setAttribute('aria-pressed', 'true');

        DOM.flagPic.classList.add('answered'); // Pour d'éventuels effets CSS
        if (DOM.flagStatus) DOM.flagStatus.textContent = 'Réponse enregistrée';

        const isCorrect = selectedOpt.iso === STATE.currentQuestion.iso;

        if (isCorrect) {
            clickedBtn.classList.add('correct');
            STATE.score++;
            updateScoreBoard();
            window.arcade.showToast('✅ Bonne réponse !');
            setFeedback(`Bonne réponse : ${STATE.currentQuestion.nom}.`, 'success');
        } else {
            clickedBtn.classList.add('wrong');
            // Trouver et mettre en surbrillance la bonne réponse
            allBtns.forEach(btn => {
                const correctText = mode === 'pays' ? STATE.currentQuestion.nom : STATE.currentQuestion.capitale;
                if (btn.textContent === correctText) {
                    btn.classList.add('correct');
                }
            });
            window.arcade.showToast('❌ Oups !');
            setFeedback(`Réponse attendue : ${mode === 'pays' ? STATE.currentQuestion.nom : STATE.currentQuestion.capitale}.`, 'error');
        }

        hideWrongAnswersOnMobile(allBtns);
        DOM.nextBtn.style.display = 'block';
        if (STATE.mapWidget && typeof STATE.mapWidget.show === 'function') {
            const locationLabel = `${STATE.currentQuestion.capitale}, ${STATE.currentQuestion.nom}`;
            STATE.mapWidget.show(locationLabel, STATE.currentQuestion.iso);
        }
        if (DOM.sessionCopy) DOM.sessionCopy.textContent = 'Réponse validée. Consultez la carte puis continuez votre exploration.';
    }

    function updateScoreBoard() {
        window.arcade.updateGameTopbarStat('capitales-topbar', `${STATE.score} / ${STATE.totalQuestions}`);
        window.arcade.updateGameTopbarDifficulty('capitales-topbar', STATE.mode);
    }

    function updateProgressUi() {
        const current = Math.min(STATE.questionsAsked, STATE.totalQuestions);
        const displayCurrent = String(Math.max(current, 1)).padStart(2, '0');
        const total = String(STATE.totalQuestions).padStart(2, '0');
        const progressValue = Math.max(current, 1);
        const percent = Math.round((progressValue / STATE.totalQuestions) * 100);

        if (DOM.questionIndex) DOM.questionIndex.textContent = `${displayCurrent} / ${total}`;
        if (DOM.progressLabel) DOM.progressLabel.textContent = `Question ${displayCurrent} / ${total}`;
        if (DOM.progress) {
            DOM.progress.setAttribute('aria-valuenow', String(progressValue));
            DOM.progress.setAttribute('aria-valuetext', `Question ${progressValue} sur ${STATE.totalQuestions}`);
        }
        if (DOM.progressBar) DOM.progressBar.style.width = `${percent}%`;
    }

    function setFeedback(message, state) {
        if (!DOM.feedback) return;
        DOM.feedback.textContent = message;
        DOM.feedback.dataset.state = state || 'neutral';
    }

    function endGame() {
        DOM.game.style.display = 'none';
        if (STATE.mapWidget && typeof STATE.mapWidget.clear === 'function') {
            STATE.mapWidget.clear();
        }

        const modeLabels = { 'pays': 'Pays', 'capitale': 'Capitale', 'mixte': 'Mixte' };
        window.arcade.showGameOverModal({
            title: 'capitales',
            gameStatus: 'Partie Terminée !',
            icon: '🌍',
            stats: [
                { label: 'Score final', value: `${STATE.score} / ${STATE.totalQuestions}` },
                { label: 'Mode', value: modeLabels[STATE.mode] || 'Mixte' }
            ],
            score: STATE.score,
            scoreType: 'points',
            onReplay: function () { showStartScreen(); },
            onQuit: function () { window.arcade.renderHome(); }
        });
    }

    // Exposer l'initialisation globalement
    window.initCapitales = function (mountPoint) {
        initCapitales(mountPoint);
        // showStartScreen est déjà appelé dans initCapitales(mountPoint)
    };
})();
