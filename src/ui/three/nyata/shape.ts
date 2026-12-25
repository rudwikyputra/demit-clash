/**
 * Proporsi: karakter dipahat dulu pake ukuran orang, terus dibentuk ulang di sini (kaki dipendekin,
 * kepala digedein) biar gayanya kayak gambar acuan Wik: sekitar empat kepala, anak-anak tiga.
 */
import type { Prim, Vec } from "../clay/shapes.ts";
import type { Bone } from "../clay/spec.ts";
import type { Person, Toned } from "./kit.ts";

export interface Build {
  legs: number;
  torso: number;
  /** lebar badan */
  wide: number;
  head: number;
  arms: number;
  /** pengali ukuran akhir */
  size: number;
}

export const DEWASA: Build = { legs: 0.68, torso: 0.9, wide: 1.1, head: 1.5, arms: 0.86, size: 1 };

interface Map {
  from: Vec;
  to: Vec;
  s: Vec;
}

const move = (p: Vec, m: Map): Vec => [m.to[0] + (p[0] - m.from[0]) * m.s[0], m.to[1] + (p[1] - m.from[1]) * m.s[1], m.to[2] + (p[2] - m.from[2]) * m.s[2]];
const back = (v: number, m: Map, i: 0 | 1 | 2): number => m.from[i] + (v - m.to[i]) / m.s[i];

function movePrim(p: Prim, m: Map): Prim {
  const low = Math.min(...m.s);
  const high = Math.max(...m.s);
  return {
    ...p,
    center: move(p.center, m),
    reach: p.reach * high,
    k: p.k * low,
    soft: p.soft * low,
    distance: (x, y, z) => low * p.distance(back(x, m, 0), back(y, m, 1), back(z, m, 2)),
  };
}

export function reshape(p: Person, b: Build): Person {
  const [sx, sy, sz] = p.shoulder;
  const [hx, hy, hz] = p.hip;
  const hipY = hy * b.legs;
  const neckY = hipY + (p.neck - hy) * b.torso;
  const shoulder: Vec = [sx * b.wide, hipY + (sy - hy) * b.torso, sz];
  const headMap: Map = { from: [0, p.neck, 0], to: [0, neckY, 0], s: [b.head, b.head, b.head] };
  const bodyMap: Map = { from: [0, hy, 0], to: [0, hipY, 0], s: [b.wide, b.torso, b.wide] };
  const map = (bone: Bone): Map => {
    if (bone === "head" || bone === "eyes") return headMap;
    if (bone === "body") return bodyMap;
    const side = bone === "armL" || bone === "legL" ? -1 : 1;
    if (bone === "armL" || bone === "armR") return { from: [side * sx, sy, sz], to: [side * shoulder[0], shoulder[1], sz], s: [b.arms, b.arms, b.arms] };
    return { from: [side * hx, 0, hz], to: [side * hx * b.wide, 0, hz], s: [1.18, b.legs, 1.14] };
  };
  const layers: Toned[] = p.layers.map((layer) => {
    const m = map(layer.bone);
    const tone = layer.tone;
    return {
      ...layer,
      cell: layer.cell * Math.max(0.8, Math.min(1.25, Math.min(...m.s))),
      prims: layer.prims.map((prim) => movePrim(prim, m)),
      // motif dan noda tetep nempel di tempat asalnya
      ...(tone ? { tone: (x: number, y: number, z: number, out: Float32Array): void => tone(back(x, m, 0), back(y, m, 1), back(z, m, 2), out) } : {}),
    };
  });
  return {
    ...p,
    neck: neckY,
    shoulder,
    hip: [hx * b.wide, hipY, hz],
    height: neckY + (p.height - p.neck) * b.head,
    scale: p.scale * b.size,
    layers,
    eyes: p.eyes.map((e) => ({ ...e, at: move(e.at, headMap), r: e.r * b.head })),
    ...(p.flames ? { flames: p.flames.map((f) => ({ ...f, at: move(f.at, map(f.bone)), size: f.size * (f.bone === "head" ? b.head : 1) })) } : {}),
  };
}
