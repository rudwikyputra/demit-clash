import {
  AdditiveBlending, CanvasTexture, Color, DodecahedronGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshToonMaterial, PlaneGeometry, PointLight, Quaternion, SRGBColorSpace, Vector3, Euler,
} from "three";
import { makeRng } from "../../engine/rng.ts";
import { Bag, box, capsule, cone, dome, lathe, type Materials, meshOf, ring, sphere, tube } from "./builder.ts";
import { cellX, cellZ } from "./layout.ts";

const PI = Math.PI;
const GROUND_W = 30;
const GROUND_D = 36;

export interface Arena {
  root: Group;
  /** hiasan tinggi di tiap ujung; yang di sisi kamera disembunyiin biar nggak nutupin */
  tallHantu: Group;
  tallVillage: Group;
  flames: Mesh[];
  lights: PointLight[];
}

function groundTexture(): CanvasTexture {
  const w = 768;
  const h = 920;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("kanvas nggak didukung");
  const rnd = makeRng(23);
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#2a2140");
  g.addColorStop(0.3, "#4b3d6a");
  g.addColorStop(0.45, "#66556a");
  g.addColorStop(0.5, "#9a7b55");
  g.addColorStop(0.58, "#8d8148");
  g.addColorStop(0.75, "#647f3b");
  g.addColorStop(1, "#33502a");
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
    const color = village
      ? ["#9bb356", "#c9a36a", "#4d6d2e", "#b0894f", "#789444"][i % 5]
      : ["#7a679c", "#241b3c", "#5b6b62", "#8a7480", "#332a55"][i % 5];
    blob(x, y, 4 + rnd() * 24, 3 + rnd() * 12, color ?? "#777", 0.1 + rnd() * 0.24);
  }
  // helai rumput
  c.lineCap = "round";
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    c.strokeStyle = y > h * 0.52 ? (i % 3 ? "#8fb04a" : "#4a6c2c") : i % 3 ? "#6c6090" : "#3b3460";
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
    blob(px((rnd() - 0.5) * 12), pz((rnd() - 0.5) * 1.3), 6 + rnd() * 20, 4 + rnd() * 9, i % 2 ? "#d0ab72" : "#7d6046", 0.28);
  }
  // kerikil dan retakan
  for (let i = 0; i < 420; i++) blob(rnd() * w, rnd() * h, 1.5 + rnd() * 3.5, 1 + rnd() * 2.5, ["#1f1832", "#cdb8ae", "#43342b"][i % 3] ?? "#000", 0.55);
  // alas tempat berdiri yang samar, bukan kotak
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 5; col++) {
      c.globalAlpha = 0.13;
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.ellipse(px(cellX(col)), pz(cellZ(row)), (0.55 / GROUND_W) * w, (0.45 / GROUND_D) * h, 0, 0, PI * 2);
      c.fill();
    }
  }
  c.globalAlpha = 1;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Tinggi tanah: rata di lapangan, berbukit di luarnya. */
export function groundHeight(x: number, z: number): number {
  const out = Math.max(0, Math.abs(x) - 4.9) + Math.max(0, Math.abs(z) - 6.2);
  if (out <= 0) return 0;
  return Math.min(2.4, out * out * 0.11) * (1 + 0.35 * Math.sin(x * 1.3) * Math.cos(z * 0.9));
}

function ground(ramp: MeshToonMaterial["gradientMap"]): Mesh {
  const geo = new PlaneGeometry(GROUND_W, GROUND_D, 60, 72);
  geo.rotateX(-PI / 2);
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) pos.setY(i, groundHeight(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  const mesh = new Mesh(geo, new MeshToonMaterial({ map: groundTexture(), gradientMap: ramp }));
  mesh.receiveShadow = true;
  return mesh;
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

export function buildArena(mats: Materials): Arena {
  const root = new Group();
  const tallHantu = new Group();
  const tallVillage = new Group();
  root.add(ground(mats.toon.gradientMap), tallHantu, tallVillage);
  const rnd = makeRng(41);
  const low = new Bag();
  const hantu = new Bag();
  const village = new Bag();
  const windows = new Bag();

  // batu pembatas keliling lapangan
  for (let z = -5.6; z <= 5.6; z += 0.5) {
    for (const s of [-1, 1]) {
      low.add(new DodecahedronGeometry(0.2 + rnd() * 0.1), { c: z < 0 ? "#b5aede" : "#e3cfa8", tex: "batu", at: [s * (4.5 + rnd() * 0.15), 0.04, z + rnd() * 0.15], rot: [rnd(), rnd() * 3, rnd()], size: [1, 0.7, 1] });
    }
  }
  for (let x = -4.3; x <= 4.3; x += 0.55) {
    for (const s of [-1, 1]) {
      low.add(new DodecahedronGeometry(0.16 + rnd() * 0.09), { c: s < 0 ? "#b5aede" : "#e3cfa8", tex: "batu", at: [x + rnd() * 0.1, 0.03, s * (5.75 + rnd() * 0.15)], rot: [rnd(), rnd() * 3, rnd()], size: [1, 0.6, 1] });
    }
  }
  // nisan pendek di sisi hantu, pagar bambu di sisi kampung
  for (const [x, z, t, s] of [[-5.2, -5.2, 0.12, 0.9], [5.25, -4.2, -0.14, 1], [-5.35, -2.6, -0.08, 1.05], [5.4, -1.7, 0.1, 0.8], [-3.2, -6.5, 0.06, 0.8], [-1.5, -6.75, -0.1, 0.7], [1.8, -6.6, 0.12, 0.75], [3.5, -6.45, -0.06, 0.85]] as const) {
    grave(low, x, z, t, s);
  }
  low.add(sphere(0.17), { c: "#f1e3bd", at: [-5.1, 0.14, -1] });
  for (const s of [-1, 1]) low.add(sphere(0.045), { c: "#190d2b", at: [-5.1 + s * 0.06, 0.17, -0.85] });
  fence(low, -5.9, 5.9, 8);
  fence(low, 4.3, 5.9, 8);
  for (const [x, z] of [[-5.5, 4.6], [5.55, 3.1], [-5.8, 1.6], [5.9, 6.5]] as const) banana(low, x, z);
  // obor di kanan kiri jalan
  const flames: Mesh[] = [];
  const lights: PointLight[] = [];
  const flameMat = new MeshBasicMaterial({ color: "#ff9a2a", transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false });
  const coreMat = new MeshBasicMaterial({ color: "#ffe98a" });
  for (const x of [-4.95, 4.95]) {
    low.add(tube(0.07, 0.09, 1.15, 8), { tex: "kayu", at: [x, 0.55, 0] });
    low.add(tube(0.17, 0.1, 0.16, 10), { c: "#7a4a22", at: [x, 1.16, 0] });
    for (const [r, h, mat] of [[0.17, 0.46, flameMat], [0.08, 0.26, coreMat]] as const) {
      const f = new Mesh(cone(r, h, 9), mat);
      f.position.set(x, 1.24 + h / 2, 0);
      root.add(f);
      flames.push(f);
    }
    const light = new PointLight("#ffa23a", 7, 7, 1.8);
    light.position.set(x * 0.92, 1.8, 0);
    root.add(light);
    lights.push(light);
  }

  beringin(hantu, -4.4, -8.3);
  deadTree(hantu, 4.2, -7.7, 1.2);
  deadTree(hantu, 0.4, -9.2, 1.5);
  deadTree(hantu, -7, -4.6, 1.1);
  for (const [x, z, s] of [[-0.9, -7.8, 1], [2.6, -8.6, 1.25], [5.9, -7.2, 1.1]] as const) grave(hantu, x, z, 0.05, s);
  // pendopo kuburan
  for (const x of [1.3, 2.9]) hantu.add(tube(0.09, 0.09, 1.5, 8), { c: "#8a7bb0", tex: "kayu", at: [x, groundHeight(x, -9.4) + 0.7, -9.4] });
  hantu.add(cone(1.35, 0.85, 4), { c: "#6a5a9c", tex: "genteng", at: [2.1, groundHeight(2.1, -9.4) + 1.85, -9.4], rot: [0, PI / 4, 0] });

  house(village, windows, -3.9, 8.1, 1.9, 0.22);
  house(village, windows, -0.6, 8.9, 2.2, -0.05);
  house(village, windows, 3.1, 8.3, 1.8, -0.25);
  palm(village, -6.6, 7.4, 3.1, -0.5);
  palm(village, 5.6, 7.6, 3.4, 0.6);
  palm(village, 1.6, 10.2, 3.8, 0.4);
  // pos ronda sama kentongan
  const gy = groundHeight(6.6, 4.6);
  for (const dx of [-0.55, 0.55]) village.add(tube(0.07, 0.07, 1.4, 8), { tex: "kayu", at: [6.6 + dx, gy + 0.65, 4.6] });
  village.add(cone(1.05, 0.7, 4), { tex: "genteng", at: [6.6, gy + 1.65, 4.6], rot: [0, PI / 4, 0] });
  village.add(box(1.2, 0.12, 0.8), { tex: "anyam", at: [6.6, gy + 0.42, 4.6] });
  village.add(capsule(0.14, 0.4), { tex: "kayu", at: [6.6, gy + 1.0, 4.6] });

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

  root.add(meshOf(low, mats, false));
  tallHantu.add(meshOf(hantu, mats, false));
  tallVillage.add(meshOf(village, mats, false));
  tallVillage.add(new Mesh(windows.geometry(), new MeshBasicMaterial({ color: new Color("#ffcf66") })));

  // rumput kecil di pinggir, satu kali gambar buat semuanya
  const blade = new InstancedMesh(cone(0.05, 0.3, 4), new MeshToonMaterial({ color: "#ffffff", gradientMap: mats.toon.gradientMap }), 260);
  const m = new Matrix4();
  for (let i = 0; i < blade.count; i++) {
    const x = (rnd() < 0.5 ? -1 : 1) * (4.65 + rnd() * 2.8);
    const z = -8 + rnd() * 16;
    m.compose(new Vector3(x, groundHeight(x, z) + 0.12, z), new Quaternion().setFromEuler(new Euler((rnd() - 0.5) * 0.6, 0, (rnd() - 0.5) * 0.6)), new Vector3(1, 0.6 + rnd(), 1));
    blade.setMatrixAt(i, m);
    blade.setColorAt(i, new Color(z < 0 ? (i % 2 ? "#6c6090" : "#4c5a78") : i % 2 ? "#8fb04a" : "#5d8437"));
  }
  root.add(blade);
  // nggak usah diitung ulang tiap frame
  const moving = new Set<unknown>(flames);
  root.traverse((o) => {
    o.updateMatrix();
    o.matrixAutoUpdate = moving.has(o);
  });
  return { root, tallHantu, tallVillage, flames, lights };
}
