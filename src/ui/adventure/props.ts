/** Benda gerak di lapangan adventure: penyelamat baris dan power yang jatuh. */
import { AdditiveBlending, type CanvasTexture, Group, Mesh, MeshBasicMaterial, Sprite, SpriteMaterial } from "three";
import type { Side } from "../../engine/types.ts";
import { Bag, box, capsule, cone, type Materials, meshOf, ring, sphere, tube } from "../three/builder.ts";

const PI = Math.PI;

/** Gerobak sayur: didorong kenceng nyapu satu baris. Ngadep +x. */
function gerobak(b: Bag): void {
  b.add(box(0.95, 0.36, 0.6), { c: "#c8372d", tex: "kayu", at: [0, 0.52, 0] });
  b.add(box(1.02, 0.07, 0.68), { c: "#ffd34d", at: [0, 0.72, 0] });
  for (const x of [-0.4, 0.4]) for (const z of [-0.26, 0.26]) b.add(tube(0.03, 0.03, 0.7, 6), { c: "#8a5529", at: [x, 1.05, z] });
  b.add(box(1.12, 0.07, 0.8), { c: "#2f9c78", tex: "genteng", at: [0, 1.42, 0], rot: [0, 0, 0.05] });
  for (const z of [-0.33, 0.33]) {
    b.add(ring(0.24, 0.05), { c: "#3a2418", at: [0.12, 0.27, z] });
    b.add(tube(0.05, 0.05, 0.1, 8), { c: "#ffd34d", at: [0.12, 0.27, z], rot: [PI / 2, 0, 0] });
    for (let i = 0; i < 3; i++) b.add(box(0.44, 0.04, 0.04), { c: "#8a5529", at: [0.12, 0.27, z], rot: [0, 0, (i * PI) / 3] });
  }
  for (const [x, z, c] of [[-0.25, 0.1, "#ff7a2a"], [0, -0.1, "#5fae3c"], [0.25, 0.08, "#e0322a"], [0.1, 0.16, "#f2cf4a"], [-0.12, -0.14, "#7dc24a"]] as const) b.add(sphere(0.13), { c, at: [x, 0.8, z] });
  for (const z of [-0.2, 0.2]) b.add(capsule(0.035, 0.4), { c: "#8a5529", at: [-0.66, 0.66, z], rot: [0, 0, PI / 2 + 0.2] });
}

/** Keranda terbang: penyelamat markas hantu. */
function keranda(b: Bag): void {
  b.add(box(1.15, 0.1, 0.56), { c: "#5a3a2a", tex: "kayu", at: [0, 0.5, 0] });
  for (const z of [-0.3, 0.3]) b.add(tube(0.035, 0.035, 1.6, 7), { c: "#c98f4a", tex: "kayu", at: [0, 0.48, z], rot: [0, 0, PI / 2] });
  b.add(capsule(0.27, 0.62), { c: "#2f9c78", at: [0, 0.68, 0], rot: [0, 0, PI / 2], size: [1, 1, 0.95] });
  for (const x of [-0.3, 0, 0.3]) b.add(ring(0.28, 0.025), { c: "#ffd34d", at: [x, 0.68, 0], rot: [0, PI / 2, 0] });
  for (const [x, c] of [[-0.45, "#fff6e0"], [-0.15, "#ff9ec6"], [0.15, "#fff6e0"], [0.45, "#ff9ec6"]] as const) b.add(sphere(0.07), { c, at: [x, 0.98, 0] });
}

export function buildRescue(side: Side, mats: Materials): Mesh {
  const bag = new Bag();
  if (side === "penjaga") gerobak(bag);
  else keranda(bag);
  return meshOf(bag, mats.prop);
}

export interface PowerLook {
  root: Group;
  shine: Sprite;
  spin: Mesh;
}

export const POWER_COLOR: Record<Side, string> = { penjaga: "#ffc93c", hantu: "#b98aff" };

/** Power: kendi kecil nyala buat penjaga, bola arwah buat hantu. */
export function buildPower(side: Side, halo: CanvasTexture): PowerLook {
  const root = new Group();
  const color = POWER_COLOR[side];
  const bag = new Bag();
  if (side === "penjaga") {
    bag.add(sphere(0.2), { c: "#ffb52a", at: [0, 0, 0], size: [1, 0.92, 1] });
    bag.add(tube(0.085, 0.11, 0.14, 12), { c: "#ffd86a", at: [0, 0.22, 0] });
    bag.add(ring(0.09, 0.03), { c: "#fff2b0", at: [0, 0.3, 0], rot: [PI / 2, 0, 0] });
    bag.add(ring(0.2, 0.022), { c: "#fff2b0", at: [0, 0.02, 0], rot: [PI / 2, 0, 0] });
  } else {
    bag.add(sphere(0.19), { c: "#d9b8ff" });
    bag.add(cone(0.15, 0.36, 9), { c: "#b98aff", at: [0.03, 0.22, 0], rot: [0, 0, -0.2] });
    for (const s of [-1, 1]) bag.add(sphere(0.04), { c: "#2a1048", at: [s * 0.075, 0.03, 0.17] });
  }
  const spin = new Mesh(bag.geometry(), new MeshBasicMaterial({ vertexColors: true }));
  const shine = new Sprite(new SpriteMaterial({ map: halo, color, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false, fog: false }));
  shine.scale.setScalar(1.25);
  root.add(shine, spin);
  return { root, shine, spin };
}
