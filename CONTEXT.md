# Glosarium

| Istilah | Di kode | Arti |
|---|---|---|
| Kubu | `Side` (`hantu`, `penjaga`) | Pihak yang main |
| Karakter / bidak | `UnitKind`, `Fighter` | Jenis karakter / bidak yang lagi perang |
| Susunan | `Army` | Daftar bidak dan petaknya sebelum perang |
| Petak | `Cell` (`col` 0-4, `row` 0-5) | Tempat berdiri. Row 0-2 hantu, 3-5 penjaga |
| Barisan | `Line` (`depan`, `tengah`, `belakang`) | Jarak dari garis tengah |
| Slot | `slots` | Jatah pasukan, total 5 |
| Fusion | `fuse`, `mate`, `specOf` | Gabung dua karakter sekubu jadi satu yang makan 2 slot. `kind` badannya, `mate` bahan keduanya |
| Kemampuan | `Ability` | Jurus bawaan karakter, kebawa waktu fusion |
| Jarak serang | `range`, `distance` | Petak lurus (nggak serong) dari bidak ke sasaran |
| Jurus | `SkillKind` | Skill pemain, 8 macam, dibawa 3 |
| Babak | `round` | Satu kali perang sampai salah satu kubu abis |
| Nyawa | `lives` | 3 per kubu |
| Pertandingan | `Match` | Babak-babak sampai salah satu kubu nyawanya abis |
| Profil | `Profile` | Kemajuan pemain: level, bintang, poin, karakter dibeli, jurus |
| Bintang | `stars` | 3 bintang naik satu level |
| Dunia | `World`, `Origin` | Peta + penghuni: Nusantara, Jepang, Eropa |
| Karakter bawaan | `STARTERS` | 6 per kubu yang udah dipunya; sisanya dibeli |
| Upgrade | `ranks`, `rank` | Level karakter 1-5 yang dibeli pake poin |
| Main bareng | `Duel` | Pertandingan dua pemain dari dua HP |
| Normal | `adventure` | Mode utama di lobi: petualangan jaga markas |
| Battle | `showDuelPick` | Mode duel susun pasukan lawan bot |
| Catatan main | `Hit`, `Stats` | Satu pertandingan atau level yang dimulai di versi web: waktu, mode, nama, IP, negara |
| Ruang | `code` | 4 huruf buat nyambungin dua HP |
| Relay | `RELAY` | Server Cloudflare yang cuma nerusin pesan antar dua HP |
| Adventure | `src/engine/adventure`, `Saga` | Mode jaga markas. `Saga` = bintang per level, per kubu |
| Jaga markas | `Siege` | Satu kali main satu level adventure |
| Penjaga lapangan | `Guard` | Karakter pemain yang ditaruh di lapangan (kubunya bisa hantu atau penjaga) |
| Penyerang | `Raider` | Musuh yang dateng dari kanan |
| Power | `power`, `Drop` | Duit di lapangan buat naruh karakter. Jatuh sendiri (kendi / bola arwah) atau dari penghasil |
| Penghasil power | `ProducerKind` (`jamu`, `jenglot`) | Mbok Jamu dan Jenglot, cuma ada di adventure. Bisa dilebur ke karakter lain, powernya tetep keluar (`makersIn`) |
| Penyelamat | `Rescue` | Gerobak sayur / keranda terbang di ujung tiap baris, sekali pake |
| Gelombang | `waves`, `big` | Rombongan penyerang; yang besar ditandain bendera |
| Markas | `Base` | Bangunan yang dijaga di kiri |
| Pasukan | `deck` | Kartu karakter yang dibawa ke satu level |
| Bahan fusion | `recipe` | Semua karakter yang udah dilebur ke satu badan di petualangan, maksimal 10 |
| Evolusi | `tier` | Tingkat hasil fusion: Jagoan (2), Sakti (4), Legenda (6) |
| Jurus evolusi | `SKILLS`, `picks` | Satu dari dua yang dipilih pemain tiap evolusi |
| Jenis skill | `SkillType`, `typeOf` | Pengelompokan skill bawaan karakter: bakar, sebar, beku, gerak, kuat, gaib. Diturunin dari `Ability`, bukan sistem sendiri |
| Skill gabungan | `REACTIONS` | Efek dari dua jenis skill terbanyak di satu badan |
| Resep rahasia | `SECRETS` | Pasangan atau trio tertentu yang punya nama dan bonus |
| Buku resep | `Profile.recipes`, `createBook` | Skill gabungan dan resep rahasia yang udah pernah ketemu |
| Racikan | `encodeBrew`, `Profile.brews` | Badan hasil fusion yang dicatet, dinilai, dan bisa dibagiin jadi kode |
| Jurus besar | `BLASTS`, `castOf` | Serangan sebaris, tiga baris, atau selapangan |
| Penguat | `BoostKind`, `BOOST` | Nggak nyerang; peluru temen yang lewat jadi lebih kuat |
| Penembak | `ShooterKind` | Karakter khusus yang serangannya nyampe ujung baris |
| Karakter khusus | `ExtraKind`, `EXTRAS` | Cuma ada di petualangan: penusuk, penembak, penguat, jebakan, tunggangan |
| Jebakan | `TrapKind` | Nggak ngalangin dan nggak bisa diserang, kerja pas keinjek |
| Tunggangan | `MountKind`, `mount` | Maung, Naga Jawa, Buaya Putih, Naga Siluman; bisa sendiri atau dinaikin |
| Perlengkapan | `trimFor`, `Dress` | Yang nongol di badan tiap naik level atau evolusi |
| Suasana | `Energy` | Seberapa genting keadaan (0 sampai 4), dipake musik |
| Batas fusion | `Level.fusionCap` | Paling banyak fusion di satu badan di level itu: 2 di level 1, 12 di level 30 |
| Musuh gabung | `ritual`, `Raider.fused` | Dua penyerang yang nyatu di tengah level; tumbangin salah satunya pas ritual biar batal |
| Aturan dunia | `WorldRule`, `RULES` | Mati Lampu, Badai Salju, Bulan Purnama; mulai dari level 7 |
| Jago / loyo | `affinity` | Jenis skill yang serangannya +30% atau -35% di satu dunia |
| Babak bos | `BOSSES`, `Raider.phase` | Jurus bos yang ganti tiap darahnya lewat dua pertiga dan sepertiga |
| Pemburu gabungan | `GuardSpec.hunter` | Mang Layangan dan Nenek Gayung: ngincer musuh yang gabung |
| Slot kartu | `Profile.slots` | Kartu tambahan yang dibeli pake poin, maksimal 3 |
