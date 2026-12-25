/** Penjaga kampung: orang-orang Nusantara. */
import { arm_, arms, beard, brows, eyes, figure, fine, hair, head, lay, legs, mustache, PI, torso } from "./kit.ts";
import { ball, box, cap, ell, line, skirt, tor } from "./shapes.ts";
import * as p from "./props.ts";
import type { Figure } from "./spec.ts";

export const SKIN = "#c98a5e";
export const SKIN_LIGHT = "#e2a97c";
export const SKIN_DARK = "#9c5d3a";
const HAIR = "#241419";

const handuk = () => fine(lay("body", "cloth", 0.008, tor([0, 0.728, 0.004], 0.085, 0.022, "#f4f1ff", { rot: [0.12, 0, 0] }), box([-0.062, 0.655, 0.092], [0.028, 0.068, 0.012], 0.01, "#f4f1ff", { rot: [-0.14, 0, 0.06] })));
const sarungSelempang = (color: string) => fine(lay("body", "cloth", 0.008, line([[0.115, 0.69, 0.05], [0.02, 0.62, 0.108], [-0.09, 0.54, 0.08]], 0.028, 0.032, color), line([[0.115, 0.69, 0.04], [0.02, 0.6, -0.11], [-0.09, 0.54, -0.07]], 0.028, 0.032, color)));

const hansip: Figure = figure({
  layers: [
    head({ skin: SKIN }),
    hair("tipis", HAIR),
    brows(HAIR, 0.5, 0.012),
    mustache(HAIR, 0.02),
    torso({ shirt: "#5f8a3c", pants: "#2e3350", belt: "#5a3a1e", buttons: "#ffc93c", collar: "#4f7732" }),
    fine(lay("body", "cloth", 0.007, [-1, 1].map((s) => box([s * 0.056, 0.628, 0.092], [0.028, 0.022, 0.008], 0.005, "#4f7732")), box([0.056, 0.668, 0.092], [0.02, 0.008, 0.006], 0.003, "#ffc93c"))),
    arms({ skin: SKIN, sleeve: "#5f8a3c" }),
    legs({ skin: SKIN, pants: "#2e3350", shoe: "sepatu", color: "#2b2024" }),
    p.helm("#6f9a44", "#3f6f28"),
    p.pentungan(1),
    p.tutupPanci(-1),
  ],
  gear: [p.helm("#6f9a44", "#3f6f28"), fine(lay("body", "metal", 0.0085, ell([0, 0.62, -0.125], [0.135, 0.135, 0.022], "#c9d2e6"), tor([0, 0.62, -0.13], 0.13, 0.013, "#7d869f", { rot: [PI / 2, 0, 0] })))],
  eyes: eyes(),
});

const bocah: Figure = figure({
  layers: [
    head({ skin: SKIN_LIGHT, freckles: true, jaw: 0.9 }),
    hair("tipis", HAIR),
    brows(HAIR, 0.3),
    torso({ shirt: "#f2b32c", pants: "#c8372d", collar: "#fff1d6" }),
    fine(lay("body", "cloth", 0.0075, [0.6, 0.65].map((y) => tor([0, y, 0], 0.092, 0.0075, "#c8372d")))),
    arms({ skin: SKIN_LIGHT, sleeve: "#f2b32c", thick: 0.92 }),
    legs({ skin: SKIN_LIGHT, pants: "#c8372d", short: true, shoe: "sandal", color: "#2f7fd0" }),
    p.topi("#c8372d"),
    p.katapel(1),
  ],
  gear: [p.topi("#c8372d"), p.katapel(-1)],
  eyes: eyes({ r: 0.054 }),
  scale: 0.9,
});

const emak: Figure = figure({
  layers: [
    head({ skin: SKIN_LIGHT, blush: "#e0606a" }),
    hair("sanggul", HAIR),
    brows(HAIR, 0.85, 0.0095),
    fine(lay("head", "metal", 0.0055, [-1, 1].map((s) => ball([s * 0.19, 0.872, 0.004], 0.017, "#ffc93c")))),
    lay("body", "cloth", 0.0115, cap([0, 0.56, 0], [0, 0.665, 0], 0.096, 0.094, "#a3479c", 0.04), ell([0, 0.672, -0.004], [0.13, 0.052, 0.084], "#a3479c", { k: 0.04 }), skirt(0.58, 0.2, 0.102, 0.2, 7, 0.88, "#a3479c", 0.03, 0.006)),
    fine(lay("body", "cloth", 0.0055, Array.from({ length: 34 }, (_, i) => {
      const y = 0.235 + ((i * 0.618) % 1) * 0.42;
      const a = i * 2.4 + Math.sin(i * 12.9) * 1.7;
      const r = 0.098 + Math.max(0, 0.58 - y) * 0.27;
      return ball([Math.cos(a) * r, y, Math.sin(a) * r * 0.9], 0.016, i % 3 ? "#ffd9ec" : "#ffd34d", 0.002);
    }))),
    fine(lay("body", "cloth", 0.008, tor([0, 0.732, 0], 0.062, 0.016, "#7a2f75", { rot: [0.1, 0, 0] }))),
    arms({ skin: SKIN_LIGHT, sleeve: "#a3479c", thick: 1.05 }),
    legs({ skin: SKIN_LIGHT, pants: null, shoe: "sandal", color: "#2a9c85", stub: true }),
    p.rol(),
    p.sapu(1),
  ],
  gear: [p.rol(), p.sapu(-1)],
  eyes: eyes({ open: 0.7 }),
});

const ustaz: Figure = figure({
  layers: [
    head({ skin: SKIN_DARK, mouth: "senyum", blush: null }),
    hair("cepak", "#3a2c30"),
    beard("#4a3a3e"),
    mustache("#4a3a3e", 0.015),
    brows("#3a2c30", -0.4, 0.012),
    robe_("#fbf7ea", 0.2),
    fine(lay("body", "cloth", 0.008, line([[0.1, 0.71, 0.05], [0.07, 0.64, 0.1], [0.072, 0.5, 0.125], [0.078, 0.36, 0.14]], 0.022, 0.028, "#2a9c85"), line([[-0.1, 0.71, 0.05], [-0.07, 0.64, 0.1], [-0.072, 0.5, 0.125], [-0.078, 0.36, 0.14]], 0.022, 0.028, "#2a9c85"))),
    arms({ skin: SKIN_DARK, sleeve: "#fbf7ea", long: "panjang" }),
    legs({ skin: SKIN_DARK, pants: "#e9e2cd", shoe: "sandal", color: "#6a4422", stub: true }),
    p.peci(),
    p.tasbih(1),
  ],
  gear: [p.peci(), p.tasbih(-1)],
  eyes: eyes({ open: 0.55, iris2: "#7a4a22" }),
});

function robe_(color: string, hem: number) {
  return lay("body", "cloth", 0.0115, cap([0, 0.56, 0], [0, 0.665, 0], 0.095, 0.094, color, 0.04), ell([0, 0.672, -0.004], [0.13, 0.052, 0.084], color, { k: 0.04 }), skirt(0.58, hem, 0.1, 0.155, 6, 0.85, color, 0.03, 0.002));
}

const bakso: Figure = figure({
  layers: [
    head({ skin: SKIN_DARK, nose: 1.2 }),
    hair("tipis", HAIR),
    brows(HAIR, -0.2),
    mustache(HAIR, 0.012),
    torso({ shirt: "#3f6cc4", pants: "#2e2b40", belt: "#5a3a1e", wide: 1.08 }),
    fine(lay("body", "cloth", 0.008, box([0, 0.54, 0.108], [0.082, 0.12, 0.01], 0.012, "#e2b45c", { rot: [-0.05, 0, 0] }), box([0, 0.5, 0.122], [0.05, 0.035, 0.006], 0.006, "#c4953f"))),
    handuk(),
    arms({ skin: SKIN_DARK, sleeve: "#3f6cc4" }),
    legs({ skin: SKIN_DARK, pants: "#2e2b40", shoe: "sandal", color: "#8a5529" }),
    p.topi("#f3ecdc", "#c8372d"),
    p.sendokSup(1),
    p.mangkok(-1),
  ],
  gear: [handuk(), fine(lay("body", "gloss", 0.008, ell([0, 0.6, -0.16], [0.11, 0.085, 0.09], "#fbf7ea"), tor([0, 0.64, -0.16], 0.1, 0.012, "#df3f3c"))), p.sendokSup(-1)],
  eyes: eyes({ r: 0.046 }),
});

const silat: Figure = figure({
  layers: [
    head({ skin: SKIN, mouth: "datar", blush: null }),
    hair("kuncir", "#170f16"),
    brows("#170f16", 1.15, 0.0125),
    torso({ shirt: "#2b2638", pants: "#2b2638" }),
    fine(lay("body", "cloth", 0.008, [-1, 1].map((s) => line([[s * 0.075, 0.715, 0.055], [s * 0.02, 0.62, 0.1], [-s * 0.02, 0.56, 0.1]], 0.012, 0.012, "#ffc93c")), tor([0, 0.54, 0], 0.096, 0.028, "#df3f3c"), line([[0.05, 0.54, 0.11], [0.09, 0.47, 0.125], [0.1, 0.39, 0.125]], 0.024, 0.03, "#df3f3c"))),
    arms({ skin: SKIN, sleeve: "#2b2638", long: "lebar", thick: 0.95 }),
    legs({ skin: SKIN, pants: "#2b2638", shoe: "nyeker", thick: 1.08 }),
    p.ikat("#df3f3c"),
  ],
  gear: [p.ikat("#df3f3c")],
  eyes: eyes({ open: 0.6, tilt: -0.14 }),
});

const pakrt: Figure = figure({
  layers: [
    head({ skin: SKIN, jaw: 1.1, nose: 1.2 }),
    hair("tipis", "#57464a"),
    brows("#57464a", -0.15, 0.012),
    mustache("#3a2a30", 0.022),
    torso({ shirt: "#e2b96e", pants: "#3f4a6e", belt: "#2b2024", buttons: "#8a5529", collar: "#c99a52", wide: 1.14 }),
    fine(lay("body", "cloth", 0.007, [-1, 1].map((s) => box([s * 0.062, 0.628, 0.1], [0.03, 0.024, 0.008], 0.005, "#c99a52")))),
    arms({ skin: SKIN, sleeve: "#e2b96e" }),
    legs({ skin: SKIN, pants: "#3f4a6e", shoe: "sepatu", color: "#2b2024" }),
    p.peci("#2a2026"),
    p.toa(1),
  ],
  gear: [p.peci("#2a2026"), p.toa(-1)],
  eyes: eyes({ r: 0.044, open: 0.6 }),
});

const sate: Figure = figure({
  layers: [
    head({ skin: SKIN_DARK }),
    hair("tipis", HAIR),
    brows(HAIR, 0.2),
    torso({ shirt: "#f4f1ff", pants: "#2e2b40", wide: 1.04 }),
    fine(lay("body", "cloth", 0.0065, [0.585, 0.64].map((y) => tor([0, y, 0], 0.096, 0.01, "#c3173c")))),
    handuk(),
    sarungSelempang("#2a7c6a"),
    arms({ skin: SKIN_DARK, sleeve: "#f4f1ff" }),
    legs({ skin: SKIN_DARK, pants: "#2e2b40", short: true, shoe: "sandal", color: "#8a5529" }),
    p.ikat("#2a2026", { tail: false }),
    p.sate(1),
    fine(lay(arm_(-1), "matte", 0.0065, box([-0.225, 0.4, 0.12], [0.065, 0.008, 0.05], 0.008, "#d9b469", { rot: [0.2, 0, 0] }))),
  ],
  gear: [sarungSelempang("#c3173c"), p.sate(-1)],
  eyes: eyes(),
});

export const KAMPUNG = { hansip, bocah, emak, ustaz, bakso, silat, pakrt, sate };
