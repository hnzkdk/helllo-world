(() => {
  'use strict';

  const size = 4;
  const storageKey = '2048-best';
  const directions = {
    ArrowLeft: 'left', ArrowUp: 'up', ArrowDown: 'down', ArrowRight: 'right',
  };
  const board = document.querySelector('#board');
  const scoreText = document.querySelector('#score');
  const bestText = document.querySelector('#best');
  const status = document.querySelector('#status');
  const tiles = [];
  let cells;
  let score;
  let won;
  let over;
  let best = 0;
  let swipe;

  try {
    const saved = Number(localStorage.getItem(storageKey));
    if (Number.isSafeInteger(saved) && saved > 0) best = saved;
  } catch {
    // Storage can be unavailable when opening a local file.
  }

  for (let row = 0; row < size; row++) {
    const line = document.createElement('div');
    line.className = 'board-row';
    line.setAttribute('role', 'row');
    for (let col = 0; col < size; col++) {
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.setAttribute('role', 'cell');
      line.append(tile);
      tiles.push(tile);
    }
    board.append(line);
  }

  function spawn() {
    const empty = cells.flatMap((value, index) => value === 0 ? [index] : []);
    if (empty.length === 0) return;
    const index = empty[Math.floor(Math.random() * empty.length)];
    cells[index] = Math.random() < 0.9 ? 2 : 4;
  }

  function render() {
    tiles.forEach((tile, index) => {
      const value = cells[index];
      tile.textContent = value || '';
      if (value) tile.dataset.value = String(value);
      else delete tile.dataset.value;
      tile.classList.toggle('long', value >= 1024);
    });
    scoreText.textContent = score;
    bestText.textContent = best;
    const message = over ? '游戏结束，棋盘已经无法移动。'
      : won ? '拼出 2048 了！还可以继续挑战。' : '';
    if (status.textContent !== message) status.textContent = message;
  }

  function restart() {
    cells = Array(size * size).fill(0);
    score = 0;
    won = false;
    over = false;
    spawn();
    spawn();
    render();
  }

  function lineIndices(direction, line) {
    const vertical = direction === 'up' || direction === 'down';
    const reverse = direction === 'right' || direction === 'down';
    return Array.from({ length: size }, (_, offset) => {
      const position = reverse ? size - 1 - offset : offset;
      return vertical ? position * size + line : line * size + position;
    });
  }

  function canMove() {
    return cells.some((value, index) =>
      value === 0 ||
      (index % size < size - 1 && cells[index + 1] === value) ||
      (index < size * (size - 1) && cells[index + size] === value));
  }

  function move(direction) {
    if (over) return;
    let changed = false;
    for (let line = 0; line < size; line++) {
      const indices = lineIndices(direction, line);
      const values = indices.map(index => cells[index]).filter(Boolean);
      const merged = [];
      for (let i = 0; i < values.length; i++) {
        let value = values[i];
        if (value === values[i + 1]) {
          value *= 2;
          score += value;
          if (value === 2048) won = true;
          i++;
        }
        merged.push(value);
      }
      indices.forEach((index, position) => {
        const value = merged[position] ?? 0;
        if (cells[index] !== value) changed = true;
        cells[index] = value;
      });
    }
    if (!changed) return;
    if (score > best) {
      best = score;
      try {
        localStorage.setItem(storageKey, String(best));
      } catch {
        // Keep the best score in memory for this session.
      }
    }
    spawn();
    over = !canMove();
    render();
  }

  document.addEventListener('keydown', event => {
    const direction = directions[event.key];
    if (!direction || event.defaultPrevented || event.altKey || event.ctrlKey ||
        event.metaKey || event.shiftKey) return;
    event.preventDefault();
    move(direction);
  });

  document.querySelectorAll('[data-direction]').forEach(button => {
    button.addEventListener('click', () => move(button.dataset.direction));
  });
  document.querySelector('#restart').addEventListener('click', restart);

  board.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.pointerType !== 'touch') return;
    swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    board.setPointerCapture(event.pointerId);
  });
  board.addEventListener('pointercancel', event => {
    if (swipe?.id === event.pointerId) swipe = undefined;
  });
  board.addEventListener('pointerup', event => {
    if (swipe?.id !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = undefined;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) >= Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
    else move(dy > 0 ? 'down' : 'up');
  });

  restart();
})();
