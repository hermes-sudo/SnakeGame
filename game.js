(function () {
  'use strict';

  const canvas = document.getElementById('board');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const bestScoreEl = document.getElementById('bestScore');
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlayTitle');
  const overlayText = document.getElementById('overlayText');
  const startBtn = document.getElementById('startBtn');
  const boardWrap = document.getElementById('boardWrap');

  const GRID = 20;
  const BEST_KEY = 'snake_name_best_score';

  let cols, rows;
  let snake, direction, nextDirection, food;
  let score, bestScore, speed, timer;
  let running = false;
  let started = false;

  function setupGrid() {
    const size = canvas.clientWidth || 400;
    canvas.width = size;
    canvas.height = size;
    cols = Math.floor(size / GRID);
    rows = Math.floor(size / GRID);
  }

  function loadBest() {
    bestScore = parseInt(localStorage.getItem(BEST_KEY), 10) || 0;
    bestScoreEl.textContent = bestScore;
  }

  function reset() {
    setupGrid();
    const midX = Math.floor(cols / 2);
    const midY = Math.floor(rows / 2);
    snake = [
      { x: midX, y: midY },
      { x: midX - 1, y: midY },
      { x: midX - 2, y: midY }
    ];
    direction = 'right';
    nextDirection = 'right';
    score = 0;
    speed = 150;
    scoreEl.textContent = score;
    spawnFood();
    draw();
  }

  function spawnFood() {
    const occupied = new Set(snake.map(s => s.x + ',' + s.y));
    let pos;
    do {
      pos = {
        x: Math.floor(Math.random() * cols),
        y: Math.floor(Math.random() * rows)
      };
    } while (occupied.has(pos.x + ',' + pos.y));
    food = pos;
  }

  function start() {
    reset();
    running = true;
    started = true;
    overlay.classList.add('hidden');
    loop();
  }

  function loop() {
    if (timer) clearInterval(timer);
    timer = setInterval(step, speed);
  }

  function step() {
    direction = nextDirection;
    const head = { x: snake[0].x, y: snake[0].y };

    if (direction === 'up') head.y--;
    else if (direction === 'down') head.y++;
    else if (direction === 'left') head.x--;
    else if (direction === 'right') head.x++;

    if (head.x < 0 || head.y < 0 || head.x >= cols || head.y >= rows ||
        snake.some(s => s.x === head.x && s.y === head.y)) {
      gameOver();
      return;
    }

    snake.unshift(head);

    if (head.x === food.x && head.y === food.y) {
      score += 10;
      scoreEl.textContent = score;
      spawnFood();
      if (speed > 60) {
        speed -= 3;
        loop();
      }
    } else {
      snake.pop();
    }

    draw();
  }

  function gameOver() {
    clearInterval(timer);
    running = false;
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem(BEST_KEY, bestScore);
      bestScoreEl.textContent = bestScore;
    }
    overlayTitle.textContent = '游戏结束';
    overlayText.textContent = '本局得分：' + score + '　点击再来一局';
    startBtn.textContent = '再来一局';
    overlay.classList.remove('hidden');
  }

  function draw() {
    const w = canvas.width;
    const h = canvas.height;
    const cell = w / cols;

    ctx.fillStyle = '#16213e';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let i = 1; i < cols; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cell, 0);
      ctx.lineTo(i * cell, h);
      ctx.stroke();
    }
    for (let j = 1; j < rows; j++) {
      ctx.beginPath();
      ctx.moveTo(0, j * cell);
      ctx.lineTo(w, j * cell);
      ctx.stroke();
    }

    if (food) {
      ctx.fillStyle = '#e94560';
      ctx.beginPath();
      ctx.arc(food.x * cell + cell / 2, food.y * cell + cell / 2, cell / 2 - 1, 0, Math.PI * 2);
      ctx.fill();
    }

    snake.forEach((s, idx) => {
      if (idx === 0) {
        const g = ctx.createLinearGradient(s.x * cell, s.y * cell, (s.x + 1) * cell, (s.y + 1) * cell);
        g.addColorStop(0, '#0f3460');
        g.addColorStop(1, '#17be73');
        ctx.fillStyle = g;
      } else {
        const a = Math.max(1 - idx / (snake.length + 8), 0.35);
        ctx.fillStyle = 'rgba(23, 190, 115, ' + a + ')';
      }
      roundRect(s.x * cell + 1, s.y * cell + 1, cell - 2, cell - 2, 4);
      ctx.fill();

      if (idx === 0) drawEyes(s, cell);
    });
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawEyes(head, cell) {
    ctx.fillStyle = '#fff';
    const cx = head.x * cell + cell / 2;
    const cy = head.y * cell + cell / 2;
    const off = cell / 4;
    const es = cell / 6;
    let a, b, c, d;
    if (direction === 'right') { a = cx + off; b = cy - off; c = cx + off; d = cy + off; }
    else if (direction === 'left') { a = cx - off; b = cy - off; c = cx - off; d = cy + off; }
    else if (direction === 'up') { a = cx - off; b = cy - off; c = cx + off; d = cy - off; }
    else { a = cx - off; b = cy + off; c = cx + off; d = cy + off; }
    ctx.beginPath(); ctx.arc(a, b, es, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(c, d, es, 0, Math.PI * 2); ctx.fill();
  }

  const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

  function changeDir(dir) {
    if (!started) { start(); return; }
    if (!running) return;
    if (dir !== OPP[direction]) nextDirection = dir;
  }

  document.addEventListener('keydown', (e) => {
    const map = {
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      w: 'up', s: 'down', a: 'left', d: 'right',
      W: 'up', S: 'down', A: 'left', D: 'right'
    };
    const dir = map[e.key];
    if (dir) {
      e.preventDefault();
      changeDir(dir);
    }
  });

  document.querySelectorAll('.ctrl-btn').forEach(btn => {
    btn.addEventListener('click', () => changeDir(btn.dataset.dir));
  });

  startBtn.addEventListener('click', start);

  let touchX = 0, touchY = 0;
  boardWrap.addEventListener('touchstart', (e) => {
    touchX = e.touches[0].clientX;
    touchY = e.touches[0].clientY;
  }, { passive: true });

  boardWrap.addEventListener('touchmove', (e) => {
    const dx = e.touches[0].clientX - touchX;
    const dy = e.touches[0].clientY - touchY;
    if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) changeDir(dx > 0 ? 'right' : 'left');
    else changeDir(dy > 0 ? 'down' : 'up');
    touchX = e.touches[0].clientX;
    touchY = e.touches[0].clientY;
  }, { passive: true });

  window.addEventListener('resize', () => {
    if (running) { setupGrid(); draw(); }
    else { reset(); }
  });

  loadBest();
  reset();
})();
