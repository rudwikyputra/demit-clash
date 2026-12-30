# Statistik main

Halaman statistik: `https://demit-clash-stats.wiky-01-oke.workers.dev`. Selama Worker-nya belum dipasang, game jalan seperti biasa dan nggak ada yang kehitung.

## Pasang sekali (pemilik repo)
1. Cloudflare dashboard, Workers & Pages, **Create**, **Import a repository**, pilih `demit-clash`.
2. Nama project harus `demit-clash-stats`, **Root directory** `cloudflare`, deploy command `npx wrangler deploy`. Build dari branch selain `main` dimatiin.
3. Setelah deploy: project itu, Settings, Variables and Secrets, tambah **Secret** bernama `STATS_KEY`. Isinya teks acak minimal 12 karakter, bikin sendiri. Jangan ditulis di repo atau dikirim lewat chat.

Setelah itu tiap merge ke `main` masang ulang Worker-nya sendiri.

Kalau alamat Worker-nya beda dari yang di atas, ganti `STATS` di `src/online/config.ts`.

## Lihat angkanya
Buka halaman statistik, masukin `STATS_KEY`, pencet **Lihat**. Isinya: total main, jumlah HP yang pernah main, per mode, per hari, per IP, dan 200 main terakhir. Waktunya WIB.
