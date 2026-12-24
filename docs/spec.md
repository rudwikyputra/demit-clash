# Spec versi pertama

## Dari Wik
- Auto battle dua kubu: hantu Nusantara vs penjaga kampung, bisa pilih dua-duanya.
- Visual 2D rame (deket Plants vs Zombies), lapangan rata tanpa kotak-kotak.
- Fusion makan slot: 5 karakter jadi 4, tapi lebih kuat.
- Tiap karakter punya barisan sendiri (Ketapel belakang, Hansip/satpam depan).
- Kolomnya nggak ada lawan: geser ke kolom sebelah. Satu petak satu karakter.
- Pasukan abis kalah babak, reset tiap babak, 3 kali kalah gugur. 1-2 jurus. Lawan bot dulu, online nyusul.

## Keputusan yang diambil agent (belum dikonfirmasi Wik)
- Barisan karakter selain Ketapel dan Hansip.
- Kalau geser ketutup temen: nunggu 1,2 detik, baru nyelip serong lewat baris sebelah.
- Angka HP/damage/jarak (`src/engine/units.ts`), disetel lewat `npm run balance`.
- Boleh taruh karakter yang sama lebih dari satu.
- Fusion bisa langsung ditaruh dari bangku (bayar 2 slot) atau digabung di lapangan.
- Susunan lawan disembunyiin sampai perang mulai.
- Susunan pemain disimpan antar babak (HP balik penuh).
- Jurus ketiganya dipasang semua: Beku 4, Tameng 3, Meteor 6 energi. Waktu melambat pas ngebidik.
- Biar babak pasti kelar: damage naik setelah 30 detik, darah terkuras setelah 45 detik.

## Di luar scope
Online multiplayer, akun, level/progres.

## Versi 2 (permintaan Wik, 25 Des)
- Musik dan suara latar; efek jurus lebih heboh.
- Semua karakter sekubu bisa di-fusion, ada efek waktu gabung.
- Pemain hantu ada di posisi bawah (kamera pindah).
- Jalan lebih halus; karakter baru tiap kubu (Bakso, Silat, Banaspati, Sundel Bolong).
- Visual three.js agak 3D, bertekstur, tanpa putar 360.
- Karakter bisa ditarik ke lapangan.

### Keputusan yang diambil agent di versi 2 (belum dikonfirmasi Wik)
- Fusion: badan dan barisan ikut karakter yang di lapangan, kemampuan dua-duanya, 2 slot, nggak bisa fusion dua kali. Lima pasangan punya nama dan jurus tambahan.
- Tarik ke atas temen = fusion; tarik ke luar lapangan = buang.
- Musik dan efek dibikin di WebAudio (tanpa file).
- Grafis "hemat" (tanpa bayangan dan garis tepi) nyala sendiri kalau HP keteteran.
- Lawan bot nggak diubah gayanya.
