import assert from "node:assert/strict";
import { test } from "node:test";
import { newProfile, type Profile } from "../src/engine/progress.ts";
import { emptySave, reconcile, type Saved } from "../src/engine/sync.ts";

const save = (over: Partial<Profile>, updated: number, base: number): Saved => ({ profile: { ...newProfile(), ...over }, updated, base });

test("HP baru ngambil data akun", () => {
  const { next, push } = reconcile(emptySave(), save({ level: 8, best: 8 }, 500, 500), 1000);
  assert.equal(next.profile.level, 8);
  assert.equal(push, false);
});

test("sempet diubah sebelum akun kebaca: digabung, bukan nimpa", () => {
  const local = save({ skills: ["petir", "obat", "api"] }, 900, 0);
  const remote = save({ level: 8, stars: 1, best: 8, points: 900, owned: ["samurai"] }, 500, 500);
  const { next, push } = reconcile(local, remote, 1000);
  assert.equal(next.profile.level, 8);
  assert.equal(next.profile.points, 900);
  assert.deepEqual(next.profile.owned, ["samurai"]);
  assert.deepEqual(next.profile.skills, ["petir", "obat", "api"]);
  assert.equal(push, true);
});

test("turun level di HP ini tetep kesimpen", () => {
  const { next, push } = reconcile(save({ level: 2, best: 3 }, 700, 500), save({ level: 3, best: 3 }, 500, 500), 1000);
  assert.equal(next.profile.level, 2);
  assert.equal(push, true);
});

test("akun masih kosong: kirim kalau ada isinya", () => {
  assert.equal(reconcile(emptySave(), null, 1).push, false);
  assert.equal(reconcile(save({ points: 30 }, 5, 0), null, 10).push, true);
});

test("gabung data: poin yang udah dipake upgrade nggak balik", () => {
  // dua HP mulai dari 1500 poin; yang satu ngabisin buat upgrade, yang lain dapet 100
  const spentAll = save({ points: 0, ranks: { emak: 5 } }, 900, 500);
  const earnedMore = save({ points: 1600 }, 800, 800);
  const { next } = reconcile(spentAll, earnedMore, 1000);
  assert.equal(next.profile.ranks.emak, 5);
  assert.equal(next.profile.points, 100);
});
