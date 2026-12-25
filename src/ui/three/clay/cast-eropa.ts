/** Kastil Eropa. */
import { arm_, arms, beard, brows, eyes, figure, fine, hair, head, lay, legs, mustache, PI, robe, torso } from "./kit.ts";
import { ball, box, cap, cut, ell, line, paint, skirt, tor } from "./shapes.ts";
import * as p from "./props.ts";
import type { Figure } from "./spec.ts";

const SKIN = "#dca178";
const SKIN_LIGHT = "#f0bd98";
const BONE = "#ece0bf";

const ksatria: Figure = figure({
  layers: [
    head({ skin: SKIN, jaw: 1.05 }),
    brows("#8a5529", 0.7, 0.012),
    lay("body", "metal", 0.01, cap([0, 0.56, 0], [0, 0.66, 0], 0.102, 0.108, "#c9d2e6", 0.04), ell([0, 0.675, 0], [0.142, 0.056, 0.092], "#c9d2e6", { k: 0.03 }), [-1, 1].map((s) => ell([s * 0.142, 0.702, 0], [0.062, 0.048, 0.066], "#dfe6f6", { k: 0.008 })), tor([0, 0.54, 0], 0.102, 0.016, "#8a93ad")),
    fine(lay("body", "cloth", 0.008, box([0, 0.55, 0.116], [0.055, 0.13, 0.008], 0.008, "#3a62c4", { rot: [-0.06, 0, 0] }), box([0, 0.58, 0.127], [0.009, 0.05, 0.004], 0.003, "#ffc93c"), box([0, 0.595, 0.127], [0.032, 0.009, 0.004], 0.003, "#ffc93c"))),
    lay("body", "metal", 0.01, ell([0, 0.47, 0], [0.12, 0.078, 0.106], "#8a93ad", { k: 0.04 })),
    arms({ skin: SKIN, sleeve: "#aab4d0", long: "panjang", thick: 1.08, glove: "#8a93ad" }),
    legs({ skin: SKIN, pants: "#8a93ad", shoe: "sepatu", color: "#5a6078", thick: 1.08 }),
    p.helmKsatria(),
    p.pedang(1, "#eef4ff", { length: 0.33, wide: 0.026 }),
    p.perisai(-1),
  ],
  gear: [p.helmKsatria(), p.perisai(-1)],
  eyes: eyes({ iris: "#1c3a6a", iris2: "#4a8ad0" }),
  scale: 1.08,
});

const tabung = () => fine(lay("body", "leather", 0.0085, cap([0.1, 0.5, -0.125], [-0.05, 0.74, -0.14], 0.038, 0.042, "#8a5529"), [-0.02, 0.012, 0.042].map((dx) => cap([-0.05 + dx, 0.75, -0.14], [-0.085 + dx, 0.815, -0.145], 0.006, 0.02, "#df3f3c", 0.004))));

const pemanah: Figure = figure({
  layers: [
    head({ skin: SKIN_LIGHT, ears: "lancip", freckles: true, jaw: 0.9 }),
    hair("belah", "#b86a28"),
    brows("#8a4a1e", 0.35),
    torso({ shirt: "#3f8a4a", pants: "#8a5529", belt: "#5a3a1e", collar: "#e9dcc0", wide: 0.95 }),
    fine(lay("body", "leather", 0.007, line([[0.085, 0.71, 0.075], [0, 0.63, 0.104], [-0.08, 0.55, 0.085]], 0.012, 0.012, "#5a3a1e"))),
    tabung(),
    arms({ skin: SKIN_LIGHT, sleeve: "#3f8a4a", glove: "#8a5529", thick: 0.95 }),
    legs({ skin: SKIN_LIGHT, pants: "#8a5529", shoe: "sepatu", color: "#5a3a1e" }),
    p.topiBulu("#2f6a38"),
    p.busur(-1, "#8a5529"),
  ],
  gear: [p.topiBulu("#2f6a38"), tabung()],
  eyes: eyes({ iris: "#1c4a24", iris2: "#5ab04a" }),
  scale: 0.98,
});

const alkemis: Figure = figure({
  layers: [
    head({ skin: SKIN, nose: 1.2, freckles: true }),
    hair("kribo", "#d8742a"),
    brows("#a9521a", -0.45),
    robe("#7a4e36", 0.2, { flare: 0.17, torn: 0.006 }),
    fine(lay("body", "cloth", 0.008, box([0, 0.53, 0.118], [0.072, 0.13, 0.01], 0.012, "#e2b45c", { rot: [-0.08, 0, 0] }), tor([0, 0.55, 0], 0.102, 0.012, "#c4953f"))),
    arms({ skin: SKIN, sleeve: "#7a4e36", long: "panjang", glove: "#4a5578" }),
    legs({ skin: SKIN, pants: "#2c2641", shoe: "sepatu", color: "#5a3a1e", stub: true }),
    p.kacamataLas(),
    p.botol(1, "#7dffb4"),
    p.botol(-1, "#ff77c8"),
  ],
  gear: [p.kacamataLas(), p.botol(1, "#ffd34d")],
  eyes: eyes({ iris: "#1c4a5a", iris2: "#40c0c8" }),
});

const pemburu: Figure = figure({
  layers: [
    head({ skin: SKIN, mouth: "datar", blush: null, jaw: 1.08 }),
    hair("cepak", "#4a3020"),
    beard("#5a3c28"),
    mustache("#5a3c28", 0.016),
    brows("#3a2416", 1.0, 0.014),
    robe("#4f3a28", 0.19, { flare: 0.165, torn: 0.012, wide: 1.05 }),
    fine(lay("body", "leather", 0.007, tor([0, 0.54, 0], 0.11, 0.018, "#2a1a10"), line([[0.1, 0.71, 0.055], [0, 0.63, 0.112], [-0.09, 0.56, 0.09]], 0.013, 0.013, "#2a1a10"), [-1, 1].map((s) => box([s * 0.052, 0.72, 0.07], [0.035, 0.03, 0.014], 0.01, "#3a281a", { rot: [-0.25, 0, s * -0.5] })))),
    fine(lay("body", "metal", 0.0055, box([0, 0.645, 0.118], [0.009, 0.042, 0.006], 0.003, "#dfe6f6"), box([0, 0.66, 0.118], [0.028, 0.009, 0.006], 0.003, "#dfe6f6"), ball([0, 0.54, 0.128], 0.017, "#ffc93c"))),
    arms({ skin: SKIN, sleeve: "#4f3a28", long: "panjang", glove: "#2a1a10" }),
    legs({ skin: SKIN, pants: "#2c2641", shoe: "sepatu", color: "#2a1a10", stub: true }),
    p.topiLebar("#3a2a1e", "#c9d2e6"),
    p.cambuk(1),
  ],
  gear: [p.topiLebar("#3a2a1e", "#c9d2e6"), p.cambuk(-1)],
  eyes: eyes({ open: 0.55, tilt: -0.1, r: 0.044 }),
});

const kerah = () => [
  lay("body", "cloth", 0.0095, ([-1, 1] as const).map((s) => [cap([s * 0.04, 0.7, -0.09], [s * 0.17, 0.85, -0.075], 0.036, 0.008, "#8a0f2e", 0.02), cap([s * 0.04, 0.68, -0.095], [s * 0.19, 0.76, -0.07], 0.05, 0.018, "#8a0f2e", 0.02)]).flat()),
  lay("body", "cloth", 0.0115, skirt(0.7, 0.19, 0.1, 0.2, 5, 0.55, "#1d1124", 0.02, 0.03), cut(box([0, 0.4, 0.12], [0.2, 0.36, 0.13], 0.03, "#8a0f2e"), 0.02)),
];

const vampir: Figure = figure({
  layers: [
    head({ skin: "#dad4ee", ears: "lancip", mouth: "taring", blush: null, jaw: 0.9 }),
    lay("head", "hair", 0.0095, ell([0, 0.992, -0.028], [0.19, 0.165, 0.175], "#1d1124", { k: 0.02 }), cut(ell([0, 0.92, 0.17], [0.155, 0.15, 0.13], "#1d1124"), 0.02), cut(box([0, 0.73, 0], [0.4, 0.16, 0.4], 0.02, "#1d1124"), 0.02), cap([0, 1.14, 0.09], [0, 1.065, 0.162], 0.055, 0.006, "#1d1124", 0.02)),
    brows("#1d1124", 1.0, 0.0095),
    torso({ shirt: "#2c2641", pants: "#1d1a2e", wide: 0.95 }),
    fine(lay("body", "cloth", 0.007, box([0, 0.635, 0.088], [0.038, 0.085, 0.01], 0.01, "#f7f3ff", { rot: [-0.06, 0, 0] }), [-1, 1].map((s) => cap([0, 0.72, 0.095], [s * 0.042, 0.72, 0.085], 0.006, 0.02, "#b3123a", 0.006)), ball([0, 0.72, 0.102], 0.014, "#ff2a52"))),
    kerah(),
    arms({ skin: "#dad4ee", sleeve: "#2c2641", long: "panjang", claws: "#8a0f2e" }),
    legs({ skin: "#dad4ee", pants: "#1d1a2e", shoe: "sepatu", color: "#17101f" }),
  ],
  gear: kerah(),
  eyes: eyes({ iris: "#6a0010", iris2: "#ff1a3a", lid: "#b8b0d4", open: 0.55, tilt: -0.16 }),
  scale: 1.02,
});

const WOLF = "#85859f";
const kupingSerigala = () => p.kuping(WOLF, "#e2909f", 0.12, 0.16);

const serigala: Figure = figure({
  layers: [
    lay("head", "hair", 0.0095, ell([0, 0.965, -0.008], [0.185, 0.17, 0.166], WOLF, { k: 0.05 }), [-1, 1].map((s) => [cap([s * 0.13, 0.92, 0.03], [s * 0.275, 0.89, -0.01], 0.06, 0.006, WOLF, 0.03), cap([s * 0.12, 0.87, 0.04], [s * 0.22, 0.79, 0.02], 0.05, 0.006, WOLF, 0.02)]).flat(), ell([0, 0.885, 0.07], [0.105, 0.075, 0.1], "#cfcfe0", { k: 0.03 }), cap([0, 0.915, 0.13], [0, 0.9, 0.245], 0.062, 0.035, "#cfcfe0", 0.03), cut(line([[-0.06, 0.862, 0.19], [0, 0.852, 0.245], [0.06, 0.862, 0.19]], 0.011, 0.011, "#4a1826"), 0.008)),
    fine(lay("head", "gloss", 0.0055, ell([0, 0.924, 0.278], [0.03, 0.022, 0.022], "#1a0f24"), [-1, 1].map((s) => cap([s * 0.035, 0.862, 0.236], [s * 0.038, 0.825, 0.238], 0.011, 0.002, "#ffffff", 0.003)))),
    brows("#3a3a52", 1.3, 0.017),
    kupingSerigala(),
    lay("body", "hair", 0.0115, ell([0, 0.66, -0.01], [0.175, 0.105, 0.125], WOLF, { k: 0.06 }), ell([0, 0.56, -0.005], [0.115, 0.11, 0.1], WOLF, { k: 0.06 }), ell([0, 0.64, 0.075], [0.085, 0.085, 0.06], "#cfcfe0", { k: 0.02 }), [-0.04, 0, 0.04].map((x) => cap([x, 0.65, 0.11], [x * 1.5, 0.57, 0.14], 0.03, 0.004, "#cfcfe0", 0.015))),
    lay("body", "cloth", 0.0105, ell([0, 0.47, 0], [0.12, 0.085, 0.105], "#4570d0"), tor([0, 0.53, 0], 0.102, 0.018, "#2f50a0")),
    fine(lay("body", "hair", 0.0095, line([[0, 0.49, -0.09], [0, 0.45, -0.2], [0, 0.52, -0.27], [0, 0.61, -0.29]], 0.03, 0.052, WOLF), cap([0, 0.61, -0.29], [0, 0.7, -0.28], 0.052, 0.006, "#cfcfe0", 0.02))),
    arms({ skin: WOLF, sleeve: null, thick: 1.55, claws: "#ffffff" }),
    legs({ skin: WOLF, pants: "#4570d0", short: true, shoe: "nyeker", thick: 1.2 }),
  ],
  gear: kupingSerigala(),
  eyes: eyes({ y: 0.975, z: 0.128, r: 0.04, iris: "#7a3a00", iris2: "#ffb000", white: "#ffe04a", lid: "#6a6a86", open: 0.5, tilt: -0.24, pupil: 0.24 }),
  shoulder: [0.165, 0.69, 0],
  scale: 1.1,
});

const penyihir: Figure = figure({
  layers: [
    head({ skin: "#b4d9a2", nose: 1.9, blush: "#8fbf80", jaw: 0.85 }),
    hair("panjang", "#c85ac8"),
    brows("#5a1a6a", -0.6, 0.008),
    robe("#46297a", 0.08, { sash: "#ffc93c", torn: 0.035, flare: 0.21 }),
    arms({ skin: "#b4d9a2", sleeve: "#46297a", long: "lebar", claws: "#5a1a6a" }),
    p.topiSihir("#3c2268", "#ffc93c"),
    p.tongkat(1, "#7dffe0"),
  ],
  gear: [p.topiSihir("#3c2268", "#ffc93c"), p.tongkat(-1, "#7dffe0")],
  eyes: eyes({ iris: "#4a1060", iris2: "#d040d0", lid: "#90b880", open: 0.6, tilt: -0.12 }),
  gait: "melayang",
});

const tulang = (s: -1 | 1) => [
  lay(arm_(s), "matte", 0.008, ball([s * 0.115, 0.698, 0], 0.033, BONE), cap([s * 0.115, 0.698, 0], [s * 0.19, 0.566, -0.012], 0.019, 0.019, BONE, 0.012), ball([s * 0.19, 0.566, -0.012], 0.027, BONE, 0.012), cap([s * 0.19, 0.566, -0.012], [s * 0.214, 0.445, 0.04], 0.019, 0.022, BONE, 0.012), ell([s * 0.217, 0.415, 0.05], [0.028, 0.032, 0.028], BONE), [-1, 0, 1].map((i) => cap([s * 0.217, 0.395, 0.05 + i * 0.018], [s * 0.198, 0.36, 0.058 + i * 0.022], 0.01, 0.008, BONE, 0.006))),
  lay(s < 0 ? "legL" : "legR", "matte", 0.008, cap([s * 0.066, 0.43, 0], [s * 0.082, 0.262, 0.018], 0.024, 0.02, BONE, 0.012), ball([s * 0.082, 0.262, 0.018], 0.032, BONE, 0.012), cap([s * 0.082, 0.262, 0.018], [s * 0.09, 0.09, 0], 0.02, 0.022, BONE, 0.012), ell([s * 0.096, 0.035, 0.035], [0.045, 0.03, 0.075], BONE)),
];

const tengkorak: Figure = figure({
  layers: [
    lay("head", "matte", 0.0085, ell([0, 0.97, -0.008], [0.178, 0.168, 0.168], BONE, { k: 0.04 }), ell([0, 0.885, 0.055], [0.105, 0.07, 0.095], BONE, { k: 0.05 }), [-1, 1].map((s) => cut(ell([s * 0.068, 0.952, 0.165], [0.05, 0.055, 0.075], "#1a0f24"), 0.014)), cut(cap([0, 0.905, 0.17], [0, 0.888, 0.16], 0.008, 0.018, "#1a0f24"), 0.006), cut(box([0, 0.838, 0.14], [0.072, 0.007, 0.06], 0.005, "#3a2c40"), 0.006), [-0.048, -0.016, 0.016, 0.048].map((x) => cut(box([x, 0.838, 0.15], [0.004, 0.026, 0.06], 0.002, "#5a4a6a"), 0.003)), cut(line([[0.07, 1.12, 0.09], [0.05, 1.075, 0.135], [0.075, 1.045, 0.142]], 0.006, 0.004, "#8a7a5a"), 0.004)),
    fine(lay("head", "glow", 0.0055, [-1, 1].map((s) => ball([s * 0.064, 0.95, 0.118], 0.02, "#7dffe0")))),
    lay("body", "matte", 0.008, cap([0, 0.47, -0.02], [0, 0.78, -0.01], 0.022, 0.02, BONE), [[0.69, 0.092], [0.635, 0.1], [0.58, 0.082]].map(([y = 0, r = 0]) => tor([0, y, 0], r, 0.0145, BONE, { rot: [0.12, 0, 0] })), cap([0, 0.69, 0.084], [0, 0.58, 0.08], 0.016, 0.014, BONE), cap([-0.1, 0.705, 0], [0.1, 0.705, 0], 0.018, 0.018, BONE), ell([0, 0.45, 0], [0.085, 0.05, 0.062], BONE), cut(ball([0, 0.45, 0.065], 0.022, "#8a7a5a"), 0.008)),
    tulang(-1),
    tulang(1),
    lay("head", "metal", 0.01, ell([0, 1.08, -0.02], [0.19, 0.105, 0.182], "#6a7090", { k: 0.01 }), cut(box([0, 0.96, 0], [0.4, 0.11, 0.4], 0.01, "#3a4060"), 0.008), tor([0, 1.073, -0.02], 0.183, 0.014, "#4a5270")),
    p.busur(-1, "#6a4a32"),
  ],
  gear: [fine(lay("body", "matte", 0.0075, [0.69, 0.635].map((y) => tor([0, y, 0], 0.112, 0.014, BONE, { rot: [0.12, 0, 0] }))))],
  shoulder: [0.115, 0.7, 0],
});

export const EROPA = { ksatria, pemanah, alkemis, pemburu, vampir, serigala, penyihir, tengkorak };
export const unused = [paint, PI];
