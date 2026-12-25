/** Gambar kanvas buat lapangan kampung: tanah sekeliling, lapangan bergaris kapur, cahaya bulat, dan kabut. */
import { CanvasTexture, SRGBColorSpace } from "three";
import { makeRng } from "../../engine/rng.ts";
import type { Origin } from "../../engine/types.ts";
import { BOARD, cellX, COL_GAP, ROW_GAP } from "./layout.ts";

const PI = Math.PI;

/** separuh lebar dan panjang tanah lapangan (petak ditambah pinggiran) */
export const FIELD = { x: BOARD.x + 0.55, z: BOARD.z + 0.5 };
/** separuh lebar dan panjang tanah sekelilingnya */
export const LAND = { x: 24, z: 18 };

export interface GroundLook {
  /** tanah sekeliling dan bercak-bercaknya */
  land: string;
  speck: readonly [string, string, string];
  /** jalan setapak */
  path: string;
  /** lapangan: warna sisi hantu dan sisi penjaga */
  field: readonly [string, string];
  grain: readonly [string, string];
  line: string;
}

export const GROUNDS: Record<Origin, GroundLook> = {
  nusantara: { land: "#33533a", speck: ["#4d7a46", "#213c2c", "#6a5a3e"], path: "#7a5c44", field: ["#7c5c70", "#a87a54"], grain: ["#e8c08a", "#5a3a28"], line: "#fff6dc" },
  jepang: { land: "#4a5a48", speck: ["#6a8a5a", "#35423a", "#c887a0"], path: "#9a8a80", field: ["#9a86a4", "#d8c2a8"], grain: ["#fff0d8", "#6a5a58"], line: "#8a2f48" },
  eropa: { land: "#35503f", speck: ["#4f7256", "#243a30", "#5a5a66"], path: "#6a6a72", field: ["#6c739a", "#98948c"], grain: ["#d8dce8", "#2e3244"], line: "#f2f4ff" },
};

export function canvas2d(width: number, height: number): { canvas: HTMLCanvasElement; c: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("kanvas nggak didukung");
  return { canvas, c };
}

export function texture(canvas: HTMLCanvasElement): CanvasTexture {
  const made = new CanvasTexture(canvas);
  made.colorSpace = SRGBColorSpace;
  made.anisotropy = 4;
  return made;
}

export function blob(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, turn: number, color: string, alpha: number): void {
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, PI * 2);
  c.fill();
  c.globalAlpha = 1;
}

/** Tanah kampung di sekeliling lapangan: rumput, tanah, jalan setapak. */
export function landTexture(world: Origin): CanvasTexture {
  const look = GROUNDS[world];
  const ppu = 30;
  const w = LAND.x * 2 * ppu;
  const h = LAND.z * 2 * ppu;
  const { canvas, c } = canvas2d(w, h);
  const rnd = makeRng(11);
  c.fillStyle = look.land;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) blob(c, rnd() * w, rnd() * h, 4 + rnd() * 26, 3 + rnd() * 14, rnd() * PI, look.speck[i % 3] ?? look.land, 0.12 + rnd() * 0.3);
  // tanah gundul di sekitar lapangan, sama jalan setapak ke rumah-rumah
  const px = (x: number): number => (x + LAND.x) * ppu;
  const pz = (z: number): number => (z + LAND.z) * ppu;
  for (let i = 0; i < 700; i++) {
    const a = rnd() * PI * 2;
    const r = 1 + rnd() * 0.18;
    blob(c, px(Math.cos(a) * FIELD.x * r * 1.08), pz(Math.sin(a) * FIELD.z * r * 1.08), 8 + rnd() * 24, 6 + rnd() * 16, a, look.path, 0.28);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 260; i++) {
      const x = s * (FIELD.x + rnd() * (LAND.x - FIELD.x));
      blob(c, px(x), pz(Math.sin(x * 0.5) * 0.9 + (rnd() - 0.5) * 1.1), 8 + rnd() * 18, 5 + rnd() * 10, rnd(), look.path, 0.4);
    }
  }
  // helai rumput
  c.lineCap = "round";
  c.lineWidth = 2;
  for (let i = 0; i < 3200; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    c.strokeStyle = look.speck[i % 2] ?? look.land;
    c.globalAlpha = 0.6;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + rnd() * 6 - 3, y - 4 - rnd() * 8);
    c.stroke();
  }
  c.globalAlpha = 1;
  return texture(canvas);
}

/** Lapangan tanah: digaris kapur per petak, ada garis tengah dan lingkarannya. */
export function fieldTexture(world: Origin): CanvasTexture {
  const look = GROUNDS[world];
  const ppu = 90;
  const w = Math.round(FIELD.x * 2 * ppu);
  const h = Math.round(FIELD.z * 2 * ppu);
  const { canvas, c } = canvas2d(w, h);
  const rnd = makeRng(31);
  const px = (x: number): number => (x + FIELD.x) * ppu;
  const pz = (z: number): number => (z + FIELD.z) * ppu;
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, look.field[0]);
  g.addColorStop(0.42, look.field[0]);
  g.addColorStop(0.58, look.field[1]);
  g.addColorStop(1, look.field[1]);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 2400; i++) blob(c, rnd() * w, rnd() * h, 2 + rnd() * 14, 1.5 + rnd() * 8, rnd() * PI, look.grain[i % 2] ?? "#000", 0.04 + rnd() * 0.11);
  if (world === "jepang") {
    // pasir halaman kuil yang disisir
    c.strokeStyle = look.grain[0];
    c.globalAlpha = 0.28;
    c.lineWidth = 3;
    for (let y = 10; y < h; y += 17) {
      c.beginPath();
      for (let x = 0; x <= w; x += 12) c.lineTo(x, y + Math.sin(x / 46 + y) * 4);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  if (world === "eropa") {
    // batu bulat alun-alun
    for (let y = 0; y < h; y += 30) {
      for (let x = (y / 30) % 2 ? 0 : -18; x < w; x += 38) {
        blob(c, x + rnd() * 4, y + rnd() * 4, 16, 12, 0, rnd() < 0.5 ? look.grain[0] : look.grain[1], 0.07 + rnd() * 0.12);
      }
    }
  }
  // petak berselang-seling samar biar gampang naruh
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 7; col++) {
      if ((row + col) % 2) continue;
      const half = row < 3 ? -1 : 1;
      const depth = row < 3 ? 2 - row : row - 3;
      const near = half * (0.25 + depth * ROW_GAP);
      c.fillStyle = "rgba(255,255,255,.075)";
      c.fillRect(px(cellX(col) - COL_GAP / 2), pz(Math.min(near, near + half * ROW_GAP)), COL_GAP * ppu, ROW_GAP * ppu);
    }
  }
  // garis kapur: dua lapis tipis yang agak goyang, biar kayak digaris tangan
  const chalk = (x0: number, z0: number, x1: number, z1: number, width: number, alpha: number): void => {
    for (let pass = 0; pass < 2; pass++) {
      c.strokeStyle = look.line;
      c.globalAlpha = alpha * (pass ? 0.55 : 1);
      c.lineWidth = width * (pass ? 1.9 : 1);
      c.beginPath();
      const steps = 14;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        c.lineTo(px(x0 + (x1 - x0) * t) + (rnd() - 0.5) * 3, pz(z0 + (z1 - z0) * t) + (rnd() - 0.5) * 3);
      }
      c.stroke();
    }
    c.globalAlpha = 1;
  };
  const left = -BOARD.x;
  for (const half of [-1, 1]) {
    for (let depth = 0; depth <= 3; depth++) {
      const z = half * (0.25 + depth * ROW_GAP);
      chalk(left, z, -left, z, 3, depth === 3 ? 0.9 : 0.42);
    }
    for (let col = 0; col <= 7; col++) {
      const x = left + col * COL_GAP;
      chalk(x, half * 0.25, x, half * BOARD.z, 3, col === 0 || col === 7 ? 0.9 : 0.42);
    }
  }
  chalk(left - 0.3, 0, -left + 0.3, 0, 6, 0.95);
  c.strokeStyle = look.line;
  c.globalAlpha = 0.85;
  c.lineWidth = 6;
  c.beginPath();
  c.arc(px(0), pz(0), 0.95 * ppu, 0, PI * 2);
  c.stroke();
  c.beginPath();
  c.arc(px(0), pz(0), 0.12 * ppu, 0, PI * 2);
  c.stroke();
  c.globalAlpha = 1;
  // pinggiran tanah dibikin nyatu sama rumput
  const fade = 0.42 * ppu;
  c.globalCompositeOperation = "destination-out";
  for (const [x0, y0, x1, y1] of [[0, 0, fade, 0], [w, 0, w - fade, 0], [0, 0, 0, fade], [0, h, 0, h - fade]] as const) {
    const edge = c.createLinearGradient(x0, y0, x1, y1);
    edge.addColorStop(0, "rgba(0,0,0,1)");
    edge.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = edge;
    c.fillRect(0, 0, w, h);
  }
  c.globalCompositeOperation = "source-over";
  return texture(canvas);
}

/** Cahaya bulat lembut buat halo obor dan kristal. */
export function haloTexture(): CanvasTexture {
  const { canvas, c } = canvas2d(128, 128);
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,.95)");
  g.addColorStop(0.18, "rgba(255,255,255,.5)");
  g.addColorStop(0.5, "rgba(255,255,255,.14)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return texture(canvas);
}

/** Gumpalan awan malam. */
export function cloudTexture(): CanvasTexture {
  const { canvas, c } = canvas2d(256, 128);
  const rnd = makeRng(9);
  for (let i = 0; i < 46; i++) {
    const x = 128 + (rnd() - 0.5) * 170;
    const y = 68 + (rnd() - 0.5) * 36;
    const r = 16 + rnd() * 30;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(255,255,255,.2)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return texture(canvas);
}
