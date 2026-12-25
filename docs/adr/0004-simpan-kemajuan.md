# 0004: Kemajuan pemain disimpen di HP dan akun Claude

Konteks: ada level, poin, dan karakter yang dibeli; kalau ilang pemain ngulang dari nol. Halaman jalan di dalam Claude, belum ada server.

Keputusan: `localStorage` sebagai salinan utama, ditambah dokumen pribadi `data/users/<id>/profile` (capability `db` dan `user`) kalau tersedia. Yang `updated`-nya paling baru menang.

Ditolak: cuma `localStorage` (ilang waktu ganti HP atau data dibersihin); server sendiri (belum perlu).

Konsekuensi: aturan kemajuan tetap murni di `src/engine/progress.ts`; `src/ui/store.ts` satu-satunya yang tau tempat nyimpennya. Data ini bisa diubah pemain sendiri, jadi nggak boleh dipake buat peringkat online.
