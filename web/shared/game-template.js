import { createLifecycle } from './lifecycle.js';

function makeButton(className, label, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  button.addEventListener('click', onClick);
  return button;
}

/**
 * Squelette de jeu réutilisable par les nouveaux modules.
 * Les jeux métier peuvent reprendre cette base puis remplacer le panneau de jeu.
 */
export function mountTemplateGame({ root, game, services }) {
  const lifecycle = createLifecycle();
  let isPaused = false;
  let status = 'En attente de démarrage.';

  const shell = document.createElement('div');
  shell.className = 'template-game-shell';

  const heading = document.createElement('header');
  heading.className = 'template-game-heading';
  const kicker = document.createElement('span');
  kicker.className = 'section-kicker';
  kicker.textContent = `${game.category} / template`;
  const title = document.createElement('h2');
  title.textContent = game.name;
  const description = document.createElement('p');
  description.textContent = game.description;
  heading.append(kicker, title, description);

  const statusNode = document.createElement('p');
  statusNode.className = 'template-game-status';
  statusNode.setAttribute('role', 'status');
  statusNode.setAttribute('aria-live', 'polite');
  statusNode.textContent = status;

  const playfield = document.createElement('section');
  playfield.className = 'template-game-playfield';
  playfield.dataset.role = 'template-playfield';
  playfield.setAttribute('aria-label', `Zone de jeu ${game.name}`);
  const placeholder = document.createElement('p');
  placeholder.textContent = 'Remplace ce panneau par la mécanique du jeu.';
  playfield.append(placeholder);

  const controls = document.createElement('div');
  controls.className = 'template-game-controls';
  const pauseButton = makeButton('btn-secondary', 'Pause', () => controller.pause());
  const resumeButton = makeButton('btn-secondary', 'Reprendre', () => controller.resume());
  resumeButton.hidden = true;
  const finishButton = makeButton('btn-primary', 'Simuler la victoire', () => {
    status = 'Victoire de démonstration. Le module est prêt à accueillir le vrai jeu.';
    statusNode.textContent = status;
    pauseButton.disabled = true;
    resumeButton.hidden = true;
    finishButton.disabled = true;
    services.toast(`${game.name} : état victoire prêt à personnaliser.`);
  });
  controls.append(pauseButton, resumeButton, finishButton);

  const controller = {
    pause() {
      if (isPaused) return;
      isPaused = true;
      status = 'Partie en pause.';
      statusNode.textContent = status;
      pauseButton.hidden = true;
      resumeButton.hidden = false;
    },
    resume() {
      if (!isPaused) return;
      isPaused = false;
      status = 'Partie reprise.';
      statusNode.textContent = status;
      pauseButton.hidden = false;
      resumeButton.hidden = true;
    },
    destroy() {
      lifecycle.destroy();
      root.replaceChildren();
    },
  };

  shell.append(heading, statusNode, playfield, controls);
  root.replaceChildren(shell);
  services.modal.start({
    title: game.name,
    icon: game.icon,
    description: 'Ce squelette fournit le cycle de vie commun du prochain jeu.',
    controls: [{ icon: '🎮', desktop: 'Utilisez les contrôles du jeu', mobile: 'Touchez les contrôles du jeu' }],
    difficulty: { options: [{ value: game.difficulty, label: game.difficulty }], default: game.difficulty },
    onStart: () => {
      status = 'Partie démarrée. Remplacez le panneau par la mécanique du jeu.';
      statusNode.textContent = status;
    },
    onQuit: () => services.router.navigateHome(),
  });

  return controller;
}
