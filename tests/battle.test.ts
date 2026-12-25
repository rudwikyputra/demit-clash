import assert from "node:assert/strict";
import { test } from "node:test";
import { alive, type Battle, cast, createBattle, distance, fighterAt, step } from "../src/engine/battle.ts";
import { botArmy, botThink, createBot } from "../src/engine/bot.ts";
import { specOf } from "../src/engine/units.ts";
import { champion, createMatch, finishRound, parseMatch } from "../src/engine/match.ts";
import { parseArmy, slotsUsed } from "../src/engine/army.ts";
import { type Placement, SLOTS, type UnitKind } from "../src/engine/types.ts";

function u(kind: UnitKind, col: number, row: number): Placement {
  return { kind, col, row, mate: null };
}

function run(battle: Battle, seconds: number): void {
  for (let t = 0; t < seconds && !battle.winner; t += 0.05) step(battle);
}

function finish(battle: Battle): void {
  run(battle, 120);
  assert.ok(battle.winner, "babak harus kelar");
}

/** Bikin satu kubu diem di tempat, biar posisinya pasti. */
function hold(battle: Battle, side: "hantu" | "penjaga"): void {
  for (const f of battle.fighters) if (f.side === side) f.frozenUntil = 1000;
}

test("jarak 1: bisa mukul ke samping", () => {
  const battle = createBattle([u("gende", 1, 2)], [u("hansip", 0, 3)]);
  const gende = battle.fighters.find((f) => f.side === "hantu");
  assert.ok(gende);
  Object.assign(gende, { row: 3, fromRow: 3, frozenUntil: 1000 });
  run(battle, 1.5);
  assert.ok(gende.hp < gende.maxHp, "kena dari samping");
  assert.ok(fighterAt(battle, { col: 0, row: 3 })?.kind === "hansip", "nggak perlu pindah");
});

test("jarak 1: serong belum nyampe, jalan dulu sampai nempel", () => {
  const battle = createBattle([u("gende", 1, 2)], [u("hansip", 0, 3)]);
  hold(battle, "hantu");
  step(battle);
  const hansip = alive(battle, "penjaga")[0];
  assert.ok(hansip);
  assert.equal(distance(hansip, { col: 1, row: 2 }), 1, "udah nempel");
});

test("jarak jauh: nyerang lawan di lajur lain tanpa pindah", () => {
  const battle = createBattle([u("gende", 2, 2)], [u("bocah", 0, 5)]);
  hold(battle, "hantu");
  step(battle);
  const bocah = alive(battle, "penjaga")[0];
  assert.ok(bocah);
  run(battle, 1.5);
  assert.ok((alive(battle, "hantu")[0]?.hp ?? 0) < specOf("gende").hp);
});

test("jalan ketutup temen: muter lewat samping", () => {
  const battle = createBattle([u("gende", 2, 0)], [u("hansip", 2, 3), u("hansip", 2, 4)]);
  hold(battle, "hantu");
  const front = battle.fighters.find((f) => f.row === 3);
  assert.ok(front);
  front.frozenUntil = 1000;
  run(battle, 6);
  const back = alive(battle, "penjaga").find((f) => f !== front);
  assert.ok(back);
  assert.equal(distance(back, { col: 2, row: 0 }), 1, "sampai juga, nempel dari sisi lain");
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
      finish(createBattle([u("gende", h, 2)], [u("hansip", p, 3)]));
    }
  }
});

test("kubu yang karakternya abis kalah", () => {
  const battle = createBattle([u("gende", 2, 2)], [u("bocah", 2, 5)]);
  finish(battle);
  assert.equal(battle.winner, "hantu");
});

test("jurus butuh energi dan sasaran yang sah", () => {
  const battle = createBattle([u("gende", 2, 2)], [u("bocah", 2, 5)]);
  assert.equal(cast(battle, "penjaga", "meteor", { col: 2, row: 2 }), false, "energi belum cukup");
  battle.energy.penjaga = 10;
  assert.equal(cast(battle, "penjaga", "beku", { col: 0, row: 2 }), false, "kolom kosong");
  assert.equal(cast(battle, "penjaga", "tameng", { col: 2, row: 2 }), false, "bukan bidak sendiri");
  assert.equal(cast(battle, "penjaga", "beku", { col: 2, row: 2 }), true);
  assert.equal(battle.energy.penjaga, 6);
  assert.ok((fighterAt(battle, { col: 2, row: 2 })?.frozenUntil ?? 0) > 0);
});

test("pocong lompatin barisan depan sekali", () => {
  const battle = createBattle([u("pocong", 2, 2)], [u("hansip", 2, 3)]);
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
    [u("gende", 2, 2)],
    [u("hansip", 1, 3), u("hansip", 2, 3)],
  );
  run(battle, 4);
  assert.equal(fighterAt(battle, { col: 1, row: 3 }), undefined, "yang nunggu udah jalan");
});

test("tameng nahan damage", () => {
  const battle = createBattle([u("gende", 2, 2)], [u("hansip", 2, 3)]);
  battle.energy.penjaga = 10;
  assert.ok(cast(battle, "penjaga", "tameng", { col: 2, row: 3 }));
  run(battle, 3);
  const hansip = alive(battle, "penjaga")[0];
  assert.equal(hansip?.hp, hansip?.maxHp);
});

test("meteor nyampe dulu baru ngelukain area 3x3, tengahnya paling sakit", () => {
  const battle = createBattle([u("gende", 2, 2), u("gende", 3, 2), u("gende", 0, 2)], [u("bocah", 2, 5)]);
  // dibekuin biar nggak pada jalan selama meteornya jatuh
  for (const f of battle.fighters) f.frozenUntil = 5;
  const left = fighterAt(battle, { col: 0, row: 2 });
  const mid = fighterAt(battle, { col: 2, row: 2 });
  const side = fighterAt(battle, { col: 3, row: 2 });
  assert.ok(left && mid && side);
  battle.energy.penjaga = 10;
  assert.ok(cast(battle, "penjaga", "meteor", { col: 2, row: 2 }));
  assert.equal(mid.hp, mid.maxHp, "belum nyampe tanah");
  run(battle, 0.55);
  assert.ok(mid.maxHp - mid.hp > side.maxHp - side.hp && side.hp < side.maxHp);
  assert.equal(left.hp, left.maxHp);
});

test("data simpanan yang rusak ditolak atau dibersihin", () => {
  assert.equal(parseMatch(null), null);
  assert.equal(parseMatch({ player: "penjaga", round: 1, lives: { hantu: 9, penjaga: 3 } }), null);
  assert.ok(parseMatch(createMatch("hantu")));
  const army = parseArmy([{ kind: "naga", col: 0, row: 3 }, u("gende", 0, 2), u("hansip", 0, 3), u("hansip", 0, 3)], "penjaga");
  assert.deepEqual(army, [u("hansip", 0, 3)]);
  assert.equal(parseArmy([{ kind: "hansip", mate: "bocah", col: 0, row: 3 }], "penjaga")[0]?.mate, "bocah");
});

test("sundel bolong nongol di belakang lawan", () => {
  const battle = createBattle([u("sundel", 2, 2)], [u("hansip", 2, 3)]);
  run(battle, 3);
  assert.equal(alive(battle, "hantu")[0]?.row, 5);
});

test("banaspati bikin kebakar", () => {
  const battle = createBattle([u("banas", 2, 0)], [u("hansip", 2, 3)]);
  let burns = 0;
  for (let i = 0; i < 100; i++) {
    step(battle);
    burns += battle.events.filter((e) => e.type === "burn").length;
    battle.events.length = 0;
  }
  assert.ok(burns > 0);
});

test("pendekar silat ngeles tiap serangan ke-3", () => {
  const battle = createBattle([u("pocong", 2, 2)], [u("silat", 2, 3)]);
  let dodges = 0;
  while (!battle.winner) {
    step(battle);
    dodges += battle.events.filter((e) => e.type === "dodge").length;
    battle.events.length = 0;
  }
  assert.ok(dodges > 0);
});

test("fusion bawa kemampuan dua bahan", () => {
  assert.deepEqual([...specOf("hansip", "ustaz").abilities].sort(), ["sembuh", "tebal"]);
});

test("lawan level tinggi darahnya lebih tebel", () => {
  const plain = createBattle([u("pocong", 0, 2)], [u("hansip", 0, 3)]);
  const boosted = createBattle([u("pocong", 0, 2)], [u("hansip", 0, 3)], { hantu: { might: 1.2 } });
  assert.equal(boosted.fighters.find((f) => f.side === "hantu")?.maxHp, Math.round(specOf("pocong").hp * 1.2));
  assert.equal(boosted.fighters.find((f) => f.side === "penjaga")?.maxHp, plain.fighters.find((f) => f.side === "penjaga")?.maxHp);
});

test("petir nyamber satu musuh aja", () => {
  const battle = createBattle([u("gende", 0, 2), u("gende", 1, 2)], [u("hansip", 0, 3)]);
  battle.energy.penjaga = 10;
  assert.equal(cast(battle, "penjaga", "petir", { col: 0, row: 3 }), false, "temen sendiri nggak bisa disamber");
  assert.equal(cast(battle, "penjaga", "petir", { col: 0, row: 2 }), true);
  const [a, b] = [0, 1].map((col) => fighterAt(battle, { col, row: 2 }));
  assert.ok(a && b && a.hp < a.maxHp && b.hp === b.maxHp);
});

test("obat nyembuhin temen di sekitarnya", () => {
  const battle = createBattle([u("pocong", 0, 2)], [u("hansip", 0, 3), u("hansip", 1, 3)]);
  for (const f of battle.fighters) f.hp = 20;
  battle.energy.penjaga = 10;
  cast(battle, "penjaga", "obat", { col: 0, row: 3 });
  assert.equal(fighterAt(battle, { col: 1, row: 3 })?.hp, 80);
  assert.equal(fighterAt(battle, { col: 0, row: 2 })?.hp, 20, "lawan nggak ikut sembuh");
});

test("api bakar satu lajur, angin dorong satu baris", () => {
  const battle = createBattle([u("pocong", 2, 1), u("kunti", 2, 0), u("gende", 4, 2)], [u("hansip", 0, 3)]);
  battle.energy.penjaga = 10;
  cast(battle, "penjaga", "api", { col: 2, row: 1 });
  const burning = alive(battle, "hantu").filter((f) => f.burnUntil > 0).map((f) => f.kind).sort();
  assert.deepEqual(burning, ["kunti", "pocong"]);
  battle.energy.penjaga = 10;
  cast(battle, "penjaga", "angin", { col: 4, row: 2 });
  assert.ok(fighterAt(battle, { col: 4, row: 1 }), "genderuwo kedorong mundur");
});

test("ngebut bikin semua temen nyerang lebih cepet", () => {
  const count = (haste: boolean): number => {
    const battle = createBattle([u("gende", 0, 2)], [u("hansip", 0, 3)]);
    battle.energy.penjaga = 10;
    if (haste) assert.equal(cast(battle, "penjaga", "ngebut", { col: 0, row: 0 }), true);
    let hits = 0;
    for (let i = 0; i < 90; i++) {
      step(battle);
      hits += battle.events.splice(0).filter((e) => e.type === "attack" && e.from.row === 3).length;
    }
    return hits;
  };
  assert.ok(count(true) > count(false));
});

test("samurai nebas lajur sebelah", () => {
  const battle = createBattle([u("gende", 1, 2), u("gende", 2, 2)], [u("samurai", 1, 3)]);
  hold(battle, "hantu");
  run(battle, 1.5);
  const beside = battle.fighters.find((f) => f.side === "hantu" && f.hp < f.maxHp && f.col === 2);
  assert.ok(beside, "yang di sebelah kena tebasan");
});

test("yuki-onna ngebekuin di serangan ke-3", () => {
  const battle = createBattle([u("yuki", 0, 0)], [u("hansip", 0, 3)]);
  let froze = false;
  for (let i = 0; i < 300 && !battle.winner; i++) {
    step(battle);
    froze ||= alive(battle, "penjaga").some((f) => f.frozenUntil > battle.time);
  }
  assert.ok(froze);
});

test("damage lawan level tinggi ikut naik", () => {
  const first = (might: number): number => {
    const battle = createBattle([u("pocong", 0, 2)], [u("hansip", 0, 3)], { hantu: { might } });
    for (let i = 0; i < 100; i++) {
      step(battle);
      for (const e of battle.events.splice(0)) {
        if (e.type === "damage" && e.at.row === 3) return e.amount;
      }
    }
    return 0;
  };
  assert.ok(first(1.5) > first(1));
});

test("pak rt bikin temen sebelahnya nyerang lebih cepet", () => {
  const next = (withChief: boolean): number => {
    const army = [u("hansip", 0, 3), ...(withChief ? [u("pakrt", 0, 4)] : [])];
    const battle = createBattle([u("gende", 0, 2)], army);
    for (let i = 0; i < 100; i++) {
      step(battle);
      const hansip = battle.fighters.find((f) => f.kind === "hansip");
      if (hansip && hansip.hits === 1) return hansip.nextAttack - battle.time;
    }
    return 0;
  };
  assert.ok(next(true) < next(false));
});

test("vampir dapet darah lagi tiap kena", () => {
  const battle = createBattle([u("vampir", 0, 2)], [u("hansip", 0, 3)]);
  const vampire = battle.fighters.find((f) => f.kind === "vampir");
  assert.ok(vampire);
  vampire.hp = 50;
  let healed = false;
  for (let i = 0; i < 100 && !healed; i++) {
    step(battle);
    healed = battle.events.splice(0).some((e) => e.type === "heal" && e.id === vampire.id);
  }
  assert.ok(healed);
});

test("upgrade nambah darah dan damage, fusion pake rata-rata", () => {
  const battle = createBattle([u("pocong", 0, 2)], [u("hansip", 0, 3)], { penjaga: { ranks: { hansip: 3 } } });
  const hansip = battle.fighters.find((f) => f.side === "penjaga");
  assert.equal(hansip?.maxHp, Math.round(specOf("hansip").hp * 1.16));
  assert.equal(hansip?.rank, 3);
  const fused = createBattle([u("pocong", 0, 2)], [{ kind: "hansip", mate: "emak", col: 0, row: 3 }], { penjaga: { ranks: { hansip: 5 } } });
  assert.equal(fused.fighters.find((f) => f.side === "penjaga")?.rank, 3);
});

test("upgrade bikin kemampuan makin kuat", () => {
  const healed = (rank: number): number => {
    const battle = createBattle([u("gende", 4, 0)], [u("hansip", 0, 3), u("ustaz", 0, 4)], { penjaga: { ranks: { ustaz: rank } } });
    hold(battle, "hantu");
    const hansip = battle.fighters.find((f) => f.kind === "hansip");
    assert.ok(hansip);
    hansip.hp = 50;
    for (let i = 0; i < 100; i++) {
      step(battle);
      const heal = battle.events.splice(0).find((e) => e.type === "heal" && e.id === hansip.id);
      if (heal?.type === "heal") return heal.amount;
    }
    return 0;
  };
  assert.equal(healed(1), 26);
  assert.equal(healed(5), 52);
});

test("lompatan nggak ngurangin tameng yang masih nempel", () => {
  const battle = createBattle([u("pocong", 2, 2)], [u("hansip", 2, 3)], { hantu: { rank: 2 } });
  const pocong = battle.fighters.find((f) => f.side === "hantu");
  assert.ok(pocong);
  battle.energy.hantu = 10;
  cast(battle, "hantu", "tameng", { col: 2, row: 2 });
  step(battle);
  assert.ok(pocong.jumped);
  assert.equal(pocong.shield, 100);
});

test("beku dari serangan ada jedanya, nggak bisa ngunci terus", () => {
  const battle = createBattle([u("yuki", 0, 0)], [u("sumo", 0, 3)], { hantu: { rank: 5 } });
  let frozen = 0;
  let ticks = 0;
  while (!battle.winner && ticks < 600) {
    step(battle);
    ticks++;
    if (alive(battle, "penjaga").some((f) => f.frozenUntil > battle.time)) frozen++;
  }
  assert.ok(frozen / ticks < 0.55, `${frozen}/${ticks}`);
});
