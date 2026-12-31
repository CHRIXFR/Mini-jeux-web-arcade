const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.goto('/?test=true');
  await page.evaluate(async () => {
    const { ScrabbleGame } = await import('/games/scrabble/index.js');
    const root = document.createElement('div');
    document.body.appendChild(root);
    const services = { topbar: { render() {}, update() {}, updateDifficulty() {} }, toast() {} };
    const game = new ScrabbleGame(root, services);
    game.renderLayout();
    game.dictionary = new Set(['CHAT', 'CHATS', 'AC']);
    game.isDictionaryLoaded = true;
    game.playerRack = ['C', 'H', 'A', 'T', 'A', 'E', 'E'];
    game.aiRack = ['S', 'E', 'E', 'E', 'E', 'E', 'E'];
    game.bag = Array(30).fill('E');
    game.consecutivePasses = 0;
    game.renderBoard();
    game.renderRack();
    game.updateStats();
    window.testScrabble = game;
  });
});

test('cumule les scores sur plusieurs tours et applique les bonus une seule fois', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const game = window.testScrabble;
    game.tempMoves = 'CHAT'.split('').map((letter, i) => ({ r: 7, c: 7 + i, letter, isJoker: false }));
    game.playerRack.splice(0, 4);
    game.validateMove();
    clearTimeout(game.aiTimeout);
    game.aiTimeout = null;
    const first = [game.playerScore, document.querySelector('#scr-score-player').textContent];

    const moves = await game.findAllValidAiMoves(['S'], 'beginner');
    const aiMove = moves.find(
      (move) => move.placements.length === 1 && move.placements[0].r === 7 && move.placements[0].c === 11
    );
    game.findAllValidAiMoves = async () => (aiMove ? [aiMove] : []);
    await game.aiPlay();
    const ai = [game.aiScore, document.querySelector('#scr-score-ai').textContent];

    game.tempMoves = [{ r: 6, c: 7, letter: 'A', isJoker: false }];
    game.playerRack.splice(game.playerRack.indexOf('A'), 1);
    game.validateMove();
    game.stop();
    return { first, ai, second: [game.playerScore, document.querySelector('#scr-score-player').textContent] };
  });
  expect(result).toEqual({ first: [18, '18'], ai: [11, '11'], second: [22, '22'] });
});

test('bloque les actions pendant le tour de l’IA et laisse le navigateur réagir pendant la recherche', async ({
  page,
}) => {
  const result = await page.evaluate(async () => {
    const game = window.testScrabble;
    game.difficulty = 'pro';
    game.aiRack = [...'ABCDEFG'];
    game.switchTurn();
    clearTimeout(game.aiTimeout);
    game.aiTimeout = null;
    const disabled = [...document.querySelectorAll('.scr-controls button')].every((button) => button.disabled);
    game.passTurn();
    const turnAfterPass = game.currentTurn;
    let timerRan = false;
    setTimeout(() => {
      timerRan = true;
    }, 0);
    await game.aiPlay();
    game.stop();
    return { disabled, turnAfterPass, timerRan, finalTurn: game.currentTurn };
  });
  expect(result).toEqual({ disabled: true, turnAfterPass: 'ai', timerRan: true, finalTurn: 'player' });
});

test('annule une recherche en cours à la fermeture de la partie', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const game = window.testScrabble;
    game.difficulty = 'pro';
    game.aiRack = [...'ABCDEFG'];
    game.switchTurn();
    clearTimeout(game.aiTimeout);
    game.aiTimeout = null;
    const search = game.aiPlay();
    setTimeout(() => game.stop(), 0);
    await search;
    return { score: game.aiScore, occupied: game.board.flat().filter(Boolean).length };
  });
  expect(result).toEqual({ score: 0, occupied: 0 });
});

test('la partie réelle rend la main après un tour de l’IA', async ({ page }) => {
  await page.goto('/?test=true&real=1#/jeu/scrabble');
  await page.locator('#modal-btn-start').click();
  await expect(page.locator('#scr-btn-play')).toBeEnabled({ timeout: 15000 });
  await page.locator('#scr-btn-pass').click();
  await expect(page.locator('#scr-turn-msg')).toHaveText("L'IA réfléchit...");
  await expect(page.locator('#scr-btn-pass')).toBeDisabled();
  await expect(page.locator('#scr-turn-msg')).toHaveText('Votre tour', { timeout: 15000 });
  await expect(page.locator('#scr-btn-pass')).toBeEnabled();
});
