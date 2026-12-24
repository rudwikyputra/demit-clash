# 0001. TypeScript polos + canvas, keluar jadi satu file HTML

**Konteks.** Harus enak dimainin di browser HP, gampang dibagi lewat link.
**Keputusan.** TypeScript strict tanpa framework, di-build pake esbuild jadi satu HTML. (Gambar versi 1: canvas 2D; diganti di ADR 0003.)
**Ditolak.** Phaser/engine game (kegedean buat papan 5x6), render SVG langsung (berat di HP), Three.js (visualnya 2D).
**Konsekuensi.** Animasi karakter cuma gerak badan (belum animasi per anggota tubuh).
