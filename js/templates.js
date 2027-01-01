// SnapLoop Booth v1.4 - panel Preset & Template + Generator Mix & Match (offline).
import { PACK_A_CATEGORIES, PRESETS_PACK_A } from './presets-pack-a.js';
import { PACK_B_CATEGORIES, PRESETS_PACK_B } from './presets-pack-b.js';
import {
  FORMATION_IDS, FORMATION_META, DENSITY_LEVELS, buildTemplateStatePatch,
  stripPresetOverlays, renderTemplateMiniPreview, getMiniPreviewCacheKey
} from './template-engine.js';
import { getAllFrames, getFrameById } from './frames.js';
import { STICKER_CATEGORIES, getStickersByCategory } from './stickers.js';
import { FILTER_PRESETS, getFilterShortLabel } from './filters.js';
import { getState, setState } from './state.js';
import { refreshEditorCanvas } from './editor.js';
import { getLang, t } from './i18n.js';
import { emit, on } from './events.js';
import { LIMITS } from './config.js';

const BATCH = 24;
const LRU_MAX = 120;
const PER_FRAME = 2;
const KEY_FAVS = 'snaploop_tpl_favs';
const KEY_RECENT = 'snaploop_tpl_recent';
const KEY_COMBOS = 'snaploop_tpl_saved_combos';
const KEY_SIZE = 'snaploop_tpl_size';
const KEY_PLACEMENT = 'snaploop_tpl_placement';
// Fallback lokal: sengaja tidak di-import dari template-engine.js.
const SIZE_IDS = ['small', 'medium', 'large'];
const PLACEMENT_IDS = ['border', 'mixed', 'center'];

const CURATED = Object.freeze([...PRESETS_PACK_A, ...PRESETS_PACK_B]);
const curatedById = new Map(CURATED.map((p) => [p.id, p]));

export const TEMPLATE_CATEGORIES = Object.freeze([...PACK_A_CATEGORIES, ...PACK_B_CATEGORIES]);
export const TEMPLATE_COUNT = PRESETS_PACK_A.length + PRESETS_PACK_B.length;

/* ---------- penyimpanan (aman mode privat) ---------- */
const mem = new Map();
function readList(key) {
  if (!mem.has(key)) {
    let value = [];
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(parsed)) value = parsed;
    } catch (_) { /* mode privat / data rusak */ }
    mem.set(key, value);
  }
  return mem.get(key);
}
function writeList(key, value) {
  mem.set(key, value);
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* cukup di memori */ }
}
function readPref(key, allowed, fallback) {
  if (!mem.has(key)) {
    let value = null;
    try { value = localStorage.getItem(key); } catch (_) { /* mode privat */ }
    mem.set(key, value);
  }
  const value = mem.get(key);
  return allowed.includes(value) ? value : fallback;
}
function writePref(key, value) {
  mem.set(key, value);
  try { localStorage.setItem(key, value); } catch (_) { /* cukup di memori */ }
}

/* ---------- data preset ---------- */
const sessionCombos = new Map();

export function getAllTemplates() {
  return CURATED.slice();
}

export function getTemplateById(id) {
  if (!id) return null;
  return curatedById.get(id)
    || sessionCombos.get(id)
    || readList(KEY_COMBOS).find((p) => p && p.id === id)
    || readList(KEY_RECENT).find((p) => p && p.id === id)
    || null;
}

const categoryOf = (p) => p.category || p.categoryId || p.cat || '';

export function getTemplatesByCategory(categoryId = 'all') {
  if (categoryId === 'all') return getAllTemplates();
  if (categoryId === 'fav') return readList(KEY_FAVS).map(getTemplateById).filter(Boolean);
  if (categoryId === 'recent') {
    return readList(KEY_RECENT).map((e) => getTemplateById(typeof e === 'string' ? e : e && e.id)).filter(Boolean);
  }
  return CURATED.filter((p) => categoryOf(p) === categoryId);
}

const haystacks = new WeakMap();
function haystack(p) {
  let text = haystacks.get(p);
  if (text === undefined) {
    text = [p.name, p.nameEn, p.tags, p.vibe, p.frameId, p.formation]
      .flat().filter(Boolean).join(' ').toLowerCase();
    haystacks.set(p, text);
  }
  return text;
}

export function searchTemplates(query, opts = {}) {
  const terms = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
  const base = getTemplatesByCategory(opts.category || 'all');
  const found = terms.length ? base.filter((p) => terms.every((w) => haystack(p).includes(w))) : base;
  return opts.limit > 0 ? found.slice(0, opts.limit) : found;
}

/* ---------- generator kombinasi ---------- */
const VIBES = [
  { id: 'cute', frames: ['solid-pink', 'grad-cotton', 'pattern-polkadot', 'pattern-gingham'],
    stickers: ['chibi', 'dollhouse', 'bears', 'snacks', 'fx'], filters: ['peach-milk', 'strawberry-pop', 'cotton-candy'] },
  { id: 'cool', frames: ['solid-blue', 'grad-aurora', 'grad-ocean', 'pattern-cloud'],
    stickers: ['deepsea', 'frost', 'animals', 'fx'], filters: ['cool-icy', 'nordic-blue', 'mint-breeze'] },
  { id: 'cyber', frames: ['solid-black', 'grad-neon', 'pattern-starry', 'pattern-film'],
    stickers: ['y2k', 'heroes', 'bubbles', 'fx'], filters: ['y2k-chrome', 'cyber-pink', 'noir-moody', 'cinematic-teal'] },
  { id: 'vintage', frames: ['solid-cream', 'pattern-retro', 'pattern-news', 'event-polaroid', 'event-gridpaper', 'event-gallery'],
    stickers: ['bears', 'cats', 'snacks', 'bubbles', 'y2k', 'acc'], filters: ['kodak-warm', 'vintage-90s', 'polaroid-cream', 'amber-cafe'] },
  { id: 'party', frames: ['event-birthday', 'pattern-confetti', 'pattern-checker', 'grad-sunset', 'solid-coral', 'grad-rosegold'],
    stickers: ['hats', 'bubbles', 'dollhouse', 'heroes', 'chibi', 'fx'], filters: ['warm-golden', 'sunset-honey', 'fresh-air'] },
  { id: 'soft', frames: ['solid-white', 'solid-matcha', 'solid-lavender', 'solid-butter'],
    stickers: ['animals', 'cats', 'snacks', 'acc', 'fx'], filters: ['clean-bright', 'fresh-air', 'lavender-mist', 'matcha-film'] }
];
const ACCENTS = ['fx', 'bubbles', 'acc', 'y2k'];

function toSeed(value) {
  let n = Number(value);
  if (!Number.isFinite(n)) {
    n = 2166136261;
    for (const c of String(value)) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  }
  return (((Math.trunc(n) % 4294967296) + 4294967296) % 4294967296) >>> 0;
}

function mulberry32(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), a | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
function sample(rng, list, count) {
  const pool = list.slice();
  const out = [];
  while (pool.length && out.length < count) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
}

const frameList = () => getAllFrames().filter((f) => f && f.id && f.id !== 'none' && f.id !== 'custom');
const auto = (v) => v === undefined || v === null || v === '' || v === 'auto';

export function generateSmartCombo(opts = {}) {
  const {
    frameId = 'auto', stickerCategory = 'auto', accentCategory = 'fx', formation = 'auto',
    density = 'balanced', filterId = 'auto', seed = Date.now(), includeText = false,
    stickerSize, placement
  } = opts;
  const s = toSeed(seed);
  const rng = mulberry32(s);

  let frame = frameId;
  if (auto(frame)) {
    const fits = auto(stickerCategory) ? [] : VIBES.filter((v) => v.stickers.includes(stickerCategory)).flatMap((v) => v.frames);
    const all = frameList().map((f) => f.id);
    const pool = all.filter((id) => fits.includes(id));
    frame = pick(rng, pool.length ? pool : all) || 'solid-white';
  }
  const vibe = VIBES.find((v) => v.frames.includes(frame)) || VIBES[VIBES.length - 1];
  const category = auto(stickerCategory) ? pick(rng, vibe.stickers) : stickerCategory;
  let accent = accentCategory;
  if (accent === 'auto') accent = pick(rng, ACCENTS.filter((a) => a !== category));
  if (!ACCENTS.includes(accent)) accent = 'fx';

  const primaryStickers = sample(rng, getStickersByCategory(category).map((x) => x.id), 3 + Math.floor(rng() * 3));
  const accentPool = getStickersByCategory(accent).map((x) => x.id).filter((id) => !primaryStickers.includes(id));
  const accentStickers = sample(rng, accentPool, 2 + Math.floor(rng() * 3));

  const form = auto(formation) ? pick(rng, FORMATION_IDS) : formation;
  let filter = auto(filterId) ? pick(rng, vibe.filters) : filterId;
  if (!FILTER_PRESETS.some((f) => f.id === filter)) filter = 'normal';

  const code = s.toString(36);
  const preset = {
    id: `gen-${code}`,
    name: `Kombo ${code.toUpperCase()}`,
    nameEn: `Combo ${code.toUpperCase()}`,
    category: 'generator',
    categoryId: 'generator',
    tags: ['generator', vibe.id, category, accent],
    vibe: vibe.id,
    frameId: frame,
    filterId: filter,
    formation: form,
    density,
    stickerCategory: category,
    accentCategory: accent,
    primaryStickers,
    accentStickers,
    includeText: Boolean(includeText),
    seed: s,
    pro: false,
    generated: true
  };
  // Hanya disimpan bila diminta; tanpa ini kombo mengikuti pilihan di panel.
  if (SIZE_IDS.includes(stickerSize)) preset.stickerSize = stickerSize;
  if (PLACEMENT_IDS.includes(placement)) preset.placement = placement;
  sessionCombos.set(preset.id, preset);
  if (sessionCombos.size > 200) sessionCombos.delete(sessionCombos.keys().next().value);
  return preset;
}

/* ---------- terapkan / bersihkan / favorit ---------- */
function pushRecent(preset) {
  const entry = curatedById.has(preset.id) ? preset.id : preset;
  const rest = readList(KEY_RECENT).filter((e) => (typeof e === 'string' ? e : e && e.id) !== preset.id);
  writeList(KEY_RECENT, [entry, ...rest].slice(0, 20));
}

function redrawEditor() {
  try { refreshEditorCanvas?.(); } catch (err) { console.warn('[tpl] refresh', err); }
}

export function applyTemplate(presetOrId, opts = {}) {
  const preset = typeof presetOrId === 'string' ? getTemplateById(presetOrId) : presetOrId;
  if (!preset || !preset.id) return { ok: false, error: 'not-found' };
  const currentState = getState();
  let patch;
  try {
    patch = buildTemplateStatePatch(preset, currentState, {
      layoutId: opts.layoutId || currentState.layoutId,
      aspectRatio: opts.aspectRatio || currentState.aspectRatio,
      density: opts.density,
      stickerSize: opts.stickerSize,
      placement: opts.placement,
      variant: opts.variant || 0,
      applyFilter: Boolean(opts.applyFilter),
      includeText: opts.includeText !== false,
      maxStickers: LIMITS.maxTemplateStickers || 40
    });
  } catch (err) {
    console.warn('[tpl] apply', err);
  }
  if (!patch) return { ok: false, error: 'patch-failed' };
  setState(patch); // satu panggilan = satu langkah Undo
  pushRecent(preset);
  const filterId = patch.filterId || null;
  emit('template:applied', { presetId: preset.id, frameId: patch.frameId, filterId });
  redrawEditor();
  return { ok: true, preset, frameId: patch.frameId, filterId };
}

export function clearTemplateOverlays() {
  const before = getState().overlays || [];
  const overlays = stripPresetOverlays(before);
  setState({ overlays });
  redrawEditor();
  return { ok: true, removed: before.length - overlays.length };
}

export function getFavoriteTemplateIds() {
  return readList(KEY_FAVS).slice();
}

export function toggleFavoriteTemplate(id) {
  if (!id) return false;
  let favs = readList(KEY_FAVS).slice();
  let combos = readList(KEY_COMBOS).slice();
  const adding = !favs.includes(id);
  if (adding) {
    const preset = getTemplateById(id);
    if (!preset) return false;
    favs.unshift(id);
    if (!curatedById.has(id)) {
      combos = [preset, ...combos.filter((p) => p.id !== id)];
      const dropped = combos.splice(40).map((p) => p.id);
      favs = favs.filter((f) => !dropped.includes(f));
    }
  } else {
    favs = favs.filter((f) => f !== id);
    const gone = combos.find((p) => p.id === id);
    if (gone) sessionCombos.set(id, gone);
    combos = combos.filter((p) => p.id !== id);
  }
  writeList(KEY_FAVS, favs);
  writeList(KEY_COMBOS, combos);
  return adding;
}

/* ---------- teks UI ---------- */
const TEXT = {
  search: ['Cari template…', 'Search templates…'],
  random: ['🎲 Acak', '🎲 Random'],
  variant: ['↻ Variasi', '↻ Variation'],
  clear: ['✕ Bersihkan', '✕ Clear'],
  fav: ['⭐ Favorit', '⭐ Favorites'],
  recent: ['🕒 Terakhir', '🕒 Recent'],
  all: ['✨ Semua', '✨ All'],
  generator: ['🎛 Generator', '🎛 Generator'],
  minimal: ['Minimal', 'Minimal'],
  balanced: ['Pas', 'Balanced'],
  busy: ['Ramai', 'Busy'],
  followFilter: ['Ikut Filter', 'Use Filter'],
  withText: ['Teks/Cap', 'Text/Stamp'],
  maximal: ['Ramai', 'Busy'],
  density: ['Kepadatan stiker', 'Sticker density'],
  densityLabel: ['Jumlah', 'Count'],
  sizeLabel: ['Ukuran', 'Size'],
  placementLabel: ['Posisi', 'Position'],
  sizeSmall: ['Kecil', 'Small'],
  sizeMedium: ['Sedang', 'Medium'],
  sizeLarge: ['Besar', 'Large'],
  placeBorder: ['Pinggir', 'Border'],
  placeMixed: ['Campur', 'Mixed'],
  placeCenter: ['Bebas', 'Bold'],
  frame: ['Bingkai', 'Frame'],
  theme: ['Tema stiker', 'Sticker theme'],
  formation: ['Formasi', 'Formation'],
  auto: ['Auto', 'Auto'],
  autoMatch: ['Auto Serasi', 'Auto Match'],
  make: ['✨ Buat & Terapkan', '✨ Create & Apply'],
  shuffle: ['🎲 Acak Kombinasi', '🎲 Shuffle Combo'],
  save: ['⭐ Simpan ke Favorit', '⭐ Save to Favorites'],
  saved: ['★ Tersimpan', '★ Saved'],
  more: ['Muat lagi (+{n}) · sisa {rest}', 'Load more (+{n}) · {rest} left'],
  empty: ['Belum ada template di sini.', 'No templates here yet.'],
  applied: ['Diterapkan: {name}', 'Applied: {name}'],
  cleared: ['Stiker template dibersihkan.', 'Template stickers cleared.'],
  needActive: ['Terapkan template dulu.', 'Apply a template first.'],
  failed: ['Template gagal diterapkan.', 'Could not apply template.'],
  favorite: ['Favorit', 'Favorite']
};

let uiLang = null;
const isEn = () => (uiLang || getLang()) === 'en';

// Key i18n.js yang dicoba berurutan (tanpa awalan "tpl.") sebelum jatuh ke TEXT.
const I18N_ALIASES = {
  followFilter: ['followFilter', 'applyFilter'],
  withText: ['withText', 'applyText'],
  variant: ['variant', 'shuffle'],
  // "tpl.shuffle" di i18n.js berarti Variasi, jadi tombol Acak Kombinasi tidak boleh memakainya.
  shuffle: ['combo.shuffle'],
  minimal: ['density.minimal', 'minimal'],
  balanced: ['density.balanced', 'balanced'],
  busy: ['density.maximal', 'busy'],
  maximal: ['density.maximal', 'maximal'],
  sizeSmall: ['size.small', 'sizeSmall'],
  sizeMedium: ['size.medium', 'sizeMedium'],
  sizeLarge: ['size.large', 'sizeLarge'],
  placeBorder: ['placement.border', 'placeBorder'],
  placeMixed: ['placement.mixed', 'placeMixed'],
  placeCenter: ['placement.center', 'placeCenter'],
  frame: ['frame', 'combo.frame'],
  theme: ['theme', 'combo.stickers'],
  formation: ['formation', 'combo.formation'],
  make: ['make', 'combo.create'],
  save: ['save', 'combo.save']
};

function tr(key, params) {
  // Terjemahan tanpa placeholder yang dibutuhkan (mis. "tpl.applied") dilewati.
  const fits = (text) => !params || Object.keys(params).every((n) => text.includes(`{${n}}`));
  let value = '';
  for (const alias of I18N_ALIASES[key] || [key]) {
    const full = `tpl.${alias}`;
    const found = t(full);
    if (found && found !== full && fits(found)) { value = found; break; }
  }
  if (!value) value = TEXT[key] ? TEXT[key][isEn() ? 1 : 0] : key;
  return params ? value.replace(/\{(\w+)\}/g, (m, n) => (n in params ? String(params[n]) : m)) : value;
}

const nameOf = (o) => (o ? (isEn() ? o.nameEn || o.labelEn || o.name || o.label : o.name || o.label || o.nameEn) || o.id : '');

function formationMeta(id) {
  const meta = Array.isArray(FORMATION_META) ? FORMATION_META.find((m) => m.id === id) : FORMATION_META[id];
  return { ...(typeof meta === 'object' ? meta : {}), id };
}

function densityIds() {
  const raw = Array.isArray(DENSITY_LEVELS) ? DENSITY_LEVELS : Object.keys(DENSITY_LEVELS || {});
  const ids = raw.map((d) => (typeof d === 'string' ? d : d && d.id)).filter(Boolean);
  return ids.length >= 3 ? ids.slice(0, 3) : ['minimal', 'balanced', 'maximal'];
}
const DENSITY_KEYS = ['minimal', 'balanced', 'busy'];
const SIZE_KEYS = ['sizeSmall', 'sizeMedium', 'sizeLarge'];
const PLACEMENT_KEYS = ['placeBorder', 'placeMixed', 'placeCenter'];

/* ---------- panel ---------- */
const panels = new WeakMap();
let ui = null;
let listening = false;

const raf = (fn) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : setTimeout(fn, 16));

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function button(className, action, key) {
  const b = el('button', className);
  b.type = 'button';
  b.dataset.act = action;
  if (key) { b.dataset.k = key; b.textContent = tr(key); }
  return b;
}

function readContext(inst) {
  const state = getState();
  const ctx = inst.hooks.getContext?.() || {};
  return { layoutId: ctx.layoutId || state.layoutId, aspectRatio: ctx.aspectRatio || state.aspectRatio };
}

/* --- render pratinjau: lazy, antrean, LRU --- */
const lru = new Map();
function lruGet(key) {
  const value = lru.get(key);
  if (value !== undefined) { lru.delete(key); lru.set(key, value); }
  return value;
}
function lruSet(key, value) {
  lru.delete(key);
  lru.set(key, value);
  if (lru.size > LRU_MAX) lru.delete(lru.keys().next().value);
}

const queue = [];
let pumping = false;
let generation = 0;

function previewOptions(inst) {
  return {
    ...inst.ctx, density: inst.density, variant: 0,
    stickerSize: inst.stickerSize, placement: inst.placement,
    includeText: inst.includeText, applyFilter: inst.applyFilter
  };
}

function enqueue(canvas, preset) {
  const inst = ui;
  if (!inst) return;
  const options = previewOptions(inst);
  const baseKey = getMiniPreviewCacheKey(
    preset, options.layoutId, options.density, options.variant || 0,
    options.stickerSize, options.placement
  );
  const key = [
    baseKey, preset.id, options.layoutId, options.aspectRatio,
    options.density, options.stickerSize, options.placement,
    options.includeText, options.applyFilter
  ].join('|');
  canvas.dataset.key = key;
  queue.push({ canvas, preset, options, key, generation });
  pump();
}

function pump() {
  if (pumping || !queue.length) return;
  pumping = true;
  raf(() => {
    let done = 0;
    while (queue.length && done < PER_FRAME) {
      const job = queue.shift();
      if (job.generation !== generation || !job.canvas.isConnected || job.canvas.dataset.key !== job.key) continue;
      paint(job);
      done += 1;
    }
    pumping = false;
    pump();
  });
}

function paint({ canvas, preset, options, key, generation: gen }) {
  const fresh = () => gen === generation && canvas.dataset.key === key;
  const ctx2d = canvas.getContext('2d');
  if (!ctx2d) return;
  const url = lruGet(key);
  if (url) {
    const img = new Image();
    img.onload = () => { if (fresh()) ctx2d.drawImage(img, 0, 0, canvas.width, canvas.height); };
    img.src = url;
    return;
  }
  // Render di kanvas terpisah agar hasil render lama tidak menimpa yang baru.
  const off = el('canvas');
  off.width = canvas.width;
  off.height = canvas.height;
  const finish = (result) => {
    if (result === false || gen !== generation) return;
    try { lruSet(key, off.toDataURL()); } catch (_) { /* kanvas tainted */ }
    if (!fresh()) return;
    ctx2d.clearRect(0, 0, canvas.width, canvas.height);
    ctx2d.drawImage(off, 0, 0);
  };
  const fail = (err) => console.warn('[tpl] preview', preset.id, err);
  try {
    const result = renderTemplateMiniPreview(off, preset, options);
    if (result && typeof result.then === 'function') result.then(finish, fail);
    else finish(result);
  } catch (err) {
    fail(err);
  }
}

function observeGrid(inst) {
  inst.observer?.disconnect();
  inst.observer = null;
  if (typeof IntersectionObserver !== 'function') return;
  inst.observer = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      const preset = getTemplateById(entry.target.dataset.id);
      if (preset) enqueue(entry.target.querySelector('canvas'), preset);
    }
  }, { root: inst.host, rootMargin: '160px 0px' });
}

/* --- kartu & grid --- */
function badgeText(preset, inst) {
  const count = preset.stickers?.length
    || (preset.primaryStickers?.length || 0) + (preset.accentStickers?.length || 0);
  if (count) return `${count} 🏷`;
  const index = densityIds().indexOf(preset.density || inst.density);
  return tr(DENSITY_KEYS[index < 0 ? 1 : index]);
}

function paintStar(star, on_) {
  star.textContent = on_ ? '★' : '☆';
  star.setAttribute('aria-pressed', String(on_));
  star.setAttribute('aria-label', tr('favorite'));
}

function labelCard(card, preset, inst) {
  card.querySelector('.tpl-name').textContent = nameOf(preset);
  card.querySelector('.tpl-badge').textContent = badgeText(preset, inst);
  card.querySelector('.tpl-apply').setAttribute('aria-label', nameOf(preset));
}

function makeCard(preset, inst, favs) {
  const card = el('div', 'tpl-card');
  card.dataset.id = preset.id;
  card.classList.toggle('is-active', preset.id === inst.activeId);
  const apply = button('tpl-apply', 'apply');
  const canvas = el('canvas', 'tpl-thumb');
  canvas.width = 108;
  canvas.height = 144;
  const meta = el('span', 'tpl-meta');
  meta.append(el('span', 'tpl-badge'));
  if (preset.pro || preset.isPro || preset.tier === 'pro') meta.append(el('span', 'tpl-pro', 'PRO'));
  apply.append(canvas, el('span', 'tpl-name'), meta);
  const star = button('tpl-star', 'star');
  paintStar(star, favs.has(preset.id));
  card.append(apply, star);
  labelCard(card, preset, inst);
  return card;
}

function updateMore(inst) {
  const rest = inst.list.length - inst.shown;
  inst.more.hidden = inst.category === 'generator' || rest <= 0;
  inst.more.textContent = tr('more', { n: Math.min(BATCH, rest), rest });
}

function appendCards(inst, from, to) {
  const favs = new Set(readList(KEY_FAVS));
  const fragment = document.createDocumentFragment();
  const cards = inst.list.slice(from, to).map((p) => makeCard(p, inst, favs));
  fragment.append(...cards);
  inst.grid.append(fragment);
  for (const card of cards) {
    if (inst.observer) inst.observer.observe(card);
    else enqueue(card.querySelector('canvas'), getTemplateById(card.dataset.id));
  }
}

function renderGrid(inst, keepCount = false) {
  generation += 1;
  queue.length = 0;
  observeGrid(inst);
  inst.grid.textContent = '';
  const isGen = inst.category === 'generator';
  inst.gen.hidden = !isGen;
  inst.grid.hidden = isGen;
  inst.list = isGen ? [] : searchTemplates(inst.query, { category: inst.category });
  inst.shown = Math.min(inst.list.length, keepCount ? Math.max(BATCH, inst.shown) : BATCH);
  inst.empty.hidden = isGen || inst.list.length > 0;
  appendCards(inst, 0, inst.shown);
  updateMore(inst);
  if (isGen) drawGenPreview(inst);
}

/* --- generator --- */
const randomSeed = () => (Math.random() * 4294967296) >>> 0;

function buildCombo(inst) {
  const { frame, theme, formation } = inst.selects;
  inst.combo = generateSmartCombo({
    frameId: frame.value, stickerCategory: theme.value, accentCategory: 'auto', formation: formation.value,
    density: inst.density, seed: inst.seed, includeText: inst.includeText
  });
  return inst.combo;
}

function drawGenPreview(inst) {
  const preset = buildCombo(inst);
  enqueue(inst.preview, preset);
  paintGenInfo(inst, preset);
  paintSave(inst);
}

function paintGenInfo(inst, preset) {
  const frame = getFrameById(preset.frameId);
  const filter = getFilterShortLabel(preset.filterId) || preset.filterId;
  inst.genInfo.textContent = [nameOf(preset), nameOf(frame), inst.applyFilter ? filter : '']
    .filter(Boolean).join(' · ');
}

function paintSave(inst) {
  const saved = Boolean(inst.combo) && readList(KEY_FAVS).includes(inst.combo.id);
  inst.save.textContent = tr(saved ? 'saved' : 'save');
  inst.save.setAttribute('aria-pressed', String(saved));
}

function fillSelect(select, items, autoKey) {
  const current = select.value || 'auto';
  select.textContent = '';
  select.append(new Option(tr(autoKey), 'auto'));
  for (const item of items) select.append(new Option(nameOf(item), item.id));
  select.value = current;
}

function fillSelects(inst) {
  fillSelect(inst.selects.frame, frameList(), 'auto');
  fillSelect(inst.selects.theme, STICKER_CATEGORIES, 'autoMatch');
  fillSelect(inst.selects.formation, FORMATION_IDS.map(formationMeta), 'auto');
}

/* --- label, status, highlight --- */
function chipLabel(chip) {
  const id = chip.dataset.cat;
  const category = TEMPLATE_CATEGORIES.find((c) => c.id === id);
  if (category) return `${category.icon || category.emoji || ''} ${nameOf(category)}`.trim();
  return id === 'all' ? `${tr('all')} (${TEMPLATE_COUNT})` : tr(id);
}

function applyLabels(inst) {
  inst.el.querySelectorAll('[data-k]').forEach((node) => { node.textContent = tr(node.dataset.k); });
  inst.el.querySelectorAll('[data-cat]').forEach((chip) => { chip.textContent = chipLabel(chip); });
  inst.search.placeholder = tr('search');
  inst.search.setAttribute('aria-label', tr('search'));
  inst.el.querySelectorAll('[data-aria]').forEach((node) => { node.setAttribute('aria-label', tr(node.dataset.aria)); });
  inst.empty.textContent = tr('empty');
}

function say(inst, key, params) {
  inst.status.textContent = tr(key, params);
  clearTimeout(inst.statusTimer);
  inst.statusTimer = setTimeout(() => { inst.status.textContent = ''; }, 2500);
}

function paintPressed(inst) {
  inst.el.querySelectorAll('[data-cat]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.cat === inst.category)));
  inst.el.querySelectorAll('[data-density]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.density === inst.density)));
  inst.el.querySelectorAll('[data-size]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.size === inst.stickerSize)));
  inst.el.querySelectorAll('[data-placement]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.placement === inst.placement)));
}

function paintActive(inst) {
  inst.grid.querySelectorAll('.tpl-card').forEach((card) => {
    card.classList.toggle('is-active', card.dataset.id === inst.activeId);
  });
}

export function syncActiveTemplate() {
  const overlay = (getState().overlays || []).filter((o) => o.fromPreset && o.presetId).pop();
  const activeId = overlay ? overlay.presetId : null;
  if (ui) {
    ui.activeId = activeId;
    paintActive(ui);
  }
  return activeId;
}

/* --- aksi --- */
function setStickerPref(inst, prop, storageKey, value) {
  if (inst[prop] === value) return; // tidak berubah: jangan menambah langkah Undo
  inst[prop] = value;
  writePref(storageKey, value);
  paintPressed(inst);
  refreshPreviews(inst);
  const active = getTemplateById(syncActiveTemplate());
  if (active) doApply(inst, active, inst.variant || 0);
}

function doApply(inst, preset, variant = 0) {
  if (!preset) return;
  const result = applyTemplate(preset, {
    ...readContext(inst), density: inst.density, variant,
    stickerSize: inst.stickerSize, placement: inst.placement,
    applyFilter: inst.applyFilter, includeText: inst.includeText
  });
  if (!result.ok) { say(inst, 'failed'); return; }
  inst.variant = variant;
  inst.activeId = preset.id;
  paintActive(inst);
  say(inst, 'applied', { name: nameOf(preset) });
  inst.hooks.onApplied?.(result);
}

const actions = {
  apply(inst, node) {
    doApply(inst, getTemplateById(node.closest('.tpl-card').dataset.id));
  },
  star(inst, node) {
    const on_ = toggleFavoriteTemplate(node.closest('.tpl-card').dataset.id);
    paintStar(node, on_);
    if (inst.category === 'fav') {
      const top = inst.host.scrollTop;
      renderGrid(inst, true);
      inst.host.scrollTop = top;
    }
  },
  category(inst, node) {
    inst.category = node.dataset.cat;
    paintPressed(inst);
    renderGrid(inst);
  },
  density(inst, node) {
    inst.density = node.dataset.density;
    paintPressed(inst);
    refreshPreviews(inst);
  },
  size(inst, node) {
    setStickerPref(inst, 'stickerSize', KEY_SIZE, node.dataset.size);
  },
  placement(inst, node) {
    setStickerPref(inst, 'placement', KEY_PLACEMENT, node.dataset.placement);
  },
  more(inst) {
    const from = inst.shown;
    inst.shown = Math.min(inst.list.length, from + BATCH);
    appendCards(inst, from, inst.shown);
    updateMore(inst);
  },
  random(inst) {
    if (inst.category === 'generator') { actions.shuffle(inst); return; }
    let pool = searchTemplates(inst.query, { category: inst.category });
    if (!pool.length) pool = getAllTemplates();
    const others = pool.filter((p) => p.id !== inst.activeId);
    if (others.length) pool = others;
    doApply(inst, pool[Math.floor(Math.random() * pool.length)]);
  },
  variant(inst) {
    const preset = getTemplateById(syncActiveTemplate());
    if (!preset) { say(inst, 'needActive'); return; }
    doApply(inst, preset, (inst.variant || 0) + 1);
  },
  clear(inst) {
    const result = clearTemplateOverlays();
    syncActiveTemplate();
    say(inst, 'cleared');
    inst.hooks.onClear?.(result);
  },
  make(inst) {
    doApply(inst, inst.combo || buildCombo(inst));
  },
  shuffle(inst) {
    inst.seed = randomSeed();
    drawGenPreview(inst);
    doApply(inst, inst.combo);
  },
  save(inst) {
    if (!inst.combo) return;
    toggleFavoriteTemplate(inst.combo.id);
    paintSave(inst);
  }
};

function refreshPreviews(inst) {
  generation += 1;
  queue.length = 0;
  lru.clear();
  if (inst.category === 'generator') { drawGenPreview(inst); return; }
  observeGrid(inst);
  inst.grid.querySelectorAll('.tpl-card').forEach((card) => {
    const preset = getTemplateById(card.dataset.id);
    const canvas = card.querySelector('canvas');
    if (!preset) return;
    delete canvas.dataset.key;
    labelCard(card, preset, inst);
    if (inst.observer) inst.observer.observe(card);
    else enqueue(canvas, preset);
  });
}

function build(inst) {
  const root = el('div', 'tpl-root');

  const toolbar = el('div', 'tpl-toolbar');
  const search = el('input', 'tpl-search');
  search.type = 'search';
  search.autocomplete = 'off';
  const tools = el('div', 'tpl-actions');
  tools.append(button('tpl-btn', 'random', 'random'), button('tpl-btn', 'variant', 'variant'), button('tpl-btn', 'clear', 'clear'));
  toolbar.append(search, tools);

  const cats = el('div', 'tpl-cats');
  for (const id of ['fav', 'recent', 'all', 'generator', ...TEMPLATE_CATEGORIES.map((c) => c.id)]) {
    const chip = button('tpl-chip', 'category');
    chip.dataset.cat = id;
    cats.append(chip);
  }

  const opts = el('div', 'tpl-opts');
  const optRow = (labelKey, ariaKey, act, ids, keys) => {
    const row = el('div', 'tpl-opt-row');
    const label = el('span', 'tpl-opt-label', tr(labelKey));
    label.dataset.k = labelKey;
    const segment = el('div', 'tpl-seg tpl-seg-compact');
    segment.setAttribute('role', 'group');
    segment.setAttribute('aria-label', tr(ariaKey));
    segment.dataset.aria = ariaKey;
    ids.forEach((id, i) => {
      const b = button('tpl-seg-btn', act, keys[i]);
      b.dataset[act] = id;
      segment.append(b);
    });
    row.append(label, segment);
    return row;
  };
  const toggle = (prop, key) => {
    const label = el('label', 'tpl-toggle');
    const box = el('input');
    box.type = 'checkbox';
    box.checked = inst[prop];
    box.dataset.prop = prop;
    const span = el('span', '', tr(key));
    span.dataset.k = key;
    label.append(box, span);
    return label;
  };
  const toggles = el('div', 'tpl-opt-toggles');
  toggles.append(toggle('applyFilter', 'followFilter'), toggle('includeText', 'withText'));
  opts.append(
    optRow('densityLabel', 'density', 'density', densityIds(), DENSITY_KEYS),
    optRow('sizeLabel', 'sizeLabel', 'size', SIZE_IDS, SIZE_KEYS),
    optRow('placementLabel', 'placementLabel', 'placement', PLACEMENT_IDS, PLACEMENT_KEYS),
    toggles
  );

  const status = el('p', 'tpl-status');
  status.setAttribute('aria-live', 'polite');

  const gen = el('div', 'tpl-gen');
  const fields = el('div', 'tpl-gen-fields');
  const selects = {};
  for (const [name, key] of [['frame', 'frame'], ['theme', 'theme'], ['formation', 'formation']]) {
    const label = el('label', 'tpl-field');
    const span = el('span', '', tr(key));
    span.dataset.k = key;
    selects[name] = el('select', 'tpl-select');
    label.append(span, selects[name]);
    fields.append(label);
  }
  const preview = el('canvas', 'tpl-gen-preview');
  preview.width = 216;
  preview.height = 288;
  const genInfo = el('p', 'tpl-gen-info');
  const genButtons = el('div', 'tpl-gen-actions');
  const save = button('tpl-btn', 'save');
  genButtons.append(button('tpl-btn tpl-btn-main', 'make', 'make'), button('tpl-btn', 'shuffle', 'shuffle'), save);
  gen.append(preview, genInfo, fields, genButtons);

  const grid = el('div', 'tpl-grid');
  const empty = el('p', 'tpl-empty');
  const more = button('tpl-btn tpl-more', 'more');

  root.append(toolbar, cats, opts, status, gen, grid, empty, more);
  Object.assign(inst, { el: root, search, status, gen, selects, preview, genInfo, save, grid, empty, more });

  root.addEventListener('click', (event) => {
    const node = event.target.closest('[data-act]');
    if (!node || !root.contains(node)) return;
    if (node.dataset.act === 'star') event.stopPropagation();
    ui = inst;
    actions[node.dataset.act]?.(inst, node);
  });
  root.addEventListener('change', (event) => {
    const { target } = event;
    if (target.dataset.prop) {
      inst[target.dataset.prop] = target.checked;
      refreshPreviews(inst);
    } else if (target.classList.contains('tpl-select')) {
      inst.seed = randomSeed(); // opsi baru = id kombinasi baru
      drawGenPreview(inst);
    }
  });
  search.addEventListener('input', () => {
    clearTimeout(inst.searchTimer);
    inst.searchTimer = setTimeout(() => {
      inst.query = search.value.trim();
      if (inst.category === 'generator' && inst.query) {
        inst.category = 'all';
        paintPressed(inst);
      }
      renderGrid(inst);
    }, 160);
  });
}

function listen() {
  if (listening) return;
  listening = true;
  on('state:changed', ({ keys } = {}) => {
    if (!ui || !keys) return;
    if (keys.includes('overlays')) syncActiveTemplate();
    if (keys.includes('layoutId') || keys.includes('aspectId')) notifyTemplatesContext();
  });
}

export function mountTemplatesPanel(rootEl, hooks = {}) {
  if (!rootEl) return null;
  let inst = panels.get(rootEl);
  if (inst && inst.el.parentNode === rootEl) {
    Object.assign(inst.hooks, hooks);
    ui = inst;
    syncActiveTemplate();
    return inst.el;
  }
  inst?.observer?.disconnect();
  inst = {
    host: rootEl, hooks: { ...hooks }, category: 'all', query: '', density: densityIds()[1],
    stickerSize: readPref(KEY_SIZE, SIZE_IDS, 'medium'),
    placement: readPref(KEY_PLACEMENT, PLACEMENT_IDS, 'mixed'),
    applyFilter: false, includeText: true, list: [], shown: 0, variant: 0, activeId: null,
    seed: randomSeed(), combo: null, observer: null, ctx: {}
  };
  panels.set(rootEl, inst);
  ui = inst;
  inst.ctx = readContext(inst);
  build(inst);
  rootEl.append(inst.el);
  applyLabels(inst);
  fillSelects(inst);
  paintPressed(inst);
  inst.activeId = syncActiveTemplate();
  renderGrid(inst);
  listen();
  return inst.el;
}

export function notifyTemplatesContext(ctx = {}) {
  if (!ui) return;
  const next = { ...readContext(ui), ...ctx };
  if (next.layoutId === ui.ctx.layoutId && next.aspectRatio === ui.ctx.aspectRatio) return;
  ui.ctx = { layoutId: next.layoutId, aspectRatio: next.aspectRatio };
  refreshPreviews(ui);
}

export function setTemplatesLang(lang) {
  uiLang = lang === 'en' ? 'en' : 'id';
  const inst = ui;
  if (!inst) return;
  applyLabels(inst);
  fillSelects(inst);
  inst.grid.querySelectorAll('.tpl-card').forEach((card) => {
    const preset = getTemplateById(card.dataset.id);
    if (!preset) return;
    labelCard(card, preset, inst);
    paintStar(card.querySelector('.tpl-star'), readList(KEY_FAVS).includes(preset.id));
  });
  updateMore(inst);
  if (inst.combo) paintGenInfo(inst, inst.combo);
  paintSave(inst);
}
