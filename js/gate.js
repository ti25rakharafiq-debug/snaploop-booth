/**
 * SnapLoop Booth - gerbang anti-bot ringan di sisi klien (Layer 1).
 *
 * CATATAN JUJUR: ini gate client-side tanpa backend. Hanya menyaring bot/spam
 * sederhana, bisa dilewati lewat DevTools atau skrip khusus, dan TIDAK
 * menggantikan Turnstile/reCAPTCHA yang diverifikasi di server.
 */
import { t, applyDomTranslations } from './i18n.js';
import { on, emit } from './events.js';

const PASS_KEY = 'pb_gate_passed_until';
const PASS_TTL_MS = 24 * 60 * 60 * 1000;
const MIN_HUMAN_MS = 250;
const HOLD_MS = 750;
const MAX_WRONG = 3;
const COOLDOWN_MS = 4000;
const TOTAL_STEPS = 3;

const SVG_NS = 'http://www.w3.org/2000/svg';
const SHAPES = {
  circle: 'M24 7a17 17 0 1 1 0 34a17 17 0 1 1 0-34Z',
  square: 'M9 9h30v30H9Z',
  triangle: 'M24 7 42 39H6Z',
  star: 'm24 5 5.6 11.9 13 1.6-9.6 9 2.5 12.9L24 34l-11.5 6.4L15 27.5l-9.6-9 13-1.6Z',
  heart: 'M24 41S6 30.5 6 18.5C6 12.7 10.4 9 15.5 9c3.6 0 6.7 2 8.5 5 1.8-3 4.9-5 8.5-5C37.6 9 42 12.7 42 18.5 42 30.5 24 41 24 41Z',
  diamond: 'M24 4 42 24 24 44 6 24Z'
};
const COLORS = { red: '#e5484d', blue: '#2f7de1', green: '#2e9e5b', orange: '#f08c00' };
const ARROW = 'M24 5 40 23H30v20H18V23H8Z';
const ARROWS = { up: 0, right: 90, down: 180, left: 270 };

let memoryUntil = 0;
let onPassCallback = null;
let challenge = null;
let step = 1;
let readyAt = 0;
let wrongStreak = 0;
let lockUntil = 0; // sengaja tidak direset saat modal ditutup
let done = false;
let passTimer = 0;
let cooldownTimer = 0;
let holdTimer = 0;
let lastFocus = null;
let lastFeedback = null;
let boundModal = null;

// Teruskan perubahan bahasa dari i18n (Layer 0) ke bus events.
if (typeof document !== 'undefined') {
  document.addEventListener('pb:i18n-lang', (e) => emit('lang:changed', e.detail));
}
on('lang:changed', () => {
  if (!isOpen() || !challenge) return;
  paint();
  if (lastFeedback) setFeedback(...lastFeedback);
});

const $ = (id) => document.getElementById(id);
const rand = (n) => Math.floor(Math.random() * n);

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function isGatePassed() {
  const now = Date.now();
  try {
    const until = Number(localStorage.getItem(PASS_KEY));
    if (until > now && until <= now + PASS_TTL_MS) return true;
  } catch (_) { /* mode privat */ }
  return memoryUntil > now;
}

function markPassed() {
  memoryUntil = Date.now() + PASS_TTL_MS;
  try {
    localStorage.setItem(PASS_KEY, String(memoryUntil));
  } catch (_) { /* cukup di memori */ }
}

export function resetGate() {
  memoryUntil = 0;
  try {
    localStorage.removeItem(PASS_KEY);
  } catch (_) { /* abaikan */ }
}

/* ---------- pembuat soal ---------- */

function makeShapeChallenge() {
  const [s1, s2, s3] = shuffle(Object.keys(SHAPES));
  const [c1, c2, c3] = shuffle(Object.keys(COLORS));
  const answer = { shape: s1, color: c1 };
  const options = shuffle([
    answer,
    { shape: s1, color: c2 }, // bentuk sama, warna beda
    { shape: s2, color: c1 }, // warna sama, bentuk beda
    { shape: s3, color: c3 }
  ]);
  return { type: 'shape', answer, options };
}

function makeOddChallenge() {
  const [main, odd] = shuffle(Object.keys(ARROWS));
  return { type: 'odd', answer: odd, options: shuffle([main, main, main, odd]) };
}

function makeNumberChallenge() {
  let type;
  let text;
  let answer;
  if (rand(2)) {
    const a = 3 + rand(6);
    const b = 2 + rand(5);
    const c = 1 + rand(4);
    type = 'calc';
    text = `${a} + ${b} - ${c}`;
    answer = a + b - c;
  } else {
    const start = 1 + rand(6);
    const gap = 2 + rand(4);
    type = 'sequence';
    text = [0, 1, 2].map((i) => start + i * gap).join(', ');
    answer = start + 3 * gap;
  }
  const pool = new Set([answer]);
  while (pool.size < 4) pool.add(Math.max(0, answer + rand(9) - 4));
  return { type, text, answer, options: shuffle([...pool]) };
}

function makeHumanChallenge() {
  if (rand(2)) return { type: 'hold' };
  const options = shuffle([1, 2, 3]);
  if (options.join('') === '123') options.reverse();
  return { type: 'order', options, next: 1 };
}

function makeChallenge() {
  if (step === 1) return makeShapeChallenge();
  if (step === 2) return rand(2) ? makeOddChallenge() : makeNumberChallenge();
  return makeHumanChallenge();
}

/* ---------- tampilan ---------- */

function makeSvg(pathData, color, size, rotate) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  const attrs = { viewBox: '0 0 48 48', width: size, height: size, 'aria-hidden': 'true', focusable: 'false' };
  Object.entries(attrs).forEach(([k, v]) => svg.setAttribute(k, String(v)));
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', pathData);
  path.setAttribute('fill', color);
  if (rotate) path.setAttribute('transform', `rotate(${rotate} 24 24)`);
  svg.appendChild(path);
  return svg;
}

const shapeLabel = ({ shape, color }) =>
  t('gate.shapeColor', { shape: t('shape.' + shape), color: t('color.' + color) });

function makeButton(options) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'gate-option';
  btn.style.minWidth = '64px';
  btn.style.minHeight = '64px';
  options.appendChild(btn);
  return btn;
}

function setFeedback(key, state, params) {
  lastFeedback = key ? [key, state, params] : null;
  const el = $('gate-feedback');
  if (!el) return;
  el.textContent = key ? t(key, params) : '';
  el.dataset.state = state || '';
  el.classList.toggle('is-success', state === 'ok');
  el.classList.toggle('is-error', state === 'error' || state === 'warn');
}

function cancelHold() {
  clearTimeout(holdTimer);
  holdTimer = 0;
}

function bindHold(btn) {
  const start = () => {
    if (isBlocked() || holdTimer || tooFast()) return;
    btn.textContent = t('gate.holding');
    btn.classList.add('is-holding');
    holdTimer = setTimeout(() => {
      holdTimer = 0;
      succeed();
    }, HOLD_MS);
  };
  const stop = () => {
    if (!holdTimer) return;
    cancelHold();
    btn.textContent = t('gate.holdButton');
    btn.classList.remove('is-holding');
    setFeedback('gate.hold', 'warn');
  };
  btn.style.touchAction = 'none';
  btn.style.userSelect = 'none';
  btn.addEventListener('pointerdown', (e) => { if (!e.button) start(); });
  ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((type) => btn.addEventListener(type, stop));
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  btn.addEventListener('keydown', (e) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (!e.repeat) start();
  });
  btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') stop(); });
}

function paint() {
  const question = $('gate-question');
  const options = $('gate-options');
  const progress = $('gate-progress');
  if (!question || !options || !challenge) return;
  cancelHold();

  if (progress) progress.textContent = t('gate.progress', { n: step, total: TOTAL_STEPS });
  question.textContent = '';
  options.textContent = '';
  const { type } = challenge;
  options.classList.toggle('is-grid', type === 'shape' || type === 'odd');

  if (type === 'shape') {
    const text = document.createElement('span');
    text.textContent = t('gate.pickMatch');
    const target = document.createElement('div');
    target.className = 'gate-target';
    target.style.display = 'flex';
    target.style.justifyContent = 'center';
    target.setAttribute('role', 'img');
    target.setAttribute('aria-label', shapeLabel(challenge.answer));
    target.appendChild(makeSvg(SHAPES[challenge.answer.shape], COLORS[challenge.answer.color], 56));
    question.append(text, target);
    challenge.options.forEach((value) => {
      const btn = makeButton(options);
      btn.appendChild(makeSvg(SHAPES[value.shape], COLORS[value.color], 36));
      btn.setAttribute('aria-label', shapeLabel(value));
      btn.addEventListener('click', () => answerWith(value === challenge?.answer));
    });
  } else if (type === 'odd') {
    question.textContent = t('gate.pickOdd');
    challenge.options.forEach((dir) => {
      const btn = makeButton(options);
      btn.appendChild(makeSvg(ARROW, 'currentColor', 36, ARROWS[dir]));
      btn.setAttribute('aria-label', t('arrow.' + dir));
      btn.addEventListener('click', () => answerWith(dir === challenge?.answer));
    });
  } else if (type === 'calc' || type === 'sequence') {
    question.textContent = t('gate.' + type, { expr: challenge.text, list: challenge.text });
    challenge.options.forEach((value) => {
      const btn = makeButton(options);
      btn.textContent = String(value);
      btn.addEventListener('click', () => answerWith(value === challenge?.answer));
    });
  } else if (type === 'order') {
    question.textContent = t('gate.order');
    challenge.options.forEach((value) => {
      const btn = makeButton(options);
      btn.textContent = String(value);
      btn.disabled = value < challenge.next;
      btn.addEventListener('click', () => tapOrder(value, btn));
    });
  } else {
    question.textContent = t('gate.hold');
    const btn = makeButton(options);
    btn.textContent = t('gate.holdButton');
    bindHold(btn);
  }
  if (Date.now() < lockUntil) setDisabled(true);
}

function setDisabled(value) {
  $('gate-options')?.querySelectorAll('button').forEach((btn) => { btn.disabled = value; });
}

function focusFirst() {
  $('gate-options')?.querySelector('button:not([disabled])')?.focus();
}

function nextChallenge() {
  challenge = makeChallenge();
  paint();
  readyAt = Date.now();
}

/* ---------- logika jawaban ---------- */

const isBlocked = () => done || !challenge || Date.now() < lockUntil;

function tooFast() {
  if (Date.now() - readyAt >= MIN_HUMAN_MS) return false;
  nextChallenge();
  setFeedback('gate.tooFast', 'warn');
  focusFirst();
  return true;
}

function runCooldown() {
  clearTimeout(cooldownTimer);
  const left = lockUntil - Date.now();
  if (left > 0) {
    setDisabled(true);
    setFeedback('gate.wait', 'error', { sec: Math.ceil(left / 1000) });
    cooldownTimer = setTimeout(runCooldown, Math.min(250, left));
    return;
  }
  lockUntil = 0;
  wrongStreak = 0;
  setFeedback('', '');
  nextChallenge();
  focusFirst();
}

function fail() {
  wrongStreak += 1;
  nextChallenge();
  if (wrongStreak >= MAX_WRONG) {
    lockUntil = Date.now() + COOLDOWN_MS;
    runCooldown();
    return;
  }
  setFeedback('gate.wrong', 'error');
  focusFirst();
}

function succeed() {
  wrongStreak = 0;
  if (step < TOTAL_STEPS) {
    step += 1;
    setFeedback('gate.good', 'ok');
    nextChallenge();
    focusFirst();
    return;
  }
  done = true;
  setDisabled(true);
  markPassed();
  setFeedback('gate.passed', 'ok');
  passTimer = setTimeout(() => {
    const callback = onPassCallback;
    closeGateModal();
    emit('gate:passed');
    if (callback) callback();
  }, 450);
}

function answerWith(correct) {
  if (isBlocked() || tooFast()) return;
  if (correct) succeed();
  else fail();
}

function tapOrder(value, btn) {
  if (isBlocked()) return;
  if (challenge.next === 1 && tooFast()) return;
  if (value !== challenge.next) {
    fail();
    return;
  }
  challenge.next += 1;
  btn.disabled = true;
  if (challenge.next > 3) succeed();
  else focusFirst();
}

/* ---------- modal ---------- */

function isOpen() {
  if (typeof document === 'undefined') return false;
  const modal = $('modal-gate');
  return !!modal && !modal.hidden && modal.classList.contains('is-open');
}

function onKeydown(e) {
  if (e.key !== 'Escape') return;
  e.preventDefault();
  closeGateModal();
}

function bindModal(modal) {
  if (boundModal === modal) return;
  boundModal = modal;
  $('gate-close-btn')?.addEventListener('click', () => closeGateModal());
}

export function openGateModal(onPass) {
  const callback = typeof onPass === 'function' ? onPass : null;
  if (isGatePassed()) {
    if (callback) callback();
    return;
  }
  const modal = $('modal-gate');
  if (!modal) {
    console.warn('[gate] #modal-gate tidak ditemukan');
    return;
  }
  clearTimeout(passTimer);
  clearTimeout(cooldownTimer);
  if (!isOpen()) lastFocus = document.activeElement;
  onPassCallback = callback;
  step = 1;
  done = false;
  bindModal(modal);

  modal.hidden = false;
  modal.classList.remove('hidden');
  modal.classList.add('active', 'is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.addEventListener('keydown', onKeydown);

  applyDomTranslations(modal);
  setFeedback('', '');
  nextChallenge();
  if (Date.now() < lockUntil) runCooldown();
  else {
    wrongStreak = lockUntil ? 0 : wrongStreak;
    lockUntil = 0;
    focusFirst();
  }
}

export function closeGateModal() {
  const wasOpen = isOpen();
  clearTimeout(passTimer);
  clearTimeout(cooldownTimer);
  cancelHold();
  onPassCallback = null;
  challenge = null;
  lastFeedback = null;
  const modal = $('modal-gate');
  if (!modal) return;
  document.removeEventListener('keydown', onKeydown);
  modal.classList.remove('active', 'is-open');
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden', 'true');
  modal.hidden = true;
  if (!wasOpen) return;
  if (lastFocus?.isConnected) lastFocus.focus();
  lastFocus = null;
  emit('gate:closed');
}
