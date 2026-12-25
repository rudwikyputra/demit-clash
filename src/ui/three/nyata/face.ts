/**
 * Muka berkarakter: bentuk tengkorak, rahang, pipi, hidung, mulut, dan alis bisa beda tiap orang,
 * matanya gede biar ekspresinya kebaca di layar HP. Ukuran relatif ke tengah kepala kayak `head()`.
 */
import { ball, box, cap, cut, ell, line, paint, type Prim, type Vec } from "../clay/shapes.ts";
import type { EyeSpec } from "../clay/spec.ts";
import { BOTH, fine, grain, HEAD, lay, shade, type Toned, toned } from "./kit.ts";

export interface FaceOpt {
  skin: string;
  at?: Vec;
  /** lebar dan tinggi tengkorak */
  skull?: readonly [number, number];
  jaw?: number;
  chin?: number;
  cheek?: number;
  nose?: "pesek" | "lebar" | "mancung" | "bulat" | "gede";
  mouth?: "cemberut" | "senyum" | "nyengir" | "teriak" | "sinis" | "manyun" | "melongo" | "kosong";
  lips?: string;
  /** `angle` positif = galak, negatif = ramah atau sedih */
  brow?: { color: string; thick?: number; angle?: number; lift?: number } | null;
  /** jari-jari mata, buat ngerok kelopaknya */
  eye?: number;
  gap?: number;
  ears?: boolean;
}

export function face(o: FaceOpt): Toned[] {
  const c = o.at ?? HEAD;
  const at = (x: number, y: number, z: number): Vec => [c[0] + x, c[1] + y, c[2] + z];
  const skin = o.skin;
  const [wide, tall] = o.skull ?? [1, 1];
  const jaw = o.jaw ?? 1;
  const chin = o.chin ?? 1;
  const cheek = o.cheek ?? 1;
  const eye = o.eye ?? 0.022;
  const gap = o.gap ?? 0.037;
  const lip = o.lips ?? shade(skin, 0.74);
  const dark = "#3a0c10";
  const prims: Prim[] = [
    ell(at(0, 0.016 * tall, -0.01), [0.096 * wide, 0.104 * tall, 0.104], skin, { k: 0.04 }),
    ell(at(0, -0.024, 0.018), [0.077 * wide, 0.09, 0.079], skin, { k: 0.05 }),
    ell(at(0, -0.062, 0.028), [0.058 * jaw, 0.042, 0.062], skin, { k: 0.035 }),
    ball(at(0, -0.078 - 0.008 * chin, 0.056), 0.022 * chin, skin, 0.025),
    line([at(-0.064, 0.028, 0.068), at(0, 0.034, 0.094), at(0.064, 0.028, 0.068)], 0.012, 0.012, skin, 0.02),
  ];
  for (const k of BOTH) {
    prims.push(ell(at(k * 0.046, -0.03, 0.054), [0.03 * cheek, 0.028 * cheek, 0.032 * cheek], skin, { k: 0.028 }));
    prims.push(cut(ball(at(k * gap, 0.0, 0.074 + eye * 1.42), eye * 1.34, shade(skin, 0.78)), 0.012));
    if (o.ears !== false) {
      prims.push(ell(at(k * 0.093 * wide, -0.008, -0.008), [0.015, 0.033, 0.024], skin, { k: 0.01 }));
      prims.push(cut(ell(at(k * (0.093 * wide + 0.015), -0.008, 0), [0.008, 0.018, 0.011], shade(skin, 0.68)), 0.006));
    }
    prims.push(paint(ell(at(k * 0.052, -0.038, 0.08), [0.017, 0.012, 0.024], shade(skin, 0.86)), 0.03));
  }
  const nose = o.nose ?? "bulat";
  const tip = shade(skin, 0.95);
  if (nose === "pesek") prims.push(ball(at(0, -0.034, 0.104), 0.012, tip, 0.012), ball(at(-0.01, -0.037, 0.1), 0.008, tip, 0.008), ball(at(0.01, -0.037, 0.1), 0.008, tip, 0.008));
  if (nose === "bulat") prims.push(cap(at(0, -0.004, 0.092), at(0, -0.03, 0.108), 0.008, 0.012, skin, 0.014), ball(at(0, -0.035, 0.108), 0.0145, tip, 0.01));
  if (nose === "lebar") prims.push(cap(at(0, 0.004, 0.092), at(0, -0.03, 0.106), 0.009, 0.014, skin, 0.014), ball(at(0, -0.036, 0.106), 0.0155, tip, 0.01), ball(at(-0.018, -0.039, 0.096), 0.0115, tip, 0.008), ball(at(0.018, -0.039, 0.096), 0.0115, tip, 0.008));
  if (nose === "mancung") prims.push(cap(at(0, 0.012, 0.092), at(0, -0.036, 0.128), 0.007, 0.009, skin, 0.012), ball(at(0, -0.042, 0.11), 0.009, tip, 0.01));
  if (nose === "gede") prims.push(cap(at(0, 0.004, 0.092), at(0, -0.03, 0.112), 0.011, 0.018, skin, 0.014), ball(at(0, -0.04, 0.11), 0.023, shade(skin, 0.9), 0.012));
  const mouth = o.mouth ?? "cemberut";
  const lipLine = (side: number, mid: number, r = 0.0065): Prim => line([at(-0.027, side, 0.092), at(0, mid, 0.104), at(0.027, side, 0.092)], r, r, lip, 0.005);
  const slit = (side: number, mid: number, r: number): Prim => cut(line([at(-0.025, side, 0.102), at(0, mid, 0.111), at(0.025, side, 0.102)], r, r, dark), 0.0025);
  if (mouth === "cemberut") prims.push(lipLine(-0.07, -0.059), ell(at(0, -0.07, 0.092), [0.019, 0.008, 0.01], lip, { k: 0.006 }), slit(-0.073, -0.064, 0.0036));
  if (mouth === "senyum") prims.push(lipLine(-0.056, -0.063), ell(at(0, -0.069, 0.092), [0.018, 0.0085, 0.01], lip, { k: 0.006 }), slit(-0.058, -0.066, 0.004));
  if (mouth === "sinis") prims.push(line([at(-0.026, -0.067, 0.092), at(0, -0.061, 0.104), at(0.03, -0.05, 0.09)], 0.0062, 0.0062, lip, 0.005), cut(line([at(-0.024, -0.069, 0.102), at(0.002, -0.065, 0.111), at(0.029, -0.053, 0.099)], 0.0036, 0.0036, dark), 0.0025));
  if (mouth === "manyun") prims.push(ell(at(0, -0.057, 0.1), [0.017, 0.009, 0.012], lip, { k: 0.006 }), ell(at(0, -0.071, 0.098), [0.015, 0.0095, 0.012], lip, { k: 0.006 }), slit(-0.064, -0.063, 0.0034));
  if (mouth === "nyengir") prims.push(lipLine(-0.052, -0.056, 0.0055), line([at(-0.028, -0.053, 0.091), at(0, -0.08, 0.099), at(0.028, -0.053, 0.091)], 0.0058, 0.0058, lip, 0.005), cut(ell(at(0, -0.062, 0.104), [0.025, 0.0125, 0.024], dark), 0.003));
  if (mouth === "teriak") prims.push(ell(at(0, -0.062, 0.086), [0.034, 0.03, 0.02], lip, { k: 0.008 }), cut(ell(at(0, -0.066, 0.104), [0.025, 0.023, 0.032], dark), 0.003));
  if (mouth === "melongo") prims.push(ell(at(0, -0.066, 0.09), [0.021, 0.021, 0.017], lip, { k: 0.008 }), cut(ell(at(0, -0.067, 0.104), [0.012, 0.015, 0.026], dark), 0.003));
  const layers: Toned[] = [
    toned(grain(0.09, 90), lay("head", "skin", 0.0046, prims)),
    lay("body", "skin", 0.0085, cap([c[0], c[1] - 0.17, c[2] - 0.018], [c[0], c[1] - 0.055, c[2] - 0.004], 0.046 * Math.min(1.2, jaw), 0.045, shade(skin, 0.9))),
  ];
  if (mouth === "nyengir" || mouth === "teriak") {
    layers.push(fine(lay("head", "gloss", 0.0034, box(at(0, mouth === "teriak" ? -0.049 : -0.055, 0.088), [0.018, 0.0055, 0.004], 0.003, "#ece4d4"))));
  }
  const brow = o.brow;
  if (brow !== null) {
    const b = brow ?? { color: "#1d1210" };
    const thick = b.thick ?? 1;
    const angle = b.angle ?? 0;
    const y = 0.022 + eye + (b.lift ?? 0);
    layers.push(fine(lay("head", "hair", 0.0036, BOTH.map((k) => line([at(k * 0.019, y - angle * 0.012, 0.11), at(k * 0.042, y + 0.007, 0.108), at(k * 0.069, y + angle * 0.008 - 0.004, 0.087)], 0.0056 * thick, 0.003 * thick, b.color)))));
  }
  return layers;
}

export interface LookOpt {
  at?: Vec;
  r?: number;
  gap?: number;
  iris?: string;
  white?: string;
  /** warna kelopak; kosong = mata bulat penuh */
  lid?: string | null;
  open?: number;
  tilt?: number;
  pupil?: number;
}

export function gaze(o: LookOpt = {}): EyeSpec[] {
  const c = o.at ?? HEAD;
  const r = o.r ?? 0.022;
  return BOTH.map((k) => ({
    at: [c[0] + k * (o.gap ?? 0.037), c[1], c[2] + 0.075],
    r,
    stretch: [1.1, 0.94, 0.82],
    yaw: k * 0.18,
    iris: o.iris ?? "#1c0d06",
    iris2: o.iris ?? "#5a3014",
    white: o.white ?? "#f2ece2",
    pupil: o.pupil ?? 0.5,
    lid: o.lid ?? null,
    open: o.open ?? 0.6,
    tilt: k * (o.tilt ?? 0),
  }));
}
