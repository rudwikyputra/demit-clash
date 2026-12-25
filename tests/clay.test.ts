import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { inflateSync } from "node:zlib";
import { ShaderLib } from "three";
import { EXTRA_KINDS } from "../src/engine/adventure/guards.ts";
import { ROSTER } from "../src/engine/units.ts";
import { encode, open, reorder, assemble, type Geo, type Header } from "../src/ui/three/clay/format.ts";
import { patchShader } from "../src/ui/three/clay/material.ts";
import { compile, mesh } from "../src/ui/three/clay/mesher.ts";
import { ball } from "../src/ui/three/clay/shapes.ts";
import { BONES, MATERIALS } from "../src/ui/three/clay/spec.ts";
import { pieceName, PIECES } from "../src/ui/three/clay/trim.ts";
import { NYATA } from "../src/ui/three/nyata/cast.ts";
import { castHash } from "../src/ui/three/nyata/hash.ts";

const file = new Uint8Array(readFileSync(new URL("../src/ui/three/nyata/cast.bin", import.meta.url)));
const { header, geos } = open(file, (data) => new Uint8Array(inflateSync(data)));
const everyone = [...ROSTER.penjaga, ...ROSTER.hantu];

test("pahat bola: titiknya pas di permukaan, segitiganya ngadep keluar", () => {
  const surface = compile([ball([0, 0, 0], 0.2, "#ff0000")], 0.001);
  const built = mesh(surface, 0.02, []);
  assert.ok(built.indices.length > 0);
  for (let i = 0; i < built.positions.length; i += 3) {
    const r = Math.hypot(built.positions[i] ?? 0, built.positions[i + 1] ?? 0, built.positions[i + 2] ?? 0);
    assert.ok(Math.abs(r - 0.2) < 0.004, `jari-jari ${r}`);
  }
  for (let t = 0; t < built.indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => (built.indices[t + k] ?? 0) * 3);
    const p = (at: number | undefined, axis: number): number => built.positions[(at ?? 0) + axis] ?? 0;
    const u = [0, 1, 2].map((x) => p(b, x) - p(a, x));
    const v = [0, 1, 2].map((x) => p(c, x) - p(a, x));
    const [ux = 0, uy = 0, uz = 0] = u;
    const [vx = 0, vy = 0, vz = 0] = v;
    const out = (uy * vz - uz * vy) * p(a, 0) + (uz * vx - ux * vz) * p(a, 1) + (ux * vy - uy * vx) * p(a, 2);
    assert.ok(out >= 0, "segitiga kebalik");
  }
});

test("bungkus file model: dibuka lagi hasilnya sama", () => {
  const geo: Geo = reorder({
    positions: new Float32Array([0, 0, 0, 0.5, 0, 0, 0, -0.25, 1, 9, 9, 9]),
    normals: new Float32Array([0, 0, 1, 0, -1, 0, 1, 0, 0, 0, 0, 0]),
    colors: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]),
    mats: new Uint8Array([1, 2, 3, 0]),
    bones: new Uint8Array([0, 1, 4, 0]),
    indices: new Uint32Array([2, 1, 0]),
  });
  const head: Header = { hash: "x", blocks: [{ name: "a", vertices: 3, triangles: 1 }], figures: {} };
  const data = Buffer.concat(encode(geo));
  const back = open(assemble(head, data), (d) => d).geos.get("a");
  assert.ok(back);
  assert.deepEqual([...back.indices], [...geo.indices]);
  assert.deepEqual([...back.bones], [4, 1, 0]);
  assert.deepEqual([...back.mats], [3, 2, 1]);
  back.positions.forEach((v, i) => assert.ok(Math.abs(v - (geo.positions[i] ?? 0)) < 1e-3));
  back.normals.forEach((v, i) => assert.ok(Math.abs(v - (geo.normals[i] ?? 0)) < 0.01));
  back.colors.forEach((v, i) => assert.ok(Math.abs(v - (geo.colors[i] ?? 0)) < 0.01));
});

test("cast.bin masih cocok sama rancangannya (kalau gagal: npm run bake)", () => {
  assert.equal(header.hash, castHash());
});

test("semua karakter udah dipanggang, ringan, dan nomornya sah", () => {
  for (const kind of [...everyone, ...EXTRA_KINDS]) assert.ok(kind in NYATA, kind);
  const extras = ["crown", ...(["penjaga", "hantu"] as const).flatMap((side) => PIECES.map((p) => pieceName(p, side)))];
  for (const name of [...Object.keys(NYATA), ...extras]) {
    assert.ok(header.figures[name], name);
    let triangles = 0;
    for (const part of [name, `${name}+`]) {
      const geo = geos.get(part);
      assert.ok(geo, part);
      const count = geo.positions.length / 3;
      assert.equal(geo.mats.length, count);
      assert.ok(geo.indices.every((i) => i < count), `${part}: nomor titik di luar`);
      assert.ok(geo.bones.every((b) => b < BONES.length), `${part}: tulang nggak dikenal`);
      assert.ok(geo.mats.every((m) => m < MATERIALS.length), `${part}: bahan nggak dikenal`);
      triangles += geo.indices.length / 3;
    }
    // gende paling gede; yang lain dijaga biar 40 bidak di layar HP masih kuat
    if (name in NYATA) assert.ok(triangles > 2000 && triangles < (name === "gende" ? 18_000 : 13_000), `${name}: ${triangles} segitiga`);
    else assert.ok(triangles > 0, name);
  }
});

test("sisipan shader masih nempel di shader bawaan three.js", () => {
  const shader = { vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader };
  patchShader(shader);
  assert.match(shader.vertexShader, /vSurf=aSurf/);
  assert.match(shader.fragmentShader, /roughnessFactor=vSurf\.x/);
});
