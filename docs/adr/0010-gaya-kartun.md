# 0010: Game digambar kartun 2D

**Konteks.** Wik mau karakter yang detail dan beda beda (badan, muka, baju), bukan boneka bulat. Model 3D yang dipanggang nggak sampai ke situ.

**Keputusan.**
- Semua layar digambar di kanvas 2D (`src/ui/toon/`) pakai gambar kartun di `src/ui/toon/gambar/`: mode Normal (`stage.ts`), lobi dan Battle (`arena.ts`), foto tombol, naik level, dan Buku Resep. Aturan main nggak berubah.
- Model 3D (`src/ui/three/`) nggak ikut dibungkus lagi. Kodenya masih dipake halaman pratinjau lama (`npm run preview`).
- Gambar ikut dibungkus di satu file `index.html`.

**Konsekuensi.**
- Halaman sekitar 8,2 MB (versi campuran 13,6 MB, versi 3D 7,4 MB).
- Gabungan fusion nunjukin barang pasangan, hiasan tingkat, dan temen; wujud khusus baru ada buat sebagian kecil gabungan.
- Naik level karakter nggak ngubah tampilannya.
- Karakter baru butuh gambar.
