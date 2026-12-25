/**
 * Lapangan di tengah kampung: tanah bergaris kapur, dikelilingin rumah, warung, pohon, dan kuburan.
 * Nggak ada yang ngambang; semuanya nempel di tanah yang sama sama bidaknya.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  OctahedronGeometry, PlaneGeometry, PointLight, Points, PointsMaterial, Quaternion, Sprite, SpriteMaterial, Vector3,
} from "three";
import { makeRng } from "../../engine/rng.ts";
import type { Origin } from "../../engine/types.ts";
import { cloudTexture, FIELD, fieldTexture, haloTexture, LAND, landTexture } from "./arena-art.ts";
import {
  bamboo, banana, beringin, castle, cross, deadTree, fence, grave, house, ironFence, pagoda, palm, paperHouse, pine, pumpkin, sakura,
  stoneLantern, torii, tower,
} from "./arena-props.ts";
import { Bag, box, capsule, cone, dome, type Materials, meshOf, ring, sphere, tube } from "./builder.ts";

const PI = Math.PI;

export interface Arena {
  root: Group;
  /** bangunan tinggi di tiap ujung; yang di sisi kamera disembunyiin biar nggak nutupin */
  tallHantu: Group;
  tallVillage: Group;
  lights: PointLight[];
  /** gerakin api, lampu gantung, kabut, dan kunang-kunang */
  tick: (now: number) => void;
}

/** Buang geometri dan bahan punya satu adegan; bahan bersama dibiarin. */
export function disposeScenery(root: Group, mats: Materials): void {
  root.traverse((o) => {
    if (o instanceof Sprite) {
      o.material.map?.dispose();
      o.material.dispose();
      return;
    }
    if (o instanceof Points) {
      o.geometry.dispose();
      if (o.material instanceof PointsMaterial) o.material.dispose();
      return;
    }
    if (!(o instanceof Mesh)) return;
    o.geometry.dispose();
    const materials = Array.isArray(o.material) ? o.material : [o.material];
    for (const material of materials) {
      if (material === mats.prop) continue;
      if (material instanceof MeshStandardMaterial) {
        material.map?.dispose();
        material.dispose();
      } else if (material instanceof MeshBasicMaterial) material.dispose();
    }
    if (o instanceof InstancedMesh) o.dispose();
  });
}

/** Satu hiasan: dibangun di titik nol, terus ditaruh, diputar, dan digedein. */
export interface Prop {
  build: (b: Bag, windows: Bag) => void;
  x: number;
  z: number;
  turn?: number;
  size?: number;
}

interface Theme {
  fog: string;
  flame: string;
  core: string;
  light: string;
  bulbs: readonly string[];
  mist: string;
  /** selalu keliatan */
  low: readonly Prop[];
  /** ujung sisi hantu dan sisi penjaga */
  far: readonly Prop[];
  near: readonly Prop[];
}

/** Candi bentar: gapura belah kembar dari bata, berundak, bertopi emas. */
export function candiBentar(b: Bag): void {
  for (const s of [-1, 1]) {
    const tiers: readonly (readonly [number, number, number])[] = [[1.35, 0.34, 0.8], [1.05, 0.72, 0.62], [0.82, 0.5, 0.54], [0.6, 0.42, 0.46], [0.42, 0.34, 0.4], [0.25, 0.28, 0.34]];
    let y = 0;
    for (const [w, h, d] of tiers) {
      // sisi dalamnya rata, undaknya ke luar
      const x = s * (0.62 + w / 2);
      b.add(box(w, h, d, 0.03), { c: "#c4684c", tex: "batu", at: [x, y + h / 2, 0] });
      b.add(box(w + 0.12, 0.09, d + 0.12, 0.03), { c: "#f2c866", at: [x + s * 0.03, y + h + 0.03, 0] });
      b.add(cone(0.09, 0.3, 4), { c: "#f2c866", at: [s * (0.66 + w), y + h + 0.2, 0], rot: [0, PI / 4, s * -0.5] });
      y += h + 0.08;
    }
    b.add(cone(0.14, 0.5, 6), { c: "#ffe08a", at: [s * 0.72, y + 0.2, 0] });
  }
  for (let i = 0; i < 3; i++) b.add(box(1.3 + i * 0.34, 0.14, 0.34), { c: "#a294a4", tex: "batu", at: [0, -0.02 - i * 0.14, 0.5 + i * 0.3] });
}

/** Gerbang batu lancip dengan jendela mawar. */
export function gothicArch(b: Bag, windows: Bag): void {
  for (const s of [-1, 1]) tower(b, windows, s * 1.35, 0, 0.42, 2.2);
  b.add(box(2.2, 0.55, 0.45), { c: "#8a90b8", tex: "batu", at: [0, 2.05, 0] });
  for (const s of [-1, 1]) b.add(box(1.25, 0.22, 0.45), { c: "#9aa0c4", tex: "batu", at: [s * 0.45, 2.62, 0], rot: [0, 0, s * -0.55] });
  b.add(ring(0.34, 0.07), { c: "#c8cfe8", at: [0, 2.42, 0.26] });
  windows.add(tube(0.3, 0.3, 0.05, 20), { at: [0, 2.42, 0.24], rot: [PI / 2, 0, 0] });
}

/** Warung kopi: meja, bangku, atap seng, toples. */
export function warung(b: Bag, windows: Bag): void {
  for (const x of [-0.95, 0.95]) for (const z of [-0.45, 0.45]) b.add(tube(0.05, 0.05, 1.5, 6), { tex: "kayu", at: [x, 0.75, z] });
  b.add(box(2.35, 0.08, 1.35), { c: "#4f8f8a", tex: "genteng", at: [0, 1.56, 0], rot: [0.16, 0, 0] });
  b.add(box(2, 0.62, 0.34), { c: "#b5793f", tex: "kayu", at: [0, 0.31, 0.36] });
  b.add(box(2.1, 0.07, 0.46), { c: "#d99a52", at: [0, 0.65, 0.38] });
  b.add(box(2, 1.2, 0.08), { c: "#7a5230", tex: "kayu", at: [0, 0.8, -0.48] });
  for (const [x, c] of [[-0.7, "#ff6a5a"], [-0.3, "#ffd34d"], [0.15, "#7dd66a"], [0.6, "#ff9ec6"]] as const) {
    b.add(tube(0.1, 0.1, 0.22, 10), { c, at: [x, 0.8, 0.38] });
    b.add(sphere(0.07), { c: "#e8e0d0", at: [x, 0.93, 0.38] });
  }
  b.add(box(1.7, 0.08, 0.3), { c: "#a86a38", tex: "kayu", at: [0, 0.3, 0.95] });
  for (const x of [-0.7, 0.7]) b.add(box(0.08, 0.3, 0.24), { c: "#7a5230", at: [x, 0.15, 0.95] });
  windows.add(sphere(0.12), { at: [0, 1.36, 0.3] });
}

/** Pos ronda: panggung kecil beratap, kentongan digantung. */
export function posRonda(b: Bag, windows: Bag): void {
  for (const x of [-0.7, 0.7]) for (const z of [-0.55, 0.55]) b.add(tube(0.07, 0.07, 1.7, 8), { tex: "kayu", at: [x, 0.85, z] });
  b.add(box(1.6, 0.14, 1.3), { tex: "anyam", at: [0, 0.45, 0] });
  b.add(box(1.6, 0.6, 0.08), { c: "#c99458", tex: "anyam", at: [0, 0.8, -0.6] });
  b.add(cone(1.4, 0.85, 4), { c: "#b84a3a", tex: "genteng", at: [0, 2.1, 0], rot: [0, PI / 4, 0] });
  b.add(capsule(0.13, 0.42), { c: "#d9a860", tex: "kayu", at: [0.55, 1.2, 0.62] });
  b.add(box(0.05, 0.3, 0.04), { c: "#3a2418", at: [0.55, 1.2, 0.75] });
  windows.add(sphere(0.1), { at: [0, 1.55, 0.4] });
}

/** Ayam kampung yang lagi nonton. */
export function chicken(b: Bag): void {
  b.add(sphere(0.16, 10, 8), { c: "#f2e8d8", at: [0, 0.2, 0], size: [1, 0.85, 1.25] });
  b.add(sphere(0.09), { c: "#f2e8d8", at: [0, 0.38, 0.16] });
  b.add(cone(0.035, 0.09, 6), { c: "#ffb020", at: [0, 0.37, 0.27], rot: [PI / 2, 0, 0] });
  b.add(sphere(0.04), { c: "#e0322a", at: [0, 0.47, 0.16] });
  b.add(cone(0.09, 0.2, 6), { c: "#d8c8b0", at: [0, 0.3, -0.2], rot: [-0.9, 0, 0] });
  for (const x of [-0.05, 0.05]) b.add(tube(0.012, 0.012, 0.12, 5), { c: "#ffb020", at: [x, 0.06, 0] });
}

export const bush = (b: Bag): void => {
  for (const [x, z, r, c] of [[0, 0, 0.36, "#ffffff"], [0.34, 0.12, 0.26, "#cfe8c0"], [-0.3, 0.1, 0.24, "#e8f4d0"]] as const) b.add(dome(r), { c, tex: "daun", at: [x, -0.02, z], size: [1, 0.85, 1] });
};

export const graves = (b: Bag): void => {
  grave(b, -0.8, 0, 0.1, 0.9);
  grave(b, 0.1, -0.5, -0.12, 0.75);
  grave(b, 0.9, 0.15, 0.06, 0.85);
};

/** Pagar bambu pendek sepanjang pinggir lapangan, ada celah buat lewat. */
function sideFence(build: (b: Bag, x0: number, z: number, n: number) => void): Prop[] {
  return [-1, 1].flatMap((s) =>
    [-2.9, 1.6].map((z): Prop => ({ build: (b) => build(b, -0.66, 0, 7), x: s * (FIELD.x + 0.35), z: z + 0.6, turn: PI / 2, size: 0.8 })),
  );
}

const THEMES: Record<Origin, Theme> = {
  nusantara: {
    fog: "#1b2142", flame: "#ff9a2a", core: "#ffe98a", light: "#ffa23a", mist: "#8f86d8",
    bulbs: ["#ffd76a", "#ff7a6a", "#7de8a0", "#ffd76a", "#8fd0ff"],
    low: [
      ...sideFence(fence),
      { build: (b, w) => house(b, w, 0, 0, 2.2, 0), x: -7.6, z: -2.3, turn: PI / 2, size: 1.15 },
      { build: warung, x: -7, z: 1, turn: PI / 2 },
      { build: (b, w) => house(b, w, 0, 0, 2, 0), x: -8, z: 4.2, turn: PI / 2 + 0.2, size: 1.1 },
      { build: posRonda, x: 7, z: -1.9, turn: -PI / 2 },
      { build: (b, w) => house(b, w, 0, 0, 2.2, 0), x: 7.7, z: 1.5, turn: -PI / 2, size: 1.15 },
      { build: (b) => palm(b, 0, 0, 3, -0.5), x: -6.3, z: -4.4 },
      { build: (b) => palm(b, 0, 0, 3.3, 0.55), x: 6.4, z: 4 },
      { build: (b) => palm(b, 0, 0, 2.7, 0.4), x: 8.6, z: -3.8 },
      { build: (b) => banana(b, 0, 0), x: -6, z: 2.8 },
      { build: (b) => banana(b, 0, 0), x: 6.1, z: -3.7, size: 1.1 },
      { build: (b) => banana(b, 0, 0), x: 6.2, z: 0 },
      { build: (b) => banana(b, 0, 0), x: -6.2, z: -0.7, size: 0.8 },
      { build: chicken, x: -5.65, z: 0.4, turn: 1.9 },
      { build: chicken, x: -5.9, z: 0.9, turn: 0.7, size: 0.8 },
      { build: chicken, x: 5.7, z: 1.1, turn: -2.2 },
      { build: bush, x: -5.8, z: 4.4 },
      { build: bush, x: 5.9, z: 2.5 },
      { build: bush, x: -5.7, z: -3.2, size: 0.8 },
      { build: bush, x: 5.6, z: -0.9, size: 0.7 },
    ],
    far: [
      { build: candiBentar, x: 0, z: -5.7, size: 0.95 },
      { build: graves, x: -2.9, z: -5.2 },
      { build: graves, x: 3, z: -5.3 },
      { build: (b) => beringin(b, 0, 0), x: -5.6, z: -6.4, size: 1.15 },
      { build: (b) => deadTree(b, 0, 0, 1.4), x: 5.4, z: -5.9 },
      { build: (b) => deadTree(b, 0, 0, 1.1), x: -1.9, z: -6.8 },
      { build: (b, w) => house(b, w, 0, 0, 2, 0), x: 7.6, z: -6.6, turn: -0.5 },
      { build: (b) => beringin(b, 0, 0), x: 2.6, z: -8.2 },
      { build: (b) => palm(b, 0, 0, 3.2, 0.4), x: -8.4, z: -5.8 },
    ],
    near: [
      { build: (b, w) => house(b, w, 0, 0, 2.2, 0), x: -4.2, z: 6.5, turn: 0.15, size: 1.1 },
      { build: (b, w) => house(b, w, 0, 0, 2, 0), x: 4.3, z: 6.6, turn: -0.2, size: 1.1 },
      { build: warung, x: 0.2, z: 6.9, turn: PI },
      { build: (b) => fence(b, -0.8, 0, 8), x: -1.9, z: 5.2 },
      { build: (b) => fence(b, -0.8, 0, 8), x: 2.1, z: 5.2 },
      { build: (b) => palm(b, 0, 0, 3.4, 0.5), x: -7.2, z: 6.2 },
      { build: (b) => palm(b, 0, 0, 3, -0.4), x: 7.4, z: 6 },
      { build: bush, x: -6, z: 5.6 },
      { build: bush, x: 6.2, z: 5.4 },
    ],
  },
  jepang: {
    fog: "#2c1a40", flame: "#ff5a6a", core: "#ffd0d8", light: "#ff8aa0", mist: "#e888c8",
    bulbs: ["#ff6a6a", "#ffd9a0", "#ff6a6a", "#ffb0d0"],
    low: [
      ...sideFence(fence),
      { build: (b, w) => paperHouse(b, w, 0, 0, 2.2, 0), x: -7.6, z: -2, turn: PI / 2, size: 1.15 },
      { build: (b, w) => paperHouse(b, w, 0, 0, 2, 0), x: -7.8, z: 2.4, turn: PI / 2, size: 1.1 },
      { build: (b, w) => paperHouse(b, w, 0, 0, 2.2, 0), x: 7.7, z: 1.2, turn: -PI / 2, size: 1.15 },
      { build: (b) => pagoda(b, 0, 0), x: 7.3, z: -2.6, size: 0.9 },
      ...[-2.6, 0, 2.6].flatMap((z): Prop[] => [-1, 1].map((s) => ({ build: (b) => stoneLantern(b, 0, 0, 0.9), x: s * 5.6, z }))),
      { build: (b) => sakura(b, 0, 0, 1), x: -6.3, z: -4.2 },
      { build: (b) => sakura(b, 0, 0, 1.1), x: 6.6, z: 3.9 },
      { build: (b) => sakura(b, 0, 0, 0.8), x: -6.4, z: 4.2 },
      { build: (b) => bamboo(b, 0, 0), x: 6.2, z: -4.2 },
      { build: (b) => bamboo(b, 0, 0), x: -6, z: 0.6 },
      { build: bush, x: 5.9, z: -1.2, size: 0.7 },
      { build: bush, x: -5.9, z: -3, size: 0.8 },
    ],
    far: [
      { build: (b) => torii(b, 0, 0, 1.1), x: 0, z: -5.6 },
      { build: (b) => stoneLantern(b, 0, 0, 1.1), x: -2.2, z: -5.3 },
      { build: (b) => stoneLantern(b, 0, 0, 1.1), x: 2.2, z: -5.3 },
      { build: (b) => sakura(b, 0, 0, 1.3), x: -4.6, z: -6.2 },
      { build: (b) => sakura(b, 0, 0, 1.2), x: 4.7, z: -6 },
      { build: (b) => bamboo(b, 0, 0), x: -3.2, z: -7 },
      { build: (b) => bamboo(b, 0, 0), x: 3.3, z: -7.2 },
      { build: (b) => pagoda(b, 0, 0), x: -8, z: -6.6 },
      { build: (b, w) => paperHouse(b, w, 0, 0, 2, 0), x: 7.6, z: -6.6, turn: -0.5 },
    ],
    near: [
      { build: (b, w) => paperHouse(b, w, 0, 0, 2.2, 0), x: -4.2, z: 6.5, turn: 0.15, size: 1.1 },
      { build: (b, w) => paperHouse(b, w, 0, 0, 2, 0), x: 4.3, z: 6.6, turn: -0.2, size: 1.1 },
      { build: (b) => torii(b, 0, 0, 0.8), x: 0, z: 6.4 },
      { build: (b) => fence(b, -0.8, 0, 8), x: -1.9, z: 5.2 },
      { build: (b) => fence(b, -0.8, 0, 8), x: 2.1, z: 5.2 },
      { build: (b) => sakura(b, 0, 0, 1.1), x: -7.2, z: 6 },
      { build: (b) => bamboo(b, 0, 0), x: 7.2, z: 6 },
    ],
  },
  eropa: {
    fog: "#131c36", flame: "#5ab8ff", core: "#d8f4ff", light: "#6ac4ff", mist: "#7a98d8",
    bulbs: ["#ffd76a", "#9ad8ff", "#ffd76a", "#d0b0ff"],
    low: [
      ...sideFence(ironFence),
      { build: (b, w) => house(b, w, 0, 0, 2.2, 0), x: -7.6, z: -2.3, turn: PI / 2, size: 1.15 },
      { build: (b, w) => tower(b, w, 0, 0, 0.7, 2.6), x: -7.4, z: 1 },
      { build: (b, w) => house(b, w, 0, 0, 2, 0), x: -8, z: 4, turn: PI / 2, size: 1.1 },
      { build: (b, w) => tower(b, w, 0, 0, 0.6, 2.2), x: 7, z: -2.4 },
      { build: (b, w) => house(b, w, 0, 0, 2.2, 0), x: 7.7, z: 1.4, turn: -PI / 2, size: 1.15 },
      { build: (b) => pine(b, 0, 0, 1.2), x: -6.3, z: -4.4 },
      { build: (b) => pine(b, 0, 0, 1.3), x: 6.5, z: 4 },
      { build: (b) => pine(b, 0, 0, 1), x: 8.6, z: -4 },
      { build: (b) => pine(b, 0, 0, 0.9), x: -6.2, z: 3 },
      { build: (b) => pumpkin(b, 0, 0, 0.3), x: -5.8, z: 0.4 },
      { build: (b) => pumpkin(b, 0, 0, 0.2), x: -6.2, z: 0.8 },
      { build: (b) => pumpkin(b, 0, 0, 0.26), x: 5.8, z: 0.9 },
      { build: (b) => cross(b, 0, 0, 0.12, 0.9), x: 6.1, z: -3.5 },
      { build: bush, x: 5.9, z: 2.6 },
      { build: bush, x: -5.8, z: -3, size: 0.8 },
    ],
    far: [
      { build: gothicArch, x: 0, z: -5.7 },
      { build: (b) => { cross(b, -0.7, 0, 0.14, 0.9); cross(b, 0.2, -0.5, -0.1, 0.75); cross(b, 0.9, 0.1, 0.06, 0.85); }, x: -2.9, z: -5.2 },
      { build: (b) => { cross(b, -0.7, 0, -0.1, 0.8); cross(b, 0.3, -0.4, 0.12, 0.9); }, x: 3, z: -5.3 },
      { build: (b) => deadTree(b, 0, 0, 1.6), x: -5.4, z: -6 },
      { build: (b) => deadTree(b, 0, 0, 1.4), x: 5.4, z: -5.9 },
      { build: (b, w) => castle(b, w, 0, 0), x: 4.5, z: -9, size: 0.9 },
      { build: (b) => pine(b, 0, 0, 1.4), x: -3.6, z: -7.4 },
      { build: (b) => pine(b, 0, 0, 1.2), x: -8, z: -6 },
      { build: (b, w) => house(b, w, 0, 0, 2, 0), x: 8, z: -6, turn: -0.5 },
    ],
    near: [
      { build: (b, w) => house(b, w, 0, 0, 2.2, 0), x: -4.2, z: 6.5, turn: 0.15, size: 1.1 },
      { build: (b, w) => house(b, w, 0, 0, 2, 0), x: 4.3, z: 6.6, turn: -0.2, size: 1.1 },
      { build: (b, w) => tower(b, w, 0, 0, 0.55, 2.4), x: 0, z: 6.8 },
      { build: (b) => ironFence(b, -0.8, 0, 8), x: -1.9, z: 5.2 },
      { build: (b) => ironFence(b, -0.8, 0, 8), x: 2.1, z: 5.2 },
      { build: (b) => pine(b, 0, 0, 1.3), x: -7.2, z: 6 },
      { build: (b) => pine(b, 0, 0, 1.2), x: 7.3, z: 6.1 },
    ],
  },
};

/** Semua hiasan satu kelompok digabung jadi dua jaring: badan dan jendela nyala. */
export function plant(props: readonly Prop[], mats: Materials, windowMat: MeshBasicMaterial): Group {
  const body = new Bag();
  const lit = new Bag();
  for (const prop of props) {
    const b = new Bag();
    const w = new Bag();
    prop.build(b, w);
    const size = prop.size ?? 1;
    const place = { at: [prop.x, 0, prop.z] as const, rot: [0, prop.turn ?? 0, 0] as const, size: [size, size, size] as const };
    if (!b.empty) body.add(b.geometry(), place);
    if (!w.empty) lit.add(w.geometry(), place);
  }
  const group = new Group();
  group.add(meshOf(body, mats.prop));
  if (!lit.empty) group.add(new Mesh(lit.geometry(), windowMat));
  return group;
}

/** Tiang di empat sudut lapangan, tali lampu gantung di dua sisinya. */
function stringLights(body: Bag, theme: Theme, root: Group, halo: ReturnType<typeof haloTexture>): { glow: PointsMaterial } {
  const x = FIELD.x + 0.15;
  const z = FIELD.z - 0.4;
  const spots: number[] = [];
  const colors: number[] = [];
  const bulbs = new Map<string, Bag>();
  const color = new Color();
  let n = 0;
  for (const s of [-1, 1]) {
    for (const end of [-1, 1]) {
      body.add(tube(0.05, 0.07, 1.9, 7), { tex: "kayu", at: [s * x, 0.95, end * z] });
      body.add(sphere(0.09), { c: "#e8b85a", at: [s * x, 1.92, end * z] });
    }
    for (const [from, to] of [[-z, 0], [0, z]] as const) {
      const at = (t: number): [number, number, number] => [s * x, 1.86 - Math.sin(PI * t) * 0.38, from + (to - from) * t];
      for (let i = 0; i < 10; i++) {
        const [ax, ay, az] = at(i / 10);
        const [, by, bz] = at((i + 1) / 10);
        body.add(box(0.015, 0.015, Math.hypot(by - ay, bz - az)), { c: "#1a1024", at: [ax, (ay + by) / 2, (az + bz) / 2], rot: [-Math.atan2(by - ay, bz - az), 0, 0] });
      }
      for (let i = 1; i < 6; i++) {
        const [bx, by, bz] = at(i / 6);
        const tone = theme.bulbs[n++ % theme.bulbs.length] ?? "#ffd76a";
        let bag = bulbs.get(tone);
        if (!bag) bulbs.set(tone, (bag = new Bag()));
        bag.add(sphere(0.065, 8, 6), { at: [bx, by - 0.08, bz] });
        spots.push(bx, by - 0.08, bz);
        color.set(tone).toArray(colors, colors.length);
      }
    }
    body.add(tube(0.05, 0.07, 1.9, 7), { tex: "kayu", at: [s * x, 0.95, 0] });
  }
  for (const [tone, bag] of bulbs) root.add(new Mesh(bag.geometry(), new MeshBasicMaterial({ color: tone })));
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(spots), 3));
  geo.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  const glow = new PointsMaterial({ map: halo, size: 0.75, vertexColors: true, transparent: true, opacity: 0.8, blending: AdditiveBlending, depthWrite: false });
  root.add(new Points(geo, glow));
  return { glow };
}

export function flat(width: number, depth: number, y: number, material: MeshStandardMaterial): Mesh {
  const geo = new PlaneGeometry(width, depth);
  geo.rotateX(-PI / 2);
  geo.translate(0, y, 0);
  const mesh = new Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

export const fogColor = (world: Origin): string => THEMES[world].fog;

export function buildArena(mats: Materials, world: Origin): Arena {
  const theme = THEMES[world];
  const root = new Group();
  const tallHantu = new Group();
  const tallVillage = new Group();
  root.add(tallHantu, tallVillage);
  const rnd = makeRng(41);
  const lights: PointLight[] = [];
  const moving = new Set<unknown>();

  root.add(
    flat(LAND.x * 2, LAND.z * 2, -0.02, new MeshStandardMaterial({ map: landTexture(world), roughness: 0.96, metalness: 0 })),
    flat(FIELD.x * 2, FIELD.z * 2, 0, new MeshStandardMaterial({ map: fieldTexture(world), transparent: true, roughness: 0.92, metalness: 0 })),
  );

  const windowMat = new MeshBasicMaterial({ color: new Color("#ffd474") });
  root.add(plant(theme.low, mats, windowMat));
  tallHantu.add(plant(theme.far, mats, windowMat));
  tallVillage.add(plant(theme.near, mats, windowMat));

  const halo = haloTexture();
  const body = new Bag();
  const { glow } = stringLights(body, theme, root, halo);
  // obor bambu di kanan kiri garis tengah
  const edge = FIELD.x + 0.15;
  const flames: Mesh[] = [];
  const halos: Sprite[] = [];
  const flameMat = new MeshBasicMaterial({ color: theme.flame, transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false });
  const coreMat = new MeshBasicMaterial({ color: theme.core });
  for (const x of [-edge, edge]) {
    body.add(tube(0.15, 0.09, 0.16, 10), { c: "#c9973f", at: [x, 1.95, 0] });
    for (const [r, h, mat] of [[0.16, 0.44, flameMat], [0.075, 0.25, coreMat]] as const) {
      const f = new Mesh(cone(r, h, 9), mat);
      f.position.set(x, 2 + h / 2, 0);
      root.add(f);
      flames.push(f);
      moving.add(f);
    }
    const shine = new Sprite(new SpriteMaterial({ map: halo, color: theme.flame, transparent: true, opacity: 0.6, blending: AdditiveBlending, depthWrite: false, fog: false }));
    shine.position.set(x, 2.2, 0);
    root.add(shine);
    halos.push(shine);
    moving.add(shine);
    const light = new PointLight(theme.light, 5.5, 9, 1.7);
    light.position.set(x * 0.92, 2.1, 0);
    root.add(light);
    lights.push(light);
  }
  // batu dan rumput kecil di pinggir lapangan
  for (let i = 0; i < 46; i++) {
    const s = i % 2 ? 1 : -1;
    const x = s * (FIELD.x + 0.5 + rnd() * 0.5);
    const z = (rnd() - 0.5) * FIELD.z * 2.3;
    body.add(dome(0.07 + rnd() * 0.1), { c: rnd() < 0.6 ? "#c8e0a8" : "#b8ac94", tex: "daun", at: [x, -0.02, z], size: [1, 0.9, 1] });
  }
  body.add(ring(0.3, 0.02), { c: "#c9973f", at: [0, 0.012, 0], rot: [PI / 2, 0, 0] });
  root.add(meshOf(body, mats.prop));

  // kabut tipis di ujung kuburan
  const mistMap = cloudTexture();
  const mists: { sprite: Sprite; x: number; phase: number }[] = [];
  for (const [x, z, w] of [[-4, -6, 6], [3.5, -6.3, 7], [0, -5.2, 4.5]] as const) {
    const sprite = new Sprite(new SpriteMaterial({ map: mistMap, color: theme.mist, transparent: true, opacity: 0.4, depthWrite: false }));
    sprite.position.set(x, 0.4, z);
    sprite.scale.set(w, w * 0.3, 1);
    tallHantu.add(sprite);
    mists.push({ sprite, x, phase: rnd() * PI * 2 });
    moving.add(sprite);
  }

  const bugs = fireflies(theme, rnd);
  root.add(bugs.mesh);
  // yang diem nggak usah diitung ulang tiap frame
  root.traverse((o) => {
    o.updateMatrix();
    o.matrixAutoUpdate = moving.has(o);
  });
  const tick = (now: number): void => {
    flames.forEach((f, i) => f.scale.set(1 + Math.sin(now * 11 + i) * 0.12, 1 + Math.sin(now * 9 + i * 1.7) * 0.22, 1));
    halos.forEach((h, i) => h.scale.setScalar(2 + Math.sin(now * 8 + i * 2) * 0.16));
    lights.forEach((l, i) => (l.intensity = 5.5 + Math.sin(now * 13 + i * 3) * 0.8));
    glow.opacity = 0.72 + Math.sin(now * 3.1) * 0.12;
    for (const m of mists) m.sprite.position.x = m.x + Math.sin(now * 0.12 + m.phase) * 0.9;
    bugs.tick(now);
  };
  return { root, tallHantu, tallVillage, lights, tick };
}

/** Kunang-kunang (di dunia lain jadi serpihan cahaya) yang ngambang di sekeliling arena. */
function fireflies(theme: Theme, rnd: () => number): { mesh: InstancedMesh; tick: (now: number) => void } {
  const mesh = new InstancedMesh(
    new OctahedronGeometry(0.045, 1),
    new MeshBasicMaterial({ color: theme.core, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false }),
    40,
  );
  mesh.frustumCulled = false;
  const homes = Array.from({ length: mesh.count }, () => ({
    x: (rnd() < 0.5 ? -1 : 1) * (5.2 + rnd() * 3), y: 0.3 + rnd() * 2, z: -7 + rnd() * 13, phase: rnd() * PI * 2,
  }));
  const m = new Matrix4();
  const still = new Quaternion();
  const tick = (now: number): void => {
    homes.forEach((h, i) => {
      const glow = 0.5 + 0.9 * Math.max(0, Math.sin(now * 1.7 + h.phase * 3));
      m.compose(
        new Vector3(h.x + Math.sin(now * 0.6 + h.phase) * 0.5, h.y + Math.sin(now * 0.9 + h.phase * 2) * 0.25, h.z + Math.cos(now * 0.5 + h.phase) * 0.5),
        still,
        new Vector3(glow, glow, glow),
      );
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  tick(0);
  return { mesh, tick };
}
