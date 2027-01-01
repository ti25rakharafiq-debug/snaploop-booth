import * as config from './config.js';
import { canSaveFree } from './monetization.js';
import { emit } from './events.js';

const SIZES = {
  '2r': [709, 1063],
  '4r': [1200, 1800],
  story: [1080, 1920],
  square: [1080, 1080],
  sheet: [1800, 1200]
};

const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
const DOWNLOAD_EXT = { ...EXT, 'video/mp4': 'mp4', 'video/webm': 'webm' };
const FORMAT_ALIAS = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

function toBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(resolve, type, quality);
    } catch (error) {
      reject(error);
    }
  });
}

export function generateFilename(prefix = 'snaploop-booth', ext = 'png') {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  const date = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
  const time = `${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  const cleanExt = String(ext).replace(/^\./, '').toLowerCase() || 'png';
  return `${prefix || 'snaploop-booth'}-${date}-${time}.${cleanExt}`;
}

export async function exportCanvasAsBlob(canvas, format = 'image/png', quality = 0.92) {
  if (!canvas || !canvas.width || !canvas.height) throw new Error('INVALID_CANVAS');
  const requested = FORMAT_ALIAS[String(format).toLowerCase()] || format;
  const type = EXT[requested] ? requested : 'image/png';
  const number = Number(quality);
  const q = Math.min(1, Math.max(0.5, Number.isFinite(number) ? number : 0.92));

  if (type === 'image/webp') {
    const webp = await toBlob(canvas, type, q);
    if (webp && webp.type === type) return webp;
    return exportCanvasAsBlob(canvas, 'image/jpeg', q);
  }

  let target = canvas;
  if (type === 'image/jpeg') {
    target = makeCanvas(canvas.width, canvas.height);
    const ctx = target.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, target.width, target.height);
    ctx.drawImage(canvas, 0, 0);
  }
  try {
    const blob = await toBlob(target, type, q);
    if (!blob) throw new Error('EXPORT_FAILED');
    return blob;
  } finally {
    if (target !== canvas) {
      target.width = 0;
      target.height = 0;
    }
  }
}

function drawContain(ctx, source, x, y, width, height) {
  const scale = Math.min(width / source.width, height / source.height);
  const w = source.width * scale;
  const h = source.height * scale;
  ctx.drawImage(source, x + (width - w) / 2, y + (height - h) / 2, w, h);
}

function frameColorOf(source, options) {
  if (options.frameColor) return options.frameColor;
  try {
    const probe = makeCanvas(1, 1);
    const ctx = probe.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 1, 1);
    ctx.drawImage(source, 2, 2, 1, 1, 0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return `rgb(${r}, ${g}, ${b})`;
  } catch (error) {
    return '#f4a6c8';
  }
}

function backgroundOf(source, options) {
  const choice = options.background || 'white';
  if (choice === 'white') return '#ffffff';
  if (choice === 'frame') return frameColorOf(source, options);
  return choice;
}

function paintStoryBackground(ctx, source, width, height, color) {
  const tiny = makeCanvas(27, 48);
  const tinyCtx = tiny.getContext('2d');
  const scale = Math.max(tiny.width / source.width, tiny.height / source.height);
  const w = source.width * scale;
  const h = source.height * scale;
  tinyCtx.drawImage(source, (tiny.width - w) / 2, (tiny.height - h) / 2, w, h);

  const middle = makeCanvas(216, 384);
  const middleCtx = middle.getContext('2d');
  middleCtx.imageSmoothingQuality = 'high';
  middleCtx.drawImage(tiny, 0, 0, middle.width, middle.height);

  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(middle, 0, 0, width, height);

  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  const shade = ctx.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, 'rgba(255,255,255,0.28)');
  shade.addColorStop(0.5, 'rgba(255,255,255,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.3)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
}

async function withDpi(blob, dpi) {
  if (blob.type !== 'image/jpeg') return blob;
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (bytes.length < 18) return blob;
  const isJfif = bytes[2] === 0xff && bytes[3] === 0xe0 && bytes[6] === 0x4a;
  if (!isJfif) return blob;
  bytes[13] = 1;
  bytes[14] = bytes[16] = dpi >> 8;
  bytes[15] = bytes[17] = dpi & 255;
  return new Blob([bytes], { type: blob.type });
}

export async function exportPrintPreset(sourceCanvas, presetId, options = {}) {
  if (!sourceCanvas || !sourceCanvas.width || !sourceCanvas.height) {
    throw new Error('INVALID_CANVAS');
  }
  const id = String(presetId).toLowerCase();
  if (!SIZES[id]) throw new Error('UNKNOWN_PRESET');
  if (!(await canSaveFree())) {
    const error = new Error('SAVE_LOCKED');
    error.code = 'SAVE_LOCKED';
    throw error;
  }

  const preset = (Array.isArray(config.PRINT_PRESETS) ? config.PRINT_PRESETS.find((p) => p.id === id) : config.PRINT_PRESETS?.[id]) || {};
  // 'sheet' = lembar 4R landscape berisi 2 strip 2R, sama dengan 2R double.
  const double = id === 'sheet' || (id === '2r' && Boolean(options.double));
  const [tileW, tileH] = SIZES[id === 'sheet' ? '2r' : id];
  const width = double ? 1800 : tileW;
  const height = double ? 1200 : tileH;
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const isPrint = id === '2r' || id === '4r' || id === 'sheet';
  if (id === 'story') {
    paintStoryBackground(ctx, sourceCanvas, width, height, frameColorOf(sourceCanvas, options));
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 36;
    ctx.shadowOffsetY = 16;
    drawContain(ctx, sourceCanvas, 80, 150, width - 160, height - 300);
    ctx.restore();
  } else {
    ctx.fillStyle = backgroundOf(sourceCanvas, options);
    ctx.fillRect(0, 0, width, height);
    const margin = Number(options.margin ?? preset.margin ?? (isPrint ? 36 : 48));
    if (double) {
      const left = (width - tileW * 2) / 2;
      const top = (height - tileH) / 2;
      for (let i = 0; i < 2; i += 1) {
        drawContain(ctx, sourceCanvas, left + i * tileW + margin, top + margin,
          tileW - margin * 2, tileH - margin * 2);
      }
      ctx.save();
      ctx.strokeStyle = '#999999';
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 10]);
      for (const x of [left, left + tileW, left + tileW * 2]) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      drawContain(ctx, sourceCanvas, margin, margin, width - margin * 2, height - margin * 2);
    }
  }

  const format = options.format || (isPrint ? 'image/jpeg' : 'image/png');
  const blob = await exportCanvasAsBlob(canvas, format, options.quality ?? 0.95);
  return isPrint ? withDpi(blob, 300) : blob;
}

export function downloadBlob(blob, filename) {
  if (!blob) throw new Error('INVALID_BLOB');
  const ext = DOWNLOAD_EXT[String(blob.type).split(';')[0].trim().toLowerCase()];
  let name = filename || generateFilename('snaploop-booth', ext || 'bin');
  if (ext) name = name.replace(/\.(png|jpe?g|webp|mp4|webm|bin)$/i, `.${ext}`);

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  emit('export:done', { filename: name, type: blob.type, size: blob.size });
}
