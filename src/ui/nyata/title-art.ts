/** Tulisan layar pembuka dan tombol lobi, digambar di kanvas 2D di atas diorama. */

export type TitleMode = "splash" | "lobi";

const DISPLAY = '"Lilita One", "Fredoka", system-ui, sans-serif';
type C = CanvasRenderingContext2D;

function seeded(n: number): number {
  const v = Math.sin(n * 91.7) * 43758.5453;
  return v - Math.floor(v);
}

/** Petir bercabang dari satu titik ke titik lain; bentuknya ganti beberapa kali sedetik. */
function bolt(c: C, x0: number, y0: number, x1: number, y1: number, seed: number, width: number): void {
  c.beginPath();
  c.moveTo(x0, y0);
  const len = Math.hypot(x1 - x0, y1 - y0);
  for (let i = 1; i < 9; i++) {
    const t = i / 9;
    const off = (seeded(seed + i) - 0.5) * len * 0.22;
    c.lineTo(x0 + (x1 - x0) * t - ((y1 - y0) / len) * off, y0 + (y1 - y0) * t + ((x1 - x0) / len) * off);
  }
  c.lineTo(x1, y1);
  c.lineWidth = width;
  c.stroke();
}

/** Medali emas berpetir di belakang judul. */
function emblem(c: C, x: number, y: number, r: number, now: number): void {
  c.save();
  const glow = c.createRadialGradient(x, y, r * 0.3, x, y, r * 2.1);
  glow.addColorStop(0, "rgba(255,214,90,.55)");
  glow.addColorStop(1, "rgba(255,180,40,0)");
  c.fillStyle = glow;
  c.fillRect(x - r * 2.1, y - r * 2.1, r * 4.2, r * 4.2);
  const gold = c.createLinearGradient(x - r, y - r, x + r, y + r);
  gold.addColorStop(0, "#fff3b0");
  gold.addColorStop(0.45, "#e0a42a");
  gold.addColorStop(0.7, "#8a5610");
  gold.addColorStop(1, "#ffd964");
  c.fillStyle = "rgba(60,34,8,.82)";
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = gold;
  c.lineWidth = r * 0.17;
  c.stroke();
  c.lineWidth = r * 0.035;
  c.beginPath();
  c.arc(x, y, r * 0.74, 0, Math.PI * 2);
  c.stroke();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    c.fillStyle = gold;
    c.beginPath();
    c.arc(x + Math.cos(a) * r * 0.87, y + Math.sin(a) * r * 0.87, r * 0.028, 0, Math.PI * 2);
    c.fill();
  }
  c.strokeStyle = "#fff6c0";
  c.shadowColor = "#ffc530";
  c.shadowBlur = r * 0.2;
  c.lineCap = "round";
  const beat = Math.floor(now * 7);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.35 + seeded(beat + i * 13) * 0.3;
    const far = r * (1.45 + seeded(beat * 3 + i) * 0.55);
    bolt(c, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, x + Math.cos(a) * far, y + Math.sin(a) * far, beat * 17 + i * 31, r * 0.028);
  }
  // kilat besar di tengah
  const points = [[0.16, -1.34], [-0.46, 0.08], [-0.08, 0.04], [-0.28, 1.06], [0.5, -0.24], [0.08, -0.2], [0.44, -0.86]] as const;
  c.beginPath();
  points.forEach(([px, py], i) => (i ? c.lineTo(x + px * r, y + py * r) : c.moveTo(x + px * r, y + py * r)));
  c.closePath();
  const fill = c.createLinearGradient(x, y - r, x, y + r);
  fill.addColorStop(0, "#fffbe0");
  fill.addColorStop(0.5, "#ffd84a");
  fill.addColorStop(1, "#ff9a14");
  c.fillStyle = fill;
  c.fill();
  c.shadowBlur = 0;
  c.strokeStyle = "#7a4a06";
  c.lineWidth = r * 0.04;
  c.lineJoin = "miter";
  c.stroke();
  c.restore();
}

/** Satu kata judul: tebel, berlapis, bertepi, dan bercahaya. */
function word(c: C, text: string, x: number, y: number, size: number, colors: readonly string[], edge: string, rim: string, halo: string): void {
  c.save();
  c.font = `400 ${size}px ${DISPLAY}`;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.lineJoin = "round";
  c.shadowColor = halo;
  c.shadowBlur = size * 0.28;
  c.strokeStyle = edge;
  c.lineWidth = size * 0.17;
  c.strokeText(text, x, y);
  c.shadowBlur = 0;
  // tebelnya huruf: ditumpuk ke bawah
  for (let d = Math.round(size * 0.075); d > 0; d--) {
    c.fillStyle = edge;
    c.strokeStyle = rim;
    c.lineWidth = size * 0.045;
    c.strokeText(text, x, y + d);
  }
  c.strokeStyle = rim;
  c.lineWidth = size * 0.05;
  c.strokeText(text, x, y);
  const g = c.createLinearGradient(0, y - size * 0.74, 0, y);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  c.fillStyle = g;
  c.fillText(text, x, y);
  // kilau di paruh atas
  c.globalAlpha = 0.45;
  c.lineWidth = size * 0.012;
  c.strokeStyle = "#ffffff";
  c.beginPath();
  c.rect(x - size * 3, y - size, size * 6, size * 0.62);
  c.clip();
  c.strokeText(text, x, y);
  c.restore();
}

/** Huruf judul mahal (cahaya dan tebelnya), jadi dilukis sekali per ukuran terus ditempel. */
let painted: { key: string; image: HTMLCanvasElement } | null = null;

function words(height: number, scale: number): HTMLCanvasElement {
  const key = `${Math.round(height)}@${scale}`;
  if (painted?.key === key) return painted.image;
  const image = document.createElement("canvas");
  image.width = Math.round(height * 2.4 * scale);
  image.height = Math.round(height * 1.2 * scale);
  const c = image.getContext("2d");
  if (!c) throw new Error("kanvas nggak didukung");
  c.scale(scale, scale);
  word(c, "DEMIT", height * 1.2, height * 0.7, height * 0.33, ["#eafffa", "#6cf0dc", "#17a8a4", "#0c6472"], "#052a34", "#8ffcec", "rgba(40,240,220,.8)");
  word(c, "CLASH", height * 1.2, height * 0.99, height * 0.33, ["#fdf4e6", "#ffd070", "#ff7a1c", "#c4310e"], "#2c0c05", "#ffb45a", "rgba(255,110,30,.8)");
  // huruf webnya bisa telat datang; jangan disimpen sebelum siap
  if (!document.fonts || document.fonts.check(`40px ${DISPLAY}`)) painted = { key, image };
  return image;
}

export function drawLogo(c: C, x: number, top: number, height: number, now: number): void {
  emblem(c, x, top + height * 0.27, height * 0.21, now);
  const scale = c.getTransform().a || 1;
  c.drawImage(words(height, scale), x - height * 1.2, top, height * 2.4, height * 1.2);
}

function diamond(c: C, x: number, y: number, r: number): void {
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + r, y);
  c.lineTo(x, y + r);
  c.lineTo(x - r, y);
  c.closePath();
}

/** Papan berbingkai emas dengan sudut terpotong. */
function plaque(c: C, x: number, y: number, w: number, h: number, colors: readonly [string, string], u: number): void {
  const cut = Math.min(16 * u, h * 0.3);
  const shape = (inset: number): void => {
    const l = x + inset;
    const r = x + w - inset;
    const t = y + inset;
    const b = y + h - inset;
    c.beginPath();
    c.moveTo(l + cut, t);
    c.lineTo(r - cut, t);
    c.lineTo(r, t + cut);
    c.lineTo(r, b - cut);
    c.lineTo(r - cut, b);
    c.lineTo(l + cut, b);
    c.lineTo(l, b - cut);
    c.lineTo(l, t + cut);
    c.closePath();
  };
  c.save();
  c.shadowColor = "rgba(0,0,0,.6)";
  c.shadowBlur = 14 * u;
  c.shadowOffsetY = 6 * u;
  shape(0);
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, colors[0]);
  g.addColorStop(1, colors[1]);
  c.fillStyle = g;
  c.fill();
  c.restore();
  const gold = c.createLinearGradient(x, y, x + w * 0.4, y + h);
  gold.addColorStop(0, "#fff0ac");
  gold.addColorStop(0.5, "#c9902a");
  gold.addColorStop(1, "#ffd964");
  c.strokeStyle = gold;
  c.lineWidth = 3.4 * u;
  shape(0);
  c.stroke();
  c.lineWidth = 1.2 * u;
  shape(6.5 * u);
  c.stroke();
  c.fillStyle = gold;
  for (const px of [x, x + w]) {
    diamond(c, px, y + h / 2, 8 * u);
    c.fill();
  }
}

function label(c: C, text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "center"): void {
  c.font = `400 ${size}px ${DISPLAY}`;
  c.textAlign = align;
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.strokeStyle = "#1c0d06";
  c.lineWidth = size * 0.2;
  c.strokeText(text, x, y);
  c.fillStyle = color;
  c.fillText(text, x, y);
}

/** Ikon garis sederhana, sama bentuknya kayak ikon tombol di game. */
const ICONS = {
  toko: "M5 9h14l-1 11H6zM9 9V7a3 3 0 0 1 6 0v2",
  jurus: "M13 3L5 14h6l-1 7 9-12h-6z",
  buku: "M12 6c-2-2-5-2-8-1v13c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1zM12 6v13",
  bareng: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-4 3-6 6-6s6 2 6 6M16 11a3 3 0 0 0 0-6M17 14c3 0 4 3 4 6",
  perang: "M4 4l11 11M20 4L9 15M13 17l4-4 3 6zM11 17l-4-4-3 6z",
} as const;

function icon(c: C, name: keyof typeof ICONS, x: number, y: number, size: number): void {
  c.save();
  c.translate(x - size / 2, y - size / 2);
  c.scale(size / 24, size / 24);
  c.lineCap = "round";
  c.lineJoin = "round";
  const path = new Path2D(ICONS[name]);
  c.strokeStyle = "#1c0d06";
  c.lineWidth = 4.6;
  c.stroke(path);
  c.strokeStyle = "#ffeeb8";
  c.lineWidth = 2;
  c.stroke(path);
  c.restore();
}

/** `u` = tinggi layar / 900. */
function startBanner(c: C, w: number, y: number, u: number, now: number): void {
  const half = 260 * u;
  const x = w / 2;
  const g = c.createLinearGradient(x - half * 1.4, 0, x + half * 1.4, 0);
  g.addColorStop(0, "rgba(20,8,4,0)");
  g.addColorStop(0.2, "rgba(30,14,6,.86)");
  g.addColorStop(0.8, "rgba(30,14,6,.86)");
  g.addColorStop(1, "rgba(20,8,4,0)");
  c.fillStyle = g;
  c.fillRect(x - half * 1.4, y - 34 * u, half * 2.8, 68 * u);
  const line = c.createLinearGradient(x - half * 1.4, 0, x + half * 1.4, 0);
  line.addColorStop(0, "rgba(255,214,110,0)");
  line.addColorStop(0.5, "rgba(255,224,140,1)");
  line.addColorStop(1, "rgba(255,214,110,0)");
  c.fillStyle = line;
  for (const dy of [-34, 32]) c.fillRect(x - half * 1.4, y + dy * u, half * 2.8, 2.4 * u);
  c.strokeStyle = "#ffd874";
  c.lineWidth = 2.4 * u;
  for (const s of [-1, 1]) {
    diamond(c, x + s * half * 0.86, y, 13 * u);
    c.stroke();
    diamond(c, x + s * half * 0.86, y, 5 * u);
    c.stroke();
  }
  c.save();
  c.globalAlpha = 0.82 + Math.sin(now * 4) * 0.18;
  label(c, "KETUK BUAT MULAI", x, y + 2 * u, 34 * u, "#ffe9ac");
  c.restore();
}

function star(c: C, x: number, y: number, r: number, on: boolean): void {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? r * 0.45 : r;
    c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  c.closePath();
  c.fillStyle = on ? "#ffd34d" : "#4a3a6a";
  c.fill();
  c.lineWidth = r * 0.18;
  c.strokeStyle = "#1c0d06";
  c.stroke();
}

function lobby(c: C, w: number, h: number, u: number): void {
  const pad = 22 * u;
  plaque(c, pad, pad, 330 * u, 92 * u, ["rgba(58,34,84,.94)", "rgba(22,10,40,.94)"], u);
  label(c, "Level 3", pad + 24 * u, pad + 33 * u, 28 * u, "#ffe39a", "left");
  for (let i = 0; i < 3; i++) star(c, pad + (160 + i * 30) * u, pad + 32 * u, 13 * u, i < 2);
  label(c, "240 poin", pad + 306 * u, pad + 33 * u, 22 * u, "#fff6e4", "right");
  label(c, "Kampung Nusantara", pad + 24 * u, pad + 66 * u, 18 * u, "#d2c6f0", "left");

  const small = [["toko", "Toko"], ["jurus", "Jurus"], ["buku", "Cara main"]] as const;
  small.forEach(([name, text], i) => {
    const x = pad + i * 128 * u;
    const y = h - pad - 108 * u;
    plaque(c, x, y, 112 * u, 108 * u, i === 0 ? ["#c98a1c", "#6a400a"] : ["#7a4a2a", "#3a2010"], u);
    icon(c, name, x + 56 * u, y + 42 * u, 46 * u);
    label(c, text, x + 56 * u, y + 84 * u, 19 * u, "#fff6e4");
  });

  const playW = 280 * u;
  const playX = w - pad - playW;
  const playY = h - pad - 146 * u;
  c.save();
  c.shadowColor = "rgba(255,120,40,.95)";
  c.shadowBlur = 34 * u;
  plaque(c, playX, playY, playW, 146 * u, ["#ee5a24", "#8a140c"], u);
  c.restore();
  plaque(c, playX, playY, playW, 146 * u, ["#ee5a24", "#8a140c"], u);
  icon(c, "perang", playX + 66 * u, playY + 73 * u, 66 * u);
  label(c, "MAIN", playX + 182 * u, playY + 60 * u, 52 * u, "#fff3c8");
  label(c, "pilih mode", playX + 182 * u, playY + 104 * u, 21 * u, "#ffd9b0");

  const pairW = 210 * u;
  const pairX = playX - pairW - 22 * u;
  const pairY = h - pad - 108 * u;
  plaque(c, pairX, pairY, pairW, 108 * u, ["#1c8a80", "#0a3a44"], u);
  icon(c, "bareng", pairX + 46 * u, pairY + 54 * u, 46 * u);
  label(c, "Main bareng", pairX + 134 * u, pairY + 42 * u, 22 * u, "#eafffa");
  label(c, "lawan temen", pairX + 134 * u, pairY + 72 * u, 16 * u, "#a8ece0");
}

export function drawTitle(c: C, w: number, h: number, now: number, mode: TitleMode): void {
  const u = Math.min(h / 900, w / 1500);
  c.save();
  const shade = c.createRadialGradient(w / 2, h * 0.5, h * 0.36, w / 2, h * 0.5, w * 0.64);
  shade.addColorStop(0, "rgba(4,6,20,0)");
  shade.addColorStop(1, "rgba(4,6,20,.6)");
  c.fillStyle = shade;
  c.fillRect(0, 0, w, h);
  if (mode === "splash") {
    drawLogo(c, w / 2, 40 * u, Math.min(630 * u, h * 0.72), now);
    startBanner(c, w, h - 82 * u, u, now);
  } else {
    drawLogo(c, w / 2, 14 * u, 400 * u, now);
    lobby(c, w, h, u);
  }
  c.restore();
}
