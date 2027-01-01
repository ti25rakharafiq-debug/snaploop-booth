/**
 * SnapLoop Booth - js/filters.js (Layer 1, tanpa import)
 * Mesin filter warna & grading untuk live preview (CSS) dan hasil canvas.
 *
 * Rentang adjustment (dan field efek pada preset):
 *   brightness, contrast, saturation, warmth, tintGreen, clarity : -100..100
 *     (warmth + = hangat, - = sejuk; tintGreen + = hijau, - = magenta)
 *   blur, fade, grain, vignette, glow : 0..100
 */

export const DEFAULT_ADJUSTMENTS = Object.freeze({
  brightness: 0, contrast: 0, saturation: 0, warmth: 0, tintGreen: 0,
  clarity: 0, blur: 0, fade: 0, grain: 0, vignette: 0, glow: 0
});

const SIGNED = ['brightness', 'contrast', 'saturation', 'warmth', 'tintGreen', 'clarity'];

function preset(id, label, category, cssFilter, extra = {}) {
  return Object.freeze({
    id, label, nameKey: `filter.${id}`, category, cssFilter,
    overlayColor: '#000000', overlayBlend: 'source-over', overlayAlpha: 0,
    grain: 0, vignette: 0, warmth: 0, tintGreen: 0, fade: 0, glow: 0, blur: 0, clarity: 0,
    ...extra
  });
}

const tone = (overlayColor, overlayBlend, overlayAlpha) => ({ overlayColor, overlayBlend, overlayAlpha });

export const FILTER_PRESETS = Object.freeze([
  preset('normal', 'Normal', 'natural', 'none', { shortLabel: 'Normal', swatch: Object.freeze(['#d9d4cf', '#a8a29e']), ...tone('#000000', 'source-over', 0) }),
  preset('clean-bright', 'Clean Bright', 'natural', 'brightness(1.18) contrast(1.08) saturate(1.16)', { shortLabel: 'Bright', swatch: Object.freeze(['#ffffff', '#cfe3f5']), ...tone('#ffffff', 'soft-light', 0.28) }),
  preset('fresh-air', 'Fresh Air', 'natural', 'brightness(1.1) contrast(1.06) saturate(1.38)', { warmth: -18, tintGreen: 14, shortLabel: 'Fresh', swatch: Object.freeze(['#c9fff1', '#6ec6ff']), ...tone('#7fe8e0', 'soft-light', 0.34) }),
  preset('studio-hd', 'Studio HD', 'natural', 'brightness(1.04) contrast(1.28) saturate(1.2)', { vignette: 24, clarity: 30, shortLabel: 'Studio', swatch: Object.freeze(['#f4f4f6', '#3b3b44']), ...tone('#ffffff', 'soft-light', 0.16) }),
  preset('super-bright', 'Super Bright', 'bright', 'brightness(1.38) contrast(0.98) saturate(1.18)', { glow: 28, shortLabel: 'Super', swatch: Object.freeze(['#ffffff', '#ffeea0']), ...tone('#fffdf2', 'soft-light', 0.4) }),
  preset('crisp-clear', 'Crisp Clear', 'bright', 'brightness(1.08) contrast(1.38) saturate(1.34)', { clarity: 45, shortLabel: 'Crisp', swatch: Object.freeze(['#e8f7ff', '#2f8fd8']), ...tone('#8fd0ff', 'soft-light', 0.18) }),
  preset('soft-skin', 'Soft Skin', 'bright', 'brightness(1.16) contrast(0.86) saturate(1.04) sepia(0.14)', { glow: 42, blur: 9, warmth: 10, shortLabel: 'Soft', swatch: Object.freeze(['#ffe4dc', '#f2ab98']), ...tone('#ffc9bd', 'soft-light', 0.4) }),
  preset('ivory-glow', 'Ivory Glow', 'bright', 'brightness(1.2) contrast(0.9) sepia(0.32)', { glow: 46, shortLabel: 'Ivory', swatch: Object.freeze(['#fffaeb', '#ead7a8']), ...tone('#fff0cf', 'soft-light', 0.55) }),
  preset('warm-golden', 'Warm Golden', 'warm', 'brightness(1.08) contrast(1.06) saturate(1.42) sepia(0.38) hue-rotate(-6deg)', { warmth: 35, glow: 14, shortLabel: 'Golden', swatch: Object.freeze(['#ffe08a', '#e89a12']), ...tone('#ffb627', 'soft-light', 0.55) }),
  preset('sunset-honey', 'Sunset Honey', 'warm', 'contrast(1.12) saturate(1.55) sepia(0.32) hue-rotate(-18deg)', { warmth: 40, vignette: 26, shortLabel: 'Sunset', swatch: Object.freeze(['#ffb36b', '#e6486a']), ...tone('#ff5a2c', 'soft-light', 0.55) }),
  preset('amber-cafe', 'Amber Cafe', 'warm', 'brightness(0.95) contrast(1.16) saturate(0.92) sepia(0.55)', { warmth: 22, vignette: 38, grain: 20, shortLabel: 'Amber', swatch: Object.freeze(['#d9a066', '#5c3a21']), ...tone('#9a5a1e', 'soft-light', 0.45) }),
  preset('fresh-green', 'Fresh Green', 'warm', 'brightness(1.08) contrast(1.06) saturate(1.4) sepia(0.22) hue-rotate(22deg)', { tintGreen: 30, shortLabel: 'Green', swatch: Object.freeze(['#c8f59a', '#34b35a']), ...tone('#4fe06a', 'soft-light', 0.48) }),
  preset('matcha-film', 'Matcha Film', 'warm', 'brightness(1.05) contrast(0.88) saturate(0.86) sepia(0.4) hue-rotate(30deg)', { tintGreen: 25, fade: 34, grain: 26, shortLabel: 'Matcha', swatch: Object.freeze(['#e6efc2', '#8ba55c']), ...tone('#a9c96a', 'soft-light', 0.55) }),
  preset('mint-breeze', 'Mint Breeze', 'warm', 'brightness(1.18) contrast(0.92) saturate(0.98) sepia(0.2) hue-rotate(38deg)', { tintGreen: 18, warmth: -22, fade: 14, shortLabel: 'Mint', swatch: Object.freeze(['#d6fff0', '#6fdcc0']), ...tone('#86ffd8', 'soft-light', 0.6) }),
  preset('emerald-garden', 'Emerald Garden', 'warm', 'brightness(0.96) contrast(1.24) saturate(1.36) sepia(0.24) hue-rotate(26deg)', { tintGreen: 24, vignette: 32, shortLabel: 'Emerald', swatch: Object.freeze(['#4fd1a0', '#0b5c43']), ...tone('#00855a', 'soft-light', 0.52) }),
  preset('cool-icy', 'Cool Icy', 'cool', 'brightness(1.15) contrast(1.1) saturate(0.72) hue-rotate(14deg)', { warmth: -60, glow: 14, shortLabel: 'Icy', swatch: Object.freeze(['#e4f6ff', '#6db8f5']), ...tone('#5fb8ff', 'soft-light', 0.75) }),
  preset('nordic-blue', 'Nordic Blue', 'cool', 'brightness(0.98) contrast(1.18) saturate(0.55) hue-rotate(12deg)', { warmth: -45, fade: 18, shortLabel: 'Nordic', swatch: Object.freeze(['#9fbbd4', '#2f5477']), ...tone('#2d6399', 'soft-light', 0.7) }),
  preset('moonlight', 'Moonlight', 'cool', 'brightness(0.82) contrast(1.22) saturate(0.45) hue-rotate(18deg)', { warmth: -55, vignette: 48, glow: 20, shortLabel: 'Moon', swatch: Object.freeze(['#6f7fd6', '#141a45']), ...tone('#1c2a80', 'soft-light', 0.72) }),
  preset('lavender-mist', 'Lavender Mist', 'cool', 'brightness(1.14) contrast(0.86) saturate(0.88) hue-rotate(-12deg)', { tintGreen: -40, fade: 26, glow: 30, shortLabel: 'Lavender', swatch: Object.freeze(['#e9dcff', '#a98be8']), ...tone('#a67cff', 'soft-light', 0.75) }),
  preset('peach-milk', 'Peach Milk', 'cute', 'brightness(1.18) contrast(0.86) saturate(1.14) sepia(0.24) hue-rotate(-10deg)', { warmth: 18, fade: 22, glow: 24, shortLabel: 'Peach', swatch: Object.freeze(['#ffe2d3', '#ffab8a']), ...tone('#ffab88', 'soft-light', 0.62) }),
  preset('strawberry-pop', 'Strawberry Pop', 'cute', 'brightness(1.08) contrast(1.14) saturate(1.65) hue-rotate(-10deg)', { tintGreen: -34, shortLabel: 'Berry', swatch: Object.freeze(['#ff9ab8', '#e62e62']), ...tone('#ff2f6e', 'soft-light', 0.55) }),
  preset('cotton-candy', 'Cotton Candy', 'cute', 'brightness(1.16) contrast(0.9) saturate(1.3) hue-rotate(-14deg)', { warmth: -18, tintGreen: -28, glow: 36, shortLabel: 'Cotton', swatch: Object.freeze(['#ffc6ea', '#b9d8ff']), ...tone('#ff9ee0', 'soft-light', 0.65) }),
  preset('polaroid-cream', 'Polaroid Cream', 'cute', 'brightness(1.12) contrast(0.9) saturate(0.86) sepia(0.36)', { fade: 38, vignette: 22, grain: 18, shortLabel: 'Cream', swatch: Object.freeze(['#fff6da', '#d9c08e']), ...tone('#ffeab0', 'multiply', 0.34) }),
  preset('cyber-pink', 'Cyber Pink', 'cute', 'brightness(1.04) contrast(1.28) saturate(1.5) hue-rotate(-18deg)', { tintGreen: -38, warmth: -20, glow: 32, vignette: 28, shortLabel: 'Cyber', swatch: Object.freeze(['#ff4fd8', '#3a1c9e']), ...tone('#ff1fd0', 'soft-light', 0.66) }),
  preset('vintage-90s', 'Vintage 90s', 'retro', 'brightness(1.04) contrast(0.88) saturate(0.78) sepia(0.52)', { fade: 42, grain: 52, vignette: 34, shortLabel: '90s', swatch: Object.freeze(['#e0b688', '#8a5a3c']), ...tone('#c47a45', 'soft-light', 0.45) }),
  preset('kodak-warm', 'Kodak Warm', 'retro', 'brightness(1.06) contrast(1.2) saturate(1.38) sepia(0.28) hue-rotate(-8deg)', { warmth: 28, grain: 30, vignette: 26, shortLabel: 'Kodak', swatch: Object.freeze(['#ffd05c', '#c4421f']), ...tone('#ffa21f', 'soft-light', 0.38) }),
  preset('fujifilm-green', 'Fujifilm Green', 'retro', 'brightness(1.04) contrast(1.16) saturate(1.06) sepia(0.14) hue-rotate(12deg)', { tintGreen: 24, warmth: -14, fade: 16, grain: 26, shortLabel: 'Fuji', swatch: Object.freeze(['#bfe8d4', '#2b8068']), ...tone('#0f9c80', 'soft-light', 0.45) }),
  preset('y2k-chrome', 'Y2K Chrome', 'retro', 'brightness(1.08) contrast(1.42) saturate(0.64) hue-rotate(-4deg)', { warmth: -32, glow: 40, grain: 20, shortLabel: 'Y2K', swatch: Object.freeze(['#eef3ff', '#7d96d9']), ...tone('#8fb4ff', 'soft-light', 0.7) }),
  preset('sepia-classic', 'Sepia Classic', 'retro', 'sepia(0.95) contrast(1.12) brightness(1.02)', { fade: 18, grain: 32, vignette: 40, shortLabel: 'Sepia', swatch: Object.freeze(['#d8b88a', '#6e4a2a']), ...tone('#8a5a2b', 'soft-light', 0.25) }),
  preset('retro-disposable', 'Retro Disposable', 'retro', 'brightness(1.12) contrast(1.22) saturate(1.22) sepia(0.24)', { fade: 22, grain: 48, vignette: 42, tintGreen: 10, shortLabel: 'Dispo', swatch: Object.freeze(['#ffc48a', '#3f6b5a']), ...tone('#ff8a3d', 'soft-light', 0.34) }),
  preset('golden-hour', 'Golden Hour', 'warm', 'brightness(1.14) contrast(1.02) saturate(1.34) sepia(0.3) hue-rotate(-12deg)', { warmth: 38, glow: 34, shortLabel: 'Sunny', swatch: Object.freeze(['#fff0b0', '#ff8a3d']), ...tone('#ff9d2e', 'soft-light', 0.52) }),
  preset('bw-crisp', 'B&W Crisp', 'mono', 'grayscale(1) brightness(1.08) contrast(1.42)', { clarity: 25, shortLabel: 'B&W', swatch: Object.freeze(['#ffffff', '#222222']), ...tone('#000000', 'source-over', 0) }),
  preset('noir-moody', 'Noir Moody', 'mono', 'grayscale(1) brightness(0.8) contrast(1.65)', { vignette: 66, grain: 34, shortLabel: 'Noir', swatch: Object.freeze(['#777777', '#000000']), ...tone('#000000', 'source-over', 0) }),
  preset('mono-soft', 'Mono Soft', 'mono', 'grayscale(1) brightness(1.16) contrast(0.86)', { fade: 28, glow: 32, shortLabel: 'Silver', swatch: Object.freeze(['#f2f2f2', '#9a9a9a']), ...tone('#ffffff', 'soft-light', 0.2) }),
  preset('dreamy-blur', 'Dreamy Blur', 'cute', 'brightness(1.16) contrast(0.88) saturate(1.16)', { blur: 24, glow: 62, fade: 14, shortLabel: 'Dreamy', swatch: Object.freeze(['#fde4f4', '#b7c3f5']), ...tone('#ffc4e6', 'soft-light', 0.42) }),
  preset('cinematic-teal', 'Cinematic Teal', 'cool', 'contrast(1.26) saturate(1.16) sepia(0.28) hue-rotate(-14deg)', { vignette: 40, fade: 8, shortLabel: 'Teal', swatch: Object.freeze(['#f0a868', '#0c5f6b']), ...tone('#007f92', 'soft-light', 0.68) })
]);

const PRESET_MAP = new Map(FILTER_PRESETS.map((p) => [p.id, p]));

export function getPresetById(presetId) {
  return PRESET_MAP.get(presetId) || PRESET_MAP.get('normal');
}

function clamp(value, min, max) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : 0;
}

const strength = (intensity) => clamp(intensity ?? 100, 0, 100) / 100;

/** Efek preset diskalakan intensity; slider manual tetap penuh. */
function resolveEffects(p, adj, k = 1) {
  const out = {};
  for (const key of Object.keys(DEFAULT_ADJUSTMENTS)) {
    const min = SIGNED.includes(key) ? -100 : 0;
    out[key] = clamp((Number(p[key]) || 0) * k + (Number(adj && adj[key]) || 0), min, 100);
  }
  return out;
}

/** "contrast(1.1) sepia(0.2)" -> [['contrast', 1.1], ['sepia', 0.2]] */
function parseOps(css) {
  return Array.from(String(css).matchAll(/([a-z-]+)\((-?[\d.]+)[a-z%]*\)/g), (m) => [m[1], Number(m[2])]);
}

const round = (n) => Math.round(n * 1000) / 1000;

function opsToCss(ops) {
  return ops.map(([name, v]) => `${name}(${round(v)}${name === 'hue-rotate' ? 'deg' : name === 'blur' ? 'px' : ''})`).join(' ');
}

/** Koreksi dasar: preset + brightness/contrast/saturation manual. */
function baseOps(p, fx, k = 1) {
  const unitOps = ['brightness', 'contrast', 'saturate'];
  const ops = k > 0 ? parseOps(p.cssFilter).map(([n, v]) => [n, unitOps.includes(n) ? 1 + (v - 1) * k : v * k]) : [];
  if (fx.brightness) ops.push(['brightness', 1 + fx.brightness / 200]);
  if (fx.contrast) ops.push(['contrast', 1 + fx.contrast / 200]);
  if (fx.saturation) ops.push(['saturate', 1 + fx.saturation / 100]);
  return ops;
}

/**
 * String CSS filter untuk preview live (pendekatan cepat). Overlay, grain,
 * vignette, dan glow baru diterapkan penuh oleh applyFilterToCanvas.
 */
export function buildCssFilterString(presetId, adj, intensity = 100) {
  const p = getPresetById(presetId);
  const k = strength(intensity);
  const fx = resolveEffects(p, adj, k);
  const ops = baseOps(p, fx, k);
  const warm = fx.warmth / 100;
  const green = fx.tintGreen / 100;
  if (warm > 0) ops.push(['sepia', warm * 0.28], ['saturate', 1 + warm * 0.18]);
  if (warm < 0) ops.push(['hue-rotate', -warm * 10], ['saturate', 1 + warm * 0.12]);
  if (green) ops.push(['hue-rotate', green * 10]);
  if (fx.fade) ops.push(['contrast', 1 - fx.fade * 0.0022], ['brightness', 1 + fx.fade * 0.0008]);
  if (fx.clarity) ops.push(['contrast', 1 + fx.clarity * 0.0015]);
  if (fx.glow) ops.push(['brightness', 1 + fx.glow * 0.0008]);
  if (fx.blur) ops.push(['blur', fx.blur * 0.06]);
  return ops.length ? opsToCss(ops) : 'none';
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

let filterSupport = null;

/** Lepas memori bitmap canvas kerja (penting di HP). */
function release(canvas) {
  canvas.width = 0;
  canvas.height = 0;
}

/** Uji perilaku nyata: Safari lama menerima properti ctx.filter tetapi mengabaikannya. */
function supportsCanvasFilter() {
  if (filterSupport !== null) return filterSupport;
  try {
    const ctx = makeCanvas(1, 1).getContext('2d');
    ctx.filter = 'brightness(0)';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    filterSupport = d[3] > 0 && d[0] < 10;
    release(ctx.canvas);
  } catch (e) {
    filterSupport = false;
  }
  return filterSupport;
}

/** Matriks warna 3x4 sesuai definisi CSS Filter Effects. */
function opMatrix(name, v) {
  const diag = (s, o) => [s, 0, 0, o, 0, s, 0, o, 0, 0, s, o];
  if (name === 'brightness') return diag(v, 0);
  if (name === 'contrast') return diag(v, 127.5 * (1 - v));
  if (name === 'saturate' || name === 'grayscale') {
    const s = name === 'saturate' ? v : 1 - Math.min(1, v);
    const r = 0.2126 * (1 - s), g = 0.7152 * (1 - s), b = 0.0722 * (1 - s);
    return [r + s, g, b, 0, r, g + s, b, 0, r, g, b + s, 0];
  }
  if (name === 'sepia') {
    const t = 1 - Math.min(1, v);
    return [
      0.393 + 0.607 * t, 0.769 - 0.769 * t, 0.189 - 0.189 * t, 0,
      0.349 - 0.349 * t, 0.686 + 0.314 * t, 0.168 - 0.168 * t, 0,
      0.272 - 0.272 * t, 0.534 - 0.534 * t, 0.131 + 0.869 * t, 0
    ];
  }
  if (name === 'hue-rotate') {
    const c = Math.cos(v * Math.PI / 180), s = Math.sin(v * Math.PI / 180);
    return [
      0.213 + 0.787 * c - 0.213 * s, 0.715 - 0.715 * c - 0.715 * s, 0.072 - 0.072 * c + 0.928 * s, 0,
      0.213 - 0.213 * c + 0.143 * s, 0.715 + 0.285 * c + 0.14 * s, 0.072 - 0.072 * c - 0.283 * s, 0,
      0.213 - 0.213 * c - 0.787 * s, 0.715 - 0.715 * c + 0.715 * s, 0.072 + 0.928 * c + 0.072 * s, 0
    ];
  }
  return diag(1, 0);
}

function multiply(next, prev) {
  const out = new Array(12);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      let sum = c === 3 ? next[r * 4 + 3] : 0;
      for (let k = 0; k < 3; k++) sum += next[r * 4 + k] * prev[k * 4 + c];
      out[r * 4 + c] = sum;
    }
  }
  return out;
}

/** Fallback piksel: semua operasi warna digabung jadi satu kali loop. */
function applyColorPixels(ctx, w, h, ops) {
  const m = ops.reduce((acc, [n, v]) => multiply(opMatrix(n, v), acc), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    d[i] = m[0] * r + m[1] * g + m[2] * b + m[3];
    d[i + 1] = m[4] * r + m[5] * g + m[6] * b + m[7];
    d[i + 2] = m[8] * r + m[9] * g + m[10] * b + m[11];
  }
  ctx.putImageData(img, 0, 0);
}

/** Salinan buram; tanpa ctx.filter memakai perkecil-perbesar bertahap. */
function blurredCopy(source, radius) {
  const w = source.width, h = source.height;
  const out = makeCanvas(w, h);
  const octx = out.getContext('2d');
  octx.drawImage(source, 0, 0);
  if (supportsCanvasFilter()) {
    octx.filter = `blur(${round(radius)}px)`;
    octx.drawImage(source, 0, 0);
    octx.filter = 'none';
    return out;
  }
  const factor = Math.max(1.5, radius);
  let current = source;
  let cw = w, ch = h;
  const targetW = Math.max(1, Math.round(w / factor));
  const targetH = Math.max(1, Math.round(h / factor));
  while (cw > targetW || ch > targetH) {
    cw = Math.max(targetW, Math.round(cw / 2));
    ch = Math.max(targetH, Math.round(ch / 2));
    const step = makeCanvas(cw, ch);
    const sctx = step.getContext('2d');
    sctx.imageSmoothingEnabled = true;
    sctx.drawImage(current, 0, 0, cw, ch);
    if (current !== source) release(current);
    current = step;
  }
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(current, 0, 0, w, h);
  if (current !== source) release(current);
  return out;
}

function sharpen(ctx, canvas, amount, radius) {
  const w = canvas.width, h = canvas.height;
  const copy = blurredCopy(canvas, radius);
  const soft = copy.getContext('2d').getImageData(0, 0, w, h).data;
  release(copy);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] += (d[i] - soft[i]) * amount;
    d[i + 1] += (d[i + 1] - soft[i + 1]) * amount;
    d[i + 2] += (d[i + 2] - soft[i + 2]) * amount;
  }
  ctx.putImageData(img, 0, 0);
}

function fillBlend(ctx, w, h, style, blend, alpha) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = blend;
  const supported = ctx.globalCompositeOperation === blend;
  ctx.globalAlpha = Math.min(1, supported ? alpha : alpha * 0.35);
  ctx.fillStyle = style;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

let grainTile = null;

/** Tile noise 192px dibuat sekali; seed tetap agar hasil ekspor konsisten. */
function getGrainTile() {
  if (grainTile) return grainTile;
  const size = 192;
  const tile = makeCanvas(size, size);
  const tctx = tile.getContext('2d');
  const img = tctx.createImageData(size, size);
  let seed = 123456789;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (rand() + rand() - 1) * 110;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  tctx.putImageData(img, 0, 0);
  grainTile = tile;
  return tile;
}

function drawGrain(ctx, w, h, strength) {
  const scale = Math.max(1, Math.max(w, h) / 1280);
  const pattern = ctx.createPattern(getGrainTile(), 'repeat');
  if (!pattern) return;
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  if (ctx.globalCompositeOperation === 'overlay') {
    ctx.globalAlpha = strength * 0.55;
    ctx.scale(scale, scale);
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, w / scale, h / scale);
  }
  ctx.restore();
}

function drawVignette(ctx, w, h, strength) {
  const radius = Math.hypot(w, h) / 2;
  const g = ctx.createRadialGradient(w / 2, h / 2, radius * 0.45, w / 2, h / 2, radius);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.6, `rgba(0,0,0,${round(strength * 0.3)})`);
  g.addColorStop(1, `rgba(0,0,0,${round(strength * 0.85)})`);
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/** Ubah area (0,0,width,height) pada transform aktif menjadi piksel perangkat. */
function deviceRect(ctx, width, height) {
  const t = ctx.getTransform ? ctx.getTransform() : { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  const points = [[0, 0], [width, 0], [0, height], [width, height]];
  const xs = points.map(([x, y]) => t.a * x + t.c * y + t.e);
  const ys = points.map(([x, y]) => t.b * x + t.d * y + t.f);
  const x = Math.max(0, Math.floor(Math.min(...xs)));
  const y = Math.max(0, Math.floor(Math.min(...ys)));
  const right = Math.min(ctx.canvas.width, Math.ceil(Math.max(...xs)));
  const bottom = Math.min(ctx.canvas.height, Math.ceil(Math.max(...ys)));
  return { x, y, w: right - x, h: bottom - y };
}

/** Terapkan grading pada isi canvas yang sudah digambar (area 0,0,width,height). */
export function applyFilterToCanvas(ctx, width, height, presetId, adj, intensity = 100) {
  if (!ctx || !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
  const p = getPresetById(presetId);
  const k = strength(intensity);
  const fx = resolveEffects(p, adj, k);
  const ops = baseOps(p, fx, k);
  const overlayAlpha = p.overlayAlpha * k;
  if (!ops.length && !overlayAlpha && !Object.values(fx).some((v) => v !== 0)) return;

  const rect = deviceRect(ctx, width, height);
  if (rect.w <= 0 || rect.h <= 0) return;
  const { w, h } = rect;
  const unit = Math.max(w, h) / 720;
  const temps = [];
  const keep = (c) => { temps.push(c); return c; };
  const attempt = (name, fn) => {
    try { fn(); } catch (e) { console.warn('[filters] ' + name + ' dilewati:', e); }
  };

  try {
    let work = keep(makeCanvas(w, h));
    let wctx = work.getContext('2d', { willReadFrequently: true });
    wctx.drawImage(ctx.canvas, rect.x, rect.y, w, h, 0, 0, w, h);

    // 1. Warna dasar
    if (ops.length) {
      if (supportsCanvasFilter()) {
        const graded = keep(makeCanvas(w, h));
        const gctx = graded.getContext('2d', { willReadFrequently: true });
        gctx.filter = opsToCss(ops);
        gctx.drawImage(work, 0, 0);
        gctx.filter = 'none';
        release(work);
        work = graded;
        wctx = gctx;
      } else {
        attempt('warna', () => applyColorPixels(wctx, w, h, ops));
      }
    }

    // 2. Clarity
    if (fx.clarity > 0) {
      attempt('clarity', () => sharpen(wctx, work, fx.clarity / 130, Math.max(1, 3 * unit)));
    } else if (fx.clarity < 0) {
      attempt('clarity', () => {
        const soft = keep(blurredCopy(work, Math.max(1, 3 * unit)));
        wctx.save();
        wctx.globalAlpha = -fx.clarity / 160;
        wctx.drawImage(soft, 0, 0);
        wctx.restore();
        release(soft);
      });
    }

    // 3. Blur (soft focus)
    if (fx.blur > 0) {
      attempt('blur', () => {
        const soft = keep(blurredCopy(work, Math.max(0.5, fx.blur * 0.08 * unit)));
        wctx.save();
        wctx.globalAlpha = Math.min(1, 0.4 + fx.blur / 60) * Math.min(1, fx.blur / 10);
        wctx.drawImage(soft, 0, 0);
        wctx.restore();
        release(soft);
      });
    }

    // 4. Warmth, tint, fade
    fillBlend(wctx, w, h, fx.warmth >= 0 ? '#ff8a00' : '#0077ff', 'soft-light', Math.abs(fx.warmth) / 100 * 0.55);
    fillBlend(wctx, w, h, fx.tintGreen >= 0 ? '#00e05a' : '#ff00aa', 'soft-light', Math.abs(fx.tintGreen) / 100 * 0.45);
    fillBlend(wctx, w, h, '#3c3838', 'screen', fx.fade / 100 * 0.75);

    // 5. Overlay preset
    fillBlend(wctx, w, h, p.overlayColor, p.overlayBlend, overlayAlpha);

    // 6. Glow (bloom)
    if (fx.glow > 0) {
      attempt('glow', () => {
        const bloom = keep(blurredCopy(work, Math.max(2, 10 * unit)));
        wctx.save();
        wctx.globalCompositeOperation = 'screen';
        wctx.globalAlpha = fx.glow / 100 * 0.45;
        wctx.drawImage(bloom, 0, 0);
        wctx.restore();
        release(bloom);
      });
    }

    // 7. Grain dan vignette
    if (fx.grain > 0) attempt('grain', () => drawGrain(wctx, w, h, fx.grain / 100));
    if (fx.vignette > 0) drawVignette(wctx, w, h, fx.vignette / 100);

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowColor = 'transparent';
    if ('filter' in ctx) ctx.filter = 'none';
    ctx.clearRect(rect.x, rect.y, w, h);
    ctx.drawImage(work, rect.x, rect.y);
    ctx.restore();
  } finally {
    temps.forEach(release);
  }
}

export const FILTER_CATEGORIES = Object.freeze(
  [['all', 'Semua'], ['natural', 'Natural'], ['bright', 'Cerah'], ['warm', 'Hangat'], ['cool', 'Sejuk'], ['cute', 'Cute'], ['retro', 'Film'], ['mono', 'Mono']]
    .map(([id, label]) => Object.freeze({ id, label, labelKey: 'filter.cat.' + id }))
);

export function getFiltersByCategory(cat) {
  if (!cat || cat === 'all') return FILTER_PRESETS;
  return FILTER_PRESETS.filter((p) => p.category === cat);
}

export function getPresetOverlayStyle(presetId, intensity = 100) {
  const p = getPresetById(presetId);
  const k = strength(intensity);
  return {
    cssFilter: buildCssFilterString(p.id, undefined, intensity),
    color: p.overlayColor,
    blend: p.overlayBlend === 'source-over' ? 'normal' : p.overlayBlend,
    alpha: round(p.overlayAlpha * k),
    vignette: round(p.vignette * k),
    grain: round(p.grain * k),
    glow: round(p.glow * k),
    swatch: p.swatch
  };
}

export function getFilterShortLabel(preset) {
  return preset?.shortLabel || preset?.label || '';
}

/** Data URL JPEG; sumber kosong/hitam diganti gradien swatch preset. */
export function renderFilterThumbnail(source, presetId, opts = {}) {
  const size = Math.round(clamp(opts?.size || 120, 32, 512));
  const quality = opts?.quality || 0.82;
  const p = getPresetById(presetId);
  const canvas = makeCanvas(size, size);
  try {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const sw = source ? source.videoWidth || source.naturalWidth || source.width : 0;
    const sh = source ? source.videoHeight || source.naturalHeight || source.height : 0;
    if (sw && sh && source.complete !== false) {
      try {
        const side = Math.min(sw, sh);
        ctx.drawImage(source, (sw - side) / 2, (sh - side) / 2, side, side, 0, 0, size, size);
        const d = ctx.getImageData(0, 0, size, size).data;
        let lit = false;
        for (let i = 0; i < d.length && !lit; i += 64) lit = d[i + 3] > 0 && d[i] + d[i + 1] + d[i + 2] > 45;
        if (lit) {
          applyFilterToCanvas(ctx, size, size, p.id, opts?.adj, opts?.intensity ?? 100);
          return canvas.toDataURL('image/jpeg', quality);
        }
      } catch (e) {
        console.warn('[filters] thumbnail memakai swatch:', e);
      }
    }
    const g = ctx.createLinearGradient(0, 0, size, size);
    g.addColorStop(0, p.swatch[0]);
    g.addColorStop(1, p.swatch[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return canvas.toDataURL('image/jpeg', quality);
  } catch (e) {
    console.warn('[filters] thumbnail gagal:', e);
    return '';
  } finally {
    release(canvas);
  }
}
