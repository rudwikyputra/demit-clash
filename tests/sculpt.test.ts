import assert from "node:assert/strict";
import { test } from "node:test";
import { FIGURES } from "../src/ui/three/sculpt/characters.ts";
import { ball, carve, field, polygonise } from "../src/ui/three/sculpt/sdf.ts";

test("pahat bola: titiknya di permukaan, jaringnya rapat tanpa bolong", () => {
  const skin = polygonise([ball([0, 0, 0], 0.5, 0xff0000)], 0.05);
  assert.ok(skin.indices.length > 0);
  for (let i = 0; i < skin.positions.length; i += 3) {
    const r = Math.hypot(skin.positions[i] ?? 0, skin.positions[i + 1] ?? 0, skin.positions[i + 2] ?? 0);
    assert.ok(Math.abs(r - 0.5) < 0.01, `jari-jari ${r}`);
  }
  // tiap rusuk dipake dua segitiga, arahnya berlawanan
  const edges = new Set<string>();
  for (let i = 0; i < skin.indices.length; i += 3) {
    const tri = skin.indices.slice(i, i + 3);
    for (let e = 0; e < 3; e++) edges.add(`${tri[e]}>${tri[(e + 1) % 3]}`);
  }
  assert.equal(edges.size, skin.indices.length);
  for (const edge of edges) assert.ok(edges.has(edge.split(">").reverse().join(">")), edge);
});

test("kerokan ngebolongin bentuk sebelumnya", () => {
  const shapes = [ball([0, 0, 0], 0.5, 0), carve(ball([0, 0, 0.5], 0.2, 0))];
  assert.ok(field(shapes, 0, 0, 0.45) > 0);
  assert.ok(field(shapes, 0, 0, 0) < 0);
});

test("tiap karakter pahatan punya badan, kepala, dan lengan", () => {
  for (const figure of Object.values(FIGURES)) {
    assert.ok(figure.body.length && figure.head.length);
    for (const side of [-1, 1]) assert.ok(figure.arm(side).length);
  }
});
