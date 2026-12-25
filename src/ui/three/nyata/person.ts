/**
 * Perakit orang (dan yang mirip orang) gaya "nyata": tinggal sebut kulit, baju, pose, dan barang.
 * Muka, rambut, dan kain yang khusus ditambah lewat `extra`.
 */
import { box, cap, ell, line, skirt, tor, type Vec } from "../clay/shapes.ts";
import type { EyeSpec } from "../clay/spec.ts";
import {
  arm, BOTH, bun, crease, eyes, fine, grain, head, HEAD, type HeadOpt, HIP, hips, lay, type Limb, legs, type LegOpt, mix, rest, shade, shaggy,
  shortHair, SHOULDER, type Person, type Side, type Toned, toned, type Tone, torso,
} from "./kit.ts";

const limb = (s: Side, elbow: Vec, wrist: Vec): Limb => ({ shoulder: [s * SHOULDER[0], SHOULDER[1], SHOULDER[2]], elbow: [s * elbow[0], elbow[1], elbow[2]], wrist: [s * wrist[0], wrist[1], wrist[2]] });

/** Pose lengan. */
export const POSE = {
  rest,
  /** megang barang di depan pinggang */
  hold: (s: Side) => limb(s, [0.27, 0.95, 0.04], [0.23, 0.92, 0.23]),
  /** tangan diangkat di samping kepala */
  raise: (s: Side) => limb(s, [0.34, 1.08, 0.04], [0.31, 1.31, 0.13]),
  /** kuda-kuda */
  guard: (s: Side) => limb(s, [0.3, 0.98, 0.07], [0.16, 1.07, 0.27]),
  /** ngejulur ke depan */
  reach: (s: Side) => limb(s, [0.21, 1.04, 0.17], [0.16, 1.02, 0.4]),
  /** ngembang ke samping */
  wide: (s: Side) => limb(s, [0.33, 0.99, 0.0], [0.42, 0.82, 0.08]),
  /** dua tangan di depan dada */
  clasp: (s: Side) => limb(s, [0.22, 0.95, 0.05], [0.07, 0.99, 0.2]),
} as const;

export interface Look {
  skin: string;
  /** null = kepalanya dibikin sendiri lewat `extra` */
  head?: Omit<HeadOpt, "skin"> | null;
  headAt?: Vec;
  hair?: { style: "short" | "bun" | "long" | "none"; color: string; length?: number };
  female?: boolean;
  wide?: number;
  /** null = telanjang dada */
  top: { color: string; cover?: number; tone?: Tone; flared?: boolean } | null;
  bottom?: { kind: "long" | "short" | "skirt" | "none"; color: string; hem?: number; flare?: number; tone?: Tone; torn?: number };
  shoe?: LegOpt["shoe"];
  shoeColor?: string;
  belt?: string;
  collar?: string;
  arms?: readonly [Limb, Limb];
  fist?: boolean;
  claws?: string;
  /** tebel lengan dan kaki */
  thick?: number;
  spread?: number;
  stride?: number;
  eyes?: Parameters<typeof eyes>[0] | EyeSpec[];
  extra?: Toned[];
  scale?: number;
  gait?: Person["gait"];
  budget?: number;
  flames?: Person["flames"];
}

/** Rambut panjang: batok, juntaian belakang, dan helai di samping. */
export function longHair(color: string, o: { at?: Vec; length?: number; messy?: boolean } = {}): Toned[] {
  const [x, y, z] = o.at ?? HEAD;
  const end = y - (o.length ?? 0.42);
  const at = (dx: number, dy: number, dz: number): Vec => [x + dx, y + dy, z + dz];
  const strands = BOTH.map((s) => line([at(s * 0.05, 0.118, 0.03), at(s * 0.115, 0.02, 0.03), at(s * 0.12, -0.16, -0.005), [x + s * 0.145, end, z - 0.02]], 0.036, o.messy ? 0.014 : 0.008, color, 0.014));
  return [
    toned(grain(0.65, 120), lay("head", "hair", 0.0068,
      ell(at(0, 0.033, -0.026), [0.108, 0.11, 0.115], color, { k: 0.02 }),
      cut_(at(0, -0.032, 0.097), [0.07, 0.102, 0.075], color),
      cap(at(0, -0.01, -0.078), [x, end + 0.03, z - 0.12], 0.085, o.messy ? 0.07 : 0.045, color, 0.05),
    )),
    toned(grain(0.65, 120), lay("head", "hair", 0.0062, strands)),
  ];
}
function cut_(at: Vec, size: Vec, color: string) {
  const p = ell(at, size, color, { k: 0.012 });
  return { ...p, op: 1 as const };
}

export function person(o: Look): Person {
  const at = o.headAt ?? HEAD;
  const thick = o.thick ?? (o.female ? 0.9 : 1);
  const w = o.wide ?? 1;
  const [armL, armR] = o.arms ?? [rest(-1), rest(1)];
  const layers: Toned[] = [];
  if (o.head !== null) layers.push(...head({ ...o.head, skin: o.skin, at }));
  const hair = o.hair;
  if (hair?.style === "short") layers.push(shortHair(hair.color, { at }));
  if (hair?.style === "bun") layers.push(...bun(hair.color, { at }));
  if (hair?.style === "long") layers.push(...longHair(hair.color, { at, length: hair.length ?? 0.42 }));

  const top = o.top;
  const shirt = top?.color ?? o.skin;
  const chest = torso({ shirt, female: o.female ?? false, wide: w });
  if (top) layers.push(top.tone ? toned(top.tone, chest) : chest);
  else {
    // dada telanjang: kulit, plus otot dada dan pusar
    layers.push(toned(grain(0.12, 80), { ...chest, mat: "skin" }));
    layers.push(fine(lay("body", "skin", 0.006, BOTH.map((s) => ell([s * 0.058 * w, 1.09, 0.05 * w], [0.066 * w, 0.036, 0.034 * w], shade(o.skin, 0.96), { k: 0.022 })), ell([0, 0.9, 0.071 * w], [0.008, 0.01, 0.006], shade(o.skin, 0.7), { k: 0.004 }))));
  }
  if (o.collar && top) layers.push(fine(lay("body", "cloth", 0.0052, BOTH.map((s) => box([s * 0.035, 1.207, 0.045], [0.036, 0.01, 0.026], 0.005, o.collar ?? "", { rot: [0.55, s * 0.2, s * -0.5] })))));

  const bottom = o.bottom ?? { kind: "long" as const, color: "#2c2a30" };
  if (bottom.kind === "long" || bottom.kind === "short") layers.push(hips(bottom.color, w));
  if (bottom.kind === "skirt") {
    const cloth = lay("body", "cloth", 0.0075, crease(skirt(0.93, bottom.hem ?? 0.1, 0.1 * w, (bottom.flare ?? 0.19) * w, 7, 0.78, bottom.color, 0.05, bottom.torn ?? 0.004), 0.005, 17));
    layers.push(toned(bottom.tone ?? grain(0.2, 60), cloth));
  }
  if (o.belt) layers.push(fine(lay("body", "leather", 0.0065, tor([0, 0.85, -0.004], 0.096 * w, 0.02, o.belt, { sx: 1.18 }))));

  const sleeve = top && (top.cover ?? 1) > 0 ? top.color : null;
  for (const [s, l] of [[-1, armL], [1, armR]] as const) {
    layers.push(...arm(s, l, { skin: o.skin, sleeve, cover: top?.cover ?? 1, fist: o.fist ?? false, claws: o.claws ?? null, thick: thick }));
    if (top?.flared && sleeve) layers.push(toned(grain(0.2, 70), lay(s < 0 ? "armL" : "armR", "cloth", 0.0075, crease(cap(l.elbow, mix(l.elbow, l.wrist, 0.82), 0.046, 0.072, sleeve, 0.025), 0.005))));
  }

  const legged = bottom.kind === "long" || bottom.kind === "short";
  layers.push(...legs({
    skin: o.skin,
    pants: legged ? bottom.color : null,
    short: bottom.kind === "short",
    shoe: o.shoe ?? "nyeker",
    ...(o.shoeColor === undefined ? {} : { color: o.shoeColor }),
    spread: o.spread ?? (bottom.kind === "skirt" ? 0.66 : 1.1),
    stride: o.stride ?? 0,
    thick: bottom.kind === "skirt" ? thick * 0.86 : thick,
  }));
  layers.push(...(o.extra ?? []));

  const look = Array.isArray(o.eyes) ? o.eyes : eyes({ at, ...o.eyes });
  return {
    neck: 1.25, shoulder: SHOULDER, hip: HIP, height: 1.5, scale: o.scale ?? 1, gait: o.gait ?? "jalan", budget: o.budget ?? 6500,
    ...(o.flames ? { flames: o.flames } : {}),
    layers,
    eyes: look,
  };
}

/** Bulu badan berumbai (serigala, siluman rubah, dan sejenisnya). */
export function furCoat(color: string, o: { wide?: number; amp?: number } = {}): Toned[] {
  const w = o.wide ?? 1;
  const amp = o.amp ?? 0.018;
  return [
    toned(grain(0.4, 90), lay("body", "hair", 0.0095,
      shaggy(ell([0, 1.08, -0.008], [0.15 * w, 0.125, 0.1 * w], color, { k: 0.05 }), amp, 34),
      shaggy(ell([0, 0.93, -0.008], [0.118 * w, 0.11, 0.08 * w], color, { k: 0.05 }), amp * 0.7, 34),
    )),
  ];
}
