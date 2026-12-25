/** Semua gambar tekstur adegan "nyata" dilukis di kanvas, jadi nggak ada file gambar. */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { makeRng, type Rng } from "../../engine/rng.ts";

const PI2 = Math.PI * 2;

function canvas2d(w: number, h: number): { canvas: HTMLCanvasElement; c: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("kanvas nggak didukung");
  return { canvas, c };
}

function finish(canvas: HTMLCanvasElement, repeat = false): CanvasTexture {
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

function oval(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, turn: number, color: string, alpha: number): void {
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, PI2);
  c.fill();
  c.globalAlpha = 1;
}

/** Bercak lembut: pinggirnya mudar. */
function soft(c: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alpha: number): void {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

function pebble(c: CanvasRenderingContext2D, rnd: Rng, x: number, y: number, r: number, color: string): void {
  const turn = rnd() * 3;
  oval(c, x + r * 0.45, y + r * 0.55, r * 1.05, r * 0.75, turn, "#140a06", 0.45);
  oval(c, x, y, r, r * 0.72, turn, color, 1);
  oval(c, x - r * 0.25, y - r * 0.28, r * 0.48, r * 0.3, turn, "#ffe6c4", 0.34);
}

function blade(c: CanvasRenderingContext2D, rnd: Rng, x: number, y: number, h: number, color: string, alpha: number): void {
  c.strokeStyle = color;
  c.globalAlpha = alpha;
  c.lineWidth = 1.6 + rnd() * 1.4;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + (rnd() - 0.5) * h * 0.4, y - h * 0.6, x + (rnd() - 0.5) * h, y - h);
  c.stroke();
  c.globalAlpha = 1;
}

/** Tanah sekeliling: tanah lembap gelap dengan rumput. */
export function landTexture(w: number, h: number): CanvasTexture {
  const { canvas, c } = canvas2d(w, h);
  const rnd = makeRng(41);
  c.fillStyle = "#403c2a";
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) soft(c, rnd() * w, rnd() * h, 12 + rnd() * 70, rnd() < 0.55 ? "58,74,34" : rnd() < 0.5 ? "82,58,38" : "16,18,14", 0.45);
  for (let i = 0; i < 12000; i++) blade(c, rnd, rnd() * w, rnd() * h, 4 + rnd() * 11, ["#56702f", "#3d5626", "#6a7a3a", "#2a3a1c"][i % 4] ?? "#456", 0.75);
  for (let i = 0; i < 700; i++) pebble(c, rnd, rnd() * w, rnd() * h, 1.5 + rnd() * 3.5, "#6a5c4c");
  return finish(canvas);
}

export interface FieldSpec {
  /** ukuran gambar dalam satuan dunia */
  width: number;
  depth: number;
  /** separuh lapangan yang digaris */
  x: number;
  z: number;
  cols: number;
  lanes: number;
}

/** Tanah lapang kampung: kerikil, retakan, jejak kaki, jerami, dan garis kapur. */
export function fieldTexture(f: FieldSpec): CanvasTexture {
  const ppu = 132;
  const w = Math.round(f.width * ppu);
  const h = Math.round(f.depth * ppu);
  const { canvas, c } = canvas2d(w, h);
  const rnd = makeRng(29);
  const px = (x: number): number => (x + f.width / 2) * ppu;
  const pz = (z: number): number => (z + f.depth / 2) * ppu;
  c.fillStyle = "#bc9878";
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) soft(c, rnd() * w, rnd() * h, 20 + rnd() * 100, rnd() < 0.5 ? "102,76,58" : rnd() < 0.6 ? "214,180,142" : "140,122,86", 0.42);
  for (let i = 0; i < 16000; i++) oval(c, rnd() * w, rnd() * h, 0.8 + rnd() * 2.6, 0.7 + rnd() * 1.8, rnd() * 3, rnd() < 0.5 ? "#3a2416" : "#bd9668", 0.3 + rnd() * 0.3);
  // jejak kaki
  for (let i = 0; i < 46; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const turn = rnd() * PI2;
    for (const [dx, rx, ry] of [[0, 13, 7], [19, 7, 5.5]] as const) {
      oval(c, x + Math.cos(turn) * dx, y + Math.sin(turn) * dx, rx, ry, turn, "#3c2214", 0.3);
    }
  }
  // retakan tanah
  c.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    let x = rnd() * w;
    let y = rnd() * h;
    let a = rnd() * PI2;
    c.strokeStyle = "#35200f";
    c.globalAlpha = 0.45;
    for (let s = 0; s < 9; s++) {
      c.lineWidth = 2.6 * (1 - s / 10);
      c.beginPath();
      c.moveTo(x, y);
      a += (rnd() - 0.5) * 1.3;
      x += Math.cos(a) * (7 + rnd() * 9);
      y += Math.sin(a) * (7 + rnd() * 9);
      c.lineTo(x, y);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  for (let i = 0; i < 620; i++) pebble(c, rnd, rnd() * w, rnd() * h, 1.6 + rnd() ** 3 * 8, ["#ab947e", "#8a7564", "#c2aa8a"][i % 3] ?? "#888");
  for (let i = 0; i < 500; i++) blade(c, rnd, rnd() * w, rnd() * h, 5 + rnd() * 10, "#c4a25c", 0.4);
  // garis kapur
  const chalk = (x0: number, z0: number, x1: number, z1: number, wide: number, alpha: number): void => {
    for (let pass = 0; pass < 2; pass++) {
      c.strokeStyle = "#fff4da";
      c.globalAlpha = alpha * (pass ? 0.35 : 1);
      c.lineWidth = wide * (pass ? 2.4 : 1);
      c.beginPath();
      for (let i = 0; i <= 40; i++) c.lineTo(px(x0 + ((x1 - x0) * i) / 40) + (rnd() - 0.5) * 3, pz(z0 + ((z1 - z0) * i) / 40) + (rnd() - 0.5) * 3);
      c.stroke();
    }
    c.globalAlpha = 1;
  };
  for (let i = 0; i <= f.cols; i++) {
    const x = -f.x + (i * f.x * 2) / f.cols;
    chalk(x, -f.z, x, f.z, i === 0 || i === f.cols ? 6 : 3.6, i === 0 || i === f.cols ? 0.85 : 0.55);
  }
  for (let i = 0; i <= f.lanes; i++) {
    const z = -f.z + (i * f.z * 2) / f.lanes;
    chalk(-f.x, z, f.x, z, i === 0 || i === f.lanes ? 6 : 3.6, i === 0 || i === f.lanes ? 0.85 : 0.55);
  }
  // rumpun rumput di pinggir lapangan
  for (let i = 0; i < 4200; i++) {
    const side = i % 4;
    const off = (rnd() ** 2) * 0.55;
    const x = side < 2 ? (rnd() - 0.5) * f.width : (side === 2 ? -1 : 1) * (f.width / 2 - off);
    const z = side < 2 ? (side ? -1 : 1) * (f.depth / 2 - off) : (rnd() - 0.5) * f.depth;
    blade(c, rnd, px(x), pz(z), 5 + rnd() * 13, ["#56702f", "#3d5626", "#72803c"][i % 3] ?? "#456", 0.85);
  }
  // tepinya mudar ke tanah sekeliling
  c.globalCompositeOperation = "destination-out";
  const fade = 0.55 * ppu;
  for (const [x0, y0, x1, y1] of [[0, 0, fade, 0], [w, 0, w - fade, 0], [0, 0, 0, fade], [0, h, 0, h - fade]] as const) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
  c.globalCompositeOperation = "source-over";
  return finish(canvas);
}

/** Serat kayu, dipake semua yang dari kayu; warnanya dari titik. */
export function woodTexture(): CanvasTexture {
  const { canvas, c } = canvas2d(256, 256);
  const rnd = makeRng(5);
  c.fillStyle = "#d8d0c6";
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    const x = rnd() * 256;
    c.strokeStyle = rnd() < 0.6 ? "#6a5a4a" : "#fff6ea";
    c.globalAlpha = 0.2 + rnd() * 0.35;
    c.lineWidth = 0.8 + rnd() * 2.4;
    c.beginPath();
    c.moveTo(x, 0);
    c.bezierCurveTo(x + rnd() * 16 - 8, 80, x + rnd() * 16 - 8, 170, x + rnd() * 8 - 4, 256);
    c.stroke();
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 9; i++) oval(c, rnd() * 256, rnd() * 256, 3 + rnd() * 5, 7 + rnd() * 10, 0, "#4a3a2c", 0.6);
  return finish(canvas, true);
}

/** Segerombol daun dengan latar bolong, buat kartu daun pohon dan semak. */
export function leafTexture(): CanvasTexture {
  const { canvas, c } = canvas2d(256, 256);
  const rnd = makeRng(12);
  for (let i = 0; i < 230; i++) {
    const a = rnd() * PI2;
    const r = Math.sqrt(rnd()) * 104;
    const x = 128 + Math.cos(a) * r;
    const y = 128 + Math.sin(a) * r;
    const turn = a + (rnd() - 0.5) * 1.4;
    const tone = 130 + Math.floor(rnd() * 110);
    oval(c, x, y, 17 + rnd() * 9, 7 + rnd() * 4, turn, `rgb(${tone},${tone + 14},${tone})`, 1);
    c.strokeStyle = "rgba(255,255,255,.35)";
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x - Math.cos(turn) * 14, y - Math.sin(turn) * 14);
    c.lineTo(x + Math.cos(turn) * 14, y + Math.sin(turn) * 14);
    c.stroke();
  }
  return finish(canvas);
}

/** Bulatan cahaya: putih di tengah, mudar ke pinggir. */
export function glowTexture(): CanvasTexture {
  const { canvas, c } = canvas2d(128, 128);
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return finish(canvas);
}

/** Lidah api. */
export function flameTexture(): CanvasTexture {
  const { canvas, c } = canvas2d(128, 192);
  for (const [w, h, color] of [[50, 168, "rgba(255,90,10,.55)"], [36, 132, "rgba(255,160,30,.85)"], [20, 90, "rgba(255,232,150,1)"]] as const) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(64, 184 - h);
    c.bezierCurveTo(64 + w * 0.3, 184 - h * 0.66, 64 + w, 184 - h * 0.34, 64 + w * 0.62, 164);
    c.bezierCurveTo(64 + w * 0.3, 190, 64 - w * 0.3, 190, 64 - w * 0.62, 164);
    c.bezierCurveTo(64 - w, 184 - h * 0.34, 64 - w * 0.1, 184 - h * 0.6, 64, 184 - h);
    c.fill();
  }
  return finish(canvas);
}

/** Asap/kabut bergumpal. */
export function mistTexture(): CanvasTexture {
  const { canvas, c } = canvas2d(256, 128);
  const rnd = makeRng(77);
  for (let i = 0; i < 70; i++) soft(c, 40 + rnd() * 176, 40 + rnd() * 48, 14 + rnd() * 30, "255,255,255", 0.16);
  return finish(canvas);
}

/** Lingkaran pijakan bidak: dua cincin, yang luar putus-putus. */
export function ringTexture(): CanvasTexture {
  const { canvas, c } = canvas2d(256, 256);
  const fill = c.createRadialGradient(128, 128, 40, 128, 128, 100);
  fill.addColorStop(0, "rgba(255,255,255,0)");
  fill.addColorStop(1, "rgba(255,255,255,.3)");
  c.fillStyle = fill;
  c.beginPath();
  c.arc(128, 128, 100, 0, PI2);
  c.fill();
  c.strokeStyle = "#fff";
  c.lineWidth = 7;
  c.beginPath();
  c.arc(128, 128, 100, 0, PI2);
  c.stroke();
  c.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.arc(128, 128, 118, (i * PI2) / 3 + 0.2, (i * PI2) / 3 + 1.6);
    c.stroke();
  }
  return finish(canvas);
}

/** Anyaman bambu buat dinding dan keranjang. */
export function weaveTexture(): CanvasTexture {
  const { canvas, c } = canvas2d(128, 128);
  const rnd = makeRng(3);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const tone = 160 + Math.floor(rnd() * 60) + ((x + y) % 2) * 24;
      c.fillStyle = `rgb(${tone},${tone - 12},${tone - 34})`;
      c.fillRect(x * 16 + 1, y * 16 + 1, 14, 14);
    }
  }
  return finish(canvas, true);
}
