// 'use strict';

const QUESTIONS = [
  {
    text: 'А голос у него был не такой, как у почтальона Печкина, дохленький. У Гаврюши голосище был, как у электрички. Он _____ _____ на ноги поднимал.',
    answers: ['Пол деревни, за раз', 'Полдеревни, зараз', 'Пол-деревни, за раз'],
    correct: [1],
    note: 'Правильно! Раздельно существительное будет писаться в случае наличия дополнительного слова между существительным и частицей. Полдеревни пишется слитно. Зараз (ударение на второй слог) — обстоятельственное наречие, пишется слитно. Означает быстро, одним махом.'
  },
  {
    text: 'А эти слова как пишутся?',
    answers: ['Капуччино и эспрессо', 'Каппуччино и экспресо', 'Капучино и эспрессо'],
    correct: [2],
    note: 'Конечно! По орфографическим нормам русского языка единственно верным написанием будут «капучино» и «эспрессо».'
  },
  {
    text: 'Как нужно писать?',
    answers: ['Черезчур', 'Черес-чур', 'Чересчур'],
    correct: [2],
    note: 'Да! Это слово появилось от соединения предлога «через» и древнего слова «чур», которое означает «граница», «край». Но слово претерпело изменения, так что правильное написание учим наизусть — «чересчур».'
  },
  {
    text: 'Где допущена ошибка?',
    answers: ['Аккордеон', 'Белиберда', 'Эпелепсия'],
    correct: [2],
    note: 'Верно! Это слово пишется так: «эпИлепсия».'
  },
  {
    text: 'В каких предложениях слово «одевать» употреблено правильно с точки зрения литературной нормы?',
    answers: [
      'Мама одевает ребёнка перед прогулкой.',
      'Он одевает пальто и выходит на улицу.',
      'Стилист одевает клиента перед фотосессией.',
      'Она одевает шапку и бежит на работу.'
    ],
    correct: [0, 2],
    note: 'Правильно. Глагол «одевать» — переходный: он употребляется, когда кто-то одевает кого-то другого (ребёнка, клиента). Себя «одевают» только в значении «надевать» — а так говорить нельзя: надеваем одежду, одеваем человека.'
  }
];

const TIMING = {
  readCorrect: 280,
  readWrong: 150,
  step: 250,
  slide: 900
};

const ICON_OK = '<svg viewBox="0 0 24 24"><path d="M3 13l5 6L21 5" fill="none" stroke="#b8f24a" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_BAD = '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="#ff5d73" stroke-width="4.5" stroke-linecap="round"/></svg>';

const area = document.getElementById('area');
const finishBox = document.getElementById('finish');
const statEl = document.getElementById('stat');

let order = [];
let pos = 0;
let score = 0;
let busy = false;
let cols = [];
let openCol = null;

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const wait = ms => new Promise(r => setTimeout(r, ms));

function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
}
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

function start() {
  area.innerHTML = '';
  area.classList.remove('review');
  finishBox.hidden = true;
  order = shuffle(QUESTIONS.map((_, i) => i));
  pos = 0; score = 0; busy = false; cols = []; openCol = null;
  showQuestion();
}

function showQuestion() {
  const q = QUESTIONS[order[pos]];
  const col = el('div', 'col');
  const qb = el('div', 'qblock');
  qb.innerHTML = '<span><span class="qblock__num">' + (pos + 1) + '.</span>' + esc(q.text) + '</span><span class="marker"></span>';
  const answers = el('div', 'answers');

  const idx = shuffle(q.answers.map((_, i) => i));
  idx.forEach((ai, i) => {
    const b = el('button', 'ans', esc(q.answers[ai]) + '<span class="ans__note">' + esc(q.note) + '</span>');
    b.type = 'button';
    b.style.setProperty('--i', i);
    b.dataset.ai = ai;
    b.addEventListener('click', () => choose(b, q, col, answers));
    answers.appendChild(b);
  });

  col.append(qb, answers);
  area.appendChild(col);
  cols.push({ col, q });
}

async function choose(btn, q, col, answers) {
  if (busy) return;
  busy = true;
  answers.classList.add('locked');
  btn.classList.add('picked');

  const isRight = q.correct.includes(+btn.dataset.ai);
  const marker = col.querySelector('.marker');
  const all = [...answers.children];

  if (isRight) {
    score++;
    btn.classList.add('correct');
    await wait(TIMING.readCorrect);
    marker.innerHTML = ICON_OK; marker.classList.add('show');
    
    const others = all.filter(b => b !== btn);
    others.forEach((b, i) => b.style.setProperty('--i', i));
    btn.style.setProperty('--i', others.length + 1);
    all.forEach(b => b.classList.add('leave'));
    await wait((all.length + 1) * TIMING.step + TIMING.slide);
  } else {
    btn.classList.add('wrong');
    await wait(TIMING.readWrong);
    marker.innerHTML = ICON_BAD; marker.classList.add('show');
    all.forEach((b, i) => { b.style.setProperty('--i', i); b.classList.add('leave'); });
    await wait(all.length * TIMING.step + TIMING.slide);
  }

  answers.remove();
  pos++;
  if (pos < order.length) {
    busy = false;
    showQuestion();
  } else {
    finish();
  }
}

function finish() {
  statEl.textContent = 'Правильных ответов: ' + score + ' из ' + order.length;
  finishBox.hidden = false;
  area.classList.add('review');
  cols.forEach(c => c.col.querySelector('.qblock').addEventListener('click', () => toggle(c)));
  busy = false;
}

function toggle(c) {
  const wasOpen = openCol === c;
  if (openCol) {
    openCol.col.classList.remove('open');
    const r = openCol.col.querySelector('.reveal');
    if (r) r.remove();
    openCol = null;
  }
  if (wasOpen) return;
  const box = el('div', 'answers reveal');
  c.q.correct.forEach(i => {
    box.appendChild(el('div', 'ans', esc(c.q.answers[i]) + '<span class="ans__note">' + esc(c.q.note) + '</span>'));
  });
  c.col.appendChild(box);
  c.col.classList.add('open');
  openCol = c;
}

document.getElementById('restart').addEventListener('click', start);
start();
function show_array() {
  for (i = 0; i < 5; i++) {
    console.log(i + " " + QUESTIONS[i].text);
  }
}