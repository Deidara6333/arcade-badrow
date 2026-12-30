"use strict";

const form = document.querySelector("#guess-form");
const input = document.querySelector("#guess");
const feedback = document.querySelector("#feedback");
const numberMask = document.querySelector("#number-mask");
const attemptsDisplay = document.querySelector("#attempts");
const newGameButton = document.querySelector("#new-game");
const audioToggle = document.querySelector("#audio-toggle");
const audioStatus = document.querySelector("#audio-status");

let secretNumber = createSecretNumber();
let attempts = 0;
let finished = false;
let audioEnabled = true;
let audioContext = null;
let outputGain = null;
let musicTimer = null;
let musicStep = 0;

const musicNotes = [
  523.25, 659.25, 783.99, 659.25,
  440, 523.25, 659.25, 523.25,
  349.23, 440, 523.25, 440,
  392, 493.88, 587.33, 493.88,
];
const chords = [
  [130.81, 164.81, 196],
  [110, 130.81, 164.81],
  [87.31, 110, 130.81],
  [98, 123.47, 146.83],
];

function createSecretNumber() {
  return Math.floor(Math.random() * 100) + 1;
}

function getAudioContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    audioStatus.textContent = "Este navegador não oferece suporte a áudio.";
    return false;
  }
  try {
    if (!audioContext) {
      audioContext = new AudioContextClass();
      outputGain = audioContext.createGain();
      outputGain.gain.value = 0.72;
      outputGain.connect(audioContext.destination);
    }
    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {
        audioStatus.textContent = "O navegador bloqueou o áudio. Interaja com a página para ativá-lo.";
      });
    }
    return true;
  } catch {
    audioStatus.textContent = "Não foi possível iniciar o áudio neste navegador.";
    return false;
  }
}

function playTone(frequency, duration = 0.14, waveform = "sine", volume = 0.06, delay = 0) {
  if (!audioEnabled || !getAudioContext()) return;
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  const startAt = audioContext.currentTime + delay;
  oscillator.type = waveform;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  envelope.gain.setValueAtTime(0.0001, startAt);
  envelope.gain.exponentialRampToValueAtTime(volume, startAt + 0.015);
  envelope.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  oscillator.connect(envelope);
  envelope.connect(outputGain);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.02);
}

function playEffect(effect) {
  if (effect === "high") {
    playTone(520, 0.12, "square", 0.06);
    playTone(390, 0.13, "square", 0.06, 0.13);
  } else if (effect === "low") {
    playTone(330, 0.12, "square", 0.06);
    playTone(440, 0.13, "square", 0.06, 0.13);
  } else if (effect === "win") {
    [523, 659, 784, 1047].forEach((frequency, index) => {
      playTone(frequency, 0.22, "triangle", 0.09, index * 0.11);
    });
  } else if (effect === "error") {
    playTone(185, 0.16, "sawtooth", 0.045);
  } else if (effect === "start") {
    playTone(392, 0.12, "triangle", 0.055);
    playTone(587, 0.16, "triangle", 0.065, 0.12);
  }
}

function startMusic() {
  if (!audioEnabled || musicTimer !== null || !getAudioContext()) return;
  musicStep = 0;
  musicTimer = window.setInterval(() => {
    const note = musicNotes[musicStep % musicNotes.length];
    playTone(note, 0.24, "triangle", 0.08);
    if (musicStep % 4 === 0) {
      const chord = chords[Math.floor(musicStep / 4) % chords.length];
      chord.forEach((frequency, index) => {
        playTone(frequency, 0.82, "sine", 0.018, index * 0.025);
      });
    }
    musicStep += 1;
  }, 280);
}

function stopMusic() {
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
}

function updateAudioButton() {
  audioToggle.textContent = audioEnabled ? "SOM: LIGADO" : "SOM: DESLIGADO";
  audioToggle.setAttribute("aria-pressed", String(audioEnabled));
}

function toggleAudio() {
  audioEnabled = !audioEnabled;
  if (audioEnabled) {
    if (getAudioContext()) {
      startMusic();
      playEffect("start");
    } else {
      audioEnabled = false;
    }
  } else {
    stopMusic();
  }
  updateAudioButton();
}

function startNewGame() {
  secretNumber = createSecretNumber();
  attempts = 0;
  finished = false;
  attemptsDisplay.textContent = "0";
  numberMask.textContent = "??";
  feedback.textContent = "Digite um número entre 1 e 100 para começar.";
  feedback.dataset.result = "";
  input.value = "";
  input.disabled = false;
  form.querySelector("button[type='submit']").disabled = false;
  input.focus();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (finished) return;
  if (audioEnabled) startMusic();

  const rawGuess = input.value.trim();
  if (!/^\d+$/.test(rawGuess)) {
    feedback.textContent = "Digite um número inteiro entre 1 e 100.";
    feedback.dataset.result = "error";
    playEffect("error");
    input.focus();
    return;
  }
  const guess = Number(rawGuess);
  if (guess < 1 || guess > 100) {
    feedback.textContent = "Digite um número inteiro entre 1 e 100.";
    feedback.dataset.result = "error";
    input.focus();
    return;
  }

  attempts += 1;
  attemptsDisplay.textContent = String(attempts);
  if (guess > secretNumber) {
    feedback.textContent = "Você chutou alto. Tente um número menor.";
    feedback.dataset.result = "high";
    playEffect("high");
  } else if (guess < secretNumber) {
    feedback.textContent = "Você chutou baixo. Tente um número maior.";
    feedback.dataset.result = "low";
    playEffect("low");
  } else {
    finished = true;
    playEffect("win");
    numberMask.textContent = String(secretNumber);
    feedback.textContent = `Parabéns! Você acertou em ${attempts} tentativa${attempts === 1 ? "" : "s"}.`;
    feedback.dataset.result = "win";
    input.disabled = true;
    form.querySelector("button[type='submit']").disabled = true;
    newGameButton.focus();
  }
  if (!finished) {
    input.select();
  }
});

newGameButton.addEventListener("click", () => {
  if (audioEnabled) {
    startMusic();
    playEffect("start");
  }
  startNewGame();
});
audioToggle.addEventListener("click", toggleAudio);
form.addEventListener("pointerdown", startMusic, { once: true });

startNewGame();
updateAudioButton();
