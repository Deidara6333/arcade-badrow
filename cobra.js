"use strict";

const WIDTH = 600;
const HEIGHT = 400;
const CELL = 10;
const TICK_MS = 1000 / 15;
const canvas = document.querySelector("#game");
const context = canvas.getContext("2d");
const menu = document.querySelector("#menu");
const gameOver = document.querySelector("#game-over");
const scoreText = document.querySelector("#result-score");
const resultTitle = document.querySelector("#result-title");
const startButton = document.querySelector("#start-game");
const restartButton = document.querySelector("#restart");
const audioStatus = document.querySelector("#audio-status");
const gameShell = document.querySelector(".game-shell");
const fullscreenToggle = document.querySelector("#fullscreen-toggle");
const audioToggle = document.querySelector("#audio-toggle");

const sounds = {
  music: loadAudio("../assets/cobra/cobra_musica.mp3", true),
  eat: loadAudio("../assets/cobra/comeu_comida.som.mp3"),
  turn: loadAudio("../assets/cobra/movimento_cobra.som.mp3"),
  crash: loadAudio("../assets/cobra/cobra_bateu.som.mp3"),
};
const directions = {
  ArrowUp: [0, -CELL],
  ArrowDown: [0, CELL],
  ArrowLeft: [-CELL, 0],
  ArrowRight: [CELL, 0],
  w: [0, -CELL],
  s: [0, CELL],
  a: [-CELL, 0],
  d: [CELL, 0],
};

let state = "menu";
let snake = [];
let food = null;
let direction = null;
let score = 0;
let lastFrame = 0;
let elapsed = 0;
let audioUnlocked = false;
let audioEnabled = true;

sounds.music.volume = 0.95;
sounds.eat.volume = 0.72;
sounds.turn.volume = 0.58;
sounds.crash.volume = 0.7;

function loadAudio(src, loop = false) {
  const audio = new Audio(src);
  audio.loop = loop;
  audio.preload = "auto";
  audio.volume = 0.35;
  return audio;
}

function playAudio(audio, restart = false) {
  if (!audioUnlocked || !audioEnabled) return;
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
}

function updateAudioButton() {
  audioToggle.textContent = audioEnabled ? "SOM: LIGADO" : "SOM: DESLIGADO";
  audioToggle.setAttribute("aria-pressed", String(audioEnabled));
}

function toggleAudio() {
  audioEnabled = !audioEnabled;
  if (!audioEnabled) {
    Object.values(sounds).forEach(stopAudio);
  } else if (audioUnlocked && state === "playing") {
    playAudio(sounds.music, true);
  }
  updateAudioButton();
}

function makeFood() {
  const freeCells = [];
  for (let y = 0; y < HEIGHT; y += 20) {
    for (let x = 0; x < WIDTH; x += 20) {
      if (!snake.some((segment) => segment.x === x && segment.y === y)) {
        freeCells.push({ x, y });
      }
    }
  }
  if (!freeCells.length) return null;
  return freeCells[Math.floor(Math.random() * freeCells.length)];
}

function startGame() {
  unlockAudio();
  stopAudio(sounds.crash);
  snake = [{ x: WIDTH / 2, y: HEIGHT / 2 }];
  direction = null;
  score = 0;
  food = makeFood();
  lastFrame = 0;
  elapsed = 0;
  state = "playing";
  menu.hidden = true;
  gameOver.hidden = true;
  playAudio(sounds.music, true);
  requestAnimationFrame(frame);
}

function finishGame(won = false) {
  state = "gameover";
  stopAudio(sounds.music);
  playAudio(won ? sounds.eat : sounds.crash, true);
  resultTitle.textContent = won ? "VOCÊ VENCEU!" : "FIM DE JOGO";
  resultTitle.style.color = won ? "#69ff9a" : "#ff5959";
  scoreText.textContent = `PONTOS: ${score}`;
  gameOver.hidden = false;
}

function move(nextDirection) {
  if (state !== "playing") return;
  if (direction &&
      nextDirection[0] === -direction[0] &&
      nextDirection[1] === -direction[1]) return;
  if (direction &&
      nextDirection[0] === direction[0] &&
      nextDirection[1] === direction[1]) return;
  direction = nextDirection;
  playAudio(sounds.turn, true);
}

function tick() {
  if (!direction) return;
  const head = {
    x: snake[0].x + direction[0],
    y: snake[0].y + direction[1],
  };
  const ateFood = food && head.x === food.x && head.y === food.y;
  const bodyToCheck = ateFood ? snake : snake.slice(0, -1);
  const hitSelf = bodyToCheck.some((segment) => segment.x === head.x && segment.y === head.y);
  if (head.x < 0 || head.x >= WIDTH || head.y < 0 || head.y >= HEIGHT || hitSelf) {
    finishGame();
    return;
  }

  snake.unshift(head);
  if (ateFood) {
    score += 1;
    playAudio(sounds.eat, true);
    food = makeFood();
    if (!food) finishGame(true);
  } else {
    snake.pop();
  }
}

function drawArena() {
  context.fillStyle = "#020604";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.strokeStyle = "rgb(45 110 64 / 26%)";
  context.lineWidth = 1;
  context.beginPath();
  for (let x = 0; x <= WIDTH; x += 20) {
    context.moveTo(x + 0.5, 0);
    context.lineTo(x + 0.5, HEIGHT);
  }
  for (let y = 0; y <= HEIGHT; y += 20) {
    context.moveTo(0, y + 0.5);
    context.lineTo(WIDTH, y + 0.5);
  }
  context.stroke();

  if (food) {
    context.shadowColor = "#69ff9a";
    context.shadowBlur = 14;
    context.fillStyle = "#00ff66";
    context.fillRect(food.x + 1, food.y + 1, CELL - 2, CELL - 2);
    context.shadowBlur = 0;
  }

  snake.forEach((segment, index) => {
    context.shadowColor = "#69ff9a";
    context.shadowBlur = index ? 7 : 12;
    context.fillStyle = "#eaffef";
    context.fillRect(segment.x + 1, segment.y + 1, CELL - 2, CELL - 2);
  });
  context.shadowBlur = 0;

  context.fillStyle = "#ff7777";
  context.font = '12px "Press Start 2P", monospace';
  context.textAlign = "left";
  context.fillText(`Pontos: ${score}`, 10, 23);
}

function frame(timestamp) {
  if (state !== "playing") return;
  if (lastFrame) elapsed += Math.min(timestamp - lastFrame, 250);
  lastFrame = timestamp;
  while (elapsed >= TICK_MS && state === "playing") {
    tick();
    elapsed -= TICK_MS;
  }
  drawArena();
  if (state === "playing") requestAnimationFrame(frame);
}

function handleKey(event) {
  const key = event.key.toLowerCase();
  const nextDirection = directions[event.key] || directions[key];
  if (state === "menu") {
    if (key === "enter" || key === " ") startGame();
    return;
  }
  if (state === "gameover") {
    if (key === "r") startGame();
    if (key === "q") window.location.href = "../index.html";
    return;
  }
  if (nextDirection) {
    event.preventDefault();
    move(nextDirection);
  } else if (key === "q") {
    window.location.href = "../index.html";
  }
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

document.querySelectorAll("[data-direction]").forEach((button) => {
  button.addEventListener("click", () => {
    unlockAudio();
    move(directions[`Arrow${button.dataset.direction[0].toUpperCase()}${button.dataset.direction.slice(1)}`]);
  });
});
startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);
fullscreenToggle.addEventListener("click", toggleFullscreen);
audioToggle.addEventListener("click", toggleAudio);
document.addEventListener("fullscreenchange", updateFullscreenButton);
document.addEventListener("keydown", handleKey);

updateAudioButton();
drawArena();
