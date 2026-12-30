// games/blind-test.js
(function () {
    const STATE = {
        tracks: [],
        currentQuestion: null,
        mode: null, // 'blockbusters', 'animation', 'classique', 'mixte'
        score: 0,
        questionsAsked: 0,
        totalQuestions: 5, // 5 questions pour un blind test rapide
        options: []
    };

    const DOM = {};

    async function initBlindTest(mountPoint) {
        mountPoint.innerHTML = `
            <div id="blindtest-app" class="blindtest-container bt-playfield fade-in">
                <div id="bt-topbar"></div>

                <main id="bt-game" class="bt-game" style="display: none;">
                    <header class="bt-session-header">
                        <div class="bt-session-heading">
                            <p class="bt-kicker">SIGNAL / 8-BIT FREQUENCY</p>
                            <div class="bt-title-row">
                                <h1>Blind Test Musical</h1>
                                <span id="bt-question-index" class="bt-question-index">01 / 05</span>
                            </div>
                            <p class="bt-session-copy">Écoutez le motif, mémorisez sa signature, puis identifiez le titre.</p>
                        </div>
                        <div class="bt-progress-wrap">
                            <div class="bt-progress-meta">
                                <span>Progression</span>
                                <strong id="bt-progress-label">Question 01 / 05</strong>
                            </div>
                            <div id="bt-progress" class="bt-progress" role="progressbar" aria-label="Progression de la partie" aria-valuemin="0" aria-valuemax="5" aria-valuenow="1" aria-valuetext="Question 1 sur 5">
                                <span id="bt-progress-bar" class="bt-progress-bar"></span>
                            </div>
                        </div>
                    </header>

                    <section class="bt-listening-layout" aria-label="Console de blind test">
                        <div class="bt-listening-column">
                            <div class="bt-player-container">
                                <div class="bt-player-meta">
                                    <span>Signal audio</span>
                                    <span id="bt-track-state">Lecture en cours</span>
                                </div>
                                <div class="audio-waves" id="bt-audio-waves" aria-hidden="true">
                                    <span></span><span></span><span></span><span></span><span></span>
                                </div>
                                <p class="bt-status" id="bt-status-text" role="status" aria-live="polite">Écoute en cours...</p>
                                <div class="bt-signal-line" aria-hidden="true"><span></span></div>
                            </div>
                            <div class="bt-playback-row">
                                <button id="bt-replay-btn" type="button" class="control-btn bt-replay" style="display:none;"><span aria-hidden="true">↻</span> Réécouter</button>
                                <p class="bt-playback-hint">Le son se lance après votre clic sur Commencer.</p>
                            </div>
                        </div>

                        <div class="bt-answer-column">
                            <div class="bt-answer-head">
                                <p class="bt-question-kicker">Poste d’identification</p>
                                <h2 id="bt-question-text" class="bt-question">Quel est ce titre ?</h2>
                            </div>
                            <div id="bt-options" class="bt-options-grid" role="group" aria-label="Titres proposés"></div>
                            <div id="bt-feedback" class="bt-feedback" role="status" aria-live="polite" data-state="neutral">Sélectionnez le titre qui correspond à la mélodie.</div>
                            <button id="bt-next-btn" type="button" class="btn-secondary bt-next" style="display:none;">Musique suivante <span aria-hidden="true">→</span></button>
                        </div>
                    </section>
                </main>
            </div>
        `;

        DOM.game = document.getElementById('bt-game');
        DOM.waves = document.getElementById('bt-audio-waves');
        DOM.statusText = document.getElementById('bt-status-text');
        DOM.optionsContainer = document.getElementById('bt-options');
        DOM.nextBtn = document.getElementById('bt-next-btn');
        DOM.replayBtn = document.getElementById('bt-replay-btn');
        DOM.topbar = document.getElementById('bt-topbar');
        DOM.questionIndex = document.getElementById('bt-question-index');
        DOM.progressLabel = document.getElementById('bt-progress-label');
        DOM.progress = document.getElementById('bt-progress');
        DOM.progressBar = document.getElementById('bt-progress-bar');
        DOM.trackState = document.getElementById('bt-track-state');
        DOM.feedback = document.getElementById('bt-feedback');

        DOM.nextBtn.addEventListener('click', generateQuestion);
        DOM.replayBtn.addEventListener('click', () => playCurrentMelody());

        window._blindTestGame = {
            state: STATE,
            generateQuestion,
            playCurrentMelody,
            stop
        };
        window.arcade.registerGameCleanup(stop, 'blind-test');
        await loadData();
        if (mountPoint.isConnected && STATE.tracks.length >= 5) showStartScreen();
    }

    async function loadData() {
        if (STATE.tracks.length > 0) return;
        try {
            const response = await fetch('games/data/blind-test.json');
            if (!response.ok) throw new Error("Erreur chargement musiques");
            STATE.tracks = await response.json();
        } catch (error) {
            window.arcade.showToast("Erreur lors du chargement des partitions.");
        }
    }

    function showStartScreen() {
        window.arcade.showStartModal({
            title: 'Blind Test 8-Bits',
            icon: '🎵',
            description: 'Devinez les titres des musiques célèbres jouées par le synthétiseur rétro.',
            controls: [
                { icon: '🎧', desktop: 'Montez le son', mobile: 'Montez le son' },
                { icon: '🖱️', desktop: 'Sélectionnez le bon titre', mobile: 'Touchez le bon titre' }
            ],
            onStart: function () { startGame('mixte'); },
            onQuit: function () { window.arcade.renderHome(); }
        });
    }

    function startGame(mode) {
        if (STATE.tracks.length < 5) {
            window.arcade.showToast("Les musiques ne sont pas prêtes.");
            return;
        }

        // Auto-Unmute : Si le son est coupé, on l'active (car l'utilisateur vient de cliquer sur "Commencer")
        if (window.arcade.audio && window.arcade.audio.isMuted) {
            if (typeof window.arcade.toggleAudio === 'function') {
                window.arcade.toggleAudio();
            } else {
                window.arcade.audio.toggleMute();
            }
            window.arcade.showToast("🎵 Le son a été activé automatiquement");
        }

        // Couper la BGM de fond de l'arcade car on va jouer du son
        if (window.arcade.audio) {
            if (typeof window.arcade.audio.suspendBgm === 'function') {
                window.arcade.audio.suspendBgm(true);
            } else if (typeof window.arcade.audio.pauseMusic === 'function') {
                window.arcade.audio.pauseMusic();
            }
        }

        STATE.mode = mode;
        STATE.score = 0;
        STATE.questionsAsked = 0;
        updateProgressUi();
        setFeedback('Écoutez la mélodie avant de choisir un titre.', 'neutral');

        window.arcade.renderGameTopbar(DOM.topbar, {
            id: 'blind-test-topbar',
            icon: '🎵',
            title: 'Blind Test Musical',
            statLabel: 'Score',
            statValue: `0 / ${STATE.totalQuestions}`
        });
        DOM.nextBtn.textContent = "Musique Suivante ➡️"; // Réinitialisation du bouton
        updateScoreBoard();

        DOM.game.style.display = 'flex';
        generateQuestion();
    }

    function generateQuestion() {
        window.arcade.audio.stopMelody(); // S'assurer que ça s'arrête

        STATE.questionsAsked++;
        if (STATE.questionsAsked > STATE.totalQuestions) {
            endGame();
            return;
        }

        DOM.nextBtn.style.display = 'none';
        DOM.replayBtn.style.display = 'none';
        DOM.optionsContainer.innerHTML = '';
        DOM.waves.classList.add('playing');
        setPlaybackStatus('Écoute en cours...', 'Lecture en cours');
        setFeedback('Écoutez la mélodie avant de choisir un titre.', 'neutral');
        updateProgressUi();

        // Filtrer les pistes par thème
        let availableTracks = STATE.tracks;
        if (STATE.mode !== 'mixte') {
            availableTracks = STATE.tracks.filter(t => t.theme === STATE.mode);
        }

        // Si pas assez de pistes pour des questions uniques, on mélange tout 
        // ou on rejoue des existantes (ici on les mélange juste).
        const shuffledPool = [...availableTracks].sort(() => 0.5 - Math.random());

        // Sélectionner la bonne réponse (la première)
        STATE.currentQuestion = shuffledPool[0];

        // Pour les options fausses, on peut piocher dans tout le catalogue pour plus de choix
        const allOtherTracks = [...STATE.tracks].filter(t => t.id !== STATE.currentQuestion.id).sort(() => 0.5 - Math.random());

        // On prend 4 mauvaises réponses
        const falseOptions = allOtherTracks.slice(0, 4);

        STATE.options = [STATE.currentQuestion, ...falseOptions].sort(() => 0.5 - Math.random());

        renderQuestion();
        playCurrentMelody();
    }

    function renderQuestion() {
        STATE.options.forEach(opt => {
            const btn = document.createElement('button');
            btn.className = 'bt-option-btn';
            btn.type = 'button';
            btn.textContent = opt.titre;
            btn.setAttribute('aria-label', `Titre proposé : ${opt.titre}`);
            btn.setAttribute('aria-pressed', 'false');
            btn.onclick = () => handleAnswer(opt, btn);
            DOM.optionsContainer.appendChild(btn);
        });
    }

    function playCurrentMelody() {
        if (!STATE.currentQuestion) return;
        DOM.waves.classList.add('playing');
        setPlaybackStatus('Écoute en cours...', 'Lecture en cours');

        window.arcade.audio.playMelody(
            STATE.currentQuestion.notes,
            STATE.currentQuestion.bpm,
            STATE.currentQuestion.type
        );

        // Arrêt visuel approximatif (basé sur la durée de la mélodie)
        const durationSecs = STATE.currentQuestion.notes.reduce((acc, curr) => acc + (curr.d * (60 / STATE.currentQuestion.bpm)), 0);

        clearTimeout(STATE.waveTimeout);
        STATE.waveTimeout = setTimeout(() => {
            if (DOM.nextBtn.style.display === 'none') { // Si le joueur n'a pas encore répondu
                DOM.waves.classList.remove('playing');
                setPlaybackStatus('Musique terminée.', 'Signal terminé');
                DOM.replayBtn.style.display = 'inline-flex';
            }
        }, durationSecs * 1000);
    }

    function handleAnswer(selectedOpt, btnElement) {
        // Stopper la musique dès que le joueur répond
        window.arcade.audio.stopMelody();
        clearTimeout(STATE.waveTimeout);
        DOM.waves.classList.remove('playing');
        setPlaybackStatus('Réponse enregistrée.', 'Réponse enregistrée');
        DOM.replayBtn.style.display = 'none';

        const isCorrect = selectedOpt.id === STATE.currentQuestion.id;

        // Désactiver tous les boutons
        const allBtns = DOM.optionsContainer.querySelectorAll('button');
        allBtns.forEach(b => {
            b.disabled = true;
            b.setAttribute('aria-pressed', 'false');
        });
        btnElement.setAttribute('aria-pressed', 'true');

        if (isCorrect) {
            btnElement.classList.add('correct');
            STATE.score++;
            updateScoreBoard();
            window.arcade.audio.playTone(600, 'sine', 0.1, 0.1);
            setFeedback(`Bonne réponse : ${STATE.currentQuestion.titre}.`, 'success');
        } else {
            btnElement.classList.add('wrong');
            // Montrer la bonne réponse
            allBtns.forEach(b => {
                if (b.textContent === STATE.currentQuestion.titre) {
                    b.classList.add('correct');
                }
            });
            window.arcade.audio.playTone(150, 'sawtooth', 0.3, 0.2);
            setFeedback(`Réponse attendue : ${STATE.currentQuestion.titre}.`, 'error');
        }

        DOM.nextBtn.style.display = 'inline-flex';

        if (STATE.questionsAsked === STATE.totalQuestions) {
            DOM.nextBtn.textContent = "Terminer";
        }
    }

    function updateScoreBoard() {
        window.arcade.updateGameTopbarStat('blind-test-topbar', `${STATE.score} / ${STATE.totalQuestions}`);
    }

    function updateProgressUi() {
        const current = Math.min(Math.max(STATE.questionsAsked, 1), STATE.totalQuestions);
        const total = String(STATE.totalQuestions).padStart(2, '0');
        const currentLabel = String(current).padStart(2, '0');
        const percent = Math.round((current / STATE.totalQuestions) * 100);

        if (DOM.questionIndex) DOM.questionIndex.textContent = `${currentLabel} / ${total}`;
        if (DOM.progressLabel) DOM.progressLabel.textContent = `Question ${currentLabel} / ${total}`;
        if (DOM.progress) {
            DOM.progress.setAttribute('aria-valuenow', String(current));
            DOM.progress.setAttribute('aria-valuetext', `Question ${current} sur ${STATE.totalQuestions}`);
        }
        if (DOM.progressBar) DOM.progressBar.style.width = `${percent}%`;
    }

    function setPlaybackStatus(message, trackState) {
        if (DOM.statusText) DOM.statusText.textContent = message;
        if (DOM.trackState) DOM.trackState.textContent = trackState;
    }

    function setFeedback(message, state) {
        if (!DOM.feedback) return;
        DOM.feedback.textContent = message;
        DOM.feedback.dataset.state = state || 'neutral';
    }

    function stop() {
        clearTimeout(STATE.waveTimeout);
        STATE.waveTimeout = null;
        DOM.waves?.classList.remove('playing');
        if (window.arcade.audio) {
            window.arcade.audio.stopMelody();
            if (typeof window.arcade.audio.suspendBgm === 'function') {
                window.arcade.audio.suspendBgm(false);
            }
        }
    }

    function endGame() {
        stop();
        DOM.game.style.display = 'none';

        // Relancer la musique de fond de l'arcade s'il y en avait une
        if (window.arcade.audio) {
            if (typeof window.arcade.audio.suspendBgm === 'function') {
                window.arcade.audio.suspendBgm(false);
            } else if (typeof window.arcade.audio.playMusic === 'function' && !window.arcade.audio.isMuted) {
                window.arcade.audio.playMusic();
            }
        }

        window.arcade.showGameOverModal({
            title: 'blind-test',
            gameStatus: 'Test Terminé !',
            icon: '🎵',
            stats: [
                { label: 'Score', value: STATE.score + ' / ' + STATE.totalQuestions }
            ],
            score: STATE.score,
            scoreType: 'points',
            onReplay: function () { startGame(STATE.mode); },
            onQuit: function () { window.arcade.renderHome(); }
        });
    }

    window.initBlindTest = function (mountPoint) {
        initBlindTest(mountPoint);
    };

})();
