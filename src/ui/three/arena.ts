import {
  AdditiveBlending, BufferAttribute, CanvasTexture, Color, DodecahedronGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, OctahedronGeometry, PlaneGeometry, PointLight, Quaternion, SRGBColorSpace, Vector3, Euler,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { makeRng } from "../../engine/rng.ts";
import type { Origin } from "../../engine/types.ts";
import { Bag, box, capsule, cone, dome, lathe, type Materials, meshOf, ring, sphere, tube } from "./builder.ts";
import { cellX, cellZ } from "./layout.ts";
import { smooth } from "./motion.ts";

const PI = Math.PI;
const GROUND_W = 30;
const GROUND_D = 36;
/** panggung lapangan: separuh lebar, separuh panjang, dan tingginya dari tanah sekitar */
const STAGE_X = 4.8;
const STAGE_Z = 6.1;
const DROP = 0.75;

export interface Arena {
  root: Group;
  /** hiasan tinggi di tiap ujung; yang di sisi kamera disembunyiin biar nggak nutupin */
  tallHantu: Group;
  tallVillage: Group;
  lights: PointLight[];
  /** gerakin api, rumput, dan kunang-kunang */
  tick: (now: number) => void;
}

function groundTexture(theme: Theme): CanvasTexture {
  const w = 768;
  const h = 920;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("kanvas nggak didukung");
  const rnd = makeRng(23);
  const g = c.createLinearGradient(0, 0, 0, h);
  [0, 0.3, 0.45, 0.5, 0.58, 0.75, 1].forEach((at, i) => g.addColorStop(at, theme.ground[i] ?? "#555"));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const px = (x: number): number => ((x + GROUND_W / 2) / GROUND_W) * w;
  const pz = (z: number): number => ((z + GROUND_D / 2) / GROUND_D) * h;
  const blob = (x: number, y: number, rx: number, ry: number, color: string, alpha: number): void => {
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, rnd() * PI, 0, PI * 2);
    c.fill();
    c.globalAlpha = 1;
  };
  // gumpalan tanah dan rumput biar ada tekstur
  for (let i = 0; i < 900; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const village = y > h / 2;
    const color = (village ? theme.nearBlobs : theme.farBlobs)[i % 5];
    blob(x, y, 4 + rnd() * 20, 3 + rnd() * 10, color ?? "#777", 0.07 + rnd() * 0.16);
  }
  // helai rumput
  c.lineCap = "round";
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    c.strokeStyle = (y > h * 0.52 ? theme.nearGrass : theme.farGrass)[i % 3 ? 0 : 1];
    c.globalAlpha = y > h * 0.42 && y < h * 0.56 ? 0.15 : 0.55;
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + rnd() * 6 - 3, y - 4 - rnd() * 8);
    c.stroke();
  }
  c.globalAlpha = 1;
  // jalan setapak di tengah
  for (let i = 0; i < 260; i++) {
    blob(px((rnd() - 0.5) * 12), pz((rnd() - 0.5) * 0.9), 5 + rnd() * 14, 3 + rnd() * 6, theme.path[i % 2 ? 0 : 1], 0.2);
  }
  // kerikil dan retakan
  for (let i = 0; i < 420; i++) blob(rnd() * w, rnd() * h, 1.5 + rnd() * 3.5, 1 + rnd() * 2.5, ["#1f1832", "#cdb8ae", "#43342b"][i % 3] ?? "#000", 0.55);
  // alas tempat berdiri yang samar, bukan kotak
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 5; col++) {
      c.globalAlpha = 0.12;
      c.fillStyle = "#14092a";
      c.beginPath();
      c.ellipse(px(cellX(col)), pz(cellZ(row)), (0.5 / GROUND_W) * w, (0.36 / GROUND_D) * h, 0, 0, PI * 2);
      c.fill();
    }
  }
  c.globalAlpha = 1;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Buang geometri dan bahan punya arena ini; bahan bersama dibiarin. */
export function disposeArena(arena: Arena, mats: Materials): void {
  arena.root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.geometry.dispose();
    const material = o.material;
    if (material === mats.prop) return;
    if (material instanceof MeshStandardMaterial) {
      material.map?.dispose();
      material.dispose();
    } else if (material instanceof MeshBasicMaterial) material.dispose();
    if (o instanceof InstancedMesh) o.dispose();
  });
}

const outside = (x: number, z: number): number => Math.max(0, Math.abs(x) - STAGE_X) + Math.max(0, Math.abs(z) - STAGE_Z);

/** Tanah di sekeliling panggung: lebih rendah, terus berbukit makin jauh. */
function terrain(x: number, z: number): number {
  const out = Math.max(0, outside(x, z) - 0.9);
  return -DROP + Math.min(3, out * out * 0.13) * (1 + 0.35 * Math.sin(x * 1.3) * Math.cos(z * 0.9));
}

/** Tinggi tempat naruh hiasan: rata di atas panggung, ngikut tanah di luarnya. */
export function groundHeight(x: number, z: number): number {
  return outside(x, z) <= 0 ? 0 : terrain(x, z);
}

/** Tanah sekitar (redup di deket tembok) dan lantai panggung, pake satu gambar yang sama. */
function ground(theme: Theme): Group {
  const texture = groundTexture(theme);
  const material = new MeshStandardMaterial({ map: texture, bumpMap: texture, bumpScale: 1.4, roughness: 0.95, metalness: 0, vertexColors: true });
  const sheet = (width: number, depth: number, sx: number, sz: number, height: (x: number, z: number) => number, shade: (x: number, z: number) => number): Mesh => {
    const geo = new PlaneGeometry(width, depth, sx, sz);
    geo.rotateX(-PI / 2);
    const pos = geo.getAttribute("position");
    const uv = geo.getAttribute("uv");
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, height(x, z));
      uv.setXY(i, x / GROUND_W + 0.5, 0.5 - z / GROUND_D);
      colors.fill(shade(x, z), i * 3, i * 3 + 3);
    }
    geo.setAttribute("color", new BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mesh = new Mesh(geo, material);
    mesh.receiveShadow = true;
    return mesh;
  };
  const group = new Group();
  group.add(
    sheet(GROUND_W, GROUND_D, 60, 72, terrain, (x, z) => 0.3 + 0.5 * smooth(outside(x, z) / 2.2)),
    sheet(STAGE_X * 2, STAGE_Z * 2, 24, 30, () => 0, (x, z) => 1.08 - 0.4 * smooth((Math.max(Math.abs(x) - STAGE_X, Math.abs(z) - STAGE_Z) + 0.9) / 0.9)),
  );
  return group;
}

/** Tembok batu pinggir panggung: yang bikin lapangannya kerasa tebel. */
function walls(b: Bag, theme: Theme, rnd: () => number): void {
  const stone = (x: number, z: number, w: number, d: number): void => {
    const tone = `#${new Color(theme.stones[z < 0 ? 0 : 1]).multiplyScalar(0.55).getHexString()}`;
    b.add(box(w, DROP + 0.2, d, 0.08), { c: tone, tex: "batu", at: [x, -DROP / 2 - 0.12, z] });
    b.add(box(w * 1.05 + 0.04, 0.16, d * 1.05 + 0.04, 0.06), { c: tone, at: [x, -0.07 + rnd() * 0.03, z] });
  };
  for (let z = -STAGE_Z + 0.5; z < STAGE_Z; z += 1.02) {
    for (const s of [-1, 1]) stone(s * (STAGE_X + 0.14), z, 0.34, 0.96);
  }
  for (let x = -STAGE_X + 0.48; x < STAGE_X; x += 0.96) {
    for (const s of [-1, 1]) stone(x, s * (STAGE_Z + 0.14), 0.9, 0.34);
  }
}

function grave(b: Bag, x: number, z: number, tilt: number, s: number): void {
  const y = groundHeight(x, z);
  b.add(box(0.55, 0.75, 0.18, 0.09), { tex: "batu", at: [x, y + 0.36 * s, z], rot: [0, 0, tilt], size: [s, s, s] });
  b.add(tube(0.275, 0.275, 0.18, 16), { tex: "batu", at: [x - tilt * 0.7 * s, y + 0.73 * s, z], rot: [PI / 2, 0, 0], size: [s, s, s] });
  b.add(box(0.07, 0.3, 0.03), { c: "#3a3266", at: [x, y + 0.5 * s, z + 0.11 * s] });
  b.add(box(0.22, 0.07, 0.03), { c: "#3a3266", at: [x, y + 0.56 * s, z + 0.11 * s] });
  b.add(sphere(0.45), { c: "#3b2b4e", at: [x, y, z + 0.4], size: [0.9 * s, 0.16, 0.8 * s] });
}

function house(b: Bag, windows: Bag, x: number, z: number, w: number, turn: number): void {
  const y = groundHeight(x, z) - 0.15;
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

function palm(b: Bag, x: number, z: number, h: number, lean: number): void {
  const y = groundHeight(x, z);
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

function beringin(b: Bag, x: number, z: number): void {
  const y = groundHeight(x, z);
  for (const [dx, r] of [[0, 0.3], [-0.3, 0.14], [0.28, 0.17], [-0.12, 0.1], [0.45, 0.08]] as const) {
    b.add(tube(r * 0.7, r, 2.1, 9), { c: "#6b5578", tex: "kayu", at: [x + dx, y + 1, z + dx * 0.3], rot: [0, 0, -dx * 0.35] });
  }
  for (const [dx, dy, dz, r] of [[0, 2.5, 0, 1.05], [-0.95, 2.15, 0.1, 0.7], [0.95, 2.2, -0.1, 0.75], [0.35, 3.1, 0, 0.65], [-0.45, 2.95, -0.2, 0.6]] as const) {
    b.add(sphere(r, 12, 9), { c: "#5a5a86", tex: "daun", at: [x + dx, y + dy, z + dz], size: [1, 0.78, 1] });
  }
  for (const dx of [-1.2, -0.7, 0.75, 1.3]) b.add(tube(0.025, 0.025, 1.1, 5), { c: "#3a2f52", at: [x + dx, y + 1.6, z + 0.2] });
}

function deadTree(b: Bag, x: number, z: number, s: number): void {
  const y = groundHeight(x, z);
  b.add(tube(0.08 * s, 0.16 * s, 1.5 * s, 8), { c: "#544468", tex: "kayu", at: [x, y + 0.7 * s, z] });
  for (const [dy, a, len] of [[1.1, 0.9, 0.8], [1.35, -0.75, 0.7], [0.8, -1.1, 0.5]] as const) {
    b.add(tube(0.02 * s, 0.06 * s, len * s, 6), { c: "#544468", at: [x - Math.sin(a) * len * 0.45 * s, y + (dy + Math.cos(a) * len * 0.45) * s, z], rot: [0, 0, a] });
  }
}

function banana(b: Bag, x: number, z: number): void {
  const y = groundHeight(x, z);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + 0.4;
    b.add(sphere(0.6, 10, 8), { c: i % 2 ? "#ffffff" : "#bfe6c0", tex: "daun", at: [x + Math.cos(a) * 0.35, y + 0.55, z + Math.sin(a) * 0.35], rot: [0, -a, 0.75], size: [1.1, 0.1, 0.4] });
  }
  b.add(tube(0.07, 0.1, 0.7, 7), { c: "#6d8a3a", at: [x, y + 0.35, z] });
}

function fence(b: Bag, x0: number, z: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const x = x0 + i * 0.22;
    b.add(tube(0.07, 0.07, 0.55 + (i % 3) * 0.08, 7), { tex: "kayu", at: [x, groundHeight(x, z) + 0.26, z] });
    b.add(cone(0.07, 0.12, 7), { c: "#e0ac66", at: [x, groundHeight(x, z) + 0.58 + (i % 3) * 0.04, z] });
  }
  b.add(box(n * 0.22, 0.06, 0.05), { c: "#7a4a22", at: [x0 + (n - 1) * 0.11, groundHeight(x0, z) + 0.36, z + 0.07] });
}

/* ------------------------------------------------------------------ Negeri Yokai */

function stoneLantern(b: Bag, x: number, z: number, s: number): void {
  const y = groundHeight(x, z);
  b.add(box(0.5, 0.14, 0.5), { tex: "batu", at: [x, y + 0.07 * s, z], size: [s, s, s] });
  b.add(tube(0.09, 0.12, 0.55, 8), { tex: "batu", at: [x, y + 0.4 * s, z], size: [s, s, s] });
  b.add(box(0.42, 0.3, 0.42), { tex: "batu", at: [x, y + 0.82 * s, z], size: [s, s, s] });
  b.add(box(0.2, 0.16, 0.44), { c: "#ffcf66", at: [x, y + 0.82 * s, z], size: [s, s, s] });
  b.add(cone(0.44, 0.28, 4), { c: "#6a6488", tex: "batu", at: [x, y + 1.11 * s, z], rot: [0, PI / 4, 0], size: [s, s, s] });
}

function bamboo(b: Bag, x: number, z: number): void {
  const y = groundHeight(x, z);
  for (const [dx, dz, h] of [[0, 0, 2.4], [0.28, 0.12, 1.9], [-0.25, -0.1, 2.1]] as const) {
    for (let i = 0; i < 4; i++) {
      b.add(tube(0.06, 0.065, h / 4 - 0.03, 7), { c: "#8fbf5a", at: [x + dx, y + (h / 4) * (i + 0.5), z + dz] });
      b.add(ring(0.068, 0.018), { c: "#5d8437", at: [x + dx, y + (h / 4) * (i + 1), z + dz], rot: [PI / 2, 0, 0] });
    }
    for (const a of [0.5, 2.6, 4.4]) b.add(sphere(0.3, 8, 6), { tex: "daun", at: [x + dx + Math.cos(a) * 0.25, y + h, z + dz + Math.sin(a) * 0.25], rot: [0, -a, -0.35], size: [1.2, 0.08, 0.3] });
  }
}

function sakura(b: Bag, x: number, z: number, s: number): void {
  const y = groundHeight(x, z);
  b.add(tube(0.13 * s, 0.24 * s, 1.5 * s, 9), { c: "#6a4450", tex: "kayu", at: [x, y + 0.7 * s, z], rot: [0, 0, 0.08] });
  for (const [dx, dy, dz, r] of [[0, 1.85, 0, 0.8], [-0.7, 1.55, 0.1, 0.55], [0.7, 1.65, -0.1, 0.6], [0.2, 2.4, 0, 0.48], [-0.35, 2.2, -0.2, 0.45]] as const) {
    b.add(sphere(r * s, 11, 8), { c: dx < 0 ? "#ffb7d5" : "#ff9ec6", at: [x + dx * s, y + dy * s, z + dz * s], size: [1, 0.76, 1] });
  }
}

function torii(b: Bag, x: number, z: number, s: number): void {
  const y = groundHeight(x, z);
  for (const side of [-1, 1]) {
    b.add(tube(0.13 * s, 0.16 * s, 2.5 * s, 10), { c: "#d83a34", at: [x + side * 1.3 * s, y + 1.2 * s, z] });
    b.add(tube(0.2 * s, 0.2 * s, 0.2 * s, 10), { c: "#2c2641", at: [x + side * 1.3 * s, y + 0.1 * s, z] });
  }
  b.add(box(3.7 * s, 0.22 * s, 0.34 * s), { c: "#2c2641", at: [x, y + 2.6 * s, z] });
  b.add(box(3.4 * s, 0.18 * s, 0.26 * s), { c: "#d83a34", at: [x, y + 2.41 * s, z] });
  b.add(box(3 * s, 0.14 * s, 0.2 * s), { c: "#d83a34", at: [x, y + 1.93 * s, z] });
  b.add(box(0.22 * s, 0.34 * s, 0.16 * s), { c: "#ffc93c", at: [x, y + 2.17 * s, z] });
}

function pagoda(b: Bag, x: number, z: number): void {
  const y = groundHeight(x, z) - 0.1;
  for (let i = 0; i < 3; i++) {
    const w = 1.5 - i * 0.3;
    b.add(box(w * 0.66, 0.66, w * 0.66), { c: "#c65a48", tex: "kayu", at: [x, y + 0.33 + i * 0.9, z] });
    b.add(cone(w, 0.36, 4), { c: "#3d3a66", tex: "genteng", at: [x, y + 0.84 + i * 0.9, z], rot: [0, PI / 4, 0] });
  }
  b.add(tube(0.02, 0.04, 0.6, 6), { c: "#ffc93c", at: [x, y + 3.1, z] });
}

function paperHouse(b: Bag, windows: Bag, x: number, z: number, w: number, turn: number): void {
  const y = groundHeight(x, z) - 0.15;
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

function cross(b: Bag, x: number, z: number, tilt: number, s: number): void {
  const y = groundHeight(x, z);
  b.add(box(0.16, 0.9, 0.14), { tex: "batu", at: [x, y + 0.4 * s, z], rot: [0, 0, tilt], size: [s, s, s] });
  b.add(box(0.55, 0.15, 0.14), { tex: "batu", at: [x - tilt * 0.6 * s, y + 0.62 * s, z], rot: [0, 0, tilt], size: [s, s, s] });
  b.add(sphere(0.4), { c: "#2f3a4a", at: [x, y, z + 0.35], size: [0.9 * s, 0.14, 0.8 * s] });
}

function ironFence(b: Bag, x0: number, z: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const x = x0 + i * 0.22;
    b.add(tube(0.025, 0.025, 0.7, 6), { c: "#2a2d44", at: [x, groundHeight(x, z) + 0.34, z] });
    b.add(cone(0.055, 0.14, 4), { c: "#8a93ad", at: [x, groundHeight(x, z) + 0.75, z] });
  }
  b.add(box(n * 0.22, 0.04, 0.04), { c: "#2a2d44", at: [x0 + (n - 1) * 0.11, groundHeight(x0, z) + 0.55, z] });
}

function pumpkin(b: Bag, x: number, z: number, r: number): void {
  const y = groundHeight(x, z);
  b.add(sphere(r, 12, 9), { c: "#e8782a", at: [x, y + r * 0.7, z], size: [1.15, 0.85, 1] });
  b.add(tube(0.03, 0.045, 0.14, 6), { c: "#5d8437", at: [x, y + r * 1.55, z] });
  for (const s of [-1, 1]) b.add(cone(r * 0.2, r * 0.3, 3), { c: "#ffe066", at: [x + s * r * 0.4, y + r * 0.85, z + r * 0.92] });
  b.add(box(r * 0.9, r * 0.16, 0.05), { c: "#ffe066", at: [x, y + r * 0.45, z + r * 0.96] });
}

function tower(b: Bag, windows: Bag, x: number, z: number, r: number, h: number): void {
  const y = groundHeight(x, z) - 0.2;
  b.add(tube(r, r * 1.1, h, 10), { c: "#9aa0c4", tex: "batu", at: [x, y + h / 2, z] });
  b.add(tube(r * 1.2, r * 1.2, 0.18, 10), { c: "#6a7098", tex: "batu", at: [x, y + h, z] });
  b.add(cone(r * 1.3, r * 2.4, 10), { c: "#4a3a7a", tex: "genteng", at: [x, y + h + r * 1.25, z] });
  for (const dy of [0.45, 0.75]) windows.add(box(0.14, 0.26, 0.05), { at: [x, y + h * dy, z + r * 1.04] });
}

function castle(b: Bag, windows: Bag, x: number, z: number): void {
  const y = groundHeight(x, z) - 0.2;
  b.add(box(2.6, 1.5, 0.9), { c: "#8a90b8", tex: "batu", at: [x, y + 0.75, z] });
  for (let i = 0; i < 7; i++) b.add(box(0.24, 0.24, 0.9), { c: "#8a90b8", tex: "batu", at: [x - 1.1 + i * 0.37, y + 1.62, z] });
  b.add(box(0.6, 0.85, 0.06), { c: "#2a2036", at: [x, y + 0.42, z + 0.47] });
  for (const s of [-1, 1]) windows.add(box(0.18, 0.3, 0.05), { at: [x + s * 0.75, y + 0.95, z + 0.47] });
  tower(b, windows, x - 1.6, z, 0.45, 2.4);
  tower(b, windows, x + 1.6, z, 0.45, 2.4);
  tower(b, windows, x, z - 0.6, 0.55, 3.2);
}

function pine(b: Bag, x: number, z: number, s: number): void {
  const y = groundHeight(x, z);
  b.add(tube(0.1 * s, 0.14 * s, 0.7 * s, 7), { c: "#6a4a3a", tex: "kayu", at: [x, y + 0.3 * s, z] });
  for (const [dy, r, h] of [[0.95, 0.85, 1.05], [1.55, 0.66, 0.9], [2.1, 0.45, 0.75]] as const) {
    b.add(cone(r * s, h * s, 9), { c: "#4a7a6a", tex: "daun", at: [x, y + dy * s, z] });
  }
}

/* ------------------------------------------------------------------ tema tiap dunia */

interface Props {
  /** hiasan pendek yang selalu kelihatan */
  low: Bag;
  /** ujung sisi hantu */
  far: Bag;
  /** ujung sisi penjaga */
  near: Bag;
  /** jendela nyala, ikut disembunyiin bareng ujungnya */
  farWindows: Bag;
  nearWindows: Bag;
}

interface Theme {
  /** tujuh warna tanah dari ujung hantu ke ujung penjaga */
  ground: readonly string[];
  farBlobs: readonly string[];
  nearBlobs: readonly string[];
  farGrass: readonly [string, string];
  nearGrass: readonly [string, string];
  path: readonly [string, string];
  stones: readonly [string, string];
  flame: string;
  core: string;
  light: string;
  build: (props: Props) => void;
}

const THEMES: Record<Origin, Theme> = {
  nusantara: {
    ground: ["#2a2140", "#4b3d6a", "#66556a", "#9a7b55", "#8d8148", "#647f3b", "#33502a"],
    farBlobs: ["#7a679c", "#241b3c", "#5b6b62", "#8a7480", "#332a55"],
    nearBlobs: ["#9bb356", "#c9a36a", "#4d6d2e", "#b0894f", "#789444"],
    farGrass: ["#6c6090", "#3b3460"],
    nearGrass: ["#8fb04a", "#4a6c2c"],
    path: ["#c29c68", "#72573f"],
    stones: ["#b5aede", "#e3cfa8"],
    flame: "#ff9a2a",
    core: "#ffe98a",
    light: "#ffa23a",
    build: ({ low, far, near, nearWindows: windows }) => {
      // nisan pendek di sisi hantu, pagar bambu di sisi kampung
      for (const [x, z, t, s] of [[-5.2, -5.2, 0.12, 0.9], [5.25, -4.2, -0.14, 1], [-5.35, -2.6, -0.08, 1.05], [5.4, -1.7, 0.1, 0.8], [-3.2, -6.5, 0.06, 0.8], [-1.5, -6.75, -0.1, 0.7], [1.8, -6.6, 0.12, 0.75], [3.5, -6.45, -0.06, 0.85]] as const) {
        grave(low, x, z, t, s);
      }
      low.add(sphere(0.17), { c: "#f1e3bd", at: [-5.1, 0.14, -1] });
      for (const s of [-1, 1]) low.add(sphere(0.045), { c: "#190d2b", at: [-5.1 + s * 0.06, 0.17, -0.85] });
      fence(low, -6.3, 6.75, 8);
      fence(low, 4.7, 6.75, 8);
      for (const [x, z] of [[-5.5, 4.6], [5.55, 3.1], [-5.8, 1.6], [5.9, 6.5]] as const) banana(low, x, z);

      beringin(far, -4.4, -8.3);
      deadTree(far, 4.2, -7.7, 1.2);
      deadTree(far, 0.4, -9.2, 1.5);
      deadTree(far, -7, -4.6, 1.1);
      for (const [x, z, s] of [[-0.9, -7.8, 1], [2.6, -8.6, 1.25], [5.9, -7.2, 1.1]] as const) grave(far, x, z, 0.05, s);
      // pendopo kuburan
      for (const x of [1.3, 2.9]) far.add(tube(0.09, 0.09, 1.5, 8), { c: "#8a7bb0", tex: "kayu", at: [x, groundHeight(x, -9.4) + 0.7, -9.4] });
      far.add(cone(1.35, 0.85, 4), { c: "#6a5a9c", tex: "genteng", at: [2.1, groundHeight(2.1, -9.4) + 1.85, -9.4], rot: [0, PI / 4, 0] });

      house(near, windows, -3.9, 8.1, 1.9, 0.22);
      house(near, windows, -0.6, 8.9, 2.2, -0.05);
      house(near, windows, 3.1, 8.3, 1.8, -0.25);
      palm(near, -6.6, 7.4, 3.1, -0.5);
      palm(near, 5.6, 7.6, 3.4, 0.6);
      palm(near, 1.6, 10.2, 3.8, 0.4);
      // pos ronda sama kentongan
      const gy = groundHeight(6.6, 4.6);
      for (const dx of [-0.55, 0.55]) near.add(tube(0.07, 0.07, 1.4, 8), { tex: "kayu", at: [6.6 + dx, gy + 0.65, 4.6] });
      near.add(cone(1.05, 0.7, 4), { tex: "genteng", at: [6.6, gy + 1.65, 4.6], rot: [0, PI / 4, 0] });
      near.add(box(1.2, 0.12, 0.8), { tex: "anyam", at: [6.6, gy + 0.42, 4.6] });
      near.add(capsule(0.14, 0.4), { tex: "kayu", at: [6.6, gy + 1.0, 4.6] });
    },
  },
  jepang: {
    ground: ["#2b2350", "#4a3a6e", "#7a5a80", "#b9a58c", "#a89a80", "#6f8a58", "#3c5a3e"],
    farBlobs: ["#ff9ec6", "#2a2148", "#6a5a8c", "#d88ab0", "#3a2f60"],
    nearBlobs: ["#d9cbb0", "#8aa060", "#ffb7d5", "#b4a488", "#6a844a"],
    farGrass: ["#8a6a9c", "#4a3a68"],
    nearGrass: ["#9ab870", "#54743c"],
    path: ["#e6dcc4", "#8a7a66"],
    stones: ["#c4b0d8", "#e8e0d0"],
    flame: "#ff5a6a",
    core: "#ffd0d8",
    light: "#ff8aa0",
    build: ({ low, far, near, nearWindows: windows }) => {
      for (const [x, z, s] of [[-5.25, -4.8, 1], [5.25, -4.8, 1], [-5.35, -1.8, 0.85], [5.35, -1.8, 0.85], [-5.25, 4.2, 0.95], [5.25, 4.2, 0.95], [-2.6, -6.5, 0.8], [2.6, -6.5, 0.8]] as const) {
        stoneLantern(low, x, z, s);
      }
      fence(low, -6.3, 6.75, 8);
      fence(low, 4.7, 6.75, 8);
      for (const [x, z] of [[-5.8, 1.7], [6, 1.2], [-6.1, 6.4], [6.1, 6.6]] as const) bamboo(low, x, z);

      torii(far, 0, -7.9, 1.05);
      sakura(far, -4.3, -8, 1.15);
      sakura(far, 4.5, -7.6, 1);
      sakura(far, -6.8, -4.4, 0.9);
      pagoda(far, 2.6, -10.4);
      bamboo(far, -2.4, -9.6);

      paperHouse(near, windows, -3.9, 8.1, 1.9, 0.22);
      paperHouse(near, windows, -0.6, 8.9, 2.2, -0.05);
      paperHouse(near, windows, 3.1, 8.3, 1.8, -0.25);
      sakura(near, -6.6, 6.8, 1.05);
      sakura(near, 5.8, 7.2, 1.1);
      torii(near, 0, 11, 0.8);
      sakura(near, 6.6, 3.8, 0.75);
    },
  },
  eropa: {
    ground: ["#1c2038", "#333a5c", "#4a5070", "#7a7680", "#6a6e70", "#4a6258", "#2a4038"],
    farBlobs: ["#5a628c", "#161a30", "#44506a", "#6a6480", "#242a48"],
    nearBlobs: ["#8a8a90", "#5d7a6a", "#3a544a", "#9a948a", "#4f6a58"],
    farGrass: ["#5a6a8c", "#2f3a58"],
    nearGrass: ["#6f9a7a", "#3a5a48"],
    path: ["#a8a4ac", "#55525e"],
    stones: ["#98a0c8", "#c8c4cc"],
    flame: "#5ab8ff",
    core: "#d8f4ff",
    light: "#6ac4ff",
    build: ({ low, far, near, farWindows, nearWindows: windows }) => {
      for (const [x, z, t, s] of [[-5.2, -5.2, 0.14, 1], [5.25, -4.2, -0.16, 1.1], [-5.35, -2.6, -0.1, 1.15], [5.4, -1.7, 0.12, 0.9], [-3.2, -6.5, 0.08, 0.9], [-1.5, -6.75, -0.12, 0.8], [1.8, -6.6, 0.14, 0.85], [3.5, -6.45, -0.08, 0.95]] as const) {
        cross(low, x, z, t, s);
      }
      ironFence(low, -5.9, 5.9, 8);
      ironFence(low, 4.3, 5.9, 8);
      for (const [x, z, r] of [[-5.3, 3.8, 0.28], [-5.7, 4.3, 0.18], [5.45, 2.4, 0.24], [-5.5, -0.9, 0.2], [5.5, 6.4, 0.3]] as const) pumpkin(low, x, z, r);

      castle(far, farWindows, 0, -9.4);
      deadTree(far, -4.4, -7.8, 1.5);
      deadTree(far, 4.3, -7.6, 1.3);
      deadTree(far, -7, -4.6, 1.1);
      pine(far, -6.2, -8.6, 1.2);
      pine(far, 6.3, -8.4, 1.3);

      house(near, windows, -3.9, 8.1, 1.9, 0.22);
      house(near, windows, 3.1, 8.3, 1.8, -0.25);
      tower(near, windows, -0.4, 9.4, 0.55, 2.6);
      cross(near, -0.4, 8.5, 0, 0.8);
      pine(near, -6.4, 7, 1.15);
      pine(near, 5.9, 7.4, 1.25);
      pine(near, 6.7, 4.2, 0.9);
      pine(near, 1.5, 10.6, 1.3);
    },
  },
};

export function buildArena(mats: Materials, world: Origin): Arena {
  const theme = THEMES[world];
  const root = new Group();
  const tallHantu = new Group();
  const tallVillage = new Group();
  root.add(ground(theme), tallHantu, tallVillage);
  const rnd = makeRng(41);
  const low = new Bag();
  const hantu = new Bag();
  const village = new Bag();
  const farWindows = new Bag();
  const nearWindows = new Bag();

  // batu pembatas keliling lapangan
  for (let z = -5.6; z <= 5.6; z += 0.5) {
    for (const s of [-1, 1]) {
      low.add(new DodecahedronGeometry(0.2 + rnd() * 0.1), { c: theme.stones[z < 0 ? 0 : 1], tex: "batu", at: [s * (4.5 + rnd() * 0.15), 0.04, z + rnd() * 0.15], rot: [rnd(), rnd() * 3, rnd()], size: [1, 0.7, 1] });
    }
  }
  for (let x = -4.3; x <= 4.3; x += 0.55) {
    for (const s of [-1, 1]) {
      low.add(new DodecahedronGeometry(0.16 + rnd() * 0.09), { c: theme.stones[s < 0 ? 0 : 1], tex: "batu", at: [x + rnd() * 0.1, 0.03, s * (5.75 + rnd() * 0.15)], rot: [rnd(), rnd() * 3, rnd()], size: [1, 0.6, 1] });
    }
  }
  walls(low, theme, rnd);
  theme.build({ low, far: hantu, near: village, farWindows, nearWindows });
  // obor di kanan kiri jalan
  const flames: Mesh[] = [];
  const lights: PointLight[] = [];
  const flameMat = new MeshBasicMaterial({ color: theme.flame, transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false });
  const coreMat = new MeshBasicMaterial({ color: theme.core });
  for (const x of [-4.55, 4.55]) {
    low.add(tube(0.07, 0.09, 1.15, 8), { tex: "kayu", at: [x, 0.55, 0] });
    low.add(tube(0.17, 0.1, 0.16, 10), { c: "#7a4a22", at: [x, 1.16, 0] });
    for (const [r, h, mat] of [[0.17, 0.46, flameMat], [0.08, 0.26, coreMat]] as const) {
      const f = new Mesh(cone(r, h, 9), mat);
      f.position.set(x, 1.24 + h / 2, 0);
      root.add(f);
      flames.push(f);
    }
    const light = new PointLight(theme.light, 7, 7, 1.8);
    light.position.set(x * 0.92, 1.8, 0);
    root.add(light);
    lights.push(light);
  }

  // tanaman kecil dan batu acak di luar lapangan
  for (let i = 0; i < 70; i++) {
    const x = (rnd() < 0.5 ? -1 : 1) * (5.2 + rnd() * 5);
    const z = -11 + rnd() * 22;
    const y = groundHeight(x, z);
    if (rnd() < 0.55) low.add(dome(0.22 + rnd() * 0.3), { c: z < 0 ? "#6c6aa8" : "#ffffff", tex: "daun", at: [x, y - 0.02, z], size: [1, 0.8, 1] });
    else low.add(new DodecahedronGeometry(0.12 + rnd() * 0.26), { c: z < 0 ? "#9a93c4" : "#cbbd9c", tex: "batu", at: [x, y + 0.05, z], rot: [rnd(), rnd(), rnd()] });
  }
  low.add(ring(0.5, 0.02), { c: "#7d6046", at: [0, 0.01, 0], rot: [PI / 2, 0, 0] });
  low.add(lathe([[0.01, 0], [0.28, 0], [0.2, 0.1], [0.01, 0.12]], 10), { tex: "batu", at: [-4.6, 0, 6.1] });

  root.add(meshOf(low, mats.prop));
  tallHantu.add(meshOf(hantu, mats.prop));
  tallVillage.add(meshOf(village, mats.prop));
  for (const [bag, parent] of [[farWindows, tallHantu], [nearWindows, tallVillage]] as const) {
    if (!bag.empty) parent.add(new Mesh(bag.geometry(), new MeshBasicMaterial({ color: new Color("#ffcf66") })));
  }
  const wind = { value: 0 };
  root.add(grass(theme, rnd, wind));
  const bugs = fireflies(theme, rnd);
  root.add(bugs.mesh);
  // nggak usah diitung ulang tiap frame
  const moving = new Set<unknown>(flames);
  root.traverse((o) => {
    o.updateMatrix();
    o.matrixAutoUpdate = moving.has(o);
  });
  const tick = (now: number): void => {
    wind.value = now;
    flames.forEach((f, i) => f.scale.set(1 + Math.sin(now * 11 + i) * 0.12, 1 + Math.sin(now * 9 + i * 1.7) * 0.22, 1));
    lights.forEach((l, i) => (l.intensity = 7 + Math.sin(now * 13 + i * 3) * 1.1));
    bugs.tick(now);
  };
  return { root, tallHantu, tallVillage, lights, tick };
}

/** Rumput tiga helai yang goyang ketiup angin, sekali gambar buat semuanya. */
function grass(theme: Theme, rnd: () => number, wind: { value: number }): InstancedMesh {
  const blades = [-0.5, 0, 0.5].map((lean) => cone(0.035, 0.26, 3).translate(0, 0.13, 0).rotateZ(lean).translate(lean * 0.06, 0, 0));
  const geo = mergeGeometries(blades, false);
  for (const blade of blades) blade.dispose();
  const material = new MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms["wind"] = wind;
    shader.vertexShader = `uniform float wind;\n${shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n  transformed.x += sin(wind * 1.9 + instanceMatrix[3].x * 1.7 + instanceMatrix[3].z) * transformed.y * transformed.y * 1.6;",
    )}`;
  };
  material.customProgramCacheKey = () => "rumput";
  const mesh = new InstancedMesh(geo, material, 420);
  mesh.receiveShadow = true;
  const m = new Matrix4();
  for (let i = 0; i < mesh.count; i++) {
    const side = rnd() < 0.5 ? -1 : 1;
    // sebagian di pinggir atas panggung, sisanya di tanah bawah
    const onStage = i < 130;
    const x = onStage ? side * (4.2 + rnd() * 0.55) : side * (5.25 + rnd() * 2.8);
    const z = onStage ? -5.8 + rnd() * 11.6 : -9 + rnd() * 18;
    const size = (onStage ? 0.55 : 0.9) + rnd() * 0.7;
    m.compose(new Vector3(x, groundHeight(x, z), z), new Quaternion().setFromEuler(new Euler(0, rnd() * PI, 0)), new Vector3(size, size, size));
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, new Color((z < 0 ? theme.farGrass : theme.nearGrass)[i % 2]));
  }
  return mesh;
}

/** Kunang-kunang (di dunia lain jadi serpihan cahaya) yang ngambang di sekeliling lapangan. */
function fireflies(theme: Theme, rnd: () => number): { mesh: InstancedMesh; tick: (now: number) => void } {
  const mesh = new InstancedMesh(
    new OctahedronGeometry(0.045, 1),
    new MeshBasicMaterial({ color: theme.core, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false }),
    34,
  );
  mesh.frustumCulled = false;
  const homes = Array.from({ length: mesh.count }, () => ({
    x: (rnd() < 0.5 ? -1 : 1) * (3.6 + rnd() * 3), y: 0.3 + rnd() * 2, z: -7 + rnd() * 14, phase: rnd() * PI * 2,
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
