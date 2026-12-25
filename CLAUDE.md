# Hantu vs Penjaga Kampung

Game auto battle 3D di browser HP. TypeScript strict, tanpa framework, three.js.

## Jalanin
- `npm install`
- `npm run check` : typecheck, lint, test, build
- `npm run build` : hasilnya satu file `dist/index.html`
- `npm run balance` : adu bot lawan bot buat ngecek keseimbangan
- `npm run preview` : halaman `dist/preview.html` buat nilai tampilan (perang otomatis + lihat karakter)

## Peta kode
- `src/engine/` aturan murni tanpa DOM (bisa di-test, siap buat online nanti)
- `src/ui/` layar, input, suara
- `src/ui/three/` model, lapangan, efek, kamera
- `tools/` build, balance

## Dokumen
[CONTEXT.md](CONTEXT.md) · [docs/spec.md](docs/spec.md) · [docs/adr](docs/adr) · [docs/coding-standards.md](docs/coding-standards.md)
