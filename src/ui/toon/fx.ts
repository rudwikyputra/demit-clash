/** Efek 2D: peluru, sabetan, ledakan. Semua posisi pake koordinat lapangan, diubah ke layar pas digambar. */
import type { Melee, Projectile } from "../three/fx.ts";
import type { Point } from "../three/fx.ts";

/** dari titik lapangan ke piksel; `u` = piksel per satuan tinggi */
export type Project = (p: Point) => { x: number; y: number; u: number };

interface Effect {
  born: number;
  life: number;
  draw: (c: CanvasRenderingContext2D, k: number, to: Project) => void;
}

const SHOT: Record<Projectile, { color: string; edge: string; r: number; arc: number }> = {
  batu: { color: "#b9a48a", edge: "#4a3626", r: 0.09, arc: 0.45 },
  orb: { color: "#d9b8ff", edge: "#5a2aa0", r: 0.13, arc: 0 },
  doa: { color: "#fff3b0", edge: "#c89018", r: 0.12, arc: 0 },
  bakso: { color: "#c8906a", edge: "#5a2a18", r: 0.14, arc: 0.7 },
  api: { color: "#ffb030", edge: "#c8300a", r: 0.15, arc: 0 },
  panah: { color: "#f2e2b8", edge: "#4a3018", r: 0.05, arc: 0.15 },
  es: { color: "#d8f6ff", edge: "#2a7ab0", r: 0.11, arc: 0.1 },
};

const TAU = Math.PI * 2;

function dot(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, Math.max(0.5, r), 0, TAU);
  c.fill();
}

export class FlatFx {
  private list: Effect[] = [];
  private t = 0;
  shake = 0;
  density = 1;

  clear(): void {
    this.list = [];
    this.shake = 0;
  }

  update(dt: number): void {
    this.t += dt;
    this.shake = Math.max(0, this.shake - dt * 1.4);
    this.list = this.list.filter((e) => this.t < e.born + e.life);
  }

  draw(c: CanvasRenderingContext2D, to: Project): void {
    for (const e of this.list) {
      const k = (this.t - e.born) / e.life;
      if (k < 0 || k > 1) continue;
      c.save();
      e.draw(c, k, to);
      c.restore();
    }
  }

  private add(delay: number, life: number, draw: Effect["draw"]): void {
    if (this.list.length < 260) this.list.push({ born: this.t + delay, life: Math.max(0.05, life), draw });
  }

  projectile(from: Point, to: Point, style: Projectile, life: number, delay: number, power: number, tint?: string): void {
    const look = SHOT[style];
    this.add(delay, life, (c, k, at) => {
      const at3 = (q: number): { x: number; y: number; u: number } =>
        at({ x: from.x + (to.x - from.x) * q, y: from.y + (to.y - from.y) * q + Math.sin(Math.PI * q) * look.arc, z: from.z + (to.z - from.z) * q });
      const p = at3(k);
      const r = look.r * p.u * Math.min(1.8, power);
      for (let i = 3; i >= 1; i--) {
        const back = at3(Math.max(0, k - i * 0.07));
        c.globalAlpha = 0.14 * (4 - i);
        dot(c, back.x, back.y, r * (1 - i * 0.2), tint ?? look.color);
      }
      c.globalAlpha = 1;
      if (style === "panah") {
        const back = at3(Math.max(0, k - 0.1));
        c.strokeStyle = look.edge;
        c.lineWidth = r * 1.4;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(back.x, back.y);
        c.lineTo(p.x, p.y);
        c.stroke();
        return;
      }
      dot(c, p.x, p.y, r + 1.6, look.edge);
      dot(c, p.x, p.y, r, tint ?? look.color);
      dot(c, p.x - r * 0.3, p.y - r * 0.3, r * 0.35, "#ffffff");
    });
  }

  thrust(from: Point, to: Point, color: string, power: number, delay: number): void {
    this.add(delay, 0.24, (c, k, at) => {
      const a = at(from);
      const reach = Math.sin(Math.PI * Math.min(1, k * 1.2));
      const b = at({ x: from.x + (to.x - from.x) * reach, y: from.y, z: from.z });
      c.strokeStyle = color;
      c.lineCap = "round";
      c.globalAlpha = 1 - k * k;
      c.lineWidth = a.u * 0.09 * power;
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.stroke();
      dot(c, b.x, b.y, a.u * 0.1 * power, "#ffffff");
    });
  }

  melee(from: Point, to: Point, kind: Melee, delay: number): void {
    const dir = to.x >= from.x ? 1 : -1;
    this.add(delay, 0.26, (c, k, at) => {
      const p = at(to);
      const r = p.u * (kind === "sapu" ? 0.75 : 0.42);
      c.globalAlpha = 1 - k;
      c.lineCap = "round";
      if (kind === "cakar") {
        c.strokeStyle = "#ffe2d0";
        c.lineWidth = p.u * 0.055;
        for (let i = -1; i <= 1; i++) {
          c.beginPath();
          c.moveTo(p.x - r * 0.6 * dir + i * r * 0.35, p.y - r * 0.7);
          c.lineTo(p.x + r * 0.3 * dir + i * r * 0.35, p.y - r * 0.7 + r * 1.4 * Math.min(1, k * 2.4));
          c.stroke();
        }
        return;
      }
      c.strokeStyle = kind === "tebas" ? "#eaf6ff" : "#fff0c0";
      c.lineWidth = p.u * (kind === "pukul" || kind === "gebuk" ? 0.07 : 0.11) * (1 - k * 0.6);
      const sweep = -1.9 + k * 2.6;
      c.beginPath();
      c.arc(p.x - dir * r * 0.35, p.y, r, dir > 0 ? sweep - 0.9 : Math.PI - sweep + 0.9, dir > 0 ? sweep + 0.7 : Math.PI - sweep - 0.7, dir < 0);
      c.stroke();
      if (kind === "gebuk" || kind === "pukul") {
        c.fillStyle = "#fff6d0";
        c.beginPath();
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * TAU;
          const long = (i % 2 ? 0.45 : 1) * r * (0.35 + k * 0.6);
          c.lineTo(p.x + Math.cos(a) * long, p.y + Math.sin(a) * long);
        }
        c.fill();
      }
    });
  }

  scream(from: Point, to: Point, delay: number): void {
    for (let i = 0; i < 3; i++) {
      this.add(delay + i * 0.09, 0.45, (c, k, at) => {
        const a = at({ x: from.x + (to.x - from.x) * k, y: from.y, z: from.z + (to.z - from.z) * k });
        const dir = to.x >= from.x ? 0 : Math.PI;
        c.globalAlpha = 1 - k;
        c.strokeStyle = "#ffb4dc";
        c.lineWidth = a.u * 0.06;
        c.beginPath();
        c.arc(a.x, a.y, a.u * (0.12 + k * 0.3), dir - 0.9, dir + 0.9);
        c.stroke();
      });
    }
  }

  /** cincin di lantai */
  ring(at3: Point, color: string, size: number, life: number, delay = 0): void {
    this.add(delay, life, (c, k, at) => {
      const p = at(at3);
      const r = p.u * size * 0.62 * (0.25 + 0.75 * k);
      c.globalAlpha = 1 - k;
      c.strokeStyle = color;
      c.lineWidth = p.u * 0.09 * (1 - k * 0.5);
      c.beginPath();
      c.ellipse(p.x, p.y, r, r * 0.45, 0, 0, TAU);
      c.stroke();
    });
  }

  burst(at3: Point, color: string, n: number, speed: number, size: number, gravity = 5, life = 0.5): void {
    const count = Math.max(2, Math.round(n * this.density));
    const bits = Array.from({ length: count }, () => ({ a: Math.random() * TAU, v: (0.4 + Math.random() * 0.6) * speed, up: Math.random() * speed * 0.8 }));
    this.add(0, life, (c, k, at) => {
      const t = k * life;
      c.globalAlpha = 1 - k * k;
      for (const b of bits) {
        const p = at({ x: at3.x + Math.cos(b.a) * b.v * t, y: at3.y + b.up * t - gravity * t * t * 0.5 + Math.sin(b.a) * b.v * t * 0.5, z: at3.z });
        dot(c, p.x, p.y, p.u * size * (1 - k * 0.5), color);
      }
    });
  }

  flash(at3: Point, color: string, size: number, life: number, delay = 0): void {
    this.add(delay, life, (c, k, at) => {
      const p = at(at3);
      const r = p.u * size * (0.45 + k * 0.4);
      const glow = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      glow.addColorStop(0, "#ffffff");
      glow.addColorStop(0.35, color);
      glow.addColorStop(1, "rgba(255,255,255,0)");
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = 1 - k;
      c.fillStyle = glow;
      c.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    });
  }

  plus(at3: Point): void {
    this.add(0, 0.7, (c, k, at) => {
      const p = at({ ...at3, y: at3.y + k * 0.5 });
      c.globalAlpha = 1 - k;
      c.fillStyle = "#8dffb0";
      for (const [dx, s] of [[-0.22, 1], [0.2, 0.7]] as const) {
        const w = p.u * 0.06 * s;
        c.fillRect(p.x + dx * p.u - w * 1.5, p.y - w / 2, w * 3, w);
        c.fillRect(p.x + dx * p.u - w / 2, p.y - w * 1.5, w, w * 3);
      }
    });
  }

  soul(at3: Point, color: string): void {
    this.add(0, 0.9, (c, k, at) => {
      const p = at({ ...at3, x: at3.x + Math.sin(k * 9) * 0.1, y: at3.y + 0.2 + k * 1.1 });
      c.globalAlpha = 0.85 * (1 - k);
      dot(c, p.x, p.y, p.u * 0.16, color);
      dot(c, p.x, p.y - p.u * 0.02, p.u * 0.08, "#ffffff");
    });
  }

  smoke(at3: Point, color: string): void {
    const puffs = Array.from({ length: 7 }, (_, i) => ({ a: (i / 7) * TAU, r: 0.14 + Math.random() * 0.12 }));
    this.add(0, 0.6, (c, k, at) => {
      const p = at(at3);
      c.globalAlpha = 0.75 * (1 - k);
      for (const q of puffs) dot(c, p.x + Math.cos(q.a) * p.u * 0.35 * k, p.y - p.u * 0.25 - Math.sin(q.a) * p.u * 0.2 * k - k * p.u * 0.3, p.u * q.r * (0.7 + k), color);
    });
  }

  gust(at3: Point, size: number): void {
    this.add(0, 0.5, (c, k, at) => {
      const p = at(at3);
      c.globalAlpha = 1 - k;
      c.strokeStyle = "#e8c98a";
      c.lineWidth = p.u * 0.05;
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.arc(p.x + (i - 1.5) * p.u * 0.18, p.y - p.u * 0.2 * i * 0.5, p.u * size * 0.3 * (0.5 + k), k * 6 + i, k * 6 + i + 3.2);
        c.stroke();
      }
    });
  }

  /** garis petir dari atas */
  lightning(at3: Point, life: number): void {
    this.add(0, life, (c, k, at) => {
      const p = at(at3);
      c.globalAlpha = 1 - k;
      c.strokeStyle = "#fff6a0";
      c.lineWidth = p.u * 0.09;
      c.lineJoin = "round";
      c.beginPath();
      c.moveTo(p.x, p.y - p.u * 4);
      for (let i = 1; i <= 6; i++) c.lineTo(p.x + (i === 6 ? 0 : (i % 2 ? 1 : -1) * p.u * 0.2), p.y - p.u * 4 * (1 - i / 6));
      c.stroke();
    });
    this.flash(at3, "#ffe860", 0.9, life);
  }

  arc(a: Point, b: Point, color: string): void {
    this.add(0, 0.2, (c, k, at) => {
      const p = at(a);
      const q = at(b);
      c.globalAlpha = 1 - k;
      c.strokeStyle = color;
      c.lineWidth = p.u * 0.06;
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo((p.x + q.x) / 2 + p.u * 0.15, (p.y + q.y) / 2 - p.u * 0.2);
      c.lineTo(q.x, q.y);
      c.stroke();
    });
  }

  /** ombak yang jalan dari `from` sampai `edge`, tiap baris */
  wave(from: Point, edge: number, rows: readonly number[], color: string, life: number): void {
    for (const z of rows) {
      this.add(0, life, (c, k, at) => {
        const p = at({ x: from.x + (edge - from.x) * k, y: 0.4, z });
        c.globalAlpha = 0.9 * (1 - k * k);
        c.strokeStyle = color;
        c.lineCap = "round";
        for (let i = 0; i < 3; i++) {
          c.lineWidth = p.u * (0.16 - i * 0.04);
          c.beginPath();
          c.arc(p.x - p.u * (0.3 + i * 0.28), p.y, p.u * 0.55, -1.1, 1.1);
          c.stroke();
        }
      });
    }
  }

  laser(from: Point, endX: number, color: string, delay: number): void {
    this.add(delay * 0.6, 0.45, (c, k, at) => {
      const a = at(from);
      const b = at({ ...from, x: endX });
      c.globalAlpha = 1 - k * k;
      c.lineCap = "round";
      for (const [w, tint] of [[0.34, color], [0.14, "#ffffff"]] as const) {
        c.strokeStyle = tint;
        c.lineWidth = a.u * w * (1 - k * 0.6);
        c.beginPath();
        c.moveTo(a.x, a.y);
        c.lineTo(b.x, b.y);
        c.stroke();
      }
    });
  }

  flames(points: readonly Point[]): void {
    points.forEach((q, i) => {
      this.add(i * 0.04, 0.8, (c, k, at) => {
        const p = at({ ...q, y: 0 });
        const h = p.u * 0.9 * Math.sin(Math.PI * Math.min(1, k * 1.1));
        c.globalAlpha = 0.9 * (1 - k * k);
        for (const [s, tint] of [[1, "#e8400c"], [0.62, "#ffa020"], [0.3, "#fff0a0"]] as const) {
          c.fillStyle = tint;
          c.beginPath();
          c.moveTo(p.x - p.u * 0.3 * s, p.y);
          c.quadraticCurveTo(p.x - p.u * 0.34 * s, p.y - h * 0.55 * s, p.x + Math.sin(k * 14 + i) * p.u * 0.14, p.y - h * s);
          c.quadraticCurveTo(p.x + p.u * 0.34 * s, p.y - h * 0.55 * s, p.x + p.u * 0.3 * s, p.y);
          c.fill();
        }
      });
    });
  }

  ice(points: readonly Point[], life: number): void {
    for (const q of points) {
      this.add(0, life, (c, k, at) => {
        const p = at({ ...q, y: 0 });
        const h = p.u * 0.75 * Math.min(1, k * 6);
        c.globalAlpha = 0.85 * (1 - k ** 4);
        c.fillStyle = "#c8f2ff";
        c.strokeStyle = "#3a86b8";
        c.lineWidth = 1.5;
        for (const [dx, s] of [[-0.24, 0.6], [0, 1], [0.24, 0.72]] as const) {
          c.beginPath();
          c.moveTo(p.x + (dx - 0.13) * p.u, p.y);
          c.lineTo(p.x + dx * p.u, p.y - h * s);
          c.lineTo(p.x + (dx + 0.13) * p.u, p.y);
          c.closePath();
          c.fill();
          c.stroke();
        }
      });
    }
  }

  /** benda jatuh dari langit terus meledak */
  meteor(at3: Point, delay: number): void {
    this.add(0, delay, (c, k, at) => {
      const p = at({ x: at3.x - 2 * (1 - k), y: 4.5 * (1 - k), z: at3.z });
      dot(c, p.x, p.y, p.u * 0.34, "#7a1c08");
      dot(c, p.x, p.y, p.u * 0.24, "#ffa020");
      c.globalAlpha = 0.5;
      dot(c, p.x - p.u * 0.3, p.y - p.u * 0.35, p.u * 0.18, "#ffd060");
    });
    this.blast(at3, delay);
  }

  blast(at3: Point, delay = 0): void {
    this.flash(at3, "#ff8a1f", 1.9, 0.45, delay);
    this.ring({ ...at3, y: 0.05 }, "#ffd060", 2.6, 0.45, delay);
    this.add(delay, 0.05, () => {
      this.shake = Math.max(this.shake, 0.45);
    });
  }

  nuke(at3: Point, delay: number): void {
    this.flash({ ...at3, y: 1 }, "#ff5a3a", 7, 0.9, delay * 0.8);
    this.ring({ ...at3, y: 0.05 }, "#ffd060", 9, 0.8, delay);
    this.add(delay, 1.2, (c, k, at) => {
      const p = at({ ...at3, y: 0.4 + k * 1.6 });
      c.globalAlpha = 0.85 * (1 - k);
      for (const [dx, dy, r] of [[0, 0, 1], [-0.7, 0.2, 0.7], [0.7, 0.2, 0.7], [0, -0.6, 0.75]] as const) dot(c, p.x + dx * p.u, p.y + dy * p.u, p.u * r * (0.5 + k), "#8a4a3a");
      dot(c, p.x, p.y, p.u * 0.7 * (1 - k * 0.5), "#ffb040");
    });
    this.add(delay, 0.05, () => {
      this.shake = 0.9;
    });
  }
}
