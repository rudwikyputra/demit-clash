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
| Geser | `shiftColumn` | Pindah kolom kalau kolomnya nggak ada lawan |
| Jurus | `SkillKind` | Skill pemain: beku, tameng, meteor |
| Babak | `round` | Satu kali perang sampai salah satu kubu abis |
| Nyawa | `lives` | 3 per kubu |
