/**
 * SnapLoop Booth - js/stickers.js v1.2 (Layer 0, tanpa import lokal)
 * Stiker vektor die-cut orisinal, 14 universe. Murni shape SVG: tanpa filter,
 * tanpa foreignObject, tanpa gambar atau font eksternal.
 * Kanvas gambar 160x160, diskalakan ke viewBox 0 0 120 120.
 */

const INK = '#2b2438';
const SW = 3.2;

/* ---------- primitif ---------- */
const P = (d, fill = 'none', sw = SW, stroke = INK, extra = '') =>
  `<path d="${d}" fill="${fill}" stroke="${sw ? stroke : 'none'}" stroke-width="${sw}"${extra}/>`;
const E = (cx, cy, rx, ry, fill, sw = SW, stroke = INK, extra = '') =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${sw ? stroke : 'none'}" stroke-width="${sw}"${extra}/>`;
const C = (cx, cy, r, fill, sw = SW, stroke = INK, extra = '') => E(cx, cy, r, r, fill, sw, stroke, extra);
const line = (d, color = INK, sw = SW, extra = '') => P(d, 'none', sw, color, extra);
const flat = (d, fill, opacity = 1) => P(d, fill, 0, INK, ` opacity="${opacity}"`);
const rot = (deg, body, cx = 80, cy = 80) => `<g transform="rotate(${deg} ${cx} ${cy})">${body}</g>`;
const at = (x, y, s, body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;

/* ---------- helper builder ---------- */
const PAINT = / (?:stroke|stroke-width|opacity)="[^"]*"| fill="(?!none")[^"]*"/g;

/*
 * Siluet die-cut dibuat otomatis dari seni: cat dibuang lalu diwarisi putih.
 * Elemen garis (fill="none") tetap tidak terisi dan tebalnya ditambah border.
 */
function silhouette(art, border) {
  // Huruf vektor selalu di dalam bentuk lain, jadi dilewati.
  return art.replace(/<g transform="translate[^"]*scale[^"]*"><path[^>]*\/><\/g>/g, '').replace(/<path[^>]*stroke="#FFFFFF"[^>]*\/>/g, '').replace(/<(?:path|ellipse)[^>]*>/g, (tag) => {
    const width = tag.includes('fill="none"') && tag.match(/ stroke-width="([\d.]+)"/);
    const clean = tag.replace(PAINT, '');
    return width ? clean.replace(/\/>$/, ` stroke-width="${Number(width[1]) + border}"/>`) : clean;
  }).replace(/<g [^>]*>/g, (tag) => tag.replace(PAINT, ''));
}

/* Die-cut ringan: bayangan tipis + border putih, tanpa filter. */
function wrapDieCut(art) {
  const cutout = silhouette(art, 13.4);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="480" height="480" stroke-linejoin="round" stroke-linecap="round"><g transform="translate(60 59) scale(.68) translate(-80 -80)">' +
    `<g fill="#2b2438" stroke="#2b2438" stroke-width="13.4" opacity=".16" transform="translate(0 3)">${cutout}</g>` +
    `<g fill="#ffffff" stroke="#ffffff" stroke-width="13.4" stroke-linejoin="round">${cutout}</g>` +
    `${art}</g></svg>`;
}

const glossArc = (x, y, w = 18, h = 10, sw = 4) =>
  line(`M${x} ${y + h}Q${x + w * 0.15} ${y + 1} ${x + w} ${y}`, '#FFFFFF', sw, ' opacity="0.75"');

const star = (cx, cy, r, fill, sw = 2.6, inner = 0.52) => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const q = i % 2 ? r * inner : r;
    d += `${i ? 'L' : 'M'}${(cx + q * Math.cos(a)).toFixed(1)} ${(cy + q * Math.sin(a)).toFixed(1)}`;
  }
  return P(`${d}Z`, fill, sw);
};

const sparkleDot = (cx, cy, r, fill = '#FFE39A', sw = 2.4) =>
  P(`M${cx} ${cy - r}Q${cx + r * 0.18} ${cy - r * 0.18} ${cx + r} ${cy}Q${cx + r * 0.18} ${cy + r * 0.18} ${cx} ${cy + r}Q${cx - r * 0.18} ${cy + r * 0.18} ${cx - r} ${cy}Q${cx - r * 0.18} ${cy - r * 0.18} ${cx} ${cy - r}Z`, fill, sw);

const heart = (cx, cy, s, fill, sw = SW) =>
  P(`M${cx} ${cy + s}C${cx - s * 0.5} ${cy + s * 0.65} ${cx - s * 1.25} ${cy + s * 0.1} ${cx - s * 1.15} ${cy - s * 0.45}C${cx - s * 1.05} ${cy - s * 1.1} ${cx - s * 0.25} ${cy - s * 1.05} ${cx} ${cy - s * 0.45}C${cx + s * 0.25} ${cy - s * 1.05} ${cx + s * 1.05} ${cy - s * 1.1} ${cx + s * 1.15} ${cy - s * 0.45}C${cx + s * 1.25} ${cy + s * 0.1} ${cx + s * 0.5} ${cy + s * 0.65} ${cx} ${cy + s}Z`, fill, sw);

const blushPair = (cx, cy, dx = 30, color = '#F48C9C') => [-1, 1].map((k) => {
  const x = cx + k * dx;
  return E(x, cy, 9, 5.2, color, 0, INK, ' opacity="0.5"') +
    line(`M${x - 4} ${cy + 2}l2 -4M${x} ${cy + 2}l2 -4M${x + 4} ${cy + 2}l2 -4`, '#D9667C', 1.4);
}).join('');

const eyePair = (cx, cy, dx = 17, style = 'bean') => [-1, 1].map((k) => {
  const x = cx + k * dx;
  if (style === 'happy') return line(`M${x - 6} ${cy + 2}Q${x} ${cy - 6} ${x + 6} ${cy + 2}`, INK, 3.6);
  if (style === 'sleep') return line(`M${x - 6} ${cy - 1}Q${x} ${cy + 5} ${x + 6} ${cy - 1}`, INK, 3.2);
  return E(x, cy, 5.6, 7, INK, 0) + C(x - 1.8, cy - 2.8, 2.4, '#FFFFFF', 0) + C(x + 2, cy + 2.8, 1.2, '#FFFFFF', 0);
}).join('');

const mouth = (x, y, kind = 'w') => {
  if (kind === 'open') return P(`M${x - 7} ${y - 1}Q${x} ${y + 1} ${x + 7} ${y - 1}Q${x + 5} ${y + 10} ${x} ${y + 10}Q${x - 5} ${y + 10} ${x - 7} ${y - 1}Z`, '#B8566B', 2.6) + E(x, y + 6.5, 3.6, 2.2, '#F59AA8', 0);
  if (kind === 'smile') return line(`M${x - 6} ${y}Q${x} ${y + 7} ${x + 6} ${y}`, INK, 2.8);
  return line(`M${x - 8} ${y}Q${x - 4} ${y + 6} ${x} ${y + 1}Q${x + 4} ${y + 6} ${x + 8} ${y}`, INK, 2.6);
};

const chibiFace = (cx, cy, { eyes = 'bean', lips = 'w', dx = 18 } = {}) =>
  eyePair(cx, cy, dx, eyes) + blushPair(cx, cy + 10, dx + 11) + mouth(cx, cy + 9, lips);

/* Kepala mochi: lebih tembam di bawah dan sedikit asimetris. */
const mochiHead = (fill, shade) =>
  P('M80 30C112 29 130 50 132 74C137 82 138 98 124 107C112 116 96 117 79 117C60 118 42 115 32 106C20 96 23 82 28 73C30 48 49 31 80 30Z', fill) +
  flat('M128 78C136 92 128 103 116 108C102 115 80 116 62 113C94 110 122 104 128 78Z', shade, 0.8) +
  glossArc(40, 44, 22, 13, 4.5);

const chibiBody = (fill, shade, limb = fill) =>
  E(62, 144, 11, 7, limb) + E(98, 144, 11, 7, limb) +
  P('M58 106C50 118 47 134 53 141Q80 149 107 141C113 134 110 118 102 106Z', fill) +
  flat('M98 112C107 124 108 134 104 139Q94 143 82 144C96 136 101 126 98 112Z', shade, 0.8) +
  E(49, 124, 8, 11, limb, SW, INK, ' transform="rotate(28 49 124)"') +
  E(111, 124, 8, 11, limb, SW, INK, ' transform="rotate(-28 111 124)"');

const ribbon = (cx, cy, s, fill, shade) => at(cx, cy, s, (
  P('M-5 4Q-12 18 -19 24L-9 22L-6 28Q0 16 3 5Z', shade) + P('M5 4Q12 18 19 24L9 22L6 28Q0 16 -3 5Z', shade) +
  P('M-4 -3C-16 -18 -34 -17 -32 -1C-34 15 -16 14 -4 4Z', fill) + P('M4 -3C16 -18 34 -17 32 -1C34 15 16 14 4 4Z', fill) +
  flat('M-9 0Q-18 -3 -25 3Q-17 7 -9 3ZM9 0Q18 -3 25 3Q17 7 9 3Z', shade, 0.9) +
  E(0, 0.5, 8, 9, fill) + glossArc(-26, -10, 10, 6, 3)).replace(/stroke-width="3\.2"/g, `stroke-width="${(SW / Math.max(1, s * 0.85)).toFixed(2)}"`));

const snowflake = (x, y, r, color = '#7D93CC') =>
  line(`M${x - r} ${y}H${x + r}M${x - r / 2} ${y - r * 0.87}L${x + r / 2} ${y + r * 0.87}M${x + r / 2} ${y - r * 0.87}L${x - r / 2} ${y + r * 0.87}`, color, 2.4);

const roundEars = (fill, inner) => [[44, 42], [116, 39]].map(([x, y]) => C(x, y, 17, fill) + C(x, y + 2, 8, inner, 0)).join('');
const pointEars = (fill, inner) =>
  P('M34 66Q30 30 42 21Q58 25 70 40Z', fill) + flat('M40 51Q38 34 44 30Q52 33 59 40Z', inner) +
  P('M126 64Q133 30 120 19Q104 23 90 39Z', fill) + flat('M120 49Q124 33 118 28Q109 31 102 39Z', inner);
const bunnyEars = (fill, inner) =>
  P('M57 44C40 26 37 8 49 7C62 6 70 24 72 38Z', fill) + flat('M60 37C50 26 46 14 51 13C58 13 64 25 66 35Z', inner) +
  P('M90 37C95 16 107 5 116 10C127 18 116 34 104 46Z', fill) + flat('M96 36C100 23 108 13 112 16C116 21 109 31 101 40Z', inner);

const muzzle = (y, color) => E(80, y, 17, 12, color, 0);
const nose = (y, color = '#6B4540') => P(`M74 ${y}Q80 ${y - 4} 86 ${y}Q84 ${y + 7} 80 ${y + 7}Q76 ${y + 7} 74 ${y}Z`, color, 2);

const paw = (x, y, s, fill) => E(x, y + 7 * s, 15 * s, 12 * s, fill) +
  [[-17, -6], [-6, -16], [7, -16], [18, -6]].map(([dx, dy]) => C(x + dx * s, y + dy * s, 6 * s, fill)).join('');
const beretBig = (c) => P('M18 100Q14 56 80 54Q148 54 144 100Q138 122 112 118Q80 108 48 120Q22 124 18 100Z', c) + line('M80 54Q78 40 92 38', INK, 8);


/* ---------- bentuk tambahan ---------- */
const R = (x, y, w, h, r, fill, sw = SW, stroke = INK, extra = '') =>
  P(`M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`, fill, sw, stroke, extra);
const poly = (pts, fill, sw = SW, stroke = INK) => {
  const v = pts.trim().split(/\s+/);
  return P(`M${v.filter((_, i) => i % 2 === 0).map((x, i) => `${x} ${v[i * 2 + 1]}`).join('L')}Z`, fill, sw, stroke);
};
const face = (x = 80, y = 80, o = {}) => chibiFace(x, y, o);
const tiny = (x, y, o = {}) => eyePair(x, y, o.dx || 11, o.eyes) + blushPair(x, y + 9, (o.dx || 11) + 9) + mouth(x, y + 7, o.lips || 'smile');
const W = (d, sw = 4) => line(d, '#FFFFFF', sw, ' opacity="0.8"');
const cloud = (fill) => P(cloudD, fill);
const bubbles = (arr) => arr.map(([x, y, r]) => C(x, y, r, '#D6EEF5', 2.6) + C(x - r * 0.3, y - r * 0.3, r * 0.22, '#FFFFFF', 0)).join('');
const crown = (x, y, s = 1, fill = '#FFD97A') => poly([[-20, 0], [-22, -24], [-9, -12], [0, -28], [9, -12], [22, -24], [20, 0]].map(([dx, dy]) => `${x + dx * s} ${y + dy * s}`).join(' '), fill);
const beret = (x, y, c = '#D98C8C') => P(`M${x - 30} ${y}Q${x - 32} ${y - 24} ${x} ${y - 24}Q${x + 36} ${y - 24} ${x + 32} ${y - 2}Q${x + 6} ${y - 10} ${x - 30} ${y}Z`, c) + line(`M${x} ${y - 24}l4 -8`, INK, 5);
const tallHat = (x, y) => P(`M${x - 22} ${y}V${y - 14}C${x - 44} ${y - 16} ${x - 30} ${y - 40} ${x - 13} ${y - 31}C${x - 8} ${y - 46} ${x + 12} ${y - 46} ${x + 16} ${y - 31}C${x + 34} ${y - 40} ${x + 44} ${y - 16} ${x + 22} ${y - 14}V${y}Z`, '#FFFFFF') + line(`M${x - 22} ${y - 7}H${x + 22}`, INK, 2);
const phones = (c = '#9FB3E4') => line('M28 80C24 16 136 16 132 80', INK, 11) + line('M28 80C24 16 136 16 132 80', c, 6) + R(16, 68, 20, 34, 9, c) + R(124, 68, 20, 34, 9, c);
const EARS = {
  round: roundEars,
  point: pointEars,
  long: bunnyEars,
  none: () => '',
  floppy: (f) => E(32, 66, 14, 30, f, SW, INK, ' transform="rotate(28 32 66)"') + E(128, 66, 14, 30, f, SW, INK, ' transform="rotate(-28 128 66)"'),
};
/* Pabrik karakter: kepala mochi + badan + aksesori. */
const critter = ({ fur, shade, ear = 'round', inner = '#F6BFA6', body = fur, limb = fur, eyes, lips, back = '', mid = '', top = '', eyeY = 78 }) =>
  back + chibiBody(body, shade, limb) + EARS[ear](fur, inner) + mochiHead(fur, shade) + mid + face(80, eyeY, { eyes, lips }) + top;
const person = (o) => critter({ fur: '#FCE0C8', shade: '#F0BEA2', ear: 'none', limb: '#FCE0C8', body: o.body, back: o.back, eyes: o.eyes, lips: o.lips,
  top: P('M32 72Q30 36 80 34Q130 36 128 72Q108 66 100 54Q78 72 32 72Z', o.hair) + (o.top || '') });

/* ---------- registri universe ---------- */
const CATS = [
  ['chibi', 'Chibi Lucu', 'Cute Chibi', '🧸'], ['animals', 'Hewan Imut', 'Cute Animals', '🐾'], ['deepsea', 'Laut Kocak', 'Silly Sea', '🌊'],
  ['dollhouse', 'Pink Glam', 'Pink Glam', '💖'], ['frost', 'Kerajaan Salju', 'Snow Kingdom', '❄️'], ['heroes', 'Tim Pahlawan', 'Hero Squad', '⚡'],
  ['bears', 'Dunia Beruang', 'Bear World', '🐻'], ['cats', 'Kucing & Anjing', 'Cats & Dogs', '🐱'], ['hats', 'Topi & Mahkota', 'Hats & Crowns', '👑'],
  ['acc', 'Aksesori', 'Accessories', '🕶️'], ['snacks', 'Jajan & Boba', 'Snacks & Boba', '🧋'], ['fx', 'Efek & Sparkle', 'Sparkle FX', '✨'],
  ['bubbles', 'Balon & Cap', 'Bubbles & Stamps', '💬'], ['y2k', 'Y2K & Retro', 'Y2K & Retro', '💿'],
];
export const STICKER_CATEGORIES = Object.freeze(CATS.map(([id, label, nameEn, icon]) =>
  Object.freeze({ id, label, name: label, nameEn, labelKey: `sticker.cat.${id}`, icon })));
/* Id kategori versi lama tetap dikenali. */
const ALIAS = { 'hats-crowns': 'hats', accessories: 'acc', sparkle: 'fx', 'bubble-stamp': 'bubbles' };

const list = [];
const add = (category, id, name, nameEn, art) => {
  const cat = ALIAS[category] || category;
  list.push(Object.freeze({ id, category: cat, name, nameEn, svg: wrapDieCut(art) }));
};

/* ========== chibi (12) ========== */
add('chibi', 'chibi-sheriff', 'Koboi Cilik', 'Little Sheriff', rot(-3,
  chibiBody('#E8C7A0', '#C99E77', '#F8D9C0') + mochiHead('#FCE0C8', '#F0BEA2') +
  P('M34 70Q36 48 58 46Q60 60 50 62Q45 74 35 82Z', '#8A5A48') + P('M126 70Q122 48 104 46Q101 60 110 62Q116 74 125 82Z', '#8A5A48') +
  chibiFace(80, 79) +
  P('M52 111Q80 124 108 111L93 128L80 139L67 128Z', '#A9C6A8') + flat('M92 120L103 114L90 129Z', '#83A685') +
  P('M50 46C50 12 66 8 80 18C94 8 110 12 110 46Z', '#C98F5E') +
  P('M51 35Q80 43 109 35L110 46Q80 54 50 46Z', '#8A5A48') +
  P('M14 38Q24 62 80 55Q136 62 147 35Q127 51 108 44Q80 53 52 44Q31 52 14 38Z', '#D9A46F') +
  glossArc(59, 20, 11, 9) + star(106, 128, 9, '#FFE08A')));

add('chibi', 'chibi-cosmo', 'Penjelajah Angkasa', 'Space Explorer',
  chibiBody('#FBF0DC', '#E5D2B4') + E(80, 76, 60, 57, '#DDF0EE') + rot(4,
  at(16, 15, 0.8, mochiHead('#FCE0C8', '#F0BEA2')) +
  P('M44 58Q48 36 80 38Q112 36 118 62Q100 60 92 50Q74 64 44 58Z', '#6E5568') + chibiFace(80, 77, { eyes: 'happy', lips: 'open' })) +
  line('M31 58Q41 30 66 24', '#FFFFFF', 7, ' opacity="0.85"') + line('M28 72L30 67', '#FFFFFF', 7, ' opacity="0.85"') +
  line('M127 95Q120 112 104 121', '#FFFFFF', 4, ' opacity="0.7"') +
  P('M44 117Q80 137 116 117L114 129Q80 147 46 129Z', '#B9B4E3') +
  E(22, 78, 7, 14, '#B9B4E3') + E(138, 78, 7, 14, '#B9B4E3') +
  line('M108 27L120 13') + star(123, 12, 9, '#F6B89A') + heart(80, 134, 5, '#F6B89A', 2.2));

const bear = (fur, shade, light) => roundEars(fur, light) + mochiHead(fur, shade);

add('chibi', 'chibi-berry-bear', 'Beruang Plushie Taro', 'Taro Plush Bear', rot(3,
  chibiBody('#C9B3D9', '#A993BE') + bear('#CDB7DC', '#AE98C3', '#F3DCD2') +
  muzzle(92, '#F6E8E2') + eyePair(80, 74, 22) + blushPair(80, 88, 35) + nose(85) + mouth(80, 95) +
  P('M52 108Q80 122 108 108L108 119Q80 133 52 119Z', '#F2C38F') + P('M92 121L104 143L91 145L84 126Z', '#F2C38F') +
  ribbon(115, 42, 0.75, '#F6B5A6', '#DF9386')));

add('chibi', 'chibi-frost-spirit', 'Roh Musim Dingin', 'Winter Spirit', rot(-4,
  P('M52 104Q30 132 28 145Q80 156 132 145Q130 132 108 104Z', '#8FA3D6') + chibiBody('#C5D3F2', '#A4B6E2', '#FCE0C8') +
  P('M80 20C127 20 140 60 136 94Q132 118 112 116H48Q28 118 24 94C20 60 33 20 80 20Z', '#9FB3E4') +
  at(9.6, 14, 0.88, mochiHead('#FDE5D4', '#F2C6B4')) +
  P('M39 72Q39 43 80 42Q121 43 122 74Q106 68 98 55Q78 73 39 72Z', '#E9EEFC') + chibiFace(80, 82, { lips: 'smile' }) +
  P('M56 36L60 18L70 28L80 8L90 28L100 18L104 36Q80 30 56 36Z', '#DFF3FA') + P('M80 18L85 25L80 31L75 25Z', '#8EC9E0', 2) +
  P('M52 110Q80 126 108 110Q103 125 94 120Q87 131 80 123Q72 131 66 120Q57 125 52 110Z', '#FFFFFF') +
  snowflake(22, 40, 8) + snowflake(138, 44, 7) + snowflake(135, 126, 6)));

add('chibi', 'chibi-ribbon-doll', 'Boneka Pita', 'Ribbon Doll', rot(4,
  chibiBody('#F7C9CF', '#E3A3AF', '#FCE0C8') +
  P('M80 24C128 24 140 62 134 88Q146 102 130 112Q126 124 110 116H50Q34 124 30 112Q14 102 26 88C20 62 32 24 80 24Z', '#C7B2E0') +
  at(9.6, 15, 0.88, mochiHead('#FCE0C8', '#F0BEA2')) +
  P('M37 76Q34 38 80 39Q126 38 124 77Q114 72 108 60Q102 70 92 60Q82 72 70 61Q58 74 50 65Q46 74 37 76Z', '#C7B2E0') +
  glossArc(48, 34, 24, 10) + chibiFace(80, 85) +
  C(62, 84, 12, 'none', 2.6, '#A8707E') + C(98, 84, 12, 'none', 2.6, '#A8707E') + line('M74 82Q80 78 86 82', '#A8707E', 2.6) +
  ribbon(45, 31, 0.8, '#F29DAE', '#D67A90') + ribbon(116, 31, 0.8, '#F29DAE', '#D67A90')));

add('chibi', 'chibi-future-cat', 'Kucing Bot', 'Future Cat Bot', rot(-3,
  chibiBody('#FCE29A', '#E6C272', '#FFF4D8') + line('M80 36V16') + star(80, 15, 11, '#FFF1B0') +
  pointEars('#FCE29A', '#F6BFA6') + mochiHead('#FCE29A', '#EBC977') +
  P('M42 62Q80 52 118 62Q127 83 116 100Q80 110 44 100Q33 83 42 62Z', '#FFF6DE') +
  eyePair(80, 77, 20, 'happy') + blushPair(80, 88, 29) + mouth(80, 89, 'open') +
  E(27, 82, 7, 13, '#A9D3CB') + E(133, 82, 7, 13, '#A9D3CB') +
  P('M66 123H94L90 136H70Z', '#A9D3CB') + C(74, 129, 2.5, '#FFF6DE', 0) + C(86, 129, 2.5, '#F6A99A', 0)));

add('chibi', 'chibi-mochi-bear', 'Beruang Mochi', 'Mochi Bear', rot(-4,
  roundEars('#F8EBDD', '#F3BFB3') +
  P('M80 34C118 34 132 66 136 96C146 112 144 134 122 141Q80 152 38 141C16 134 14 112 24 96C28 66 42 34 80 34Z', '#F8EBDD') +
  flat('M135 104C143 130 116 143 80 144C112 137 133 126 135 104Z', '#E4CFC0') + glossArc(42, 50, 20, 14, 5) +
  chibiFace(80, 86) + E(64, 125, 11, 9, '#F8EBDD') + E(96, 125, 11, 9, '#F8EBDD')));

add('chibi', 'chibi-star-bunny', 'Kelinci Bintang', 'Star Bunny', rot(3,
  chibiBody('#F6CBD3', '#E2A9B5', '#FFF6F0') + bunnyEars('#FFF6F0', '#F6BCC6') + mochiHead('#FFF6F0', '#F1DAD5') +
  chibiFace(80, 78) + star(108, 47, 14, '#FFDF8E') + star(80, 126, 12, '#FFDF8E')));

add('chibi', 'chibi-boba-cat', 'Kucing Boba', 'Boba Cat', rot(-2,
  pointEars('#E6C6A4', '#F4AFA9') + mochiHead('#EDD2B3', '#D7B18E') + chibiFace(80, 70) +
  P('M52 100H108L102 142Q80 150 58 142Z', '#F6E0C4') + flat('M55 117Q70 112 83 117Q96 122 105 117L102 141Q80 148 58 141Z', '#D9A97E') +
  [[66, 137], [78, 140], [91, 137], [72, 128], [86, 129], [97, 127]].map(([x, y]) => C(x, y, 4.6, '#5C3D3A', 0)).join('') +
  E(80, 100, 31, 6, '#F4AFB6') + line('M95 99L108 76', '#8FBFAE', 7) +
  E(52, 114, 10, 8, '#EDD2B3') + E(108, 114, 10, 8, '#EDD2B3') + glossArc(60, 108, 4, 14, 3)));

add('chibi', 'chibi-sunny-duck', 'Bebek Ceria', 'Sunny Duck', rot(5,
  chibiBody('#FFE28A', '#EDC465', '#FFE28A') + E(64, 145, 12, 6, '#F4A76B') + E(96, 145, 12, 6, '#F4A76B') +
  mochiHead('#FFE796', '#F2CB6C') + line('M78 31Q68 12 82 14M81 30Q90 13 98 19') +
  eyePair(80, 72, 24) + blushPair(80, 85, 36) +
  P('M62 85Q80 74 98 85Q92 100 80 100Q68 100 62 85Z', '#F7A866') + line('M65 87Q80 92 95 87', INK, 2.2)));

add('chibi', 'chibi-mini-dino', 'Dino Mini', 'Mini Dino', rot(-3,
  P('M104 130Q146 142 145 112Q132 128 108 110Z', '#A9CFA4') +
  [[50, 38, -34], [80, 25, 0], [111, 38, 34]].map(([x, y, a]) => rot(a, P(`M${x - 10} ${y + 10}Q${x} ${y - 16} ${x + 10} ${y + 10}Z`, '#F4B98E'), x, y)).join('') +
  chibiBody('#B8DCB0', '#93BE92') + mochiHead('#BFE0B6', '#98C497') + E(80, 130, 16, 12, '#FBEFC9', 0) +
  chibiFace(80, 74, { lips: 'open', dx: 23 }) + C(74, 58, 1.8, INK, 0) + C(86, 58, 1.8, INK, 0)));

add('chibi', 'chibi-frog-prince', 'Pangeran Katak', 'Frog Prince', rot(3,
  chibiBody('#A8D5A2', '#86B885') + C(48, 51, 21, '#B4DCA9') + C(112, 49, 21, '#B4DCA9') + mochiHead('#B4DCA9', '#8FC08C') +
  eyePair(80, 52, 32) + blushPair(80, 82, 34) + mouth(80, 78, 'w') +
  P('M62 31L61 9L72 19L80 5L88 19L99 9L98 31Q80 26 62 31Z', '#FFD97A') + C(80, 22, 3, '#F29DAE', 2) +
  P('M58 112L80 122L102 112L98 126L80 122L62 126Z', '#E98F86')));

/* ========== animals (10) ========== */
add('animals', 'ani-happy-octo', 'Gurita Pelaut', 'Sailor Octopus', rot(-4,
  [['M46 98Q30 112 16 110Q14 132 40 130Q56 124 64 108Z'], ['M60 106Q58 132 40 142Q60 152 74 134Q80 122 80 108Z'],
    ['M80 108Q82 134 98 144Q116 146 114 134Q100 132 100 106Z'], ['M98 104Q110 130 134 128Q152 120 142 108Q130 118 114 96Z']]
    .map(([d]) => P(d, '#F2A9A6')).join('') +
  P('M80 30C116 30 132 58 128 86Q126 114 80 114Q34 114 32 86C28 58 44 30 80 30Z', '#F7B7B0') +
  flat('M126 70Q132 106 92 112Q124 100 126 70Z', '#E4938F') + glossArc(44, 56, 12, 16, 5) + chibiFace(80, 78, { lips: 'open' }) +
  P('M52 40Q54 14 82 14Q110 14 110 40Z', '#FFF8EC') + P('M48 38Q80 30 114 38L112 49Q80 42 50 49Z', '#7F93C4') + heart(80, 26, 5, '#F29DAE', 2) +
  C(140, 44, 7, '#D6EEF5', 2.4) + C(146, 28, 4, '#D6EEF5', 2) + C(20, 58, 5, '#D6EEF5', 2.2)));

add('animals', 'ani-coral-fish', 'Ikan Karang', 'Coral Fish', rot(-5,
  P('M108 82Q128 52 146 52Q136 72 142 84Q136 98 148 116Q126 114 108 92Z', '#F4A38F') +
  P('M52 52Q62 22 78 34Q88 18 100 34Q112 34 108 58Z', '#F4A38F') + P('M62 112Q68 140 90 132Q92 122 100 110Z', '#F4A38F') +
  P('M16 86Q30 44 72 46Q112 46 120 86Q106 122 68 120Q30 118 16 86Z', '#FCD9B8') +
  flat('M72 49Q92 84 72 118Q88 116 96 112Q112 84 94 53Z', '#F6AE92') + glossArc(32, 58, 20, 10) +
  eyePair(46, 78, 12) + blushPair(46, 91, 19) + mouth(46, 89, 'smile') + P('M84 88Q108 82 106 102Q92 104 84 88Z', '#F4A38F') +
  C(22, 42, 8, '#D6EEF5', 2.4) + C(36, 24, 5, '#D6EEF5', 2.2)));

add('animals', 'ani-star-buddy', 'Bintang Laut Santai', 'Cool Starfish', rot(5,
  P('M80 14Q90 14 101 53L139 58Q152 68 141 77L113 99L124 134Q121 150 106 143L80 124L52 143Q37 149 36 134L47 99L19 77Q9 65 22 58L59 53Q70 14 80 14Z', '#F9C58F') +
  flat('M113 99L124 134Q121 148 106 143L82 127Q112 128 113 99Z', '#E6A571') + glossArc(68, 30, 7, 18) +
  P('M45 70Q62 65 75 72Q74 91 60 90Q47 89 45 70Z', '#8E86B8') + P('M85 72Q98 65 115 70Q113 89 100 90Q86 91 85 72Z', '#8E86B8') +
  line('M75 74Q80 70 85 74') + glossArc(50, 73, 9, 6, 2.6) + glossArc(90, 73, 9, 6, 2.6) + blushPair(80, 97, 28) + mouth(80, 97, 'open')));

add('animals', 'ani-shiba', 'Shiba Senyum', 'Smiling Shiba', rot(-4,
  pointEars('#E9A866', '#FBE3CC') + mochiHead('#EDB06F', '#D38F52') +
  flat('M28 88Q40 72 60 86Q80 70 100 86Q120 72 132 88Q132 112 80 115Q28 112 28 88Z', '#FFF3E2') +
  E(60, 62, 6, 4, '#FFF3E2', 0) + E(100, 62, 6, 4, '#FFF3E2', 0) + eyePair(80, 76, 20, 'happy') + blushPair(80, 91, 34) +
  nose(86, INK) + mouth(80, 96, 'open') + P('M50 112Q80 128 110 112L104 130L80 144L56 130Z', '#8FB8AE')));

add('animals', 'ani-panda', 'Panda Pipi Bulat', 'Chubby Panda', rot(4,
  chibiBody('#FFF8F0', '#E8DCD5', '#6C5662') + roundEars('#6C5662', '#8B7280') + mochiHead('#FFF8F0', '#EBDDD6') +
  E(58, 76, 13, 16, '#6C5662', 0, INK, ' transform="rotate(30 58 76)"') + E(102, 76, 13, 16, '#6C5662', 0, INK, ' transform="rotate(-30 102 76)"') +
  eyePair(80, 76, 21) + blushPair(80, 93, 33) + nose(87, INK) + mouth(80, 96) +
  P('M118 104Q142 90 144 112Q128 124 118 104Z', '#A9CF9A') + line('M108 130L124 111', '#7FA876', 3)));

add('animals', 'ani-penguin', 'Penguin Syal', 'Scarf Penguin', rot(-3,
  E(62, 143, 13, 7, '#F5AE72') + E(98, 143, 13, 7, '#F5AE72') +
  P('M42 82Q14 104 22 122Q38 116 48 104ZM118 82Q146 104 138 122Q122 116 112 104Z', '#66719C') +
  P('M80 18C118 18 126 60 127 96Q130 142 80 143Q30 142 33 96C34 60 42 18 80 18Z', '#727DAA') +
  P('M80 52Q100 34 112 58Q120 76 108 100Q116 136 80 137Q44 136 52 100Q40 76 48 58Q60 34 80 52Z', '#FFF8EF', 0) +
  glossArc(46, 36, 16, 14) + eyePair(80, 66, 18) + blushPair(80, 80, 28) + P('M70 77Q80 70 90 77L80 88Z', '#F5AE72', 2.6) +
  P('M39 95Q80 113 121 95L123 109Q80 128 37 109Z', '#E9938C') + P('M95 112L110 136L96 140L84 117Z', '#E9938C')));

add('animals', 'ani-whale', 'Paus Mini', 'Mini Whale', rot(-3,
  P('M112 86Q132 76 128 54Q114 50 112 36Q130 36 136 48Q140 36 152 38Q152 58 140 62Q144 100 116 112Z', '#9DB9DF') +
  P('M14 94Q16 52 68 52Q122 52 128 96Q120 132 70 132Q16 132 14 94Z', '#A9C4E8') +
  flat('M18 104Q70 94 122 108Q104 130 70 130Q28 130 18 104Z', '#F4F1F8') + line('M48 118Q70 124 96 118', '#B8B4CE', 2) +
  glossArc(28, 64, 24, 9, 5) + eyePair(52, 88, 20) + blushPair(52, 100, 29) + mouth(52, 97, 'smile') +
  E(86, 116, 13, 7, '#93AFD8', SW, INK, ' transform="rotate(24 86 116)"') +
  line('M66 44V30M66 32Q54 14 44 28M66 32Q78 14 88 28', '#7FAFD0', 4.5)));

add('animals', 'ani-butterfly', 'Kupu-kupu Pastel', 'Pastel Butterfly', rot(-6,
  P('M74 72Q50 12 20 30Q4 58 34 82Q54 92 74 84Z', '#C9B9E8') + P('M86 72Q110 12 140 30Q156 58 126 82Q106 92 86 84Z', '#C9B9E8') +
  P('M74 88Q34 82 30 112Q38 146 62 130Q76 114 76 96Z', '#F7C2C9') + P('M86 88Q126 82 130 112Q122 146 98 130Q84 114 84 96Z', '#F7C2C9') +
  C(36, 50, 10, '#FFF0BE', 0) + C(124, 50, 10, '#FFF0BE', 0) + C(52, 112, 7, '#FFF8EF', 0) + C(108, 112, 7, '#FFF8EF', 0) +
  glossArc(24, 36, 20, 8) + line('M74 52Q68 28 54 22M86 52Q92 28 106 22') + C(54, 22, 4, '#F29DAE', 2.4) + C(106, 22, 4, '#F29DAE', 2.4) +
  E(80, 100, 11, 34, '#F8DDB4') + C(80, 68, 22, '#FCE6C4') + eyePair(80, 66, 9) + blushPair(80, 76, 15) + mouth(80, 75, 'smile')));

add('animals', 'ani-sleepy-bunny', 'Kelinci Tidur', 'Sleepy Bunny', rot(6,
  bunnyEars('#F3E6DA', '#EFB9BD') + mochiHead('#F8EDE2', '#E3CEC2') + chibiFace(80, 78, { eyes: 'sleep' }) +
  P('M14 112Q46 96 80 110Q116 96 146 112Q150 146 80 146Q10 146 14 112Z', '#BFC6EC') +
  flat('M143 122Q140 144 80 144Q128 136 143 122Z', '#9DA5D4') + star(44, 128, 7, '#FFF0B8', 2) + star(112, 126, 6, '#FFF0B8', 2) +
  E(58, 108, 11, 8, '#F8EDE2') + E(102, 108, 11, 8, '#F8EDE2') +
  line('M128 42h12l-12 13h12M139 18h8l-8 9h8', '#7D86BC', 3)));

add('animals', 'ani-calico-cat', 'Kucing Calico', 'Calico Cat', rot(-5,
  P('M108 134Q148 138 138 104Q126 104 130 118Q128 124 108 118Z', '#E9A56C') +
  chibiBody('#FFF6EA', '#E8D8C8') + pointEars('#FFF6EA', '#F4B3B0') + mochiHead('#FFF6EA', '#EBD9CA') +
  flat('M31 70Q34 40 68 32Q74 56 55 62Q44 74 31 70Z', '#E9A56C') + flat('M98 32Q124 40 130 70Q112 74 108 58Q94 50 98 32Z', '#7D6470') +
  chibiFace(80, 80) + line('M30 84L15 81M30 93L16 97M130 84L145 81M130 93L144 97', INK, 2.2) + heart(80, 123, 7, '#F29DAE', 2.4)));

/* ========== hats-crowns (11) ========== */
const gem = (x, y, r, c) => P(`M${x} ${y - r}L${x + r * 0.8} ${y}L${x} ${y + r}L${x - r * 0.8} ${y}Z`, c, 2.4) + C(x - 2, y - 2, 1.6, '#FFFFFF', 0);

add('hats-crowns', 'hat-gold-crown', 'Mahkota Emas Berlian', 'Diamond Gold Crown', rot(-4,
  P('M26 114L18 48L50 74L80 32L110 74L142 48L134 114Q80 102 26 114Z', '#FFD676') +
  flat('M80 36L108 78L139 56L133 108Q108 104 92 104Q106 82 80 36Z', '#EDB655', 0.9) +
  P('M25 110Q80 97 135 110L133 130Q80 118 27 130Z', '#EFB95A') + glossArc(30, 70, 14, 24) +
  C(18, 46, 7, '#FFF0B5') + C(80, 29, 8, '#FFF0B5') + C(142, 46, 7, '#FFF0B5') +
  gem(80, 88, 14, '#BFE6F2') + gem(48, 95, 8, '#F4A9B8') + gem(112, 95, 8, '#C8B6E8') + sparkleDot(128, 26, 10, '#FFFFFF')));

add('hats-crowns', 'hat-ice-tiara', 'Tiara Kristal Salju', 'Snow Crystal Tiara',
  P('M14 118Q30 84 40 60L52 88L62 48L70 76L80 24L90 76L98 48L108 88L120 60Q130 84 146 118Q80 92 14 118Z', '#DCEFFA') +
  flat('M80 28L89 78L98 52L108 91L120 64L142 113Q112 100 88 98Z', '#B7D2EE', 0.9) +
  line('M14 118Q80 92 146 118', '#8FA3D6', 7) + gem(80, 68, 14, '#9FC6EA') + gem(54, 95, 7, '#C8B6E8') + gem(106, 95, 7, '#C8B6E8') +
  snowflake(80, 16, 8) + sparkleDot(28, 54, 10, '#FFFFFF') + sparkleDot(132, 52, 8, '#FFFFFF') + glossArc(62, 58, 4, 22, 3));

add('hats-crowns', 'hat-bucket', 'Topi Bucket Pastel', 'Pastel Bucket Hat', rot(-5,
  P('M42 94Q40 36 80 36Q120 36 118 94Z', '#BFD8C4') + flat('M98 42Q116 56 116 92H102Q108 66 98 42Z', '#9DBFA6') +
  P('M44 76Q80 86 116 76L118 93Q80 104 42 93Z', '#F6C6B8') +
  P('M42 90Q80 102 118 90Q142 108 146 122Q80 148 14 122Q18 108 42 90Z', '#CBE2CF') + line('M26 120Q80 138 134 120', '#87AD92', 2, ' stroke-dasharray="4 6"') +
  glossArc(52, 48, 18, 16) + heart(80, 62, 8, '#FFF6EA', 2.4)));

add('hats-crowns', 'hat-cowboy', 'Topi Koboi Krim', 'Cream Cowboy Hat', rot(4,
  P('M46 100C42 42 60 34 80 48C100 34 118 42 114 100Z', '#F4DFBB') + flat('M96 48Q114 56 112 98H96Q108 74 96 48Z', '#DCC093') +
  P('M47 82Q80 92 113 82L114 100Q80 110 46 100Z', '#C99AA0') + star(80, 95, 8, '#FFE08A', 2.2) +
  P('M10 86Q20 124 80 112Q140 124 150 86Q132 106 113 97Q80 112 47 97Q28 106 10 86Z', '#EED3A6') +
  line('M80 50Q76 60 80 68', INK, 2.4) + glossArc(54, 52, 12, 14)));

add('hats-crowns', 'hat-beret', 'Baret Paris', 'Paris Beret', rot(-9,
  line('M82 46Q80 30 92 28', INK, 7) +
  P('M18 88Q14 46 80 44Q148 44 144 90Q138 112 112 108Q80 98 48 110Q22 114 18 88Z', '#D98C8C') +
  flat('M143 84Q140 110 112 106Q92 100 74 103Q130 96 143 84Z', '#BC6F75') +
  P('M44 106Q80 96 116 105L113 118Q80 110 47 119Z', '#B96D73') + glossArc(34, 62, 30, 12, 5) + heart(112, 72, 9, '#FFE3DC', 2.4)));

add('hats-crowns', 'hat-party', 'Topi Ulang Tahun', 'Party Hat', rot(7,
  P('M80 26L120 130Q80 146 40 130Z', '#C7B8EA') + flat('M65 66L96 68L103 86L57 92ZM50 105L112 108L117 124L44 126Z', '#FBD0C4') +
  flat('M80 30L119 129Q106 135 94 136Z', '#8F7FBE', 0.3) + P('M80 26L120 130Q80 146 40 130Z', 'none') +
  [[40, 130], [53, 136], [67, 139], [81, 140], [95, 139], [108, 135], [120, 130]].map(([x, y]) => C(x, y, 8, '#FFE7A6', 2.6)).join('') +
  C(80, 24, 13, '#F5A9B8') + glossArc(72, 16, 9, 6, 3) + glossArc(58, 104, 12, -34, 4) + star(132, 60, 8, '#FFE08A') + C(28, 66, 4, '#A9D3CB', 2)));

add('hats-crowns', 'hat-graduation', 'Topi Wisuda', 'Graduation Cap', rot(-4,
  P('M44 74V112Q80 134 116 112V74Z', '#525C86') + flat('M100 86V116Q108 114 114 110V80Z', '#3B4469') +
  P('M80 30L150 64L80 98L10 64Z', '#626D9B') + flat('M80 95L146 64L80 82L18 65Z', '#48527C') + line('M34 62L60 50', '#FFFFFF', 4, ' opacity="0.75"') +
  line('M80 62Q118 66 124 84V112', '#F2C766', 4) + C(80, 62, 6, '#FFD97A') +
  P('M117 110H131L136 136Q124 142 112 136Z', '#FFD97A') + line('M119 120L118 134M126 120L128 134', '#C99838', 2)));

add('hats-crowns', 'hat-bunny-ears', 'Telinga Kelinci', 'Bunny Ears',
  P('M48 120C22 82 20 20 44 16C68 14 72 78 70 114Z', '#FFF3EC') + flat('M52 104C36 72 32 32 45 30C57 30 61 76 60 102Z', '#F5B9C4') +
  P('M90 114C90 80 92 34 112 22C130 14 146 30 148 56Q138 64 128 48C130 74 122 100 112 120Z', '#FFF3EC') + flat('M100 100C100 72 104 42 115 33C124 30 130 38 132 46C122 44 120 80 110 104Z', '#F5B9C4') +
  line('M22 138Q80 94 138 138', INK, 13) + line('M22 138Q80 94 138 138', '#F29DAE', 7.5) + ribbon(48, 117, 0.55, '#C8B6E8', '#A895CE'));

add('hats-crowns', 'hat-cat-ears', 'Telinga Kucing', 'Cat Ears',
  P('M22 108Q18 50 36 36Q62 48 74 88Z', '#8B7383') + flat('M32 92Q30 60 39 52Q53 64 61 84Z', '#F6B9BE') +
  P('M138 108Q142 50 124 36Q98 48 86 88Z', '#8B7383') + flat('M128 92Q130 60 121 52Q107 64 99 84Z', '#F6B9BE') +
  line('M16 132Q80 60 144 132', INK, 13) + line('M16 132Q80 60 144 132', '#A48C9C', 7.5) +
  glossArc(30, 56, 8, 18, 3.5) + glossArc(118, 46, 10, 14, 3.5) + heart(80, 96, 10, '#F29DAE', 2.6));

add('hats-crowns', 'hat-halo', 'Halo Malaikat', 'Angel Halo', rot(-7,
  P('M16 78C16 58 45 46 80 46S144 58 144 78S115 110 80 110S16 98 16 78ZM38 77C38 86 57 93 80 93S122 86 122 77S103 65 80 65S38 68 38 77Z', '#FFE28C', SW, INK, ' fill-rule="evenodd"') +
  flat('M140 84C132 100 108 108 80 108C54 108 32 102 22 90C54 104 108 104 140 84Z', '#EDBF55') + glossArc(30, 60, 34, -6, 5) +
  sparkleDot(132, 36, 13) + sparkleDot(30, 122, 10) + sparkleDot(108, 128, 6)));

add('hats-crowns', 'hat-cute-horns', 'Tanduk Imut', 'Cute Horns',
  P('M30 112Q10 66 32 30Q38 60 70 84Q68 108 50 118Z', '#EE9A96') + P('M130 112Q150 66 128 30Q122 60 90 84Q92 108 110 118Z', '#EE9A96') +
  flat('M68 86Q66 106 50 116Q40 114 34 106Q54 108 68 86ZM92 86Q94 106 110 116Q120 114 126 106Q106 108 92 86Z', '#CF767C') +
  line('M27 88Q44 88 56 76M133 88Q116 88 104 76', '#FCD0C8', 3.5) + glossArc(29, 48, 3, 18, 3.5) + glossArc(128, 46, 3, 14, 3) +
  sparkleDot(80, 58, 10) + heart(80, 118, 8, '#F7C2C9', 2.4));

/* ========== accessories (8) ========== */
add('accessories', 'acc-heart-glasses', 'Kacamata Hati', 'Heart Glasses', rot(-3,
  line('M16 72L8 62M144 72L152 62', '#C8607A', 6) + line('M66 72Q80 60 94 72', '#C8607A', 6) +
  heart(43, 83, 27, '#F48FA6', 4.2) + heart(117, 83, 27, '#F48FA6', 4.2) +
  heart(43, 83, 17, '#FBC6D2', 0) + heart(117, 83, 17, '#FBC6D2', 0) + glossArc(27, 68, 14, 12) + glossArc(101, 68, 14, 12)));

add('accessories', 'acc-y2k-glasses', 'Kacamata Retro Y2K', 'Y2K Glasses', rot(3,
  line('M10 70L22 74M150 70L138 74', INK, 7) + line('M72 76Q80 68 88 76', '#8F7FBE', 7) +
  P('M14 72Q44 60 74 72Q72 104 46 104Q18 102 14 72Z', '#B8A7E0', 4.2) + P('M86 72Q116 60 146 72Q142 102 114 104Q88 104 86 72Z', '#B8A7E0', 4.2) +
  P('M23 76Q44 69 65 76Q62 95 46 95Q28 94 23 76Z', '#BFE8E4', 2.4) + P('M95 76Q116 69 137 76Q132 94 114 95Q98 95 95 76Z', '#BFE8E4', 2.4) +
  glossArc(30, 78, 18, 8) + glossArc(102, 78, 18, 8) + star(20, 66, 8, '#FFE08A', 2.2) + star(140, 66, 8, '#FFE08A', 2.2)));

add('accessories', 'acc-cool-shades', 'Kacamata Hitam Keren', 'Cool Shades', rot(-4,
  P('M8 60Q44 52 80 62Q116 52 152 60L149 72Q142 74 141 84Q136 110 110 108Q88 106 85 76Q80 72 75 76Q72 106 50 108Q24 110 19 84Q18 74 11 72Z', '#3E3A58', 4) +
  flat('M22 90Q44 104 72 82Q68 102 50 104Q30 104 22 90ZM88 82Q112 102 138 90Q130 104 110 104Q94 102 88 82Z', '#7E77A8') +
  line('M28 72L44 66M30 82L52 70M98 72L114 66M100 82L122 70', '#FFFFFF', 4, ' opacity="0.7"') + sparkleDot(140, 48, 10)));

add('accessories', 'acc-satin-ribbon', 'Pita Satin Besar', 'Big Satin Bow', ribbon(80, 68, 2.1, '#F5A3B4', '#D97F95'));

add('accessories', 'acc-pearl-necklace', 'Kalung Mutiara', 'Pearl Necklace',
  line('M18 44Q26 112 80 116Q134 112 142 44', '#C9B8BE', 3) +
  [[18, 44], [22, 60], [29, 76], [39, 90], [51, 101], [65, 109], [95, 109], [109, 101], [121, 90], [131, 76], [138, 60], [142, 44]]
    .map(([x, y]) => C(x, y, 8.4, '#FFF4EC', 2.6) + C(x - 2.6, y - 2.8, 2.2, '#FFFFFF', 0)).join('') +
  heart(80, 124, 13, '#F7B8C4') + glossArc(70, 116, 7, 6, 3));

add('accessories', 'acc-star-earrings', 'Anting Bintang', 'Star Earrings',
  [[44, 0, -8], [116, 10, 10]].map(([x, y, a]) => rot(a,
    C(x, 30 + y, 8, '#FFE08A') + line(`M${x} ${38 + y}V${62 + y}`, '#D9A94E', 3.4) + C(x, 52 + y, 4, '#FFF4EC', 2.2) +
    star(x, 90 + y, 29, '#FFD97A', 3.2, 0.56) + glossArc(x - 11, 79 + y, 10, 9, 3.5), x, 30 + y)).join('') +
  sparkleDot(80, 60, 9, '#FFFFFF'));

add('accessories', 'acc-cheek-plaster', 'Plester Pipi', 'Cheek Plaster', rot(-22,
  P('M30 56H130C162 56 162 104 130 104H30C-2 104 -2 56 30 56Z', '#F6CBA8') + flat('M136 98Q130 102 122 102H30Q16 100 12 94Q60 100 136 98Z', '#DDA883') +
  P('M54 59H106V101H54Z', '#FBE0C6', 2) + heart(80, 80, 13, '#F48FA6', 2.4) +
  [[24, 72], [38, 72], [24, 88], [38, 88], [122, 72], [136, 72], [122, 88], [136, 88]].map(([x, y]) => C(x, y, 2.4, '#C98F72', 0)).join('') +
  glossArc(22, 62, 26, 6, 3)));

add('accessories', 'acc-face-mask', 'Masker Aesthetic', 'Aesthetic Mask',
  line('M34 64Q8 52 9 78Q12 102 40 103M126 64Q152 52 151 78Q148 102 120 103', '#C4B4D8', 3.6) +
  P('M34 60Q58 58 80 46Q102 58 126 60L121 100Q104 124 80 126Q56 124 39 100Z', '#D9CCEB') +
  flat('M124 63L119 99Q104 120 82 123Q112 104 124 63Z', '#BCABD6') +
  line('M44 74Q62 74 80 65Q98 74 116 74M43 88Q62 90 80 83Q98 90 117 88M49 103Q66 106 80 101Q94 106 111 103', '#AA98C6', 2.4) +
  glossArc(44, 62, 24, -6) + heart(101, 97, 7, '#F7B8C4', 2.2));

/* ========== sparkle (8) ========== */
add('sparkle', 'fx-sparkle-trio', 'Tiga Kilau', 'Sparkle Trio',
  sparkleDot(62, 86, 50, '#FFE28C', 3.2) + sparkleDot(120, 42, 28, '#F9C2CC', 3) + sparkleDot(118, 124, 20, '#C9BCEB', 2.8) +
  glossArc(48, 66, 9, 14) + glossArc(111, 33, 5, 7, 3));

add('sparkle', 'fx-heart-stack', 'Hati Bertumpuk', 'Stacked Hearts',
  rot(-14, heart(60, 82, 40, '#F5A3B4'), 60, 82) + rot(16, heart(108, 104, 28, '#C9BCEB'), 108, 104) +
  rot(12, heart(118, 40, 19, '#FBCBA8'), 118, 40) + glossArc(30, 62, 15, 14, 5) + glossArc(90, 90, 10, 10) + sparkleDot(28, 130, 10));

add('sparkle', 'fx-mini-rainbow', 'Pelangi Mini', 'Mini Rainbow',
  [[62, '#F4A9A8'], [50, '#FAD49A'], [38, '#BFDDB5'], [26, '#B9C6EC']]
    .map(([r, c]) => line(`M${80 - r} 106A${r} ${r} 0 0 1 ${80 + r} 106`, INK, 15) + line(`M${80 - r} 106A${r} ${r} 0 0 1 ${80 + r} 106`, c, 11)).join('') +
  [22, 138].map((x) => P(`M${x - 16} 122Q${x - 22} 104 ${x - 7} 104Q${x} 90 ${x + 8} 104Q${x + 22} 104 ${x + 16} 122Z`, '#FFF8F2')).join('') +
  sparkleDot(80, 106, 10));

const cloudD = 'M34 120Q10 118 14 96Q18 80 36 82Q34 52 66 50Q88 40 100 66Q122 56 130 82Q150 84 146 104Q142 120 124 120Z';

add('sparkle', 'fx-smile-cloud', 'Awan Tersenyum', 'Smiling Cloud',
  P(cloudD, '#F2F5FF') + flat('M142 104Q140 118 122 118H40Q100 116 142 104Z', '#C9D3F0') + glossArc(42, 60, 20, 12, 5) +
  chibiFace(80, 88, { eyes: 'happy' }) + sparkleDot(132, 46, 10));

add('sparkle', 'fx-shooting-star', 'Bintang Jatuh', 'Shooting Star',
  line('M14 132Q40 114 66 98', '#C9BCEB', 11) + line('M30 146Q52 128 80 114', '#F9C2CC', 9) + line('M14 106Q30 98 52 82', '#BFDDE8', 9) +
  rot(16, star(104, 62, 46, '#FFDF86', 3.2, 0.57), 104, 62) + glossArc(82, 50, 13, 10) + eyePair(104, 64, 12, 'happy') +
  blushPair(104, 74, 19) + mouth(104, 73, 'smile'));

add('sparkle', 'fx-hot-air-balloon', 'Balon Udara', 'Hot Air Balloon', rot(-4,
  line('M54 92L66 122M106 92L94 122M80 104V122') +
  P('M80 10C116 10 134 34 132 58Q128 86 96 104H64Q32 86 28 58C26 34 44 10 80 10Z', '#F7B7A8') +
  flat('M80 11Q46 50 68 102H92Q114 50 80 11Z', '#FFE3B0') + flat('M80 11Q66 55 74 102H86Q94 55 80 11Z', '#B9D8CE') +
  glossArc(40, 30, 16, 18, 5) + P('M62 122H98L93 146Q80 150 67 146Z', '#C99A74') + line('M65 132H95', INK, 2) +
  sparkleDot(142, 100, 9) + sparkleDot(20, 108, 7)));

add('sparkle', 'fx-daisy', 'Bunga Daisy', 'Daisy Flower',
  [0, 45, 90, 135, 180, 225, 270, 315].map((a) => E(80, 40, 17, 30, '#FFF9F2', SW, INK, ` transform="rotate(${a + 8} 80 80)"`)).join('') +
  C(80, 80, 29, '#FFD77A') + flat('M106 86Q96 108 72 106Q100 102 106 86Z', '#EDB455') + glossArc(60, 62, 14, 10) +
  chibiFace(80, 76, { lips: 'smile', dx: 11 }));

add('sparkle', 'fx-lens-glint', 'Kilau Lensa', 'Lens Glint',
  P('M80 10Q85 62 96 66L150 80L96 94Q85 98 80 150Q75 98 64 94L10 80L64 66Q75 62 80 10Z', '#FFF3C4', 2.6, '#D9A94E') +
  rot(45, sparkleDot(80, 80, 40, '#FFFFFF', 0)) + C(80, 80, 17, '#FFFFFF', 2.4, '#D9A94E') +
  C(122, 38, 8, '#C9E6F2', 2.2) + C(38, 124, 5, '#F9C2CC', 2) + C(136, 124, 3.5, '#C9BCEB', 1.8));

/* ========== bubble-stamp (6) ========== */
/* Huruf vektor pada grid 10 x 14 agar identik di semua perangkat. */
const GLYPH = {
  A: 'M0 14L5 0L10 14M2 9H8', B: 'M0 0V14H5C11 14 11 7 5 7H0M5 7C10 7 10 0 5 0H0', C: 'M10 2C-3 -4 -3 18 10 12',
  D: 'M0 0V14H3C13 14 13 0 3 0Z', E: 'M10 0H0V14H10M0 7H8', F: 'M10 0H0V14M0 7H8', L: 'M0 0V14H10',
  O: 'M5 0C-2 0 -2 14 5 14S12 0 5 0Z', R: 'M0 14V0H5C11 0 11 8 5 8H0M5 8L10 14', S: 'M9 2C5 -2 0 0 0 3.5S10 7 10 10.5S4 16 0 12',
  T: 'M0 0H10M5 0V14', U: 'M0 0V9C0 16 10 16 10 9V0', V: 'M0 0L5 14L10 0', Y: 'M0 0L5 7L10 0M5 7V14',
  G: 'M10 2C-3 -4 -3 18 10 12V8H6', H: 'M0 0V14M10 0V14M0 7H10', I: 'M2 0H8M5 0V14M2 14H8', K: 'M0 0V14M10 0L0 8M4 6L10 14',
  M: 'M0 14V0L5 8L10 0V14', N: 'M0 14V0L10 14V0', P: 'M0 14V0H5C12 0 12 8 5 8H0', W: 'M0 0L2 14L5 6L8 14L10 0',
  X: 'M0 0L10 14M10 0L0 14', Z: 'M0 0H10L0 14H10',
  2: 'M0 3C1 -1 10 -1 10 4C10 7 3 10 0 14H10', 0: 'M5 0C-2 0 -2 14 5 14S12 0 5 0Z', 7: 'M0 0H10L3 14',
  '!': 'M5 0V9M5 13.5V14',
};

function word(text, cx, cy, size, color = INK, weight = 3.6) {
  const k = size / 14;
  const adv = (ch) => (ch === ' ' ? 8 : 15);
  const chars = [...text];
  let x = cx - ((chars.reduce((n, ch) => n + adv(ch), 0) - 5) * k) / 2;
  let out = '';
  for (const ch of chars) {
    if (ch !== ' ') {
      out += `<g transform="translate(${x.toFixed(1)} ${cy - size / 2}) scale(${k.toFixed(3)})">${line(GLYPH[ch], color, (weight / k).toFixed(2))}</g>`;
    }
    x += adv(ch) * k;
  }
  return out;
}

add('bubble-stamp', 'bubble-cute', 'Bubble CUTE!', 'CUTE! Bubble', rot(-5,
  P('M80 32C122 32 150 52 150 80S122 126 82 126Q70 126 60 124L30 142L36 114Q10 102 10 80C10 52 38 32 80 32Z', '#FBD3DC') +
  glossArc(26, 50, 26, -8, 5) + word('CUTE!', 80, 80, 27, INK, 5) + heart(132, 34, 12, '#F48FA6') + sparkleDot(26, 36, 12)));

add('bubble-stamp', 'bubble-bff', 'Bubble BFF', 'BFF Bubble', rot(5,
  P(cloudD, '#CFE6DC') + P('M100 118L122 140L118 118Z', '#CFE6DC') + glossArc(42, 60, 20, 12, 5) +
  word('BFF', 80, 92, 30, INK, 5.6) + heart(126, 44, 13, '#F5A3B4') + heart(146, 66, 7, '#F5A3B4', 2.2)));

add('bubble-stamp', 'bubble-best-day', 'Bubble BEST DAY', 'BEST DAY Bubble', rot(-4,
  P('M28 28H132Q150 28 150 46V104Q150 122 132 122H98L84 142L72 122H28Q10 122 10 104V46Q10 28 28 28Z', '#FFE8AE') +
  glossArc(18, 38, 18, 10) + word('BEST', 80, 58, 25, INK, 5) + word('DAY', 80, 95, 25, '#B4586C', 5) +
  star(140, 28, 13, '#F9BE8C') + sparkleDot(24, 128, 10)));

add('bubble-stamp', 'stamp-2027', 'Cap 2027', '2027 Stamp', rot(-8,
  C(80, 80, 66, '#F8E6D4') + C(80, 80, 57, 'none', 2.6, '#9A5A68', ' stroke-dasharray="3 7"') +
  word('2027', 80, 80, 30, '#9A5A68', 5.4) + line('M40 54H120M40 106H120', '#9A5A68', 3) +
  [[60, 39], [80, 34], [100, 39]].map(([x, y]) => star(x, y, 7, '#F2B880', 2)).join('') + heart(80, 124, 8, '#F5A3B4', 2.4)));

add('bubble-stamp', 'stamp-rec', 'Cap REC', 'REC Stamp', rot(-3,
  P('M24 46H136Q150 46 150 60V100Q150 114 136 114H24Q10 114 10 100V60Q10 46 24 46Z', '#3E3A58') +
  C(42, 80, 14, '#F08A8A', 2.4, '#FFF6EA') + C(37, 75, 3.5, '#FFFFFF', 0) + word('REC', 102, 80, 28, '#FFF6EA', 5) +
  line('M18 34V20H34M142 34V20H126M18 126V140H34M142 126V140H126', '#8F87B5', 5)));

add('bubble-stamp', 'label-love', 'Label LOVE', 'LOVE Label', rot(6,
  P('M8 80L34 46H140Q152 46 152 58V102Q152 114 140 114H34Z', '#F7B8C4') +
  P('M42 55H143V105H42L23 80Z', 'none', 2, '#FFF6F4', ' stroke-dasharray="5 6"') + C(27, 80, 5, '#FFF8EF', 2.4) +
  word('LOVE', 95, 80, 24, INK, 5) + line('M27 80Q8 58 24 34', '#C98F72', 3) + heart(132, 38, 13, '#F48FA6')));

/* ========== chibi baru ========== */
add('chibi', 'chibi-astro', 'Astronot Mungil', 'Tiny Astronaut', person({ body: '#F4F1F8', hair: '#5C4A6E', top: C(80, 76, 66, 'none', 7, '#B9C6EC') + W('M30 52Q40 28 66 18', 6) + star(130, 24, 12, '#FFE08A') }));
add('chibi', 'chibi-cowgirl', 'Koboi Stroberi', 'Berry Cowgirl', person({ body: '#F7B8C4', hair: '#B5704F', top: P('M46 46C46 10 70 12 80 24C90 12 114 10 114 46Z', '#F29DAE') + P('M18 40Q40 60 80 50Q120 60 142 40Q132 66 80 62Q28 66 18 40Z', '#F48FA6') + heart(80, 34, 7, '#FFF6EA') }));
add('chibi', 'chibi-fairy', 'Peri Daun', 'Leaf Fairy', person({ back: P('M52 112Q6 74 14 128Q24 148 58 134ZM108 112Q154 74 146 128Q136 148 102 134Z', '#D5F0EA'), body: '#BFDDB5', hair: '#E9B56C', top: [52, 70, 90, 108].map((x, i) => C(x, 40 - (i % 3 ? 6 : 0), 8, i % 2 ? '#F7B8C4' : '#FFF0B5')).join('') + line('M122 118L146 90', '#C99838', 4) + star(147, 86, 11, '#FFE08A') }));
add('chibi', 'chibi-ninja', 'Ninja Mochi', 'Mochi Ninja', chibiBody('#55506E', '#3E3A58') + mochiHead('#55506E', '#3E3A58') + R(36, 62, 88, 34, 17, '#FCE0C8') + eyePair(80, 78, 20) + blushPair(80, 88, 31) + P('M30 52Q80 38 130 52L129 63Q80 50 31 63Z', '#E9767A') + P('M128 55L150 44L144 60L152 72L128 63Z', '#E9767A') + star(80, 49, 8, '#E8ECF5'));
add('chibi', 'chibi-barista', 'Barista Manis', 'Sweet Barista', person({ body: '#8FB8AE', hair: '#6E4A3C', eyes: 'happy', top: beret(80, 42, '#A9765A') + R(108, 112, 30, 30, 7, '#FFF8F0') + line('M138 120q14 6 0 14', INK, 4) + heart(123, 128, 6, '#C98F72') }));
add('chibi', 'chibi-gamer', 'Gamer Santuy', 'Chill Gamer', person({ body: '#C7B2E0', hair: '#4B4470', lips: 'open', top: phones('#F29DAE') + R(52, 120, 56, 26, 13, '#626D9B') + line('M64 127v12M58 133h12', '#FFFFFF', 4) + C(94, 130, 3.5, '#F6A99A', 0) + C(101, 137, 3.5, '#BFE8E4', 0) }));
add('chibi', 'chibi-king', 'Raja Kecil', 'Little King', person({ back: P('M50 108L24 150H136L110 108Z', '#C8607A'), body: '#F6C766', hair: '#8A5A48', top: crown(80, 40) + C(80, 30, 4, '#E9767A', 2) }));
add('chibi', 'chibi-princess', 'Putri Bunga', 'Blossom Princess', person({ back: P('M26 70Q14 132 44 128H116Q146 132 134 70Z', '#E9A56C'), body: '#F9C2CC', hair: '#E9A56C', top: crown(80, 40, 0.65) + [[38, 58], [122, 58]].map(([x, y]) => C(x, y, 9, '#FFF0B5') + C(x, y, 3, '#F48FA6', 0)).join('') }));
add('chibi', 'chibi-painter', 'Pelukis Cilik', 'Little Painter', person({ body: '#FFF3E2', hair: '#5C3D3A', top: beret(76, 44) + E(126, 128, 24, 17, '#E8C7A0') + [['#E9767A', 114, 124], ['#FFD97A', 126, 119], ['#8FC0E0', 138, 125], ['#A9CF9A', 130, 136]].map(([c, x, y]) => C(x, y, 4, c, 1.5)).join('') }));
add('chibi', 'chibi-chef', 'Koki Imut', 'Cute Chef', person({ body: '#FFF8F0', hair: '#B5704F', eyes: 'happy', lips: 'open', top: tallHat(80, 44) + poly('66 112 80 122 94 112 88 132 80 124 72 132', '#E9767A') }));
add('chibi', 'chibi-detective', 'Detektif Mini', 'Mini Detective', person({ body: '#C9A878', hair: '#4B3A36', lips: 'smile', top: P('M34 50Q40 14 80 14Q120 14 126 50Z', '#B98F62') + P('M26 50Q80 38 134 50Q80 66 26 50Z', '#A57C52') + line('M60 20V44M100 20V44', '#8A6541', 3) + C(122, 112, 19, '#D6EEF5', 5, '#8A6541') + line('M134 127L148 144', '#8A6541', 8) }));
add('chibi', 'chibi-sleepy', 'Si Ngantuk', 'Sleepyhead', person({ body: '#BFC6EC', hair: '#6E5568', eyes: 'sleep', lips: 'smile', top: P('M34 52Q62 0 128 30Q142 44 140 66Q120 36 126 56Q80 34 34 52Z', '#8F9AD0') + C(140, 68, 9, '#FFF8F0') + line('M12 28h14l-14 14h14M32 12h9l-9 9h9', '#7D86BC', 3.5) }));

/* ========== animals baru ========== */
const animal = (id, n, en, o) => add('animals', id, n, en, critter(o));
animal('ani-fox', 'Rubah Jingga', 'Ginger Fox', { fur: '#F19A5B', shade: '#D27B40', ear: 'point', inner: '#5C3D3A', back: P('M104 128Q154 128 142 84Q128 98 108 112Z', '#F19A5B') + flat('M142 86Q150 104 138 112Q132 100 142 86Z', '#FFF3E2'), mid: flat('M26 88Q52 78 80 100Q108 78 134 88Q130 114 80 116Q30 114 26 88Z', '#FFF3E2'), top: nose(88, INK) });
animal('ani-capybara', 'Kapibara Kalem', 'Calm Capybara', { fur: '#C7996D', shade: '#A97E55', inner: '#8A6248', eyes: 'sleep', lips: 'smile', mid: R(52, 82, 56, 30, 15, '#B3865D', 0), top: C(68, 86, 3, INK, 0) + C(92, 86, 3, INK, 0) + C(80, 24, 14, '#FFA94D') + P('M80 12q12 -8 16 2q-10 6 -16 -2Z', '#8FBF7A') });
animal('ani-axolotl', 'Axolotl Pink', 'Pink Axolotl', { fur: '#F9C2CC', shade: '#E89AAA', ear: 'none', back: [-1, 1].map((k) => [[-22, 50], [0, 74], [22, 98]].map(([a, y]) => E(80 + k * 60, y, 20, 7, '#F48FA6', SW, INK, ` transform="rotate(${a * k} ${80 + k * 60} ${y})"`)).join('')).join(''), eyes: 'bean', lips: 'open' });
animal('ani-alpaca', 'Alpaka Gembul', 'Fluffy Alpaca', { fur: '#FFF1DC', shade: '#E8D2B4', ear: 'long', inner: '#F6BFA6', eyes: 'happy', top: [58, 72, 88, 102].map((x, i) => C(x, 38 - (i % 3 ? 7 : 0), 13, '#FFF8EC')).join('') + P('M58 112h44l-8 14h-28Z', '#E9767A') });
animal('ani-otter', 'Berang-berang', 'Otter', { fur: '#A47864', shade: '#86604F', inner: '#E8C7A0', mid: E(80, 96, 32, 19, '#F0DCC4', 0), top: nose(87, INK) + E(80, 130, 22, 14, '#BFD8E8') + line('M66 130q14 8 28 0', INK, 2) + E(58, 128, 9, 8, '#A47864') + E(102, 128, 9, 8, '#A47864') });
animal('ani-moon-bunny', 'Kelinci Bulan', 'Moon Bunny', { fur: '#F4F1F8', shade: '#D4CEE4', ear: 'long', inner: '#C9BCEB', back: P('M128 16C166 60 150 138 84 150C36 156 12 128 10 108C40 138 112 134 134 90C144 70 144 42 128 16Z', '#FFE28C'), eyes: 'sleep', top: star(22, 38, 10, '#FFE08A') });
animal('ani-duck-hat', 'Bebek Bertopi', 'Hat Duck', { fur: '#FFE796', shade: '#F2CB6C', ear: 'none', mid: P('M62 90Q80 80 98 90Q92 106 80 106Q68 106 62 90Z', '#F7A866'), lips: 'smile', top: P('M50 38Q52 10 80 10Q108 10 110 38Z', '#8FBFAE') + E(80, 39, 42, 8, '#A9D3CB') + C(80, 11, 6, '#F48FA6') });
animal('ani-red-panda', 'Panda Merah', 'Red Panda', { fur: '#D9744F', shade: '#B4573A', inner: '#FFF3E2', back: E(132, 118, 17, 31, '#D9744F', SW, INK, ' transform="rotate(38 132 118)"') + line('M120 112l24 18M130 100l20 14', '#8A4632', 6), mid: E(52, 66, 11, 7, '#FFF3E2', 0) + E(108, 66, 11, 7, '#FFF3E2', 0) + E(80, 96, 24, 16, '#FFF3E2', 0), body: '#8A5246', top: nose(87, INK) });
animal('ani-hamster', 'Hamster Kwaci', 'Seed Hamster', { fur: '#F6CF9C', shade: '#DDAC74', inner: '#F4AFA9', mid: E(44, 94, 22, 17, '#FFF3E2', 0) + E(116, 94, 22, 17, '#FFF3E2', 0), top: E(80, 126, 10, 16, '#7D6470') + line('M77 114q-3 12 0 24M83 114q3 12 0 24', '#FFF3E2', 2) + E(68, 128, 7, 8, '#F6CF9C') + E(92, 128, 7, 8, '#F6CF9C') });
animal('ani-koala', 'Koala Peluk', 'Hug Koala', { fur: '#B9B7C9', shade: '#9C99B0', ear: 'none', back: C(34, 50, 25, '#B9B7C9') + C(126, 50, 25, '#B9B7C9') + C(34, 50, 13, '#F3D3DA', 0) + C(126, 50, 13, '#F3D3DA', 0), top: E(80, 86, 10, 13, '#55506E') });
animal('ani-frog-queen', 'Katak Mahkota', 'Crowned Frog', { fur: '#B4DCA9', shade: '#8FC08C', ear: 'none', back: C(46, 48, 20, '#B4DCA9') + C(114, 48, 20, '#B4DCA9'), eyes: 'happy', lips: 'open', top: crown(80, 34, 0.8) });
animal('ani-hedgehog', 'Landak Apel', 'Apple Hedgehog', { fur: '#F6DDBE', shade: '#DDBB93', ear: 'none', back: poly('18 100 4 82 22 74 10 50 34 48 30 22 56 30 66 6 84 26 104 8 110 32 136 24 130 50 154 56 138 74 154 92 136 102 140 124 20 124', '#8A6248'), top: C(80, 30, 15, '#E9767A') + P('M80 16q10 -12 16 -2q-8 7 -16 2Z', '#8FBF7A') });

/* ========== deepsea ========== */
const sea = (id, n, en, art) => add('deepsea', id, n, en, art);
sea('sea-jelly', 'Ubur-ubur Pastel', 'Pastel Jellyfish', [52, 72, 92, 110].map((x, i) => line(`M${x} 88q${i % 2 ? -14 : 14} 18 0 32t0 24`, INK, 10) + line(`M${x} 88q${i % 2 ? -14 : 14} 18 0 32t0 24`, '#D9C8F0', 5)).join('') + P('M24 86C20 4 140 4 136 86Q122 100 108 88Q94 102 80 88Q66 102 52 88Q38 100 24 86Z', '#E4D6F7') + W('M40 52Q46 30 68 26', 6) + tiny(80, 60, { dx: 18 }) + sparkleDot(140, 30, 10));
sea('sea-puffer', 'Buntal Senyum', 'Smiling Puffer', [0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => rot(a, poly('72 28 80 10 88 28', '#F2B880'))).join('') + C(80, 80, 56, '#FFE39A') + flat('M30 96Q80 84 130 96Q116 132 80 132Q44 132 30 96Z', '#FFF6DE') + face(80, 72, { lips: 'open', dx: 22 }));
sea('sea-whale-spout', 'Paus Pancur', 'Spouting Whale', P('M16 92Q20 44 76 46Q122 50 124 84Q134 80 134 62Q146 74 154 64Q156 94 128 100Q116 134 70 132Q18 130 16 92Z', '#8FD0E0') + flat('M22 104Q60 92 118 104Q100 130 70 130Q34 128 22 104Z', '#F4FBFD') + tiny(56, 82, { dx: 16, eyes: 'happy' }) + line('M72 40V24M72 26q-18 -18 -24 4M72 26q18 -18 24 4', '#4FA8C8', 5));
sea('sea-seahorse', 'Kuda Laut Pastel', 'Pastel Seahorse', P('M58 30Q88 8 104 38Q120 44 140 40V58Q118 66 104 62Q96 76 106 92Q120 122 90 140Q62 154 56 132Q54 116 72 116Q82 120 74 130Q96 128 82 106Q54 96 60 66Q40 50 58 30Z', '#F9B9C9') + P('M60 70Q34 70 36 92Q52 98 64 92Z', '#C9BCEB') + eyePair(82, 40, 10) + blushPair(82, 52, 18) + line('M72 80h24M74 92h26M82 104h22', '#E88AA0', 3));
sea('sea-clam', 'Mutiara Kerang', 'Pearl Clam', P('M18 82Q14 34 46 30Q60 8 80 22Q100 8 114 30Q146 34 142 82Z', '#F7C2D9') + line('M80 30V76M48 38L62 76M112 38L98 76', '#E39AB8', 3) + P('M14 96Q80 66 146 96Q134 140 80 140Q26 140 14 96Z', '#F9D3E4') + C(80, 88, 26, '#FFF8F2') + tiny(80, 84) + sparkleDot(134, 24, 11));
sea('sea-snail', 'Siput Manis', 'Sweet Snail', P('M14 128Q12 112 30 108L36 74Q54 60 62 82L66 112H140Q152 134 128 136H34Q16 138 14 128Z', '#FBE0C6') + line('M40 72L32 46M56 70L64 46', INK, 5) + C(31, 42, 7, '#FBE0C6') + C(65, 42, 7, '#FBE0C6') + C(100, 78, 42, '#C9A7E8') + line('M100 78q14 0 10 12q-10 14 -24 0q-12 -20 10 -30q30 -8 34 22', '#F7B8C4', 7) + ribbon(104, 36, 0.8, '#F48FA6', '#D67A90') + tiny(45, 92, { dx: 8 }));
sea('sea-turtle', 'Penyu Ransel', 'Backpack Turtle', E(34, 122, 20, 10, '#9FD3A8') + E(126, 122, 20, 10, '#9FD3A8') + E(100, 92, 46, 42, '#7FB58E') + poly('100 68 120 82 112 106 88 106 80 82', '#A9CF9A', 2.6) + C(52, 78, 36, '#B9E2B4') + tiny(52, 74, { dx: 13, eyes: 'happy', lips: 'open' }) + R(120, 44, 26, 30, 8, '#F2A65A') + line('M124 56h18', INK, 2.5));
sea('sea-crab', 'Kepiting Bunga', 'Flower Crab', [-1, 1].map((k) => line(`M${80 + k * 36} 108l${k * 26} 14M${80 + k * 30} 120l${k * 20} 18`, '#C96A5C', 8) + line(`M${80 + k * 40} 92L${80 + k * 54} 62`, '#C96A5C', 9) + C(80 + k * 56, 48, 19, '#F59A86') + poly(`${80 + k * 56} 48 ${80 + k * 48} 22 ${80 + k * 66} 22`, '#FFFFFF', 0)).join('') + E(80, 104, 48, 34, '#F59A86') + tiny(80, 98, { dx: 16 }) + [0, 72, 144, 216, 288].map((a) => E(80, 60, 7, 11, '#FFF0F4', 2, INK, ` transform="rotate(${a} 80 70)"`)).join('') + C(80, 70, 6, '#FFD97A', 2));
sea('sea-narwhal', 'Narwhal Pelangi', 'Rainbow Narwhal', poly('58 44 66 4 78 44', '#FFE28C') + line('M62 34l12 -4M64 22l8 -3', '#F2A65A', 3) + P('M14 96Q14 40 74 40Q120 44 124 86Q138 80 136 62Q148 72 156 66Q156 96 130 104Q118 136 68 134Q16 132 14 96Z', '#C9BCEB') + flat('M22 108Q60 94 116 110Q96 134 68 132Q34 130 22 108Z', '#FFF6FA') + tiny(60, 82, { dx: 18 }));
sea('sea-angler', 'Ikan Lentera', 'Lantern Fish', line('M66 44Q62 8 106 18', INK, 5) + C(112, 24, 13, '#FFF0A8') + sparkleDot(134, 12, 9) + P('M118 90L150 62Q144 92 152 120Z', '#5FA8A0') + C(72, 90, 52, '#6FBDB4') + eyePair(66, 74, 20) + blushPair(66, 88, 30) + P('M36 100Q68 112 102 100Q96 130 68 130Q42 128 36 100Z', '#3E5A70') + poly('46 104 52 116 58 107', '#FFFFFF', 0) + poly('80 108 86 118 92 104', '#FFFFFF', 0));
sea('sea-shrimp-dj', 'Udang DJ', 'DJ Shrimp', P('M40 58Q70 30 110 48Q144 70 128 108Q116 134 84 138L62 152L64 134L40 140L62 118Q96 116 100 94Q100 78 78 82Q44 92 32 78Q28 66 40 58Z', '#F9A894') + line('M104 52q-10 12 -6 30M122 72q-14 8 -18 22M122 104q-14 -2 -26 8', '#D97A68', 3) + line('M46 56Q30 14 8 24M56 50Q54 20 36 12', '#D97A68', 3) + eyePair(58, 64, 10) + mouth(58, 74, 'smile') + line('M34 62Q52 26 82 52', '#626D9B', 7) + E(82, 60, 9, 13, '#626D9B') + E(34, 68, 8, 11, '#626D9B'));
sea('sea-manta', 'Pari Terbang', 'Gliding Ray', line('M80 112Q96 132 82 152', '#5E6FA8', 6) + P('M80 34Q106 34 118 60Q140 62 156 46Q148 96 112 100Q96 118 80 118Q64 118 48 100Q12 96 4 46Q20 62 42 60Q54 34 80 34Z', '#8298CE') + E(80, 86, 30, 24, '#E8EEFB', 0) + tiny(80, 68, { dx: 17 }) + bubbles([[132, 120, 8], [28, 124, 6]]));
sea('sea-coral', 'Rumah Karang', 'Coral Cottage', P('M30 142V78Q30 60 44 60V36Q56 22 66 36V56Q80 24 96 56V28Q110 16 120 30V64Q134 66 132 84V142Z', '#F59AA8') + R(62, 100, 36, 42, 18, '#8A5A70') + C(50, 88, 11, '#BFE8E4') + C(112, 88, 11, '#BFE8E4') + C(90, 122, 3, '#FFD97A', 0) + bubbles([[140, 44, 8], [18, 56, 6]]));
sea('sea-bubble-trio', 'Trio Gelembung', 'Bubble Trio', bubbles([[62, 96, 46], [118, 50, 30], [122, 122, 18]]) + tiny(62, 90, { dx: 15, eyes: 'happy' }) + tiny(118, 48, { dx: 9 }));
sea('sea-anchor', 'Jangkar Emas', 'Golden Anchor', C(80, 26, 14, 'none', 16, INK) + C(80, 26, 14, 'none', 9, '#FFD676') + P('M72 38H88V60H108V74H88V122Q116 116 120 96L108 98L128 72L148 94L136 94Q130 140 80 146Q30 140 24 94L12 94L32 72L52 98L40 96Q44 116 72 122V74H52V60H72Z', '#FFD676') + heart(80, 98, 7, '#F48FA6', 2.4) + sparkleDot(128, 30, 11));
sea('sea-diver-pup', 'Anjing Penyelam', 'Diver Pup', critter({ fur: '#E8C7A0', shade: '#C99E77', ear: 'floppy', body: '#F2A65A', eyes: 'happy', top: nose(86, INK) + C(80, 74, 62, 'none', 8, '#8FD0E0') + W('M30 50Q40 26 64 18', 6) + bubbles([[142, 22, 9]]) }));

/* ========== dollhouse ========== */
const doll = (id, n, en, art) => add('dollhouse', id, n, en, art);
doll('doll-chrome-shades', 'Kacamata Chrome Hati', 'Chrome Heart Shades', line('M14 74L9 58M146 74L151 58M68 76Q80 66 92 76', '#F06C9B', 7) + heart(42, 84, 28, '#E9E4F5', 5) + heart(118, 84, 28, '#E9E4F5', 5) + heart(42, 84, 20, '#F06C9B', 0) + heart(118, 84, 20, '#F06C9B', 0) + W('M28 78l20 -14M104 78l20 -14', 6) + sparkleDot(80, 40, 13));
doll('doll-roadster', 'Mobil Atap Terbuka', 'Mini Roadster', P('M62 70L72 40H88L92 70Z', '#D6EEF5') + P('M8 110Q6 78 34 76L62 70H100L108 60Q140 66 152 90V112Q150 120 140 120H20Q8 120 8 110Z', '#FF8FA8') + line('M16 96H146', '#FFFFFF', 4) + [42, 118].map((x) => C(x, 120, 18, '#3E3A58') + C(x, 120, 8, '#FFF6EA')).join('') + heart(80, 110, 7, '#FFF6EA', 2) + E(148, 94, 5, 8, '#FFF0A8'));
doll('doll-skate', 'Sepatu Roda Pastel', 'Pastel Skate', P('M44 16H92L94 66Q138 74 140 100V110H40Z', '#BFE8E4') + R(40, 108, 104, 12, 5, '#F7B8C4') + [58, 88, 124].map((x) => C(x, 134, 14, '#C9BCEB') + C(x, 134, 5, '#FFF6EA', 2)).join('') + line('M74 34l22 10M96 34l-22 10M74 52l22 10M96 52l-22 10', '#F06C9B', 4) + R(40, 14, 56, 14, 7, '#FFF6EA'));
doll('doll-star-mirror', 'Cermin Bintang', 'Star Mirror', R(70, 98, 20, 52, 10, '#F48FA6') + star(80, 66, 64, '#F9A8C0', 3.4, 0.62) + C(80, 68, 30, '#D9F0F8') + W('M62 66Q66 50 82 46', 6) + sparkleDot(94, 80, 9, '#FFFFFF') + heart(80, 130, 6, '#FFF6EA', 2));
doll('doll-bag', 'Tas Pita Berlian', 'Diamond Bow Bag', line('M52 66C48 10 112 10 108 66', INK, 12) + line('M52 66C48 10 112 10 108 66', '#FFD97A', 7) + P('M30 62H130L144 130Q144 142 130 142H30Q16 142 16 130Z', '#F7A8C0') + line('M46 66L74 138M80 64L108 140M114 66L134 112M114 66L86 138M80 64L52 140M46 66L24 114', '#E98AA8', 2.4) + ribbon(80, 72, 0.9, '#FFF0F4', '#F2C4D2') + gem(80, 72, 11, '#BFE6F2'));
doll('doll-perfume', 'Parfum Kilau', 'Sparkle Perfume', R(64, 24, 32, 26, 6, '#FFD97A') + C(80, 18, 12, '#F48FA6') + R(72, 48, 16, 16, 3, '#E9E4F5') + heart(80, 106, 44, '#FBC6E0') + flat('M44 104Q80 92 116 104Q108 126 80 146Q52 126 44 104Z', '#F48FC0') + W('M50 88Q54 76 68 76', 6) + sparkleDot(132, 40, 12) + sparkleDot(28, 50, 9));
doll('doll-lipstick', 'Lipstik & Kecup', 'Lipstick Kiss', rot(18, R(34, 88, 36, 56, 6, '#3E3A58') + R(38, 68, 28, 22, 3, '#FFD97A') + P('M40 68V32Q62 20 64 44V68Z', '#E95C84') + W('M46 38V62', 4), 52, 90) + P('M88 110Q104 88 118 100Q132 88 148 110Q134 134 118 134Q102 134 88 110Z', '#E95C84') + line('M92 110Q106 116 118 108Q130 116 144 110', '#FFF0F4', 3));
doll('doll-comb', 'Sisir Retro', 'Retro Comb', rot(-18, Array.from({ length: 11 }, (_, i) => R(22 + i * 11, 74, 7, 44, 3.5, '#F7B8C4', 2.4)).join('') + R(14, 48, 132, 34, 15, '#F48FA6') + W('M26 58H100', 5) + star(128, 65, 10, '#FFF0A8', 2)));
doll('doll-pop-mic', 'Mik Bintang Pop', 'Pop Star Mic', line('M76 92L46 146', INK, 22) + line('M76 92L46 146', '#F48FA6', 16) + C(96, 58, 36, '#D9D4E8') + line('M68 44h56M64 60h64M70 76h52M82 26v64M98 22v72M114 30v56', '#9A94B8', 2.4) + star(76, 94, 15, '#FFE08A') + line('M20 40v26M20 40l18 -5v26', '#F06C9B', 4) + C(15, 67, 6, '#F06C9B', 0) + C(33, 62, 6, '#F06C9B', 0));
doll('doll-ring', 'Cincin Permata', 'Big Gem Ring', C(80, 106, 36, 'none', 18, INK) + C(80, 106, 36, 'none', 11, '#FFD676') + poly('48 42 64 20 96 20 112 42 80 82', '#F9B3D1') + line('M48 42H112M64 20L72 42L80 82L88 42L96 20', '#C8608A', 2.4) + W('M62 38l8 -12', 5) + sparkleDot(126, 26, 12) + sparkleDot(32, 56, 9));
doll('doll-disco', 'Bola Disko Pink', 'Pink Disco Ball', line('M80 4V26', INK, 5) + C(80, 86, 56, '#F7A8D0') + line('M26 68H134M25 92H135M36 116H124M80 30V142M80 30Q36 86 80 142M80 30Q124 86 80 142', '#FFF0FA', 2.6) + R(70, 22, 20, 12, 3, '#C9BCEB') + flat('M54 70h18v18h-18ZM94 94h16v18h-16Z', '#FFFFFF') + sparkleDot(138, 34, 13) + sparkleDot(20, 130, 10));
doll('doll-umbrella', 'Payung Pantai', 'Beach Umbrella', line('M80 60L96 146', '#C99A74', 8) + P('M10 82C16 2 144 2 150 82Q132 68 115 82Q98 68 80 82Q62 68 45 82Q28 68 10 82Z', '#F48FA6') + flat('M80 20Q44 34 45 80Q62 68 80 80ZM80 20Q116 34 115 80Q132 68 149 80Q144 36 80 20Z', '#FFF3F6') + C(80, 18, 6, '#FFD97A') + E(96, 146, 38, 8, '#F6E0B0'));
doll('doll-flamingo', 'Pelampung Flamingo', 'Flamingo Float', C(76, 108, 36, 'none', 34, INK) + C(76, 108, 36, 'none', 27, '#FF9DB5') + line('M104 90Q130 66 112 44', INK, 24) + line('M104 90Q130 66 112 44', '#FF9DB5', 18) + C(108, 38, 20, '#FF9DB5') + P('M122 34Q150 36 146 60Q136 50 122 50Z', '#FFF0E0') + flat('M139 45Q148 48 146 60Q140 52 136 51Z', '#3E3A58') + C(108, 34, 4, INK, 0) + W('M46 88Q60 74 82 74', 5));
doll('doll-headband', 'Bando Satin', 'Satin Headband', line('M18 128C12 24 148 24 142 128', INK, 24) + line('M18 128C12 24 148 24 142 128', '#F7A8C0', 18) + ribbon(104, 48, 1.3, '#F48FA6', '#D67A90') + W('M30 86Q36 60 56 50', 5));
doll('doll-diva-crown', 'Mahkota Diva', 'Diva Crown', P('M18 120L10 52L42 78L54 34L80 70L106 34L118 78L150 52L142 120Z', '#F9A8C8') + R(18, 114, 124, 22, 8, '#FFD97A') + [[10, 48], [54, 30], [106, 30], [150, 48]].map(([x, y]) => C(x, y, 8, '#FFF4EC')).join('') + heart(80, 96, 14, '#E95C84') + [44, 80, 116].map((x) => gem(x, 125, 7, '#BFE6F2')).join('') + sparkleDot(80, 30, 12));
doll('doll-heels', 'Sepatu Pita', 'Bow Heels', P('M20 40Q40 34 48 62Q70 104 130 108Q152 112 148 128H92Q70 124 54 98L46 142H32L30 90Q14 66 20 40Z', '#FF8FB0') + W('M26 50Q40 48 44 70', 4) + ribbon(116, 100, 0.85, '#FFF0F4', '#F2C4D2') + sparkleDot(116, 40, 14));

/* ========== frost ========== */
const ice = (id, n, en, art) => add('frost', id, n, en, art);
const pine = (x, y, s) => at(x, y, s, poly('0 -56 24 -22 12 -22 34 10 18 10 42 42 -42 42 -18 10 -34 10 -12 -22 -24 -22', '#6FA58E') + flat('M0 -56L14 -36Q6 -42 0 -36Q-6 -42 -14 -36ZM-24 -22Q-8 -14 0 -22Q10 -14 24 -22L12 -22H-12Z', '#FFFFFF'));
ice('ice-flake', 'Kepingan Salju', 'Snowflake', [0, 60, 120, 180, 240, 300].map((a) => rot(a, line('M80 80V14M80 34L64 20M80 34L96 20M80 56L68 46M80 56L92 46', INK, 11))).join('') + [0, 60, 120, 180, 240, 300].map((a) => rot(a, line('M80 80V14M80 34L64 20M80 34L96 20M80 56L68 46M80 56L92 46', '#A9D4F2', 6))).join('') + poly('80 58 99 69 99 91 80 102 61 91 61 69', '#DFF3FA') + tiny(80, 74, { dx: 8 }));
ice('ice-snowman', 'Boneka Salju Kupluk', 'Beanie Snowman', C(80, 116, 36, '#F7FAFF') + C(80, 66, 32, '#F7FAFF') + P('M50 52Q54 12 82 12Q108 12 110 52Z', '#8FC0E0') + R(46, 44, 68, 14, 7, '#E8F2FF') + C(82, 12, 9, '#FFFFFF') + eyePair(80, 68, 12) + blushPair(80, 78, 20) + poly('80 74 106 80 80 84', '#F7A05A', 2.6) + P('M50 90Q80 104 110 90L112 102Q80 118 48 102Z', '#A98BD0') + R(92, 102, 16, 30, 6, '#A98BD0') + C(76, 122, 4, '#626D9B', 0) + C(76, 136, 4, '#626D9B', 0) + snowflake(22, 40, 9) + snowflake(140, 70, 7));
ice('ice-reindeer', 'Rusa Salju', 'Snow Reindeer', line('M54 44L40 12M46 26L26 24M106 44L120 12M114 26L134 24', '#A98268', 8) + critter({ fur: '#D9AC85', shade: '#B98A66', ear: 'floppy', eyes: 'happy', top: E(80, 92, 11, 8, '#E9767A') + P('M50 110Q80 126 110 110L112 122Q80 140 48 122Z', '#8FC0E0') }) + snowflake(20, 128, 8));
ice('ice-castle', 'Istana Kristal', 'Crystal Castle', [[34, 64, 14], [126, 64, 14], [80, 40, 19]].map(([x, y, w]) => R(x - w, y, w * 2, 140 - y, 3, '#CFE6FA') + poly(`${x - w - 5} ${y} ${x} ${y - 34} ${x + w + 5} ${y}`, '#8F9AD8') + C(x, y + 20, 5, '#FFF0A8', 2)).join('') + R(46, 92, 68, 50, 3, '#E4F2FF') + R(66, 106, 28, 36, 14, '#7D93CC') + sparkleDot(132, 18, 10) + sparkleDot(30, 24, 8));
ice('ice-aurora', 'Aurora Pastel', 'Pastel Aurora', [['#A9E4CF', 112], ['#B9C6EC', 90], ['#E4C6F2', 68]].map(([c, y]) => line(`M14 ${y}C44 ${y - 70} 68 ${y + 14} 98 ${y - 30}S140 ${y - 40} 146 ${y - 14}`, INK, 21) + line(`M14 ${y}C44 ${y - 70} 68 ${y + 14} 98 ${y - 30}S140 ${y - 40} 146 ${y - 14}`, c, 16)).join('') + pine(44, 126, 0.5) + pine(116, 130, 0.42) + star(132, 124, 9, '#FFF0A8', 2));
ice('ice-wand', 'Tongkat Bintang Es', 'Ice Star Wand', line('M30 144L90 80', INK, 14) + line('M30 144L90 80', '#C9BCEB', 8) + star(102, 58, 46, '#CDEBFA', 3.4) + star(102, 60, 20, '#FFFFFF', 2) + ribbon(70, 104, 0.7, '#8FC0E0', '#6E9EC4') + snowflake(34, 46, 10) + sparkleDot(140, 112, 12));
ice('ice-skate', 'Sepatu Seluncur', 'Ice Skate', P('M44 16H92L94 68Q138 76 140 102V114H40Z', '#F4F8FF') + R(40, 12, 56, 18, 9, '#BFD8F4') + line('M56 114V132M120 114V132', INK, 7) + P('M30 132H134Q150 132 152 118V134Q148 144 132 144H30Z', '#D9DEEA') + line('M74 40l22 10M96 40l-22 10M74 58l22 10M96 58l-22 10', '#7D93CC', 4) + snowflake(122, 50, 12));
ice('ice-cocoa', 'Cokelat Panas', 'Hot Cocoa', line('M58 38q-10 -12 0 -24M84 38q-10 -12 0 -24', '#C9BCEB', 5) + line('M122 76q30 0 20 26q-6 16 -28 14', INK, 16) + line('M122 76q30 0 20 26q-6 16 -28 14', '#8FC0E0', 9) + P('M26 60H124L116 136Q114 146 102 146H48Q36 146 34 136Z', '#8FC0E0') + E(75, 60, 49, 12, '#8A5A48') + R(52, 46, 24, 18, 7, '#FFF8F2') + R(80, 50, 22, 16, 7, '#FFE3EC') + tiny(75, 100, { dx: 15, eyes: 'happy' }));
ice('ice-mitten', 'Sarung Tangan Rajut', 'Knit Mitten', P('M46 116V54Q48 16 80 18Q110 20 110 58V72Q134 52 142 70Q144 90 108 112V116Z', '#A9B9EC') + R(40, 114, 76, 30, 8, '#F4F8FF') + line('M54 118v22M68 118v22M82 118v22M96 118v22', '#C4CEE8', 3) + snowflake(78, 70, 20, '#FFFFFF') + heart(78, 100, 6, '#F7B8C4', 2));
ice('ice-lantern', 'Lentera Hangat', 'Warm Lantern', C(80, 26, 14, 'none', 5) + poly('46 52 80 34 114 52', '#7D93CC') + R(50, 52, 60, 78, 8, '#FFE9A8') + line('M64 52V130M96 52V130', '#7D93CC', 5) + P('M80 72Q98 96 80 112Q62 96 80 72Z', '#F7A05A') + R(42, 128, 76, 16, 6, '#7D93CC') + sparkleDot(132, 74, 11) + sparkleDot(26, 100, 9));
ice('ice-pine', 'Pinus Bersalju', 'Snowy Pine', R(70, 124, 20, 22, 3, '#A98268') + pine(80, 82, 1.2) + star(80, 16, 13, '#FFE08A') + E(80, 146, 48, 9, '#F4F8FF'));
ice('ice-cape', 'Jubah Kristal', 'Crystal Cape', P('M56 24Q80 40 104 24L146 136Q128 126 114 140Q98 126 80 142Q62 126 46 140Q32 126 14 136Z', '#B9D8F4') + flat('M60 34Q80 46 100 34L112 128Q96 118 80 132Q64 118 48 128Z', '#E4F2FF') + R(52, 18, 56, 16, 8, '#FFFFFF') + gem(80, 36, 13, '#9FC6EA') + snowflake(80, 84, 16) + sparkleDot(132, 40, 11));
ice('ice-fox', 'Rubah Salju', 'Snow Fox', critter({ fur: '#F4F8FF', shade: '#CBD8EE', ear: 'point', inner: '#BFD8F4', eyes: 'sleep', back: P('M100 130Q156 138 146 82Q134 100 106 110Z', '#F4F8FF') + flat('M146 84Q154 102 142 114Q136 102 146 84Z', '#BFD8F4'), top: nose(86, '#626D9B') + snowflake(80, 50, 8) }));
ice('ice-globe', 'Bola Salju', 'Snow Globe', C(80, 70, 60, '#DCEFFA') + pine(56, 82, 0.55) + C(104, 106, 17, '#FFFFFF') + C(104, 82, 12, '#FFFFFF') + eyePair(104, 82, 5) + [[44, 46], [70, 30], [104, 40], [124, 68], [84, 58]].map(([x, y]) => C(x, y, 3.5, '#FFFFFF', 0)).join('') + W('M32 58Q40 30 66 20', 6) + P('M36 122H124L136 148H24Z', '#A98BD0') + heart(80, 135, 7, '#FFF6EA', 2));
ice('ice-crystal', 'Kristal Beku', 'Ice Gems', poly('52 146 30 70 52 40 74 70 66 146', '#B9C6EC') + poly('94 146 88 56 112 30 136 58 116 146', '#C9E6F8') + poly('62 146 56 44 80 10 104 44 98 146', '#DFF3FA') + W('M70 50v60', 5) + tiny(80, 100, { dx: 9 }) + E(80, 146, 62, 9, '#F4F8FF'));

/* ========== heroes (skuad orisinal) ========== */
const hero = (id, n, en, art) => add('heroes', id, n, en, art);
const cape = (c) => P('M52 106L18 148Q50 138 66 150L80 130L94 150Q110 138 142 148L108 106Z', c);
const mask = (c) => P('M30 68Q52 56 80 72Q108 56 130 68Q132 92 108 94Q92 92 80 84Q68 92 52 94Q28 92 30 68Z', c);
const bolt = (x, y, s, c = '#FFD94A') => poly([[6, -40], [-22, 6], [-2, 6], [-10, 40], [24, -10], [4, -10], [16, -40]].map(([dx, dy]) => `${x + dx * s} ${y + dy * s}`).join(' '), c);
const pow = (text, fill, ink) => poly(Array.from({ length: 24 }, (_, i) => { const a = (Math.PI * i) / 12; const r = i % 2 ? 0.76 : 1; return `${(80 + 74 * r * Math.cos(a)).toFixed(1)} ${(80 + 60 * r * Math.sin(a)).toFixed(1)}`; }).join(' '), fill) + word(text, 80, 80, text.length > 4 ? 25 : 30, ink, 7);
const heroKid = (o) => critter({ ...o, back: cape(o.cape), mid: mask(o.mask), top: (o.top || '') + bolt(80, 128, 0.35) });
hero('hero-kid', 'Kapten Kilat', 'Captain Spark', heroKid({ fur: '#FCE0C8', shade: '#F0BEA2', ear: 'none', body: '#5E9CE0', cape: '#FFB03A', mask: '#6C5CB8', top: P('M32 60Q36 24 78 34Q88 8 112 22Q96 28 104 38Q126 40 128 60Q80 40 32 60Z', '#4B3A36') }));
hero('hero-cat', 'Kucing Super', 'Super Cat', heroKid({ fur: '#B9B7C9', shade: '#9C99B0', ear: 'point', body: '#A98BD0', cape: '#5FC8B0', mask: '#FFD94A' }));
hero('hero-bunny', 'Kelinci Komet', 'Comet Bunny', heroKid({ fur: '#FFF6F0', shade: '#F1DAD5', ear: 'long', body: '#F2709C', cape: '#6C5CB8', mask: '#5FC8B0' }));
hero('hero-pup', 'Anjing Penyelamat', 'Rescue Pup', heroKid({ fur: '#E8C7A0', shade: '#C99E77', ear: 'floppy', body: '#5FC8B0', cape: '#F2709C', mask: '#5E9CE0' }));
hero('hero-bot', 'Robot Sahabat', 'Buddy Bot', line('M80 36V16', INK, 6) + C(80, 14, 9, '#FF8F6B') + R(46, 108, 68, 38, 12, '#8FD0C0') + R(28, 36, 104, 76, 26, '#D9E4F2') + R(42, 54, 76, 42, 18, '#3E3A58') + line('M56 76q8 -10 16 0M88 76q8 -10 16 0M72 86q8 6 16 0', '#8FF0E0', 4.5) + E(24, 74, 9, 16, '#8FD0C0') + E(136, 74, 9, 16, '#8FD0C0') + heart(80, 128, 9, '#FF8F9F'));
hero('hero-emblem', 'Lencana Kilat', 'Spark Badge', P('M80 12L142 34Q142 112 80 150Q18 112 18 34Z', '#6C5CB8') + P('M80 26L128 44Q126 104 80 134Q34 104 32 44Z', '#5FC8B0') + bolt(80, 80, 1.15) + sparkleDot(136, 16, 11));
hero('hero-boots', 'Sepatu Komet', 'Comet Boots', [34, 92].map((x) => P(`M${x + 4} 108Q${x - 2} 134 ${x + 12} 150Q${x + 14} 132 ${x + 20} 142Q${x + 40} 128 ${x + 30} 108Z`, '#FFB03A') + P(`M${x} 20H${x + 34}V74Q${x + 54} 82 ${x + 52} 108H${x}Z`, '#5E9CE0') + R(x - 2, 20, 38, 16, 6, '#FFD94A') + star(x + 17, 62, 10, '#FFF6EA', 2)).join(''));
hero('hero-gadget', 'Jam Sinyal', 'Signal Watch', R(58, 8, 44, 144, 16, '#6C5CB8') + C(80, 80, 46, '#FFD94A') + C(80, 80, 34, '#DDF6F0') + paw(80, 84, 0.9, '#F2709C') + line('M128 50q14 10 14 30M32 50q-14 10 -14 30', '#5E9CE0', 5));
hero('hero-portal', 'Portal Ungu', 'Violet Portal', E(80, 80, 62, 68, '#6C5CB8') + E(80, 80, 44, 50, '#A98BF0', 0) + line('M80 80q16 -4 12 14q-14 22 -34 -2q-12 -34 24 -44q46 -2 40 48q-10 42 -52 34', '#E8DCFF', 6) + sparkleDot(132, 24, 14) + sparkleDot(22, 132, 12) + sparkleDot(142, 118, 8) + star(28, 30, 10, '#FFD94A'));
hero('hero-twin-bolt', 'Kilat Kembar', 'Twin Bolts', bolt(56, 78, 1.7) + bolt(112, 90, 1.35, '#8FE0F0') + sparkleDot(130, 30, 12) + sparkleDot(24, 132, 9));
hero('hero-flying-star', 'Bintang Pemberani', 'Brave Star', cape('#F2709C') + star(80, 78, 68, '#FFD94A', 3.4, 0.56) + mask('#5E9CE0') + face(80, 76, { lips: 'open' }));
hero('hero-medal', 'Medali Juara', 'Hero Medal', poly('38 8 66 8 92 70 68 78', '#F2709C') + poly('122 8 94 8 68 70 92 78', '#5E9CE0') + C(80, 104, 42, '#FFD94A') + C(80, 104, 30, '#FFE99A') + paw(80, 108, 0.8, '#E9963A'));
hero('hero-pow', 'POW!', 'POW!', pow('POW!', '#FFD94A', '#D9486A'));
hero('hero-bam', 'BAM!', 'BAM!', pow('BAM!', '#5FC8E0', '#3E3A78'));
hero('hero-zap', 'ZAP!', 'ZAP!', pow('ZAP!', '#A98BF0', '#FFF6A8'));
hero('hero-boom', 'BOOM!', 'BOOM!', pow('BOOM!', '#FF8F6B', '#FFFFFF'));

/* ========== bears ========== */
const bearS = (id, n, en, o) => add('bears', id, n, en, critter({ fur: '#C98F68', shade: '#A9714E', inner: '#F3D3C0', ...o, mid: E(80, 93, 22, 15, '#FBE8D8', 0) + (o.mid || ''), top: nose(86, INK) + (o.top || '') }));
const jar = (x, y, s) => at(x, y, s, R(-26, -20, 52, 48, 14, '#FFC552') + R(-22, -32, 44, 14, 5, '#C98F5E') + R(-17, -6, 34, 20, 5, '#FFF3D8') + heart(0, 4, 6, '#F2A03A', 2));
const paws = (f) => E(52, 126, 12, 10, f) + E(108, 126, 12, 10, f);
bearS('bear-honey', 'Beruang Madu', 'Honey Bear', { eyes: 'happy', top: jar(80, 130, 1) + paws('#C98F68') });
bearS('bear-berry', 'Beruang Stroberi', 'Strawberry Bear', { fur: '#F7A8BC', shade: '#DC849C', top: C(80, 30, 17, '#E95C74') + poly('66 18 80 24 94 18 86 30 74 30', '#8FBF7A') + [[72, 34], [88, 36], [80, 41]].map(([x, y]) => C(x, y, 1.8, '#FFF0A8', 0)).join('') });
bearS('bear-boba-panda', 'Panda Boba', 'Boba Panda', { fur: '#FFF8F0', shade: '#E8DCD5', limb: '#6C5662', body: '#FFF8F0', eyes: 'sleep', inner: '#8B7280', mid: E(58, 76, 13, 15, '#BFA8B8', 0) + E(102, 76, 13, 15, '#BFA8B8', 0), top: P('M58 108H102L96 148H64Z', '#F6E0C4') + line('M80 108L90 92', '#8FBFAE', 7) + [68, 80, 92].map((x) => C(x, 140, 4.5, '#5C3D3A', 0)).join('') + E(56, 126, 9, 8, '#6C5662') + E(104, 126, 9, 8, '#6C5662') });
bearS('bear-beanie', 'Beruang Kupluk', 'Beanie Bear', { fur: '#F8F4EE', shade: '#DCD3C8', body: '#8FC0E0', top: P('M40 50Q44 14 80 14Q116 14 120 50Z', '#E9767A') + R(36, 44, 88, 14, 7, '#FFF3EA') + C(80, 13, 11, '#FFF3EA') });
bearS('bear-chef', 'Beruang Donat', 'Donut Bear', { body: '#FFF8F0', eyes: 'happy', top: tallHat(80, 44) + C(80, 128, 14, 'none', 17, INK) + C(80, 128, 14, 'none', 12, '#F7A8BC') + line('M68 120l5 3M88 118l-3 5M92 134l-5 -2M70 136l4 -3', '#FFF0A8', 3) });
bearS('bear-pajama', 'Beruang Piyama', 'Pajama Bear', { body: '#8F9AD0', limb: '#8F9AD0', eyes: 'sleep', top: star(64, 130, 6, '#FFF0A8', 1.5) + star(96, 124, 5, '#FFF0A8', 1.5) + P('M134 8Q106 22 122 46Q134 60 152 50Q126 44 134 8Z', '#FFE28C') });
bearS('bear-detective', 'Beruang Detektif', 'Detective Bear', { body: '#C9A878', top: beret(80, 42, '#A57C52') + C(120, 106, 19, '#D6EEF5', 5, '#626D9B') + line('M132 121L148 142', '#626D9B', 8) });
bearS('bear-matcha', 'Beruang Matcha', 'Matcha Bear', { fur: '#BFD8A0', shade: '#9CBA7C', inner: '#EAF4D6', eyes: 'happy', top: P('M80 34q-4 -26 24 -26q0 22 -24 26Z', '#7FA876') + R(62, 114, 36, 30, 8, '#FFF8F0') + E(80, 116, 16, 5, '#A9CF8A', 2) + paws('#BFD8A0') });
bearS('bear-picnic', 'Beruang Piknik', 'Picnic Bear', { body: '#F7B8A8', top: line('M58 124C58 96 102 96 102 124', '#A9765A', 6) + P('M50 122H110L102 148H58Z', '#D9A46F') + line('M56 134H104M68 124v22M80 124v22M92 124v22', '#A9765A', 2.4) + heart(122, 40, 9, '#F48FA6') });
bearS('bear-hoodie', 'Beruang Hoodie', 'Hoodie Bear', { body: '#A98BD0', limb: '#A98BD0', back: C(80, 74, 66, '#A98BD0') + C(34, 26, 17, '#A98BD0') + C(126, 26, 17, '#A98BD0'), ear: 'none', top: line('M68 116v22M92 116v22', '#FFF6EA', 4) + heart(80, 134, 6, '#FFF6EA', 2) });
add('bears', 'bear-paw', 'Jejak Beruang', 'Bear Paw', paw(80, 82, 2.5, '#C98F68') + sparkleDot(136, 30, 11));
add('bears', 'bear-jar', 'Madu Menetes', 'Dripping Honey', jar(80, 92, 2) + P('M40 56H120Q124 74 112 74Q106 96 98 74Q88 70 82 88Q72 100 68 76Q58 66 52 80Q36 78 40 56Z', '#FFAE2A') + W('M48 62h30', 5));
add('bears', 'bear-bee', 'Lebah Gembul', 'Chubby Bee', E(60, 42, 20, 27, '#E4F4FB', SW, INK, ' transform="rotate(-28 60 42)"') + E(100, 42, 20, 27, '#E4F4FB', SW, INK, ' transform="rotate(28 100 42)"') + E(80, 94, 58, 46, '#FFD95A') + flat('M98 51Q118 58 130 72V116Q118 132 100 138Q114 94 98 51Z', '#5C4A52') + poly('136 90 154 96 136 104', '#5C4A52') + tiny(62, 88, { dx: 17, eyes: 'happy' }));
add('bears', 'bear-pillow', 'Bantal Awan', 'Cloud Pillow', C(40, 52, 18, '#F6E8DC') + C(120, 52, 18, '#F6E8DC') + cloud('#FFF8F0') + tiny(80, 82, { dx: 19, eyes: 'sleep' }) + nose(86, '#A9714E') + line('M128 24h14l-14 14h14', '#7D86BC', 3.5));
add('bears', 'bear-duo', 'Dua Sobat Beruang', 'Bear Besties', [[52, '#C98F68'], [108, '#F8F4EE']].map(([x, f]) => C(x - 24, 62, 13, f) + C(x + 24, 62, 13, f) + C(x, 90, 36, f) + E(x, 99, 13, 9, '#FBE8D8', 0) + eyePair(x, 84, 13, 'happy') + nose(94, INK).replace(/M74 /, 'M74 ').replace(/^.*$/, (m) => `<g transform="translate(${x - 80} 0)">${m}</g>`)).join('') + heart(80, 34, 16, '#F48FA6'));

/* ========== cats & dogs ========== */
const pet = (id, n, en, o) => add('cats', id, n, en, critter(o));
const whisk = line('M34 88L12 82M34 96L14 100M126 88L148 82M126 96L146 100', INK, 2.4);
pet('cat-tuxedo', 'Kucing Tuxedo', 'Tuxedo Cat', { fur: '#55506E', shade: '#3E3A58', ear: 'point', inner: '#F4AFA9', limb: '#FFF8F0', mid: P('M80 56Q92 80 120 92Q110 116 80 116Q50 116 40 92Q68 80 80 56Z', '#FFF8F0', 0), top: nose(86, '#F48FA6') + whisk + poly('80 120 64 112 64 130 80 122 96 130 96 112', '#E9767A') });
pet('cat-orange-sleep', 'Oyen Tidur', 'Sleepy Ginger', { fur: '#F7B05E', shade: '#DC8E3E', ear: 'point', eyes: 'sleep', top: line('M68 36l4 14M80 33v18M92 36l-4 14', '#C9762E', 5) + whisk + E(80, 136, 62, 13, '#8F9AD0') + line('M126 20h14l-14 14h14', '#7D86BC', 3.5) });
pet('cat-witch', 'Kucing Penyihir', 'Witch Cat', { fur: '#8B7383', shade: '#6C5662', ear: 'point', body: '#6C5CB8', top: whisk + P('M26 50Q54 40 62 40L90 4Q92 22 104 26L100 40Q114 42 134 50Q80 66 26 50Z', '#6C5CB8') + star(80, 32, 9, '#FFD97A') });
pet('cat-ramen', 'Kucing Ramen', 'Ramen Cat', { fur: '#FFF1DC', shade: '#E8D2B4', ear: 'point', eyes: 'happy', lips: 'open', top: line('M108 128L146 70M118 132L154 80', '#A9765A', 4) + E(80, 114, 48, 10, '#FFE39A') + P('M30 114H130Q124 148 80 150Q36 148 30 114Z', '#E9767A') + line('M48 134h64', '#FFF6EA', 4) + E(62, 112, 10, 6, '#FFFFFF') + C(62, 112, 3, '#F7A05A', 0) });
pet('cat-gamer', 'Kucing Gamer', 'Gamer Cat', { fur: '#F8F4EE', shade: '#DCD3C8', ear: 'point', body: '#626D9B', lips: 'open', top: phones('#5FC8B0') + line('M32 100q4 22 34 16', INK, 4) + C(68, 115, 6, '#3E3A58') });
pet('dog-corgi', 'Corgi Ceria', 'Happy Corgi', { fur: '#EDB06F', shade: '#D38F52', ear: 'point', inner: '#FBE3CC', limb: '#FFF8F0', lips: 'open', mid: P('M80 38Q90 70 112 90Q108 116 80 116Q52 116 48 90Q70 70 80 38Z', '#FFF8F0', 0), top: nose(86, INK) });
add('cats', 'dog-corgi-butt', 'Pantat Hati Corgi', 'Corgi Heart Butt', E(48, 136, 15, 11, '#FFF8F0') + E(112, 136, 15, 11, '#FFF8F0') + heart(80, 82, 58, '#EDB06F') + heart(58, 94, 24, '#FFF8F0', 0) + heart(102, 94, 24, '#FFF8F0', 0) + line('M80 60V128', '#D38F52', 3) + E(80, 60, 11, 15, '#FFF8F0') + sparkleDot(140, 30, 11));
pet('dog-pug', 'Pug Berkacamata', 'Pug in Specs', { fur: '#EBD2AE', shade: '#CDB089', ear: 'floppy', mid: E(80, 94, 26, 18, '#7D6470', 0), top: C(59, 76, 16, 'none', 4) + C(101, 76, 16, 'none', 4) + line('M75 74h10', INK, 4) + nose(86, INK) });
pet('dog-boba', 'Anjing Boba', 'Boba Pup', { fur: '#FFF1DC', shade: '#E8D2B4', ear: 'floppy', body: '#8FB8AE', eyes: 'happy', top: nose(85, INK) + P('M106 106H142L137 148H111Z', '#F6E0C4') + line('M124 106l8 -18', '#F48FA6', 6) + [116, 126, 134].map((x) => C(x, 140, 4, '#5C3D3A', 0)).join('') });
add('cats', 'pet-fishbone', 'Tulang Ikan', 'Fish Bone', rot(-15, line('M46 80H126M66 58q-10 22 0 44M86 58q-10 22 0 44M106 62q-8 18 0 36', INK, 13) + line('M46 80H126M66 58q-10 22 0 44M86 58q-10 22 0 44M106 62q-8 18 0 36', '#F4F1E8', 7) + P('M52 54Q14 54 8 80Q14 106 52 106Z', '#F4F1E8') + line('M22 70l12 12M34 70L22 82', INK, 3.5) + poly('120 80 152 54 146 80 152 106', '#F4F1E8')));
add('cats', 'pet-yarn', 'Gulungan Benang', 'Yarn Ball', line('M118 118q22 22 30 4t6 -20', '#E9767A', 6) + C(74, 80, 58, '#F48C9C') + line('M26 54q50 2 84 66M20 80q44 2 68 54M44 30q52 12 84 66M34 120q14 -60 82 -86M66 138q4 -60 64 -86', '#FFD0D8', 4));
add('cats', 'pet-bell', 'Lonceng Kalung', 'Collar Bell', line('M10 30Q80 74 150 30', INK, 20) + line('M10 30Q80 74 150 30', '#E9767A', 14) + C(80, 62, 11, '#C99838') + P('M80 66C122 66 122 112 130 126H30C38 112 38 66 80 66Z', '#FFD676') + R(28, 122, 104, 14, 7, '#EFB95A') + C(80, 141, 9, '#C99838') + tiny(80, 96, { dx: 15, eyes: 'happy' }));
add('cats', 'pet-bowl', 'Mangkuk Makan', 'Food Bowl', [[52, 72], [72, 60], [92, 66], [108, 74], [64, 78], [86, 80]].map(([x, y]) => C(x, y, 13, '#B9815C')).join('') + P('M22 80H138L150 132Q150 144 136 144H24Q10 144 10 132Z', '#8FC0E0') + paw(80, 116, 0.8, '#FFF6EA'));
pet('dog-dalmatian', 'Anjing Totol', 'Spotty Pup', { fur: '#FFF8F0', shade: '#E8DCD5', ear: 'floppy', lips: 'open', mid: E(102, 66, 17, 19, '#55506E', 0) + C(40, 98, 7, '#55506E', 0) + C(58, 42, 6, '#55506E', 0), top: nose(86, INK) + C(80, 124, 8, '#FFD676') });

/* ========== topi tambahan ========== */
const hat = (id, n, en, art) => add('hats', id, n, en, art);
hat('hat-french', 'Baret Garis', 'Striped Beret', beretBig('#5E7FC8') + line('M36 84q44 -14 88 0', '#FFF6EA', 6) + heart(108, 66, 9, '#F48FA6'));
hat('hat-wizard', 'Topi Penyihir', 'Star Wizard Hat', P('M26 112Q66 60 74 14Q96 20 118 14Q100 32 104 44L134 112Z', '#6C5CB8') + E(80, 116, 72, 18, '#5A4BA0') + R(40, 90, 80, 16, 6, '#FFD97A') + star(72, 62, 11, '#FFE08A') + star(98, 74, 7, '#FFE08A', 2) + sparkleDot(132, 40, 11));
hat('hat-bucket-check', 'Bucket Kotak', 'Checker Bucket', P('M42 96Q40 34 80 34Q120 34 118 96Z', '#F48FA6') + flat('M58 44h22v24H58ZM80 68h22v24H80ZM102 52l12 16h-12ZM46 68h12v24H46Z', '#FFF3F6') + P('M42 92Q80 104 118 92Q142 108 148 124Q80 150 12 124Q18 108 42 92Z', '#F7B8C4') + line('M26 122Q80 140 134 122', '#FFF3F6', 3, ' stroke-dasharray="6 6"'));
hat('hat-gamer-ears', 'Headphone Kucing', 'Cat Headphones', pointEars('#F48FA6', '#FFF0F4') + phones('#F48FA6') + C(26, 85, 5, '#BFF0F0', 2) + C(134, 85, 5, '#BFF0F0', 2) + sparkleDot(80, 100, 10));
hat('hat-devil', 'Tanduk Nakal', 'Cheeky Horns', line('M18 134Q80 74 142 134', INK, 10) + P('M34 112Q10 70 46 40Q40 70 66 96Z', '#E9546A') + P('M126 112Q150 70 114 40Q120 70 94 96Z', '#E9546A') + heart(80, 70, 10, '#E9546A'));
hat('hat-leaf', 'Mahkota Daun', 'Leaf Crown', line('M22 100Q80 60 138 100', '#8A6248', 7) + [[26, 96, -40], [40, 82, -30], [58, 74, -16], [102, 74, 16], [120, 82, 30], [134, 96, 40]].map(([x, y, a]) => E(x, y - 8, 10, 20, '#8FBF7A', SW, INK, ` transform="rotate(${a} ${x} ${y})"`)).join('') + C(80, 72, 13, '#FFF0F4') + C(80, 72, 5, '#FFD97A') + C(48, 82, 5, '#E9767A') + C(112, 82, 5, '#E9767A'));
hat('hat-chef', 'Topi Koki', 'Chef Hat', P('M46 118V88C8 88 18 34 54 46C58 10 104 10 108 46C144 34 152 88 114 88V118Z', '#FFFFFF') + R(44, 112, 72, 30, 6, '#F4F1F8') + line('M62 90v18M80 88v20M98 90v18', '#D4CEE4', 4) + heart(80, 127, 7, '#E9767A', 2));
hat('hat-birthday-pom', 'Topi Pompom', 'Pompom Party Hat', P('M80 22L126 128Q80 148 34 128Z', '#8FD0C0') + flat('M64 60l36 10 7 16-52 -6ZM46 102l68 10 6 14-80 -6Z', '#FFE99A') + C(80, 20, 16, '#F48FA6') + [34, 57, 80, 103, 126].map((x, i) => C(x, 130 + (i % 4 ? 8 : 0), 10, '#F7B8C4')).join('') + star(132, 50, 10, '#FFE08A'));
hat('hat-bear-band', 'Bando Telinga Beruang', 'Bear Ear Band', line('M18 136Q80 46 142 136', INK, 14) + line('M18 136Q80 46 142 136', '#C98F68', 8) + [40, 120].map((x) => C(x, 72, 27, '#C98F68') + C(x, 74, 13, '#F3D3C0', 0)).join('') + ribbon(80, 90, 0.7, '#F48FA6', '#D67A90'));
hat('hat-pastel-cowboy', 'Koboi Lilac', 'Lilac Cowboy', P('M46 100C38 36 66 30 80 50C94 30 122 36 114 100Z', '#D9CCEB') + R(46, 78, 68, 18, 5, '#BFE8E4') + heart(80, 87, 8, '#F48FA6', 2) + P('M6 80Q30 130 80 114Q130 130 154 80Q134 108 113 96Q80 116 47 96Q26 108 6 80Z', '#C9B3E8') + sparkleDot(134, 40, 11));
hat('hat-flower-crown', 'Mahkota Bunga', 'Flower Crown', line('M14 106Q80 62 146 106', '#7FA876', 9) + [[24, 98, '#F7B8C4'], [50, 84, '#FFF0B5'], [80, 78, '#C9BCEB'], [110, 84, '#BFE8E4'], [136, 98, '#F9C58F']].map(([x, y, c]) => [0, 72, 144, 216, 288].map((a) => E(x, y - 10, 8, 11, c, 2.4, INK, ` transform="rotate(${a} ${x} ${y})"`)).join('') + C(x, y, 6, '#FFD97A', 2)).join(''));
hat('hat-propeller', 'Topi Baling-baling', 'Propeller Cap', line('M80 52V28', INK, 6) + E(54, 26, 26, 9, '#E9767A') + E(106, 26, 26, 9, '#5E9CE0') + C(80, 26, 7, '#FFD97A') + P('M24 110Q24 50 80 50Q136 50 136 110Z', '#FFD95A') + flat('M80 52Q52 66 52 108H108Q108 66 80 52Z', '#5FC8B0') + P('M22 108H138Q158 122 150 130Q120 118 24 122Z', '#E9767A'));

/* ========== aksesori tambahan ========== */
const acc = (id, n, en, art) => add('acc', id, n, en, art);
acc('acc-silver-shades', 'Kacamata Y2K Perak', 'Silver Y2K Shades', R(8, 62, 66, 34, 17, '#D9DEEA') + R(86, 62, 66, 34, 17, '#D9DEEA') + R(16, 69, 50, 20, 10, '#8FA8D8', 2) + R(94, 69, 50, 20, 10, '#8FA8D8', 2) + line('M74 76q6 -6 12 0', '#9A94B8', 6) + W('M24 84l14 -12M102 84l14 -12', 5) + sparkleDot(142, 44, 12));
acc('acc-heart-blush', 'Blush Hati', 'Heart Blush', heart(40, 82, 27, '#F9A8B8') + heart(120, 82, 27, '#F9A8B8') + line('M26 86l10 -16M38 88l10 -16M106 86l10 -16M118 88l10 -16', '#E9667C', 3.5));
acc('acc-star-plaster', 'Plester Bintang', 'Star Plaster', rot(-18, R(10, 56, 140, 48, 24, '#FBD3DC') + star(80, 80, 34, '#FFE08A') + tiny(80, 78, { dx: 8 }) + [26, 38, 122, 134].map((x) => C(x, 72, 2.6, '#E9A0B0', 0) + C(x, 88, 2.6, '#E9A0B0', 0)).join('')));
acc('acc-pastel-mask', 'Masker Kucing', 'Kitty Mask', line('M30 60Q4 56 8 82Q12 100 36 100M130 60Q156 56 152 82Q148 100 124 100', '#C4B4D8', 4) + P('M32 56Q80 40 128 56L122 102Q104 126 80 126Q56 126 38 102Z', '#BFE8E4') + nose(76, '#F48FA6') + mouth(80, 88) + line('M58 82L42 78M58 90L44 94M102 82l16 -4M102 90l14 4', INK, 2.4));
acc('acc-double-bow', 'Pita Ganda', 'Double Bows', ribbon(46, 66, 1.15, '#C8B6E8', '#A895CE') + ribbon(112, 96, 1.15, '#BFE8E4', '#8FC4C0'));
acc('acc-moon-earrings', 'Anting Bulan Bintang', 'Moon & Star Earrings', [40, 120].map((x) => C(x, 24, 8, '#FFD97A') + line(`M${x} 32V58`, '#C99838', 4)).join('') + P('M46 58Q10 72 18 104Q30 138 68 122Q30 118 32 90Q32 70 46 58Z', '#FFD97A') + star(120, 90, 32, '#FFD97A') + sparkleDot(80, 66, 10, '#FFFFFF'));
acc('acc-sweat', 'Keringat Anime', 'Anime Sweat', P('M80 12Q128 82 124 106Q120 146 80 146Q40 146 36 106Q32 82 80 12Z', '#A9DCF4') + W('M56 104Q56 122 72 130', 8) + C(68, 66, 5, '#FFFFFF', 0));
acc('acc-anger', 'Urat Imut', 'Anger Mark', [0, 90, 180, 270].map((a) => rot(a, line('M68 26Q68 68 26 68', INK, 24))).join('') + [0, 90, 180, 270].map((a) => rot(a, line('M68 26Q68 68 26 68', '#F2546A', 17))).join(''));
acc('acc-whiskers', 'Kumis Kucing', 'Cat Whiskers', nose(68, '#F48FA6') + mouth(80, 78) + line('M56 70L10 56M56 82L8 84M58 94L16 112M104 70l46 -14M104 82l48 2M102 94l42 18', INK, 7));
acc('acc-lashes', 'Bulu Mata Lentik', 'Curly Lashes', [46, 114].map((x, i) => line(`M${x - 30} 84Q${x} 56 ${x + 30} 84`, INK, 9) + [-26, -10, 8, 24].map((d) => line(`M${x + d} ${72 + Math.abs(d) * 0.3}q${d * 0.15} -14 ${d * 0.5 + (i ? 5 : -5)} -20`, INK, 5)).join('')).join('') + sparkleDot(80, 104, 11));
acc('acc-monocle', 'Monokel Retro', 'Retro Monocle', C(70, 66, 44, '#DCEFFA') + C(70, 66, 44, 'none', 10, '#FFD676') + W('M44 58Q50 38 70 34', 7) + line('M108 90Q150 112 120 132T136 150', '#C99838', 5) + sparkleDot(132, 34, 12));
acc('acc-mustache', 'Kumis Bapak', 'Fancy Mustache', P('M80 72Q100 56 118 76Q134 96 154 70Q154 116 116 112Q94 110 80 92Q66 110 44 112Q6 116 6 70Q26 96 42 76Q60 56 80 72Z', '#6E4A3C') + W('M48 82q10 -10 22 -6', 4));

/* ========== snacks ========== */
const yum = (id, n, en, art) => add('snacks', id, n, en, art);
const cup = (drink, deco) => line('M88 40L104 8', INK, 13) + line('M88 40L104 8', '#F48FA6', 7) + P('M36 44H124L112 142Q110 150 100 150H60Q50 150 48 142Z', '#FFF3E0') + flat('M41 66H119L111 140Q108 146 100 146H60Q52 146 49 140Z', drink) + E(80, 44, 48, 10, '#F4F1F8') + deco + tiny(80, 94, { dx: 15 });
yum('snack-boba', 'Boba Gula Aren', 'Brown Sugar Boba', cup('#D9A066', [[62, 132], [76, 136], [90, 131], [100, 138], [68, 141], [84, 124]].map(([x, y]) => C(x, y, 5, '#5C3D3A', 0)).join('')));
yum('snack-matcha', 'Es Matcha Latte', 'Iced Matcha', cup('#B7D68C', R(54, 66, 20, 18, 4, '#EAF6FA') + R(90, 72, 18, 17, 4, '#EAF6FA')));
yum('snack-ramen', 'Ramen Hangat', 'Hot Ramen', line('M96 74L144 10M110 78L154 22', '#A9765A', 5) + E(80, 78, 66, 16, '#FFE39A') + line('M40 76q10 -10 20 0t20 0t20 0', '#E9B04A', 4) + E(56, 68, 15, 11, '#FFFFFF') + C(56, 68, 6, '#F7A05A', 0) + E(104, 68, 16, 10, '#F7B8A8') + P('M14 78H146Q138 144 80 146Q22 144 14 78Z', '#E9646A') + tiny(80, 106, { dx: 17, eyes: 'happy' }) + line('M52 134h56', '#FFF6EA', 4));
yum('snack-sushi', 'Sushi Salmon', 'Salmon Sushi', R(24, 74, 112, 62, 30, '#FFFBF4') + P('M16 72Q22 38 80 36Q140 38 146 74Q142 92 124 82Q80 66 38 84Q18 92 16 72Z', '#FF9A70') + line('M48 44q-8 18 -12 28M76 40q-6 14 -10 28M106 42q-4 14 -10 26M130 54l-8 20', '#FFD0B8', 5) + tiny(80, 104, { dx: 20 }));
yum('snack-takoyaki', 'Takoyaki', 'Takoyaki', P('M12 100H148L132 142H28Z', '#E8C7A0') + [46, 80, 114].map((x, i) => C(x, 90 - (i % 2) * 8, 27, '#E0A055') + P(`M${x - 22} ${78 - (i % 2) * 8}q22 -22 44 0q-8 12 -16 2q-10 14 -18 0q-6 8 -10 -2Z`, '#7A4A38') + line(`M${x - 14} ${74 - (i % 2) * 8}q8 8 14 0t14 0`, '#FFF3C4', 3) + eyePair(x, 96 - (i % 2) * 8, 8, 'happy')).join('') + line('M112 66l20 -44', '#A9765A', 4));
yum('snack-croissant', 'Croissant Mentega', 'Butter Croissant', P('M10 112Q14 70 44 62Q58 36 80 36Q102 36 116 62Q146 70 150 112Q130 124 118 104Q80 130 42 104Q30 124 10 112Z', '#F2B55E') + line('M44 66q-2 22 8 38M68 44q-8 30 -2 68M92 44q8 30 2 68M116 66q2 22 -8 38', '#C98236', 4) + tiny(80, 76, { dx: 13, eyes: 'happy' }));
yum('snack-icecream', 'Es Krim Pelangi', 'Rainbow Cone', poly('50 86 110 86 80 152', '#E9B56C') + line('M60 96l34 28M100 96l-34 28', '#C98236', 3) + C(80, 38, 27, '#F7A8BC') + C(60, 66, 27, '#BFE8C8') + C(100, 66, 27, '#FFE39A') + E(80, 86, 40, 10, '#C9BCEB') + C(82, 12, 8, '#E9546A') + tiny(80, 58, { dx: 10 }));
yum('snack-donut', 'Donat Tabur', 'Sprinkle Donut', C(80, 80, 46, 'none', 48, INK) + C(80, 80, 46, 'none', 41, '#E8B878') + C(80, 78, 46, 'none', 27, '#F7A0C0') + [[46, 50, 40], [80, 32, -20], [114, 50, 60], [126, 84, 10], [110, 114, -40], [46, 112, 30], [34, 82, -60]].map(([x, y, a], i) => rot(a, line(`M${x - 5} ${y}h10`, ['#FFF0A8', '#8FD0E0', '#FFFFFF'][i % 3], 5), x, y)).join('') + tiny(80, 118, { dx: 11, eyes: 'happy' }));
yum('snack-jelly-bear', 'Beruang Jeli', 'Jelly Bear', C(54, 34, 16, '#FF8FA0') + C(106, 34, 16, '#FF8FA0') + E(44, 100, 14, 20, '#FF8FA0') + E(116, 100, 14, 20, '#FF8FA0') + E(60, 134, 17, 15, '#FF8FA0') + E(100, 134, 17, 15, '#FF8FA0') + E(80, 108, 34, 34, '#FF8FA0') + C(80, 56, 34, '#FF8FA0') + tiny(80, 52, { dx: 13 }) + W('M56 50Q58 34 72 30', 7) + W('M58 96v24', 6));
yum('snack-mochi', 'Mochi Pink', 'Pink Mochi', E(80, 122, 70, 18, '#C9BCEB') + P('M22 118Q18 40 80 40Q142 40 138 118Q80 138 22 118Z', '#F9C2D0') + W('M42 76Q50 56 72 54', 8) + tiny(80, 92, { dx: 20, eyes: 'happy' }) + E(100, 34, 16, 8, '#8FBF7A', SW, INK, ' transform="rotate(-20 100 34)"'));
yum('snack-fries', 'Kentang Senyum', 'Happy Fries', [[44, -12], [62, -4], [80, 3], [98, 8], [114, 15]].map(([x, a], i) => rot(a, R(x - 8, 18 + (i % 2) * 12, 16, 70, 4, '#FFD95A'), x, 80)).join('') + P('M30 70Q80 92 130 70L118 144Q116 150 106 150H54Q44 150 42 144Z', '#E9646A') + tiny(80, 110, { dx: 17 }));
yum('snack-cake', 'Kue Stroberi', 'Strawberry Cake', P('M16 76L104 46L146 72V132L16 140Z', '#FFE3A0') + flat('M18 100L144 92V106L18 116Z', '#F7A0B0') + P('M16 76L104 46L146 72Q134 86 122 76Q110 92 96 80Q82 94 68 82Q54 96 42 84Q28 94 16 76Z', '#FFF8F4') + C(94, 42, 18, '#E9546A') + poly('80 28 94 34 108 28 100 40 88 40', '#8FBF7A') + tiny(72, 120, { dx: 17 }));

/* ========== efek tambahan ========== */
const fx = (id, n, en, art) => add('fx', id, n, en, art);
fx('fx-neon-butterfly', 'Kupu-kupu Neon', 'Neon Butterfly', [-1, 1].map((k) => P(`M80 76Q${80 + k * 40} 0 ${80 + k * 72} 30Q${80 + k * 74} 80 80 86Z`, '#7CF0E0') + P(`M80 88Q${80 + k * 62} 82 ${80 + k * 54} 124Q${80 + k * 28} 156 80 104Z`, '#F57CE0') + C(80 + k * 44, 46, 11, '#FFF6A8', 0) + line(`M80 60Q${80 + k * 6} 30 ${80 + k * 24} 22`)).join('') + R(72, 58, 16, 66, 8, '#6C5CB8'));
fx('fx-rainbow-cloud', 'Awan Pelangi', 'Rainbow Cloud', ['#F4A9A8', '#FAD49A', '#FFF0A8', '#BFDDB5', '#B9C6EC'].map((c, i) => R(40 + i * 16, 74, 16, 74 - Math.abs(i - 2) * 8, 7, c)).join('') + cloud('#F7FAFF') + tiny(80, 86, { dx: 18, eyes: 'happy' }));
fx('fx-float-hearts', 'Hati Melayang', 'Floating Hearts', heart(50, 112, 28, '#F48FA6') + heart(108, 78, 23, '#F7B8C4') + heart(62, 44, 17, '#C9BCEB') + heart(124, 24, 11, '#F9C58F') + W('M34 104q4 -10 14 -10', 5) + sparkleDot(132, 130, 11));
fx('fx-notes', 'Not Balok', 'Music Notes', line('M60 114V38L126 24V98', INK, 13) + line('M60 114V38L126 24V98', '#A98BF0', 7) + line('M60 56L126 42', '#A98BF0', 9) + E(44, 116, 20, 15, '#A98BF0') + E(110, 100, 20, 15, '#F48FA6') + sparkleDot(142, 128, 11) + sparkleDot(26, 36, 10));
fx('fx-moon-cloud', 'Bulan di Awan', 'Moon on Cloud', P('M98 8Q46 20 50 72Q58 124 116 118Q142 110 150 92Q96 104 88 60Q84 28 98 8Z', '#FFE28C') + eyePair(72, 62, 9, 'sleep') + blushPair(72, 74, 15) + E(46, 126, 34, 20, '#E4EAFB') + C(38, 114, 18, '#E4EAFB') + C(64, 120, 16, '#E4EAFB') + star(128, 40, 11, '#FFE08A'));
fx('fx-sakura', 'Bunga Sakura', 'Sakura', [0, 72, 144, 216, 288].map((a) => rot(a, P('M80 80C40 60 42 20 68 12L80 26L92 12C118 20 120 60 80 80Z', '#F9C2D4'))).join('') + C(80, 80, 13, '#F48FA6') + [0, 72, 144, 216, 288].map((a) => rot(a + 36, line('M80 66V46', '#D9668C', 3) + C(80, 44, 3.5, '#FFD97A', 0))).join(''));
fx('fx-pastel-bolt', 'Kilat Pastel', 'Pastel Bolt', bolt(78, 80, 1.8, '#C9BCEB') + W('M76 30L56 68', 6) + sparkleDot(130, 40, 14, '#FFE28C') + sparkleDot(32, 120, 12, '#F9C2CC'));
fx('fx-confetti', 'Pita Konfeti', 'Confetti', [['#F48FA6', 'M20 40q26 -20 30 6t30 4'], ['#8FD0C0', 'M96 20q30 8 14 28t12 36'], ['#FFD95A', 'M24 120q6 -30 28 -18t30 -14'], ['#A98BF0', 'M92 140q-8 -30 20 -26t30 -22']].map(([c, d]) => line(d, INK, 13) + line(d, c, 8)).join('') + star(80, 72, 17, '#FFE08A') + C(38, 78, 8, '#8FC0E0') + C(136, 66, 7, '#F48FA6') + R(58, 134, 16, 14, 3, '#F9C58F') + R(62, 16, 14, 14, 3, '#C9BCEB'));
fx('fx-prism', 'Kilau Prisma', 'Prism Glint', poly('80 8 98 62 152 80 98 98 80 152 62 98 8 80 62 62', '#E4D6F7') + flat('M80 8L98 62L80 80ZM152 80L98 98L80 80Z', '#BFF0F0') + flat('M80 152L62 98L80 80ZM8 80L62 62L80 80Z', '#FFD0E4') + C(80, 80, 13, '#FFFFFF') + sparkleDot(130, 30, 14, '#BFF0F0') + sparkleDot(32, 128, 10, '#FFD0E4'));
fx('fx-comet', 'Komet Imut', 'Cute Comet', P('M8 22Q60 30 100 52L130 110L62 100Q40 60 8 22Z', '#BFE0F8') + flat('M30 36Q70 50 104 72L90 90Q60 66 30 36Z', '#FFF6C8') + C(108, 104, 40, '#FFE28C') + tiny(108, 98, { dx: 13, eyes: 'happy' }) + sparkleDot(128, 28, 12));
fx('fx-sun', 'Matahari Ceria', 'Happy Sun', [0, 45, 90, 135, 180, 225, 270, 315].map((a) => rot(a, poly('68 34 80 6 92 34', '#FFB84A'))).join('') + C(80, 80, 44, '#FFE05A') + face(80, 74, { eyes: 'happy', lips: 'open' }));
fx('fx-bubble-hearts', 'Gelembung Cinta', 'Love Bubbles', bubbles([[60, 98, 44], [116, 52, 32]]) + heart(60, 98, 18, '#F48FA6') + heart(116, 52, 12, '#C9BCEB') + sparkleDot(132, 124, 13));

/* ========== bubble & cap tambahan ========== */
const oval = 'M80 32C122 32 152 52 152 80S122 128 82 128Q70 128 58 125L28 144L35 115Q8 103 8 80C8 52 38 32 80 32Z';
const burst = poly(Array.from({ length: 28 }, (_, i) => { const a = (Math.PI * i) / 14; const r = i % 2 ? 62 : 74; return `${(80 + r * Math.cos(a)).toFixed(1)} ${(80 + r * 0.8 * Math.sin(a)).toFixed(1)}`; }).join(' '), '#FFE99A');
const say = (id, text, base, ink, size = 30, extra = '') => add('bubbles', id, `Bubble ${text}`, `${text} Bubble`, base + word(text, 80, 80, size, ink, 6) + extra);
say('bubble-slay', 'SLAY', P(oval, '#F06C9B'), '#FFFFFF', 30, sparkleDot(134, 34, 13));
say('bubble-omg', 'OMG', burst, '#D9486A', 36);
say('bubble-lol', 'LOL', P(oval, '#BFE8E4'), INK, 36, star(132, 36, 11, '#FFE08A'));
say('bubble-xoxo', 'XOXO', R(8, 42, 144, 76, 36, '#E4D6F7'), '#7A4FA8', 28, heart(136, 38, 11, '#F48FA6'));
say('bubble-vibe', 'VIBE', cloud('#C9BCEB'), '#FFFFFF', 27);
say('bubble-mood', 'MOOD', R(6, 44, 148, 72, 14, '#3E3A58'), '#FFF0A8', 28, sparkleDot(142, 42, 12));
say('bubble-yay', 'YAY!', burst, '#6C5CB8', 31);
say('bubble-nocap', 'NO CAP', P(oval, '#FFF8F0'), '#5E7FC8', 25, heart(132, 36, 10, '#F48FA6'));
say('bubble-love', 'LOVE', heart(80, 82, 66, '#F9A8C0'), '#FFFFFF', 27);
say('bubble-cute-mint', 'CUTE', P(oval, '#CFEBD8'), '#3F7A66', 30, ribbon(124, 34, 0.7, '#F48FA6', '#D67A90'));
add('bubbles', 'bubble-blank', 'Balon Chat Kosong', 'Blank Chat Bubble', P(oval, '#FFFFFF') + W('M28 60Q38 46 60 42'));
add('bubbles', 'bubble-thought', 'Awan Pikiran', 'Thought Cloud', cloud('#FFFFFF') + C(44, 134, 10, '#FFFFFF') + C(26, 148, 6, '#FFFFFF'));

/* ========== y2k ========== */
const y2k = (id, n, en, art) => add('y2k', id, n, en, art);
y2k('y2k-cd', 'CD Holografik', 'Holo CD', C(80, 80, 66, '#D9DEF4') + flat('M80 80L34 36Q52 18 80 16Z', '#F9C2E0') + flat('M80 80L144 70Q146 98 132 118Z', '#BFF0E8') + flat('M80 80L46 136Q26 124 18 100Z', '#FFF0B8') + C(80, 80, 22, '#F4F1F8') + C(80, 80, 9, '#55506E') + sparkleDot(132, 30, 13));
y2k('y2k-cassette', 'Kaset Pita', 'Mixtape', R(10, 38, 140, 90, 10, '#F48FA6') + R(24, 50, 112, 46, 6, '#FFF3E0') + R(42, 62, 76, 24, 12, '#55506E') + C(56, 74, 8, '#FFF6EA') + C(104, 74, 8, '#FFF6EA') + poly('40 128 50 104 110 104 120 128', '#C9BCEB') + heart(80, 116, 6, '#FFF6EA', 2));
y2k('y2k-handheld', 'Konsol Mini', 'Mini Handheld', R(36, 10, 88, 140, 16, '#A98BF0') + R(48, 24, 64, 56, 6, '#CDEBB0') + tiny(80, 48, { dx: 11 }) + line('M60 100v24M48 112h24', INK, 10) + C(104, 104, 8, '#F48FA6') + C(94, 124, 8, '#FFD95A') + line('M92 142l18 -8', INK, 3));
y2k('y2k-flip-phone', 'Ponsel Lipat', 'Flip Phone', line('M104 14V7', INK, 7) + R(42, 8, 76, 72, 16, '#F7A0C0') + R(52, 18, 56, 50, 6, '#BFE8F8') + heart(80, 42, 13, '#F48FA6') + R(50, 78, 60, 10, 4, '#C8608A') + R(42, 86, 76, 66, 16, '#F7A0C0') + [62, 80, 98].map((x) => [102, 118, 134].map((y) => C(x, y, 5.5, '#FFF6EA', 2)).join('')).join('') + star(130, 40, 11, '#FFE08A'));
const PIX = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
y2k('y2k-pixel-heart', 'Hati Piksel', 'Pixel Heart', P(PIX.flatMap((row, j) => [...row].map((c, i) => (c === '1' ? `M${10 + i * 20} ${20 + j * 20}h20v20h-20Z` : ''))).join(''), '#F2546A', 2) + flat('M32 42h18v18H32Z', '#FFD0D8'));
y2k('y2k-melty', 'Smiley Meleleh', 'Melty Smiley', P('M80 14C122 14 144 46 140 82Q138 106 128 108Q120 110 120 132Q110 148 104 128Q102 112 90 120Q84 150 70 142Q62 134 66 120Q54 108 44 118Q30 130 26 110C14 94 14 40 80 14Z', '#FFE05A') + E(60, 62, 7, 13, INK, 0) + E(100, 62, 7, 13, INK, 0) + line('M44 86Q78 120 118 84', INK, 7));
y2k('y2k-tribal-star', 'Bintang Cyber', 'Cyber Star', poly('80 4 90 60 120 40 100 70 156 80 100 90 120 120 90 100 80 156 70 100 40 120 60 90 4 80 60 70 40 40 70 60', '#C4CCE4') + C(80, 80, 13, '#8FF0F0') + sparkleDot(130, 28, 10, '#FFFFFF'));
y2k('y2k-floppy', 'Disket', 'Floppy Disk', P('M20 18H124L142 36V140Q142 144 138 144H22Q18 144 18 140V20Z', '#6C7CE0') + R(46, 18, 66, 40, 4, '#D9DEEA') + R(86, 24, 16, 28, 3, '#55506E') + R(34, 80, 92, 64, 5, '#FFF3E0') + line('M46 98h68M46 112h68', '#C4B4D8', 3) + heart(80, 128, 7, '#F48FA6', 2));
y2k('y2k-lava', 'Lampu Lava', 'Lava Lamp', P('M62 24H98L112 112H48Z', '#7C6CD0') + E(76, 54, 11, 15, '#FF8FC0', 0) + C(92, 82, 11, '#FF8FC0', 0) + E(72, 100, 19, 10, '#FF8FC0', 0) + W('M66 34L57 98', 5) + poly('66 8 94 8 98 24 62 24', '#D9DEEA') + poly('48 112 112 112 102 128 112 150 48 150 58 128', '#D9DEEA') + sparkleDot(132, 50, 12));
y2k('y2k-vhs', 'Pita VHS', 'VHS Tape', R(6, 40, 148, 86, 6, '#3E3A58') + R(30, 54, 100, 40, 6, '#8F87B5') + C(54, 74, 14, '#F4F1F8') + C(106, 74, 14, '#F4F1F8') + C(54, 74, 5, '#55506E', 0) + C(106, 74, 5, '#55506E', 0) + R(24, 102, 112, 18, 3, '#FFF3E0', 2) + line('M32 108h50', '#F48FA6', 4) + line('M32 115h34', '#5FC8B0', 4));
y2k('y2k-check-star', 'Bintang Catur', 'Checker Star', star(80, 82, 74, '#FFF8F0', 3.4, 0.55) + flat('M62 56h18v18H62ZM80 74h18v18H80ZM44 74h18v18H44ZM98 56h14v18H98ZM62 92h18v18H62ZM98 92h12v14H98ZM80 36h8v20h-8ZM80 20l-7 20h7Z', '#2b2438') + star(80, 82, 74, 'none', 4, 0.55));
y2k('y2k-camera', 'Kamera Analog', 'Analog Camera', R(46, 28, 40, 24, 6, '#D9DEEA') + R(10, 46, 140, 88, 16, '#F7B8C4') + R(10, 66, 140, 46, 0, '#C9BCEB') + C(82, 90, 34, '#F4F1F8') + C(82, 90, 22, '#55506E') + C(74, 82, 7, '#FFFFFF', 0) + R(116, 54, 24, 14, 4, '#BFE8F8') + C(28, 58, 6, '#F2546A') + sparkleDot(136, 28, 12));


/* ---------- API publik ---------- */
export const STICKERS = Object.freeze(list);

const byId = new Map(STICKERS.map((s) => [s.id, s]));
const urlCache = new Map();
const imageCache = new Map();
const pending = new Map();

export function getAllStickers() {
  return [...STICKERS];
}

export function getStickersByCategory(categoryId) {
  if (categoryId === 'all') return [...STICKERS];
  const wanted = ALIAS[categoryId] || categoryId;
  const id = STICKER_CATEGORIES.some((c) => c.id === wanted) ? wanted : STICKER_CATEGORIES[0].id;
  return STICKERS.filter((s) => s.category === id);
}

export function searchStickers(query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return getAllStickers();
  return STICKERS.filter((s) => {
    const cat = STICKER_CATEGORIES.find((c) => c.id === s.category);
    return `${s.id} ${s.name} ${s.nameEn} ${cat.label} ${cat.nameEn}`.toLowerCase().includes(q);
  });
}

export function getStickerById(id) {
  return byId.get(id) || null;
}

export function getStickerDataUrl(stickerId) {
  const sticker = byId.get(stickerId);
  if (!sticker) return '';
  if (!urlCache.has(stickerId)) {
    urlCache.set(stickerId, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sticker.svg)}`);
  }
  return urlCache.get(stickerId);
}

export function loadStickerImage(stickerId) {
  if (imageCache.has(stickerId)) return Promise.resolve(imageCache.get(stickerId));
  if (pending.has(stickerId)) return pending.get(stickerId);
  const url = getStickerDataUrl(stickerId);
  if (!url || typeof Image === 'undefined') return Promise.resolve(null);

  const job = new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    const done = (result) => {
      clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      pending.delete(stickerId);
      if (result) imageCache.set(stickerId, result);
      resolve(result);
    };
    // Batas waktu: sebagian WebView tidak memicu onload/onerror saat decode SVG gagal.
    const timer = setTimeout(() => done(null), 8000);
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = url;
  });
  pending.set(stickerId, job);
  return job;
}
