# 0007. Mode adventure: aturan sendiri, gambar numpang

**Konteks.** Wik minta mode jaga markas lima baris di samping perang babak. Waktunya jalan terus, posisi musuh nggak per petak, dan di layar bisa ada puluhan karakter.
**Keputusan.**
- Aturannya di `src/engine/adventure/`, terpisah dari `battle.ts`. Yang dipake bareng cuma data karakter (`units.ts`) dan profil. Acaknya pake bibit, jadi bisa di-test dan disimulasiin.
- Layarnya di `src/ui/adventure/`, nyambung ke `main.ts` lewat satu objek ketergantungan (pola yang sama kayak `lobby.ts`).
- Mesin gambarnya cuma satu: `Stage.lend()` minjemin WebGL, bahan, dan cahaya ke `SiegeStage`. Dua mode nggak pernah gambar barengan.
- Karakter di mode ini pake panggangan ringan (`cast-ringan.bin`, sekitar 3.500 segitiga) biar enteng waktu rame.
**Ditolak.** Nambahin mode ini ke `battle.ts` (aturan petak dan gilirannya beda, bakal penuh pengecualian). Bikin kanvas WebGL kedua (boros memori di HP).
**Konsekuensi.** Kemampuan karakter ditulis dua kali, sekali tiap mode. Karakter baru harus dikasih angka di `guards.ts` juga. Halaman game nambah sekitar 1,3 MB.
