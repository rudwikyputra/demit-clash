# 0009: Penghitung main pake Worker sendiri

**Konteks.** Wik mau tau berapa kali game dimainin dan dari IP mana, plus nama pemainnya. Gamenya halaman statis di GitHub Pages, jadi butuh server kecil buat nyatet.

**Keputusan.**
- Worker `demit-clash-stats` (`cloudflare/`), nyimpen di satu Durable Object SQLite (plan gratis).
- Yang dicatet: tiap pertandingan atau level dimulai (waktu, mode, nama, IP, negara). Nama boleh dilewatin. Pemberitahuan ditampilin sebelum catatan pertama.
- IP dan nama dihapus setelah 30 hari, angka totalnya disimpen terus. "Jumlah pemain" dihitung dari tanda di HP, bukan dari ID yang disimpen di server.
- Datanya cuma kebuka pake Secret `STATS_KEY`, lewat halaman di alamat Worker-nya. Nggak ada di repo dan nggak ada di game.
- Kirimannya nggak ditungguin: offline atau Worker mati, game tetep jalan.

**Alternatif yang ditolak.**
- Numpang relay Gasspol: nggak perlu pasang baru, tapi data dan risiko dua game jadi satu.
- Layanan analitik pihak ketiga: biasanya nggak nunjukin IP, dan data pemain pindah ke orang lain.

**Konsekuensi.**
- Catatan bisa dipalsuin orang yang niat (kirim langsung ke Worker), jadi angkanya buat perkiraan. Dibatesin 20 catatan per IP per menit.
- Main sebelum Worker dipasang nggak kehitung.
