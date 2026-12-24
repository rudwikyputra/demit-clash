// Adu bot lawan bot ribuan kali buat ngecek keseimbangan.
import { createBattle, step } from "../src/engine/battle.ts";
import { botArmy, botThink, createBot } from "../src/engine/bot.ts";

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
