/** Adu pemain otomatis lawan semua level adventure. pakai: npm run balance:adventure [jumlah ulangan] [penjaga|hantu] */
import { autoplay } from "../src/engine/adventure/autoplay.ts";
import { LANDS, LEVEL_COUNT, LEVELS_PER_LAND, levelAt } from "../src/engine/adventure/levels.ts";
import { rescuesLeft } from "../src/engine/adventure/siege.ts";
import type { Side, UnitKind } from "../src/engine/types.ts";
import { ROSTER, UNITS } from "../src/engine/units.ts";

const runs = Number(process.argv[2] ?? 12);
const only = process.argv[3];
for (const side of ["penjaga", "hantu"] satisfies Side[]) {
  if (only && side !== only) continue;
  for (let index = 0; index < LEVEL_COUNT; index++) {
    const level = levelAt(side, index);
    const world = Math.floor(index / LEVELS_PER_LAND);
    // anggapannya pemain udah beli karakter dunia sebelumnya, dan upgrade seperlunya
    const owned = ROSTER[side].filter((k) => UNITS[k].starter || LANDS.indexOf(UNITS[k].origin) < world);
    const ranks: Partial<Record<UnitKind, number>> = Object.fromEntries(owned.map((k) => [k, 1 + world]));
    let wins = 0;
    let left = 0;
    let time = 0;
    for (let seed = 0; seed < runs; seed++) {
      const s = autoplay(level, owned, seed * 7919 + index, ranks);
      if (s.result === "menang") wins++;
      left += rescuesLeft(s);
      time += s.time;
    }
    console.log(side, `${index + 1}`.padStart(2), level.land.padEnd(9), level.title.padEnd(24), `menang ${Math.round((wins / runs) * 100)}%`.padEnd(12), `penyelamat sisa ${(left / runs).toFixed(1)}`, `${Math.round(time / runs)} dtk`);
  }
}
