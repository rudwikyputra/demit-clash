# 0008. Musik dikarang program, bukan rekaman

**Konteks.** Wik bilang musiknya kayak kaset rusak dan minta musik yang ngikutin gelombang. Dua lagu lama cuma rekaman yang muter ulang, dan makan 3,4 MB di halaman.
**Keputusan.** `src/ui/score/`: `compose.ts` ngarang satu birama demi satu birama dari bibit acak (tema per dunia bergantian sama kalimat baru), `instruments.ts` ngerakit bunyi alat musiknya sekali di awal, `player.ts` ngejadwalin ke WebAudio. Suasananya lima tingkat (`Energy` 0 sampai 4) dari `energy.ts`; naik di ketukan berikutnya lewat gulungan drum, turun nunggu tenang 5 detik.
**Ditolak.** Rekaman per lapisan yang ditumpuk (ukuran halaman bengkak, dan tetep ngulang). Lagu berlisensi lain (nggak bisa ngikutin gelombang).
**Konsekuensi.** Karangan dan alat musiknya murni angka, jadi bisa dites, tapi enak nggaknya cuma bisa dinilai telinga. HP kerja sebentar buat ngerakit alat musik pas suara pertama nyala.
