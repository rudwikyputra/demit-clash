/** Negeri Yokai: penjaga dan siluman Jepang. */
import { arm_, arms, brows, eyes, figure, fine, hair, head, lay, legs, mustache, PI, robe, torso } from "./kit.ts";
import { ball, box, cap, cut, ell, line, paint, skirt, tor } from "./shapes.ts";
import * as p from "./props.ts";
import type { Figure } from "./spec.ts";

const SKIN = "#d99a6c";
const SKIN_LIGHT = "#eeb892";
const HAIR = "#17101c";

const samurai: Figure = figure({
  layers: [
    head({ skin: SKIN, mouth: "datar", blush: null, jaw: 1.08 }),
    hair("cepak", HAIR),
    brows(HAIR, 1.05, 0.013),
    mustache(HAIR, 0.011),
    torso({ shirt: "#a8222e", pants: "#2c2641", belt: "#ffc93c", wide: 1.14 }),
    fine(lay("body", "gloss", 0.008, [0.578, 0.624, 0.67].map((y) => tor([0, y, 0], 0.103, 0.008, "#ffc93c")))),
    fine(lay("body", "gloss", 0.009, [-1, 1].map((s) => box([s * 0.158, 0.705, 0], [0.05, 0.022, 0.075], 0.018, "#7d1a26", { rot: [0, 0, s * -0.42] })))),
    fine(lay("body", "gloss", 0.009, [-1, 1].map((s) => box([s * 0.062, 0.46, 0.095], [0.052, 0.062, 0.014], 0.012, "#7d1a26", { rot: [-0.14, s * 0.25, 0] })))),
    arms({ skin: SKIN, sleeve: "#2c2641", long: "panjang" }),
    legs({ skin: SKIN, pants: "#2c2641", shoe: "sepatu", color: "#3a1a1e", thick: 1.08 }),
    p.kabuto(),
    p.pedang(1),
  ],
  gear: [p.kabuto(), p.pedang(-1)],
  eyes: eyes({ open: 0.55, tilt: -0.12 }),
  scale: 1.06,
});

const ninja: Figure = figure({
  layers: [
    head({ skin: SKIN_LIGHT, mouth: "kosong", ears: "kosong", blush: null }),
    brows(HAIR, 0.9, 0.011),
    torso({ shirt: "#2c2a4a", pants: "#2c2a4a", belt: "#df3f3c", wide: 0.94 }),
    fine(lay("body", "cloth", 0.008, [-1, 1].map((s) => line([[s * 0.08, 0.715, 0.05], [0, 0.62, 0.1], [-s * 0.05, 0.56, 0.095]], 0.011, 0.011, "#4a466e")))),
    arms({ skin: SKIN_LIGHT, sleeve: "#2c2a4a", long: "panjang", thick: 0.92, glove: "#1e1b33" }),
    legs({ skin: SKIN_LIGHT, pants: "#2c2a4a", shoe: "sepatu", color: "#1e1b33", thick: 0.95 }),
    p.hoodNinja("#2c2a4a"),
    p.kunai(1),
    p.kunai(-1),
  ],
  gear: [p.hoodNinja("#2c2a4a"), fine(lay("body", "metal", 0.0065, cap([0.14, 0.78, -0.13], [-0.1, 0.46, -0.13], 0.018, 0.018, "#aab4d0"), cap([0.14, 0.78, -0.13], [0.17, 0.82, -0.13], 0.024, 0.024, "#2c2641")))],
  eyes: eyes({ open: 0.6, tilt: -0.14, iris: "#1c2a4a", iris2: "#5a7ac0" }),
  scale: 0.96,
});

const rambutMiko = () => [...hair("panjang", HAIR)];

const miko: Figure = figure({
  layers: [
    head({ skin: SKIN_LIGHT, mouth: "senyum", jaw: 0.88 }),
    rambutMiko(),
    brows(HAIR, -0.2, 0.006),
    lay("body", "cloth", 0.01, cap([0, 0.56, 0], [0, 0.665, 0], 0.096, 0.096, "#fbf7ea", 0.04), ell([0, 0.672, -0.004], [0.132, 0.052, 0.086], "#fbf7ea", { k: 0.04 })),
    lay("body", "cloth", 0.0105, skirt(0.565, 0.16, 0.1, 0.175, 11, 0.85, "#c8372d", 0.03, 0.004)),
    fine(lay("body", "cloth", 0.007, tor([0, 0.562, 0], 0.098, 0.016, "#8a1f1c"), [-1, 1].map((s) => line([[s * 0.06, 0.72, 0.06], [s * 0.012, 0.64, 0.1], [-s * 0.012, 0.59, 0.1]], 0.01, 0.01, "#c8372d")))),
    arms({ skin: SKIN_LIGHT, sleeve: "#fbf7ea", long: "lebar" }),
    legs({ skin: SKIN_LIGHT, pants: null, shoe: "sandal", color: "#8a5529", stub: true }),
    p.pitaMiko(),
    p.busur(-1, "#b0242f"),
  ],
  gear: [p.pitaMiko(), p.busur(1, "#b0242f")],
  eyes: eyes({ iris: "#3a1a0c", iris2: "#c0602a" }),
});

const gelung = () => [
  lay("head", "hair", 0.0095, ell([0, 1.04, -0.035], [0.182, 0.118, 0.168], HAIR, { k: 0.02 }), cut(ell([0, 0.94, 0.16], [0.16, 0.14, 0.13], HAIR), 0.02), cap([0, 1.14, -0.07], [0, 1.2, 0.03], 0.038, 0.046, HAIR, 0.015)),
  fine(lay("head", "cloth", 0.0065, tor([0, 1.155, -0.04], 0.038, 0.012, "#fbf7ea", { rot: [1.0, 0, 0] }))),
];

const sumo: Figure = figure({
  layers: [
    head({ skin: SKIN_LIGHT, mouth: "datar", jaw: 1.28, blush: "#e0606a" }),
    gelung(),
    brows(HAIR, 0.85, 0.013),
    lay("body", "skin", 0.0125, ell([0, 0.55, 0.012], [0.19, 0.155, 0.16], SKIN_LIGHT, { k: 0.07 }), ell([0, 0.66, 0], [0.175, 0.085, 0.115], SKIN_LIGHT, { k: 0.07 }), [-1, 1].map((s) => ell([s * 0.075, 0.65, 0.07], [0.075, 0.045, 0.05], SKIN_LIGHT, { k: 0.02 })), ball([0, 0.55, 0.176], 0.011, "#a9704a", 0.008)),
    lay("body", "cloth", 0.01, tor([0, 0.47, 0.012], 0.16, 0.044, "#3a3a8a"), box([0, 0.4, 0.155], [0.05, 0.085, 0.022], 0.018, "#3a3a8a", { rot: [-0.1, 0, 0] }), ell([0, 0.44, 0], [0.165, 0.065, 0.14], "#3a3a8a")),
    arms({ skin: SKIN_LIGHT, sleeve: null, thick: 1.75 }),
    legs({ skin: SKIN_LIGHT, pants: null, shoe: "nyeker", thick: 1.65 }),
  ],
  gear: gelung(),
  eyes: eyes({ r: 0.038, open: 0.45, tilt: -0.1 }),
  shoulder: [0.16, 0.68, 0],
  scale: 1.18,
});

const tandukOni = () => p.tanduk("#f1e3bd", 1.05);

const oni: Figure = figure({
  layers: [
    head({ skin: "#d9443c", ears: "lancip", mouth: "taring", nose: 1.6, blush: null, jaw: 1.18 }),
    hair("kribo", "#2a1b30"),
    brows("#2a0d10", 1.4, 0.018),
    tandukOni(),
    lay("body", "skin", 0.0115, ell([0, 0.655, -0.005], [0.17, 0.095, 0.115], "#d9443c", { k: 0.06 }), ell([0, 0.56, 0.005], [0.13, 0.115, 0.11], "#d9443c", { k: 0.06 }), [-1, 1].map((s) => ell([s * 0.062, 0.645, 0.075], [0.065, 0.04, 0.045], "#e0564c", { k: 0.02 }))),
    lay("body", "cloth", 0.0105, ell([0, 0.47, 0], [0.135, 0.078, 0.118], "#f2c33d"), skirt(0.5, 0.33, 0.13, 0.17, 6, 0.85, "#f2c33d", 0.02, 0.035), [0.3, 1.4, 2.5, 3.6, 4.7, 5.8].map((a) => paint(ell([Math.cos(a) * 0.15, 0.42, Math.sin(a) * 0.13], [0.018, 0.085, 0.045], "#2a1b10", { rot: [0, -a, 0.3] }), 0.008))),
    fine(lay("body", "leather", 0.008, tor([0, 0.5, 0], 0.13, 0.018, "#5a2c18"))),
    arms({ skin: "#d9443c", sleeve: null, thick: 1.45, claws: "#f1e3bd" }),
    legs({ skin: "#d9443c", pants: null, shoe: "nyeker", thick: 1.35 }),
    p.gada(1),
  ],
  gear: [tandukOni(), p.gada(-1)],
  eyes: eyes({ r: 0.042, iris: "#3a0806", iris2: "#d06010", white: "#ffe04a", lid: "#b8322c", open: 0.5, tilt: -0.26 }),
  shoulder: [0.165, 0.69, 0],
  scale: 1.16,
});

const FOX = "#e8872e";
const kupingRubah = () => p.kuping(FOX, "#fff2e0", 0.11, 0.21);
const ekor = () => [
  lay("body", "hair", 0.0115, ([[-1, 0.66], [0, 0.82], [1, 0.66]] as const).map(([s, y]) => [line([[0, 0.48, -0.09], [s * 0.12, 0.47, -0.19], [s * 0.21, y - 0.05, -0.2], [s * 0.2, y + 0.07, -0.19]], 0.035, 0.062, FOX), cap([s * 0.2, y + 0.07, -0.19], [s * 0.17, y + 0.16, -0.17], 0.062, 0.006, "#fff6e8", 0.02)]).flat()),
];

const kitsune: Figure = figure({
  layers: [
    lay("head", "hair", 0.0095, ell([0, 0.96, -0.005], [0.182, 0.165, 0.162], FOX, { k: 0.05 }), [-1, 1].map((s) => cap([s * 0.13, 0.9, 0.03], [s * 0.26, 0.87, 0], 0.062, 0.006, FOX, 0.03)), ell([0, 0.885, 0.07], [0.11, 0.075, 0.1], "#fff6e8", { k: 0.03 }), cap([0, 0.905, 0.13], [0, 0.892, 0.235], 0.055, 0.022, "#fff6e8", 0.03), [-1, 1].map((s) => [paint(ell([s * 0.11, 0.89, 0.11], [0.065, 0.05, 0.075], "#fff6e8"), 0.02), paint(ell([s * 0.078, 1.045, 0.15], [0.026, 0.016, 0.05], "#c3173c", { rot: [0, 0, s * 0.45] }), 0.006)]).flat(), cut(line([[-0.05, 0.86, 0.17], [0, 0.85, 0.2], [0.05, 0.86, 0.17]], 0.007, 0.007, "#5a1720"), 0.006)),
    fine(lay("head", "gloss", 0.0055, ball([0, 0.908, 0.256], 0.022, "#2a1b30"))),
    kupingRubah(),
    robe("#fff2e0", 0.2, { sash: "#c3173c", torn: 0.008, flare: 0.16 }),
    ekor(),
    arms({ skin: FOX, sleeve: "#fff2e0", long: "lebar", thick: 0.95, glove: "#3a2030" }),
    legs({ skin: FOX, pants: null, shoe: "nyeker", stub: true }),
    p.bolaSihir(1, "#ffb45a"),
  ],
  gear: [kupingRubah(), ekor()],
  eyes: eyes({ y: 0.975, z: 0.128, iris: "#8a3a06", iris2: "#ffc020", lid: "#d07424", open: 0.55, tilt: -0.22, pupil: 0.22 }),
  scale: 0.98,
});

const kristal = () => [fine(lay("head", "glow", 0.0065, ([[-0.11, 1.12, 0.055], [0, 1.15, 0.085], [0.11, 1.12, 0.055]] as const).map(([x, y, size]) => cap([x, y, 0.02], [x * 1.45, y + size * 1.25, 0.005], size * 0.34, 0.003, "#8fd8ff", 0.006))))];

const yuki: Figure = figure({
  layers: [
    head({ skin: "#e6f1fa", mouth: "senyum", blush: "#a8c8f0", jaw: 0.85 }),
    hair("panjang", "#a9d8f2"),
    brows("#4a6a9a", -0.35, 0.006),
    kristal(),
    robe("#e6f6ff", 0.05, { sash: "#4f98d0", torn: 0.04, flare: 0.2 }),
    fine(lay("body", "cloth", 0.007, [-1, 1].map((s) => line([[s * 0.06, 0.72, 0.06], [s * 0.012, 0.63, 0.104], [-s * 0.012, 0.57, 0.108]], 0.011, 0.011, "#4f98d0")))),
    arms({ skin: "#e6f1fa", sleeve: "#e6f6ff", long: "lebar", claws: "#8fd8ff" }),
    fine(lay(arm_(1), "glow", 0.0065, cap([0.222, 0.3, 0.08], [0.222, 0.5, 0.12], 0.004, 0.034, "#8fd8ff", 0.006), cap([0.222, 0.5, 0.12], [0.222, 0.57, 0.135], 0.034, 0.003, "#cfefff", 0.006))),
  ],
  gear: kristal(),
  eyes: eyes({ iris: "#0a4a7a", iris2: "#3ab0e8", lid: "#b8d4ec", open: 0.55 }),
  gait: "melayang",
});

const tempurung = () => [
  lay("body", "leather", 0.01, ell([0, 0.6, -0.11], [0.155, 0.165, 0.092], "#4f7a3a"), tor([0, 0.6, -0.085], 0.15, 0.022, "#d9c48f", { rot: [PI / 2, 0, 0] }), ([[0, 0.6], [-0.075, 0.66], [0.075, 0.66], [-0.075, 0.54], [0.075, 0.54], [0, 0.73], [0, 0.47]] as const).map(([x, y]) => paint(tor([x, y, -0.2], 0.036, 0.008, "#35572a", { rot: [PI / 2, 0, 0] }), 0.004))),
];

const kappa: Figure = figure({
  layers: [
    lay("head", "skin", 0.0095, ell([0, 0.95, 0], [0.19, 0.17, 0.17], "#6fbf5a", { k: 0.05 }), ell([0, 0.88, 0.05], [0.13, 0.08, 0.11], "#6fbf5a", { k: 0.07 }), [-1, 1].map((s) => paint(ell([s * 0.11, 0.9, 0.13], [0.04, 0.03, 0.05], "#4f9a42"), 0.03))),
    lay("head", "gloss", 0.0075, ell([0, 0.892, 0.175], [0.068, 0.03, 0.062], "#f2c33d"), ell([0, 0.864, 0.165], [0.05, 0.018, 0.048], "#d9a51f", { k: 0.006 }), [-1, 1].map((s) => cut(ball([s * 0.02, 0.913, 0.226], 0.006, "#8a6a10"), 0.004))),
    brows("#2f5a32", 0.1, 0.008),
    lay("head", "hair", 0.0085, Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * PI * 2;
      return cap([Math.cos(a) * 0.075, 1.125, Math.sin(a) * 0.072 - 0.015], [Math.cos(a) * 0.19, 1.065, Math.sin(a) * 0.18 - 0.015], 0.036, 0.005, i % 2 ? "#2f5a32" : "#3f7240", 0.012);
    })),
    fine(lay("head", "gloss", 0.0075, ell([0, 1.128, -0.015], [0.095, 0.022, 0.09], "#a8ecff"), tor([0, 1.132, -0.015], 0.092, 0.013, "#d9c48f"))),
    lay("body", "skin", 0.01, cap([0, 0.54, 0], [0, 0.665, 0], 0.1, 0.092, "#6fbf5a", 0.04), ell([0, 0.672, 0], [0.12, 0.05, 0.078], "#6fbf5a", { k: 0.04 }), ell([0, 0.47, 0], [0.11, 0.08, 0.098], "#6fbf5a", { k: 0.04 })),
    lay("body", "skin", 0.0095, ell([0, 0.575, 0.064], [0.078, 0.115, 0.048], "#e8dc9a"), [0.535, 0.58, 0.625].map((y) => cut(line([[-0.075, y, 0.1], [0, y - 0.006, 0.118], [0.075, y, 0.1]], 0.004, 0.004, "#b4a45a"), 0.004))),
    tempurung(),
    arms({ skin: "#6fbf5a", sleeve: null, claws: "#e8dc9a" }),
    legs({ skin: "#6fbf5a", pants: null, shoe: "nyeker", thick: 1.15 }),
    p.bolaSihir(1, "#7ae0ff"),
  ],
  gear: tempurung(),
  eyes: eyes({ y: 0.965, z: 0.13, r: 0.053, gap: 0.08, iris2: "#c08a20" }),
  scale: 0.98,
});

export const JEPANG = { samurai, ninja, miko, sumo, oni, kitsune, yuki, kappa };
export const unused = [cap, ball];
