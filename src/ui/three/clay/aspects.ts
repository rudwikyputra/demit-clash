/**
 * Wujud fusion per jenis skill: mahkota, zirah, sayap, pusaran (gantiin kaki), dan bola yang ngelilingin.
 * Tiap jenis bentuknya beda, jadi racikan yang beda keliatan beda. Cuma dipanggang ke model ringan.
 */
import type { SkillType } from "../../../engine/adventure/recipes.ts";
import { SKILL_TYPES } from "../../../engine/adventure/recipes.ts";
import { arm_, BOTH, figure, fine, lay, PI, type Side } from "./kit.ts";
import { ball, box, cap, cut, ell, line, type Prim, tor, type Vec } from "./shapes.ts";
import type { Bone, Figure, Layer } from "./spec.ts";
import { type Aspect, aspectName, ASPECTS, ELEMENTS } from "./trim.ts";

type Look = (typeof ELEMENTS)[SkillType];

const each = <T,>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));
// bentuk gede dicat pekat (bukan nyala, biar warnanya nggak pudar); yang nyala cuma butiran kecil
const glow = (bone: Bone, cell: number, ...prims: (Prim | readonly Prim[])[]): Layer => fine(lay(bone, "glow", cell, ...prims));
const solid = (bone: Bone, cell: number, ...prims: (Prim | readonly Prim[])[]): Layer => fine(lay(bone, "leather", cell, ...prims));

/** Gumpalan api: lidah gede di tengah, ujungnya lancip ke atas. */
const tongue = (from: Vec, to: Vec, thick: number, c: Look): Prim[] => {
  const mid: Vec = [(from[0] + to[0]) / 2 + (to[1] - from[1]) * 0.18, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
  return [line([from, mid, to], thick, 0.006, c.main, 0.02)];
};

/** Kristal es: batang runcing dua ujung. */
const shard = (from: Vec, to: Vec, thick: number, color: string): Prim[] => {
  const mid: Vec = [from[0] + (to[0] - from[0]) * 0.35, from[1] + (to[1] - from[1]) * 0.35, from[2] + (to[2] - from[2]) * 0.35];
  return [cap(from, mid, thick * 0.35, thick, color, 0.004), cap(mid, to, thick, 0.003, color, 0.004)];
};

const MAHKOTA: Record<SkillType, (c: Look) => Layer[]> = {
  bakar: (c) => [
    solid("head", 0.008, tongue([0, 1.1, -0.02], [0.02, 1.4, -0.06], 0.075, c), BOTH.flatMap((s) => [...tongue([s * 0.09, 1.09, -0.02], [s * 0.21, 1.3, -0.08], 0.055, c), ...tongue([s * 0.14, 1.02, -0.06], [s * 0.28, 1.12, -0.16], 0.04, c)])),
    glow("head", 0.007, [cap([0, 1.12, 0.03], [0, 1.27, -0.01], 0.04, 0.004, c.light, 0.01)]),
  ],
  sebar: (c) => [
    solid("head", 0.0075, tor([0, 1.11, 0], 0.13, 0.018, c.dark)),
    fine(lay("head", "gloss", 0.008, [-1, 0, 1].flatMap((i) => [ball([i * 0.085, 1.17 - Math.abs(i) * 0.02, 0.085], 0.04 - Math.abs(i) * 0.006, c.main), cap([i * 0.085, 1.19 - Math.abs(i) * 0.02, 0.085], [i * 0.1, 1.29 - Math.abs(i) * 0.05, 0.08], 0.025, 0.002, c.main, 0.01)]))),
    glow("head", 0.0075, ([[0.23, 1.22, 0.04], [-0.25, 1.12, -0.02], [0.12, 1.34, -0.06], [-0.13, 1.3, 0.04]] as const).map(([x, y, z], i) => ball([x, y, z], 0.02 + (i % 2) * 0.012, c.light))),
  ],
  beku: (c) => [
    solid("head", 0.0075, each(7, (i) => {
      const a = (i / 7) * PI * 2;
      const tall = i === 0 ? 0.2 : i % 2 ? 0.1 : 0.14;
      return shard([Math.sin(a) * 0.11, 1.09, Math.cos(a) * 0.1], [Math.sin(a) * 0.17, 1.1 + tall, Math.cos(a) * 0.15], 0.034, i % 2 ? c.main : c.light);
    }).flat()),
  ],
  gerak: (c) => [
    fine(lay("head", "cloth", 0.008, ([[0, 1.36, -0.12, 0.05], [-0.14, 1.28, -0.16, 0.043], [0.14, 1.28, -0.16, 0.043], [-0.23, 1.15, -0.2, 0.036], [0.23, 1.15, -0.2, 0.036]] as const).map(([x, y, z, t], i) =>
      line([[x * 0.3, 1.08, 0.06], [x * 0.75, (y + 1.1) / 2 + 0.04, 0], [x, y, z]], t, 0.008, i % 2 ? c.light : c.main, 0.015)))),
    solid("head", 0.007, tor([0, 1.09, 0.01], 0.135, 0.016, "#ffcf4a"), ball([0, 1.1, 0.15], 0.026, c.light)),
  ],
  kuat: (c) => [
    solid("head", 0.0085, BOTH.map((s) => line([[s * 0.12, 1.07, 0.02], [s * 0.27, 1.11, 0.02], [s * 0.3, 1.27, 0.05], [s * 0.24, 1.36, 0.08]], 0.055, 0.008, c.light, 0.01))),
    fine(lay("head", "matte", 0.008, tor([0, 1.08, 0], 0.145, 0.03, c.main), box([0, 1.1, 0.165], [0.035, 0.04, 0.012], 0.008, c.dark))),
  ],
  gaib: (c) => [
    solid("head", 0.0075, BOTH.map((s) => line([[s * 0.1, 1.08, 0], [s * 0.17, 1.24, -0.02], [s * 0.13, 1.4, 0], [s * 0.06, 1.45, 0.03]], 0.04, 0.003, c.dark, 0.01))),
    glow("head", 0.007, ball([0, 1.27, 0.08], 0.045, c.light), tor([0, 1.27, 0.08], 0.068, 0.008, c.main, { rot: [PI / 2, 0, 0] })),
  ],
};

/** Ciri di bahu dan punggung tangan tiap jenis; `s` kiri atau kanan. */
const EPAULET: Record<SkillType, (c: Look, s: Side) => Layer> = {
  bakar: (c, s) => solid(arm_(s), 0.0085, [0, 1, 2].flatMap((i) => tongue([s * (0.14 + i * 0.022), 0.73, -0.02], [s * (0.19 + i * 0.07), 0.93 - i * 0.07, -0.05], 0.045, c))),
  sebar: (c, s) => fine(lay(arm_(s), "gloss", 0.008, ball([s * 0.17, 0.79, 0], 0.062, c.main), ball([s * 0.24, 0.74, 0.02], 0.035, c.light), ball([s * 0.11, 0.83, 0.01], 0.028, c.light))),
  beku: (c, s) => solid(arm_(s), 0.008, shard([s * 0.14, 0.73, 0], [s * 0.27, 0.95, -0.03], 0.04, c.light), shard([s * 0.16, 0.71, 0.01], [s * 0.34, 0.8, 0], 0.033, c.main), shard([s * 0.13, 0.73, -0.02], [s * 0.14, 0.92, -0.08], 0.028, c.main)),
  gerak: (c, s) => solid(arm_(s), 0.008, [0, 1, 2].map((i) => line([[s * 0.13, 0.75, -0.01], [s * (0.25 + i * 0.02), 0.77 - i * 0.04, -0.04], [s * (0.31 - i * 0.02), 0.9 - i * 0.13, -0.09]], 0.026, 0.004, i % 2 ? c.light : c.main, 0.008))),
  kuat: (c, s) => fine(lay(arm_(s), "matte", 0.0095, box([s * 0.18, 0.755, 0], [0.085, 0.07, 0.09], 0.04, c.main, { rot: [0, 0, s * -0.3] }), box([s * 0.22, 0.825, 0.01], [0.04, 0.04, 0.045], 0.015, c.dark, { rot: [0.3, 0.3, s * -0.5] }))),
  gaib: (c, s) => fine(lay(arm_(s), "cloth", 0.008, [0, 1].map((i) => box([s * (0.19 + i * 0.055), 0.64 - i * 0.05, 0.07 - i * 0.09], [0.028, 0.09, 0.007], 0.004, "#ffe9a8", { rot: [0, 0, s * (0.2 + i * 0.3)] })), ell([s * 0.16, 0.745, 0], [0.08, 0.055, 0.085], c.dark, { rot: [0, 0, s * -0.45] }))),
};

/** Zirah: pelindung dada, sarung tinju gede, plus ciri jenisnya di bahu. */
function zirah(element: SkillType, c: Look): Layer[] {
  return [
    solid("body", 0.008, ell([0, 0.625, 0.095], [0.13, 0.1, 0.055], c.dark), cut(ell([0, 0.73, 0.14], [0.06, 0.045, 0.07], c.dark), 0.008), tor([0, 0.495, 0], 0.118, 0.024, "#ffcf4a")),
    glow("body", 0.0065, ball([0, 0.62, 0.155], 0.036, c.light)),
    ...BOTH.flatMap((s) => [
      EPAULET[element](c, s),
      solid(arm_(s), 0.0085, ell([s * 0.15, 0.72, 0], [0.085, 0.06, 0.092], c.main, { rot: [0, 0, s * -0.45] })),
      solid(arm_(s), 0.0085, ball([s * 0.218, 0.43, 0.048], 0.064, c.main), tor([s * 0.208, 0.488, 0.03], 0.048, 0.018, "#ffcf4a", { rot: [-0.3, 0, s * 0.18] })),
    ]),
  ];
}

const SAYAP: Record<SkillType, (c: Look) => Layer[]> = {
  bakar: (c) => [
    solid("body", 0.0105, BOTH.flatMap((s) => each(5, (i) => {
      const a = 1.15 - i * 0.42;
      const long = 0.56 - i * 0.045;
      return tongue([s * 0.06, 0.68, -0.15], [s * (0.06 + Math.cos(a) * long), 0.7 + Math.sin(a) * long, -0.22], 0.06, c);
    }).flat())),
    solid("body", 0.009, BOTH.map((s) => line([[s * 0.06, 0.7, -0.14], [s * 0.26, 0.86, -0.17], [s * 0.34, 1.05, -0.19]], 0.04, 0.004, c.light, 0.015))),
  ],
  sebar: (c) => [
    fine(lay("body", "gloss", 0.0105, BOTH.flatMap((s) => ([[0.5, 0.28], [0.55, 0.02], [0.4, -0.22]] as const).map(([x, y]) => line([[s * 0.06, 0.68, -0.15], [s * (0.06 + x * 0.6), 0.68 + y * 0.6 + 0.08, -0.19], [s * (0.06 + x), 0.68 + y, -0.22]], 0.03, 0.075, c.main, 0.03))))),
    glow("body", 0.0085, BOTH.flatMap((s) => ([[0.5, 0.28], [0.55, 0.02], [0.4, -0.22]] as const).map(([x, y]) => ball([s * (0.09 + x), 0.69 + y, -0.21], 0.036, c.light)))),
  ],
  beku: (c) => [
    solid("body", 0.0095, BOTH.flatMap((s) => each(5, (i) => {
      const a = 1.0 - i * 0.4;
      const long = 0.6 - Math.abs(i - 1) * 0.08;
      return shard([s * 0.07, 0.68, -0.15], [s * (0.07 + Math.cos(a) * long), 0.68 + Math.sin(a) * long, -0.22], 0.045, i % 2 ? c.main : c.light);
    }).flat())),
  ],
  gerak: (c) => [
    solid("body", 0.0105, BOTH.flatMap((s) => each(5, (i) => {
      const y = 0.98 - i * 0.14;
      return line([[s * 0.06, 0.68, -0.15], [s * (0.34 - i * 0.015), y + 0.06, -0.2], [s * (0.64 - i * 0.07), y - 0.04 + (i === 0 ? 0.14 : 0), -0.23]], 0.04, 0.008, i % 2 ? c.light : c.main, 0.014);
    }))),
  ],
  kuat: (c) => [
    fine(lay("body", "matte", 0.0105, BOTH.flatMap((s) => ([[0.27, 0.92, 0.085], [0.46, 0.76, 0.07], [0.36, 0.55, 0.055]] as const).map(([x, y, r], i) => box([s * x, y, -0.21], [r, r * 1.15, 0.035], 0.022, i === 1 ? c.dark : c.main, { rot: [0, 0, s * (0.5 - i * 0.35)] }))))),
    glow("body", 0.0075, BOTH.flatMap((s) => ([[0.27, 0.92], [0.46, 0.76], [0.36, 0.55]] as const).map(([x, y]) => ball([s * x, y, -0.165], 0.022, c.light)))),
  ],
  gaib: (c) => [
    solid("body", 0.0095, BOTH.flatMap((s) => ([[0.55, 1.12], [0.66, 0.82], [0.5, 0.5], [0.3, 0.34]] as const).map(([x, y]) => line([[s * 0.07, 0.68, -0.14], [s * 0.27, 0.93, -0.2], [s * x, y, -0.23]], 0.024, 0.004, c.dark, 0.01)))),
    solid("body", 0.0105, BOTH.flatMap((s) => ([[0.5, 0.94, 0.09], [0.47, 0.68, 0.1], [0.34, 0.48, 0.08]] as const).map(([x, y, r]) => ell([s * x, y, -0.225], [r, r, 0.016], c.main, { k: 0.02 })))),
  ],
};

/** Kaki diganti pusaran yang ngecil ke bawah, jadi dia melayang. */
function pusaran(element: SkillType, c: Look): Layer[] {
  const strand = (turn: number): Vec[] => each(13, (i): Vec => {
    const t = i / 12;
    const a = turn + t * PI * 2.6;
    const r = 0.125 * (1 - t) + 0.008;
    return [Math.cos(a) * r, 0.45 - t * 0.4, Math.sin(a) * r];
  });
  return [
    solid("body", 0.009, cap([0, 0.46, 0], [0.02, 0.06, 0.01], 0.095, 0.004, element === "kuat" ? c.dark : c.main, 0.02)),
    solid("body", 0.008, line(strand(0), 0.034, 0.006, c.light, 0.008), line(strand(PI), 0.034, 0.006, c.dark, 0.008)),
    glow("body", 0.007, ([[0.16, 0.14, 0.05], [-0.14, 0.24, 0.06], [0.1, 0.04, -0.08]] as const).map(([x, y, z]) => ball([x, y, z], 0.018, c.light))),
  ];
}

function orbit(element: SkillType, c: Look): Layer[] {
  const around = each(6, (i): Vec => {
    const a = (i / 6) * PI * 2 + 0.3;
    return [Math.cos(a) * 0.47, 0.72 + Math.sin(a * 2) * 0.08, Math.sin(a) * 0.36];
  });
  const piece = ([x, y, z]: Vec, i: number): Prim[] => (element === "beku" || element === "gaib" ? shard([x, y - 0.06, z], [x, y + 0.08, z], 0.036, i % 2 ? c.main : c.light) : element === "kuat" ? [box([x, y, z], [0.042, 0.042, 0.042], 0.014, i % 2 ? c.main : c.dark, { rot: [i, i, 0] })] : [ball([x, y, z], 0.044, i % 2 ? c.main : c.light)]);
  return [solid("body", 0.0085, around.map(piece).flat()), glow("body", 0.007, around.map(([x, y, z]) => ball([x, y + 0.075, z], 0.012, c.light)))];
}

const MAKE: Record<Aspect, (element: SkillType, c: Look) => Layer[]> = {
  mahkota: (element, c) => MAHKOTA[element](c),
  zirah,
  sayap: (element, c) => SAYAP[element](c),
  pusaran,
  orbit,
};

/** Semua wujud tiap jenis, siap dipanggang. */
export const ASPECT_GEAR: Readonly<Record<string, Figure>> = Object.fromEntries(
  SKILL_TYPES.flatMap((element) => ASPECTS.map((aspect) => [aspectName(aspect, element), figure({ layers: [], gear: [MAKE[aspect](element, ELEMENTS[element])] })])),
);
