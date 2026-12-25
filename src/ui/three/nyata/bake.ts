/** Sama kayak `clay/bake.ts`, plus `tone`: warna tiap lapisan bisa diolah (motif, noda, bulu). */
import type { MeshoptSimplifier } from "meshoptimizer";
import { buildEye, type Patch } from "../clay/eyes.ts";
import type { Geo } from "../clay/format.ts";
import { compile, mesh, type Surface } from "../clay/mesher.ts";
import { BONES, MATERIALS, type EyeSpec, type Layer } from "../clay/spec.ts";
import type { Toned } from "./kit.ts";

type Simplifier = typeof MeshoptSimplifier;

export interface BakeOptions {
  /** jatah segitiga badan, di luar mata */
  budget: number;
}

interface Raw {
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  indices: Uint32Array;
  bone: number;
  mat: number;
}

/** Buang segitiga yang ketutup total di dalam lapisan lain di tulang yang sama. */
function cull(raw: Raw, self: number, surfaces: readonly Surface[], layers: readonly Layer[]): Uint32Array {
  const bone = layers[self]?.bone;
  const others = surfaces.filter((_, i) => i !== self && layers[i]?.bone === bone);
  const hidden = new Uint8Array(raw.positions.length / 3);
  for (let i = 0; i < hidden.length; i++) {
    const x = raw.positions[i * 3] ?? 0;
    const y = raw.positions[i * 3 + 1] ?? 0;
    const z = raw.positions[i * 3 + 2] ?? 0;
    if (others.some((s) => x > (s.low[0] ?? 0) && x < (s.high[0] ?? 0) && y > (s.low[1] ?? 0) && y < (s.high[1] ?? 0) && z > (s.low[2] ?? 0) && z < (s.high[2] ?? 0) && s.distance(x, y, z) < -0.006)) hidden[i] = 1;
  }
  const keep: number[] = [];
  for (let t = 0; t < raw.indices.length; t += 3) {
    const a = raw.indices[t] ?? 0;
    const b = raw.indices[t + 1] ?? 0;
    const c = raw.indices[t + 2] ?? 0;
    if (!(hidden[a] && hidden[b] && hidden[c])) keep.push(a, b, c);
  }
  return new Uint32Array(keep);
}

export function bake(layers: readonly Toned[], eyes: readonly EyeSpec[], simplifier: Simplifier, o: BakeOptions): Geo {
  const surfaces = layers.map((l): Surface => {
    const surface = compile(l.prims, l.cell * 0.8);
    const tone = l.tone;
    if (!tone) return surface;
    return {
      ...surface,
      paint: (x, y, z, out) => {
        surface.paint(x, y, z, out);
        tone(x, y, z, out);
        for (let i = 0; i < 3; i++) out[i] = Math.max(0, Math.min(1, out[i] ?? 0));
      },
    };
  });
  const occluders = surfaces.filter((_, i) => !layers[i]?.loose);
  const raws: Raw[] = layers.map((layer, i) => {
    const surface = surfaces[i];
    if (!surface) throw new Error("lapisan hilang");
    const built = mesh(surface, layer.cell, occluders);
    const raw: Raw = { ...built, bone: BONES.indexOf(layer.bone), mat: MATERIALS.indexOf(layer.mat) };
    return { ...raw, indices: cull(raw, i, surfaces, layers) };
  });
  // jatah dibagi sesuai luas; barang kecil tetep dapet lantai minimum biar bentuknya kebaca
  const weight = raws.map((r) => Math.sqrt(r.indices.length / 3));
  const total = weight.reduce((a, b) => a + b, 0) || 1;
  const small: Raw[] = raws.map((raw, i) => {
    const count = raw.indices.length / 3;
    const target = Math.min(count, Math.max(60, Math.round((o.budget * (weight[i] ?? 0)) / total)));
    if (count <= target) return raw;
    const attributes = new Float32Array((raw.positions.length / 3) * 6);
    for (let v = 0; v < raw.positions.length / 3; v++) {
      for (let c = 0; c < 3; c++) {
        attributes[v * 6 + c] = raw.normals[v * 3 + c] ?? 0;
        attributes[v * 6 + 3 + c] = Math.sqrt(Math.max(0, raw.colors[v * 3 + c] ?? 0));
      }
    }
    const [indices] = simplifier.simplifyWithAttributes(raw.indices, raw.positions, 3, attributes, 6, [0.02, 0.02, 0.02, 0.4, 0.4, 0.4], null, target * 3, 0.008, ["ErrorAbsolute"]);
    return { ...raw, indices: new Uint32Array(indices) };
  });
  const patches: Patch[] = eyes.flatMap(buildEye);
  for (const p of patches) {
    small.push({ positions: new Float32Array(p.positions), normals: new Float32Array(p.normals), colors: new Float32Array(p.colors), indices: new Uint32Array(p.indices), bone: BONES.indexOf(p.bone), mat: MATERIALS.indexOf(p.mat) });
  }
  const vertices = small.reduce((n, r) => n + r.positions.length / 3, 0);
  const geo: Geo = {
    positions: new Float32Array(vertices * 3),
    normals: new Float32Array(vertices * 3),
    colors: new Float32Array(vertices * 3),
    mats: new Uint8Array(vertices),
    bones: new Uint8Array(vertices),
    indices: new Uint32Array(small.reduce((n, r) => n + r.indices.length, 0)),
  };
  let base = 0;
  let at = 0;
  for (const r of small) {
    const n = r.positions.length / 3;
    geo.positions.set(r.positions, base * 3);
    geo.normals.set(r.normals, base * 3);
    geo.colors.set(r.colors, base * 3);
    geo.mats.fill(r.mat, base, base + n);
    geo.bones.fill(r.bone, base, base + n);
    for (const v of r.indices) geo.indices[at++] = v + base;
    base += n;
  }
  return geo;
}
