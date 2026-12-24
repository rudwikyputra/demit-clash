# 0003. Visual 3D pake three.js, model dibikin dari bentuk dasar

**Konteks.** Wik minta visual agak 3D yang punya tekstur dan kedalaman, tetep ringan di HP.
**Keputusan.** three.js dengan material kartun. Semua karakter dan latar dirakit dari bentuk dasar di kode, satu atlas tekstur digambar di kanvas, potongannya digabung per bagian badan. Kamera tetap (nggak bisa diputar), pindah sisi buat pemain hantu. HP bar dan angka digambar di kanvas 2D terpisah.
**Ditolak.** Gambar 2D di panggung 3D (kurang berasa 3D), model dari file GLB (belum punya asetnya), bloom/point sprite (pelajaran Gasspol: berat dan layar item di sebagian desktop).
**Konsekuensi.** Menggantikan gambar SVG versi 1 (ADR 0001 soal canvas 2D). Satu file HTML sekitar 1,4 MB.
