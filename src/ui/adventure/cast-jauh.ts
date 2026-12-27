/** Penembak jarak jauh dan penguat peluru, khusus mode petualangan. Rancangan sendiri. */
import type { BoostKind, ShooterKind } from "../../engine/adventure/guards.ts";
import { arm_, arms, BOTH, brows, eyes, figure, fine, grip, hair, head, lay, legs, mustache, PI, robe, type Side, torso } from "../three/clay/kit.ts";
import * as p from "../three/clay/props.ts";
import { ball, box, cap, cut, cyl, ell, line, paint, type Prim, tor, type Vec } from "../three/clay/shapes.ts";
import type { Figure, Layer } from "../three/clay/spec.ts";

/* ------------------------------------------------------------------ penembak penjaga */

/** Sumpit: pipa kayu panjang ke depan, ujungnya dililit rotan. */
function pipa(s: Side): Layer[] {
  const [gx, gy, gz] = grip(s);
  const at = (t: number): Vec => [gx - s * 0.03 * t, gy + 0.3 * t, gz + 0.7 * t];
  return [
    fine(lay(arm_(s), "gloss", 0.0075, cap(at(-0.3), at(0.95), 0.024, 0.021, "#6a3d1e", 0.006), cut(cap(at(0.9), at(1.05), 0.012, 0.012, "#1c0d06"), 0.004), [0.16, 0.42, 0.68, 0.9].map((t) => tor(at(t), 0.027, 0.009, "#ffd36a", { rot: [PI / 2 - 0.4, 0, 0] })))),
    fine(lay(arm_(s), "cloth", 0.007, line([at(0.88), [gx + s * 0.04, gy + 0.14, gz + 0.62], [gx + s * 0.06, gy + 0.06, gz + 0.6]], 0.018, 0.006, "#e8463c"))),
  ];
}
const bulu = (): Layer => fine(lay("head", "hair", 0.0075, [-1, 0, 1].flatMap((i) => [cap([i * 0.045, 1.08, -0.12], [i * 0.12, 1.36 - Math.abs(i) * 0.05, -0.2], 0.034, 0.022, "#fff6e0", 0.01), cap([i * 0.105, 1.3 - Math.abs(i) * 0.045, -0.185], [i * 0.13, 1.4 - Math.abs(i) * 0.05, -0.21], 0.029, 0.006, "#2a1c22", 0.008)])));
const manik = (y: number, r: number, n: number): Prim[] => Array.from({ length: n }, (_, i) => ball([Math.cos((i / n) * PI * 2) * r, y, Math.sin((i / n) * PI * 2) * r * 0.9], 0.016, ["#ffd34d", "#e8463c", "#3fc0b0"][i % 3] ?? "#ffd34d", 0.003));

const sumpit: Figure = figure({
  layers: [
    head({ skin: "#c98a58", mouth: "melongo" }),
    brows("#22161a", 0.7),
    hair("panjang", "#22161a"),
    p.ikat("#c8372d", { tail: false }),
    fine(lay("head", "gloss", 0.006, manik(1.055, 0.198, 18))),
    bulu(),
    torso({ shirt: "#8a4a24", pants: "#6a2a24", belt: null }),
    fine(lay("body", "gloss", 0.006, manik(0.68, 0.108, 13), manik(0.545, 0.106, 14))),
    fine(lay("body", "cloth", 0.0085, box([0, 0.4, 0.115], [0.055, 0.115, 0.012], 0.01, "#ffd34d"), paint(box([0, 0.4, 0.12], [0.034, 0.09, 0.02], 0.01, "#c8372d"), 0.006))),
    arms({ skin: "#c98a58", sleeve: null }),
    fine(lay("armL", "gloss", 0.006, tor([-0.19, 0.55, 0.02], 0.05, 0.012, "#ffd34d"))),
    legs({ skin: "#c98a58", pants: "#6a2a24", short: true, shoe: "nyeker" }),
    pipa(1),
  ],
  gear: [...pipa(-1), bulu()],
  eyes: eyes({ open: 0.75 }),
});

/** Wayang pipih dari kulit: siluet emas pake gapit kayu. */
function wayang(s: Side): Layer[] {
  const [gx, gy, gz] = grip(s);
  const z = gz + 0.06;
  const x = gx + s * 0.02;
  return [
    fine(lay(arm_(s), "metal", 0.0075, ell([x, gy + 0.24, z], [0.062, 0.1, 0.014], "#ffc93c", { k: 0.01 }), ell([x, gy + 0.375, z], [0.048, 0.044, 0.014], "#ffc93c", { k: 0.012 }), cap([x + s * 0.035, gy + 0.37, z], [x + s * 0.095, gy + 0.355, z], 0.016, 0.005, "#ffc93c", 0.01), cap([x, gy + 0.405, z], [x - s * 0.055, gy + 0.49, z], 0.034, 0.006, "#ffc93c", 0.012), line([[x + s * 0.04, gy + 0.28, z], [x + s * 0.12, gy + 0.24, z], [x + s * 0.15, gy + 0.32, z]], 0.012, 0.007, "#ffc93c"), cap([x, gy + 0.18, z], [x, gy + 0.09, z], 0.052, 0.068, "#c8372d", 0.012))),
    fine(lay(arm_(s), "matte", 0.0065, cap([x, gy - 0.05, z], [x, gy + 0.15, z], 0.011, 0.009, "#6a3d1e"))),
  ];
}
const dalang: Figure = figure({
  layers: [
    head({ skin: "#d9a577", mouth: "senyum", jaw: 1.06 }),
    brows("#e8e2d8", -0.2, 0.012),
    mustache("#e8e2d8", 0.015),
    hair("tipis", "#4a4048"),
    p.udeng("#5a3018", "#ffd34d"),
    lay("head", "cloth", 0.009, ball([0, 1.045, -0.2], 0.05, "#5a3018", 0.03)),
    torso({ shirt: "#241c2c", pants: "#241c2c", buttons: "#ffd34d", collar: "#ffd34d" }),
    lay("body", "cloth", 0.0115, cap([0, 0.5, 0], [0, 0.19, 0], 0.118, 0.135, "#7a4522", 0.03), Array.from({ length: 16 }, (_, i) => paint(ell([Math.cos(i * 2.4) * 0.128, 0.22 + ((i * 0.618) % 1) * 0.24, Math.sin(i * 2.4) * 0.128], [0.026, 0.017, 0.026], i % 2 ? "#f2cf8a" : "#e09a3a"), 0.004))),
    fine(lay("body", "metal", 0.0075, tor([0, 0.53, 0], 0.104, 0.02, "#ffc93c"), cap([-0.06, 0.6, -0.12], [0.07, 0.44, -0.13], 0.02, 0.014, "#ffc93c"))),
    arms({ skin: "#d9a577", sleeve: "#241c2c", long: "panjang" }),
    legs({ skin: "#d9a577", pants: null, shoe: "sandal", stub: true }),
    wayang(1),
    wayang(-1),
  ],
  gear: wayang(-1),
  eyes: eyes({ open: 0.6 }),
});

/** Termos es di punggung: kotak biru, es batu nongol di atasnya. */
const termos = (): Layer[] => [
  lay("body", "gloss", 0.0095, box([0, 0.64, -0.2], [0.135, 0.13, 0.085], 0.03, "#3f9fe0"), paint(box([0, 0.7, -0.2], [0.2, 0.02, 0.2], 0.01, "#ffffff"), 0.006)),
  fine(lay("body", "gloss", 0.0075, [[-0.07, 0.785, -0.2, 0.3], [0.01, 0.8, -0.22, 0.9], [0.075, 0.785, -0.19, 0.5]].map(([x = 0, y = 0, z = 0, r = 0]) => box([x, y, z], [0.038, 0.036, 0.038], 0.011, "#d8f6ff", { rot: [r, r * 2, 0.3] })))),
];
const dawet: Figure = figure({
  layers: [
    head({ skin: "#dba57a", mouth: "nyengir" }),
    brows("#2a1a1e", -0.4),
    hair("cepak", "#2a1a1e"),
    p.capingGunung(),
    torso({ shirt: "#f4f0e2", pants: "#2f6a8a", belt: null }),
    // celemek hijau cendol
    fine(lay("body", "cloth", 0.0095, box([0, 0.49, 0.104], [0.088, 0.13, 0.014], 0.014, "#5fbf5a"), box([0, 0.46, 0.121], [0.045, 0.034, 0.008], 0.008, "#3f8f44"), tor([0, 0.6, 0], 0.098, 0.011, "#5fbf5a"))),
    termos(),
    arms({ skin: "#dba57a", sleeve: "#f4f0e2" }),
    legs({ skin: "#dba57a", pants: "#2f6a8a", short: true, shoe: "sandal" }),
    // gelas dawet di tangan kanan
    fine(lay("armR", "gloss", 0.0068, cyl([0.22, 0.45, 0.115], 0.042, 0.062, 0.01, "#c8f0c0"), tor([0.22, 0.51, 0.115], 0.039, 0.008, "#ffffff"), Array.from({ length: 6 }, (_, i) => ball([0.22 + Math.cos(i * 1.05) * 0.022, 0.52, 0.115 + Math.sin(i * 1.05) * 0.022], 0.013, i % 2 ? "#4fae4a" : "#e8f8ff", 0.003)), cap([0.225, 0.5, 0.115], [0.25, 0.6, 0.12], 0.007, 0.007, "#ff5f7a"))),
  ],
  gear: termos(),
  eyes: eyes({ open: 0.85 }),
});

/* ------------------------------------------------------------------ penembak hantu */

const TULANG = "#f4ecd6";
function tulangBesar(s: Side): Layer[] {
  const [gx, gy, gz] = grip(s);
  return [fine(lay(arm_(s), "matte", 0.0085, cap([gx, gy - 0.09, gz + 0.02], [gx + s * 0.02, gy + 0.22, gz + 0.09], 0.024, 0.024, TULANG), BOTH.flatMap((k) => [ball([gx + k * 0.026, gy - 0.11, gz + 0.02], 0.034, TULANG, 0.012), ball([gx + s * 0.02 + k * 0.026, gy + 0.24, gz + 0.095], 0.036, TULANG, 0.012)])))];
}
const jerangkong: Figure = figure({
  layers: [
    lay("head", "matte", 0.0088, ell([0, 0.97, -0.008], [0.186, 0.172, 0.172], TULANG, { k: 0.04 }), ell([0, 0.878, 0.055], [0.12, 0.075, 0.1], TULANG, { k: 0.05 }), BOTH.map((s) => cut(ell([s * 0.072, 0.955, 0.165], [0.056, 0.06, 0.08], "#2a1238"), 0.014)), cut(cap([0, 0.905, 0.17], [0, 0.888, 0.16], 0.008, 0.018, "#2a1238"), 0.006), cut(ell([0, 0.826, 0.15], [0.07, 0.026, 0.06], "#2a1238"), 0.008)),
    fine(lay("head", "gloss", 0.0062, [-0.045, -0.015, 0.015, 0.045].map((x) => box([x, 0.843, 0.143], [0.012, 0.012, 0.01], 0.004, "#fffbe8")))),
    fine(lay("head", "glow", 0.0058, BOTH.map((s) => ball([s * 0.068, 0.953, 0.118], 0.026, "#ffcf3a")))),
    // blangkon lusuh, bukan helm
    p.udeng("#4a2f6a", "#c07bff"),
    lay("body", "matte", 0.0085, cap([0, 0.47, -0.02], [0, 0.78, -0.01], 0.024, 0.022, TULANG), [[0.69, 0.098], [0.63, 0.106], [0.57, 0.088]].map(([y = 0, r = 0]) => tor([0, y, 0], r, 0.017, TULANG, { rot: [0.12, 0, 0] })), cap([0, 0.69, 0.09], [0, 0.57, 0.085], 0.018, 0.016, TULANG), cap([-0.105, 0.705, 0], [0.105, 0.705, 0], 0.02, 0.02, TULANG)),
    // sarung sobek
    lay("body", "cloth", 0.0115, cap([0, 0.5, 0], [0, 0.25, 0], 0.098, 0.13, "#7a3f8a", 0.03), BOTH.map((s) => cut(ell([s * 0.09, 0.2, 0.09], [0.05, 0.085, 0.07], "#4a2f6a"), 0.012)), [0.29, 0.38, 0.46].map((y) => paint(tor([0, y, 0], 0.125, 0.014, "#ffd34d"), 0.005))),
    arms({ skin: TULANG, sleeve: null, thick: 0.62 }),
    legs({ skin: TULANG, pants: null, shoe: "nyeker", thick: 0.66 }),
    tulangBesar(1),
  ],
  gear: tulangBesar(-1),
});

/** Kuyang: kepala terbang, di bawahnya cuma pita cahaya sama jantung kecil yang nyala. */
const juntai = (): Layer[] => [
  fine(lay("body", "gloss", 0.008, [-0.07, -0.025, 0.03, 0.075].map((x, i) => line([[x * 0.6, 0.76, 0], [x + 0.03 * (i % 2 ? 1 : -1), 0.6, 0.03], [x * 1.25, 0.46, -0.02], [x + 0.045 * (i % 2 ? -1 : 1), 0.31 + (i % 2) * 0.05, 0.03]], 0.031, 0.01, i % 2 ? "#ff7aa8" : "#c8366a", 0.012)))),
  fine(lay("body", "glow", 0.007, BOTH.map((s) => ball([s * 0.026, 0.62, 0.075], 0.036, "#ff4f6a", 0.02)), cap([0, 0.61, 0.075], [0, 0.55, 0.075], 0.04, 0.008, "#ff4f6a", 0.02))),
];
const kuyang: Figure = figure({
  layers: [
    head({ skin: "#efc9b4", mouth: "taring", blush: "#ff6a8a", ears: "lancip" }),
    brows("#1c1218", 1.1, 0.012),
    hair("panjang", "#1c1218", "#4a2a44"),
    // rambutnya kibar ke belakang, soalnya terbang
    lay("head", "hair", 0.011, BOTH.map((s) => line([[s * 0.13, 1.0, -0.1], [s * 0.22, 0.9, -0.25], [s * 0.2, 0.72, -0.35], [s * 0.28, 0.58, -0.38]], 0.085, 0.012, "#1c1218")), line([[0, 1.02, -0.15], [0, 0.86, -0.3], [0.03, 0.66, -0.4]], 0.1, 0.014, "#1c1218")),
    fine(lay("head", "gloss", 0.006, ball([0.15, 1.05, 0.05], 0.03, "#e8463c", 0.006), Array.from({ length: 5 }, (_, i) => ell([0.15 + Math.cos(i * 1.257) * 0.045, 1.05 + Math.sin(i * 1.257) * 0.045, 0.045], [0.03, 0.03, 0.013], "#ffffff", { k: 0.004 })))),
    juntai(),
  ],
  gear: juntai(),
  eyes: eyes({ r: 0.058, iris: "#5a0a18", iris2: "#ff3f5a", white: "#fff2ea", pupil: 0.28, open: 1 }),
  gait: "melayang",
});

const kabut = (): Layer => lay("body", "matte", 0.0125, [[0.17, 0.2, 0.1], [-0.18, 0.24, 0.04], [0.06, 0.13, 0.17], [-0.09, 0.14, 0.16], [0.02, 0.16, -0.17], [0.2, 0.3, -0.08], [-0.19, 0.12, -0.1]].map(([x = 0, y = 0, z = 0], i) => ball([x, y, z], 0.092 - (i % 3) * 0.014, i % 2 ? "#dff2ff" : "#b8dcf6", 0.05)));
const halimun: Figure = figure({
  layers: [
    head({ skin: "#cfe6f6", mouth: "melongo", blush: "#8ab8e8" }),
    brows("#7a9ac0", -0.6, 0.011),
    hair("belah", "#eaf6ff", "#ffffff"),
    fine(lay("head", "gloss", 0.0068, [-1, 0, 1].map((i) => cap([i * 0.07, 1.115 - Math.abs(i) * 0.02, 0.08], [i * 0.1, 1.235 - Math.abs(i) * 0.05, 0.06], 0.026, 0.004, "#7fdcff")), tor([0, 1.085, -0.01], 0.183, 0.013, "#7fdcff", { rot: [-0.14, 0, 0], sx: 1.05 }))),
    robe("#8ab4e0", 0.14, { sash: "#eaf6ff", torn: 0.05, flare: 0.2 }),
    kabut(),
    arms({ skin: "#cfe6f6", sleeve: "#8ab4e0", long: "lebar" }),
    p.bolaSihir(1, "#8fe8ff"),
  ],
  gear: [kabut(), p.bolaSihir(-1, "#8fe8ff")].flat(),
  eyes: eyes({ iris: "#0f3a6a", iris2: "#4fc0ff", white: "#f4fbff", open: 0.7 }),
  gait: "melayang",
});

/* ------------------------------------------------------------------ penguat peluru */

const still = (layers: (Layer | readonly Layer[])[], height: number, extra: Partial<Figure> = {}): Figure => ({ ...figure({ layers, height, neck: 0.1 }), ...extra });
const batu = (color: string, light: string): Layer => lay("body", "matte", 0.0115, Array.from({ length: 8 }, (_, i) => ell([Math.cos((i / 8) * PI * 2) * 0.17, 0.045, Math.sin((i / 8) * PI * 2) * 0.16], [0.075, 0.055, 0.07], i % 2 ? color : light, { k: 0.012 })), ell([0, 0.04, 0], [0.17, 0.05, 0.16], color));

/** Obor dari tiga ruas bambu, apinya gede. */
const obor: Figure = still([
  batu("#7a6a5c", "#94826f"),
  lay("body", "gloss", 0.011, BOTH.map((s) => cap([s * 0.075, 0.05, 0.03], [s * 0.055, 0.6 + s * 0.05, 0.01], 0.062, 0.06, s < 0 ? "#7fae3c" : "#93c04a", 0.006)), cap([0, 0.05, -0.07], [0, 0.78, -0.03], 0.075, 0.074, "#88b642", 0.006)),
  fine(lay("body", "gloss", 0.0085, [0.2, 0.4, 0.62].map((y) => tor([0, y, -0.052 + y * 0.03], 0.077, 0.014, "#5a8428")), [0.24, 0.45].flatMap((y) => BOTH.map((s) => tor([s * 0.07, y, 0.02], 0.062, 0.012, "#5a8428"))))),
  fine(lay("body", "cloth", 0.0085, tor([0, 0.32, 0], 0.135, 0.024, "#df3f3c"), line([[0.09, 0.32, 0.11], [0.13, 0.22, 0.15], [0.11, 0.14, 0.16]], 0.024, 0.012, "#df3f3c"))),
  lay("body", "matte", 0.0095, cyl([0, 0.79, -0.03], 0.088, 0.04, 0.015, "#5a3018"), BOTH.map((s) => cyl([s * 0.055, 0.6 + s * 0.05, 0.01], 0.066, 0.026, 0.01, "#5a3018"))),
  fine(lay("body", "glow", 0.0085, ell([0, 0.9, -0.03], [0.075, 0.1, 0.075], "#ffb020", { k: 0.03 }), cap([0, 0.94, -0.03], [0.02, 1.09, -0.04], 0.05, 0.006, "#ff7a1f", 0.03))),
], 1.05, { flames: [{ bone: "body", at: [0, 0.93, -0.03], size: 0.15, color: "#ff8a1f" }, { bone: "body", at: [0.055, 0.7, 0.01], size: 0.08, color: "#ffb020" }, { bone: "body", at: [-0.055, 0.6, 0.01], size: 0.08, color: "#ffb020" }] });

const gong: Figure = still([
  lay("body", "matte", 0.011, BOTH.map((s) => [cap([s * 0.36, 0.04, 0], [s * 0.34, 0.86, 0], 0.045, 0.04, "#a8322a", 0.01), box([s * 0.36, 0.035, 0], [0.065, 0.035, 0.17], 0.02, "#7a1f1a"), line([[s * 0.34, 0.86, 0], [s * 0.42, 0.92, 0], [s * 0.45, 1.01, 0]], 0.04, 0.014, "#ffc93c")]).flat(2), line([[-0.35, 0.86, 0], [0, 0.93, 0], [0.35, 0.86, 0]], 0.045, 0.045, "#a8322a")),
  fine(lay("body", "metal", 0.0085, ell([0, 0.96, 0], [0.09, 0.06, 0.03], "#ffc93c", { k: 0.02 }), cap([0, 0.98, 0], [0, 1.08, 0], 0.03, 0.006, "#ffc93c", 0.02))),
  lay("body", "metal", 0.0105, cyl([0, 0.5, 0], 0.27, 0.035, 0.025, "#e0a02a", { rot: [PI / 2, 0, 0] }), tor([0, 0.5, 0.035], 0.245, 0.02, "#ffd25a", { rot: [PI / 2, 0, 0] }), ell([0, 0.5, 0.045], [0.095, 0.095, 0.055], "#ffd25a", { k: 0.03 })),
  fine(lay("body", "cloth", 0.007, BOTH.map((s) => cap([s * 0.16, 0.72, 0], [s * 0.17, 0.88, 0], 0.012, 0.012, "#f4ecd6")))),
], 1.02);

const menyan: Figure = still([
  batu("#4a3f5a", "#5f5272"),
  lay("body", "matte", 0.0112, ell([0, 0.3, 0], [0.2, 0.14, 0.2], "#a8522f", { k: 0.03 }), cyl([0, 0.13, 0], 0.1, 0.06, 0.02, "#8a3f22", { k: 0.03 }), tor([0, 0.41, 0], 0.17, 0.03, "#c8663a"), cut(ell([0, 0.45, 0], [0.145, 0.07, 0.145], "#2a1210"), 0.012)),
  fine(lay("body", "metal", 0.0082, tor([0, 0.29, 0], 0.203, 0.015, "#ffc93c"), Array.from({ length: 8 }, (_, i) => ball([Math.cos((i / 8) * PI * 2) * 0.2, 0.235, Math.sin((i / 8) * PI * 2) * 0.2], 0.02, "#ffc93c", 0.004)))),
  fine(lay("body", "glow", 0.0085, Array.from({ length: 7 }, (_, i) => ball([Math.cos(i * 0.9) * 0.085, 0.42 + (i % 2) * 0.018, Math.sin(i * 0.9) * 0.085], 0.04, i % 2 ? "#7dff6a" : "#3fd05a", 0.008)))),
  fine(lay("body", "matte", 0.0072, [[-0.09, 0.05], [0.1, 0.03], [0.02, -0.1]].map(([x = 0, z = 0]) => cap([x, 0.4, z], [x * 1.9, 0.78, z * 1.9], 0.011, 0.009, "#d9b469")))),
  fine(lay("body", "glow", 0.0065, [[-0.09, 0.05], [0.1, 0.03], [0.02, -0.1]].map(([x = 0, z = 0]) => ball([x * 1.92, 0.79, z * 1.92], 0.021, "#ff5a3a")))),
], 0.88, { flames: [{ bone: "body", at: [0, 0.5, 0], size: 0.17, color: "#5dff7a" }] });

const cermin: Figure = still([
  lay("body", "matte", 0.011, BOTH.map((s) => line([[s * 0.24, 0.03, 0.12], [s * 0.1, 0.12, 0.02], [s * 0.05, 0.24, 0]], 0.045, 0.035, "#4a2f6a", 0.02)), line([[0, 0.03, -0.18], [0, 0.14, -0.06], [0, 0.26, 0]], 0.045, 0.035, "#4a2f6a", 0.02)),
  lay("body", "metal", 0.0105, tor([0, 0.62, 0], 0.27, 0.045, "#c9b8f0", { rot: [PI / 2, 0, 0], sx: 0.84 }), [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ball([Math.cos((i / 8) * PI * 2) * 0.232, 0.62 + Math.sin((i / 8) * PI * 2) * 0.275, 0.02], 0.046, "#e4d8ff", 0.012))),
  lay("body", "glow", 0.0095, ell([0, 0.62, 0.005], [0.21, 0.25, 0.022], "#7fdcf0")),
  fine(lay("body", "gloss", 0.0062, line([[0.02, 0.86, 0.034], [-0.03, 0.73, 0.036], [0.04, 0.64, 0.036], [-0.02, 0.5, 0.036], [0.03, 0.39, 0.034]], 0.009, 0.007, "#1c1040"), line([[0.04, 0.64, 0.036], [0.13, 0.69, 0.036], [0.19, 0.66, 0.034]], 0.008, 0.005, "#1c1040"), line([[-0.02, 0.5, 0.036], [-0.11, 0.53, 0.036], [-0.18, 0.49, 0.034]], 0.008, 0.005, "#1c1040"))),
  fine(lay("body", "glow", 0.007, ball([0, 0.94, 0.02], 0.045, "#ff5fd0"))),
], 0.98);

export const SHOOTER_CAST: Partial<Record<ShooterKind, Figure>> = { sumpit, dalang, dawet, jerangkong, kuyang, halimun };
export const BOOST_CAST: Record<BoostKind, Figure> = { obor, gong, menyan, cermin };
