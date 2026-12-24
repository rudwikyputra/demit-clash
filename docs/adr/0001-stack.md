# 0001. TypeScript polos + canvas, keluar jadi satu file HTML

**Konteks.** Harus enak dimainin di browser HP, gampang dibagi lewat link.
**Keputusan.** TypeScript strict tanpa framework, canvas 2D, gambar SVG di-raster sekali pas mulai, di-build pake esbuild jadi satu HTML.
**Ditolak.** Phaser/engine game (kegedean buat papan 5x6), render SVG langsung (berat di HP), Three.js (visualnya 2D).
**Konsekuensi.** Animasi karakter cuma gerak badan (belum animasi per anggota tubuh).
