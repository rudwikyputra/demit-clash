# Spec versi pertama

## Dari Wik
- Auto battle dua kubu: hantu Nusantara vs penjaga kampung, bisa pilih dua-duanya.
- Visual 2D rame (deket Plants vs Zombies), lapangan rata tanpa kotak-kotak.
- Fusion makan slot: 5 karakter jadi 4, tapi lebih kuat.
- Tiap karakter punya barisan sendiri (Ketapel belakang, Hansip/satpam depan).
- Kolomnya nggak ada lawan: geser ke kolom sebelah. Satu petak satu karakter.
- Pasukan abis kalah babak, reset tiap babak, 3 kali kalah gugur. 1-2 jurus. Lawan bot dulu, online nyusul.

## Keputusan yang diambil agent (belum dikonfirmasi Wik)
- Barisan karakter selain Ketapel dan Hansip.
- Kalau geser ketutup temen: nunggu 1,2 detik, baru nyelip serong lewat baris sebelah.
- Angka HP/damage/jarak (`src/engine/units.ts`), disetel lewat `npm run balance`.
- Boleh taruh karakter yang sama lebih dari satu.
- Fusion bisa langsung ditaruh dari bangku (bayar 2 slot) atau digabung di lapangan.
- Susunan lawan disembunyiin sampai perang mulai.
- Susunan pemain disimpan antar babak (HP balik penuh).
- Jurus ketiganya dipasang semua: Beku 4, Tameng 3, Meteor 6 energi. Waktu melambat pas ngebidik.
- Biar babak pasti kelar: damage naik setelah 30 detik, darah terkuras setelah 45 detik.

## Di luar scope
Online multiplayer, akun. (Level dan progres masuk di versi 3.)

## Versi 2 (permintaan Wik, 25 Des)
- Musik dan suara latar; efek jurus lebih heboh.
- Semua karakter sekubu bisa di-fusion, ada efek waktu gabung.
- Pemain hantu ada di posisi bawah (kamera pindah).
- Jalan lebih halus; karakter baru tiap kubu (Bakso, Silat, Banaspati, Sundel Bolong).
- Visual three.js 3D: bahan halus, lapangan berbentuk panggung batu, tanpa putar 360.
- Karakter bisa ditarik ke lapangan.

### Keputusan yang diambil agent di versi 2 (belum dikonfirmasi Wik)
- Fusion: badan dan barisan ikut karakter yang di lapangan, kemampuan dua-duanya, 2 slot, nggak bisa fusion dua kali. Lima pasangan punya nama dan jurus tambahan.
- Tarik ke atas temen = fusion; tarik ke luar lapangan = buang.
- Musik dan efek dibikin di WebAudio (tanpa file).
- Grafis "hemat" (tanpa bayangan) nyala sendiri kalau HP keteteran.
- Lawan bot nggak diubah gayanya.

## Versi 3 (permintaan Wik, 25 Des)
- Bidak sendiri ngadep musuh, ukurannya dikecilin.
- Menang dapet bintang, kalah ilang bintang; cukup bintang naik level, bisa turun juga.
- Kesulitan naik seiring level. Poin buat beli karakter baru.
- Di level tertentu ganti map dan ganti musuh (hantu Indonesia, lalu Jepang, Eropa, dst).
- Karakter diperbanyak buat dua tim. Jurus banyak, tapi cuma 3 yang dibawa per pertandingan.

### Angka dan keputusan yang diambil agent (belum dikonfirmasi Wik)
- Satu "pertandingan" = sampai salah satu kubu kalah 3 babak. Bintang dihitung per pertandingan, bukan per babak.
- Menang +1 bintang (+2 kalau nyawa utuh), kalah -1. 3 bintang naik level. Kalah waktu 0 bintang turun level (jadi 2 bintang); level 1 nggak bisa turun.
- Nyerah di tengah pertandingan ilang 1 bintang, tanpa poin.
- Poin: menang 100 + 20 per level di atas 1, kalah 30.
- Harga: karakter Nusantara 200, Jepang 400, Eropa 600. Per kubu: 6 bawaan + 2 Nusantara + 4 Jepang + 4 Eropa. Karakter berbayar disetel sedikit lebih kuat.
- Dunia: level 1-3 Kampung Nusantara, 4-6 Negeri Yokai, 7 ke atas Kastil Eropa. Lawan cuma pake penghuni dunia itu. Karakter suatu dunia bisa dibeli setelah pernah nyampe levelnya.
- Kesulitan (`difficulty` di `progress.ts`): darah dan damage bot 0,83x di level 1, naik 0,025 per level sampai 1,3x; bot makin sering fusion dan lempar jurus. Di dunia Yokai dan Eropa bot bawa 3 jurus acak.
- 8 jurus: Beku 4, Tameng 3, Meteor 6, Petir 4, Obat 4, Ngebut 4, Api 5, Angin 3. Semua kebuka dari awal; dipilih sebelum babak pertama.
- Karakter yang dibeli berlaku buat dua kubu dalam satu profil.
- Kemajuan disimpen di HP (localStorage) dan di data pribadi akun Claude kalau tersedia. Kalau dua-duanya berubah sendiri-sendiri, digabung (ambil yang paling maju, karakter belian disatuin).
- Level dan jurus dikunci selama satu pertandingan. Pertandingan yang belum kelar dilanjutin waktu halaman dibuka lagi; babak yang keputus diulang.

## Versi 4 (permintaan Wik, 25 Des, abis nyoba versi 3)
- Siapin multiplayer. (Dibikin di "Versi 5".)
- Bisa saling serang ke kanan, kiri, atas, bawah, nggak cuma yang sejalur.
- Jarak serang tiap karakter beda (ada yang jauh, ada yang cuma 1 petak); fusion nyesuain.
- Tiap karakter bisa di-upgrade pake poin; makin tinggi levelnya, jurusnya makin OP.
- Ganti backsound.

### Angka dan keputusan yang diambil agent (belum dikonfirmasi Wik)
- Jarak dihitung lurus per petak (serong = 2). Bidak nyerang musuh terdekat; yang belum nyampe jalan ke petak terdekat yang bisa nyerang, muter kalau ketutup. Aturan "geser kolom" versi lama diganti ini.
- Jarak: 1 (nempel), 2, 3, atau 4 petak. Fusion dapet yang paling jauh.
- "Jurus" di permintaan upgrade dibaca sebagai kemampuan bawaan karakternya, bukan 8 jurus pemain.
- Upgrade Lv 1-5, harga 150 x level sekarang (total 1500 per karakter). Tiap level darah dan damage +8%, kemampuan +25% (Lv 5 = 2x). Fusion pake rata-rata level dua bahannya.
- Bot: level upgrade naik tiap 4 level pemain; pengali darah dan damage 0,83 naik 0,02 per level sampai 1,35.
- Musik: "Familiar Roads" (nyusun) dan "Assault on Mist Castle" (perang), Tanner Helland, CC BY 4.0. Gamelan sintetis dan suara angin dicopot.

## Versi 5: main bareng (permintaan Wik, 25 Des)
- Lawan temen: siapa aja, tanpa akun.
- "Sistemnya bikin sama kaya game gaspoll."

### Keputusan yang diambil agent (belum dikonfirmasi Wik)
- Satu lawan satu. Yang bikin ruang milih kubunya dan aturannya; temennya dapet kubu lawannya.
- Aturan "Adil" (bawaan): semua karakter kebuka, semua Lv 1. "Koleksi sendiri": pake karakter dan upgrade masing-masing.
- Susunan dikirim waktu pencet "Siap" dan baru keliatan pas perang mulai.
- Online nggak ngubah bintang dan poin. Waktu perang nggak bisa di-pause, dan waktu nggak diperlambat pas ngebidik jurus.
- Jalur dan hosting: lihat [ADR 0005](adr/0005-multiplayer.md).

## Revisi tampilan (permintaan Wik, 25 Des)
- Karakter lebih kecil, papan lebih kecil, 7 kolom.
- Layar mendatar (landscape).
- Lapangan nyatu sama suasana sekitar (kampung beneran, lagi berantem sama demit di lapangan), bukan papan ngambang.
- Tombol kontrol jangan tombol standar.

### Keputusan yang diambil agent (belum dikonfirmasi Wik)
- Jumlah baris (6) dan jumlah pasukan (5 slot) tetap. Versi protokol main bareng naik jadi 2, jadi dua HP harus sama versinya.
- HP yang dipegang tegak: layarnya diputar lewat CSS. Layar yang ada kotak isian kode ruang tetap tegak.
- Tombol: ikon gambar sendiri, bangku karakter per halaman (7), jurus bulat yang cincinnya keisi sesuai energi.

## Layar pembuka dan lobi (permintaan Wik, 25 Des)
- Pas pertama masuk ada splash screen, terus lobi dulu, baru milih kubu.

### Keputusan yang diambil agent (belum dikonfirmasi Wik)
- Splash pake logo Demit Clash, sekalian nama di judul halaman. "Ketuk buat mulai" (sekalian ngebuka izin suara).
- Lobi nimpa lapangan kampung: tiga karakter tiap kubu mejeng, tombol Duel, Main bareng, Petualangan, Toko, Jurus, Cara main.
- Pertandingan lawan bot yang belum kelar nggak langsung kebuka lagi: lobi nawarin "Lanjutin duel".

## Versi 6: mode adventure (permintaan Wik, 25 Des)
- Mode baru di samping perang babak. Pemain di kiri, nahan musuh biar nggak masuk ke kampung, candi, kuil, atau kastil. Lima baris, musuh dateng dari depan di baris acak.
- Naruh karakter kapan aja selama power-nya cukup. Bisa fusion.
- Power jatuh di lapangan dan tinggal dipencet, plus ada satu karakter penghasil power.
- Fusion: taruh karakter di atas karakter yang cocok.
- Satu musuh masuk = kalah, tapi tiap baris punya satu penyelamat sekali pake.
- 10 level tiap dunia, bosnya di akhir. Poinnya dipake di toko yang udah ada.
- Pemain juga bisa jadi hantu, gantian orang-orang yang nyerang markas hantu.
- Mainnya boleh mirip game jaga-baris yang udah ada, tapi karakter, gambar, nama, dan suaranya punya sendiri.

### Angka dan keputusan yang diambil agent (belum dikonfirmasi Wik)
- Dua kubu kebuka dari awal, bintangnya kepisah. Tiga dunia, jadi 60 level.
- Penghasil power: Mbok Jamu (penjaga) dan Jenglot (hantu), harga 50, selalu ikut di luar jatah pasukan.
- Penyelamat: gerobak sayur (penjaga) dan keranda terbang (hantu). Bos cuma kena sebagian.
- Fusion dibayar per kartu; karakter pertama harus udah di lapangan. Pasangannya bebas, sama kayak mode perang.
- Bintang 3 kalau semua penyelamat utuh, 2 kalau sisa minimal 3, sisanya 1.
- Ngalahin bos dunia ikut ngebuka karakter dunia berikutnya di toko, sama kayak naik level.
- Upgrade karakter kepake. Delapan jurus pemain nggak ada di mode ini.
- Lapangan 9 petak. Ada tombol angkat karakter (sebagian power balik), kecepatan 2x, dan jeda.
- Kesulitan disetel lewat `npm run balance:adventure`, belum dari pemain beneran.
- Pintu masuknya tombol "Petualangan" di lobi.

## Versi 7: evolusi, karakter khusus, kesulitan, musik (permintaan Wik, 25 Des, abis nyoba versi 6)
- Naik level dan fusion harus keliatan jelas bedanya, jangan kayak nggak ada perubahan.
- Di petualangan, fusion bisa berkali-kali di satu karakter (5 sampai 10), tampilannya beda dan skill-nya berevolusi. Karakter yang sama juga bisa difusion.
- Karakter yang nyerang 2 petak ke depan walau petak di depannya ada temennya.
- Karakter jebakan dan karakter yang bisa ditunggangin. Buaya, harimau, naga boleh, asal masuk ke cerita.
- Narik karakter ke lapangan dibikin lebih mulus.
- Kesulitannya imbang: strategi bagus menang, asal naruh kalah.
- Musiknya jangan kayak kaset rusak: ngikutin permainan, naik pas gelombang baru, paling kenceng pas gelombang akhir.

### Angka dan keputusan yang diambil agent (belum dikonfirmasi Wik)
- Fusion mentok di 10. Evolusi di fusion ke-3 (Jagoan: nembus ke musuh di belakang), ke-6 (Sakti: nyebar ke baris sebelah), ke-10 (Legenda: jurus pamungkas tiap 9 detik). Di Duel fusion tetep sekali.
- Penghasil power cuma bisa digabung sama kembarannya; tiap fusion nambah isi power yang keluar. (Diganti di "Versi 8".)
- Tampilan level (dua mode): Lv 2 selempang, Lv 3 pelindung bahu, Lv 4 jubah, Lv 5 permata melayang. Tampilan fusion: ciri khas bahannya, badan membesar, cincin dan permata sebanyak jumlah fusion, sayap mulai evolusi 1.
- Karakter khusus (petualangan aja, gratis, kebuka abis menang level 2, 3, 5, 7, 13 di kubunya). Penjaga: Kulit Pisang, Prajurit Tombak, Mercon Bumbung, Maung, Naga Jawa. Hantu: Akar Beringin, Leak, Lubang Kubur, Buaya Putih, Naga Siluman.
- Jatah pasukan jadi maksimal 7.
- Kesulitan disetel dari dua pemain otomatis (`npm run tune:adventure`): yang mikir ditarget menang 97% di awal sampai 77% di akhir. Level 1 dan 2 sengaja longgar buat belajar. Belum dari pemain beneran.
- Musik dikarang program (ADR 0008), jadi lagu Tanner Helland dicopot. Belum didenger telinga manusia sebelum pratinjau ini.
- Kalau HP keteteran, ketajaman gambar diturunin sendiri setahap-setahap.

## Satu menu mode di lobi (permintaan Wik, 25 Des)
- "Di lobby bikin mode itu jadi 1 menu, kalau di klik baru user pilih mau mode normal atau battle, mode normal itu yang sekarang adventure, defaultnya ini."

### Keputusan yang diambil agent (belum dikonfirmasi Wik)
- Tombol "Main" di lobi buka pilihan "Normal" (berlabel Utama) dan "Battle". "Default" dibaca sebagai pilihan yang ditonjolin, bukan langsung jalan.
- "Main bareng" tetap tombol sendiri. Duel yang belum kelar dilanjutin lewat kartu Battle.

## Versi 8: penghasil power boleh fusion (permintaan Wik, 25 Des)
- Mbok Jamu dan Jenglot bisa difusion sama karakter lain, nggak cuma sama kembarannya.

### Angka dan keputusan yang diambil agent (belum dikonfirmasi Wik)
- Bisa dua arah: karakter ditaruh di atas penghasil, atau penghasil ditaruh di atas karakter. Dapet serangan pasangannya, dan powernya tetep keluar.
- Tiap penghasil di badan itu nyumbang satu jatah power. Penghasil cuma nambah darah dan jatah power, nggak nambah damage.
- Fusion sama penghasil ikut diitung ke evolusi (3, 6, 10). Penghasil polos nggak berevolusi soalnya nggak nyerang.
- Level karakter nggak turun gara-gara dilebur sama penghasil.
- Bakul jamu dan jimat Jenglot ikut nempel di badan hasil fusion.
- (Tambahan, permintaan Wik 25 Des) Mbok Jamu dan Jenglot masuk toko dan bisa di-upgrade.
  - Pilihan agent: udah punya dari awal, Lv 1-5 dengan harga sama kayak karakter lain. Tiap level darah +8% dan power keluar 10% lebih sering (12,5 detik jadi 8,9 detik di Lv 5). Perlengkapan di badannya ikut nongol.
  - Pas dilebur, level penghasil cuma ngaruh ke cepetnya power; kuatnya petarung tetep dari level petarungnya.
  - Susahnya dunia 2 dan 3 dinaikin dikit: upgrade penghasil itu untung, tapi nggak wajib.

## Versi 9: fusion yang bikin nagih (permintaan Wik, 25 Des)
- Fusion harus bikin pemain penasaran nyoba banyak campuran. Jebakan dan tunggangan ikut dipertimbangkan.
- Pemain bisa nemuin racikan yang kuat, nongol di buku resep, dan bisa diadu keunikannya sama pemain lain.
- Tempo: sambil bertahan, Wik cuma sempet 4 sampai 5 fusion. Wujud paling kuat harus kekejar.
- Hasil fusion bisa punya serangan macem-macem: banyak baris, nuklir yang ngegosongin semua musuh, sebaris beku atau kebakar, laser.
- Serangan berlipat kayak kayu bakar di PvZ: peluru yang lewat jadi ada apinya.
- Tambah karakter jarak jauh, yang ada terlalu sedikit.

### Angka dan keputusan yang diambil agent (belum dikonfirmasi Wik)
- **Elemen:** tiap karakter, jebakan, tunggangan, penguat, dan penghasil punya satu dari enam elemen. Dua elemen yang paling banyak di satu badan nyalain satu dari 15 reaksi. Makin banyak dua-duanya, makin kuat (maksimal 2,2x).
- **Resep rahasia:** 36 pasangan atau trio (18 tiap kubu) yang ngasih nama dan bonus. Yang belum ketemu keliatan siluetnya sama petunjuk. Hadiah 25 poin tiap reaksi, 40 tiap resep rahasia, plus bonus di resep ke-5, 10, 20, 30, dan semuanya. Kecatet walau levelnya kalah.
- Pas narik kartu, petak yang bakal ngasilin resep baru ditandain "?", yang udah ketemu ditulis namanya.
- **Evolusi** maju ke fusion ke-2, 4, dan 6 (tadinya 3, 6, 10). Mentoknya tetep 10. Tiap evolusi permainan berhenti dan pemain milih satu dari dua jurus: Tembus/Beruntun, Nyebar/Kebal, Pamungkas/Wibawa.
- **Tempo:** selama kartu dipegang waktu jalan 30%, dan kartu yang dilebur siap lagi 40% lebih cepet. Di simulasi dengan tempo orang (mikir 2 detik, 25% power kelewat), pemain yang niat ngeracik nyampe evolusi terakhir di 84% level.
- **Jebakan dan tunggangan:** semua yang sekubu bisa dilebur. Jebakan numpuk nambah jatah pakai; dibawa karakter jadi aktif sendiri tiap 9 sampai 30 detik. Tunggangan ketemu tunggangan nyatu, dan racikannya kebawa ke penunggangnya.
- **Jurus besar:** 10 jenis (Sapu Jagat, Sinar Laser, Lautan Api, Zaman Es, Hujan Petir, Banjir Bandang, Batu Langit, Gempa Bumi, Pasukan Arwah, Kiamat). Kebuka di evolusi kedua, jenisnya ngikutin reaksinya, keluar tiap 14 detik (9 detik kalau milih Pamungkas).
- 11 karakter lama dapet versi kecilnya tanpa fusion, tiap 20 detik: Sate, Ustaz, Miko, Alkemis, Samurai, Banaspati, Genderuwo, Yuki-onna, Kappa, Penyihir, Kitsune.
- **Kiamat (nuklir)** cuma dari dua resep trio, dan cuma pas udah Legenda: Mercon + Naga Jawa + Tukang Sate, atau Banaspati + Lubang Kubur + Naga Siluman. Ngabisin 92% darah semua musuh biasa; bos kena jauh lebih sedikit. Jedanya 42 detik (30 kalau Pamungkas), dan ditahan sampai musuhnya rame.
- **Penguat** (nggak nyerang, ditaruh di depan penembak): Obor Bambu (+60%, kebakar), Gong Kembar (peluru dobel), Kemenyan (+45%, musuh jadi rapuh), Cermin Retak (mantul ke dua baris sebelah). Bisa ditumpuk beda jenis, dan bisa dilebur ke penembaknya.
- **Penembak baru**, semuanya nyampe ujung baris: Kang Sumpit, Kang Es Dawet, Ki Dalang (tiga baris); Jerangkong, Hantu Halimun, Kuyang (tiga baris). Sama kayak karakter khusus lain: gratis, cuma di petualangan, kebuka abis menang level 4, 6, 8, 9, 11.
- **Racikan:** 24 racikan terkuat pemain kecatet otomatis dengan nilai kekuatan (dihitung di level 1 semua, biar adil). Dibagiin lewat kode pendek atau link `#racik=`; isinya cuma bahan dan jurus, tanpa akun dan tanpa server. Nama racikan selalu dibikin game, pemain nggak bisa ngetik nama sendiri.
- Semua level disetel ulang. Di simulasi yang mikir menang kira-kira 65 sampai 100%, yang naruh asal di bawah 40% mulai level 3. Belum dari pemain beneran.

## Versi 10: resep dari skill karakter (permintaan Wik, 25 Des)
- Elemen di Versi 9 kerasa dobel sama skill karakter yang udah ada. Wik milih elemennya dicopot dan resepnya lahir dari skill.

### Keputusan yang diambil agent (belum dikonfirmasi Wik)
- Skill bawaan karakter dikelompokin jadi enam jenis: Bakar, Sebar, Beku, Gerak, Kuat, Gaib. Jenisnya diturunin langsung dari kemampuan yang udah ada, jadi yang skill-nya sama pasti sejenis. Jebakan, tunggangan, penguat, dan penghasil ikut kerjanya masing-masing.
- 15 skill gabungan dari dua jenis yang beda. Nama, efek, dan nomornya tetep, jadi resep yang udah ketemu nggak ilang; bahannya yang berubah.
- Buku resep, kartu, dan perayaan penemuan nampilin karakter dan skill-nya ("Sate ngebakar + Emak ngedorong"), bukan lambang elemen.

## Versi 11: wujud fusion (permintaan Wik, 26 Des)

Fusion ngubah badannya, bukan cuma nambah hiasan.

- Orang: fusion 1 pinjem tangan dan kaki temen yang paling baru dilebur, fusion 2 ke atas pinjem seluruh badannya (kepalanya tetep). Warna dan atribut ikut jenis skill bahan yang paling banyak: mahkota (fusion 2), zirah dan sayap (fusion 4), melayang di atas pusaran (fusion 6), bola yang ngelilingin (fusion 8).
- Tunggangan gabungan: kepalanya nambah (paling banyak tiga), tumbuh sayap, dari dua gabungan bulunya ganti warna.
- Jebakan dan penguat gabungan: bendanya numpuk, plus atribut jenisnya mencuat dari tengah.
- Buku resep difoto pake susunan yang sama kayak di papan (`src/ui/adventure/wujud.ts`).

## Versi 12: musuh ikut fusion, aturan tiap dunia, jurus bos (permintaan Wik, 26 Des, mode Normal)
- Karakter, tunggangan, dan jebakan ditambah.
- Batas fusion naik ngikutin level. Sebelumnya di level tengah ke atas pemain udah bisa fusion 4 sampai 6 tingkat dan musuhnya jadi gampang banget.
- Musuh bisa fusion di tengah permainan.
- Tiap dunia punya aturan khusus yang bikin mainnya beda, termasuk karakter yang efisien dan yang nggak (tetep bisa dipake).
- Bisa beli slot kartu di toko, jumlahnya terbatas.
- Variasi fusion dan karakter hasil fusion ditambah.
- Bos terlalu gampang dan nggak punya jurus unik; jurusnya harus berubah atau berkembang sesuai darahnya.

### Angka dan keputusan yang diambil agent (belum dikonfirmasi Wik)
- **Batas fusion:** 2 di level 1, 5 di level 10, 8 di level 20, 12 di level 30. Naik tunggangan pertama nggak makan jatah.
- **Musuh gabung:** mulai level 4, dari gelombang tengah. Dua penyerang yang deketan diem 1,8 detik lalu jadi satu: darah gabungan x1,4, sakit naik, kemampuan dua-duanya, dari tiga badan tebasannya melebar. Numbangin salah satu pas itu = batal; numbangin yang udah gabung ngejatuhin power. Dunia 1 gabung 2, dunia 2 sampai 3, dunia 3 sampai 4. Makin tinggi fusion pemain, makin sering mereka gabung.
- **Penghasil power:** yang di atas 8 cuma ngasih seperempat. Di simulasi, ini sumber utama pemain jadi kebanjiran power.
- **Aturan dunia** (mulai level 7):
  - Kampung Nusantara, Mati Lampu: cuma kolom kiri yang terang; penembak nggak liat musuh di gelap. Karakter Bakar jadi lampu. Jago: Bakar. Loyo: Beku, Sebar.
  - Negeri Yokai, Badai Salju: tiap 24 detik karakter beku 3,5 detik, kecuali Kuat atau Gerak. Jago: Bakar. Loyo: Beku, Gaib.
  - Kastil Eropa, Bulan Purnama: tiap 32 detik musuh ngamuk, ngebut, pulih 9 detik, kecuali barisnya dijaga Gaib. Jago: Gaib. Loyo: Gerak, Bakar.
  - Jago +30%, loyo -35%. Satu bahan jago atau netral di badan itu udah ngilangin loyonya.
- **Bos:** tiga babak (darah penuh, di bawah 66%, di bawah 33%), tiap bos beda (`bosses.ts`). Darah bos dinaikin, jurus besar dan penyelamat baris kurang mempan.
- **Tambahan per kubu:** dua karakter (penjaga: Kang Bedug, Mang Layangan; hantu: Suster Ngesot, Nenek Gayung), dua jebakan (Jaring Ikan, Sarang Tawon; Paku Santet, Sumur Tua), dua tunggangan (Kebo Bule, Garuda; Celeng Item, Gagak Raksasa). Kebuka abis menang level 10, 12, 14, 15, 17, 19. Mang Layangan dan Nenek Gayung ngincer musuh yang gabung.
- **Resep bernama:** tambah 16 per kubu, jadi 34. Hasil resep bernama punya warna dan atribut khas sendiri.
- **Slot kartu:** maksimal 3, harga 800, 1600, 3000 poin.
- **Kesulitan:** disetel ulang dari simulasi. Di level 21 sampai 30, pemain otomatis biasa menang turun dari 91% jadi sekitar 55%, yang sangat jago dari 99% jadi sekitar 90%. Belum dari pemain beneran.


## Versi 13: statistik main (permintaan Wik, 30 Des)
- Tiap pertandingan atau level yang dimulai di versi web dicatet: waktu, mode, nama, IP, negara.
- Sebelum main pertama pemain ditanya nama (boleh dilewatin), sekalian dikasih tau apa yang dicatet. Nama bisa diganti di Cara main.
- Pilihan yang diambil agent, boleh diubah: nama boleh dilewatin, IP dan nama disimpen 30 hari, batas 20 catatan per IP per menit.
- Detail dan cara masang: [statistik.md](statistik.md).

## Versi 14: gaya kartun di mode Normal (permintaan Wik, 31 Des)
- Papan mode Normal (dua kubu) digambar kartun: karakter, tunggangan, jebakan, penunjang, lapangan tiap dunia, peta, toko, logo, dan tombol. Lihat [ADR 0010](adr/0010-gaya-kartun.md).
- Aturan main nggak berubah.
- Belum: Battle, lobi, foto naik level, hasil di Buku Resep, dan gambar khusus buat gabungan fusion.
