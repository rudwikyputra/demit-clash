# 0010: Mode Normal digambar kartun 2D

**Konteks.** Wik mau karakter yang detail dan beda beda (badan, muka, baju), bukan boneka bulat. Model 3D yang dipanggang nggak sampai ke situ.

**Keputusan.**
- Lapangan mode Normal digambar di kanvas 2D (`src/ui/toon/`) pakai gambar kartun di `src/ui/toon/gambar/`. Aturan main dan permukaan panggungnya sama kayak sebelumnya.
- Battle, lobi, foto di pop-up naik level, dan hasil di Buku Resep masih 3D.
- Gambar ikut dibungkus di satu file `index.html`.

**Konsekuensi.**
- Halaman jadi lebih berat (sekitar 13,6 MB, sebelumnya 7,4 MB).
- Gabungan fusion di papan baru nunjukin barang pasangan, hiasan tingkat, dan temen; wujud khusus baru ada buat sebagian kecil gabungan.
- Karakter baru butuh gambar; yang belum punya gambar pakai foto 3D-nya.
