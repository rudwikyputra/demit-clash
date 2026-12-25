import assert from "node:assert/strict";
import { test } from "node:test";
import { createSiege, step } from "../src/engine/adventure/siege.ts";
import { levelAt } from "../src/engine/adventure/levels.ts";
import type { Origin } from "../src/engine/types.ts";
import { Pace } from "../src/ui/pace.ts";
import { type Bar, BEATS, Composer, type Energy, isDrum, SCALES, TEMPO } from "../src/ui/score/compose.ts";
import { Calm, siegeEnergy } from "../src/ui/score/energy.ts";
import { make, RECIPES } from "../src/ui/score/instruments.ts";

const WORLDS = ["nusantara", "jepang", "eropa"] satisfies Origin[];
const LEVELS = [0, 1, 2, 3, 4] satisfies Energy[];
const play = (world: Origin, energy: Energy, bars: number, seed = 9): Bar[] => {
  const composer = new Composer(world, seed);
  return Array.from({ length: bars }, () => composer.next(energy));
};
/** melodi satu birama, ditulis jadi teks biar gampang dibandingin */
const tune = (bar: Bar, lead: string): string => bar.notes.filter((n) => n.voice === lead).map((n) => `${n.beat}:${n.step}`).join(" ");
const LEAD: Record<Origin, string> = { nusantara: "bilah", jepang: "petik", eropa: "lonceng" };

test("musiknya nggak muter ulang: tiap 8 birama selalu beda dari yang mana pun sebelumnya", () => {
  for (const world of WORLDS) {
    const bars = play(world, 1, 96).map((b) => tune(b, LEAD[world]));
    const chunks = new Set<string>();
    for (let i = 0; i < bars.length; i += 8) chunks.add(bars.slice(i, i + 8).join("|"));
    assert.equal(chunks.size, 12, world);
    for (let i = 1; i < bars.length; i++) assert.notEqual(bars[i], bars[i - 1], `${world} birama ${i}`);
  }
});

test("makin genting, makin cepet dan makin rame", () => {
  for (const world of WORLDS) {
    let [tempo, density] = [0, 0];
    for (const energy of LEVELS) {
      const bars = play(world, energy, 16);
      const perSecond = bars.reduce((n, b) => n + b.notes.length, 0) / ((16 * BEATS * 60) / TEMPO[energy]);
      assert.ok(TEMPO[energy] > tempo && perSecond > density, `${world} ${energy}`);
      [tempo, density] = [TEMPO[energy], perSecond];
    }
    assert.ok(play(world, 4, 4).every((b) => b.notes.some((n) => n.voice === "hentak")), "gelombang akhir ada hentakannya");
    assert.ok(!play(world, 1, 8).some((b) => b.notes.some((n) => n.voice === "hentak")));
  }
});

test("nadanya wajar: di dalem birama, di jangkauan alat musiknya", () => {
  for (const world of WORLDS) {
    assert.equal(SCALES[world].length, 5);
    for (const energy of LEVELS) {
      for (const bar of play(world, energy, 24)) {
        for (const n of bar.notes) {
          assert.ok(n.beat >= 0 && n.beat < BEATS + 1 && n.length > 0 && n.gain > 0 && n.gain <= 1);
          if (!isDrum(n.voice)) assert.ok(n.step >= -12 && n.step <= 20, `${n.voice} ${n.step}`);
        }
      }
    }
  }
});

test("semua alat musik bunyi dan nggak pecah", () => {
  for (const recipe of RECIPES) {
    const data = make(recipe);
    let [peak, sum] = [0, 0];
    for (const v of data) {
      peak = Math.max(peak, Math.abs(v));
      sum += v;
    }
    assert.ok(peak > 0.5 && peak <= 0.95, `${recipe.voice} ${recipe.freq}: ${peak}`);
    assert.ok(Math.abs(sum / data.length) < 0.05, `${recipe.voice} ${recipe.freq} condong`);
    assert.ok(Math.abs(data[data.length - 1] ?? 1) < 0.01);
  }
});

test("musik ngikutin pertandingan: tenang dulu, naik pas ada musuh, mentok di gelombang akhir", () => {
  const s = createSiege(levelAt("penjaga", 6), [], 4);
  assert.equal(siegeEnergy(s), 1);
  const seen = new Set<Energy>();
  for (let i = 0; i < 9000 && !s.result; i++) {
    step(s);
    // musuhnya dibuang terus biar levelnya sampai habis
    for (const r of s.raiders) if (r.x < 6) r.hp = 0;
    seen.add(siegeEnergy(s));
    if (s.wave >= s.level.waves && s.raiders.some((r) => r.hp > 0)) assert.equal(siegeEnergy(s), 4);
  }
  assert.deepEqual([...seen].sort(), [1, 2, 3, 4]);
});

test("suasana naik langsung, turun nunggu tenang", () => {
  const calm = new Calm();
  assert.equal(calm.settle(3, 10), 3);
  assert.equal(calm.settle(1, 12), 3);
  assert.equal(calm.settle(1, 15.1), 1);
  assert.equal(calm.settle(2, 1), 2, "babak baru, jamnya mundur");
});

test("gambar diringanin cuma kalau emang nolong", () => {
  const smooth = new Pace();
  for (let i = 0; i < 400; i++) assert.equal(smooth.feed(1 / 60), false);
  const helped = new Pace();
  for (let i = 0; i < 400; i++) helped.feed(0.03 * helped.scale);
  assert.ok(helped.scale < 1 && !helped.spent);
  const stuck = new Pace();
  for (let i = 0; i < 400; i++) stuck.feed(0.034);
  assert.equal(stuck.scale, 1, "nggak ngaruh, jadi balik tajam");
  assert.ok(stuck.spent);
});
