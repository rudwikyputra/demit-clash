/**
 * Mindahin bentuk "tanah liat" (topi, senjata, atribut, hewan, jebakan) ke ukuran gaya "nyata":
 * tiap tulang punya titik acuan asal, titik tujuan, dan pengali. Warnanya dikalemin.
 */
import type { Prim, Vec } from "../clay/shapes.ts";
import type { Bone, EyeSpec, Layer } from "../clay/spec.ts";
import { grain, grip, HEAD, HIP, type Limb, rest, shaggy, type Side, SHOULDER, type Toned, type Tone } from "./kit.ts";

export interface Anchor {
  from: Vec;
  to: Vec;
  s: number;
  /** pindah tulang, misalnya senjata jadi disandang di punggung */
  bone?: Bone;
}
export type Map = (bone: Bone) => Anchor;

const CLAY_HEAD: Vec = [0, 0.955, 0];
const CLAY_SHOULDER: Vec = [0.112, 0.7, 0];
const CLAY_HIP: Vec = [0.066, 0.43, 0];
const clayGrip = (s: Side): Vec => [s * 0.218, 0.405, 0.058];
const sideOf = (bone: Bone): Side => (bone === "armL" || bone === "legL" ? -1 : 1);
const mirror = (v: Vec, s: Side): Vec => [v[0] * s, v[1], v[2]];

const headAnchor = (at: Vec, s: number): Anchor => ({ from: CLAY_HEAD, to: at, s });
const bodyAnchor = (wide = 1): Anchor => ({ from: [0, 0.62, 0], to: [0, 1.035, -0.004], s: 1.42 * wide });
const legAnchor = (side: Side): Anchor => ({ from: mirror(CLAY_HIP, side), to: mirror(HIP, side), s: 1.72 });
const shoulderAnchor = (side: Side): Anchor => ({ from: mirror(CLAY_SHOULDER, side), to: mirror(SHOULDER, side), s: 1.4 });

/** Atribut yang nempel di badan (naik level, mahkota, ciri fusion yang dipake). */
export const worn = (o: { head?: number; at?: Vec; wide?: number } = {}): Map => (bone) => {
  if (bone === "head" || bone === "eyes") return headAnchor(o.at ?? HEAD, o.head ?? 0.58);
  if (bone === "body") return bodyAnchor(o.wide);
  return bone === "armL" || bone === "armR" ? shoulderAnchor(sideOf(bone)) : legAnchor(sideOf(bone));
};

/** Barang di tangan: ngikut titik genggam lengan yang lagi berpose. */
export const held = (limb: Limb, s = 1.32): Map => (bone) => {
  const side = sideOf(bone);
  return { from: clayGrip(side), to: grip(limb), s };
};

/** Ciri fusion: barang di tangan bahan disandang di punggung, biar nggak ngambang di tangan yang lagi berpose. */
export const slung: Map = (bone) => {
  if (bone !== "armL" && bone !== "armR") return worn()(bone);
  const side = sideOf(bone);
  return { from: clayGrip(side), to: [side * 0.15, 1.02, -0.15], s: 1.2, bone: "body" };
};

/** Seluruh model dibesarin rata (hewan, jebakan, benda): ukurannya di lapangan tetep sama. */
export const UNIFORM = 1.07;
export const uniform: Map = () => ({ from: [0, 0, 0], to: [0, 0, 0], s: UNIFORM });

export function move(at: Vec, a: Anchor): Vec {
  return [a.to[0] + (at[0] - a.from[0]) * a.s, a.to[1] + (at[1] - a.from[1]) * a.s, a.to[2] + (at[2] - a.from[2]) * a.s];
}

const mute = (c: Vec, sat: number, light: number): Vec => {
  const grey = c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1;
  return [(grey + (c[0] - grey) * sat) * light, (grey + (c[1] - grey) * sat) * light, (grey + (c[2] - grey) * sat) * light];
};

function movePrim(p: Prim, a: Anchor, sat: number, light: number): Prim {
  const { from, to, s } = a;
  return {
    ...p,
    center: move(p.center, a),
    reach: p.reach * s,
    k: p.k * s,
    soft: p.soft * s,
    color: mute(p.color, sat, light),
    distance: (x, y, z) => s * p.distance(from[0] + (x - to[0]) / s, from[1] + (y - to[1]) / s, from[2] + (z - to[2]) / s),
  };
}

export interface FitOpt {
  sat?: number;
  light?: number;
  tone?: Tone;
  /** bulu berumbai buat lapisan "hair" di badan */
  fur?: boolean;
}

export function fit(layers: readonly Layer[], map: Map, o: FitOpt = {}): Toned[] {
  return layers.map((layer) => {
    const a = map(layer.bone);
    const furry = o.fur === true && layer.mat === "hair" && layer.bone === "body";
    const prims = layer.prims.map((p) => {
      const moved = movePrim(p, a, o.sat ?? 0.86, o.light ?? 0.86);
      return furry && moved.op === 0 ? shaggy(moved, 0.012, 34) : moved;
    });
    const made: Toned = { ...layer, bone: a.bone ?? layer.bone, cell: Math.max(0.0042, layer.cell * a.s), prims, tone: o.tone ?? grain(0.2, 60) };
    return made;
  });
}

export function fitEyes(list: readonly EyeSpec[], map: Map, size = 0.8): EyeSpec[] {
  return list.map((e) => {
    const a = map("head");
    return { ...e, at: move(e.at, a), r: e.r * a.s * size, open: Math.min(e.open, 0.6) };
  });
}

export const restGrip = (side: Side): Vec => grip(rest(side));
