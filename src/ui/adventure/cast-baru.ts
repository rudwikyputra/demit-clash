/**
 * Karakter, jebakan, dan tunggangan tambahan mode adventure. Rancangan sendiri, dari cerita dan barang kampung.
 */
import type { MountKind, ReachKind, ShooterKind, TrapKind } from "../../engine/adventure/guards.ts";
import { arm_, arms, BOTH, brows, eyes, figure, fine, grip, hair, head, lay, leg_, legs, mustache, PI, robe, type Side, torso } from "../three/clay/kit.ts";
import * as p from "../three/clay/props.ts";
import { ball, box, cap, cut, cyl, ell, line, paint, type Prim, tor } from "../three/clay/shapes.ts";
import type { Figure, Layer } from "../three/clay/spec.ts";
import { flat, paw, pelana } from "./cast-extra.ts";

/* ------------------------------------------------------------------ penjaga dan penusuk */

/** Pemukul bedug: kayu pendek berkepala kain. */
function pemukul(s: Side): Layer[] {
  const [gx, gy, gz] = grip(s);
  return [fine(lay(arm_(s), "matte", 0.007, cap([gx, gy - 0.04, gz], [gx + s * 0.03, gy + 0.19, gz + 0.12], 0.018, 0.018, "#8a5529"), ball([gx + s * 0.035, gy + 0.22, gz + 0.14], 0.042, "#f4ecd6", 0.01)))];
}
/** Bedug mini digendong di depan perut. */
const bedugKecil = (): Layer[] => [
  lay("body", "gloss", 0.0095, cyl([0, 0.54, 0.165], 0.115, 0.075, 0.035, "#9a3f22", { rot: [PI / 2, 0, 0] })),
  fine(lay("body", "leather", 0.008, cyl([0, 0.54, 0.248], 0.098, 0.01, 0.008, "#ecd9b0", { rot: [PI / 2, 0, 0] }))),
  fine(lay("body", "metal", 0.0065, tor([0, 0.54, 0.238], 0.108, 0.013, "#ffc93c", { rot: [PI / 2, 0, 0] }), Array.from({ length: 10 }, (_, i) => ball([Math.cos((i / 10) * PI * 2) * 0.108, 0.54 + Math.sin((i / 10) * PI * 2) * 0.108, 0.245], 0.014, "#ffc93c", 0.003)))),
  fine(lay("body", "cloth", 0.0075, BOTH.map((s) => line([[s * 0.09, 0.6, 0.15], [s * 0.1, 0.71, 0.04], [s * 0.05, 0.72, -0.08]], 0.018, 0.018, "#2f7a4a")))),
];
const bedug: Figure = figure({
  layers: [
    head({ skin: "#c58a5c", mouth: "nyengir", jaw: 1.16 }),
    brows("#22161a", 0.4, 0.013),
    mustache("#22161a", 0.013),
    hair("cepak", "#22161a"),
    p.peci("#2a2030"),
    torso({ shirt: "#2f7a4a", pants: "#3a2a22", belt: null, collar: "#f4f0e2", wide: 1.08 }),
    bedugKecil(),
    arms({ skin: "#c58a5c", sleeve: "#2f7a4a", thick: 1.12 }),
    legs({ skin: "#c58a5c", pants: "#3a2a22", shoe: "sandal" }),
    pemukul(1),
    pemukul(-1),
  ],
  gear: bedugKecil(),
  eyes: eyes({ open: 0.75 }),
  scale: 1.04,
});

/** Topi suster: putih dengan garis merah. */
const topiSuster = (): Layer[] => [
  lay("head", "cloth", 0.0085, box([0, 1.155, 0.02], [0.095, 0.045, 0.065], 0.028, "#ffffff", { rot: [-0.2, 0, 0] })),
  fine(lay("head", "gloss", 0.006, box([0, 1.158, 0.09], [0.012, 0.03, 0.006], 0.004, "#d8333f"), box([0, 1.158, 0.09], [0.03, 0.012, 0.006], 0.004, "#d8333f"))),
];
const suster: Figure = figure({
  layers: [
    head({ skin: "#d8e6dc", mouth: "datar", blush: null }),
    brows("#3a4a52", -0.5, 0.011),
    hair("panjang", "#1b1520", "#342a3c"),
    topiSuster(),
    robe("#eef4f6", 0.06, { sash: "#d8333f", torn: 0.06, flare: 0.25 }),
    arms({ skin: "#d8e6dc", sleeve: "#eef4f6", long: "panjang", claws: "#7fdcff" }),
    // kantong dan palang kecil di dada
    fine(lay("body", "gloss", 0.006, box([0.055, 0.63, 0.094], [0.009, 0.026, 0.006], 0.003, "#d8333f"), box([0.055, 0.63, 0.094], [0.026, 0.009, 0.006], 0.003, "#d8333f"))),
  ],
  gear: topiSuster(),
  eyes: eyes({ iris: "#0f3a6a", iris2: "#4fc0ff", white: "#f4fbff", open: 0.55, tilt: -0.08 }),
  gait: "melayang",
});

/* ------------------------------------------------------------------ pemburu gabungan */

/** Layangan belah ketupat di ujung tongkat, lengkap sama ekornya. */
function layang(s: Side): Layer[] {
  const [gx, gy, gz] = grip(s);
  const [x, y, z] = [gx + s * 0.06, gy + 0.55, gz - 0.02];
  return [
    fine(lay(arm_(s), "matte", 0.0062, line([[gx, gy, gz], [gx + s * 0.02, gy + 0.22, gz + 0.02], [x, y - 0.14, z]], 0.007, 0.006, "#e8dcc0"))),
    fine(lay(arm_(s), "cloth", 0.008, box([x, y, z], [0.09, 0.09, 0.008], 0.008, "#e8463c", { rot: [0, 0, PI / 4] }), paint(box([x - 0.055, y, z], [0.055, 0.14, 0.05], 0.004, "#ffd34d"), 0.004), cap([x, y + 0.125, z + 0.01], [x, y - 0.125, z + 0.01], 0.008, 0.008, "#6a3d1e"), cap([x - 0.12, y, z + 0.01], [x + 0.12, y, z + 0.01], 0.008, 0.008, "#6a3d1e"))),
    fine(lay(arm_(s), "cloth", 0.0062, line([[x, y - 0.12, z], [x + s * 0.06, y - 0.2, z], [x + s * 0.02, y - 0.28, z]], 0.012, 0.008, "#3fc0b0"))),
  ];
}
const layangan: Figure = figure({
  layers: [
    head({ skin: "#d0976a", mouth: "nyengir", freckles: true }),
    brows("#2a1a1e", -0.3),
    hair("jambul", "#3a2418"),
    p.ikat("#2f86c8", { tail: true }),
    torso({ shirt: "#f2b21e", pants: "#3a4a78", belt: null }),
    fine(lay("body", "cloth", 0.008, tor([0, 0.6, 0], 0.096, 0.012, "#e8463c"))),
    arms({ skin: "#d0976a", sleeve: "#f2b21e" }),
    legs({ skin: "#d0976a", pants: "#3a4a78", short: true, shoe: "nyeker" }),
    layang(1),
    // gulungan benang di tangan kiri
    fine(lay("armL", "gloss", 0.0065, cyl([-0.225, 0.41, 0.095], 0.036, 0.04, 0.012, "#c08a48", { rot: [PI / 2, 0, 0] }), tor([-0.225, 0.41, 0.095], 0.032, 0.012, "#f4f0e2", { rot: [PI / 2, 0, 0] }))),
  ],
  gear: layang(-1),
  eyes: eyes({ open: 0.9 }),
  scale: 0.94,
});

/** Gayung batok kelapa isi air. */
function gayung_(s: Side): Layer[] {
  const [gx, gy, gz] = grip(s);
  const [x, y, z] = [gx + s * 0.02, gy + 0.03, gz + 0.19];
  return [
    fine(lay(arm_(s), "matte", 0.0068, cap([gx, gy, gz], [x, y, z - 0.05], 0.015, 0.015, "#8a5529"))),
    fine(lay(arm_(s), "leather", 0.008, ell([x, y, z + 0.015], [0.075, 0.06, 0.075], "#6a4226", { k: 0.01 }), cut(ell([x, y + 0.045, z + 0.015], [0.058, 0.04, 0.058], "#3a2416"), 0.008))),
    fine(lay(arm_(s), "gloss", 0.0068, ell([x, y + 0.022, z + 0.015], [0.056, 0.012, 0.056], "#7fd8ff"), ball([x + s * 0.06, y - 0.03, z + 0.05], 0.014, "#bfeaff", 0.004), ball([x + s * 0.07, y - 0.08, z + 0.05], 0.01, "#bfeaff", 0.004))),
  ];
}
const tikar = (): Layer => lay("body", "matte", 0.0095, cyl([0, 0.62, -0.17], 0.05, 0.17, 0.02, "#c8a05a", { rot: [0, 0, PI / 2 - 0.45] }), [-0.09, 0.09].map((x) => tor([x, 0.62 + x * 0.45, -0.17], 0.053, 0.01, "#7a4522", { rot: [0, 0, PI / 2 - 0.45] })));
const gayung: Figure = figure({
  layers: [
    head({ skin: "#b98a6a", mouth: "taring", blush: null, jaw: 0.94, nose: 1.25 }),
    brows("#d8d4cc", 0.9, 0.011),
    hair("sanggul", "#cfc9c0", "#f0ece4"),
    robe("#5a3a52", 0.12, { sash: "#c89a3a", torn: 0.035, flare: 0.17 }),
    fine(lay("body", "cloth", 0.008, [0.2, 0.3, 0.4].map((y, i) => tor([0, y, 0], 0.165 - i * 0.022, 0.009, "#c89a3a")))),
    tikar(),
    arms({ skin: "#b98a6a", sleeve: "#5a3a52", long: "panjang", thick: 0.86 }),
    legs({ skin: "#b98a6a", pants: null, shoe: "nyeker", stub: true }),
    gayung_(1),
  ],
  gear: [...gayung_(-1), tikar()],
  eyes: eyes({ iris: "#3a0a08", iris2: "#ffb020", white: "#fff6d0", open: 0.6, pupil: 0.28 }),
  scale: 0.96,
});

/* ------------------------------------------------------------------ jebakan */

const jaring: Figure = flat([
  // anyaman tali: dua arah, tengahnya agak ngegembung
  lay("body", "matte", 0.0085, [-0.3, -0.15, 0, 0.15, 0.3].flatMap((k) => [
    line([[k, 0.02, -0.34], [k * 0.9, 0.09 - Math.abs(k) * 0.1, 0], [k, 0.02, 0.34]], 0.016, 0.016, "#e0c48a"),
    line([[-0.34, 0.025, k], [0, 0.095 - Math.abs(k) * 0.1, k * 0.9], [0.34, 0.025, k]], 0.016, 0.016, "#c9a86a"),
  ])),
  fine(lay("body", "gloss", 0.0085, BOTH.flatMap((s) => BOTH.map((k) => ball([s * 0.34, 0.05, k * 0.34], 0.052, "#e8463c", 0.01))), [-0.17, 0.17].flatMap((t) => [ball([t, 0.035, 0.36], 0.03, "#8f93a8", 0.006), ball([t, 0.035, -0.36], 0.03, "#8f93a8", 0.006)]))),
  fine(lay("body", "gloss", 0.008, ell([0.04, 0.13, 0.03], [0.09, 0.04, 0.05], "#7fd8ff", { k: 0.01 }), cap([0.11, 0.13, 0.03], [0.18, 0.17, 0.03], 0.03, 0.004, "#7fd8ff", 0.01))),
]);

const lebah = (x: number, y: number, z: number): Prim[] => [ell([x, y, z], [0.034, 0.028, 0.04], "#ffd34d", { k: 0.004 }), paint(box([x, y, z], [0.05, 0.05, 0.009], 0.003, "#22161a"), 0.003)];
const sayapLebah = (x: number, y: number, z: number): Prim[] => BOTH.map((s) => ell([x + s * 0.024, y + 0.032, z - 0.005], [0.022, 0.006, 0.018], "#e8f8ff", { k: 0.003 }));
const TAWON = [[0.27, 0.33, 0.1], [-0.25, 0.27, 0.16], [0.08, 0.5, -0.12]] as const;
const tawon: Figure = flat([
  lay("body", "matte", 0.0112, [[0.06, 0.13], [0.14, 0.17], [0.22, 0.155], [0.29, 0.115], [0.345, 0.07]].map(([y = 0, r = 0], i) => ell([0, y, 0], [r, 0.052, r], i % 2 ? "#d9a02a" : "#e8b84a", { k: 0.018 }))),
  fine(lay("body", "matte", 0.0085, cut(ell([0, 0.13, 0.17], [0.045, 0.05, 0.05], "#3a2008"), 0.008), ell([0, 0.12, 0.13], [0.04, 0.045, 0.03], "#3a2008"), cap([0, 0.39, 0], [0.04, 0.47, 0], 0.02, 0.012, "#6a3d1e"))),
  fine(lay("body", "gloss", 0.0068, TAWON.flatMap(([x, y, z]) => lebah(x, y, z)))),
  fine(lay("body", "glow", 0.0062, TAWON.flatMap(([x, y, z]) => sayapLebah(x, y, z)))),
]);

const sumur: Figure = flat([
  lay("body", "matte", 0.012, cyl([0, 0.13, 0], 0.29, 0.13, 0.02, "#8f8a94"), cut(cyl([0, 0.2, 0], 0.21, 0.19, 0.01, "#120a14"), 0.012), [0.06, 0.15, 0.24].flatMap((y, row) => Array.from({ length: 9 }, (_, i) => paint(box([Math.cos(i * 0.7 + row * 0.35) * 0.29, y, Math.sin(i * 0.7 + row * 0.35) * 0.29], [0.008, 0.035, 0.008], 0.002, "#55505c"), 0.004)))),
  lay("body", "matte", 0.0095, tor([0, 0.265, 0], 0.255, 0.035, "#a8a2b0"), BOTH.map((s) => cap([s * 0.26, 0.25, 0], [s * 0.24, 0.62, 0], 0.028, 0.025, "#6a4a34")), cap([-0.26, 0.6, 0], [0.26, 0.6, 0], 0.024, 0.024, "#6a4a34")),
  fine(lay("body", "matte", 0.0075, line([[0.03, 0.6, 0], [0.035, 0.46, 0]], 0.008, 0.008, "#d9c08a"), cyl([0.035, 0.42, 0], 0.05, 0.045, 0.012, "#8a5529"), tor([0.035, 0.465, 0], 0.048, 0.008, "#5a3018"))),
  fine(lay("body", "glow", 0.009, ell([0, 0.05, 0], [0.19, 0.012, 0.19], "#2fd0c0"))),
]);

const PAKU = [[-0.12, 0.06, -0.35], [0.14, 0.02, 0.3], [0.02, -0.14, 0.12], [-0.17, -0.09, -0.2], [0.19, -0.11, 0.42], [0.05, 0.16, -0.1]] as const;
const paku: Figure = flat([
  lay("body", "cloth", 0.0105, box([0, 0.018, 0], [0.27, 0.016, 0.24], 0.012, "#241c2c", { rot: [0, 0.3, 0] })),
  fine(lay("body", "metal", 0.0068, PAKU.flatMap(([x, z, lean]) => [cap([x, 0.03, z], [x + lean * 0.14, 0.24, z], 0.004, 0.018, "#b8bcd0", 0.004), cyl([x + lean * 0.15, 0.255, z], 0.034, 0.008, 0.004, "#8f93a8", { rot: [0, 0, -lean * 0.6] })]))),
  // boneka santet di tengah
  fine(lay("body", "cloth", 0.008, ball([0, 0.2, 0.02], 0.062, "#d9b469", 0.02), cap([0, 0.14, 0.02], [0, 0.07, 0.02], 0.038, 0.05, "#d9b469", 0.02), BOTH.map((s) => cap([0, 0.13, 0.02], [s * 0.09, 0.09, 0.03], 0.018, 0.015, "#d9b469", 0.012)))),
  fine(lay("body", "glow", 0.0058, BOTH.map((s) => ball([s * 0.022, 0.21, 0.078], 0.012, "#ff4f6a")))),
]);

/* ------------------------------------------------------------------ tunggangan */

const KEBO = "#e8ded8";
const KEBO_GELAP = "#c9aaa4";
const kebo: Figure = figure({
  layers: [
    lay("body", "hair", 0.0125, ell([0, 0.45, -0.04], [0.21, 0.19, 0.34], KEBO, { k: 0.06 }), ell([0, 0.53, 0.2], [0.19, 0.19, 0.15], KEBO, { k: 0.09 }), ell([0, 0.45, -0.28], [0.19, 0.17, 0.13], KEBO, { k: 0.06 }), paint(ell([0, 0.34, 0], [0.16, 0.09, 0.34], KEBO_GELAP), 0.04)),
    fine(lay("body", "hair", 0.0095, line([[0, 0.53, -0.38], [0.03, 0.4, -0.48], [0.05, 0.26, -0.5]], 0.028, 0.016, KEBO), ball([0.05, 0.22, -0.5], 0.048, "#8a6a5a", 0.01))),
    lay("head", "hair", 0.0105, ell([0, 0.66, 0.4], [0.15, 0.15, 0.14], KEBO, { k: 0.04 }), ell([0, 0.58, 0.5], [0.115, 0.085, 0.085], KEBO_GELAP, { k: 0.05 }), BOTH.map((s) => cap([s * 0.13, 0.7, 0.36], [s * 0.25, 0.66, 0.33], 0.04, 0.012, KEBO, 0.02)), BOTH.map((s) => cut(ell([s * 0.05, 0.59, 0.59], [0.022, 0.018, 0.03], "#5a2a2a"), 0.008))),
    // tanduk panjang melengkung ke belakang
    fine(lay("head", "gloss", 0.008, BOTH.map((s) => line([[s * 0.08, 0.77, 0.39], [s * 0.23, 0.83, 0.36], [s * 0.34, 0.9, 0.24], [s * 0.34, 0.98, 0.12]], 0.052, 0.008, "#6a5a4a")))),
    fine(lay("head", "metal", 0.007, tor([0, 0.555, 0.575], 0.045, 0.011, "#ffc93c", { rot: [0.35, 0, 0] }), ball([0, 0.78, 0.51], 0.028, "#ffc93c"))),
    fine(lay("body", "cloth", 0.008, tor([0, 0.57, 0.26], 0.165, 0.018, "#c8372d", { rot: [0.9, 0, 0] }))),
    pelana(0.63, -0.07, 0.17, "#2f7a4a"),
    ...BOTH.flatMap((s) => [paw(s, true, 0.13, 0.22, 0.4, 0.07, KEBO, "#5a4a42"), paw(s, false, 0.135, -0.27, 0.4, 0.072, KEBO, "#5a4a42")]),
  ],
  eyes: eyes({ y: 0.69, z: 0.505, gap: 0.075, r: 0.033, iris: "#1a0a08", iris2: "#6a3a1a", lid: KEBO, open: 0.55, pupil: 0.55 }),
  neck: 0.52, shoulder: [0.13, 0.42, 0.22], hip: [0.135, 0.4, -0.27], height: 0.98,
});

const CELENG = "#3a2f36";
const celeng: Figure = figure({
  layers: [
    lay("body", "hair", 0.0125, ell([0, 0.42, -0.02], [0.18, 0.17, 0.32], CELENG, { k: 0.06 }), ell([0, 0.49, 0.18], [0.17, 0.185, 0.15], CELENG, { k: 0.08 }), ell([0, 0.4, -0.25], [0.15, 0.14, 0.12], CELENG, { k: 0.06 }), paint(ell([0, 0.31, 0], [0.13, 0.08, 0.3], "#5a4650"), 0.04)),
    // bulu kasar berdiri di punggung
    fine(lay("body", "hair", 0.0085, Array.from({ length: 9 }, (_, i) => cap([0, 0.58 + Math.sin((i / 8) * PI) * 0.07, -0.27 + i * 0.065], [0, 0.68 + Math.sin((i / 8) * PI) * 0.09, -0.32 + i * 0.065], 0.036, 0.003, "#c8372d", 0.01)))),
    fine(lay("body", "hair", 0.0075, line([[0, 0.45, -0.34], [0.03, 0.52, -0.43], [0.06, 0.45, -0.45]], 0.022, 0.012, CELENG))),
    lay("head", "hair", 0.0105, ell([0, 0.58, 0.38], [0.155, 0.14, 0.14], CELENG, { k: 0.04 }), cap([0, 0.54, 0.45], [0, 0.48, 0.63], 0.095, 0.068, CELENG, 0.05), BOTH.map((s) => cap([s * 0.1, 0.67, 0.34], [s * 0.19, 0.79, 0.3], 0.052, 0.006, CELENG, 0.02))),
    lay("head", "skin", 0.0085, cyl([0, 0.475, 0.655], 0.066, 0.022, 0.014, "#c87a80", { rot: [PI / 2 + 0.25, 0, 0] }), BOTH.map((s) => cut(ell([s * 0.026, 0.48, 0.685], [0.016, 0.02, 0.022], "#5a1720"), 0.006))),
    fine(lay("head", "gloss", 0.0072, BOTH.map((s) => line([[s * 0.075, 0.46, 0.55], [s * 0.14, 0.45, 0.62], [s * 0.155, 0.56, 0.62]], 0.028, 0.004, "#fff6d8")))),
    pelana(0.585, -0.08, 0.15, "#8a2a70"),
    ...BOTH.flatMap((s) => [paw(s, true, 0.115, 0.2, 0.36, 0.058, CELENG, "#f1e3bd"), paw(s, false, 0.12, -0.23, 0.34, 0.06, CELENG, "#f1e3bd")]),
  ],
  eyes: eyes({ y: 0.625, z: 0.49, gap: 0.07, r: 0.03, iris: "#5a0a08", iris2: "#ff3f2a", white: "#ffe98a", lid: CELENG, open: 0.55, tilt: -0.3, pupil: 0.3 }),
  neck: 0.46, shoulder: [0.115, 0.38, 0.2], hip: [0.12, 0.36, -0.23], height: 0.86,
});

/** Burung raksasa: sayapnya di tulang tangan (jadi ngepak waktu jalan), cakarnya di tulang kaki. */
function burung(c: { bulu: string; ujung: string; dada: string; paruh: string; iris: string; white: string; saddle: string; hiasan: Layer[] }): Figure {
  const sayap = (s: Side): Layer[] => [
    lay(arm_(s), "hair", 0.0115, line([[s * 0.13, 0.55, 0.04], [s * 0.34, 0.68, -0.02], [s * 0.54, 0.66, -0.1]], 0.085, 0.03, c.bulu, 0.04), Array.from({ length: 5 }, (_, i) => cap([s * (0.18 + i * 0.085), 0.6 + i * 0.018, -0.03 - i * 0.015], [s * (0.21 + i * 0.1), 0.38 + i * 0.05, -0.12 - i * 0.02], 0.052, 0.008, i % 2 ? c.bulu : c.ujung, 0.012))),
  ];
  const kaki = (s: Side): Layer[] => [
    lay(leg_(s), "leather", 0.009, cap([s * 0.09, 0.28, -0.02], [s * 0.1, 0.07, 0.02], 0.045, 0.028, c.paruh, 0.02)),
    fine(lay(leg_(s), "gloss", 0.0065, [-1, 0, 1].map((i) => cap([s * 0.1, 0.055, 0.02], [s * 0.1 + i * 0.055, 0.015, 0.12], 0.022, 0.006, c.paruh, 0.008)), cap([s * 0.1, 0.055, 0.02], [s * 0.1, 0.015, -0.07], 0.018, 0.005, c.paruh, 0.008))),
  ];
  return figure({
    layers: [
      lay("body", "hair", 0.0125, ell([0, 0.45, -0.02], [0.18, 0.2, 0.23], c.bulu, { k: 0.06 }), ell([0, 0.62, 0.11], [0.13, 0.15, 0.12], c.bulu, { k: 0.08 }), paint(ell([0, 0.46, 0.17], [0.12, 0.19, 0.12], c.dada), 0.03)),
      fine(lay("body", "hair", 0.0095, [-2, -1, 0, 1, 2].map((i) => cap([i * 0.035, 0.4, -0.2], [i * 0.11, 0.3 + Math.abs(i) * 0.015, -0.52], 0.052, 0.01, i % 2 ? c.ujung : c.bulu, 0.01)))),
      lay("head", "hair", 0.0105, ell([0, 0.82, 0.2], [0.135, 0.13, 0.135], c.bulu, { k: 0.04 }), [-1, 0, 1].map((i) => cap([i * 0.05, 0.91, 0.16], [i * 0.11, 1.03 - Math.abs(i) * 0.05, 0.04], 0.038, 0.004, c.ujung, 0.012))),
      lay("head", "gloss", 0.0085, cap([0, 0.805, 0.31], [0, 0.775, 0.43], 0.062, 0.03, c.paruh, 0.02), cap([0, 0.775, 0.43], [0, 0.705, 0.455], 0.03, 0.004, c.paruh, 0.012), cap([0, 0.75, 0.31], [0, 0.735, 0.4], 0.038, 0.008, c.paruh, 0.012)),
      ...c.hiasan,
      pelana(0.645, -0.08, 0.14, c.saddle),
      ...BOTH.flatMap((s) => [sayap(s), kaki(s)]),
    ],
    eyes: eyes({ y: 0.845, z: 0.315, gap: 0.07, r: 0.036, iris: "#2a0a08", iris2: c.iris, white: c.white, lid: c.bulu, open: 0.62, tilt: -0.22, pupil: 0.3 }),
    neck: 0.68, shoulder: [0.13, 0.55, 0.04], hip: [0.09, 0.3, -0.02], height: 1.04,
  });
}

const garuda = burung({
  bulu: "#e0942a", ujung: "#c8372d", dada: "#ffe39a", paruh: "#ffd23a", iris: "#2f86c8", white: "#fffbe0", saddle: "#1f5fa8",
  hiasan: [fine(lay("head", "metal", 0.0072, tor([0, 0.935, 0.21], 0.092, 0.017, "#ffc93c"), [-1, 0, 1].map((i) => cap([i * 0.062, 0.945, 0.285 - Math.abs(i) * 0.03], [i * 0.075, 1.075 - Math.abs(i) * 0.04, 0.27 - Math.abs(i) * 0.03], 0.027, 0.004, "#ffc93c")))), fine(lay("body", "metal", 0.0075, tor([0, 0.66, 0.13], 0.115, 0.017, "#ffc93c", { rot: [0.45, 0, 0] }), ball([0, 0.6, 0.24], 0.032, "#ffc93c")))],
});
const gagak = burung({
  bulu: "#241c34", ujung: "#4a2f6a", dada: "#3a2c50", paruh: "#6a6478", iris: "#ff3f5a", white: "#ffd9e0", saddle: "#8a1f3a",
  hiasan: [fine(lay("body", "gloss", 0.007, Array.from({ length: 7 }, (_, i) => ball([Math.cos(0.45 + i * 0.375) * 0.12, 0.66 - Math.sin(0.45 + i * 0.375) * 0.065, 0.19], 0.02, i % 2 ? "#e8e2d8" : "#c8372d", 0.003)))), fine(lay("head", "glow", 0.0065, ball([0, 0.93, 0.315], 0.022, "#c07bff")))],
});

export const NEW_REACH: Record<Extract<ReachKind, "bedug" | "suster">, Figure> = { bedug, suster };
export const NEW_SHOOTERS: Record<Extract<ShooterKind, "layangan" | "gayung">, Figure> = { layangan, gayung };
export const NEW_TRAPS: Record<Extract<TrapKind, "jaring" | "tawon" | "sumur" | "paku">, Figure> = { jaring, tawon, sumur, paku };
export const NEW_MOUNTS: Record<Extract<MountKind, "kebo" | "garuda" | "celeng" | "gagak">, Figure> = { kebo, garuda, celeng, gagak };
