/** Dua penghasil power mode adventure: Mbok Jamu (penjaga) dan Jenglot (hantu). Rancangan asli, dipahat kayak karakter lain. */
import { arms, brows, eyes, figure, fine, hair, head, lay, legs, robe } from "../three/clay/kit.ts";
import { ball, cap, cyl, ell, line, skirt, tor, type Prim } from "../three/clay/shapes.ts";
import * as p from "../three/clay/props.ts";
import type { ProducerKind } from "../../engine/adventure/guards.ts";
import type { Figure } from "../three/clay/spec.ts";

const HAIR = "#2a1a1e";

/** Botol jamu di dalam bakul: badan kaca, isi warna rempah, tutup daun. */
function botol(x: number, z: number, y: number, color: string): Prim[] {
  return [cyl([x, y, z], 0.03, 0.075, 0.012, color), cap([x, y + 0.08, z], [x, y + 0.125, z], 0.018, 0.013, color, 0.02), ball([x, y + 0.145, z], 0.019, "#5f9a3c", 0.006)];
}

const bakul = () => [
  fine(lay("body", "matte", 0.0095, cyl([0, 0.61, -0.205], 0.115, 0.075, 0.02, "#c08a48"), tor([0, 0.685, -0.205], 0.108, 0.018, "#8a5a28"), tor([0, 0.6, -0.205], 0.117, 0.01, "#e0b06a"), tor([0, 0.55, -0.205], 0.112, 0.01, "#8a5a28"))),
  fine(lay("body", "gloss", 0.0075, botol(-0.065, -0.22, 0.735, "#f2b21e"), botol(0.005, -0.25, 0.75, "#d9601e"), botol(0.07, -0.21, 0.735, "#7a3f1c"), botol(-0.01, -0.175, 0.73, "#f6d868"))),
  // selendang yang nahan bakulnya
  fine(lay("body", "cloth", 0.008, line([[0.115, 0.7, 0.04], [0.02, 0.62, 0.112], [-0.1, 0.55, 0.07], [-0.12, 0.56, -0.1]], 0.026, 0.03, "#c8372d"), line([[0.115, 0.7, 0.03], [0.1, 0.68, -0.1]], 0.026, 0.028, "#c8372d"))),
];

const jamu: Figure = figure({
  layers: [
    head({ skin: "#d39a6c", mouth: "nyengir", blush: "#e0606a", jaw: 1.05 }),
    hair("sanggul", HAIR),
    brows(HAIR, -0.35, 0.009),
    fine(lay("head", "gloss", 0.0055, [-1, 1].map((s) => ball([s * 0.19, 0.872, 0.004], 0.016, "#ffc93c")))),
    fine(lay("head", "cloth", 0.0055, Array.from({ length: 5 }, (_, i) => ball([0.14 + Math.cos(i * 1.257) * 0.03, 1.075 + Math.sin(i * 1.257) * 0.03, -0.1], 0.026, "#fff6e0", 0.004)))),
    // kebaya hijau, kain batik cokelat
    lay("body", "cloth", 0.0115, cap([0, 0.56, 0], [0, 0.665, 0], 0.096, 0.094, "#1f9a78", 0.04), ell([0, 0.672, -0.004], [0.13, 0.052, 0.084], "#1f9a78", { k: 0.04 }), skirt(0.6, 0.47, 0.1, 0.135, 7, 0.9, "#1f9a78", 0.02, 0.004)),
    lay("body", "cloth", 0.0115, skirt(0.5, 0.13, 0.108, 0.135, 5, 0.88, "#7a4522", 0.03, 0.002)),
    fine(lay("body", "cloth", 0.006, Array.from({ length: 22 }, (_, i) => {
      const y = 0.17 + ((i * 0.618) % 1) * 0.27;
      const a = i * 2.4;
      const r = 0.108 + Math.max(0, 0.5 - y) * 0.07;
      return ell([Math.cos(a) * r, y, Math.sin(a) * r * 0.9], [0.019, 0.013, 0.019], i % 2 ? "#f2cf8a" : "#e09a3a", { k: 0.002 });
    }))),
    fine(lay("body", "gloss", 0.005, [0.6, 0.645, 0.69].map((y) => ball([0, y, 0.098], 0.01, "#ffd34d")))),
    arms({ skin: "#d39a6c", sleeve: "#1f9a78", long: "panjang" }),
    legs({ skin: "#d39a6c", pants: null, shoe: "sandal", color: "#8a4a1e", stub: true }),
    // segelas jamu kunyit di tangan kanan
    fine(lay("armR", "gloss", 0.0065, cyl([0.22, 0.42, 0.115], 0.034, 0.048, 0.01, "#ffc21e"), tor([0.22, 0.468, 0.115], 0.031, 0.007, "#fff6d0"))),
  ],
  // bakulnya ikut dibawa kalau dia dilebur ke karakter lain
  gear: bakul(),
  eyes: eyes({ r: 0.05, open: 0.7, iris2: "#8a5a22" }),
  scale: 0.96,
});

const KULIT = "#8a6248";
/** kalung jimat: nempel di dada siapa aja yang nyatu sama Jenglot */
const jimat = () => fine(lay("body", "gloss", 0.006, Array.from({ length: 7 }, (_, i) => ball([Math.cos(0.45 + i * 0.375) * 0.088, 0.655 - Math.sin(0.45 + i * 0.375) * 0.05, 0.085], 0.014, i % 2 ? "#e8463c" : "#ffd34d", 0.003))));
const jenglot: Figure = figure({
  layers: [
    head({ skin: KULIT, mouth: "taring", blush: null, jaw: 0.82, nose: 0.8, ears: "lancip" }),
    hair("panjang", "#4a3f52", "#6a5a74"),
    brows("#2a1f30", 1.2, 0.012),
    robe("#3a2a4a", 0.2, { sash: "#d9a02a", torn: 0.06, flare: 0.16, wide: 0.92 }),
    arms({ skin: KULIT, sleeve: null, thick: 0.78, claws: "#fff2c8" }),
    legs({ skin: KULIT, pants: null, shoe: "nyeker", thick: 0.8 }),
    p.bolaSihir(-1, "#c98aff"),
  ],
  gear: [jimat(), p.bolaSihir(1, "#c98aff")],
  eyes: eyes({ r: 0.062, gap: 0.08, iris: "#7a1a08", iris2: "#ff8a1e", white: "#ffe98a", pupil: 0.24, lid: "#6a4a38", open: 0.8, tilt: -0.1 }),
  scale: 0.8,
});

export const POWER_CAST: Record<ProducerKind, Figure> = { jamu, jenglot };
