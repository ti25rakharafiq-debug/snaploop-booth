// SnapLoop Booth - js/template-engine.js (v1.4)
// Mesin preset prosedural: 24 formasi stiker + teks cap + preview mini. Tanpa AI, tanpa filter piksel.
// Ukuran: small/medium/large. Posisi: border/mixed/center.
// Tidak ada akses DOM di luar renderTemplateMiniPreview (aman untuk Node ESM).
import { computeCanvasGeometry, getLayoutById } from './layouts.js';
import { getFrameById, drawFrameBackground, drawFrameForeground } from './frames.js';
import { getStickerById, loadStickerImage } from './stickers.js';

const FORMATIONS = [
  ['corners-classic', 'Sudut Klasik', 'Classic Corners'],
  ['corners-paired', 'Sudut Berpasangan', 'Paired Corners'],
  ['corners-asymmetric', 'Sudut Asimetris', 'Asymmetric Corners'],
  ['side-scatter-lr', 'Sebar Kiri Kanan', 'Side Scatter'],
  ['side-rail-paired', 'Rel Samping', 'Paired Side Rail'],
  ['header-crown', 'Mahkota Atas', 'Header Crown'],
  ['footer-parade', 'Parade Bawah', 'Footer Parade'],
  ['footer-duo', 'Duo Bawah', 'Footer Duo'],
  ['gutter-peepers', 'Pengintip Celah', 'Gutter Peepers'],
  ['polaroid-journal', 'Jurnal Polaroid', 'Polaroid Journal'],
  ['diagonal-ribbon', 'Pita Diagonal', 'Diagonal Ribbon'],
  ['frame-garland', 'Untaian Bingkai', 'Frame Garland'],
  ['burst-editorial', 'Burst Editorial', 'Editorial Burst'],
  ['hero-corner-plus', 'Hero Sudut', 'Hero Corner Plus'],
  ['top-bunting-spark', 'Bunting Atas', 'Top Bunting Spark'],
  ['double-cluster', 'Klaster Ganda', 'Double Cluster'],
  ['strip-side-zigzag', 'Zigzag Strip', 'Strip Side Zigzag'],
  ['minimal-stamp', 'Cap Minimalis', 'Minimal Stamp'],
  ['center-scatter', 'Sebar Tengah', 'Center Scatter'],
  ['photo-pop-hero', 'Hero Atas Foto', 'Photo Pop Hero'],
  ['frame-breaker', 'Dobrak Bingkai', 'Frame Breaker'],
  ['diagonal-slam', 'Hantam Diagonal', 'Diagonal Slam'],
  ['sticker-bomb-center', 'Bom Stiker Tengah', 'Center Sticker Bomb'],
  ['polaroid-bold-badge', 'Badge Berani', 'Bold Badge']
];

export const FORMATION_IDS = Object.freeze(FORMATIONS.map((f) => f[0]));
export const FORMATION_META = Object.freeze(
  FORMATIONS.map(([id, labelId, labelEn]) => Object.freeze({ id, labelId, labelEn }))
);
export const DENSITY_LEVELS = Object.freeze(['minimal', 'balanced', 'maximal']);
export const SIZE_LEVELS = Object.freeze(['small', 'medium', 'large']);
export const SIZE_META = Object.freeze([
  Object.freeze({ id: 'small', labelId: 'Kecil', labelEn: 'Small' }),
  Object.freeze({ id: 'medium', labelId: 'Sedang', labelEn: 'Medium' }),
  Object.freeze({ id: 'large', labelId: 'Besar', labelEn: 'Large' })
]);
export const PLACEMENT_MODES = Object.freeze(['border', 'mixed', 'center']);
export const PLACEMENT_META = Object.freeze([
  Object.freeze({ id: 'border', labelId: 'Pinggir', labelEn: 'Border' }),
  Object.freeze({ id: 'mixed', labelId: 'Campur', labelEn: 'Mixed' }),
  Object.freeze({ id: 'center', labelId: 'Bebas', labelEn: 'Bold' })
]);

const DEFAULT_LAYOUT = 'strip-1x4';
const DEFAULT_FRAME = 'solid-white';
const LAYOUT_IDS = ['single', 'strip-1x2', 'strip-1x3', 'strip-1x4', 'grid-2x2', 'grid-2x3', 'polaroid-1', 'strip-3x1-wide'];
const VIBES = ['cute', 'minimal', 'retro', 'glam', 'party', 'editorial', 'playful', 'cyber', 'winter', 'ocean', 'hero', 'cafe'];
const FONT_ALIASES = ['rounded', 'serif', 'cursive', 'mono', 'sans'];
const TEXT_STYLES = ['pill', 'outline', 'clean', 'mono'];
const TEXT_POSITIONS = ['footer-center', 'footer-right', 'header-center'];
// Stiker bertulisan tidak boleh dicerminkan.
const NO_FLIP = /^(bubble-(?!blank|thought)|stamp-|label-|hero-(pow|bam|zap|boom)$|y2k-(vhs|floppy|cassette))/;
const COUNTS = { minimal: 4, balanced: 8, maximal: 13 };
const ROLE_SCALE = { P: 0.72, A: 0.52, H: 1.00 };
const SIZE_MULT = { small: 0.60, medium: 1.00, large: 1.42 };
const MIN_POS = 0.045;
const MAX_POS = 0.955;
const EDGE_PAD = 0.055;
const MIN_POS_Y = 0.032;
const CENTER_PAD = 0.06;

// Aturan per mode. slot/bridge = porsi stiker yang diarahkan ke dalam foto / garis foto.
const MODE = {
  border: { passes: [[0.78, 1], [0.55, 0.86]], slot: 0, bridge: 0, lean: [4, 14], varLean: [2, 18], maxRot: 20, contra: 0 },
  mixed: { passes: [[0.58, 1], [0.40, 0.90]], slot: 0.42, bridge: 0.12, lean: [6, 22], varLean: [6, 22], maxRot: 26, contra: 0.25 },
  center: { passes: [[0.50, 1], [0.34, 0.90]], slot: 0.72, bridge: 0.12, lean: [6, 28], varLean: [6, 28], maxRot: 30, contra: 0.35 }
};
// Titik di dalam zona 20-80% slot.
const SPOTS = [[0.28, 0.33], [0.73, 0.68], [0.72, 0.31], [0.27, 0.69], [0.5, 0.5], [0.5, 0.27], [0.5, 0.73]];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const round = (v) => Math.round(v * 10000) / 10000;
const isHex = (v) => typeof v === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v);

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// getFrameById bisa saja mengembalikan fallback, jadi id dicocokkan.
function findFrame(id) {
  if (typeof id !== 'string' || !id) return null;
  const frame = getFrameById(id);
  return frame && (!frame.id || frame.id === id) ? frame : null;
}

const safeLayoutId = (id) => (typeof id === 'string' && getLayoutById(id) ? id : DEFAULT_LAYOUT);
const safeDensity = (a, b) => (DENSITY_LEVELS.includes(a) ? a : DENSITY_LEVELS.includes(b) ? b : 'balanced');
const safeVariant = (v) => Math.max(0, Math.floor(Number(v) || 0));
const safeSize = (v, fallback = 'medium') => (SIZE_LEVELS.includes(v) ? v : fallback);
const safePlacement = (v, fallback = 'mixed') => (PLACEMENT_MODES.includes(v) ? v : fallback);
const validStickers = (list) => (Array.isArray(list) ? list.filter((id) => typeof id === 'string' && getStickerById(id)) : []);

/* ---------- geometri & anchor ---------- */
function buildSpace(layoutId, aspectRatio, frame) {
  const geo = computeCanvasGeometry(layoutId, { aspectRatio, frameSpec: frame || {} });
  const W = geo.canvasWidth;
  const H = geo.canvasHeight;
  const slots = geo.slotRects;
  const left = Math.min(...slots.map((s) => s.x));
  const top = Math.min(...slots.map((s) => s.y));
  const right = Math.max(...slots.map((s) => s.x + s.w));
  const bottom = Math.max(...slots.map((s) => s.y + s.h));
  const gaps = (pos, size) => {
    const starts = [...new Set(slots.map((s) => s[pos]))].sort((a, b) => a - b);
    const len = slots[0][size];
    return starts.slice(1).map((v, i) => (starts[i] + len + v) / 2);
  };
  return {
    geo, W, H, slots, left, top, right, bottom,
    base: Math.min(W * 0.24, H * 0.24),
    lx: left * 0.55,
    rx: right + (W - right) * 0.45,
    hy: geo.headerArea.h * 0.52,
    rowGaps: gaps('y', 'h'),
    colGaps: gaps('x', 'w')
  };
}

// Anchor: [peran, x, y, kunciPasangan, jenis]  jenis: 'slot' | 'bridge' | undefined (pinggir)
function helpers(g) {
  const { W, slots, left, right, top, bottom, lx, rx, hy, geo, rowGaps, colGaps } = g;
  const side = (role, s, t, pair) => [role, s === 'L' ? lx : rx, top + (bottom - top) * t, pair];
  const head = (role, fx, pair) => [role, W * fx, hy, pair];
  const foot = (role, fx, fy = 0.52, pair) => [role, W * fx, geo.footerArea.y + geo.footerArea.h * fy, pair];
  const corner = (role, c, pair, inX = 0, inY = 0) => [
    role,
    c[1] === 'L' ? left + left * 0.15 + inX * W : right - left * 0.15 - inX * W,
    c[0] === 'T' ? top + inY * W : bottom - inY * W,
    pair
  ];
  // Celah antar baris/kolom; layout satu foto jatuh ke margin samping.
  const gutter = (role, i, f, pair) => {
    if (rowGaps.length) {
      return [role, left + (right - left) * f, rowGaps[i % rowGaps.length], pair];
    }
    if (colGaps.length) {
      return [role, colGaps[i % colGaps.length], top + (bottom - top) * f, pair];
    }
    return side(role, f < 0.5 ? 'L' : 'R', 0.18 + ((i * 0.31) % 0.68), pair);
  };
  // Tepat di garis foto: separuh di bingkai, separuh di foto. Sisi bergilir atas/kanan/bawah/kiri.
  const bridge = (role, i, fx, pair) => {
    const s = slots[i % slots.length];
    const edge = (i + Math.floor(i / 4)) % 4;
    if (edge === 0) return [role, s.x + s.w * fx, s.y, pair, 'bridge'];
    if (edge === 1) return [role, s.x + s.w, s.y + s.h * fx, pair, 'bridge'];
    if (edge === 2) return [role, s.x + s.w * fx, s.y + s.h, pair, 'bridge'];
    return [role, s.x, s.y + s.h * fx, pair, 'bridge'];
  };
  const slotSpot = (role, i, fx, fy, pair) => {
    const s = slots[i % slots.length];
    return [role, s.x + s.w * fx, s.y + s.h * fy, pair, 'slot'];
  };
  return { side, head, foot, corner, gutter, bridge, slotSpot };
}

// Urutan anchor = prioritas: minimal mengambil 4 pertama, balanced 8, maximal semuanya + pengisi.
const RECIPES = {
  'corners-classic': ({ corner, side, foot, head }) => [
    corner('P', 'TL', 'top'), corner('P', 'TR', 'top'), corner('P', 'BL', 'bot'), corner('P', 'BR', 'bot'),
    side('A', 'L', 0.5, 'mid'), side('A', 'R', 0.5, 'mid'), head('A', 0.5), foot('A', 0.5, 0.62)
  ],
  'corners-paired': ({ corner }) => [
    corner('P', 'TL', 'a'), corner('P', 'TR', 'a'), corner('P', 'BL', 'b'), corner('P', 'BR', 'b'),
    corner('A', 'TL', 'c', 0.11, 0), corner('A', 'TR', 'c', 0.11, 0),
    corner('A', 'BL', 'd', 0.11, 0.01), corner('A', 'BR', 'd', 0.11, 0.01)
  ],
  'corners-asymmetric': ({ corner, side, foot }) => [
    corner('H', 'TL'), corner('H', 'BR'), corner('A', 'TR'), corner('A', 'BL'),
    side('A', 'R', 0.3), side('A', 'L', 0.7), corner('P', 'TL', null, 0.13, 0), foot('P', 0.6)
  ],
  'side-scatter-lr': ({ side, foot, head }) => [
    side('P', 'L', 0.08), side('P', 'R', 0.31), side('P', 'L', 0.58), side('P', 'R', 0.82),
    side('A', 'R', 0.07), side('A', 'L', 0.33), side('A', 'R', 0.57), side('A', 'L', 0.85),
    foot('P', 0.18), foot('P', 0.82), head('A', 0.3), head('A', 0.7), side('A', 'R', 0.95)
  ],
  'side-rail-paired': ({ side, foot }) => [
    side('P', 'L', 0.2, 'a'), side('P', 'R', 0.2, 'a'), side('P', 'L', 0.75, 'b'), side('P', 'R', 0.75, 'b'),
    side('A', 'L', 0.47, 'c'), side('A', 'R', 0.47, 'c'), side('A', 'L', 0.98, 'd'), side('A', 'R', 0.98, 'd'),
    side('A', 'L', 0.02, 'e'), side('A', 'R', 0.02, 'e'), foot('P', 0.3, 0.55, 'f'), foot('P', 0.7, 0.55, 'f')
  ],
  'header-crown': ({ head, corner }) => [
    head('H', 0.5), head('P', 0.33, 'a'), head('P', 0.67, 'a'), corner('P', 'BL', 'b'),
    corner('P', 'BR', 'b'), head('A', 0.18, 'c'), head('A', 0.82, 'c'), corner('A', 'TL'),
    corner('A', 'TR'), corner('A', 'BL', 'd', 0.12), corner('A', 'BR', 'd', 0.12)
  ],
  'footer-parade': ({ foot, head, corner }) => [
    foot('P', 0.14), foot('P', 0.38), foot('P', 0.62), foot('P', 0.86),
    head('A', 0.14, 'a'), head('A', 0.86, 'a'), foot('A', 0.26, 0.3), foot('A', 0.74, 0.3),
    foot('P', 0.5), corner('A', 'TL'), corner('A', 'TR'), foot('A', 0.5, 0.2), head('A', 0.5)
  ],
  'footer-duo': ({ foot, head, corner, side }) => [
    foot('H', 0.17, 0.5, 'hero'), foot('H', 0.83, 0.5), head('A', 0.5), foot('A', 0.5, 0.62),
    corner('A', 'TL', 'a'), corner('A', 'TR', 'a'), foot('A', 0.32, 0.3), foot('A', 0.68, 0.3),
    side('A', 'L', 0.5, 'b'), side('A', 'R', 0.5, 'b')
  ],
  'gutter-peepers': ({ gutter, side, foot, corner }) => [
    gutter('P', 0, 0.08), gutter('P', 1, 0.92), gutter('P', 2, 0.1), foot('P', 0.82),
    gutter('A', 0, 0.94), side('P', 'R', 0.12), gutter('A', 1, 0.06), foot('A', 0.16),
    gutter('A', 2, 0.9), corner('A', 'TL'), side('P', 'L', 0.88), corner('A', 'TR'), foot('A', 0.5)
  ],
  'polaroid-journal': ({ corner, side, foot }) => [
    corner('P', 'TL'), foot('H', 0.18), foot('P', 0.84), corner('A', 'TR'),
    foot('A', 0.33, 0.68), side('A', 'R', 0.42), foot('A', 0.69, 0.35), side('A', 'L', 0.66),
    foot('P', 0.5, 0.55), corner('A', 'TL', null, 0.12), side('A', 'R', 0.8), foot('A', 0.93, 0.28)
  ],
  'diagonal-ribbon': ({ corner, side, foot, head }) => [
    corner('P', 'TL'), side('A', 'L', 0.2), side('A', 'R', 0.8), corner('P', 'BR'),
    head('A', 0.25), foot('P', 0.72), side('P', 'L', 0.38), side('P', 'R', 0.64),
    head('A', 0.4), foot('A', 0.55), corner('A', 'TL', null, 0.11), foot('A', 0.9, 0.35), side('A', 'L', 0.06)
  ],
  'frame-garland': ({ corner, side, head, foot }) => [
    corner('P', 'TL', 'a'), corner('P', 'TR', 'a'), foot('P', 0.3), foot('P', 0.7),
    side('A', 'L', 0.5, 'b'), side('A', 'R', 0.5, 'b'), head('A', 0.5), foot('A', 0.5),
    side('P', 'L', 0.25, 'c'), side('P', 'R', 0.25, 'c'), side('P', 'L', 0.75, 'd'), side('P', 'R', 0.75, 'd'),
    head('A', 0.28, 'e'), head('A', 0.72, 'e'), foot('A', 0.1, 0.5, 'f'), foot('A', 0.9, 0.5, 'f')
  ],
  'burst-editorial': ({ corner, side, foot, head }) => [
    corner('H', 'TR'), corner('P', 'BL'), side('A', 'L', 0.18), side('A', 'R', 0.68),
    foot('P', 0.83), head('A', 0.18), side('A', 'L', 0.55), side('A', 'R', 0.36),
    corner('A', 'TL'), foot('A', 0.6, 0.3), side('A', 'L', 0.85), corner('A', 'BR'), foot('A', 0.13)
  ],
  'hero-corner-plus': ({ foot, corner, side }) => [
    foot('H', 0.82, 0.48), foot('A', 0.65, 0.35), corner('A', 'TL'), corner('A', 'BR'),
    foot('A', 0.93, 0.25), corner('A', 'TR'), side('A', 'L', 0.72), foot('A', 0.18),
    side('A', 'R', 0.4), corner('A', 'BL'), foot('A', 0.4, 0.65), side('A', 'L', 0.28), side('A', 'R', 0.15)
  ],
  'top-bunting-spark': ({ head, foot, corner }) => [
    head('P', 0.2), head('P', 0.5), head('P', 0.8), foot('A', 0.5),
    head('A', 0.35), head('A', 0.65), foot('A', 0.2, 0.52, 'a'), foot('A', 0.8, 0.52, 'a'),
    head('A', 0.07, 'b'), head('A', 0.93, 'b'), corner('A', 'BL', 'c'), corner('A', 'BR', 'c'), foot('P', 0.35)
  ],
  'double-cluster': ({ corner, side, foot }) => [
    corner('H', 'TL'), corner('H', 'BR'), corner('A', 'TL', null, 0.15), foot('P', 0.72),
    side('P', 'L', 0.16), side('P', 'R', 0.86), corner('A', 'TL', null, 0.24), foot('A', 0.6, 0.65),
    side('A', 'L', 0.29), side('A', 'R', 0.72), foot('A', 0.9, 0.28), corner('P', 'TL', null, 0.34), foot('A', 0.48)
  ],
  'strip-side-zigzag': ({ side, foot, head }, g) => {
    const rows = [...new Set(g.slots.map((s) => s.y))];
    const h = g.slots[0].h;
    const zig = [];
    const zag = [];
    const count = Math.max(4, rows.length);
    for (let i = 0; i < count; i++) {
      const t = rows.length >= 4 ? (rows[i] + h * 0.5 - g.top) / (g.bottom - g.top) : 0.1 + i * 0.26;
      zig.push(side('P', i % 2 ? 'R' : 'L', t));
      zag.push(side('A', i % 2 ? 'L' : 'R', Math.min(1, t + 0.08)));
    }
    return [...zig.slice(0, 3), foot('P', 0.8), ...zig.slice(3), foot('A', 0.18), ...zag, head('A', 0.5)];
  },
  'minimal-stamp': ({ corner, foot, side }) => [
    corner('A', 'TR'), foot('P', 0.86), corner('A', 'BL'), side('A', 'L', 0.22),
    corner('A', 'TL'), side('A', 'R', 0.6), foot('A', 0.14), side('A', 'L', 0.72)
  ],
  'center-scatter': ({ slotSpot, bridge, corner, foot }) => [
    slotSpot('P', 0, 0.3, 0.34), slotSpot('P', 1, 0.72, 0.64), slotSpot('P', 2, 0.34, 0.68), corner('A', 'TR'),
    slotSpot('A', 0, 0.74, 0.7), slotSpot('A', 1, 0.28, 0.3), slotSpot('A', 2, 0.7, 0.3), foot('P', 0.16),
    bridge('A', 1, 0.5), slotSpot('A', 3, 0.5, 0.5), bridge('A', 3, 0.4), corner('A', 'BL'), foot('A', 0.86)
  ],
  'photo-pop-hero': ({ slotSpot, bridge, corner, foot }) => [
    slotSpot('H', 0, 0.74, 0.3), foot('P', 0.16), bridge('P', 2, 0.3), corner('A', 'TL'),
    slotSpot('P', 1, 0.26, 0.7), slotSpot('A', 2, 0.72, 0.66), bridge('A', 1, 0.7), foot('A', 0.86),
    slotSpot('A', 3, 0.5, 0.25), corner('A', 'BR'), bridge('A', 3, 0.6), corner('P', 'BL'), foot('A', 0.5, 0.2)
  ],
  'frame-breaker': ({ bridge, corner, gutter, foot }) => [
    bridge('H', 0, 0.8), bridge('P', 1, 0.5), bridge('P', 2, 0.25), bridge('P', 3, 0.6),
    gutter('A', 0, 0.2), corner('A', 'TL'), gutter('A', 1, 0.8), bridge('A', 5, 0.3),
    bridge('A', 6, 0.75), corner('A', 'BR'), bridge('A', 7, 0.35), foot('P', 0.18), bridge('A', 4, 0.15)
  ],
  'diagonal-slam': ({ slotSpot, corner, bridge, foot }, space) => {
    const n = space.slots.length;
    return [
      corner('H', 'TL'), slotSpot('P', Math.floor(n / 2), 0.5, 0.5), corner('P', 'BR'), slotSpot('P', 0, 0.3, 0.3),
      slotSpot('P', n - 1, 0.72, 0.72), corner('A', 'TR'), corner('A', 'BL'), bridge('A', 1, 0.35),
      slotSpot('A', 0, 0.62, 0.62), slotSpot('A', n - 1, 0.38, 0.4), bridge('A', 2, 0.65), foot('A', 0.84), foot('A', 0.16)
    ];
  },
  'sticker-bomb-center': ({ slotSpot, bridge, gutter, corner }) => [
    slotSpot('H', 0, 0.5, 0.72), slotSpot('P', 1, 0.28, 0.35), slotSpot('P', 2, 0.74, 0.68), slotSpot('P', 0, 0.25, 0.28),
    slotSpot('P', 1, 0.74, 0.3), slotSpot('A', 2, 0.28, 0.35), gutter('A', 0, 0.5), slotSpot('A', 0, 0.76, 0.32),
    slotSpot('A', 3, 0.5, 0.5), bridge('A', 2, 0.6), slotSpot('A', 1, 0.52, 0.72), corner('A', 'TL'), slotSpot('A', 2, 0.5, 0.25)
  ],
  'polaroid-bold-badge': ({ slotSpot, bridge, corner, foot, head }) => [
    foot('H', 0.8, 0.3), corner('P', 'TL'), bridge('P', 2, 0.18), slotSpot('P', 0, 0.76, 0.28),
    foot('A', 0.16), head('A', 0.82), slotSpot('A', 1, 0.24, 0.72), bridge('A', 1, 0.4),
    corner('A', 'TR'), slotSpot('A', 2, 0.74, 0.5), foot('A', 0.34, 0.68), corner('A', 'BL'), head('A', 0.18)
  ]
};

function fillerAnchors({ side, head, foot, gutter, bridge, slotSpot }, placement) {
  const out = [];
  [0.12, 0.88, 0.37, 0.63, 0.5, 0.25, 0.75].forEach((t, i) => {
    out.push(side('A', i % 2 ? 'R' : 'L', t), side('A', i % 2 ? 'L' : 'R', t));
  });
  [0.1, 0.9, 0.25, 0.75, 0.4, 0.6].forEach((fx) => out.push(foot('A', fx, 0.5), head('A', fx)));
  [0, 1, 2].forEach((i) => out.push(gutter('A', i, 0.25), gutter('A', i, 0.75), gutter('A', i, 0.5)));
  if (placement === 'border') return out;
  const inner = [];
  SPOTS.forEach(([fx, fy], i) => inner.push(slotSpot('A', i, fx, fy), bridge('A', i, fx)));
  const mixed = [];
  for (let i = 0; i < Math.max(inner.length, out.length); i++) {
    if (inner[i]) mixed.push(inner[i]);
    if (out[i]) mixed.push(out[i]);
  }
  return mixed;
}

const inFace = (g, x, y) => g.slots.some(
  (s) => x > s.x + s.w * 0.2 && x < s.x + s.w * 0.8 && y > s.y + s.h * 0.2 && y < s.y + s.h * 0.8
);

function bounds(g, placement) {
  if (placement === 'center') {
    return [g.W * CENTER_PAD, g.W * (1 - CENTER_PAD), g.H * CENTER_PAD, g.H * (1 - CENTER_PAD)];
  }
  return [g.W * EDGE_PAD, g.W * (1 - EDGE_PAD), g.H * MIN_POS_Y, g.H * (1 - EDGE_PAD)];
}

// Klem ke kanvas. Khusus mode border: geser keluar dari zona wajah.
function settle(g, px, py, half, placement) {
  const [minX, maxX, minY, maxY] = bounds(g, placement);
  let x = clamp(px, minX, maxX);
  let y = clamp(py, minY, maxY);
  if (placement !== 'border') return { x, y };
  for (const s of g.slots) {
    const x0 = s.x + s.w * 0.2 - half;
    const x1 = s.x + s.w * 0.8 + half;
    const y0 = s.y + s.h * 0.2 - half;
    const y1 = s.y + s.h * 0.8 + half;
    if (x <= x0 || x >= x1 || y <= y0 || y >= y1) continue;
    const moves = [[x0, y], [x1, y], [x, y0], [x, y1]]
      .filter(([a, b]) => a >= minX && a <= maxX && b >= minY && b <= maxY)
      .sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y));
    if (moves.length) [x, y] = moves[0];
  }
  return inFace(g, x, y) ? null : { x, y };
}

const hitsRect = (r, x, y, radius) => Math.hypot(x - clamp(x, r.x0, r.x1), y - clamp(y, r.y0, r.y1)) < radius;

function fits(p, radius, circles, rects, tight) {
  if (!p) return false;
  if (circles.some((c) => Math.hypot(c.x - p.x, c.y - p.y) < (c.r + radius) * tight)) return false;
  return !rects.some((r) => hitsRect(r, p.x, p.y, radius));
}

// Coba posisi asli, lalu geser sedikit bila menabrak stiker/teks/caption.
function findSpot(g, px, py, size, circles, rects, tight, placement) {
  const radius = size / 2;
  const offsets = [[0, 0], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]];
  for (const [dx, dy] of offsets) {
    const p = settle(g, px + dx * size, py + dy * size, radius, placement);
    if (fits(p, radius, circles, rects, tight)) return p;
  }
  return null;
}

// Cari titik di dalam foto atau di garis foto, bergilir antar slot agar tidak menumpuk.
function findInner(g, kind, start, size, circles, rects, tight, placement) {
  const n = g.slots.length;
  const h = helpers(g);
  for (let t = 0; t < n * SPOTS.length; t++) {
    const k = start + t;
    const [fx, fy] = SPOTS[(k + Math.floor(t / n)) % SPOTS.length];
    const a = kind === 'slot' ? h.slotSpot('A', k % n, fx, fy) : h.bridge('A', k, fx);
    const p = settle(g, a[1], a[2], size / 2, placement);
    if (fits(p, size / 2, circles, rects, tight)) return p;
  }
  return null;
}

// Cadangan agar stiker Hero tidak pernah hilang: sudut/samping dulu, lalu tanpa cek antar stiker.
function rescueHero(g, size, circles, rects, placement) {
  const h = helpers(g);
  const spots = [
    h.head('H', 0.14), h.head('H', 0.86), h.corner('H', 'TL'), h.corner('H', 'TR'),
    h.side('H', 'L', 0.3), h.side('H', 'R', 0.3), h.corner('H', 'BL'), h.corner('H', 'BR'),
    h.foot('H', 0.14), h.foot('H', 0.86)
  ];
  for (const list of [circles, []]) {
    for (const [, x, y] of spots) {
      const p = settle(g, x, y, size / 2, placement);
      if (fits(p, size / 2, list, rects, 0.4)) return p;
    }
  }
  const [minX, , minY] = bounds(g, placement);
  return { x: minX, y: Math.max(minY, g.top) };
}

/* ---------- teks cap ---------- */
function isDark(hex) {
  if (!isHex(hex)) return false;
  let h = hex.slice(1);
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 140;
}

function buildText(preset, g, frame) {
  const stamp = preset.stampText;
  const text = String(stamp.text);
  const style = TEXT_STYLES.includes(stamp.style) ? stamp.style : 'clean';
  let position = TEXT_POSITIONS.includes(stamp.position) ? stamp.position : 'footer-center';
  if (frame && frame.caption) position = 'header-center';

  let fontFamily = FONT_ALIASES.includes(stamp.fontFamily) ? stamp.fontFamily : 'rounded';
  if (!FONT_ALIASES.includes(stamp.fontFamily)) {
    if (style === 'mono') fontFamily = 'mono';
    else if (style === 'clean') {
      fontFamily = preset.vibe === 'cafe' || preset.vibe === 'cute' ? 'cursive'
        : preset.vibe === 'editorial' || preset.vibe === 'glam' ? 'serif' : 'sans';
    }
  }

  const color = stamp.color || (frame && frame.ink) || '#3a3340';
  const bgPillColor = style === 'pill' ? stamp.bgColor || (isDark(color) ? '#ffffff' : '#2b2633') : null;
  const size = clamp(Number(stamp.size) || (text.length > 18 ? 16 : 20), 16, 24);

  // Perkiraan metrik mengikuti editor.js: px = size * (W / 400) * scale.
  const lines = text.split('\n');
  const chars = Math.max(1, ...lines.map((l) => l.length));
  const px1 = size * (g.W / 400);
  const widthPerPx = chars * (fontFamily === 'mono' ? 0.62 : 0.57) + 0.8;
  const area = position === 'header-center' ? g.geo.headerArea : g.geo.footerArea;
  const maxW = g.W * (position === 'footer-right' ? 0.46 : 0.82);
  const maxH = Math.max(area.h * 0.72, g.H * 0.035);
  const scale = clamp(Math.min(1, maxW / (widthPerPx * px1), maxH / ((lines.length * 1.22 + 0.35) * px1)), 0.3, 1);
  const w = widthPerPx * px1 * scale;
  const h = (lines.length * 1.22 + 0.35) * px1 * scale;

  const cx = position === 'footer-right' ? Math.min(g.W * 0.72, g.W * 0.96 - w / 2) : g.W * 0.5;
  const cy = position === 'header-center' ? g.hy : area.y + area.h * 0.52;
  const x = clamp(cx, g.W * MIN_POS, g.W * MAX_POS);
  const y = clamp(cy, g.H * MIN_POS, g.H * MAX_POS);

  return {
    overlay: {
      type: 'text', text, x: round(x / g.W), y: round(y / g.H), scale: round(scale), rotation: 0,
      fontFamily, color, size,
      outlineColor: style === 'outline' ? stamp.bgColor || (isDark(color) ? '#ffffff' : '#222222') : '#222222',
      outlineWidth: style === 'outline' ? 2 : 0,
      shadow: false, bgPillColor, align: 'center', bold: style !== 'clean', italic: false, opacity: 1
    },
    rect: { x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2 }
  };
}

/* ---------- API murni ---------- */
export function resolvePresetOverlays(preset, options = {}) {
  if (!preset || typeof preset !== 'object') return [];
  const {
    aspectRatio = '3:4', frameSpec = null, includeText = true, maxStickers = 40, baseZ = 1
  } = options || {};
  const layoutId = safeLayoutId(options?.layoutId ?? DEFAULT_LAYOUT);
  const density = safeDensity(options?.density, preset.density);
  const variant = safeVariant(options?.variant);
  const stickerSize = safeSize(options?.stickerSize, safeSize(preset.stickerSize, 'medium'));
  const placement = safePlacement(options?.placement, safePlacement(preset.placement, 'mixed'));
  const mode = MODE[placement];
  const formation = FORMATION_IDS.includes(preset.formation) ? preset.formation : 'corners-classic';
  const frame = frameSpec || findFrame(preset.frameId) || {};
  const g = buildSpace(layoutId, aspectRatio, frame);
  const seed = hashString(`${preset.id}|${layoutId}|${variant}|${density}`);
  const rng = mulberry32(seed);
  const z0 = Number.isFinite(baseZ) ? baseZ : 1;
  const idBase = `tpl-${preset.id}-${seed.toString(36)}`;

  const circles = [];
  const rects = [];
  if (frame.caption) {
    const f = g.geo.footerArea;
    rects.push({ x0: g.W * 0.2, x1: g.W * 0.8, y0: f.y + f.h * 0.2, y1: f.y + f.h * 0.85 });
  }
  const label = includeText && preset.stampText?.text ? buildText(preset, g, frame) : null;
  if (label) rects.push(label.rect);

  let primary = validStickers(preset.primaryStickers);
  let accent = validStickers(preset.accentStickers);
  if (!primary.length) primary = accent;
  if (!accent.length) accent = primary;

  const cap = Number.isFinite(Number(maxStickers)) ? Math.max(0, Math.floor(Number(maxStickers))) : 40;
  let target = COUNTS[density];
  if (formation === 'minimal-stamp') target = { minimal: 3, balanced: 6, maximal: 10 }[density];
  target = primary.length ? Math.min(target, cap) : 0;

  const boost = clamp(Number(preset.scaleBoost) || 1, 0.65, 1.6);
  const h = helpers(g);
  const own = RECIPES[formation](h, g);
  const anchors = [...own, ...fillerAnchors(h, placement)];
  const mirror = variant > 0 && variant % 2 === 0;
  const pairs = new Map();
  const next = { P: variant, A: variant };
  const stickers = [];
  const used = new Set();
  const phase = rng();
  const start = Math.floor(rng() * g.slots.length * SPOTS.length);
  let slotCount = 0;
  let bridgeCount = 0;

  // Putaran kedua melonggarkan jarak antar stiker agar jumlah target tercapai.
  for (const [tight, shrink] of mode.passes) {
    for (let i = 0; i < anchors.length && stickers.length < target; i++) {
      if (used.has(i)) continue;
      const [role, ax, ay, pair, kind] = anchors[i];
      const scale = clamp(ROLE_SCALE[role] * SIZE_MULT[stickerSize] * boost * shrink * (0.94 + rng() * 0.14), 0.26, 1.85);
      const size = g.base * scale;
      const jitter = variant ? size * 0.14 : 0;
      const px = (mirror ? g.W - ax : ax) + (rng() - 0.5) * jitter;
      const py = ay + (rng() - 0.5) * jitter;

      // Kuota: alihkan anchor pinggir ke dalam foto / garis foto sesuai porsi mode.
      let spot = null;
      if (role !== 'H' && !kind) {
        const due = stickers.length + phase;
        const want = slotCount < Math.floor(due * mode.slot + 0.5) ? 'slot'
          : bridgeCount < Math.floor(due * mode.bridge) ? 'bridge' : null;
        if (want) spot = findInner(g, want, start + stickers.length, size, circles, rects, tight, placement);
        if (spot && want === 'bridge') bridgeCount++;
      }
      if (!spot) spot = findSpot(g, px, py, size, circles, rects, tight, placement);
      if (!spot && role === 'H') spot = rescueHero(g, size, circles, rects, placement);
      if (!spot) continue;
      used.add(i);
      if (inFace(g, spot.x, spot.y)) slotCount++;

      const list = role === 'A' ? accent : primary;
      const key = role === 'A' ? 'A' : 'P';
      let stickerId = pair ? pairs.get(pair) : null;
      if (!stickerId) {
        stickerId = list[next[key]++ % list.length];
        if (pair) pairs.set(pair, stickerId);
      }

      const x = spot.x / g.W;
      const y = spot.y / g.H;
      const rightSide = x > 0.55;
      let flippedX = rightSide;
      if (variant && x >= 0.45 && x <= 0.55) flippedX = rng() < 0.5;
      if (mode.contra && rng() < mode.contra * 0.6) flippedX = !flippedX;
      if (NO_FLIP.test(stickerId)) flippedX = false;
      const [lo, hi] = variant ? mode.varLean : mode.lean;
      let rotation = (rightSide ? 1 : -1) * (lo + rng() * (hi - lo));
      if ((variant && rng() < 0.3) || (mode.contra && rng() < mode.contra)) rotation = -rotation;

      circles.push({ x: spot.x, y: spot.y, r: size / 2 });
      stickers.push({
        id: `${idBase}-s${stickers.length}`, type: 'sticker', stickerId,
        x: round(x), y: round(y), scale: round(scale), rotation: round(clamp(rotation, -mode.maxRot, mode.maxRot)),
        flippedX, opacity: 1, z: z0 + stickers.length, fromPreset: true, presetId: preset.id
      });
    }
  }

  if (label) {
    stickers.push({
      id: `${idBase}-t0`, ...label.overlay, z: z0 + stickers.length, fromPreset: true, presetId: preset.id
    });
  }
  return stickers;
}

export function stripPresetOverlays(overlays) {
  return Array.isArray(overlays) ? overlays.filter((o) => !o?.fromPreset) : [];
}

export function buildTemplateStatePatch(preset, currentState = {}, options = {}) {
  const state = currentState || {};
  const opts = options || {};
  const manual = stripPresetOverlays(state.overlays);
  const manualStickers = manual.filter((o) => o?.type === 'sticker').length;
  const manualTexts = manual.filter((o) => o?.type === 'text').length;
  const maxStickers = Number.isFinite(Number(opts.maxStickers)) ? Number(opts.maxStickers) : 40;
  const maxAllowed = Math.max(0, Math.min(maxStickers, 80 - manualStickers));
  const maxZ = manual.reduce((m, o) => (o?.type === 'doodle' ? m : Math.max(m, Number(o?.z) || 0)), 0);

  const frameId = [preset?.frameId, state.frameId].find((id) => findFrame(id)) || DEFAULT_FRAME;
  const added = resolvePresetOverlays(preset, {
    layoutId: opts.layoutId || state.layoutId || DEFAULT_LAYOUT,
    aspectRatio: opts.aspectRatio || state.aspectRatio || '3:4',
    frameSpec: findFrame(frameId),
    density: opts.density,
    variant: opts.variant || 0,
    stickerSize: opts.stickerSize,
    placement: opts.placement,
    includeText: opts.includeText !== false && manualTexts < 35,
    maxStickers: maxAllowed,
    baseZ: maxZ + 1
  });

  return {
    frameId,
    frameColor: typeof preset?.frameColor === 'string' ? preset.frameColor : '',
    overlays: [...manual, ...added],
    ...(opts.applyFilter && preset?.filterId ? { filterId: preset.filterId } : {})
  };
}

export function validatePreset(preset) {
  const errors = [];
  const warnings = [];
  if (!preset || typeof preset !== 'object' || Array.isArray(preset)) {
    return { ok: false, errors: ['preset harus berupa objek'], warnings };
  }
  if (typeof preset.id !== 'string' || !preset.id) errors.push('id wajib diisi');
  if (!findFrame(preset.frameId)) errors.push(`frameId tidak dikenal: ${preset.frameId}`);
  if (!FORMATION_IDS.includes(preset.formation)) errors.push(`formation tidak dikenal: ${preset.formation}`);
  if (preset.density !== undefined && !DENSITY_LEVELS.includes(preset.density)) errors.push(`density tidak valid: ${preset.density}`);
  if (preset.stickerSize !== undefined && !SIZE_LEVELS.includes(preset.stickerSize)) errors.push(`stickerSize tidak valid: ${preset.stickerSize}`);
  if (preset.placement !== undefined && !PLACEMENT_MODES.includes(preset.placement)) errors.push(`placement tidak valid: ${preset.placement}`);
  if (!validStickers(preset.primaryStickers).length) errors.push('primaryStickers tidak punya ID valid');

  for (const [key, min, max] of [['primaryStickers', 3, 6], ['accentStickers', 2, 5]]) {
    const list = Array.isArray(preset[key]) ? preset[key] : [];
    if (list.length < min || list.length > max) warnings.push(`${key} sebaiknya ${min}-${max} ID`);
    const bad = list.filter((id) => !getStickerById(id));
    if (bad.length) warnings.push(`${key} ID tidak dikenal: ${bad.join(', ')}`);
  }
  if (!preset.name) warnings.push('name kosong');
  if (preset.vibe && !VIBES.includes(preset.vibe)) warnings.push(`vibe tidak dikenal: ${preset.vibe}`);
  if (preset.frameColor && !isHex(preset.frameColor)) warnings.push('frameColor sebaiknya "" atau #hex');
  const boost = preset.scaleBoost;
  if (boost !== undefined && !(Number(boost) >= 0.65 && Number(boost) <= 1.6)) warnings.push('scaleBoost akan diklem ke 0.65-1.6');
  const stamp = preset.stampText;
  if (stamp) {
    if (!stamp.text) warnings.push('stampText tanpa text diabaikan');
    if (stamp.style && !TEXT_STYLES.includes(stamp.style)) warnings.push(`stampText.style tidak dikenal: ${stamp.style}`);
    if (stamp.position && !TEXT_POSITIONS.includes(stamp.position)) warnings.push(`stampText.position tidak dikenal: ${stamp.position}`);
  }
  const unknown = (preset.recommendedLayouts || []).filter((id) => !LAYOUT_IDS.includes(id));
  if (unknown.length) warnings.push(`recommendedLayouts tidak dikenal: ${unknown.join(', ')}`);
  return { ok: errors.length === 0, errors, warnings };
}

export function getMiniPreviewCacheKey(preset, layoutIdOrOpts = DEFAULT_LAYOUT, density = 'balanced', variant = 0, stickerSize, placement) {
  const p = preset || {};
  const o = layoutIdOrOpts && typeof layoutIdOrOpts === 'object'
    ? layoutIdOrOpts
    : { layoutId: layoutIdOrOpts, density, variant, stickerSize, placement };
  const content = hashString(JSON.stringify([
    p.frameId, p.frameColor, p.formation, p.primaryStickers, p.accentStickers, p.stampText, p.scaleBoost, p.vibe,
    p.density, p.stickerSize, p.placement
  ])).toString(36);
  return [
    `tpl:${p.id || ''}`,
    o.layoutId || DEFAULT_LAYOUT,
    safeDensity(o.density, p.density),
    safeVariant(o.variant),
    safeSize(o.stickerSize, safeSize(p.stickerSize, 'medium')),
    safePlacement(o.placement, safePlacement(p.placement, 'mixed')),
    o.aspectRatio || '3:4',
    o.includeText === false ? 'nt' : 't',
    o.applyFilter ? 'f' : 'nf',
    content
  ].join('|');
}

/* ---------- preview mini (satu-satunya bagian yang menyentuh canvas) ---------- */
const renderTokens = new WeakMap();
const FONT_STACKS = {
  sans: 'system-ui, sans-serif',
  rounded: 'ui-rounded, "Nunito", "Arial Rounded MT Bold", sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  cursive: '"Dancing Script", "Brush Script MT", cursive',
  mono: 'ui-monospace, Menlo, Consolas, monospace'
};
const PASTELS = [['#ffe3ee', '#d9e6ff'], ['#fff0d6', '#ffd9e0'], ['#dff6ec', '#dde3ff'], ['#efe4ff', '#ffe6f1']];

function roundPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawMiniSlot(ctx, s, i) {
  ctx.save();
  roundPath(ctx, s.x, s.y, s.w, s.h, s.radius);
  ctx.clip();
  const grad = ctx.createLinearGradient(s.x, s.y, s.x + s.w, s.y + s.h);
  const [a, b] = PASTELS[i % PASTELS.length];
  grad.addColorStop(0, a);
  grad.addColorStop(1, b);
  ctx.fillStyle = grad;
  ctx.fillRect(s.x, s.y, s.w, s.h);
  const u = Math.min(s.w, s.h);
  const cx = s.x + s.w / 2;
  ctx.fillStyle = 'rgba(110,96,140,0.28)';
  ctx.beginPath();
  ctx.arc(cx, s.y + s.h * 0.43, u * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, s.y + s.h * 0.43 + u * 0.53, u * 0.33, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function loadWithTimeout(id, ms) {
  let timer;
  const timeout = new Promise((resolve) => { timer = setTimeout(() => resolve(null), ms); });
  const load = Promise.resolve().then(() => loadStickerImage(id)).catch(() => null);
  return Promise.race([load, timeout]).finally(() => clearTimeout(timer));
}

export async function renderTemplateMiniPreview(canvasEl, preset, options = {}) {
  if (!canvasEl || typeof canvasEl.getContext !== 'function' || !preset) return false;
  try {
    const opts = options || {};
    const token = (renderTokens.get(canvasEl) || 0) + 1;
    renderTokens.set(canvasEl, token);

    const layoutId = safeLayoutId(opts.layoutId || preset.recommendedLayouts?.[0]);
    const aspectRatio = opts.aspectRatio || '3:4';
    let frame = opts.frameSpec || findFrame(preset.frameId) || findFrame(DEFAULT_FRAME) || {};
    if (preset.frameColor) frame = { ...frame, customColorOverride: preset.frameColor };
    const overlays = resolvePresetOverlays(preset, { ...opts, layoutId, aspectRatio, frameSpec: frame });

    const ids = [...new Set(overlays.filter((o) => o.type === 'sticker').map((o) => o.stickerId))];
    const images = new Map(await Promise.all(ids.map(async (id) => [id, await loadWithTimeout(id, opts.timeoutMs || 2000)])));
    // Render yang lebih baru sudah dimulai di canvas yang sama.
    if (renderTokens.get(canvasEl) !== token) return false;

    const cw = canvasEl.width || 108;
    const ch = canvasEl.height || 144;
    if (canvasEl.width !== cw) canvasEl.width = cw;
    if (canvasEl.height !== ch) canvasEl.height = ch;
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return false;

    const geo = computeCanvasGeometry(layoutId, { aspectRatio, frameSpec: frame });
    const W = geo.canvasWidth;
    const H = geo.canvasHeight;
    const k = Math.min(cw / W, ch / H);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    ctx.save();
    ctx.setTransform(k, 0, 0, k, (cw - W * k) / 2, (ch - H * k) / 2);
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();

    ctx.save();
    ctx.fillStyle = frame.customColorOverride || frame.bgColor || '#ffffff';
    ctx.fillRect(0, 0, W, H);
    drawFrameBackground(ctx, W, H, frame);
    ctx.restore();

    geo.slotRects.forEach((s, i) => drawMiniSlot(ctx, s, i));

    ctx.save();
    await drawFrameForeground(ctx, W, H, frame);
    ctx.restore();

    const base = Math.min(W * 0.24, H * 0.24);
    for (const o of overlays) {
      ctx.save();
      ctx.translate(o.x * W, o.y * H);
      ctx.rotate((o.rotation * Math.PI) / 180);
      if (o.type === 'sticker') {
        const img = images.get(o.stickerId);
        if (img) {
          const w = base * o.scale;
          const h = w * (img.width && img.height ? img.height / img.width : 1);
          if (o.flippedX) ctx.scale(-1, 1);
          ctx.drawImage(img, -w / 2, -h / 2, w, h);
        }
      } else {
        const px = o.size * (W / 400) * o.scale;
        const lines = o.text.split('\n');
        ctx.font = `${o.bold ? 700 : 400} ${px}px ${FONT_STACKS[o.fontFamily] || FONT_STACKS.sans}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (o.bgPillColor) {
          const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + px * 0.8;
          const h = lines.length * px * 1.22 + px * 0.35;
          ctx.fillStyle = o.bgPillColor;
          roundPath(ctx, -w / 2, -h / 2, w, h, px * 0.75);
          ctx.fill();
        }
        lines.forEach((line, i) => {
          const y = (i - (lines.length - 1) / 2) * px * 1.22;
          if (o.outlineWidth > 0) {
            ctx.strokeStyle = o.outlineColor;
            ctx.lineWidth = o.outlineWidth * 2 * (W / 400) * o.scale;
            ctx.lineJoin = 'round';
            ctx.strokeText(line, 0, y);
          }
          ctx.fillStyle = o.color;
          ctx.fillText(line, 0, y);
        });
      }
      ctx.restore();
    }
    ctx.restore();
    return true;
  } catch (error) {
    console.warn('[template-engine] preview gagal:', error);
    return false;
  }
}
