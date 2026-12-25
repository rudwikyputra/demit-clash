/**
 * Latar adegan "nyata": lapangan tanah, rumah panggung, obor, kuburan, pisang, dan hutan malam.
 * Bentuk keluarannya sama kayak `Yard` mode adventure, biar nanti tinggal dituker.
 */
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, 
  LatheGeometry, type Material, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, SphereGeometry, Sprite, SpriteMaterial, type Texture, TorusGeometry, Vector2, Vector3,
} from "three";
import { LANES, TILES } from "../../engine/adventure/siege.ts";
import { makeRng } from "../../engine/rng.ts";
import { YARD } from "../adventure/place.ts";
import { Merge, type V3 } from "./merge.ts";
import { fieldTexture, flameTexture, glowTexture, landTexture, leafTexture, mistTexture, weaveTexture, woodTexture } from "./textures.ts";

const PI = Math.PI;

export interface Kampung {
  root: Group;
  lights: PointLight[];
  tick: (now: number) => void;
}

export interface Kit {
  wood: Merge;
  plain: Merge;
  leaf: Merge;
  cards: Merge;
  weave: Merge;
  lit: Merge;
  rnd: () => number;
  /** titik lampu gantung, buat nempelin pendar */
  lamps: V3[];
}

const box = (w: number, h: number, d: number): BufferGeometry => new BoxGeometry(w, h, d);
const cyl = (top: number, bottom: number, h: number, seg = 8): BufferGeometry => new CylinderGeometry(top, bottom, h, seg);
const ball = (r: number, w = 10, h = 7): BufferGeometry => new SphereGeometry(r, w, h);
const pickOf = <T>(rnd: () => number, list: readonly T[], fallback: T): T => list[Math.floor(rnd() * list.length)] ?? fallback;

const PLANKS = ["#6a4128", "#764a2c", "#5c3822", "#80522f"] as const;
const TILES_RED = ["#8a3f2a", "#7a3626", "#9a4a30", "#6e3224", "#854032"] as const;

/** Rumah panggung beratap genteng; ngadep +z. */
export function house(k: Kit): void {
  const { wood, plain, lit, rnd } = k;
  const plank = (): string => pickOf(rnd, PLANKS, "#6a4128");
  for (const x of [-1.3, -0.45, 0.45, 1.3]) for (const z of [-0.8, 0.45, 1.3]) wood.add(cyl(0.065, 0.075, 0.55), { c: "#4a2e1c", at: [x, 0.27, z] });
  wood.add(box(2.9, 0.12, 2.35), { c: "#5a3822", at: [0, 0.6, 0.28] });
  // dinding papan tegak
  for (let i = 0; i < 17; i++) wood.add(box(0.152, 1.28, 0.06), { c: plank(), at: [-1.27 + i * 0.159, 1.29, 0.5] });
  for (const x of [-1.33, 1.33]) for (let i = 0; i < 9; i++) wood.add(box(0.06, 1.28, 0.152), { c: plank(), at: [x, 1.29, -0.82 + i * 0.163] });
  wood.add(box(2.7, 1.28, 0.06), { c: "#4a2e1c", at: [0, 1.29, -0.86] });
  wood.add(box(2.78, 0.09, 0.09), { c: "#3e2616", at: [0, 0.71, 0.53] });
  wood.add(box(2.78, 0.09, 0.09), { c: "#3e2616", at: [0, 1.93, 0.53] });
  // pintu dan jendela nyala
  wood.add(box(0.56, 1.02, 0.05), { c: "#3a2214", at: [0.02, 1.17, 0.54] });
  plain.add(ball(0.025), { c: "#c89a40", at: [0.2, 1.15, 0.58] });
  for (const x of [-0.78, 0.82]) {
    wood.add(box(0.62, 0.6, 0.04), { c: "#341e10", at: [x, 1.35, 0.535] });
    lit.add(box(0.48, 0.46, 0.02), { c: "#c8741e", at: [x, 1.35, 0.558], ground: 0 });
    for (const dx of [-0.14, 0, 0.14]) wood.add(box(0.036, 0.48, 0.03), { c: "#4a2c18", at: [x + dx, 1.35, 0.575] });
    wood.add(box(0.5, 0.036, 0.03), { c: "#4a2c18", at: [x, 1.35, 0.58] });
  }
  // teras: tiang, pagar, tangga
  for (const x of [-1.38, -0.5, 0.5, 1.38]) wood.add(box(0.085, 1.38, 0.085), { c: "#553420", at: [x, 1.33, 1.36] });
  for (const side of [-1, 1]) {
    wood.add(box(0.9, 0.06, 0.07), { c: "#66402a", at: [side * 0.94, 1.04, 1.38] });
    for (let i = 0; i < 6; i++) wood.add(box(0.04, 0.38, 0.04), { c: "#553420", at: [side * (0.56 + i * 0.152), 0.84, 1.38] });
  }
  for (let i = 0; i < 4; i++) wood.add(box(0.78, 0.07, 0.2), { c: "#6a4428", at: [0, 0.56 - i * 0.14, 1.55 + i * 0.17] });
  for (const x of [-0.43, 0.43]) wood.add(box(0.07, 0.09, 0.86), { c: "#4a2e1c", at: [x, 0.33, 1.8], rot: [0.69, 0, 0] });
  // atap genteng dua sisi
  const ridge = { y: 2.78, z: -0.06 };
  for (const side of [1, -1]) {
    const eave = { y: 1.92, z: side > 0 ? 1.68 : -1.22 };
    const dy = eave.y - ridge.y;
    const dz = eave.z - ridge.z;
    const len = Math.hypot(dy, dz);
    const turn = Math.atan2(dz, dy);
    wood.add(box(3.22, len, 0.035), { c: "#3a2014", at: [0, (ridge.y + eave.y) / 2 - 0.035, (ridge.z + eave.z) / 2], rot: [turn, 0, 0] });
    const rows = 8;
    for (let r = 0; r < rows; r++) {
      const t = (r + 0.5) / rows;
      for (let i = 0; i < 24; i++) {
        const shell = new CylinderGeometry(0.056, 0.07, len / rows + 0.055, 6, 1, true, side > 0 ? PI / 2 : -PI / 2, PI);
        plain.add(shell, { c: pickOf(rnd, TILES_RED, "#8a3f2a"), at: [-1.56 + i * 0.136, ridge.y + dy * t + 0.012 + (r % 2) * 0.006, ridge.z + dz * t], rot: [turn, 0, 0], ground: 0 });
        shell.dispose();
      }
    }
    for (const x of [-1.63, 1.63]) wood.add(box(0.07, len + 0.08, 0.1), { c: "#452a18", at: [x, (ridge.y + eave.y) / 2, (ridge.z + eave.z) / 2], rot: [turn, 0, 0] });
    wood.add(box(3.3, 0.07, 0.07), { c: "#452a18", at: [0, eave.y - 0.02, eave.z] });
  }
  plain.add(cyl(0.09, 0.09, 3.36, 8), { c: "#5e2a1e", at: [0, ridge.y + 0.04, ridge.z], rot: [0, 0, PI / 2], ground: 0 });
  // tutup segitiga di samping
  for (const x of [-1.36, 1.36]) for (let i = 0; i < 6; i++) wood.add(box(0.05, 0.13, 1.85 - i * 0.31), { c: plank(), at: [x, 1.99 + i * 0.128, -0.1], ground: 0 });
  for (const x of [-1.2, 1.2]) lantern(k, [x, 1.66, 1.52]);
}

/** Lampu teplok gantung. Titiknya dicatet di ruang dunia buat pendarnya. */
export function lantern(k: Kit, at: V3): void {
  const [x, y, z] = at;
  k.plain.add(box(0.17, 0.035, 0.17), { c: "#2a1a10", at: [x, y + 0.12, z], ground: 0 });
  k.plain.add(box(0.14, 0.035, 0.14), { c: "#2a1a10", at: [x, y - 0.1, z], ground: 0 });
  k.lit.add(box(0.105, 0.19, 0.105), { c: "#ffc25a", at: [x, y + 0.01, z], ground: 0 });
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) k.plain.add(box(0.015, 0.22, 0.015), { c: "#2a1a10", at: [x + dx * 0.06, y + 0.01, z + dz * 0.06], ground: 0 });
  k.plain.add(cyl(0.006, 0.006, 0.14, 4), { c: "#2a1a10", at: [x, y + 0.2, z], ground: 0 });
  const e = k.plain.base.elements;
  k.lamps.push([x * (e[0] ?? 1) + y * (e[4] ?? 0) + z * (e[8] ?? 0) + (e[12] ?? 0), x * (e[1] ?? 0) + y * (e[5] ?? 1) + z * (e[9] ?? 0) + (e[13] ?? 0), x * (e[2] ?? 0) + y * (e[6] ?? 0) + z * (e[10] ?? 1) + (e[14] ?? 0)]);
}

/** Satu helai daun pisang: melengkung, ada tulang tengah, pinggirnya sobek. */
function bananaLeaf(rnd: () => number, length: number, width: number, lift: number): BufferGeometry {
  const segments = 14;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const tears = [3 + Math.floor(rnd() * 3), 8 + Math.floor(rnd() * 3)];
  const tone = 0.8 + rnd() * 0.45;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const x = length * t;
    const y = lift * t - (lift + length * 0.28) * t * t;
    const half = width * Math.sin(PI * Math.min(0.98, t * 0.9 + 0.07)) ** 0.7 * (tears.includes(i) ? 0.45 : 1);
    for (const [side, up, r, g, b] of [[-1, 0.05, 0.035, 0.12, 0.035], [0, 0, 0.16, 0.3, 0.07], [1, 0.05, 0.05, 0.16, 0.045]] as const) {
      positions.push(x, y + up * Math.abs(side), side * half);
      colors.push(r * tone, g * tone, b * tone);
      uvs.push(t, side);
    }
  }
  for (let i = 0; i < segments; i++) {
    for (let s = 0; s < 2; s++) {
      const a = i * 3 + s;
      indices.push(a, a + 1, a + 4, a, a + 4, a + 3);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function banana(k: Kit, x: number, z: number, size = 1): void {
  const { rnd } = k;
  const tall = (0.9 + rnd() * 0.5) * size;
  k.plain.add(cyl(0.06 * size, 0.11 * size, tall), { c: "#4c5a2a", at: [x, tall / 2, z] });
  k.plain.add(cyl(0.045 * size, 0.07 * size, tall * 0.5), { c: "#66743a", at: [x + 0.03, tall * 1.15, z] });
  for (let i = 0; i < 9; i++) {
    const turn = i * 2.4 + rnd();
    const leaf = bananaLeaf(rnd, (0.9 + rnd() * 0.6) * size, (0.19 + rnd() * 0.08) * size, (0.45 + rnd() * 0.8) * size);
    k.leaf.add(leaf, { at: [x, tall * (1.05 + rnd() * 0.3), z], rot: [0, turn, 0], ground: 0 });
    leaf.dispose();
  }
}

/** Kartu daun: dipake buat semak dan tajuk pohon. */
export function foliage(k: Kit, x: number, y: number, z: number, rx: number, ry: number, count: number, size: number, colors: readonly string[]): void {
  const { rnd } = k;
  for (let i = 0; i < count; i++) {
    const a = rnd() * PI * 2;
    const b = Math.acos(rnd() * 2 - 1);
    const card = new PlaneGeometry(size, size);
    k.cards.add(card, {
      c: pickOf(rnd, colors, "#234"),
      at: [x + Math.cos(a) * Math.sin(b) * rx, y + Math.cos(b) * ry, z + Math.sin(a) * Math.sin(b) * rx * 0.7],
      rot: [-0.6 + (rnd() - 0.5) * 0.9, (rnd() - 0.5) * 1.3, rnd() * PI * 2],
      ground: 0,
    });
    card.dispose();
  }
}

export const BUSH = ["#2e4a24", "#3a5a2a", "#22381e", "#46602c"] as const;
export const FOREST = ["#132a2a", "#1a3634", "#0f2224", "#20403a"] as const;

export function tuft(k: Kit, x: number, z: number, size: number): void {
  const { rnd } = k;
  for (let i = 0; i < 5; i++) {
    const h = (0.09 + rnd() * 0.12) * size;
    const blade = new ConeGeometry(0.024 * size, h, 3);
    k.leaf.add(blade, { c: pickOf(rnd, ["#4a6428", "#5e7430", "#36501f", "#77803c"], "#456"), at: [x + (rnd() - 0.5) * 0.16, h * 0.45, z + (rnd() - 0.5) * 0.16], rot: [(rnd() - 0.5) * 0.8, rnd() * 3, (rnd() - 0.5) * 0.8], ground: 0.45 });
    blade.dispose();
  }
}

export function grave(k: Kit, x: number, z: number, turn: number, size: number): void {
  const { rnd, plain } = k;
  const stone = pickOf(rnd, ["#66707a", "#57626a", "#747a78", "#4e5a58"], "#666");
  const lean = (rnd() - 0.5) * 0.24;
  const h = (0.34 + rnd() * 0.22) * size;
  const w = (0.34 + rnd() * 0.1) * size;
  plain.add(box(w, h, 0.11), { c: stone, at: [x, h / 2, z], rot: [lean * 0.5, turn, lean] });
  if (rnd() < 0.65) {
    const top = new CylinderGeometry(w / 2, w / 2, 0.11, 14, 1, false, PI / 2, PI);
    plain.add(top, { c: stone, at: [x - Math.sin(lean) * h * 0.5, h * 0.99, z], rot: [PI / 2 + lean * 0.5, lean, turn] });
    top.dispose();
  } else {
    plain.add(box(w * 1.16, 0.08, 0.15), { c: stone, at: [x, h + 0.02, z], rot: [0, turn, lean] });
  }
  plain.add(box(w * 0.6, 0.022, 0.012), { c: "#2c3234", at: [x, h * 0.7, z + 0.062], rot: [0, turn, lean] });
  plain.add(box(w * 0.45, 0.022, 0.012), { c: "#2c3234", at: [x, h * 0.55, z + 0.062], rot: [0, turn, lean] });
  plain.add(ball(0.3 * size, 12, 6), { c: "#34301c", at: [x, -0.02, z + 0.38 * size], size: [0.82, 0.36, 1.3] });
  for (let i = 0; i < 3; i++) tuft(k, x + (rnd() - 0.5) * 0.7, z + 0.1 + rnd() * 0.3, 0.8);
  if (rnd() < 0.7) plain.add(ball(0.09, 8, 6), { c: "#41592c", at: [x + w * 0.3, 0.05, z + 0.05], size: [1.5, 0.8, 1] });
}

export function deadTree(k: Kit, x: number, z: number, size: number): void {
  const { wood, rnd } = k;
  const branch = (from: V3, dir: V3, len: number, r: number, depth: number): void => {
    const d = Math.hypot(...dir) || 1;
    const u: V3 = [dir[0] / d, dir[1] / d, dir[2] / d];
    const to: V3 = [from[0] + u[0] * len, from[1] + u[1] * len, from[2] + u[2] * len];
    // silinder tegak diputar ke arah dahan
    wood.add(cyl(r * 0.6, r, len, 6), { c: "#3a2e2a", at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2], rot: [Math.atan2(u[2], u[1]), 0, -Math.asin(u[0])], ground: 0.2 });
    if (depth > 0) for (let i = 0; i < 2; i++) branch(to, [u[0] + (rnd() - 0.5) * 1.6, u[1] * 0.8 + rnd() * 0.5, u[2] + (rnd() - 0.5) * 0.8], len * 0.72, r * 0.6, depth - 1);
  };
  branch([x, 0, z], [0.1, 1, 0], 1.3 * size, 0.17 * size, 3);
}

export function fence(k: Kit, from: readonly [number, number], to: readonly [number, number], crooked: number, color: string): void {
  const { wood, rnd } = k;
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const len = Math.hypot(dx, dz);
  const turn = Math.atan2(-dz, dx);
  const posts = Math.max(1, Math.round(len / 0.75));
  for (let i = 0; i <= posts; i++) {
    const t = i / posts;
    wood.add(cyl(0.048, 0.058, 0.66, 7), { c: color, at: [from[0] + dx * t, 0.32, from[1] + dz * t], rot: [(rnd() - 0.5) * crooked, 0, (rnd() - 0.5) * crooked] });
  }
  for (const y of [0.3, 0.52]) {
    for (let i = 0; i < posts; i++) {
      const t = (i + 0.5) / posts;
      wood.add(box(len / posts, 0.052, 0.042), { c: color, at: [from[0] + dx * t, y + (rnd() - 0.5) * crooked * 0.2, from[1] + dz * t], rot: [0, turn, (rnd() - 0.5) * crooked] });
    }
  }
}

export function jar(k: Kit, x: number, z: number, size: number, color: string): void {
  const profile = [[0.02, 0], [0.15, 0.02], [0.23, 0.18], [0.22, 0.34], [0.13, 0.45], [0.15, 0.5], [0.11, 0.51]].map(([r = 0, y = 0]) => new Vector2(r * size, y * size));
  const pot = new LatheGeometry(profile, 14);
  k.plain.add(pot, { c: color, at: [x, 0, z] });
  pot.dispose();
}

/** Gerobak dagang buah bertenda. */
export function cart(k: Kit): void {
  const { wood, plain, weave, rnd } = k;
  wood.add(box(1.9, 0.12, 0.95), { c: "#6a4026", at: [0, 0.62, 0] });
  wood.add(box(1.86, 0.34, 0.06), { c: "#57341e", at: [0, 0.5, 0.45] });
  for (const x of [-0.88, 0.88]) for (const z of [-0.42, 0.42]) wood.add(box(0.075, 1.6, 0.075), { c: "#4e2f1c", at: [x, 0.8, z] });
  for (const x of [-0.55, 0.62]) {
    const wheel = new TorusGeometry(0.27, 0.045, 6, 18);
    wood.add(wheel, { c: "#3e2616", at: [x, 0.3, 0.52] });
    wheel.dispose();
    for (let i = 0; i < 4; i++) wood.add(box(0.5, 0.032, 0.03), { c: "#4e2f1c", at: [x, 0.3, 0.52], rot: [0, 0, (i * PI) / 4] });
  }
  for (let i = 0; i < 8; i++) plain.add(box(0.27, 0.035, 1.28), { c: i % 2 ? "#6e2c2a" : "#3c2a4a", at: [-0.945 + i * 0.27, 1.66, 0.05], rot: [0.22, 0, 0], ground: 0 });
  for (const [x, color] of [[-0.6, "#a82a1e"], [0, "#b8861c"], [0.6, "#4e7a2a"]] as const) {
    weave.add(box(0.52, 0.16, 0.6), { c: "#8a5e30", at: [x, 0.76, 0.02], uv: 2 });
    for (let i = 0; i < 26; i++) plain.add(ball(0.065, 8, 6), { c: color, at: [x + (rnd() - 0.5) * 0.38, 0.86 + rnd() * 0.06, (rnd() - 0.5) * 0.44], ground: 0 });
  }
  lantern(k, [1.02, 1.3, 0.55]);
}

interface Torch {
  flames: Sprite[];
  halo: Sprite;
  x: number;
  z: number;
}

const TORCHES: readonly (readonly [number, number])[] = [
  [-YARD.x - 0.62, -YARD.z - 0.25], [-YARD.x - 0.62, YARD.z - 0.15], [YARD.x + 0.62, -YARD.z - 0.25], [YARD.x + 0.62, YARD.z - 0.15],
];

export function glow(map: Texture, color: string, opacity: number, size: number, at: V3): Sprite {
  const sprite = new Sprite(new SpriteMaterial({ map, color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, fog: false }));
  sprite.position.set(at[0], at[1], at[2]);
  sprite.scale.set(size, size, 1);
  return sprite;
}

/** Cahaya obor yang jatuh di tanah: cuma tempelan tembus pandang, murah. */
export function pool(map: Texture, color: string, opacity: number, radius: number, x: number, z: number): Mesh {
  const mesh = new Mesh(new CircleGeometry(radius, 28), new MeshBasicMaterial({ map, color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false }));
  mesh.rotation.x = -PI / 2;
  mesh.position.set(x, 0.012, z);
  return mesh;
}

/** Peralatan nyusun latar: kumpulin potongan, taruh bangunan, terus gabung. */
export function createKit(seed: number): { k: Kit; put: (x: number, z: number, turn: number, scale: number, build: (kit: Kit) => void) => void; finish: (root: Group) => void } {
  const k: Kit = { wood: new Merge(), plain: new Merge(), leaf: new Merge(), cards: new Merge(), weave: new Merge(), lit: new Merge(), rnd: makeRng(seed), lamps: [] };
  /** taruh bangunan yang dirancang di titik nol ke posisi dunia */
  const put = (x: number, z: number, turn: number, scale: number, build: (kit: Kit) => void): void => {
    const merges = [k.wood, k.plain, k.leaf, k.cards, k.weave, k.lit];
    for (const m of merges) m.base.makeRotationY(turn).scale(new Vector3(scale, scale, scale)).setPosition(x, 0, z);
    build(k);
    for (const m of merges) m.base.identity();
  };
  const finish = (root: Group): void => {
    const std = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]): MeshStandardMaterial => new MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, ...o });
    const layers: readonly (readonly [Merge, () => Material, boolean])[] = [
      [k.wood, () => std({ map: woodTexture() }), true],
      [k.plain, () => std({}), true],
      [k.leaf, () => std({ side: DoubleSide, roughness: 0.75 }), true],
      [k.cards, () => std({ map: leafTexture(), alphaTest: 0.5, side: DoubleSide }), false],
      [k.weave, () => std({ map: weaveTexture() }), true],
      [k.lit, () => new MeshBasicMaterial({ vertexColors: true }), false],
    ];
    for (const [merge, material, shadow] of layers) if (!merge.empty) root.add(merge.mesh(material(), shadow));
  };
  return { k, put, finish };
}

/** Obor bambu: tiang, lidah api, pendar, dan cahaya di tanah. */
export function buildTorches(root: Group, spots: readonly (readonly [number, number])[]): (now: number) => void {
  const soft = glowTexture();
  const fire = flameTexture();
  const poles = new Merge();
  const torches: Torch[] = spots.map(([x, z], i) => {
    poles.add(cyl(0.045, 0.058, 1.3, 8), { c: "#9a7a3c", at: [x, 0.65, z] });
    for (const y of [0.3, 0.66, 1.02]) poles.add(cyl(0.064, 0.064, 0.035, 8), { c: "#5e4422", at: [x, y, z], ground: 0 });
    poles.add(cyl(0.11, 0.065, 0.2, 9), { c: "#6a4a26", at: [x, 1.37, z], ground: 0 });
    poles.add(cyl(0.118, 0.118, 0.035, 9), { c: "#2e1e10", at: [x, 1.47, z], ground: 0 });
    const flames = [0, 1].map((n) => {
      const f = new Sprite(new SpriteMaterial({ map: fire, transparent: true, opacity: n ? 0.8 : 0.95, blending: AdditiveBlending, depthWrite: false, fog: false }));
      f.center.set(0.5, 0.12);
      f.position.set(x + (n ? 0.03 : 0), 1.48, z + 0.02 * n);
      root.add(f);
      return f;
    });
    const halo = glow(soft, "#ff9a34", 0.42, 1.7, [x, 1.68, z]);
    root.add(halo, pool(soft, "#ff8a2c", 0.24, 2.3 + (i % 2) * 0.2, x, z));
    return { flames, halo, x, z };
  });
  root.add(poles.mesh(new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }), true));
  return (now) => {
    torches.forEach((t, i) => {
      t.flames.forEach((f, n) => {
        const beat = Math.sin(now * (11 + n * 4) + i * 2 + n);
        f.scale.set((0.34 - n * 0.09) * (1 + beat * 0.1), (0.54 - n * 0.14) * (1 + Math.sin(now * 8.5 + i + n * 3) * 0.17), 1);
        f.material.rotation = beat * 0.07;
      });
      t.halo.scale.setScalar(1.7 + Math.sin(now * 7 + i * 1.6) * 0.14);
    });
  };
}

/** Pendar lampu teplok yang udah dicatet selama nyusun. */
export function lampGlows(root: Group, lamps: readonly V3[], map: Texture): void {
  for (const [x, y, z] of lamps) {
    root.add(glow(map, "#ffac44", 0.5, 0.85, [x, y, z]));
    root.add(pool(map, "#ff9434", 0.13, 1.5, x, z));
  }
}

export function buildKampung(): Kampung {
  const root = new Group();
  const { k, put, finish } = createKit(91);
  const rnd = k.rnd;

  const ground = new Mesh(new PlaneGeometry(34, 26), new MeshStandardMaterial({ map: landTexture(1700, 1300), roughness: 0.97, metalness: 0 }));
  ground.rotation.x = -PI / 2;
  ground.position.set(0, -0.015, -1);
  const size = { width: YARD.x * 2 + 1.6, depth: YARD.z * 2 + 1.1 };
  const field = new Mesh(new PlaneGeometry(size.width, size.depth), new MeshStandardMaterial({ map: fieldTexture({ ...size, x: YARD.x, z: YARD.z, cols: TILES, lanes: LANES }), transparent: true, roughness: 0.94, metalness: 0 }));
  field.rotation.x = -PI / 2;
  ground.receiveShadow = field.receiveShadow = true;
  root.add(ground, field);

  // markas penjaga di kiri
  put(-7.85, -2.7, 1.2, 0.9, house);
  put(-8.15, 1.35, 1.4, 0.86, house);
  put(-6.65, 3.75, 0.62, 0.84, cart);
  put(8.7, -4.5, -0.85, 0.86, house);
  for (const [x, z, s] of [[-6.25, -0.45, 0.9], [-6.55, 0.02, 0.7], [-6.3, -4.0, 1], [-6.75, -3.85, 0.75]] as const) jar(k, x, z, s, s > 0.8 ? "#6a4226" : "#7a4e2c");
  // belakang lapangan
  put(-3.7, -6.35, 0.18, 0.92, house);
  put(5.0, -6.6, -0.34, 0.94, house);
  fence(k, [-5.9, -3.7], [-1.9, -3.82], 0.12, "#5a3a24");
  fence(k, [-1.0, -3.82], [5.9, -3.72], 0.3, "#3c2c24");
  // kuburan: belakang tengah dan sisi kanan
  for (let i = 0; i < 15; i++) grave(k, -0.9 + (i % 8) * 0.86 + (rnd() - 0.5) * 0.3, -4.55 - Math.floor(i / 8) * 1.1 - rnd() * 0.35, (rnd() - 0.5) * 0.4, 1);
  for (let i = 0; i < 9; i++) grave(k, 6.55 + (i % 3) * 0.78 + (rnd() - 0.5) * 0.3, -3.3 + Math.floor(i / 3) * 1.25 + rnd() * 0.3, -0.35 + (rnd() - 0.5) * 0.35, 1.05);
  for (const [x, z] of [[6.55, 3.45], [7.25, 3.95]] as const) grave(k, x, z, -0.4, 0.95);
  fence(k, [6.12, -3.4], [6.2, -1.2], 0.32, "#3a2c24");
  fence(k, [6.18, 0.6], [6.1, 3.1], 0.32, "#3a2c24");
  deadTree(k, 9.0, -3.6, 1.15);
  deadTree(k, 9.3, -0.8, 0.9);
  // pisang, semak, rumput
  for (const [x, z, s] of [[-6.1, -5.2, 1.3], [-1.75, -5.0, 1.15], [2.6, -6.5, 1.2], [7.1, -4.6, 1.3], [-8.3, 5.0, 1.15], [8.1, 4.75, 1.2], [-9.8, -0.4, 1.1], [9.2, -3.2, 1.05]] as const) banana(k, x, z, s);
  for (const [x, z, r] of [[-5.3, -4.5, 0.45], [-0.6, -6.6, 0.6], [1.4, -6.9, 0.7], [6.5, -4.2, 0.4], [7.9, 3.7, 0.55], [-8.9, 3.9, 0.5], [-4.4, 4.4, 0.32], [4.9, 4.45, 0.34], [9.6, -1.2, 0.6]] as const) foliage(k, x, r * 0.55, z, r, r * 0.6, 26, r * 0.95, BUSH);
  for (let i = 0; i < 620; i++) {
    const x = (rnd() - 0.5) * 21;
    const z = -7.5 + rnd() * 12.6;
    if (Math.abs(x) < YARD.x + 0.35 && Math.abs(z) < YARD.z + 0.3) continue;
    tuft(k, x, z, 0.8 + rnd() * 0.7);
  }
  // depan lapangan: batu dan semak rendah biar nggak kosong
  for (let i = 0; i < 46; i++) {
    const x = (rnd() - 0.5) * 16;
    const z = YARD.z + 0.6 + rnd() * 1.7;
    const r = 0.04 + rnd() ** 3 * 0.11;
    k.plain.add(ball(r, 7, 5), { c: pickOf(rnd, ["#4e463c", "#3e382e", "#5a5044"], "#444"), at: [x, r * 0.3, z], size: [1.25, 0.65, 1], ground: 0.2 });
  }
  for (const [x, z, r] of [[-6.6, 4.9, 0.55], [-2.4, 5.0, 0.36], [1.7, 5.15, 0.42], [6.4, 4.95, 0.55]] as const) foliage(k, x, r * 0.4, z, r, r * 0.5, 22, r * 0.9, BUSH);
  // hutan di belakang
  for (let i = 0; i < 26; i++) {
    const x = -13 + i * 1.04 + (rnd() - 0.5) * 0.8;
    const z = -8.6 - (i % 3) * 1.15 - rnd();
    k.wood.add(cyl(0.09, 0.14, 2.2, 6), { c: "#241c1a", at: [x, 1.1, z] });
    foliage(k, x, 1.9 + rnd() * 0.9, z, 1.05, 0.95, 24, 0.95, FOREST);
    foliage(k, x + 0.5, 0.55, z + 0.5, 0.7, 0.45, 9, 0.8, FOREST);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) foliage(k, s * (11 + rnd()), 1.2 + rnd() * 0.8, -5.5 + i * 2.6, 1.0, 0.9, 22, 0.95, FOREST);

  finish(root);
  const soft = glowTexture();
  const burn = buildTorches(root, TORCHES);
  lampGlows(root, k.lamps, soft);

  // kabut tipis di kuburan
  const haze = mistTexture();
  const mists = ([[7.4, 0.3, -1.6, 4.6, "#8a7cff"], [8.2, 0.35, 1.9, 4.8, "#6e8cff"], [2.2, 0.3, -5, 5.5, "#7a86d8"], [-2.6, 0.7, -7.6, 7, "#5a78b0"], [5.6, 0.9, -7.8, 7, "#5a78b0"]] as const).map(([x, y, z, w, color], i) => {
    const sprite = new Sprite(new SpriteMaterial({ map: haze, color, transparent: true, opacity: 0.3, depthWrite: false }));
    sprite.position.set(x, y, z);
    sprite.scale.set(w, w * 0.34, 1);
    root.add(sprite);
    return { sprite, x, phase: i * 1.9 };
  });

  const lights = TORCHES.map(([x, z]) => {
    const light = new PointLight("#ffa055", 10, 7.5, 1.5);
    light.position.set(x + (x < 0 ? 0.25 : -0.25), 1.75, z);
    root.add(light);
    return light;
  });

  return {
    root,
    lights,
    tick: (now) => {
      burn(now);
      lights.forEach((light, i) => {
        light.intensity = 10 + Math.sin(now * 12 + i * 3) * 1;
      });
      for (const m of mists) m.sprite.position.x = m.x + Math.sin(now * 0.14 + m.phase) * 0.5;
    },
  };
}
