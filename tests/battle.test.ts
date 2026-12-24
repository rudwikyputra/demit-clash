import assert from "node:assert/strict";
import { test } from "node:test";
import { alive, type Battle, cast, createBattle, fighterAt, step } from "../src/engine/battle.ts";
import { botArmy, botThink, createBot } from "../src/engine/bot.ts";
import { champion, createMatch, finishRound, parseMatch } from "../src/engine/match.ts";
import { parseArmy, slotsUsed } from "../src/engine/army.ts";
import { SLOTS } from "../src/engine/types.ts";

function run(battle: Battle, seconds: number): void {
  for (let t = 0; t < seconds && !battle.winner; t += 0.05) step(battle);
}

function finish(battle: Battle): void {
  run(battle, 120);
  assert.ok(battle.winner, "babak harus kelar");
}

test("kolom kosong: geser satu kolom ke lawan", () => {
  const battle = createBattle([{ kind: "gende", col: 2, row: 2 }], [{ kind: "hansip", col: 0, row: 3 }]);
  step(battle);
  const cols = alive(battle).map((f) => f.col).sort();
  assert.ok(Math.abs((cols[0] ?? 0) - (cols[1] ?? 0)) < 2, "jaraknya mengecil");
});

test("petak sebelah keisi temen: nunggu", () => {
  const battle = createBattle(
    [{ kind: "gende", col: 1, row: 2 }],
    [{ kind: "hansip", col: 0, row: 3 }, { kind: "hansip", col: 1, row: 3 }],
  );
  step(battle);
  assert.ok(fighterAt(battle, { col: 0, row: 3 }), "masih di tempat");
});

test("nggak pernah ada dua karakter di satu petak", () => {
  for (let seed = 0; seed < 60; seed++) {
    const battle = createBattle(botArmy("hantu", seed), botArmy("penjaga", seed + 999));
    const bots = [createBot("hantu", seed), createBot("penjaga", seed + 1)];
    while (!battle.winner) {
      for (const bot of bots) botThink(battle, bot);
      step(battle);
      const cells = alive(battle).map((f) => `${f.col},${f.row}`);
      assert.equal(new Set(cells).size, cells.length);
    }
  }
});

test("saling beda kolom dan beda baris pun tetep kelar", () => {
  for (let h = 0; h < 5; h++) {
    for (let p = 0; p < 5; p++) {
      finish(createBattle([{ kind: "gende", col: h, row: 2 }], [{ kind: "hansip", col: p, row: 3 }]));
    }
  }
});

test("kubu yang karakternya abis kalah", () => {
  const battle = createBattle([{ kind: "gende", col: 2, row: 2 }], [{ kind: "bocah", col: 2, row: 5 }]);
  finish(battle);
  assert.equal(battle.winner, "hantu");
});

test("jurus butuh energi dan sasaran yang sah", () => {
  const battle = createBattle([{ kind: "gende", col: 2, row: 2 }], [{ kind: "bocah", col: 2, row: 5 }]);
  assert.equal(cast(battle, "penjaga", "meteor", { col: 2, row: 2 }), false, "energi belum cukup");
  battle.energy.penjaga = 10;
  assert.equal(cast(battle, "penjaga", "beku", { col: 0, row: 2 }), false, "kolom kosong");
  assert.equal(cast(battle, "penjaga", "tameng", { col: 2, row: 2 }), false, "bukan bidak sendiri");
  assert.equal(cast(battle, "penjaga", "beku", { col: 2, row: 2 }), true);
  assert.equal(battle.energy.penjaga, 6);
  assert.ok((fighterAt(battle, { col: 2, row: 2 })?.frozenUntil ?? 0) > 0);
});

test("pocong lompatin barisan depan sekali", () => {
  const battle = createBattle([{ kind: "pocong", col: 2, row: 2 }], [{ kind: "hansip", col: 2, row: 3 }]);
  run(battle, 1);
  const pocong = alive(battle, "hantu")[0];
  assert.equal(pocong?.row, 4);
});

test("3 kali kalah gugur", () => {
  let match = createMatch("penjaga");
  match = finishRound(match, "hantu");
  match = finishRound(match, "seri");
  match = finishRound(match, "hantu");
  assert.equal(champion(match), null);
  match = finishRound(match, "hantu");
  assert.equal(champion(match), "hantu");
});

test("bot selalu ngisi pasukan sesuai slot", () => {
  for (let seed = 0; seed < 200; seed++) {
    for (const side of ["hantu", "penjaga"] as const) {
      const used = slotsUsed(botArmy(side, seed));
      assert.equal(used, SLOTS);
    }
  }
});

test("ketutup temen kelamaan: nyelip serong, nggak macet selamanya", () => {
  const battle = createBattle(
    [{ kind: "gende", col: 2, row: 2 }],
    [{ kind: "hansip", col: 1, row: 3 }, { kind: "hansip", col: 2, row: 3 }],
  );
  run(battle, 4);
  assert.equal(fighterAt(battle, { col: 1, row: 3 }), undefined, "yang nunggu udah jalan");
});

test("tameng nahan damage", () => {
  const battle = createBattle([{ kind: "gende", col: 2, row: 2 }], [{ kind: "hansip", col: 2, row: 3 }]);
  battle.energy.penjaga = 10;
  assert.ok(cast(battle, "penjaga", "tameng", { col: 2, row: 3 }));
  run(battle, 3);
  const hansip = alive(battle, "penjaga")[0];
  assert.equal(hansip?.hp, hansip?.maxHp);
});

test("meteor kena area 3x3, tengahnya paling sakit", () => {
  const battle = createBattle(
    [{ kind: "gende", col: 2, row: 2 }, { kind: "gende", col: 3, row: 2 }, { kind: "gende", col: 0, row: 2 }],
    [{ kind: "bocah", col: 2, row: 5 }],
  );
  battle.energy.penjaga = 10;
  assert.ok(cast(battle, "penjaga", "meteor", { col: 2, row: 2 }));
  const lost = (col: number): number => {
    const f = fighterAt(battle, { col, row: 2 });
    return f ? f.maxHp - f.hp : -1;
  };
  assert.ok(lost(2) > lost(3) && lost(3) > 0);
  assert.equal(lost(0), 0);
});

test("data simpanan yang rusak ditolak atau dibersihin", () => {
  assert.equal(parseMatch(null), null);
  assert.equal(parseMatch({ player: "penjaga", round: 1, lives: { hantu: 9, penjaga: 3 } }), null);
  assert.ok(parseMatch(createMatch("hantu")));
  const army = parseArmy([{ kind: "naga", col: 0, row: 3 }, { kind: "gende", col: 0, row: 2 }, { kind: "hansip", col: 0, row: 3 }, { kind: "hansip", col: 0, row: 3 }], "penjaga");
  assert.deepEqual(army, [{ kind: "hansip", col: 0, row: 3 }]);
});
