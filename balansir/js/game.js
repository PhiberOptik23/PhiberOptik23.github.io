const normalSwing = { period: 2400, threshold: 16 };
const roundDuration = 60000;
const initialLives = 3;
const restartCooldown = 3000;
const reserveCooldown = 1000;
const victoryDuration = 760;
const unlockAllLevels = true;
const soundFiles = {
  place: './sounds/place.mp3',
  swing: './sounds/swing.mp3',
  win: './sounds/win.mp3',
  lose: './sounds/lose.mp3',
};
const trainingLevel = {
  title: 'Тренировка',
  range: [2, 2],
  initialWeights: [0, 0],
  flightDuration: 4000,
  swing: normalSwing,
};
const trainingSteps = [
  { action: 'release', side: 'left', text: 'Дождись подсветки левой чаши и отпусти гирю. Можно нажать пробел.' },
  { action: 'release', side: 'left', text: 'Отпусти ещё одну гирю в левую чашу. Её вес станет 4.' },
  { action: 'store', text: 'Нажми «В запас» или 3, чтобы отложить текущую гирю.' },
  { action: 'retrieve', text: 'Нажми на гирю в запасе, чтобы вернуть её на маятник.' },
  { action: 'release', side: 'right', text: 'Когда подсветится правая чаша, отпусти в неё гирю из запаса.' },
  { action: 'remove', side: 'left', text: 'Перетащи любую гирю за край левой чаши. Вес на обеих чашах сравняется.' },
];

const levels = [
  { id: 'intro', title: 'Знакомство', range: [1, 5], initialWeights: [0, 0], flightDuration: 10000, swing: normalSwing },
  { id: 'offset', title: 'Перевес', range: [1, 9], initialWeights: [10, 0], flightDuration: 3000, swing: normalSwing },
  { id: 'precision', title: 'Точный баланс', range: [1, 15], initialWeights: [0, 21], flightDuration: 2000, swing: normalSwing },
  { id: 'quick-swing', title: 'Быстрый взмах', range: [1, 20], initialWeights: [28, 0], flightDuration: 2000, swing: { period: 2000, threshold: 16 } },
  { id: 'small-window', title: 'Узкое окно', range: [1, 25], initialWeights: [0, 37], flightDuration: 2000, swing: { period: 2000, threshold: 26 } },
  { id: 'three-pans', title: 'Три чаши', range: [1, 5], initialWeights: [0, 0, 0], flightDuration: 4000, swing: normalSwing },
  { id: 'counterweight', title: 'Противовес', range: [1, 9], initialWeights: [0, 7, 0], flightDuration: 3000, swing: normalSwing },
  { id: 'light-loads', title: 'Лёгкие грузы', range: [1, 10], initialWeights: [3, 0, 5], flightDuration: 2000, swing: { period: 2200, threshold: 20 } },
  { id: 'three-way-balance', title: 'Тройной баланс', range: [1, 15], initialWeights: [9, 13, 0], flightDuration: 2000, swing: { period: 2000, threshold: 26 } },
  { id: 'latch-intro', title: 'На защёлке', range: [1, 7], initialWeights: [0, 0, 0], flightDuration: 3000, swing: normalSwing, latch: { cycle: 4000, closed: 900 } },
  { id: 'latch-rotate', title: 'Смена чаш', range: [1, 12], initialWeights: [9, 0, 7], flightDuration: 2000, swing: { period: 2100, threshold: 20 }, latch: { cycle: 3400, closed: 1100 } },
];

const startButton = document.querySelector('#start');
const soundButton = document.querySelector('#sound');
const trainingGuide = document.querySelector('#training-guide');
const trainingProgress = document.querySelector('#training-progress');
const trainingInstruction = document.querySelector('#training-instruction');
const pauseButton = document.querySelector('#pause');
const pauseDialog = document.querySelector('#pause-dialog');
const levelSelect = document.querySelector('#level');
const levelRules = document.querySelector('#level-rules');
const nextLevelButton = document.querySelector('#next-level');
const skipButton = document.querySelector('#skip');
const releaseButton = document.querySelector('#release');
const storeButton = document.querySelector('#store');
const retrieveButton = document.querySelector('#retrieve');
const growButton = document.querySelector('#grow');
const nextWeightLabel = document.querySelector('#next-weight');
const timer = document.querySelector('#timer');
const timerCaption = document.querySelector('#timer-caption');
const adminButton = document.querySelector('#admin');
const livesLabel = document.querySelector('#lives');
const profileButton = document.querySelector('#profile');
const profileDialog = document.querySelector('#profile-dialog');
const profileForm = document.querySelector('#profile-form');
const nicknameInput = document.querySelector('#nickname');
const playerLabel = document.querySelector('#player-name');
const guestButton = document.querySelector('#guest');
const status = document.querySelector('#status');
const result = document.querySelector('#result');
const resultTitle = document.querySelector('#result-title');
const resultTime = document.querySelector('#result-time');
const resultScore = document.querySelector('#result-score');
const resultRecord = document.querySelector('#result-record');
const recordsBody = document.querySelector('#records-body');
const recordsTitle = document.querySelector('#records-title');
const classicRecordsPanel = document.querySelector('#classic-records');
const arena = document.querySelector('.arena');
const apparatus = document.querySelector('.apparatus');
const flight = document.querySelector('.flight');
const flightMarker = document.querySelector('#flight-marker');
const flightMeter = document.querySelector('#flight-meter');
const incomingLabel = document.querySelector('#incoming-label');
const slots = [...document.querySelectorAll('.slot')];
const allPans = ['left', 'center', 'right'].map((side) => ({
  side,
  element: document.querySelector(`#${side}-pan`),
  totalLabel: document.querySelector(`#${side}-total`),
  weightsLabel: document.querySelector(`#${side}-weights`),
  latchLabel: document.querySelector('#' + side + '-latch'),
  base: 0,
  total: 0,
  weights: [],
}));
const centerHanger = document.querySelector('.scale-hanger-center');

const table = slots.map(() => null);
const grownSlots = slots.map(() => false);
const scaleMotion = { angle: 0, velocity: 0, lastFrame: 0 };
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const sessionStorageFallback = new Map();
const playerKey = 'balansir.activePlayer';
const soundKey = 'balansir.soundEnabled';
const soundPlayers = new Map();
const swingAmplitude = 48;
let playerName = '';
let playerPrefix = 'balansir.';
let records = [];
let levelIndex = 0;
let trainingStep = 0;
let soundEnabled = readSaved(soundKey) !== '0';
let pans = [];
let unlockedLevel = 0;
let swingDirection = 1;
let swingPhase = 0;
let swingOrigin = 0;
let swingPeriod = normalSwing.period;
let selectedSlot = null;
let hoveredSlot = null;
let drag = null;
let reserveReadyAt = 0;
let adminMode = false;
let incoming = null;
let nextWeight = null;
let startedAt = 0;
let running = false;
let pausedAt = null;
let pausedAnimations = [];
let lives = initialLives;
let frameId;
let placedWeightCount = 0;
let lastSwingHalf = 0;
let victoryMotion = null;

function prepareSounds() {
  if (!soundEnabled || soundPlayers.size) return;
  for (const [event, path] of Object.entries(soundFiles)) {
    const audio = new Audio(path);
    audio.volume = event === 'swing' ? 0.3 : 0.65;
    audio.muted = true;
    const player = { audio, preparing: true };
    soundPlayers.set(event, player);
    audio.play().then(() => {
      if (!player.preparing) return;
      audio.pause();
      audio.currentTime = 0;
      audio.muted = false;
      player.preparing = false;
    }).catch(() => {
      player.preparing = false;
      audio.muted = false;
    });
  }
}

function playSound(event) {
  const player = soundPlayers.get(event);
  if (!soundEnabled || !player || player.audio.error) return;
  player.preparing = false;
  const { audio } = player;
  audio.muted = false;
  audio.currentTime = 0;
  audio.play().catch(() => {});
}

function updateSoundButton() {
  soundButton.setAttribute('aria-pressed', String(soundEnabled));
  soundButton.textContent = soundEnabled ? 'Звук' : 'Звук выкл.';
}

function readSaved(key) {
  if (sessionStorageFallback.has(key)) return sessionStorageFallback.get(key);
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function saveValue(key, value) {
  try {
    localStorage.setItem(key, value);
    sessionStorageFallback.delete(key);
  } catch {
    sessionStorageFallback.set(key, value);
  }
}

function normalizeNickname(value) {
  return value.trim().replace(/\s+/g, ' ').normalize('NFC').slice(0, 24);
}

function activatePlayer(name) {
  playerName = name;
  playerPrefix = name ? `balansir.player.${JSON.stringify(name.toLowerCase())}.` : 'balansir.';
  records = levels.map((level) => readRecord(level));
  const classicRecords = levels.map((level) => readRecord(level, 'record.'));
  const lastCompleted = records.findLastIndex((record, index) => record || classicRecords[index]);
  const savedProgress = Number(readSaved(playerPrefix + 'unlockedLevel'));
  const hasValidProgress = Number.isInteger(savedProgress) && savedProgress >= 0 && savedProgress < levels.length;
  unlockedLevel = Math.max(hasValidProgress ? savedProgress : 0, Math.min(lastCompleted + 1, levels.length - 1));

  profileButton.textContent = name ? 'Профиль' : 'Войти';
  playerLabel.textContent = name ? `Игрок: ${name}` : 'Гостевой профиль';
  guestButton.hidden = !name;
  recordsTitle.textContent = name ? `Рекорды: ${name}` : 'Личные рекорды';
  classicRecordsPanel.hidden = !classicRecords.some(Boolean);
  if (!classicRecordsPanel.hidden) renderRecords(document.querySelector('#classic-records-body'), classicRecords);
  renderRecords(recordsBody, records);
  updateLevelOptions();
  const trainingComplete = readSaved(playerPrefix + 'trainingComplete') === '1';
  chooseLevel(trainingComplete || lastCompleted >= 0 || unlockedLevel > 0 ? 0 : -1);
}

function scoreRun({ elapsedMs, weightCount }) {
  return Math.round(1000 / (1 + elapsedMs / 5000 + weightCount / 10));
}

function readRecord(level, prefix = 'pendulum.record.') {
  try {
    const record = JSON.parse(readSaved(playerPrefix + prefix + level.id));
    if (Number.isSafeInteger(record?.elapsedMs) && record.elapsedMs >= 0 &&
        Number.isSafeInteger(record.weightCount) && record.weightCount > 0) return record;
  } catch {
    // уровень можно пройти и без сохранённого результата.
  }
  return null;
}

function isBetterRun(run, previous) {
  if (!previous) return true;
  const scoreDifference = scoreRun(run) - scoreRun(previous);
  if (scoreDifference !== 0) return scoreDifference > 0;
  if (run.elapsedMs !== previous.elapsedMs) return run.elapsedMs < previous.elapsedMs;
  return run.weightCount < previous.weightCount;
}

function updateRecord(run) {
  const level = levels[levelIndex];
  const saved = readRecord(level);
  if (saved && isBetterRun(saved, records[levelIndex])) records[levelIndex] = saved;
  const previous = records[levelIndex];
  if (!isBetterRun(run, previous)) return { previous, improved: false };

  records[levelIndex] = run;
  saveValue(playerPrefix + 'pendulum.record.' + level.id, JSON.stringify(run));
  return { previous, improved: true };
}

function showRecordComparison(run) {
  const { previous, improved } = updateRecord(run);
  resultRecord.hidden = false;
  resultRecord.classList.toggle('is-record', improved);
  if (!previous) {
    resultRecord.textContent = 'Первый рекорд';
    return;
  }
  const difference = scoreRun(run) - scoreRun(previous);
  if (difference > 0) resultRecord.textContent = 'Рекорд улучшен на ' + difference + ' оч.';
  else if (difference < 0) resultRecord.textContent = 'До рекорда ' + Math.abs(difference) + ' оч.';
  else resultRecord.textContent = improved ? 'Новый рекорд при тех же очках' : 'Столько же очков, сколько в рекорде';
}

function renderRecords(body, entries) {
  const rows = levels.map(({ title }, index) => {
    const row = document.createElement('tr');
    const name = document.createElement('th');
    name.scope = 'row';
    name.textContent = `${index + 1}. ${title}`;
    row.append(name);

    const record = entries[index];
    const values = record
      ? [scoreRun(record), formatTime(record.elapsedMs), record.weightCount]
      : ['—', '—', '—'];
    values.forEach((value) => {
      row.insertCell().textContent = value;
    });
    return row;
  });
  body.replaceChildren(...rows);
}

function updateLevelOptions() {
  Array.from(levelSelect.options).forEach((option) => {
    option.disabled = !unlockAllLevels && Number(option.value) > unlockedLevel;
  });
}

function inTraining() {
  return levelIndex === -1;
}

function activeLevel() {
  return inTraining() ? trainingLevel : levels[levelIndex];
}

function chooseLevel(index, play = false) {
  if (index !== -1 && (!levels[index] || (!unlockAllLevels && index > unlockedLevel))) return;
  levelIndex = index;
  levelSelect.value = String(index);
  const { range, flightDuration, swing, initialWeights, latch } = activeLevel();
  const hasCenterPan = initialWeights.length === 3;
  pans = allPans.filter((pan) => pan.side !== 'center' || hasCenterPan);
  allPans[1].element.hidden = !hasCenterPan;
  centerHanger.hidden = !hasCenterPan;
  apparatus.toggleAttribute('data-three-pans', hasCenterPan);
  apparatus.toggleAttribute('data-latches', Boolean(latch) && !adminMode);
  levelRules.textContent = inTraining()
    ? 'Без таймера · 6 шагов'
    : `Гири ${range[0]}–${range[1]} · ${flightDuration / 1000} с на гирю`;
  flight.style.setProperty('--release-angle', `${swing.threshold}deg`);
  resetRound(play);
}

function renderTrainingGuide() {
  trainingGuide.hidden = !inTraining();
  const step = running && inTraining() ? trainingSteps[trainingStep] : null;
  arena.dataset.trainingAction = step?.action ?? '';
  arena.dataset.trainingSide = step?.side ?? '';
  if (!inTraining()) return;
  if (step) {
    trainingProgress.textContent = 'Шаг ' + (trainingStep + 1) + ' из ' + trainingSteps.length;
    trainingInstruction.textContent = step.text;
  } else {
    trainingProgress.textContent = 'Тренировка';
    trainingInstruction.textContent = trainingStep === trainingSteps.length
      ? 'Чаши в равновесии.'
      : 'Нажми «Начать игру», чтобы пройти тренировку.';
  }
}

function advanceTraining(action, side) {
  if (!inTraining()) return true;
  const step = trainingSteps[trainingStep];
  if (step.action !== action || (step.side && step.side !== side)) {
    status.textContent = 'Выполни действие из подсказки.';
    return false;
  }
  trainingStep += 1;
  renderTrainingGuide();
  return true;
}

function createWeight(value) {
  const weight = document.createElement('span');
  weight.className = 'weight';
  weight.dataset.weight = value;
  weight.textContent = value;
  weight.setAttribute('aria-hidden', 'true');
  return weight;
}

function formatTime(milliseconds) {
  const tenths = Math.floor(milliseconds / 100);
  const minutes = String(Math.floor(tenths / 600)).padStart(2, '0');
  const seconds = String(Math.floor(tenths / 10) % 60).padStart(2, '0');
  return `${minutes}:${seconds}.${tenths % 10}`;
}

function updateTimer(now) {
  const elapsed = Math.max(0, now - startedAt);
  const remaining = Math.max(0, roundDuration - elapsed);
  const time = formatTime(adminMode ? elapsed : Math.ceil(remaining / 100) * 100);
  if (timer.textContent !== time) timer.textContent = time;
}

function restartWait(now) {
  if (adminMode || inTraining()) return 0;
  return Math.max(0, Math.ceil((startedAt + restartCooldown - now) / 1000));
}

function updateRestartButton(now) {
  const wait = restartWait(now);
  const label = wait > 0 ? `Заново через ${wait} с` : 'Начать заново';
  if (startButton.textContent !== label) startButton.textContent = label;
  startButton.disabled = wait > 0;
}

function reserveWait(now) {
  return adminMode || inTraining() ? 0 : Math.max(0, Math.ceil((reserveReadyAt - now) / 1000));
}

function updateReserveButton(now) {
  const wait = running ? reserveWait(now) : 0;
  retrieveButton.disabled = !running || wait > 0;
  const label = wait > 0 ? 'Запас · ' + wait + ' с' : 'Из запаса';
  if (retrieveButton.textContent !== label) retrieveButton.textContent = label;
}

function phaseAt(now) {
  return (swingPhase + Math.max(0, now - swingOrigin) / swingPeriod) % 1;
}

function updateSwingLoad(now, value) {
  swingPhase = phaseAt(now);
  swingOrigin = now;
  const { swing, range } = activeLevel();
  const load = levelIndex >= 3 && value ? Math.min(1, (value - 1) / (range[1] - 1)) : 0;
  swingPeriod = swing.period * (1 + 0.3 * load * 5);
}

function swingAngle(now) {
  return swingDirection * swingAmplitude * Math.sin(2 * Math.PI * phaseAt(now));
}

function updateLatches(now) {
  const latch = activeLevel().latch;
  let index = -1;
  let state = '';
  if (running && latch && !adminMode) {
    const elapsed = Math.max(0, now - startedAt);
    const cycleTime = elapsed % latch.cycle;
    const closesAt = latch.cycle - latch.closed;
    index = Math.floor(elapsed / latch.cycle) % pans.length;
    state = cycleTime >= closesAt ? 'closed' : cycleTime >= closesAt - 700 ? 'warning' : '';
  }
  pans.forEach((pan, panIndex) => {
    const next = panIndex === index ? state : '';
    if (pan.element.dataset.latch === next) return;
    pan.element.dataset.latch = next;
    pan.latchLabel.textContent = next === 'closed' ? 'Закрыта' : next === 'warning' ? 'Скоро закроется' : '';
  });
}

function swingTarget(angle) {
  const threshold = activeLevel().swing.threshold;
  if (angle < -threshold) return 'left';
  if (angle > threshold) return 'right';
  return 'center';
}

function updateFlight(now) {
  const duration = activeLevel().flightDuration;
  const elapsed = incoming ? now - incoming.startedAt : duration;
  const progress = Math.max(0, Math.min(elapsed / duration, 1));
  flightMeter.style.setProperty('--remaining', `${100 * (1 - progress)}%`);
  const angle = incoming ? swingAngle(now) : 0;
  const aim = incoming ? swingTarget(angle) : 'idle';
  const shownAngle = reducedMotion.matches ? { left: -38, right: 38 }[aim] ?? 0 : angle;
  flight.style.setProperty('--swing-angle', `${shownAngle}deg`);
  if (flight.dataset.aim !== aim) flight.dataset.aim = aim;
  updateLatches(now);
  const target = pans.find((pan) => pan.side === aim);
  flight.toggleAttribute('data-blocked', target?.element.dataset.latch === 'closed');
}

function renderPendulumWeight(now = performance.now()) {
  const value = selectedSlot === null ? incoming?.value : table[selectedSlot];
  updateSwingLoad(now, value);
  flightMarker.replaceChildren(...(value === undefined ? [] : [createWeight(value)]));
}

function showIncoming(now) {
  incomingLabel.textContent = incoming?.value ?? '—';
  nextWeightLabel.textContent = nextWeight ?? '—';
  renderPendulumWeight(now);
}

function randomWeight() {
  const [min, max] = activeLevel().range;
  return min + Math.floor(Math.random() * (max - min + 1));
}

function spawnWeight(now) {
  const value = nextWeight ?? randomWeight();
  nextWeight = randomWeight();
  incoming = { value, startedAt: now };
  showIncoming(now);
  updateFlight(now);
}

function loseWeight(now) {
  if (!adminMode) {
    lives -= 1;
    livesLabel.textContent = lives;
    if (lives === 0) {
      loseRound(now, 'Жизни закончились');
      return;
    }
  }
  spawnWeight(now);
  status.textContent = adminMode ? 'Гиря пропущена.' : 'Гиря потеряна. −1 жизнь.';
}

function syncRound(now) {
  if (!running || pausedAt !== null) return false;
  if (adminMode || inTraining()) return true;
  const deadline = startedAt + roundDuration;
  const duration = levels[levelIndex].flightDuration;
  let expiresAt = incoming.startedAt + duration;
  while (expiresAt <= now && expiresAt < deadline) {
    loseWeight(expiresAt);
    if (!running) return false;
    expiresAt = incoming.startedAt + duration;
  }
  if (now >= deadline) {
    loseRound(deadline, 'Время вышло');
    return false;
  }
  return true;
}

function restingAngle() {
  return 6.5 * Math.tanh((pans.at(-1).total - pans[0].total) / 10);
}

function drawScale() {
  apparatus.style.setProperty('--scale-angle', `${scaleMotion.angle}deg`);
}

function updateScale(now) {
  const target = restingAngle();
  const dt = Math.max(0, Math.min((now - scaleMotion.lastFrame) / 1000, 0.032));
  scaleMotion.lastFrame = now;
  if (!reducedMotion.matches) {
    const acceleration = 145 * (target - scaleMotion.angle) - 9 * scaleMotion.velocity;
    scaleMotion.velocity += acceleration * dt;
    scaleMotion.angle = Math.max(-8, Math.min(8, scaleMotion.angle + scaleMotion.velocity * dt));
    if (Math.abs(target - scaleMotion.angle) > 0.02 || Math.abs(scaleMotion.velocity) > 0.06) {
      drawScale();
      return true;
    }
  }
  if (scaleMotion.angle !== target || scaleMotion.velocity !== 0) {
    scaleMotion.angle = target;
    scaleMotion.velocity = 0;
    drawScale();
  }
  return false;
}

function renderPreview() {
  const value = running && pausedAt === null && hoveredSlot !== null ? table[hoveredSlot] : null;
  for (const pan of pans) {
    if (value === null) {
      delete pan.element.dataset.preview;
      pan.element.removeAttribute('data-balance');
      continue;
    }
    const sum = pan.total + value;
    pan.element.dataset.preview = '+' + value + ' = ' + sum;
    pan.element.toggleAttribute('data-balance', pans.every(other => other === pan || other.total === sum));
  }
}

function renderTable() {
  renderPreview();
  storeButton.disabled = !running;
  updateReserveButton(performance.now());
  growButton.disabled = !running || inTraining() || selectedSlot === null || grownSlots[selectedSlot];

  slots.forEach((slot, index) => {
    const value = table[index];
    slot.title = value !== null && !inTraining() && !grownSlots[index] ? 'Двойной клик по гире: +1' : '';
    slot.disabled = !running;
    if (value === null) {
      const empty = document.createElement('span');
      empty.className = 'empty-slot';
      empty.textContent = 'Пусто';
      empty.setAttribute('aria-hidden', 'true');
      slot.replaceChildren(empty);
      slot.setAttribute('aria-label', `Место ${index + 1}, положить гирьку из полёта`);
      slot.removeAttribute('aria-pressed');
      return;
    }

    slot.replaceChildren(createWeight(value));
    slot.setAttribute('aria-label', `Место ${index + 1}, выбрать гирьку весом ${value}`);
    slot.setAttribute('aria-pressed', String(index === selectedSlot));
  });
}

function createPanWeight(value, index, landed) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pan-weight-button';
  button.dataset.index = index;
  button.disabled = !running;
  button.setAttribute('aria-label', (running ? 'Снять гирю весом ' : 'Гиря весом ') + value);
  if (running) button.title = 'Перетащи за край чаши или нажми, чтобы снять';
  const weight = createWeight(value);
  if (index === -1) weight.classList.add('weight-base');
  if (landed) weight.classList.add('weight-landed');
  button.append(weight);
  return button;
}

function renderPans(landedPan) {
  cancelDrag();
  renderPreview();
  pans.forEach((pan) => {
    pan.totalLabel.textContent = pan.total;
    const strip = pan.weightsLabel;
    const scrollPosition = strip.scrollLeft;
    const weights = pan.weights.map((value, index) =>
      createPanWeight(value, index, pan === landedPan && index === pan.weights.length - 1));
    if (pan.base > 0) weights.unshift(createPanWeight(pan.base, -1, false));
    strip.replaceChildren(...(weights.length ? weights : ['—']));
    strip.scrollLeft = pan === landedPan ? strip.scrollWidth : scrollPosition;
  });
}

function showMoveHint() {
  status.textContent = selectedSlot === null
    ? (running && !inTraining() ? 'Вытяни гирю за край чаши, чтобы снять. Наведи на запас, чтобы увидеть суммы.' : '')
    : `На маятнике гиря из запаса, вес ${table[selectedSlot]}.`;
}

function tick(now) {
  if (pausedAt !== null) return;
  if (victoryMotion) {
    animateVictory(now);
    return;
  }
  if (syncRound(now)) {
    updateTimer(now);
    updateRestartButton(now);
    updateReserveButton(now);
    updateFlight(now);
    const swingHalf = Math.floor(phaseAt(now) * 2 + 0.5) % 2;
    if (swingHalf !== lastSwingHalf) {
      lastSwingHalf = swingHalf;
      playSound('swing');
    }
  }
  const scaleMoving = updateScale(now);
  if (running || scaleMoving) frameId = requestAnimationFrame(tick);
}

function pauseRound() {
  const now = performance.now();
  if (!syncRound(now)) return;

  pausedAt = now;
  cancelDrag();
  hoveredSlot = null;
  renderPreview();
  cancelAnimationFrame(frameId);
  updateTimer(now);
  updateRestartButton(now);
  updateReserveButton(now);
  updateFlight(now);
  updateScale(now);
  pausedAnimations = (arena.getAnimations?.({ subtree: true }) ?? [])
    .filter((animation) => animation.playState === 'running');
  pausedAnimations.forEach((animation) => animation.pause());
  pauseDialog.showModal();
}

function resumeRound() {
  if (pausedAt === null) return;

  const now = performance.now();
  const pauseDuration = now - pausedAt;
  startedAt += pauseDuration;
  incoming.startedAt += pauseDuration;
  swingOrigin += pauseDuration;
  if (reserveReadyAt > 0) reserveReadyAt += pauseDuration;
  scaleMotion.lastFrame = now;
  pausedAt = null;
  pauseDialog.close();
  pausedAnimations.forEach((animation) => animation.play());
  pausedAnimations = [];
  frameId = requestAnimationFrame(tick);
}

function resetRound(play) {
  cancelAnimationFrame(frameId);
  victoryMotion = null;
  arena.removeAttribute('data-victory');
  arena.querySelectorAll('.dropping-weight').forEach((weight) => weight.remove());
  table.fill(null);
  trainingStep = 0;
  placedWeightCount = 0;
  lastSwingHalf = 0;
  reserveReadyAt = 0;
  timerCaption.textContent = inTraining() ? 'Тренировка' : adminMode ? 'Админ' : 'Время';
  timer.hidden = inTraining();
  flightMeter.hidden = adminMode || inTraining();
  grownSlots.fill(false);
  pans.forEach((pan, index) => {
    pan.base = activeLevel().initialWeights[index];
    pan.total = pan.base;
    pan.weights = [];
  });
  selectedSlot = null;
  incoming = null;
  nextWeight = null;
  startedAt = performance.now();
  swingOrigin = startedAt;
  swingPhase = 0;
  swingPeriod = activeLevel().swing.period;
  running = play;
  lives = initialLives;
  livesLabel.textContent = lives;
  result.hidden = true;
  profileButton.disabled = play;
  pauseButton.disabled = !play;
  skipButton.disabled = !play || inTraining();
  skipButton.textContent = adminMode ? 'Пропустить' : 'Пропуск −1';
  skipButton.setAttribute('aria-label', adminMode ? 'Пропустить гирю' : 'Пропустить гирю за одну жизнь');
  releaseButton.disabled = !play;
  if (play) {
    prepareSounds();
    updateRestartButton(startedAt);
    swingDirection = Math.random() < 0.5 ? -1 : 1;
    spawnWeight(startedAt);
    frameId = requestAnimationFrame(tick);
  } else {
    startButton.disabled = false;
    startButton.textContent = 'Начать игру';
    showIncoming(startedAt);
    updateFlight(startedAt);
  }
  updateTimer(startedAt);
  scaleMotion.angle = restingAngle();
  scaleMotion.velocity = 0;
  scaleMotion.lastFrame = startedAt;
  drawScale();
  renderTable();
  renderPans();
  renderTrainingGuide();
  showMoveHint();
}

function stopRound(now, landedPan) {
  running = false;
  incoming = null;
  selectedSlot = null;
  nextWeight = null;
  updateTimer(now);
  showIncoming(now);
  updateFlight(now);
  renderTable();
  renderPans(landedPan);
  skipButton.disabled = true;
  releaseButton.disabled = true;
  profileButton.disabled = false;
  pauseButton.disabled = true;
  startButton.disabled = false;
  startButton.textContent = 'Играть снова';
  showMoveHint();
}

function loseRound(now, title) {
  stopRound(now);
  playSound('lose');
  result.dataset.outcome = 'loss';
  resultTitle.textContent = title;
  resultTime.textContent = '';
  resultScore.hidden = true;
  resultRecord.hidden = true;
  nextLevelButton.hidden = true;
  result.hidden = false;
  startButton.focus({ preventScroll: true });
}

function finishGame(now, landedPan) {
  stopRound(now, landedPan);
  const hasNextLevel = levelIndex + 1 < levels.length;
  if (!adminMode && hasNextLevel && levelIndex === unlockedLevel) {
    unlockedLevel += 1;
    updateLevelOptions();
    saveValue(playerPrefix + 'unlockedLevel', String(unlockedLevel));
  }
  nextLevelButton.hidden = !hasNextLevel;
  nextLevelButton.textContent = inTraining() ? 'К первому уровню' : 'Следующий уровень';
  const run = {
    elapsedMs: Math.max(0, Math.floor(now - startedAt)),
    weightCount: placedWeightCount,
  };
  resultRecord.hidden = adminMode || inTraining();
  if (inTraining()) saveValue(playerPrefix + 'trainingComplete', '1');
  if (!resultRecord.hidden) {
    showRecordComparison(run);
    renderRecords(recordsBody, records);
  }
  playSound('win');
  resultTitle.textContent = inTraining() ? 'Тренировка пройдена' : 'Победа!';
  resultTime.textContent = inTraining() ? '' : `Время ${formatTime(run.elapsedMs)}`;
  resultScore.hidden = inTraining();
  resultScore.textContent = adminMode
    ? 'Админ · Гири ' + run.weightCount
    : `Очки ${scoreRun(run)} · Гири ${run.weightCount}`;
  scaleMotion.velocity = 0;
  if (reducedMotion.matches) {
    scaleMotion.angle = 0;
    drawScale();
    showVictoryResult();
    return;
  }

  victoryMotion = { startedAt: now, initialAngle: scaleMotion.angle };
  arena.setAttribute('data-victory', '');
  startButton.disabled = true;
  profileButton.disabled = true;
  cancelAnimationFrame(frameId);
  frameId = requestAnimationFrame(tick);
}

function animateVictory(now) {
  const { startedAt, initialAngle } = victoryMotion;
  const progress = Math.max(0, Math.min(1, (now - startedAt) / victoryDuration));
  const remaining = 1 - progress;
  const direction = initialAngle > 0 ? -1 : 1;
  const swing = direction * 4.5 * Math.sin(progress * 3 * Math.PI) * remaining ** 2;
  const angle = initialAngle * remaining ** 3 + swing;
  scaleMotion.angle = Math.max(-8, Math.min(8, angle));
  drawScale();

  if (progress === 1) {
    showVictoryResult();
    return;
  }
  frameId = requestAnimationFrame(tick);
}

function showVictoryResult() {
  victoryMotion = null;
  arena.removeAttribute('data-victory');
  result.dataset.outcome = 'win';
  result.hidden = false;
  startButton.disabled = false;
  profileButton.disabled = false;
  const focusTarget = nextLevelButton.hidden ? startButton : nextLevelButton;
  focusTarget.focus({ preventScroll: true });
}

function animateWeightFall(weight, destinationX, destinationY, scale) {
  if (reducedMotion.matches || typeof weight.animate !== 'function') return;
  const source = weight.getBoundingClientRect();
  const field = arena.getBoundingClientRect();
  const dx = destinationX - (source.left + source.width / 2);
  const dy = destinationY - (source.top + source.height / 2);
  const ghost = weight.cloneNode(true);
  ghost.classList.remove('weight-landed', 'drag-weight');
  ghost.classList.add('dropping-weight');
  Object.assign(ghost.style, {
    left: `${source.left - field.left - arena.clientLeft}px`,
    top: `${source.top - field.top - arena.clientTop}px`,
    width: `${source.width}px`,
    fontSize: getComputedStyle(weight).fontSize,
  });
  arena.append(ghost);
  const animation = ghost.animate([
    { transform: 'translate(0, 0)', opacity: 1 },
    { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: 0 },
  ], { duration: 230, easing: 'cubic-bezier(.42, 0, .95, .7)' });
  animation.onfinish = () => ghost.remove();
}

function checkBalance(now, landedPan) {
  const target = pans[0].total;
  if (target <= 0 || !pans.every(({ total }) => total === target)) return false;
  finishGame(now, landedPan);
  return true;
}

function cancelDrag() {
  if (!drag) return;
  const { button, ghost, pointerId } = drag;
  drag = null;
  ghost?.remove();
  button.classList.remove('drag-source');
  if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
}

function moveDrag(event) {
  if (!drag || drag.pointerId !== event.pointerId) return;
  const { button, x, y } = drag;
  if (!drag.ghost) {
    if (Math.hypot(event.clientX - x, event.clientY - y) < 6) return;
    const ghost = button.firstElementChild.cloneNode(true);
    ghost.classList.remove('weight-landed');
    ghost.classList.add('drag-weight');
    document.body.append(ghost);
    button.classList.add('drag-source');
    drag.ghost = ghost;
  }
  drag.ghost.style.left = event.clientX + 'px';
  drag.ghost.style.top = event.clientY + 'px';
}

function removePanWeight(pan, button, weight = button.firstElementChild) {
  const now = performance.now();
  if (!syncRound(now)) return;
  const index = Number(button.dataset.index);
  const value = index === -1 ? pan.base : pan.weights[index];
  if (!value || !advanceTraining('remove', pan.side)) return;

  const source = weight.getBoundingClientRect();
  const bottom = Math.max(source.bottom, pan.element.getBoundingClientRect().bottom);
  animateWeightFall(weight, source.left + source.width / 2, bottom + 56, 0.85);
  if (index === -1) pan.base = 0;
  else pan.weights.splice(index, 1);
  pan.total -= value;

  const restoreFocus = document.activeElement === button;
  if (checkBalance(now)) return;
  renderPans();
  status.textContent = 'Снята гиря весом ' + value + '.';
  if (restoreFocus) {
    const next = pan.weightsLabel.children[Math.max(0, index)] ?? pan.weightsLabel.lastElementChild ?? releaseButton;
    next.focus({ preventScroll: true });
  }
}

function releaseWeight() {
  const now = performance.now();
  const previous = incoming;
  if (!syncRound(now)) return;
  const fromTable = selectedSlot !== null;
  if (previous !== incoming && !fromTable) return;

  updateFlight(now);
  const pan = pans.find(({ side }) => side === flight.dataset.aim);
  if (!pan) {
    status.textContent = 'Дождись подсветки чаши.';
    return;
  }
  if (pan.element.dataset.latch === 'closed') {
    status.textContent = 'Чаша на защёлке. Дождись, пока она откроется.';
    return;
  }
  if (!advanceTraining('release', pan.side)) return;
  const value = fromTable ? table[selectedSlot] : incoming.value;
  const destination = pan.element.getBoundingClientRect();
  animateWeightFall(flightMarker.firstElementChild, destination.left + destination.width / 2, destination.top + 10, 0.5);
  playSound('place');
  pan.weights.push(value);
  placedWeightCount += 1;
  pan.total += value;
  const direction = pan.side === 'center' ? 0 : pan.side === 'left' ? -1 : 1;
  scaleMotion.velocity += direction * Math.min(value, 15) * 1.8;

  if (fromTable) {
    table[selectedSlot] = null;
    selectedSlot = null;
    renderTable();
    renderPendulumWeight();
  }

  if (checkBalance(now, pan)) return;
  if (!fromTable) spawnWeight(now);
  renderPans(pan);
  showMoveHint();
}

function chooseReservedWeight(index, now) {
  if (index !== null && reserveWait(now) > 0) {
    status.textContent = 'Подожди секунду перед выбором следующей гири.';
    return;
  }
  if (index !== null && !advanceTraining('retrieve')) return;
  selectedSlot = index;
  if (index !== null) {
    incoming.startedAt = now;
    reserveReadyAt = now + reserveCooldown;
  }
  renderTable();
  renderPendulumWeight(now);
  updateFlight(now);
  showMoveHint();
}

function useSlot(index) {
  const now = performance.now();
  const previous = incoming;
  if (!syncRound(now)) return;
  if (table[index] === null) {
    if (previous !== incoming || !advanceTraining('store')) return;
    table[index] = incoming.value;
    grownSlots[index] = false;
    selectedSlot = null;
    spawnWeight(now);
  } else {
    chooseReservedWeight(selectedSlot === index ? null : index, now);
    return;
  }
  renderTable();
  showMoveHint();
}

function growStoredWeight() {
  const now = performance.now();
  if (inTraining() || !syncRound(now) || selectedSlot === null || grownSlots[selectedSlot]) return;
  table[selectedSlot] += 1;
  grownSlots[selectedSlot] = true;
  renderTable();
  renderPendulumWeight(now);
  status.textContent = 'Вес гири увеличен до ' + table[selectedSlot] + '.';
}

function storeIncoming() {
  if (!running || pausedAt !== null) return;
  const index = table.indexOf(null);
  if (index === -1) {
    status.textContent = 'Запас заполнен. Выбери гирьку из запаса и перенеси её на чашу.';
    return;
  }
  useSlot(index);
}

function selectStoredWeight() {
  const now = performance.now();
  if (!syncRound(now)) return;
  const next = table.findIndex((value, index) => value !== null && index > (selectedSlot ?? -1));
  if (next === -1 && selectedSlot === null) {
    status.textContent = 'Запас пуст. Отправь в него гирьку из полёта.';
    return;
  }
  chooseReservedWeight(next === -1 ? null : next, now);
}

levelSelect.add(new Option('0. ' + trainingLevel.title, '-1'));
levels.forEach(({ title }, index) => {
  levelSelect.add(new Option(`${index + 1}. ${title}`, String(index)));
});
activatePlayer(normalizeNickname(readSaved(playerKey) ?? ''));
updateSoundButton();

soundButton.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  saveValue(soundKey, soundEnabled ? '1' : '0');
  updateSoundButton();
  if (soundEnabled) prepareSounds();
  else soundPlayers.forEach(({ audio }) => audio.pause());
});

profileButton.addEventListener('click', () => {
  nicknameInput.value = playerName;
  nicknameInput.setCustomValidity('');
  profileDialog.showModal();
  nicknameInput.focus();
  nicknameInput.select();
});
nicknameInput.addEventListener('input', () => nicknameInput.setCustomValidity(''));
profileForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = normalizeNickname(nicknameInput.value);
  if (!name) {
    nicknameInput.setCustomValidity('Введите ник.');
    nicknameInput.reportValidity();
    return;
  }
  saveValue(playerKey, name);
  activatePlayer(name);
  profileDialog.close();
});
guestButton.addEventListener('click', () => {
  saveValue(playerKey, '');
  activatePlayer('');
  profileDialog.close();
});
document.querySelector('#close-profile').addEventListener('click', () => profileDialog.close());
adminButton.addEventListener('click', () => {
  if (running) return;
  adminMode = !adminMode;
  adminButton.setAttribute('aria-pressed', String(adminMode));
  document.querySelector('#admin-status').hidden = !adminMode;
  chooseLevel(levelIndex);
});

levelSelect.addEventListener('change', () => chooseLevel(Number(levelSelect.value)));
nextLevelButton.addEventListener('click', () => {
  chooseLevel(levelIndex + 1, true);
  startButton.focus({ preventScroll: true });
});
startButton.addEventListener('click', () => {
  if (pausedAt !== null || (running && restartWait(performance.now()) > 0)) return;
  resetRound(true);
});
pauseButton.addEventListener('click', pauseRound);
document.querySelector('#resume').addEventListener('click', resumeRound);
pauseDialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  resumeRound();
});
storeButton.addEventListener('click', storeIncoming);
retrieveButton.addEventListener('click', selectStoredWeight);
growButton.addEventListener('click', growStoredWeight);
releaseButton.addEventListener('click', releaseWeight);
skipButton.addEventListener('click', () => {
  if (inTraining()) return;
  const now = performance.now();
  const previous = incoming;
  if (syncRound(now) && previous === incoming) loseWeight(now);
});
slots.forEach((slot, index) => {
  slot.addEventListener('mouseenter', () => {
    hoveredSlot = index;
    renderPreview();
  });
  slot.addEventListener('mouseleave', () => {
    hoveredSlot = null;
    renderPreview();
  });
  let wasSelected = false;
  slot.addEventListener('click', (event) => {
    // Перед dblclick браузер отправляет два click. Обрабатываем только первый.
    if (event.detail > 1) return;
    wasSelected = selectedSlot === index;
    useSlot(index);
  });
  slot.addEventListener('dblclick', () => {
    if (inTraining() || table[index] === null || !syncRound(performance.now())) return;
    // Если первый клик снял выбор, возвращаем его без сброса таймера.
    if (wasSelected && selectedSlot === null) {
      selectedSlot = index;
      renderTable();
      renderPendulumWeight();
      showMoveHint();
    }
    if (selectedSlot === index) growStoredWeight();
  });
});
window.addEventListener('blur', cancelDrag);
allPans.forEach((pan) => {
  const strip = pan.weightsLabel;
  let draggedButton = null;
  strip.addEventListener('pointerdown', (event) => {
    if (drag || !event.isPrimary || event.button !== 0 || !running || pausedAt !== null) return;
    draggedButton = null;
    const button = event.target.closest('.pan-weight-button');
    if (!button) return;
    button.setPointerCapture(event.pointerId);
    drag = { button, pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  });
  strip.addEventListener('pointermove', moveDrag);
  strip.addEventListener('pointerup', (event) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    moveDrag(event);
    const { button, ghost } = drag;
    if (ghost) {
      // После перетаскивания браузер может отправить ещё и click.
      draggedButton = button;
      const rect = pan.element.getBoundingClientRect();
      const outside = event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom;
      if (outside) removePanWeight(pan, button, ghost);
    }
    cancelDrag();
  });
  const abort = (event) => {
    if (drag?.pointerId === event.pointerId) cancelDrag();
  };
  strip.addEventListener('pointercancel', abort);
  strip.addEventListener('lostpointercapture', abort);
  strip.addEventListener('click', (event) => {
    const button = event.target.closest('.pan-weight-button');
    if (button && (event.detail === 0 || button !== draggedButton)) removePanWeight(pan, button);
  });
});

const shortcuts = {
  ' ': releaseWeight,
  '3': storeIncoming,
  '4': selectStoredWeight,
  '5': growStoredWeight,
};

document.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.isComposing || profileDialog.open ||
      event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;

  if (running && event.key === 'Escape') {
    event.preventDefault();
    if (!event.repeat) {
      if (pausedAt === null) pauseRound();
      else resumeRound();
    }
    return;
  }
  if (pausedAt !== null || event.target === levelSelect || !Object.hasOwn(shortcuts, event.key)) return;
  if (event.key === ' ' && (event.target === soundButton || event.target.closest?.('.pan-weight-button'))) return;

  if (!running && !(event.repeat && event.key === ' ')) return;
  event.preventDefault();
  if (!event.repeat) shortcuts[event.key]();
});
