/**
 * Panggung kartun buat lobi dan mode Battle (nyusun dan perang), di kanvas 2D.
 * Gambar karakternya pake fungsi yang sama kayak mode Normal (`stage.ts`); di sini cuma letak dan aturannya Battle.
 */
import { type GuardKind, type Tile } from "../../engine/adventure/guards.ts";
import { TYPE_COLOR, typeOf } from "../../engine/adventure/recipes.ts";
import { type Battle, type BattleEvent, type Fighter, FREEZE_SECONDS, METEOR_FALL, TICK } from "../../engine/battle.ts";
import { type Army, type Cell, COLS, type Origin, ROWS, type Side, type UnitKind } from "../../engine/types.ts";
import { specOf } from "../../engine/units.ts";
import { damp, smooth, spring, springStep } from "../three/motion.ts";
import { growth } from "../three/clay/trim.ts";
import type { Point } from "../three/fx.ts";
import { TILE } from "../adventure/place.ts";
import { ART, BATTLE_YARD, IDLE_PX, YARDS } from "./art.ts";
import { ITEMS, TIERS } from "./item-art.ts";
import { FlatFx, type Project } from "./fx.ts";
import { DEATH_SECONDS, FUSION_COLOR, type Loan, MELEE, type Quality } from "./look.ts";
import { type Actor, armsOf, bodyArt, gearOf, load, oval, paint, palsOf, pannier, pictureOf, type Pose, posed, prop, rays, still } from "./stage.ts";

export type Tone = "ok" | "gold" | "selected" | "target" | "hover" | "range";
export interface PadMark {
  cell: Cell;
  tone: Tone;
}
/** "petak": mau naruh; "badan": mau megang karakter; "campur": kaki dan perut menang atas petak */
export type PickMode = "petak" | "badan" | "campur";

const PAD: Record<Tone, [string, number]> = {
  ok: ["#5dffa8", 0.34], gold: ["#ffd34d", 0.6], selected: ["#ffffff", 0.55], target: ["#ff5d5d", 0.5], hover: ["#ffffff", 0.75], range: ["#ff8a6a", 0.26],
};
const SIDE_COLOR: Record<Side, string> = { hantu: "#c79bff", penjaga: "#ffb347" };
/** bagian layar yang disisain buat tombol */
const SAFE = { top: 0.21, bottom: 0.19, side: 0.17 };
/** letak tanah kosong di gambar lapangan (pecahan tinggi gambar) */
const DIRT_TOP = 0.255;
/** tinggi orang dewasa dibanding tinggi petak */
const TALL = 2.05;
/** karakter lobi: tinggi orang dewasa dibanding tinggi layar */
const LOBBY_TALL = 0.3;
const TAU = Math.PI * 2;

/** tempat berdiri di lobi (pecahan layar): penjaga di kiri, hantu di kanan */
const LOBBY_SPOTS: Record<Side, readonly (readonly [number, number])[]> = {
  penjaga: [[0.25, 0.64], [0.33, 0.74], [0.41, 0.66]],
  hantu: [[0.75, 0.64], [0.67, 0.74], [0.59, 0.66]],
};

interface View extends Actor {
  side: Side;
  /** posisi di lapangan (satuan yang sama kayak mode Normal) */
  x: number;
  z: number;
  fused: boolean;
  aura: string | undefined;
  rank: number;
  hp: number;
  maxHp: number;
  shield: number;
  trail: number;
  hidden: boolean;
  stunned: boolean;
  diedAt: number;
  /** arah serangan terakhir, buat maju dikit ke sasaran */
  lungeX: number;
  lungeZ: number;
  facing: 1 | -1;
  /** tinggi gambar terakhir di layar, buat naruh bar darah */
  top: number;
}

interface FloatText {
  born: number;
  life: number;
  at: Point;
  text: string;
  color: string;
  size: number;
  drift: number;
  big: boolean;
}

type Mode = "lobi" | "susun" | "perang";

/** Satu karakter apa adanya, sebelum ditaruh di mana mana. */
function actorOf(kind: GuardKind, parts: readonly GuardKind[], phase: number): Actor & { aura: string | undefined } {
  const body = bodyArt(kind, parts);
  const last = parts.at(-1);
  return {
    art: body.art, form: body.form, kind, aura: last ? TYPE_COLOR[typeOf(last)] : undefined,
    partner: [...parts].reverse().find((k) => k !== kind && !body.drawn?.includes(k) && ITEMS[k]),
    tier: parts.length > 0 ? Math.min(3, Math.ceil(parts.length / 3)) : 0,
    walk: 0, speed: 0, phase, born: -9, attackAt: -9, style: "pukul", hitAt: -9, lift: 0, frozen: false, recoil: spring(),
  };
}

/** Semua gambar satu karakter dibaca duluan, biar gerakan pertamanya nggak bolong. */
function warmKind(art: string): void {
  for (const name of Object.keys(ART[art]?.frames ?? {})) pictureOf(art, name);
}

export class Arena {
  private c: CanvasRenderingContext2D;
  private fx = new FlatFx();
  private views = new Map<string, View>();
  private texts: FloatText[] = [];
  private marks: readonly PadMark[] = [];
  private mode: Mode = "lobi";
  private world: Origin = "nusantara";
  private flip = 1;
  private quality: Quality = "tinggi";
  private width = 1;
  private height = 1;
  private dpr = 0;
  private now = 0;
  private renderedAt = 0;
  private yard: HTMLCanvasElement | null = null;
  private yardKey = "";
  private yards = new Map<string, HTMLImageElement>();
  private burnAccum = 0;
  private impacts: number[] = [];
  private pendingBorn = new Map<string, number>();
  private loan: Loan;
  /** tampilan lagi diputar 90 derajat lewat CSS (HP dipegang tegak) */
  turned = false;
  /** pengali ketajaman gambar, diturunin kalau HP-nya keteteran */
  sharpness = 1;
  /** dipanggil pas meteor beneran nabrak tanah di layar */
  onImpact: () => void = () => {};

  constructor(host: HTMLElement, gl: HTMLCanvasElement, labels: HTMLCanvasElement) {
    this.loan = { host, gl, labels };
    const ctx = labels.getContext("2d");
    if (!ctx) throw new Error("kanvas nggak didukung");
    this.c = ctx;
    this.fx.density = 0.8;
    for (const item of [...Object.values(ITEMS), ...Object.values(TIERS)]) if (item) prop(item.url);
    this.setWorld("nusantara");
    // gambar diam semua karakter: dipake lobi dan foto buku resep, yang nggak bisa nunggu
    for (const kind of Object.keys(ART)) pictureOf(kind);
  }

  /** Kanvasnya dipinjem mode Normal; abis balik, ukurannya diitung ulang. */
  lend(): Loan {
    this.dpr = 0;
    return this.loan;
  }

  setWorld(world: Origin): void {
    this.world = world;
    this.yardArt(world);
    if (world === "nusantara") this.yardArt("battle");
  }

  setView(player: Side): void {
    this.flip = player === "penjaga" ? 1 : -1;
  }

  setQuality(quality: Quality): void {
    this.quality = quality;
    this.fx.density = quality === "tinggi" ? 0.8 : 0.35;
    this.dpr = 0;
    this.resize();
  }

  reset(): void {
    this.views.clear();
    this.fx.clear();
    this.texts = [];
    this.marks = [];
    this.impacts = [];
    this.pendingBorn.clear();
  }

  private yardArt(name: Origin | "battle"): void {
    if (this.yards.has(name)) return;
    load(name === "battle" ? BATTLE_YARD : YARDS[name]).then((img) => {
      this.yards.set(name, img);
      this.yardKey = "";
    }, () => undefined);
  }

  /* ---------------------------------------------------------------- ukuran */

  resize(): void {
    const { host, labels } = this.loan;
    const width = Math.max(120, host.clientWidth);
    const height = Math.max(120, host.clientHeight);
    const dpr = (this.quality === "tinggi" ? Math.min(2.5, window.devicePixelRatio || 1) : 1.25) * this.sharpness;
    const pw = Math.round(width * dpr);
    if (width === this.width && height === this.height && dpr === this.dpr && labels.width === pw) return;
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    labels.width = pw;
    labels.height = Math.round(height * dpr);
    this.yardKey = "";
  }

  private get cw(): number {
    return (this.width * (1 - SAFE.side * 2)) / COLS;
  }

  private get ch(): number {
    return (this.height * (1 - SAFE.top - SAFE.bottom)) / ROWS;
  }

  private project: Project = (p) => {
    const { cw, ch } = this;
    const unit = ch * 0.95;
    return { x: this.width * SAFE.side + (p.x / TILE.x + COLS / 2) * cw, y: this.height * SAFE.top + (p.z / TILE.z + ROWS / 2) * ch + ch * 0.3 - p.y * unit, u: unit };
  };

  /** Petak di aturan main ke titik lapangan; kubu pemain selalu di bawah. */
  private spot(cell: Cell, y = 0): Point {
    const col = this.flip > 0 ? cell.col : COLS - 1 - cell.col;
    const row = this.flip > 0 ? cell.row : ROWS - 1 - cell.row;
    return { x: (col - (COLS - 1) / 2) * TILE.x, y, z: (row - (ROWS - 1) / 2) * TILE.z };
  }

  /* ---------------------------------------------------------------- isi */

  private make(kind: UnitKind, mate: UnitKind | null, at: Point, rank: number, born: number): View {
    const side = specOf(kind, mate).side;
    const actor = actorOf(kind, mate ? [mate] : [], at.x * 1.9 + at.z * 0.7);
    warmKind(actor.art);
    return {
      ...actor, born, side, x: at.x, z: at.z, fused: mate !== null, rank, hp: 1, maxHp: 0, shield: 0, trail: 1,
      hidden: false, stunned: false, diedAt: 0, lungeX: 0, lungeZ: 0, facing: side === "penjaga" ? 1 : -1, top: 0,
    };
  }

  /** `ranks` = level upgrade karakter pemain, ditulis di atas kepalanya. */
  showSetup(army: Army, marks: readonly PadMark[], ranks: Partial<Record<UnitKind, number>> = {}): void {
    this.mode = "susun";
    const rankOf = (p: Army[number]): number => ((ranks[p.kind] ?? 1) + (p.mate ? (ranks[p.mate] ?? 1) : (ranks[p.kind] ?? 1))) / 2;
    const wanted = new Map(army.map((p) => [`s:${p.col},${p.row},${p.kind},${p.mate},${this.flip}`, p]));
    for (const key of [...this.views.keys()]) {
      if (!wanted.has(key)) this.views.delete(key);
    }
    for (const [key, p] of wanted) {
      let view = this.views.get(key);
      if (!view) {
        const at = this.spot(p);
        const cell = `${p.col},${p.row}`;
        view = this.make(p.kind, p.mate, at, rankOf(p), this.pendingBorn.get(cell) ?? this.now);
        this.pendingBorn.delete(cell);
        this.views.set(key, view);
        this.fx.ring({ ...at, y: 0.08 }, "#ffffff", 0.95, 0.45, 0.22);
      }
      view.rank = rankOf(p);
    }
    this.marks = marks;
  }

  /** Lobi: dua kubu mejeng berhadapan di lapangan, tanpa petak dan tulisan. */
  showLobby(cast: Army): void {
    this.mode = "lobi";
    this.marks = [];
    const seats: Record<Side, number> = { penjaga: 0, hantu: 0 };
    const wanted = new Set<string>();
    for (const p of cast) {
      const side = specOf(p.kind, p.mate).side;
      const seat = seats[side]++;
      const key = `l:${p.kind},${seat}`;
      wanted.add(key);
      if (!this.views.has(key)) this.views.set(key, this.make(p.kind, p.mate, { x: seat, y: 0, z: 0 }, 1, this.now + seat * 0.08));
    }
    for (const key of [...this.views.keys()]) {
      if (!wanted.has(key)) this.views.delete(key);
    }
  }

  showBattle(battle: Battle, alpha: number, marks: readonly PadMark[], dt: number): void {
    this.mode = "perang";
    const time = battle.time + Math.min(TICK, alpha);
    const seen = new Set<string>();
    for (const f of battle.fighters) {
      const key = `b:${f.id}`;
      let view = this.views.get(key);
      if (!view) {
        if (f.hp <= 0) continue;
        view = this.make(f.kind, f.mate, this.spot(f), f.rank, -9);
        this.views.set(key, view);
      }
      seen.add(key);
      if (f.hp <= 0) {
        view.diedAt ||= this.now;
        view.hp = 0;
        continue;
      }
      this.follow(view, f, time, dt);
    }
    // yang udah nggak ada di daftar dibuang, kecuali masih nyelesaiin gaya tumbangnya
    for (const [key, view] of [...this.views]) {
      if (!seen.has(key) && (!view.diedAt || !key.startsWith("b:"))) this.views.delete(key);
    }
    this.burnAccum += dt;
    if (this.burnAccum > 0.12) {
      this.burnAccum = 0;
      for (const f of battle.fighters) {
        const view = this.views.get(`b:${f.id}`);
        if (view && f.hp > 0 && f.nextBurn > 0 && battle.time <= f.burnUntil) {
          this.fx.burst({ x: view.x, y: 0.5 + Math.random() * 0.8, z: view.z }, "#ff7b25", 3, 0.7, 0.09, -2.5, 0.5);
        }
      }
    }
    this.marks = marks;
  }

  private follow(view: View, f: Fighter, time: number, dt: number): void {
    const to = this.spot(f);
    const progress = f.moveDur > 0 ? Math.max(0, Math.min(1, (time - f.moveStart) / f.moveDur)) : 1;
    view.hidden = progress < 1 && f.teleporting;
    view.lift = 0;
    let { x, z } = to;
    if (view.hidden) {
      view.x = x;
      view.z = z;
    } else {
      if (progress < 1) {
        const from = this.spot({ col: f.fromCol, row: f.fromRow });
        x = from.x + (to.x - from.x) * progress;
        z = from.z + (to.z - from.z) * progress;
        if (f.jumping) view.lift = Math.sin(Math.PI * progress) * 1.4;
      }
      const nx = damp(view.x, x, dt, 16);
      const nz = damp(view.z, z, dt, 16);
      const moved = Math.hypot(nx - view.x, nz - view.z);
      view.speed = damp(view.speed, dt > 0 ? moved / dt : 0, dt, 9);
      view.walk += moved * 7.5;
      if (Math.abs(x - view.x) > 0.15) view.facing = x > view.x ? 1 : -1;
      view.x = nx;
      view.z = nz;
    }
    view.frozen = time < f.frozenUntil;
    view.stunned = time < f.stunUntil;
    view.style = f.spec.style;
    view.hp = f.hp / f.maxHp;
    view.maxHp = f.maxHp;
    view.shield = f.shield > 0 && time < f.shieldUntil ? f.shield : 0;
    view.rank = f.rank;
  }

  private float(at: Point, text: string, color: string, size: number, life: number, big = false): void {
    this.texts.push({ born: this.now, life, at, text, color, size, big, drift: big ? Math.random() * 30 - 15 : 0 });
  }

  consume(events: readonly BattleEvent[], battle: Battle): void {
    for (const e of events) {
      if (e.type === "attack") {
        const view = this.views.get(`b:${e.attacker}`);
        const from = this.spot(e.from, 1);
        const to = this.spot(e.to, 0.85);
        if (view) {
          const length = Math.hypot(to.x - from.x, to.z - from.z) || 1;
          view.attackAt = this.now;
          view.style = e.style;
          view.lungeX = (to.x - from.x) / length;
          view.lungeZ = (to.z - from.z) / length;
          if (Math.abs(to.x - from.x) > 0.3) view.facing = to.x > from.x ? 1 : -1;
        }
        if (e.style === "teriak") this.fx.scream(from, to, 0.08);
        else if (e.style === "tusuk") this.fx.thrust(from, to, "#ffe9b0", 1, 0.08);
        else if (e.style === "pukul" || e.style === "sapu") this.fx.melee(from, to, e.style === "sapu" ? "sapu" : ((view && MELEE[view.kind]) ?? "pukul"), 0.08);
        else this.fx.projectile(from, to, e.style, 0.24, 0.1, 1);
      } else if (e.type === "damage") {
        const view = this.views.get(`b:${e.id}`);
        if (view) {
          view.hitAt = this.now;
          view.recoil.v -= view.facing * (e.amount >= 40 ? 2.2 : 1.2);
        }
        const big = e.amount >= 40;
        if (big) this.fx.shake = Math.max(this.fx.shake, 0.3);
        const at = this.spot(e.at, 1.6);
        this.float({ ...at, x: at.x + Math.random() * 0.5 - 0.25 }, `${e.amount}`, big ? "#ff9a2e" : "#ffffff", big ? 21 : 14, big ? 0.9 : 0.65, big);
      } else if (e.type === "heal") {
        this.fx.plus(this.spot(e.at, 1.1));
        this.float(this.spot(e.at, 1.8), `+${e.amount}`, "#4dffa0", 17, 0.85);
      } else if (e.type === "die") {
        this.fx.soul(this.spot(e.at, 0.2), SIDE_COLOR[e.side]);
      } else if (e.type === "jump") {
        const view = this.views.get(`b:${e.id}`);
        if (view) this.fx.burst({ x: view.x, y: 0.1, z: view.z }, "#cbbf9d", 12, 1.6, 0.08);
      } else if (e.type === "teleport") {
        this.fx.smoke(this.spot(e.from), "#a46ad0");
        this.fx.smoke(this.spot(e.to), "#c3173c");
      } else if (e.type === "scream") {
        this.fx.ring(this.spot(e.to, 0.1), "#ff8fc0", 1.2, 0.6);
        this.float(this.spot(e.from, 2.1), "HIHIHI!", "#ff8fc0", 15, 0.9);
      } else if (e.type === "kentongan") {
        for (let i = 0; i < 3; i++) this.fx.ring(this.spot(e.at, 0.1), "#ffd34d", 2.8, 0.65, i * 0.12);
        this.float(this.spot(e.at, 2.3), "TONG TONG!", "#ffd34d", 18, 0.9);
      } else if (e.type === "splash") {
        this.fx.burst(this.spot(e.at, 0.7), "#e0a45a", 18, 2.6, 0.08, 6);
      } else if (e.type === "dodge") {
        this.float(this.spot(e.at, 1.9), "ngeles!", "#bdeeff", 14, 0.7);
      } else if (e.type === "burn") {
        this.fx.burst(this.spot(e.at, 1), "#ffb020", 5, 0.8, 0.08, -2, 0.5);
      } else if (e.type === "steal") {
        this.fx.burst(this.spot(e.at, 1.4), "#8fe6ff", 4, 1, 0.06, -2);
      } else if (e.type === "skill") {
        this.skill(e, battle);
      }
    }
  }

  private skill(e: Extract<BattleEvent, { type: "skill" }>, battle: Battle): void {
    const at = this.spot(e.at);
    const living = battle.fighters.filter((f) => f.hp > 0);
    const shout = (text: string, color: string, point: Point = at): void => this.float({ ...point, y: 2.8 }, text, color, 24, 1.2);
    // petak sekolom yang kena: wilayah lawan, plus lawan yang udah nyebrang
    const column = (): Point[] => {
      const rows = e.side === "hantu" ? [3, 4, 5] : [0, 1, 2];
      for (const f of living) {
        if (f.col === e.at.col && f.side !== e.side && !rows.includes(f.row)) rows.push(f.row);
      }
      return rows.map((row) => this.spot({ col: e.at.col, row }));
    };
    if (e.skill === "petir") {
      this.fx.lightning(at, 0.45);
      shout("PETIR!", "#ffe45c");
    } else if (e.skill === "obat") {
      this.fx.ring({ ...at, y: 0.1 }, "#7dffb4", 2.2, 0.7);
      this.fx.plus({ ...at, y: 1 });
      shout("OBAT!", "#7dffb4");
    } else if (e.skill === "ngebut") {
      for (const f of living) if (f.side === e.side) this.fx.burst(this.spot(f, 0.3), "#ffd34d", 8, 1.4, 0.07, -3, 0.6);
      shout("NGEBUT!", "#ffd34d", this.spot({ col: 3, row: e.side === "hantu" ? 1 : 4 }));
    } else if (e.skill === "api") {
      this.fx.flames(column());
      shout("API!", "#ff9d4a");
    } else if (e.skill === "angin") {
      this.fx.gust({ x: 0, y: 0, z: at.z }, COLS * TILE.x);
      shout("ANGIN!", "#c8f4ff", { x: 0, y: 0, z: at.z });
    } else if (e.skill === "meteor") {
      this.fx.meteor(at, METEOR_FALL);
      this.impacts.push(this.now + METEOR_FALL);
      this.float({ ...at, y: 2.8 }, "METEOR!", "#ff9d6a", 24, 1.2);
    } else if (e.skill === "beku") {
      this.fx.ice(column(), FREEZE_SECONDS);
      this.fx.flash({ ...at, y: 1 }, "#8fe0ff", 4, 0.5);
      shout("BEKU!", "#bdeeff");
    } else {
      this.fx.ring({ ...at, y: 0.1 }, "#ffe27a", 2, 0.6);
      this.fx.flash({ ...at, y: 0.8 }, "#ffe27a", 2.4, 0.4);
      this.float({ ...at, y: 2.6 }, "TAMENG!", "#ffe27a", 22, 1.1);
    }
  }

  /** Efek gabung: dipanggil dari layar nyusun. */
  fusion(cell: Cell, source: Cell | null, side: Side, name: string): void {
    const at = this.spot(cell);
    const color = FUSION_COLOR[side];
    if (source) this.fx.arc({ ...this.spot(source), y: 0.8 }, { ...at, y: 0.8 }, color);
    this.fx.ring({ ...at, y: 0.08 }, color, 2.4, 0.55, 0.4);
    this.fx.ring({ ...at, y: 0.08 }, "#ffffff", 1.5, 0.4, 0.48);
    this.fx.burst({ ...at, y: 0.6 }, color, 24, 3.2, 0.1, 3, 0.8);
    this.fx.flash({ ...at, y: 0.8 }, "#ffffff", 2.4, 0.35, 0.4);
    this.float({ ...at, y: 2.6 }, "FUSION!", color, 28, 1.4);
    this.float({ ...at, y: 1.9 }, name, "#ffffff", 17, 1.8);
    // wujud barunya baru muncul pas cahayanya meledak
    for (const [key, view] of this.views) {
      if (key.startsWith(`s:${cell.col},${cell.row},`)) view.born = this.now + 0.5;
    }
    this.pendingBorn.set(`${cell.col},${cell.row}`, this.now + 0.5);
  }

  /* ---------------------------------------------------------------- gambar */

  /** `dt` 0 berarti lagi jeda. */
  render(dt: number, now: number): void {
    this.now = now;
    // efek jalan sesuai jam beneran, biar tetep pas walau HP-nya patah patah
    const elapsed = dt === 0 || !this.renderedAt ? 0 : Math.min(0.25, now - this.renderedAt);
    this.renderedAt = now;
    this.fx.update(elapsed);
    this.impacts = this.impacts.filter((at) => {
      if (now < at) return true;
      this.onImpact();
      return false;
    });
    const c = this.c;
    const shake = this.fx.shake * this.fx.shake;
    c.setTransform(1, 0, 0, 1, 0, 0);
    this.ground();
    c.setTransform(this.dpr, 0, 0, this.dpr, Math.sin(now * 71) * shake * 9 * this.dpr, Math.cos(now * 83) * shake * 6 * this.dpr);
    c.imageSmoothingQuality = this.quality === "tinggi" ? "high" : "low";
    if (this.mode === "lobi") return this.lobby();

    this.pads();
    for (const view of this.views.values()) {
      springStep(view.recoil, 0, elapsed, 170, 15);
    }
    const order = [...this.views].sort(([, a], [, b]) => a.z - b.z || a.x - b.x);
    for (const [key, view] of order) this.fighter(key, view);
    this.fx.draw(c, this.project);
    for (const [, view] of order) {
      if (view.diedAt || view.hidden || view.top === 0 || now < view.born) continue;
      this.label(view);
    }
    if (this.mode === "susun") this.banner();
    this.words();
  }

  private ground(): void {
    const { width: w, height: h, dpr } = this;
    const key = `${this.mode === "lobi" ? "lobi" : `papan${this.flip}`}|${this.world}|${w}x${h}@${dpr}|${this.yards.has(this.world)}|${this.yards.has("battle")}`;
    if (!this.yard || key !== this.yardKey) {
      const el = this.yard ?? document.createElement("canvas");
      el.width = Math.max(1, Math.round(w * dpr));
      el.height = Math.max(1, Math.round(h * dpr));
      const c = el.getContext("2d");
      if (!c) return;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.paintYard(c);
      this.yard = el;
      this.yardKey = key;
    }
    this.c.drawImage(this.yard, 0, 0);
  }

  private paintYard(c: CanvasRenderingContext2D): void {
    const { width: w, height: h, cw, ch } = this;
    const top = h * (this.mode === "lobi" ? 0.34 : SAFE.top);
    c.fillStyle = "#d99f55";
    c.fillRect(0, 0, w, h);
    // lapangan Battle: kuburan di atas, kampung di bawah; pas buat penjaga di kampung sendiri
    const battle = this.mode !== "lobi" && this.world === "nusantara" && this.flip > 0 ? this.yards.get("battle") : undefined;
    const dirt = battle ? undefined : this.yards.get(this.world);
    if (battle) {
      const scale = Math.max(w / battle.naturalWidth, h / battle.naturalHeight);
      c.drawImage(battle, (w - battle.naturalWidth * scale) / 2, (h - battle.naturalHeight * scale) / 2, battle.naturalWidth * scale, battle.naturalHeight * scale);
    }
    if (dirt) {
      // baris paling atas jatuh di tanah kosong, bukan di pagar
      const scale = Math.max(w / dirt.naturalWidth, (h - top) / ((1 - DIRT_TOP) * dirt.naturalHeight));
      const y = Math.min(0, top - DIRT_TOP * dirt.naturalHeight * scale);
      c.drawImage(dirt, (w - dirt.naturalWidth * scale) / 2, y, dirt.naturalWidth * scale, dirt.naturalHeight * scale);
    }
    if (this.mode === "lobi") return;
    const left = w * SAFE.side;
    const mine: Side = this.flip > 0 ? "penjaga" : "hantu";
    for (let row = 0; row < ROWS; row++) {
      const own = row >= ROWS / 2;
      const side: Side = own ? mine : mine === "penjaga" ? "hantu" : "penjaga";
      for (let col = 0; col < COLS; col++) {
        c.beginPath();
        c.roundRect(left + col * cw + 1.5, top + row * ch + 1.5, cw - 3, ch - 3, 6);
        c.fillStyle = (row + col) % 2 === 0 ? "rgba(255,244,214,.14)" : "rgba(110,62,20,.12)";
        c.fill();
        c.fillStyle = side === "hantu" ? "rgba(110,60,190,.16)" : "rgba(255,160,40,.1)";
        c.fill();
      }
    }
    c.strokeStyle = "rgba(255,255,255,.65)";
    c.lineWidth = 2;
    c.setLineDash([9, 7]);
    c.beginPath();
    c.moveTo(left, top + (ROWS / 2) * ch);
    c.lineTo(left + COLS * cw, top + (ROWS / 2) * ch);
    c.stroke();
    c.setLineDash([]);
  }

  private pads(): void {
    const c = this.c;
    const { cw, ch } = this;
    const pulse = 0.8 + Math.sin(this.now * 6) * 0.2;
    for (const mark of this.marks) {
      const [tint, strength] = PAD[mark.tone];
      const at = this.spot(mark.cell);
      const left = this.width * SAFE.side + (at.x / TILE.x + (COLS - 1) / 2) * cw;
      const top = this.height * SAFE.top + (at.z / TILE.z + (ROWS - 1) / 2) * ch;
      c.globalAlpha = Math.min(1, strength * pulse * 1.2);
      c.fillStyle = tint;
      c.beginPath();
      c.roundRect(left + 3, top + 3, cw - 6, ch - 6, 7);
      c.fill();
      c.globalAlpha = 1;
      if (mark.tone === "gold" || mark.tone === "selected" || mark.tone === "hover") {
        c.strokeStyle = tint;
        c.lineWidth = 2.5;
        c.stroke();
      }
    }
  }

  private lobby(): void {
    const unit = (this.height * LOBBY_TALL) / IDLE_PX;
    const views = [...this.views].map(([key, view]) => {
      const seat = Number(key.split(",")[1]);
      const [fx, fy] = LOBBY_SPOTS[view.side][seat] ?? [0.5, 0.7];
      return { view, x: this.width * fx, y: this.height * fy };
    });
    for (const { view, x, y } of views.sort((a, b) => a.y - b.y)) {
      const art = ART[view.art];
      const pic = pictureOf(view.art);
      if (!art || !pic || this.now < view.born) continue;
      const { pose } = posed(view, this.now);
      oval(this.c, x, y, this.height * 0.07, this.height * 0.018, "rgba(70,35,10,.34)");
      paint(this.c, art, pic, x, y - pose.lift * this.height * 0.09, unit, view.side === "penjaga" ? 1 : -1, pose, 0, false, 1, armsOf(view, "diam", this.now));
    }
  }

  private fighter(key: string, view: View): void {
    const art = ART[view.art];
    if (!art || view.hidden) return;
    const { cw, ch } = this;
    const foot = this.project({ x: view.x, y: 0, z: view.z });
    const size = view.fused && !view.form ? Math.min(1.22, growth(1, 3)) : 1;
    const unit = (ch * TALL * size) / IDLE_PX;
    const c = this.c;
    if (view.diedAt) {
      const age = (this.now - view.diedAt) / DEATH_SECONDS;
      if (age >= 1) {
        this.views.delete(key);
        return;
      }
      const pic = pictureOf(view.art, "kena") ?? pictureOf(view.art);
      if (!pic) return;
      const down = smooth(age / 0.45);
      const lift = Math.sin(Math.PI * Math.min(1, age / 0.45)) * 0.3;
      const fall: Pose = { ...still, turn: -down * 1.2 };
      paint(c, art, pic, foot.x - view.facing * down * 0.3 * cw, foot.y - lift * ch, unit, view.facing, fall, 0, view.frozen, 1 - smooth((age - 0.55) / 0.45));
      return;
    }
    if (this.now < view.born - 0.3) return;
    const { name, pose } = posed(view, this.now);
    const pic = pictureOf(view.art, name) ?? pictureOf(view.art);
    if (!pic) return;
    // maju dikit ke arah sasaran waktu mukul
    const swing = (this.now - view.attackAt) / 0.45;
    const lunge = swing >= 0 && swing < 1 && (view.style === "pukul" || view.style === "sapu" || view.style === "tusuk") ? Math.sin(swing * Math.PI) * 0.28 : 0;
    const x = foot.x + view.lungeX * lunge * cw;
    const ground = foot.y + view.lungeZ * lunge * ch;
    oval(c, x, ground, cw * 0.3 * size * Math.max(0.5, 1 - pose.lift * 0.4), ch * 0.13 * size, "rgba(70,35,10,.34)");
    // lingkar warna kubu di kaki, biar kawan dan lawan kebaca sekilas
    c.strokeStyle = SIDE_COLOR[view.side];
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(x, ground, cw * 0.32 * size, ch * 0.16 * size, 0, 0, TAU);
    c.stroke();
    if (view.fused) rays(c, x, ground - ch * 0.75, ch * size, view.aura ?? "#ffd34d", 0.34, this.now * 0.7 + view.phase);
    const hit = this.now - view.hitAt;
    const flash = hit >= 0 && hit < 0.12 ? 0.6 * (1 - hit / 0.12) : 0;
    // gambar jalan nggak bertangan, jadi lengannya tetep ditempel biarpun udah fusion
    const gear = [...armsOf(view, name, this.now), ...(view.fused ? gearOf(view, name) : [])];
    const feet = ground - pose.lift * ch;
    const high = paint(c, art, pic, x, feet, unit, view.facing, pose, flash, view.frozen, 1, gear);
    view.top = feet - high;
    if (view.shield > 0) {
      c.fillStyle = "rgba(255,211,77,.24)";
      c.strokeStyle = "rgba(255,242,168,.85)";
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(x, feet - high * 0.5, cw * 0.42, high * 0.62, 0, 0, TAU);
      c.fill();
      c.stroke();
    }
    if (view.stunned && !view.frozen) {
      for (let i = 0; i < 3; i++) {
        const a = this.now * 6 + (i * TAU) / 3;
        oval(c, x + Math.cos(a) * cw * 0.2, view.top + Math.sin(a) * ch * 0.1, 3, 3, "#ffe27a");
      }
    }
  }

  private write(text: string, x: number, y: number, color: string, size: number): void {
    const c = this.c;
    c.font = `400 ${size}px "Lilita One", Fredoka, system-ui, sans-serif`;
    c.textAlign = "center";
    c.lineJoin = "round";
    c.lineWidth = Math.max(3.5, size * 0.24);
    c.strokeStyle = "#160a2a";
    c.strokeText(text, x, y);
    c.fillStyle = color;
    c.fillText(text, x, y);
  }

  /** Bar darah, bintang fusion, dan level karakter di atas kepala. */
  private label(view: View): void {
    const c = this.c;
    const p = this.project({ x: view.x, y: 0, z: view.z });
    const y = view.top - 4;
    const fighting = this.mode === "perang";
    const rank = Math.round(view.rank);
    if (view.fused) this.write("★", p.x - (fighting ? 23 : 0), y + 4, "#ffd34d", fighting ? 12 : 15);
    if (rank > 1) this.write(`Lv${rank}`, p.x + (fighting ? 26 : view.fused ? 18 : 0), y + 4, "#9dffc4", 11);
    if (!fighting) return;
    const w = 30;
    const h = 4;
    view.trail = Math.max(view.hp, view.trail - 0.012);
    c.fillStyle = "#0d0620";
    c.beginPath();
    c.roundRect(p.x - w / 2 - 1.5, y - h / 2 - 1.5, w + 3, h + 3, 3);
    c.fill();
    c.fillStyle = "#fff6e0";
    c.fillRect(p.x - w / 2, y - h / 2, w * view.trail, h);
    c.fillStyle = view.side === "penjaga" ? "#ffb02e" : "#b06aff";
    c.fillRect(p.x - w / 2, y - h / 2, w * view.hp, h);
    if (view.shield > 0 && view.maxHp > 0) {
      const size = Math.min(w, (w * view.shield) / view.maxHp);
      c.fillStyle = "rgba(214,244,255,.92)";
      c.fillRect(p.x - w / 2 + Math.min(w * view.hp, w - size), y - h / 2, size, h);
    }
  }

  private banner(): void {
    const c = this.c;
    const x = this.width / 2;
    // di atas wilayah lawan, yang belum keliatan isinya
    const y = this.height * SAFE.top + this.ch * 0.9;
    const half = 190;
    const band = c.createLinearGradient(x - half, 0, x + half, 0);
    band.addColorStop(0, "rgba(18,9,42,0)");
    band.addColorStop(0.22, "rgba(18,9,42,.78)");
    band.addColorStop(0.78, "rgba(18,9,42,.78)");
    band.addColorStop(1, "rgba(18,9,42,0)");
    c.fillStyle = band;
    c.fillRect(x - half, y - 25, half * 2, 44);
    this.write("?  ?  ?  ?  ?", x, y - 5, SIDE_COLOR[this.flip > 0 ? "hantu" : "penjaga"], 17);
    this.write("Lawan juga lagi nyusun pasukan", x, y + 13, "#f7f3ff", 12);
  }

  private words(): void {
    const c = this.c;
    this.texts = this.texts.filter((t) => this.now - t.born < t.life);
    // angka biasa dulu, yang telak di paling depan
    for (const t of [...this.texts].sort((a, b) => Number(a.big) - Number(b.big))) {
      const age = (this.now - t.born) / t.life;
      const p = this.project(t.at);
      c.globalAlpha = 1 - age ** 3;
      const punch = age < 0.12 ? 0.6 + (age / 0.12) * 0.8 : 1.4 - Math.min(0.4, (age - 0.12) * 2.4);
      this.write(t.text, Math.max(46, Math.min(this.width - 46, p.x + t.drift * age)), Math.max(22, p.y - age * 26), t.color, t.size * punch);
      c.globalAlpha = 1;
    }
  }

  /* ---------------------------------------------------------------- sentuhan */

  /**
   * Petak yang dipencet (koordinat layar).
   * - "petak": mau naruh, petak kosong menang.
   * - "badan": mau megang karakter, badannya (sampai kepala) menang.
   * - "campur": lagi ada yang kepilih; kaki dan perut menang atas petak, kepala kalah.
   */
  pick(clientX: number, clientY: number, units: readonly Cell[], mode: PickMode = "petak", lift = 0): Cell | null {
    const box = this.loan.gl.getBoundingClientRect();
    // di HP tegak seluruh layar diputar 90 derajat, jadi sumbunya ditukar
    const x = this.turned ? clientY - box.top : clientX - box.left;
    const y = (this.turned ? box.right - clientX : clientY - box.top) - lift;
    if (x < 0 || y < 0 || x > this.width || y > this.height) return null;
    const { cw, ch } = this;
    let under: Cell | null = null;
    let empty: Cell | null = null;
    let torso: Cell | null = null;
    let body: Cell | null = null;
    let torsoDepth = -Infinity;
    let bodyDepth = -Infinity;
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const cell = { col, row };
        const at = this.spot(cell);
        const foot = this.project(at);
        const taken = units.some((u) => u.col === col && u.row === row);
        const left = this.width * SAFE.side + (at.x / TILE.x + (COLS - 1) / 2) * cw;
        const top = this.height * SAFE.top + (at.z / TILE.z + (ROWS - 1) / 2) * ch;
        if (x >= left && x < left + cw && y >= top && y < top + ch) {
          under = cell;
          if (!taken) empty = cell;
        }
        if (!taken || Math.abs(x - foot.x) > cw * 0.45 || y > foot.y + ch * 0.2) continue;
        if (y >= foot.y - ch * 0.95 && at.z > torsoDepth) {
          torso = cell;
          torsoDepth = at.z;
        }
        if (y >= foot.y - ch * TALL && at.z > bodyDepth) {
          body = cell;
          bodyDepth = at.z;
        }
      }
    }
    if (mode === "badan") return body ?? empty ?? under;
    if (mode === "campur") return torso ?? empty ?? body ?? under;
    return empty ?? body ?? under;
  }

  /* ---------------------------------------------------------------- foto */

  /** Foto satu petak utuh (orang, tunggangan, barang yang ikut kelebur) buat buku resep. Kosong kalau gambarnya belum kebaca. */
  figure(tile: Tile): string {
    const parts = [...tile.recipe, ...tile.herd];
    const actor = actorOf(tile.kind, parts, 0);
    const art = ART[actor.art];
    const pic = pictureOf(actor.art);
    const mount = tile.mount ? ART[tile.mount] : undefined;
    const mountPic = tile.mount ? pictureOf(tile.mount) : null;
    if (!art || !pic || (tile.mount && !mountPic)) return "";
    const out = document.createElement("canvas");
    out.width = 320;
    out.height = 352;
    const c = out.getContext("2d");
    if (!c) return "";
    const tall = mount ? art.size + mount.size * 0.6 : art.size;
    const unit = Math.min(270 / (tall * IDLE_PX), 290 / Math.max(pic.w, mountPic?.w ?? 0));
    const y = 332;
    if (parts.length > 0) rays(c, 160, y - tall * IDLE_PX * unit * 0.5, 150, actor.aura ?? "#ffd34d", 0.4, 0.3);
    oval(c, 160, y, 90, 14, "rgba(70,35,10,.3)");
    const pals = palsOf(tile.kind, parts);
    const companions = (near: boolean): void => {
      for (const pal of pals) {
        const other = ART[pal.kind];
        const otherPic = pictureOf(pal.kind);
        if (pal.z > 0 !== near || !other || !otherPic) continue;
        paint(c, other, otherPic, 160 + pal.x * 190, y + pal.z * 30, unit * pal.size, 1, still);
      }
    };
    companions(false);
    const gear = parts.length > 0 ? gearOf(actor, "diam") : armsOf(actor, "diam", 0);
    const frame = mount?.frames["diam"];
    if (mount && mountPic && frame) {
      // penunggangnya dipotong di pinggul, didudukin di sadel
      paint(c, mount, mountPic, 160, y, unit, 1, still);
      const keep = 0.62;
      const seat = y - (frame.sy ?? 0) * unit + pic.h * (1 - keep) * unit;
      paint(c, art, pic, 160 + (frame.sx ?? 0) * unit, seat, unit, 1, still, 0, false, 1, gear, keep);
      // gambar keranjang atau kakinya belum kebaca: jangan simpen potret setengah jadi
      if (!pannier(c, actor.art, 160 + (frame.sx ?? 0) * unit, y - (frame.sy ?? 0) * unit, unit, 1)) return "";
    } else paint(c, art, pic, 160, y, unit, 1, still, 0, false, 1, gear);
    companions(true);
    return out.toDataURL("image/png");
  }
}
