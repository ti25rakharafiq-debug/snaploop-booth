// SnapLoop Booth - js/frames.js (Layer 1)
// Template frame prosedural Canvas 2D + registry frame PNG custom.
import * as CONFIG from './config.js';

const TAU = Math.PI * 2;
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

function make(id, nameId, nameEn, category, background, extra = {}) {
  return {
    id,
    name: nameId,
    nameEn,
    names: { id: nameId, en: nameEn },
    category,
    background,
    previewColor: background.color || background.colors[0],
    ink: '#3a3340',
    accent: '#ff7aa8',
    slotBorder: false,
    decor: 'none',
    caption: '',
    isCustom: false,
    ...extra
  };
}

const solid = (color) => ({ type: 'solid', color });
const grad = (colors, angle = 90) => ({ type: 'gradient', colors, angle });
const pat = (pattern, color, colors) => ({ type: 'pattern', pattern, color, colors });
const border = (color, width = 4) => ({ color, width });

export const FRAME_PRESETS = [
  // Polos / Solid
  make('solid-white', 'Putih Bersih', 'Pure White', 'solid', solid('#ffffff'), { slotBorder: border('#e6e3ea', 3) }),
  make('solid-cream', 'Cream Hangat', 'Warm Cream', 'solid', solid('#f6ecd9'), { ink: '#5b4632', accent: '#c98b5a' }),
  make('solid-black', 'Hitam Studio', 'Studio Black', 'solid', solid('#111114'), { ink: '#f5f5f7', accent: '#8e8e99', slotBorder: border('#34343c', 3) }),
  make('solid-pink', 'Soft Pink', 'Soft Pink', 'solid', solid('#ffd6e4'), { ink: '#8a2f55', accent: '#ff6f9f', decor: 'hearts' }),
  make('solid-blue', 'Baby Blue', 'Baby Blue', 'solid', solid('#cfe6ff'), { ink: '#23507d', accent: '#5a9ee8' }),
  make('solid-matcha', 'Matcha Mint', 'Matcha Mint', 'solid', solid('#d5ecd2'), { ink: '#2f5d3a', accent: '#6fae72' }),
  make('solid-lavender', 'Lavender', 'Lavender', 'solid', solid('#e3d8ff'), { ink: '#4b3689', accent: '#9a7ce8' }),
  make('solid-butter', 'Butter Yellow', 'Butter Yellow', 'solid', solid('#fff0b3'), { ink: '#6e5300', accent: '#f0b400' }),
  make('solid-coral', 'Coral Pop', 'Coral Pop', 'solid', solid('#ff7f6e'), { ink: '#ffffff', accent: '#ffe1a8', slotBorder: border('#ffffff', 8) }),

  // Gradient Modern
  make('grad-sunset', 'Sunset Glow', 'Sunset Glow', 'gradient', grad(['#ff9a62', '#ff5e8a', '#7b4bd1']), { ink: '#ffffff', accent: '#ffe08a', slotBorder: border('rgba(255,255,255,0.85)', 6) }),
  make('grad-cotton', 'Cotton Candy', 'Cotton Candy', 'gradient', grad(['#ffc3e1', '#e4d4ff', '#bfe4ff'], 120), { ink: '#5a3d78', accent: '#ffffff', slotBorder: border('#ffffff', 8), decor: 'hearts' }),
  make('grad-aurora', 'Aurora Mint', 'Aurora Mint', 'gradient', grad(['#b8ffd9', '#6fd6d0', '#5a7fd6'], 110), { ink: '#0f3a47', accent: '#ffffff' }),
  make('grad-neon', 'Cyber Neon', 'Cyber Neon', 'gradient', grad(['#12002b', '#2a0a5e', '#001f3f'], 100), { ink: '#7ffcff', accent: '#ff3df2', slotBorder: border('#7ffcff', 5), decor: 'neon' }),
  make('grad-rosegold', 'Rose Gold', 'Rose Gold', 'gradient', grad(['#f7d3c4', '#d99a8b', '#f3cfc0', '#b9776c'], 60), { ink: '#4d241f', accent: '#fff3e8', slotBorder: border('#fff3e8', 6), decor: 'corners' }),
  make('grad-ocean', 'Ocean Mist', 'Ocean Mist', 'gradient', grad(['#e3f6f5', '#9ed3dc', '#3f7ca8']), { ink: '#0d3554', accent: '#ffffff' }),

  // Pattern Lucu & Estetik
  make('pattern-polkadot', 'Polkadot Pastel', 'Pastel Polka Dot', 'pattern', pat('polkadot', '#fff4f8', ['#ffb3cc', '#b8d8ff', '#ffe29a', '#c4ecc4']), { slotBorder: border('#ffffff', 10) }),
  make('pattern-gingham', 'Kotak Gingham Pink', 'Pink Gingham', 'pattern', pat('gingham', '#fff7fa', ['#f0719b']), { ink: '#7c1f45', accent: '#ffffff', slotBorder: border('#ffffff', 10) }),
  make('pattern-checker', 'Checkerboard Y2K', 'Y2K Checkerboard', 'pattern', pat('checker', '#fdf6ff', ['#c9a7ff']), { ink: '#3b1c6e', accent: '#ff5fc4', slotBorder: border('#ffffff', 10), decor: 'sparkles' }),
  make('pattern-retro', 'Garis Retro', 'Retro Stripes', 'pattern', pat('stripes', '#f4e3c1', ['#d1495b', '#edae49', '#00798c']), { ink: '#3d2b1f', accent: '#d1495b', slotBorder: border('#3d2b1f', 5) }),
  make('pattern-starry', 'Starry Night', 'Starry Night', 'pattern', pat('starry', '#141a3c', ['#ffe9a3', '#ffffff']), { ink: '#ffe9a3', accent: '#ffe9a3', slotBorder: border('#ffe9a3', 4), decor: 'sparkles' }),
  make('pattern-confetti', 'Sparkle Confetti', 'Sparkle Confetti', 'pattern', pat('confetti', '#fffaf0', ['#ff5d8f', '#4cc9f0', '#ffbe0b', '#8ac926', '#9b5de5']), { decor: 'sparkles', accent: '#ffbe0b' }),
  make('pattern-cloud', 'Cloud Sky', 'Cloud Sky', 'pattern', pat('clouds', '#9fd3ff', ['#ffffff']), { ink: '#14548c', accent: '#ffffff', slotBorder: border('#ffffff', 10) }),
  make('pattern-news', 'Newspaper Vintage', 'Vintage Newspaper', 'pattern', pat('newspaper', '#e9e0cc', ['#5a5245']), { ink: '#2b261f', accent: '#2b261f', slotBorder: border('#2b261f', 4), caption: 'THE DAILY SNAP', captionFont: 'serif', decor: 'rules' }),
  make('pattern-film', 'Film Sprocket 35mm', '35mm Film Sprocket', 'pattern', pat('film', '#17140f', ['#f3efe4', '#e8a33d']), { ink: '#e8a33d', accent: '#e8a33d', decor: 'sprocket', slotRadius: 10 }),

  // Tema Event
  make('event-polaroid', 'Polaroid Classic', 'Polaroid Classic', 'event', pat('paper', '#fbfaf5', ['#8d8778']), { ink: '#33302a', slotRadius: 4, slotBorder: border('rgba(0,0,0,0.14)', 3) }),
  make('event-birthday', 'Birthday Celebration', 'Birthday Celebration', 'event', pat('confetti', '#fff1f6', ['#ff477e', '#ffd166', '#06d6a0', '#118ab2']), { ink: '#b3134f', accent: '#ff477e', decor: 'bunting', caption: 'HAPPY BIRTHDAY', slotBorder: border('#ffffff', 10) }),
  make('event-gridpaper', 'Aesthetic Grid Paper', 'Aesthetic Grid Paper', 'event', pat('grid', '#fdfcf7', ['#b9cbe0']), { ink: '#3f5670', accent: '#f4c95d', decor: 'tape', slotBorder: border('#3f5670', 3) }),
  make('event-gallery', 'Minimalist Gallery', 'Minimalist Gallery', 'event', solid('#f4f3f0'), { ink: '#1c1c1c', accent: '#1c1c1c', decor: 'gallery', caption: 'G A L L E R Y', captionFont: 'serif', slotRadius: 0, slotBorder: border('#1c1c1c', 2) })
];

const SHORT_LABELS = {
  'solid-white': 'Putih', 'solid-cream': 'Krem', 'solid-black': 'Hitam', 'solid-pink': 'Pink',
  'solid-blue': 'Biru', 'solid-matcha': 'Matcha', 'solid-lavender': 'Lavender', 'solid-butter': 'Butter',
  'solid-coral': 'Coral', 'grad-sunset': 'Senja', 'grad-cotton': 'Cotton', 'grad-aurora': 'Aurora',
  'grad-neon': 'Neon', 'grad-rosegold': 'Rose Gold', 'grad-ocean': 'Laut', 'pattern-polkadot': 'Polka',
  'pattern-gingham': 'Gingham', 'pattern-checker': 'Y2K', 'pattern-retro': 'Retro', 'pattern-starry': 'Malam',
  'pattern-confetti': 'Confetti', 'pattern-cloud': 'Langit', 'pattern-news': 'Koran', 'pattern-film': '35mm',
  'event-polaroid': 'Polaroid', 'event-birthday': 'Ultah', 'event-gridpaper': 'Grid', 'event-gallery': 'Galeri'
};

function swatchOf(frame) {
  return { bg: frame.previewColor, border: frame.slotBorder?.color || frame.ink, accent: frame.accent };
}

FRAME_PRESETS.forEach((frame) => {
  frame.shortLabel = SHORT_LABELS[frame.id];
  frame.swatch = swatchOf(frame);
});

const customRegistry = new Map();
let customCounter = 0;

export function getAllFrames() {
  return [...FRAME_PRESETS, ...customRegistry.values()];
}

export function getFrameById(id) {
  return FRAME_PRESETS.find((f) => f.id === id) || customRegistry.get(id) || null;
}

function resolveFrame(spec) {
  if (!spec) return FRAME_PRESETS[0];
  if (typeof spec === 'string') return getFrameById(spec) || FRAME_PRESETS[0];
  const base = getFrameById(spec.id || spec.frameId) || FRAME_PRESETS[0];
  return { ...base, ...spec, background: spec.background || base.background };
}

/* ---------- Frame PNG custom ---------- */

function readPngInfo(dataUrl) {
  const match = /^data:image\/png;base64,([A-Za-z0-9+/=\s]+)$/.exec(dataUrl || '');
  if (!match) throw new Error('Frame harus berupa file PNG.');
  const b64 = match[1].replace(/\s/g, '');
  const bin = atob(b64);
  const u32 = (o) => ((bin.charCodeAt(o) << 24) | (bin.charCodeAt(o + 1) << 16) | (bin.charCodeAt(o + 2) << 8) | bin.charCodeAt(o + 3)) >>> 0;
  if (bin.length < 33 || bin.slice(1, 4) !== 'PNG' || bin.slice(12, 16) !== 'IHDR') {
    throw new Error('File PNG rusak atau tidak valid.');
  }
  const colorType = bin.charCodeAt(25);
  let transparent = colorType === 4 || colorType === 6;
  for (let o = 8; !transparent && o + 8 <= bin.length;) {
    const length = u32(o);
    const type = bin.slice(o + 4, o + 8);
    if (type === 'tRNS') transparent = true;
    if (type === 'IDAT') break;
    o += length + 12;
  }
  return { width: u32(16), height: u32(20), bytes: bin.length, transparent };
}

export function registerCustomFramePng(dataUrl, name) {
  const info = readPngInfo(dataUrl);
  const maxBytes = (CONFIG.LIMITS && CONFIG.LIMITS.maxFrameBytes) || 10 * 1024 * 1024;
  if (info.bytes > maxBytes) throw new Error(`Ukuran frame maksimal ${Math.round(maxBytes / 1048576)} MB.`);
  if (info.width < 200 || info.height < 200) throw new Error('Dimensi frame minimal 200 x 200 piksel.');
  if (info.width > 8000 || info.height > 8000 || info.width * info.height > 40e6) {
    throw new Error('Dimensi frame terlalu besar (maksimal 8000 px per sisi, 40 MP).');
  }
  if (!info.transparent) throw new Error('PNG harus memiliki area transparan agar foto terlihat.');

  customCounter += 1;
  const label = String(name || 'Frame Custom').replace(/\.png$/i, '').slice(0, 60);
  const frame = make(`custom-${Date.now().toString(36)}-${customCounter}`, label, label, 'custom', solid('#ffffff'), {
    isCustom: true,
    dataUrl,
    width: info.width,
    height: info.height,
    slotRadius: 0
  });

  if (typeof Image !== 'undefined') {
    const img = new Image();
    const loaded = new Promise((resolve, reject) => {
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Gambar frame gagal dimuat.'));
    });
    loaded.catch(() => {});
    img.src = dataUrl;
    // non-enumerable supaya tidak ikut tersalin saat state di-serialisasi
    Object.defineProperty(frame, 'image', { value: img });
    Object.defineProperty(frame, 'loaded', { value: loaded });
  }
  frame.shortLabel = 'Custom';
  frame.swatch = swatchOf(frame);
  customRegistry.set(frame.id, frame);
  return frame;
}

/* ---------- Helper gambar ---------- */

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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

function dot(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

function sparkle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

function heart(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.8);
  ctx.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.7, y - s, x, y - s * 0.3);
  ctx.bezierCurveTo(x + s * 0.7, y - s, x + s * 1.4, y - s * 0.1, x, y + s * 0.8);
  ctx.fill();
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function linearGradient(ctx, w, h, colors, angle) {
  const rad = (angle * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  const g = ctx.createLinearGradient(w / 2 - dx * half, h / 2 - dy * half, w / 2 + dx * half, h / 2 + dy * half);
  colors.forEach((c, i) => g.addColorStop(colors.length === 1 ? 0 : i / (colors.length - 1), c));
  return g;
}

const PATTERNS = {
  polkadot(ctx, w, h, u, c) {
    const step = 110 * u;
    for (let row = 0, y = 0; y <= h + step; row++, y += step * 0.75) {
      for (let col = 0, x = row % 2 ? step / 2 : 0; x <= w + step; col++, x += step) {
        dot(ctx, x, y, 22 * u, c[(row + col) % c.length]);
      }
    }
  },
  gingham(ctx, w, h, u, c) {
    const cell = 60 * u;
    ctx.fillStyle = c[0];
    ctx.globalAlpha = 0.38;
    for (let x = 0; x < w; x += cell * 2) ctx.fillRect(x, 0, cell, h);
    for (let y = 0; y < h; y += cell * 2) ctx.fillRect(0, y, w, cell);
  },
  checker(ctx, w, h, u, c) {
    const cell = 70 * u;
    ctx.fillStyle = c[0];
    for (let row = 0; row * cell < h; row++) {
      for (let col = row % 2; col * cell < w; col += 2) ctx.fillRect(col * cell, row * cell, cell, cell);
    }
  },
  stripes(ctx, w, h, u, c) {
    const band = 46 * u;
    const period = band * (c.length + 3);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 4);
    const reach = Math.hypot(w, h) / 2;
    for (let x = -reach - period; x < reach + period; x += period) {
      c.forEach((color, i) => {
        ctx.fillStyle = color;
        ctx.fillRect(x + i * band, -reach, band + 0.5, reach * 2);
      });
    }
    ctx.restore();
  },
  starry(ctx, w, h, u, c) {
    const rnd = seeded(7);
    const count = Math.min(900, Math.round((w * h) / (9000 * u * u)));
    for (let i = 0; i < count; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const big = rnd() > 0.9;
      if (big) sparkle(ctx, x, y, (12 + rnd() * 14) * u, c[0]);
      else dot(ctx, x, y, (1.5 + rnd() * 3) * u, c[1]);
    }
  },
  confetti(ctx, w, h, u, c) {
    const rnd = seeded(21);
    const count = Math.min(700, Math.round((w * h) / (11000 * u * u)));
    for (let i = 0; i < count; i++) {
      const color = c[Math.floor(rnd() * c.length)];
      ctx.save();
      ctx.translate(rnd() * w, rnd() * h);
      ctx.rotate(rnd() * TAU);
      const kind = rnd();
      if (kind < 0.5) {
        ctx.fillStyle = color;
        ctx.fillRect(-14 * u, -5 * u, 28 * u, 10 * u);
      } else if (kind < 0.8) {
        dot(ctx, 0, 0, 8 * u, color);
      } else {
        sparkle(ctx, 0, 0, 18 * u, color);
      }
      ctx.restore();
    }
  },
  clouds(ctx, w, h, u, c) {
    ctx.fillStyle = linearGradient(ctx, w, h, ['#8ecbff', '#d9f0ff'], 90);
    ctx.fillRect(0, 0, w, h);
    const rnd = seeded(11);
    const step = 380 * u;
    ctx.fillStyle = c[0];
    ctx.globalAlpha = 0.92;
    for (let row = 0, y = 90 * u; y < h + step; row++, y += step) {
      for (let x = row % 2 ? 0 : w * 0.18; x < w + step; x += step * 1.5) {
        const cx = x + (rnd() - 0.5) * 120 * u;
        const cy = y + (rnd() - 0.5) * 100 * u;
        const s = (0.7 + rnd() * 0.6) * u;
        ctx.beginPath();
        [[-70, 10, 45], [-20, -20, 65], [45, -5, 52], [90, 20, 35], [0, 22, 48]].forEach(([dx, dy, r]) => {
          ctx.moveTo(cx + dx * s + r * s, cy + dy * s);
          ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, TAU);
        });
        ctx.fill();
      }
    }
  },
  paper(ctx, w, h, u, c) {
    const rnd = seeded(5);
    const count = Math.min(6000, Math.round((w * h) / (900 * u * u)));
    ctx.fillStyle = c[0];
    for (let i = 0; i < count; i++) {
      ctx.globalAlpha = 0.04 + rnd() * 0.1;
      ctx.fillRect(rnd() * w, rnd() * h, (1 + rnd() * 3) * u, (1 + rnd() * 2) * u);
    }
  },
  newspaper(ctx, w, h, u, c) {
    PATTERNS.paper(ctx, w, h, u, c);
    const rnd = seeded(13);
    const colW = 210 * u;
    ctx.fillStyle = c[0];
    ctx.globalAlpha = 0.22;
    for (let x = 20 * u; x < w; x += colW) {
      for (let y = 20 * u; y < h; y += 22 * u) {
        const headline = rnd() < 0.05;
        const len = (colW - 30 * u) * (0.6 + rnd() * 0.4);
        ctx.fillRect(x, y, len, (headline ? 14 : 6) * u);
      }
    }
  },
  grid(ctx, w, h, u, c) {
    const cell = 56 * u;
    ctx.strokeStyle = c[0];
    ctx.lineWidth = Math.max(1, 2 * u);
    ctx.globalAlpha = 0.65;
    for (let x = cell / 2; x < w; x += cell) line(ctx, x, 0, x, h);
    for (let y = cell / 2; y < h; y += cell) line(ctx, 0, y, w, y);
  },
  film(ctx, w, h, u) {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,190,110,0.07)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const rnd = seeded(35);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 500; i++) {
      ctx.globalAlpha = rnd() * 0.08;
      ctx.fillRect(rnd() * w, rnd() * h, 2 * u, 2 * u);
    }
  }
};

export function drawFrameBackground(ctx, width, height, frameSpec) {
  const frame = resolveFrame(frameSpec);
  const bg = frame.background;
  const override = frame.customColorOverride;
  const u = Math.min(width, height) / 1200;
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
  ctx.clearRect(0, 0, width, height);
  if (bg.type === 'gradient' && !override) {
    ctx.fillStyle = linearGradient(ctx, width, height, bg.colors, bg.angle);
  } else {
    ctx.fillStyle = override || bg.color || '#ffffff';
  }
  ctx.fillRect(0, 0, width, height);
  if (bg.type === 'pattern' && PATTERNS[bg.pattern]) {
    // awan melukis langitnya sendiri; dilewati jika warna diganti user
    if (override && bg.pattern === 'clouds') ctx.globalAlpha = 1;
    else PATTERNS[bg.pattern](ctx, width, height, u, bg.colors);
  }
  ctx.restore();
}

/* ---------- Ornamen foreground (hanya di area margin) ---------- */

function inkFor(frame) {
  const color = frame.customColorOverride;
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color || '');
  if (!m) return frame.ink;
  const hex = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? '#222026' : '#ffffff';
}

const DECOR = {
  hearts(ctx, w, h, u, frame) {
    const e = 28 * u;
    [[e, e], [w - e, e], [e, h - e], [w - e, h - e]].forEach(([x, y]) => heart(ctx, x, y, 17 * u, frame.accent));
  },
  sparkles(ctx, w, h, u, frame) {
    const e = 30 * u;
    [[e, e, 24], [w - e, e, 18], [e, h - e, 18], [w - e, h - e, 24], [w - e, h * 0.5, 14], [e, h * 0.32, 14]]
      .forEach(([x, y, r]) => sparkle(ctx, x, y, r * u, frame.accent));
  },
  corners(ctx, w, h, u, frame) {
    const e = 18 * u;
    const len = 60 * u;
    ctx.strokeStyle = frame.accent;
    ctx.lineWidth = 6 * u;
    ctx.lineCap = 'round';
    [[e, e, 1, 1], [w - e, e, -1, 1], [e, h - e, 1, -1], [w - e, h - e, -1, -1]].forEach(([x, y, sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(x + len * sx, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + len * sy);
      ctx.stroke();
    });
  },
  neon(ctx, w, h, u, frame, ink) {
    ctx.shadowBlur = 22 * u;
    ctx.lineWidth = 5 * u;
    ctx.strokeStyle = ctx.shadowColor = frame.accent;
    roundRect(ctx, 22 * u, 22 * u, w - 44 * u, h - 44 * u, 30 * u);
    ctx.stroke();
    ctx.strokeStyle = ctx.shadowColor = ink;
    ctx.lineWidth = 2 * u;
    roundRect(ctx, 36 * u, 36 * u, w - 72 * u, h - 72 * u, 20 * u);
    ctx.stroke();
  },
  rules(ctx, w, h, u, frame, ink) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4 * u;
    ctx.strokeRect(18 * u, 18 * u, w - 36 * u, h - 36 * u);
    ctx.lineWidth = 1.5 * u;
    ctx.strokeRect(28 * u, 28 * u, w - 56 * u, h - 56 * u);
    line(ctx, 70 * u, h - 165 * u, w - 70 * u, h - 165 * u);
    line(ctx, 70 * u, h - 52 * u, w - 70 * u, h - 52 * u);
  },
  gallery(ctx, w, h, u, frame, ink) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2 * u;
    ctx.strokeRect(24 * u, 24 * u, w - 48 * u, h - 48 * u);
    line(ctx, w / 2 - 60 * u, h - 58 * u, w / 2 + 60 * u, h - 58 * u);
  },
  bunting(ctx, w, h, u) {
    const colors = ['#ff477e', '#ffd166', '#06d6a0', '#118ab2'];
    const count = Math.max(6, Math.round(w / (100 * u)));
    const step = w / count;
    ctx.strokeStyle = '#7a4a5e';
    ctx.lineWidth = 3 * u;
    line(ctx, 0, 8 * u, w, 8 * u);
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.moveTo(i * step + 8 * u, 8 * u);
      ctx.lineTo((i + 1) * step - 8 * u, 8 * u);
      ctx.lineTo((i + 0.5) * step, 54 * u);
      ctx.fill();
    }
  },
  tape(ctx, w, h, u, frame) {
    ctx.fillStyle = frame.accent;
    ctx.globalAlpha = 0.72;
    [[46, 46, -Math.PI / 4], [w / u - 46, 46, Math.PI / 4], [46, h / u - 46, Math.PI / 4], [w / u - 46, h / u - 46, -Math.PI / 4]]
      .forEach(([x, y, a]) => {
        ctx.save();
        ctx.translate(x * u, y * u);
        ctx.rotate(a);
        ctx.fillRect(-75 * u, -20 * u, 150 * u, 40 * u);
        ctx.restore();
      });
  },
  sprocket(ctx, w, h, u, frame) {
    const holeW = 30 * u;
    const holeH = 42 * u;
    const pitch = 84 * u;
    const count = Math.max(1, Math.floor(h / pitch));
    const start = (h - (count - 1) * pitch - holeH) / 2;
    const light = frame.background.colors?.[0] || inkFor(frame);
    for (let i = 0; i < count; i++) {
      const y = start + i * pitch;
      ctx.fillStyle = light;
      roundRect(ctx, 14 * u, y, holeW, holeH, 8 * u);
      ctx.fill();
      roundRect(ctx, w - 14 * u - holeW, y, holeW, holeH, 8 * u);
      ctx.fill();
    }
    ctx.fillStyle = frame.accent;
    ctx.font = `700 ${18 * u}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let n = 1, y = 300 * u; y < h - 100 * u; n++, y += 620 * u) {
      [[54 * u, `${n}A  ▸`], [w - 54 * u, 'SNAPLOOP 400']].forEach(([x, text]) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(text, 0, 0);
        ctx.restore();
      });
    }
  }
};

export function drawFrameForeground(ctx, width, height, frameSpec, customImg) {
  const frame = resolveFrame(frameSpec);
  const u = Math.min(width, height) / 1200;

  if (frame.isCustom || customImg) {
    const img = customImg || (customRegistry.get(frame.id) || {}).image;
    const ready = img && (img.complete === undefined || (img.complete && img.naturalWidth > 0));
    if (ready) {
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      ctx.shadowColor = 'transparent';
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);
      ctx.restore();
      return;
    }
    // customImg gagal pada preset biasa: tetap gambar ornamennya.
    if (frame.isCustom) return;
  }

  const ink = inkFor(frame);
  if (DECOR[frame.decor]) {
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    // Warna kustom yang sama dengan aksen akan membuat ornamen tak terlihat.
    const override = String(frame.customColorOverride || '').toLowerCase();
    const accent = override && override === String(frame.accent).toLowerCase() ? ink : frame.accent;
    DECOR[frame.decor](ctx, width, height, u, { ...frame, accent }, ink);
    ctx.restore();
  }
  if (frame.caption) {
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${62 * u}px ${frame.captionFont === 'serif' ? SERIF : FONT}`;
    ctx.fillText(frame.caption, width / 2, height - 108 * u, width - 160 * u);
    ctx.restore();
  }
}
