/**
 * Atribut kenaikan: dipasang di atas karakter mana aja, jadi naik level dan fusion langsung keliatan.
 * Level karakter = perlengkapan di badan (selempang, pelindung bahu, jubah, permata).
 * Evolusi fusion = sayap dan cahaya di punggung.
 */
import type { Side } from "../../../engine/types.ts";
import { arm_, BOTH, figure, fine, lay, PI } from "./kit.ts";
import { ball, box, cap, cut, cyl, ell, line, type Prim, tor } from "./shapes.ts";
import type { Figure } from "./spec.ts";
import { type Piece, pieceName, PIECES } from "./trim.ts";

interface Palette {
  cloth: string;
  dark: string;
  metal: string;
  gem: string;
  glow: string;
  feather: string;
}

const LOOK: Record<Side, Palette> = {
  penjaga: { cloth: "#d8342c", dark: "#8a1a1c", metal: "#ffcf4a", gem: "#ff5a3c", glow: "#ffd34d", feather: "#fff0b0" },
  hantu: { cloth: "#6a2fc0", dark: "#34146a", metal: "#d9d2f4", gem: "#5dffb0", glow: "#c07bff", feather: "#8a5ae0" },
};


function selempang(c: Palette) {
  return [
    fine(lay("body", "cloth", 0.008, line([[0.115, 0.7, 0.03], [0.05, 0.63, 0.108], [-0.045, 0.56, 0.112], [-0.115, 0.49, 0.05]], 0.03, 0.03, c.cloth), line([[0.115, 0.7, 0.02], [0.04, 0.63, -0.1], [-0.06, 0.55, -0.105], [-0.115, 0.49, 0.04]], 0.028, 0.028, c.cloth))),
    fine(lay("body", "metal", 0.0065, cyl([0.0, 0.6, 0.13], 0.036, 0.01, 0.005, c.metal, { rot: [PI / 2, 0, 0] }), tor([0, 0.545, 0], 0.11, 0.016, c.metal))),
    fine(lay("body", "glow", 0.0055, ball([0, 0.6, 0.143], 0.017, c.gem))),
  ];
}

function bahu(c: Palette) {
  return BOTH.flatMap((s) => [
    fine(lay(arm_(s), "metal", 0.0085, ell([s * 0.145, 0.715, 0], [0.085, 0.062, 0.092], c.metal, { rot: [0, 0, s * -0.45] }), cut(ell([s * 0.13, 0.655, 0], [0.085, 0.05, 0.095], c.dark), 0.006), tor([s * 0.16, 0.695, 0], 0.074, 0.011, c.dark, { rot: [0, 0, s * -0.45] }))),
    fine(lay(arm_(s), "metal", 0.0065, [-1, 0, 1].map((i) => cap([s * 0.185, 0.755, i * 0.045], [s * 0.255, 0.815 - Math.abs(i) * 0.02, i * 0.06], 0.02, 0.003, c.metal, 0.006)))),
  ]);
}

function jubah(c: Palette) {
  const folds: Prim[] = [-2, -1, 0, 1, 2].map((i) => line([[i * 0.05, 0.715, -0.085], [i * 0.075, 0.5, -0.165], [i * 0.1, 0.27, -0.215], [i * 0.115, 0.14, -0.27]], 0.036, 0.047, i % 2 ? c.dark : c.cloth, 0.03));
  return [
    lay("body", "cloth", 0.0115, folds),
    fine(lay("body", "metal", 0.007, line([[-0.12, 0.725, 0.02], [0, 0.735, 0.082], [0.12, 0.725, 0.02]], 0.015, 0.015, c.metal))),
  ];
}

function permata(c: Palette) {
  // melayang di atas kepala, jadi nggak nabrak topi siapa pun
  return [
    fine(lay("head", "glow", 0.0075, cap([0, 1.365, 0], [0, 1.44, 0], 0.045, 0.003, c.gem, 0.004), cap([0, 1.365, 0], [0, 1.28, 0], 0.045, 0.003, c.gem, 0.004))),
    fine(lay("head", "metal", 0.006, tor([0, 1.362, 0], 0.075, 0.009, c.metal))),
  ];
}

function serpih(c: Palette) {
  return [
    fine(lay("body", "glow", 0.0085, BOTH.flatMap((s) => [0, 1].map((i) => {
      const y = 0.86 - i * 0.2;
      const x = s * (0.27 + i * 0.05);
      return cap([x, y - 0.02, -0.17], [x + s * 0.16, y + 0.12 - i * 0.12, -0.2], 0.036, 0.004, c.glow, 0.004);
    })))),
  ];
}

function sayap(c: Palette, side: Side) {
  const wing = (s: -1 | 1): Prim[] => {
    const root = [s * 0.07, 0.68, -0.13] as const;
    if (side === "penjaga") {
      // bulu: enam helai yang makin ke bawah makin pendek
      return Array.from({ length: 6 }, (_, i) => {
        const a = 1.05 - i * 0.36;
        const long = 0.5 - i * 0.045;
        return line([root, [s * (0.07 + Math.cos(a) * long * 0.55), 0.68 + Math.sin(a) * long * 0.7 + 0.05, -0.2], [s * (0.07 + Math.cos(a) * long), 0.68 + Math.sin(a) * long, -0.235]], 0.034, 0.014, i % 2 ? c.feather : c.glow, 0.012);
      });
    }
    // selaput kelelawar: tulang jari plus kulit tipis
    const tips = [[0.34, 0.42], [0.5, 0.2], [0.47, -0.08], [0.3, -0.22]] as const;
    const elbow = [s * 0.25, 0.92, -0.2] as const;
    const bones = tips.map(([x, y]) => line([elbow, [s * (0.17 + x) * 0.72, 0.72 + y * 0.72, -0.225], [s * (0.07 + x), 0.68 + y, -0.235]], 0.016, 0.006, c.dark, 0.008));
    const skin = tips.slice(0, 3).map(([x, y], i) => {
      const [nx, ny] = tips[i + 1] ?? [x, y];
      return cap([s * 0.24, 0.84, -0.205], [s * (0.03 + (x + nx) / 2), 0.68 + (y + ny) / 2, -0.232], 0.05, 0.075, c.feather, 0.04);
    });
    return [line([root, [s * 0.15, 0.82, -0.17], elbow], 0.028, 0.02, c.dark, 0.012), ...bones, ...skin.map((p) => flatten(p, -0.222))];
  };
  return [fine(lay("body", side === "penjaga" ? "glow" : "cloth", 0.0105, wing(-1), wing(1))), ...(side === "hantu" ? [fine(lay("body", "glow", 0.0065, BOTH.map((s) => ball([s * 0.25, 0.925, -0.19], 0.024, c.gem))))] : [])];
}

/** Dipepetin ke satu bidang, buat kulit sayap. */
function flatten(p: Prim, z0: number): Prim {
  return { ...p, distance: (x, y, z) => Math.max(p.distance(x, y, z0) * 0.8, Math.abs(z - z0) - 0.011) };
}

function lingkar(c: Palette) {
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * PI * 2;
    const long = i % 2 ? 0.05 : 0.095;
    return cap([Math.cos(a) * 0.315, 1.0 + Math.sin(a) * 0.315, -0.2], [Math.cos(a) * (0.315 + long), 1.0 + Math.sin(a) * (0.315 + long), -0.2], 0.022, 0.003, c.glow, 0.006);
  });
  return [
    fine(lay("body", "glow", 0.0085, tor([0, 1.0, -0.2], 0.29, 0.018, c.glow, { rot: [PI / 2, 0, 0] }), rays)),
    fine(lay("head", "metal", 0.007, cyl([0, 1.19, -0.02], 0.1, 0.03, 0.008, c.metal), cut(cyl([0, 1.215, -0.02], 0.082, 0.04, 0.005, c.dark), 0.004), Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * PI * 2;
      return cap([Math.sin(a) * 0.093, 1.215, -0.02 + Math.cos(a) * 0.093], [Math.sin(a) * 0.115, 1.3, -0.02 + Math.cos(a) * 0.115], 0.022, 0.004, c.metal, 0.01);
    }), box([0, 1.19, 0.082], [0.02, 0.024, 0.008], 0.006, c.gem))),
  ];
}

const MAKE: Record<Piece, (c: Palette, side: Side) => ReturnType<typeof selempang>> = { selempang, bahu, jubah, permata, serpih, sayap, lingkar };

/** Semua atribut dua kubu, siap dipanggang. */
export const REGALIA: Readonly<Record<string, Figure>> = Object.fromEntries(
  (["penjaga", "hantu"] as const).flatMap((side) => PIECES.map((piece) => [pieceName(piece, side), figure({ layers: [], gear: [MAKE[piece](LOOK[side], side)] })])),
);
