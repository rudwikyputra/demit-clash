# 0006. Visual lebih 3D: bahan halus, cahaya lembut, lapangan jadi panggung

**Konteks.** Wik minta visual yang lebih 3D dan lebih smooth. Versi sebelumnya pake warna kartun bertingkat, garis tepi, dan kamera yang hampir dari atas.
**Keputusan.** Masih dirakit dari bentuk dasar (ADR 0003), tapi: bentuknya lebih halus, `MeshStandardMaterial` dengan pantulan dari warna langit dan cahaya tepi per kubu, bayangan celah dibakar ke warna titik, kamera lebih rebah, lapangan jadi panggung batu. Gerak serang punya ancang-ancang dan beda tiap gaya senjata (`src/ui/three/pose.ts`), hitungannya di `motion.ts` biar bisa di-test. Model disimpen dan dipake ulang.
**Ditolak.** Model GLB (belum ada asetnya), bloom (berat), garis tepi kartun (bikin keliatan datar).
**Konsekuensi.** Sekitar 250-330 ribu segitiga per gambar; mode hemat matiin bayangan. `npm run preview` bikin halaman buat nilai tampilan tanpa nyentuh game.

**Tambahan.** Wik minta karakter lebih realistis. Contoh pertama (Hansip, Kuntilanak) dipahat dari bentuk jarak (`src/ui/three/sculpt/`): proporsi orang, muka dan baju detail, sekitar 120 ribu segitiga per karakter dan sekitar 1 detik buat mahat. Baru dipake di halaman pratinjau; sebelum masuk perang harus diringanin.
