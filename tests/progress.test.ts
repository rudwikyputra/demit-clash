import assert from "node:assert/strict";
import { test } from "node:test";
import {
  benchOf, buy, difficulty, enemyPool, enemySkills, forfeit, MAX_RANK, newGame, newProfile, parseGame, parseProfile, type Profile, settle, shopState, toggleSkill, upgrade, upgradeState, worldOf,
} from "../src/engine/progress.ts";
import { reconcile } from "../src/engine/sync.ts";
import { ROSTER, STARTERS, UNITS } from "../src/engine/units.ts";

const at = (over: Partial<Profile>): Profile => ({ ...newProfile(), ...over });

test("menang nambah bintang, menang tanpa luka dapet dua", () => {
  assert.equal(settle(newProfile(), true, false).profile.stars, 1);
  assert.equal(settle(newProfile(), true, true).profile.stars, 2);
});

test("tiga bintang naik level, sisanya kebawa", () => {
  const report = settle(at({ stars: 2 }), true, true);
  assert.equal(report.profile.level, 2);
  assert.equal(report.profile.stars, 1);
  assert.equal(report.level, 1);
});

test("kalah ilang bintang, bintang kosong turun level, level 1 nggak bisa turun", () => {
  assert.equal(settle(at({ stars: 2 }), false, false).profile.stars, 1);
  const down = settle(at({ level: 3, best: 3 }), false, false);
  assert.equal(down.profile.level, 2);
  assert.equal(down.profile.stars, 2);
  assert.equal(down.profile.best, 3, "rekor tertinggi nggak ilang");
  const floor = settle(newProfile(), false, false).profile;
  assert.equal(floor.level, 1);
  assert.equal(floor.stars, 0);
});

test("nyerah ilang bintang tapi nggak dapet poin", () => {
  const out = forfeit(at({ stars: 2, points: 50 }));
  assert.equal(out.stars, 1);
  assert.equal(out.points, 50);
});

test("poin: menang lebih gede di level tinggi, kalah tetep dapet dikit", () => {
  assert.equal(settle(newProfile(), true, false).points, 100);
  assert.equal(settle(at({ level: 4, best: 4 }), true, false).points, 160);
  assert.equal(settle(newProfile(), false, false).profile.points, 30);
});

test("dunia ganti tiap tiga level, pengumumannya cuma sekali", () => {
  assert.deepEqual([1, 3, 4, 6, 7, 30].map((l) => worldOf(l).id), ["nusantara", "nusantara", "jepang", "jepang", "eropa", "eropa"]);
  assert.equal(settle(at({ level: 3, best: 3, stars: 2 }), true, false).unlocked?.id, "jepang");
  assert.equal(settle(at({ level: 3, best: 4, stars: 2 }), true, false).unlocked, null);
});

test("lawan ganti ngikutin dunia dan makin kuat", () => {
  for (const side of ["hantu", "penjaga"] as const) {
    assert.ok(enemyPool(side, 1).every((k) => UNITS[k].origin === "nusantara"));
    assert.ok(enemyPool(side, 4).every((k) => UNITS[k].origin === "jepang"));
    assert.ok(enemyPool(side, 7).every((k) => UNITS[k].origin === "eropa"));
    assert.ok(enemyPool(side, 4).length >= 3);
  }
  assert.ok(difficulty(5).might > difficulty(1).might);
  assert.ok(difficulty(5).think < difficulty(1).think);
  assert.ok(difficulty(5).fusionChance > difficulty(1).fusionChance);
  assert.equal(new Set(enemySkills(8, Math.random)).size, 3);
});

test("toko: karakter dunia lain kekunci sampai levelnya kecapai", () => {
  assert.equal(shopState(at({ points: 999 }), "samurai"), "terkunci");
  assert.equal(shopState(at({ points: 100 }), "pakrt"), "kurang");
  assert.equal(shopState(at({ points: 999, best: 4 }), "samurai"), "bisa");
  const bought = buy(at({ points: 250 }), "pakrt");
  assert.ok(bought);
  assert.equal(bought.points, 50);
  assert.equal(shopState(bought, "pakrt"), "punya");
  assert.equal(buy(bought, "pakrt"), null);
  assert.deepEqual(benchOf(bought, "penjaga"), [...STARTERS.penjaga, "pakrt"]);
  assert.deepEqual(benchOf(bought, "hantu"), STARTERS.hantu);
});

test("tiap kubu punya 6 bawaan dan 10 yang bisa dibeli", () => {
  for (const side of ["hantu", "penjaga"] as const) {
    assert.equal(STARTERS[side].length, 6);
    assert.equal(ROSTER[side].length, 16);
  }
});

test("jurus: paling banyak tiga, bisa dicopot", () => {
  const full = newProfile();
  assert.equal(toggleSkill(full, "petir"), full);
  const two = toggleSkill(full, "beku");
  assert.deepEqual(two.skills, ["tameng", "meteor"]);
  assert.deepEqual(toggleSkill(two, "petir").skills, ["tameng", "meteor", "petir"]);
});

test("data simpenan yang rusak ditolak atau dirapihin", () => {
  assert.equal(parseProfile(null), null);
  assert.equal(parseProfile({ level: 0, stars: 0, best: 1, points: 0 }), null);
  assert.equal(parseProfile({ level: 2, stars: 5, best: 2, points: 0 }), null);
  const fixed = parseProfile({ level: 2, stars: 1, best: 2, points: 10, owned: ["pakrt", "naga", "hansip", "pakrt"], skills: ["petir", "petir"] });
  assert.ok(fixed);
  assert.deepEqual(fixed.owned, ["pakrt"]);
  assert.equal(fixed.skills.length, 3);
});

test("laporan bintang nunjukin yang beneran berubah", () => {
  assert.equal(settle(newProfile(), false, false).stars, 0);
  assert.equal(settle(at({ level: 3, best: 3 }), false, false).stars, -1);
  assert.equal(settle(at({ stars: 2 }), true, true).stars, 2);
});

test("level dan jurus dikunci per pertandingan, data rusak ditolak", () => {
  const game = newGame(at({ level: 5, best: 5 }), Math.random);
  assert.equal(game.level, 5);
  assert.deepEqual(parseGame(JSON.parse(JSON.stringify(game))), game);
  assert.equal(parseGame({ level: 5, skills: ["beku"], foeSkills: [] }), null);
});

test("upgrade: bayar pake poin, mentok di level 5, harus punya dulu", () => {
  assert.equal(upgradeState(at({ points: 9999 }), "samurai"), "belum-punya");
  assert.equal(upgradeState(at({ points: 100 }), "hansip"), "kurang");
  let profile = at({ points: 1500 });
  for (let i = 0; i < 4; i++) {
    const next = upgrade(profile, "hansip");
    assert.ok(next);
    profile = next;
  }
  assert.equal(profile.points, 0);
  assert.equal(profile.ranks.hansip, 5);
  assert.equal(upgradeState(at({ points: 9999, ranks: { hansip: 5 } }), "hansip"), "mentok");
  assert.deepEqual(parseProfile(JSON.parse(JSON.stringify(profile)))?.ranks, { hansip: 5 });
  assert.deepEqual(parseProfile({ ...profile, ranks: { hansip: 99, naga: 3, emak: "x" } })?.ranks, { hansip: 5 });
});

test("penghasil power bisa di-upgrade dari awal, kesimpen, dan nggak ilang pas nyocokin akun", () => {
  let profile: Profile = { ...newProfile(), points: 1500 };
  for (const kind of ["jamu", "jenglot"] as const) assert.equal(upgradeState(profile, kind), "bisa");
  for (let rank = 1; rank < MAX_RANK; rank++) profile = upgrade(profile, "jamu") ?? profile;
  assert.equal(profile.ranks.jamu, MAX_RANK);
  assert.equal(profile.points, 0);
  assert.equal(upgradeState({ ...profile, points: 9999 }, "jamu"), "mentok");
  assert.equal(upgradeState(profile, "jenglot"), "kurang");
  assert.deepEqual(parseProfile(JSON.parse(JSON.stringify(profile)))?.ranks, { jamu: 5 });
  const phone = { profile: { ...profile, points: 10 }, updated: 900, base: 500 };
  const account = { profile: { ...newProfile(), points: 1400, ranks: { jenglot: 2 } }, updated: 800, base: 500 };
  const { next } = reconcile(phone, account, 1000);
  assert.deepEqual(next.profile.ranks, { jamu: 5, jenglot: 2 });
});
