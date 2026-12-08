'use strict';

// Задание «Слова», вариант 2. Никаких библиотек не требуется.
const input = document.getElementById('wordsInput');
const parseForm = document.getElementById('parseForm');
const sourceList = document.getElementById('sourceList');
const sourcePanel = document.getElementById('sourcePanel');
const workspace = document.getElementById('workspace');
const sourceCount = document.getElementById('sourceCount');
const workspaceCount = document.getElementById('workspaceCount');
const resultOutput = document.getElementById('resultOutput');
const arrayBody = document.getElementById('arrayBody');
const formMessage = document.getElementById('formMessage');
const collator = new Intl.Collator('ru', { sensitivity: 'base', numeric: false });

let words = [];
let associativeArray = {};
let clickedWords = [];
let lastClickedId = null;
let pointerSession = null;

function randomColor() {
  const hue = Math.floor(Math.random() * 360);
  return `hsl(${hue} 80% 76%)`;
}

function classify(value) {
  if (/^\d+$/u.test(value)) return 'n';
  const first = Array.from(value)[0] || '';
  if (/\p{Lu}/u.test(first)) return 'b';
  return 'a';
}

function buildWords(raw) {
  const tokens = raw.split(/\s*[-–—]\s*/u).map(value => value.trim()).filter(Boolean);
  const groupOrder = { a: 0, b: 1, n: 2 };
  const sorted = tokens.map((value, index) => ({ value, group: classify(value), index }));
  sorted.sort((left, right) => {
    const groupDifference = groupOrder[left.group] - groupOrder[right.group];
    if (groupDifference) return groupDifference;
    if (left.group === 'n') {
      const a = BigInt(left.value);
      const b = BigInt(right.value);
      if (a < b) return -1;
      if (a > b) return 1;
    } else {
      const byAlphabet = collator.compare(left.value, right.value);
      if (byAlphabet) return byAlphabet;
    }
    return left.index - right.index;
  });

  const counts = { a: 0, b: 0, n: 0 };
  return sorted.map((item, index) => ({
    id: `word-${index}`,
    key: `${item.group}${++counts[item.group]}`,
    value: item.value,
    originalColor: randomColor(),
    zone: 'source',
    x: 12,
    y: 12,
    width: 0,
    height: 0
  }));
}

function setMessage(value = '', type = '') {
  formMessage.textContent = value;
  formMessage.className = `form-message${type ? ` ${type}` : ''}`;
}

function parseWords() {
  const raw = input.value.trim();
  if (!raw || !raw.split(/\s*[-–—]\s*/u).some(token => token.trim())) {
    setMessage('Введите хотя бы одно слово или число.', 'error');
    input.focus();
    return;
  }
  words = buildWords(raw);
  associativeArray = Object.fromEntries(words.map(item => [item.key, item.value]));
  // Массив доступен в консоли для проверки задания преподавателем.
  window.wordAssociativeArray = associativeArray;
  clickedWords = [];
  lastClickedId = null;
  setMessage(`Готово! Создано элементов: ${words.length}.`, 'success');
  render();
}

function makeChip(item) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = `word-chip ${item.zone === 'work' ? 'work-chip' : 'source-chip'}`;
  element.dataset.id = item.id;
  element.dataset.zone = item.zone;
  element.setAttribute('aria-label', `${item.key}, ${item.value}. ${item.zone === 'work' ? 'Нажмите для добавления в результат, перетащите обратно в список или нажмите Delete' : 'Перетащите в поле размещения или нажмите для переноса'}`);
  element.title = item.zone === 'work'
    ? 'Нажмите, чтобы записать слово · перетащите назад для возврата'
    : 'Перетащите в поле 3 или нажмите';
  element.style.setProperty('--chip-color', item.originalColor);
  const key = document.createElement('span');
  key.className = 'chip-key';
  key.textContent = item.key;
  const value = document.createElement('span');
  value.className = 'chip-value';
  value.textContent = item.value;
  element.append(key, value);
  if (item.zone === 'work') {
    element.style.left = `${item.x}px`;
    element.style.top = `${item.y}px`;
    if (lastClickedId === item.id) element.classList.add('selected');
  }
  return element;
}

function render() {
  sourceList.replaceChildren();
  workspace.querySelectorAll('.word-chip').forEach(element => element.remove());
  const atSource = words.filter(item => item.zone === 'source');
  const atWork = words.filter(item => item.zone === 'work');
  if (!atSource.length) {
    const hint = document.createElement('div');
    hint.className = 'source-empty';
    hint.textContent = words.length ? 'Все элементы перенесены. Перетащите их сюда, чтобы вернуть.' : 'После разбора строки здесь появятся слова и числа';
    sourceList.append(hint);
  }
  atSource.forEach(item => sourceList.append(makeChip(item)));
  atWork.forEach(item => workspace.append(makeChip(item)));
  sourceCount.textContent = String(atSource.length);
  workspaceCount.textContent = String(atWork.length);
  workspace.classList.toggle('has-chips', atWork.length > 0);
  renderOutput();
  renderArray();
}

function renderOutput() {
  resultOutput.replaceChildren();
  if (!clickedWords.length) {
    const placeholder = document.createElement('span');
    placeholder.className = 'result-placeholder';
    placeholder.textContent = 'Нажимайте на элементы в блоке 3...';
    resultOutput.append(placeholder);
    return;
  }
  clickedWords.forEach((value, index) => {
    if (index > 0) resultOutput.append(document.createTextNode(' '));
    const span = document.createElement('span');
    span.className = 'result-word';
    span.textContent = value;
    resultOutput.append(span);
  });
}

function renderArray() {
  arrayBody.replaceChildren();
  if (!words.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 2;
    td.className = 'array-blank';
    td.textContent = 'Массив пока пуст';
    tr.append(td);
    arrayBody.append(tr);
    return;
  }
  Object.entries(associativeArray).forEach(([key, value]) => {
    const tr = document.createElement('tr');
    const keyCell = document.createElement('td');
    const valueCell = document.createElement('td');
    keyCell.textContent = key;
    valueCell.textContent = value;
    tr.append(keyCell, valueCell);
    arrayBody.append(tr);
  });
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(value, Math.max(min, max)));
}

function chipDimensions(item) {
  const chip = document.querySelector(`.word-chip[data-id="${item.id}"]`);
  const rect = chip?.getBoundingClientRect();
  return { width: rect?.width || item.width || 115, height: rect?.height || item.height || 38 };
}

function setPosition(item, x, y, width, height) {
  item.width = width;
  item.height = height;
  item.x = clamp(x, 4, workspace.clientWidth - width - 4);
  item.y = clamp(y, 4, workspace.clientHeight - height - 4);
}

function moveToWorkspace(item, clientX, clientY, offsetX = 14, offsetY = 18, size = null) {
  const rect = workspace.getBoundingClientRect();
  const { width, height } = size || chipDimensions(item);
  item.zone = 'work';
  setPosition(item, clientX - rect.left - offsetX, clientY - rect.top - offsetY, width, height);
  render();
}

function moveToSource(item) {
  item.zone = 'source';
  if (lastClickedId === item.id) lastClickedId = null;
  render();
}

function addToResult(item) {
  clickedWords.push(item.value);
  lastClickedId = item.id;
  renderOutput();
  document.querySelectorAll('.work-chip').forEach(element => {
    element.classList.toggle('selected', element.dataset.id === item.id);
  });
}

function placeByClick(item) {
  const count = words.filter(word => word.zone === 'work').length;
  const dimensions = chipDimensions(item);
  // Несколько стартовых точек, чтобы карточки не ложились друг на друга.
  const x = 17 + (count % 5) * 118;
  const y = 15 + Math.floor(count / 5) * 49;
  const rect = workspace.getBoundingClientRect();
  moveToWorkspace(item, rect.left + x + 14, rect.top + y + 16, 14, 16, dimensions);
}

function targetZone(clientX, clientY) {
  const element = document.elementFromPoint(clientX, clientY);
  if (element && workspace.contains(element)) return 'work';
  if (element && sourcePanel.contains(element)) return 'source';
  return null;
}

function showDropHighlight(zone) {
  workspace.classList.toggle('drop-active', zone === 'work');
  sourcePanel.classList.toggle('drop-active', zone === 'source');
}

function startDrag(event) {
  const element = event.target.closest('.word-chip');
  if (!element || event.button !== 0 || pointerSession) return;
  const item = words.find(word => word.id === element.dataset.id);
  if (!item) return;
  event.preventDefault();
  const bounds = element.getBoundingClientRect();
  pointerSession = {
    pointerId: event.pointerId,
    item, element, startX: event.clientX, startY: event.clientY,
    offsetX: event.clientX - bounds.left, offsetY: event.clientY - bounds.top,
    width: bounds.width, height: bounds.height, dragged: false, ghost: null
  };
  document.addEventListener('pointermove', onDragMove);
  document.addEventListener('pointerup', finishDrag);
  document.addEventListener('pointercancel', cancelDrag);
}

function onDragMove(event) {
  const session = pointerSession;
  if (!session || session.pointerId !== event.pointerId) return;
  const distance = Math.hypot(event.clientX - session.startX, event.clientY - session.startY);
  if (!session.dragged && distance < 6) return;
  if (!session.dragged) {
    session.dragged = true;
    session.ghost = session.element.cloneNode(true);
    session.ghost.classList.remove('selected');
    session.ghost.classList.add('drag-ghost');
    session.ghost.removeAttribute('id');
    session.ghost.style.width = `${session.width}px`;
    session.ghost.style.height = `${session.height}px`;
    document.body.append(session.ghost);
    session.element.classList.add('is-dragging');
  }
  session.ghost.style.left = `${event.clientX - session.offsetX}px`;
  session.ghost.style.top = `${event.clientY - session.offsetY}px`;
  showDropHighlight(targetZone(event.clientX, event.clientY));
}

function cleanupDrag() {
  if (pointerSession) {
    pointerSession.ghost?.remove();
    pointerSession.element.classList.remove('is-dragging');
  }
  pointerSession = null;
  showDropHighlight(null);
  document.removeEventListener('pointermove', onDragMove);
  document.removeEventListener('pointerup', finishDrag);
  document.removeEventListener('pointercancel', cancelDrag);
}

function finishDrag(event) {
  const session = pointerSession;
  if (!session || event.pointerId !== session.pointerId) return;
  const zone = targetZone(event.clientX, event.clientY);
  cleanupDrag();
  if (session.dragged) {
    if (zone === 'work') {
      moveToWorkspace(session.item, event.clientX, event.clientY, session.offsetX, session.offsetY, { width: session.width, height: session.height });
    } else if (zone === 'source') {
      moveToSource(session.item);
    }
  } else if (session.item.zone === 'work') {
    addToResult(session.item);
  } else {
    placeByClick(session.item);
  }
}

function cancelDrag(event) {
  if (!pointerSession || event.pointerId !== pointerSession.pointerId) return;
  cleanupDrag();
}

// Клавиатура: Enter/Пробел — действие, стрелки — перемещение, Delete — возврат.
function handleKeyboard(event) {
  const chip = event.target.closest('.word-chip');
  if (!chip) return;
  const item = words.find(word => word.id === chip.dataset.id);
  if (!item) return;
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    if (item.zone === 'source') placeByClick(item);
    else addToResult(item);
    return;
  }
  if (item.zone !== 'work') return;
  const steps = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] };
  if (steps[event.key]) {
    event.preventDefault();
    const { width, height } = chipDimensions(item);
    setPosition(item, item.x + steps[event.key][0], item.y + steps[event.key][1], width, height);
    chip.style.left = `${item.x}px`;
    chip.style.top = `${item.y}px`;
  } else if (event.key === 'Delete' || event.key === 'Backspace') {
    event.preventDefault();
    moveToSource(item);
  }
}

function fitWorkspaceItems() {
  words.filter(item => item.zone === 'work').forEach(item => {
    const chip = document.querySelector(`.work-chip[data-id="${item.id}"]`);
    if (!chip) return;
    const { width, height } = chipDimensions(item);
    setPosition(item, item.x, item.y, width, height);
    chip.style.left = `${item.x}px`;
    chip.style.top = `${item.y}px`;
  });
}

parseForm.addEventListener('submit', event => { event.preventDefault(); parseWords(); });
document.getElementById('resetButton').addEventListener('click', () => {
  words = [];
  associativeArray = {};
  window.wordAssociativeArray = associativeArray;
  clickedWords = [];
  lastClickedId = null;
  setMessage();
  render();
});
document.getElementById('clearResultButton').addEventListener('click', () => {
  clickedWords = [];
  lastClickedId = null;
  renderOutput();
  document.querySelectorAll('.work-chip').forEach(chip => chip.classList.remove('selected'));
});
document.addEventListener('pointerdown', startDrag);
document.addEventListener('keydown', handleKeyboard);
window.addEventListener('resize', fitWorkspaceItems);
window.wordAssociativeArray = associativeArray;
render();
