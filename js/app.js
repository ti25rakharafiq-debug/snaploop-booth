import { APP_CONFIG, LIMITS, LAYOUT_PRESETS, ASPECT_RATIOS, THEME_LIST, TIMER_PRESETS, FLASH_COLORS, PRINT_PRESETS } from './config.js';
import { on, emit } from './events.js';
import { getState, setState, resetSession, setSlotPhoto, getSlots, removeSlotPhoto, undo, redo } from './state.js';
import { initI18n, t, getLang, setLang, applyDomTranslations } from './i18n.js';
import { isGatePassed, openGateModal } from './gate.js';
import { loadPreferences, savePreferences, saveSessionHistory, listSessionHistory, deleteSessionHistory, clearSessionHistory } from './storage.js';
import { initAudio, playCountdownBeep, playShutterSound, playClickSound, playSuccessChime, setAudioEnabled, isAudioEnabled } from './audio.js';
import { triggerScreenFlash, applyTorch, isTorchSupported } from './flash.js';
import { listVideoDevices, startCamera, stopCamera, switchFacingMode, isMirrorActive, setMirror, setAspectRatio, captureVideoFrame, getActiveTrack, handleGalleryFiles } from './camera.js';
import { FILTER_PRESETS, DEFAULT_ADJUSTMENTS, buildCssFilterString, renderFilterThumbnail } from './filters.js';
import { getAllLayouts } from './layouts.js';
import { getAllFrames, getFrameById, registerCustomFramePng } from './frames.js';
import { STICKER_CATEGORIES, getStickersByCategory, getStickerDataUrl } from './stickers.js';
import { initEditorCanvas, refreshEditorCanvas, addStickerLayer, addTextLayer, updateSelectedLayer, deleteSelectedLayer, bringSelectedForward, sendSelectedBackward, setDoodleMode, clearDoodle, setEditSlotCallback, composeFinalCanvas } from './editor.js';
import { isLiveVideoSupported, startLiveClipBuffer, stopLiveClipBuffer, exportLiveStripVideo } from './live-video.js';
import { exportCanvasAsBlob, exportPrintPreset, downloadBlob, generateFilename } from './export.js';
import { exportThermalPng } from './thermal.js';
import { shareResultBlob } from './share.js';

const $ = (id) => document.getElementById(id);
const COUNT = { single: 1, 'polaroid-1': 1, 'strip-1x2': 2, 'strip-1x3': 3, 'strip-3x1-wide': 3, 'strip-1x4': 4, 'grid-2x2': 4, 'grid-2x3': 6 };
const app = { layoutId: APP_CONFIG.defaultLayout, aspect: APP_CONFIG.defaultAspect, filterId: '', frameId: '', adj: {}, timer: APP_CONFIG.defaultTimerSec, flash: APP_CONFIG.defaultFlashColor, burst: false, live: false, torch: false, fill: false, retake: null, busy: false, editorReady: false, clips: [], lastSelect: 0 };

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
const sync = () => {
  setState({ layoutId: app.layoutId, aspectRatio: app.aspect, filterId: app.filterId, adjustments: { ...app.adj }, frameId: app.frameId });
  const video = $('camera-video');
  if (video) video.style.filter = buildCssFilterString(app.filterId, app.adj);
  if (app.editorReady) refreshEditorCanvas();
};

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

function thumbnails() {
  const box = $('filter-strip-booth'), video = $('camera-video'); if (!box) return;
  const source = video?.videoWidth ? video : el('canvas', { width: 80, height: 60 });
  box.replaceChildren(...list(FILTER_PRESETS).map((f) => {
    const b = button(pair(f)[1], () => { app.filterId = f.id; sync(); thumbnails(); }, app.filterId === f.id);
    const out = renderFilterThumbnail(source, f.id);
    if (typeof out === 'string') b.prepend(el('img', { src: out, alt: '', width: 56 }));
    else if (out instanceof Node) b.prepend(out);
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
  app.torch = app.fill = false;
  toggle('btn-torch', false);
  toggle('btn-mirror', isMirrorActive());
  const devices = await listVideoDevices();
  fill('select-camera-device', devices.map((d, i) => ({ id: d.deviceId, label: d.label || 'Camera ' + (i + 1) })), getActiveTrack()?.getSettings?.().deviceId);
  emit('camera:ready');
  setTimeout(run(thumbnails), 500);
}

async function booth() {
  screen('booth'); slots(); thumbnails();
  if (!getActiveTrack() || getActiveTrack().readyState === 'ended') await camera();
}

function editor() {
  if (!Array.from({ length: total() }, (_, i) => shot(i)).some(Boolean)) return toast(L('Ambil atau unggah foto dulu.', 'Take or upload a photo first.'));
  app.retake = null;
  stopCamera();
  screen('editor');
  if (!app.editorReady) { initEditorCanvas($('editor-canvas'), $('editor-interaction-layer')); app.editorReady = true; }
  sync(); panels(); tab('layout');
  requestAnimationFrame(() => refreshEditorCanvas());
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
  if (!app.torch) {
    const color = /^#[0-9a-f]{6}$/i.test(app.flash) ? app.flash : app.fill ? '#ffffff' : null;
    if (color) triggerScreenFlash(color, 250);
    await new Promise((r) => setTimeout(r, 120));
  }
  playShutterSound();
  $('btn-capture')?.animate?.([{ transform: 'scale(.85)' }, { transform: 'scale(1)' }], 200);
  const frame = await captureVideoFrame(video, { mirror: isMirrorActive(), aspectId: app.aspect, aspectRatio: app.aspect });
  const dataUrl = frame?.toDataURL ? frame.toDataURL('image/png') : src(frame);
  if (!dataUrl) throw new Error('Empty frame');
  app.clips[index] = live ? await stopLiveClipBuffer() : undefined;
  setSlotPhoto(index, dataUrl, { at: Date.now() });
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
    app.clips[i] = undefined; app.retake = null;
  }
  event.target.value = ''; slots(); editor();
}

const tabs = ['layout', 'frame', 'filter', 'sticker', 'text', 'doodle', 'export'];
const pen = { mode: 'pen', color: '#ff4f9a', width: 8 };
let eraser = false;
const draw = () => {
  document.querySelector('[data-action="doodle-eraser"]')?.setAttribute('aria-pressed', String(eraser));
  setDoodleMode(true, { ...pen, mode: eraser ? 'eraser' : pen.mode });
};
function tab(name) {
  tabs.forEach((id) => {
    show($('panel-' + id), id === name);
    $('tab-' + id)?.classList.toggle('active', id === name);
    $('tab-' + id)?.setAttribute('aria-selected', String(id === name));
  });
  if (name === 'doodle') draw(); else setDoodleMode(false, {});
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
const restyle = () => updateSelectedLayer(style());
const addText = (value, more) => value?.trim() && addTextLayer({ text: value.trim(), ...style(), ...more });
const NAMES = {
  brightness: ['Kecerahan', 'Brightness'], contrast: ['Kontras', 'Contrast'], saturation: ['Saturasi', 'Saturation'],
  warmth: ['Kehangatan', 'Warmth'], tint: ['Rona', 'Tint'], tintGreen: ['Rona hijau', 'Green tint'], blur: ['Buram', 'Blur'],
  sharpness: ['Ketajaman', 'Sharpness'], clarity: ['Kejernihan', 'Clarity'], vignette: ['Vinyet', 'Vignette'],
  grain: ['Bintik film', 'Grain'], fade: ['Pudar', 'Fade'], glow: ['Pendar', 'Glow'], sepia: ['Sepia', 'Sepia'], grayscale: ['Hitam putih', 'Grayscale']
};

function setLayout(id) {
  app.layoutId = id; app.retake = null; persist({ layoutId: id });
  for (let i = total(); i < (getSlots()?.length || 0); i++) if (shot(i)) removeSlotPhoto(i);
  if ($('select-layout')) $('select-layout').value = id;
  sync(); slots();
}

function panels() {
  put('layout-options', 'panel-layout', list(getAllLayouts()).map((l) => button(pair(l)[1], () => {
    const used = (getSlots() || []).reduce((n, p, i) => (src(p) ? i + 1 : n), 0);
    if ((COUNT[l.id] || 1) < used) toast(L('Foto di slot berlebih dilepas.', 'Extra photos were removed.'));
    setLayout(l.id); panels();
  }, l.id === app.layoutId)));

  const tint = el('input', { type: 'color', value: getState()?.frameColor || '#ffffff', oninput: (e) => { setState({ frameColor: e.target.value }); refreshEditorCanvas(); } });
  put('frame-options', 'panel-frame', [
    ...list(getAllFrames()).map((f) => button(pair(f)[1], () => { app.frameId = f.id; sync(); panels(); }, f.id === app.frameId)),
    field(L('Warna bingkai', 'Frame color'), tint),
    button(L('Reset Warna Bingkai', 'Reset Frame Color'), () => { setState({ frameColor: '' }); refreshEditorCanvas(); panels(); })
  ]);

  put('filter-options', 'panel-filter', list(FILTER_PRESETS).map((f) => button(pair(f)[1], () => { app.filterId = f.id; sync(); panels(); }, f.id === app.filterId)));
  document.querySelectorAll('#panel-filter > label.control').forEach((n) => show(n, false));
  const sliders = Object.entries(DEFAULT_ADJUSTMENTS).map(([key, def]) => {
    const bipolar = ['brightness', 'contrast', 'saturation', 'warmth', 'tint', 'tintGreen', 'clarity'].includes(key);
    const [min, max, step] = def === 100 ? [0, 200, 1] : def === 1 ? [0, 2, 0.01] : [bipolar ? -100 : 0, key === 'blur' ? 20 : 100, 1];
    const name = tr('adjust.' + key, NAMES[key] ? L(...NAMES[key]) : key);
    return field(name, el('input', { type: 'range', min, max, step, value: app.adj[key] ?? def, oninput: (e) => { app.adj[key] = Number(e.target.value); sync(); } }));
  });
  extra('panel-filter')?.replaceChildren(...sliders, button('Reset', () => { app.adj = { ...DEFAULT_ADJUSTMENTS }; sync(); panels(); }));

  const category = (id) => put('sticker-options', 'panel-sticker', list(getStickersByCategory(id)).map((s) => {
    const b = button('', () => addStickerLayer(s.id));
    b.append(el('img', { src: getStickerDataUrl(s.id), alt: pair(s)[1], title: pair(s)[1], width: 48, height: 48 }));
    return b;
  }));
  const cats = list(STICKER_CATEGORIES).map(pair);
  put('sticker-categories', 'panel-sticker', cats.map(([id, label]) => button(label, () => category(id))));
  if (cats[0]) category(cats[0][0]);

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

const canvas = async () => { await refreshEditorCanvas(); return composeFinalCanvas(undefined, undefined, {}); };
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
  const blob = await toBlob(exportLiveStripVideo(media, frameSpec(), { presetId: app.filterId, adjustments: app.adj }, { layoutId: app.layoutId }));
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
  sync(); slots(); panels();
}
function fillSelects() {
  fill('select-theme', list(THEME_LIST), document.documentElement.dataset.theme);
  fill('select-aspect', list(ASPECT_RATIOS), app.aspect);
  fill('select-layout', list(LAYOUT_PRESETS), app.layoutId);
  const presets = list(TIMER_PRESETS).map((x) => Number(x.value ?? x));
  fill('select-timer', [...presets.map((n) => ({ id: n, label: n + 's' })), { id: 'custom', label: tr('booth.custom', 'Custom') }], presets.includes(app.timer) ? app.timer : 'custom');
  fill('select-flash-color', list(FLASH_COLORS).map((c) => ({ id: c.value, label: tr(c.labelKey, c.label || c.id) })), app.flash);
  if ($('input-timer-custom')) $('input-timer-custom').max = LIMITS.maxTimerSec;
}

function wire() {
  click('btn-enter-booth', async () => { initAudio(); if (isGatePassed()) await booth(); else openGateModal(run(booth)); });
  click('btn-retry-permission', camera);
  change('select-camera-device', camera);
  change('select-aspect', async (e) => { app.aspect = e.target.value; await setAspectRatio(app.aspect); persist({ aspect: app.aspect }); sync(); });
  change('select-layout', (e) => setLayout(e.target.value));
  change('select-timer', (e) => { show($('input-timer-custom'), e.target.value === 'custom'); app.timer = Math.min(LIMITS.maxTimerSec, Number(e.target.value === 'custom' ? $('input-timer-custom').value : e.target.value) || 0); });
  change('input-timer-custom', (e) => { app.timer = Math.min(LIMITS.maxTimerSec, Math.max(0, Number(e.target.value) || 0)); });
  change('select-flash-color', (e) => { app.flash = e.target.value; });
  click('btn-toggle-audio', () => { setAudioEnabled(!isAudioEnabled()); toggle('btn-toggle-audio', isAudioEnabled()); persist({ audio: isAudioEnabled() }); });
  click('btn-toggle-burst', () => { app.burst = !app.burst; toggle('btn-toggle-burst', app.burst); });
  click('btn-toggle-live-video', () => { app.live = !app.live && isLiveVideoSupported(); toggle('btn-toggle-live-video', app.live); });
  click('btn-capture', capture);
  click('btn-torch', async () => {
    const track = getActiveTrack(), want = !(app.torch || app.fill);
    const hardware = track && isTorchSupported(track);
    if (hardware) await applyTorch(track, want);
    app.torch = Boolean(hardware && want); app.fill = Boolean(!hardware && want);
    toggle('btn-torch', want);
    if (app.fill) { triggerScreenFlash('#ffffff', 300); toast(L('Torch tidak tersedia, pakai flash layar.', 'No torch, using screen flash.')); }
  });
  click('btn-upload-gallery', () => $('input-gallery-files').click());
  change('input-gallery-files', gallery);
  click('btn-switch-cam', async () => { await switchFacingMode($('camera-video')); app.torch = app.fill = false; toggle('btn-torch', false); toggle('btn-mirror', isMirrorActive()); });
  click('btn-mirror', () => { setMirror(!isMirrorActive()); toggle('btn-mirror', isMirrorActive()); });
  click('btn-fullscreen', async () => {
    const root = document.documentElement;
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (root.requestFullscreen) await root.requestFullscreen();
    else toast(L('Di iPhone: Bagikan lalu Tambah ke Layar Utama.', 'On iPhone: Share, then Add to Home Screen.'));
  });
  click('btn-retake-all', () => { resetSession(); app.clips = []; app.retake = null; sync(); slots(); });
  click('btn-go-editor', editor);
  click('btn-back-landing', () => { app.burst = false; stopCamera(); screen('landing'); });
  click('btn-back-booth', booth);
  const retake = async (i) => { app.retake = i; app.lastSelect = i; setState({ selectedSlotIndex: i }); await booth(); };
  setEditSlotCallback(run(retake));
  on('capture:slotRetake', run((p) => { const i = p?.index ?? p; if (Number.isInteger(i)) return retake(i); }));
  on('editor:dirty', (p) => { if (Number.isInteger(p?.selectedSlot)) app.lastSelect = p.selectedSlot; });
  click('btn-retake-slot', () => retake(app.lastSelect));
  click('btn-undo', async () => { if (await undo()) pull(); });
  click('btn-redo', async () => { if (await redo()) pull(); });
  click('btn-clear-doodle', clearDoodle);
  click('btn-upload-frame', () => $('input-frame-file').click());
  change('input-frame-file', (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    if (file.type !== 'image/png') return toast(L('Bingkai harus PNG.', 'Frame must be PNG.'));
    const reader = new FileReader();
    reader.onload = run(async () => { const f = await registerCustomFramePng(reader.result, file.name); app.frameId = f?.id || f; sync(); panels(); });
    reader.readAsDataURL(file); e.target.value = '';
  });
  tabs.forEach((t) => click('tab-' + t, () => tab(t)));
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
  actions('layer-forward', bringSelectedForward);
  actions('layer-backward', sendSelectedBackward);
  actions('layer-delete', deleteSelectedLayer);
  actions('doodle-eraser', () => { eraser = !eraser; draw(); });
  ['select-text-font', 'input-text-color', 'range-text-size'].forEach((id) => change(id, restyle));
  $('input-doodle-color')?.addEventListener('input', run((e) => { pen.color = e.target.value; eraser = false; draw(); }));
  $('range-doodle-size')?.addEventListener('input', run((e) => { pen.width = Number(e.target.value); draw(); }));
  change('select-theme', (e) => theme(e.target.value));
  click('btn-theme-cycle-landing', () => { const ids = list(THEME_LIST).map((t) => pair(t.value || t)[0]); theme(ids[(ids.indexOf(document.documentElement.dataset.theme) + 1) % ids.length]); });
  const language = async () => {
    await setLang(getLang() === 'id' ? 'en' : 'id'); persist({ lang: getLang() });
    applyDomTranslations(document); playClickSound(); fillSelects(); if (app.editorReady) panels();
  };
  click('btn-lang-toggle', language); click('btn-lang-toggle-landing', language);
  window.addEventListener('pagehide', () => stopCamera());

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
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') show($('history-drawer'), false); });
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
  app.adj = { ...DEFAULT_ADJUSTMENTS };
  app.filterId = list(FILTER_PRESETS)[0]?.id || '';
  app.frameId = list(getAllFrames())[0]?.id || '';
  fillSelects();
  show($('input-timer-custom'), false);
  wire(); sync(); resetSession(); slots(); screen('landing');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
