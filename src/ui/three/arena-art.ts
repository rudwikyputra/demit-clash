/** Gambar kanvas buat arena: ukiran lantai, cahaya ukiran, langit, cahaya bulat, dan awan. */
import { CanvasTexture, SRGBColorSpace } from "three";
import { makeRng } from "../../engine/rng.ts";
import type { Origin } from "../../engine/types.ts";
import { cellX, cellZ, COL_GAP } from "./layout.ts";

const PI = Math.PI;

/** separuh lebar dan panjang lantai arena, dan besarnya sudut yang dipotong */
export const DECK = { x: 4.5, z: 5.9, cut: 0.75 };

export interface FloorLook {
  /** warna lantai sisi hantu, tengah, dan sisi penjaga */
  stone: readonly [string, string, string];
  /** ukiran logam */
  inlay: string;
  inlayDark: string;
  /** garis yang nyala */
  glow: string;
}

export const FLOORS: Record<Origin, FloorLook> = {
  nusantara: { stone: ["#4c3e98", "#6a5a9c", "#a8705c"], inlay: "#f0c46a", inlayDark: "#5a3a24", glow: "#ffb13c" },
  jepang: { stone: ["#5a3378", "#76507e", "#96606a"], inlay: "#ffc3d8", inlayDark: "#5c2034", glow: "#ff5f9a" },
  eropa: { stone: ["#2f4278", "#4a5a84", "#63707e"], inlay: "#cbd8f4", inlayDark: "#232c46", glow: "#59c4ff" },
};

function canvas2d(width: number, height: number): { canvas: HTMLCanvasElement; c: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("kanvas nggak didukung");
  return { canvas, c };
}

function texture(canvas: HTMLCanvasElement): CanvasTexture {
  const made = new CanvasTexture(canvas);
  made.colorSpace = SRGBColorSpace;
  made.anisotropy = 4;
  return made;
}

/** piksel per satuan dunia di gambar lantai */
const PPU = 80;
const FW = DECK.x * 2 * PPU;
const FH = DECK.z * 2 * PPU;
const px = (x: number): number => (x + DECK.x) * PPU;
const pz = (z: number): number => (z + DECK.z) * PPU;

function circle(c: CanvasRenderingContext2D, r: number, width: number, color: string): void {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.arc(px(0), pz(0), r * PPU, 0, PI * 2);
  c.stroke();
}

/** Ukiran tengah: kawung buat kampung, ombak seigaiha buat negeri yokai, mawar kompas buat kastil. */
function emblem(c: CanvasRenderingContext2D, world: Origin, line: string, fill: string): void {
  const x = px(0);
  const y = pz(0);
  const spin = (count: number, draw: () => void, offset = 0): void => {
    for (let i = 0; i < count; i++) {
      c.save();
      c.translate(x, y);
      c.rotate(offset + (i / count) * PI * 2);
      draw();
      c.restore();
    }
  };
  c.strokeStyle = line;
  c.fillStyle = fill;
  c.lineJoin = "round";
  // sinar panjang tipis keluar dari tengah
  spin(16, () => {
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(1.55 * PPU, -0.12 * PPU);
    c.quadraticCurveTo(2.35 * PPU, -0.2 * PPU, 3.15 * PPU, 0);
    c.quadraticCurveTo(2.35 * PPU, 0.2 * PPU, 1.55 * PPU, 0.12 * PPU);
    c.stroke();
  }, PI / 16);
  if (world === "nusantara") {
    spin(8, () => {
      c.lineWidth = 6;
      c.beginPath();
      c.ellipse(0.72 * PPU, 0, 0.55 * PPU, 0.24 * PPU, 0, 0, PI * 2);
      c.fill();
      c.stroke();
      c.beginPath();
      c.ellipse(0.72 * PPU, 0, 0.26 * PPU, 0.07 * PPU, 0, 0, PI * 2);
      c.stroke();
    });
  } else if (world === "jepang") {
    for (const [r, count] of [[1.15, 16], [0.8, 11], [0.45, 6]] as const) {
      spin(count, () => {
        c.lineWidth = 5;
        for (const size of [0.22, 0.13]) {
          c.beginPath();
          c.arc(r * PPU, 0, size * PPU, -PI / 2, PI / 2);
          c.stroke();
        }
      });
    }
    spin(5, () => {
      c.beginPath();
      c.ellipse(0.22 * PPU, 0, 0.22 * PPU, 0.12 * PPU, 0, 0, PI * 2);
      c.fill();
      c.lineWidth = 4;
      c.stroke();
    });
  } else {
    spin(8, () => {
      c.lineWidth = 5;
      const long = 1.25;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0.3 * PPU, -0.17 * PPU);
      c.lineTo(long * PPU, 0);
      c.lineTo(0.3 * PPU, 0.17 * PPU);
      c.closePath();
      c.fill();
      c.stroke();
    });
    spin(8, () => {
      c.lineWidth = 4;
      c.beginPath();
      c.arc(0.95 * PPU, 0, 0.22 * PPU, 0, PI * 2);
      c.stroke();
    }, PI / 8);
  }
  circle(c, 0.2, 8, line);
  circle(c, 1.35, 9, line);
  circle(c, 1.52, 3, line);
}

/** Motif pinggiran: tumpal (segitiga) buat kampung, lengkung ombak, atau empat daun. */
function border(c: CanvasRenderingContext2D, world: Origin, color: string): void {
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineWidth = 3;
  const inset = 0.3;
  const run = (from: [number, number], to: [number, number]): void => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const count = Math.round(length / 0.34);
    const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      c.save();
      c.translate(px(from[0] + (to[0] - from[0]) * t), pz(from[1] + (to[1] - from[1]) * t));
      c.rotate(angle);
      const s = 0.12 * PPU;
      c.beginPath();
      if (world === "nusantara") {
        c.moveTo(-s, -s * 0.7);
        c.lineTo(0, s);
        c.lineTo(s, -s * 0.7);
        c.closePath();
        c.fill();
      } else if (world === "jepang") {
        c.arc(0, s * 0.3, s, PI, PI * 2);
        c.moveTo(s * 0.5, s * 0.3);
        c.arc(0, s * 0.3, s * 0.5, 0, PI, true);
        c.stroke();
      } else {
        for (let k = 0; k < 4; k++) {
          const a = (k * PI) / 2;
          c.moveTo(Math.cos(a) * s * 0.9, Math.sin(a) * s * 0.9);
          c.arc(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55, s * 0.4, 0, PI * 2);
        }
        c.fill();
      }
      c.restore();
    }
  };
  const x = DECK.x - inset;
  const z = DECK.z - inset;
  const k = DECK.cut;
  run([-x + k, -z], [x - k, -z]);
  run([x, -z + k], [x, z - k]);
  run([x - k, z], [-x + k, z]);
  run([-x, z - k], [-x, -z + k]);
}

/** Garis tepi lantai (segi delapan), masuk sekian satuan dari pinggir. */
export function outline(inset: number): [number, number][] {
  const x = DECK.x - inset;
  const z = DECK.z - inset;
  const k = DECK.cut - inset * 0.4;
  return [[-x + k, -z], [x - k, -z], [x, -z + k], [x, z - k], [x - k, z], [-x + k, z], [-x, z - k], [-x, -z + k]];
}

function frame(c: CanvasRenderingContext2D, inset: number, width: number, color: string): void {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  outline(inset).forEach(([x, z], i) => (i ? c.lineTo(px(x), pz(z)) : c.moveTo(px(x), pz(z))));
  c.closePath();
  c.stroke();
}

/** Lantai batu berpetak dengan ukiran logam. */
export function floorTexture(world: Origin): CanvasTexture {
  const look = FLOORS[world];
  const { canvas, c } = canvas2d(FW, FH);
  const rnd = makeRng(23);
  const g = c.createLinearGradient(0, 0, 0, FH);
  g.addColorStop(0, look.stone[0]);
  g.addColorStop(0.38, look.stone[0]);
  g.addColorStop(0.5, look.stone[1]);
  g.addColorStop(0.62, look.stone[2]);
  g.addColorStop(1, look.stone[2]);
  c.fillStyle = g;
  c.fillRect(0, 0, FW, FH);
  // bercak batu
  for (let i = 0; i < 1400; i++) {
    c.globalAlpha = 0.03 + rnd() * 0.08;
    c.fillStyle = i % 2 ? "#ffffff" : "#05030f";
    c.beginPath();
    c.ellipse(rnd() * FW, rnd() * FH, 3 + rnd() * 16, 2 + rnd() * 9, rnd() * PI, 0, PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
  // ubin tiap petak tempat bidak: terang di atas-kiri, gelap di bawah-kanan
  const half = { x: COL_GAP / 2 - 0.04, z: 0.73 };
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 5; col++) {
      const x0 = px(cellX(col) - half.x);
      const y0 = pz(cellZ(row) - half.z);
      const w = half.x * 2 * PPU;
      const h = half.z * 2 * PPU;
      c.fillStyle = (row + col) % 2 ? "rgba(255,255,255,.085)" : "rgba(6,3,20,.07)";
      c.beginPath();
      c.roundRect(x0, y0, w, h, 14);
      c.fill();
      c.lineWidth = 4;
      c.strokeStyle = "rgba(255,255,255,.2)";
      c.beginPath();
      c.moveTo(x0 + 3, y0 + h - 14);
      c.lineTo(x0 + 3, y0 + 3);
      c.lineTo(x0 + w - 14, y0 + 3);
      c.stroke();
      c.strokeStyle = "rgba(4,2,16,.45)";
      c.beginPath();
      c.moveTo(x0 + 14, y0 + h - 2);
      c.lineTo(x0 + w - 2, y0 + h - 2);
      c.lineTo(x0 + w - 2, y0 + 14);
      c.stroke();
      // titik paku kecil di tengah petak
      c.fillStyle = "rgba(255,255,255,.16)";
      c.beginPath();
      c.arc(x0 + w / 2, y0 + h / 2, 4, 0, PI * 2);
      c.fill();
    }
  }
  c.globalAlpha = 0.5;
  emblem(c, world, look.inlay, "rgba(12,7,30,.45)");
  c.globalAlpha = 1;
  frame(c, 0.08, 14, look.inlayDark);
  frame(c, 0.17, 5, look.inlay);
  frame(c, 0.45, 3, look.inlay);
  border(c, world, look.inlay);
  return texture(canvas);
}

/** Garis-garis yang nyala di lantai, dipake sebagai peta pancaran. */
export function floorGlow(world: Origin): CanvasTexture {
  const look = FLOORS[world];
  const { canvas, c } = canvas2d(FW / 2, FH / 2);
  c.fillStyle = "#000000";
  c.fillRect(0, 0, FW / 2, FH / 2);
  c.scale(0.5, 0.5);
  c.shadowColor = look.glow;
  c.shadowBlur = 18;
  circle(c, 1.35, 8, look.glow);
  circle(c, 0.2, 7, look.glow);
  frame(c, 0.45, 4, look.glow);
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

export interface SkyLook {
  gradient: readonly string[];
  nebula: readonly [string, string];
  /** lampu kampung jauh di bawah */
  lamps: string;
}

/** Langit malam berbintang, kabut warna, dan lampu-lampu kampung jauh di bawah. */
export function skyTexture(look: SkyLook): CanvasTexture {
  const w = 384;
  const h = 704;
  const { canvas, c } = canvas2d(w, h);
  const rnd = makeRng(77);
  const g = c.createLinearGradient(0, 0, 0, h);
  look.gradient.forEach((color, i) => g.addColorStop(i / (look.gradient.length - 1), color));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const blob = (x: number, y: number, r: number, color: string, alpha: number): void => {
    const b = c.createRadialGradient(x, y, 0, x, y, r);
    b.addColorStop(0, color);
    b.addColorStop(1, "rgba(0,0,0,0)");
    c.globalAlpha = alpha;
    c.fillStyle = b;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.globalAlpha = 1;
  };
  for (let i = 0; i < 14; i++) blob(rnd() * w, rnd() * h, 50 + rnd() * 110, look.nebula[i % 2 ? 0 : 1], 0.16 + rnd() * 0.22);
  for (let i = 0; i < 260; i++) {
    c.globalAlpha = 0.25 + rnd() * 0.75;
    c.fillStyle = i % 9 ? "#ffffff" : "#bfe4ff";
    const s = i % 31 === 0 ? 2.6 : 0.7 + rnd() * 1.1;
    c.fillRect(rnd() * w, rnd() * h, s, s);
  }
  c.globalAlpha = 1;
  // kampung di bawah: gerombol titik lampu di pinggir bawah layar
  for (let village = 0; village < 12; village++) {
    const x = rnd() * w;
    const y = h * (0.62 + rnd() * 0.36);
    blob(x, y, 26 + rnd() * 20, look.lamps, 0.2);
    for (let i = 0; i < 16; i++) {
      c.globalAlpha = 0.5 + rnd() * 0.5;
      c.fillStyle = look.lamps;
      c.fillRect(x + (rnd() - 0.5) * 42, y + (rnd() - 0.5) * 20, 2, 2);
    }
  }
  c.globalAlpha = 1;
  return texture(canvas);
}
