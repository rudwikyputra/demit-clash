# 0009. Gaya karakter "nyata", satu file model

**Konteks.** Wik minta karakter lebih realistis (proporsi orang, baju berkerut, motif kain), tetep digambar three.js, bukan gambar tempel.
**Keputusan.**
- Badan dirakit ulang di `src/ui/three/nyata/` dengan proporsi orang. Barang, atribut, hewan, jebakan, dan benda dipake lagi dari rancangan lama lewat `nyata/fit.ts`.
- Satu file model (`nyata/cast.bin`, sekitar 7.500 segitiga per karakter) buat mode battle dan adventure. Dua file lama dan garis tepi dicopot.
- Latar kampung malam (`src/ui/nyata/kampung.ts`) dipake di adventure dunia Nusantara, dicerminin buat kubu hantu. Dunia Jepang dan Eropa masih latar lama.
- Lobi dan layar pembuka pake diorama (`nyata/title.ts`), logonya gambar baru.
- Ciri fusion yang berupa senjata disandang di punggung, biar nggak ngambang di tangan yang lagi berpose.
**Ditolak.** Gambar 2,5D (Wik milih tetep three.js). Dua tingkat detail (file jadi dobel).
**Konsekuensi.** Waktu rame, adventure nggambar lebih banyak segitiga daripada sebelumnya (7.500 lawan 3.500 per karakter); perlu dicek di HP. Menggantikan bagian "panggangan ringan" di 0007.
