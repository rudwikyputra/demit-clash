/** Hantu Nusantara. Lucu dulu, serem belakangan. */
import { arm_, arms, brows, eyes, figure, fine, hair, head, lay, legs, PI, robe } from "./kit.ts";
import { ball, box, cap, cut, ell, line, paint, skirt, tor, type Prim } from "./shapes.ts";
import * as p from "./props.ts";
import type { Figure } from "./spec.ts";

const PALE = "#cfe0d6";
const GHOUL = "#8fcb8a";
const FUR = "#6e3f56";
const HAIR = "#1e1420";
const KAFAN = "#f1f0f8";

const bunga = (color: string) => fine(lay("head", "cloth", 0.0055, Array.from({ length: 5 }, (_, i) => ball([0.14 + Math.cos((i / 5) * PI * 2) * 0.032, 1.085 + Math.sin((i / 5) * PI * 2) * 0.032, 0.12], 0.026, color, 0.004)), ball([0.14, 1.085, 0.142], 0.017, "#ffc93c", 0.003)));

const tali = (y: number, r: number) => tor([0, y, 0], r, 0.016, "#c2bfd8");

const pocong: Figure = figure({
  layers: [
    // badan kebungkus: satu gumpalan lonjong yang nyempit di kaki
    lay("body", "cloth", 0.0115, cap([0, 0.62, 0], [0, 0.7, 0], 0.13, 0.115, KAFAN, 0.06), ell([0, 0.55, 0], [0.145, 0.19, 0.12], KAFAN, { k: 0.07 }), cap([0, 0.45, 0], [0, 0.14, 0], 0.13, 0.078, KAFAN, 0.07), ell([0, 0.065, 0.01], [0.11, 0.058, 0.11], KAFAN, { k: 0.025 })),
    fine(lay("body", "cloth", 0.008, tali(0.125, 0.085), tali(0.42, 0.132), tali(0.715, 0.112), line([[-0.11, 0.66, 0.06], [0, 0.6, 0.125], [0.12, 0.53, 0.07]], 0.008, 0.008, "#d8d6ea"), line([[0.1, 0.35, 0.07], [0, 0.31, 0.105], [-0.09, 0.26, 0.06]], 0.008, 0.008, "#d8d6ea"))),
    lay("head", "cloth", 0.0095, ell([0, 0.965, -0.012], [0.21, 0.205, 0.19], KAFAN, { k: 0.04 }), cut(ell([0, 0.93, 0.2], [0.158, 0.16, 0.12], "#d8d6ea"), 0.014), cap([0, 0.76, 0], [0, 0.83, 0], 0.085, 0.1, KAFAN, 0.04)),
    lay("head", "skin", 0.0085, ell([0, 0.93, 0.03], [0.162, 0.162, 0.138], PALE), ell([0, 0.912, 0.17], [0.022, 0.017, 0.022], PALE, { k: 0.02 }), [-1, 1].map((s) => paint(ell([s * 0.07, 0.95, 0.16], [0.064, 0.066, 0.09], "#6a5a8a"), 0.03)), cut(ell([0.004, 0.85, 0.172], [0.042, 0.026, 0.045], "#3a1830"), 0.012)),
    fine(lay("head", "gloss", 0.0055, cap([-0.012, 0.874, 0.155], [-0.012, 0.858, 0.163], 0.011, 0.007, "#fffaf0", 0.003))),
    p.simpulKafan(),
  ],
  gear: [p.simpulKafan(), fine(lay("body", "cloth", 0.008, tali(0.6, 0.118), tali(0.66, 0.122)))],
  eyes: eyes({ gap: 0.066, y: 0.952, z: 0.146, r: 0.048, iris: "#3a2048", iris2: "#7a52a0", white: "#fffbe0", lid: "#a9bfb4", open: 0.45, pupil: 0.3 }),
  shoulder: [0.13, 0.66, 0],
  gait: "loncat",
  height: 1.3,
});

const tuyul: Figure = figure({
  layers: [
    head({ skin: GHOUL, ears: "lebar", mouth: "taring", blush: "#6fae6a", nose: 1.1 }),
    brows("#2c5a3a", 0.8, 0.008),
    fine(lay("head", "gloss", 0.0065, ell([-0.06, 1.11, 0.07], [0.038, 0.016, 0.03], "#d8f7cf"))),
    lay("body", "skin", 0.01, cap([0, 0.55, 0], [0, 0.665, 0], 0.085, 0.08, GHOUL, 0.04), ell([0, 0.55, 0.02], [0.092, 0.085, 0.092], GHOUL, { k: 0.04 }), ball([0, 0.55, 0.115], 0.008, "#4f8a55", 0.006)),
    lay("body", "matte", 0.009, ell([0, 0.47, 0], [0.11, 0.07, 0.1], "#d98a32"), skirt(0.5, 0.355, 0.1, 0.14, 9, 0.9, "#d98a32", 0.02, 0.022)),
    fine(lay("body", "leather", 0.007, tor([0, 0.5, 0], 0.096, 0.015, "#8a4a1e"))),
    arms({ skin: GHOUL, sleeve: null, thick: 0.9, claws: "#f4ffe9" }),
    legs({ skin: GHOUL, pants: null, shoe: "nyeker", thick: 0.9 }),
    p.bolaSihir(1, "#8fe6ff"),
  ],
  gear: [lay("head", "skin", 0.0095, [-1, 1].map((s) => [ell([s * 0.225, 0.97, -0.012], [0.068, 0.085, 0.02], GHOUL, { rot: [0, 0, s * -0.5] }), paint(ell([s * 0.23, 0.97, 0.01], [0.042, 0.058, 0.028], "#e2708f", { rot: [0, 0, s * -0.5] }), 0.014)]).flat()), p.bolaSihir(-1, "#8fe6ff")],
  eyes: eyes({ iris: "#7a3a08", iris2: "#ffb020", white: "#fff6b0", r: 0.056, gap: 0.078 }),
  scale: 0.84,
});

const rambutPanjang = (flower: string | null) => [...hair("panjang", HAIR), ...(flower ? [bunga(flower)] : [])];

const kunti: Figure = figure({
  layers: [
    head({ skin: PALE, mouth: "senyum", blush: null, jaw: 0.85 }),
    rambutPanjang("#fff8e0"),
    brows(HAIR, 0.45, 0.006),
    paintLips("#8a1236"),
    robe("#f4f2fb", 0.08, { torn: 0.05, flare: 0.19 }),
    arms({ skin: PALE, sleeve: "#f4f2fb", long: "lebar", thick: 0.92, claws: "#c3173c" }),
  ],
  gear: rambutPanjang("#fff8e0"),
  eyes: eyes({ iris: "#6a0618", iris2: "#e0234a", lid: "#b4cdc0", open: 0.6, tilt: -0.1 }),
  gait: "melayang",
});

function paintLips(color: string) {
  return fine(lay("head", "gloss", 0.0055, line([[-0.038, 0.866, 0.16], [0, 0.874, 0.168], [0.038, 0.866, 0.16]], 0.008, 0.008, color), line([[-0.038, 0.866, 0.16], [0, 0.838, 0.17], [0.038, 0.866, 0.16]], 0.01, 0.01, color)));
}

const sundel: Figure = figure({
  layers: [
    head({ skin: "#e2d6e8", mouth: "datar", blush: "#b98ad0", jaw: 0.85 }),
    rambutPanjang("#b3123a"),
    brows(HAIR, -0.55, 0.006),
    paintLips("#b3123a"),
    robe("#f3e7ee", 0.1, { sash: "#b3123a", torn: 0.015, flare: 0.175 }),
    // lubang di punggung
    fine(lay("body", "matte", 0.0075, ell([0, 0.64, -0.092], [0.05, 0.068, 0.016], "#1a0510"), tor([0, 0.64, -0.096], 0.056, 0.012, "#b3123a", { rot: [PI / 2, 0, 0] }))),
    arms({ skin: "#e2d6e8", sleeve: "#f3e7ee", long: "lebar", thick: 0.92, claws: "#7a0a26" }),
  ],
  gear: rambutPanjang("#b3123a"),
  eyes: eyes({ iris: "#3a0a52", iris2: "#a23ac8", white: "#fbe9ff", lid: "#c4b0d0", open: 0.5 }),
  gait: "melayang",
});

const rambutBelut = (color: string) => [...hair("panjang", color)];

const wewe: Figure = figure({
  layers: [
    head({ skin: "#b9d2a8", nose: 1.5, blush: "#8fae80" }),
    rambutBelut("#d9d5e2"),
    brows("#5a4a6a", -0.75, 0.009),
    robe("#6d4a8a", 0.06, { sash: "#c3173c", torn: 0.035, flare: 0.21, wide: 1.1 }),
    arms({ skin: "#b9d2a8", sleeve: "#6d4a8a", long: "lebar", claws: "#5a0d2c" }),
    fine(lay(arm_(-1), "glow", 0.0075, ball([-0.222, 0.335, 0.075], 0.052, "#ffd59a"))),
    fine(lay(arm_(-1), "leather", 0.006, tor([-0.222, 0.392, 0.075], 0.022, 0.007, "#5a3a1e", { rot: [PI / 2, 0, 0] }), box([-0.222, 0.278, 0.075], [0.026, 0.008, 0.026], 0.006, "#5a3a1e"))),
  ],
  gear: rambutBelut("#d9d5e2"),
  eyes: eyes({ iris: "#5a0d2c", iris2: "#e0a020", white: "#fff6a8", lid: "#93ae84", open: 0.55, tilt: 0.12 }),
  gait: "melayang",
  scale: 1.03,
});

const tandukGende = () => p.tanduk("#f1e3bd", 1.15);

const gende: Figure = figure({
  layers: [
    lay("head", "hair", 0.0105, ell([0, 0.975, -0.012], [0.2, 0.184, 0.185], FUR, { k: 0.05 }), cut(ell([0, 0.93, 0.19], [0.14, 0.13, 0.1], FUR), 0.03), [-1, 1].map((s) => [cap([s * 0.17, 0.95, 0], [s * 0.26, 0.9, -0.02], 0.05, 0.006, FUR, 0.02), cap([s * 0.14, 0.86, 0.03], [s * 0.21, 0.78, 0.02], 0.055, 0.008, FUR, 0.02)]).flat()),
    lay("head", "skin", 0.0085, ell([0, 0.935, 0.035], [0.148, 0.138, 0.128], "#b9788a"), ell([0, 0.875, 0.09], [0.135, 0.08, 0.1], "#b9788a", { k: 0.05 }), ell([0, 0.915, 0.168], [0.045, 0.03, 0.032], "#7a3f55", { k: 0.02 }), cut(crescentMouth(), 0.012)),
    fine(lay("head", "gloss", 0.006, [-1, 1].map((s) => [cap([s * 0.05, 0.832, 0.172], [s * 0.062, 0.898, 0.19], 0.019, 0.003, "#fffbe8", 0.006), cap([s * 0.018, 0.868, 0.176], [s * 0.019, 0.848, 0.178], 0.012, 0.006, "#fffbe8", 0.004)]).flat())),
    brows("#2a1420", 1.4, 0.022),
    tandukGende(),
    lay("body", "hair", 0.0125, ell([0, 0.66, -0.01], [0.21, 0.13, 0.14], FUR, { k: 0.08 }), ell([0, 0.54, 0], [0.165, 0.13, 0.13], FUR, { k: 0.08 }), [-1, 1].map((s) => [cap([s * 0.15, 0.73, -0.02], [s * 0.26, 0.8, -0.05], 0.06, 0.006, FUR, 0.02), cap([s * 0.17, 0.66, -0.06], [s * 0.27, 0.62, -0.09], 0.045, 0.005, FUR, 0.02)]).flat()),
    lay("body", "skin", 0.01, ell([0, 0.565, 0.075], [0.11, 0.135, 0.075], "#b9788a"), ball([0, 0.53, 0.15], 0.01, "#7a3f55", 0.008)),
    ([-1, 1] as const).map((s) => [
      lay(arm_(s), "hair", 0.011, cap([s * 0.19, 0.7, 0], [s * 0.29, 0.53, -0.01], 0.085, 0.072, FUR, 0.04), cap([s * 0.29, 0.53, -0.01], [s * 0.31, 0.36, 0.03], 0.068, 0.085, FUR, 0.04), ball([s * 0.19, 0.7, 0], 0.095, FUR, 0.03)),
      lay(arm_(s), "skin", 0.0095, ell([s * 0.313, 0.3, 0.045], [0.072, 0.07, 0.072], "#b9788a"), [-1, 0, 1].map((i) => cap([s * 0.313 + i * 0.038, 0.275, 0.07], [s * 0.313 + i * 0.046, 0.235, 0.095], 0.027, 0.02, "#b9788a", 0.015))),
      fine(lay(arm_(s), "gloss", 0.0065, [-1, 0, 1].map((i) => cap([s * 0.313 + i * 0.046, 0.235, 0.095], [s * 0.313 + i * 0.052, 0.19, 0.125], 0.016, 0.002, "#fffbe8", 0.004)))),
    ]).flat(),
    legs({ skin: FUR, pants: null, shoe: "nyeker", thick: 1.6 }),
    fine(lay("body", "cloth", 0.009, skirt(0.49, 0.34, 0.14, 0.18, 6, 0.85, "#4b2438", 0.01, 0.045), tor([0, 0.485, 0], 0.142, 0.022, "#8a5529"))),
  ],
  gear: tandukGende(),
  eyes: eyes({ gap: 0.062, y: 0.962, z: 0.142, r: 0.038, iris: "#8a0a10", iris2: "#ff5020", white: "#ffe04a", lid: "#8a5668", open: 0.45, tilt: -0.28, pupil: 0.26 }),
  shoulder: [0.19, 0.7, 0],
  scale: 1.22,
});

function crescentMouth(): Prim {
  return ell([0, 0.853, 0.19], [0.085, 0.026, 0.05], "#4a0d20");
}

const banas: Figure = figure({
  layers: [
    lay("head", "skin", 0.0095, ell([0, 0.945, -0.005], [0.17, 0.165, 0.158], "#f08a2a", { k: 0.05 }), ell([0, 0.875, 0.03], [0.13, 0.085, 0.11], "#f08a2a", { k: 0.06 }), [-1, 1].map((s) => cut(ell([s * 0.068, 0.955, 0.15], [0.048, 0.042, 0.06], "#3a0806", { rot: [0, 0, s * 0.3] }), 0.016)), cut(ell([0, 0.853, 0.15], [0.085, 0.034, 0.075], "#3a0806"), 0.016)),
    fine(lay("head", "glow", 0.0065, [-1, 1].map((s) => ball([s * 0.062, 0.95, 0.118], 0.024, "#ffe27a")), [-0.042, 0, 0.042].map((x) => cap([x, 0.885, 0.135], [x, 0.858, 0.142], 0.015, 0.003, "#ffd27a", 0.004)))),
    brows("#6a1408", 1.3, 0.016),
    lay("body", "skin", 0.009, cap([0, 0.66, 0], [0, 0.45, 0], 0.075, 0.008, "#e0641e", 0.05)),
  ],
  gear: [fine(lay("head", "glow", 0.008, [-1, 0, 1].map((i) => cap([i * 0.09, 1.11, -0.02], [i * 0.14, 1.25 - Math.abs(i) * 0.05, -0.05], 0.045, 0.004, "#ff7b25", 0.02))))],
  flames: [
    { bone: "head", at: [0, 1.07, -0.02], size: 0.09, color: "#ff7b25" },
    { bone: "head", at: [-0.12, 1.02, -0.04], size: 0.068, color: "#ff5a1f" },
    { bone: "head", at: [0.12, 1.02, -0.04], size: 0.068, color: "#ff5a1f" },
    { bone: "head", at: [0, 0.94, -0.17], size: 0.11, color: "#ff6a1f" },
    { bone: "head", at: [-0.18, 0.89, -0.03], size: 0.05, color: "#ffb020" },
    { bone: "head", at: [0.18, 0.89, -0.03], size: 0.05, color: "#ffb020" },
    { bone: "body", at: [0, 0.42, 0], size: 0.055, color: "#ff7b25" },
  ],
  shoulder: [0.12, 0.66, 0],
  gait: "melayang",
  height: 1.28,
});

const taring = () => fine(lay("head", "gloss", 0.0065, [-1, 1].map((s) => line([[s * 0.075, 0.84, 0.16], [s * 0.13, 0.855, 0.185], [s * 0.14, 0.915, 0.175]], 0.018, 0.004, "#f1e6c8", 0.006))));

const babi: Figure = figure({
  layers: [
    lay("head", "hair", 0.0095, ell([0, 0.955, 0], [0.192, 0.175, 0.17], "#8a5f70", { k: 0.05 }), ell([0, 0.89, 0.06], [0.145, 0.095, 0.115], "#8a5f70", { k: 0.07 }), [-1, 1].map((s) => cap([s * 0.12, 1.08, -0.01], [s * 0.235, 1.17, 0.01], 0.062, 0.01, "#7a5060", 0.02)), [-0.04, 0, 0.04].map((x) => cap([x, 1.11, -0.02], [x * 1.4, 1.185, -0.07], 0.035, 0.004, "#4a2c3a", 0.015))),
    lay("head", "skin", 0.008, cyl_([0, 0.9, 0.175], 0.068, 0.035, "#e2909f"), [-1, 1].map((s) => cut(ell([s * 0.026, 0.9, 0.215], [0.015, 0.022, 0.025], "#5a1f30"), 0.006)), cut(ell([0, 0.822, 0.14], [0.05, 0.016, 0.05], "#4a1826"), 0.01)),
    brows("#2a1b30", 1.1, 0.014),
    taring(),
    lay("body", "hair", 0.011, ell([0, 0.575, -0.01], [0.175, 0.15, 0.15], "#6b4a5c", { k: 0.07 }), ell([0, 0.66, -0.01], [0.14, 0.09, 0.11], "#6b4a5c", { k: 0.07 })),
    lay("body", "skin", 0.01, ell([0, 0.55, 0.095], [0.1, 0.105, 0.065], "#b9808c")),
    fine(lay("body", "skin", 0.0065, line([[0, 0.55, -0.15], [0.03, 0.57, -0.21], [-0.02, 0.62, -0.215], [-0.015, 0.575, -0.18], [0.03, 0.6, -0.225]], 0.018, 0.008, "#e2909f"))),
    arms({ skin: "#5a3848", sleeve: null, thick: 1.5, claws: "#2a1620" }),
    legs({ skin: "#6b4a5c", pants: null, shoe: "nyeker", thick: 1.45 }),
  ],
  gear: [taring()],
  eyes: eyes({ y: 0.985, z: 0.13, r: 0.038, gap: 0.075, iris: "#8a0a10", iris2: "#ff6020", white: "#ffe04a", lid: "#7a5060", open: 0.55, tilt: -0.2 }),
  shoulder: [0.15, 0.66, 0],
  scale: 1.04,
});

function cyl_(at: readonly [number, number, number], radius: number, half: number, color: string): Prim {
  return { ...ell(at, [radius, radius * 0.86, radius], color), distance: (x, y, z) => {
    const a = Math.hypot(x - at[0], (y - at[1]) / 0.86) - radius + 0.022;
    const b = Math.abs(z - at[2]) - half + 0.022;
    return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - 0.022;
  } };
}

export const GAIB = { pocong, tuyul, kunti, gende, banas, sundel, wewe, babi };
export const unused = box;
