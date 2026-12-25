# 0005: Main bareng kayak Gasspol: GitHub Pages, relay Cloudflare, cadangan WebRTC

**Konteks.** Wik minta multiplayer yang bisa dimainin siapa aja tanpa akun, "sistemnya sama kayak game Gasspol". Halaman di Claude nggak boleh nyambung ke luar, jadi main bareng butuh game-nya dipasang di web biasa.

**Keputusan.**
- Halaman di GitHub Pages (`.github/workflows/pages.yml`), sama kayak Gasspol. Di plan gratis repo-nya harus publik.
- Relay-nya numpang relay Gasspol yang udah jalan (`src/online/config.ts`). Relay itu cuma nerusin pesan per kode ruang 4 huruf dan cuma nerima halaman dari `https://rudwikyputra.github.io`, jadi nggak ada server baru yang dipasang.
- Kalau relay nggak nyaut, dua HP nyambung langsung (WebRTC), dikenalin server umum PeerJS. Link undangannya dikasih `via=p2p`.
- Aturan game jalan di dua HP sekaligus (engine-nya deterministik). Yang dikirim cuma susunan pasukan, jurus, dan sampai tick berapa waktu udah jalan. HP yang bikin ruang megang jam dan penentu hasil (`src/online/duel.ts`).
- Menang atau kalah online nggak ngubah bintang dan poin, biar nggak bisa dipanen dari dua HP sendiri.

**Alternatif yang ditolak.**
- Fitur `room` di halaman Claude: tanpa server, tapi semua pemain harus punya akun Claude.
- Ngirim posisi semua bidak 20 kali sedetik (cara Gasspol buat balapan): di sini nggak perlu, engine-nya bisa diulang persis.
- Relay sendiri buat game ini: kodenya kembar sama punya Gasspol, nambah satu yang harus dipasang dan dirawat. Kalau mau dipisah nanti, salin `cloudflare/` dari repo Gasspol, pasang, ganti alamat di `config.ts`.
- Game dan relay sekalian di Cloudflare: repo bisa tetep privat, tapi beda dari Gasspol. Masih bisa dipilih kalau repo nggak mau dibuka.

**Konsekuensi.**
- Jatah gratis relay (100.000 request per hari, 20 pesan dihitung 1) kebagi sama Gasspol. Satu HP host ngirim kira-kira 10 pesan per detik waktu perang.
- Kalau relay Gasspol diubah bentuk pesannya, game ini ikut kena.
- Host yang jujur dipercaya: ini main bareng temen, bukan pertandingan resmi. Tamu di mode "Koleksi sendiri" juga dipercaya soal level karakternya.
- Kalau HP host layarnya mati lebih dari 45 detik, pertandingan dianggap putus.
- Dua HP harus buka versi yang sama (`PROTOCOL` di `duel.ts`).
