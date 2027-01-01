// SnapLoop Booth - js/layouts.js (Layer 1)
// Geometri layout grid/strip + penggambaran foto (object-fit: cover).
import * as CONFIG from './config.js';
import * as FILTERS from './filters.js';

// Semua ukuran dalam piksel pada lebar desain `width`.
const SPECS = [
  { id: 'single', name: 'Foto Tunggal', nameEn: 'Single', cols: 1, rows: 1, width: 1200, aspect: '3:4', pad: 80, gap: 0, header: 80, footer: 220, radius: 24 },
  { id: 'strip-1x2', name: 'Strip 2 Foto', nameEn: '2-Photo Strip', cols: 1, rows: 2, width: 1200, aspect: '4:3', pad: 72, gap: 40, header: 72, footer: 240, radius: 20 },
  { id: 'strip-1x3', name: 'Strip 3 Foto', nameEn: '3-Photo Strip', cols: 1, rows: 3, width: 1200, aspect: '4:3', pad: 72, gap: 40, header: 72, footer: 240, radius: 20 },
  { id: 'strip-1x4', name: 'Strip 4 Foto', nameEn: '4-Photo Strip', cols: 1, rows: 4, width: 1200, aspect: '4:3', pad: 72, gap: 36, header: 72, footer: 240, radius: 20 },
  { id: 'grid-2x2', name: 'Grid 2x2', nameEn: '2x2 Grid', cols: 2, rows: 2, width: 1800, aspect: '3:4', pad: 110, gap: 50, header: 110, footer: 280, radius: 28 },
  { id: 'grid-2x3', name: 'Grid 2x3', nameEn: '2x3 Grid', cols: 2, rows: 3, width: 1800, aspect: '4:3', pad: 110, gap: 50, header: 110, footer: 280, radius: 28 },
  { id: 'polaroid-1', name: 'Polaroid', nameEn: 'Polaroid', cols: 1, rows: 1, width: 1200, aspect: '1:1', pad: 80, gap: 0, header: 80, footer: 320, radius: 6 },
  { id: 'strip-3x1-wide', name: 'Strip Lebar 3 Foto', nameEn: 'Wide 3-Photo Strip', cols: 3, rows: 1, width: 2400, aspect: '3:4', pad: 100, gap: 50, header: 80, footer: 200, radius: 24 }
];

function configPreset(id) {
  const presets = CONFIG.LAYOUT_PRESETS;
  if (!presets) return {};
  if (Array.isArray(presets)) return presets.find((p) => p && p.id === id) || {};
  return presets[id] || Object.values(presets).find((p) => p && p.id === id) || {};
}

const SHORT_LABELS = {
  single: '1', 'strip-1x2': '1x2', 'strip-1x3': '1x3', 'strip-1x4': '1x4',
  'grid-2x2': '2x2', 'grid-2x3': '2x3', 'polaroid-1': 'Polaroid', 'strip-3x1-wide': 'Wide 3'
};

function toLayout(spec) {
  const count = spec.cols * spec.rows;
  return {
    ...configPreset(spec.id),
    id: spec.id,
    name: spec.name,
    nameEn: spec.nameEn,
    label: SHORT_LABELS[spec.id],
    shortLabel: SHORT_LABELS[spec.id],
    names: { id: spec.name, en: spec.nameEn },
    cols: spec.cols,
    rows: spec.rows,
    slots: count,
    slotCount: count,
    defaultAspect: spec.aspect
  };
}

export function getAllLayouts() {
  return SPECS.map(toLayout);
}

export function getLayoutById(id) {
  const spec = SPECS.find((s) => s.id === id);
  return spec ? toLayout(spec) : null;
}

function parseAspect(value, fallback) {
  const parse = (v) => {
    if (typeof v === 'number') return v > 0 ? v : 0;
    const m = /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/.exec(String(v || ''));
    return m && Number(m[2]) > 0 ? Number(m[1]) / Number(m[2]) : 0;
  };
  return parse(value) || parse(fallback);
}

const pick = (...values) => values.find((v) => Number.isFinite(v) && v >= 0);

/**
 * options: { aspectRatio, width, height, padding, gap, headerHeight, footerHeight, radius, frameSpec }
 * padding/gap/header/footer/radius memakai skala lebar desain.
 */
export function computeCanvasGeometry(layoutId, options = {}) {
  const id = typeof layoutId === 'string' ? layoutId : layoutId && (layoutId.id || layoutId.layoutId);
  const spec = SPECS.find((s) => s.id === id) || SPECS[0];
  const aspect = parseAspect(options.aspectRatio, spec.aspect);
  const frame = options.frameSpec || {};

  const pad = pick(options.padding, spec.pad);
  const gap = pick(options.gap, spec.gap);
  const header = pick(options.headerHeight, spec.header);
  const footer = pick(options.footerHeight, spec.footer);
  const radius = pick(options.radius, frame.slotRadius, spec.radius);

  const naturalSlotW = (spec.width - 2 * pad - (spec.cols - 1) * gap) / spec.cols;
  const naturalH = header + footer + spec.rows * (naturalSlotW / aspect) + (spec.rows - 1) * gap;

  const targetW = pick(options.width) || 0;
  const targetH = pick(options.height) || 0;
  let scale = 1;
  if (targetW && targetH) scale = Math.min(targetW / spec.width, targetH / naturalH);
  else if (targetW) scale = targetW / spec.width;
  else if (targetH) scale = targetH / naturalH;

  const sPad = Math.round(pad * scale);
  const sGap = Math.round(gap * scale);
  const sHeader = Math.round(header * scale);
  const sFooter = Math.round(footer * scale);
  const contentW = Math.round(spec.width * scale);
  const slotW = Math.floor((contentW - 2 * sPad - (spec.cols - 1) * sGap) / spec.cols);
  const slotH = Math.round(slotW / aspect);
  const blockW = spec.cols * slotW + (spec.cols - 1) * sGap;
  const blockH = spec.rows * slotH + (spec.rows - 1) * sGap;

  const canvasWidth = targetW ? Math.round(targetW) : contentW;
  const canvasHeight = targetH ? Math.round(targetH) : sHeader + blockH + sFooter;
  const originX = Math.round((canvasWidth - blockW) / 2);
  const originY = sHeader + Math.max(0, Math.floor((canvasHeight - sHeader - blockH - sFooter) / 2));

  const slotRects = [];
  for (let row = 0; row < spec.rows; row++) {
    for (let col = 0; col < spec.cols; col++) {
      slotRects.push({
        index: slotRects.length,
        x: originX + col * (slotW + sGap),
        y: originY + row * (slotH + sGap),
        w: slotW,
        h: slotH,
        radius: Math.round(radius * scale)
      });
    }
  }

  const footerY = originY + blockH;
  return {
    id: spec.id,
    layoutId: spec.id,
    canvasWidth,
    canvasHeight,
    slotRects,
    headerArea: { x: originX, y: 0, w: blockW, h: originY },
    footerArea: { x: originX, y: footerY, w: blockW, h: canvasHeight - footerY }
  };
}

/* ---------- Sumber foto ---------- */

const imageCache = new Map();
const CACHE_LIMIT = 24;

function isDrawable(v) {
  return !!v && (
    (typeof HTMLImageElement !== 'undefined' && v instanceof HTMLImageElement) ||
    (typeof HTMLCanvasElement !== 'undefined' && v instanceof HTMLCanvasElement) ||
    (typeof HTMLVideoElement !== 'undefined' && v instanceof HTMLVideoElement) ||
    (typeof OffscreenCanvas !== 'undefined' && v instanceof OffscreenCanvas) ||
    (typeof ImageBitmap !== 'undefined' && v instanceof ImageBitmap)
  );
}

function sizeOf(source) {
  return {
    w: source.naturalWidth || source.videoWidth || source.width || 0,
    h: source.naturalHeight || source.videoHeight || source.height || 0
  };
}

function loadImage(url) {
  let entry = imageCache.get(url);
  if (entry) return entry;
  const img = new Image();
  entry = { img, promise: null };
  entry.promise = new Promise((resolve) => {
    img.onload = () => resolve(img);
    img.onerror = () => {
      imageCache.delete(url);
      resolve(null);
    };
  });
  if (!url.startsWith('data:') && !url.startsWith('blob:')) img.crossOrigin = 'anonymous';
  img.src = url;
  imageCache.set(url, entry);
  if (imageCache.size > CACHE_LIMIT) imageCache.delete(imageCache.keys().next().value);
  return entry;
}

// Menerima elemen gambar, string URL, atau objek slot { dataUrl | image | ... }.
function resolvePhoto(photo) {
  if (!photo) return null;
  if (isDrawable(photo)) {
    if (photo.complete === false) {
      return { pending: photo.decode().then(() => photo, () => null) };
    }
    return { source: photo };
  }
  if (typeof photo === 'string') {
    const entry = loadImage(photo);
    return entry.img.complete && entry.img.naturalWidth ? { source: entry.img } : { pending: entry.promise };
  }
  return resolvePhoto(photo.image || photo.img || photo.bitmap || photo.canvas || photo.dataUrl || photo.src || null);
}

/* ---------- Penggambaran ---------- */

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function createCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function drawPhoto(ctx, source, rect, filterSpec) {
  const size = sizeOf(source);
  if (!size.w || !size.h) return false;

  const scale = Math.max(rect.w / size.w, rect.h / size.h);
  const sw = rect.w / scale;
  const sh = rect.h / scale;
  const sx = (size.w - sw) / 2;
  const sy = (size.h - sh) / 2;

  const w = Math.max(1, Math.round(rect.w));
  const h = Math.max(1, Math.round(rect.h));
  const buffer = createCanvas(w, h);
  const bctx = buffer.getContext('2d', { willReadFrequently: true });
  bctx.imageSmoothingEnabled = true;
  bctx.imageSmoothingQuality = 'high';
  bctx.drawImage(source, sx, sy, sw, sh, 0, 0, w, h);

  if (filterSpec && typeof FILTERS.applyFilterToCanvas === 'function') {
    const presetId = typeof filterSpec === 'string' ? filterSpec : (filterSpec.presetId || filterSpec.id);
    const adjustments = { ...(FILTERS.DEFAULT_ADJUSTMENTS || {}), ...(filterSpec.adjustments || filterSpec.adj || {}) };
    try {
      FILTERS.applyFilterToCanvas(bctx, w, h, presetId, adjustments, filterSpec.intensity ?? 100);
    } catch (error) {
      console.warn('[layouts] filter dilewati:', error);
    }
  }

  ctx.save();
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, rect.radius);
  ctx.clip();
  ctx.drawImage(buffer, rect.x, rect.y, rect.w, rect.h);
  ctx.restore();
  buffer.width = buffer.height = 0;
  return true;
}

function safeDrawPhoto(ctx, source, rect, filterSpec) {
  try {
    return drawPhoto(ctx, source, rect, filterSpec);
  } catch (error) {
    console.warn('[layouts] foto gagal digambar:', error);
    return false;
  }
}

function drawPlaceholder(ctx, rect) {
  const unit = Math.min(rect.w, rect.h);
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;

  ctx.save();
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, rect.radius);
  ctx.fillStyle = '#eeecf2';
  ctx.fill();
  ctx.clip();

  ctx.strokeStyle = 'rgba(90,84,110,0.10)';
  ctx.lineWidth = Math.max(1, unit * 0.003);
  for (let i = 1; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(rect.x + (rect.w * i) / 3, rect.y);
    ctx.lineTo(rect.x + (rect.w * i) / 3, rect.y + rect.h);
    ctx.moveTo(rect.x, rect.y + (rect.h * i) / 3);
    ctx.lineTo(rect.x + rect.w, rect.y + (rect.h * i) / 3);
    ctx.stroke();
  }

  const inset = unit * 0.05;
  ctx.strokeStyle = 'rgba(90,84,110,0.45)';
  ctx.lineWidth = Math.max(1, unit * 0.008);
  ctx.setLineDash([unit * 0.04, unit * 0.028]);
  roundRect(ctx, rect.x + inset, rect.y + inset, rect.w - inset * 2, rect.h - inset * 2, rect.radius);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(cx, cy, unit * 0.14, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fill();
  ctx.fillStyle = 'rgba(70,64,92,0.75)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.round(unit * 0.14)}px system-ui, sans-serif`;
  ctx.fillText(String(rect.index + 1), cx, cy);
  ctx.restore();
}

function drawSlotBorder(ctx, rect, slotBorder) {
  if (!slotBorder) return;
  const width = (typeof slotBorder === 'object' && slotBorder.width) || 4;
  const lineWidth = Math.max(1, width * (Math.min(rect.w, rect.h) / 800));
  ctx.save();
  ctx.strokeStyle = (typeof slotBorder === 'object' && slotBorder.color) || 'rgba(0,0,0,0.18)';
  ctx.lineWidth = lineWidth;
  roundRect(ctx, rect.x - lineWidth / 2, rect.y - lineWidth / 2, rect.w + lineWidth, rect.h + lineWidth,
    rect.radius ? rect.radius + lineWidth / 2 : 0);
  ctx.stroke();
  ctx.restore();
}

/**
 * `layout`: id layout, objek layout, atau hasil computeCanvasGeometry().
 * Mengembalikan Promise; di-await bila foto berupa dataUrl yang belum ter-decode.
 */
export function drawPhotosIntoLayout(ctx, photos, layout, frameSpec, filterSpec) {
  if (!ctx) return Promise.resolve(null);
  let geometry = layout;
  if (!geometry || !Array.isArray(geometry.slotRects)) {
    const id = typeof layout === 'string' ? layout : layout && (layout.id || layout.layoutId);
    const natural = computeCanvasGeometry(id, { frameSpec });
    const ratio = natural.canvasWidth / natural.canvasHeight;
    const canvasRatio = ctx.canvas.width / ctx.canvas.height;
    geometry = computeCanvasGeometry(id, {
      frameSpec,
      width: ctx.canvas.width,
      height: Math.abs(ratio - canvasRatio) < 0.005 ? undefined : ctx.canvas.height
    });
  }

  const list = Array.isArray(photos) ? photos : [];
  const slotBorder = frameSpec && frameSpec.slotBorder;
  const transform = ctx.getTransform();
  const pending = [];

  ctx.save();
  geometry.slotRects.forEach((rect, i) => {
    const resolved = resolvePhoto(list[i]);
    if (!resolved || !resolved.source || !safeDrawPhoto(ctx, resolved.source, rect, filterSpec)) {
      drawPlaceholder(ctx, rect);
    }
    drawSlotBorder(ctx, rect, slotBorder);
    if (resolved && resolved.pending) {
      pending.push(resolved.pending.then((source) => {
        if (!source) return;
        ctx.save();
        ctx.setTransform(transform);
        if (safeDrawPhoto(ctx, source, rect, filterSpec)) drawSlotBorder(ctx, rect, slotBorder);
        ctx.restore();
      }));
    }
  });
  ctx.restore();

  return Promise.all(pending).then(() => geometry);
}
