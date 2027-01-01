// SnapLoop Booth - editor kanvas (Layer 2)
import * as Config from './config.js';
import * as Events from './events.js';
import * as Store from './state.js';
import * as Filters from './filters.js';
import * as Layouts from './layouts.js';
import * as Frames from './frames.js';
import * as Stickers from './stickers.js';

const REF = 400; // ukuran teks/kuas dihitung relatif terhadap lebar 400 unit
const FONTS = {
  sans: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
  rounded: 'ui-rounded, "SF Pro Rounded", "Nunito", "Varela Round", "Arial Rounded MT Bold", sans-serif',
  serif: '"Playfair Display", Georgia, "Times New Roman", serif',
  cursive: '"Dancing Script", "Snell Roundhand", "Segoe Script", "Brush Script MT", cursive',
  mono: '"Space Mono", ui-monospace, Menlo, Consolas, "Courier New", monospace'
};
const ALIAS = { handwriting: 'cursive', script: 'cursive', editorial: 'serif', retro: 'mono', monospace: 'mono', 'sans-serif': 'sans' };

let canvas = null;
let layer = null;
let uiCanvas = null;
let geo = { width: 1200, height: 1600, slots: [] };
let base = null;
let baseKey = '';
let wantedKey = '';
let selectedId = null;
let slotCallback = null;
let frameRequest = 0;
let historyTimer = 0;
let idCounter = 0;
let gesture = null;
let live = null;
let stroke = null;
let lastParentWidth = 0;
const pointers = new Map();
const imageCache = new Map();
let doodleBuffer = null;
const stickerCache = new Map();
const doodle = { active: false, color: '#ff4f8b', width: 8, mode: 'pen', opacity: 1 };

/* ---------- util ---------- */
const state = () => (Store.getState ? Store.getState() : null) || {};
const uid = (p) => `${p}-${Date.now().toString(36)}-${(++idCounter).toString(36)}`;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const makeCanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};
const emit = (name, payload) => { if (Events.emit) Events.emit(name, payload); };
const measureCtx = makeCanvas(2, 2).getContext('2d');

function overlays() {
  const list = state().overlays;
  return Array.isArray(list) ? list : [];
}
function merged(o) {
  return live && live.id === o.id ? { ...o, ...live.patch } : o;
}
function objects() {
  return overlays()
    .filter((o) => o && (o.type === 'sticker' || o.type === 'text'))
    .map(merged)
    .sort((a, b) => (a.z || 0) - (b.z || 0));
}
const strokes = () => overlays().filter((o) => o && o.type === 'doodle');
const selected = () => objects().find((o) => o.id === selectedId) || null;

function commitHistory() {
  clearTimeout(historyTimer);
  historyTimer = 0;
  if (Store.pushHistory) Store.pushHistory();
  emit('editor:dirty', { source: 'editor' });
}
function commitHistoryLater() {
  clearTimeout(historyTimer);
  historyTimer = setTimeout(commitHistory, 350);
}
function flushHistory() {
  if (historyTimer) commitHistory();
}

function loadImage(src) {
  if (!src) return Promise.resolve(null);
  if (!imageCache.has(src)) {
    imageCache.set(src, new Promise((resolve) => {
      const img = new Image();
      if (!/^(data|blob):/.test(src)) img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => { imageCache.delete(src); resolve(null); };
      img.src = src;
    }));
    if (imageCache.size > 40) imageCache.delete(imageCache.keys().next().value);
  }
  return imageCache.get(src);
}

async function loadSticker(id) {
  if (stickerCache.has(id)) return stickerCache.get(id);
  try {
    const img = await Stickers.loadStickerImage(id);
    if (img) stickerCache.set(id, img);
    return img || null;
  } catch (err) {
    console.warn('[editor] stiker gagal dimuat', id, err);
    return null;
  }
}
const loadAllStickers = () => Promise.all(objects().filter((o) => o.type === 'sticker').map((o) => loadSticker(o.stickerId)));

/* ---------- konfigurasi komposisi ---------- */
function readFlag(s, opts, keys) {
  for (const source of [opts, s, s.settings, s.options]) {
    if (!source) continue;
    for (const k of keys) if (source[k] !== undefined) return source[k];
  }
  return false;
}

function context(opts = {}) {
  const s = state();
  const layoutId = s.layoutId || (s.layout && s.layout.id) || s.layout || 'strip-1x3';
  const aspectRatio = s.aspectRatio || s.aspect || s.aspectId || '4:3';
  const frameId = s.frameId || (s.frame && s.frame.id) || s.frame;
  const frame = (typeof frameId === 'string' && Frames.getFrameById && Frames.getFrameById(frameId))
    || (typeof s.frame === 'object' && s.frame) || (Frames.FRAME_PRESETS && Object.values(Frames.FRAME_PRESETS)[0]) || {};
  const presetId = s.filterId || s.filterPresetId || (s.filter && (s.filter.presetId || s.filter.id)) || s.filter || 'none';
  const adj = s.adjustments || (s.filter && s.filter.adjustments) || Filters.DEFAULT_ADJUSTMENTS || {};
  const slots = (Store.getSlots ? Store.getSlots() : s.slots) || [];
  const custom = frame.dataUrl || frame.src || frame.url || frame.png || frame.imageUrl
    || s.customFramePng || s.customFrameDataUrl || null;
  return {
    layoutId, aspectRatio, frameId: frame.id || frameId, custom, slots,
    frame: s.frameColor ? { ...frame, customColorOverride: s.frameColor } : frame,
    frameColor: s.frameColor || '',
    filter: { id: presetId, presetId, adjustments: adj, adj },
    date: readFlag(s, opts, ['dateStamp', 'showDateStamp', 'showDate']),
    mark: readFlag(s, opts, ['watermark', 'showWatermark'])
  };
}

function geometry(cfg) {
  const preset = (Layouts.getLayoutById && Layouts.getLayoutById(cfg.layoutId)) || {};
  let g = {};
  try {
    g = Layouts.computeCanvasGeometry(cfg.layoutId, { aspectRatio: cfg.aspectRatio, aspect: cfg.aspectRatio, frame: cfg.frame, frameSpec: cfg.frame }) || {};
  } catch (err) {
    console.warn('[editor] geometri gagal', err);
  }
  const width = g.width || g.canvasWidth || 1200;
  const height = g.height || g.canvasHeight || 1600;
  const slots = g.slots || g.rects || g.slotRects || preset.slots || [];
  return { ...preset, ...g, width, height, slots };
}

function slotRects(g) {
  return (Array.isArray(g.slots) ? g.slots : []).map((r) => {
    let x = r.x || 0, y = r.y || 0, w = r.width ?? r.w ?? 0, h = r.height ?? r.h ?? 0;
    if (w <= 1.001 && h <= 1.001) { x *= g.width; w *= g.width; y *= g.height; h *= g.height; }
    return { x, y, w, h };
  });
}

async function loadPhotos(slots) {
  return Promise.all(Array.from(slots, async (slot) => {
    const src = typeof slot === 'string' ? slot : slot && (slot.dataUrl || slot.src || slot.photo || slot.url);
    if (!src) return null;
    const img = await loadImage(src);
    if (img) { img.dataUrl = src; img.meta = (slot && slot.meta) || {}; }
    return img;
  }));
}

function drawBackground(ctx, w, h, frame) {
  ctx.save();
  ctx.fillStyle = frame.customColorOverride || (typeof frame.background === 'string' ? frame.background : frame.background?.color) || frame.bgColor || '#ffffff';
  ctx.fillRect(0, 0, w, h);
  if (Frames.drawFrameBackground) Frames.drawFrameBackground(ctx, w, h, frame);
  ctx.restore();
}

function drawStamps(ctx, g, cfg) {
  if (!cfg.date && !cfg.mark) return;
  const size = g.width * 0.028;
  const pad = g.width * 0.025;
  const name = (Config.APP_CONFIG && (Config.APP_CONFIG.name || Config.APP_CONFIG.appName)) || 'SnapLoop Booth';
  ctx.save();
  ctx.font = `700 ${size}px ${FONTS.mono}`;
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.18;
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.fillStyle = '#ffffff';
  const put = (text, x, align) => {
    ctx.textAlign = align;
    ctx.strokeText(text, x, g.height - pad);
    ctx.fillText(text, x, g.height - pad);
  };
  if (cfg.date) {
    const d = new Date();
    const two = (n) => String(n).padStart(2, '0');
    put(typeof cfg.date === 'string' ? cfg.date : `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}`, pad, 'left');
  }
  if (cfg.mark) put(typeof cfg.mark === 'string' ? cfg.mark : name, g.width - pad, 'right');
  ctx.restore();
}

// Lapisan 1-4 digambar dalam koordinat geometri; k = skala ke piksel
async function renderBase(cfg, g, k) {
  const c = makeCanvas(g.width * k, g.height * k);
  const ctx = c.getContext('2d');
  ctx.setTransform(c.width / g.width, 0, 0, c.height / g.height, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  const [photos, customImg] = await Promise.all([loadPhotos(cfg.slots), loadImage(cfg.custom)]);
  drawBackground(ctx, g.width, g.height, cfg.frame);
  ctx.save();
  await Layouts.drawPhotosIntoLayout(ctx, photos, g, cfg.frame, cfg.filter);
  ctx.restore();
  ctx.save();
  if (Frames.drawFrameForeground) await Frames.drawFrameForeground(ctx, g.width, g.height, cfg.frame, customImg);
  ctx.restore();
  drawStamps(ctx, g, cfg);
  return c;
}

/* ---------- objek: stiker & teks ---------- */
function fontFor(o, px) {
  const key = ALIAS[o.fontFamily] || o.fontFamily || 'sans';
  return `${o.italic ? 'italic ' : ''}${o.bold ? '700 ' : '400 '}${px}px ${FONTS[key] || key}`;
}

function metrics(o, g) {
  const unit = (g.width / REF) * (o.scale || 1);
  if (o.type === 'sticker') {
    const img = stickerCache.get(o.stickerId);
    const ratio = img && img.width && img.height ? img.height / img.width : 1;
    const w = Math.min(g.width * 0.24, g.height * 0.24) * (o.scale || 1);
    return { w, h: w * ratio, unit };
  }
  const px = (o.size || 32) * unit;
  const lines = String(o.text || ' ').split('\n');
  measureCtx.font = fontFor(o, px);
  const textWidth = Math.max(px * 0.5, ...lines.map((l) => measureCtx.measureText(l).width));
  return { w: textWidth + px * 0.8, h: lines.length * px * 1.22 + px * 0.35, px, lines, textWidth, unit };
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawObject(ctx, o, g) {
  const m = metrics(o, g);
  const k = ctx.getTransform().a; // shadow tidak ikut transform
  ctx.save();
  ctx.translate(o.x * g.width, o.y * g.height);
  ctx.rotate(((o.rotation || 0) * Math.PI) / 180);
  ctx.globalAlpha = o.opacity ?? 1;
  if (o.type === 'sticker') {
    const img = stickerCache.get(o.stickerId);
    if (img) ctx.drawImage(img, -m.w / 2, -m.h / 2, m.w, m.h);
    ctx.restore();
    return;
  }
  const setShadow = (on) => {
    ctx.shadowColor = on ? 'rgba(0,0,0,0.45)' : 'transparent';
    ctx.shadowBlur = on ? m.px * 0.14 * k : 0;
    ctx.shadowOffsetX = ctx.shadowOffsetY = on ? m.px * 0.07 * k : 0;
  };
  if (o.bgPillColor) {
    setShadow(o.shadow);
    ctx.fillStyle = o.bgPillColor;
    roundedRect(ctx, -m.w / 2, -m.h / 2, m.w, m.h, Math.min(m.h / 2, m.px * 0.75));
    ctx.fill();
    setShadow(false);
  }
  const align = o.align || 'center';
  const x = align === 'left' ? -m.textWidth / 2 : align === 'right' ? m.textWidth / 2 : 0;
  ctx.font = fontFor(o, m.px);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  m.lines.forEach((line, i) => {
    const y = (i - (m.lines.length - 1) / 2) * m.px * 1.22;
    const outline = (o.outlineWidth ?? o.strokeWidth ?? 0) * m.unit;
    setShadow(o.shadow && !o.bgPillColor);
    if (outline > 0) {
      ctx.strokeStyle = o.outlineColor ?? o.strokeColor ?? '#000000';
      ctx.lineWidth = outline * 2;
      ctx.strokeText(line, x, y);
      setShadow(false);
    }
    ctx.fillStyle = o.color || '#ffffff';
    ctx.fillText(line, x, y);
    setShadow(false);
  });
  ctx.restore();
}

/* ---------- doodle ---------- */
function drawStroke(ctx, s, g) {
  const pts = s.points || [];
  if (!pts.length) return;
  const width = s.width * g.width * (s.mode === 'marker' ? 1.8 : 1);
  const k = ctx.getTransform().a;
  ctx.save();
  ctx.lineCap = s.mode === 'marker' ? 'square' : 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = width;
  ctx.strokeStyle = s.color;
  ctx.globalAlpha = (s.opacity ?? 1) * (s.mode === 'marker' ? 0.55 : 1);
  if (s.mode === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#000000';
  }
  if (s.mode === 'dashed') ctx.setLineDash([width * 1.8, width * 1.8]);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0] * g.width, pts[0][1] * g.height);
    if (pts.length === 1) ctx.lineTo(pts[0][0] * g.width + 0.01, pts[0][1] * g.height);
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1];
      const [bx, by] = pts[i];
      ctx.quadraticCurveTo(ax * g.width, ay * g.height, ((ax + bx) / 2) * g.width, ((ay + by) / 2) * g.height);
    }
    const last = pts[pts.length - 1];
    if (pts.length > 1) ctx.lineTo(last[0] * g.width, last[1] * g.height);
    ctx.stroke();
  };
  if (s.mode === 'neon') {
    ctx.shadowColor = s.color;
    ctx.shadowBlur = width * 1.6 * k;
    path();
    path();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = width * 0.4;
  }
  path();
  ctx.restore();
}

// Lapisan 5-6; doodle di kanvas terpisah agar eraser tidak menyentuh foto
function drawTopLayers(ctx, g, extraStroke) {
  objects().forEach((o) => drawObject(ctx, o, g));
  const all = extraStroke ? [...strokes(), extraStroke] : strokes();
  if (!all.length) return;
  const off = doodleBuffer || (doodleBuffer = makeCanvas(1, 1));
  if (off.width !== ctx.canvas.width || off.height !== ctx.canvas.height) {
    off.width = ctx.canvas.width;
    off.height = ctx.canvas.height;
  }
  const dctx = off.getContext('2d');
  dctx.setTransform(1, 0, 0, 1, 0, 0);
  dctx.clearRect(0, 0, off.width, off.height);
  dctx.setTransform(ctx.getTransform());
  all.forEach((s) => drawStroke(dctx, s, g));
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(off, 0, 0);
  ctx.restore();
}

/* ---------- preview ---------- */
function fitPreview(g) {
  const parent = canvas.parentElement;
  let maxW = 360;
  if (parent && parent.clientWidth) {
    if (parent.style.width !== '100%') parent.style.width = '100%';
    const cs = getComputedStyle(parent);
    maxW = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    lastParentWidth = parent.clientWidth;
  }
  const maxH = Math.max(240, window.innerHeight * 0.65);
  const scale = Math.min(maxW / g.width, maxH / g.height);
  return { w: Math.max(1, g.width * scale), h: Math.max(1, g.height * scale) };
}

function syncSize(g) {
  const { w, h } = fitPreview(g);
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  Object.assign(layer.style, {
    position: 'absolute', left: `${canvas.offsetLeft}px`, top: `${canvas.offsetTop}px`,
    width: `${w}px`, height: `${h}px`
  });
  const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
  [canvas, uiCanvas].forEach((c) => {
    if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
  });
  return pw / g.width;
}

const viewScale = () => (uiCanvas.getBoundingClientRect().width || geo.width) / geo.width;

function corners(o) {
  const m = metrics(o, geo);
  const a = ((o.rotation || 0) * Math.PI) / 180;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => {
    const x = (sx * m.w) / 2, y = (sy * m.h) / 2;
    return {
      x: o.x * geo.width + x * Math.cos(a) - y * Math.sin(a),
      y: o.y * geo.height + x * Math.sin(a) + y * Math.cos(a)
    };
  });
}

function drawHandles() {
  const ctx = uiCanvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, uiCanvas.width, uiCanvas.height);
  const o = !doodle.active && selected();
  if (!o) return;
  ctx.setTransform(uiCanvas.width / geo.width, 0, 0, uiCanvas.height / geo.height, 0, 0);
  const unit = 1 / viewScale();
  const pts = corners(o);
  ctx.lineWidth = 2 * unit;
  ctx.strokeStyle = '#2f80ff';
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.stroke();
  pts.forEach((p, i) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, (i === 0 ? 11 : 8) * unit, 0, Math.PI * 2);
    ctx.fillStyle = i === 0 ? '#ff3b5c' : '#ffffff';
    ctx.fill();
    ctx.stroke();
    if (i === 0) {
      const d = 4 * unit;
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(p.x - d, p.y - d); ctx.lineTo(p.x + d, p.y + d);
      ctx.moveTo(p.x + d, p.y - d); ctx.lineTo(p.x - d, p.y + d);
      ctx.stroke();
      ctx.restore();
    }
  });
}

function paint() {
  if (!canvas || !base) return;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(base, 0, 0, canvas.width, canvas.height);
  ctx.setTransform(canvas.width / geo.width, 0, 0, canvas.height / geo.height, 0, 0);
  drawTopLayers(ctx, geo, stroke);
  drawHandles();
}

function requestPaint() {
  if (frameRequest) return;
  frameRequest = requestAnimationFrame(() => { frameRequest = 0; paint(); });
}

export async function refreshEditorCanvas() {
  if (!canvas) return;
  try {
    const cfg = context();
    const g = geometry(cfg);
    const k = syncSize(g);
    const photoKey = Array.from(cfg.slots, (s) => {
      const src = typeof s === 'string' ? s : s && (s.dataUrl || s.src || s.photo || s.url);
      return src ? `${src.length}:${src.slice(-40)}` : '-';
    });
    const key = JSON.stringify([cfg.layoutId, cfg.aspectRatio, cfg.frameId, cfg.frame, cfg.frameColor, cfg.custom && cfg.custom.length, cfg.filter, cfg.date, cfg.mark, photoKey, canvas.width, canvas.height]);
    wantedKey = key;
    await loadAllStickers();
    if (key !== baseKey) {
      const next = await renderBase(cfg, g, k);
      if (key !== wantedKey) return;
      base = next;
      baseKey = key;
      geo = g;
    }
    if (selectedId && !selected()) selectedId = null;
    paint();
  } catch (err) {
    console.error('[editor] render gagal', err);
  }
}

/* ---------- interaksi ---------- */
function toBase(e) {
  const r = uiCanvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) * geo.width) / (r.width || 1), y: ((e.clientY - r.top) * geo.height) / (r.height || 1) };
}

function hitObject(p) {
  const list = objects();
  const slack = 6 / viewScale();
  for (let i = list.length - 1; i >= 0; i--) {
    const o = list[i];
    const m = metrics(o, geo);
    const a = (-(o.rotation || 0) * Math.PI) / 180;
    const dx = p.x - o.x * geo.width, dy = p.y - o.y * geo.height;
    const x = dx * Math.cos(a) - dy * Math.sin(a);
    const y = dx * Math.sin(a) + dy * Math.cos(a);
    if (Math.abs(x) <= m.w / 2 + slack && Math.abs(y) <= m.h / 2 + slack) return o;
  }
  return null;
}

const norm = (p) => [p.x / geo.width, p.y / geo.height];
const transformOf = (o) => ({ x: o.x, y: o.y, scale: o.scale || 1, rotation: o.rotation || 0 });

function startPinch() {
  const o = selected();
  if (!o) return;
  const [a, b] = [...pointers.values()];
  gesture = {
    type: 'pinch', id: o.id, start: transformOf(o), moved: false,
    dist: Math.hypot(b.x - a.x, b.y - a.y) || 1,
    angle: Math.atan2(b.y - a.y, b.x - a.x),
    mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  };
}

function onDown(e) {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  e.preventDefault();
  const p = toBase(e);
  pointers.set(e.pointerId, p);
  try { uiCanvas.setPointerCapture(e.pointerId); } catch (_) { /* pointer sudah lepas */ }
  if (pointers.size === 2) {
    stroke = null;
    if (!doodle.active) startPinch();
    else gesture = { type: 'ignore' };
    requestPaint();
    return;
  }
  if (pointers.size > 2) return;
  flushHistory();
  if (doodle.active) {
    stroke = {
      type: 'doodle', mode: doodle.mode, color: doodle.color, opacity: doodle.opacity,
      width: doodle.width / viewScale() / geo.width, points: [norm(p)]
    };
    gesture = { type: 'draw', pointerId: e.pointerId };
    requestPaint();
    return;
  }
  const sel = selected();
  if (sel) {
    const radius = (e.pointerType === 'mouse' ? 13 : 24) / viewScale();
    const index = corners(sel).findIndex((c) => Math.hypot(c.x - p.x, c.y - p.y) <= radius);
    if (index === 0) {
      deleteSelectedLayer();
      gesture = { type: 'ignore' };
      return;
    }
    if (index > 0) {
      const cx = sel.x * geo.width, cy = sel.y * geo.height;
      gesture = {
        type: 'handle', id: sel.id, start: transformOf(sel), moved: false, center: { x: cx, y: cy },
        dist: Math.hypot(p.x - cx, p.y - cy) || 1, angle: Math.atan2(p.y - cy, p.x - cx)
      };
      return;
    }
  }
  const hit = hitObject(p);
  selectedId = hit ? hit.id : null;
  gesture = hit
    ? { type: 'move', id: hit.id, start: transformOf(hit), origin: p, moved: false }
    : { type: 'tap', origin: p, moved: false };
  requestPaint();
}

function onMove(e) {
  if (!pointers.has(e.pointerId) || !gesture) return;
  e.preventDefault();
  const p = toBase(e);
  pointers.set(e.pointerId, p);
  const threshold = 6 / viewScale();
  const g = gesture;
  if (g.type === 'draw') {
    if (stroke && e.pointerId === g.pointerId) {
      const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      (events.length ? events : [e]).forEach((ev) => stroke.points.push(norm(toBase(ev))));
    }
  } else if (g.type === 'tap' || g.type === 'move') {
    if (!g.moved && Math.hypot(p.x - g.origin.x, p.y - g.origin.y) < threshold) return;
    g.moved = true;
    if (g.type === 'move') {
      live = { id: g.id, patch: {
        x: clamp(g.start.x + (p.x - g.origin.x) / geo.width, 0, 1),
        y: clamp(g.start.y + (p.y - g.origin.y) / geo.height, 0, 1)
      } };
    }
  } else if (g.type === 'handle') {
    g.moved = true;
    const dx = p.x - g.center.x, dy = p.y - g.center.y;
    live = { id: g.id, patch: {
      scale: clamp((g.start.scale * Math.hypot(dx, dy)) / g.dist, 0.2, 8),
      rotation: g.start.rotation + ((Math.atan2(dy, dx) - g.angle) * 180) / Math.PI
    } };
  } else if (g.type === 'pinch' && pointers.size >= 2) {
    const [a, b] = [...pointers.values()];
    g.moved = true;
    live = { id: g.id, patch: {
      scale: clamp((g.start.scale * Math.hypot(b.x - a.x, b.y - a.y)) / g.dist, 0.2, 8),
      rotation: g.start.rotation + ((Math.atan2(b.y - a.y, b.x - a.x) - g.angle) * 180) / Math.PI,
      x: clamp(g.start.x + ((a.x + b.x) / 2 - g.mid.x) / geo.width, 0, 1),
      y: clamp(g.start.y + ((a.y + b.y) / 2 - g.mid.y) / geo.height, 0, 1)
    } };
  }
  requestPaint();
}

function finishGesture(cancelled) {
  const g = gesture;
  gesture = { type: 'ignore' };
  if (!g) return;
  if (g.type === 'draw' && stroke) {
    const done = { ...stroke, id: uid('doodle') };
    stroke = null;
    if (!cancelled) {
      Store.addOverlay(done);
      commitHistory();
    }
  } else if (live) {
    const { id, patch } = live;
    live = null;
    if (!cancelled) {
      Store.updateOverlay(id, patch);
      commitHistory();
    }
  } else if (g.type === 'tap' && !g.moved && !cancelled && slotCallback) {
    const index = slotRects(geo).findIndex((r) => g.origin.x >= r.x && g.origin.x <= r.x + r.w && g.origin.y >= r.y && g.origin.y <= r.y + r.h);
    if (index >= 0) slotCallback(index);
  }
  requestPaint();
}

function onUp(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  finishGesture(e.type === 'pointercancel');
  if (!pointers.size) gesture = null;
}

export function initEditorCanvas(canvasEl, interactionLayerEl) {
  if (!canvasEl || !interactionLayerEl) return;
  if (canvas === canvasEl && layer === interactionLayerEl) {
    refreshEditorCanvas();
    return;
  }
  canvas = canvasEl;
  layer = interactionLayerEl;
  baseKey = '';
  const parent = canvas.parentElement;
  if (parent) {
    if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
  }
  if (layer.tagName === 'CANVAS') {
    uiCanvas = layer;
  } else {
    uiCanvas = document.createElement('canvas');
    uiCanvas.style.cssText = 'display:block;width:100%;height:100%';
    layer.appendChild(uiCanvas);
  }
  layer.style.pointerEvents = 'auto';
  [layer, uiCanvas, canvas].forEach((el) => {
    el.style.touchAction = 'none';
    el.style.userSelect = 'none';
    el.style.webkitUserSelect = 'none';
    el.style.webkitTouchCallout = 'none';
  });
  uiCanvas.addEventListener('pointerdown', onDown);
  uiCanvas.addEventListener('pointermove', onMove);
  uiCanvas.addEventListener('pointerup', onUp);
  uiCanvas.addEventListener('pointercancel', onUp);
  const block = (e) => { if (e.cancelable) e.preventDefault(); };
  ['touchstart', 'touchmove', 'gesturestart', 'gesturechange', 'contextmenu'].forEach((type) => {
    uiCanvas.addEventListener(type, block, { passive: false });
  });
  if (Store.subscribe) Store.subscribe(() => { refreshEditorCanvas(); });
  if (window.ResizeObserver && parent) {
    new ResizeObserver(() => {
      if (parent.clientWidth && parent.clientWidth !== lastParentWidth) refreshEditorCanvas();
    }).observe(parent);
  }
  window.addEventListener('resize', () => { refreshEditorCanvas(); });
  refreshEditorCanvas();
}

/* ---------- API layer ---------- */
function addObject(data) {
  flushHistory();
  const z = objects().reduce((max, o) => Math.max(max, o.z || 0), 0) + 1;
  const obj = { id: uid(data.type), x: 0.5, y: 0.5, scale: 1, rotation: 0, z, ...data };
  Store.addOverlay(obj);
  const list = overlays();
  selectedId = list.some((o) => o.id === obj.id) ? obj.id : (list.length ? list[list.length - 1].id : null);
  doodle.active = false;
  commitHistory();
  refreshEditorCanvas();
  return selectedId;
}

export function addStickerLayer(stickerId) {
  if (!stickerId) return null;
  return addObject({ type: 'sticker', stickerId });
}

export function addTextLayer(options = {}) {
  const defaults = {
    text: 'SnapLoop', fontFamily: 'rounded', color: '#ffffff', size: 32, outlineColor: '#222222',
    outlineWidth: 2, shadow: false, bgPillColor: null, align: 'center', bold: true, italic: false, rotation: 0
  };
  const { id, type, ...rest } = options;
  return addObject({ ...defaults, ...rest, type: 'text' });
}

export function updateSelectedLayer(patch) {
  const o = selected();
  if (!o || !patch) return false;
  const { id, type, ...rest } = patch;
  Store.updateOverlay(o.id, rest);
  commitHistoryLater();
  refreshEditorCanvas();
  return true;
}

export function deleteSelectedLayer() {
  const o = selected();
  if (!o) return false;
  flushHistory();
  live = null;
  Store.removeOverlay(o.id);
  selectedId = null;
  commitHistory();
  refreshEditorCanvas();
  return true;
}

function reorder(step) {
  const list = objects();
  const from = list.findIndex((o) => o.id === selectedId);
  const to = from + step;
  if (from < 0 || to < 0 || to >= list.length) return false;
  flushHistory();
  [list[from], list[to]] = [list[to], list[from]];
  list.forEach((o, i) => Store.updateOverlay(o.id, { z: i + 1 }));
  commitHistory();
  refreshEditorCanvas();
  return true;
}

export function bringSelectedForward() { return reorder(1); }
export function sendSelectedBackward() { return reorder(-1); }

export function setDoodleMode(active, options = {}) {
  doodle.active = Boolean(active);
  const { color, width, mode, opacity } = options || {};
  if (color) doodle.color = color;
  if (Number(width) > 0) doodle.width = Number(width);
  if (['pen', 'marker', 'neon', 'dashed', 'eraser'].includes(mode)) doodle.mode = mode;
  if (opacity !== undefined && !Number.isNaN(Number(opacity))) doodle.opacity = clamp(Number(opacity), 0.05, 1);
  stroke = null;
  if (doodle.active) selectedId = null;
  if (uiCanvas) uiCanvas.style.cursor = doodle.active ? 'crosshair' : 'default';
  requestPaint();
}

export function clearDoodle() {
  const list = strokes().slice();
  stroke = null;
  if (!list.length) return;
  flushHistory();
  list.forEach((s) => Store.removeOverlay(s.id));
  commitHistory();
  refreshEditorCanvas();
}

export function setEditSlotCallback(cb) {
  slotCallback = typeof cb === 'function' ? cb : null;
}

/* ---------- export HD ---------- */
export async function composeFinalCanvas(targetWidth, targetHeight, options = {}) {
  const opts = options || {};
  const cfg = context(opts);
  const g = geometry(cfg);
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  await loadAllStickers();

  const auto = 3000 / Math.max(g.width, g.height);
  let w = Number(targetWidth) || (Number(targetHeight) ? (targetHeight * g.width) / g.height : g.width * auto);
  let h = Number(targetHeight) || (w * g.height) / g.width;
  const limit = Math.min(1, Math.sqrt(16000000 / (w * h))); // batas aman kanvas iOS
  w *= limit;
  h *= limit;

  const out = makeCanvas(w, h);
  const ctx = out.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  const pick = opts.fit === 'cover' ? Math.max : Math.min;
  const k = pick(out.width / g.width, out.height / g.height);

  const content = await renderBase(cfg, g, k);
  const cctx = content.getContext('2d');
  cctx.setTransform(content.width / g.width, 0, 0, content.height / g.height, 0, 0);
  drawTopLayers(cctx, g, null);

  drawBackground(ctx, out.width, out.height, cfg.frame);
  if (opts.background) {
    ctx.fillStyle = opts.background;
    ctx.fillRect(0, 0, out.width, out.height);
  }
  ctx.drawImage(content, Math.round((out.width - content.width) / 2), Math.round((out.height - content.height) / 2));
  return out;
}
