/**
 * SnapLoop Booth - js/stickers.js (Layer 0, tanpa import lokal)
 * Pustaka stiker vektor die-cut orisinal. Murni shape SVG: tanpa filter,
 * tanpa foreignObject, tanpa gambar atau font eksternal.
 */

const INK = '#4A3542';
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

function wrapDieCut(art) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="512" height="512" stroke-linejoin="round" stroke-linecap="round">' +
    `<g fill="#D8CDD3" stroke="#D8CDD3" stroke-width="14">${silhouette(art, 14)}</g>` +
    `<g fill="#FFFFFF" stroke="#FFFFFF" stroke-width="11.6">${silhouette(art, 11.6)}</g>` +
    `${art}</svg>`;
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

/* ---------- registri ---------- */
export const STICKER_CATEGORIES = Object.freeze([
  { id: 'chibi', name: 'Chibi', nameEn: 'Chibi' },
  { id: 'animals', name: 'Hewan', nameEn: 'Animals' },
  { id: 'hats-crowns', name: 'Topi & Mahkota', nameEn: 'Hats & Crowns' },
  { id: 'accessories', name: 'Aksesori', nameEn: 'Accessories' },
  { id: 'sparkle', name: 'Efek', nameEn: 'Sparkle' },
  { id: 'bubble-stamp', name: 'Bubble & Cap', nameEn: 'Bubbles & Stamps' },
].map(Object.freeze));

const list = [];
const add = (category, id, name, nameEn, art) =>
  list.push(Object.freeze({ id, category, name, nameEn, svg: wrapDieCut(art) }));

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

/* ---------- API publik ---------- */
export const STICKERS = Object.freeze(list);

const byId = new Map(STICKERS.map((s) => [s.id, s]));
const imageCache = new Map();
const pending = new Map();

export function getStickersByCategory(catId) {
  if (catId === 'all') return [...STICKERS];
  const known = STICKER_CATEGORIES.some((c) => c.id === catId);
  const id = known ? catId : STICKER_CATEGORIES[0].id;
  return STICKERS.filter((s) => s.category === id);
}

export function getStickerById(id) {
  return byId.get(id) || null;
}

export function getStickerDataUrl(stickerId) {
  const sticker = byId.get(stickerId);
  return sticker ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sticker.svg)}` : '';
}

export function loadStickerImage(stickerId) {
  if (imageCache.has(stickerId)) return Promise.resolve(imageCache.get(stickerId));
  if (pending.has(stickerId)) return pending.get(stickerId);
  const url = getStickerDataUrl(stickerId);
  if (!url) return Promise.reject(new Error(`Stiker tidak ditemukan: ${stickerId}`));

  const job = new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    // Batas waktu: sebagian WebView tidak memicu onload/onerror saat decode SVG gagal.
    const timer = setTimeout(() => img.onerror(), 8000);
    img.onload = () => {
      clearTimeout(timer);
      imageCache.set(stickerId, img);
      pending.delete(stickerId);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      img.onload = null;
      pending.delete(stickerId);
      reject(new Error(`Gagal memuat stiker: ${stickerId}`));
    };
    img.src = url;
  });
  pending.set(stickerId, job);
  return job;
}
