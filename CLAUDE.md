# Hantu vs Penjaga Kampung

Game auto battle 2D di browser HP. TypeScript strict, tanpa framework, canvas.

## Jalanin
- `npm install`
- `npm run check` : typecheck, lint, test, build
- `npm run build` : hasilnya satu file `dist/index.html`
- `npm run art` : bikin ulang `src/ui/art.gen.ts` dari `tools/art.py` + `tools/scenery.py`
- `npm run balance` : adu bot lawan bot buat ngecek keseimbangan

## Peta kode
- `src/engine/` aturan murni tanpa DOM (bisa di-test, siap buat online nanti)
- `src/ui/` layar, gambar canvas, input
- `tools/` gambar karakter, build, balance

## Dokumen
[CONTEXT.md](CONTEXT.md) · [docs/spec.md](docs/spec.md) · [docs/adr](docs/adr) · [docs/coding-standards.md](docs/coding-standards.md)
