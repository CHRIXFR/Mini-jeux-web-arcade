export function createTopbarService() {
  function render(target, config = {}) {
    const mount = typeof target === 'string' ? document.querySelector(target) : target;
    if (!mount) return null;
    const bar = document.createElement('div');
    bar.className = 'game-topbar';
    bar.dataset.topbarId = config.id || `topbar-${Date.now()}`;
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', `Informations de la partie : ${config.title || 'Jeu'}`);
    const left = document.createElement('div');
    left.className = 'game-topbar-left';
    const icon = document.createElement('span');
    icon.className = 'game-topbar-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = config.icon || '🎮';
    const title = document.createElement('h2');
    title.className = 'game-topbar-title';
    title.textContent = config.title || 'Jeu';
    left.append(icon, title);
    const right = document.createElement('div');
    right.className = 'game-topbar-right';
    if (config.difficulty?.options?.length) {
      const wrap = document.createElement('div');
      wrap.className = 'game-topbar-difficulty';
      const label = document.createElement('label');
      const select = document.createElement('select');
      select.id = config.difficulty.selectId || `${bar.dataset.topbarId}-difficulty`;
      select.dataset.role = 'difficulty-select';
      label.htmlFor = select.id;
      label.textContent = 'Difficulté';
      config.difficulty.options.forEach((option) => {
        const node = document.createElement('option');
        node.value = option.value;
        node.textContent = option.label;
        node.selected = option.value === config.difficulty.value || option.value === config.difficulty.default;
        select.append(node);
      });
      select.addEventListener('change', () => config.difficulty.onChange?.(select.value));
      wrap.append(label, select);
      right.append(wrap);
    }
    const stat = document.createElement('div');
    stat.className = 'game-topbar-stat';
    const statLabel = document.createElement('span');
    statLabel.className = 'game-topbar-stat-label';
    statLabel.dataset.role = 'stat-label';
    statLabel.textContent = config.statLabel || 'Score';
    const statValue = document.createElement('span');
    statValue.className = 'game-topbar-stat-value';
    statValue.dataset.role = 'stat-value';
    statValue.setAttribute('aria-live', 'polite');
    statValue.textContent = config.statValue ?? '0';
    stat.append(statLabel, statValue);
    right.append(stat);
    bar.append(left, right);
    mount.replaceChildren(bar);
    return bar;
  }

  function update(id, value) {
    const node = document.querySelector(`[data-topbar-id="${CSS.escape(id)}"] [data-role="stat-value"]`);
    if (node) node.textContent = String(value);
  }

  function updateDifficulty(id, value) {
    const node = document.querySelector(`[data-topbar-id="${CSS.escape(id)}"] [data-role="difficulty-select"]`);
    if (node) node.value = value;
  }

  return { render, update, updateDifficulty };
}
