# SnapLoop Booth

Photobooth web lintas platform (PWA, 100% client-side, tanpa build).

## Fitur
Layout strip/grid/polaroid, timer dan burst, retake per slot, filter dan slider, bingkai, stiker SVG, teks, doodle, ekspor PNG/JPG/WebP/cetak/thermal/live video, share, riwayat lokal, tema, bahasa ID/EN.

## Perubahan v1.1
- Perbaikan layar gelap akibat penanganan class `.hidden`.
- UI landing dan modal gate dirapikan; editor dua kolom di desktop.
- Lebar thermal eksplisit: 58 mm (384 px) dan 80 mm (576 px).
- Cache service worker `v1.1.0`; halaman HTML diambil dari jaringan lebih dulu.
- Gate anti-bot 3 tahap.

## GitHub Pages vs Netlify
Keduanya menyediakan HTTPS, jadi kamera bisa dipakai. GitHub Pages cukup untuk app statis ini. Netlify menambah header kustom dari `netlify.toml` (GitHub Pages tidak membacanya).

Badge **Offline PWA** berarti app mendukung mode offline setelah dibuka online minimal sekali. Bukan berarti kamu sedang offline.

## Deploy GitHub Pages
Push ke `main`, lalu Settings > Pages > Deploy from a branch > `main` / `(root)`.

## Deploy Netlify (gratis)
Add new site > Import an existing project > pilih repo. Build command kosong, publish `.`.

## Izin kamera (wajib HTTPS atau localhost)
- Android Chrome: ikon di kiri alamat > Izin > Kamera > Izinkan.
- iPhone Safari: Pengaturan > Safari > Kamera > Izinkan.
- Windows: Settings > Privacy > Camera, lalu izinkan di browser.
- macOS: System Settings > Privacy & Security > Camera, aktifkan browsernya.

Tes lokal: `python -m http.server 8080`, buka `http://localhost:8080`.

## Checklist QA
- [ ] Console bebas error `does not provide an export named` atau 404 modul.
- [ ] Semua ID di Master Contract ada di `index.html`.
- [ ] Gate, kamera, burst, retake slot, dan galeri jalan.
- [ ] Kunci state `layoutId`, `aspectRatio`, `filterId`, `adjustments`, `frameId`, `frameColor`, `selectedSlot` sama dengan `state.js`/`editor.js`.
- [ ] Format `png/jpg/webp` dan ID preset cetak sama dengan `export.js`/`config.js`.
- [ ] Semua tombol ekspor menghasilkan file; PWA bisa di-install dan jalan offline.
