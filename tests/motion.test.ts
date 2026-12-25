import assert from "node:assert/strict";
import { test } from "node:test";
import { ATTACK_SECONDS, blink, damp, drop, spring, springStep, swing } from "../src/ui/three/motion.ts";

test("serang: ancang-ancang dulu, baru nyentak, terus balik diam", () => {
  const early = swing(0.06);
  assert.ok(early.wind > 0.5 && early.hit === 0);
  assert.ok(swing(0.17).hit > 0.99);
  assert.deepEqual(swing(ATTACK_SECONDS), { wind: 0, hit: 0 });
  assert.deepEqual(swing(-1), { wind: 0, hit: 0 });
});

test("serang: gerakannya nyambung, nggak loncat antar frame", () => {
  let before = swing(0);
  for (let age = 0.002; age < ATTACK_SECONDS + 0.02; age += 0.002) {
    const now = swing(age);
    assert.ok(Math.abs(now.wind - before.wind) < 0.08 && Math.abs(now.hit - before.hit) < 0.08, `umur ${age}`);
    before = now;
  }
});

test("ngejar tujuan sama cepetnya di 30 dan 60 fps", () => {
  let slow = 0;
  let quick = 0;
  for (let i = 0; i < 30; i++) slow = damp(slow, 1, 1 / 30, 8);
  for (let i = 0; i < 60; i++) quick = damp(quick, 1, 1 / 60, 8);
  assert.ok(Math.abs(slow - quick) < 1e-6);
});

test("per: balik ke tempat, dan nggak meledak waktu HP patah-patah", () => {
  const s = spring();
  s.v = 3;
  for (let i = 0; i < 20; i++) {
    springStep(s, 0, 0.1, 170, 15);
    assert.ok(Math.abs(s.x) < 1);
  }
  assert.ok(Math.abs(s.x) < 0.01);
});

test("mata kebanyakan melek, sesekali kedip", () => {
  let shut = 0;
  for (let i = 0; i < 1000; i++) {
    const open = blink(i * 0.01, 2);
    assert.ok(open > 0 && open <= 1);
    if (open < 0.9) shut++;
  }
  assert.ok(shut > 0 && shut < 100);
});

test("jatuh dari atas, mendarat, terus diam", () => {
  assert.equal(drop(0).height, 1);
  assert.ok(drop(0.3).squash > 0.9);
  assert.deepEqual(drop(2), { height: 0, squash: 0 });
});
