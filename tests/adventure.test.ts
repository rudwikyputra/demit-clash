import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { inflateSync } from "node:zlib";
import { autoplay } from "../src/engine/adventure/autoplay.ts";
import { canMerge, guardSpec, PRODUCER } from "../src/engine/adventure/guards.ts";
import { LEVEL_COUNT, levelAt } from "../src/engine/adventure/levels.ts";
import { finish, frontier, isOpen, mergeSaga, newSaga, parseSaga } from "../src/engine/adventure/saga.ts";
import {
  BREACH_X, collect, createSiege, dig, guardAt, LANES, play, type Raider, refusal, rescuesLeft, type Siege, starsNow, step, suggestDeck, TILES,
} from "../src/engine/adventure/siege.ts";
import { newProfile, parseProfile, settleSaga, shopState } from "../src/engine/progress.ts";
import { reconcile } from "../src/engine/sync.ts";
import type { Side } from "../src/engine/types.ts";
import { ROSTER, STARTERS, UNITS } from "../src/engine/units.ts";
import { lightHash } from "../src/ui/adventure/hash.ts";
import { open } from "../src/ui/three/clay/format.ts";

const SIDES = ["penjaga", "hantu"] satisfies Side[];
const rich = (deck: Parameters<typeof createSiege>[1], side: Side = "penjaga", index = 0): Siege => {
  const s = createSiege(levelAt(side, index), deck, 5);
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

test("naruh di atas temen sekubu jadi fusion: kemampuan dua-duanya, nggak bisa dua kali", () => {
  const s = rich(["hansip", "emak", "silat"]);
  assert.ok(play(s, 0, 4, 2));
  assert.ok(play(s, 1, 4, 2));
  const made = guardAt(s, 4, 2);
  assert.equal(s.guards.length, 1);
  assert.equal(made?.mate, "emak");
  assert.equal(made?.spec.name, "Emak Ronda");
  assert.ok(made && made.maxHp > guardSpec("hansip").hp && made.spec.abilities.includes("tebal") && made.spec.abilities.includes("dorong"));
  assert.equal(play(s, 2, 4, 2), false, "yang udah fusion nggak bisa digabung lagi");
});

test("penghasil power nggak ikut fusion", () => {
  assert.equal(canMerge("jamu", null, "bocah"), false);
  assert.equal(canMerge("bocah", null, "jamu"), false);
  assert.equal(canMerge("bocah", null, "pocong"), false);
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
  assert.ok(boss.hp > 0 && boss.hp <= 700);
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

test("pemain biasa bisa menang di level awal dua kubu, dan pertandingannya pasti kelar", () => {
  for (const side of SIDES) {
    let wins = 0;
    for (let seed = 1; seed <= 4; seed++) {
      const s = autoplay(levelAt(side, 0), STARTERS[side], seed);
      assert.ok(s.result);
      if (s.result === "menang") wins++;
    }
    assert.ok(wins >= 3, `${side} menang ${wins} dari 4`);
    const boss = autoplay(levelAt(side, 9), STARTERS[side], 3);
    assert.ok(boss.result);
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
