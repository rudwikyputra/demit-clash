// Adu bot lawan bot ribuan kali buat ngecek keseimbangan.
import { createBattle, step } from "../src/engine/battle.ts";
import { botArmy, botThink, createBot } from "../src/engine/bot.ts";
import { difficulty, enemyPool, enemySkills } from "../src/engine/progress.ts";
import { makeRng } from "../src/engine/rng.ts";
import type { Side } from "../src/engine/types.ts";

const N = Number(process.argv[2] ?? 2000);

function run(fusionH: number, fusionP: number, skills: boolean): string {
  const wins = { hantu: 0, penjaga: 0, seri: 0 };
  let total = 0;
  let longest = 0;
  for (let i = 0; i < N; i++) {
    const battle = createBattle(botArmy("hantu", i * 2 + 1, fusionH), botArmy("penjaga", i * 2 + 2, fusionP));
    const bots = [createBot("hantu", i + 11), createBot("penjaga", i + 77)];
    while (!battle.winner) {
      if (skills) for (const bot of bots) botThink(battle, bot);
      step(battle);
      battle.events.length = 0;
    }
    wins[battle.winner]++;
    total += battle.time;
    longest = Math.max(longest, battle.time);
  }
  const pct = (n: number): string => `${((100 * n) / N).toFixed(1)}%`;
  return `hantu ${pct(wins.hantu)}  penjaga ${pct(wins.penjaga)}  seri ${pct(wins.seri)}  rata2 ${(total / N).toFixed(1)}s  maks ${longest.toFixed(1)}s`;
}

console.log("normal        ", run(0.45, 0.45, true));
console.log("tanpa jurus   ", run(0.45, 0.45, false));
console.log("hantu fusion  ", run(1, 0, true));
console.log("penjaga fusion", run(0, 1, true));
console.log("tanpa fusion  ", run(0, 0, true));
console.log("fusion dua2nya", run(1, 1, true));

/** Persen menang pasukan bawaan (main ala bot, upgrade seimbang) lawan bot di tiap level. */
function curve(side: Side, behind: number): string {
  const foe: Side = side === "hantu" ? "penjaga" : "hantu";
  return [1, 4, 7, 10, 15]
    .map((level) => {
      const { might, rank, fusionChance, think } = difficulty(level);
      let wins = 0;
      for (let i = 0; i < N; i++) {
        const mine = botArmy(side, i * 2 + 1);
        const theirs = botArmy(foe, i * 2 + 2, fusionChance, enemyPool(foe, level));
        // `behind` = pemain telat upgrade segini level dari bot
        const boost = { [foe]: { might, rank }, [side]: { rank: Math.max(1, rank - behind) } };
        const battle = side === "hantu" ? createBattle(mine, theirs, boost) : createBattle(theirs, mine, boost);
        const bots = [createBot(side, i + 11), createBot(foe, i + 77, enemySkills(level, makeRng(i)), think)];
        while (!battle.winner) {
          for (const bot of bots) botThink(battle, bot);
          step(battle);
          battle.events.length = 0;
        }
        if (battle.winner === side) wins++;
      }
      return `L${level} ${((100 * wins) / N).toFixed(0)}%`;
    })
    .join("  ");
}

for (const behind of [0, 1]) {
  console.log(`level penjaga (telat ${behind})`, curve("penjaga", behind));
  console.log(`level hantu   (telat ${behind})`, curve("hantu", behind));
}
