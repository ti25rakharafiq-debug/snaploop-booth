import * as Config from './config.js';
import { on, emit } from './events.js';
import { getState, setState, resetSession, setSlotPhoto, getSlots, undo, redo } from './state.js';
import { initI18n, t, getLang, setLang, applyDomTranslations } from './i18n.js';
import { isGatePassed, openGateModal } from './gate.js';
import { loadPreferences, savePreferences, saveSessionHistory, listSessionHistory, deleteSessionHistory, clearSessionHistory } from './storage.js';
import { initAudio, playCountdownBeep, playShutterSound, playClickSound, playSuccessChime, setAudioEnabled, isAudioEnabled } from './audio.js';
import * as Flash from './flash.js';
import { listVideoDevices, startCamera, stopCamera, switchFacingMode, isMirrorActive, setMirror, setAspectRatio, captureVideoFrame, getActiveTrack, handleGalleryFiles } from './camera.js';
import * as Filters from './filters.js';
import { getAllLayouts } from './layouts.js';
import { getAllFrames, getFrameById, registerCustomFramePng } from './frames.js';
import { STICKER_CATEGORIES, getStickersByCategory, getStickerDataUrl } from './stickers.js';
import * as Editor from './editor.js';
import * as Templates from './templates.js';
import { isLiveVideoSupported, startLiveClipBuffer, stopLiveClipBuffer, exportLiveStripVideo } from './live-video.js';
import { exportCanvasAsBlob, exportPrintPreset, downloadBlob, generateFilename } from './export.js';
import { exportThermalPng } from './thermal.js';
import { shareResultBlob } from './share.js';

const $ = (id) => document.getElementById(id);
const { APP_CONFIG = {}, LIMITS = { maxTimerSec: 60 }, LAYOUT_PRESETS = [], ASPECT_RATIOS = [], THEME_LIST = [], TIMER_PRESETS = [0, 2, 3, 5, 10], PRINT_PRESETS = [] } = Config;
const FLASH_MODES = Config.FLASH_MODES || [{ id: 'off', label: 'Mati' }, { id: 'capture', label: 'Jepret' }, { id: 'always', label: 'Selalu' }, { id: 'auto', label: 'Auto' }];
const FLASH_COLORS = (Config.FLASH_COLORS || [{ id: 'white', label: 'Putih', value: '#ffffff' }, { id: 'warm', label: 'Warm', value: '#fff1d0' }, { id: 'pink', label: 'Pink', value: '#ffd6e7' }, { id: 'cool', label: 'Cool', value: '#dff4ff' }, { id: 'mint', label: 'Mint', value: '#dcfff0' }]);
const FILTER_PRESETS = Filters.FILTER_PRESETS || [];
const DEFAULT_ADJUSTMENTS = Filters.DEFAULT_ADJUSTMENTS || {};
const COUNT = { single: 1, 'polaroid-1': 1, 'strip-1x2': 2, 'strip-1x3': 3, 'strip-3x1-wide': 3, 'strip-1x4': 4, 'grid-2x2': 4, 'grid-2x3': 6 };
const app = { layoutId: APP_CONFIG.defaultLayout, aspect: APP_CONFIG.defaultAspect, filterId: '', frameId: '', adj: {}, timer: 0, flashMode: 'off', flashColor: '#ffffff', flashBrightness: 95, filterIntensity: 100, editorView: 'hub', thumbUrl: '', editorThumb: '', thumbSource: '', category: 'all', stickerCat: '', sheetTab: 'timer', stored: new Set(), burst: false, live: false, torch: false, fill: false, retake: null, busy: false, editorReady: false, clips: [], lastSelect: 0 };

const list = (x) => Array.isArray(x) ? x : Object.entries(x || {}).map(([id, v]) => (v && typeof v === 'object' ? { id, ...v } : { id, value: v }));
const tr = (key, fallback) => { const v = key ? t(key) : ''; return v && v !== key ? v : fallback; };
const pair = (x) => {
  if (!x || typeof x !== 'object') return [String(x), String(x)];
  const id = x.id ?? x.value ?? x.color ?? x.seconds;
  const raw = x.label ?? (getLang() === 'en' ? x.nameEn : undefined) ?? x.name ?? id;
  return [String(id), String(tr(x.labelKey, raw?.[getLang()] ?? raw))];
};
const L = (id, en) => (getLang() === 'en' ? en : id);
const toast = (message, type = 'info') => emit('toast:show', { message, type });
const run = (fn) => async (...args) => {
  try { await fn(...args); } catch (err) { console.error(err); toast(L('Aksi gagal, coba lagi.', 'Action failed, try again.'), 'error'); }
};
const click = (id, fn) => $(id)?.addEventListener('click', run(fn));
const change = (id, fn) => $(id)?.addEventListener('change', run(fn));
const el = (tag, props = {}, kids = []) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const button = (text, fn, active = false) => el('button', { type: 'button', textContent: text, className: 'chip' + (active ? ' active' : ''), onclick: run(fn) });
const field = (text, input) => el('label', { className: 'field' }, [el('span', { textContent: text }), input]);
const fill = (id, items, value) => {
  const s = $(id); if (!s) return;
  s.replaceChildren(...items.map(pair).map(([v, t]) => new Option(t, v)));
  if (value !== undefined) s.value = String(value);
};
const show = (node, visible) => {
  if (!node) return;
  node.hidden = !visible;
  node.classList.toggle('hidden', !visible);
  node.classList.toggle('active', visible);
};
const toggle = (id, on) => $(id)?.setAttribute('aria-pressed', String(on));
const actions = (name, fn) => document.querySelectorAll(`[data-action="${name}"]`).forEach((n) => n.addEventListener('click', run(fn)));
const screen = (name) => ['landing', 'booth', 'editor'].forEach((s) => show($('screen-' + s), s === name));
const total = () => COUNT[app.layoutId] || 1;
const src = (p) => (typeof p === 'string' ? p : p?.dataUrl || p?.src || '');
const shot = (i) => src(getSlots()?.[i]);
const full = () => Array.from({ length: total() }, (_, i) => shot(i)).every(Boolean);
// storage.js hanya menyimpan theme, lang, settings; sisanya harus masuk settings
let prefsCache = { settings: {} };
const persist = (patch) => {
  const { theme, lang, ...rest } = patch;
  prefsCache = { ...prefsCache, ...(theme && { theme }), ...(lang && { lang }), settings: { ...prefsCache.settings, ...rest } };
  return savePreferences(prefsCache);
};
const frameSpec = () => getFrameById(app.frameId) || getAllFrames()[0];
let stateTick = 0;
const cssFilter = (id = app.filterId, adj = app.adj, k = app.filterIntensity) => Filters.buildCssFilterString?.(id, adj, k) || 'none';
const overlayStyle = (id, k = app.filterIntensity) => {
  const p = FILTER_PRESETS.find((f) => f.id === id) || {};
  const o = Filters.getPresetOverlayStyle?.(id, k) || { ...p, overlayAlpha: (p.overlayAlpha || 0) * k / 100, vignette: (p.vignette || 0) * k / 100 };
  const blend = o.mixBlendMode || o.overlayBlend || o.blend || 'normal';
  const v = Number(o.vignette) || 0;
  return {
    color: o.backgroundColor || o.overlayColor || o.color || 'transparent',
    blend: blend === 'source-over' ? 'normal' : blend,
    alpha: Number(o.opacity ?? o.overlayAlpha ?? o.alpha) || 0,
    vignette: Math.min(0.85, v > 1 ? v / 100 : v)
  };
};
const paintLayers = (tint, vig, id, adj = {}) => {
  const o = overlayStyle(id);
  const extraVig = (Number(adj.vignette) || 0) / 100 * 0.7;
  Object.assign(tint.style, { backgroundColor: o.color, mixBlendMode: o.blend, opacity: String(o.alpha) });
  vig.style.background = `radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,${Math.min(0.85, o.vignette + extraVig)}) 100%)`;
};
const layer = (id) => $(id) || el('div', { id, className: 'live-layer' });
function applyLiveFilterOverlay(presetId, adj, intensity) {
  const video = $('camera-video'), stage = document.querySelector('.camera-stage');
  if (!video || !stage) return;
  video.style.filter = cssFilter(presetId, adj, intensity);
  const tint = layer('camera-filter-overlay'), vig = layer('camera-vignette-overlay');
  if (!tint.isConnected) video.after(tint);
  if (!vig.isConnected) tint.after(vig);
  paintLayers(tint, vig, presetId, adj);
}
const sync = () => {
  const before = stateTick;
  setState({ layoutId: app.layoutId, aspectRatio: app.aspect, filterId: app.filterId, filterIntensity: app.filterIntensity, adjustments: { ...app.adj }, frameId: app.frameId });
  applyLiveFilterOverlay(app.filterId, app.adj, app.filterIntensity);
  // editor.js sudah subscribe state:changed, jadi render manual hanya bila state tidak berubah
  if (app.editorReady && before === stateTick) Editor.refreshEditorCanvas?.();
};
let syncTimer = 0;
const syncLater = () => { clearTimeout(syncTimer); syncTimer = setTimeout(sync, 160); };
const syncNow = () => { clearTimeout(syncTimer); sync(); };

const markActive = (containerId, activeId) => $(containerId)?.querySelectorAll('[data-id]').forEach((n) => {
  const on_ = n.dataset.id === String(activeId);
  n.classList.toggle('active', on_);
  n.setAttribute('aria-selected', String(on_));
  n.setAttribute('aria-pressed', String(on_));
});
const pick = (id, label, fn, active, cls = 'chip') => {
  const b = button(label, fn, active);
  b.className = cls + (active ? ' active' : '');
  b.dataset.id = id;
  b.setAttribute('aria-pressed', String(Boolean(active)));
  return b;
};
const short = (label) => String(label).split(/\s+/).slice(0, 2).join(' ');

// ---------- thumbnail filter: 1 sumber gambar + CSS, tanpa pixel loop per preset ----------
const FALLBACK_THUMB = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="72"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#ffd7c2"/><stop offset=".5" stop-color="#ff9ec4"/><stop offset="1" stop-color="#9fd4ff"/></linearGradient></defs><rect width="96" height="72" fill="url(#g)"/><circle cx="48" cy="29" r="15" fill="#f6c3a0"/><path d="M22 72c2-19 13-26 26-26s24 7 26 26z" fill="#7a5cc4"/></svg>');
const cover = (source, sw, sh, w, h) => {
  const c = el('canvas', { width: w, height: h }), g = c.getContext('2d');
  const k = Math.max(w / sw, h / sh);
  g.drawImage(source, (w - sw * k) / 2, (h - sh * k) / 2, sw * k, sh * k);
  return c;
};
const setThumbs = (boxId, url) => $(boxId)?.querySelectorAll('img[data-thumb]').forEach((n) => { n.src = url; });
function captureTinyThumb(retried = false) {
  const video = $('camera-video');
  if (!video) return;
  const again = () => {
    let done = false;
    const go = () => { if (done) return; done = true; captureTinyThumb(true); };
    video.addEventListener('playing', go, { once: true });
    video.addEventListener('timeupdate', go, { once: true });
  };
  if (!(video.videoWidth > 0 && video.readyState >= 2)) { if (!retried) again(); return; }
  try {
    const c = cover(video, video.videoWidth, video.videoHeight, 96, 72), g = c.getContext('2d');
    let dark = true;
    for (let i = 0; i < 10 && dark; i++) {
      const d = g.getImageData(5 + i * 9, 8 + (i % 5) * 14, 1, 1).data;
      dark = (d[0] + d[1] + d[2]) / 3 < 8;
    }
    if (dark) { if (!retried) again(); return; }
    app.thumbUrl = c.toDataURL('image/jpeg', 0.65);
    setThumbs('filter-strip-booth', app.thumbUrl);
  } catch (err) { console.warn(err); }
}
function filterCard(f) {
  const img = el('img', { src: app.thumbUrl || FALLBACK_THUMB, alt: '' });
  img.dataset.thumb = '1';
  img.style.filter = cssFilter(f.id, {});
  const tint = el('span', { className: 'thumb-layer' }), vig = el('span', { className: 'thumb-layer' });
  paintLayers(tint, vig, f.id);
  const label = f.shortLabel || short(pair(f)[1]);
  const b = pick(f.id, '', () => { app.filterId = f.id; markActive('filter-strip-booth', f.id); markActive('filter-options', f.id); syncNow(); }, f.id === app.filterId, 'visual-card');
  b.dataset.category = f.category || '';
  b.append(el('span', { className: 'thumb' }, [img, tint, vig]), el('span', { className: 'card-label', textContent: label }));
  return b;
}
const thumbnails = () => {
  $('filter-strip-booth')?.replaceChildren(...FILTER_PRESETS.map(filterCard));
};
function editorThumbs() {
  const url = shot(0) || Array.from({ length: total() }, (_, i) => shot(i)).find(Boolean);
  if (!url) return;
  if (url === app.thumbSource && app.editorThumb) return setThumbs('filter-options', app.editorThumb);
  const img = new Image();
  img.onload = () => {
    app.thumbSource = url;
    app.editorThumb = cover(img, img.naturalWidth, img.naturalHeight, 108, 108).toDataURL('image/jpeg', 0.7);
    setThumbs('filter-options', app.editorThumb);
  };
  img.src = url;
}

// ---------- flash, ring light, torch ----------
const inBooth = () => $('screen-booth') && !$('screen-booth').hidden;
const torchOk = () => { const tk = getActiveTrack(); return Boolean(tk && Flash.isTorchSupported?.(tk)); };
const syncRing = () => {
  const on_ = inBooth() && app.flashMode === 'always';
  Flash.setRingLight?.(on_, app.flashColor, app.flashBrightness);
};
const syncTorchButton = () => {
  const b = $('btn-torch'); if (!b) return;
  const ok = torchOk();
  b.hidden = !ok; b.classList.toggle('hidden', !ok);
  toggle('btn-torch', app.torch);
};
const torchOff = async () => {
  if (app.torch && torchOk()) await Flash.applyTorch?.(getActiveTrack(), false);
  app.torch = false; toggle('btn-torch', false);
};
const leaveBooth = () => {
  Flash.setRingLight?.(false);
  torchOff().catch(console.warn);
  closeSheet();
  stopCamera();
};
const pulse = () => Flash.pulseCaptureFlash
  ? Flash.pulseCaptureFlash(app.flashColor, app.flashBrightness, 460)
  : Flash.triggerScreenFlash?.(app.flashColor, 420);

// ---------- quick bar & booth sheet ----------
const flashLabel = () => ({ off: '⚡ Mati', capture: '⚡ ' + L('Jepret', 'Shot'), always: '💡 ' + L('Terus', 'Always'), auto: '⚡ Auto' })[app.flashMode];
const layoutName = () => app.layoutId.replace(/^(strip|grid)-/, '').replace('polaroid-1', 'Polaroid').replace('single', '1x1');
function quickBar() {
  let bar = $('booth-quick-bar');
  if (!bar) { bar = el('div', { id: 'booth-quick-bar' }); document.querySelector('.camera-stage')?.after(bar); }
  const torch = bar.querySelector('#btn-torch');
  const pill = (text, fn, active) => { const b = button(text, fn, active); b.className = 'quick-pill' + (active ? ' active' : ''); b.setAttribute('aria-pressed', String(Boolean(active))); return b; };
  bar.replaceChildren(
    pill('⏱ ' + (app.timer ? app.timer + 's' : L('Mati', 'Off')), () => openSheet('timer'), app.timer > 0),
    pill(flashLabel(), () => openSheet('flash'), app.flashMode !== 'off'),
    pill(app.aspect, async () => {
      const order = ['3:4', '1:1', '4:3', '9:16', '16:9'];
      await setAspect(order[(order.indexOf(app.aspect) + 1) % order.length]);
    }),
    pill('▦ ' + layoutName(), () => openSheet('layout')),
    pill('Burst', () => { app.burst = !app.burst; toggle('btn-toggle-burst', app.burst); quickBar(); }, app.burst),
    pill('Live', () => { app.live = !app.live && isLiveVideoSupported(); toggle('btn-toggle-live-video', app.live); quickBar(); }, app.live),
    ...(torch ? [torch] : []));
}
async function setAspect(id) {
  app.aspect = id;
  if ($('select-aspect')) $('select-aspect').value = id;
  await setAspectRatio(id);
  persist({ aspect: id }); sync(); quickBar();
  Templates.notifyTemplatesContext?.({ layoutId: app.layoutId, aspectRatio: app.aspect, frameId: app.frameId });
}
function setTimer(value) {
  app.timer = Math.min(LIMITS.maxTimerSec, Math.max(0, Math.round(Number(value) || 0)));
  persist({ timerSec: app.timer }); setState({ timerSec: app.timer });
  fillSelects(); quickBar(); renderSheet();
}
function setFlash(patch, rerender = true) {
  Object.assign(app, patch);
  persist({ flashMode: app.flashMode, flashColor: app.flashColor, flashBrightness: app.flashBrightness });
  if ($('select-flash-color')) $('select-flash-color').value = app.flashMode === 'off' ? 'none' : app.flashColor;
  syncRing(); quickBar(); if (rerender) renderSheet();
}
const closeSheet = () => show($('booth-sheet'), false);
function openSheet(name) { app.sheetTab = name; renderSheet(); show($('booth-sheet'), true); }
function renderSheet() {
  let sheet = $('booth-sheet');
  if (!sheet) { sheet = el('div', { id: 'booth-sheet', className: 'hidden', hidden: true }); $('screen-booth')?.append(sheet); }
  sheet.setAttribute('role', 'dialog');
  const torch = sheet.querySelector('#btn-torch') || $('btn-torch');
  const row = (kids) => el('div', { className: 'sheet-row' }, kids);
  const head = row([
    ...[['timer', 'Timer'], ['flash', 'Flash'], ['layout', 'Layout']].map(([id, label]) => pick(id, label, () => openSheet(id), app.sheetTab === id)),
    button('✕', closeSheet)]);
  let body = [];
  if (app.sheetTab === 'timer') {
    const input = el('input', { type: 'number', min: 0, max: LIMITS.maxTimerSec, value: app.timer, inputMode: 'numeric', onchange: (e) => setTimer(e.target.value) });
    input.setAttribute('aria-label', L('Detik', 'Seconds'));
    body = [row(TIMER_PRESETS.map((n) => pick(n, n ? n + 's' : L('Mati', 'Off'), () => setTimer(n), app.timer === n))),
      row([button('−', () => setTimer(app.timer - 1)), input, button('+', () => setTimer(app.timer + 1))])];
  } else if (app.sheetTab === 'flash') {
    const names = { off: L('Mati', 'Off'), capture: L('Jepret Saja', 'On capture'), always: L('Selalu Aktif (Ring Light)', 'Ring light'), auto: 'Auto' };
    const swatches = FLASH_COLORS.filter((c) => /^#/.test(c.value)).map((c) => {
      const b = pick(c.value, '', () => setFlash({ flashColor: c.value }), app.flashColor === c.value, 'swatch');
      b.style.background = c.value; b.title = c.label || c.id; b.setAttribute('aria-label', b.title);
      return b;
    });
    const range = el('input', { type: 'range', min: 40, max: 100, value: app.flashBrightness });
    const out = el('output', { textContent: app.flashBrightness + '%' });
    range.oninput = () => { out.textContent = range.value + '%'; setFlash({ flashBrightness: Number(range.value) }, false); };
    body = [row(FLASH_MODES.map((m) => pick(m.id, names[m.id] || m.label, () => setFlash({ flashMode: m.id }), app.flashMode === m.id))),
      row(swatches), field(L('Terang Layar', 'Screen brightness'), row([range, out])), ...(torch ? [row([torch])] : [])];
  } else {
    body = [row(list(getAllLayouts()).map((l) => pick(l.id, short(pair(l)[1]), () => { setLayout(l.id); renderSheet(); }, l.id === app.layoutId)))];
  }
  sheet.replaceChildren(head, ...body);
  syncTorchButton();
}

function theme(name) {
  document.documentElement.dataset.theme = name;
  if ($('select-theme')) $('select-theme').value = name;
  persist({ theme: name });
  emit('theme:changed', name);
}

function slots() {
  const done = Array.from({ length: total() }, (_, i) => shot(i));
  if ($('btn-go-editor')) $('btn-go-editor').disabled = !done.some(Boolean);
  const box = $('slot-strip-preview'); if (!box) return;
  box.replaceChildren(...done.map((url, i) => {
    const b = button(url ? '' : String(i + 1), () => { app.retake = i; slots(); toast(L('Ulang foto ', 'Retake photo ') + (i + 1)); }, app.retake === i);
    b.classList.toggle('is-filled', Boolean(url));
    b.classList.toggle('is-active', app.retake === i);
    if (url) b.append(el('img', { src: url, alt: String(i + 1), width: 72 }));
    return b;
  }));
}

async function camera() {
  let res;
  try {
    res = await startCamera($('camera-video'), { deviceId: $('select-camera-device')?.value || undefined, aspectId: app.aspect, aspectRatio: app.aspect });
  } catch (err) { console.error(err); }
  if (!res || res.ok === false) {
    show($('camera-permission-panel'), true);
    emit('camera:error', res);
    toast(res?.message || L('Kamera belum bisa diakses. Cek izin atau pakai galeri.', 'Camera unavailable. Check permission or use gallery.'), 'error');
    return;
  }
  show($('camera-permission-panel'), false);
  app.torch = false;
  syncTorchButton();
  toggle('btn-mirror', isMirrorActive());
  const devices = await listVideoDevices();
  fill('select-camera-device', devices.map((d, i) => ({ id: d.deviceId, label: d.label || 'Camera ' + (i + 1) })), getActiveTrack()?.getSettings?.().deviceId);
  const strip = document.querySelector('.control-strip');
  if (strip) {
    strip.classList.toggle('hidden', devices.length < 2);
    strip.hidden = devices.length < 2;
  }
  syncRing();
  emit('camera:ready');
  captureTinyThumb();
}

async function booth() {
  screen('booth'); slots(); quickBar(); applyLiveFilterOverlay(app.filterId, app.adj, app.filterIntensity); syncRing(); syncTorchButton(); setDoodleOff();
  if (!$('filter-strip-booth')?.childElementCount) thumbnails();
  if (!getActiveTrack() || getActiveTrack().readyState === 'ended') await camera();
}

function editor() {
  if (!Array.from({ length: total() }, (_, i) => shot(i)).some(Boolean)) return toast(L('Ambil atau unggah foto dulu.', 'Take or upload a photo first.'));
  app.retake = null;
  leaveBooth();
  screen('editor');
  if (!app.editorReady) { Editor.initEditorCanvas?.($('editor-canvas'), $('editor-interaction-layer')); app.editorReady = true; panels(); }
  sync(); refreshPanels(); editorThumbs(); tab('layout'); showHub();
  requestAnimationFrame(() => Editor.refreshEditorCanvas?.());
}

const nextSlot = () => app.retake ?? Array.from({ length: total() }, (_, i) => i).find((i) => !shot(i));

async function takeOne(index) {
  const video = $('camera-video');
  if (!video?.videoWidth) throw new Error('Camera not ready');
  const live = app.live && isLiveVideoSupported();
  if (live) await startLiveClipBuffer(video, {});
  for (let s = app.timer; s > 0; s--) {
    if ($('countdown-display')) { $('countdown-display').textContent = s; show($('countdown-display'), true); }
    playCountdownBeep(s === 1);
    await new Promise((r) => setTimeout(r, 1000));
  }
  if ($('countdown-display')) $('countdown-display').textContent = '';
  show($('countdown-display'), false);
  if (!inBooth()) { if (live) await stopLiveClipBuffer(); return; }
  const track = getActiveTrack(), hardware = torchOk();
  let autoTorch = false, frame;
  try {
    if (app.flashMode === 'auto' && hardware) {
      if (!app.torch) { autoTorch = true; await Flash.applyTorch?.(track, true); await new Promise((r) => setTimeout(r, 250)); }
    } else if (app.flashMode !== 'off' && !app.torch) await pulse();
    playShutterSound();
    $('btn-capture')?.animate?.([{ transform: 'scale(.85)' }, { transform: 'scale(1)' }], 200);
    frame = await captureVideoFrame(video, { mirror: isMirrorActive(), aspectId: app.aspect, aspectRatio: app.aspect });
  } finally {
    if (autoTorch) await Flash.applyTorch?.(track, false);
    syncRing();
  }
  const dataUrl = frame?.toDataURL ? frame.toDataURL('image/png') : src(frame);
  if (!dataUrl) throw new Error('Empty frame');
  app.clips[index] = live ? await stopLiveClipBuffer() : undefined;
  setSlotPhoto(index, dataUrl, { at: Date.now() });
  app.stored.add(index);
  emit('capture:taken', { index });
}

async function capture() {
  if (app.busy) return;
  app.busy = true; $('btn-capture').disabled = true;
  try {
    initAudio();
    do {
      const index = nextSlot();
      if (index === undefined) break;
      await takeOne(index);
      app.retake = null; slots();
      if (app.burst && !full()) await new Promise((r) => setTimeout(r, 700));
    } while (app.burst && !full() && !$('screen-booth').hidden);
    if (full() && !$('screen-booth').hidden) { playSuccessChime(); editor(); }
  } finally { app.busy = false; $('btn-capture').disabled = false; if ($('countdown-display')) $('countdown-display').textContent = ''; show($('countdown-display'), false); }
}

async function gallery(event) {
  const files = event.target.files; if (!files?.length) return;
  const photos = list(await handleGalleryFiles(files));
  for (const p of photos) {
    const i = nextSlot(); if (i === undefined) break;
    setSlotPhoto(i, src(p) || p.value, { source: 'gallery' });
    app.clips[i] = undefined; app.retake = null; app.stored.add(i);
  }
  event.target.value = ''; slots(); editor();
}

const tabs = ['layout', 'template', 'frame', 'filter', 'sticker', 'text', 'doodle', 'export'];
const pen = { mode: 'pen', color: '#ff4f9a', width: 8 };
let eraser = false;
const draw = () => {
  document.querySelector('[data-action="doodle-eraser"]')?.setAttribute('aria-pressed', String(eraser));
  Editor.setDoodleMode?.(true, { ...pen, mode: eraser ? 'eraser' : pen.mode });
};
function tab(name) {
  tabs.forEach((id) => {
    show($('panel-' + id), id === name);
    $('tab-' + id)?.classList.toggle('active', id === name);
    $('tab-' + id)?.setAttribute('aria-selected', String(id === name));
  });
  if (name === 'doodle') draw(); else setDoodleOff();
}
function setDoodleOff() { if (app.editorReady) Editor.setDoodleMode?.(false, {}); }
const TITLES = { layout: 'Layout', template: 'Template', frame: 'Bingkai', filter: 'Filter', sticker: 'Stiker', text: 'Teks', doodle: 'Coret', export: 'Ekspor' };
function showHub() {
  app.editorView = 'hub';
  if ($('screen-editor')) $('screen-editor').dataset.editorView = 'hub';
  tabs.forEach((id) => { $('tab-' + id)?.classList.remove('active'); $('tab-' + id)?.setAttribute('aria-selected', 'false'); });
  setDoodleOff();
}
function openPanel(name) {
  app.editorView = 'panel';
  $('screen-editor').dataset.editorView = 'panel';
  tab(name);
  const en = { template: 'Template', frame: 'Frame', sticker: 'Sticker', text: 'Text', doodle: 'Draw', export: 'Export' };
  if ($('editor-panel-title')) $('editor-panel-title').textContent = getLang() === 'en' ? en[name] || TITLES[name] : TITLES[name];
}
const extra = (panelId) => {
  const panel = $(panelId); if (!panel) return null;
  let box = panel.querySelector(':scope > .app-controls');
  if (!box) { box = el('div', { className: 'app-controls' }); panel.append(box); }
  return box;
};
// pakai container bawaan HTML, fallback ke kotak tambahan di panel
const put = (id, panelId, nodes) => {
  const box = $(id) || $(panelId)?.appendChild(el('div', { id }));
  box?.replaceChildren(...nodes);
};
const ink = { outlineColor: '#ffffff', outlineWidth: 2, shadow: false };
const style = () => ({
  fontFamily: $('select-text-font')?.value || 'system-ui',
  color: $('input-text-color')?.value || '#222222',
  size: Number($('range-text-size')?.value) || 48,
  ...ink
});
const restyle = () => Editor.updateSelectedLayer?.(style());
const addText = (value, more) => value?.trim() && Editor.addTextLayer?.({ text: value.trim(), ...style(), ...more });
const NAMES = {
  brightness: ['Kecerahan', 'Brightness'], contrast: ['Kontras', 'Contrast'], saturation: ['Saturasi', 'Saturation'],
  warmth: ['Kehangatan', 'Warmth'], tint: ['Rona', 'Tint'], tintGreen: ['Rona hijau', 'Green tint'], blur: ['Buram', 'Blur'],
  sharpness: ['Ketajaman', 'Sharpness'], clarity: ['Kejernihan', 'Clarity'], vignette: ['Vinyet', 'Vignette'],
  grain: ['Bintik film', 'Grain'], fade: ['Pudar', 'Fade'], glow: ['Pendar', 'Glow'], sepia: ['Sepia', 'Sepia'], grayscale: ['Hitam putih', 'Grayscale']
};

function setLayout(id) {
  app.layoutId = id; app.retake = null; persist({ layoutId: id });
  if ($('select-layout')) $('select-layout').value = id;
  // foto di slot berlebih TIDAK dihapus; state.js tetap menyimpannya
  if ([...app.stored].some((i) => i >= total())) toast(L(`Layout menampilkan ${total()} foto (foto lain tetap tersimpan)`, `Layout shows ${total()} photos (others are kept)`));
  sync(); slots(); markActive('layout-options', id); quickBar();
  Templates.notifyTemplatesContext?.({ layoutId: app.layoutId, aspectRatio: app.aspect, frameId: app.frameId });
}

function frameCard(f) {
  const ok = (v) => typeof v === 'string' && window.CSS?.supports?.('background', v);
  const hue = [...String(f.id)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7);
  const bg = [f.background, f.bg, f.backgroundColor, f.color, f.fill].find(ok) || `hsl(${hue} 70% 85%)`;
  const accent = [f.accent, f.accentColor, f.borderColor, f.stroke, f.textColor].find(ok) || `hsl(${hue} 55% 45%)`;
  const swatch = el('span', { className: 'frame-swatch' }, [el('i'), el('i')]);
  swatch.style.background = bg; swatch.style.borderColor = accent; swatch.style.color = accent;
  const b = pick(f.id, '', () => { app.frameId = f.id; markActive('frame-options', f.id); syncNow(); }, f.id === app.frameId, 'visual-card');
  b.append(swatch, el('span', { className: 'card-label', textContent: f.shortLabel || short(pair(f)[1]) }));
  return b;
}
const signed = (v) => (v > 0 ? '+' + v : String(v));
function slider(label, props, value, format, onInput, onChange) {
  const input = el('input', { type: 'range', ...props });
  input.value = value;
  const out = el('output', { textContent: format(Number(input.value)) });
  input.oninput = () => { out.textContent = format(Number(input.value)); onInput(Number(input.value)); };
  input.onchange = () => onChange?.(Number(input.value));
  return field(label, el('span', { className: 'sheet-row' }, [input, out]));
}
const preview = () => { Editor.setPreviewCssFilter?.(cssFilter()); syncLater(); };
const CATEGORIES = [['all', 'Semua', 'All'], ['natural', 'Natural', 'Natural'], ['bright', 'Cerah', 'Bright'], ['warm', 'Hangat', 'Warm'], ['cool', 'Sejuk', 'Cool'], ['cute', 'Cute', 'Cute'], ['retro', 'Film', 'Film'], ['mono', 'Mono', 'Mono']];
function setCategory(id) {
  app.category = id; markActive('filter-categories', id);
  $('filter-options')?.querySelectorAll('[data-category]').forEach((n) => { const hide = id !== 'all' && n.dataset.category !== id; n.hidden = hide; n.classList.toggle('hidden', hide); });
}
function filterPanel() {
  const panel = $('panel-filter'); if (!panel) return;
  panel.querySelectorAll('label.control').forEach((n) => show(n, false));
  put('filter-options', 'panel-filter', FILTER_PRESETS.map(filterCard));
  const cats = $('filter-categories') || el('div', { id: 'filter-categories', className: 'chip-row' });
  cats.replaceChildren(...CATEGORIES.map(([id, a, b]) => pick(id, L(a, b), () => setCategory(id), app.category === id)));
  if (!cats.isConnected) panel.prepend(cats);
  const box = extra('panel-filter');
  const drawer = $('filter-adjust-drawer') || el('details', { id: 'filter-adjust-drawer' });
  const summary = drawer.querySelector('summary') || el('summary');
  summary.textContent = L('Atur manual', 'Fine tune');
  const sliders = Object.entries(DEFAULT_ADJUSTMENTS).map(([key, def]) => {
    const bipolar = ['brightness', 'contrast', 'saturation', 'warmth', 'tint', 'tintGreen', 'clarity'].includes(key);
    return slider(tr('adjust.' + key, NAMES[key] ? L(...NAMES[key]) : key), { min: bipolar ? -100 : 0, max: 100 }, app.adj[key] ?? def, signed,
      (v) => { app.adj[key] = v; preview(); }, syncNow);
  });
  drawer.replaceChildren(summary, ...sliders, button('Reset', () => { app.adj = { ...DEFAULT_ADJUSTMENTS }; syncNow(); filterPanel(); editorThumbs(); }));
  const intensity = slider(L('Intensitas', 'Intensity'), { id: 'range-filter-intensity', min: 0, max: 100 }, app.filterIntensity, (v) => v + '%',
    (v) => { app.filterIntensity = v; preview(); },
    (v) => { app.filterIntensity = v; persist({ filterIntensity: v }); syncNow(); filterPanel(); thumbnails(); editorThumbs(); });
  box?.replaceChildren(intensity, ...(drawer.isConnected && !box.contains(drawer) ? [] : [drawer]));
  setCategory(app.category);
}
function stickerCategory(id) {
  app.stickerCat = id; markActive('sticker-categories', id);
  put('sticker-options', 'panel-sticker', list(getStickersByCategory(id)).map((s) => {
    const b = button('', () => Editor.addStickerLayer?.(s.id));
    b.append(el('img', { src: getStickerDataUrl(s.id), alt: pair(s)[1], title: pair(s)[1], width: 48, height: 48 }));
    return b;
  }));
}
function refreshPanels() {
  markActive('layout-options', app.layoutId); markActive('frame-options', app.frameId); markActive('filter-options', app.filterId);
  Templates.syncActiveTemplate?.();
}

const mountTemplates = () => {
  const box = $('panel-template');
  if (!box) return;
  Templates.mountTemplatesPanel?.(box, {
    getContext: () => ({ layoutId: app.layoutId, aspectRatio: app.aspect, frameId: app.frameId, filterId: app.filterId }),
    onApplied: ({ frameId, filterId } = {}) => {
      if (frameId) app.frameId = frameId;
      if (filterId) app.filterId = filterId;
      refreshPanels();
      syncNow();
    },
    onClear: () => { refreshPanels(); syncNow(); }
  });
};

function panels() {
  mountTemplates();
  put('layout-options', 'panel-layout', list(getAllLayouts()).map((l) => pick(l.id, short(pair(l)[1]), () => setLayout(l.id), l.id === app.layoutId)));

  const tint = el('input', { type: 'color', value: getState()?.frameColor || '#ffffff', oninput: (e) => setState({ frameColor: e.target.value }) });
  put('frame-options', 'panel-frame', [
    ...list(getAllFrames()).map(frameCard),
    field(L('Warna bingkai', 'Frame color'), tint),
    button(L('Reset Warna', 'Reset Color'), () => setState({ frameColor: '' }))
  ]);

  filterPanel(); editorThumbs();

  const cats = list(STICKER_CATEGORIES).map(pair);
  put('sticker-categories', 'panel-sticker', cats.map(([id, label]) => pick(id, label, () => stickerCategory(id))));
  if (cats[0]) stickerCategory(cats.some(([id]) => id === app.stickerCat) ? app.stickerCat : cats[0][0]);

  const color = el('input', { type: 'color', value: ink.outlineColor, onchange: (e) => { ink.outlineColor = e.target.value; restyle(); } });
  const width = el('input', { type: 'range', min: 0, max: 12, value: ink.outlineWidth, oninput: (e) => { ink.outlineWidth = Number(e.target.value); restyle(); } });
  const shadow = el('input', { type: 'checkbox', checked: ink.shadow, onchange: (e) => { ink.shadow = e.target.checked; restyle(); } });
  extra('panel-text')?.replaceChildren(
    field(L('Warna outline', 'Outline color'), color), field(L('Tebal outline', 'Outline width'), width), field(L('Bayangan', 'Shadow'), shadow),
    button(L('Cap tanggal', 'Date stamp'), () => addText(new Date().toLocaleDateString(getLang() === 'en' ? 'en-US' : 'id-ID'))),
    button('Watermark', () => addText('SnapLoop Booth', { opacity: 0.6 })));

  extra('panel-doodle')?.replaceChildren(
    button('Pen', () => { pen.mode = 'pen'; eraser = false; draw(); }),
    button('Neon', () => { pen.mode = 'neon'; eraser = false; draw(); }));
}

const canvas = async () => { syncNow(); await Editor.refreshEditorCanvas?.(); return Editor.composeFinalCanvas(undefined, undefined, { intensity: app.filterIntensity, filterIntensity: app.filterIntensity }); };
const quality = () => { const q = Number($('range-jpg-quality')?.value || 0.92); return q > 1 ? q / 100 : q; };
const MIME = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };
async function toBlob(out, format = 'png') {
  const value = await out;
  if (value instanceof Blob) return value;
  if (value?.blob) return value.blob;
  const target = value?.canvas || value;
  if (target?.getContext) return exportCanvasAsBlob(target, MIME[format] || format, quality());
  throw new Error('Export produced no file');
}
function save(blob, ext) {
  downloadBlob(blob, generateFilename('snaploop', ext));
  playSuccessChime(); emit('export:done', { ext });
}
const image = async (format) => save(await toBlob(canvas(), format), format);
async function print(pattern, fallback) {
  const preset = list(PRINT_PRESETS).find((p) => pattern.test(p.id))?.id || fallback;
  save(await toBlob(exportPrintPreset(await canvas(), preset, {})), 'png');
}
async function sheet() {
  const source = await canvas();
  let blob;
  try { blob = await exportPrintPreset(source, 'sheet', { double: true }); }
  catch (err) {
    if (err?.message !== 'UNKNOWN_PRESET') throw err;
    blob = await exportPrintPreset(source, '4r', {});
  }
  save(blob, 'jpg');
}
async function video() {
  if (!isLiveVideoSupported()) return toast(L('Live video tidak didukung browser ini.', 'Live video is not supported here.'));
  const media = Array.from({ length: total() }, (_, i) => app.clips[i] || shot(i)).filter(Boolean);
  const blob = await toBlob(exportLiveStripVideo(media, frameSpec(), { presetId: app.filterId, adjustments: app.adj, intensity: app.filterIntensity }, { layoutId: app.layoutId }));
  const preview = $('live-video-preview');
  if (preview) {
    if (preview.src?.startsWith('blob:')) URL.revokeObjectURL(preview.src);
    Object.assign(preview, { src: URL.createObjectURL(blob), controls: true, playsInline: true });
    show(preview, true);
  }
  save(blob, blob.type.includes('mp4') ? 'mp4' : 'webm');
}
async function share() {
  const blob = await toBlob(canvas());
  const name = generateFilename('snaploop', 'png');
  try {
    const result = await shareResultBlob(blob, name, { title: 'SnapLoop Booth' });
    if (result === false || result?.ok === false) downloadBlob(blob, name);
  } catch (err) { if (err?.name !== 'AbortError') downloadBlob(blob, name); }
}

async function history() {
  const box = $('history-list'); if (!box) return;
  const records = (await listSessionHistory()) || [];
  const items = records.map((r) => el('figure', {}, [
    el('img', { src: r.image || r.thumbnail || '', alt: '', width: 120 }),
    el('figcaption', { textContent: new Date(r.createdAt || Date.now()).toLocaleString() }),
    button(L('Unduh', 'Download'), async () => save(await (await fetch(r.image || r.thumbnail)).blob(), 'jpg')),
    button(L('Hapus', 'Delete'), async () => { await deleteSessionHistory(r.id); await history(); })
  ]));
  box.replaceChildren(...(items.length
    ? [...items, button(L('Hapus semua', 'Clear all'), async () => { await clearSessionHistory(); await history(); })]
    : [el('p', { textContent: L('Belum ada riwayat.', 'No history yet.') })]));
}
async function saveHistory() {
  const full = await canvas();
  const k = Math.min(1, 1080 / Math.max(full.width, full.height));
  const thumb = el('canvas', { width: Math.round(full.width * k), height: Math.round(full.height * k) });
  thumb.getContext('2d').drawImage(full, 0, 0, thumb.width, thumb.height);
  await saveSessionHistory({ id: String(Date.now()), createdAt: Date.now(), layoutId: app.layoutId, image: thumb.toDataURL('image/jpeg', 0.8) });
  toast(L('Tersimpan di riwayat.', 'Saved to history.'), 'success');
}
// samakan app.* dengan state setelah undo/redo
function pull() {
  const s = getState();
  Object.assign(app, { layoutId: s.layoutId, frameId: s.frameId, filterId: s.filterId, aspect: s.aspectId, adj: { ...DEFAULT_ADJUSTMENTS, ...s.filterAdjustments } });
  if ($('select-layout')) $('select-layout').value = app.layoutId;
  syncNow(); slots(); refreshPanels(); filterPanel(); editorThumbs();
}
function fillSelects() {
  fill('select-theme', list(THEME_LIST), document.documentElement.dataset.theme);
  fill('select-aspect', list(ASPECT_RATIOS), app.aspect);
  fill('select-layout', list(LAYOUT_PRESETS), app.layoutId);
  const presets = list(TIMER_PRESETS).map((x) => Number(x.value ?? x));
  fill('select-timer', [...presets.map((n) => ({ id: n, label: n + 's' })), { id: 'custom', label: tr('booth.custom', 'Custom') }], presets.includes(app.timer) ? app.timer : 'custom');
  if ($('input-timer-custom') && !presets.includes(app.timer)) $('input-timer-custom').value = app.timer;
  fill('select-flash-color', list(FLASH_COLORS).map((c) => ({ id: c.value, label: tr(c.labelKey, c.label || c.id) })), app.flashMode === 'off' ? 'none' : app.flashColor);
  if ($('input-timer-custom')) $('input-timer-custom').max = LIMITS.maxTimerSec;
}

const CSS_TEXT = `
:where(.live-layer){position:absolute;inset:0;pointer-events:none}
:where(#booth-quick-bar,.sheet-row){display:flex;gap:8px;align-items:center;flex-wrap:wrap}
:where(#booth-quick-bar){padding:8px;flex-wrap:nowrap;overflow-x:auto}
:where(.quick-pill){flex:none;min-height:40px;padding:0 12px;border-radius:999px;border:1px solid #8886;background:var(--surface,#fff);color:inherit}
:where(.quick-pill.active,#booth-sheet .active){outline:2px solid var(--accent,#ff4f9a)}
:where(#booth-sheet){position:fixed;left:0;right:0;bottom:0;z-index:60;max-height:60vh;overflow:auto;padding:16px 16px calc(16px + env(safe-area-inset-bottom));display:grid;gap:12px;background:var(--surface,#fff);color:var(--text,#222);border-radius:20px 20px 0 0;box-shadow:0 -8px 30px #0004}
#booth-sheet.hidden,#sticker-selection-bar.hidden{display:none}
:where(.swatch){width:36px;height:36px;border-radius:50%;border:1px solid #8888}
:where(.visual-card){display:inline-flex;flex-direction:column;align-items:center;gap:4px;width:72px;padding:4px;flex:none;border:2px solid transparent;border-radius:12px;background:none;color:inherit;font-size:11px}
:where(.visual-card.active){border-color:var(--accent,#ff4f9a)}
:where(.thumb){position:relative;display:block;width:60px;height:60px;overflow:hidden;border-radius:8px;isolation:isolate}
:where(.thumb img){width:100%;height:100%;object-fit:cover}
:where(.thumb-layer){position:absolute;inset:0}
:where(.card-label){max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
:where(.frame-swatch){display:flex;flex-direction:column;gap:4px;width:44px;height:60px;padding:6px 6px 10px;border:3px solid;border-radius:6px}
:where(.frame-swatch i){flex:1;background:currentColor;opacity:.25;border-radius:2px}
:where(#editor-panel-header){display:flex;justify-content:space-between;align-items:center;padding:6px 10px}
:where(#sticker-selection-bar){display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:6px}
@media (max-width:899px){#screen-editor[data-editor-view="hub"] :is(.editor-panels,#editor-panel-header){display:none}}
`;
function chrome() {
  document.head.append(el('style', { id: 'app-injected-style', textContent: CSS_TEXT }));
  const strip = document.querySelector('.control-strip');
  if (strip) {
    strip.classList.add('is-legacy', 'hidden'); strip.hidden = true;
    [...strip.children].forEach((n) => { if (!n.querySelector('#select-camera-device')) { n.hidden = true; n.classList.add('hidden'); } });
  }
  const panelsBox = document.querySelector('.editor-panels');
  let head = $('editor-panel-header');
  if (!head) { head = el('div', { id: 'editor-panel-header' }); panelsBox?.before(head); }
  const need = (id, tag, props) => { if (!$(id)) head.append(el(tag, { id, ...props })); };
  need('btn-editor-hub-back', 'button', { type: 'button', textContent: '← Menu', className: 'chip' });
  need('editor-panel-title', 'strong', {});
  need('btn-editor-panel-done', 'button', { type: 'button', textContent: '✓', className: 'chip' });

  let bar = $('sticker-selection-bar');
  if (!bar) { bar = el('div', { id: 'sticker-selection-bar', className: 'hidden', hidden: true }); document.querySelector('.editor-stage')?.append(bar); }
  const act = (name, text) => { if (!bar.querySelector(`[data-action="${name}"]`)) { const b = el('button', { type: 'button', className: 'chip', textContent: text }); b.dataset.action = name; bar.append(b); } };
  act('layer-flip', '⇋ Balik'); act('layer-dup', '⧉ Gandakan'); act('layer-center', '◎ Tengah'); act('layer-delete', '🗑 Hapus');
  const range = (id, label, min, max, step, value) => { if (!$(id)) bar.append(field(label, el('input', { id, type: 'range', min, max, step, value }))); };
  range('range-sel-scale', 'Ukuran', 0.2, 4, 0.05, 1); range('range-sel-rotate', 'Putar', -180, 180, 1, 0);
}
function wireSelection() {
  Editor.setSelectionChangeCallback?.((info) => {
    const bar = $('sticker-selection-bar');
    show(bar, Boolean(info));
    if (!info) return;
    const tf = Editor.getSelectedTransform?.() || info;
    if (Number.isFinite(tf.scale)) $('range-sel-scale').value = tf.scale;
    if (Number.isFinite(tf.rotation)) $('range-sel-rotate').value = tf.rotation;
  });
  $('range-sel-scale')?.addEventListener('input', (e) => Editor.setTransformDirect?.({ scale: Number(e.target.value) }));
  $('range-sel-rotate')?.addEventListener('input', (e) => Editor.setTransformDirect?.({ rotation: Number(e.target.value) }));
}

function wire() {
  click('btn-enter-booth', async () => { initAudio(); if (isGatePassed()) await booth(); else openGateModal(run(booth)); });
  click('btn-retry-permission', camera);
  change('select-camera-device', camera);
  change('select-aspect', (e) => setAspect(e.target.value));
  change('select-layout', (e) => setLayout(e.target.value));
  change('select-timer', (e) => { const custom = e.target.value === 'custom'; show($('input-timer-custom'), custom); if (!custom) setTimer(e.target.value); });
  change('input-timer-custom', (e) => setTimer(e.target.value));
  change('select-flash-color', (e) => setFlash(e.target.value === 'none' ? { flashMode: 'off' } : { flashColor: e.target.value, flashMode: app.flashMode === 'off' ? 'capture' : app.flashMode }));
  click('btn-toggle-audio', () => { setAudioEnabled(!isAudioEnabled()); toggle('btn-toggle-audio', isAudioEnabled()); persist({ audio: isAudioEnabled() }); });
  click('btn-toggle-burst', () => { app.burst = !app.burst; toggle('btn-toggle-burst', app.burst); quickBar(); });
  click('btn-toggle-live-video', () => { app.live = !app.live && isLiveVideoSupported(); toggle('btn-toggle-live-video', app.live); quickBar(); });
  click('btn-capture', capture);
  click('btn-torch', async () => {
    if (!torchOk()) return syncTorchButton();
    const want = !app.torch, res = await Flash.applyTorch?.(getActiveTrack(), want);
    app.torch = want && res?.ok !== false; toggle('btn-torch', app.torch);
  });
  click('btn-upload-gallery', () => $('input-gallery-files').click());
  change('input-gallery-files', gallery);
  click('btn-switch-cam', async () => { await torchOff(); await switchFacingMode($('camera-video')); syncTorchButton(); syncRing(); captureTinyThumb(); toggle('btn-mirror', isMirrorActive()); });
  click('btn-mirror', () => { setMirror(!isMirrorActive()); toggle('btn-mirror', isMirrorActive()); });
  click('btn-fullscreen', async () => {
    const root = document.documentElement;
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (root.requestFullscreen) await root.requestFullscreen();
    else toast(L('Di iPhone: Bagikan lalu Tambah ke Layar Utama.', 'On iPhone: Share, then Add to Home Screen.'));
  });
  click('btn-retake-all', () => { resetSession(); Templates.syncActiveTemplate?.(); app.stored.clear(); app.clips = []; app.retake = null; sync(); slots(); });
  click('btn-go-editor', editor);
  click('btn-back-landing', () => { app.burst = false; leaveBooth(); screen('landing'); });
  click('btn-back-booth', booth);
  const retake = async (i) => { app.retake = i; app.lastSelect = i; setState({ selectedSlotIndex: i }); await booth(); };
  Editor.setEditSlotCallback?.(run(retake));
  on('capture:slotRetake', run((p) => { const i = p?.index ?? p; if (Number.isInteger(i)) return retake(i); }));
  on('editor:dirty', (p) => { if (Number.isInteger(p?.selectedSlot)) app.lastSelect = p.selectedSlot; });
  click('btn-retake-slot', () => retake(app.lastSelect));
  click('btn-undo', async () => { if (await undo()) pull(); });
  click('btn-redo', async () => { if (await redo()) pull(); });
  click('btn-clear-doodle', () => Editor.clearDoodle?.());
  click('btn-upload-frame', () => $('input-frame-file').click());
  change('input-frame-file', (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    if (file.type !== 'image/png') return toast(L('Bingkai harus PNG.', 'Frame must be PNG.'));
    const reader = new FileReader();
    reader.onload = run(async () => { const f = await registerCustomFramePng(reader.result, file.name); app.frameId = f?.id || f; syncNow(); panels(); });
    reader.readAsDataURL(file); e.target.value = '';
  });
  tabs.forEach((t) => click('tab-' + t, () => openPanel(t)));
  click('btn-editor-hub-back', showHub); click('btn-editor-panel-done', showHub);
  click('btn-export-png', () => image('png'));
  click('btn-export-jpg', () => image('jpg'));
  click('btn-export-webp', () => image('webp'));
  click('btn-export-2r', () => print(/2r/i, '2r'));
  click('btn-export-4r', () => print(/4r/i, '4r'));
  click('btn-export-story', () => print(/story/i, 'story'));
  click('btn-export-square', () => print(/square/i, 'square'));
  click('btn-print-sheet', sheet);
  click('btn-export-thermal', async () => {
    const rawW = Number($('select-thermal-width')?.value) || 384;
    const widthPx = rawW === 58 ? 384 : rawW === 80 ? 576 : rawW;
    // thermal.js membaca widthMm, bukan width
    save(await toBlob(exportThermalPng(await canvas(), { width: widthPx, widthMm: widthPx === 576 ? 80 : 58, mode: $('select-thermal-mode')?.value })), 'png');
  });
  click('btn-export-video', video);
  click('btn-share-native', share);
  click('btn-save-history', saveHistory);
  actions('open-history', async () => { await history(); show($('history-drawer'), true); });
  actions('close-history', () => show($('history-drawer'), false));
  actions('text-add', () => addText($('input-text-content')?.value || 'SnapLoop'));
  actions('layer-forward', () => Editor.bringSelectedForward?.());
  actions('layer-backward', () => Editor.sendSelectedBackward?.());
  actions('layer-delete', () => Editor.deleteSelectedLayer?.());
  actions('layer-flip', () => Editor.flipSelectedHorizontal?.());
  actions('layer-dup', () => Editor.duplicateSelectedLayer?.());
  actions('layer-center', () => Editor.centerSelectedLayer?.());
  wireSelection();
  actions('doodle-eraser', () => { eraser = !eraser; draw(); });
  ['select-text-font', 'input-text-color', 'range-text-size'].forEach((id) => change(id, restyle));
  $('input-doodle-color')?.addEventListener('input', run((e) => { pen.color = e.target.value; eraser = false; draw(); }));
  $('range-doodle-size')?.addEventListener('input', run((e) => { pen.width = Number(e.target.value); draw(); }));
  change('select-theme', (e) => theme(e.target.value));
  click('btn-theme-cycle-landing', () => { const ids = list(THEME_LIST).map((t) => pair(t.value || t)[0]); theme(ids[(ids.indexOf(document.documentElement.dataset.theme) + 1) % ids.length]); });
  const language = async () => {
    await setLang(getLang() === 'id' ? 'en' : 'id'); persist({ lang: getLang() });
    applyDomTranslations(document); playClickSound(); Templates.setTemplatesLang?.(getLang()); fillSelects(); quickBar(); thumbnails(); if (app.editorReady) panels();
  };
  click('btn-lang-toggle', language); click('btn-lang-toggle-landing', language);
  window.addEventListener('pagehide', leaveBooth);
  window.addEventListener('pageshow', run(async (e) => { if (e.persisted && inBooth()) await booth(); }));
  on('state:changed', () => { stateTick++; });

  let prompt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; show($('pwa-banner'), true); show($('btn-install-pwa'), true); });
  const install = async () => {
    if (!prompt) return toast(L('Pakai menu browser: Tambah ke Layar Utama.', 'Use browser menu: Add to Home Screen.'));
    await prompt.prompt(); prompt = null;
    show($('pwa-banner'), false); show($('btn-install-pwa'), false);
  };
  click('btn-install-pwa', install);
  actions('install-pwa', install);
  actions('dismiss-pwa', () => show($('pwa-banner'), false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { show($('history-drawer'), false); closeSheet(); } });
}

function safety() {
  on('toast:show', (p) => {
    const node = el('div', { className: 'pb-toast toast ' + (p?.type || 'info'), role: 'status', textContent: String(p?.message ?? (p?.key ? t(p.key) : p)) });
    $('toast-container')?.append(node); setTimeout(() => node.remove(), 3200);
  });
  let last = 0;
  const report = (e) => {
    console.error('[SnapLoop]', e.reason || e.message);
    if (Date.now() - last > 4000) { last = Date.now(); toast('Ups, ada kendala / Something went wrong', 'error'); }
  };
  window.addEventListener('error', report);
  window.addEventListener('unhandledrejection', report);
}

async function init() {
  safety();
  const raw = (await loadPreferences()) || {};
  prefsCache = { ...raw, settings: { ...raw.settings } };
  const prefs = { ...raw, ...raw.settings };
  theme(prefs.theme || APP_CONFIG.defaultTheme);
  await initI18n();
  if (prefs.lang) await setLang(prefs.lang);
  applyDomTranslations(document);
  if (prefs.audio === false) setAudioEnabled(false);
  app.layoutId = COUNT[prefs.layoutId] ? prefs.layoutId : app.layoutId;
  app.aspect = prefs.aspect || app.aspect;
  const num = (v, min, max, def) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.min(max, Math.max(min, Number(v))) : def);
  app.timer = num(prefs.timerSec, 0, LIMITS.maxTimerSec, 0);
  app.flashMode = FLASH_MODES.some((m) => m.id === prefs.flashMode) ? prefs.flashMode : 'off';
  app.flashColor = /^#[0-9a-f]{6}$/i.test(prefs.flashColor) ? prefs.flashColor : app.flashColor;
  app.flashBrightness = num(prefs.flashBrightness, 40, 100, 95);
  app.filterIntensity = num(prefs.filterIntensity, 0, 100, 100);
  app.adj = { ...DEFAULT_ADJUSTMENTS };
  app.filterId = list(FILTER_PRESETS)[0]?.id || '';
  app.frameId = list(getAllFrames())[0]?.id || '';
  fillSelects();
  show($('input-timer-custom'), false);
  chrome(); wire(); sync(); resetSession(); slots(); quickBar(); screen('landing');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
