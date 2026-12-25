/**
 * Bahan karakter gaya "nyata": proporsi orang beneran (tinggi 1,5; kepala kira-kira seperenam
 * sampai sepertujuhnya), muka kecil yang dipahat, baju berkerut. Sumbu sama kayak `clay/`:
 * +Z ke depan, `armR` di +x.
 */
import { ball, box, cap, cut, ell, line, paint, type Prim, tor, type Vec } from "../clay/shapes.ts";
import type { Bone, EyeSpec, Figure, Layer, Material } from "../clay/spec.ts";

/** Lapisan yang warnanya boleh diolah lagi per titik (motif kain, noda, bulu). */
export interface Toned extends Layer {
  tone?: Tone;
}
export type Tone = (x: number, y: number, z: number, out: Float32Array) => void;

export interface Person extends Omit<Figure, "layers" | "gear"> {
  layers: readonly Toned[];
  /** jatah segitiga */
  budget: number;
}

export const lay = (bone: Bone, mat: Material, cell: number, ...prims: (Prim | readonly Prim[])[]): Toned => ({ bone, mat, cell, prims: prims.flat() });
export const fine = (layer: Toned): Toned => ({ ...layer, loose: true });
export const toned = (tone: Tone, layer: Toned): Toned => ({ ...layer, tone });
export const BOTH = [-1, 1] as const;
export type Side = (typeof BOTH)[number];
export const armOf = (s: Side): Bone => (s < 0 ? "armL" : "armR");
export const legOf = (s: Side): Bone => (s < 0 ? "legL" : "legR");

const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const times = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
const unit = (a: Vec): Vec => times(a, 1 / (Math.hypot(...a) || 1));
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const mix = (a: Vec, b: Vec, t: number): Vec => add(a, times(sub(b, a), t));

/** Warna dibikin lebih gelap (k < 1) atau lebih terang (k > 1). */
export function shade(hex: string, k: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const part = (shift: number): number => {
    const v = (n >> shift) & 255;
    return Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1));
  };
  return `#${((part(16) << 16) | (part(8) << 8) | part(0)).toString(16).padStart(6, "0")}`;
}

/** Acak halus 3D, 0..1. */
export function noise(x: number, y: number, z: number): number {
  const hash = (a: number, b: number, c: number): number => {
    const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const s = (t: number): number => t * t * (3 - 2 * t);
  const fx = s(x - ix);
  const fy = s(y - iy);
  const fz = s(z - iz);
  const l = (a: number, b: number, t: number): number => a + (b - a) * t;
  return l(
    l(l(hash(ix, iy, iz), hash(ix + 1, iy, iz), fx), l(hash(ix, iy + 1, iz), hash(ix + 1, iy + 1, iz), fx), fy),
    l(l(hash(ix, iy, iz + 1), hash(ix + 1, iy, iz + 1), fx), l(hash(ix, iy + 1, iz + 1), hash(ix + 1, iy + 1, iz + 1), fx), fy),
    fz,
  );
}

/** Kerutan kain: permukaannya digelombangin dikit. */
export function crease(p: Prim, amp = 0.006, freq = 38): Prim {
  return { ...p, reach: p.reach + amp * 2, distance: (x, y, z) => p.distance(x, y, z) + amp * (noise(x * freq * 0.55, y * freq, z * freq * 0.55) - 0.5) * 2 };
}

/** Bulu atau serabut: permukaannya dibikin berumbai. */
export function shaggy(p: Prim, amp = 0.02, freq = 30): Prim {
  return {
    ...p,
    reach: p.reach + amp * 2,
    distance: (x, y, z) => p.distance(x, y, z) * 0.75 - amp * (noise(x * freq, y * freq * 0.34, z * freq) - 0.35),
  };
}

const scale = (out: Float32Array, k: number): void => {
  out[0] = (out[0] ?? 0) * k;
  out[1] = (out[1] ?? 0) * k;
  out[2] = (out[2] ?? 0) * k;
};
/** warna linear dari "#rrggbb" */
function linearOf(hex: string): Vec {
  const n = Number.parseInt(hex.slice(1), 16);
  const c = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return [c(((n >> 16) & 255) / 255), c(((n >> 8) & 255) / 255), c((n & 255) / 255)];
}
const toward = (out: Float32Array, color: Vec, t: number): void => {
  for (let i = 0; i < 3; i++) out[i] = (out[i] ?? 0) + ((color[i] ?? 0) - (out[i] ?? 0)) * t;
};

/** Belang halus biar kain dan kulit nggak rata kayak plastik. */
export const grain = (strength = 0.18, freq = 46): Tone => (x, y, z, out) => scale(out, 1 - strength / 2 + strength * noise(x * freq, y * freq, z * freq));

/** Kotak-kotak sarung. */
export function plaid(dark: string, light: string, step = 0.07): Tone {
  const d = linearOf(dark);
  const l = linearOf(light);
  return (x, y, z, out) => {
    const u = Math.atan2(z, x) * 0.12;
    const stripe = (v: number): number => {
      const t = (((v / step) % 1) + 1) % 1;
      return t < 0.3 ? 1 : t > 0.62 && t < 0.72 ? -1 : 0;
    };
    for (const s of [stripe(u), stripe(y)]) {
      if (s === 1) toward(out, d, 0.55);
      if (s === -1) toward(out, l, 0.6);
    }
    scale(out, 0.92 + 0.16 * noise(x * 60, y * 60, z * 60));
  };
}

/** Motif batik: ceplok bulat dan garis miring. */
export function batik(gold: string, dark: string): Tone {
  const g = linearOf(gold);
  const d = linearOf(dark);
  return (x, y, z, out) => {
    const u = Math.atan2(z, x) * 0.13;
    const slant = (((u + y) / 0.085) % 1 + 1) % 1;
    if (slant < 0.2) toward(out, d, 0.7);
    const cx = (((u - y * 0.2) / 0.06) % 1 + 1) % 1 - 0.5;
    const cy = ((y / 0.06) % 1 + 1) % 1 - 0.5;
    const r = Math.hypot(cx, cy);
    if (r < 0.2 || (r > 0.3 && r < 0.4 && slant > 0.45)) toward(out, g, 0.75);
    scale(out, 0.9 + 0.2 * noise(x * 70, y * 70, z * 70));
  };
}

/** Noda tanah: makin ke bawah makin kotor. */
export function grime(color: string, from: number, to: number, strength = 0.6): Tone {
  const dirt = linearOf(color);
  return (x, y, z, out) => {
    const low = Math.max(0, Math.min(1, (from - y) / (from - to)));
    const spot = Math.max(0, noise(x * 17, y * 11, z * 17) - 0.45) * 2.2;
    toward(out, dirt, Math.min(1, low * 0.8 + spot * 0.55) * strength);
    scale(out, 0.9 + 0.2 * noise(x * 55, y * 55, z * 55));
  };
}

export const both = (...tones: Tone[]): Tone => (x, y, z, out) => {
  for (const tone of tones) tone(x, y, z, out);
};

/* ------------------------------------------------------------------ kepala */

export interface HeadOpt {
  skin: string;
  /** tengah kepala */
  at?: Vec;
  /** pengali ukuran */
  size?: number;
  lips?: string;
  jaw?: number;
  nose?: number;
  ears?: "biasa" | "lancip" | "kosong";
  mouth?: "rapat" | "senyum" | "buka" | "kosong";
  brow?: string | null;
  /** positif = galak */
  frown?: number;
  cell?: number;
}

export const HEAD: Vec = [0, 1.372, 0.008];

/** Kepala dan leher. Semua ukurannya relatif ke tengah kepala, jadi gampang digedein. */
export function head(o: HeadOpt): Toned[] {
  const c = o.at ?? HEAD;
  const s = o.size ?? 1;
  const at = (x: number, y: number, z: number): Vec => [c[0] + x * s, c[1] + y * s, c[2] + z * s];
  const skin = o.skin;
  const jaw = o.jaw ?? 1;
  const nose = o.nose ?? 1;
  const lip = o.lips ?? shade(skin, 0.78);
  const mouth = o.mouth ?? "rapat";
  const prims: Prim[] = [
    ell(at(0, 0.014, -0.01), [0.094 * s, 0.104 * s, 0.104 * s], skin, { k: 0.04 * s }),
    ell(at(0, -0.022, 0.018), [0.077 * s, 0.09 * s, 0.079 * s], skin, { k: 0.05 * s }),
    ell(at(0, -0.062, 0.028), [0.058 * jaw * s, 0.042 * s, 0.062 * s], skin, { k: 0.035 * s }),
    ball(at(0, -0.082, 0.062), 0.022 * jaw * s, skin, 0.025 * s),
    line([at(-0.058, 0.02, 0.07), at(0, 0.025, 0.094), at(0.058, 0.02, 0.07)], 0.012 * s, 0.012 * s, skin, 0.02 * s),
  ];
  for (const k of BOTH) {
    prims.push(ell(at(k * 0.047, -0.022, 0.056), [0.031 * s, 0.028 * s, 0.031 * s], skin, { k: 0.03 * s }));
    prims.push(cut(ball(at(k * 0.033, 0.001, 0.108), 0.022 * s, shade(skin, 0.72)), 0.016 * s));
    const ears = o.ears ?? "biasa";
    if (ears === "biasa") {
      prims.push(ell(at(k * 0.092, -0.008, -0.008), [0.013 * s, 0.031 * s, 0.022 * s], skin, { k: 0.01 * s }));
      prims.push(cut(ell(at(k * 0.106, -0.008, 0), [0.008 * s, 0.017 * s, 0.01 * s], shade(skin, 0.7)), 0.006 * s));
    } else if (ears === "lancip") {
      prims.push(cap(at(k * 0.086, -0.014, -0.012), at(k * 0.165, 0.052, -0.04), 0.022 * s, 0.003 * s, skin, 0.012 * s));
    }
    prims.push(paint(ell(at(k * 0.052, -0.032, 0.078), [0.015 * s, 0.01 * s, 0.022 * s], shade(skin, 0.88)), 0.03 * s));
  }
  prims.push(
    cap(at(0, 0.008, 0.09), at(0, -0.03, 0.11), 0.0085 * s, 0.0115 * nose * s, skin, 0.014 * s),
    ball(at(0, -0.035, 0.109), 0.0135 * nose * s, skin, 0.01 * s),
    ball(at(-0.012, -0.037, 0.1), 0.0095 * nose * s, skin, 0.008 * s),
    ball(at(0.012, -0.037, 0.1), 0.0095 * nose * s, skin, 0.008 * s),
  );
  if (mouth !== "kosong") {
    const lift = mouth === "senyum" ? 0.006 : 0;
    prims.push(
      line([at(-0.025, -0.059 + lift, 0.09), at(0, -0.056, 0.101), at(0.025, -0.059 + lift, 0.09)], 0.0065 * s, 0.0065 * s, lip, 0.006 * s),
      ell(at(0, -0.068, 0.092), [0.02 * s, 0.0085 * s, 0.01 * s], lip, { k: 0.006 * s }),
    );
    const open = mouth === "buka" ? 0.012 : 0.0038;
    prims.push(cut(line([at(-0.024, -0.062 + lift, 0.098), at(0, -0.063, 0.108), at(0.024, -0.062 + lift, 0.098)], open * s, open * s, "#4a1618"), 0.003 * s));
  }
  const cell = (o.cell ?? 0.0052) * s;
  const layers: Toned[] = [
    toned(grain(0.1, 90), lay("head", "skin", cell, prims)),
    lay("body", "skin", 0.0085, cap([c[0], c[1] - 0.17 * s, c[2] - 0.018], [c[0], c[1] - 0.055 * s, c[2] - 0.004], 0.044 * s, 0.043 * s, shade(skin, 0.94))),
  ];
  const brow = o.brow === undefined ? "#1d1210" : o.brow;
  if (brow !== null) {
    const f = o.frown ?? 0;
    layers.push(fine(lay("head", "hair", 0.0038 * s, BOTH.map((k) => line([at(k * 0.014, 0.022 - f * 0.012, 0.104), at(k * 0.037, 0.03, 0.102), at(k * 0.063, 0.022 + f * 0.006, 0.086)], 0.0052 * s, 0.0028 * s, brow)))));
  }
  return layers;
}

export function eyes(o: { at?: Vec; size?: number; iris?: string; white?: string; r?: number; lid?: string | null; open?: number; tilt?: number } = {}): EyeSpec[] {
  const c = o.at ?? HEAD;
  const s = o.size ?? 1;
  return BOTH.map((k) => ({
    at: [c[0] + k * 0.033 * s, c[1] + 0.001 * s, c[2] + 0.074 * s],
    r: (o.r ?? 0.0165) * s,
    stretch: [1.12, 0.86, 0.82],
    yaw: k * 0.2,
    iris: o.iris ?? "#1c0d06",
    iris2: o.iris ?? "#4a2a14",
    white: o.white ?? "#e9e0d6",
    pupil: 0.5,
    lid: o.lid ?? null,
    open: o.open ?? 0.6,
    tilt: k * (o.tilt ?? 0),
  }));
}

/** Batok rambut pendek; mukanya dikerok. */
export function shortHair(color: string, o: { at?: Vec; size?: number; volume?: number } = {}): Toned {
  const c = o.at ?? HEAD;
  const s = o.size ?? 1;
  const v = o.volume ?? 1;
  const at = (x: number, y: number, z: number): Vec => [c[0] + x * s, c[1] + y * s, c[2] + z * s];
  return toned(
    grain(0.55, 130),
    lay(
      "head",
      "hair",
      0.0058 * s,
      crease(ell(at(0, 0.03, -0.014), [0.101 * s * v, 0.103 * s * v, 0.109 * s * v], color, { k: 0.02 }), 0.004, 70),
      cut(ell(at(0, -0.035, 0.1), [0.092 * s, 0.094 * s, 0.09 * s], color), 0.012),
      cut(box(at(0, -0.14, 0), [0.2 * s, 0.09 * s, 0.2 * s], 0.01, color), 0.012),
    ),
  );
}

/** Sanggul cewek: rambut ketarik ke belakang plus gelungan. */
export function bun(color: string, o: { at?: Vec } = {}): Toned[] {
  const c = o.at ?? HEAD;
  return [
    shortHair(color, { at: c, volume: 1.05 }),
    toned(grain(0.55, 120), lay("head", "hair", 0.0062, ell(add(c, [0, -0.012, -0.108]), [0.062, 0.056, 0.05], color, { k: 0.02 }), tor(add(c, [0, -0.008, -0.135]), 0.032, 0.011, shade(color, 1.3), { rot: [1.35, 0, 0] }))),
  ];
}

/* ------------------------------------------------------------------ tangan */

export interface Limb {
  shoulder: Vec;
  elbow: Vec;
  wrist: Vec;
}

export const SHOULDER: Vec = [0.172, 1.158, -0.008];

/** Tangan nggantung santai. */
export const rest = (s: Side): Limb => ({ shoulder: [s * SHOULDER[0], SHOULDER[1], SHOULDER[2]], elbow: [s * 0.228, 0.93, -0.022], wrist: [s * 0.246, 0.722, 0.03] });

/** Titik genggaman, buat nempelin barang. */
export function grip(limb: Limb): Vec {
  return add(limb.wrist, times(unit(sub(limb.wrist, limb.elbow)), 0.05));
}

/** Telapak dan jari. `fist` = lagi ngegenggam. */
export function hand(s: Side, limb: Limb, color: string, o: { fist?: boolean; size?: number; claws?: string | null } = {}): Toned[] {
  const size = o.size ?? 1;
  const d = unit(sub(limb.wrist, limb.elbow));
  const side = unit(cross(d, Math.abs(d[2]) > 0.85 ? [0, 1, 0] : [0, 0, 1]));
  const front = unit(cross(side, d));
  const w = limb.wrist;
  const p = (along: number, across: number, out: number): Vec => add(w, add(times(d, along * size), add(times(side, across * size * s), times(front, out * size))));
  const prims: Prim[] = [ell(p(0.032, 0, 0), [0.027 * size, 0.031 * size, 0.022 * size], color, { k: 0.016 * size })];
  const claws: Prim[] = [];
  for (let i = -1.5; i <= 1.5; i++) {
    const a = p(0.05, i * 0.0125, 0.004);
    const b = o.fist ? p(0.072, i * 0.0128, 0.018) : p(0.083, i * 0.015, 0.008);
    const e = o.fist ? p(0.052, i * 0.0128, 0.028) : p(0.11, i * 0.0165, 0.016);
    prims.push(cap(a, b, 0.0083 * size, 0.0075 * size, color, 0.006 * size), cap(b, e, 0.0075 * size, 0.0062 * size, color, 0.004 * size));
    if (o.claws) claws.push(cap(e, add(e, times(d, 0.03 * size)), 0.005 * size, 0.0008, o.claws, 0.002));
  }
  prims.push(cap(p(0.025, 0.018, 0.008), p(o.fist ? 0.055 : 0.062, o.fist ? 0.012 : 0.038, o.fist ? 0.032 : 0.018), 0.0105 * size, 0.008 * size, color, 0.009 * size));
  const layers = [lay(armOf(s), "skin", 0.0052 * size, prims)];
  if (claws.length > 0) layers.push(fine(lay(armOf(s), "gloss", 0.0042 * size, claws)));
  return layers;
}

/** Lengan: lengan baju `sleeve` sampai `cover` (0 bahu, 1 siku, 2 pergelangan). */
export function arm(s: Side, limb: Limb, o: { skin: string; sleeve: string | null; cover?: number; thick?: number; fist?: boolean; claws?: string | null; hand?: number }): Toned[] {
  const t = o.thick ?? 1;
  const { shoulder, elbow, wrist } = limb;
  const layers: Toned[] = [
    toned(grain(0.1, 80), lay(armOf(s), "skin", 0.0085, cap(shoulder, elbow, 0.041 * t, 0.033 * t, o.skin, 0.02), ball(elbow, 0.033 * t, o.skin, 0.02), cap(elbow, wrist, 0.034 * t, 0.023 * t, o.skin, 0.02))),
  ];
  if (o.sleeve !== null) {
    const cover = o.cover ?? 1;
    const cloth: Prim[] = [crease(ball(shoulder, 0.048 * t, o.sleeve, 0.03), 0.003)];
    if (cover <= 1) {
      const end = mix(shoulder, elbow, cover);
      cloth.push(crease(cap(shoulder, end, 0.053 * t, 0.042 * t, o.sleeve, 0.025), 0.004), cap(mix(shoulder, end, 0.88), end, 0.045 * t, 0.044 * t, shade(o.sleeve, 0.82), 0.006));
    } else {
      const end = mix(elbow, wrist, cover - 1);
      cloth.push(crease(cap(shoulder, elbow, 0.053 * t, 0.044 * t, o.sleeve, 0.025), 0.005), crease(cap(elbow, end, 0.045 * t, 0.032 * t, o.sleeve, 0.025), 0.005), cap(mix(elbow, end, 0.9), end, 0.034 * t, 0.033 * t, shade(o.sleeve, 0.8), 0.005));
    }
    layers.push(toned(grain(0.2, 70), lay(armOf(s), "cloth", 0.0078, cloth)));
  }
  layers.push(...hand(s, limb, o.skin, { fist: o.fist ?? false, size: o.hand ?? t, claws: o.claws ?? null }));
  return layers;
}

/* ------------------------------------------------------------------ badan */

export interface TorsoOpt {
  shirt: string;
  /** cewek: bahu lebih sempit, pinggul lebih lebar */
  female?: boolean;
  wide?: number;
}

/** Badan atas berbaju, dari bahu sampai pinggang. */
export function torso(o: TorsoOpt): Toned {
  const w = o.wide ?? 1;
  const f = o.female ?? false;
  const prims: Prim[] = [
    ell([0, 1.075, -0.004], [(f ? 0.122 : 0.14) * w, 0.12, (f ? 0.082 : 0.09) * w], o.shirt, { k: 0.05 }),
    ell([0, 0.93, -0.002], [(f ? 0.094 : 0.11) * w, 0.11, 0.074 * w], o.shirt, { k: 0.07 }),
    cap([-0.13 * w, 1.148, -0.012], [0.13 * w, 1.148, -0.012], 0.046, 0.046, o.shirt, 0.05),
    ell([0, 1.19, -0.012], [0.075 * w, 0.04, 0.056], o.shirt, { k: 0.035 }),
    ell([0, 0.845, -0.004], [(f ? 0.122 : 0.112) * w, 0.07, 0.082 * w], o.shirt, { k: 0.05 }),
  ];
  if (f) for (const k of BOTH) prims.push(ell([k * 0.052, 1.066, 0.052], [0.046, 0.046, 0.045], o.shirt, { k: 0.05 }));
  return toned(grain(0.2, 70), lay("body", "cloth", 0.0088, prims.map((p) => crease(p, 0.0035, 34))));
}

/** Pinggul dan pangkal celana. */
export function hips(color: string, wide = 1): Toned {
  return toned(grain(0.2, 70), lay("body", "cloth", 0.009, crease(ell([0, 0.79, -0.004], [0.115 * wide, 0.09, 0.083 * wide], color, { k: 0.04 }), 0.003), crease(ell([0, 0.73, -0.006], [0.095 * wide, 0.055, 0.07], color, { k: 0.04 }), 0.003)));
}

export const HIP: Vec = [0.07, 0.775, -0.004];

export interface LegOpt {
  skin: string;
  pants: string | null;
  /** celana berhenti di lutut */
  short?: boolean;
  shoe: "bot" | "sandal" | "nyeker";
  color?: string;
  /** seberapa ngangkang */
  spread?: number;
  /** satu kaki maju */
  stride?: number;
  thick?: number;
}

export function legs(o: LegOpt): Toned[] {
  const t = o.thick ?? 1;
  const spread = o.spread ?? 1;
  const color = o.color ?? "#2a1c16";
  const layers: Toned[] = [];
  for (const s of BOTH) {
    const bone = legOf(s);
    const step = s * (o.stride ?? 0);
    const hip: Vec = [s * HIP[0], HIP[1], HIP[2]];
    const knee: Vec = [s * 0.088 * spread, 0.43, 0.016 + step * 0.5];
    const ankle: Vec = [s * 0.098 * spread * spread, 0.085, -0.012 + step];
    layers.push(toned(grain(0.1, 80), lay(bone, "skin", 0.0095, cap(hip, knee, 0.064 * t, 0.042 * t, o.skin, 0.02), cap(knee, ankle, 0.043 * t, 0.026 * t, o.skin, 0.02))));
    if (o.pants) {
      const cloth: Prim[] = [crease(cap(hip, knee, 0.075 * t, 0.055 * t, o.pants, 0.03), 0.006, 30)];
      if (o.short) cloth.push(cap(mix(hip, knee, 0.9), knee, 0.06 * t, 0.058 * t, shade(o.pants, 0.82), 0.006));
      else cloth.push(crease(cap(knee, mix(knee, ankle, 0.88), 0.056 * t, 0.043 * t, o.pants, 0.025), 0.007, 36), cap(mix(knee, ankle, 0.84), mix(knee, ankle, 0.9), 0.045 * t, 0.045 * t, shade(o.pants, 0.78), 0.006));
      layers.push(toned(grain(0.22, 70), lay(bone, "cloth", 0.0088, cloth)));
    }
    layers.push(...foot(s, ankle, o.skin, o.shoe, color, t));
  }
  return layers;
}

export function foot(s: Side, ankle: Vec, skin: string, shoe: LegOpt["shoe"], color: string, t = 1): Toned[] {
  const bone = legOf(s);
  const [x, , z] = ankle;
  const out = s * 0.14;
  const toe = (d: number, side: number, y: number): Vec => [x + d * out + side, y, z + d];
  const floor = cut(box([x, -0.1, z + 0.03], [0.14, 0.1, 0.2], 0.001, color), 0.004);
  if (shoe === "bot") {
    return [
      lay(bone, "leather", 0.0075, ell(toe(0.055, 0, 0.038), [0.048 * t, 0.038, 0.085], color, { rot: [0, s * 0.14, 0], k: 0.025 }), cap([x, 0.045, z], [x, 0.135, z], 0.043 * t, 0.046 * t, color, 0.025), floor),
      fine(lay(bone, "matte", 0.0065, ell(toe(0.048, 0, 0.012), [0.052 * t, 0.013, 0.097], shade(color, 0.55), { rot: [0, s * 0.14, 0] }))),
    ];
  }
  const flesh: Prim[] = [
    ell(toe(0.045, 0, 0.033), [0.036 * t, 0.022, 0.07], skin, { rot: [0, s * 0.14, 0], k: 0.028 }),
    cap([x, 0.09, z - 0.004], [x, 0.045, z + 0.012], 0.027 * t, 0.033 * t, skin, 0.025),
  ];
  for (let i = -1.5; i <= 1.5; i++) flesh.push(ball(toe(0.112 - Math.abs(i + s * 0.8) * 0.006, i * 0.016 * t, 0.027), 0.0095 * t, skin, 0.004));
  const layers = [toned(grain(0.12, 80), lay(bone, "skin", 0.0058, flesh))];
  if (shoe === "sandal") {
    layers.push(
      lay(bone, "leather", 0.006, ell(toe(0.042, 0, 0.008), [0.047 * t, 0.009, 0.092], color, { rot: [0, s * 0.14, 0] })),
      fine(lay(bone, "leather", 0.0044, BOTH.map((k) => line([toe(0.008, k * 0.038, 0.014), toe(0.05, k * 0.022, 0.058), toe(0.092, -s * 0.006, 0.046)], 0.0055, 0.0055, color)))),
    );
  }
  return layers;
}
