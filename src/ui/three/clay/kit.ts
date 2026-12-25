/**
 * Bahan racikan karakter: badan, muka, rambut, tangan, kaki. Proporsinya ngikutin
 * pembalap Gasspol: kepala gede, badan pendek gemuk, mata besar.
 * Titik acuan: leher y .755, bahu (±.112, .70), pinggul (±.066, .43), tengah kepala y .955.
 */
import { ball, box, cap, crescent, cut, ell, line, paint, type Prim, tor, type Vec } from "./shapes.ts";
import type { Bone, EyeSpec, Figure, Layer, Material } from "./spec.ts";

export const PI = Math.PI;
export const BOTH = [-1, 1] as const;
export type Side = (typeof BOTH)[number];

export const NECK = 0.755;
export const SHOULDER: Vec = [0.112, 0.7, 0];
export const HIP: Vec = [0.066, 0.43, 0];

export const lay = (bone: Bone, mat: Material, cell: number, ...prims: (Prim | readonly Prim[])[]): Layer => ({ bone, mat, cell, prims: prims.flat() });
export const fine = (layer: Layer): Layer => ({ ...layer, loose: true });
export const arm_ = (s: Side): Bone => (s < 0 ? "armL" : "armR");
export const leg_ = (s: Side): Bone => (s < 0 ? "legL" : "legR");

/** Warna dibikin lebih gelap/terang. */
export function shade(hex: string, k: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const part = (shift: number): number => {
    const v = (n >> shift) & 255;
    return Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1));
  };
  return `#${((part(16) << 16) | (part(8) << 8) | part(0)).toString(16).padStart(6, "0")}`;
}

/* ------------------------------------------------------------------ kepala */

export type Mouth = "nyengir" | "senyum" | "melongo" | "datar" | "taring" | "kosong";

export interface HeadOpt {
  skin: string;
  mouth?: Mouth;
  ears?: "bulat" | "lancip" | "lebar" | "kosong";
  nose?: number;
  blush?: string | null;
  /** lebar rahang */
  jaw?: number;
  freckles?: boolean;
}

export function head(o: HeadOpt): Layer[] {
  const skin = o.skin;
  const light = shade(skin, 1.12);
  const jaw = o.jaw ?? 1;
  const nose = o.nose ?? 1;
  const mouth = o.mouth ?? "nyengir";
  const blush = o.blush === undefined ? "#d9694c" : o.blush;
  const dark = "#5a1720";
  const prims: Prim[] = [
    ell([0, 0.955, 0], [0.178, 0.172, 0.168], skin, { k: 0.05 }),
    ell([0, 0.868, 0.05], [0.118 * jaw, 0.085, 0.108], skin, { k: 0.08 }),
    ell([0, 0.915, 0.17], [0.022 * nose, 0.017 * nose, 0.022 * nose], shade(skin, 1.08), { k: 0.022 }),
  ];
  for (const s of BOTH) {
    prims.push(ell([s * 0.088, 0.885, 0.09], [0.055, 0.048, 0.05], light, { k: 0.06 }));
    const ears = o.ears ?? "bulat";
    if (ears === "bulat") {
      prims.push(ell([s * 0.18, 0.925, -0.005], [0.024, 0.044, 0.033], skin, { k: 0.015 }), cut(ell([s * 0.2, 0.925, 0.01], [0.01, 0.023, 0.017], shade(skin, 0.75)), 0.01));
    } else if (ears === "lancip") {
      prims.push(cap([s * 0.16, 0.92, -0.01], [s * 0.285, 1.02, -0.035], 0.036, 0.005, skin, 0.02));
    } else if (ears === "lebar") {
      prims.push(ell([s * 0.215, 0.95, -0.01], [0.062, 0.078, 0.018], skin, { k: 0.025, rot: [0, 0, s * -0.5] }));
      prims.push(paint(ell([s * 0.22, 0.95, 0.01], [0.038, 0.052, 0.025], "#e2708f", { rot: [0, 0, s * -0.5] }), 0.014));
    }
    if (blush) prims.push(paint(ell([s * 0.118, 0.883, 0.13], [0.038, 0.028, 0.05], blush), 0.035));
    if (o.freckles) for (const [x, y] of [[0.09, 0.905], [0.118, 0.915], [0.108, 0.893]] as const) prims.push(paint(ball([s * x, y, 0.15], 0.0055, shade(skin, 0.6)), 0.005));
  }
  const layers: Layer[] = [];
  if (mouth === "nyengir" || mouth === "taring") {
    const c: Vec = [0.004, 0.874, 0.148];
    prims.push(cut(crescent(c, [0.074, 0.062, 0.05], 0.031, dark, 0.05, 1), 0.01));
    layers.push(fine(lay("head", "gloss", 0.0065, crescent([c[0], c[1], c[2] - 0.008], [0.07, 0.047, 0.047], 0.031, "#fff8ec", 0.05, 2))));
    if (mouth === "taring") {
      layers.push(fine(lay("head", "gloss", 0.005, BOTH.map((s) => cap([s * 0.035, 0.852, 0.158], [s * 0.038, 0.822, 0.172], 0.011, 0.002, "#fffaf0")))));
    }
  } else if (mouth === "senyum") {
    prims.push(cut(line([[-0.048, 0.864, 0.156], [0, 0.847, 0.166], [0.048, 0.864, 0.156]], 0.009, 0.009, dark), 0.008));
  } else if (mouth === "datar") {
    prims.push(cut(line([[-0.04, 0.853, 0.16], [0.04, 0.853, 0.16]], 0.008, 0.008, dark), 0.008));
  } else if (mouth === "melongo") {
    prims.push(cut(ell([0, 0.85, 0.165], [0.03, 0.036, 0.045], "#3a0d18"), 0.012));
  }
  return [lay("head", "skin", 0.0095, prims), ...layers, lay("body", "skin", 0.011, cap([0, 0.68, -0.005], [0, 0.84, -0.005], 0.05, 0.054, skin))];
}

export interface EyeOpt {
  iris?: string;
  iris2?: string;
  white?: string;
  lid?: string | null;
  r?: number;
  open?: number;
  tilt?: number;
  pupil?: number;
  gap?: number;
  y?: number;
  z?: number;
}

export function eyes(o: EyeOpt = {}): EyeSpec[] {
  return BOTH.map((s) => ({
    at: [s * (o.gap ?? 0.074), o.y ?? 0.952, o.z ?? 0.128],
    r: o.r ?? 0.05,
    stretch: [0.95, 1.14, 0.8],
    yaw: s * 0.28,
    iris: o.iris ?? "#3a1a0c",
    iris2: o.iris2 ?? "#b0642a",
    white: o.white ?? "#fbf6ee",
    pupil: o.pupil ?? 0.4,
    lid: o.lid ?? null,
    open: o.open ?? 0.82,
    tilt: s * (o.tilt ?? 0),
  }));
}

/** `tilt` positif = galak. */
export function brows(color: string, tilt = 0, thick = 0.0105): Layer {
  return fine(
    lay(
      "head",
      "hair",
      0.0065,
      BOTH.map((s) => line([[s * 0.035, 1.022 - tilt * 0.022, 0.166], [s * 0.076, 1.036, 0.156], [s * 0.118, 1.02 + tilt * 0.012, 0.128]], thick, thick * 0.65, color)),
    ),
  );
}

export function mustache(color: string, thick = 0.017): Layer {
  return fine(lay("head", "hair", 0.007, BOTH.map((s) => line([[s * 0.004, 0.894, 0.182], [s * 0.04, 0.885, 0.178], [s * 0.078, 0.89, 0.152]], thick, thick * 0.35, color))));
}

export function beard(color: string): Layer {
  return lay("head", "hair", 0.009, ell([0, 0.812, 0.08], [0.105, 0.062, 0.082], color, { k: 0.02 }), [-0.06, 0, 0.06].map((x) => ell([x, 0.775 + Math.abs(x) * 0.3, 0.085], [0.045, 0.05, 0.045], color, { k: 0.02 })));
}

/* ------------------------------------------------------------------ rambut */

export type Hair = "tipis" | "cepak" | "jambul" | "sanggul" | "panjang" | "kuncir" | "kribo" | "cepol2" | "belah";

export function hair(style: Hair, color: string, light = shade(color, 1.18)): Layer[] {
  if (style === "kribo") {
    const tufts: Prim[] = [];
    for (let i = 0; i < 46; i++) {
      const y = 1 - (1.35 * (i + 0.5)) / 46;
      const a = i * 2.4;
      const q = Math.sqrt(Math.max(0, 1 - y * y));
      const front = Math.sin(a) * q > 0.45 && y < 0.6;
      if (!front) tufts.push(ball([Math.cos(a) * q * 0.19, 0.985 + y * 0.175, Math.sin(a) * q * 0.175 - 0.02], 0.055, i % 3 ? color : light, 0.022));
    }
    return [lay("head", "hair", 0.0105, tufts)];
  }
  // batok rambut, mukanya dikerok
  const snug = style === "tipis" ? 0.978 : 1;
  const skull: Prim[] = [
    ell([0, 0.985, -0.022], [0.192 * snug, 0.176 * snug, 0.178 * snug], color, { k: 0.03 }),
    cut(ell([0, 0.9, 0.165], [0.165, 0.152, 0.15], color), 0.02),
    cut(box([0, 0.73, 0], [0.4, 0.16, 0.4], 0.02, color), 0.02),
  ];
  const fringe = (list: readonly (readonly [number, number, number, number])[]): Prim[] => list.map(([x, y, z, r], i) => ell([x, y, z], [r, r * 0.8, r * 0.8], i % 2 ? color : light, { k: 0.02 }));
  const extra: Prim[] = [];
  if (style === "cepak") extra.push(...fringe([[-0.08, 1.085, 0.11, 0.05], [-0.02, 1.097, 0.125, 0.048], [0.045, 1.09, 0.12, 0.047], [0.1, 1.065, 0.1, 0.042]]));
  if (style === "belah") extra.push(...fringe([[-0.1, 1.075, 0.105, 0.055], [0.01, 1.1, 0.11, 0.06], [0.09, 1.082, 0.1, 0.05], [0.13, 1.04, 0.085, 0.04]]));
  if (style === "jambul") {
    for (const [x, h, lean] of [[-0.06, 0.07, -0.03], [0, 0.11, 0.02], [0.065, 0.075, 0.05]] as const) extra.push(cap([x, 1.11, 0.08], [x + lean, 1.11 + h, 0.13], 0.045, 0.008, color, 0.025));
  }
  if (style === "sanggul") extra.push(ball([0, 1.05, -0.19], 0.088, color, 0.02), tor([0, 1.035, -0.165], 0.062, 0.012, light, { rot: [PI / 2 - 0.4, 0, 0] }), ...fringe([[-0.07, 1.09, 0.105, 0.05], [0.06, 1.092, 0.11, 0.052]]));
  if (style === "kuncir") extra.push(ball([0, 1.185, -0.04], 0.062, color, 0.012), tor([0, 1.142, -0.035], 0.033, 0.012, "#fff1d6"));
  if (style === "cepol2") for (const s of BOTH) extra.push(ball([s * 0.165, 1.115, -0.04], 0.072, color, 0.012));
  const layers: Layer[] = [];
  if (style === "panjang") {
    extra.push(...fringe([[-0.075, 1.085, 0.11, 0.06], [0.02, 1.098, 0.122, 0.055], [0.095, 1.065, 0.105, 0.048]]));
    // juntaiannya lapisan sendiri biar nggak ikut kepotong kerokan muka
    const fall: Prim[] = [ell([0, 0.91, -0.095], [0.198, 0.19, 0.092], color, { k: 0.05 }), cap([0, 0.84, -0.115], [0, 0.57, -0.135], 0.135, 0.055, color, 0.06)];
    for (const s of BOTH) fall.push(line([[s * 0.168, 1.01, 0.04], [s * 0.2, 0.87, 0.055], [s * 0.172, 0.73, 0.075], [s * 0.2, 0.6, 0.055]], 0.052, 0.012, color, 0.02));
    layers.push(lay("head", "hair", 0.0115, fall));
  }
  layers.push(lay("head", "hair", 0.0105, skull, extra));
  return layers;
}

/* ------------------------------------------------------------------ badan */

export interface TorsoOpt {
  shirt: string;
  pants: string;
  belt?: string | null;
  buttons?: string | null;
  collar?: string | null;
  wide?: number;
}

export function torso(o: TorsoOpt): Layer[] {
  const w = o.wide ?? 1;
  const top: Prim[] = [cap([0, 0.56, 0], [0, 0.665, 0], 0.09 * w, 0.092 * w, o.shirt, 0.04), ell([0, 0.672, -0.004], [0.128 * w, 0.052, 0.082 * w], o.shirt, { k: 0.04 })];
  if (o.collar) for (const s of BOTH) top.push(box([s * 0.04, 0.722, 0.068 * w], [0.032, 0.012, 0.03], 0.008, o.collar, { rot: [0.5, 0, s * -0.45], k: 0.008 }));
  const layers: Layer[] = [lay("body", "cloth", 0.01, top)];
  layers.push(lay("body", "cloth", 0.011, ell([0, 0.47, 0], [0.116 * w, 0.086, 0.103 * w], o.pants, { k: 0.04 }), cap([0, 0.49, 0], [0, 0.548, 0], 0.1 * w, 0.094 * w, o.pants)));
  if (o.belt) layers.push(fine(lay("body", "leather", 0.008, tor([0, 0.54, 0], 0.092 * w, 0.02, o.belt, { k: 0.01 }), box([0, 0.54, 0.11 * w], [0.028, 0.022, 0.012], 0.006, "#ffc93c"))));
  if (o.buttons) layers.push(fine(lay("body", "gloss", 0.005, [0.585, 0.63, 0.675].map((y) => ball([0, y, 0.09 * w + 0.003], 0.011, o.buttons ?? "#fff")))));
  return layers;
}

/** Jubah/daster: badan atas plus rok yang jatuh sampai `hem`. */
export function robe(color: string, hem: number, o: { sash?: string | null; wide?: number; torn?: number; flare?: number } = {}): Layer[] {
  const w = o.wide ?? 1;
  const layers: Layer[] = [
    lay(
      "body",
      "cloth",
      0.0115,
      cap([0, 0.56, 0], [0, 0.665, 0], 0.092 * w, 0.092 * w, color, 0.04),
      ell([0, 0.672, -0.004], [0.128 * w, 0.052, 0.082 * w], color, { k: 0.04 }),
      skirt_(0.58, hem, 0.098 * w, (o.flare ?? 0.19) * w, color, o.torn ?? 0.02),
    ),
  ];
  if (o.sash) layers.push(fine(lay("body", "cloth", 0.008, tor([0, 0.54, 0], 0.102 * w, 0.022, o.sash), line([[0.04, 0.53, 0.115 * w], [0.055, 0.46, 0.135 * w], [0.06, 0.39, 0.14 * w]], 0.02, 0.026, o.sash))));
  return layers;
}

const skirt_ = (top: number, hem: number, topR: number, botR: number, color: string, torn: number): Prim => {
  const wide = botR * 1.2;
  return {
    ...cap([0, hem, 0], [0, top, 0], wide, wide, color, 0.04),
    distance: (x, y, z) => {
      const around = Math.atan2(z / 0.85, x);
      const t = Math.max(0, Math.min(1, (top - y) / (top - hem)));
      const wave = Math.sin(around * 7 + y * 6) * 0.075 + Math.sin(around * 15 - y * 9) * 0.025;
      const radius = (topR + (botR - topR) * t ** 1.3) * (1 + wave * t);
      const edge = hem + torn * Math.abs(Math.sin(around * 4.5)) + torn * 0.5 * Math.abs(Math.sin(around * 11 + 1));
      return Math.max((Math.hypot(x, z / 0.85) - radius) * 0.75, y - top, edge - y);
    },
  };
};

/* ------------------------------------------------------------------ tangan */

/** Titik genggaman, buat nempelin barang. */
export const grip = (s: Side): Vec => [s * 0.218, 0.405, 0.058];

export interface ArmOpt {
  skin: string;
  sleeve: string | null;
  long?: "pendek" | "panjang" | "lebar";
  thick?: number;
  glove?: string | null;
  claws?: string | null;
}

function hand(s: Side, size: number, color: string): Prim[] {
  const z = 0.043 * size;
  const [gx, gy, gz] = grip(s);
  const prims: Prim[] = [ell([gx - s * 0.002, gy + 0.008, gz - 0.008], [z * 0.8, z * 0.95, z * 0.9], color, { k: z * 0.5 })];
  for (let i = -1; i <= 1; i++) {
    const a: Vec = [gx + i * z * 0.5 * s * 0.3, gy - z * 0.45, gz + i * z * 0.52];
    const b: Vec = [a[0] - s * z * 0.2, a[1] - z * 0.75, a[2] + z * 0.18];
    const c: Vec = [b[0] - s * z * 0.55, b[1] - z * 0.15, b[2]];
    prims.push(cap(a, b, z * 0.33, z * 0.31, color, z * 0.18), cap(b, c, z * 0.31, z * 0.27, color, z * 0.12));
  }
  prims.push(cap([gx - s * z * 0.3, gy + z * 0.1, gz + z * 0.55], [gx - s * z * 0.85, gy - z * 0.55, gz + z * 0.95], z * 0.38, z * 0.3, color, z * 0.3));
  return prims;
}

export function arms(o: ArmOpt): Layer[] {
  const t = o.thick ?? 1;
  const layers: Layer[] = [];
  for (const s of BOTH) {
    const bone = arm_(s);
    const sh: Vec = [s * 0.112, 0.698, 0];
    const el: Vec = [s * 0.19, 0.566, -0.012];
    const wr: Vec = [s * 0.214, 0.445, 0.04];
    const long = o.long ?? "pendek";
    const skin: Prim[] = [];
    if (o.sleeve === null || long === "pendek") {
      skin.push(cap(o.sleeve === null ? sh : [s * 0.14, 0.652, -0.004], el, 0.04 * t, 0.035 * t, o.skin, 0.02));
      skin.push(cap(el, wr, 0.035 * t, 0.031 * t, o.skin, 0.02));
    }
    if (o.sleeve !== null) {
      if (long === "pendek") {
        layers.push(lay(bone, "cloth", 0.01, cap(sh, [s * 0.162, 0.618, -0.008], 0.051 * t, 0.055 * t, o.sleeve, 0.03)));
      } else if (long === "panjang") {
        layers.push(lay(bone, "cloth", 0.0105, cap(sh, el, 0.052 * t, 0.045 * t, o.sleeve, 0.03), cap(el, wr, 0.045 * t, 0.04 * t, o.sleeve, 0.03), tor(wr, 0.031 * t, 0.014 * t, shade(o.sleeve, 0.82), { rot: [-0.3, 0, s * 0.18] })));
      } else {
        layers.push(
          lay(bone, "cloth", 0.0105, cap(sh, el, 0.052 * t, 0.06 * t, o.sleeve, 0.03), cap(el, [wr[0], wr[1] + 0.012, wr[2]], 0.058 * t, 0.082 * t, o.sleeve, 0.04), cut(ell([wr[0], wr[1] - 0.035, wr[2] + 0.02], [0.062 * t, 0.045, 0.062 * t], shade(o.sleeve, 0.6)), 0.01)),
        );
        skin.push(cap(el, wr, 0.03 * t, 0.028 * t, o.skin, 0.02));
      }
    }
    skin.push(...hand(s, t, o.glove ?? o.skin));
    layers.push(lay(bone, o.glove ? "leather" : "skin", 0.0085, skin));
    if (o.claws) {
      const [gx, gy, gz] = grip(s);
      layers.push(fine(lay(bone, "gloss", 0.006, [-1, 0, 1].map((i) => cap([gx - s * 0.03, gy - 0.055 * t, gz + i * 0.022 * t], [gx - s * 0.045, gy - 0.105 * t, gz + i * 0.03 * t + 0.02], 0.01 * t, 0.002, o.claws ?? "#fff")))));
    }
  }
  return layers;
}

/* ------------------------------------------------------------------ kaki */

export interface LegOpt {
  skin: string;
  pants: string | null;
  short?: boolean;
  shoe: "sepatu" | "sandal" | "nyeker";
  /** ketutup rok: cuma betis bawah sama sepatunya */
  stub?: boolean;
  color?: string;
  thick?: number;
}

export function legs(o: LegOpt): Layer[] {
  const t = o.thick ?? 1;
  const color = o.color ?? "#4b2f22";
  const layers: Layer[] = [];
  for (const s of BOTH) {
    const bone = leg_(s);
    const hip: Vec = [s * 0.066, 0.43, 0];
    const knee: Vec = [s * 0.082, 0.262, 0.018];
    const ankle: Vec = [s * 0.09, 0.105, 0];
    if (o.pants && !o.stub) {
      const cloth: Prim[] = [cap(hip, knee, 0.078 * t, 0.071 * t, o.pants, 0.035)];
      if (o.short) cloth.push(tor([knee[0], knee[1] + 0.012, knee[2]], 0.055 * t, 0.018, shade(o.pants, 0.8)));
      else cloth.push(cap(knee, [s * 0.089, 0.135, 0.002], 0.072 * t, 0.063 * t, o.pants, 0.03), tor([s * 0.09, 0.128, 0.002], 0.052 * t, 0.018, shade(o.pants, 0.8)));
      layers.push(lay(bone, "cloth", 0.0105, cloth));
    }
    const skin: Prim[] = [];
    if (o.stub) layers.push(lay(bone, o.pants ? "cloth" : "skin", 0.01, cap([s * 0.086, 0.215, 0.006], ankle, 0.04 * t, 0.038 * t, o.pants ?? o.skin, 0.02)));
    else {
      if (!o.pants) skin.push(cap(hip, knee, 0.062 * t, 0.048 * t, o.skin, 0.035));
      if (!o.pants || o.short) skin.push(cap(knee, ankle, 0.046 * t, 0.038 * t, o.skin, 0.025));
    }
    const x = s * 0.096;
    const floor = cut(box([x, -0.1, 0.02], [0.2, 0.108, 0.25], 0.001, color), 0.004);
    if (o.shoe === "sepatu") {
      layers.push(
        lay(bone, "leather", 0.01, ell([x + s * 0.006, 0.05, 0.062], [0.068 * t, 0.055, 0.092], color, { rot: [0, s * 0.18, 0], k: 0.03 }), ell([x, 0.064, -0.006], [0.058 * t, 0.064, 0.064], color, { k: 0.03 }), cap([x, 0.07, 0], [x, 0.13, 0], 0.052 * t, 0.055 * t, color), floor),
        fine(lay(bone, "matte", 0.008, ell([x + s * 0.008, 0.022, 0.048], [0.07 * t, 0.017, 0.108], "#d8cbb0", { rot: [0, s * 0.18, 0] }))),
      );
    } else {
      skin.push(ell([x, 0.05, 0.035], [0.054 * t, 0.038, 0.088], o.skin, { k: 0.035 }), cap([x, 0.105, -0.004], [x, 0.06, 0.01], 0.038 * t, 0.042 * t, o.skin, 0.03));
      for (let i = -1; i <= 1; i++) skin.push(ball([x + i * 0.03, 0.035, 0.11 - Math.abs(i) * 0.008], 0.02 * t, o.skin, 0.008));
      if (o.shoe === "sandal") {
        layers.push(lay(bone, "leather", 0.008, box([x, 0.012, 0.035], [0.064, 0.012, 0.108], 0.012, color)), fine(lay(bone, "leather", 0.006, BOTH.map((k) => line([[x + k * 0.052, 0.035, 0.02], [x + k * 0.02, 0.085, 0.06], [x, 0.06, 0.11]], 0.009, 0.009, color)))));
      }
    }
    if (skin.length > 0) layers.push(lay(bone, "skin", 0.01, skin));
  }
  return layers;
}

/* ------------------------------------------------------------------ rakitan */

export interface Parts {
  layers: (Layer | readonly Layer[])[];
  gear?: (Layer | readonly Layer[])[];
  eyes?: readonly EyeSpec[];
  height?: number;
  scale?: number;
  gait?: Figure["gait"];
  neck?: number;
  shoulder?: Vec;
  hip?: Vec;
  flames?: Figure["flames"];
}

export function figure(p: Parts): Figure {
  return {
    layers: p.layers.flat(),
    gear: (p.gear ?? []).flat(),
    eyes: p.eyes ?? [],
    neck: p.neck ?? NECK,
    shoulder: p.shoulder ?? SHOULDER,
    hip: p.hip ?? HIP,
    height: p.height ?? 1.19,
    scale: p.scale ?? 1,
    gait: p.gait ?? "jalan",
    ...(p.flames ? { flames: p.flames } : {}),
  };
}
