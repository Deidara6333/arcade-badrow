"use strict";

const WIDTH = 800;
const HEIGHT = 600;
const CELL = 10;
const STEP_MS = 1000 / 15;
const DIRECTIONS = {
  up: [0, -CELL],
  down: [0, CELL],
  left: [-CELL, 0],
  right: [CELL, 0],
};

const canvas = document.querySelector("#game");
const context = canvas.getContext("2d");
const menu = document.querySelector("#menu");
const gameOver = document.querySelector("#game-over");
const resultTitle = document.querySelector("#result-title");
const resultTime = document.querySelector("#result-time");
const resultRecord = document.querySelector("#result-record");
const restartButton = document.querySelector("#restart");
const backButton = document.querySelector("#back-to-menu");
const touchControls = document.querySelector("#touch-controls");
const orangePad = document.querySelector("#orange-pad");
const audioStatus = document.querySelector("#audio-status");
const gameShell = document.querySelector(".game-shell");
const fullscreenToggle = document.querySelector("#fullscreen-toggle");

const assets = {
  title: loadImage("../assets/Screenshot%202025-12-05%20123747.png"),
  blue: loadImage("../assets/moto_azul.png"),
  orange: loadImage("../assets/moto_laranja.png"),
};
const sounds = {
  menu: loadAudio("../assets/03%20-%20IO%20Tower.mp3", true),
  turn: loadAudio("../assets/PowerUp.wav"),
  motor: loadAudio("../assets/PowerUp3%20(1).wav", true),
  crash: loadAudio("../assets/Crash.wav"),
  win: loadAudio("../assets/04%20-%20Success%20Music.mp3"),
  lose: loadAudio("../assets/05%20-%20Fail%20Music.mp3"),
};

let state = "menu";
let mode = "bot";
let players = [];
let tickRemainder = 0;
let lastFrame = 0;
let startTime = 0;
let survivalTime = 0;
let bestTime = readRecord();
let audioUnlocked = false;

function loadImage(src) {
  const image = new Image();
  image.src = src;
  return image;
}

function loadAudio(src, loop = false) {
  const audio = new Audio(src);
  audio.loop = loop;
  audio.preload = "auto";
  audio.volume = 0.3;
  return audio;
}

function readRecord() {
  try {
    return Number(localStorage.getItem("tron-best-time")) || 0;
  } catch {
    audioStatus.textContent = "O navegador não permitiu salvar o recorde.";
    return 0;
  }
}

function saveRecord(value) {
  try {
    localStorage.setItem("tron-best-time", String(value));
    return true;
  } catch {
    audioStatus.textContent = "Não foi possível salvar o recorde neste navegador.";
    return false;
  }
}

function playAudio(audio, restart = false) {
  if (!audioUnlocked) return;
  if (restart) audio.currentTime = 0;
  audio.play().catch(() => {
    audioStatus.textContent = "O navegador bloqueou o áudio. Interaja com o jogo para ativá-lo.";
  });
}

function stopAudio(audio) {
  audio.pause();
  audio.currentTime = 0;
}

function unlockAudio() {
  audioUnlocked = true;
  if (state === "menu") playAudio(sounds.menu);
}

function randomSpawn() {
  const min = 60;
  const x = min + Math.floor(Math.random() * ((WIDTH - 60 - CELL - min) / CELL)) * CELL;
  const y = min + Math.floor(Math.random() * ((HEIGHT - 60 - CELL - min) / CELL)) * CELL;
  const directions = Object.values(DIRECTIONS);
  const direction = directions[Math.floor(Math.random() * directions.length)];
  return { x, y, dx: direction[0], dy: direction[1], trail: [], alive: true };
}

function startGame(nextMode) {
  unlockAudio();
  mode = nextMode;
  stopAudio(sounds.menu);
  stopAudio(sounds.win);
  stopAudio(sounds.lose);
  players = [randomSpawn(), randomSpawn()];
  while (players[0].x === players[1].x && players[0].y === players[1].y) {
    players[1] = randomSpawn();
  }
  startTime = performance.now();
  survivalTime = 0;
  tickRemainder = 0;
  lastFrame = 0;
  state = "playing";
  menu.hidden = true;
  gameOver.hidden = true;
  touchControls.hidden = false;
  orangePad.hidden = nextMode !== "human";
  playAudio(sounds.motor, true);
  requestAnimationFrame(frame);
}

function returnToMenu() {
  stopAudio(sounds.motor);
  stopAudio(sounds.win);
  stopAudio(sounds.lose);
  state = "menu";
  menu.hidden = false;
  gameOver.hidden = true;
  touchControls.hidden = true;
  drawArena();
  playAudio(sounds.menu);
}

function setDirection(playerIndex, directionName) {
  if (state !== "playing") return;
  const player = players[playerIndex];
  if (!player?.alive) return;
  const [dx, dy] = DIRECTIONS[directionName];
  if (dx === -player.dx && dy === -player.dy) return;
  if (dx === player.dx && dy === player.dy) return;
  player.dx = dx;
  player.dy = dy;
  playAudio(sounds.turn, true);
}

function handleKey(event) {
  const key = event.key.toLowerCase();
  const directions = {
    ArrowUp: ["up", 0],
    ArrowDown: ["down", 0],
    ArrowLeft: ["left", 0],
    ArrowRight: ["right", 0],
    w: ["up", 1],
    s: ["down", 1],
    a: ["left", 1],
    d: ["right", 1],
  };

  if (state === "menu") {
    if (key === "1") startGame("human");
    if (key === "2" || key === "enter") startGame("bot");
    return;
  }
  if (state === "gameover") {
    if (key === "r") startGame(mode);
    if (key === "m") returnToMenu();
    return;
  }
  if (key === "escape") {
    returnToMenu();
    return;
  }
  const action = directions[event.key] || directions[key];
  if (action) {
    event.preventDefault();
    setDirection(action[1], action[0]);
  }
}

function pointKey(x, y) {
  return `${x},${y}`;
}

function isInside(x, y) {
  return x >= CELL && x < WIDTH - CELL && y >= CELL && y < HEIGHT - CELL;
}

function hasPoint(trail, x, y) {
  return trail.some((point) => point[0] === x && point[1] === y);
}

function checkCollision(player, opponent) {
  const { x, y, trail } = player;
  return !isInside(x, y) || hasPoint(trail.slice(0, -1), x, y) || hasPoint(opponent.trail, x, y);
}

function freeSpace(startX, startY, ownTrail, otherTrail) {
  const obstacles = new Set([...ownTrail, ...otherTrail].map(([x, y]) => pointKey(x, y)));
  const queue = [[startX, startY]];
  const visited = new Set([pointKey(startX, startY)]);
  let count = 0;
  for (let index = 0; index < queue.length; index += 1) {
    const [x, y] = queue[index];
    count += 1;
    for (const [dx, dy] of Object.values(DIRECTIONS)) {
      const nextX = x + dx;
      const nextY = y + dy;
      const key = pointKey(nextX, nextY);
      if (isInside(nextX, nextY) && !obstacles.has(key) && !visited.has(key)) {
        visited.add(key);
        queue.push([nextX, nextY]);
      }
    }
  }
  return count;
}

function moveBot(bot, human) {
  const forward = [bot.dx, bot.dy];
  const sideA = bot.dx !== 0 ? [0, CELL] : [CELL, 0];
  const sideB = bot.dx !== 0 ? [0, -CELL] : [-CELL, 0];
  const choices = [forward, sideA, sideB];
  let bestMove = forward;
  let bestScore = -Infinity;

  for (const [dx, dy] of choices) {
    const nextX = bot.x + dx;
    const nextY = bot.y + dy;
    if (!isInside(nextX, nextY)) continue;
    const simulatedBotTrail = [...bot.trail, [nextX, nextY]];
    if (hasPoint(simulatedBotTrail.slice(0, -1), nextX, nextY) ||
        hasPoint(human.trail, nextX, nextY)) continue;
    const botSpace = freeSpace(nextX, nextY, simulatedBotTrail, human.trail);
    const humanSpace = freeSpace(human.x, human.y, human.trail, simulatedBotTrail);
    let score = botSpace * 3 - humanSpace * 2;
    if (botSpace < 10) score -= 5000;
    if (score > bestScore) {
      bestScore = score;
      bestMove = [dx, dy];
    }
  }
  [bot.dx, bot.dy] = bestMove;
}

function tick() {
  const [blue, orange] = players;
  if (mode === "bot" && orange.alive) moveBot(orange, blue);

  for (const player of players) {
    if (player.alive) {
      player.x += player.dx;
      player.y += player.dy;
      player.trail.push([player.x, player.y]);
    }
  }

  if (blue.alive) blue.alive = !checkCollision(blue, orange);
  if (orange.alive) orange.alive = !checkCollision(orange, blue);
  if (!blue.alive || !orange.alive) finishGame();
}

function finishGame() {
  state = "gameover";
  stopAudio(sounds.motor);
  survivalTime = (performance.now() - startTime) / 1000;
  const blueAlive = players[0].alive;
  const orangeAlive = players[1].alive;
  let winner = null;
  if (blueAlive && !orangeAlive) winner = "JOGADOR 1 (AZUL)";
  if (orangeAlive && !blueAlive) winner = "JOGADOR 2 (LARANJA)";

  if (mode === "bot" && winner === "JOGADOR 1 (AZUL)" &&
      (bestTime === 0 || survivalTime < bestTime)) {
    bestTime = survivalTime;
    saveRecord(bestTime);
  }

  resultTitle.textContent = winner ? `${winner} VENCEU!` : "EMPATE!";
  resultTitle.style.color = winner === "JOGADOR 1 (AZUL)" ? "#00bee1" :
    winner === "JOGADOR 2 (LARANJA)" ? "#ff7800" : "#009600";
  resultTime.textContent = mode === "bot" ? `Tempo: ${survivalTime.toFixed(2)}s` : "";
  resultRecord.textContent = mode === "bot" ? `Recorde: ${bestTime.toFixed(2)}s` : "";
  resultRecord.hidden = mode !== "bot";
  gameOver.hidden = false;
  touchControls.hidden = true;
  playAudio(winner ? sounds.win : sounds.lose, true);
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement === gameShell) {
      await document.exitFullscreen();
    } else if (gameShell.requestFullscreen) {
      await gameShell.requestFullscreen();
    } else {
      audioStatus.textContent = "Este navegador não oferece suporte a tela cheia.";
    }
  } catch {
    audioStatus.textContent = "Não foi possível abrir o modo de tela cheia neste navegador.";
  }
}

function updateFullscreenButton() {
  const isFullscreen = document.fullscreenElement === gameShell;
  fullscreenToggle.textContent = isFullscreen ? "SAIR DA TELA CHEIA" : "TELA CHEIA";
  fullscreenToggle.setAttribute(
    "aria-label",
    isFullscreen ? "Sair da tela cheia" : "Abrir jogo em tela cheia",
  );
}

function drawGrid() {
  context.fillStyle = "#000";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.strokeStyle = "#0a0a0a";
  context.lineWidth = 1;
  context.beginPath();
  for (let x = 0; x < WIDTH; x += CELL * 2) {
    context.moveTo(x + 0.5, 0);
    context.lineTo(x + 0.5, HEIGHT);
  }
  for (let y = 0; y < HEIGHT; y += CELL * 2) {
    context.moveTo(0, y + 0.5);
    context.lineTo(WIDTH, y + 0.5);
  }
  context.stroke();
  context.strokeStyle = "#191919";
  context.lineWidth = 10;
  context.strokeRect(5, 5, WIDTH - 10, HEIGHT - 10);
}

function drawTrail(player, color) {
  context.fillStyle = color;
  for (const [x, y] of player.trail.slice(0, -1)) {
    context.fillRect(x, y, CELL, CELL);
  }
}

function drawHead(player, image, fallbackColor) {
  if (!player.alive) return;
  if (!image.complete || !image.naturalWidth) {
    context.fillStyle = fallbackColor;
    context.fillRect(player.x, player.y, CELL, CELL);
    return;
  }
  let angle = 0;
  if (player.dx > 0) angle = -Math.PI / 2;
  else if (player.dx < 0) angle = Math.PI / 2;
  else if (player.dy < 0) angle = Math.PI;
  context.save();
  context.translate(player.x + CELL / 2, player.y + CELL / 2);
  context.rotate(angle);
  context.drawImage(image, -25, -25, 50, 50);
  context.restore();
}

function drawArena() {
  drawGrid();
  if (players.length) {
    drawTrail(players[0], "#00bee1");
    drawTrail(players[1], "#ff7800");
    drawHead(players[0], assets.blue, "#00bee1");
    drawHead(players[1], assets.orange, "#ff7800");
  }
  if (state === "playing") {
    context.fillStyle = "#009600";
    context.font = '12px "Press Start 2P", monospace';
    context.textAlign = "right";
    context.fillText(`Tempo: ${((performance.now() - startTime) / 1000).toFixed(2)}s`, WIDTH - 8, 24);
  }
}

function frame(timestamp) {
  if (state !== "playing") return;
  if (lastFrame) tickRemainder += Math.min(timestamp - lastFrame, 250);
  lastFrame = timestamp;
  while (tickRemainder >= STEP_MS && state === "playing") {
    tick();
    tickRemainder -= STEP_MS;
  }
  drawArena();
  if (state === "playing") requestAnimationFrame(frame);
}

document.querySelectorAll("[data-mode]").forEach((button) => {
  button.addEventListener("click", () => startGame(button.dataset.mode));
});

document.querySelectorAll("[data-player][data-direction]").forEach((button) => {
  button.addEventListener("click", () => {
    unlockAudio();
    setDirection(Number(button.dataset.player) - 1, button.dataset.direction);
  });
});

restartButton.addEventListener("click", () => startGame(mode));
backButton.addEventListener("click", returnToMenu);
fullscreenToggle.addEventListener("click", toggleFullscreen);
document.addEventListener("fullscreenchange", updateFullscreenButton);
document.addEventListener("keydown", handleKey);
window.addEventListener("pointerdown", unlockAudio, { once: true });

drawArena();
