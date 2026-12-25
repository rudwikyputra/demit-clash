# Standar koding
- TypeScript strict, tanpa `any`, tanpa `as` (dipaksa lint).
- Aturan game cuma di `src/engine`, dan tiap aturan punya test perilaku di `tests/`.
- Angka bidak di `units.ts`, angka jurus dan efek di `battle.ts`, angka level dan poin di `progress.ts`; setelah diubah jalanin `npm run balance`.
- Teks yang dilihat pemain: bahasa Indonesia santai.
- `npm run check` harus ijo sebelum commit.
