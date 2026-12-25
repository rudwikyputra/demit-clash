import { AdditiveBlending, Mesh, MeshBasicMaterial, type Object3D } from "three";
import { Bag, box, capsule, cone, dome, lathe, ring, sphere, tube, type V3 } from "./builder.ts";

export const PI = Math.PI;

/** Bagian-bagian yang digerakin terpisah. */
export interface Rig {
  root: Object3D;
  body: Object3D;
  head: Object3D;
  armL: Object3D;
  armR: Object3D;
  legL: Object3D;
  legR: Object3D;
  /** api yang berkedip */
  flames: Mesh[];
  /** mata, digepengin pas kedip */
  eyes: Object3D | null;
  height: number;
  gait: "jalan" | "loncat" | "melayang";
}

export interface Bags {
  body: Bag;
  head: Bag;
  armL: Bag;
  armR: Bag;
  legL: Bag;
  legR: Bag;
}

export interface Design {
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
export function eyes(b: Bag, gap: number, y: number, z: number, r: number, white = "#ffffff", pupil = "#190d2b"): void {
  const lids = b.lids(y);
  for (const s of [-1, 1]) {
    lids.add(sphere(r), { c: white, at: [s * gap, 0, z], size: [1, 1.12, 0.6] });
    lids.add(sphere(r * 0.52), { c: pupil, at: [s * gap * 0.92, -r * 0.06, z + r * 0.5], size: [1, 1.1, 0.6] });
    lids.add(sphere(r * 0.17), { c: "#ffffff", at: [s * gap * 0.92 + r * 0.2, r * 0.24, z + r * 0.82] });
  }
}

/** Alis: tilt positif = galak. */
export function brows(b: Bag, gap: number, y: number, z: number, color: string, tilt: number, thick = 0.045): void {
  for (const s of [-1, 1]) b.add(box(0.19, thick, 0.06), { c: color, at: [s * gap, y, z], rot: [0, s * 0.25, s * tilt] });
}

export function grin(b: Bag, y: number, z: number, width: number, teeth = true): void {
  b.add(sphere(width, 14, 8), { c: "#5b1024", at: [0, y, z], size: [1, 0.55, 0.35] });
  if (teeth) b.add(box(width * 1.2, width * 0.22, 0.04), { c: "#ffffff", at: [0, y + width * 0.26, z + width * 0.3] });
}

export function blush(b: Bag, gap: number, y: number, z: number, color = "#ff7784"): void {
  for (const s of [-1, 1]) b.add(sphere(0.06), { c: color, at: [s * gap, y, z], size: [1.2, 0.7, 0.3] });
}

/** Tangan dari bahu ke bawah: lengan + kepalan. */
export function arm(b: Bag, color: string, skin: string, tex: "polos" | "bunga" | "hitam" | "bulu" | "seragam" | "gaun" = "polos", thick = 0.095, len = 0.26): void {
  b.add(capsule(thick, len), { c: color, tex, at: [0, -len / 2 - 0.02, 0] });
  b.add(sphere(thick * 1.12), { c: skin, at: [0, -len - thick - 0.02, 0.01] });
}

export function leg(b: Bag, pants: string, shoe: string, len = 0.2, thick = 0.11): void {
  b.add(capsule(thick, len), { c: pants, at: [0, -len / 2 - 0.04, 0] });
  b.add(box(0.21, 0.12, 0.3, 0.06), { c: shoe, at: [0, -len - 0.15, 0.04] });
}

export function torso(b: Bag, color: string, tex: "polos" | "seragam" | "hitam" | "garis" | "bulu" = "polos", wide = 1): void {
  b.add(lathe([[0.01, 0.34], [0.27, 0.36], [0.31, 0.55], [0.27, 0.82], [0.14, 0.96], [0.01, 0.98]]), { c: color, tex, size: [wide, 1, wide * 0.85] });
}

/* ------------------------------------------------------------------ benda khas */

export function helmet(b: Bag, y: number): void {
  b.add(dome(0.47, 0.46), { c: "#ffffff", tex: "seragam", at: [0, y + 0.06, -0.02], size: [1.04, 0.95, 1.04] });
  b.add(ring(0.47, 0.045), { c: "#3f6f28", at: [0, y + 0.13, -0.02], rot: [PI / 2 - 0.12, 0, 0] });
  b.add(tube(0.1, 0.1, 0.04, 5), { c: "#ffc93c", at: [0, y + 0.34, 0.37], rot: [PI / 2 - 0.55, 0, 0] });
}

export function potLid(b: Bag, at: V3, rot: V3 = [PI / 2, 0, 0]): void {
  b.add(tube(0.32, 0.32, 0.06, 20), { c: "#ffffff", tex: "logam", at, rot });
  b.add(ring(0.31, 0.025), { c: "#66708c", at, rot: [rot[0] - PI / 2, rot[1], rot[2]] });
  b.add(sphere(0.08), { c: "#2c2641", at: [at[0], at[1], at[2] + 0.07] });
}

export function cap(b: Bag, y: number): void {
  b.add(dome(0.44, 0.45), { c: "#df3f3c", at: [0, y + 0.07, -0.02] });
  b.add(box(0.42, 0.05, 0.3, 0.02), { c: "#b02634", at: [0, y + 0.17, -0.5], rot: [-0.2, 0, 0] });
  b.add(sphere(0.06), { c: "#f3ecdc", at: [0, y + 0.52, -0.02] });
}

export function curlers(b: Bag, y: number): void {
  for (const [x, dy, tilt] of [[-0.26, 0.34, 0.6], [0, 0.45, 0], [0.26, 0.34, -0.6]] as const) {
    b.add(tube(0.09, 0.09, 0.24, 10), { c: "#f775ac", at: [x, y + dy, 0.06], rot: [0, 0, PI / 2 + tilt] });
  }
}

export function broom(b: Bag, at: V3, rot: V3): void {
  const stick = new Bag().add(tube(0.035, 0.035, 0.9, 8), { c: "#ffffff", tex: "kayu" }).add(cone(0.2, 0.46, 12), { c: "#e8bd58", at: [0, 0.62, 0], rot: [PI, 0, 0] })
    .add(ring(0.075, 0.03), { c: "#df3f3c", at: [0, 0.45, 0], rot: [PI / 2, 0, 0] });
  b.add(stick.geometry(), { at, rot });
}

export function peci(b: Bag, y: number): void {
  b.add(tube(0.33, 0.37, 0.24, 20), { c: "#f7f2e4", at: [0, y + 0.4, -0.02], rot: [-0.08, 0, 0] });
  b.add(ring(0.355, 0.018), { c: "#b4a68a", at: [0, y + 0.33, -0.015], rot: [PI / 2 - 0.08, 0, 0] });
}

export function tasbih(b: Bag, at: V3): void {
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2;
    b.add(sphere(0.035, 8, 6), { c: "#bd7c3a", at: [at[0] + Math.cos(a) * 0.12, at[1] + Math.sin(a) * 0.15, at[2]] });
  }
}

export function towel(b: Bag): void {
  b.add(ring(0.24, 0.055), { c: "#f4f1ff", at: [0, 0.93, 0], rot: [PI / 2 - 0.15, 0, 0] });
  b.add(box(0.12, 0.34, 0.07), { c: "#f4f1ff", at: [-0.16, 0.76, 0.22], rot: [-0.12, 0, 0.06] });
}

export function bowl(b: Bag, at: V3): void {
  b.add(dome(0.17, 0.5), { c: "#ffffff", at: [at[0], at[1] + 0.02, at[2]], rot: [PI, 0, 0] });
  b.add(ring(0.17, 0.02), { c: "#df3f3c", at: [at[0], at[1] + 0.02, at[2]], rot: [PI / 2, 0, 0] });
  for (const [x, z] of [[-0.07, 0], [0.07, 0.03], [0, -0.06]] as const) b.add(sphere(0.072), { c: "#a9714f", at: [at[0] + x, at[1] + 0.06, at[2] + z] });
  b.add(sphere(0.03), { c: "#56a35c", at: [at[0] + 0.02, at[1] + 0.13, at[2] + 0.02] });
}

export function headband(b: Bag, y: number): void {
  b.add(ring(0.42, 0.055), { c: "#df3f3c", at: [0, y + 0.19, 0], rot: [PI / 2, 0, 0] });
  for (const s of [-1, 1]) b.add(box(0.09, 0.36, 0.04), { c: "#df3f3c", at: [s * 0.08, y + 0.02, -0.5], rot: [0.5, 0, s * 0.35] });
}

export function shroudKnot(b: Bag, y: number): void {
  b.add(cone(0.17, 0.3, 8), { c: "#ffffff", tex: "kafan", at: [0, y + 0.56, -0.02], rot: [-0.2, 0, 0.2] });
  b.add(ring(0.11, 0.035), { c: "#cfd2ee", at: [0, y + 0.46, -0.02], rot: [PI / 2, 0.2, 0] });
}

export function bigEars(b: Bag, y: number, color: string): void {
  for (const s of [-1, 1]) {
    b.add(cone(0.16, 0.46, 8), { c: color, at: [s * 0.57, y + 0.08, -0.04], rot: [0, 0, -s * 1.25], size: [1, 1, 0.4] });
    b.add(cone(0.08, 0.3, 8), { c: "#e2708f", at: [s * 0.55, y + 0.075, 0.015], rot: [0, 0, -s * 1.25], size: [1, 1, 0.3] });
  }
}

export function longHair(b: Bag, y: number, flower: string | null): void {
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

export function horns(b: Bag, y: number): void {
  for (const s of [-1, 1]) {
    b.add(cone(0.11, 0.3, 10), { c: "#f1e3bd", at: [s * 0.33, y + 0.42, 0], rot: [0, 0, -s * 0.55] });
    b.add(cone(0.065, 0.22, 10), { c: "#d9c48f", at: [s * 0.47, y + 0.63, 0], rot: [0, 0, -s * 0.05] });
  }
}

/** Nyala api: kerucut yang nyala sendiri, dikedip-kedipin tiap frame. */
export function flame(rig: Rig, parent: Object3D, at: V3, size: number, color: string): void {
  const mesh = new Mesh(cone(size, size * 2.6, 8), new MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false }));
  mesh.position.set(at[0], at[1] + size, at[2]);
  mesh.userData["flame"] = true;
  parent.add(mesh);
  rig.flames.push(mesh);
}

/* ------------------------------------------------------------------ karakter */

export const SKIN = "#eeb17c";
export const SKIN_LIGHT = "#f7c495";
export const SKIN_DARK = "#cf8f5f";
export const PALE = "#d5ead3";
export const GHOUL = "#93d69a";
export const FUR = "#8a4d68";
