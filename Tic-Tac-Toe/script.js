// Enhanced Tic-Tac-Toe - AI (Minimax), Sounds, Confetti, Scores, History, Themes

// DOM Elements
const statusDisplay = document.getElementById('status');
const gameContainer = document.getElementById('game-container');
const cells = document.querySelectorAll('.cell');
const restartBtn = document.getElementById('restart');
const aiToggleBtn = document.getElementById('ai-toggle');
const difficultySelect = document.getElementById('difficulty');
const themeToggleBtn = document.getElementById('theme-toggle');
const undoBtn = document.getElementById('undo');
const scoreX = document.getElementById('score-x');
const scoreO = document.getElementById('score-o');
const scoreTies = document.getElementById('score-ties');
const historyList = document.getElementById('history');
const confettiCanvas = document.getElementById('confetti-canvas');

// Game State
let gameActive = true;
let currentPlayer = 'X';
let gameState = ['', '', '', '', '', '', '', '', ''];
let aiActive = false;
let aiPlayer = 'O';
let difficulty = 'medium';
let scores = { x: 0, o: 0, ties: 0 };
let moveHistory = [];
let currentTheme = 'dark';

// Audio Context for sounds
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

// Load saved data
function loadGameData() {
  const saved = localStorage.getItem('ticTacToe');
  if (saved) {
    const data = JSON.parse(saved);
    scores = data.scores || scores;
    currentTheme = data.theme || 'dark';
  }
  updateScores();
  document.body.setAttribute('data-theme', currentTheme);
  updateThemeToggle();
}

// Save game data
function saveGameData() {
  localStorage.setItem('ticTacToe', JSON.stringify({ scores, theme: currentTheme }));
}

// Update UI
function updateScores() {
  scoreX.textContent = scores.x;
  scoreO.textContent = scores.o;
  scoreTies.textContent = scores.ties;
}

// Messages
const winningMessage = () => `Player ${currentPlayer} wins! 🎉`;
const drawMessage = () => 'Game Draw! 🤝';
const currentPlayerTurn = () => `It's ${currentPlayer}'s turn`;

// Winning conditions
const winningConditions = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

// Sound effects
function playSound(frequency, duration, type = 'sine') {
  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();
  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);
  oscillator.frequency.value = frequency;
  oscillator.type = type;
  gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
  oscillator.start(audioCtx.currentTime);
  oscillator.stop(audioCtx.currentTime + duration);
}

function playClickSound() { playSound(800, 0.1); }
function playWinSound() { playSound(523.25, 0.5, 'square'); }
function playDrawSound() { playSound(392, 0.3); }

// Confetti explosion
function launchConfetti() {
  const canvas = confettiCanvas;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  
  const confetti = [];
  for (let i = 0; i < 100; i++) {
    confetti.push({
      x: Math.random() * canvas.width,
      y: canvas.height + 10,
      r: Math.random() * 4 + 2,
      d: Math.random() * 10 + 5,
      color: `hsl(${Math.random() * 360}, 100%, 50%)`,
      tilt: Math.random() * 10,
      tiltAngle: 0,
      tiltAngleIncrement: Math.random() * 0.2 + 0.1
    });
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    confetti.forEach((c, i) => {
      c.tiltAngle += c.tiltAngleIncrement;
      c.y -= c.d;
      c.tilt = Math.sin(c.tiltAngle) * 15;

      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.tilt * Math.PI / 180);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.r, -c.r, c.r * 2, c.r * 2);
      ctx.restore();

      if (c.y < 0) confetti.splice(i, 1);
    });

    if (confetti.length) requestAnimationFrame(animate);
    else canvas.style.display = 'none';
  }
  canvas.style.display = 'block';
  animate();
}

// Add move to history
function addToHistory(move) {
  moveHistory.push(move);
  const item = document.createElement('div');
  item.className = 'history-item';
  item.textContent = `${move.player} played cell ${move.index + 1}`;
  historyList.appendChild(item);
  historyList.scrollTop = historyList.scrollHeight;
}

// Handle cell click
function handleCellClick(event) {
  const cell = event.target;
  const index = parseInt(cell.getAttribute('data-cell-index'));

  if (gameState[index] !== '' || !gameActive || (aiActive && currentPlayer === aiPlayer)) return;

  handleCellPlayed(cell, index);
  if (!gameActive) return;

  addToHistory({ player: currentPlayer, index });

  if (aiActive && currentPlayer === aiPlayer) {
    setTimeout(aiMove, 500);
  }
}

function handleCellPlayed(cell, index) {
  gameState[index] = currentPlayer;
  cell.textContent = currentPlayer;
  cell.classList.add(currentPlayer.toLowerCase());
  playClickSound();

  if (currentPlayer === 'X') {
    cells[index].classList.add('x');
  } else {
    cells[index].classList.add('o');
  }

  if (handleResultValidation()) return;
  handlePlayerChange();
}

function handlePlayerChange() {
  currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
  statusDisplay.textContent = currentPlayerTurn();
}

function handleResultValidation() {
  let roundWon = false;
  for (let condition of winningConditions) {
    const [a, b, c] = condition;
    if (gameState[a] === '' || gameState[b] === '' || gameState[c] === '') continue;
    if (gameState[a] === gameState[b] && gameState[b] === gameState[c]) {
      roundWon = true;
      cells[a].classList.add('win-animation');
      cells[b].classList.add('win-animation');
      cells[c].classList.add('win-animation');
      playWinSound();
      launchConfetti();
      scores[currentPlayer.toLowerCase()]++;
      updateScores();
      saveGameData();
      statusDisplay.textContent = winningMessage();
      gameActive = false;
      return true;
    }
  }

  if (!gameState.includes('')) {
    playDrawSound();
    scores.ties++;
    updateScores();
    saveGameData();
    statusDisplay.textContent = drawMessage();
    gameActive = false;
    return true;
  }
  return false;
}

// AI Minimax
function aiMove() {
  if (!gameActive || currentPlayer !== aiPlayer) return;

  let bestMove;
  let bestScore = -Infinity;

  for (let i = 0; i < 9; i++) {
    if (gameState[i] === '') {
      gameState[i] = aiPlayer;
      let score = minimax(gameState, 0, false, -Infinity, Infinity);
      gameState[i] = '';
      if (score > bestScore) {
        bestScore = score;
        bestMove = i;
      }
    }
  }

  // Add randomness based on difficulty
  if (difficulty === 'easy' && Math.random() < 0.5) {
    const emptyCells = gameState.map((cell, i) => cell === '' ? i : null).filter(Boolean);
    bestMove = emptyCells[Math.floor(Math.random() * emptyCells.length)];
  } else if (difficulty === 'medium' && Math.random() < 0.3) {
    const emptyCells = gameState.map((cell, i) => cell === '' ? i : null).filter(Boolean);
    bestMove = emptyCells[Math.floor(Math.random() * emptyCells.length)];
  }

  gameState[bestMove] = aiPlayer;
  const cell = cells[bestMove];
  cell.textContent = aiPlayer;
  cell.classList.add('o');
  playClickSound();
  addToHistory({ player: aiPlayer, index: bestMove });

  handleResultValidation();
}

function minimax(newState, depth, isMaximizing, alpha, beta) {
  const winner = checkWinner(newState);
  if (winner === aiPlayer) return 10 - depth;
  if (winner === 'X') return depth - 10;
  if (isBoardFull(newState)) return 0;

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (newState[i] === '') {
        newState[i] = aiPlayer;
        let evalScore = minimax(newState, depth + 1, false, alpha, beta);
        newState[i] = '';
        maxEval = Math.max(maxEval, evalScore);
        alpha = Math.max(alpha, evalScore);
        if (beta <= alpha) break;
      }
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (let i = 0; i < 9; i++) {
      if (newState[i] === '') {
        newState[i] = 'X';
        let evalScore = minimax(newState, depth + 1, true, alpha, beta);
        newState[i] = '';
        minEval = Math.min(minEval, evalScore);
        beta = Math.min(beta, evalScore);
        if (beta <= alpha) break;
      }
    }
    return minEval;
  }
}

function checkWinner(state) {
  for (let condition of winningConditions) {
    const [a, b, c] = condition;
    if (state[a] && state[a] === state[b] && state[a] === state[c]) {
      return state[a];
    }
  }
  if (isBoardFull(state)) return 'draw';
  return null;
}

function isBoardFull(state) {
  return !state.includes('');
}

// Restart game
function restartGame() {
  gameActive = true;
  currentPlayer = 'X';
  gameState = ['', '', '', '', '', '', '', '', ''];
  statusDisplay.textContent = currentPlayerTurn();
  cells.forEach(cell => {
    cell.textContent = '';
    cell.className = 'cell';
  });
  gameContainer.classList.remove('win');
  historyList.innerHTML = '<div class="history-item">Game history cleared...</div>';
  moveHistory = [];
}

// Undo move
function undoMove() {
  if (moveHistory.length === 0 || !gameActive) return;

  const lastMove = moveHistory.pop();
  gameState[lastMove.index] = '';
  cells[lastMove.index].textContent = '';
  cells[lastMove.index].className = 'cell';
  currentPlayer = lastMove.player;
  const lastHistoryItem = historyList.lastElementChild;
  if (lastHistoryItem) lastHistoryItem.remove();

  statusDisplay.textContent = currentPlayerTurn();
}

// Event listeners
cells.forEach(cell => cell.addEventListener('click', handleCellClick));
restartBtn.addEventListener('click', restartGame);
undoBtn.addEventListener('click', undoMove);

aiToggleBtn.addEventListener('click', () => {
  aiActive = !aiActive;
  aiToggleBtn.textContent = `AI: ${aiActive ? 'On' : 'Off'}`;
  aiToggleBtn.style.background = aiActive ? '#ff6b6b' : '';
  if (aiActive && currentPlayer === aiPlayer) aiMove();
});

difficultySelect.addEventListener('change', (e) => {
  difficulty = e.target.value;
});

themeToggleBtn.addEventListener('click', () => {
  const themes = ['dark', 'light', 'neon'];
  const currentIndex = themes.indexOf(currentTheme);
  currentTheme = themes[(currentIndex + 1) % themes.length];
  document.body.setAttribute('data-theme', currentTheme);
  updateThemeToggle();
  saveGameData();
});

function updateThemeToggle() {
  const icons = { dark: '🌙', light: '☀️', neon: '✨' };
  themeToggleBtn.textContent = icons[currentTheme] || 'Theme';
}

// Window events
window.addEventListener('resize', () => {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
});

// Initialize
loadGameData();

