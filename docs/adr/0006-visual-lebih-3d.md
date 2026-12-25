# 0006. Visual lebih 3D: bahan halus, cahaya lembut, lapangan jadi panggung

**Konteks.** Wik minta visual yang lebih 3D dan lebih smooth. Versi sebelumnya pake warna kartun bertingkat, garis tepi, dan kamera yang hampir dari atas.
**Keputusan.** Masih dirakit dari bentuk dasar (ADR 0003), tapi: bentuknya lebih halus, `MeshStandardMaterial` dengan pantulan dari warna langit dan cahaya tepi per kubu, bayangan celah dibakar ke warna titik, kamera lebih rebah, lapangan jadi panggung batu. Gerak serang punya ancang-ancang dan beda tiap gaya senjata (`src/ui/three/pose.ts`), hitungannya di `motion.ts` biar bisa di-test. Model disimpen dan dipake ulang.
**Ditolak.** Model GLB (belum ada asetnya), bloom (berat), garis tepi kartun (bikin keliatan datar).
**Konsekuensi.** Sekitar 250-330 ribu segitiga per gambar; mode hemat matiin bayangan. `npm run preview` bikin halaman buat nilai tampilan tanpa nyentuh game.

**Tambahan: karakter gaya Gasspol.** Wik minta karakter lebih realistis kayak pembalap Gasspol, tapi lebih ringan. Cara Gasspol (bentuk jarak dilebur, mata berlapis, bayangan celah, lampu tepi) dipake ulang di `src/ui/three/clay/`:

- 32 karakter ditulis sebagai rancangan (`cast-*.ts`), terus "dipanggang" di komputer pengembang (`npm run bake`) jadi `cast.bin`: disederhanain pake meshoptimizer dan dipadetin. HP pemain nggak perlu mahat.
- Ringannya: sekitar 7.500 segitiga per karakter, satu jaring bertulang (sekali gambar), bahan `MeshStandardMaterial` (bukan Physical, tanpa bulu berlapis).
- Harganya: `cast.bin` sekitar 1,8 MB, jadi halaman game nambah sekitar 2,5 MB. Kalau rancangan diubah, wajib `npm run bake` (ada test yang ngingetin).
- Dependensi baru: `fflate` (buka mampatan) dan `meshoptimizer` (cuma buat memanggang).
- Contoh pahatan pertama (`sculpt/`) dibuang. Wik setuju dipasang (25 Des), jadi ini bawaan game; model boneka lama masih ada buat bandingin di pratinjau (`Stage.setSculpted`).
## Tambahan: arena ngambang dan karakter lebih menonjol

- Konteks: Wik ngasih referensi auto battle 3D dan paling peduli sama tampilan karakter di papan.
- Keputusan: lapangan jadi panggung batu ngambang berukir (motif sendiri tiap dunia), karakter pake proporsi kepala besar, garis tepi (grafis tinggi aja), lampu isi dari kamera, dan pasukan sendiri serong ke tengah waktu diam. Cahaya pendar pake sprite, bukan efek pasca-proses, biar enteng di HP.
- Alternatif yang ditolak: bloom pasca-proses (berat dan nggak bisa dites di sini); pasukan sendiri ngadep kamera (Wik minta ngadep lawan).
- Konsekuensi: tiap bidak digambar dua kali di grafis tinggi. Belum dites di HP asli.

## Tambahan: lapangan kampung dan layar mendatar

- Konteks: Wik minta karakter dan papan lebih kecil, 7 kolom, layar mendatar, dan lapangan yang nyatu sama sekitarnya.
- Keputusan: panggung ngambang diganti lapangan tanah berkapur di tengah kampung (versi tiap dunia), kamera dipasang biar seluruh lapangan muat di antara tombol, dan HP yang dipegang tegak diputar lewat CSS (koordinat sentuhan ikut diputar).
- Alternatif yang ditolak: cuma ngandelin kunci orientasi browser (nggak jalan tanpa layar penuh, dan sering ditolak di halaman yang disematkan).
- Konsekuensi: menggantikan arena ngambang di atas. `COLS` jadi 7, `PROTOCOL` jadi 2. Susunan tombol belum dilihat di browser asli.
