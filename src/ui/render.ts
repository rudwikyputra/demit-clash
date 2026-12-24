import { type Battle, type BattleEvent, type Fighter, FREEZE_SECONDS } from "../engine/battle.ts";
import type { Army, Cell, Side, UnitKind } from "../engine/types.ts";
import { UNITS } from "../engine/units.ts";
import { feet, padRadius, unitWidth, WORLD_H, WORLD_TOP, WORLD_W } from "./geometry.ts";
import { ART, type Sprites } from "./sprites.ts";

const OUTLINE = "#190d2b";
const SIDE_COLOR: Record<Side, string> = { hantu: "#c79bff", penjaga: "#ffb347" };

type Effect = { born: number; life: number } & (
  | { kind: "text"; x: number; y: number; text: string; color: string }
  | { kind: "shot"; x0: number; y0: number; x1: number; y1: number; look: "batu" | "orb" | "doa" | "teriak" }
  | { kind: "ring"; x: number; y: number; r: number; color: string }
  | { kind: "slash"; x: number; y: number; color: string }
  | { kind: "meteor"; x: number; y: number }
  | { kind: "poof"; x: number; y: number; color: string }
);

export interface PadMark {
  cell: Cell;
  tone: "ok" | "gold" | "selected" | "target";
}

const PAD_STYLE: Record<PadMark["tone"], [string, string]> = {
  ok: ["rgba(125,255,180,.38)", "#d9ffe9"],
  gold: ["rgba(255,211,77,.5)", "#fff2a8"],
  selected: ["rgba(255,255,255,.45)", "#ffffff"],
  target: ["rgba(255,111,111,.42)", "#ffd0d0"],
};

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private effects: Effect[] = [];
  private lunges = new Map<number, { born: number; dx: number; dy: number }>();
  private hitAt = new Map<number, number>();
  private diedAt = new Map<number, number>();
  private now = 0;
  private canvas: HTMLCanvasElement;
  private sprites: Sprites;

  constructor(canvas: HTMLCanvasElement, sprites: Sprites) {
    this.canvas = canvas;
    this.sprites = sprites;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("kanvas nggak didukung");
    this.ctx = ctx;
  }

  resize(cssWidth: number): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssHeight = (cssWidth * WORLD_H) / WORLD_W;
    // ngubah ukuran ngosongin kanvas, jadi jangan kalau ukurannya sama
    if (this.canvas.width === Math.round(cssWidth * dpr)) return;
    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;
    this.canvas.width = Math.round(cssWidth * dpr);
    this.canvas.height = Math.round(cssHeight * dpr);
  }

  reset(): void {
    this.effects = [];
    this.lunges.clear();
    this.hitAt.clear();
    this.diedAt.clear();
  }

  private add(effect: Effect): void {
    this.effects.push(effect);
  }

  consume(events: readonly BattleEvent[]): void {
    const born = this.now;
    for (const e of events) {
      if (e.type === "attack") {
        const a = feet(e.from);
        const b = feet(e.to);
        if (e.style === "batu" || e.style === "orb" || e.style === "doa" || e.style === "teriak") {
          this.add({ kind: "shot", look: e.style, born, life: 0.22, x0: a.x, y0: a.y - 40, x1: b.x, y1: b.y - 34 });
        } else {
          this.lunges.set(e.attacker, { born, dx: (b.x - a.x) * 0.28, dy: (b.y - a.y) * 0.28 });
          this.add({ kind: "slash", born, life: 0.18, x: b.x, y: b.y - 36, color: e.style === "sapu" ? "#ffe27a" : "#ffffff" });
        }
      } else if (e.type === "damage") {
        const p = feet(e.at);
        this.hitAt.set(e.id, born);
        this.add({ kind: "text", born, life: 0.6, x: p.x + (Math.random() * 20 - 10), y: p.y - 58, text: `${e.amount}`, color: "#ffffff" });
      } else if (e.type === "heal") {
        const p = feet(e.at);
        this.add({ kind: "text", born, life: 0.8, x: p.x, y: p.y - 62, text: `+${e.amount}`, color: "#7dffb4" });
      } else if (e.type === "die") {
        const p = feet(e.at);
        this.diedAt.set(e.id, born);
        this.add({ kind: "poof", born, life: 0.6, x: p.x, y: p.y - 30, color: SIDE_COLOR[e.side] });
      } else if (e.type === "scream") {
        const p = feet(e.from);
        const q = feet(e.to);
        this.add({ kind: "ring", born, life: 0.6, x: p.x, y: p.y - 40, r: 46, color: "#ff8fc0" });
        this.add({ kind: "ring", born: born + 0.1, life: 0.6, x: q.x, y: q.y - 36, r: 34, color: "#ff8fc0" });
      } else if (e.type === "kentongan") {
        const p = feet(e.at);
        this.add({ kind: "ring", born, life: 0.7, x: p.x, y: p.y - 20, r: 110, color: "#ffd34d" });
        this.add({ kind: "text", born, life: 0.9, x: p.x, y: p.y - 86, text: "TONG TONG!", color: "#ffd34d" });
      } else if (e.type === "steal") {
        const p = feet(e.at);
        if (Math.random() < 0.5) this.add({ kind: "text", born, life: 0.7, x: p.x, y: p.y - 70, text: "nyolong!", color: "#8fe6ff" });
      } else if (e.type === "skill") {
        const p = feet(e.at);
        if (e.skill === "meteor") this.add({ kind: "meteor", born, life: 0.55, x: p.x, y: p.y - 24 });
        const label = e.skill === "beku" ? "BEKU!" : e.skill === "tameng" ? "TAMENG!" : "METEOR!";
        this.add({ kind: "text", born, life: 1, x: p.x, y: p.y - 92, text: label, color: e.skill === "meteor" ? "#ff9d6a" : "#bdeeff" });
      }
    }
  }

  private sprite(kind: UnitKind, x: number, y: number, width: number, alpha = 1): void {
    const s = width / 200;
    this.ctx.globalAlpha = alpha;
    this.ctx.drawImage(this.sprites.units[kind], x - (100 - ART.x) * s, y - (ART.feet - ART.y) * s, ART.w * s, ART.h * s);
    this.ctx.globalAlpha = 1;
  }

  private ellipse(x: number, y: number, rx: number, ry: number, fill: string, stroke?: string): void {
    const c = this.ctx;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 2;
      c.stroke();
    }
  }

  private label(text: string, x: number, y: number, color: string, size: number): void {
    const c = this.ctx;
    c.font = `600 ${size}px Fredoka, system-ui, sans-serif`;
    c.textAlign = "center";
    c.lineWidth = 3.5;
    c.lineJoin = "round";
    c.strokeStyle = OUTLINE;
    c.strokeText(text, x, y);
    c.fillStyle = color;
    c.fillText(text, x, y);
  }

  private hpBar(x: number, y: number, ratio: number, side: Side): void {
    const c = this.ctx;
    c.fillStyle = "#12092a";
    c.fillRect(x - 21, y, 42, 7);
    c.fillStyle = SIDE_COLOR[side];
    c.fillRect(x - 19.5, y + 1.5, 39 * ratio, 4);
  }

  private background(now: number, marks: readonly PadMark[]): void {
    const c = this.ctx;
    this.now = now;
    const scale = this.canvas.width / WORLD_W;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.sprites.scenery, 0, 0, this.canvas.width, this.canvas.height);
    c.setTransform(scale, 0, 0, scale, 0, -WORLD_TOP * scale);
    for (let i = 0; i < 12; i++) {
      const x = 30 + ((i * 97) % 330) + Math.sin(now * 0.8 + i) * 12;
      const y = 150 + ((i * 131) % 400) + Math.cos(now * 0.6 + i * 2) * 14;
      this.ellipse(x, y, 4.5, 4.5, "rgba(216,255,138,.18)");
      this.ellipse(x, y, 1.6, 1.6, "#efffb0");
    }
    for (const mark of marks) {
      const p = feet(mark.cell);
      const rx = padRadius(mark.cell.row);
      const [fill, stroke] = PAD_STYLE[mark.tone];
      const pulse = 1 + Math.sin(now * 6) * 0.04;
      this.ellipse(p.x, p.y - 3, rx * pulse, rx * 0.4 * pulse, fill, stroke);
    }
  }

  /** Layar nyusun pasukan: pasukan sendiri keliatan, lawan masih disembunyiin. */
  drawSetup(now: number, army: Army, player: Side, marks: readonly PadMark[]): void {
    this.background(now, marks);
    for (const p of [...army].sort((a, b) => a.row - b.row)) {
      const at = feet(p);
      const w = unitWidth(p.kind, p.row);
      this.sprite(p.kind, at.x, at.y + Math.sin(now * 3 + p.col * 1.7 + p.row) * 1.6, w);
    }
    // digambar belakangan biar nggak ketutup karakter di depannya
    for (const p of army) {
      if (UNITS[p.kind].slots !== 2) continue;
      const at = feet(p);
      this.label("2 slot", at.x + unitWidth(p.kind, p.row) * 0.32, at.y, "#ffd34d", 11);
    }
    const y = player === "penjaga" ? 230 : 476;
    this.ctx.fillStyle = "rgba(18,9,42,.55)";
    this.ctx.fillRect(0, y - 44, WORLD_W, 66);
    this.label("?  ?  ?  ?  ?", 195, y - 12, SIDE_COLOR[player === "penjaga" ? "hantu" : "penjaga"], 22);
    this.label("Lawan juga lagi nyusun pasukan", 195, y + 12, "#f7f3ff", 13);
    this.drawEffects();
  }

  private position(battle: Battle, f: Fighter): { x: number; y: number; lift: number } {
    const to = feet(f);
    const t = f.moveDur > 0 ? Math.min(1, (battle.time - f.moveStart) / f.moveDur) : 1;
    if (t >= 1) return { x: to.x, y: to.y, lift: 0 };
    const from = feet({ col: f.fromCol, row: f.fromRow });
    return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, lift: f.jumping ? Math.sin(Math.PI * t) * 66 : Math.abs(Math.sin(Math.PI * t * 2)) * 5 };
  }

  drawBattle(now: number, battle: Battle, marks: readonly PadMark[]): void {
    this.background(now, marks);
    const c = this.ctx;
    const list = battle.fighters.map((f) => ({ f, ...this.position(battle, f) })).sort((a, b) => a.y - b.y);
    for (const { f, x, y, lift } of list) {
      const w = unitWidth(f.kind, f.row);
      if (f.hp <= 0) {
        const age = now - (this.diedAt.get(f.id) ?? now - 1);
        if (age < 0.45) this.sprite(f.kind, x, y - age * 40, w, 1 - age / 0.45);
        continue;
      }
      const frozen = battle.time < f.frozenUntil;
      const stunned = battle.time < f.stunUntil;
      let dx = 0;
      let dy = frozen || stunned ? 0 : Math.sin(now * 3 + f.id * 1.3) * 1.6;
      const lunge = this.lunges.get(f.id);
      if (lunge && now - lunge.born < 0.22) {
        const k = Math.sin((Math.PI * (now - lunge.born)) / 0.22);
        dx += lunge.dx * k;
        dy += lunge.dy * k;
      }
      const hit = now - (this.hitAt.get(f.id) ?? -1);
      if (hit < 0.14) dx += Math.sin(hit * 140) * 3;
      if (lift > 0) this.ellipse(x, y, w * 0.24, w * 0.07, "rgba(5,2,13,.35)");
      this.sprite(f.kind, x + dx, y + dy - lift, w);
      const top = y - lift - w * 0.99;
      this.hpBar(x, top - 8, f.hp / f.maxHp, f.side);
      if (frozen) {
        const left = (f.frozenUntil - battle.time) / FREEZE_SECONDS;
        c.globalAlpha = 0.35 + 0.3 * left;
        this.ellipse(x, y - w * 0.45, w * 0.46, w * 0.55, "#bdeeff", "#eafcff");
        c.globalAlpha = 1;
        this.label("beku", x, y - 4, "#dff8ff", 11);
      } else if (stunned) {
        for (let i = 0; i < 3; i++) {
          const a = now * 7 + (i * Math.PI * 2) / 3;
          this.label("★", x + Math.cos(a) * 18, top + 6 + Math.sin(a) * 6, "#ffe27a", 13);
        }
      }
      if (f.shield > 0 && battle.time < f.shieldUntil) this.ellipse(x, y - w * 0.45, w * 0.52, w * 0.6, "rgba(255,211,77,.18)", "#ffe27a");
    }
    this.drawEffects();
  }

  private drawEffects(): void {
    const c = this.ctx;
    this.effects = this.effects.filter((e) => this.now - e.born < e.life);
    for (const e of this.effects) {
      const t = (this.now - e.born) / e.life;
      if (t < 0) continue;
      c.globalAlpha = e.kind === "text" || e.kind === "ring" || e.kind === "poof" ? 1 - t * t : 1;
      if (e.kind === "text") {
        this.label(e.text, e.x, e.y - t * 18, e.color, e.text.length > 4 ? 16 : 14);
      } else if (e.kind === "ring") {
        c.beginPath();
        c.ellipse(e.x, e.y, e.r * t, e.r * t * 0.6, 0, 0, Math.PI * 2);
        c.strokeStyle = e.color;
        c.lineWidth = 4;
        c.stroke();
      } else if (e.kind === "slash") {
        c.beginPath();
        c.arc(e.x, e.y, 18, -2.4 + t * 2, -0.6 + t * 2);
        c.strokeStyle = e.color;
        c.lineWidth = 5 * (1 - t);
        c.stroke();
      } else if (e.kind === "shot") {
        const x = e.x0 + (e.x1 - e.x0) * t;
        const arc = e.look === "batu" ? Math.sin(Math.PI * t) * 40 : 0;
        const y = e.y0 + (e.y1 - e.y0) * t - arc;
        const color = { batu: "#aab2c8", orb: "#5fd8ff", doa: "#7dffb4", teriak: "#ff8fc0" }[e.look];
        this.ellipse(x, y, 6, 6, color, OUTLINE);
      } else if (e.kind === "meteor") {
        if (t < 0.6) {
          const k = 1 - t / 0.6;
          this.ellipse(e.x + k * 90, e.y - k * 190, 15, 15, "#ff7b39", OUTLINE);
          this.ellipse(e.x + k * 104, e.y - k * 218, 9, 9, "#ffd166");
        } else {
          const k = (t - 0.6) / 0.4;
          c.globalAlpha = 1 - k;
          this.ellipse(e.x, e.y + 10, 40 + k * 70, 20 + k * 36, "#ffb347", "#fff0a0");
        }
      } else {
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2;
          this.ellipse(e.x + Math.cos(a) * t * 34, e.y + Math.sin(a) * t * 22 - t * 24, 6 * (1 - t) + 1, 6 * (1 - t) + 1, e.color);
        }
      }
      c.globalAlpha = 1;
    }
  }
}
