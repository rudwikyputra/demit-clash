/** Suasana mode adventure: markas di kiri, jalan masuk penyerang di kanan, kampungnya nyatu di sekeliling. */
import { AdditiveBlending, type CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, Sprite, SpriteMaterial } from "three";
import type { Base, Level } from "../../engine/adventure/levels.ts";
import { LANES, TILES } from "../../engine/adventure/siege.ts";
import { makeRng } from "../../engine/rng.ts";
import type { Origin, Side } from "../../engine/types.ts";
import { bush, candiBentar, chicken, flat, gothicArch, graves, plant, posRonda, type Prop, warung } from "../three/arena.ts";
import { blob, canvas2d, cloudTexture, GROUNDS, haloTexture, texture } from "../three/arena-art.ts";
import {
  bamboo, banana, beringin, castle, cross, deadTree, fence, grave, house, ironFence, pagoda, palm, paperHouse, pine, pumpkin, sakura, stoneLantern, torii, tower,
} from "../three/arena-props.ts";
import { Bag, box, cone, dome, type Materials, sphere, tube } from "../three/builder.ts";
import { TILE, xOf, YARD, zOf } from "./place.ts";

const PI = Math.PI;
const LAND = { x: 25, z: 17 };
/** tepi lapangan ditambah pinggiran yang mudar ke rumput */
const RIM = { left: 1.5, right: 1.3, z: 0.55 };

export interface Yard {
  root: Group;
  lights: PointLight[];
  tick: (now: number) => void;
}

type Build = Prop["build"];
const at = (build: Build, x: number, z: number, turn = 0, size = 1): Prop => ({ build, x, z, turn, size });

const rumah: Build = (b, w) => house(b, w, 0, 0, 2.2, 0);
const rumahKertas: Build = (b, w) => paperHouse(b, w, 0, 0, 2.2, 0);
const kelapa = (h: number, lean: number): Build => (b) => palm(b, 0, 0, h, lean);
const pisang: Build = (b) => banana(b, 0, 0);
const waringin: Build = (b) => beringin(b, 0, 0);
const kering = (s: number): Build => (b) => deadTree(b, 0, 0, s);
const bambu: Build = (b) => bamboo(b, 0, 0);
const bunga = (s: number): Build => (b) => sakura(b, 0, 0, s);
const cemara = (s: number): Build => (b) => pine(b, 0, 0, s);
const lentera: Build = (b) => stoneLantern(b, 0, 0, 1);
const menara = (r: number, h: number): Build => (b, w) => tower(b, w, 0, 0, r, h);
const salib: Build = (b) => {
  cross(b, -0.7, 0, 0.14, 0.9);
  cross(b, 0.2, -0.5, -0.1, 0.75);
  cross(b, 0.9, 0.1, 0.06, 0.85);
};
const pagar = (n: number): Build => (b) => fence(b, -n * 0.11, 0, n);
const pagarBesi = (n: number): Build => (b) => ironFence(b, -n * 0.11, 0, n);
const labu: Build = (b) => {
  pumpkin(b, 0, 0, 0.3);
  pumpkin(b, 0.45, 0.2, 0.2);
};

/* ------------------------------------------------------------------ bangunan markas */

/** Candi batu berundak, puncaknya stupa. */
function candi(b: Bag, w: Bag): void {
  for (const [size, y, h] of [[3.4, 0.2, 0.4], [2.9, 0.62, 0.44], [2.3, 1.2, 0.8], [1.75, 1.85, 0.5], [1.2, 2.3, 0.42]] as const) {
    b.add(box(size, h, size * 0.92, 0.04), { c: "#8d8496", tex: "batu", at: [0, y, 0] });
    b.add(box(size + 0.14, 0.1, size * 0.92 + 0.14, 0.03), { c: "#a79db0", tex: "batu", at: [0, y + h / 2, 0] });
  }
  b.add(dome(0.46), { c: "#a79db0", tex: "batu", at: [0, 2.52, 0], size: [1, 1.15, 1] });
  b.add(cone(0.16, 0.7, 8), { c: "#d9b65a", at: [0, 3.3, 0] });
  for (const [x, z] of [[-1.35, 1.2], [1.35, 1.2], [-1.35, -1.2], [1.35, -1.2]] as const) {
    b.add(dome(0.24), { c: "#a79db0", tex: "batu", at: [x, 0.86, z], size: [1, 1.2, 1] });
    b.add(cone(0.08, 0.34, 6), { c: "#d9b65a", at: [x, 1.3, z] });
  }
  // pintu bertangga
  b.add(box(0.95, 1.25, 0.3), { c: "#6f667a", tex: "batu", at: [0, 1.15, 1.16] });
  w.add(box(0.5, 0.85, 0.06), { at: [0, 1.05, 1.32] });
  for (let i = 0; i < 4; i++) b.add(box(1.1, 0.2, 0.3), { c: "#a79db0", tex: "batu", at: [0, 0.1 + i * 0.2, 2.1 - i * 0.24] });
}

/** Gubuk angker: atap ijuk miring, jendela ungu, nisan di depannya. */
function gubuk(b: Bag, w: Bag): void {
  b.add(box(2.1, 1.35, 1.6), { c: "#5a4a66", tex: "kayu", at: [0, 0.68, 0], rot: [0, 0, 0.03] });
  for (const s of [-1, 1]) b.add(box(2.7, 0.16, 1.4), { c: "#3d3150", tex: "daun", at: [0, 1.72, s * 0.5], rot: [s * 0.72, 0, 0.04] });
  b.add(box(2.75, 0.18, 0.2), { c: "#2a2038", at: [0, 2.16, 0], rot: [0, 0, 0.04] });
  w.add(box(0.42, 0.42, 0.06), { at: [-0.55, 0.85, 0.82] });
  w.add(box(0.42, 0.42, 0.06), { at: [0.6, 0.82, 0.82] });
  b.add(box(0.5, 0.95, 0.07), { c: "#231a30", at: [0.02, 0.48, 0.82] });
  for (const x of [-0.75, -0.35, 0.38, 0.82]) b.add(box(0.05, 0.5, 0.08), { c: "#2a2038", at: [x, 0.85, 0.86], rot: [0, 0, x * 0.2] });
}

/** Pondok kuil Yokai: torii gelap di depan pagoda. */
function kuilAngker(b: Bag, w: Bag): void {
  pagoda(b, 0, -0.6);
  torii(b, 0, 1.2, 0.72);
  for (const s of [-1, 1]) w.add(sphere(0.16), { at: [s * 0.62, 1.35, 1.2] });
}

const kastil: Build = (b, w) => castle(b, w, 0, 0);
const gapura: Build = (b) => candiBentar(b);

/** Markas tiap level: bangunan utama di tengah kiri, sisanya nemenin. Semua ngadep lapangan (+x). */
const FACE = PI / 2;
const BASES: Record<Base, readonly Prop[]> = {
  kampung: [
    at(rumah, -9.1, -3.1, FACE, 1.25), at(posRonda, -8.1, -0.9, FACE, 1.15), at(warung, -8.5, 1.15, FACE, 1.05), at(rumah, -9.3, 3.5, FACE, 1.2),
    at(kelapa(3.2, 0.4), -7.5, -4.3), at(pisang, -7.6, 2.5), at(chicken, -7.3, 0.35, 0.8), at(chicken, -7.5, -2, 2), at(bush, -7.3, 4.3, 0, 0.9),
  ],
  candi: [
    at(candi, -9.6, 0, FACE, 1.12), at(lentera, -7.5, -1.5), at(lentera, -7.5, 1.5), at(rumah, -9.6, -4.4, FACE - 0.3, 1), at(kelapa(3.3, 0.5), -7.7, -3.4),
    at(pisang, -7.8, 3.2), at(bush, -7.5, 2.4, 0, 0.8), at(bush, -7.4, -2.5, 0, 0.7), at(kelapa(2.8, -0.3), -9.4, 4.4),
  ],
  kuburan: [
    at(gubuk, -9.1, -0.2, FACE, 1.2), at(graves, -7.7, -2.4, FACE, 1), at(graves, -7.8, 2.3, FACE, 1), at(waringin, -9.8, -4, 0, 1.05), at(kering(1.4), -8.2, 3.9), at(kering(1.1), -7.6, -3.9),
    at(bush, -7.3, 3.5, 0, 0.7),
  ],
  beringin: [
    at(waringin, -9.3, 0, 0, 1.6), at(gubuk, -9.8, -3.7, FACE - 0.25, 0.95), at(graves, -7.7, 2.3, FACE, 1), at(graves, -7.8, -2, FACE, 0.9), at(kering(1.5), -8.3, 4.1), at(lentera, -7.4, -0.8), at(lentera, -7.4, 0.8),
  ],
  kuil: [
    at(rumahKertas, -9.2, -3, FACE, 1.25), at((b) => pagoda(b, 0, 0), -8.9, 0, 0, 1.05), at(rumahKertas, -9.3, 3.2, FACE, 1.2), at(lentera, -7.5, -1.3), at(lentera, -7.5, 1.3),
    at(bunga(1.1), -7.9, -4.4), at(bunga(0.95), -7.8, 4.4), at(bush, -7.4, 2.4, 0, 0.7),
  ],
  "gerbang-yokai": [
    at(kuilAngker, -8.9, 0, FACE, 1.2), at(bambu, -7.9, -2.2), at(bambu, -8, 2.3), at(kering(1.4), -8.6, -3.9), at(lentera, -7.4, -3.2), at(lentera, -7.4, 3.2), at(kering(1.2), -8.5, 4.2),
  ],
  kastil: [
    at(kastil, -9.1, 0, FACE, 1.18), at(menara(0.6, 2.6), -8.2, -3.5), at(menara(0.6, 2.6), -8.2, 3.5), at(cemara(1.1), -9.9, -4.6), at(labu, -7.3, 2.3), at(bush, -7.4, -2.3, 0, 0.8), at(cemara(0.9), -9.7, 4.7),
  ],
  "kastil-gelap": [
    at(kastil, -9.1, 0, FACE, 1.18), at(menara(0.55, 3), -8.2, -3.4), at(kering(1.5), -8.1, 3.6), at(salib, -7.6, 2.2, FACE, 1), at(salib, -7.7, -2.1, FACE, 0.9), at(kering(1.3), -9.7, -4.7), at(labu, -7.3, 0.9, 0, 0.8),
  ],
};

/** Jalan masuk penyerang di kanan. Kuncinya kubu yang nyerang. */
const GATES: Record<Side, Record<Origin, readonly Prop[]>> = {
  hantu: {
    nusantara: [at(graves, 7.7, -2.7, -FACE), at(graves, 8.1, 2.6, -FACE), at(kering(1.5), 7.9, -4.2), at(waringin, 9.9, 0, 0, 1.35), at(kering(1.2), 8.1, 4.1), at(graves, 9, -0.9, -FACE, 0.8)],
    jepang: [at((b) => torii(b, 0, 0, 1.15), 8.1, 0, -FACE), at(bambu, 7.9, -3), at(bambu, 8.4, -4), at(bambu, 8, 3.2), at(kering(1.3), 9.6, 3.7), at(lentera, 7.2, -2.2), at(lentera, 7.2, 2.2)],
    eropa: [at(gothicArch, 8.2, 0, -FACE, 1.1), at(salib, 7.7, -2.8, -FACE), at(salib, 7.9, 2.8, -FACE), at(kering(1.6), 8.6, -4.2), at(kering(1.4), 8.6, 4.1), at(labu, 7.2, 1.9)],
  },
  penjaga: {
    nusantara: [at(gapura, 8, 0, -FACE, 1.05), at(rumah, 9.3, -3.3, -FACE, 1.2), at(rumah, 9.4, 3.3, -FACE, 1.15), at(kelapa(3.2, -0.5), 7.9, -4.4), at(pisang, 7.7, 2.6), at(chicken, 7.3, -2.2, -1)],
    jepang: [at((b) => torii(b, 0, 0, 1.15), 8.1, 0, -FACE), at(rumahKertas, 9.4, -3.3, -FACE, 1.2), at(rumahKertas, 9.4, 3.3, -FACE, 1.2), at(bunga(1.1), 7.9, -4.3), at(bunga(0.9), 7.8, 3.9), at(lentera, 7.2, 1.9)],
    eropa: [at(gothicArch, 8.2, 0, -FACE, 1.1), at(rumah, 9.4, -3.3, -FACE, 1.2), at(rumah, 9.4, 3.3, -FACE, 1.2), at(cemara(1.2), 7.9, -4.3), at(cemara(1), 7.9, 3.9), at(labu, 7.2, -1.9)],
  },
};

/** Belakang lapangan (atas layar) dan pojok depan. Yang tinggi cuma di belakang, biar nggak nutupin. */
const AROUND: Record<Origin, readonly Prop[]> = {
  nusantara: [
    at(rumah, -4.6, -5.6, 0.1, 1.15), at(warung, -1.5, -5.1), at(rumah, 1.6, -5.9, -0.1, 1.15), at(kelapa(3.3, -0.5), -6.4, -5.3), at(kelapa(3, 0.5), 3.7, -5.2), at(rumah, 5.6, -6, -0.2, 1.1),
    at(pisang, -3, -4.6), at(pisang, 0.2, -4.7, 0, 0.9), at(bush, 3, -4.3, 0, 0.8), at(bush, -5.6, -4.3, 0, 0.8), at(kelapa(3.1, 0.4), -1.9, -7.2), at(waringin, 4, -8), at(chicken, 2.2, -4.2, 0.4),
    at(pagar(9), -4.4, -3.75), at(pagar(9), 0.4, -3.75), at(pagar(8), 4.6, -3.75),
    at(bush, -5.8, 4.2, 0, 0.8), at(bush, 5.9, 4.1, 0, 0.9), at(chicken, -3.6, 4.15, 2.6), at(bush, 0.8, 4.5, 0, 0.6),
  ],
  jepang: [
    at(rumahKertas, -4.5, -5.7, 0.1, 1.15), at((b) => pagoda(b, 0, 0), -1.4, -6, 0, 1), at(rumahKertas, 1.7, -5.8, -0.1, 1.15), at(bunga(1.2), -6.5, -5.2), at(bunga(1), 3.8, -4.9), at(rumahKertas, 5.7, -6, -0.2, 1.1),
    at(bambu, -2.9, -4.7), at(bambu, 0.1, -4.8), at(bunga(1.3), -2.6, -7.6), at(bunga(1.2), 4, -7.8), at(lentera, -5.4, -3.95, 0, 0.8), at(lentera, 5.4, -3.95, 0, 0.8), at(lentera, 0, -3.95, 0, 0.8),
    at(bush, -5.8, 4.2, 0, 0.8), at(bush, 5.9, 4.1, 0, 0.9), at(bush, 0.8, 4.5, 0, 0.6),
  ],
  eropa: [
    at(rumah, -4.6, -5.7, 0.1, 1.15), at(menara(0.6, 2.6), -1.7, -5.4), at(rumah, 1.5, -5.8, -0.1, 1.15), at(cemara(1.3), -6.5, -5.2), at(cemara(1.1), 3.7, -5), at(rumah, 5.6, -6, -0.2, 1.1),
    at(cemara(1), -3, -4.9), at(cemara(1.2), 0, -6.6), at(kastil, 3.2, -9.4, 0, 1), at(pagarBesi(9), -4.4, -3.75), at(pagarBesi(9), 0.4, -3.75), at(pagarBesi(8), 4.6, -3.75),
    at(bush, -5.8, 4.2, 0, 0.8), at(labu, 5.9, 4.1), at(bush, 0.8, 4.5, 0, 0.6),
  ],
};

export interface Mood {
  fog: string;
  above: string;
  below: string;
  sun: string;
  window: string;
  flame: string;
}

/** Magrib di kampung, malam ungu waktu jaga markas hantu. */
export function moodOf(level: Level): Mood {
  const ghost = level.side === "hantu";
  const warm: Record<Origin, Mood> = {
    nusantara: { fog: "#2b2748", above: "#ffd9b0", below: "#7a5a44", sun: "#ffdca0", window: "#ffd474", flame: "#ff9a2a" },
    jepang: { fog: "#3a2148", above: "#ffc4e0", below: "#7a5a54", sun: "#ffe0d4", window: "#ffd9a0", flame: "#ff6a7a" },
    eropa: { fog: "#1c2746", above: "#c4d8ff", below: "#4a5a50", sun: "#fff0d0", window: "#ffd474", flame: "#6ac0ff" },
  };
  const mood = warm[level.land];
  return ghost ? { ...mood, fog: "#1d1638", above: "#b8a8ff", below: "#4a3a5a", sun: "#cfd8ff", window: "#c58aff", flame: "#9a6aff" } : mood;
}

/** Tanah sekeliling: rumput, jalan tanah dari kanan yang nyebar ke lima baris, halaman markas. */
function landTexture(world: Origin, ghost: boolean): CanvasTexture {
  const look = GROUNDS[world];
  const ppu = 26;
  const { canvas, c } = canvas2d(LAND.x * 2 * ppu, LAND.z * 2 * ppu);
  const rnd = makeRng(17);
  const px = (x: number): number => (x + LAND.x) * ppu;
  const pz = (z: number): number => (z + LAND.z) * ppu;
  c.fillStyle = look.land;
  c.fillRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < 2400; i++) blob(c, rnd() * canvas.width, rnd() * canvas.height, 4 + rnd() * 24, 3 + rnd() * 13, rnd() * PI, look.speck[i % 3] ?? look.land, 0.12 + rnd() * 0.28);
  // jalan masuk dari kanan
  for (let i = 0; i < 900; i++) {
    const x = YARD.x + rnd() * (LAND.x - YARD.x);
    const spread = Math.max(0.7, YARD.z - (x - YARD.x) * 0.9);
    blob(c, px(x), pz((rnd() - 0.5) * 2 * spread), 8 + rnd() * 22, 5 + rnd() * 12, rnd(), look.path, 0.3);
  }
  // halaman markas
  for (let i = 0; i < 700; i++) blob(c, px(-YARD.x - rnd() * 4.6), pz((rnd() - 0.5) * 2 * (YARD.z + 0.8)), 8 + rnd() * 22, 6 + rnd() * 14, rnd(), look.path, 0.3);
  c.lineCap = "round";
  c.lineWidth = 2;
  c.globalAlpha = 0.6;
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * canvas.width;
    const y = rnd() * canvas.height;
    c.strokeStyle = look.speck[i % 2] ?? look.land;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + rnd() * 6 - 3, y - 4 - rnd() * 8);
    c.stroke();
  }
  c.globalAlpha = ghost ? 0.22 : 0;
  c.fillStyle = "#2a1450";
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.globalAlpha = 1;
  return texture(canvas);
}

/** warna tiap lajur (gantian), butiran tanah, garis kapur, dan rumput di galengannya */
const FIELDS: Record<Origin, { lanes: readonly [string, string]; grain: readonly [string, string]; line: string; grass: readonly [string, string] }> = {
  nusantara: { lanes: ["#b3835a", "#a27350"], grain: ["#e8c08a", "#5a3a28"], line: "#fff6dc", grass: ["#6f9a44", "#4a7238"] },
  jepang: { lanes: ["#bca888", "#ad987b"], grain: ["#fff4dc", "#7a6a60"], line: "#a83a4e", grass: ["#8fa65a", "#64804a"] },
  eropa: { lanes: ["#8f909c", "#80828f"], grain: ["#dfe2ea", "#3a3e50"], line: "#f2f4ff", grass: ["#5f8a5c", "#42664a"] },
};

/** Lapangan tanah kampung: lima lajur bergaris kapur, dipisah galengan rumput. */
function fieldTexture(world: Origin, ghost: boolean): CanvasTexture {
  const look = FIELDS[world];
  const ppu = 84;
  const width = YARD.x * 2 + RIM.left + RIM.right;
  const { canvas, c } = canvas2d(Math.round(width * ppu), Math.round((YARD.z + RIM.z) * 2 * ppu));
  const rnd = makeRng(23);
  const px = (x: number): number => (x + YARD.x + RIM.left) * ppu;
  const pz = (z: number): number => (z + YARD.z + RIM.z) * ppu;
  c.fillStyle = look.lanes[0];
  c.fillRect(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < LANES; row++) {
    c.fillStyle = look.lanes[row % 2] ?? look.lanes[0];
    c.fillRect(0, pz(zOf(row) - TILE.z / 2), canvas.width, TILE.z * ppu);
  }
  for (let i = 0; i < 3000; i++) blob(c, rnd() * canvas.width, rnd() * canvas.height, 2 + rnd() * 15, 1.5 + rnd() * 8, rnd() * PI, look.grain[i % 2] ?? "#000", 0.04 + rnd() * 0.1);
  if (world === "jepang") {
    // pasir halaman kuil yang disisir searah lajur
    c.strokeStyle = look.grain[0];
    c.globalAlpha = 0.3;
    c.lineWidth = 2.5;
    for (let y = 8; y < canvas.height; y += 14) {
      c.beginPath();
      for (let x = 0; x <= canvas.width; x += 14) c.lineTo(x, y + Math.sin(x / 60 + y) * 3);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  if (world === "eropa") {
    for (let y = 0; y < canvas.height; y += 25) {
      for (let x = (y / 25) % 2 ? 0 : -16; x < canvas.width; x += 33) blob(c, x + rnd() * 4, y + rnd() * 3, 14, 10, 0, rnd() < 0.5 ? look.grain[0] : look.grain[1], 0.07 + rnd() * 0.12);
    }
  }
  // petak selang-seling samar, biar gampang ngira tempat naruh
  for (let row = 0; row < LANES; row++) {
    for (let col = row % 2; col < TILES; col += 2) {
      c.fillStyle = "rgba(255,246,220,.11)";
      c.fillRect(px(xOf(col) - TILE.x / 2), pz(zOf(row) - TILE.z / 2), TILE.x * ppu, TILE.z * ppu);
    }
  }
  /** garis kapur dua lapis yang agak goyang, kayak digaris tangan */
  const chalk = (x0: number, z0: number, x1: number, z1: number, wide: number, alpha: number): void => {
    for (let pass = 0; pass < 2; pass++) {
      c.strokeStyle = look.line;
      c.globalAlpha = alpha * (pass ? 0.5 : 1);
      c.lineWidth = wide * (pass ? 2 : 1);
      c.beginPath();
      for (let i = 0; i <= 16; i++) c.lineTo(px(x0 + ((x1 - x0) * i) / 16) + (rnd() - 0.5) * 3, pz(z0 + ((z1 - z0) * i) / 16) + (rnd() - 0.5) * 3);
      c.stroke();
    }
    c.globalAlpha = 1;
  };
  for (let col = 1; col < TILES; col++) {
    const x = xOf(col) - TILE.x / 2;
    // tanda petak: garis pendek di tiap lajur, nggak nyambung
    for (let row = 0; row < LANES; row++) chalk(x, zOf(row) - 0.36, x, zOf(row) + 0.36, 2.6, 0.42);
  }
  chalk(-YARD.x, -YARD.z, -YARD.x, YARD.z, 6, 0.95);
  chalk(YARD.x, -YARD.z, YARD.x, YARD.z, 4, 0.7);
  for (let edge = 0; edge <= LANES; edge++) {
    const z = -YARD.z + edge * TILE.z;
    chalk(-YARD.x, z, YARD.x, z, 3, 0.55);
    // galengan: rumpun rumput sepanjang garis
    c.lineCap = "round";
    for (let i = 0; i < 190; i++) {
      const x = px(-YARD.x + rnd() * YARD.x * 2);
      const y = pz(z) + (rnd() - 0.5) * 11;
      if (Math.sin(x * 0.013 + edge * 2) + rnd() * 0.9 < 0.25) continue;
      c.strokeStyle = look.grass[i % 2] ?? look.grass[0];
      c.lineWidth = 3;
      c.globalAlpha = 0.85;
      c.beginPath();
      c.moveTo(x, y + 4);
      c.lineTo(x + rnd() * 9 - 4.5, y - 6 - rnd() * 8);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  if (ghost) {
    c.globalAlpha = 0.32;
    c.fillStyle = "#3a1f6a";
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.globalAlpha = 1;
  }
  c.globalCompositeOperation = "destination-out";
  const fade = RIM.z * ppu;
  for (const [x0, y0, x1, y1] of [[0, 0, RIM.left * ppu, 0], [canvas.width, 0, canvas.width - RIM.right * ppu, 0], [0, 0, 0, fade], [0, canvas.height, 0, canvas.height - fade]] as const) {
    const edge = c.createLinearGradient(x0, y0, x1, y1);
    edge.addColorStop(0, "rgba(0,0,0,1)");
    edge.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = edge;
    c.fillRect(0, 0, canvas.width, canvas.height);
  }
  c.globalCompositeOperation = "source-over";
  return texture(canvas);
}

/** Obor bambu di pojok-pojok lapangan. */
function torches(body: Bag, root: Group, mood: Mood, halo: CanvasTexture): { flames: Mesh[]; halos: Sprite[] } {
  const flames: Mesh[] = [];
  const halos: Sprite[] = [];
  const outer = new MeshBasicMaterial({ color: mood.flame, transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false });
  const core = new MeshBasicMaterial({ color: "#fff2c0" });
  for (const [x, z] of [[-YARD.x - 0.95, -YARD.z - 0.35], [-YARD.x - 0.95, YARD.z + 0.4], [YARD.x + 0.75, -YARD.z - 0.35], [YARD.x + 0.75, YARD.z + 0.4]] as const) {
    body.add(tube(0.05, 0.07, 1.3, 7), { tex: "kayu", at: [x, 0.65, z] });
    body.add(tube(0.13, 0.08, 0.15, 10), { c: "#c9973f", at: [x, 1.34, z] });
    for (const [r, h, mat] of [[0.14, 0.4, outer], [0.065, 0.22, core]] as const) {
      const flame = new Mesh(cone(r, h, 9), mat);
      flame.position.set(x, 1.4 + h / 2, z);
      flames.push(flame);
    }
    const shine = new Sprite(new SpriteMaterial({ map: halo, color: mood.flame, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false, fog: false }));
    shine.position.set(x, 1.6, z);
    halos.push(shine);
  }
  root.add(...flames, ...halos);
  return { flames, halos };
}

export function buildYard(mats: Materials, level: Level): Yard {
  const mood = moodOf(level);
  const ghost = level.side === "hantu";
  const root = new Group();
  const ground = flat(LAND.x * 2, LAND.z * 2, -0.02, new MeshStandardMaterial({ map: landTexture(level.land, ghost), roughness: 0.96, metalness: 0 }));
  const width = YARD.x * 2 + RIM.left + RIM.right;
  const turf = flat(width, (YARD.z + RIM.z) * 2, 0, new MeshStandardMaterial({ map: fieldTexture(level.land, ghost), transparent: true, roughness: 0.92, metalness: 0 }));
  turf.position.x = (RIM.right - RIM.left) / 2;
  root.add(ground, turf);
  const windows = new MeshBasicMaterial({ color: new Color(mood.window) });
  const raiders: Side = ghost ? "penjaga" : "hantu";
  root.add(plant([...BASES[level.base], ...GATES[raiders][level.land], ...AROUND[level.land]], mats, windows));

  const halo = haloTexture();
  const body = new Bag();
  const { flames, halos } = torches(body, root, mood, halo);
  const rnd = makeRng(8);
  for (let i = 0; i < 40; i++) {
    const back = i % 2 ? 1 : -1;
    body.add(dome(0.06 + rnd() * 0.1), { c: rnd() < 0.6 ? "#c8e0a8" : "#b8ac94", tex: "daun", at: [(rnd() - 0.5) * YARD.x * 2.2, -0.02, back * (YARD.z + 0.45 + rnd() * 0.5)] });
  }
  if (ghost && level.land === "nusantara") for (const x of [-3.4, 2.6]) grave(body, x, -YARD.z - 0.9, 0.08, 0.8);
  const extras = new Mesh(body.geometry(), mats.prop);
  root.add(extras);

  // kabut tipis di sisi hantu
  const mistMap = cloudTexture();
  const side = ghost ? -1 : 1;
  const mists = [[8.4, -2, 6], [8.8, 2.4, 6.5], [10, 0, 7]].map(([x = 0, z = 0, w = 1], i) => {
    const sprite = new Sprite(new SpriteMaterial({ map: mistMap, color: ghost ? "#b08aff" : "#a79ae0", transparent: true, opacity: 0.32, depthWrite: false }));
    sprite.position.set(x * side, 0.5, z);
    sprite.scale.set(w, w * 0.3, 1);
    root.add(sprite);
    return { sprite, x: x * side, phase: i * 2 };
  });
  const light = new PointLight(mood.flame, 7, 9, 1.6);
  light.position.set(-YARD.x - 0.6, 2.2, 0.4);
  root.add(light);

  const moving = new Set<unknown>([...flames, ...halos, ...mists.map((m) => m.sprite)]);
  root.traverse((o) => {
    o.updateMatrix();
    o.matrixAutoUpdate = moving.has(o);
  });
  return {
    root,
    lights: [light],
    tick: (now) => {
      flames.forEach((f, i) => f.scale.set(1 + Math.sin(now * 11 + i) * 0.12, 1 + Math.sin(now * 9 + i * 1.7) * 0.22, 1));
      halos.forEach((h, i) => h.scale.setScalar(1.7 + Math.sin(now * 8 + i * 2) * 0.14));
      light.intensity = 7 + Math.sin(now * 13) * 0.8;
      for (const m of mists) m.sprite.position.x = m.x + Math.sin(now * 0.12 + m.phase) * 0.8;
    },
  };
}
