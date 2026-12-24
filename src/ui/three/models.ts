import { AdditiveBlending, Group, Mesh, MeshBasicMaterial } from "three";
import type { UnitKind } from "../../engine/types.ts";
import { Bag, box, capsule, cone, dome, lathe, type Materials, meshOf, ring, sphere, tube, type V3 } from "./builder.ts";

const PI = Math.PI;

/** Bagian-bagian yang digerakin terpisah. */
export interface Rig {
  root: Group;
  body: Group;
  head: Group;
  armL: Group;
  armR: Group;
  legL: Group;
  legR: Group;
  /** api yang berkedip */
  flames: Mesh[];
  height: number;
  gait: "jalan" | "loncat" | "melayang";
}

interface Bags {
  body: Bag;
  head: Bag;
  armL: Bag;
  armR: Bag;
  legL: Bag;
  legR: Bag;
}

interface Design {
  build: (b: Bags, rig: Rig) => void;
  /** ciri khas yang ikut nempel kalau dia jadi bahan fusion */
  gear: (b: Bags, rig: Rig) => void;
  head: number;
  shoulder: V3;
  hip: V3;
  scale: number;
  gait: Rig["gait"];
}

/* ------------------------------------------------------------------ wajah */

/** Mata besar kartun: putih, pupil, kilau. Posisi relatif tengah kepala. */
function eyes(b: Bag, gap: number, y: number, z: number, r: number, white = "#ffffff", pupil = "#190d2b"): void {
  for (const s of [-1, 1]) {
    b.add(sphere(r), { c: white, at: [s * gap, y, z], size: [1, 1.12, 0.6] });
    b.add(sphere(r * 0.52), { c: pupil, at: [s * gap * 0.92, y - r * 0.06, z + r * 0.5], size: [1, 1.1, 0.6] });
    b.add(sphere(r * 0.17), { c: "#ffffff", at: [s * gap * 0.92 + r * 0.2, y + r * 0.24, z + r * 0.82] });
  }
}

/** Alis: tilt positif = galak. */
function brows(b: Bag, gap: number, y: number, z: number, color: string, tilt: number, thick = 0.045): void {
  for (const s of [-1, 1]) b.add(box(0.19, thick, 0.06), { c: color, at: [s * gap, y, z], rot: [0, s * 0.25, s * tilt] });
}

function grin(b: Bag, y: number, z: number, width: number, teeth = true): void {
  b.add(sphere(width, 14, 8), { c: "#5b1024", at: [0, y, z], size: [1, 0.55, 0.35] });
  if (teeth) b.add(box(width * 1.2, width * 0.22, 0.04), { c: "#ffffff", at: [0, y + width * 0.26, z + width * 0.3] });
}

function blush(b: Bag, gap: number, y: number, z: number, color = "#ff7784"): void {
  for (const s of [-1, 1]) b.add(sphere(0.06), { c: color, at: [s * gap, y, z], size: [1.2, 0.7, 0.3] });
}

/** Tangan dari bahu ke bawah: lengan + kepalan. */
function arm(b: Bag, color: string, skin: string, tex: "polos" | "bunga" | "hitam" | "bulu" | "seragam" | "gaun" = "polos", thick = 0.095, len = 0.26): void {
  b.add(capsule(thick, len), { c: color, tex, at: [0, -len / 2 - 0.02, 0] });
  b.add(sphere(thick * 1.12), { c: skin, at: [0, -len - thick - 0.02, 0.01] });
}

function leg(b: Bag, pants: string, shoe: string, len = 0.2, thick = 0.11): void {
  b.add(capsule(thick, len), { c: pants, at: [0, -len / 2 - 0.04, 0] });
  b.add(box(0.21, 0.12, 0.3, 0.06), { c: shoe, at: [0, -len - 0.15, 0.04] });
}

function torso(b: Bag, color: string, tex: "polos" | "seragam" | "hitam" | "garis" | "bulu" = "polos", wide = 1): void {
  b.add(lathe([[0.01, 0.34], [0.27, 0.36], [0.31, 0.55], [0.27, 0.82], [0.14, 0.96], [0.01, 0.98]]), { c: color, tex, size: [wide, 1, wide * 0.85] });
}

/* ------------------------------------------------------------------ benda khas */

function helmet(b: Bag, y: number): void {
  b.add(dome(0.47, 0.46), { c: "#ffffff", tex: "seragam", at: [0, y + 0.06, -0.02], size: [1.04, 0.95, 1.04] });
  b.add(ring(0.47, 0.045), { c: "#3f6f28", at: [0, y + 0.13, -0.02], rot: [PI / 2 - 0.12, 0, 0] });
  b.add(tube(0.1, 0.1, 0.04, 5), { c: "#ffc93c", at: [0, y + 0.34, 0.37], rot: [PI / 2 - 0.55, 0, 0] });
}

function potLid(b: Bag, at: V3, rot: V3 = [PI / 2, 0, 0]): void {
  b.add(tube(0.32, 0.32, 0.06, 20), { c: "#ffffff", tex: "logam", at, rot });
  b.add(ring(0.31, 0.025), { c: "#66708c", at, rot: [rot[0] - PI / 2, rot[1], rot[2]] });
  b.add(sphere(0.08), { c: "#2c2641", at: [at[0], at[1], at[2] + 0.07] });
}

function cap(b: Bag, y: number): void {
  b.add(dome(0.44, 0.45), { c: "#df3f3c", at: [0, y + 0.07, -0.02] });
  b.add(box(0.42, 0.05, 0.3, 0.02), { c: "#b02634", at: [0, y + 0.17, -0.5], rot: [-0.2, 0, 0] });
  b.add(sphere(0.06), { c: "#f3ecdc", at: [0, y + 0.52, -0.02] });
}

function curlers(b: Bag, y: number): void {
  for (const [x, dy, tilt] of [[-0.26, 0.34, 0.6], [0, 0.45, 0], [0.26, 0.34, -0.6]] as const) {
    b.add(tube(0.09, 0.09, 0.24, 10), { c: "#f775ac", at: [x, y + dy, 0.06], rot: [0, 0, PI / 2 + tilt] });
  }
}

function broom(b: Bag, at: V3, rot: V3): void {
  const stick = new Bag().add(tube(0.035, 0.035, 0.9, 8), { c: "#ffffff", tex: "kayu" }).add(cone(0.2, 0.46, 12), { c: "#e8bd58", at: [0, 0.62, 0], rot: [PI, 0, 0] })
    .add(ring(0.075, 0.03), { c: "#df3f3c", at: [0, 0.45, 0], rot: [PI / 2, 0, 0] });
  b.add(stick.geometry(), { at, rot });
}

function peci(b: Bag, y: number): void {
  b.add(tube(0.33, 0.37, 0.24, 20), { c: "#f7f2e4", at: [0, y + 0.4, -0.02], rot: [-0.08, 0, 0] });
  b.add(ring(0.355, 0.018), { c: "#b4a68a", at: [0, y + 0.33, -0.015], rot: [PI / 2 - 0.08, 0, 0] });
}

function tasbih(b: Bag, at: V3): void {
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2;
    b.add(sphere(0.035, 8, 6), { c: "#bd7c3a", at: [at[0] + Math.cos(a) * 0.12, at[1] + Math.sin(a) * 0.15, at[2]] });
  }
}

function towel(b: Bag): void {
  b.add(ring(0.24, 0.055), { c: "#f4f1ff", at: [0, 0.93, 0], rot: [PI / 2 - 0.15, 0, 0] });
  b.add(box(0.12, 0.34, 0.07), { c: "#f4f1ff", at: [-0.16, 0.76, 0.22], rot: [-0.12, 0, 0.06] });
}

function bowl(b: Bag, at: V3): void {
  b.add(dome(0.17, 0.5), { c: "#ffffff", at: [at[0], at[1] + 0.02, at[2]], rot: [PI, 0, 0] });
  b.add(ring(0.17, 0.02), { c: "#df3f3c", at: [at[0], at[1] + 0.02, at[2]], rot: [PI / 2, 0, 0] });
  for (const [x, z] of [[-0.07, 0], [0.07, 0.03], [0, -0.06]] as const) b.add(sphere(0.072), { c: "#a9714f", at: [at[0] + x, at[1] + 0.06, at[2] + z] });
  b.add(sphere(0.03), { c: "#56a35c", at: [at[0] + 0.02, at[1] + 0.13, at[2] + 0.02] });
}

function headband(b: Bag, y: number): void {
  b.add(ring(0.42, 0.055), { c: "#df3f3c", at: [0, y + 0.19, 0], rot: [PI / 2, 0, 0] });
  for (const s of [-1, 1]) b.add(box(0.09, 0.36, 0.04), { c: "#df3f3c", at: [s * 0.08, y + 0.02, -0.5], rot: [0.5, 0, s * 0.35] });
}

function shroudKnot(b: Bag, y: number): void {
  b.add(cone(0.17, 0.3, 8), { c: "#ffffff", tex: "kafan", at: [0, y + 0.56, -0.02], rot: [-0.2, 0, 0.2] });
  b.add(ring(0.11, 0.035), { c: "#cfd2ee", at: [0, y + 0.46, -0.02], rot: [PI / 2, 0.2, 0] });
}

function bigEars(b: Bag, y: number, color: string): void {
  for (const s of [-1, 1]) {
    b.add(cone(0.16, 0.46, 8), { c: color, at: [s * 0.57, y + 0.08, -0.04], rot: [0, 0, -s * 1.25], size: [1, 1, 0.4] });
    b.add(cone(0.08, 0.3, 8), { c: "#e2708f", at: [s * 0.55, y + 0.075, 0.015], rot: [0, 0, -s * 1.25], size: [1, 1, 0.3] });
  }
}

function longHair(b: Bag, y: number, flower: string | null): void {
  b.add(dome(0.47, 0.58), { c: "#2a1b30", at: [0, y + 0.02, -0.06], rot: [-0.55, 0, 0] });
  b.add(lathe([[0.02, -0.8], [0.3, -0.7], [0.44, -0.25], [0.45, 0.1], [0.3, 0.38], [0.01, 0.44]], 16), { c: "#1d1124", at: [0, y, -0.17], size: [1.05, 1, 0.55] });
  for (const s of [-1, 1]) b.add(capsule(0.085, 0.55), { c: "#2a1b30", at: [s * 0.4, y - 0.2, 0.06], rot: [0, 0, s * 0.12] });
  if (!flower) return;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2;
    b.add(sphere(0.07), { c: flower, at: [0.3 + Math.cos(a) * 0.08, y + 0.32 + Math.sin(a) * 0.08, 0.3], size: [1, 1, 0.4] });
  }
  b.add(sphere(0.045), { c: "#ffc93c", at: [0.3, y + 0.32, 0.34] });
}

function horns(b: Bag, y: number): void {
  for (const s of [-1, 1]) {
    b.add(cone(0.11, 0.3, 10), { c: "#f1e3bd", at: [s * 0.33, y + 0.42, 0], rot: [0, 0, -s * 0.55] });
    b.add(cone(0.065, 0.22, 10), { c: "#d9c48f", at: [s * 0.47, y + 0.63, 0], rot: [0, 0, -s * 0.05] });
  }
}

/** Nyala api: kerucut yang nyala sendiri, dikedip-kedipin tiap frame. */
function flame(rig: Rig, parent: Group, at: V3, size: number, color: string): void {
  const mesh = new Mesh(cone(size, size * 2.6, 8), new MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false }));
  mesh.position.set(at[0], at[1] + size, at[2]);
  mesh.userData.size = 1;
  parent.add(mesh);
  rig.flames.push(mesh);
}

/* ------------------------------------------------------------------ karakter */

const SKIN = "#eeb17c";
const SKIN_LIGHT = "#f7c495";
const SKIN_DARK = "#cf8f5f";
const PALE = "#d5ead3";
const GHOUL = "#93d69a";
const FUR = "#8a4d68";

const DESIGNS: Record<UnitKind, Design> = {
  hansip: {
    head: 1.3, shoulder: [0.34, 0.84, 0], hip: [0.14, 0.4, 0], scale: 1, gait: "jalan",
    build: (b) => {
      torso(b.body, "#ffffff", "seragam", 1.05);
      b.body.add(ring(0.29, 0.045), { c: "#7a4a22", at: [0, 0.47, 0], rot: [PI / 2, 0, 0], size: [1.05, 0.88, 1] });
      b.body.add(box(0.12, 0.1, 0.05), { c: "#ffc93c", at: [0, 0.47, 0.27] });
      for (const y of [0.6, 0.71, 0.82]) b.body.add(sphere(0.028), { c: "#ffc93c", at: [0.02, y, 0.265] });
      b.head.add(sphere(0.43), { c: SKIN });
      eyes(b.head, 0.16, 0.0, 0.35, 0.11);
      brows(b.head, 0.16, 0.14, 0.42, "#2a1b30", 0.3, 0.06);
      b.head.add(sphere(0.07), { c: SKIN_DARK, at: [0, -0.08, 0.44] });
      for (const s of [-1, 1]) b.head.add(capsule(0.045, 0.13), { c: "#2a1b30", at: [s * 0.1, -0.16, 0.41], rot: [0, s * 0.3, PI / 2 + s * 0.35] });
      grin(b.head, -0.25, 0.36, 0.1);
      helmet(b.head, 0);
      arm(b.armR, "#ffffff", SKIN, "seragam");
      b.armR.add(tube(0.055, 0.04, 0.55, 8), { c: "#ffffff", tex: "kayu", at: [0.02, -0.4, 0.2], rot: [1.25, 0, 0] });
      arm(b.armL, "#ffffff", SKIN, "seragam");
      potLid(b.armL, [-0.02, -0.34, 0.2]);
      leg(b.legL, "#2c2641", "#1b1630");
      leg(b.legR, "#2c2641", "#1b1630");
    },
    gear: (b) => {
      helmet(b.head, 0);
      potLid(b.body, [0, 0.68, -0.34], [-PI / 2, 0, 0]);
    },
  },
  bocah: {
    head: 1.14, shoulder: [0.29, 0.74, 0], hip: [0.13, 0.34, 0], scale: 0.9, gait: "jalan",
    build: (b) => {
      torso(b.body, "#ffffff", "garis", 0.9);
      b.body.add(tube(0.27, 0.3, 0.16, 16), { c: "#4570d0", at: [0, 0.39, 0], size: [1, 1, 0.85] });
      b.head.add(sphere(0.43), { c: SKIN_LIGHT });
      for (const [x, z] of [[-0.24, 0.28], [-0.08, 0.36], [0.1, 0.35], [0.25, 0.28]] as const) b.head.add(cone(0.09, 0.2, 7), { c: "#2a1b30", at: [x, 0.25, z], rot: [2.3, 0, x] });
      eyes(b.head, 0.16, -0.02, 0.35, 0.12);
      brows(b.head, 0.16, 0.14, 0.42, "#2a1b30", 0.18);
      grin(b.head, -0.21, 0.37, 0.13);
      blush(b.head, 0.28, -0.12, 0.35);
      cap(b.head, 0);
      arm(b.armR, "#ffc930", SKIN_LIGHT);
      for (const s of [-1, 1]) b.armR.add(tube(0.028, 0.028, 0.24, 7), { c: "#ffffff", tex: "kayu", at: [s * 0.08, -0.29, 0.14], rot: [0.5, 0, -s * 0.55] });
      b.armR.add(tube(0.035, 0.035, 0.2, 7), { c: "#ffffff", tex: "kayu", at: [0, -0.45, 0.07], rot: [0.5, 0, 0] });
      b.armR.add(ring(0.14, 0.018, PI), { c: "#ff5d4a", at: [0, -0.2, 0.19], rot: [PI + 0.5, 0, 0] });
      arm(b.armL, "#ffc930", SKIN_LIGHT);
      leg(b.legL, SKIN_LIGHT, "#df3f3c", 0.16, 0.085);
      leg(b.legR, SKIN_LIGHT, "#df3f3c", 0.16, 0.085);
    },
    gear: (b) => cap(b.head, 0),
  },
  emak: {
    head: 1.3, shoulder: [0.33, 0.84, 0], hip: [0.15, 0.3, 0], scale: 1.02, gait: "jalan",
    build: (b) => {
      b.body.add(lathe([[0.01, 0.16], [0.46, 0.18], [0.36, 0.45], [0.27, 0.72], [0.26, 0.84], [0.13, 0.97], [0.01, 0.99]]), { tex: "bunga", size: [1, 1, 0.9] });
      b.body.add(ring(0.45, 0.028), { c: "#4f2175", at: [0, 0.19, 0], rot: [PI / 2, 0, 0], size: [1, 0.9, 1] });
      b.head.add(sphere(0.43), { c: SKIN_LIGHT });
      b.head.add(dome(0.455, 0.52), { c: "#2a1b30", at: [0, 0.02, -0.02], rot: [-0.55, 0, 0] });
      b.head.add(sphere(0.21), { c: "#2a1b30", at: [0.05, 0.22, -0.46] });
      eyes(b.head, 0.16, -0.01, 0.35, 0.11);
      brows(b.head, 0.16, 0.14, 0.42, "#2a1b30", 0.42);
      grin(b.head, -0.23, 0.36, 0.14);
      blush(b.head, 0.28, -0.12, 0.35, "#ff5d6d");
      for (const s of [-1, 1]) b.head.add(sphere(0.055), { c: "#ffc93c", at: [s * 0.44, -0.12, 0] });
      curlers(b.head, 0);
      arm(b.armR, "#ffffff", SKIN_LIGHT, "bunga");
      broom(b.armR, [0.04, -0.08, 0.2], [0.45, 0, -0.18]);
      arm(b.armL, "#ffffff", SKIN_LIGHT, "bunga");
      b.armL.add(box(0.19, 0.34, 0.05, 0.09), { c: "#2a9c85", at: [0, -0.46, 0.1], rot: [-0.5, 0, 0] });
      leg(b.legL, SKIN_LIGHT, "#2a9c85", 0.08, 0.08);
      leg(b.legR, SKIN_LIGHT, "#2a9c85", 0.08, 0.08);
    },
    gear: (b) => {
      curlers(b.head, 0);
      broom(b.body, [0.1, 0.85, -0.36], [-0.15, 0, -0.55]);
    },
  },
  ustaz: {
    head: 1.3, shoulder: [0.32, 0.86, 0], hip: [0.13, 0.36, 0], scale: 1, gait: "jalan",
    build: (b) => {
      b.body.add(lathe([[0.01, 0.55], [0.3, 0.56], [0.31, 0.68], [0.27, 0.86], [0.14, 0.99], [0.01, 1.0]]), { c: "#fbf7ea", size: [1, 1, 0.85] });
      b.body.add(lathe([[0.01, 0.18], [0.3, 0.19], [0.28, 0.45], [0.29, 0.6], [0.01, 0.6]]), { tex: "sarung", size: [1, 1, 0.85] });
      for (const y of [0.66, 0.77, 0.88]) b.body.add(sphere(0.025), { c: "#ffc93c", at: [0, y, 0.265] });
      b.head.add(sphere(0.42), { c: SKIN_DARK });
      b.head.add(sphere(0.3), { c: "#57464a", at: [0, -0.23, 0.14], size: [1.15, 0.85, 0.85] });
      for (const s of [-1, 1]) b.head.add(capsule(0.035, 0.12), { c: "#57464a", at: [s * 0.09, -0.13, 0.41], rot: [0, 0, PI / 2 + s * 0.2] });
      grin(b.head, -0.21, 0.405, 0.07);
      eyes(b.head, 0.16, 0.03, 0.34, 0.095);
      brows(b.head, 0.16, 0.17, 0.4, "#3a2c30", -0.12, 0.055);
      b.head.add(sphere(0.065), { c: "#b87a4c", at: [0, -0.06, 0.43] });
      peci(b.head, 0);
      arm(b.armR, "#fbf7ea", SKIN_DARK);
      tasbih(b.armR, [0.02, -0.46, 0.08]);
      arm(b.armL, "#fbf7ea", SKIN_DARK);
      leg(b.legL, SKIN_DARK, "#8a5529", 0.1, 0.085);
      leg(b.legR, SKIN_DARK, "#8a5529", 0.1, 0.085);
    },
    gear: (b) => {
      peci(b.head, 0);
      tasbih(b.body, [0, 0.72, 0.34]);
    },
  },
  bakso: {
    head: 1.3, shoulder: [0.34, 0.84, 0], hip: [0.14, 0.4, 0], scale: 1, gait: "jalan",
    build: (b) => {
      torso(b.body, "#4570d0");
      b.body.add(box(0.36, 0.34, 0.06), { c: "#e2b45c", at: [0, 0.56, 0.25], rot: [-0.06, 0, 0] });
      towel(b.body);
      b.head.add(sphere(0.43), { c: SKIN_DARK });
      eyes(b.head, 0.16, 0.0, 0.35, 0.095);
      brows(b.head, 0.16, 0.13, 0.42, "#2a1b30", -0.1);
      for (const s of [-1, 1]) b.head.add(capsule(0.028, 0.12), { c: "#2a1b30", at: [s * 0.09, -0.13, 0.425], rot: [0, 0, PI / 2 + s * 0.18] });
      grin(b.head, -0.22, 0.37, 0.12);
      b.head.add(dome(0.45, 0.42), { c: "#f3ecdc", at: [0, 0.08, 0] });
      b.head.add(box(0.46, 0.05, 0.26, 0.02), { c: "#d9ccaf", at: [0, 0.24, 0.45], rot: [0.16, 0, 0] });
      arm(b.armR, "#4570d0", SKIN_DARK);
      b.armR.add(tube(0.022, 0.022, 0.42, 7), { c: "#ffffff", tex: "logam", at: [0.02, -0.4, 0.2], rot: [1.15, 0, 0] });
      b.armR.add(dome(0.1, 0.5), { c: "#ffffff", tex: "logam", at: [0.02, -0.3, 0.4], rot: [PI, 0, 0] });
      arm(b.armL, "#4570d0", SKIN_DARK);
      bowl(b.armL, [0, -0.36, 0.17]);
      leg(b.legL, "#2c2641", "#8a5529");
      leg(b.legR, "#2c2641", "#8a5529");
    },
    gear: (b) => {
      towel(b.body);
      bowl(b.body, [0, 0.62, -0.42]);
    },
  },
  silat: {
    head: 1.3, shoulder: [0.33, 0.84, 0], hip: [0.17, 0.42, 0], scale: 1, gait: "jalan",
    build: (b) => {
      torso(b.body, "#ffffff", "hitam");
      b.body.add(ring(0.29, 0.06), { c: "#df3f3c", at: [0, 0.48, 0], rot: [PI / 2, 0, 0], size: [1, 0.86, 1] });
      b.body.add(box(0.1, 0.3, 0.05), { c: "#df3f3c", at: [0.14, 0.34, 0.25], rot: [0, 0, 0.2] });
      for (const s of [-1, 1]) b.body.add(box(0.07, 0.34, 0.03), { c: "#ffc93c", at: [s * 0.07, 0.75, 0.262], rot: [-0.1, 0, s * 0.42] });
      b.head.add(sphere(0.43), { c: SKIN });
      b.head.add(dome(0.455, 0.5), { c: "#170f22", at: [0, 0.03, -0.03], rot: [-0.45, 0, 0] });
      b.head.add(sphere(0.15), { c: "#170f22", at: [0, 0.48, -0.12] });
      eyes(b.head, 0.16, -0.02, 0.35, 0.1);
      brows(b.head, 0.16, 0.11, 0.43, "#170f22", 0.45, 0.055);
      grin(b.head, -0.22, 0.37, 0.09, false);
      headband(b.head, 0);
      arm(b.armR, "#2c2641", SKIN, "polos", 0.1);
      b.armR.add(ring(0.085, 0.03), { c: "#df3f3c", at: [0, -0.24, 0], rot: [PI / 2, 0, 0] });
      arm(b.armL, "#2c2641", SKIN, "polos", 0.1);
      b.armL.add(ring(0.085, 0.03), { c: "#df3f3c", at: [0, -0.24, 0], rot: [PI / 2, 0, 0] });
      leg(b.legL, "#2c2641", SKIN, 0.2, 0.12);
      leg(b.legR, "#2c2641", SKIN, 0.2, 0.12);
    },
    gear: (b) => headband(b.head, 0),
  },
  pocong: {
    head: 1.3, shoulder: [0.3, 0.8, 0], hip: [0.1, 0.2, 0], scale: 1.02, gait: "loncat",
    build: (b) => {
      b.body.add(lathe([[0.01, 0.02], [0.2, 0.05], [0.14, 0.17], [0.27, 0.42], [0.36, 0.72], [0.31, 0.95], [0.2, 1.05], [0.01, 1.08]]), { tex: "kafan", size: [1, 1, 0.82] });
      for (const [r, y] of [[0.155, 0.17], [0.31, 0.53], [0.285, 0.99]] as const) b.body.add(ring(r, 0.035), { c: "#c4c8e8", at: [0, y, 0], rot: [PI / 2, 0, 0], size: [1.03, 0.84, 1] });
      b.head.add(sphere(0.47), { tex: "kafan", size: [1, 1.04, 0.96] });
      b.head.add(sphere(0.33), { c: PALE, at: [0, -0.02, 0.19], size: [1, 1.05, 0.85] });
      b.head.add(sphere(0.12), { c: "#5a4a7a", at: [-0.13, 0.04, 0.42], size: [1, 1, 0.3] });
      b.head.add(sphere(0.11), { c: "#5a4a7a", at: [0.13, 0.04, 0.42], size: [1, 1, 0.3] });
      b.head.add(sphere(0.09), { c: "#fffbe0", at: [-0.13, 0.04, 0.45], size: [1, 1.1, 0.5] });
      b.head.add(sphere(0.065), { c: "#fffbe0", at: [0.13, 0.05, 0.45], size: [1, 1, 0.5] });
      b.head.add(sphere(0.04), { c: "#190d2b", at: [-0.12, 0.03, 0.5] });
      b.head.add(sphere(0.022), { c: "#190d2b", at: [0.12, 0.05, 0.49] });
      grin(b.head, -0.18, 0.43, 0.11);
      shroudKnot(b.head, 0);
    },
    gear: (b) => {
      shroudKnot(b.head, 0);
      for (const y of [0.45, 0.68]) b.body.add(ring(0.34, 0.035), { c: "#eceefa", at: [0, y, 0], rot: [PI / 2, 0.18, 0], size: [1.03, 0.9, 1] });
    },
  },
  tuyul: {
    head: 1.0, shoulder: [0.25, 0.62, 0], hip: [0.12, 0.28, 0], scale: 0.9, gait: "jalan",
    build: (b) => {
      b.body.add(lathe([[0.01, 0.26], [0.2, 0.28], [0.24, 0.45], [0.19, 0.65], [0.1, 0.74], [0.01, 0.75]]), { c: GHOUL, size: [1, 1, 0.9] });
      b.body.add(lathe([[0.01, 0.24], [0.28, 0.2], [0.23, 0.4], [0.01, 0.42]], 9), { c: "#e8963a", tex: "anyam", size: [1, 1, 0.9] });
      b.head.add(sphere(0.45), { c: GHOUL, size: [1.05, 0.98, 1] });
      b.head.add(sphere(0.09), { c: "#efffe9", at: [-0.17, 0.34, 0.24], size: [1, 0.5, 0.7] });
      eyes(b.head, 0.17, 0.01, 0.36, 0.13, "#fff6a8");
      brows(b.head, 0.17, 0.2, 0.42, "#2c5a3a", 0.35);
      grin(b.head, -0.22, 0.37, 0.18);
      for (const s of [-1, 1]) b.head.add(cone(0.035, 0.08, 6), { c: "#ffffff", at: [s * 0.08, -0.22, 0.45], rot: [PI, 0, 0] });
      bigEars(b.head, 0, GHOUL);
      arm(b.armR, GHOUL, GHOUL, "polos", 0.072, 0.2);
      b.armR.add(sphere(0.14), { c: "#8fe6ff", at: [0, -0.38, 0.14] });
      arm(b.armL, GHOUL, GHOUL, "polos", 0.072, 0.2);
      leg(b.legL, GHOUL, "#5da86a", 0.08, 0.075);
      leg(b.legR, GHOUL, "#5da86a", 0.08, 0.075);
    },
    gear: (b) => bigEars(b.head, 0, GHOUL),
  },
  kunti: {
    head: 1.34, shoulder: [0.3, 0.9, 0], hip: [0.1, 0.3, 0], scale: 1.02, gait: "melayang",
    build: (b) => {
      b.body.add(lathe([[0.02, 0.0], [0.2, 0.12], [0.3, 0.05], [0.42, 0.14], [0.3, 0.5], [0.22, 0.8], [0.22, 0.92], [0.11, 1.02], [0.01, 1.04]], 14), { tex: "gaun", size: [1, 1, 0.85] });
      b.head.add(sphere(0.4), { c: PALE, size: [0.98, 1.05, 1] });
      eyes(b.head, 0.14, 0.0, 0.33, 0.095, "#ffffff", "#c3173c");
      brows(b.head, 0.14, 0.14, 0.39, "#2a1b30", 0.3, 0.03);
      b.head.add(sphere(0.09), { c: "#5a0d2c", at: [0, -0.2, 0.35], size: [0.9, 1.25, 0.5] });
      longHair(b.head, 0, "#fff8e0");
      for (const s of [b.armL, b.armR]) {
        arm(s, "#ffffff", PALE, "gaun", 0.075, 0.3);
        for (const x of [-0.05, 0, 0.05]) s.add(cone(0.018, 0.11, 5), { c: "#c3173c", at: [x, -0.46, 0.05], rot: [PI - 0.4, 0, x * 3] });
      }
    },
    gear: (b) => longHair(b.head, 0, "#fff8e0"),
  },
  gende: {
    head: 1.34, shoulder: [0.55, 0.96, 0], hip: [0.22, 0.34, 0], scale: 1.18, gait: "jalan",
    build: (b) => {
      b.body.add(sphere(0.52), { tex: "bulu", at: [0, 0.72, -0.02], size: [1.12, 1.05, 0.88] });
      b.body.add(sphere(0.34), { c: "#c88a94", at: [0, 0.62, 0.22], size: [1.05, 1, 0.75] });
      for (const [x, y] of [[-0.4, 1.05], [0.4, 1.05], [-0.54, 0.75], [0.54, 0.75]] as const) b.body.add(cone(0.14, 0.3, 7), { tex: "bulu", at: [x, y, -0.08], rot: [0, 0, -x * 1.9] });
      b.head.add(sphere(0.4), { tex: "bulu" });
      b.head.add(sphere(0.32), { c: "#c88a94", at: [0, -0.05, 0.17], size: [1.1, 1, 0.85] });
      eyes(b.head, 0.14, 0.03, 0.4, 0.085, "#ffe04a", "#b0141c");
      brows(b.head, 0.15, 0.15, 0.47, "#3a1a2c", 0.5, 0.085);
      b.head.add(sphere(0.09), { c: "#5d2f48", at: [0, -0.09, 0.46], size: [1.2, 0.8, 0.7] });
      grin(b.head, -0.22, 0.39, 0.17, false);
      for (const s of [-1, 1]) b.head.add(cone(0.045, 0.16, 7), { c: "#fffbe8", at: [s * 0.11, -0.18, 0.47] });
      horns(b.head, 0);
      for (const s of [b.armL, b.armR]) {
        s.add(capsule(0.16, 0.38), { tex: "bulu", at: [0, -0.24, 0] });
        s.add(sphere(0.2), { tex: "bulu", at: [0, -0.58, 0.02] });
        for (const x of [-0.09, 0, 0.09]) s.add(cone(0.04, 0.14, 6), { c: "#fffbe8", at: [x, -0.74, 0.1], rot: [PI - 0.35, 0, 0] });
      }
      leg(b.legL, FUR, "#4b2438", 0.14, 0.17);
      leg(b.legR, FUR, "#4b2438", 0.14, 0.17);
    },
    gear: (b) => horns(b.head, 0),
  },
  banas: {
    head: 1.0, shoulder: [0.3, 0.8, 0], hip: [0.1, 0.3, 0], scale: 1.05, gait: "melayang",
    build: (b, rig) => {
      b.head.add(sphere(0.42), { c: "#ffd59a" });
      b.head.add(sphere(0.25), { c: "#ffc27a", at: [0, -0.24, 0.1], size: [1.15, 0.75, 1] });
      for (const s of [-1, 1]) b.head.add(sphere(0.13), { c: "#3a0d10", at: [s * 0.16, 0.03, 0.34], size: [1, 1, 0.5] });
      for (const s of [-1, 1]) b.head.add(sphere(0.055), { c: "#ffe04a", at: [s * 0.15, 0.03, 0.42] });
      brows(b.head, 0.17, 0.18, 0.4, "#b0241c", 0.55, 0.07);
      grin(b.head, -0.21, 0.37, 0.17);
      for (const [x, y, z, size, color] of [
        [0, 0.3, -0.05, 0.2, "#ff7b25"], [-0.3, 0.18, -0.1, 0.15, "#ff5a1f"], [0.3, 0.18, -0.1, 0.15, "#ff5a1f"],
        [0, 0.05, -0.38, 0.24, "#ff6a1f"], [-0.42, -0.12, -0.05, 0.11, "#ffb020"], [0.42, -0.12, -0.05, 0.11, "#ffb020"],
        [0, 0.36, 0.08, 0.1, "#ffe066"],
      ] as const) flame(rig, rig.head, [x, y, z], size, color);
      flame(rig, rig.body, [0, 0.22, 0], 0.13, "#ff7b25");
    },
    gear: (_b, rig) => {
      for (const [x, size] of [[-0.24, 0.09], [0, 0.13], [0.24, 0.09]] as const) flame(rig, rig.head, [x, 0.4, -0.06], size, "#ff7b25");
    },
  },
  sundel: {
    head: 1.34, shoulder: [0.3, 0.9, 0], hip: [0.1, 0.3, 0], scale: 1.02, gait: "melayang",
    build: (b) => {
      b.body.add(lathe([[0.01, 0.04], [0.36, 0.08], [0.24, 0.42], [0.19, 0.66], [0.25, 0.86], [0.11, 1.02], [0.01, 1.04]], 16), { c: "#f3e7ee", tex: "gaun", size: [1, 1, 0.85] });
      b.body.add(ring(0.2, 0.035), { c: "#b3123a", at: [0, 0.66, 0], rot: [PI / 2, 0, 0], size: [1, 0.85, 1] });
      // lubang di punggung
      b.body.add(sphere(0.13), { c: "#1a0510", at: [0, 0.8, -0.19], size: [1, 1.25, 0.35] });
      b.body.add(ring(0.13, 0.025), { c: "#b3123a", at: [0, 0.8, -0.215], size: [1, 1.25, 1] });
      b.head.add(sphere(0.4), { c: "#e8dcec", size: [0.98, 1.05, 1] });
      eyes(b.head, 0.14, 0.0, 0.33, 0.095, "#fbe9ff", "#6d1b8a");
      brows(b.head, 0.14, 0.14, 0.39, "#2a1b30", -0.2, 0.03);
      b.head.add(sphere(0.08), { c: "#b3123a", at: [0, -0.19, 0.36], size: [1.3, 0.55, 0.5] });
      blush(b.head, 0.25, -0.1, 0.31, "#b98ad0");
      longHair(b.head, 0, "#b3123a");
      arm(b.armL, "#f3e7ee", "#e8dcec", "gaun", 0.075, 0.3);
      arm(b.armR, "#f3e7ee", "#e8dcec", "gaun", 0.075, 0.3);
    },
    gear: (b) => longHair(b.head, 0, "#b3123a"),
  },
};

function crown(b: Bag): void {
  b.add(tube(0.2, 0.17, 0.12, 14, true), { c: "#ffc93c", at: [0, 0.6, 0] });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2;
    b.add(cone(0.05, 0.14, 6), { c: "#ffd34d", at: [Math.sin(a) * 0.18, 0.72, Math.cos(a) * 0.18] });
  }
}

function group(parent: Group, at: V3): Group {
  const g = new Group();
  g.position.set(at[0], at[1], at[2]);
  parent.add(g);
  return g;
}

/** Model satu bidak. Hasil fusion: badan `kind`, ditempelin ciri khas `mate`. */
export function buildModel(kind: UnitKind, mate: UnitKind | null, mats: Materials): Rig {
  const design = DESIGNS[kind];
  const root = new Group();
  const body = group(root, [0, 0, 0]);
  const scale = design.scale * (mate ? 1.16 : 1);
  root.scale.setScalar(scale);
  const [sx, sy, sz] = design.shoulder;
  const [hx, hy, hz] = design.hip;
  const rig: Rig = {
    root,
    body,
    head: group(body, [0, design.head, 0]),
    armL: group(body, [-sx, sy, sz]),
    armR: group(body, [sx, sy, sz]),
    legL: group(root, [-hx, hy, hz]),
    legR: group(root, [hx, hy, hz]),
    flames: [],
    height: (design.head + 0.62) * scale,
    gait: design.gait,
  };
  const bags: Bags = { body: new Bag(), head: new Bag(), armL: new Bag(), armR: new Bag(), legL: new Bag(), legR: new Bag() };
  design.build(bags, rig);
  if (mate === kind) crown(bags.head);
  else if (mate) DESIGNS[mate].gear(bags, rig);
  const targets: [Bag, Group][] = [
    [bags.body, rig.body], [bags.head, rig.head], [bags.armL, rig.armL], [bags.armR, rig.armR], [bags.legL, rig.legL], [bags.legR, rig.legR],
  ];
  for (const [bag, parent] of targets) {
    if (!bag.empty) parent.add(meshOf(bag, mats));
  }
  // tangan agak kebuka biar nggak nempel badan
  rig.armL.rotation.z = -0.22;
  rig.armR.rotation.z = 0.22;
  return rig;
}

export function disposeModel(rig: Rig): void {
  rig.root.traverse((o) => {
    if (o instanceof Mesh && o.name !== "outline") o.geometry.dispose();
  });
  for (const f of rig.flames) {
    if (f.material instanceof MeshBasicMaterial) f.material.dispose();
  }
}
