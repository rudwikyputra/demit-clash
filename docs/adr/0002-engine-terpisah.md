# 0002. Aturan game dipisah dari layar

**Konteks.** Online multiplayer nyusul.
**Keputusan.** `src/engine` murni tanpa DOM, maju per tick 0,05 detik tanpa acak di dalam perang (acak cuma di bot, pakai seed).
**Konsekuensi.** Perang yang sama bisa diulang dari susunan dan urutan jurus yang sama, jadi nanti online cukup ngirim input.
