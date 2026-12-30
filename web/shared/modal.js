function removeExisting() {
  document.querySelectorAll('#game-start-modal, #game-over-modal').forEach((node) => node.remove());
}

function focusDialog(dialog, onEscape) {
  const first =
    dialog.querySelector('#modal-btn-start, #modal-btn-replay') || dialog.querySelector('button, select, input');
  const focusFirstControl = () => {
    if (first?.isConnected) first.focus();
  };
  focusFirstControl();
  // Certains navigateurs reprennent le focus à la fin de la navigation. Le
  // second passage garantit que la modale reste immédiatement actionnable.
  setTimeout(focusFirstControl, 0);
  const onKeydown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.remove();
      onEscape?.();
    }
  };
  dialog.addEventListener('keydown', onKeydown);
}

function createButton(className, id, text) {
  const button = document.createElement('button');
  button.className = className;
  button.id = id;
  button.type = 'button';
  button.textContent = text;
  return button;
}

export function createModalService({ router, onResult }) {
  const goHome = (config) => {
    if (typeof config.onQuit === 'function') config.onQuit();
    else router.navigateHome();
  };

  function start(config = {}) {
    removeExisting();
    const dialog = document.createElement('div');
    dialog.id = 'game-start-modal';
    dialog.className = 'modal-overlay game-modal-overlay';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    const content = document.createElement('div');
    content.className = 'modal-content';
    const icon = document.createElement('div');
    icon.className = 'modal-game-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = config.icon || '🎮';
    const title = document.createElement('h2');
    title.textContent = config.title || 'Jeu';
    title.id = 'game-start-modal-title';
    dialog.setAttribute('aria-labelledby', title.id);
    const description = document.createElement('p');
    description.className = 'modal-description';
    description.textContent = config.description || '';
    const sections = [];
    if (config.controls?.length) {
      const list = document.createElement('ul');
      list.className = 'modal-controls-list';
      config.controls.forEach((control) => {
        const item = document.createElement('li');
        item.textContent = `${control.icon || ''} ${control.desktop || control.mobile || ''}`;
        list.append(item);
      });
      sections.push(list);
    }
    let selectedDifficulty = config.difficulty?.default;
    if (config.difficulty?.options?.length) {
      const selector = document.createElement('div');
      selector.className = 'modal-difficulty-selector';
      config.difficulty.options.forEach((option) => {
        const button = createButton(
          `modal-diff-btn${option.value === selectedDifficulty ? ' active' : ''}`,
          '',
          option.label
        );
        button.dataset.diff = option.value;
        button.addEventListener('click', () => {
          selectedDifficulty = option.value;
          selector
            .querySelectorAll('.modal-diff-btn')
            .forEach((item) => item.classList.toggle('active', item === button));
        });
        selector.append(button);
      });
      sections.push(selector);
    }
    const actions = document.createElement('div');
    actions.className = 'modal-actions';
    const begin = createButton('btn-primary', 'modal-btn-start', 'Commencer');
    const quit = createButton('btn-secondary', 'modal-btn-quit', 'Menu Principal');
    begin.addEventListener('click', () => {
      dialog.remove();
      config.onStart?.(selectedDifficulty, {});
    });
    quit.addEventListener('click', () => {
      dialog.remove();
      goHome(config);
    });
    actions.append(begin, quit);
    content.append(icon, title, description, ...sections, actions);
    dialog.append(content);
    document.body.append(dialog);
    focusDialog(dialog, () => goHome(config));
    return dialog;
  }

  function over(config = {}) {
    onResult?.(config);
    removeExisting();
    const dialog = document.createElement('div');
    dialog.id = 'game-over-modal';
    dialog.className = 'modal-overlay game-modal-overlay';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    const content = document.createElement('div');
    content.className = 'modal-content';
    const icon = document.createElement('div');
    icon.className = 'modal-game-icon';
    icon.textContent = config.icon || '🎉';
    const title = document.createElement('h2');
    title.textContent = config.gameStatus || 'Partie terminée';
    const stats = document.createElement('div');
    stats.className = 'modal-stats-grid';
    (config.stats || []).forEach((stat) => {
      const row = document.createElement('div');
      row.className = 'modal-stat-row';
      const label = document.createElement('span');
      label.className = 'modal-stat-label';
      label.textContent = stat.label;
      const value = document.createElement('span');
      value.className = 'modal-stat-value';
      value.textContent = stat.value;
      row.append(label, value);
      stats.append(row);
    });
    const actions = document.createElement('div');
    actions.className = 'modal-actions';
    const replay = createButton('btn-primary', 'modal-btn-replay', 'Rejouer');
    const home = createButton('btn-secondary', 'modal-btn-home', 'Menu Principal');
    replay.addEventListener('click', () => {
      dialog.remove();
      config.onReplay?.();
    });
    home.addEventListener('click', () => {
      dialog.remove();
      goHome(config);
    });
    actions.append(replay, home);
    content.append(icon, title, stats, actions);
    dialog.append(content);
    document.body.append(dialog);
    focusDialog(dialog, () => goHome(config));
    return dialog;
  }
  return { start, over };
}
