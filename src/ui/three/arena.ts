/** Arena batu yang ngambang di langit malam, dikelilingin pulau-pulau kecil khas tiap dunia. */
import {
  AdditiveBlending, type BufferGeometry, Color, CylinderGeometry, DodecahedronGeometry, ExtrudeGeometry, Group, InstancedMesh, Matrix4,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, OctahedronGeometry, PointLight, Quaternion, Shape, ShapeGeometry, Sprite,
  SpriteMaterial, Vector3,
} from "three";
import { makeRng } from "../../engine/rng.ts";
import type { Origin } from "../../engine/types.ts";
import { cloudTexture, DECK, floorGlow, floorTexture, haloTexture, outline } from "./arena-art.ts";
import {
  bamboo, banana, beringin, castle, cross, deadTree, fence, grave, house, ironFence, pagoda, palm, paperHouse, pine, pumpkin, sakura,
  stoneLantern, torii, tower,
} from "./arena-props.ts";
import { Bag, box, capsule, cone, type Materials, meshOf, ring, sphere, tube } from "./builder.ts";

const PI = Math.PI;

export interface Arena {
  root: Group;
  /** hiasan tinggi di tiap ujung; yang di sisi kamera disembunyiin biar nggak nutupin */
  tallHantu: Group;
  tallVillage: Group;
  lights: PointLight[];
  /** gerakin api, awan, pulau, dan kunang-kunang */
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
    if (!(o instanceof Mesh)) return;
    o.geometry.dispose();
    const materials = Array.isArray(o.material) ? o.material : [o.material];
    for (const material of materials) {
      if (material === mats.prop) continue;
      if (material instanceof MeshStandardMaterial) {
        material.map?.dispose();
        material.emissiveMap?.dispose();
        material.dispose();
      } else if (material instanceof MeshBasicMaterial) material.dispose();
    }
    if (o instanceof InstancedMesh) o.dispose();
  });
}

interface Island {
  at: [number, number, number];
  /** jari-jari permukaannya */
  r: number;
  build: (b: Bag, windows: Bag) => void;
}

interface Theme {
  trim: string;
  stone: string;
  rock: string;
  /** permukaan pulau */
  soil: string;
  flame: string;
  core: string;
  light: string;
  crystal: string;
  cloud: string;
  /** tiang di empat sudut arena */
  corner: (b: Bag, x: number, z: number) => void;
  /** gerbang besar di balik tiap ujung arena */
  gate: (b: Bag, windows: Bag) => void;
  /** pulau yang selalu keliatan, pulau di ujung hantu, dan di ujung penjaga */
  low: readonly Island[];
  far: readonly Island[];
  near: readonly Island[];
}

/** Candi bentar: gapura belah kembar dari bata, berundak, bertopi emas. */
function candiBentar(b: Bag): void {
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
function gothicArch(b: Bag, windows: Bag): void {
  for (const s of [-1, 1]) tower(b, windows, s * 1.35, 0, 0.42, 2.2);
  b.add(box(2.2, 0.55, 0.45), { c: "#8a90b8", tex: "batu", at: [0, 2.05, 0] });
  for (const s of [-1, 1]) b.add(box(1.25, 0.22, 0.45), { c: "#9aa0c4", tex: "batu", at: [s * 0.45, 2.62, 0], rot: [0, 0, s * -0.55] });
  b.add(ring(0.34, 0.07), { c: "#c8cfe8", at: [0, 2.42, 0.26] });
  windows.add(tube(0.3, 0.3, 0.05, 20), { at: [0, 2.42, 0.24], rot: [PI / 2, 0, 0] });
}

const THEMES: Record<Origin, Theme> = {
  nusantara: {
    trim: "#d8a84c", stone: "#6a5890", rock: "#4a3a66", soil: "#5f8044", flame: "#ff9a2a", core: "#ffe98a", light: "#ffa23a", crystal: "#ffd05a", cloud: "#9f8ae8",
    corner: (b, x, z) => {
      b.add(box(0.46, 0.22, 0.46), { c: "#8a7bb0", tex: "batu", at: [x, 0.11, z] });
      b.add(tube(0.13, 0.17, 0.42, 8), { c: "#d8a84c", at: [x, 0.42, z] });
      b.add(sphere(0.2, 12, 8), { c: "#f2c866", at: [x, 0.66, z], size: [1, 0.55, 1] });
    },
    gate: candiBentar,
    low: [
      { at: [-6.1, -1.1, -2.4], r: 1.25, build: (b) => { grave(b, -0.3, 0, 0.12, 1); grave(b, 0.5, -0.5, -0.1, 0.8); deadTree(b, -0.5, -0.5, 0.9); } },
      { at: [6.2, -1.5, 1.6], r: 1.35, build: (b) => { banana(b, -0.2, 0); banana(b, 0.6, -0.4); fence(b, -0.8, 0.8, 6); } },
      { at: [-6.2, -2.2, 3.8], r: 1.1, build: (b) => { palm(b, 0, 0, 2.2, -0.4); banana(b, 0.4, 0.3); } },
    ],
    far: [
      { at: [-4.5, -1.1, -8.6], r: 1.9, build: (b) => { beringin(b, 0, 0); grave(b, 1.2, 0.6, 0.06, 0.8); grave(b, -1.1, 0.8, -0.1, 0.7); } },
      {
        at: [4.5, -1.3, -8.4], r: 1.75,
        build: (b) => {
          for (const x of [-0.7, 0.7]) b.add(tube(0.09, 0.09, 1.5, 8), { c: "#8a7bb0", tex: "kayu", at: [x, 0.7, -0.2] });
          b.add(cone(1.3, 0.85, 4), { c: "#b84a40", tex: "genteng", at: [0, 1.85, -0.2], rot: [0, PI / 4, 0] });
          grave(b, 0.1, 0.6, 0.08, 0.9);
          deadTree(b, 1, 0.1, 1.1);
        },
      },
      { at: [0.6, -3.2, -12], r: 1.6, build: (b) => { deadTree(b, -0.4, 0, 1.5); grave(b, 0.6, 0.2, -0.1, 1.1); } },
    ],
    near: [
      { at: [-4.4, -1.3, 8.4], r: 1.8, build: (b, w) => { house(b, w, 0, 0, 1.9, 0.22); banana(b, 1.3, 0.3); } },
      { at: [4.5, -1.1, 8.6], r: 1.9, build: (b, w) => { house(b, w, -0.2, 0.2, 1.8, -0.25); palm(b, 1.1, -0.5, 3, 0.6); } },
      {
        at: [6.2, -1.6, 5.2], r: 1.1,
        build: (b) => {
          // pos ronda sama kentongan
          for (const dx of [-0.55, 0.55]) b.add(tube(0.07, 0.07, 1.4, 8), { tex: "kayu", at: [dx, 0.65, 0] });
          b.add(cone(1.05, 0.7, 4), { tex: "genteng", at: [0, 1.65, 0], rot: [0, PI / 4, 0] });
          b.add(box(1.2, 0.12, 0.8), { tex: "anyam", at: [0, 0.42, 0] });
          b.add(capsule(0.14, 0.4), { tex: "kayu", at: [0, 1, 0] });
        },
      },
    ],
  },
  jepang: {
    trim: "#e05040", stone: "#6c4a82", rock: "#4c3268", soil: "#7f9a64", flame: "#ff5a6a", core: "#ffd0d8", light: "#ff8aa0", crystal: "#ff8fbf", cloud: "#e888c8",
    corner: (b, x, z) => stoneLantern(b, x, z, 0.85),
    gate: (b) => {
      torii(b, 0, 0, 1.2);
      for (let i = 0; i < 3; i++) b.add(box(1.6 + i * 0.34, 0.14, 0.34), { c: "#b8a8c0", tex: "batu", at: [0, -0.02 - i * 0.14, 0.5 + i * 0.3] });
    },
    low: [
      { at: [-6.1, -1.1, -2.4], r: 1.25, build: (b) => { sakura(b, 0, 0, 0.85); stoneLantern(b, 0.7, 0.5, 0.8); } },
      { at: [6.2, -1.5, 1.6], r: 1.35, build: (b) => { bamboo(b, 0, 0); bamboo(b, 0.7, -0.4); fence(b, -0.8, 0.8, 6); } },
      { at: [-6.2, -2.2, 3.8], r: 1.1, build: (b) => { bamboo(b, 0, 0); stoneLantern(b, 0.5, 0.4, 0.9); } },
    ],
    far: [
      { at: [-4.5, -1.1, -8.6], r: 1.9, build: (b) => { sakura(b, 0, 0, 1.2); stoneLantern(b, 1.2, 0.7, 1); } },
      { at: [4.5, -1.3, -8.4], r: 1.75, build: (b) => { sakura(b, 0.2, 0, 1.05); bamboo(b, -0.9, -0.3); } },
      { at: [0.6, -3.2, -12], r: 1.6, build: (b) => pagoda(b, 0, 0) },
    ],
    near: [
      { at: [-4.4, -1.3, 8.4], r: 1.8, build: (b, w) => { paperHouse(b, w, 0, 0, 1.9, 0.22); bamboo(b, 1.3, 0.3); } },
      { at: [4.5, -1.1, 8.6], r: 1.9, build: (b, w) => { paperHouse(b, w, -0.2, 0.2, 1.8, -0.25); sakura(b, 1.2, -0.4, 1); } },
      { at: [6.2, -1.6, 5.2], r: 1.1, build: (b) => sakura(b, 0, 0, 0.75) },
    ],
  },
  eropa: {
    trim: "#a8b4d4", stone: "#4a567c", rock: "#343c62", soil: "#4a6a5a", flame: "#5ab8ff", core: "#d8f4ff", light: "#6ac4ff", crystal: "#7ad4ff", cloud: "#7a98d8",
    corner: (b, x, z) => {
      b.add(box(0.44, 0.24, 0.44), { c: "#98a0c8", tex: "batu", at: [x, 0.12, z] });
      b.add(tube(0.11, 0.15, 0.5, 6), { c: "#98a0c8", tex: "batu", at: [x, 0.48, z] });
      b.add(cone(0.2, 0.22, 6), { c: "#c8cfe8", at: [x, 0.8, z] });
    },
    gate: gothicArch,
    low: [
      { at: [-6.1, -1.1, -2.4], r: 1.25, build: (b) => { cross(b, -0.2, 0, 0.14, 1); cross(b, 0.6, -0.4, -0.1, 0.8); pumpkin(b, 0.4, 0.6, 0.26); } },
      { at: [6.2, -1.5, 1.6], r: 1.35, build: (b) => { pine(b, 0, 0, 0.9); ironFence(b, -0.8, 0.8, 6); pumpkin(b, 0.7, 0.2, 0.22); } },
      { at: [-6.2, -2.2, 3.8], r: 1.1, build: (b) => { pine(b, 0, 0, 1); pumpkin(b, 0.6, 0.3, 0.2); } },
    ],
    far: [
      { at: [-4.5, -1.1, -8.6], r: 1.9, build: (b) => { deadTree(b, 0, 0, 1.5); cross(b, 1.1, 0.6, 0.08, 0.9); cross(b, -1, 0.7, -0.12, 0.8); pine(b, -1.2, -0.5, 1.1); } },
      { at: [4.5, -1.3, -8.4], r: 1.75, build: (b) => { pine(b, 0, 0, 1.3); deadTree(b, -1, 0.2, 1); } },
      { at: [0.6, -3.6, -12.5], r: 2.2, build: (b, w) => castle(b, w, 0, 0) },
    ],
    near: [
      { at: [-4.4, -1.3, 8.4], r: 1.8, build: (b, w) => { house(b, w, 0, 0, 1.9, 0.22); pine(b, 1.3, 0.3, 0.9); } },
      { at: [4.5, -1.1, 8.6], r: 1.9, build: (b, w) => { house(b, w, -0.2, 0.2, 1.8, -0.25); pine(b, 1.2, -0.5, 1.1); } },
      { at: [6.2, -1.6, 5.2], r: 1.1, build: (b, w) => tower(b, w, 0, 0, 0.5, 2.2) },
    ],
  },
};

const octagon = (inset: number): Shape => {
  // bentuk digambar di bidang xy, abis diputar jadi xz (y gambar = -z dunia)
  const shape = new Shape();
  outline(inset).forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)));
  shape.closePath();
  return shape;
};

/** Lempengan segi delapan setebal `depth`, permukaan atasnya di ketinggian `top`. */
function slab(inset: number, top: number, depth: number, bevel: number): BufferGeometry {
  const geo = new ExtrudeGeometry(octagon(inset + bevel), { depth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1 });
  geo.rotateX(-PI / 2);
  geo.translate(0, top - depth - bevel, 0);
  return geo;
}

/** Badan arena: bingkai logam, lapisan batu, dan karang yang ngegantung di bawahnya. */
function deck(b: Bag, gems: Bag, theme: Theme, rnd: () => number): void {
  b.add(slab(-0.12, -0.012, 0.2, 0.08), { c: theme.trim });
  b.add(slab(0.06, -0.36, 0.5, 0.08), { c: theme.stone, tex: "batu" });
  b.add(slab(0.55, -0.92, 0.3, 0.1), { c: theme.trim });
  b.add(slab(0.8, -1.2, 0.55, 0.1), { c: theme.rock, tex: "batu" });
  // tiang tebel tiap beberapa jengkal, sama permata nyala di antaranya
  for (const s of [-1, 1]) {
    for (let x = -3; x <= 3; x += 1.5) {
      b.add(box(0.28, 0.72, 0.2), { c: theme.trim, at: [x, -0.5, s * (DECK.z + 0.02)] });
      if (x < 3) gems.add(new OctahedronGeometry(0.11), { at: [x + 0.75, -0.52, s * (DECK.z + 0.02)], size: [1.5, 1, 0.5] });
    }
    for (let z = -4.5; z <= 4.5; z += 1.5) {
      b.add(box(0.2, 0.72, 0.28), { c: theme.trim, at: [s * (DECK.x + 0.02), -0.5, z] });
      if (z < 4.5) gems.add(new OctahedronGeometry(0.11), { at: [s * (DECK.x + 0.02), -0.52, z + 0.75], size: [0.5, 1, 1.5] });
    }
  }
  // karang runcing ke bawah
  for (let i = 0; i < 26; i++) {
    const x = (rnd() - 0.5) * DECK.x * 1.6;
    const z = (rnd() - 0.5) * DECK.z * 1.6;
    const r = 0.35 + rnd() * 0.75;
    const h = 0.8 + rnd() * 1.8;
    b.add(cone(r, h, 6), { c: theme.rock, tex: "batu", at: [x, -1.6 - h / 2, z], rot: [PI, rnd() * PI, 0] });
  }
}

/** Satu pulau kecil: tanah di atas, karang runcing di bawah. */
function island(spot: Island, theme: Theme, mats: Materials, rnd: () => number, windowMat: MeshBasicMaterial): Group {
  const b = new Bag();
  const windows = new Bag();
  const { r } = spot;
  b.add(new CylinderGeometry(r, r * 0.86, 0.34, 9), { c: theme.soil, tex: "daun", at: [0, -0.17, 0] });
  b.add(new CylinderGeometry(r * 0.86, r * 0.5, 0.6, 9), { c: theme.stone, tex: "batu", at: [0, -0.62, 0] });
  b.add(cone(r * 0.55, r * 1.1, 7), { c: theme.rock, tex: "batu", at: [0.05, -0.9 - r * 0.55, 0], rot: [PI, rnd() * PI, 0] });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * PI * 2 + rnd();
    b.add(new DodecahedronGeometry(0.13 + rnd() * 0.14), { c: theme.stone, tex: "batu", at: [Math.cos(a) * r * 0.9, -0.05, Math.sin(a) * r * 0.9], rot: [rnd(), rnd(), rnd()] });
  }
  spot.build(b, windows);
  const group = new Group();
  group.add(meshOf(b, mats.prop));
  if (!windows.empty) group.add(new Mesh(windows.geometry(), windowMat));
  group.position.set(...spot.at);
  return group;
}

export function buildArena(mats: Materials, world: Origin): Arena {
  const theme = THEMES[world];
  const root = new Group();
  const tallHantu = new Group();
  const tallVillage = new Group();
  root.add(tallHantu, tallVillage);
  const rnd = makeRng(41);
  const lights: PointLight[] = [];
  const moving = new Set<unknown>();

  // lantai berukir
  const floorGeo = new ShapeGeometry(octagon(0));
  const uv = floorGeo.getAttribute("uv");
  const pos = floorGeo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / (DECK.x * 2) + 0.5, pos.getY(i) / (DECK.z * 2) + 0.5);
  floorGeo.rotateX(-PI / 2);
  const floorMat = new MeshStandardMaterial({ map: floorTexture(world), emissive: "#ffffff", emissiveMap: floorGlow(world), emissiveIntensity: 0.7, roughness: 0.62, metalness: 0.12 });
  const floor = new Mesh(floorGeo, floorMat);
  floor.receiveShadow = true;
  root.add(floor);

  // badan arena dan tiang sudut
  const body = new Bag();
  const gems = new Bag();
  deck(body, gems, theme, rnd);
  const edge = DECK.x - 0.12;
  for (const x of [-edge, edge]) {
    for (const z of [-DECK.z + 0.35, DECK.z - 0.35]) theme.corner(body, x, z);
    // obor di garis tengah
    body.add(tube(0.07, 0.09, 1.05, 8), { tex: "kayu", at: [x, 0.5, 0] });
    body.add(tube(0.19, 0.1, 0.18, 10), { c: theme.trim, at: [x, 1.08, 0] });
  }
  root.add(meshOf(body, mats.prop));
  const gemMat = new MeshBasicMaterial({ color: theme.crystal });
  root.add(new Mesh(gems.geometry(), gemMat));

  // halo cahaya: satu gambar dipake bareng
  const halo = haloTexture();
  const glowSprite = (color: string, size: number, opacity: number, x: number, y: number, z: number, parent: Group): Sprite => {
    const sprite = new Sprite(new SpriteMaterial({ map: halo, color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, fog: false }));
    sprite.position.set(x, y, z);
    sprite.scale.set(size, size, 1);
    parent.add(sprite);
    return sprite;
  };

  const flames: Mesh[] = [];
  const halos: Sprite[] = [];
  const flameMat = new MeshBasicMaterial({ color: theme.flame, transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false });
  const coreMat = new MeshBasicMaterial({ color: theme.core });
  for (const x of [-edge, edge]) {
    for (const [r, h, mat] of [[0.19, 0.52, flameMat], [0.09, 0.3, coreMat]] as const) {
      const f = new Mesh(cone(r, h, 9), mat);
      f.position.set(x, 1.16 + h / 2, 0);
      root.add(f);
      flames.push(f);
      moving.add(f);
    }
    const shine = glowSprite(theme.flame, 2.3, 0.65, x, 1.45, 0, root);
    halos.push(shine);
    moving.add(shine);
    const light = new PointLight(theme.light, 7, 7, 1.8);
    light.position.set(x * 0.92, 1.8, 0);
    root.add(light);
    lights.push(light);
  }
  // kristal ngambang di atas tiap tiang sudut
  const crystals: Mesh[] = [];
  const crystalGeo = new OctahedronGeometry(0.15);
  for (const x of [-edge, edge]) {
    for (const z of [-DECK.z + 0.35, DECK.z - 0.35]) {
      const gem = new Mesh(crystalGeo, gemMat);
      gem.position.set(x, 1.3, z);
      gem.scale.set(1, 1.7, 1);
      root.add(gem);
      crystals.push(gem);
      moving.add(gem);
      glowSprite(theme.crystal, 1.1, 0.55, x, 1.3, z, root);
    }
  }

  // pulau-pulau
  const windowMat = new MeshBasicMaterial({ color: new Color("#ffcf66") });
  const drifting: { group: Group; y: number; phase: number }[] = [];
  for (const [spots, parent] of [[theme.low, root], [theme.far, tallHantu], [theme.near, tallVillage]] as const) {
    for (const spot of spots) {
      const group = island(spot, theme, mats, rnd, windowMat);
      parent.add(group);
      drifting.push({ group, y: spot.at[1], phase: rnd() * PI * 2 });
      moving.add(group);
    }
  }
  // gerbang di balik tiap ujung
  for (const [z, turn, parent] of [[-DECK.z - 1.7, 0, tallHantu], [DECK.z + 1.7, PI, tallVillage]] as const) {
    const gate = island({ at: [0, -0.55, z], r: 2.2, build: theme.gate }, theme, mats, rnd, windowMat);
    gate.rotation.y = turn;
    parent.add(gate);
    glowSprite(theme.crystal, 3.4, 0.5, 0, 0.9, z, parent);
    const heart = new Mesh(crystalGeo, gemMat);
    heart.position.set(0, 0.85, z);
    heart.scale.set(2.2, 3.6, 2.2);
    parent.add(heart);
    crystals.push(heart);
    moving.add(heart);
  }

  // awan di bawah arena
  const cloudMap = cloudTexture();
  const clouds: { sprite: Sprite; x: number; phase: number }[] = [];
  for (const [x, y, z, w] of [[-6, -3.4, -6, 9], [6.5, -4, -2, 10], [-6.5, -4.5, 4, 11], [5, -3.6, 8, 9], [0, -6, 9.5, 13], [1, -5.5, -11, 14]] as const) {
    const sprite = new Sprite(new SpriteMaterial({ map: cloudMap, color: theme.cloud, transparent: true, opacity: 0.55, depthWrite: false, fog: false }));
    sprite.position.set(x, y, z);
    sprite.scale.set(w, w * 0.45, 1);
    root.add(sprite);
    clouds.push({ sprite, x, phase: rnd() * PI * 2 });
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
    halos.forEach((h, i) => h.scale.setScalar(2.3 + Math.sin(now * 8 + i * 2) * 0.18));
    lights.forEach((l, i) => (l.intensity = 7 + Math.sin(now * 13 + i * 3) * 1.1));
    floorMat.emissiveIntensity = 0.6 + Math.sin(now * 1.6) * 0.22;
    crystals.forEach((gem, i) => {
      gem.rotation.y = now * 0.9 + i;
      if (i < 4) gem.position.y = 1.3 + Math.sin(now * 1.8 + i * 1.6) * 0.09;
    });
    for (const d of drifting) d.group.position.y = d.y + Math.sin(now * 0.55 + d.phase) * 0.14;
    for (const c of clouds) c.sprite.position.x = c.x + Math.sin(now * 0.07 + c.phase) * 1.4;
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
    x: (rnd() < 0.5 ? -1 : 1) * (3.8 + rnd() * 3), y: -1 + rnd() * 3, z: -8 + rnd() * 16, phase: rnd() * PI * 2,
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
