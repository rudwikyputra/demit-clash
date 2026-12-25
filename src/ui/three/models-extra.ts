/** Rancangan karakter yang dibeli: tambahan Nusantara, Negeri Yokai, dan Kastil Eropa. */
import type { UnitKind } from "../../engine/types.ts";
import { Bag, box, capsule, cone, dome, lathe, ring, sphere, tube, type V3 } from "./builder.ts";
import {
  arm, type Bags, blush, brows, cap, type Design, eyes, grin, horns, leg, longHair, PI, potLid, SKIN, SKIN_DARK,
  SKIN_LIGHT, torso, towel,
} from "./parts.ts";

export type ExtraKind = Exclude<
  UnitKind,
  "hansip" | "bocah" | "emak" | "ustaz" | "bakso" | "silat" | "pocong" | "tuyul" | "kunti" | "gende" | "banas" | "sundel"
>;

const BONE = "#f1e6c8";
const STEEL = "#c9d2e6";
const DARK = "#2c2641";
const BLOOD = "#b3123a";

/* ------------------------------------------------------------------ benda khas */

function megaphone(b: Bag, at: V3): void {
  b.add(cone(0.17, 0.34, 14), { c: "#df3f3c", at, rot: [-PI / 2, 0, 0] });
  b.add(ring(0.17, 0.025), { c: "#ffffff", at: [at[0], at[1], at[2] + 0.17] });
  b.add(tube(0.035, 0.035, 0.16, 8), { c: DARK, at: [at[0], at[1] - 0.11, at[2] - 0.08] });
}

function satay(b: Bag, at: V3, rot: V3): void {
  const stick = new Bag().add(tube(0.018, 0.018, 0.55, 6), { c: "#ffffff", tex: "kayu" });
  for (const y of [0.04, 0.13, 0.22]) stick.add(sphere(0.055, 9, 7), { c: "#9a4a22", at: [0, y, 0] });
  b.add(stick.geometry(), { at, rot });
}

function katana(b: Bag, at: V3, rot: V3, blade = STEEL): void {
  const sword = new Bag()
    .add(box(0.06, 0.72, 0.025), { c: blade, at: [0, 0.45, 0] })
    .add(ring(0.08, 0.022), { c: "#ffc93c", at: [0, 0.08, 0], rot: [PI / 2, 0, 0] })
    .add(tube(0.035, 0.035, 0.2, 8), { c: DARK, at: [0, -0.04, 0] });
  b.add(sword.geometry(), { at, rot });
}

function bow(b: Bag, at: V3, color: string): void {
  b.add(ring(0.34, 0.022, PI), { c: color, at, rot: [0, PI / 2, -PI / 2] });
  b.add(box(0.012, 0.68, 0.012), { c: "#eef2ff", at });
  b.add(tube(0.012, 0.012, 0.6, 6), { c: "#ffffff", tex: "kayu", at: [at[0], at[1], at[2] + 0.12], rot: [PI / 2, 0, 0] });
  b.add(cone(0.035, 0.09, 6), { c: STEEL, at: [at[0], at[1], at[2] + 0.45], rot: [PI / 2, 0, 0] });
}

function kabuto(b: Bag, y: number): void {
  b.add(dome(0.47, 0.48), { c: "#b0242f", at: [0, y + 0.06, -0.02], size: [1.05, 0.95, 1.05] });
  b.add(ring(0.46, 0.05), { c: "#ffc93c", at: [0, y + 0.12, -0.02], rot: [PI / 2 - 0.1, 0, 0] });
  for (const s of [-1, 1]) {
    b.add(cone(0.05, 0.42, 7), { c: "#ffd34d", at: [s * 0.17, y + 0.55, 0.24], rot: [0, 0, -s * 0.6], size: [1, 1, 0.45] });
    b.add(box(0.09, 0.3, 0.32, 0.03), { c: "#7d1a26", at: [s * 0.47, y - 0.05, -0.06], rot: [0, 0, s * 0.28] });
  }
}

function ninjaHood(b: Bag, y: number): void {
  b.add(dome(0.465, 0.56), { c: DARK, at: [0, y + 0.01, -0.03], rot: [-0.3, 0, 0] });
  b.add(sphere(0.445), { c: DARK, at: [0, y - 0.14, 0.01], size: [1, 0.62, 1] });
  b.add(ring(0.43, 0.04), { c: "#df3f3c", at: [0, y + 0.19, 0], rot: [PI / 2 - 0.1, 0, 0] });
  b.add(box(0.11, 0.3, 0.03), { c: "#df3f3c", at: [0.12, y, -0.5], rot: [0.45, 0, -0.35] });
}

function mikoRibbon(b: Bag, y: number): void {
  for (const s of [-1, 1]) b.add(cone(0.14, 0.26, 8), { c: "#ffffff", at: [s * 0.15, y + 0.34, -0.38], rot: [0, 0, s * PI / 2], size: [1, 1, 0.45] });
  b.add(sphere(0.07), { c: "#df3f3c", at: [0, y + 0.34, -0.39] });
}

function topknot(b: Bag, y: number): void {
  b.add(dome(0.45, 0.45), { c: "#170f22", at: [0, y + 0.04, -0.05], rot: [-0.45, 0, 0] });
  b.add(capsule(0.1, 0.16), { c: "#170f22", at: [0, y + 0.47, -0.06], rot: [1.2, 0, 0] });
  b.add(ring(0.09, 0.025), { c: "#ffffff", at: [0, y + 0.45, -0.1], rot: [0.35, 0, 0] });
}

function kanabo(b: Bag, at: V3, rot: V3): void {
  const club = new Bag()
    .add(tube(0.13, 0.055, 0.72, 10), { c: "#5a5f78", at: [0, 0.34, 0] })
    .add(tube(0.045, 0.045, 0.24, 8), { c: "#ffffff", tex: "kayu", at: [0, -0.12, 0] });
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    club.add(cone(0.035, 0.09, 6), { c: STEEL, at: [Math.cos(a) * 0.12, 0.34 + (i % 3) * 0.14, Math.sin(a) * 0.12], rot: [Math.sin(a) * PI / 2, 0, -Math.cos(a) * PI / 2] });
  }
  b.add(club.geometry(), { at, rot });
}

function foxEars(b: Bag, y: number, color = "#ff9a3c"): void {
  for (const s of [-1, 1]) {
    b.add(cone(0.17, 0.42, 8), { c: color, at: [s * 0.27, y + 0.5, 0], rot: [0, 0, -s * 0.32], size: [1, 1, 0.5] });
    b.add(cone(0.085, 0.24, 8), { c: "#fff2e0", at: [s * 0.265, y + 0.48, 0.06], rot: [0, 0, -s * 0.32], size: [1, 1, 0.35] });
  }
}

function foxTails(b: Bag): void {
  for (const [x, tilt, lift] of [[-0.34, 0.75, 0.62], [0, 0, 0.78], [0.34, -0.75, 0.62]] as const) {
    b.add(capsule(0.12, 0.34), { c: "#ff9a3c", at: [x, lift, -0.34], rot: [-0.8, 0, tilt] });
    b.add(sphere(0.12, 10, 8), { c: "#fff6e8", at: [x * 1.55, lift + 0.22, -0.52] });
  }
}

function iceCrystals(b: Bag, y: number): void {
  for (const [x, dy, size] of [[-0.3, 0.3, 0.07], [0, 0.45, 0.1], [0.3, 0.3, 0.07]] as const) {
    b.add(cone(size, size * 2.8, 5), { c: "#bfefff", at: [x, y + dy + 0.08, 0.02], rot: [0, 0, -x * 1.3] });
  }
}

function shell(b: Bag): void {
  b.add(sphere(0.36, 14, 10), { c: "#4f7a3a", tex: "anyam", at: [0, 0.66, -0.2], size: [1.05, 1.1, 0.62] });
  b.add(ring(0.34, 0.045), { c: "#d9c48f", at: [0, 0.66, -0.2], size: [1.05, 1.1, 1] });
}

function plate(b: Bag, y: number): void {
  b.add(tube(0.21, 0.19, 0.07, 16), { c: "#8fe6ff", at: [0, y + 0.43, 0] });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * PI * 2;
    b.add(cone(0.075, 0.18, 5), { c: "#2f5a32", at: [Math.cos(a) * 0.26, y + 0.36, Math.sin(a) * 0.26], rot: [Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1] });
  }
}

function knightHelm(b: Bag, y: number): void {
  b.add(dome(0.47, 0.55), { c: "#ffffff", tex: "logam", at: [0, y + 0.02, -0.01], size: [1.04, 1, 1.04] });
  b.add(box(0.07, 0.42, 0.08), { c: STEEL, at: [0, y + 0.02, 0.45] });
  b.add(ring(0.47, 0.04), { c: "#8a93ad", at: [0, y + 0.07, -0.01], rot: [PI / 2 - 0.08, 0, 0] });
  for (let i = 0; i < 4; i++) b.add(sphere(0.11 - i * 0.012), { c: "#df3f3c", at: [0, y + 0.53 - i * 0.03, -0.05 - i * 0.13] });
}

function crestShield(b: Bag, at: V3): void {
  b.add(box(0.4, 0.42, 0.06, 0.1), { c: "#3a62c4", at });
  b.add(cone(0.2, 0.2, 4), { c: "#3a62c4", at: [at[0], at[1] - 0.28, at[2]], rot: [PI, PI / 4, 0], size: [1, 1, 0.2] });
  b.add(box(0.06, 0.34, 0.03), { c: "#ffc93c", at: [at[0], at[1] - 0.02, at[2] + 0.04] });
  b.add(box(0.26, 0.06, 0.03), { c: "#ffc93c", at: [at[0], at[1] + 0.05, at[2] + 0.04] });
}

function featherHat(b: Bag, y: number, color: string): void {
  b.add(dome(0.44, 0.42), { c: color, at: [0, y + 0.1, -0.03] });
  b.add(cone(0.3, 0.3, 4), { c: color, at: [0, y + 0.3, 0.26], rot: [PI / 2 - 0.25, PI / 4, 0], size: [1, 1, 0.3] });
  b.add(cone(0.06, 0.46, 6), { c: "#df3f3c", at: [0.36, y + 0.45, -0.1], rot: [-0.5, 0, -0.55], size: [1, 1, 0.3] });
}

function flask(b: Bag, at: V3, color: string): void {
  b.add(sphere(0.13, 12, 9), { c: color, at });
  b.add(tube(0.045, 0.045, 0.14, 8), { c: "#e6f6ff", at: [at[0], at[1] + 0.15, at[2]] });
  b.add(sphere(0.05), { c: "#8a5529", at: [at[0], at[1] + 0.23, at[2]] });
}

function goggles(b: Bag, y: number): void {
  b.add(ring(0.43, 0.035), { c: "#8a5529", at: [0, y + 0.22, 0], rot: [PI / 2 - 0.15, 0, 0] });
  for (const s of [-1, 1]) {
    b.add(ring(0.095, 0.035), { c: "#ffc93c", at: [s * 0.13, y + 0.25, 0.4], rot: [-0.3, 0, 0] });
    b.add(sphere(0.08), { c: "#8fe6ff", at: [s * 0.13, y + 0.25, 0.39], size: [1, 1, 0.4] });
  }
}

function wideHat(b: Bag, y: number): void {
  b.add(tube(0.66, 0.66, 0.05, 22), { c: "#3a2a1e", at: [0, y + 0.28, 0], rot: [-0.1, 0, 0] });
  b.add(tube(0.29, 0.34, 0.3, 18), { c: "#4a3626", at: [0, y + 0.45, -0.02], rot: [-0.1, 0, 0] });
  b.add(ring(0.33, 0.03), { c: "#c9d2e6", at: [0, y + 0.34, -0.01], rot: [PI / 2 - 0.1, 0, 0] });
}

function witchHat(b: Bag, y: number): void {
  b.add(tube(0.62, 0.62, 0.05, 20), { c: "#35205c", at: [0, y + 0.3, 0], rot: [-0.14, 0, 0] });
  b.add(cone(0.36, 0.62, 16), { c: "#46297a", at: [0, y + 0.62, -0.06], rot: [-0.18, 0, 0] });
  b.add(cone(0.13, 0.32, 10), { c: "#46297a", at: [0.1, y + 0.99, -0.16], rot: [-0.3, 0, -0.8] });
  b.add(ring(0.33, 0.04), { c: "#ffc93c", at: [0, y + 0.37, -0.01], rot: [PI / 2 - 0.14, 0, 0] });
}

function vampireCollar(b: Bag): void {
  b.add(lathe([[0.01, 0.06], [0.52, 0.04], [0.34, 0.55], [0.24, 0.9], [0.01, 0.9]], 14), { c: "#1d1124", at: [0, 0.14, -0.12], size: [1, 1, 0.42] });
  for (const s of [-1, 1]) b.add(cone(0.17, 0.42, 4), { c: BLOOD, at: [s * 0.27, 1.1, -0.12], rot: [0, 0, -s * 0.55], size: [1, 1, 0.3] });
}

function wolfEars(b: Bag, y: number, color: string): void {
  for (const s of [-1, 1]) b.add(cone(0.14, 0.36, 7), { c: color, at: [s * 0.3, y + 0.45, -0.02], rot: [0, 0, -s * 0.4], size: [1, 1, 0.55] });
}

function skullFace(b: Bag): void {
  b.add(sphere(0.42), { c: BONE });
  for (const s of [-1, 1]) {
    b.add(sphere(0.13), { c: "#1a0f24", at: [s * 0.15, 0.02, 0.35], size: [1, 1.1, 0.45] });
    b.add(sphere(0.042), { c: "#7dffe0", at: [s * 0.14, 0.02, 0.43] });
  }
  b.add(cone(0.055, 0.1, 3), { c: "#1a0f24", at: [0, -0.11, 0.42], rot: [PI, 0, 0] });
  b.add(box(0.32, 0.1, 0.1, 0.03), { c: BONE, at: [0, -0.28, 0.32] });
  for (const x of [-0.09, -0.03, 0.03, 0.09]) b.add(box(0.012, 0.1, 0.02), { c: "#5a4a6a", at: [x, -0.28, 0.38] });
}

/* ------------------------------------------------------------------ badan umum */

/** Dua lengan, dua kaki: pola yang dipake hampir semua. */
function limbs(b: Bags, sleeve: string, hand: string, pants: string, shoe: string, thick = 0.095): void {
  arm(b.armL, sleeve, hand, "polos", thick);
  arm(b.armR, sleeve, hand, "polos", thick);
  leg(b.legL, pants, shoe);
  leg(b.legR, pants, shoe);
}

function face(b: Bag, skin: string, brow = "#2a1b30", tilt = 0.25): void {
  b.add(sphere(0.43), { c: skin });
  eyes(b, 0.16, 0, 0.35, 0.11);
  brows(b, 0.16, 0.14, 0.42, brow, tilt);
}

function robe(b: Bag, color: string, hem = 0.12): void {
  b.add(lathe([[0.01, hem], [0.38, hem + 0.02], [0.28, 0.45], [0.26, 0.78], [0.13, 0.98], [0.01, 1.0]], 16), { c: color, size: [1, 1, 0.86] });
}

const stand: Pick<Design, "head" | "shoulder" | "hip" | "scale" | "gait"> = { head: 1.3, shoulder: [0.33, 0.84, 0], hip: [0.14, 0.4, 0], scale: 1, gait: "jalan" };

/* ------------------------------------------------------------------ rancangan */

export const EXTRA: Record<ExtraKind, Design> = {
  pakrt: {
    ...stand,
    build: (b) => {
      torso(b.body, "#e8c07a", "polos", 1.08);
      for (const y of [0.55, 0.67, 0.79]) b.body.add(sphere(0.024), { c: "#8a5529", at: [0, y, 0.27] });
      face(b.head, SKIN, "#57464a", -0.1);
      for (const s of [-1, 1]) b.head.add(capsule(0.05, 0.12), { c: "#2a1b30", at: [s * 0.09, -0.14, 0.42], rot: [0, 0, PI / 2 + s * 0.15] });
      grin(b.head, -0.24, 0.36, 0.1);
      b.head.add(tube(0.34, 0.38, 0.2, 18), { c: "#170f22", at: [0, 0.38, -0.02], rot: [-0.08, 0, 0] });
      limbs(b, "#e8c07a", SKIN, "#4a5578", "#2c2641");
      megaphone(b.armR, [0.02, -0.34, 0.24]);
    },
    gear: (b) => megaphone(b.body, [0, 0.72, 0.36]),
  },
  sate: {
    ...stand,
    build: (b) => {
      torso(b.body, "#f4f1ff");
      for (const y of [0.55, 0.72]) b.body.add(ring(0.29, 0.035), { c: "#c3173c", at: [0, y, 0], rot: [PI / 2, 0, 0], size: [1, 0.86, 1] });
      towel(b.body);
      face(b.head, SKIN_DARK);
      grin(b.head, -0.22, 0.37, 0.13);
      cap(b.head, 0);
      limbs(b, "#f4f1ff", SKIN_DARK, "#2c2641", "#8a5529");
      for (const x of [-0.08, 0.05]) satay(b.armR, [x, -0.32, 0.18], [0.7, 0, x]);
      b.armL.add(box(0.26, 0.04, 0.2, 0.02), { c: "#c9a36a", at: [0, -0.34, 0.2], rot: [0.3, 0, 0] });
    },
    gear: (b) => satay(b.body, [0.18, 0.95, -0.3], [-0.3, 0, -0.5]),
  },
  wewe: {
    ...stand,
    head: 1.32,
    build: (b) => {
      robe(b.body, "#6d4a8a", 0.06);
      b.body.add(ring(0.27, 0.05), { c: "#c3173c", at: [0, 0.6, 0], rot: [PI / 2, 0, 0], size: [1, 0.86, 1] });
      b.head.add(sphere(0.43), { c: "#c4d8b4" });
      eyes(b.head, 0.16, 0.01, 0.35, 0.12, "#fff6a8", "#5a0d2c");
      brows(b.head, 0.16, 0.17, 0.42, "#2a1b30", -0.22);
      grin(b.head, -0.23, 0.36, 0.14, false);
      longHair(b.head, 0, null);
      arm(b.armL, "#6d4a8a", "#c4d8b4", "polos", 0.09, 0.32);
      arm(b.armR, "#6d4a8a", "#c4d8b4", "polos", 0.09, 0.32);
      b.armL.add(sphere(0.14), { c: "#ffd59a", at: [0, -0.48, 0.14] });
      leg(b.legL, "#6d4a8a", "#3a2a52", 0.14, 0.09);
      leg(b.legR, "#6d4a8a", "#3a2a52", 0.14, 0.09);
    },
    gear: (b) => longHair(b.head, 0, null),
  },
  babi: {
    head: 1.02, shoulder: [0.4, 0.8, 0], hip: [0.18, 0.34, 0], scale: 1.04, gait: "jalan",
    build: (b) => {
      b.body.add(sphere(0.44), { c: "#6b4a5c", tex: "bulu", at: [0, 0.62, -0.04], size: [1.1, 1, 1] });
      b.head.add(sphere(0.43), { c: "#8a5f70" });
      eyes(b.head, 0.17, 0.08, 0.35, 0.095, "#ffe04a", "#b0141c");
      brows(b.head, 0.17, 0.22, 0.41, "#2a1b30", 0.45, 0.06);
      b.head.add(tube(0.18, 0.2, 0.2, 16), { c: "#e2909f", at: [0, -0.11, 0.42], rot: [PI / 2, 0, 0] });
      for (const s of [-1, 1]) {
        b.head.add(sphere(0.045), { c: "#5a1f30", at: [s * 0.07, -0.11, 0.53] });
        b.head.add(cone(0.045, 0.2, 7), { c: BONE, at: [s * 0.23, -0.24, 0.38], rot: [0.3, 0, -s * 0.5] });
        b.head.add(cone(0.16, 0.34, 6), { c: "#8a5f70", at: [s * 0.38, 0.38, -0.05], rot: [0, 0, -s * 0.8], size: [1, 1, 0.4] });
      }
      limbs(b, "#6b4a5c", "#3a2230", "#6b4a5c", "#2a1620", 0.13);
      b.body.add(ring(0.12, 0.035, PI * 1.5), { c: "#e2909f", at: [0, 0.62, -0.52], rot: [0, PI / 2, 0] });
    },
    gear: (b) => {
      for (const s of [-1, 1]) b.head.add(cone(0.05, 0.22, 7), { c: BONE, at: [s * 0.22, -0.22, 0.38], rot: [0.3, 0, -s * 0.5] });
    },
  },
  samurai: {
    ...stand,
    scale: 1.06,
    build: (b) => {
      torso(b.body, "#b0242f", "polos", 1.1);
      for (const y of [0.55, 0.66, 0.77]) b.body.add(ring(0.3, 0.022), { c: "#ffc93c", at: [0, y, 0], rot: [PI / 2, 0, 0], size: [1.1, 0.9, 1] });
      for (const s of [-1, 1]) b.body.add(box(0.22, 0.09, 0.3, 0.03), { c: "#7d1a26", at: [s * 0.37, 0.89, 0], rot: [0, 0, -s * 0.3] });
      face(b.head, SKIN, "#170f22", 0.42);
      grin(b.head, -0.23, 0.36, 0.09, false);
      kabuto(b.head, 0);
      limbs(b, DARK, SKIN, DARK, "#8a5529");
      katana(b.armR, [0.04, -0.34, 0.18], [1.0, 0, -0.1]);
    },
    gear: (b) => kabuto(b.head, 0),
  },
  ninja: {
    ...stand,
    scale: 0.96,
    build: (b) => {
      torso(b.body, DARK, "polos", 0.95);
      b.body.add(ring(0.28, 0.05), { c: "#df3f3c", at: [0, 0.48, 0], rot: [PI / 2, 0, 0], size: [0.96, 0.84, 1] });
      face(b.head, SKIN_LIGHT, "#170f22", 0.4);
      ninjaHood(b.head, 0);
      limbs(b, DARK, SKIN_LIGHT, DARK, "#170f22");
      for (const s of [b.armL, b.armR]) katana(s, [0, -0.36, 0.14], [1.4, 0, 0], "#aab4d0");
    },
    gear: (b) => ninjaHood(b.head, 0),
  },
  miko: {
    ...stand,
    head: 1.28,
    build: (b) => {
      robe(b.body, "#df3f3c", 0.14);
      b.body.add(lathe([[0.01, 0.62], [0.3, 0.63], [0.28, 0.82], [0.13, 0.99], [0.01, 1.01]], 16), { c: "#fbf7ea", size: [1.03, 1, 0.9] });
      face(b.head, SKIN_LIGHT, "#170f22", -0.05);
      grin(b.head, -0.21, 0.37, 0.08, false);
      blush(b.head, 0.28, -0.12, 0.35);
      b.head.add(dome(0.455, 0.53), { c: "#170f22", at: [0, 0.02, -0.03], rot: [-0.5, 0, 0] });
      b.head.add(capsule(0.12, 0.55), { c: "#170f22", at: [0, -0.3, -0.34], rot: [0.25, 0, 0] });
      mikoRibbon(b.head, 0);
      limbs(b, "#fbf7ea", SKIN_LIGHT, "#df3f3c", "#8a5529", 0.11);
      bow(b.armL, [-0.04, -0.34, 0.2], "#b0242f");
    },
    gear: (b) => mikoRibbon(b.head, 0),
  },
  sumo: {
    head: 1.3, shoulder: [0.5, 0.88, 0], hip: [0.22, 0.36, 0], scale: 1.14, gait: "jalan",
    build: (b) => {
      b.body.add(sphere(0.5), { c: SKIN_LIGHT, at: [0, 0.7, 0], size: [1.1, 1, 0.9] });
      b.body.add(sphere(0.028), { c: "#c4875a", at: [0, 0.62, 0.455] });
      b.body.add(ring(0.46, 0.085), { c: "#3a3a8a", at: [0, 0.45, 0], rot: [PI / 2, 0, 0], size: [1.08, 0.88, 1] });
      b.body.add(box(0.2, 0.3, 0.07, 0.03), { c: "#3a3a8a", at: [0, 0.32, 0.4] });
      face(b.head, SKIN_LIGHT, "#170f22", 0.3);
      grin(b.head, -0.22, 0.37, 0.09, false);
      blush(b.head, 0.28, -0.12, 0.35, "#ff5d6d");
      topknot(b.head, 0);
      limbs(b, SKIN_LIGHT, SKIN_LIGHT, SKIN_LIGHT, SKIN_DARK, 0.15);
    },
    gear: (b) => topknot(b.head, 0),
  },
  oni: {
    head: 1.34, shoulder: [0.48, 0.94, 0], hip: [0.2, 0.36, 0], scale: 1.14, gait: "jalan",
    build: (b) => {
      b.body.add(sphere(0.47), { c: "#e0463f", at: [0, 0.73, -0.02], size: [1.1, 1.05, 0.85] });
      b.body.add(lathe([[0.01, 0.34], [0.4, 0.36], [0.36, 0.58], [0.01, 0.6]], 12), { c: "#f2c33d", tex: "bulu", size: [1, 1, 0.85] });
      b.head.add(sphere(0.42), { c: "#e0463f" });
      eyes(b.head, 0.15, 0.03, 0.37, 0.1, "#ffe04a", "#5a0d10");
      brows(b.head, 0.16, 0.16, 0.45, "#3a0d10", 0.55, 0.08);
      grin(b.head, -0.21, 0.38, 0.19);
      for (const s of [-1, 1]) b.head.add(cone(0.045, 0.17, 7), { c: BONE, at: [s * 0.14, -0.19, 0.45] });
      horns(b.head, 0);
      b.head.add(dome(0.44, 0.4), { c: "#2a1b30", at: [0, 0.1, -0.08], rot: [-0.5, 0, 0] });
      limbs(b, "#e0463f", "#e0463f", "#e0463f", "#8f2a2a", 0.14);
      kanabo(b.armR, [0.06, -0.42, 0.2], [0.55, 0, -0.2]);
    },
    gear: (b) => horns(b.head, 0),
  },
  kitsune: {
    head: 1.26, shoulder: [0.3, 0.82, 0], hip: [0.13, 0.34, 0], scale: 0.98, gait: "jalan",
    build: (b) => {
      robe(b.body, "#fff2e0", 0.22);
      b.body.add(ring(0.26, 0.055), { c: "#c3173c", at: [0, 0.55, 0], rot: [PI / 2, 0, 0], size: [1, 0.86, 1] });
      b.head.add(sphere(0.42), { c: "#ff9a3c" });
      b.head.add(sphere(0.3), { c: "#fff6e8", at: [0, -0.13, 0.17], size: [1.15, 0.8, 1] });
      b.head.add(cone(0.13, 0.26, 10), { c: "#fff6e8", at: [0, -0.11, 0.46], rot: [PI / 2, 0, 0] });
      b.head.add(sphere(0.05), { c: "#2a1b30", at: [0, -0.1, 0.59] });
      eyes(b.head, 0.16, 0.06, 0.35, 0.095, "#ffe04a", "#2a1b30");
      brows(b.head, 0.16, 0.19, 0.4, "#c3173c", 0.4);
      foxEars(b.head, 0);
      foxTails(b.body);
      arm(b.armL, "#fff2e0", "#ff9a3c", "polos", 0.085);
      arm(b.armR, "#fff2e0", "#ff9a3c", "polos", 0.085);
      leg(b.legL, "#ff9a3c", "#2a1b30", 0.14, 0.085);
      leg(b.legR, "#ff9a3c", "#2a1b30", 0.14, 0.085);
    },
    gear: (b) => foxEars(b.head, 0),
  },
  yuki: {
    head: 1.34, shoulder: [0.3, 0.9, 0], hip: [0.1, 0.3, 0], scale: 1.02, gait: "melayang",
    build: (b) => {
      robe(b.body, "#e6f6ff", 0.02);
      b.body.add(ring(0.27, 0.06), { c: "#5fa8e0", at: [0, 0.62, 0], rot: [PI / 2, 0, 0], size: [1, 0.86, 1] });
      b.head.add(sphere(0.4), { c: "#eef8ff", size: [0.98, 1.05, 1] });
      eyes(b.head, 0.14, 0, 0.33, 0.095, "#ffffff", "#2a78ab");
      brows(b.head, 0.14, 0.14, 0.39, "#4a6a9a", -0.15, 0.03);
      b.head.add(sphere(0.06), { c: "#5f8fd0", at: [0, -0.2, 0.36], size: [1.2, 0.7, 0.5] });
      longHair(b.head, 0, "#bfefff");
      iceCrystals(b.head, 0);
      arm(b.armL, "#e6f6ff", "#eef8ff", "gaun", 0.085, 0.3);
      arm(b.armR, "#e6f6ff", "#eef8ff", "gaun", 0.085, 0.3);
      b.armR.add(cone(0.09, 0.22, 5), { c: "#bfefff", at: [0, -0.52, 0.1] });
    },
    gear: (b) => iceCrystals(b.head, 0),
  },
  kappa: {
    head: 1.18, shoulder: [0.33, 0.76, 0], hip: [0.16, 0.32, 0], scale: 0.98, gait: "jalan",
    build: (b) => {
      torso(b.body, "#6fbf5a", "polos", 0.95);
      b.body.add(sphere(0.25), { c: "#e8dc9a", at: [0, 0.6, 0.14], size: [1, 1.15, 0.6] });
      shell(b.body);
      b.head.add(sphere(0.43), { c: "#6fbf5a" });
      eyes(b.head, 0.17, 0.05, 0.35, 0.12);
      b.head.add(cone(0.14, 0.22, 4), { c: "#f2c33d", at: [0, -0.14, 0.46], rot: [PI / 2, PI / 4, 0], size: [1, 1, 0.55] });
      plate(b.head, 0);
      limbs(b, "#6fbf5a", "#4f9a42", "#6fbf5a", "#f2c33d", 0.095);
    },
    gear: (b) => shell(b.body),
  },
  ksatria: {
    ...stand,
    scale: 1.08,
    build: (b) => {
      b.body.add(lathe([[0.01, 0.34], [0.3, 0.36], [0.33, 0.6], [0.3, 0.84], [0.15, 0.98], [0.01, 1.0]]), { c: "#ffffff", tex: "logam", size: [1.05, 1, 0.9] });
      b.body.add(box(0.26, 0.42, 0.04), { c: "#3a62c4", at: [0, 0.55, 0.29] });
      for (const s of [-1, 1]) b.body.add(dome(0.17, 0.55), { c: STEEL, at: [s * 0.38, 0.86, 0] });
      face(b.head, SKIN, "#8a5529", 0.3);
      grin(b.head, -0.23, 0.36, 0.09, false);
      knightHelm(b.head, 0);
      limbs(b, "#aab4d0", STEEL, "#8a93ad", "#5a6078", 0.11);
      katana(b.armR, [0.04, -0.34, 0.18], [0.9, 0, -0.1]);
      crestShield(b.armL, [-0.04, -0.28, 0.2]);
    },
    gear: (b) => knightHelm(b.head, 0),
  },
  pemanah: {
    ...stand,
    scale: 0.98,
    build: (b) => {
      torso(b.body, "#3f8a4a", "polos", 0.95);
      b.body.add(ring(0.28, 0.045), { c: "#8a5529", at: [0, 0.48, 0], rot: [PI / 2, 0, 0], size: [0.96, 0.84, 1] });
      b.body.add(tube(0.09, 0.09, 0.5, 9), { c: "#8a5529", at: [0.16, 0.74, -0.27], rot: [0, 0, -0.5] });
      for (const x of [0.24, 0.3, 0.36]) b.body.add(cone(0.035, 0.12, 5), { c: "#df3f3c", at: [x, 1.02, -0.27], rot: [0, 0, -0.5] });
      face(b.head, SKIN_LIGHT, "#8a5529", 0.15);
      grin(b.head, -0.21, 0.37, 0.1);
      featherHat(b.head, 0, "#2f6a38");
      limbs(b, "#3f8a4a", SKIN_LIGHT, "#8a5529", "#5a3a1e");
      bow(b.armL, [-0.04, -0.34, 0.2], "#8a5529");
    },
    gear: (b) => featherHat(b.head, 0, "#2f6a38"),
  },
  alkemis: {
    ...stand,
    head: 1.27,
    build: (b) => {
      robe(b.body, "#8a5a3a", 0.16);
      b.body.add(box(0.3, 0.38, 0.05), { c: "#e2b45c", at: [0, 0.55, 0.26] });
      face(b.head, SKIN, "#c96a2a", -0.25);
      grin(b.head, -0.21, 0.37, 0.11);
      for (const [x, y] of [[-0.32, 0.22], [0.32, 0.22], [-0.42, 0], [0.42, 0], [0, 0.38]] as const) b.head.add(sphere(0.17), { c: "#e07a2a", at: [x, y, -0.1] });
      goggles(b.head, 0);
      limbs(b, "#8a5a3a", SKIN, DARK, "#5a3a1e");
      flask(b.armR, [0.02, -0.46, 0.14], "#7dffb4");
      flask(b.armL, [0, -0.46, 0.14], "#ff77c8");
    },
    gear: (b) => goggles(b.head, 0),
  },
  pemburu: {
    ...stand,
    build: (b) => {
      robe(b.body, "#4a3626", 0.2);
      b.body.add(ring(0.28, 0.04), { c: "#c9d2e6", at: [0, 0.52, 0], rot: [PI / 2, 0, 0], size: [1, 0.86, 1] });
      b.body.add(box(0.06, 0.24, 0.03), { c: "#c9d2e6", at: [0, 0.75, 0.25] });
      b.body.add(box(0.17, 0.06, 0.03), { c: "#c9d2e6", at: [0, 0.79, 0.255] });
      face(b.head, SKIN, "#3a2a1e", 0.4);
      b.head.add(sphere(0.3), { c: "#6a4a32", at: [0, -0.24, 0.13], size: [1.1, 0.75, 0.85] });
      wideHat(b.head, 0);
      limbs(b, "#4a3626", SKIN, DARK, "#2a1a10");
      b.armR.add(ring(0.19, 0.025), { c: "#e6ecff", at: [0.02, -0.5, 0.12], rot: [0.4, 0.5, 0] });
      b.armR.add(tube(0.035, 0.035, 0.2, 8), { c: "#8a5529", at: [0, -0.4, 0.06], rot: [0.9, 0, 0] });
    },
    gear: (b) => wideHat(b.head, 0),
  },
  vampir: {
    ...stand,
    head: 1.32,
    scale: 1.02,
    build: (b) => {
      torso(b.body, DARK, "polos", 0.95);
      b.body.add(box(0.14, 0.34, 0.04), { c: "#f7f3ff", at: [0, 0.68, 0.25] });
      b.body.add(sphere(0.05), { c: BLOOD, at: [0, 0.82, 0.28] });
      vampireCollar(b.body);
      b.head.add(sphere(0.42), { c: "#d8d2ee" });
      eyes(b.head, 0.15, 0, 0.35, 0.1, "#ffffff", "#c3173c");
      brows(b.head, 0.15, 0.14, 0.41, "#1d1124", 0.45);
      grin(b.head, -0.2, 0.37, 0.12, false);
      for (const s of [-1, 1]) b.head.add(cone(0.03, 0.1, 6), { c: "#ffffff", at: [s * 0.07, -0.23, 0.43], rot: [PI, 0, 0] });
      b.head.add(dome(0.45, 0.45), { c: "#1d1124", at: [0, 0.04, -0.04], rot: [-0.45, 0, 0] });
      b.head.add(cone(0.11, 0.2, 4), { c: "#1d1124", at: [0, 0.27, 0.34], rot: [PI - 0.5, 0, 0], size: [1, 1, 0.45] });
      limbs(b, DARK, "#d8d2ee", DARK, "#170f22");
    },
    gear: (b) => vampireCollar(b.body),
  },
  serigala: {
    head: 1.3, shoulder: [0.44, 0.9, 0], hip: [0.19, 0.36, 0], scale: 1.08, gait: "jalan",
    build: (b) => {
      b.body.add(sphere(0.4), { c: "#8a8aa8", tex: "bulu", at: [0, 0.73, -0.02], size: [1.12, 1.05, 0.85] });
      b.body.add(lathe([[0.01, 0.34], [0.3, 0.36], [0.3, 0.52], [0.01, 0.54]], 10), { c: "#4570d0", size: [1, 1, 0.85] });
      b.head.add(sphere(0.4), { c: "#8a8aa8", tex: "bulu" });
      b.head.add(cone(0.19, 0.34, 10), { c: "#c9c9dc", at: [0, -0.13, 0.42], rot: [PI / 2, 0, 0] });
      b.head.add(sphere(0.065), { c: "#1a0f24", at: [0, -0.11, 0.6] });
      eyes(b.head, 0.15, 0.06, 0.34, 0.085, "#ffe04a", "#2a1b30");
      brows(b.head, 0.15, 0.17, 0.41, "#3a3a52", 0.55, 0.07);
      for (const s of [-1, 1]) b.head.add(cone(0.035, 0.11, 6), { c: "#ffffff", at: [s * 0.08, -0.26, 0.42], rot: [PI, 0, 0] });
      wolfEars(b.head, 0, "#8a8aa8");
      limbs(b, "#8a8aa8", "#6a6a88", "#4570d0", "#5a5a78", 0.13);
      for (const s of [b.armL, b.armR]) {
        for (const x of [-0.06, 0, 0.06]) s.add(cone(0.028, 0.11, 5), { c: "#ffffff", at: [x, -0.5, 0.08], rot: [PI - 0.35, 0, 0] });
      }
      b.body.add(capsule(0.1, 0.32), { c: "#8a8aa8", tex: "bulu", at: [0, 0.5, -0.45], rot: [-0.9, 0, 0] });
    },
    gear: (b) => wolfEars(b.head, 0, "#8a8aa8"),
  },
  penyihir: {
    ...stand,
    head: 1.28,
    gait: "melayang",
    build: (b) => {
      robe(b.body, "#46297a", 0.04);
      b.body.add(ring(0.27, 0.04), { c: "#ffc93c", at: [0, 0.58, 0], rot: [PI / 2, 0, 0], size: [1, 0.86, 1] });
      face(b.head, "#b8dca8", "#2a1b30", -0.2);
      grin(b.head, -0.22, 0.37, 0.13);
      b.head.add(cone(0.055, 0.17, 7), { c: "#9ac88a", at: [0, -0.08, 0.47], rot: [PI / 2 + 0.3, 0, 0] });
      for (const s of [-1, 1]) b.head.add(capsule(0.09, 0.45), { c: "#e07ae0", at: [s * 0.39, -0.16, -0.06], rot: [0, 0, s * 0.22] });
      witchHat(b.head, 0);
      arm(b.armL, "#46297a", "#b8dca8", "polos", 0.095);
      arm(b.armR, "#46297a", "#b8dca8", "polos", 0.095);
      b.armR.add(tube(0.025, 0.025, 0.75, 7), { c: "#ffffff", tex: "kayu", at: [0.05, -0.2, 0.16], rot: [0.2, 0, -0.1] });
      b.armR.add(sphere(0.1), { c: "#7dffe0", at: [0.09, 0.2, 0.24] });
    },
    gear: (b) => witchHat(b.head, 0),
  },
  tengkorak: {
    ...stand,
    shoulder: [0.3, 0.84, 0],
    build: (b) => {
      b.body.add(capsule(0.06, 0.46), { c: BONE, at: [0, 0.66, -0.02] });
      for (const [r, y] of [[0.22, 0.83], [0.24, 0.72], [0.2, 0.61]] as const) b.body.add(ring(r, 0.032), { c: BONE, at: [0, y, 0], rot: [PI / 2, 0, 0], size: [1, 0.75, 1] });
      b.body.add(sphere(0.17), { c: BONE, at: [0, 0.42, 0], size: [1.25, 0.65, 0.8] });
      skullFace(b.head);
      b.head.add(dome(0.455, 0.45), { c: "#5a6078", tex: "logam", at: [0, 0.08, -0.03], rot: [-0.25, 0, 0] });
      limbs(b, BONE, BONE, BONE, "#8a7a5a", 0.06);
      bow(b.armL, [-0.04, -0.34, 0.2], "#6a4a32");
    },
    gear: (b) => potLid(b.body, [0, 0.68, -0.3], [-PI / 2, 0, 0]),
  },
};
