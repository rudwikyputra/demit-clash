/** Karakter khusus mode petualangan: penusuk, jebakan, dan tunggangan. Rancangan sendiri, diambil dari cerita Nusantara. */
import type { MountKind, ReachKind, TrapKind } from "../../engine/adventure/guards.ts";
import { arm_, arms, BOTH, brows, eyes, figure, fine, grip, hair, head, lay, leg_, legs, PI, robe, type Side, torso } from "../three/clay/kit.ts";
import * as p from "../three/clay/props.ts";
import { ball, box, cap, cut, cyl, ell, line, paint, type Prim, tor, type Vec } from "../three/clay/shapes.ts";
import type { Figure, Layer } from "../three/clay/spec.ts";

/* ------------------------------------------------------------------ penusuk */

function tombakPanjang(s: Side): Layer[] {
  const [gx, gy, gz] = grip(s);
  const at = (t: number): Vec => [gx - s * 0.05 * t, gy + 0.36 * t, gz + 0.93 * t];
  return [
    fine(lay(arm_(s), "matte", 0.007, cap(at(-0.34), at(0.5), 0.016, 0.015, "#8a5529"))),
    fine(lay(arm_(s), "metal", 0.0065, cap(at(0.5), at(0.6), 0.02, 0.042, "#dfe6f6", 0.006), cap(at(0.6), at(0.78), 0.042, 0.003, "#dfe6f6", 0.006))),
    fine(lay(arm_(s), "cloth", 0.0065, tor(at(0.49), 0.024, 0.014, "#df3f3c", { rot: [1.2, 0, 0] }), line([at(0.48), [gx + s * 0.05, gy + 0.1, gz + 0.43], [gx + s * 0.075, gy + 0.03, gz + 0.4]], 0.018, 0.007, "#df3f3c"))),
  ];
}

const KULIT = "#b9794c";
const tombak: Figure = figure({
  layers: [
    head({ skin: KULIT, mouth: "datar" }),
    brows("#22161a", 1),
    hair("tipis", "#22161a"),
    p.udeng("#8a2a20", "#ffd34d"),
    torso({ shirt: "#2c3b63", pants: "#2a2530", belt: "#5a3018", buttons: "#ffd34d" }),
    // kain jarik di pinggang
    fine(lay("body", "cloth", 0.0095, cyl([0, 0.47, 0], 0.13, 0.065, 0.03, "#9a5a2a"), Array.from({ length: 9 }, (_, i) => ell([Math.cos(i * 0.7) * 0.128, 0.47 + (i % 2) * 0.03 - 0.015, Math.sin(i * 0.7) * 0.128], [0.018, 0.018, 0.018], "#f2cf8a", { k: 0.002 })))),
    arms({ skin: KULIT, sleeve: "#2c3b63" }),
    legs({ skin: KULIT, pants: "#2a2530", short: true, shoe: "sandal" }),
    tombakPanjang(1),
  ],
  gear: tombakPanjang(-1),
  eyes: eyes({ open: 0.6 }),
});

function lidah(): Layer[] {
  return [
    fine(lay("head", "gloss", 0.0085, line([[0, 0.835, 0.13], [0, 0.79, 0.22], [0.03, 0.68, 0.235], [-0.015, 0.55, 0.225], [0.03, 0.44, 0.27]], 0.042, 0.026, "#e0283c"))),
    fine(lay("head", "glow", 0.007, cap([0.03, 0.44, 0.27], [0.05, 0.36, 0.32], 0.036, 0.004, "#ff9a2a", 0.01))),
  ];
}

const MERAH = "#c9503c";
const leak: Figure = figure({
  layers: [
    head({ skin: MERAH, mouth: "melongo", blush: null, jaw: 1.18, nose: 1.35, ears: "lancip" }),
    hair("panjang", "#efe6cf", "#fff8e6"),
    brows("#f4e9c8", 1.5, 0.019),
    fine(lay("head", "gloss", 0.0065, BOTH.flatMap((s) => [line([[s * 0.05, 0.85, 0.16], [s * 0.085, 0.86, 0.2], [s * 0.095, 0.935, 0.19]], 0.02, 0.004, "#fffbe8", 0.006), cap([s * 0.035, 0.885, 0.165], [s * 0.037, 0.845, 0.182], 0.013, 0.003, "#fffbe8")]))),
    fine(lay("head", "metal", 0.007, tor([0, 1.07, -0.01], 0.18, 0.014, "#ffc93c", { rot: [-0.14, 0, 0], sx: 1.05 }), ball([0, 1.1, 0.17], 0.03, "#ffc93c"))),
    lidah(),
    robe("#f2ead8", 0.16, { sash: "#1f1a24", torn: 0.05, flare: 0.17 }),
    fine(lay("body", "cloth", 0.008, [0.24, 0.34, 0.44].map((y, i) => tor([0, y, 0], 0.17 - i * 0.022, 0.012, "#1f1a24")))),
    arms({ skin: MERAH, sleeve: "#f2ead8", thick: 1.05, claws: "#fff2c8" }),
    legs({ skin: MERAH, pants: null, shoe: "nyeker", stub: true }),
  ],
  gear: lidah(),
  eyes: eyes({ r: 0.066, gap: 0.08, iris: "#1a0a08", iris2: "#d8241a", white: "#fff6d8", pupil: 0.22, open: 1.2 }),
  scale: 1.02,
});

/* ------------------------------------------------------------------ jebakan */

export const flat = (layers: (Layer | readonly Layer[])[], extra: Partial<Figure> = {}): Figure => ({ ...figure({ layers, height: 0.35, neck: 0.1 }), ...extra });

const pisang: Figure = flat([
  lay("body", "gloss", 0.01, Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * PI * 2 + 0.3;
    const [x, z] = [Math.cos(a), Math.sin(a)];
    return line([[x * 0.03, 0.2, z * 0.03], [x * 0.16, 0.155, z * 0.16], [x * 0.29, 0.045, z * 0.29], [x * 0.38, 0.055, z * 0.38]], 0.055, 0.032, i % 2 ? "#ffd23a" : "#ffe06a", 0.02);
  })),
  lay("body", "gloss", 0.008, cap([0, 0.17, 0], [0.02, 0.33, 0.01], 0.06, 0.03, "#ffd23a", 0.03), cap([0.02, 0.33, 0.01], [0.03, 0.38, 0.015], 0.024, 0.018, "#7a5a1a", 0.006)),
  fine(lay("body", "matte", 0.0075, Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * PI * 2 + 0.3;
    return ell([Math.cos(a) * 0.23, 0.128, Math.sin(a) * 0.23], [0.035, 0.018, 0.035], "#fff6cf", { k: 0.004 });
  }))),
]);

const mercon: Figure = flat([
  // bambu gede miring di atas kaki silang
  lay("body", "gloss", 0.011, cap([0, 0.2, -0.27], [0, 0.42, 0.27], 0.105, 0.105, "#7fae3c", 0.01), cut(ell([0, 0.44, 0.35], [0.075, 0.075, 0.11], "#2a2a18"), 0.008)),
  fine(lay("body", "gloss", 0.0085, [-0.95, -0.25, 0.45, 0.98].map((t) => tor([0, 0.31 + t * 0.108, t * 0.27], 0.108, 0.016, "#4f7a24", { rot: [PI / 2 - 0.39, 0, 0] })))),
  fine(lay("body", "matte", 0.009, BOTH.flatMap((s) => [cap([s * 0.2, 0.02, 0.17], [-s * 0.1, 0.36, 0.16], 0.026, 0.022, "#8a5529"), cap([s * 0.17, 0.02, -0.18], [-s * 0.08, 0.24, -0.17], 0.024, 0.02, "#8a5529")]))),
  fine(lay("body", "cloth", 0.0075, tor([0, 0.3, 0], 0.118, 0.022, "#df3f3c", { rot: [PI / 2 - 0.39, 0, 0] }), line([[0, 0.31, -0.22], [0.03, 0.4, -0.27], [0, 0.45, -0.33]], 0.013, 0.011, "#e8dcc0"))),
], { flames: [{ bone: "body", at: [0, 0.47, -0.34], size: 0.045, color: "#ffb020" }] });

const akar: Figure = flat([
  lay("body", "matte", 0.0115, Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * PI * 2;
    const [x, z] = [Math.cos(a), Math.sin(a)];
    const tall = 0.2 + (i % 3) * 0.075;
    return line([[x * 0.4, 0.0, z * 0.34], [x * 0.3, tall * 0.6, z * 0.26], [x * 0.17, tall, z * 0.15], [x * 0.12 - z * 0.06, tall * 0.7, z * 0.1 + x * 0.06]], 0.05, 0.014, i % 2 ? "#6a4a34" : "#7d5a3e", 0.02);
  }), ell([0, 0.02, 0], [0.24, 0.05, 0.2], "#5a3e2a", { k: 0.05 })),
  fine(lay("body", "cloth", 0.0085, Array.from({ length: 6 }, (_, i) => ell([Math.cos(i * 1.05 + 0.4) * 0.27, 0.12 + (i % 2) * 0.09, Math.sin(i * 1.05 + 0.4) * 0.22], [0.045, 0.014, 0.03], "#4f9a4a", { rot: [0.3, i, 0.4], k: 0.004 })))),
  fine(lay("body", "glow", 0.0075, BOTH.map((s) => ball([s * 0.07, 0.12, 0.14], 0.028, "#9dff6a")))),
]);

const kubur: Figure = flat([
  lay("body", "matte", 0.012, ell([0, 0, 0], [0.42, 0.075, 0.33], "#6a4c34", { k: 0.02 }), cut(ell([0, 0.09, 0], [0.31, 0.1, 0.23], "#120a14"), 0.012), Array.from({ length: 9 }, (_, i) => ball([Math.cos(i * 0.7) * 0.37, 0.035, Math.sin(i * 0.7) * 0.29], 0.05 + (i % 3) * 0.012, i % 2 ? "#7d5c40" : "#5a402c", 0.02))),
  lay("body", "matte", 0.0095, box([0, 0.2, -0.29], [0.11, 0.17, 0.035], 0.03, "#8f93a8"), ell([0, 0.36, -0.29], [0.11, 0.08, 0.035], "#8f93a8"), paint(box([0, 0.27, -0.25], [0.05, 0.012, 0.03], 0.004, "#4a4e62"), 0.004), paint(box([0, 0.2, -0.25], [0.065, 0.01, 0.03], 0.004, "#4a4e62"), 0.004)),
  // tangan yang nungguin
  lay("body", "skin", 0.009, cap([0.05, -0.02, 0.03], [0.07, 0.19, 0.05], 0.036, 0.032, "#8fcb8a"), [-1, 0, 1].map((i) => cap([0.07 + i * 0.024, 0.2, 0.055], [0.075 + i * 0.045, 0.285 - Math.abs(i) * 0.012, 0.09], 0.017, 0.012, "#8fcb8a", 0.01))),
  fine(lay("body", "glow", 0.0085, ell([0, 0.012, 0.02], [0.25, 0.012, 0.17], "#6a2fd0"))),
]);

/* ------------------------------------------------------------------ tunggangan */

export function paw(s: Side, front: boolean, x: number, z: number, top: number, thick: number, color: string, claw: string): Layer[] {
  const bone = front ? arm_(s) : leg_(s);
  return [
    lay(bone, "hair", 0.0115, cap([s * x, top, z], [s * (x + 0.015), 0.17, z + (front ? 0.02 : -0.03)], thick * 1.25, thick * 0.85, color, 0.03), cap([s * (x + 0.015), 0.17, z + (front ? 0.02 : -0.03)], [s * (x + 0.012), 0.06, z + 0.01], thick * 0.85, thick * 0.8, color, 0.03), ell([s * (x + 0.012), 0.045, z + 0.045], [thick, 0.045, thick * 1.35], color, { k: 0.02 })),
    fine(lay(bone, "gloss", 0.006, [-1, 0, 1].map((i) => cap([s * (x + 0.012) + i * 0.028, 0.035, z + 0.1], [s * (x + 0.012) + i * 0.03, 0.02, z + 0.135], 0.012, 0.003, claw)))),
  ];
}

export const pelana = (y: number, z: number, wide: number, color: string): Layer[] => [
  fine(lay("body", "cloth", 0.0095, ell([0, y, z], [wide, 0.045, 0.13], color, { k: 0.01 }), BOTH.map((s) => box([s * wide * 0.96, y - 0.08, z], [0.014, 0.075, 0.1], 0.012, color)))),
  fine(lay("body", "metal", 0.007, BOTH.map((s) => line([[s * wide * 0.96, y - 0.155, z - 0.1], [s * wide * 1.02, y - 0.165, z], [s * wide * 0.96, y - 0.155, z + 0.1]], 0.012, 0.012, "#ffc93c")))),
];

const ORANYE = "#f08a2a";
const LORENG = "#2a1a16";
const maung: Figure = figure({
  layers: [
    lay("body", "hair", 0.0125, ell([0, 0.44, -0.02], [0.17, 0.155, 0.35], ORANYE, { k: 0.06 }), ell([0, 0.5, 0.24], [0.155, 0.16, 0.14], ORANYE, { k: 0.08 }), ell([0, 0.44, -0.27], [0.165, 0.155, 0.14], ORANYE, { k: 0.06 }),
      paint(ell([0, 0.32, 0.02], [0.13, 0.09, 0.36], "#fff0d8"), 0.03),
      [-0.32, -0.21, -0.1, 0.01, 0.12, 0.23].flatMap((z) => BOTH.map((s) => paint(ell([s * 0.13, 0.52, z], [0.07, 0.115, 0.017], LORENG, { rot: [0.25, 0, s * 0.35] }), 0.008)))),
    fine(lay("body", "hair", 0.0105, line([[0, 0.5, -0.36], [0.05, 0.56, -0.5], [0.12, 0.72, -0.53], [0.1, 0.86, -0.47]], 0.042, 0.032, ORANYE), [[0.075, 0.61], [0.118, 0.74]].map(([x, y]) => tor([x ?? 0, y ?? 0, -0.52], 0.03, 0.014, LORENG, { rot: [0.3, 0, 0.5] })), ball([0.1, 0.87, -0.465], 0.04, LORENG))),
    lay("head", "hair", 0.0105, ell([0, 0.71, 0.4], [0.185, 0.165, 0.155], ORANYE, { k: 0.04 }), ell([0, 0.655, 0.51], [0.1, 0.07, 0.075], "#fff0d8", { k: 0.03 }), BOTH.map((s) => ell([s * 0.15, 0.655, 0.41], [0.06, 0.085, 0.07], "#fff0d8", { k: 0.03 })),
      BOTH.map((s) => [cap([s * 0.12, 0.83, 0.37], [s * 0.155, 0.905, 0.36], 0.06, 0.042, ORANYE, 0.02), cut(ell([s * 0.143, 0.885, 0.4], [0.03, 0.035, 0.03], "#e2909f"), 0.01)]).flat(),
      [-0.05, 0, 0.05].map((x) => paint(ell([x, 0.85, 0.47], [0.012, 0.05, 0.08], LORENG), 0.007)), BOTH.flatMap((s) => [0, 1].map((i) => paint(ell([s * 0.175, 0.72 - i * 0.05, 0.43], [0.05, 0.011, 0.07], LORENG), 0.007))), cut(ell([0, 0.618, 0.55], [0.055, 0.02, 0.05], "#5a1720"), 0.01)),
    fine(lay("head", "gloss", 0.0065, ell([0, 0.695, 0.58], [0.032, 0.022, 0.02], "#3a1a20"), BOTH.map((s) => cap([s * 0.038, 0.632, 0.562], [s * 0.04, 0.585, 0.572], 0.013, 0.002, "#fffbe8")))),
    pelana(0.585, -0.06, 0.155, "#c8372d"),
    ...BOTH.flatMap((s) => [paw(s, true, 0.105, 0.25, 0.42, 0.062, ORANYE, "#fff2c8"), paw(s, false, 0.115, -0.26, 0.4, 0.068, ORANYE, "#fff2c8")]),
  ],
  eyes: eyes({ y: 0.735, z: 0.505, gap: 0.075, r: 0.04, iris: "#5a7a10", iris2: "#d8f04a", white: "#fffbe0", lid: ORANYE, open: 0.6, tilt: -0.22, pupil: 0.3 }),
  neck: 0.56, shoulder: [0.105, 0.44, 0.25], hip: [0.115, 0.42, -0.26], height: 0.9,
});

const PUTIH = "#dfe9dc";
const buaya: Figure = figure({
  layers: [
    lay("body", "leather", 0.0125, ell([0, 0.27, -0.03], [0.2, 0.135, 0.37], PUTIH, { k: 0.06 }), line([[0, 0.27, -0.3], [0.02, 0.22, -0.5], [0.09, 0.14, -0.68], [0.2, 0.09, -0.8]], 0.125, 0.018, PUTIH, 0.06), paint(ell([0, 0.17, 0], [0.16, 0.07, 0.4], "#f7f3dc"), 0.03)),
    fine(lay("body", "leather", 0.0095, Array.from({ length: 7 }, (_, i) => BOTH.map((s) => cap([s * 0.075, 0.385 - Math.abs(i - 3) * 0.006, -0.32 + i * 0.09], [s * 0.085, 0.44 - Math.abs(i - 3) * 0.008, -0.345 + i * 0.09], 0.03, 0.005, "#9db8a4", 0.01))).flat(), Array.from({ length: 4 }, (_, i) => cap([i * 0.022, 0.3 - i * 0.045, -0.44 - i * 0.08], [i * 0.024, 0.37 - i * 0.05, -0.47 - i * 0.08], 0.026, 0.004, "#9db8a4", 0.01)))),
    // rahang atas dan bawah kebuka dikit
    lay("head", "leather", 0.0105, ell([0, 0.36, 0.36], [0.15, 0.1, 0.13], PUTIH, { k: 0.05 }), box([0, 0.355, 0.6], [0.1, 0.036, 0.19], 0.034, PUTIH, { k: 0.05 }), ell([0, 0.385, 0.76], [0.06, 0.032, 0.045], PUTIH, { k: 0.03 }), BOTH.map((s) => ball([s * 0.08, 0.45, 0.37], 0.052, PUTIH, 0.03))),
    lay("head", "leather", 0.0105, box([0, 0.255, 0.55], [0.088, 0.026, 0.2], 0.025, "#f0ecd2", { k: 0.03, rot: [0.13, 0, 0] })),
    fine(lay("head", "gloss", 0.0065, BOTH.flatMap((s) => Array.from({ length: 6 }, (_, i) => cap([s * (0.094 - i * 0.004), 0.325, 0.47 + i * 0.056], [s * (0.096 - i * 0.004), 0.285, 0.472 + i * 0.056], 0.014, 0.002, "#fffbe8"))), BOTH.map((s) => ball([s * 0.026, 0.418, 0.775], 0.011, "#4a5a50")))),
    pelana(0.405, -0.05, 0.165, "#5a2fa0"),
    fine(lay("head", "metal", 0.007, tor([0, 0.47, 0.3], 0.085, 0.014, "#ffc93c", { rot: [-0.3, 0, 0] }), [-1, 0, 1].map((i) => cap([i * 0.055, 0.475, 0.37 - Math.abs(i) * 0.03], [i * 0.07, 0.545 - Math.abs(i) * 0.02, 0.375 - Math.abs(i) * 0.03], 0.017, 0.003, "#ffc93c")))),
    ...BOTH.flatMap((s) => [paw(s, true, 0.2, 0.2, 0.24, 0.05, PUTIH, "#4a5a50"), paw(s, false, 0.2, -0.24, 0.24, 0.056, PUTIH, "#4a5a50")]),
  ],
  eyes: eyes({ y: 0.462, z: 0.398, gap: 0.086, r: 0.032, iris: "#7a3a08", iris2: "#ffb020", white: "#fff6b0", lid: "#9db8a4", open: 0.6, tilt: -0.2, pupil: 0.24 }),
  neck: 0.3, shoulder: [0.2, 0.25, 0.2], hip: [0.2, 0.25, -0.24], height: 0.62,
});

function nagaFigure(c: { skin: string; belly: string; crest: string; gold: string; saddle: string; iris: string; glow: string }): Figure {
  const spine: Vec[] = [[0.16, 0.08, -0.72], [-0.1, 0.12, -0.56], [-0.13, 0.26, -0.34], [0.02, 0.36, -0.12], [0.02, 0.38, 0.1], [0, 0.55, 0.26], [0, 0.78, 0.24]];
  const crest: Prim[] = spine.slice(1).flatMap(([x, y, z], i) => [cap([x, y + 0.09, z - 0.02], [x, y + 0.2 - (i < 1 ? 0.05 : 0), z - 0.1], 0.036, 0.004, c.crest, 0.01)]);
  return figure({
    layers: [
      lay("body", "leather", 0.0125, line(spine, 0.035, 0.125, c.skin, 0.03), ell([0, 0.36, -0.02], [0.16, 0.13, 0.22], c.skin, { k: 0.08 }), paint(line([[0, 0.24, 0.12], [0, 0.45, 0.39], [0, 0.72, 0.37]], 0.075, 0.07, c.belly), 0.02)),
      fine(lay("body", "cloth", 0.0095, crest, BOTH.map((s) => cap([0.16, 0.08, -0.72], [0.22 + s * 0.05, 0.16, -0.82 + s * 0.03], 0.034, 0.005, c.crest)))),
      fine(lay("body", "metal", 0.0075, tor([0, 0.62, 0.262], 0.128, 0.018, c.gold, { rot: [0.35, 0, 0] }), ball([0, 0.585, 0.395], 0.032, c.gold))),
      lay("head", "leather", 0.0105, ell([0, 0.86, 0.3], [0.145, 0.125, 0.15], c.skin, { k: 0.05 }), ell([0, 0.825, 0.45], [0.09, 0.062, 0.1], c.skin, { k: 0.05 }), BOTH.map((s) => ball([s * 0.045, 0.868, 0.535], 0.026, c.skin, 0.02)), cut(ell([0, 0.79, 0.5], [0.075, 0.022, 0.09], "#4a0d20"), 0.012), ell([0, 0.758, 0.42], [0.075, 0.032, 0.1], c.belly, { k: 0.03 })),
      fine(lay("head", "gloss", 0.0065, BOTH.flatMap((s) => [cap([s * 0.045, 0.806, 0.52], [s * 0.047, 0.755, 0.532], 0.013, 0.002, "#fffbe8"), line([[s * 0.09, 0.95, 0.24], [s * 0.15, 1.04, 0.18], [s * 0.14, 1.13, 0.1]], 0.03, 0.006, "#f1e3bd")]))),
      // kumis panjang dan surai
      fine(lay("head", "hair", 0.0085, BOTH.flatMap((s) => [line([[s * 0.07, 0.83, 0.52], [s * 0.18, 0.86, 0.55], [s * 0.25, 0.78, 0.5]], 0.013, 0.005, c.crest), cap([s * 0.12, 0.84, 0.24], [s * 0.25, 0.8, 0.13], 0.05, 0.006, c.crest, 0.01), cap([s * 0.12, 0.9, 0.22], [s * 0.24, 0.93, 0.1], 0.045, 0.006, c.crest, 0.01)]))),
      // mahkota naga wayang
      fine(lay("head", "metal", 0.0075, tor([0, 0.965, 0.3], 0.1, 0.017, c.gold), [-1, 0, 1].map((i) => cap([i * 0.07, 0.97, 0.385 - Math.abs(i) * 0.035], [i * 0.085, 1.09 - Math.abs(i) * 0.035, 0.38 - Math.abs(i) * 0.03], 0.026, 0.004, c.gold)))),
      fine(lay("head", "glow", 0.0065, ball([0, 0.99, 0.402], 0.022, c.glow))),
      pelana(0.475, -0.05, 0.14, c.saddle),
      ...BOTH.flatMap((s) => [paw(s, true, 0.13, 0.14, 0.32, 0.042, c.skin, c.gold), paw(s, false, 0.13, -0.24, 0.26, 0.042, c.skin, c.gold)]),
    ],
    eyes: eyes({ y: 0.892, z: 0.398, gap: 0.078, r: 0.036, iris: "#3a0a08", iris2: c.iris, white: "#fff6c0", lid: c.skin, open: 0.6, tilt: -0.24, pupil: 0.26 }),
    neck: 0.7, shoulder: [0.13, 0.33, 0.14], hip: [0.13, 0.3, -0.24], height: 1.08,
  });
}

const naga = nagaFigure({ skin: "#2fa06a", belly: "#ffe39a", crest: "#e0402c", gold: "#ffc93c", saddle: "#c8372d", iris: "#ffb020", glow: "#ff5a3c" });
const siluman = nagaFigure({ skin: "#4a3f9a", belly: "#b8d8ff", crest: "#36d0d8", gold: "#d9d2f4", saddle: "#2a1a50", iris: "#5dffe0", glow: "#5dffe0" });

export const EXTRA_CAST = { tombak, leak, pisang, mercon, akar, kubur, maung, buaya, naga, siluman } satisfies Partial<Record<ReachKind | TrapKind | MountKind, Figure>>;
