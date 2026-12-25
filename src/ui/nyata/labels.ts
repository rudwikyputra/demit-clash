/** Nama, level, dan dua batang (darah, tenaga) di atas tiap bidak; digambar di kanvas 2D. */
import type { Side } from "../../engine/types.ts";

export interface Tag {
  x: number;
  y: number;
  name: string;
  level: number;
  hp: number;
  energy: number;
  side: Side;
}

function pill(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, Math.max(h, w), h, h / 2);
  c.fill();
}

/** `u` = satuan ukuran: tinggi layar dibagi 900. */
export function drawTags(c: CanvasRenderingContext2D, tags: readonly Tag[], u: number): void {
  c.save();
  c.textBaseline = "alphabetic";
  c.lineJoin = "round";
  for (const t of tags) {
    const wide = 92 * u;
    const left = t.x - wide / 2 + 8 * u;
    c.font = `600 ${13.5 * u}px "Fredoka", system-ui, sans-serif`;
    c.textAlign = "center";
    c.strokeStyle = "rgba(10,6,4,.92)";
    c.lineWidth = 3.6 * u;
    const text = `${t.name} · Lv ${t.level}`;
    c.strokeText(text, t.x, t.y - 16 * u);
    c.fillStyle = "#fff6e4";
    c.fillText(text, t.x, t.y - 16 * u);
    pill(c, left - 2 * u, t.y - 11.5 * u, wide + 4 * u, 17 * u, "rgba(14,10,8,.86)");
    const hp = t.side === "penjaga" ? ["#ffe27a", "#e89a1c"] : ["#ff7a86", "#c81e3c"];
    const g = c.createLinearGradient(0, t.y - 9 * u, 0, t.y - 2 * u);
    g.addColorStop(0, hp[0] ?? "#fff");
    g.addColorStop(1, hp[1] ?? "#888");
    pill(c, left + 8 * u, t.y - 9 * u, (wide - 10 * u) * t.hp, 7 * u, "#000");
    c.fillStyle = g;
    c.fill();
    pill(c, left + 8 * u, t.y - 0.5 * u, (wide - 10 * u) * t.energy, 4 * u, t.side === "penjaga" ? "#46d8c4" : "#a878ff");
    // bulatan level
    c.beginPath();
    c.arc(left, t.y - 3 * u, 11.5 * u, 0, Math.PI * 2);
    c.fillStyle = t.side === "penjaga" ? "#7a4e14" : "#3c1e72";
    c.fill();
    c.lineWidth = 2 * u;
    c.strokeStyle = t.side === "penjaga" ? "#ffd36a" : "#c49aff";
    c.stroke();
    c.fillStyle = "#fff";
    c.font = `600 ${13 * u}px "Fredoka", system-ui, sans-serif`;
    c.fillText(String(t.level), left, t.y + 1.6 * u);
  }
  c.restore();
}

/** Pinggiran layar digelapin, biar mata ke tengah. */
export function vignette(c: CanvasRenderingContext2D, w: number, h: number): void {
  const g = c.createRadialGradient(w / 2, h * 0.54, h * 0.34, w / 2, h * 0.54, w * 0.62);
  g.addColorStop(0, "rgba(6,8,22,0)");
  g.addColorStop(1, "rgba(6,8,22,.62)");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}
