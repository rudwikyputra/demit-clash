/** Hiasan kecil pembentuk tiap dunia: ditaruh di pulau-pulau yang ngambang di sekitar arena. */
import { type Bag, box, cone, ring, sphere, tube } from "./builder.ts";

const PI = Math.PI;
/** semua hiasan dibangun nempel di permukaan pulaunya sendiri */
const BASE = 0;

export function grave(b: Bag, x: number, z: number, tilt: number, s: number): void {
  const y = BASE;
  b.add(box(0.55, 0.75, 0.18, 0.09), { tex: "batu", at: [x, y + 0.36 * s, z], rot: [0, 0, tilt], size: [s, s, s] });
  b.add(tube(0.275, 0.275, 0.18, 16), { tex: "batu", at: [x - tilt * 0.7 * s, y + 0.73 * s, z], rot: [PI / 2, 0, 0], size: [s, s, s] });
  b.add(box(0.07, 0.3, 0.03), { c: "#3a3266", at: [x, y + 0.5 * s, z + 0.11 * s] });
  b.add(box(0.22, 0.07, 0.03), { c: "#3a3266", at: [x, y + 0.56 * s, z + 0.11 * s] });
  b.add(sphere(0.45), { c: "#3b2b4e", at: [x, y, z + 0.4], size: [0.9 * s, 0.16, 0.8 * s] });
}

export function house(b: Bag, windows: Bag, x: number, z: number, w: number, turn: number): void {
  const y = BASE - 0.15;
  const at = (dx: number, dy: number, dz: number): [number, number, number] => [
    x + dx * Math.cos(turn) + dz * Math.sin(turn), y + dy, z - dx * Math.sin(turn) + dz * Math.cos(turn),
  ];
  b.add(box(w, 1.25, 1.3), { tex: "kayu", at: at(0, 0.62, 0), rot: [0, turn, 0] });
  for (const s of [-1, 1]) b.add(box(w + 0.35, 0.09, 1.02), { tex: "genteng", at: at(0, 1.6, s * 0.4), rot: [s * 0.66, turn, 0] });
  b.add(box(w + 0.35, 0.12, 0.14), { c: "#6d2c1f", at: at(0, 1.9, 0), rot: [0, turn, 0] });
  for (const s of [-1, 1]) {
    windows.add(box(0.3, 0.3, 0.06), { at: at(s * w * 0.27, 0.72, -0.66), rot: [0, turn, 0] });
    windows.add(box(0.3, 0.3, 0.06), { at: at(s * w * 0.27, 0.72, 0.66), rot: [0, turn, 0] });
  }
  b.add(box(0.36, 0.7, 0.06), { c: "#7a4a22", tex: "kayu", at: at(0, 0.36, -0.67), rot: [0, turn, 0] });
  b.add(box(0.36, 0.7, 0.06), { c: "#7a4a22", tex: "kayu", at: at(0, 0.36, 0.67), rot: [0, turn, 0] });
}

export function palm(b: Bag, x: number, z: number, h: number, lean: number): void {
  const y = BASE;
  for (let i = 0; i < 6; i++) {
    const t = i / 6;
    b.add(tube(0.1, 0.13, h / 6 + 0.05, 8), { tex: "kayu", at: [x + lean * t * t, y + h * t + h / 12, z], rot: [0, 0, -lean * t * 0.7] });
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * PI * 2;
    b.add(sphere(0.55, 10, 6), { tex: "daun", at: [x + lean + Math.cos(a) * 0.55, y + h - 0.08, z + Math.sin(a) * 0.55], rot: [0, -a, -0.4], size: [1.3, 0.09, 0.42] });
  }
  for (const s of [-1, 1]) b.add(sphere(0.14), { c: "#6d8a2f", at: [x + lean + s * 0.12, y + h - 0.2, z] });
}

export function beringin(b: Bag, x: number, z: number): void {
  const y = BASE;
  for (const [dx, r] of [[0, 0.3], [-0.3, 0.14], [0.28, 0.17], [-0.12, 0.1], [0.45, 0.08]] as const) {
    b.add(tube(r * 0.7, r, 2.1, 9), { c: "#6b5578", tex: "kayu", at: [x + dx, y + 1, z + dx * 0.3], rot: [0, 0, -dx * 0.35] });
  }
  for (const [dx, dy, dz, r] of [[0, 2.5, 0, 1.05], [-0.95, 2.15, 0.1, 0.7], [0.95, 2.2, -0.1, 0.75], [0.35, 3.1, 0, 0.65], [-0.45, 2.95, -0.2, 0.6]] as const) {
    b.add(sphere(r, 12, 9), { c: "#5a5a86", tex: "daun", at: [x + dx, y + dy, z + dz], size: [1, 0.78, 1] });
  }
  for (const dx of [-1.2, -0.7, 0.75, 1.3]) b.add(tube(0.025, 0.025, 1.1, 5), { c: "#3a2f52", at: [x + dx, y + 1.6, z + 0.2] });
}

export function deadTree(b: Bag, x: number, z: number, s: number): void {
  const y = BASE;
  b.add(tube(0.08 * s, 0.16 * s, 1.5 * s, 8), { c: "#544468", tex: "kayu", at: [x, y + 0.7 * s, z] });
  for (const [dy, a, len] of [[1.1, 0.9, 0.8], [1.35, -0.75, 0.7], [0.8, -1.1, 0.5]] as const) {
    b.add(tube(0.02 * s, 0.06 * s, len * s, 6), { c: "#544468", at: [x - Math.sin(a) * len * 0.45 * s, y + (dy + Math.cos(a) * len * 0.45) * s, z], rot: [0, 0, a] });
  }
}

export function banana(b: Bag, x: number, z: number): void {
  const y = BASE;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + 0.4;
    b.add(sphere(0.6, 10, 8), { c: i % 2 ? "#ffffff" : "#bfe6c0", tex: "daun", at: [x + Math.cos(a) * 0.35, y + 0.55, z + Math.sin(a) * 0.35], rot: [0, -a, 0.75], size: [1.1, 0.1, 0.4] });
  }
  b.add(tube(0.07, 0.1, 0.7, 7), { c: "#6d8a3a", at: [x, y + 0.35, z] });
}

export function fence(b: Bag, x0: number, z: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const x = x0 + i * 0.22;
    b.add(tube(0.07, 0.07, 0.55 + (i % 3) * 0.08, 7), { tex: "kayu", at: [x, BASE + 0.26, z] });
    b.add(cone(0.07, 0.12, 7), { c: "#e0ac66", at: [x, BASE + 0.58 + (i % 3) * 0.04, z] });
  }
  b.add(box(n * 0.22, 0.06, 0.05), { c: "#7a4a22", at: [x0 + (n - 1) * 0.11, BASE + 0.36, z + 0.07] });
}

/* ------------------------------------------------------------------ Negeri Yokai */

export function stoneLantern(b: Bag, x: number, z: number, s: number): void {
  const y = BASE;
  b.add(box(0.5, 0.14, 0.5), { tex: "batu", at: [x, y + 0.07 * s, z], size: [s, s, s] });
  b.add(tube(0.09, 0.12, 0.55, 8), { tex: "batu", at: [x, y + 0.4 * s, z], size: [s, s, s] });
  b.add(box(0.42, 0.3, 0.42), { tex: "batu", at: [x, y + 0.82 * s, z], size: [s, s, s] });
  b.add(box(0.2, 0.16, 0.44), { c: "#ffcf66", at: [x, y + 0.82 * s, z], size: [s, s, s] });
  b.add(cone(0.44, 0.28, 4), { c: "#6a6488", tex: "batu", at: [x, y + 1.11 * s, z], rot: [0, PI / 4, 0], size: [s, s, s] });
}

export function bamboo(b: Bag, x: number, z: number): void {
  const y = BASE;
  for (const [dx, dz, h] of [[0, 0, 2.4], [0.28, 0.12, 1.9], [-0.25, -0.1, 2.1]] as const) {
    for (let i = 0; i < 4; i++) {
      b.add(tube(0.06, 0.065, h / 4 - 0.03, 7), { c: "#8fbf5a", at: [x + dx, y + (h / 4) * (i + 0.5), z + dz] });
      b.add(ring(0.068, 0.018), { c: "#5d8437", at: [x + dx, y + (h / 4) * (i + 1), z + dz], rot: [PI / 2, 0, 0] });
    }
    for (const a of [0.5, 2.6, 4.4]) b.add(sphere(0.3, 8, 6), { tex: "daun", at: [x + dx + Math.cos(a) * 0.25, y + h, z + dz + Math.sin(a) * 0.25], rot: [0, -a, -0.35], size: [1.2, 0.08, 0.3] });
  }
}

export function sakura(b: Bag, x: number, z: number, s: number): void {
  const y = BASE;
  b.add(tube(0.13 * s, 0.24 * s, 1.5 * s, 9), { c: "#6a4450", tex: "kayu", at: [x, y + 0.7 * s, z], rot: [0, 0, 0.08] });
  for (const [dx, dy, dz, r] of [[0, 1.85, 0, 0.8], [-0.7, 1.55, 0.1, 0.55], [0.7, 1.65, -0.1, 0.6], [0.2, 2.4, 0, 0.48], [-0.35, 2.2, -0.2, 0.45]] as const) {
    b.add(sphere(r * s, 11, 8), { c: dx < 0 ? "#ffb7d5" : "#ff9ec6", at: [x + dx * s, y + dy * s, z + dz * s], size: [1, 0.76, 1] });
  }
}

export function torii(b: Bag, x: number, z: number, s: number): void {
  const y = BASE;
  for (const side of [-1, 1]) {
    b.add(tube(0.13 * s, 0.16 * s, 2.5 * s, 10), { c: "#d83a34", at: [x + side * 1.3 * s, y + 1.2 * s, z] });
    b.add(tube(0.2 * s, 0.2 * s, 0.2 * s, 10), { c: "#2c2641", at: [x + side * 1.3 * s, y + 0.1 * s, z] });
  }
  b.add(box(3.7 * s, 0.22 * s, 0.34 * s), { c: "#2c2641", at: [x, y + 2.6 * s, z] });
  b.add(box(3.4 * s, 0.18 * s, 0.26 * s), { c: "#d83a34", at: [x, y + 2.41 * s, z] });
  b.add(box(3 * s, 0.14 * s, 0.2 * s), { c: "#d83a34", at: [x, y + 1.93 * s, z] });
  b.add(box(0.22 * s, 0.34 * s, 0.16 * s), { c: "#ffc93c", at: [x, y + 2.17 * s, z] });
}

export function pagoda(b: Bag, x: number, z: number): void {
  const y = BASE - 0.1;
  for (let i = 0; i < 3; i++) {
    const w = 1.5 - i * 0.3;
    b.add(box(w * 0.66, 0.66, w * 0.66), { c: "#c65a48", tex: "kayu", at: [x, y + 0.33 + i * 0.9, z] });
    b.add(cone(w, 0.36, 4), { c: "#3d3a66", tex: "genteng", at: [x, y + 0.84 + i * 0.9, z], rot: [0, PI / 4, 0] });
  }
  b.add(tube(0.02, 0.04, 0.6, 6), { c: "#ffc93c", at: [x, y + 3.1, z] });
}

export function paperHouse(b: Bag, windows: Bag, x: number, z: number, w: number, turn: number): void {
  const y = BASE - 0.15;
  const at = (dx: number, dy: number, dz: number): [number, number, number] => [
    x + dx * Math.cos(turn) + dz * Math.sin(turn), y + dy, z - dx * Math.sin(turn) + dz * Math.cos(turn),
  ];
  b.add(box(w, 1.15, 1.3), { c: "#f4ecd8", at: at(0, 0.58, 0), rot: [0, turn, 0] });
  for (const s of [-1, 1]) b.add(box(w + 0.6, 0.1, 1.05), { c: "#4a4a78", tex: "genteng", at: at(0, 1.45, s * 0.42), rot: [s * 0.52, turn, 0] });
  b.add(box(w + 0.6, 0.13, 0.16), { c: "#2c2641", at: at(0, 1.72, 0), rot: [0, turn, 0] });
  for (const s of [-1, 1]) {
    for (const face of [-0.66, 0.66]) windows.add(box(0.46, 0.56, 0.05), { at: at(s * w * 0.26, 0.55, face), rot: [0, turn, 0] });
  }
  for (const s of [-1, 0, 1]) b.add(box(0.07, 1.15, 1.34), { c: "#7a4a22", tex: "kayu", at: at(s * w * 0.49, 0.58, 0), rot: [0, turn, 0] });
}

/* ------------------------------------------------------------------ Kastil Eropa */

export function cross(b: Bag, x: number, z: number, tilt: number, s: number): void {
  const y = BASE;
  b.add(box(0.16, 0.9, 0.14), { tex: "batu", at: [x, y + 0.4 * s, z], rot: [0, 0, tilt], size: [s, s, s] });
  b.add(box(0.55, 0.15, 0.14), { tex: "batu", at: [x - tilt * 0.6 * s, y + 0.62 * s, z], rot: [0, 0, tilt], size: [s, s, s] });
  b.add(sphere(0.4), { c: "#2f3a4a", at: [x, y, z + 0.35], size: [0.9 * s, 0.14, 0.8 * s] });
}

export function ironFence(b: Bag, x0: number, z: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const x = x0 + i * 0.22;
    b.add(tube(0.025, 0.025, 0.7, 6), { c: "#2a2d44", at: [x, BASE + 0.34, z] });
    b.add(cone(0.055, 0.14, 4), { c: "#8a93ad", at: [x, BASE + 0.75, z] });
  }
  b.add(box(n * 0.22, 0.04, 0.04), { c: "#2a2d44", at: [x0 + (n - 1) * 0.11, BASE + 0.55, z] });
}

export function pumpkin(b: Bag, x: number, z: number, r: number): void {
  const y = BASE;
  b.add(sphere(r, 12, 9), { c: "#e8782a", at: [x, y + r * 0.7, z], size: [1.15, 0.85, 1] });
  b.add(tube(0.03, 0.045, 0.14, 6), { c: "#5d8437", at: [x, y + r * 1.55, z] });
  for (const s of [-1, 1]) b.add(cone(r * 0.2, r * 0.3, 3), { c: "#ffe066", at: [x + s * r * 0.4, y + r * 0.85, z + r * 0.92] });
  b.add(box(r * 0.9, r * 0.16, 0.05), { c: "#ffe066", at: [x, y + r * 0.45, z + r * 0.96] });
}

export function tower(b: Bag, windows: Bag, x: number, z: number, r: number, h: number): void {
  const y = BASE - 0.2;
  b.add(tube(r, r * 1.1, h, 10), { c: "#9aa0c4", tex: "batu", at: [x, y + h / 2, z] });
  b.add(tube(r * 1.2, r * 1.2, 0.18, 10), { c: "#6a7098", tex: "batu", at: [x, y + h, z] });
  b.add(cone(r * 1.3, r * 2.4, 10), { c: "#4a3a7a", tex: "genteng", at: [x, y + h + r * 1.25, z] });
  for (const dy of [0.45, 0.75]) windows.add(box(0.14, 0.26, 0.05), { at: [x, y + h * dy, z + r * 1.04] });
}

export function castle(b: Bag, windows: Bag, x: number, z: number): void {
  const y = BASE - 0.2;
  b.add(box(2.6, 1.5, 0.9), { c: "#8a90b8", tex: "batu", at: [x, y + 0.75, z] });
  for (let i = 0; i < 7; i++) b.add(box(0.24, 0.24, 0.9), { c: "#8a90b8", tex: "batu", at: [x - 1.1 + i * 0.37, y + 1.62, z] });
  b.add(box(0.6, 0.85, 0.06), { c: "#2a2036", at: [x, y + 0.42, z + 0.47] });
  for (const s of [-1, 1]) windows.add(box(0.18, 0.3, 0.05), { at: [x + s * 0.75, y + 0.95, z + 0.47] });
  tower(b, windows, x - 1.6, z, 0.45, 2.4);
  tower(b, windows, x + 1.6, z, 0.45, 2.4);
  tower(b, windows, x, z - 0.6, 0.55, 3.2);
}

export function pine(b: Bag, x: number, z: number, s: number): void {
  const y = BASE;
  b.add(tube(0.1 * s, 0.14 * s, 0.7 * s, 7), { c: "#6a4a3a", tex: "kayu", at: [x, y + 0.3 * s, z] });
  for (const [dy, r, h] of [[0.95, 0.85, 1.05], [1.55, 0.66, 0.9], [2.1, 0.45, 0.75]] as const) {
    b.add(cone(r * s, h * s, 9), { c: "#4a7a6a", tex: "daun", at: [x, y + dy * s, z] });
  }
}

