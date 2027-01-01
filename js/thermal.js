import * as config from './config.js';

const DOTS = { 58: 384, 80: 576 };
const MIN_DOTS = 128;
const MAX_DOTS = 1664;
const PRINT_MM = { 58: 48, 80: 72 };
const MODES = ['floyd-steinberg', 'atkinson', 'threshold'];

const KERNELS = {
  'floyd-steinberg': [[1, 0, 7 / 16], [-1, 1, 3 / 16], [0, 1, 5 / 16], [1, 1, 1 / 16]],
  atkinson: [[1, 0, 1 / 8], [2, 0, 1 / 8], [-1, 1, 1 / 8], [0, 1, 1 / 8], [1, 1, 1 / 8], [0, 2, 1 / 8]]
};

const clamp = (value, min, max, fallback) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
};

// Menerima mm (58, 80, '80mm') atau px/dots (384, 576).
const resolveThermalWidth = (w) => {
  const number = Math.round(parseFloat(w));
  if (DOTS[number]) return DOTS[number];
  return number >= MIN_DOTS && number <= MAX_DOTS ? number : DOTS[58];
};

const requestedWidth = (options) => resolveThermalWidth(
  options.width ?? options.widthMm ?? config.THERMAL_CONFIG?.defaultWidth
);

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function resize(source, width, height) {
  let current = source;
  while (current.width > width * 2) {
    const half = makeCanvas(Math.round(current.width / 2), Math.max(1, Math.round(current.height / 2)));
    half.getContext('2d').drawImage(current, 0, 0, half.width, half.height);
    current = half;
  }
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(current, 0, 0, width, height);
  return canvas;
}

export function prepareThermalCanvas(sourceCanvas, options = {}) {
  if (!sourceCanvas || !sourceCanvas.width || !sourceCanvas.height) {
    throw new Error('INVALID_CANVAS');
  }
  const defaults = config.THERMAL_CONFIG || {};
  const requested = options.mode || defaults.defaultMode;
  const mode = MODES.includes(requested) ? requested : 'floyd-steinberg';
  const threshold = clamp(options.threshold, 0, 255, 128);
  const contrast = clamp(options.contrast, -100, 100, 15);
  const brightness = clamp(options.brightness, -100, 100, 10);

  const width = requestedWidth(options);
  const height = Math.max(1, Math.round(sourceCanvas.height * width / sourceCanvas.width));
  const canvas = resize(sourceCanvas, width, height);
  const ctx = canvas.getContext('2d');
  const image = ctx.getImageData(0, 0, width, height);
  const data = image.data;
  const gray = new Float32Array(width * height);
  const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));

  for (let i = 0; i < gray.length; i += 1) {
    const p = i * 4;
    const luma = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
    gray[i] = Math.min(255, Math.max(0, factor * (luma - 128) + 128 + brightness));
  }

  const kernel = KERNELS[mode];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = y * width + x;
      const value = gray[i] >= threshold ? 255 : 0;
      if (kernel) {
        const error = gray[i] - value;
        for (const [dx, dy, weight] of kernel) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < width && ny < height) gray[ny * width + nx] += error * weight;
        }
      }
      const p = i * 4;
      data[p] = data[p + 1] = data[p + 2] = value;
      data[p + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

export async function exportThermalPng(sourceCanvas, options = {}) {
  await new Promise((resolve) => setTimeout(resolve, 0));
  const canvas = prepareThermalCanvas(sourceCanvas, options);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('EXPORT_FAILED'))), 'image/png');
  });
}

let cleanupTimer = 0;

function cleanupPrint() {
  clearTimeout(cleanupTimer);
  window.removeEventListener('afterprint', scheduleCleanup);
  window.removeEventListener('pointerdown', cleanupPrint, true);
  document.body?.classList.remove('pb-printing-thermal');
  const style = document.getElementById('pb-thermal-print-style');
  if (style) style.textContent = '';
  const stage = document.getElementById('print-stage');
  if (!stage?.dataset.url) return;
  URL.revokeObjectURL(stage.dataset.url);
  delete stage.dataset.url;
  stage.replaceChildren();
  if (stage.dataset.wasHidden) stage.classList.add('hidden');
  delete stage.dataset.wasHidden;
}

// Dijeda: sebagian browser HP memicu afterprint sebelum pratinjau selesai dirender.
function scheduleCleanup() {
  clearTimeout(cleanupTimer);
  cleanupTimer = setTimeout(cleanupPrint, 1000);
}

export async function triggerThermalPrint(sourceCanvas, options = {}) {
  if (!document.body) {
    await new Promise((resolve) => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
  }
  cleanupPrint();
  const mm = requestedWidth(options) >= DOTS[80] ? 80 : 58;
  const blob = await exportThermalPng(sourceCanvas, options);

  let stage = document.getElementById('print-stage');
  if (!stage) {
    stage = document.createElement('div');
    stage.id = 'print-stage';
  }
  document.body.appendChild(stage);

  let style = document.getElementById('pb-thermal-print-style');
  if (!style) {
    style = document.createElement('style');
    style.id = 'pb-thermal-print-style';
    (document.head || document.documentElement).appendChild(style);
  }

  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.alt = '';
  try {
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('PRINT_IMAGE_FAILED'));
      img.src = url;
    });
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }

  cleanupPrint();
  stage.dataset.url = url;
  if (stage.classList.contains('hidden')) stage.dataset.wasHidden = '1';
  stage.classList.remove('hidden');
  stage.removeAttribute('hidden');
  stage.replaceChildren(img);

  const pageHeight = Math.ceil(img.naturalHeight * PRINT_MM[mm] / img.naturalWidth) + 6;
  style.textContent = `
    @media screen { #print-stage { display: none !important; } }
    @media print {
      @page { size: ${mm}mm ${Math.max(pageHeight, mm + 1)}mm; margin: 0; }
      html, body.pb-printing-thermal {
        margin: 0 !important; padding: 0 !important; background: #fff !important;
        width: ${mm}mm !important; height: auto !important; min-height: 0 !important;
      }
      body.pb-printing-thermal > :not(#print-stage) { display: none !important; }
      body.pb-printing-thermal > #print-stage {
        display: block !important; position: static !important; visibility: visible !important;
        width: ${mm}mm !important; margin: 0 !important; padding: 0 !important;
      }
      body.pb-printing-thermal > #print-stage img {
        display: block !important; visibility: visible !important;
        width: ${PRINT_MM[mm]}mm !important; height: auto !important;
        max-width: none !important; margin: 0 auto !important; image-rendering: pixelated;
      }
    }`;

  document.body.classList.add('pb-printing-thermal');
  window.addEventListener('afterprint', scheduleCleanup, { once: true });
  window.print();
  // Cadangan bila afterprint tidak pernah terpicu.
  setTimeout(() => {
    if (stage.dataset.url === url) window.addEventListener('pointerdown', cleanupPrint, { once: true, capture: true });
  }, 500);
}
