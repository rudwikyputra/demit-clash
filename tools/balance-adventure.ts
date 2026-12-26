/**
 * Adu dua pemain otomatis di semua level adventure: yang mikir dan yang naruh asal.
 * pakai: npm run balance:adventure [jumlah ulangan] [penjaga|hantu] [11-20]   lihat hasilnya
 *        npm run tune:adventure [jumlah ulangan] [penjaga|hantu]      cari pengali kerumunan buat TUNED di levels.ts
 */
import { autoplay, type Skill } from "../src/engine/adventure/autoplay.ts";
import { EXTRA_KINDS, EXTRAS, type GuardKind, PRODUCER_OF, type Ranks } from "../src/engine/adventure/guards.ts";
import { LANDS, LEVEL_COUNT, LEVELS_PER_LAND, type Level, levelAt, tunedAt } from "../src/engine/adventure/levels.ts";
import type { Side } from "../src/engine/types.ts";
import { ROSTER, UNITS } from "../src/engine/units.ts";

const tune = process.argv.includes("--tune");
const args = process.argv.slice(2).filter((a) => a !== "--tune");
const runs = Number(args[0] ?? 12);
const only = args[1];
/** level 1..30, contoh: 11-20 */
const [first = 1, last = LEVEL_COUNT] = (args[2] ?? "").split("-").filter(Boolean).map(Number);
const SMART: Skill = { think: 0.9, catch: 0.88 };
/** suka ngeracik, tapi secepet orang beneran: mikir dua detik, kadang powernya kelewat */
const BREWER: Skill = { think: 2, catch: 0.75, brew: true };
/** pemain yang udah jago: cepet, jarang kelewat power, dan ngeracik dari awal */
const AHLI: Skill = { think: 0.6, catch: 0.95, brew: true };
const CARELESS: Skill = { think: 2, catch: 0.75, careless: true };

function rate(side: Side, level: Level, skill: Skill): number {
  const world = Math.floor(level.index / LEVELS_PER_LAND);
  // anggapannya pemain udah beli karakter dunia sebelumnya, dan upgrade seperlunya
  const units = ROSTER[side].filter((k) => UNITS[k].starter || LANDS.indexOf(UNITS[k].origin) < world);
  const owned: GuardKind[] = [...units, ...EXTRA_KINDS.filter((k) => EXTRAS[k].side === side && EXTRAS[k].after < level.index)];
  // dari level 6 pemain dianggep udah rajin upgrade
  const ranks: Ranks = Object.fromEntries([...units, PRODUCER_OF[side]].map((k) => [k, Math.min(5, (level.index < 5 ? 1 : 2) + world)]));
  let wins = 0;
  for (let seed = 0; seed < runs; seed++) if (autoplay(level, owned, seed * 7919 + level.index, ranks, skill).result === "menang") wins++;
  return wins / runs;
}

const clever = (side: Side, level: Level): number => (rate(side, level, SMART) + rate(side, level, AHLI)) / 2;

/** seberapa sering yang mikir harus menang: level 1-3 longgar buat belajar, abis itu makin mepet */
const goal = (index: number): number => (index < 3 ? 0.97 : 0.9 - 0.28 * ((index - 3) / (LEVEL_COUNT - 4)));

const percent = (n: number): string => `${Math.round(n * 100)}%`.padStart(4);
for (const side of ["penjaga", "hantu"] satisfies Side[]) {
  if (only && side !== only) continue;
  const found: number[] = [];
  for (let index = first - 1; index < last; index++) {
    let scale: number | undefined;
    if (tune) {
      // mulai dari angka yang sekarang, nyarinya di sekitar situ
      let [low, high] = [tunedAt(side, index) * 0.6, tunedAt(side, index) * 1.7];
      for (let i = 0; i < 5; i++) {
        const middle = (low + high) / 2;
        if (clever(side, levelAt(side, index, middle)) >= goal(index)) low = middle;
        else high = middle;
      }
      scale = Math.round(low * 100) / 100;
      found.push(scale);
    }
    const level = levelAt(side, index, scale);
    console.log(side, `${index + 1}`.padStart(2), level.land.padEnd(9), level.title.padEnd(24), `mikir ${percent(rate(side, level, SMART))}`, `ahli ${percent(rate(side, level, AHLI))}`, `racik ${percent(rate(side, level, BREWER))}`, `asal ${percent(rate(side, level, CARELESS))}`, scale === undefined ? "" : `x${scale}`);
  }
  if (tune) console.log(`${side}: [${found.join(", ")}],`);
}
