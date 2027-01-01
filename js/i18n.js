/**
 * SnapLoop Booth - i18n (Layer 0, tanpa import lokal).
 * Perubahan bahasa disiarkan sebagai event DOM "pb:i18n-lang";
 * js/gate.js meneruskannya ke bus events.js sebagai "lang:changed".
 */
const STORAGE_KEY = 'pb_lang';
const LANGS = ['id', 'en'];
const DOM_EVENT = 'pb:i18n-lang';

/* Format: "kunci": [Indonesia, English] */
const ENTRIES = {
  'app.name': ['SnapLoop Booth', 'SnapLoop Booth'],
  'app.tagline': ['Photobooth di sakumu', 'Photobooth in your pocket'],

  'common.ok': ['Oke', 'OK'],
  'common.cancel': ['Batal', 'Cancel'],
  'common.close': ['Tutup', 'Close'],
  'common.back': ['Kembali', 'Back'],
  'common.next': ['Lanjut', 'Next'],
  'common.save': ['Simpan', 'Save'],
  'common.delete': ['Hapus', 'Delete'],
  'common.retry': ['Coba lagi', 'Retry'],
  'common.reset': ['Reset', 'Reset'],
  'common.upload': ['Unggah', 'Upload'],
  'common.download': ['Unduh', 'Download'],
  'common.share': ['Bagikan', 'Share'],
  'common.loading': ['Memuat…', 'Loading…'],
  'common.on': ['Aktif', 'On'],
  'common.off': ['Mati', 'Off'],

  'nav.theme': ['Tema', 'Theme'],
  'nav.language': ['Bahasa', 'Language'],
  'nav.history': ['Riwayat', 'History'],
  'nav.fullscreen': ['Layar penuh', 'Fullscreen'],
  'nav.home': ['Beranda', 'Home'],

  'landing.title': ['Jepret serumu', 'Snap your fun'],
  'landing.subtitle': ['Foto, hias, simpan. Tanpa unggah ke server.', 'Shoot, style, save. Nothing leaves your device.'],
  'landing.enter': ['Mulai', 'Start'],
  'landing.install': ['Pasang', 'Install'],
  'landing.private': ['100% di perangkatmu', '100% on your device'],
  'landing.offline': ['Bisa offline', 'Works offline'],
  'landing.free': ['Gratis', 'Free'],

  'gate.title': ['Cek cepat', 'Quick check'],
  'gate.pickShape': ['Pilih bentuk yang sama', 'Pick the matching shape'],
  'gate.math': ['{a} + {b} = ?', '{a} + {b} = ?'],
  'gate.progress': ['Langkah {n}/{total}', 'Step {n}/{total}'],
  'gate.good': ['Sip!', 'Nice!'],
  'gate.passed': ['Berhasil, ayo foto!', 'All set, let’s shoot!'],
  'gate.wrong': ['Ups, coba lagi ya', 'Oops, try again'],
  'gate.tooFast': ['Terlalu cepat, coba lagi', 'Too fast, try again'],
  'gate.option': ['Pilihan {n}', 'Option {n}'],
  'shape.circle': ['lingkaran', 'circle'],
  'shape.square': ['kotak', 'square'],
  'shape.triangle': ['segitiga', 'triangle'],
  'shape.star': ['bintang', 'star'],
  'shape.heart': ['hati', 'heart'],
  'shape.diamond': ['wajik', 'diamond'],

  'booth.capture': ['Jepret', 'Capture'],
  'booth.switchCam': ['Balik kamera', 'Flip camera'],
  'booth.mirror': ['Cermin', 'Mirror'],
  'booth.torch': ['Senter', 'Torch'],
  'booth.camera': ['Kamera', 'Camera'],
  'booth.aspect': ['Rasio', 'Ratio'],
  'booth.layout': ['Layout', 'Layout'],
  'booth.timer': ['Timer', 'Timer'],
  'booth.timerCustom': ['Detik', 'Seconds'],
  'booth.flashColor': ['Warna flash', 'Flash color'],
  'booth.audio': ['Suara', 'Sound'],
  'booth.burst': ['Beruntun', 'Burst'],
  'booth.live': ['Foto hidup', 'Live clip'],
  'booth.gallery': ['Galeri', 'Gallery'],
  'booth.retakeAll': ['Ulang semua', 'Retake all'],
  'booth.retake': ['Ulang', 'Retake'],
  'booth.edit': ['Edit', 'Edit'],
  'booth.grid': ['Garis bantu', 'Grid'],
  'booth.filter': ['Filter', 'Filter'],
  'booth.slot': ['Foto {n}', 'Photo {n}'],
  'booth.slotCount': ['{n}/{total} foto', '{n}/{total} shots'],
  'booth.ready': ['Siap!', 'Ready!'],
  'booth.smile': ['Senyum!', 'Smile!'],
  'booth.zoom': ['Zoom', 'Zoom'],

  'perm.title': ['Izinkan kamera', 'Allow camera'],
  'perm.body': ['Kamera hanya dipakai di perangkatmu.', 'The camera stays on your device.'],
  'perm.denied': ['Kamera ditolak. Aktifkan di pengaturan situs.', 'Camera blocked. Enable it in site settings.'],
  'perm.notFound': ['Kamera tidak ditemukan', 'No camera found'],
  'perm.inUse': ['Kamera sedang dipakai aplikasi lain', 'Camera is in use by another app'],
  'perm.insecure': ['Buka lewat HTTPS ya', 'Please open over HTTPS'],
  'perm.unsupported': ['Browser ini belum mendukung kamera', 'This browser has no camera support'],
  'perm.constraint': ['Mode kamera tidak didukung', 'Camera mode not supported'],
  'perm.generic': ['Kamera gagal dibuka', 'Could not open camera'],
  'perm.useGallery': ['Pakai galeri', 'Use gallery'],

  'editor.title': ['Editor', 'Editor'],
  'editor.undo': ['Urungkan', 'Undo'],
  'editor.redo': ['Ulangi', 'Redo'],
  'editor.retakeSlot': ['Foto ulang', 'Retake shot'],
  'editor.backBooth': ['Ke booth', 'To booth'],
  'editor.canvas': ['Kanvas hasil', 'Result canvas'],
  'editor.livePreview': ['Pratinjau video', 'Video preview'],
  'editor.forward': ['Maju', 'Bring forward'],
  'editor.backward': ['Mundur', 'Send back'],
  'editor.deleteLayer': ['Hapus lapisan', 'Delete layer'],
  'editor.size': ['Ukuran', 'Size'],
  'editor.rotate': ['Putar', 'Rotate'],
  'editor.opacity': ['Transparansi', 'Opacity'],
  'editor.color': ['Warna', 'Color'],

  'tab.layout': ['Layout', 'Layout'],
  'tab.frame': ['Bingkai', 'Frame'],
  'tab.filter': ['Filter', 'Filter'],
  'tab.sticker': ['Stiker', 'Sticker'],
  'tab.text': ['Teks', 'Text'],
  'tab.doodle': ['Coret', 'Doodle'],
  'tab.export': ['Ekspor', 'Export'],

  'layout.single': ['1 foto', 'Single'],
  'layout.strip-1x2': ['Strip 2', 'Strip of 2'],
  'layout.strip-1x3': ['Strip 3', 'Strip of 3'],
  'layout.strip-1x4': ['Strip 4', 'Strip of 4'],
  'layout.grid-2x2': ['Grid 2×2', 'Grid 2×2'],
  'layout.grid-2x3': ['Grid 2×3', 'Grid 2×3'],
  'layout.polaroid-1': ['Polaroid', 'Polaroid'],
  'layout.strip-3x1-wide': ['Lebar 3', 'Wide 3'],

  'aspect.1:1': ['Persegi', 'Square'],
  'aspect.4:3': ['4:3', '4:3'],
  'aspect.3:4': ['3:4', '3:4'],
  'aspect.9:16': ['Story', 'Story'],
  'aspect.16:9': ['Lebar', 'Wide'],

  'timer.off': ['Tanpa timer', 'No timer'],
  'timer.seconds': ['{n} dtk', '{n}s'],
  'timer.custom': ['Atur sendiri', 'Custom'],

  'flash.none': ['Tanpa flash', 'No flash'],
  'flash.white': ['Putih', 'White'],
  'flash.warm': ['Hangat', 'Warm'],
  'flash.cool': ['Sejuk', 'Cool'],
  'flash.pink': ['Pink', 'Pink'],

  'theme.cute': ['Imut', 'Cute'],
  'theme.minimal': ['Minimal', 'Minimal'],
  'theme.dark': ['Gelap', 'Dark'],
  'theme.retro': ['Retro', 'Retro'],

  'filter.title': ['Filter', 'Filters'],
  'filter.none': ['Asli', 'Original'],
  'filter.soft': ['Lembut', 'Soft'],
  'filter.bright': ['Cerah', 'Bright'],
  'filter.warm': ['Hangat', 'Warm'],
  'filter.cool': ['Sejuk', 'Cool'],
  'filter.mono': ['Hitam putih', 'Mono'],
  'filter.sepia': ['Sepia', 'Sepia'],
  'filter.vintage': ['Vintage', 'Vintage'],
  'filter.film': ['Film', 'Film'],
  'filter.y2k': ['Y2K', 'Y2K'],
  'filter.brightness': ['Kecerahan', 'Brightness'],
  'filter.contrast': ['Kontras', 'Contrast'],
  'filter.saturation': ['Saturasi', 'Saturation'],
  'filter.blur': ['Blur', 'Blur'],
  'filter.grain': ['Butiran', 'Grain'],

  'frame.title': ['Bingkai', 'Frames'],
  'frame.none': ['Polos', 'Plain'],
  'frame.upload': ['Unggah PNG', 'Upload PNG'],
  'frame.color': ['Warna bingkai', 'Frame color'],
  'frame.caption': ['Keterangan', 'Caption'],
  'frame.date': ['Tanggal', 'Date'],

  'sticker.title': ['Stiker', 'Stickers'],
  'sticker.all': ['Semua', 'All'],
  'sticker.love': ['Cinta', 'Love'],
  'sticker.cute': ['Imut', 'Cute'],
  'sticker.party': ['Pesta', 'Party'],
  'sticker.retro': ['Retro', 'Retro'],
  'sticker.shapes': ['Bentuk', 'Shapes'],

  'text.add': ['Tambah teks', 'Add text'],
  'text.placeholder': ['Tulis di sini…', 'Type here…'],
  'text.font': ['Huruf', 'Font'],
  'text.align': ['Rata', 'Align'],
  'text.bold': ['Tebal', 'Bold'],
  'text.outline': ['Garis tepi', 'Outline'],

  'doodle.toggle': ['Mode coret', 'Draw mode'],
  'doodle.pen': ['Pena', 'Pen'],
  'doodle.marker': ['Spidol', 'Marker'],
  'doodle.neon': ['Neon', 'Neon'],
  'doodle.eraser': ['Penghapus', 'Eraser'],
  'doodle.size': ['Tebal garis', 'Brush size'],
  'doodle.clear': ['Bersihkan', 'Clear'],

  'export.title': ['Ekspor', 'Export'],
  'export.png': ['PNG', 'PNG'],
  'export.jpg': ['JPG', 'JPG'],
  'export.webp': ['WebP', 'WebP'],
  'export.2r': ['Cetak 2R', '2R print'],
  'export.4r': ['Cetak 4R', '4R print'],
  'export.story': ['Story', 'Story'],
  'export.square': ['Persegi', 'Square'],
  'export.thermal': ['Thermal', 'Thermal'],
  'export.printSheet': ['Cetak', 'Print'],
  'export.video': ['Video', 'Video'],
  'export.share': ['Bagikan', 'Share'],
  'export.history': ['Simpan ke riwayat', 'Save to history'],
  'export.quality': ['Kualitas JPG', 'JPG quality'],
  'export.processing': ['Memproses…', 'Processing…'],

  'thermal.width': ['Lebar kertas', 'Paper width'],
  'thermal.58': ['58 mm', '58 mm'],
  'thermal.80': ['80 mm', '80 mm'],
  'thermal.mode': ['Mode cetak', 'Print mode'],
  'thermal.dither': ['Dither halus', 'Dithered'],
  'thermal.threshold': ['Kontras tegas', 'Threshold'],
  'thermal.grayscale': ['Abu-abu', 'Grayscale'],

  'history.title': ['Riwayat', 'History'],
  'history.empty': ['Belum ada foto', 'No photos yet'],
  'history.open': ['Buka', 'Open'],
  'history.delete': ['Hapus', 'Delete'],
  'history.clear': ['Hapus semua', 'Clear all'],
  'history.confirmClear': ['Hapus semua riwayat?', 'Clear all history?'],

  'pwa.title': ['Pasang aplikasi', 'Install app'],
  'pwa.body': ['Buka cepat, bisa offline.', 'Opens fast, works offline.'],
  'pwa.install': ['Pasang', 'Install'],
  'pwa.later': ['Nanti', 'Later'],
  'pwa.ios': ['Tekan Bagikan, lalu “Tambah ke Layar Utama”', 'Tap Share, then “Add to Home Screen”'],
  'pwa.installed': ['Terpasang', 'Installed'],
  'pwa.update': ['Versi baru siap', 'Update ready'],

  'toast.captured': ['Terfoto!', 'Got it!'],
  'toast.slotsFull': ['Semua slot terisi', 'All slots filled'],
  'toast.needPhoto': ['Ambil foto dulu', 'Take a photo first'],
  'toast.saved': ['Tersimpan', 'Saved'],
  'toast.deleted': ['Terhapus', 'Deleted'],
  'toast.exported': ['Ekspor selesai', 'Export done'],
  'toast.exportFail': ['Ekspor gagal', 'Export failed'],
  'toast.shared': ['Terkirim', 'Shared'],
  'toast.shareUnsupported': ['Bagikan tidak didukung, file diunduh', 'Sharing unsupported, file downloaded'],
  'toast.copied': ['Disalin', 'Copied'],
  'toast.badFile': ['File tidak didukung', 'Unsupported file'],
  'toast.fileTooBig': ['File terlalu besar', 'File too large'],
  'toast.videoUnsupported': ['Video tidak didukung di sini', 'Video not supported here'],
  'toast.torchUnsupported': ['Senter tidak tersedia', 'Torch unavailable'],
  'toast.fullscreenUnsupported': ['Layar penuh tidak tersedia', 'Fullscreen unavailable'],
  'toast.offline': ['Kamu offline', 'You’re offline'],
  'toast.online': ['Online lagi', 'Back online'],
  'toast.error': ['Terjadi kesalahan', 'Something went wrong'],

  /* --- v1.1: audit index.html, config.js, dan gate 3 tahap --- */
  'common.language': ['Ganti bahasa', 'Change language'],
  'common.theme': ['Ganti tema', 'Change theme'],
  'landing.mockup': ['Contoh strip foto', 'Sample photo strip'],
  'badge.hd': ['HD', 'HD'],
  'badge.multiframe': ['Multi-Frame', 'Multi-Frame'],
  'badge.thermal': ['Thermal', 'Thermal'],
  'badge.offline': ['Offline PWA', 'Offline PWA'],
  'badge.nologin': ['Tanpa Login', 'No Login'],
  'booth.title': ['Booth kamera', 'Camera booth'],
  'booth.device': ['Kamera', 'Camera'],
  'booth.custom': ['Atur', 'Custom'],
  'booth.flash': ['Flash', 'Flash'],
  'booth.fullscreen': ['Layar penuh', 'Fullscreen'],
  'booth.slots': ['Hasil jepretan', 'Captured shots'],
  'booth.actions': ['Aksi kamera', 'Camera actions'],
  'booth.upload': ['Unggah dari galeri', 'Upload from gallery'],
  'booth.switch': ['Ganti kamera', 'Switch camera'],
  'booth.toEditor': ['Lanjut ke editor', 'Go to editor'],
  'camera.permission': ['Izinkan akses kamera untuk mulai berfoto.', 'Allow camera access to start shooting.'],
  'camera.retry': ['Coba Lagi', 'Try Again'],
  'editor.back': ['Kembali ke kamera', 'Back to camera'],
  'editor.preview': ['Pratinjau hasil', 'Result preview'],
  'editor.tools': ['Alat edit', 'Editing tools'],
  'adjust.brightness': ['Kecerahan', 'Brightness'],
  'adjust.contrast': ['Kontras', 'Contrast'],
  'adjust.saturation': ['Saturasi', 'Saturation'],
  'layer.forward': ['Bawa ke depan', 'Bring forward'],
  'layer.backward': ['Kirim ke belakang', 'Send backward'],
  'layer.delete': ['Hapus lapisan', 'Delete layer'],
  'text.content': ['Teks', 'Text'],
  'text.color': ['Warna', 'Color'],
  'text.size': ['Ukuran', 'Size'],
  'doodle.color': ['Warna', 'Color'],
  'export.save': ['Simpan Riwayat', 'Save to History'],
  'export.print': ['Cetak', 'Print'],
  'thermal.mode': ['Mode Thermal', 'Thermal mode'],
  'pwa.message': ['Pasang SnapLoop agar bisa dipakai offline.', 'Install SnapLoop to use it offline.'],
  'flash.mint': ['Mint', 'Mint'],
  'flash.off': ['Mati', 'Off'],

  'gate.pickMatch': ['Pilih yang bentuk dan warnanya sama', 'Pick the same shape and color'],
  'gate.pickOdd': ['Pilih yang berbeda', 'Pick the different one'],
  'gate.calc': ['Hitung: {expr} = ?', 'Solve: {expr} = ?'],
  'gate.sequence': ['Angka yang hilang: {list}, ?', 'Missing number: {list}, ?'],
  'gate.order': ['Urutkan dari kecil ke besar', 'Tap from smallest to largest'],
  'gate.hold': ['Tahan tombol sebentar', 'Press and hold the button'],
  'gate.holdButton': ['Tahan di sini', 'Hold here'],
  'gate.holding': ['Tahan…', 'Holding…'],
  'gate.wait': ['Tunggu {sec} detik', 'Wait {sec} seconds'],
  'color.red': ['merah', 'red'],
  'color.blue': ['biru', 'blue'],
  'color.green': ['hijau', 'green'],
  'color.orange': ['oranye', 'orange'],
  'gate.shapeColor': ['{shape} {color}', '{color} {shape}'],
  'arrow.up': ['panah ke atas', 'arrow up'],
  'arrow.right': ['panah ke kanan', 'arrow right'],
  'arrow.down': ['panah ke bawah', 'arrow down'],
  'arrow.left': ['panah ke kiri', 'arrow left'],

  /* --- v1.2 --- */
  'timer.off': ['Mati', 'Off'],
  'booth.timerCustom': ['Timer kustom', 'Custom timer'],
  'booth.timerLabel': ['Timer', 'Timer'],
  'flash.mode.off': ['Mati', 'Off'],
  'flash.mode.capture': ['Jepret', 'Capture'],
  'flash.mode.always': ['Ring Light', 'Always On'],
  'flash.mode.auto': ['Auto', 'Auto'],
  'flash.brightness': ['Terang Layar', 'Screen Light'],
  'flash.color': ['Warna Flash', 'Flash Color'],
  'flash.hwTorch': ['Senter Belakang', 'Rear Torch'],
  'flash.mint': ['Mint', 'Mint'],
  'editor.menu': ['Menu', 'Menu'],
  'editor.done': ['Selesai', 'Done'],
  'editor.adjust': ['Atur Manual', 'Manual Adjust'],
  'editor.intensity': ['Intensitas', 'Intensity'],
  'layer.flip': ['Balik', 'Flip'],
  'layer.duplicate': ['Salin', 'Duplicate'],
  'layer.center': ['Tengah', 'Center'],
  'layer.size': ['Ukuran', 'Size'],
  'layer.rotate': ['Putar', 'Rotate'],
  'filter.cat.all': ['Semua', 'All'],
  'filter.cat.natural': ['Natural', 'Natural'],
  'filter.cat.bright': ['Cerah', 'Bright'],
  'filter.cat.warm': ['Hangat', 'Warm'],
  'filter.cat.cool': ['Sejuk', 'Cool'],
  'filter.cat.cute': ['Imut', 'Cute'],
  'filter.cat.retro': ['Retro', 'Retro'],
  'filter.cat.mono': ['Mono', 'Mono'],
  'sticker.cat.chibi': ['Chibi', 'Chibi'],
  'sticker.cat.animals': ['Hewan', 'Animals'],
  'sticker.cat.deepsea': ['Laut Kocak', 'Silly Sea'],
  'sticker.cat.dollhouse': ['Pink Glam', 'Pink Glam'],
  'sticker.cat.frost': ['Kerajaan Salju', 'Frost Realm'],
  'sticker.cat.heroes': ['Tim Pahlawan', 'Hero Squad'],
  'sticker.cat.bears': ['Dunia Beruang', 'Bear World'],
  'sticker.cat.cats': ['Kucing & Anjing', 'Pets Club'],
  'sticker.cat.hats': ['Topi', 'Hats'],
  'sticker.cat.acc': ['Aksesori', 'Accessories'],
  'sticker.cat.snacks': ['Jajan & Boba', 'Snacks'],
  'sticker.cat.fx': ['Efek', 'Effects'],
  'sticker.cat.bubbles': ['Balon Kata', 'Speech Bubbles'],
  'sticker.cat.y2k': ['Y2K Retro', 'Y2K Retro'],

  /* --- v1.3: templates --- */
  'tab.template': ['Template', 'Templates'],
  'tpl.search': ['Cari template…', 'Search templates…'],
  'tpl.all': ['Semua', 'All'],
  'tpl.fav': ['Favorit', 'Favorites'],
  'tpl.recent': ['Terakhir', 'Recent'],
  'tpl.generator': ['Generator', 'Generator'],
  'tpl.random': ['Acak', 'Random'],
  'tpl.shuffle': ['Variasi', 'Shuffle'],
  'tpl.clear': ['Hapus', 'Clear'],
  'tpl.apply': ['Pakai', 'Apply'],
  'tpl.applyFilter': ['Ikut Filter', 'With Filter'],
  'tpl.applyText': ['Cap Teks', 'Text Stamp'],
  'tpl.density.minimal': ['Minimal', 'Minimal'],
  'tpl.density.balanced': ['Pas', 'Balanced'],
  'tpl.density.maximal': ['Ramai', 'Maximal'],
  'tpl.loadMore': ['Muat lagi', 'Load more'],
  'tpl.empty': ['Template tidak ditemukan', 'No templates found'],
  'tpl.applied': ['Diterapkan: {name}', 'Applied: {name}'],
  'tpl.cleared': ['Stiker template dihapus', 'Template stickers cleared'],
  'tpl.savedFav': ['Disimpan ke favorit', 'Saved to favorites'],
  'tpl.removedFav': ['Dihapus dari favorit', 'Removed from favorites'],
  'tpl.combo.frame': ['Bingkai', 'Frame'],
  'tpl.combo.stickers': ['Tema Stiker', 'Sticker Theme'],
  'tpl.combo.formation': ['Formasi', 'Formation'],
  'tpl.combo.create': ['Buat & Pakai', 'Create & Apply'],
  'tpl.combo.save': ['Simpan Favorit', 'Save Favorite'],

  /* --- v1.4: ukuran & posisi stiker --- */
  'tpl.size': ['Ukuran', 'Size'],
  'tpl.size.small': ['Kecil', 'Small'],
  'tpl.size.medium': ['Sedang', 'Medium'],
  'tpl.size.large': ['Besar', 'Large'],
  'tpl.placement': ['Posisi', 'Position'],
  'tpl.placement.border': ['Pinggir', 'Border'],
  'tpl.placement.mixed': ['Campur', 'Mixed'],
  'tpl.placement.center': ['Bebas', 'Bold'],
  'tpl.densityLabel': ['Jumlah', 'Count'],
  'tpl.sizeLabel': ['Ukuran', 'Size'],
  'tpl.placementLabel': ['Posisi', 'Position'],
  'tpl.variant': ['↻ Variasi', '↻ Variation'],
  'tpl.withText': ['Teks/Cap', 'Text/Stamp'],
  'tpl.followFilter': ['Ikut Filter', 'Use Filter'],
  'tpl.needActive': ['Terapkan template dulu.', 'Apply a template first.'],
  'tpl.failed': ['Template gagal diterapkan.', 'Could not apply template.'],
  'tpl.favorite': ['Favorit', 'Favorite'],
  'tpl.saved': ['★ Tersimpan', '★ Saved'],
  'tpl.more': ['Muat lagi (+{n}) · sisa {rest}', 'Load more (+{n}) · {rest} left']
};

const DICT = { id: {}, en: {} };
for (const [key, pair] of Object.entries(ENTRIES)) {
  DICT.id[key] = pair[0];
  DICT.en[key] = pair[1];
}

let currentLang = readStoredLang();

function readStoredLang() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return LANGS.includes(value) ? value : 'id';
  } catch (_) {
    return 'id';
  }
}

function has(key) {
  return Object.prototype.hasOwnProperty.call(DICT.id, key);
}

export function getLang() {
  return currentLang;
}

export function t(key, params) {
  if (!has(key)) return String(params?.defaultValue ?? key);
  const text = DICT[currentLang][key];
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, name) =>
    params[name] === undefined ? match : String(params[name]));
}

/* Ganti teks tanpa menghapus ikon SVG di dalam elemen. */
function setText(el, value) {
  if (!el.firstElementChild) {
    el.textContent = value;
    return;
  }
  for (const node of el.childNodes) {
    if (node.nodeType === 3 && node.textContent.trim()) {
      node.textContent = value;
      return;
    }
  }
  let label = el.querySelector(':scope > .i18n-label');
  if (!label) {
    label = document.createElement('span');
    label.className = 'i18n-label';
    el.appendChild(label);
  }
  label.textContent = value;
}

const BINDINGS = [
  ['data-i18n', (el, v) => setText(el, v)],
  ['data-i18n-title', (el, v) => el.setAttribute('title', v)],
  ['data-i18n-placeholder', (el, v) => el.setAttribute('placeholder', v)],
  ['data-i18n-aria', (el, v) => el.setAttribute('aria-label', v)],
  ['data-i18n-aria-label', (el, v) => el.setAttribute('aria-label', v)]
];

export function applyDomTranslations(rootEl) {
  if (typeof document === 'undefined') return;
  const root = rootEl || document;
  for (const [attr, apply] of BINDINGS) {
    const nodes = Array.from(root.querySelectorAll(`[${attr}]`));
    if (root.hasAttribute && root.hasAttribute(attr)) nodes.unshift(root);
    for (const el of nodes) {
      const key = el.getAttribute(attr);
      // Kunci tak dikenal: biarkan isi HTML bawaan.
      if (has(key)) apply(el, t(key));
    }
  }
}

function render() {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('lang', currentLang);
  applyDomTranslations(document);
}

export function setLang(lang) {
  const next = LANGS.includes(lang) ? lang : 'id';
  const changed = next !== currentLang;
  currentLang = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch (_) { /* mode privat: cukup di memori */ }
  render();
  if (changed && typeof document !== 'undefined') {
    document.dispatchEvent(new CustomEvent(DOM_EVENT, { detail: { lang: next } }));
  }
  return currentLang;
}

export function initI18n() {
  currentLang = readStoredLang();
  render();
  return currentLang;
}
