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
    grain: 0, vignette: 0, warmth: 0, tintGreen: 0, fade: 0, glow: 0, blur: 0,
    ...extra
  });
}

const tone = (overlayColor, overlayBlend, overlayAlpha) => ({ overlayColor, overlayBlend, overlayAlpha });

export const FILTER_PRESETS = Object.freeze([
  // Natural
  preset('normal', 'Normal', 'natural', 'none'),
  preset('clean-bright', 'Clean Bright', 'natural', 'brightness(1.08) contrast(1.03) saturate(1.04)'),
  preset('fresh-air', 'Fresh Air', 'natural', 'brightness(1.05) saturate(1.16)', { warmth: -10, tintGreen: 8 }),
  preset('studio-hd', 'Studio HD', 'natural', 'contrast(1.14) saturate(1.08)', { vignette: 10 }),
  // Cerah & jelas
  preset('super-bright', 'Super Bright', 'bright', 'brightness(1.22) contrast(0.96) saturate(1.08)', { glow: 12 }),
  preset('crisp-clear', 'Crisp Clear', 'bright', 'brightness(1.04) contrast(1.22) saturate(1.14)'),
  preset('soft-skin', 'Soft Skin', 'bright', 'brightness(1.08) contrast(0.92) saturate(0.98)', { glow: 35, blur: 6, warmth: 8 }),
  preset('ivory-glow', 'Ivory Glow', 'bright', 'brightness(1.12) contrast(0.94) sepia(0.12)', { glow: 40, ...tone('#fff3dc', 'soft-light', 0.35) }),
  // Hangat & hijau/kuning
  preset('warm-golden', 'Warm Golden', 'warm', 'brightness(1.04) saturate(1.18) sepia(0.14)', { warmth: 35, ...tone('#ffc24d', 'soft-light', 0.22) }),
  preset('sunset-honey', 'Sunset Honey', 'warm', 'contrast(1.06) saturate(1.28) hue-rotate(-8deg)', { warmth: 45, vignette: 18, ...tone('#ff7a45', 'soft-light', 0.3) }),
  preset('amber-cafe', 'Amber Cafe', 'warm', 'brightness(0.97) contrast(1.08) saturate(0.9) sepia(0.28)', { warmth: 25, vignette: 30, grain: 14 }),
  preset('fresh-green', 'Fresh Green', 'warm', 'brightness(1.06) saturate(1.2)', { tintGreen: 30, warmth: 6 }),
  preset('matcha-film', 'Matcha Film', 'warm', 'contrast(0.92) saturate(0.82) sepia(0.16)', { tintGreen: 34, fade: 28, grain: 22, ...tone('#9bbf6a', 'soft-light', 0.25) }),
  preset('mint-breeze', 'Mint Breeze', 'warm', 'brightness(1.1) contrast(0.95) saturate(0.96)', { tintGreen: 20, warmth: -18, ...tone('#b8ffe6', 'soft-light', 0.32) }),
  preset('emerald-garden', 'Emerald Garden', 'warm', 'brightness(0.98) contrast(1.14) saturate(1.22) hue-rotate(6deg)', { tintGreen: 25, vignette: 24, ...tone('#0f7a55', 'soft-light', 0.22) }),
  // Sejuk & estetik
  preset('cool-icy', 'Cool Icy', 'cool', 'brightness(1.08) contrast(1.06) saturate(0.9)', { warmth: -42, ...tone('#cfeaff', 'soft-light', 0.3) }),
  preset('nordic-blue', 'Nordic Blue', 'cool', 'contrast(1.1) saturate(0.74)', { warmth: -30, fade: 14, ...tone('#3f6f9f', 'soft-light', 0.34) }),
  preset('moonlight', 'Moonlight', 'cool', 'brightness(0.9) contrast(1.12) saturate(0.6)', { warmth: -38, vignette: 38, glow: 16, ...tone('#28356e', 'soft-light', 0.3) }),
  preset('lavender-mist', 'Lavender Mist', 'cool', 'brightness(1.08) contrast(0.9) saturate(0.94)', { tintGreen: -24, fade: 20, glow: 24, ...tone('#b9a3ff', 'soft-light', 0.4) }),
  // Cute / Korea
  preset('peach-milk', 'Peach Milk', 'cute', 'brightness(1.12) contrast(0.9) saturate(1.04)', { warmth: 16, fade: 18, glow: 18, ...tone('#ffc4a8', 'soft-light', 0.42) }),
  preset('strawberry-pop', 'Strawberry Pop', 'cute', 'brightness(1.06) contrast(1.06) saturate(1.34)', { tintGreen: -22, ...tone('#ff5c8a', 'soft-light', 0.26) }),
  preset('cotton-candy', 'Cotton Candy', 'cute', 'brightness(1.1) contrast(0.93) saturate(1.16) hue-rotate(-4deg)', { warmth: -12, tintGreen: -16, glow: 30, ...tone('#ffb3e6', 'screen', 0.14) }),
  preset('polaroid-cream', 'Polaroid Cream', 'cute', 'brightness(1.07) contrast(0.94) saturate(0.9) sepia(0.18)', { fade: 30, vignette: 16, grain: 12, ...tone('#fff0c9', 'multiply', 0.18) }),
  // Retro / film / Y2K
  preset('vintage-90s', 'Vintage 90s', 'retro', 'contrast(0.94) saturate(0.86) sepia(0.3)', { fade: 34, grain: 40, vignette: 28, ...tone('#c98b5a', 'soft-light', 0.24) }),
  preset('kodak-warm', 'Kodak Warm', 'retro', 'brightness(1.03) contrast(1.12) saturate(1.2) sepia(0.1)', { warmth: 30, grain: 24, vignette: 20 }),
  preset('fujifilm-green', 'Fujifilm Green', 'retro', 'contrast(1.08) saturate(1.06)', { tintGreen: 22, warmth: -8, fade: 12, grain: 20, ...tone('#1f8f7a', 'soft-light', 0.16) }),
  preset('y2k-chrome', 'Y2K Chrome', 'retro', 'brightness(1.14) contrast(1.24) saturate(0.78) hue-rotate(10deg)', { warmth: -22, glow: 34, grain: 18, ...tone('#a9c8ff', 'overlay', 0.18) }),
  preset('sepia-classic', 'Sepia Classic', 'retro', 'sepia(0.92) contrast(1.04)', { fade: 16, grain: 26, vignette: 34 }),
  // Monokrom & artistik
  preset('bw-crisp', 'B&W Crisp', 'mono', 'grayscale(1) brightness(1.04) contrast(1.24)'),
  preset('noir-moody', 'Noir Moody', 'mono', 'grayscale(1) brightness(0.88) contrast(1.42)', { vignette: 55, grain: 30 }),
  preset('dreamy-blur', 'Dreamy Blur', 'mono', 'brightness(1.08) contrast(0.92) saturate(1.06)', { blur: 22, glow: 55, fade: 12 }),
  preset('cinematic-teal', 'Cinematic Teal', 'mono', 'contrast(1.18) saturate(1.1) sepia(0.2) hue-rotate(-12deg)', { vignette: 32, fade: 8, ...tone('#0b7f8c', 'soft-light', 0.38) })
]);

const PRESET_MAP = new Map(FILTER_PRESETS.map((p) => [p.id, p]));

export function getPresetById(presetId) {
  return PRESET_MAP.get(presetId) || PRESET_MAP.get('normal');
}

function clamp(value, min, max) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : 0;
}

/** Gabungkan efek bawaan preset dengan slider manual. */
function resolveEffects(p, adj) {
  const out = {};
  for (const key of Object.keys(DEFAULT_ADJUSTMENTS)) {
    const min = SIGNED.includes(key) ? -100 : 0;
    out[key] = clamp((Number(p[key]) || 0) + (Number(adj && adj[key]) || 0), min, 100);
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
function baseOps(p, fx) {
  const ops = parseOps(p.cssFilter);
  if (fx.brightness) ops.push(['brightness', 1 + fx.brightness / 200]);
  if (fx.contrast) ops.push(['contrast', 1 + fx.contrast / 200]);
  if (fx.saturation) ops.push(['saturate', 1 + fx.saturation / 100]);
  return ops;
}

/**
 * String CSS filter untuk preview live (pendekatan cepat). Overlay, grain,
 * vignette, dan glow baru diterapkan penuh oleh applyFilterToCanvas.
 */
export function buildCssFilterString(presetId, adj) {
  const p = getPresetById(presetId);
  const fx = resolveEffects(p, adj);
  const ops = baseOps(p, fx);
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
export function applyFilterToCanvas(ctx, width, height, presetId, adj) {
  if (!ctx || !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
  const p = getPresetById(presetId);
  const fx = resolveEffects(p, adj);
  const ops = baseOps(p, fx);
  const hasEffect = ops.length || p.overlayAlpha || Object.values(fx).some((v) => v !== 0);
  if (!hasEffect) return;

  const rect = deviceRect(ctx, width, height);
  if (rect.w <= 0 || rect.h <= 0) return;
  const { w, h } = rect;
  const unit = Math.max(w, h) / 720;

  let work = makeCanvas(w, h);
  let wctx = work.getContext('2d', { willReadFrequently: true });
  wctx.drawImage(ctx.canvas, rect.x, rect.y, w, h, 0, 0, w, h);

  // 1. Warna dasar
  if (ops.length) {
    if (supportsCanvasFilter()) {
      const graded = makeCanvas(w, h);
      const gctx = graded.getContext('2d', { willReadFrequently: true });
      gctx.filter = opsToCss(ops);
      gctx.drawImage(work, 0, 0);
      gctx.filter = 'none';
      release(work);
      work = graded;
      wctx = gctx;
    } else {
      try {
        applyColorPixels(wctx, w, h, ops);
      } catch (e) {
        console.warn('[filters] piksel canvas tidak bisa dibaca:', e);
      }
    }
  }

  // 2. Clarity
  if (fx.clarity > 0) {
    try {
      sharpen(wctx, work, fx.clarity / 130, Math.max(1, 3 * unit));
    } catch (e) {
      console.warn('[filters] clarity dilewati:', e);
    }
  } else if (fx.clarity < 0) {
    const soft = blurredCopy(work, Math.max(1, 3 * unit));
    wctx.save();
    wctx.globalAlpha = -fx.clarity / 160;
    wctx.drawImage(soft, 0, 0);
    wctx.restore();
    release(soft);
  }

  // 3. Blur (soft focus)
  if (fx.blur > 0) {
    const soft = blurredCopy(work, Math.max(0.5, fx.blur * 0.08 * unit));
    wctx.save();
    wctx.globalAlpha = Math.min(1, 0.4 + fx.blur / 60);
    wctx.drawImage(soft, 0, 0);
    wctx.restore();
    release(soft);
  }

  // 4. Warmth, tint, fade
  fillBlend(wctx, w, h, fx.warmth >= 0 ? '#ff8a00' : '#0077ff', 'soft-light', Math.abs(fx.warmth) / 100 * 0.55);
  fillBlend(wctx, w, h, fx.tintGreen >= 0 ? '#00e05a' : '#ff00aa', 'soft-light', Math.abs(fx.tintGreen) / 100 * 0.45);
  fillBlend(wctx, w, h, '#3c3838', 'screen', fx.fade / 100 * 0.75);

  // 5. Overlay preset
  fillBlend(wctx, w, h, p.overlayColor, p.overlayBlend, p.overlayAlpha);

  // 6. Glow (bloom)
  if (fx.glow > 0) {
    const bloom = blurredCopy(work, Math.max(2, 10 * unit));
    wctx.save();
    wctx.globalCompositeOperation = 'screen';
    wctx.globalAlpha = fx.glow / 100 * 0.45;
    wctx.drawImage(bloom, 0, 0);
    wctx.restore();
    release(bloom);
  }

  // 7. Grain dan vignette
  if (fx.grain > 0) drawGrain(wctx, w, h, fx.grain / 100);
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
  release(work);
}

/** Data URL JPEG 120x120 (center crop); string kosong bila sumber belum siap. */
export function renderFilterThumbnail(sourceCanvasOrImg, presetId) {
  const src = sourceCanvasOrImg;
  if (!src || src.complete === false) return '';
  const sw = src.videoWidth || src.naturalWidth || src.width;
  const sh = src.videoHeight || src.naturalHeight || src.height;
  if (!sw || !sh) return '';
  const size = 120;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const side = Math.min(sw, sh);
  try {
    ctx.drawImage(src, (sw - side) / 2, (sh - side) / 2, side, side, 0, 0, size, size);
    applyFilterToCanvas(ctx, size, size, presetId);
    return canvas.toDataURL('image/jpeg', 0.82);
  } catch (e) {
    console.warn('[filters] thumbnail gagal:', e);
    return '';
  } finally {
    release(canvas);
  }
}
