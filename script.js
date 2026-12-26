const canvas = document.getElementById("game-board");
const context = canvas.getContext("2d");
const gridSize = 24;
const tileSize = canvas.width / gridSize;

const scoreElement = document.getElementById("score");
const bestElement = document.getElementById("best-score");
const sideBestElement = document.getElementById("side-best-score");
const foodCountElement = document.getElementById("food-count");
const speedElement = document.getElementById("speed-level");
const overlay = document.getElementById("game-overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayCopy = document.getElementById("overlay-copy");
const overlayEyebrow = document.getElementById("overlay-eyebrow");
const overlayIcon = document.getElementById("overlay-icon");
const playLabel = document.getElementById("play-label");
const playButton = document.getElementById("play-button");
const pauseButton = document.getElementById("pause-button");
const soundButton = document.getElementById("sound-button");

const directions = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

let snake;
let food;
let direction;
let nextDirection;
let score = 0;
let bestScore = Number(localStorage.getItem("neon-snake-best") || 0);
let foodCount = 0;
let gameState = "ready";
let gameTimer;
let soundEnabled = false;
let audioContext;

function updateBestScore() {
  const formattedBest = String(bestScore).padStart(3, "0");
  bestElement.textContent = formattedBest;
  sideBestElement.textContent = formattedBest;
}

function updateScore() {
  scoreElement.textContent = String(score).padStart(3, "0");
  foodCountElement.textContent = String(foodCount);
  speedElement.textContent = `${Math.min(1 + Math.floor(score / 5), 9)}×`;
}

function placeFood() {
  const emptyTiles = [];
  for (let y = 0; y < gridSize; y += 1) {
    for (let x = 0; x < gridSize; x += 1) {
      if (!snake.some((segment) => segment.x === x && segment.y === y)) {
        emptyTiles.push({ x, y });
      }
    }
  }
  food = emptyTiles.length ? emptyTiles[Math.floor(Math.random() * emptyTiles.length)] : null;
}

function resetGame() {
  snake = [
    { x: 12, y: 12 },
    { x: 11, y: 12 },
    { x: 10, y: 12 },
  ];
  direction = directions.right;
  nextDirection = directions.right;
  score = 0;
  foodCount = 0;
  placeFood();
  updateScore();
  draw();
}

function drawGrid() {
  context.fillStyle = "#141725";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "rgba(151, 155, 190, 0.055)";
  context.lineWidth = 1;
  for (let i = 1; i < gridSize; i += 1) {
    const position = i * tileSize + 0.5;
    context.beginPath();
    context.moveTo(position, 0);
    context.lineTo(position, canvas.height);
    context.stroke();
    context.beginPath();
    context.moveTo(0, position);
    context.lineTo(canvas.width, position);
    context.stroke();
  }
}

function draw() {
  drawGrid();
  if (!snake) return;

  if (food) {
    const centerX = (food.x + 0.5) * tileSize;
    const centerY = (food.y + 0.5) * tileSize;
    context.save();
    context.shadowColor = "#c8fb69";
    context.shadowBlur = 20;
    context.fillStyle = "#c8fb69";
    context.beginPath();
    context.arc(centerX, centerY, tileSize * 0.25, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  snake.forEach((segment, index) => {
    const inset = index === 0 ? 2 : 3;
    const x = segment.x * tileSize + inset;
    const y = segment.y * tileSize + inset;
    const size = tileSize - inset * 2;
    context.save();
    context.fillStyle = index === 0 ? "#d9ff91" : `rgba(174, 231, 96, ${Math.max(0.52, 0.95 - index * 0.018)})`;
    if (index === 0) {
      context.shadowColor = "#a9f75e";
      context.shadowBlur = 15;
    }
    context.beginPath();
    context.roundRect(x, y, size, size, index === 0 ? 7 : 5);
    context.fill();
    context.restore();
    if (index === 0) drawSnakeEyes(segment);
  });
}

function drawSnakeEyes(head) {
  const centerX = (head.x + 0.5) * tileSize;
  const centerY = (head.y + 0.5) * tileSize;
  const eyeOffset = tileSize * 0.15;
  const eyeRadius = tileSize * 0.045;
  let eyes;
  if (direction === directions.right) eyes = [[centerX + 2, centerY - eyeOffset], [centerX + 2, centerY + eyeOffset]];
  else if (direction === directions.left) eyes = [[centerX - 2, centerY - eyeOffset], [centerX - 2, centerY + eyeOffset]];
  else if (direction === directions.up) eyes = [[centerX - eyeOffset, centerY - 2], [centerX + eyeOffset, centerY - 2]];
  else eyes = [[centerX - eyeOffset, centerY + 2], [centerX + eyeOffset, centerY + 2]];
  context.fillStyle = "#25321d";
  eyes.forEach(([x, y]) => {
    context.beginPath();
    context.arc(x, y, eyeRadius, 0, Math.PI * 2);
    context.fill();
  });
}

function showOverlay(title, copy, eyebrow, icon, buttonText) {
  overlayTitle.textContent = title;
  overlayCopy.textContent = copy;
  overlayEyebrow.textContent = eyebrow;
  overlayIcon.textContent = icon;
  playLabel.textContent = buttonText;
  overlay.classList.remove("hidden");
}

function startGame() {
  if (gameState === "gameover") resetGame();
  gameState = "running";
  overlay.classList.add("hidden");
  pauseButton.disabled = false;
  pauseButton.setAttribute("aria-label", "Pause game");
  clearInterval(gameTimer);
  gameTimer = setInterval(tick, Math.max(65, 145 - Math.floor(score / 5) * 10));
  playSound(520, 0.07);
}

function pauseGame() {
  if (gameState !== "running") return;
  gameState = "paused";
  clearInterval(gameTimer);
  pauseButton.setAttribute("aria-label", "Resume game");
  showOverlay("Taking a breather?", "Your snake is paused. Jump back in whenever you’re ready.", "PAUSED", "Ⅱ", "Resume game");
}

function endGame() {
  gameState = "gameover";
  clearInterval(gameTimer);
  pauseButton.disabled = true;
  pauseButton.setAttribute("aria-label", "Pause game");
  playSound(170, 0.2);
  showOverlay("Game over!", `You collected ${foodCount} ${foodCount === 1 ? "snack" : "snacks"}. Fancy another round?`, "NICE RUN", "↻", "Play again");
}

function tick() {
  direction = nextDirection;
  const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
  const eating = food && head.x === food.x && head.y === food.y;
  const bodyToCheck = eating ? snake : snake.slice(0, -1);
  const hitWall = head.x < 0 || head.x >= gridSize || head.y < 0 || head.y >= gridSize;
  const hitSnake = bodyToCheck.some((segment) => segment.x === head.x && segment.y === head.y);

  if (hitWall || hitSnake) {
    endGame();
    return;
  }

  snake.unshift(head);
  if (eating) {
    score += 1;
    foodCount += 1;
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem("neon-snake-best", String(bestScore));
      updateBestScore();
    }
    updateScore();
    placeFood();
    playSound(720, 0.045);
    clearInterval(gameTimer);
    gameTimer = setInterval(tick, Math.max(65, 145 - Math.floor(score / 5) * 10));
    if (!food) {
      endGame();
      return;
    }
  } else {
    snake.pop();
  }
  draw();
}

function setDirection(name) {
  if (gameState === "ready" || gameState === "gameover") startGame();
  if (gameState !== "running") return;
  const requested = directions[name];
  if (!requested || (requested.x === -direction.x && requested.y === -direction.y)) return;
  nextDirection = requested;
}

function playSound(frequency, duration) {
  if (!soundEnabled) return;
  audioContext = audioContext || new window.AudioContext();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.045, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
}

document.addEventListener("keydown", (event) => {
  const keyDirections = {
    ArrowUp: "up", w: "up", W: "up",
    ArrowDown: "down", s: "down", S: "down",
    ArrowLeft: "left", a: "left", A: "left",
    ArrowRight: "right", d: "right", D: "right",
  };
  if (keyDirections[event.key]) {
    event.preventDefault();
    setDirection(keyDirections[event.key]);
    return;
  }
  if (event.code === "Space") {
    event.preventDefault();
    if (gameState === "running") pauseGame();
    else startGame();
  }
  if (event.key === "Escape") pauseGame();
});

playButton.addEventListener("click", () => {
  if (gameState === "paused") startGame();
  else startGame();
});
pauseButton.addEventListener("click", () => {
  if (gameState === "paused") startGame();
  else pauseGame();
});
soundButton.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundButton.setAttribute("aria-label", soundEnabled ? "Turn sound off" : "Turn sound on");
  soundButton.title = soundEnabled ? "Turn sound off" : "Turn sound on";
  soundButton.querySelector("svg").style.opacity = soundEnabled ? "1" : "0.5";
  if (soundEnabled) playSound(520, 0.07);
});
document.querySelectorAll(".mobile-controls button").forEach((button) => {
  button.addEventListener("click", () => setDirection(button.dataset.direction));
});

let touchStart = null;
canvas.addEventListener("touchstart", (event) => {
  const touch = event.changedTouches[0];
  touchStart = { x: touch.clientX, y: touch.clientY };
}, { passive: true });
canvas.addEventListener("touchend", (event) => {
  if (!touchStart) return;
  const touch = event.changedTouches[0];
  const dx = touch.clientX - touchStart.x;
  const dy = touch.clientY - touchStart.y;
  touchStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
  setDirection(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
}, { passive: true });

updateBestScore();
resetGame();
