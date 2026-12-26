import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { inflateSync } from "node:zlib";
import { autoplay } from "../src/engine/adventure/autoplay.ts";
import { EXTRA_KINDS, EXTRAS, type GuardKind, guardSpec, makerEvery, makerHp, isMount, MAX_FUSION, merge, partsOf, PRODUCER, PRODUCER_OF, sideOf, type Tile, tile, tierOf, TRAP } from "../src/engine/adventure/guards.ts";
import { LEVEL_COUNT, levelAt } from "../src/engine/adventure/levels.ts";
import { addBrews, BREW_SLOTS, decodeBrew, encodeBrew, rate, rebuild } from "../src/engine/adventure/brews.ts";
import { discover, typeOf, SKILL_TYPES, isRecipe, MILESTONES, mixOf, REACTIONS, reactionBetween, RECIPE_IDS, recipesIn, SECRETS, SKILLS } from "../src/engine/adventure/recipes.ts";
import { extraFrom, extrasOpen, finish, frontier, isOpen, mergeSaga, newSaga, parseSaga } from "../src/engine/adventure/saga.ts";
import {
  BREACH_X, choosePick, collect, createSiege, dig, DROP_VALUE, FOE, forecast, guardAt, LANES, lit, MAKERS, makerYield, pendingPick, play, type Raider, refusal, rescuesLeft, type Siege, starsNow, step, suggestDeck, TILES,
} from "../src/engine/adventure/siege.ts";
import { buySlot, SLOT_PRICES, newProfile, parseProfile, settleRecipes, settleSaga, shopState } from "../src/engine/progress.ts";
import { reconcile } from "../src/engine/sync.ts";
import type { Side } from "../src/engine/types.ts";
import { ROSTER, STARTERS, UNITS } from "../src/engine/units.ts";
import { bossInfo, phaseFor } from "../src/engine/adventure/bosses.ts";
import { affinity, AFFINITY, BLIZZARD } from "../src/engine/adventure/rules.ts";
import { lightHash } from "../src/ui/adventure/hash.ts";
import { open } from "../src/ui/three/clay/format.ts";

const SIDES = ["penjaga", "hantu"] satisfies Side[];
const rich = (deck: Parameters<typeof createSiege>[1], side: Side = "penjaga", index = 0): Siege => {
  // batas fusion per level dites sendiri; di sini dibuka penuh
  const s = createSiege({ ...levelAt(side, index), fusionCap: MAX_FUSION }, deck, 5);
  s.power = 990;
  return s;
};
const run = (s: Siege, seconds: number): void => {
  for (let t = 0; t < seconds && !s.result; t += 0.05) step(s);
};
/** jalan sampai penyerang pertama nongol */
const firstRaider = (s: Siege): Raider => {
  for (let i = 0; i < 4000 && s.raiders.length === 0; i++) step(s);
  const [raider] = s.raiders;
  assert.ok(raider);
  return raider;
};

test("beli karakter langsung nongol di petaknya, power kepotong, kartunya nunggu dulu", () => {
  const s = rich(["bocah"]);
  assert.ok(play(s, 0, 2, 1));
  assert.equal(guardAt(s, 2, 1)?.kind, "bocah");
  assert.equal(s.power, 990 - guardSpec("bocah").cost);
  const [card] = s.cards;
  assert.ok(card);
  assert.equal(refusal(s, card, 3, 1), "belum-siap");
  assert.equal(play(s, 0, 3, 1), false);
  run(s, card.recharge + 0.1);
  assert.ok(play(s, 0, 3, 1));
});

test("power kurang atau petak di luar lapangan ditolak", () => {
  const s = createSiege(levelAt("penjaga", 0), ["bakso"], 1);
  s.power = 10;
  const [card] = s.cards;
  assert.ok(card);
  assert.equal(refusal(s, card, 0, 0), "kurang");
  assert.equal(refusal(s, card, TILES, 0), "luar");
  assert.equal(refusal(s, card, 0, LANES), "luar");
});

/** kartunya langsung siap dan powernya penuh lagi */
const again = (s: Siege): void => {
  s.power = 9000;
  for (const card of s.cards) card.readyAt = 0;
};
/** satu badan yang udah digabung `count` kali di petak itu */
const stack = (s: Siege, card: number, mate: number, count: number, col: number, row: number): void => {
  again(s);
  assert.ok(play(s, card, col, row));
  for (let i = 0; i < count; i++) {
    again(s);
    assert.ok(play(s, mate, col, row), `fusion ke-${i + 1}`);
  }
};
/** satu penyerang boneka yang diem di tempat */
const dummy = (s: Siege, x: number, row: number, id = 9000 + Math.round(x * 10)): Raider => {
  const base = { ...firstRaider(createSiege(levelAt("penjaga", 0), [], 5)) };
  const made: Raider = { ...base, id, x, row, hp: 5000, maxHp: 5000, leaped: true, boss: false, spec: { ...base.spec, dmg: 0, speed: 0 } };
  s.raiders.push(made);
  return made;
};
const quiet = (s: Siege): void => {
  s.nextWave = Infinity;
  s.nextSky = Infinity;
  s.queue = [];
};

test("naruh di atas temen sekubu jadi fusion: kemampuan dua-duanya nyatu", () => {
  const s = rich(["hansip", "emak"]);
  stack(s, 0, 1, 1, 4, 2);
  const made = guardAt(s, 4, 2);
  assert.equal(s.guards.length, 1);
  assert.deepEqual(made?.recipe, ["emak"]);
  assert.equal(made?.spec.name, "Emak Ronda");
  assert.ok(made && made.maxHp > guardSpec("hansip").hp && made.spec.abilities.includes("tebal") && made.spec.abilities.includes("dorong"));
});

test("satu karakter bisa fusion sampai 10 kali, tiap kali makin kuat, terus mentok", () => {
  const s = rich(["bocah", "emak"]);
  let [hp, dmg] = [guardSpec("bocah").hp, guardSpec("bocah").dmg];
  stack(s, 0, 1, 0, 2, 2);
  for (let i = 1; i <= MAX_FUSION; i++) {
    again(s);
    assert.ok(play(s, i % 2, 2, 2));
    const g = guardAt(s, 2, 2);
    assert.ok(g);
    assert.equal(g.recipe.length, i);
    assert.ok(g.maxHp > hp && g.spec.dmg > dmg, `fusion ${i} lebih kuat`);
    [hp, dmg] = [g.maxHp, g.spec.dmg];
    assert.equal(g.spec.tier, tierOf(i));
  }
  again(s);
  assert.equal(play(s, 0, 2, 2), false);
  assert.equal(guardAt(s, 2, 2)?.spec.tier, 3);
});

test("evolusi di fusion ke-2, 4, dan 6; karakter kembar juga bisa", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 10].map(tierOf), [0, 0, 1, 1, 2, 2, 3, 3]);
  const s = rich(["bocah"]);
  stack(s, 0, 0, 3, 1, 1);
  const g = guardAt(s, 1, 1);
  assert.equal(g?.spec.tier, 1);
  assert.match(g?.spec.name ?? "", /Juragan .* Jagoan/);
  const fused = s.events.filter((e) => e.type === "fuse");
  assert.deepEqual(fused.map((e) => e.evolved), [false, true, false]);
});

test("evolusi 1 nembus ke belakang, evolusi 2 nyebar ke baris sebelah, terus jurus besarnya kebuka", () => {
  const hurt = (count: number, seconds: number): { back: boolean; beside: boolean; ultimate: boolean } => {
    const s = rich(["bocah"]);
    quiet(s);
    stack(s, 0, 0, count, 1, 2);
    dummy(s, 4, 2, 1001);
    const back = dummy(s, 5, 2, 1002);
    const beside = dummy(s, 4, 3, 1003);
    s.events = [];
    run(s, seconds);
    return { back: back.hp < back.maxHp, beside: beside.hp < beside.maxHp, ultimate: s.events.some((e) => e.type === "blast") };
  };
  assert.deepEqual(hurt(1, 4), { back: false, beside: false, ultimate: false });
  assert.deepEqual(hurt(2, 4), { back: true, beside: false, ultimate: false });
  assert.deepEqual({ ...hurt(4, 3), ultimate: null }, { back: true, beside: true, ultimate: null });
  assert.equal(hurt(4, 12).ultimate, true, "jurus besar kebuka di evolusi kedua");
});

test("Tombak dan Leak nyerang 2 petak ke depan walau ada temen di depannya", () => {
  for (const [kind, friend, side] of [["tombak", "hansip", "penjaga"], ["leak", "pocong", "hantu"]] satisfies [GuardKind, GuardKind, Side][]) {
    const s = rich([kind, friend], side);
    quiet(s);
    play(s, 0, 2, 1);
    play(s, 1, 3, 1);
    const target = dummy(s, 4, 1);
    const far = dummy(s, 6, 1);
    const solo = guardAt(s, 3, 1);
    assert.ok(solo);
    solo.stunUntil = Infinity;
    run(s, 3);
    assert.ok(target.hp < target.maxHp, `${kind} nembus temennya`);
    assert.equal(far.hp, far.maxHp, "yang kejauhan nggak kena");
  }
});

test("jebakan: nggak ngalangin, siapnya nunggu, terus kena yang nginjek", () => {
  for (const kind of ["pisang", "mercon", "akar", "kubur"] satisfies GuardKind[]) {
    const s = rich([kind], EXTRAS[kind].side);
    quiet(s);
    play(s, 0, 4, 2);
    const early = dummy(s, 4, 2);
    run(s, TRAP[kind].arm * 0.6);
    assert.equal(early.hp, early.maxHp, `${kind} belum siap`);
    run(s, TRAP[kind].arm + 0.5);
    assert.ok(early.hp < early.maxHp, `${kind} kena`);
    assert.ok(s.events.some((e) => e.type === "trap" && e.kind === kind));
    const [trap] = s.guards;
    if (TRAP[kind].uses === 1) assert.equal(trap, undefined, `${kind} sekali pake`);
    else assert.equal(trap?.uses[kind], TRAP[kind].uses - 1);
  }
});

test("tunggangan: bisa berdiri sendiri, bisa dinaikin, dan penunggangnya masih bisa fusion", () => {
  const s = rich(["maung", "bocah", "emak"]);
  quiet(s);
  assert.ok(play(s, 0, 2, 2));
  assert.ok(play(s, 1, 2, 2));
  const g = guardAt(s, 2, 2);
  assert.equal(g?.kind, "bocah");
  assert.equal(g?.mount?.kind, "maung");
  assert.ok(play(s, 2, 2, 2));
  assert.deepEqual(guardAt(s, 2, 2)?.recipe, ["emak"]);
  assert.equal(guardAt(s, 2, 2)?.mount?.kind, "maung", "tunggangannya nggak ilang");
  const near = dummy(s, 3, 2);
  s.events = [];
  run(s, 3);
  assert.ok(near.hp < near.maxHp);
  assert.ok(s.events.some((e) => e.type === "attack" && e.mount), "macannya ikut nyerang");
});

test("penghasil power bisa fusion sama siapa aja: tetep ngasilin power dan dapet serangan pasangannya", () => {
  for (const [maker, mate, side] of [["jamu", "bocah", "penjaga"], ["jenglot", "kunti", "hantu"]] satisfies [GuardKind, GuardKind, Side][]) {
    // dua arah: pasangannya ditaruh di atas penghasil, atau kebalikannya
    for (const [host, extra] of [[maker, mate], [mate, maker]] satisfies [GuardKind, GuardKind][]) {
      const s = rich([host, extra], side);
      quiet(s);
      stack(s, 0, 1, 1, 1, 2);
      const g = guardAt(s, 1, 2);
      assert.equal(g?.kind, host);
      assert.equal(g?.spec.style, guardSpec(mate).style);
      assert.equal(g?.spec.dmg, guardSpec(mate).dmg);
      assert.ok(g && g.maxHp > guardSpec(mate).hp);
      assert.ok(g.spec.cooldown <= guardSpec(mate).cooldown && g.spec.cooldown > guardSpec(mate).cooldown * 0.95, "nggak ikut dicepetin penghasilnya");
      const foe = dummy(s, 4, 2);
      run(s, PRODUCER.first + 0.3);
      assert.ok(foe.hp < foe.maxHp, `${host}+${extra} nyerang`);
      assert.equal(s.drops.length, 1, `${host}+${extra} ngasilin power`);
      assert.equal(s.drops[0]?.value, DROP_VALUE);
    }
  }
});

test("penghasil polos cuma ngasilin power; makin banyak dilebur makin gede isinya, termasuk di badan campuran", () => {
  const value = (count: number, fighter: boolean): number => {
    const s = rich(["jamu", "bocah"]);
    quiet(s);
    stack(s, 0, 0, count, 0, 0);
    if (fighter) {
      again(s);
      assert.ok(play(s, 1, 0, 0));
    }
    const foe = dummy(s, 3, 0);
    run(s, PRODUCER.first + 0.3);
    assert.equal(foe.hp < foe.maxHp, fighter);
    return s.drops[0]?.value ?? 0;
  };
  assert.equal(value(2, false), DROP_VALUE * 3);
  assert.equal(value(2, true), DROP_VALUE * 3);
  const s = rich(["jamu"]);
  stack(s, 0, 0, 10, 0, 0);
  assert.equal(guardAt(s, 0, 0)?.spec.tier, 0, "tanpa petarung nggak ada serangan yang berevolusi");
});

test("ngelebur penghasil power nggak nurunin level karakter dan nggak ngulang jam powernya", () => {
  const s = createSiege(levelAt("penjaga", 0), ["bocah", "jamu"], 5, { bocah: 5 });
  quiet(s);
  stack(s, 0, 1, 1, 1, 1);
  assert.equal(guardAt(s, 1, 1)?.rank, 5);
  const due = guardAt(s, 1, 1)?.nextPower;
  run(s, 2);
  again(s);
  assert.ok(play(s, 0, 1, 1));
  assert.equal(guardAt(s, 1, 1)?.nextPower, due);
  assert.equal(guardAt(s, 1, 1)?.rank, 5);
});

test("penghasil power yang di-upgrade: darahnya nambah dan powernya lebih sering keluar, juga pas udah dilebur", () => {
  const drops = (rank: number, fused: boolean): number => {
    const s = createSiege(levelAt("penjaga", 0), ["jamu", "bocah"], 5, { jamu: rank });
    quiet(s);
    stack(s, 0, 1, fused ? 1 : 0, 0, 0);
    s.events = [];
    run(s, 60);
    return s.events.filter((e) => e.type === "drop").length;
  };
  const hp = (rank: number): number | undefined => {
    const s = createSiege(levelAt("penjaga", 0), ["jamu"], 5, { jamu: rank });
    stack(s, 0, 0, 0, 0, 0);
    return guardAt(s, 0, 0)?.maxHp;
  };
  assert.equal(hp(1), PRODUCER.hp);
  assert.equal(hp(5), makerHp(5));
  assert.ok(makerHp(5) > PRODUCER.hp && makerEvery(5) < makerEvery(1));
  assert.equal(makerEvery(1), PRODUCER.every);
  for (const fused of [false, true]) assert.ok(drops(5, fused) > drops(1, fused), `dilebur: ${fused}`);
});

test("semua yang sekubu bisa dilebur, termasuk jebakan dan tunggangan; beda kubu dan yang udah mentok ditolak", () => {
  assert.equal(merge(tile("bocah"), "pocong"), null);
  assert.equal(merge(tile("jamu"), "jenglot"), null);
  const mine: GuardKind[] = [...ROSTER.penjaga, "jamu", "tombak", "pisang", "mercon", "maung", "naga"];
  for (const a of mine) for (const b of mine) {
    const made = merge(tile(a), b);
    assert.ok(made, `${a} + ${b}`);
    assert.deepEqual([...partsOf(made)].sort(), [a, b].sort(), "bahannya nggak ada yang ilang");
  }
  assert.deepEqual(merge(tile("pisang"), "bocah"), { ...tile("bocah"), recipe: ["pisang"] }, "jebakannya dipungut");
  assert.equal(merge(tile("jamu"), "maung")?.mount, "maung");
  const pack = merge(tile("maung"), "naga");
  assert.ok(pack);
  const rider = merge(pack, "bocah");
  assert.deepEqual([rider?.kind, rider?.mount, rider?.herd], ["bocah", "maung", ["naga"]]);
  const full = tile("bocah", new Array<GuardKind>(MAX_FUSION).fill("bocah"));
  assert.equal(merge(full, "emak"), null);
  assert.equal(merge(full, "naga")?.mount, "naga", "naik tunggangan nggak makan jatah fusion");
});

test("jebakan ditumpuk: jatahnya nambah, dua jenis kena bareng", () => {
  const s = rich(["pisang", "mercon"]);
  quiet(s);
  stack(s, 0, 0, 1, 4, 2);
  assert.equal(guardAt(s, 4, 2)?.uses.pisang, TRAP.pisang.uses * 2);
  again(s);
  assert.ok(play(s, 1, 4, 2));
  const foe = dummy(s, 4, 2);
  run(s, TRAP.mercon.arm + 0.5);
  const sprung = s.events.flatMap((e) => (e.type === "trap" ? [e.kind] : []));
  assert.ok(sprung.includes("pisang") && sprung.includes("mercon"));
  assert.ok(foe.hp < foe.maxHp);
  assert.equal(guardAt(s, 4, 2)?.uses.pisang, TRAP.pisang.uses * 2 - 1, "pisangnya masih sisa");
});

test("jebakan yang dibawa karakter aktif sendiri, terus ngisi lagi", () => {
  const s = rich(["hansip", "pisang"]);
  quiet(s);
  stack(s, 0, 1, 1, 3, 2);
  const g = guardAt(s, 3, 2);
  assert.ok(g);
  g.stunUntil = 0;
  const seconds: number[] = [];
  for (let i = 0; i < 20 / 0.05; i++) {
    if (s.raiders.length === 0) dummy(s, 4, 2);
    for (const r of s.raiders) r.x = 4;
    s.events = [];
    step(s);
    if (s.events.some((e) => e.type === "trap")) seconds.push(s.time);
  }
  assert.ok(seconds.length >= 2, "nggak abis sekali pake");
  assert.ok((seconds[1] ?? 0) - (seconds[0] ?? 0) > 5, "tapi ada jedanya");
});

test("tiap pasangan jenis skill punya satu skill gabungan, dan semuanya bisa dibikin di dua kubu", () => {
  for (const a of SKILL_TYPES) for (const b of SKILL_TYPES) assert.equal(reactionBetween(a, b) !== null, a !== b);
  for (const side of SIDES) {
    const pool = [...ROSTER[side], PRODUCER_OF[side], ...EXTRA_KINDS.filter((k) => EXTRAS[k].side === side)];
    for (const { pair } of REACTIONS) for (const e of pair) assert.ok(pool.some((k) => typeOf(k) === e), `${side} punya ${e}`);
  }
  assert.equal(mixOf(["bocah", "bocah"]).reaction, null, "skill sejenis nggak bikin yang baru");
  assert.equal(mixOf(["bocah", "sate", "bakso", "bakso"]).reaction?.id, "lumpur", "dua jenis terbanyak yang nyala");
  assert.equal(mixOf(["sate", "emak"]).reaction?.id, "badai-api", "ngebakar + ngedorong");
  assert.equal(typeOf("emak"), typeOf("sumo"), "yang skill-nya sama jenisnya juga sama");
  assert.ok(mixOf(["sate", "sate", "bakso", "bakso"]).force > mixOf(["sate", "bakso"]).force);
});

test("semua reaksi beneran kerja: nambah sakit, nahan, atau ngelindungin", () => {
  for (const reaction of REACTIONS) {
    const pairs = SIDES.flatMap((side) => ROSTER[side].flatMap((a) => ROSTER[side].map((b) => [a, b] as const)));
    const pair = pairs.find(([a, b]) => guardSpec(a).reach > 3 && a !== b && mixOf([a, b]).reaction === reaction);
    assert.ok(pair, reaction.name);
    const s = rich([...pair], sideOf(pair[0]));
    quiet(s);
    stack(s, 0, 1, 1, 2, 2);
    const main = dummy(s, 4, 2, 1);
    dummy(s, 5, 2, 2);
    dummy(s, 4.4, 1, 3);
    if (reaction.id === "arwah-api") main.hp = 40;
    const g = guardAt(s, 2, 2);
    assert.ok(g);
    if (reaction.id === "berkah") g.hp = g.maxHp * 0.5;
    if (reaction.id === "gema" || reaction.id === "batu") {
      // yang ini nempel di serangan dan badan, jadi dicek langsung
      main.x = 3;
      main.spec = { ...main.spec, dmg: 50 };
    }
    run(s, 9);
    assert.ok(s.events.some((e) => e.type === "react" && e.id === reaction.id), `${reaction.name} nyala`);
  }
});

test("semua resep rahasia bisa dibikin dari dua urutan, dan ngasih bonusnya", () => {
  assert.equal(new Set(RECIPE_IDS).size, RECIPE_IDS.length);
  for (const r of SECRETS) {
    for (const order of [r.need, [...r.need].reverse()]) {
      const [first, ...rest] = order;
      assert.ok(first);
      const made = rest.reduce<Tile | null>((t, k) => t && merge(t, k), tile(first));
      assert.ok(made, r.name);
      assert.ok(order.every((k) => sideOf(k) === r.side));
      assert.ok(recipesIn(partsOf(made)).includes(r.id), r.name);
      const spec = guardSpec(made.kind, made.recipe, made.mount ? [made.mount, ...made.herd] : []);
      assert.ok(spec.gifts.includes(r.gift));
      assert.ok(r.extra.every((a) => spec.abilities.includes(a)));
      if (r.need.length === 2 && !made.mount && !isMount(made.kind)) assert.equal(spec.name, r.name);
    }
  }
});

test("tiap evolusi milih satu dari dua jurus, dan pilihannya kebawa ke fusion berikutnya", () => {
  const s = rich(["bocah"]);
  quiet(s);
  stack(s, 0, 0, 1, 1, 2);
  const id = guardAt(s, 1, 2)?.id ?? 0;
  assert.equal(choosePick(s, id, 1), false, "belum evolusi, belum boleh milih");
  again(s);
  play(s, 0, 1, 2);
  const g = guardAt(s, 1, 2);
  assert.ok(g);
  assert.equal(pendingPick(g), 1);
  assert.ok(choosePick(s, g.id, 1));
  assert.equal(pendingPick(g), null);
  assert.equal(choosePick(s, g.id, 0), false, "nggak bisa diganti");
  assert.ok(s.events.some((e) => e.type === "skill" && e.name === SKILLS[1][1].name));
  // Beruntun: nggak nembus, tapi lebih sering kena
  const front = dummy(s, 4, 2, 1);
  const back = dummy(s, 5, 2, 2);
  run(s, 5);
  assert.equal(back.hp, back.maxHp);
  assert.ok(front.hp < front.maxHp);
  for (let i = 0; i < 2; i++) {
    again(s);
    play(s, 0, 1, 2);
  }
  const grown = guardAt(s, 1, 2);
  assert.deepEqual(grown?.picks, [1]);
  assert.equal(grown && pendingPick(grown), 2);
});

test("ramalan sebelum naruh cocok sama yang kejadian", () => {
  const s = rich(["hansip", "emak"]);
  play(s, 0, 4, 2);
  const g = guardAt(s, 4, 2);
  assert.ok(g);
  const guess = forecast(g, "emak");
  assert.deepEqual([...guess].sort(), ["pasir", "ronda"]);
  play(s, 1, 4, 2);
  assert.deepEqual(s.events.flatMap((e) => (e.type === "mix" ? [e.found] : [])), [guess]);
  assert.deepEqual(forecast(g, "pocong"), []);
});

test("buku resep: penemuan baru ngasih poin sekali, tonggaknya juga, dan dua HP digabung", () => {
  const start = newProfile();
  const { profile, news } = settleRecipes(start, ["pasir", "ronda"]);
  assert.deepEqual(news.fresh, ["pasir", "ronda"]);
  assert.equal(profile.points, 65);
  assert.equal(settleRecipes(profile, ["pasir"]).profile, profile, "yang udah ketemu nggak dibayar lagi");
  assert.equal(discover(RECIPE_IDS.slice(0, 4), RECIPE_IDS.slice(4, 5)).milestone?.at, MILESTONES[0]?.at);
  const old: Record<string, unknown> = { ...profile };
  delete old["recipes"];
  assert.deepEqual(parseProfile(old)?.recipes, []);
  assert.deepEqual(parseProfile({ ...profile, recipes: ["pasir", "pasir", "ngaco", 3] })?.recipes, ["pasir"]);
  assert.ok(!isRecipe("ngaco"));
  const other = { ...start, recipes: ["uap"] };
  const { next } = reconcile({ profile, updated: 5, base: 1 }, { profile: other, updated: 6, base: 0 }, 10);
  assert.deepEqual([...next.profile.recipes].sort(), ["pasir", "ronda", "uap"]);
});

test("kode racikan: bolak-balik utuh, urutan nggak ngaruh, yang ngaco ditolak", () => {
  const made: Tile = { kind: "bocah", recipe: ["emak", "pisang", "jamu", "sate"], mount: "maung", herd: ["naga"], picks: [1, 0] };
  const code = encodeBrew(made);
  assert.ok(code.length <= 16 && /^[A-Za-z0-9.-]+$/.test(code), "pendek dan aman buat link");
  const back = decodeBrew(` ${code} `);
  assert.ok(back);
  assert.equal(encodeBrew(back), code);
  assert.deepEqual([...partsOf(back)].sort(), [...partsOf(made)].sort());
  assert.deepEqual(back.picks, [1, 0]);
  assert.equal(encodeBrew({ ...made, recipe: [...made.recipe].reverse() }), code);
  assert.ok(rebuild(back));
  for (const bad of ["", "DC", "halo", `${code}x`, code.slice(0, -2), `DC${"A".repeat(40)}`, encodeBrew({ ...made, recipe: ["pocong"] }), encodeBrew({ ...made, recipe: [], picks: [1, 1, 1] })]) {
    assert.equal(decodeBrew(bad), null, bad);
  }
});

test("racikan yang makin tebel dan campur nilainya makin gede; buku nyimpen yang paling kuat", () => {
  const at = (n: number): Tile => tile("bocah", new Array<GuardKind>(n).fill("emak"));
  for (let n = 1; n < MAX_FUSION; n++) assert.ok(rate(at(n + 1)).total > rate(at(n)).total);
  const codes = Array.from({ length: MAX_FUSION }, (_, i) => encodeBrew(at(i + 1)));
  const mates: GuardKind[] = ["sate", "bakso", "silat", "pakrt", "ustaz"];
  for (const a of mates) for (const b of mates) codes.push(encodeBrew(tile("hansip", [a, b])));
  const book = addBrews([], [...codes, "ngaco"]);
  assert.equal(book.length, BREW_SLOTS);
  assert.equal(book[0], encodeBrew(at(MAX_FUSION)));
  assert.deepEqual(addBrews(book, codes), book, "yang sama nggak dobel");
});

test("fusion sampai evolusi terakhir kekejar dalam satu level biasa, dengan tempo orang beneran", () => {
  for (const side of SIDES) {
    const index = 14;
    const owned: GuardKind[] = [...STARTERS[side], ...EXTRA_KINDS.filter((k) => EXTRAS[k].side === side && EXTRAS[k].after < index)];
    const deepest = [1, 2, 3, 4, 5, 6, 7].map((seed) => {
      let top = 0;
      const ranks = Object.fromEntries([...STARTERS[side], PRODUCER_OF[side]].map((k) => [k, 3]));
      const s = autoplay(levelAt(side, index), owned, seed * 17, ranks, { think: 0.9, catch: 0.88, brew: true });
      for (const g of s.guards) top = Math.max(top, g.recipe.length);
      return top;
    });
    assert.ok(deepest.filter((n) => n >= 6).length >= 4, `${side}: ${deepest.join(" ")}`);
  }
});

test("jurus besar: tiap jenis kena sesuai jangkauannya, dan racikan beda jurusnya beda", () => {
  const kinds = new Set(REACTIONS.map((r) => r.blast));
  assert.ok(kinds.size >= 8);
  const cast = (kind: GuardKind, mates: readonly GuardKind[], seconds: number): { kinds: Set<string>; hurt: boolean[] } => {
    const s = rich([kind, ...mates], sideOf(kind));
    quiet(s);
    again(s);
    play(s, 0, 1, 2);
    mates.forEach((_, i) => {
      again(s);
      assert.ok(play(s, i + 1, 1, 2));
    });
    // nggak nembak: yang diliat cuma jurus besarnya
    for (const g of s.guards) g.nextAttack = Infinity;
    const foes = [dummy(s, 4, 2, 1), dummy(s, 8, 2, 2), dummy(s, 5, 0, 3), dummy(s, 6, 4, 4)];
    const used = new Set<string>();
    s.events = [];
    run(s, seconds);
    for (const e of s.events) if (e.type === "blast") used.add(e.kind);
    return { kinds: used, hurt: foes.map((f) => f.hp < f.maxHp) };
  };
  const row = cast("ustaz", [], 6);
  assert.deepEqual([...row.kinds], ["laser"]);
  assert.deepEqual(row.hurt, [true, true, false, false], "laser cuma barisnya, tapi sampai ujung");
  assert.deepEqual(cast("gende", [], 6).hurt, [true, true, true, true], "gempa kena semua baris");
  const deep: GuardKind[] = ["naga", "mercon", "sate", "sate", "bocah", "bocah", "bocah"];
  const doom = cast("sate", deep, 7);
  assert.deepEqual([...doom.kinds], ["nuklir"]);
  assert.deepEqual(doom.hurt, [true, true, true, true]);
  assert.ok(!cast("sate", ["naga", "mercon"], 7).kinds.has("nuklir"), "nuklir cuma buat yang udah evolusi terakhir");
});

test("penguat: peluru yang lewat jadi lebih sakit, dobel, atau mantul; yang di belakangnya nggak ngaruh", () => {
  const total = (side: Side, shooter: GuardKind, boost: GuardKind | null, col = 4): { main: number; side: number; burning: boolean; weak: boolean } => {
    const s = rich([shooter, ...(boost ? [boost] : [])], side);
    quiet(s);
    again(s);
    play(s, 0, 2, 2);
    if (boost) play(s, 1, col, 2);
    const main = dummy(s, 7, 2, 1);
    const beside = dummy(s, 7, 1, 2);
    run(s, 10);
    return { main: main.maxHp - main.hp, side: beside.maxHp - beside.hp, burning: main.burnUntil > 0, weak: main.weakUntil > 0 };
  };
  const plain = total("penjaga", "sumpit", null);
  const fire = total("penjaga", "sumpit", "obor");
  assert.ok(fire.main > plain.main * 1.5 && fire.burning);
  assert.ok(total("penjaga", "sumpit", "gong").main > plain.main * 1.6);
  assert.equal(total("penjaga", "sumpit", "obor", 1).main, plain.main, "penguat di belakang penembak nggak dilewatin");
  const bone = total("hantu", "jerangkong", null);
  const cursed = total("hantu", "jerangkong", "menyan");
  assert.ok(cursed.main > bone.main * 1.4 && cursed.weak);
  assert.equal(bone.side, 0);
  assert.ok(total("hantu", "jerangkong", "cermin").side > 0, "cermin mantulin ke baris sebelah");
});

test("Ki Dalang dan Kuyang nyerang tiga baris, walau baris sendiri kosong", () => {
  for (const kind of ["dalang", "kuyang"] satisfies GuardKind[]) {
    const s = rich([kind], EXTRAS[kind].side);
    quiet(s);
    play(s, 0, 1, 2);
    const foes = [dummy(s, 5, 1, 1), dummy(s, 6, 3, 2)];
    const far = dummy(s, 5, 0, 3);
    run(s, 8);
    assert.ok(foes.every((f) => f.hp < f.maxHp), kind);
    assert.equal(far.hp, far.maxHp);
  }
});

test("karakter khusus kebuka satu-satu dari menang level", () => {
  assert.deepEqual(extrasOpen(newSaga(), "penjaga"), []);
  for (const kind of EXTRA_KINDS) {
    const { side, after } = EXTRAS[kind];
    assert.equal(extraFrom(side, after), kind);
    const saga = { ...newSaga(), [side]: Array.from({ length: after + 1 }, () => 1 as const) };
    assert.ok(extrasOpen(saga, side).includes(kind));
  }
});

test("penghasil power ngejatuhin power yang bisa diambil", () => {
  const s = rich(["jamu"]);
  s.nextSky = Infinity;
  play(s, 0, 0, 0);
  run(s, PRODUCER.first + 0.2);
  const [drop] = s.drops;
  assert.equal(drop?.from, "karakter");
  assert.ok(drop);
  const before = s.power;
  assert.ok(collect(s, drop.id));
  assert.equal(s.power, before + drop.value);
  assert.equal(collect(s, drop.id), false);
});

test("power juga jatuh sendiri, dan ilang kalau nggak diambil", () => {
  const s = rich([]);
  run(s, 6);
  assert.ok(s.drops.length > 0);
  const id = s.drops[0]?.id;
  run(s, 12);
  assert.ok(!s.drops.some((d) => d.id === id));
});

test("penyerang dateng dari kanan, jalan ke kiri, dan berhenti di depan penjaga", () => {
  const s = rich(["hansip"]);
  const r = firstRaider(s);
  assert.ok(r.x > TILES - 0.5);
  r.leaped = true;
  play(s, 0, 5, r.row);
  const from = r.x;
  run(s, 6);
  assert.ok(r.x < from);
  run(s, 14);
  assert.ok(r.x > 5, "ketahan di depan Hansip");
  const wall = guardAt(s, 5, r.row);
  assert.ok(wall && wall.hp < wall.maxHp, "Hansipnya digebukin");
});

test("penembak cuma nembak baris sendiri", () => {
  const s = rich(["bocah"]);
  const r = firstRaider(s);
  play(s, 0, 1, (r.row + 1) % LANES);
  run(s, 8);
  assert.equal(r.hp, r.maxHp);
});

test("penyelamat baris nyapu satu baris, cuma sekali; yang berikutnya jebol = kalah", () => {
  const s = rich([]);
  const r = firstRaider(s);
  r.x = 0;
  run(s, 3);
  assert.equal(s.rescues[r.row]?.state !== "siap", true);
  assert.equal(r.hp, 0);
  assert.equal(rescuesLeft(s), LANES - 1);
  assert.equal(s.result, null);
  run(s, 3);
  const next = firstRaider(s);
  next.row = r.row;
  next.x = BREACH_X + 0.05;
  run(s, 1);
  assert.equal(s.result, "kalah");
});

test("bos nggak langsung tumbang kena penyelamat", () => {
  const s = rich([], "penjaga", 9);
  const r = firstRaider(s);
  const boss: Raider = { ...r, id: 9999, boss: true, hp: 1000, maxHp: 1000, row: 0, x: -0.4, leaped: true };
  s.raiders = [boss];
  run(s, 1.5);
  assert.ok(boss.hp > 0 && boss.hp <= 830);
  assert.ok(boss.x > 2, "mental ke belakang");
});

test("angkat penjaga: petaknya kosong, sebagian power balik", () => {
  const s = rich(["bocah"]);
  play(s, 0, 2, 2);
  const before = s.power;
  assert.ok(dig(s, 2, 2));
  assert.equal(guardAt(s, 2, 2), undefined);
  assert.ok(s.power > before && s.power < 990);
  assert.equal(dig(s, 2, 2), false);
});

test("semua 60 level sah: penyerangnya kubu lawan, jenis baru satu-satu, bos di level 10", () => {
  for (const side of SIDES) {
    for (let i = 0; i < LEVEL_COUNT; i++) {
      const level = levelAt(side, i);
      assert.ok(level.raiders.length > 0 && level.title.length > 0 && level.landName.length > 0);
      for (const kind of level.raiders) assert.notEqual(UNITS[kind].side, side);
      assert.equal(level.boss !== null, level.number === 10);
      if (level.boss) assert.ok(level.boss.name);
      assert.ok(level.big.includes(level.waves - 1));
      assert.ok(suggestDeck(level, ROSTER[side]).length === level.deck);
      if (i > 0) assert.ok(level.budget(1) > 0);
    }
  }
});

test("penyerang kesebar ke semua baris", () => {
  const s = rich([], "penjaga", 4);
  const rows = new Set<number>();
  for (let i = 0; i < 3000; i++) {
    step(s);
    for (const r of s.raiders) {
      rows.add(r.row);
      r.x = Math.max(r.x, 4);
    }
  }
  assert.equal(rows.size, LANES);
});

test("strategi yang bener menang, naruh asal kalah", () => {
  for (const side of SIDES) {
    // level 1 sampai 2 masih buat belajar; abis itu yang asal harus kalah
    for (const index of [4, 14, 24]) {
      const world = Math.floor(index / 10);
      const units = ROSTER[side].filter((k) => UNITS[k].starter || (world > 0 && UNITS[k].origin === "nusantara") || (world > 1 && UNITS[k].origin === "jepang"));
      const owned: GuardKind[] = [...units, ...EXTRA_KINDS.filter((k) => EXTRAS[k].side === side && EXTRAS[k].after < index)];
      // sama kayak anggapan di tools/balance-adventure.ts: semua di-upgrade seperlunya, termasuk penghasil powernya
      const ranks = Object.fromEntries([...units, PRODUCER_OF[side]].map((k) => [k, Math.min(5, 2 + world)]));
      // yang mikir di sini pemain jago: cepet dan ngeracik, soalnya setelannya emang buat yang udah jago
      const wins = (careless: boolean): number =>
        [1, 2, 3, 4, 5, 6, 7, 8].filter((seed) => autoplay(levelAt(side, index), owned, seed * 31, ranks, careless ? { think: 2, catch: 0.75, careless } : { think: 0.6, catch: 0.95, brew: true }).result === "menang").length;
      const [smart, random] = [wins(false), wins(true)];
      assert.ok(smart >= 5, `${side} level ${index + 1}: yang mikir menang ${smart} dari 8`);
      assert.ok(random <= 2, `${side} level ${index + 1}: yang asal menang ${random} dari 8`);
    }
    const first = autoplay(levelAt(side, 0), STARTERS[side], 2);
    assert.equal(first.result, "menang");
    assert.ok(autoplay(levelAt(side, 9), STARTERS[side], 3).result, "level bos pasti kelar");
  }
});

test("nggak ngapa-ngapain pasti kalah", () => {
  const s = rich([]);
  run(s, 400);
  assert.equal(s.result, "kalah");
});

test("seed dan perintah sama, hasilnya sama", () => {
  const a = autoplay(levelAt("hantu", 5), STARTERS.hantu, 77);
  const b = autoplay(levelAt("hantu", 5), STARTERS.hantu, 77);
  assert.equal(a.time, b.time);
  assert.equal(a.result, b.result);
});

test("bintang: utuh semua 3, sisa tiga 2, selain itu 1", () => {
  const s = rich([]);
  assert.equal(starsNow(s), 3);
  s.rescues.slice(0, 2).forEach((r) => (r.state = "abis"));
  assert.equal(starsNow(s), 2);
  s.rescues.forEach((r) => (r.state = "abis"));
  assert.equal(starsNow(s), 1);
});

test("menang ngebuka level berikutnya, bintang terbaik yang disimpen, main ulang poinnya lebih kecil", () => {
  let saga = newSaga();
  assert.ok(isOpen(saga, "penjaga", 0) && !isOpen(saga, "penjaga", 1));
  const win = finish(saga, "penjaga", 0, 2);
  saga = win.saga;
  assert.ok(isOpen(saga, "penjaga", 1) && !isOpen(saga, "hantu", 1));
  assert.equal(frontier(saga, "penjaga"), 1);
  const again = finish(saga, "penjaga", 0, 1);
  assert.equal(again.saga.penjaga[0], 2);
  assert.ok(again.points < win.points);
  assert.equal(finish(saga, "penjaga", 1, 0).saga, saga, "kalah nggak ngubah bintang");
});

test("poin adventure masuk dompet toko; bos pertama ngebuka karakter Jepang", () => {
  const before = newProfile();
  const { profile } = settleSaga(before, "hantu", 0, 3);
  assert.ok(profile.points > before.points);
  assert.equal(shopState({ ...profile, points: 9999 }, "ninja"), "terkunci");
  const boss = settleSaga(profile, "hantu", 9, 1);
  assert.equal(boss.opened?.id, "jepang");
  assert.equal(shopState({ ...boss.profile, points: 9999 }, "ninja"), "bisa");
  assert.equal(boss.profile.level, before.level, "level mode battle nggak keganggu");
});

test("simpanan: data lama tanpa adventure tetep kebaca, data ngaco dibersihin, dua HP digabung", () => {
  const old: Record<string, unknown> = { ...newProfile() };
  delete old["saga"];
  assert.deepEqual(parseProfile(old)?.saga, newSaga());
  assert.deepEqual(parseSaga({ penjaga: [3, 9, "x"], hantu: 4 }), { penjaga: [3, 0, 0], hantu: [] });
  assert.deepEqual(mergeSaga({ penjaga: [1, 3], hantu: [] }, { penjaga: [2], hantu: [1] }), { penjaga: [2, 3], hantu: [1] });
  const mine = { profile: { ...newProfile(), saga: { penjaga: [3] as const, hantu: [] } }, updated: 20, base: 5 };
  const theirs = { profile: { ...newProfile(), saga: { penjaga: [], hantu: [2] as const } }, updated: 15, base: 15 };
  const { next } = reconcile(mine, theirs, 30);
  assert.deepEqual(next.profile.saga, { penjaga: [3], hantu: [2] });
});

test("cast-ringan.bin masih cocok sama rancangannya (kalau gagal: npm run bake:adventure)", () => {
  const file = new Uint8Array(readFileSync(new URL("../src/ui/adventure/cast-ringan.bin", import.meta.url)));
  const { header, geos } = open(file, (data) => new Uint8Array(inflateSync(data)));
  assert.equal(header.hash, lightHash());
  for (const kind of [...ROSTER.penjaga, ...ROSTER.hantu, "jamu", "jenglot"]) assert.ok(geos.has(kind), kind);
});

/** penyerang boneka di petak tertentu, buat ngetes aturan baru */
const pair = (s: Siege): [Raider, Raider] => {
  const a = dummy(s, 6, 2, 501);
  const b = dummy(s, 6.5, 2, 502);
  return [a, b];
};

test("batas fusion naik ikut level", () => {
  assert.deepEqual([0, 9, 19, 29].map((i) => levelAt("penjaga", i).fusionCap), [2, 5, 8, MAX_FUSION]);
  const s = createSiege(levelAt("penjaga", 0), ["bocah"], 5);
  stack(s, 0, 0, 2, 2, 2);
  again(s);
  const [card] = s.cards;
  assert.ok(card);
  assert.equal(refusal(s, card, 2, 2), "mentok");
});

test("musuh gabung di tengah level: dua badan jadi satu yang lebih tebel, dan bisa digagalin", () => {
  assert.equal(levelAt("penjaga", 0).foeFusions, 0);
  const start = (): Siege => {
    const s = createSiege(levelAt("penjaga", 14), [], 5);
    quiet(s);
    s.wave = s.level.waves;
    return s;
  };
  const s = start();
  const [a, b] = pair(s);
  const hp = a.maxHp + b.maxHp;
  run(s, FOE.ritual + 0.5);
  assert.equal(s.raiders.length, 1);
  const [made] = s.raiders;
  assert.ok(made);
  assert.equal(made.fused.length, 1);
  assert.equal(made.maxHp, Math.round(hp * FOE.bonus));
  assert.ok(s.events.some((e) => e.type === "gabung"));

  const stopped = start();
  const [host, guest] = pair(stopped);
  run(stopped, 0.2);
  assert.ok(stopped.ritual);
  guest.hp = 0;
  run(stopped, FOE.ritual);
  assert.deepEqual(stopped.raiders.map((r) => [r.id, r.fused.length]), [[host.id, 0]]);
});

test("aturan dunia: mulai level 7, ada yang jago, ada yang loyo, loyonya ilang kalau dilebur", () => {
  assert.equal(levelAt("penjaga", 5).rule, null);
  assert.deepEqual([6, 10, 20].map((i) => levelAt("penjaga", i).rule), ["gelap", "salju", "purnama"]);
  assert.equal(affinity("gelap", ["sate"]), AFFINITY.strong);
  assert.equal(affinity("gelap", ["bakso"]), AFFINITY.weak);
  assert.equal(affinity("gelap", ["bakso", "hansip"]), 1);
  assert.equal(affinity(null, ["bakso"]), 1);
});

test("badai salju ngebekuin yang nggak tahan dingin", () => {
  const s = rich(["bakso", "hansip"], "penjaga", 10);
  quiet(s);
  again(s);
  play(s, 0, 1, 0);
  again(s);
  play(s, 1, 1, 1);
  run(s, BLIZZARD.first + 0.2);
  assert.ok((guardAt(s, 1, 0)?.frozenUntil ?? 0) > s.time, "bakso beku");
  assert.ok((guardAt(s, 1, 1)?.frozenUntil ?? 0) <= s.time, "hansip tahan");
});

test("mati lampu: yang di tempat gelap nggak keliatan, kecuali ada lampu", () => {
  const s = rich(["bocah", "sate"], "penjaga", 6);
  quiet(s);
  assert.equal(lit(s, 7, 2), false);
  again(s);
  play(s, 1, 0, 2);
  assert.equal(lit(s, 7, 2), true);
});

test("tiap bos punya tiga babak jurus, ganti sesuai darahnya", () => {
  for (const side of SIDES) {
    for (const index of [9, 19, 29]) {
      const boss = levelAt(side, index).boss;
      assert.ok(boss && bossInfo(boss.kind, boss.mate), `${side} ${index}`);
    }
  }
  assert.deepEqual([1, 0.5, 0.1].map(phaseFor), [0, 1, 2]);
  const s = rich(["hansip"], "penjaga", 9);
  quiet(s);
  play(s, 0, 2, 2);
  const boss: Raider = { ...dummy(s, 7, 2, 700), kind: "gende", mate: "banas", boss: true, hp: 1000, maxHp: 1000, nextSkill: 0, nextHop: Infinity };
  s.raiders = [boss];
  s.events = [];
  run(s, 0.1);
  assert.ok(s.events.some((e) => e.type === "skillHit"));
  boss.hp = 300;
  s.events = [];
  run(s, 0.1);
  assert.ok(s.events.some((e) => e.type === "phase" && e.step === 3));
});

test("slot kartu dibeli pake poin, mentok di tiga", () => {
  let profile = { ...newProfile(), points: 10000 };
  for (let i = 0; i < SLOT_PRICES.length; i++) profile = buySlot(profile) ?? profile;
  assert.equal(profile.slots, SLOT_PRICES.length);
  assert.equal(profile.points, 10000 - SLOT_PRICES.reduce<number>((a, b) => a + b, 0));
  assert.equal(buySlot(profile), null);
  assert.equal(parseProfile(JSON.parse(JSON.stringify(profile)))?.slots, SLOT_PRICES.length);
});

test("penghasil power yang kebanyakan hasilnya nyusut", () => {
  const s = rich(["jamu"]);
  quiet(s);
  for (let i = 0; i < MAKERS.full + 4; i++) {
    again(s);
    assert.ok(play(s, 0, i % 9, Math.floor(i / 9)));
  }
  assert.ok(makerYield(s) < 1);
});
