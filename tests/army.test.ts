import assert from "node:assert/strict";
import { test } from "node:test";
import { fuse, move, place, slotsUsed } from "../src/engine/army.ts";
import type { Army } from "../src/engine/types.ts";
import { ROSTER, specOf } from "../src/engine/units.ts";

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
  assert.equal(specOf("hansip", "emak").name, "Emak Ronda");
});

test("semua karakter sekubu bisa di-fusion, hasilnya lebih kuat", () => {
  for (const side of ["penjaga", "hantu"] as const) {
    for (const a of ROSTER[side]) {
      for (const b of ROSTER[side]) {
        const row = side === "hantu" ? 2 : 3;
        const base = place([], a, { col: 0, row }) ?? must(place([], a, { col: 0, row: side === "hantu" ? row - 2 : row + 2 }));
        const cell = must(base[0] ?? null);
        const fused = must(fuse(base, cell, { kind: b }));
        const made = must(fused.army[0] ?? null);
        const spec = specOf(made.kind, made.mate);
        assert.equal(spec.slots, 2);
        assert.ok(spec.hp > specOf(a).hp && spec.hp > specOf(b).hp, `${a}+${b}`);
      }
    }
  }
});

test("yang udah fusion nggak bisa di-fusion lagi", () => {
  let army = must(place([], "hansip", { col: 0, row: 3 }));
  army = must(fuse(army, { col: 0, row: 3 }, { kind: "bocah" })).army;
  assert.equal(fuse(army, { col: 0, row: 3 }, { kind: "emak" }), null);
});

test("beda kubu nggak bisa di-fusion", () => {
  const army = must(place([], "hansip", { col: 0, row: 3 }));
  assert.equal(fuse(army, { col: 0, row: 3 }, { kind: "pocong" }), null);
});

test("fusion dari bangku ditolak kalau slot kurang", () => {
  let army: Army = [];
  for (let col = 0; col < 5; col++) army = must(place(army, "hansip", { col, row: 3 }));
  assert.equal(fuse(army, { col: 0, row: 3 }, { kind: "emak" }), null);
});

test("hasil fusion khusus pindah ke petak yang boleh", () => {
  const army = must(place([], "emak", { col: 1, row: 4 }));
  const fused = must(fuse(army, { col: 1, row: 4 }, { kind: "hansip" }));
  assert.deepEqual(fused.cell, { col: 1, row: 3 });
});

test("pindah petak ngikutin aturan baris", () => {
  const army = must(place([], "hansip", { col: 0, row: 3 }));
  assert.equal(move(army, { col: 0, row: 3 }, { col: 0, row: 5 }), null);
  assert.ok(move(army, { col: 0, row: 3 }, { col: 4, row: 3 }));
});
