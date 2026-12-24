import assert from "node:assert/strict";
import { test } from "node:test";
import { fuse, move, place, slotsUsed } from "../src/engine/army.ts";
import type { Army } from "../src/engine/types.ts";

const must = <T>(value: T | null): T => {
  assert.ok(value);
  return value;
};

test("tiap karakter cuma boleh di barisannya", () => {
  assert.equal(place([], "bocah", { col: 0, row: 3 }), null); // depan
  assert.ok(place([], "bocah", { col: 0, row: 5 }));
  assert.equal(place([], "hansip", { col: 0, row: 4 }), null);
  assert.ok(place([], "hansip", { col: 0, row: 3 }));
  assert.equal(place([], "hansip", { col: 0, row: 2 }), null, "bukan wilayah hantu");
  assert.ok(place([], "gende", { col: 4, row: 2 }));
});

test("satu petak cuma buat satu karakter", () => {
  const army = must(place([], "hansip", { col: 2, row: 3 }));
  assert.equal(place(army, "emak", { col: 2, row: 3 }), null);
});

test("jatah 5 slot", () => {
  let army: Army = [];
  for (let col = 0; col < 5; col++) army = must(place(army, "hansip", { col, row: 3 }));
  assert.equal(place(army, "bocah", { col: 0, row: 5 }), null);
});

test("fusion makan 2 slot, pasukan jadi 4", () => {
  let army: Army = [];
  for (let col = 0; col < 3; col++) army = must(place(army, "hansip", { col, row: 3 }));
  army = must(place(army, "emak", { col: 3, row: 4 }));
  army = must(place(army, "ustaz", { col: 4, row: 4 }));
  const fused = must(fuse(army, { col: 0, row: 3 }, { cell: { col: 3, row: 4 } }));
  assert.equal(fused.army.length, 4);
  assert.equal(slotsUsed(fused.army), 5);
  assert.deepEqual(fused.cell, { col: 0, row: 3 });
  assert.ok(fused.army.some((p) => p.kind === "ronda"));
});

test("fusion dari bangku ditolak kalau slot kurang", () => {
  let army: Army = [];
  for (let col = 0; col < 5; col++) army = must(place(army, "hansip", { col, row: 3 }));
  assert.equal(fuse(army, { col: 0, row: 3 }, { kind: "emak" }), null);
});

test("hasil fusion pindah ke petak yang boleh", () => {
  const army = must(place([], "emak", { col: 1, row: 4 }));
  const fused = must(fuse(army, { col: 1, row: 4 }, { kind: "hansip" }));
  assert.deepEqual(fused.cell, { col: 1, row: 3 });
});

test("resep yang nggak ada ditolak", () => {
  const army = must(place([], "hansip", { col: 0, row: 3 }));
  assert.equal(fuse(army, { col: 0, row: 3 }, { kind: "bocah" }), null);
});

test("pindah petak ngikutin aturan baris", () => {
  const army = must(place([], "hansip", { col: 0, row: 3 }));
  assert.equal(move(army, { col: 0, row: 3 }, { col: 0, row: 5 }), null);
  assert.ok(move(army, { col: 0, row: 3 }, { col: 4, row: 3 }));
});
