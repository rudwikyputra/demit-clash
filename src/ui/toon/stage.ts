/**
 * Penampil 2D gaya kartun detail (pratinjau): lapangan dan karakter dari gambar lembar model, di kanvas 2D.
 * Layar (`adventure/screen.ts`) ngasih keadaan perang tiap gambar; di sini cuma digambar.
 */
import { type GuardKind, isBoost, isMount, isProducer, isTrap, shortOf, type TrapKind } from "../../engine/adventure/guards.ts";
import { type BlastKind, BLASTS } from "../../engine/adventure/blasts.ts";
import { TYPE_COLOR, typeOf, type ReactionId } from "../../engine/adventure/recipes.ts";
import type { Level } from "../../engine/adventure/levels.ts";
import { BREACH_X, type Fighter, LANES, lit, type Siege, type SiegeEvent, type Spot, TICK, TILES } from "../../engine/adventure/siege.ts";
import type { Side } from "../../engine/types.ts";
import { type AttackStyle } from "../../engine/units.ts";
import type { Melee, Point, Projectile } from "../three/fx.ts";
import { damp, drop as dropIn, smooth, type Spring, spring, springStep } from "../three/motion.ts";
import { growth } from "../three/clay/trim.ts";
import { RESCUE_AT, TILE, xOf, YARD, zOf } from "../adventure/place.ts";
import {
  BLAST_COLOR, BOOST_COLOR, DEATH_SECONDS, FUSION_COLOR, type Ghost, type Loan, type Mark, MARK, MELEE, POWER_COLOR, type Quality, REACT_COLOR, REACT_WORD, THRUST, TIER_COLOR,
} from "./look.ts";
import { FlatFx, type Project } from "./fx.ts";
import { ANCHORS } from "./anchors.ts";
import { GEAR, TIER_GEAR, type Slot } from "./gear.ts";
import { ITEMS, TIERS, type ItemArt } from "./item-art.ts";
import { ART, type Art, IDLE_PX, KERANDA_ART, KERANJANG_ART, YARDS } from "./art.ts";
import { UI } from "./ui-art.ts";

interface Plan { w: number; h: number; left: number; top: number; cw: number; ch: number }

/** bagian layar yang disisain buat tombol */
const SAFE = { top: 0.17, bottom: 0.2, left: 0.17, right: 0.055 };
/** letak tanah kosong di gambar lapangan (pecahan tinggi gambar) */
const DIRT_TOP = 0.255;
/** tinggi orang dewasa dibanding tinggi petak */
const TALL = 1.75;
const BOSS_SIZE = 1.45;
/** badan musuh gabungan digedein segini per isian */
const FUSED_SIZE = 0.16;
/** dua badan muter jadi satu selama ini, baru yang baru muncul */
const MERGE_SECONDS = 0.8;
/** pasangan yang udah punya gambar gabungan sendiri: semua aset bernama `fusi_<a>_<b>` (lihat pack.py) */
const FUSED_ART: readonly { art: string; pair: readonly [string, string] }[] = Object.keys(ART).flatMap((art) => {
  const [head, a, b] = art.split("_");
  return head === "fusi" && a && b ? [{ art, pair: [a, b] as const }] : [];
});
/** gambar gabungan yang cocok sama isi badannya; pasangan kembar butuh dua */
const fusedArt = (parts: readonly string[]): (typeof FUSED_ART)[number] | undefined =>
  FUSED_ART.find(({ pair }) => pair.every((k) => parts.filter((p) => p === k).length >= pair.filter((p) => p === k).length));
/**
 * Gambar badan yang dipake. Urutannya: wujud Legenda (fusion 4 ke atas), gambar resep bernama, wujud Jagoan
 * (fusion 1 sampe 3), terus badan asli. Wujud itu aset `wujud_<jenis>_<jagoan|legenda>`, nongol begitu lembarnya dipasang.
 */
export function bodyArt(kind: string, parts: readonly string[]): { art: string; form: boolean; drawn: readonly string[] | undefined } {
  const legenda = `wujud_${kind}_legenda`;
  if (parts.length >= 4 && ART[legenda]) return { art: legenda, form: true, drawn: undefined };
  const named = fusedArt([kind, ...parts]);
  if (named) return { art: named.art, form: false, drawn: named.pair };
  const jagoan = `wujud_${kind}_jagoan`;
  if (parts.length >= 1 && ART[jagoan]) return { art: jagoan, form: true, drawn: undefined };
  return { art: kind, form: false, drawn: undefined };
}

/** lama satu gerakan nyerang */
export const SWING_SECONDS = 0.62;
/** jarak tempuh per gambar langkah, dalam satuan `view.walk` */
const STEP = 0.9;
/** hantu yang nggak napak: badannya ngambang, lengannya ngegapai ke depan */
export const FLOATERS: readonly GuardKind[] = ["kunti", "sundel", "yuki", "banas", "garuda", "gagak", "kuyang", "halimun"];
/** yang terbang: sayap, rambut, atau kabutnya tetep gerak biarpun diem di petak */
export const FLYERS: readonly GuardKind[] = ["garuda", "gagak", "kuyang", "halimun"];
/** bagian badan penunggang yang keliatan (dari atas); sisanya ketutup pelana */
const SADDLED = 0.62;
/** lebar keranjang pelana buat penunggang seukuran orang dewasa, piksel berkas */
const PANNIER = 100;
/** lama gambar jebakan lagi kena ditampilin */
const SPRUNG_SECONDS = 0.8;
/** Mbok Jamu nuang racikan lebih santai */
const POUR_SECONDS = 1.7;
const TAU = Math.PI * 2;

/** Satu gambar siap tempel: aslinya, siluet putih buat kedip kena pukul, dan siluet es. */
export interface Picture {
  img: CanvasImageSource;
  w: number;
  h: number;
  ax: number;
  /** dibikin pas pertama kepake: karakternya puluhan, kalau disiapin semua HP bisa kehabisan memori */
  readonly white: HTMLCanvasElement;
  readonly ice: HTMLCanvasElement;
}

export interface Pose {
  lean: number;
  squash: number;
  turn: number;
  /** geser dari petaknya, pecahan lebar petak (positif = ke depan) */
  reach: number;
  /** naik dari tanah, pecahan tinggi petak */
  lift: number;
}

export const still: Pose = { lean: 0, squash: 0, turn: 0, reach: 0, lift: 0 };

/** satu barang yang nempel di badan, dalam piksel gambar pose-nya */
export interface Piece {
  img: CanvasImageSource;
  x: number;
  y: number;
  w: number;
  h: number;
  turn: number;
  behind: boolean;
  /** titik putarnya di dalam gambar; kosong = tengah */
  pivot?: readonly [number, number];
}

interface Merge {
  id: number;
  at: number;
  x: number;
  z: number;
  from: readonly [string, string];
  name: string;
  popped: boolean;
}

/** bekal hasil lebur yang nongol kecil di sebelah badan */
export interface Pal {
  kind: GuardKind;
  x: number;
  z: number;
  size: number;
}

/** Jebakan, penguat, atau tunggangan yang ikut kelebur di badan orang (sama kayak di tampilan 3D). */
export function palsOf(kind: GuardKind, recipe: readonly GuardKind[]): Pal[] {
  if (isTrap(kind) || isBoost(kind)) return [];
  const extras = [...new Set(recipe.filter((k) => k !== kind && (isTrap(k) || isBoost(k) || (isMount(k) && !isMount(kind)))))].slice(0, 3);
  const spots = [[0.34, 0.36], [0.22, -0.34], [-0.42, 0.3]] as const;
  return extras.map((extra, i) => {
    const [x, z] = spots[i] ?? spots[0];
    return isMount(extra) ? { kind: extra, x: -0.42, z, size: 0.62 } : { kind: extra, x, z, size: 0.72 };
  });
}

/** gambar yang diwarnain ulang, buat barang sisi hantu yang belum punya art sendiri */
const tints = new Map<string, HTMLCanvasElement>();
export function tinted(url: string, color: string): HTMLCanvasElement | null {
  const key = `${url.length}-${url.slice(-32)}-${color}`;
  const known = tints.get(key);
  if (known) return known;
  const img = prop(url);
  if (!img) return null;
  const made = canvas(img.naturalWidth, img.naturalHeight);
  made.c.drawImage(img, 0, 0);
  made.c.globalCompositeOperation = "multiply";
  made.c.fillStyle = color;
  made.c.fillRect(0, 0, img.naturalWidth, img.naturalHeight);
  made.c.globalCompositeOperation = "destination-in";
  made.c.drawImage(img, 0, 0);
  tints.set(key, made.canvas);
  return made.canvas;
}

/** yang dibutuhin buat milih gambar dan gerak satu karakter; dipake panggung adventure dan arena battle */
export interface Actor {
  art: string;
  kind: GuardKind;
  form: boolean;
  partner: string | undefined;
  tier: number;
  walk: number;
  speed: number;
  phase: number;
  born: number;
  attackAt: number;
  style: AttackStyle;
  hitAt: number;
  lift: number;
  frozen: boolean;
  recoil: Spring;
}

interface View extends Actor {
  /** warna aura dari pasangan yang paling baru dilebur */
  aura: string | undefined;
  /** hasil fusion yang baru nongol: waktu dia "meletus" keluar */
  popAt: number;
  id: number;
  team: "guard" | "raider";
  x: number;
  z: number;
  diedAt: number;
  role: "orang" | "tunggangan" | "jebakan" | "penguat";
  mount: { kind: GuardKind; attackAt: number } | null;
  pals: readonly Pal[];
  /** musuh di petak gelap: bar darahnya nggak keliatan */
  unseen: boolean;
  fusions: number;
  armed: boolean;
  stunned: boolean;
  trail: number;
  hp: number;
  boss: boolean;
  /** tinggi gambar terakhir di layar (piksel), buat naruh bar darah */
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
}

function canvas(w: number, h: number): { canvas: HTMLCanvasElement; c: CanvasRenderingContext2D } {
  const el = document.createElement("canvas");
  el.width = Math.max(1, Math.round(w));
  el.height = Math.max(1, Math.round(h));
  const c = el.getContext("2d");
  if (!c) throw new Error("kanvas nggak didukung");
  return { canvas: el, c };
}

function silhouette(img: CanvasImageSource, w: number, h: number, color: string): HTMLCanvasElement {
  const out = canvas(w, h);
  out.c.drawImage(img, 0, 0, w, h);
  out.c.globalCompositeOperation = "source-in";
  out.c.fillStyle = color;
  out.c.fillRect(0, 0, w, h);
  return out.canvas;
}

export function load(url: string): Promise<HTMLImageElement> {
  return new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error("gambar nggak kebaca"));
    img.src = url;
  });
}

const pictures = new Map<string, Picture | null>();

/** `null` sebentar selagi gambarnya dibaca, atau kalau memang belum ada gambarnya. */
export function pictureOf(kind: string, name = "diam"): Picture | null {
  const frame = ART[kind]?.frames[name];
  if (!frame) return null;
  const known = pictures.get(frame.url);
  if (known !== undefined) return known;
  pictures.set(frame.url, null);
  load(frame.url).then(
    (img) => {
      let white: HTMLCanvasElement | undefined;
      let ice: HTMLCanvasElement | undefined;
      pictures.set(frame.url, {
        img, w: frame.w, h: frame.h, ax: frame.ax,
        get white() { return (white ??= silhouette(img, frame.w, frame.h, "#ffffff")); },
        get ice() { return (ice ??= silhouette(img, frame.w, frame.h, "#9fe4ff")); },
      });
    },
    () => pictures.delete(frame.url),
  );
  return null;
}

/** halaman per dunia, dibaca pas pertama dipake */
const yards = new Map<string, HTMLImageElement>();

/** gambar lepas (gerobak, tetes jamu); `null` selagi dibaca */
const props = new Map<string, HTMLImageElement | null>();
export function prop(url: string): HTMLImageElement | null {
  const known = props.get(url);
  if (known !== undefined) return known;
  props.set(url, null);
  load(url).then((img) => props.set(url, img), () => props.delete(url));
  return null;
}

export function oval(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, TAU);
  c.fill();
}

/** sinar muter di belakang badan hasil fusion */
export function rays(c: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, alpha: number, spin: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(spin);
  const glow = c.createRadialGradient(0, 0, radius * 0.1, 0, 0, radius);
  glow.addColorStop(0, color);
  glow.addColorStop(1, "rgba(255,210,80,0)");
  c.fillStyle = glow;
  c.globalAlpha = alpha;
  c.beginPath();
  c.arc(0, 0, radius * 0.62, 0, TAU);
  c.fill();
  for (let i = 0; i < 10; i++) {
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, radius, (i / 10) * TAU, ((i + 0.42) / 10) * TAU);
    c.closePath();
    c.fill();
  }
  c.restore();
}

/** Gambar yang dipake sekarang, plus gerak halus seluruh badan. */
export function posed(view: Actor, now: number): { name: string; pose: Pose } {
  const t = view.frozen ? 0 : now + view.phase;
  const pose: Pose = { lean: 0, squash: view.frozen ? 0 : Math.sin(t * 2.6) * 0.012, turn: 0, reach: view.recoil.x * 0.5, lift: view.lift };
  let name = "diam";
  const hopper = view.kind === "pocong";
  const pour = isProducer(view.kind);
  const age = view.frozen ? 9 : (now - view.attackAt) / (pour ? POUR_SECONDS : SWING_SECONDS);
  const hit = now - view.hitAt;
  if (view.lift > 0.05 && hopper) name = "terbang";
  else if (age >= 0 && age < 1) {
    name = age < (pour ? 0.34 : 0.18) ? "angkat" : age < (pour ? 0.7 : 0.66) ? "pukul" : "balik";
    const melee = view.style === "pukul" || view.style === "sapu" || view.style === "tusuk";
    if (melee && !pour) pose.reach += name === "pukul" ? Math.sin(((age - 0.18) / 0.48) * Math.PI) * 0.22 : 0;
    if (name === "pukul") pose.squash -= 0.02;
  } else if (hit >= 0 && hit < 0.22) name = "kena";
  else if (!view.frozen && view.speed > 0.05 && hopper) {
    // pocong lompat-lompat: jongkok, lepas landas, melayang, mendarat
    const k = (view.walk / TAU) % 1;
    name = k < 0.18 ? "jongkok" : k < 0.36 ? "lepas" : k < 0.74 ? "terbang" : k < 0.9 ? "darat" : "diam";
    if (k >= 0.18 && k < 0.74) pose.lift += Math.sin(((k - 0.18) / 0.56) * Math.PI) * 0.34;
  } else if (!view.frozen && ART[view.art]?.frames["k0"] && (view.speed > 0.05 || view.kind === "banas" || FLYERS.includes(view.kind))) {
    // banaspati apinya nari terus, jadi gambarnya gonta-ganti biarpun lagi diem
    name = `k${Math.floor(view.kind === "banas" || FLYERS.includes(view.kind) ? t * 7 : view.walk / STEP) % 4}`;
    if (!FLOATERS.includes(view.kind)) pose.lift += Math.abs(Math.sin((view.walk / STEP) * (Math.PI / 4))) * 0.03;
  } else if (!view.frozen && view.speed > 0.05) {
    pose.lift += Math.abs(Math.sin(view.walk)) * 0.07;
    pose.turn = Math.sin(view.walk) * 0.05;
  }
  if (FLOATERS.includes(view.kind)) {
    pose.lift += 0.14 + (view.frozen ? 0 : Math.sin(t * 2.2) * 0.05);
    pose.turn = 0;
  }
  const born = dropIn(now - view.born);
  pose.lift += born.height * 1.8;
  pose.squash += born.squash * 0.24;
  pose.squash += hit >= 0 && hit < 0.2 ? Math.sin((Math.PI * hit) / 0.2) * 0.07 : 0;
  return { name, pose };
}

/**
 * Gambar satu karakter berpijak di (x, y). `unit` = piksel layar per piksel berkas.
 * Balikin tinggi gambar diamnya di layar, buat naruh bar darah.
 */
export function paint(c: CanvasRenderingContext2D, art: Art, pic: Picture, x: number, y: number, unit: number, facing: 1 | -1, pose: Pose, flash = 0, ice = false, alpha = 1, gear: readonly Piece[] = [], keep = 1): number {
  c.save();
  c.translate(x, y);
  c.rotate(pose.turn * facing);
  c.scale(facing * unit * (1 + pose.squash * 0.7), unit * (1 - pose.squash));
  if (pose.lean) c.transform(1, 0, -pose.lean, 1, 0, 0);
  const pieces = (behind: boolean): void => {
    for (const g of gear) {
      if (g.behind !== behind) continue;
      c.save();
      c.globalAlpha = alpha;
      c.translate(g.x, -g.y);
      c.rotate(g.turn);
      c.drawImage(g.img, -(g.pivot?.[0] ?? g.w / 2), -(g.pivot?.[1] ?? g.h / 2), g.w, g.h);
      c.restore();
    }
  };
  pieces(true);
  const layer = (img: CanvasImageSource, strength: number): void => {
    c.globalAlpha = alpha * strength;
    c.drawImage(img, -pic.ax, -pic.h, pic.w, pic.h);
  };
  if (keep < 1) {
    // penunggang: potong di pinggul, pinggirnya melengkung biar nggak kayak digunting lurus
    const edge = -pic.h * (1 - keep);
    c.save();
    c.beginPath();
    c.moveTo(-2000, -2000);
    c.lineTo(2000, -2000);
    c.lineTo(2000, edge - 14);
    c.lineTo(pic.w * 0.3, edge - 14);
    c.quadraticCurveTo(0, edge + 22, -pic.w * 0.3, edge - 14);
    c.lineTo(-2000, edge - 14);
    c.closePath();
    c.clip();
  }
  layer(pic.img, 1);
  if (flash > 0) layer(pic.white, flash);
  if (ice) layer(pic.ice, 0.6);
  if (keep < 1) c.restore();
  pieces(false);
  c.restore();
  return art.size * IDLE_PX * unit * (1 - pose.squash);
}

/**
 * Keranjang pelana di sisi deket tunggangan, nutupin potongan pinggul penunggang, plus kakinya yang nongol di bawahnya
 * agak ke depan. (x, y) = titik sadel di layar. Balikin `false` selagi gambarnya belum kebaca.
 */
export function pannier(c: CanvasRenderingContext2D, rider: string, x: number, y: number, unit: number, facing: 1 | -1, flash = 0, ice = false, alpha = 1): boolean {
  const art = ART[rider];
  const basket = prop(KERANJANG_ART.url);
  const foot = art?.frames["kaki"] ? pictureOf(rider, "kaki") : null;
  const wide = PANNIER * Math.min(1.2, Math.max(0.8, art?.size ?? 1)) * unit;
  const high = (wide * KERANJANG_ART.h) / KERANJANG_ART.w;
  const top = y - 12 * unit;
  // kakinya digambar duluan: pergelangannya ketutup keranjang
  if (art && foot) paint(c, art, foot, x + facing * wide * 0.2, top + high + foot.h * 0.66 * unit, unit, facing, still, flash, ice, alpha);
  if (basket) {
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, top);
    c.scale(facing, 1);
    c.drawImage(basket, -wide / 2, 0, wide, high);
    c.restore();
  }
  return !!basket && (!art?.frames["kaki"] || !!foot);
}

/** Lengan lepas buat gambar jalan: yang pegang senjata di depan badan, satunya di belakang, ayunannya berlawanan. */
export function armsOf(view: Actor, pose: string, now: number): Piece[] {
  const frame = ART[view.art]?.frames[pose];
  if (frame?.sx === undefined || frame.sy === undefined) return [];
  const t = view.frozen ? 0 : now + view.phase;
  // satu ayunan penuh = delapan gambar langkah, biar tangannya nggak kayak baling-baling
  const swing = Math.cos((view.walk / STEP) * (Math.PI / 4)) * 0.42;
  const floating = FLOATERS.includes(view.kind);
  const pieces: Piece[] = [];
  for (const [name, sign] of [["lengan", -1], ["lenganB", 1]] as const) {
    const art = ART[view.art]?.frames[name];
    const pic = pictureOf(view.art, name);
    if (!art || !pic) continue;
    const turn = floating ? -1.05 + Math.sin(t * 2 + sign) * 0.14 : swing * sign;
    pieces.push({ img: pic.img, x: frame.sx, y: frame.sy, w: art.w, h: art.h, turn, behind: name === "lengan", pivot: [art.ax, art.ay ?? 0] });
  }
  return pieces;
}

/** Satu barang khas pasangan terakhir plus satu lapisan tingkat, ditaruh di titik tempel pose yang lagi dipake. */
export function gearOf(view: Actor, pose: string): Piece[] {
  // gambar gabungan yang belum dititik sendiri numpang titik badan aslinya
  const own = ANCHORS[view.art];
  const body = own ?? ANCHORS[view.kind];
  if (!body) return [];
  // titiknya diukur waktu gambar orang dewasa setinggi 300 piksel
  const scale = (IDLE_PX / 300) * (own ? 1 : (ART[view.art]?.size ?? 1) / (ART[view.kind]?.size ?? 1));
  const [hx, hy, cx, cy, wx, wy, tilt] = body.at[pose] ?? body.at.diam;
  const base = { head: [hx, hy], chest: [cx, cy], waist: [wx, wy] } as const;
  const lean = (-tilt * Math.PI) / 180;
  const pieces: Piece[] = [];
  const add = (art: ItemArt | undefined, slot: Slot): void => {
    const img = art && prop(art.url);
    if (!art || !img) return;
    const [px, py] = base[slot.at];
    const w = slot.w * body.head * scale;
    pieces.push({ img, x: (px + slot.dx * body.head) * scale, y: (py + slot.dy * body.head) * scale, w, h: (w * art.h) / art.w, behind: slot.behind === true, turn: slot.at === "head" ? lean : 0 });
  };
  const partner = view.partner;
  if (partner) add(ITEMS[partner], GEAR[partner] ?? { at: "waist", dx: -0.4, dy: 0, w: 0.9 });
  // gambar gabungan udah keliatan naik sendiri; bantalan bahu tingkat 1 di atasnya malah ngambang
  const drawn = !own && view.art.startsWith("fusi_") && view.tier <= 1;
  const layer = view.form || drawn ? undefined : TIER_GEAR[Math.min(3, view.tier)];
  if (layer) add(TIERS[layer[0]], layer[1]);
  return pieces;
}

export class FlatStage {
  private fx = new FlatFx();
  private views = new Map<number, View>();
  private c: CanvasRenderingContext2D;
  private yard: HTMLCanvasElement | null = null;
  private plan: Plan = { w: 1, h: 1, left: 0, top: 0, cw: 1, ch: 1 };
  private width = 1;
  private height = 1;
  private dpr = 0;
  private now = 0;
  private texts: FloatText[] = [];
  private siege: Siege | null = null;
  private marks: readonly Mark[] = [];
  private ghost: { kind: GuardKind; x: number; z: number; held: boolean; fits: boolean; sway: number } | null = null;
  private drops = new Map<number, { at: Point }>();
  private flying: { x: number; y: number; at: number }[] = [];
  private rescueX: number[] = [];
  private taken = new Set<number>();
  private moon = false;
  private dark: { col: number; row: number }[] = [];
  private ritualSpark = 0;
  private side: Side;
  private level: Level;
  private loan: Loan;
  quality: Quality = "tinggi";
  turned = false;
  sharpness = 1;
  /** titik di layar (piksel lapangan) tempat power yang diambil terbang */
  purse = { x: 60, y: 40 };

  constructor(loan: Loan, level: Level) {
    this.loan = loan;
    this.level = level;
    this.side = level.side;
    const ctx = loan.labels.getContext("2d");
    if (!ctx) throw new Error("kanvas nggak didukung");
    this.c = ctx;
  }

  /** Gambarnya dibaca dari awal, jadi nggak kedip waktu kartunya pertama kali ditarik. */
  warm(kinds: readonly GuardKind[]): void {
    // gabungan cuma dibaca yang bahannya ikut dibawa; daftarnya udah panjang, HP bisa keberatan
    const fused = FUSED_ART.filter((f) => f.pair.every((k) => kinds.some((mine) => mine === k))).map((f) => f.art);
    for (const kind of [...kinds, ...this.level.raiders, ...fused, ...Object.keys(ART).filter((k) => k.startsWith("wujud_"))]) for (const name of Object.keys(ART[kind]?.frames ?? {})) pictureOf(kind, name);
    for (const item of [...Object.values(ITEMS), ...Object.values(TIERS)]) if (item) prop(item.url);
    prop(KERANJANG_ART.url);
    const land = this.level.land;
    if (!yards.has(land)) {
      load(YARDS[land]).then((img) => {
        yards.set(land, img);
        this.yard = null;
      }, () => undefined);
    }
  }

  setQuality(quality: Quality): void {
    this.quality = quality;
    this.fx.density = quality === "tinggi" ? 0.8 : 0.35;
    this.width = 0;
  }

  dispose(): void {
    this.views.clear();
    this.fx.clear();
    this.yard = null;
    this.c.setTransform(1, 0, 0, 1, 0, 0);
    this.c.clearRect(0, 0, this.loan.labels.width, this.loan.labels.height);
  }

  /* ---------------------------------------------------------------- ukuran */

  resize(): void {
    const { host, labels } = this.loan;
    const width = Math.max(120, host.clientWidth);
    const height = Math.max(120, host.clientHeight);
    const dpr = (this.quality === "tinggi" ? Math.min(2.5, window.devicePixelRatio || 1) : 1.25) * this.sharpness;
    const pw = Math.round(width * dpr);
    if (this.yard && width === this.width && height === this.height && dpr === this.dpr && labels.width === pw) return;
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    labels.width = pw;
    labels.height = Math.round(height * dpr);
    const left = width * SAFE.left;
    const top = height * SAFE.top;
    this.plan = { w: width, h: height, left, top, cw: (width * (1 - SAFE.left - SAFE.right)) / TILES, ch: (height * (1 - SAFE.top - SAFE.bottom)) / LANES };
    const yard = canvas(pw, labels.height);
    yard.c.scale(dpr, dpr);
    this.paintYard(yard.c);
    this.yard = yard.canvas;
  }

  private paintYard(c: CanvasRenderingContext2D): void {
    const { w, h, left, top, cw, ch } = this.plan;
    c.fillStyle = "#d99f55";
    c.fillRect(0, 0, w, h);
    const dirt = yards.get(this.level.land);
    if (dirt) {
      // lapangannya ditaruh pas petak paling atas jatuh di tanah kosong, bukan di pagar
      const scale = Math.max(w / dirt.naturalWidth, (h - top) / ((1 - DIRT_TOP) * dirt.naturalHeight));
      c.drawImage(dirt, 0, top - DIRT_TOP * dirt.naturalHeight * scale, dirt.naturalWidth * scale, dirt.naturalHeight * scale);
    }
    for (let row = 0; row < LANES; row++) {
      for (let col = 0; col < TILES; col++) {
        c.fillStyle = (row + col) % 2 === 0 ? "rgba(255,244,214,.13)" : "rgba(110,62,20,.11)";
        c.beginPath();
        c.roundRect(left + col * cw + 1.5, top + row * ch + 1.5, cw - 3, ch - 3, 6);
        c.fill();
      }
    }
  }

  private project: Project = (p) => {
    const { left, top, cw, ch } = this.plan;
    const unit = ch * 0.95;
    return { x: left + (p.x / TILE.x + TILES / 2) * cw, y: top + (p.z / TILE.z + LANES / 2) * ch + ch * 0.3 - p.y * unit, u: unit };
  };

  /** Koordinat sentuhan ke piksel lapangan; di HP tegak layarnya diputar, jadi sumbunya ditukar. */
  private local(clientX: number, clientY: number): { x: number; y: number } {
    const box = this.loan.gl.getBoundingClientRect();
    return { x: this.turned ? clientY - box.top : clientX - box.left, y: this.turned ? box.right - clientX : clientY - box.top };
  }

  aim(clientX: number, clientY: number, lift = 0): { x: number; z: number } | null {
    const { x, y } = this.local(clientX, clientY);
    const { left, top, cw, ch } = this.plan;
    return { x: ((x - left) / cw - TILES / 2) * TILE.x, z: ((y - lift - top) / ch - LANES / 2) * TILE.z };
  }

  pick(clientX: number, clientY: number, lift = 0): { col: number; row: number } | null {
    const at = this.aim(clientX, clientY, lift);
    if (!at) return null;
    const col = Math.round(at.x / TILE.x + (TILES - 1) / 2);
    const row = Math.round(at.z / TILE.z + (LANES - 1) / 2);
    return col >= 0 && col < TILES && row >= 0 && row < LANES ? { col, row } : null;
  }

  pickPower(siege: Siege, clientX: number, clientY: number): number | null {
    const { x, y } = this.local(clientX, clientY);
    let best: number | null = null;
    let nearest = Math.max(30, this.height * 0.085);
    for (const d of siege.drops) {
      const at = this.drops.get(d.id)?.at;
      if (!at) continue;
      const p = this.project(at);
      const far = Math.hypot(p.x - x, p.y - y);
      if (far < nearest) {
        nearest = far;
        best = d.id;
      }
    }
    return best;
  }

  take(id: number): void {
    this.taken.add(id);
  }

  /* ---------------------------------------------------------------- bidak */

  private make(f: Fighter): View {
    const boss = f.team === "raider" && f.boss;
    const parts: readonly GuardKind[] = f.team === "guard" ? [...f.recipe, ...(f.mount?.herd ?? [])] : f.fused;
    const role = f.team === "guard" && isBoost(f.kind) ? "penguat" : f.team === "guard" && isTrap(f.kind) ? "jebakan" : f.team === "guard" && isMount(f.kind) ? "tunggangan" : "orang";
    const body = bodyArt(f.kind, f.team === "guard" ? parts : []);
    const last = parts.at(-1);
    const view: View = {
      art: body.art, form: body.form, aura: last ? TYPE_COLOR[typeOf(last)] : undefined, popAt: -9,
      id: f.id, kind: f.kind, team: f.team, x: xOf(f.team === "guard" ? f.col : f.x), z: zOf(f.row), lift: 0, walk: 0, speed: 0, phase: f.id * 1.7,
      born: f.team === "guard" ? this.now : -9, attackAt: -9, style: f.spec.style, hitAt: -9, recoil: spring(), diedAt: 0, role,
      mount: f.team === "guard" && f.mount ? { kind: f.mount.kind, attackAt: -9 } : null, partner: [...parts].reverse().find((k) => k !== f.kind && !body.drawn?.includes(k) && ITEMS[k]), pals: f.team === "guard" ? palsOf(f.kind, f.recipe) : [], unseen: false,
      fusions: parts.length, tier: f.team === "guard" ? f.spec.tier : f.boss ? 2 : Math.min(2, parts.length), armed: true, frozen: false, stunned: false, trail: 1, hp: 1, boss, top: 0,
    };
    this.views.set(f.id, view);
    return view;
  }

  show(siege: Siege, alpha: number, marks: readonly Mark[], dt: number, ghost: Ghost | null): void {
    this.siege = siege;
    this.marks = marks;
    const time = siege.time + Math.min(TICK, alpha);
    const seen = new Set<number>();
    for (const f of [...siege.guards, ...siege.raiders]) {
      seen.add(f.id);
      const view = this.views.get(f.id) ?? this.make(f);
      const x = xOf(f.team === "guard" ? f.col : f.x);
      const z = zOf(f.row);
      view.lift = 0;
      if (f.team === "raider" && f.leapFrom) {
        const t = Math.max(0, Math.min(1, (time - f.leapAt) / f.leapFor));
        view.x = xOf(f.leapFrom.x) + (x - xOf(f.leapFrom.x)) * t;
        view.z = zOf(f.leapFrom.row) + (z - zOf(f.leapFrom.row)) * t;
        view.lift = Math.sin(Math.PI * t) * (view.boss ? 1.4 : 1.05);
        view.speed = 0;
      } else if (f.team === "raider") {
        const old = view.x;
        view.x = Math.abs(x - old) > 1.5 ? x : damp(old, x, dt, 14);
        view.z = damp(view.z, z, dt, 14);
        const moved = Math.abs(view.x - old);
        view.speed = damp(view.speed, f.walking && dt > 0 ? moved / dt : 0, dt, 8);
        view.walk += moved * 7.5;
      }
      view.style = f.spec.style;
      view.hp = f.hp / f.maxHp;
      if (f.team === "guard" && view.role === "jebakan") view.armed = time >= f.armedAt;
      view.frozen = time < f.frozenUntil;
      view.stunned = time < f.stunUntil;
      view.unseen = f.team === "raider" && !lit(siege, f.x, f.row);
      if (dt > 0 && !view.frozen) springStep(view.recoil, 0, dt, 170, 15);
      if (time < f.burnUntil && Math.random() < dt * 9) this.fx.burst({ x: view.x, y: 0.3 + Math.random() * 0.6, z: view.z }, "#ff7b25", 2, 0.6, 0.07, -2.5, 0.45);
    }
    for (const view of this.views.values()) if (!seen.has(view.id) && !view.diedAt) view.diedAt = this.now;
    this.showRule(siege, dt);
    this.showRitual(siege, dt);

    const live = new Set(siege.drops.map((d) => d.id));
    for (const [id, drop] of this.drops) {
      if (live.has(id)) continue;
      this.drops.delete(id);
      if (this.taken.delete(id)) this.flying.push({ ...this.project(drop.at), at: this.now });
    }
    for (const d of siege.drops) {
      if (!this.drops.has(d.id) && d.from !== "langit") {
        for (const view of this.views.values()) if (isProducer(view.kind) && Math.abs(view.x - xOf(d.x)) < TILE.x * 0.75 && view.z === zOf(d.row)) view.attackAt = this.now;
      }
      const age = siege.time - d.born;
      const rest = 0.5 + Math.sin(this.now * 3 + d.id) * 0.07;
      const fall = d.from === "langit" ? Math.max(0, 1 - age / 2.2) * 7 : Math.max(0, Math.sin(Math.min(1, age / 0.6) * Math.PI)) * 0.8;
      this.drops.set(d.id, { at: { x: xOf(d.x), y: rest + fall, z: zOf(d.row) + 0.28 } });
    }

    siege.rescues.forEach((r, row) => {
      const x = r.state === "jalan" ? xOf(r.x) : xOf(RESCUE_AT);
      this.rescueX[row] = r.state === "jalan" ? damp(this.rescueX[row] ?? x, x, dt, 26) : x;
      if (r.state === "jalan" && dt > 0) this.fx.burst({ x: x - 0.5, y: 0.15, z: zOf(row) }, POWER_COLOR[this.side], 3, 1.6, 0.09, 1, 0.4);
    });

    if (!ghost) this.ghost = null;
    else {
      const old = this.ghost?.kind === ghost.kind ? this.ghost : { ...ghost, sway: 0 };
      const step = Math.max(dt, 1 / 120);
      const x = damp(old.x, ghost.x, step, ghost.held ? 42 : 20);
      this.ghost = { ...ghost, x, z: damp(old.z, ghost.z, step, ghost.held ? 42 : 20), sway: damp(old.sway, Math.max(-0.4, Math.min(0.4, (x - old.x) * 2)), step, 10) };
    }
  }

  /* ---------------------------------------------------------------- kejadian */

  private float(at: Point, text: string, color: string, size: number, life: number): void {
    if (this.texts.length < 40) this.texts.push({ born: this.now, life, at, text, color, size, drift: Math.random() * 24 - 12 });
  }

  /** Mati lampu, salju turun, dan purnama. */
  private showRule(siege: Siege, dt: number): void {
    const { rule } = siege.level;
    this.moon = siege.time < siege.moonUntil;
    this.dark = [];
    if (rule === "gelap") {
      for (let row = 0; row < LANES; row++) for (let col = 0; col < TILES; col++) if (!lit(siege, col, row)) this.dark.push({ col, row });
    } else if (rule === "salju" && Math.random() < dt * (this.quality === "tinggi" ? 9 : 3)) {
      this.fx.burst({ x: (Math.random() - 0.5) * YARD.x * 2, y: 2.2, z: (Math.random() - 0.5) * YARD.z * 2 }, "#eef8ff", 2, 0.5, 0.05, 1.2, 1.3);
    }
  }

  /** Dua musuh yang lagi gabung disambung kilatan, biar keliatan siapa yang harus ditumbangin. */
  private showRitual(siege: Siege, dt: number): void {
    const going = siege.ritual;
    if (!going) return;
    this.ritualSpark -= dt;
    if (this.ritualSpark > 0) return;
    this.ritualSpark = 0.16;
    const [a, b] = [this.views.get(going.host), this.views.get(going.guest)];
    if (!a || !b) return;
    const color = POWER_COLOR[this.side === "hantu" ? "penjaga" : "hantu"];
    this.fx.arc({ x: a.x, y: 0.7, z: a.z }, { x: b.x, y: 0.7, z: b.z }, color);
    for (const v of [a, b]) this.fx.ring({ x: v.x, y: 0.08, z: v.z }, color, 0.9, 0.3);
  }

  /** Petak gelap ditutup sekali jalan (biar tumpukannya nggak dobel gelap), purnama ngemerahin layar. */
  private shade(): void {
    const c = this.c;
    const { left, top, cw, ch } = this.plan;
    if (this.moon) {
      c.fillStyle = "rgba(190,30,60,.14)";
      c.fillRect(0, 0, this.width, this.height);
      oval(this.c, this.width * 0.8, this.height * 0.09, Math.max(12, this.height * 0.045), Math.max(12, this.height * 0.045), "#ffd9c0");
    }
    if (this.dark.length === 0) return;
    c.beginPath();
    // sisi atasnya diangkat dikit biar badan yang berdiri di situ ikut ketutup
    for (const { col, row } of this.dark) c.rect(left + col * cw, top + row * ch - ch * 0.5, cw, ch * 1.5);
    c.fillStyle = "rgba(8,4,26,.62)";
    c.fill();
  }

  consume(events: readonly SiegeEvent[]): void {
    const chest = (s: Spot, y = 0.62): Point => ({ x: xOf(s.x), y, z: zOf(s.row) });
    for (const e of events) {
      if (e.type === "attack") {
        const view = this.views.get(e.id);
        const riding = e.mount && view?.mount;
        const from = chest(e.from, riding ? 0.55 : view?.mount ? 1.15 : 0.7);
        const to = chest(e.to, 0.6);
        if (riding) riding.attackAt = this.now;
        else if (view) view.attackAt = this.now;
        const kind = riding ? "maung" : view?.kind;
        const mine = view?.team === "guard";
        const power = 1 + e.tier * 0.28;
        const tint = e.tier > 0 ? TIER_COLOR[mine ? this.side : this.side === "hantu" ? "penjaga" : "hantu"][Math.min(3, e.tier)] : undefined;
        if (e.style === "teriak") {
          this.fx.scream(from, to, 0.06);
          if (tint) this.fx.ring({ ...to, y: 0.1 }, tint, 1 + e.tier * 0.4, 0.4, 0.2);
        } else if (e.style === "tusuk") this.fx.thrust(from, { ...to, x: Math.max(to.x, from.x + TILE.x * 1.9) }, tint ?? (kind && THRUST[kind]) ?? "#ffe9b0", power, 0.05);
        else if (e.style === "pukul" || e.style === "sapu") {
          const look: Melee | undefined = kind && MELEE[kind];
          this.fx.melee(from, to, e.style === "sapu" ? "sapu" : (look ?? "pukul"), 0.08);
          if (tint) {
            this.fx.ring({ ...to, y: 0.1 }, tint, 0.9 + e.tier * 0.45, 0.38, 0.12);
            this.fx.burst(to, tint, 4 + e.tier * 4, 2.6, 0.08, 4, 0.45);
          }
        } else if (e.boosts.length > 0 && !riding) {
          // pelurunya berubah pas ngelewatin penguat
          const via = Math.max(...e.boosts.map((b) => xOf(b.x)));
          const gate = { x: Math.max(from.x + 0.2, via), y: from.y, z: from.z };
          const part = Math.max(0.12, Math.min(0.85, (gate.x - from.x) / Math.max(0.5, to.x - from.x)));
          const life = Math.max(0.12, e.delay - 0.08);
          const glow = BOOST_COLOR[e.boosts.at(-1)?.kind ?? "obor"];
          const look: Projectile = e.boosts.some((b) => b.kind === "obor") ? "api" : e.style;
          const split = gate.x < to.x - 0.3;
          if (split) this.fx.projectile(from, gate, e.style, life * part, 0.08, power, tint);
          this.fx.projectile(split ? gate : from, to, look, life * (split ? 1 - part : 1), 0.08 + (split ? life * part : 0), power * 1.25, glow);
          this.fx.flash({ ...gate, y: 0.75 }, glow, 0.8, 0.2, 0.08 + life * part);
          for (const v of this.views.values()) if (v.role === "penguat" && Math.abs(v.x - via) < 0.1 && Math.abs(v.z - from.z) < 0.1) v.attackAt = this.now + life * part;
        } else {
          const start = { ...from, x: from.x + (to.x > from.x ? 0.3 : -0.3) };
          const life = Math.max(0.1, e.delay - 0.08);
          if (!riding) this.fx.projectile(start, to, e.style, life, 0.08, power, tint);
          else for (let i = 0; i < 3; i++) this.fx.projectile(start, { ...to, x: to.x + (i - 1) * 0.35 }, e.style, life + i * 0.04, 0.06 + i * 0.07, 1.15, tint);
        }
      } else if (e.type === "damage") {
        const view = this.views.get(e.id);
        if (view) {
          view.hitAt = this.now;
          view.recoil.v += (view.team === "guard" ? -1 : 1) * (e.amount >= 45 ? 2 : 0.9) * (view.boss ? 0.3 : 1);
        }
        if (e.amount >= 60) this.float(chest(e.at, 1.1), `${e.amount}`, "#ffb02e", 18, 0.8);
      } else if (e.type === "heal") this.fx.plus(chest(e.at, 0.8));
      else if (e.type === "die") {
        this.fx.soul(chest(e.at, 0.1), (e.team === "raider") === (this.side === "penjaga") ? "#c79bff" : "#ffb347");
        if (e.boss) {
          for (let i = 0; i < 3; i++) this.fx.ring(chest(e.at, 0.1), "#ffd34d", 3.4, 0.8, i * 0.16);
          this.fx.flash(chest(e.at, 1), "#fff0b0", 3.5, 0.6);
          this.fx.shake = 0.6;
        }
      } else if (e.type === "dodge") this.float(chest(e.at, 1.2), "ngeles!", "#bdeeff", 12, 0.6);
      else if (e.type === "burn") this.fx.burst(chest(e.at, 0.7), "#ffb020", 4, 0.7, 0.07, -2, 0.45);
      else if (e.type === "splash") this.fx.burst(chest(e.at, 0.5), "#e0a45a", 12, 2.2, 0.07, 6);
      else if (e.type === "scream") {
        this.fx.scream(chest(e.from, 0.8), chest(e.to), 0);
        this.float(chest(e.from, 1.3), "HIHIHI!", "#ff8fc0", 13, 0.8);
      } else if (e.type === "drum") {
        for (let i = 0; i < 2; i++) this.fx.ring(chest(e.at, 0.1), "#ffd34d", 2, 0.55, i * 0.12);
        this.float(chest(e.at, 1.6), "TONG TONG!", "#ffd34d", 14, 0.8);
      } else if (e.type === "stomp") {
        const view = this.views.get(e.id);
        if (view) view.attackAt = this.now;
        this.fx.melee(chest(e.at, 1), chest(e.at), "gebuk", 0);
        this.fx.shake = Math.max(this.fx.shake, 0.3);
      } else if (e.type === "leap") {
        const view = this.views.get(e.id);
        if (view) this.fx.burst({ x: view.x, y: 0.1, z: view.z }, "#cbbf9d", 10, 1.4, 0.06);
      } else if (e.type === "vanish") {
        this.fx.smoke(chest(e.from, 0), "#a46ad0");
        this.fx.smoke(chest(e.to, 0), "#c3173c");
      } else if (e.type === "steal") {
        if (e.amount < 0) this.float(chest(e.at, 1.2), `${Math.round(e.amount)} power`, "#ff9a9a", 12, 0.7);
      } else if (e.type === "place") this.fx.ring(chest(e.at, 0.08), "#ffffff", 0.85, 0.4, 0.1);
      else if (e.type === "react") this.react(e.id, chest(e.from), chest(e.at), e.to.map((t) => chest(t)));
      else if (e.type === "skill") {
        this.fx.ring(chest(e.at, 0.1), TIER_COLOR[this.side][2], 1.7, 0.5);
        this.float(chest(e.at, 1.6), e.name.toUpperCase(), TIER_COLOR[this.side][2], 20, 1.1);
      } else if (e.type === "ride") {
        this.fx.smoke(chest(e.at, 0), "#e8d8b0");
        this.fx.ring(chest(e.at, 0.1), FUSION_COLOR[this.side], 1.6, 0.5, 0.2);
        this.float(chest(e.at, 1.7), "NAIK!", FUSION_COLOR[this.side], 22, 1.1);
      } else if (e.type === "blast") {
        const view = this.views.get(e.id);
        if (view) view.attackAt = this.now;
        this.unleash(e.kind, view ? { x: view.x, y: 0.7, z: view.z } : chest(e.at, 0.7), chest(e.at, 0.5), e.to.map((t) => chest(t, 0.7)), e.delay);
      } else if (e.type === "trap") {
        for (const view of this.views.values()) if (view.kind === e.kind && Math.abs(view.x - xOf(e.at.x)) < 0.1 && view.z === zOf(e.at.row)) view.attackAt = this.now;
        this.spring(e.kind, chest(e.at, 0.4));
      } else if (e.type === "fuse") {
        const made = this.siege?.guards.find((g) => g.id === e.id);
        const spot = (v: View): boolean => v.team === "guard" && Math.abs(v.x - xOf(e.at.x)) < 0.1 && v.z === zOf(e.at.row);
        const old = [...this.views.values()].find((v) => v.diedAt && spot(v));
        const added = made?.recipe.at(-1) ?? made?.kind;
        if (old && added) {
          this.merges.push({ id: e.id, at: this.now, x: xOf(e.at.x), z: zOf(e.at.row), from: [old.art, added], name: e.name, popped: false });
          this.float(chest(e.at, 1.9), `${shortOf(old.kind)} + ${shortOf(added)}`.toUpperCase(), "#ffffff", 15, MERGE_SECONDS);
        }
        // bidaknya dibikin ulang biar tampilan fusion-nya ikut ganti, meletus keluar abis dua badannya nyatu
        this.views.delete(e.id);
        // yang dilebur ke situ langsung ilang, bukan rubuh kayak yang kalah
        for (const v of this.views.values()) if (v.diedAt && spot(v)) this.views.delete(v.id);
        this.lateBirth = { id: e.id, at: this.now + MERGE_SECONDS };
      } else if (e.type === "gabung") {
        // yang dua langsung ilang, bukan tumbang
        for (const id of e.gone) this.views.delete(id);
        this.fx.burst(chest(e.at), "#ff6a8a", 26, 3.2, 0.1, 3, 0.8);
        this.fx.ring(chest(e.at, 0.08), "#ff6a8a", 2.2, 0.55);
        this.fx.smoke(chest(e.from, 0), "#a46ad0");
        this.float(chest(e.at, 1.95), "GABUNG!", "#ff8fc0", 22, 1.3);
        this.float(chest(e.at, 1.35), e.name, "#ffffff", 13, 1.6);
      } else if (e.type === "phase") {
        for (let i = 0; i < 3; i++) this.fx.ring(chest(e.at, 0.1), "#ff5a3a", 2.6, 0.7, i * 0.14);
        this.fx.flash(chest(e.at, 1), "#ffb0a0", 4, 0.4);
        this.fx.shake = 0.5;
        this.float(chest(e.at, 2.3), `BABAK ${e.step}!`, "#ffd34d", 24, 1.4);
      } else if (e.type === "rule") {
        if (e.phase !== "mulai") continue;
        if (e.rule === "salju") {
          for (let i = 0; i < 40; i++) this.fx.burst({ x: (Math.random() - 0.5) * YARD.x * 2, y: 0.4 + Math.random() * 1.6, z: (Math.random() - 0.5) * YARD.z * 2 }, "#dff4ff", 3, 2.4, 0.07, 1, 0.9);
          this.fx.shake = 0.3;
        } else this.fx.flash({ x: 0, y: 2, z: 0 }, "#ff6a6a", 9, 0.7);
      } else if (e.type === "dig") this.fx.smoke(chest(e.at, 0), "#c9b48a");
      else if (e.type === "collect") this.float(chest(e.at, 1), `+${e.value}`, POWER_COLOR[this.side], 17, 0.7);
      else if (e.type === "rescue") {
        this.fx.shake = 0.4;
        this.fx.ring({ x: xOf(BREACH_X), y: 0.1, z: zOf(e.row) }, POWER_COLOR[this.side], 1.8, 0.5);
      } else if (e.type === "breach") this.fx.shake = 0.8;
    }
  }

  private lateBirth: { id: number; at: number } | null = null;

  /** Jurus besar: `from` = yang ngeluarin, `at` = titik jatuhnya. */
  private unleash(kind: BlastKind, from: Point, at: Point, to: readonly Point[], delay: number): void {
    const color = BLAST_COLOR[kind];
    const edge = xOf(TILES - 0.4);
    const row = Math.round(from.z / TILE.z + (LANES - 1) / 2);
    const rows = [row - 1, row, row + 1].filter((r) => r >= 0 && r < LANES).map(zOf);
    const ahead = Array.from({ length: TILES }, (_, col) => ({ x: xOf(col), y: 0.5, z: from.z })).filter((p) => p.x > from.x + 0.4);
    this.float({ ...from, y: 1.8 }, `${BLASTS[kind].name.toUpperCase()}!`, color, kind === "nuklir" ? 32 : 20, 1.2);
    if (kind === "sapu" || kind === "ombak") this.fx.wave(from, edge, rows, color, 0.7);
    else if (kind === "laser") this.fx.laser({ ...from, x: from.x + 0.35 }, edge + 0.6, color, delay);
    else if (kind === "bakar") this.fx.flames(ahead);
    else if (kind === "beku") this.fx.ice(ahead, 1.6);
    else if (kind === "petir") for (const t of to) this.fx.lightning(t, 0.45);
    else if (kind === "meteor") this.fx.meteor(at, delay);
    else if (kind === "gempa") for (let i = 0; i < 14; i++) this.fx.smoke({ x: xOf(2 + ((i * 3) % (TILES - 2)) + 0.3), y: 0, z: zOf(i % LANES) }, "#c9a878");
    else if (kind === "arwah") {
      to.forEach((t, i) => this.fx.projectile({ ...from, y: 0.9 + i * 0.12 }, t, "orb", Math.max(0.15, delay - i * 0.02), i * 0.03, 1.5, color));
      this.fx.plus({ ...from, y: 0.9 });
    } else {
      this.fx.nuke({ x: xOf(TILES * 0.62), y: 0, z: 0 }, delay);
      for (const z of [0, 2, 4].map(zOf)) this.fx.flames([5, 7].map((col) => ({ x: xOf(col), y: 0.5, z })));
    }
    if (kind === "gempa") this.fx.shake = 0.8;
  }

  private reacted = new Map<ReactionId, number>();
  private react(id: ReactionId, from: Point, at: Point, to: readonly Point[]): void {
    if (this.now - (this.reacted.get(id) ?? -1) < 0.14) return;
    this.reacted.set(id, this.now);
    const floor = { ...at, y: 0.1 };
    const word = REACT_WORD[id];
    const color = REACT_COLOR[id];
    if (word) this.float({ ...at, y: 1.2 }, word, color, 15, 0.7);
    if (id === "uap") {
      this.fx.smoke(floor, color);
      this.fx.ring(floor, color, 1.3, 0.45);
    } else if (id === "kejut") {
      this.fx.flash(at, "#ffffff", 1, 0.18);
      this.fx.burst(at, "#ff8a2f", 8, 3.4, 0.08, 3, 0.4);
    } else if (id === "badai-api") for (const t of to) this.fx.projectile(at, t, "api", 0.22, 0, 0.8);
    else if (id === "lahar" || id === "lumpur") this.fx.burst(floor, color, 12, 2.2, 0.09, 6, 0.6);
    else if (id === "arwah-api") {
      this.fx.soul(floor, "#ff9a4a");
      this.fx.burst(at, "#d08bff", 16, 4, 0.1, 2, 0.6);
      this.fx.ring(floor, "#ff8a2f", 1.9, 0.45);
    } else if (id === "beku") this.fx.ice([at], 1.2);
    else if (id === "petir") for (const t of to) this.fx.arc(at, t, color);
    else if (id === "berkah") {
      this.fx.plus({ ...at, y: 0.8 });
      this.fx.ring(floor, color, 1, 0.5);
    } else if (id === "badai-salju") for (const t of [at, ...to]) this.fx.burst({ ...t, y: 0.9 }, color, 10, 1.6, 0.07, 1.4, 0.8);
    else if (id === "bongkah") {
      this.fx.burst(at, color, 12, 3, 0.12, 7, 0.6);
      this.fx.ring(floor, color, 1.1, 0.4);
    } else if (id === "rapuh") this.fx.ring({ ...at, y: 0.7 }, color, 0.8, 0.5);
    else if (id === "pasir") this.fx.gust(floor, 1.4);
    else if (id === "gema") this.fx.ring({ ...from, y: 0.8 }, color, 1.1, 0.5);
    else this.fx.ring({ ...from, y: 0.1 }, color, 1, 0.5);
  }

  private spring(kind: TrapKind, at: Point): void {
    if (kind === "jaring") {
      this.fx.ring({ ...at, y: 0.1 }, "#e0c48a", 1.9, 0.5);
      this.fx.burst(at, "#e0c48a", 14, 2.4, 0.07, 3, 0.6);
      this.float({ ...at, y: 1.3 }, "kejaring!", "#ffe9b0", 15, 0.9);
    } else if (kind === "tawon") {
      this.fx.burst({ ...at, y: 0.7 }, "#ffd34d", 26, 3.2, 0.06, -0.5, 0.8);
      this.float({ ...at, y: 1.4 }, "BZZZ!", "#ffd34d", 18, 0.9);
    } else if (kind === "sumur") {
      this.fx.soul({ ...at, y: 0.1 }, "#2fd0c0");
      this.fx.ring({ ...at, y: 0.1 }, "#2fd0c0", 1.3, 0.6);
      this.float({ ...at, y: 1.3 }, "nyemplung!", "#a8f0ff", 16, 1);
    } else if (kind === "paku") {
      this.fx.burst(at, "#c07bff", 14, 2.2, 0.08, 2, 0.6);
      this.fx.ring({ ...at, y: 0.1 }, "#c07bff", 1.2, 0.5);
      this.float({ ...at, y: 1.3 }, "disantet!", "#d9b8ff", 16, 1);
    } else if (kind === "mercon") {
      this.fx.blast(at);
      this.float({ ...at, y: 1.4 }, "DUARR!", "#ffb02e", 26, 0.9);
    } else if (kind === "pisang") {
      this.fx.burst(at, "#ffe06a", 14, 3, 0.09, 6, 0.6);
      this.float({ ...at, y: 1.2 }, "kepleset!", "#ffe06a", 15, 0.9);
    } else if (kind === "akar") {
      this.fx.burst(at, "#7fd05a", 14, 1.6, 0.09, -1, 0.7);
      this.fx.ring({ ...at, y: 0.1 }, "#7fd05a", 1, 0.5);
      this.float({ ...at, y: 1.2 }, "kelilit!", "#a8f080", 15, 0.9);
    } else {
      this.fx.soul({ ...at, y: 0.1 }, "#a06aff");
      this.fx.smoke({ ...at, y: 0 }, "#4a2a70");
      this.fx.ring({ ...at, y: 0.1 }, "#8a4ae0", 1.3, 0.6);
      this.float({ ...at, y: 1.2 }, "ketelen!", "#d9b8ff", 16, 1);
    }
  }

  /* ---------------------------------------------------------------- gambar */

  private fighter(view: View): void {
    const art = ART[view.art];
    if (!art) return;
    const { cw, ch } = this.plan;
    const foot = this.project({ x: view.x, y: 0, z: view.z });
    const front: 1 | -1 = view.team === "guard" ? 1 : -1;
    const size = view.boss ? BOSS_SIZE : view.team === "raider" ? 1 + FUSED_SIZE * view.fusions : view.fusions > 0 && !view.form ? Math.min(1.22, growth(1, view.fusions)) : 1;
    const unit = (ch * TALL * size) / IDLE_PX;
    if (view.diedAt) {
      const age = (this.now - view.diedAt) / DEATH_SECONDS;
      if (age >= 1) {
        this.views.delete(view.id);
        return;
      }
      if (view.role === "jebakan") {
        const left = pictureOf(view.art, age < 0.5 ? "pukul" : "balik");
        if (left) paint(this.c, art, left, foot.x, foot.y + ch * 0.08, unit, 1, still, 0, false, 1 - smooth((age - 0.55) / 0.45));
        return;
      }
      const pic = pictureOf(view.art, "kena");
      if (!pic) return;
      const down = smooth(age / 0.45);
      const fall: Pose = { lean: 0, squash: 0, turn: -down * 1.2, reach: -down * 0.3, lift: Math.sin(Math.PI * Math.min(1, age / 0.45)) * 0.3 };
      const gone = 1 - smooth((age - 0.55) / 0.45);
      const steed = view.mount && ART[view.mount.kind];
      const steedPic = view.mount && pictureOf(view.mount.kind, "kena");
      if (steed && steedPic) paint(this.c, steed, steedPic, foot.x, foot.y, unit, front, { ...fall, turn: 0 }, 0, view.frozen, gone);
      paint(this.c, art, pic, foot.x + front * fall.reach * cw, foot.y - fall.lift * ch, unit, front, fall, 0, view.frozen, gone);
      return;
    }
    if (this.now < view.born - 0.3 || this.now < view.popAt) return;
    if (view.role === "jebakan") {
      this.trap(view, art, foot, unit);
      return;
    }
    const { name, pose } = posed(view, this.now);
    const pic = pictureOf(view.art, name) ?? pictureOf(view.art);
    if (!pic) return;
    const x = foot.x + front * pose.reach * cw;
    // meletus keluar: gede dulu, terus ngepas
    const since = this.now - view.popAt;
    const pop = since < 0.45 ? 1 + Math.sin(Math.min(1, since / 0.45) * Math.PI) * 0.34 : 1;
    oval(this.c, x, foot.y, cw * 0.34 * size * Math.max(0.5, 1 - pose.lift * 0.4), ch * 0.11 * size, "rgba(70,35,10,.34)");
    const fused = view.fusions > 0 && view.team === "guard";
    if (view.fusions > 0) {
      const color = view.aura ?? "#ffd34d";
      rays(this.c, x, foot.y - ch * 0.75, ch * 1.05 * size * (since < 0.7 ? 1.35 - since * 0.5 : 1), color, since < 0.7 ? 0.62 : 0.38, this.now * 0.7 + view.phase);
      if (fused) oval(this.c, x, foot.y, cw * 0.46, ch * 0.17, "rgba(255,200,60,.45)");
    }
    this.pals(view, false, front);
    const gear = fused ? gearOf(view, name) : armsOf(view, name, this.now);
    const hit = this.now - view.hitAt;
    const flash = since < 0.3 ? 1 - since / 0.3 : hit >= 0 && hit < 0.12 ? 0.6 * (1 - hit / 0.12) : 0;
    const ground = foot.y - pose.lift * ch;
    const saddle = view.mount ? this.mounted(view, x, ground, unit * pop, front, pose, flash) : null;
    const high = saddle
      ? paint(this.c, art, pic, saddle.x, saddle.y, unit * pop, front, pose, flash, view.frozen, 1, gear, SADDLED)
      : paint(this.c, art, pic, x, ground, unit * pop, front, pose, flash, view.frozen, 1, gear);
    if (saddle) pannier(this.c, view.art, saddle.x, saddle.seat, unit * pop, front, flash, view.frozen);
    view.top = (saddle?.y ?? ground) - high;
    this.pals(view, true, front);
    if (view.stunned && !view.frozen) {
      for (let i = 0; i < 3; i++) {
        const a = this.now * 6 + (i * TAU) / 3;
        oval(this.c, x + Math.cos(a) * cw * 0.24, view.top + Math.sin(a) * ch * 0.08, 3.2, 3.2, "#ffe27a");
      }
    }
  }

  /** bekal di belakang badan (`near` = false) atau di depannya */
  private pals(view: View, near: boolean, front: 1 | -1): void {
    for (const pal of view.pals) {
      if (pal.z > 0 !== near) continue;
      const art = ART[pal.kind];
      const pic = pictureOf(pal.kind);
      if (!art || !pic) continue;
      const at = this.project({ x: view.x + pal.x, y: 0, z: view.z + pal.z });
      paint(this.c, art, pic, at.x, at.y, (this.plan.ch * TALL * pal.size) / IDLE_PX, front, still);
    }
  }

  /**
   * Gambar tunggangan di petaknya, balikin titik "kaki semu" penunggangnya: kalau badan atas digambar dari situ,
   * potongan pinggulnya pas jatuh di sadel.
   */
  private mounted(view: View, x: number, y: number, unit: number, front: 1 | -1, pose: Pose, flash: number): { x: number; y: number; seat: number } | null {
    const mount = view.mount;
    const art = mount && ART[mount.kind];
    if (!mount || !art) return null;
    const flying = FLYERS.includes(mount.kind);
    const t = view.frozen ? 0 : this.now + view.phase;
    const age = view.frozen ? 9 : (this.now - mount.attackAt) / SWING_SECONDS;
    const hit = this.now - view.hitAt;
    let name = "diam";
    if (age >= 0 && age < 1) name = age < 0.18 ? "angkat" : age < 0.66 ? "pukul" : "balik";
    else if (hit >= 0 && hit < 0.22) name = "kena";
    else if (flying && !view.frozen) name = `k${Math.floor(t * 7) % 4}`;
    const frame = art.frames[name] ?? art.frames["diam"];
    const pic = pictureOf(mount.kind, name) ?? pictureOf(mount.kind);
    if (!frame || !pic) return null;
    const hover = flying ? (0.07 + Math.sin(t * 2.2) * 0.04) * this.plan.ch : 0;
    paint(this.c, art, pic, x, y - hover, unit, front, { ...pose, lift: 0 }, flash, view.frozen);
    const rider = ART[view.art];
    const seat = y - hover - (frame.sy ?? 0) * unit * (1 - pose.squash);
    const cut = (rider?.frames["diam"]?.h ?? 0) * (1 - SADDLED);
    return { x: x + front * (frame.sx ?? 0) * unit, y: seat + cut * unit * (1 - pose.squash), seat };
  }

  /** Jebakan rata di tanah: siap, lagi kena, atau kosong nunggu diisi lagi. */
  private trap(view: View, art: Art, foot: { x: number; y: number }, unit: number): void {
    const sprung = (this.now - view.attackAt) / SPRUNG_SECONDS;
    const name = sprung >= 0 && sprung < 1 ? "pukul" : view.armed ? "diam" : "balik";
    const pic = pictureOf(view.kind, name);
    if (!pic) return;
    const born = dropIn(this.now - view.born);
    const y = foot.y + this.plan.ch * 0.08 - born.height * 1.8 * this.plan.ch;
    const high = paint(this.c, art, pic, foot.x, y, unit, 1, { ...still, squash: born.squash * 0.24 });
    view.top = y - high;
  }

  private merges: Merge[] = [];

  /** Dua badan muter saling nyedot, memutih, terus meletus jadi satu. */
  private merging(): void {
    const c = this.c;
    const { cw, ch } = this.plan;
    this.merges = this.merges.filter((m) => this.now - m.at < MERGE_SECONDS + 0.3);
    for (const m of this.merges) {
      const k = (this.now - m.at) / MERGE_SECONDS;
      const foot = this.project({ x: m.x, y: 0, z: m.z });
      const cy = foot.y - ch * 0.75;
      if (k < 1) {
        const pull = k * k;
        // pusaran di tanah, ngebesar selagi dua badannya muter
        const swirl = TIERS["pusaran"] && prop(TIERS["pusaran"].url);
        if (swirl) {
          const w = cw * (1.2 + k * 0.9);
          const h = (w * swirl.naturalHeight) / swirl.naturalWidth;
          c.globalAlpha = Math.min(1, k * 2.5);
          c.drawImage(swirl, foot.x - w / 2, foot.y - h / 2, w, h);
          c.globalAlpha = 1;
        }
        rays(this.c, foot.x, cy, ch * (0.7 + k * 1.1), "#ffd34d", 0.2 + k * 0.45, this.now * 5);
        m.from.forEach((key, i) => {
          const art = ART[key];
          const pic = pictureOf(key);
          if (!art || !pic) return;
          // muter berpasangan, jaraknya makin sempit
          const angle = i * Math.PI + pull * TAU * 1.4;
          const away = (1 - pull) * cw * 0.78;
          const pose: Pose = { ...still, squash: -k * 0.12 };
          paint(this.c, art, pic, foot.x + Math.cos(angle) * away, foot.y - (Math.sin(Math.PI * k) * 0.45 + Math.sin(angle) * (1 - pull) * 0.22) * ch, (ch * TALL * (1 - pull * 0.25)) / IDLE_PX, i === 0 ? 1 : -1, pose, Math.max(0, Math.min(1, k * 2 - 0.9)));
        });
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU + this.now * 9;
          const r = (1 - k) * ch * 1.5 + 4;
          oval(this.c, foot.x + Math.cos(a) * r, cy + Math.sin(a) * r * 0.6, 3.5, 3.5, i % 2 ? "#fff3b0" : "#ff9a2a");
        }
        continue;
      }
      if (!m.popped) {
        m.popped = true;
        const at = { x: m.x, y: 0.6, z: m.z };
        this.fx.ring({ ...at, y: 0.08 }, "#ffd34d", 2.6, 0.55);
        this.fx.ring({ ...at, y: 0.08 }, "#ffffff", 1.6, 0.4, 0.08);
        this.fx.burst(at, "#ffd34d", 26, 3.4, 0.1, 3, 0.8);
        this.fx.shake = Math.max(this.fx.shake, 0.45);
        this.float({ ...at, y: 1.75 }, `${m.name.toUpperCase()}!`, "#ffd34d", 27, 1.7);
      }
      const fade = 1 - (this.now - m.at - MERGE_SECONDS) / 0.3;
      const radius = ch * (1.2 + (1 - fade) * 1.6);
      const glow = c.createRadialGradient(foot.x, cy, 0, foot.x, cy, radius);
      glow.addColorStop(0, "#ffffff");
      glow.addColorStop(0.45, "#ffe58a");
      glow.addColorStop(1, "rgba(255,180,40,0)");
      c.globalAlpha = Math.max(0, fade) * 0.9;
      c.fillStyle = glow;
      c.fillRect(foot.x - radius, cy - radius, radius * 2, radius * 2);
      c.globalAlpha = 1;
    }
  }

  /** gerobak sayur yang maju nabrak kalau barisnya jebol */
  private rescue(row: number): void {
    const c = this.c;
    const { ch } = this.plan;
    const state = this.siege?.rescues[row]?.state;
    const img = prop(this.side === "hantu" ? KERANDA_ART : UI.gerobak);
    if (!state || state === "abis" || !img) return;
    const going = state === "jalan";
    const p = this.project({ x: this.rescueX[row] ?? xOf(RESCUE_AT), y: 0, z: zOf(row) });
    // keranda panjang dan rendah, gerobak tinggi
    const high = ch * (this.side === "hantu" ? 0.78 : 1.12);
    const wide = (high * img.width) / img.height;
    oval(this.c, p.x, p.y, wide * 0.48, ch * 0.1, "rgba(70,35,10,.34)");
    c.save();
    c.translate(p.x, p.y - (going ? Math.abs(Math.sin(this.now * 22)) * 0.08 : 0) * ch);
    c.rotate(going ? -0.08 : 0);
    c.drawImage(img, -wide / 2, -high + ch * 0.06, wide, high);
    c.restore();
  }

  /** tetes racikan jamu yang bisa dipungut */
  private power(x: number, y: number, size: number, alpha: number): void {
    const c = this.c;
    const img = this.side === "hantu" ? tinted(UI.tetes, "#a878ff") : prop(UI.tetes);
    const glow = c.createRadialGradient(x, y, 0, x, y, size * 2.2);
    glow.addColorStop(0, POWER_COLOR[this.side]);
    glow.addColorStop(1, "rgba(255,255,255,0)");
    c.globalAlpha = 0.7 * alpha;
    c.fillStyle = glow;
    c.fillRect(x - size * 2.2, y - size * 2.2, size * 4.4, size * 4.4);
    c.globalAlpha = alpha;
    if (img) {
      const high = size * 3.4;
      const wide = (high * img.width) / img.height;
      c.drawImage(img, x - wide / 2, y - high * 0.6, wide, high);
    } else oval(this.c, x, y, size, size, POWER_COLOR[this.side]);
    c.globalAlpha = 1;
  }

  render(dt: number, now: number): void {
    this.now = now;
    if (this.lateBirth) {
      const view = this.views.get(this.lateBirth.id);
      if (view) {
        view.born = -9;
        view.popAt = this.lateBirth.at;
        this.lateBirth = null;
      }
    }
    this.fx.update(dt);
    const c = this.c;
    const { ch, cw, left, top } = this.plan;
    const shake = this.fx.shake * this.fx.shake;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (this.yard) c.drawImage(this.yard, 0, 0);
    c.setTransform(this.dpr, 0, 0, this.dpr, Math.sin(now * 71) * shake * 9 * this.dpr, Math.cos(now * 83) * shake * 6 * this.dpr);
    c.imageSmoothingQuality = this.quality === "tinggi" ? "high" : "low";

    this.zones();
    const pulse = 0.8 + Math.sin(now * 6) * 0.2;
    for (const mark of this.marks) {
      const [tint, strength] = MARK[mark.tone];
      c.globalAlpha = Math.min(1, strength * pulse * 1.3);
      c.fillStyle = tint;
      c.beginPath();
      c.roundRect(left + mark.col * cw + 3, top + mark.row * ch + 3, cw - 6, ch - 6, 7);
      c.fill();
      c.globalAlpha = 1;
      if (mark.tone === "fusion" || mark.tone === "angkat") {
        c.strokeStyle = tint;
        c.lineWidth = 2.5;
        c.stroke();
      }
    }

    const order = [...this.views.values()].sort((a, b) => a.z - b.z || a.x - b.x);
    for (let row = 0; row < LANES; row++) {
      const lane = zOf(row);
      this.rescue(row);
      for (const view of order) if (Math.round(view.z / TILE.z + (LANES - 1) / 2) === row || Math.abs(view.z - lane) < TILE.z / 2) this.fighter(view);
    }

    this.merging();

    const ghost = this.ghost;
    const art = ghost && ART[ghost.kind];
    const pic = ghost && pictureOf(ghost.kind);
    if (ghost && art && pic) {
      const p = this.project({ x: Math.max(-YARD.x - 1.5, ghost.x), y: 0, z: ghost.z });
      const unit = (ch * TALL * (ghost.fits ? 1 : 0.8)) / IDLE_PX;
      paint(this.c, art, pic, p.x, p.y - (ghost.held ? 0.34 : 0.16) * ch, unit, 1, { ...still, squash: Math.sin(now * 6) * 0.02, turn: -ghost.sway }, 0, false, ghost.fits ? 0.92 : 0.6);
    }

    this.fx.draw(c, this.project);

    for (const d of this.siege?.drops ?? []) {
      const drop = this.drops.get(d.id);
      if (!drop || !this.siege) continue;
      const p = this.project(drop.at);
      const rest = d.until - this.siege.time;
      this.power(p.x, p.y, ch * 0.2, rest < 3 ? 0.55 + 0.45 * Math.abs(Math.sin(now * 6)) : 1);
    }
    this.flying = this.flying.filter((f) => {
      const t = (now - f.at) / 0.45;
      if (t >= 1) return false;
      const k = smooth(t);
      this.power(f.x + (this.purse.x - f.x) * k, f.y + (this.purse.y - f.y) * k, ch * 0.2 * (1 - k * 0.5), 1);
      return true;
    });

    this.shade();

    for (const view of order) {
      if (view.diedAt || view.unseen || now < view.born || view.top === 0) continue;
      if ((view.role !== "jebakan" || view.fusions > 0) && (view.hp < 0.995 || view.boss || view.fusions > 0)) this.bar(view);
    }
    for (const mark of this.marks) {
      if (!mark.label) continue;
      const bob = mark.label.fresh ? Math.sin(now * 6 + mark.col) * 2.5 : 0;
      this.write(mark.label.text, left + (mark.col + 0.5) * cw, Math.max(20, top + mark.row * ch - ch * 0.2 + bob), mark.label.fresh ? "#ffe14a" : "#eafff2", mark.label.fresh ? 24 : 11);
    }
    this.texts = this.texts.filter((t) => now - t.born < t.life);
    for (const t of this.texts) {
      const age = (now - t.born) / t.life;
      const p = this.project(t.at);
      c.globalAlpha = 1 - age ** 3;
      const punch = age < 0.14 ? 0.6 + (age / 0.14) * 0.7 : 1.3 - Math.min(0.3, (age - 0.14) * 1.5);
      this.write(t.text, Math.max(40, Math.min(this.width - 40, p.x + t.drift * age)), Math.max(20, p.y - age * 26), t.color, t.size * punch);
      c.globalAlpha = 1;
    }
  }

  /** Lahar nyala, lumpur becek; dua-duanya nyusut pas mau ilang. */
  private zones(): void {
    const siege = this.siege;
    if (!siege) return;
    const { cw, ch } = this.plan;
    for (const z of siege.zones) {
      const p = this.project({ x: xOf(z.x), y: 0, z: zOf(z.row) });
      const size = Math.max(0, Math.min(1, (z.until - siege.time) * 1.6));
      const hot = z.kind === "lahar";
      const wide = 0.72 + Math.sin(this.now * (hot ? 7 : 2) + z.id) * 0.06;
      oval(this.c, p.x, p.y - ch * 0.08, cw * 0.48 * size, ch * 0.28 * size, hot ? "rgba(122,28,8,.85)" : "rgba(61,42,23,.8)");
      oval(this.c, p.x, p.y - ch * 0.08, cw * 0.48 * size * wide, ch * 0.28 * size * wide, hot ? "#ff8a1f" : "rgba(122,90,52,.9)");
    }
  }

  private write(text: string, x: number, y: number, color: string, size: number): void {
    const c = this.c;
    c.font = `400 ${size}px "Lilita One", Fredoka, system-ui, sans-serif`;
    c.textAlign = "center";
    c.lineJoin = "round";
    c.lineWidth = Math.max(3, size * 0.24);
    c.strokeStyle = "#160a2a";
    c.strokeText(text, x, y);
    c.fillStyle = color;
    c.fillText(text, x, y);
  }

  private bar(view: View): void {
    const c = this.c;
    const p = this.project({ x: view.x, y: 0, z: view.z });
    const y = view.top - 5;
    const w = view.boss ? 62 : 28;
    const h = view.boss ? 6 : 4;
    view.trail = Math.max(view.hp, view.trail - 0.012);
    c.fillStyle = "#0d0620";
    c.beginPath();
    c.roundRect(p.x - w / 2 - 1.5, y - h / 2 - 1.5, w + 3, h + 3, 3);
    c.fill();
    c.fillStyle = "#fff6e0";
    c.fillRect(p.x - w / 2, y - h / 2, w * view.trail, h);
    c.fillStyle = view.team === "guard" ? (view.hp > 0.35 ? "#7de35c" : "#ffb02e") : "#ff5f5f";
    c.fillRect(p.x - w / 2, y - h / 2, w * view.hp, h);
    if (view.fusions > 0) {
      const bx = p.x - w / 2 - 6;
      oval(this.c, bx, y, 8, 8, "#160a2a");
      oval(this.c, bx, y, 6.5, 6.5, TIER_COLOR[view.team === "guard" ? this.side : this.side === "hantu" ? "penjaga" : "hantu"][Math.min(3, view.tier)] ?? "#ffffff");
      c.fillStyle = "#1c0d06";
      c.font = "600 9px Fredoka, system-ui, sans-serif";
      c.textAlign = "center";
      c.fillText(`${view.fusions}`, bx, y + 3.2);
    }
  }
}
