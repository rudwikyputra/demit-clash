import { CanvasTexture, DataTexture, LinearFilter, NearestFilter, RedFormat, SRGBColorSpace } from "three";
import { makeRng } from "../../engine/rng.ts";

/** Satu gambar tekstur buat semua model, dibagi 4x4 petak. */
export type Tex =
  | "polos" | "bunga" | "sarung" | "batik" | "seragam" | "kafan" | "bulu" | "kayu"
  | "logam" | "garis" | "hitam" | "gaun" | "batu" | "anyam" | "genteng" | "daun";

const ORDER: readonly Tex[] = [
  "polos", "bunga", "sarung", "batik", "seragam", "kafan", "bulu", "kayu",
  "logam", "garis", "hitam", "gaun", "batu", "anyam", "genteng", "daun",
];
const CELL = 128;

export function region(tex: Tex): { u: number; v: number; size: number } {
  const i = ORDER.indexOf(tex);
  const pad = 3 / (CELL * 4);
  return { u: (i % 4) / 4 + pad, v: 1 - (Math.floor(i / 4) + 1) / 4 + pad, size: 1 / 4 - pad * 2 };
}

type Paint = (c: CanvasRenderingContext2D, rnd: () => number) => void;

function fill(c: CanvasRenderingContext2D, color: string): void {
  c.fillStyle = color;
  c.fillRect(0, 0, CELL, CELL);
}

function dot(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

function line(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string, w: number): void {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.stroke();
}

function speckle(c: CanvasRenderingContext2D, rnd: () => number, count: number, colors: readonly string[], r: number): void {
  for (let i = 0; i < count; i++) dot(c, rnd() * CELL, rnd() * CELL, r * (0.5 + rnd()), colors[i % colors.length] ?? "#fff");
}

const PAINT: Record<Tex, Paint> = {
  polos: (c) => fill(c, "#ffffff"),
  bunga: (c) => {
    fill(c, "#8f49c4");
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 5; x++) {
        const cx = x * 28 + (y % 2) * 14 + 6;
        const cy = y * 28 + 10;
        for (let p = 0; p < 5; p++) dot(c, cx + Math.cos(p * 1.256) * 5.5, cy + Math.sin(p * 1.256) * 5.5, 4.4, y % 2 ? "#ffd9f2" : "#ffb0d8");
        dot(c, cx, cy, 3, "#ffd34d");
      }
    }
  },
  sarung: (c) => {
    fill(c, "#2a9c85");
    for (let i = 8; i < CELL; i += 26) {
      line(c, i, 0, i, CELL, "rgba(220,255,245,.75)", 4);
      line(c, 0, i, CELL, i, "rgba(220,255,245,.75)", 4);
      line(c, i + 9, 0, i + 9, CELL, "rgba(10,60,55,.55)", 7);
      line(c, 0, i + 9, CELL, i + 9, "rgba(10,60,55,.55)", 7);
    }
  },
  batik: (c) => {
    fill(c, "#5a2f1a");
    for (let y = -20; y < CELL + 20; y += 22) {
      for (let x = -20; x < CELL + 20; x += 30) {
        line(c, x, y + 14, x + 12, y, "#e0a64a", 5);
        line(c, x + 12, y, x + 22, y + 10, "#f2d28c", 3);
        dot(c, x + 22, y + 16, 3, "#f2d28c");
      }
    }
  },
  seragam: (c, rnd) => {
    fill(c, "#5f9e3c");
    speckle(c, rnd, 500, ["#54902f", "#6cae46", "#4f8a2e"], 1.6);
    line(c, 0, 92, CELL, 92, "rgba(20,50,10,.35)", 3);
  },
  kafan: (c, rnd) => {
    fill(c, "#eceefa");
    for (let i = 0; i < 16; i++) {
      const y = i * 9 + rnd() * 5;
      line(c, rnd() * 30, y, 60 + rnd() * 68, y + rnd() * 16 - 8, "rgba(120,126,180,.38)", 2 + rnd() * 3);
    }
    speckle(c, rnd, 60, ["rgba(150,120,90,.3)"], 2);
  },
  bulu: (c, rnd) => {
    fill(c, "#6b3a52");
    for (let i = 0; i < 520; i++) {
      const x = rnd() * CELL;
      const y = rnd() * CELL;
      line(c, x, y, x + rnd() * 4 - 2, y + 5 + rnd() * 8, ["#8a4d68", "#4b2438", "#a2647f"][i % 3] ?? "#8a4d68", 1.6);
    }
  },
  kayu: (c, rnd) => {
    fill(c, "#b9793a");
    for (let x = 0; x < CELL; x += 7) line(c, x, 0, x + rnd() * 10 - 5, CELL, x % 14 ? "#8f5824" : "#d99c5a", 2 + rnd() * 2);
    for (let y = 30; y < CELL; y += 42) line(c, 0, y, CELL, y, "#5f3512", 3);
  },
  logam: (c, rnd) => {
    fill(c, "#b9c4da");
    for (let y = 0; y < CELL; y += 3) line(c, 0, y, CELL, y + rnd() * 2, rnd() < 0.5 ? "rgba(255,255,255,.55)" : "rgba(90,100,130,.3)", 1);
  },
  garis: (c) => {
    fill(c, "#ffc930");
    for (let y = 10; y < CELL; y += 30) line(c, -5, y, CELL + 5, y, "#df3f3c", 12);
  },
  hitam: (c, rnd) => {
    fill(c, "#2c2641");
    speckle(c, rnd, 260, ["#373052", "#221d34"], 1.6);
  },
  gaun: (c, rnd) => {
    fill(c, "#f4f1ff");
    for (let x = 6; x < CELL; x += 14) line(c, x, 0, x + rnd() * 8 - 4, CELL, "rgba(130,115,200,.32)", 3 + rnd() * 3);
  },
  batu: (c, rnd) => {
    fill(c, "#8c87ab");
    speckle(c, rnd, 340, ["#757095", "#a5a0c4", "#66628a"], 3);
    line(c, 20, 20, 52, 60, "#4c4870", 2);
    line(c, 90, 70, 76, 108, "#4c4870", 2);
  },
  anyam: (c) => {
    fill(c, "#a57a43");
    for (let y = 0; y < CELL; y += 16) {
      for (let x = 0; x < CELL; x += 16) {
        c.fillStyle = (x + y) % 32 ? "#c79a5c" : "#8a6334";
        c.fillRect(x + 1, y + 1, 14, 14);
      }
    }
  },
  genteng: (c) => {
    fill(c, "#a4462f");
    for (let y = 0; y < CELL + 16; y += 18) {
      for (let x = (y / 18) % 2 ? -9 : 0; x < CELL; x += 18) {
        dot(c, x + 9, y, 10, "#c4593a");
        dot(c, x + 9, y - 4, 7, "#a4462f");
      }
    }
  },
  daun: (c, rnd) => {
    fill(c, "#2f6f42");
    speckle(c, rnd, 260, ["#3f8a50", "#22532f", "#56a35c"], 4);
  },
};

export function atlasTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = CELL * 4;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("kanvas nggak didukung");
  const rnd = makeRng(11);
  ORDER.forEach((tex, i) => {
    c.save();
    c.translate((i % 4) * CELL, Math.floor(i / 4) * CELL);
    c.beginPath();
    c.rect(0, 0, CELL, CELL);
    c.clip();
    PAINT[tex](c, rnd);
    c.restore();
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;
  return texture;
}

/** Tangga terang-gelap buat gaya kartun. */
export function toonRamp(): DataTexture {
  const ramp = new DataTexture(new Uint8Array([105, 150, 215, 255]), 4, 1, RedFormat);
  ramp.minFilter = ramp.magFilter = NearestFilter;
  ramp.needsUpdate = true;
  return ramp;
}
