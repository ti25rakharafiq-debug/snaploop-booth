/**
 * SnapLoop Booth - gerbang anti-bot ringan di sisi klien (Layer 1).
 * Hanya penyaring spam sederhana, bukan pengaman keamanan.
 */
import { t, applyDomTranslations } from './i18n.js';
import { on, emit } from './events.js';

const SESSION_KEY = 'pb_gate_passed';
const MIN_CLICK_MS = 400;
const TOTAL_STEPS = 2;

const SHAPES = {
  circle: '<circle cx="24" cy="24" r="17"/>',
  square: '<rect x="8" y="8" width="32" height="32" rx="5"/>',
  triangle: '<path d="M24 7 42 39H6Z"/>',
  star: '<path d="m24 5 5.6 11.9 13 1.6-9.6 9 2.5 12.9L24 34l-11.5 6.4L15 27.5l-9.6-9 13-1.6Z"/>',
  heart: '<path d="M24 41S6 30.5 6 18.5C6 12.7 10.4 9 15.5 9c3.6 0 6.7 2 8.5 5 1.8-3 4.9-5 8.5-5C37.6 9 42 12.7 42 18.5 42 30.5 24 41 24 41Z"/>',
  diamond: '<path d="M24 4 42 24 24 44 6 24Z"/>'
};

let memoryPassed = false;
let onPassCallback = null;
let challenge = null;
let step = 1;
let readyAt = 0;
let locked = false;
let timer = 0;
let boundModal = null;

// Teruskan perubahan bahasa dari i18n (Layer 0) ke bus events.
if (typeof document !== 'undefined') {
  document.addEventListener('pb:i18n-lang', (e) => emit('lang:changed', e.detail));
}
on('lang:changed', () => {
  if (isOpen() && challenge && !locked) paint();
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

function icon(name, size) {
  return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" fill="currentColor" aria-hidden="true" focusable="false">${SHAPES[name]}</svg>`;
}

export function isGatePassed() {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1' || memoryPassed;
  } catch (_) {
    return memoryPassed;
  }
}

function markPassed() {
  memoryPassed = true;
  try {
    sessionStorage.setItem(SESSION_KEY, '1');
  } catch (_) { /* cukup di memori */ }
}

export function resetGate() {
  memoryPassed = false;
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch (_) { /* abaikan */ }
}

function makeChallenge() {
  if (step === 1) {
    const options = shuffle(Object.keys(SHAPES)).slice(0, 4);
    return { type: 'shape', answer: options[rand(options.length)], options };
  }
  const a = 1 + rand(5);
  const b = 1 + rand(4);
  const answer = a + b;
  const pool = new Set([answer]);
  while (pool.size < 4) pool.add(2 + rand(8));
  return { type: 'math', a, b, answer, options: shuffle([...pool]) };
}

function isOpen() {
  if (typeof document === 'undefined') return false;
  const modal = $('modal-gate');
  return !!modal && !modal.hidden;
}

function setFeedback(key, state) {
  const el = $('gate-feedback');
  if (!el) return;
  el.textContent = key ? t(key) : '';
  el.dataset.state = state || '';
}

function paint() {
  const question = $('gate-question');
  const options = $('gate-options');
  const progress = $('gate-progress');
  if (!question || !options) return;

  if (progress) progress.textContent = t('gate.progress', { n: step, total: TOTAL_STEPS });

  if (challenge.type === 'shape') {
    question.innerHTML = `<span>${t('gate.pickShape')}</span> <span class="gate-target" role="img" aria-label="${t('shape.' + challenge.answer)}">${icon(challenge.answer, 56)}</span>`;
  } else {
    question.textContent = t('gate.math', { a: challenge.a, b: challenge.b });
  }

  options.textContent = '';
  challenge.options.forEach((value) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gate-option';
    btn.style.minWidth = '64px';
    btn.style.minHeight = '64px';
    if (challenge.type === 'shape') {
      btn.innerHTML = icon(value, 36);
      btn.setAttribute('aria-label', t('shape.' + value));
    } else {
      btn.textContent = String(value);
    }
    btn.addEventListener('click', () => answerWith(value));
    options.appendChild(btn);
  });
}

function nextChallenge() {
  challenge = makeChallenge();
  paint();
  readyAt = Date.now();
}

function answerWith(value) {
  if (locked) return;
  const now = Date.now();
  if (now - readyAt < MIN_CLICK_MS) {
    readyAt = now;
    setFeedback('gate.tooFast', 'warn');
    return;
  }
  if (value !== challenge.answer) {
    setFeedback('gate.wrong', 'error');
    nextChallenge();
    return;
  }
  if (step < TOTAL_STEPS) {
    step += 1;
    setFeedback('gate.good', 'ok');
    nextChallenge();
    return;
  }
  locked = true;
  markPassed();
  setFeedback('gate.passed', 'ok');
  timer = setTimeout(() => {
    const callback = onPassCallback;
    closeGateModal();
    if (callback) callback();
  }, 450);
}

function onKeydown(e) {
  if (e.key === 'Escape') closeGateModal();
}

function bindModal(modal) {
  if (boundModal === modal) return;
  boundModal = modal;
  const closeBtn = $('gate-close-btn');
  if (closeBtn) closeBtn.addEventListener('click', () => closeGateModal());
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
  clearTimeout(timer);
  onPassCallback = callback;
  step = 1;
  locked = false;
  bindModal(modal);

  modal.hidden = false;
  modal.classList.remove('hidden');
  modal.classList.add('active', 'is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.addEventListener('keydown', onKeydown);

  applyDomTranslations(modal);
  setFeedback('', '');
  nextChallenge();
  const first = modal.querySelector('.gate-option');
  if (first) first.focus();
}

export function closeGateModal() {
  clearTimeout(timer);
  onPassCallback = null;
  challenge = null;
  locked = false;
  const modal = $('modal-gate');
  if (!modal) return;
  document.removeEventListener('keydown', onKeydown);
  modal.classList.remove('active', 'is-open');
  modal.setAttribute('aria-hidden', 'true');
  modal.hidden = true;
}
