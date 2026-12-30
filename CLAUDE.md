# Demit Clash

Game auto battle 3D di browser HP. TypeScript strict, tanpa framework, three.js.

## Jalanin
- `npm install`
- `npm run check` : typecheck, lint, test, build
- `npm run build` : hasilnya satu file `dist/index.html`
- `npm run balance` : adu bot lawan bot buat ngecek keseimbangan
- `npm run preview` : halaman `dist/preview.html` buat nilai tampilan (perang otomatis + lihat karakter)

## Peta kode
- `src/engine/` aturan murni tanpa DOM (bisa di-test)
- `src/engine/adventure/` aturan mode adventure (jaga markas lima baris), kepisah dari mode perang babak
- `src/online/` main bareng: aturan sinkron dua HP (`duel.ts`, bisa di-test) dan sambungannya (`link.ts`)
- `src/ui/` layar, input, suara
- `cloudflare/` Worker penghitung main (lihat [docs/statistik.md](docs/statistik.md))
- `src/ui/three/` model, lapangan, efek, kamera
- `src/ui/adventure/` layar, lapangan, dan karakter khusus mode adventure
- `src/ui/score/` musik yang dikarang sambil main (karangan, alat musik, pemutar)
- `tools/` build, balance

## Dokumen
[CONTEXT.md](CONTEXT.md) · [docs/spec.md](docs/spec.md) · [docs/adr](docs/adr) · [docs/coding-standards.md](docs/coding-standards.md)
- `npm run bake`: panggang ulang model karakter (`src/ui/three/clay/cast.bin`) tiap rancangan di `clay/` diubah.
- `npm run bake:adventure`: panggang ulang karakter versi ringan (`src/ui/adventure/cast-ringan.bin`), tiap `clay/`, `adventure/cast-power.ts`, atau `adventure/cast-extra.ts` diubah.
- `npm run balance:adventure`: pemain otomatis nyoba semua level adventure, buat nyetel susahnya.
- `npm run tune:adventure 24 penjaga`: nyari ulang angka `TUNED` di `levels.ts`; jalanin tiap angka karakter adventure diubah.
- `PREVIEW=1 npm run build`: `dist/pratinjau.html`, sama kayak game tapi semua level adventure boleh dibuka.
