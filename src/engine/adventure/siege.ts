/**
 * Mode adventure: jaga markas di kiri dari penyerang yang dateng dari kanan.
 * Lapangan 5 baris x 9 kolom. Penjaga berdiri di petak, penyerang jalan mulus (`x` pecahan).
 * Semua aturan di sini murni, tanpa DOM.
 */
import { makeRng, type Rng } from "../rng.ts";
import type { Side, SkillKind, UnitKind } from "../types.ts";
import { type Ability, type AttackStyle, UNITS } from "../units.ts";
import {
  canFight, EXTRAS, type GuardKind, guardSpec, type GuardSpec, isExtra, isMount, isProducer, isTrap, makerEvery, makersIn, merge, type MountKind, PRODUCER, PRODUCER_OF, raiderSpec, type RaiderSpec, type Ranks, RIDE, sideOf, type Tier,
  type Tile, TRAP, type TrapKind,
} from "./guards.ts";
import type { Level } from "./levels.ts";

export type { SkillKind };
export const LANES = 5;
export const TILES = 9;
export const TICK = 0.05;
/** penyerang nongol di sini, terus lewat garis ini = markas jebol */
export const SPAWN_X = TILES + 0.4;
export const BREACH_X = -0.95;
/** penyelamat baris berangkat waktu musuh sampai sini */
const RESCUE_X = -0.45;
const RESCUE_SPEED = 7;
export const POWER_MAX = 990;
export const DROP_VALUE = 25;
const DROP_LIFE = 11;
const SKY_EVERY = 7;
const SHOT_SPEED = 9;
const REFUND = 0.4;
/** nggak semua pelompat lompat, biar penahan tetep ada gunanya */
const LEAP_CHANCE = 0.4;
const FIRST_WAVE = 22;
const WAVE_GAP = 25;
const WAVE_MIN_GAP = 7;
const BIG_WARNING = 4;
const RANK_STATS = 0.08;
const abilityPower = (rank: number): number => 1 + 0.25 * (rank - 1);

const BURN = { seconds: 3, dps: 7 };
const SPLASH = 0.5;
const CLEAVE = 0.6;
const LIFESTEAL = 0.4;
const STOMP = { damage: 130, every: 15, reach: 1.5 };
const DRUM = { every: 6, reach: 1.6, stun: 1.2 };
const SCREAM = { every: 6, stun: 1.4 };
const HEAL = { every: 3, amount: 24 };
const STEAL_GAIN = 1;
const STEAL_LOSS = 2;
/** serangan yang udah berevolusi: nembus ke belakang, nyebar ke sebelah, dan jurus pamungkas */
const PIERCE = { damage: 0.5, reach: 2.6 };
const SPREAD = 0.4;
const ULTIMATE = { every: 9, damage: 4.5, stun: 1 };
/** sapuan jarak jauh nggak sekuat yang deket */
const FAR_SWEEP = { from: 2.6, damage: 0.45 };
/** pukulan ke bos dari jebakan */
const TRAP_REACH = 0.5;
const BOSS = { hp: 3.2, dmg: 1.25, speed: 0.55, summon: 11, hop: 13, rescue: 0.3 };

/** keadaan yang dipunya dua-duanya */
interface Body {
  id: number;
  hp: number;
  maxHp: number;
  rank: number;
  hits: number;
  /** berapa kali kena serang, buat ngeles */
  struck: number;
  nextAttack: number;
  nextSpecial: number;
  stunUntil: number;
  frozenUntil: number;
  thawedUntil: number;
  burnUntil: number;
  burnDps: number;
  nextBurn: number;
}

export interface Guard extends Body {
  team: "guard";
  kind: GuardKind;
  /** semua yang udah dilebur ke badan ini */
  recipe: readonly GuardKind[];
  spec: GuardSpec;
  /** tunggangan yang lagi dinaikin, nyerang pake jamnya sendiri */
  mount: { kind: MountKind; spec: GuardSpec; nextAttack: number; hits: number } | null;
  col: number;
  row: number;
  /** kapan power berikutnya keluar (khusus penghasil power) */
  nextPower: number;
  nextUltimate: number;
  /** khusus jebakan: sisa pakai dan kapan siap */
  uses: number;
  armedAt: number;
}

export interface Raider extends Body {
  team: "raider";
  kind: UnitKind;
  mate: UnitKind | null;
  spec: RaiderSpec;
  boss: boolean;
  might: number;
  row: number;
  x: number;
  slowUntil: number;
  /** lompat atau nembus cuma sekali */
  leaped: boolean;
  /** lagi melayang (lompat atau pindah baris): mulai, lama, dan dari mana */
  leapAt: number;
  leapFor: number;
  leapFrom: { x: number; row: number } | null;
  nextSummon: number;
  nextHop: number;
  walking: boolean;
}

export type Fighter = Guard | Raider;

export interface Drop {
  id: number;
  x: number;
  row: number;
  value: number;
  born: number;
  until: number;
  from: "langit" | "karakter";
}

export interface Card {
  kind: GuardKind;
  cost: number;
  readyAt: number;
  recharge: number;
}

interface Shot {
  hitsAt: number;
  from: number;
  target: number;
  row: number;
  x: number;
  damage: number;
  /** pukulan keberapa, buat efek tiap sekian kali */
  hit: number;
  /** punya siapa serangannya: badannya sendiri atau tunggangannya */
  spec: GuardSpec | RaiderSpec;
}

interface Spawn {
  at: number;
  kind: UnitKind;
  mate: UnitKind | null;
  row: number;
  boss: boolean;
}

export interface Spot {
  x: number;
  row: number;
}

export type SiegeEvent =
  | { type: "attack"; id: number; from: Spot; to: Spot; style: AttackStyle; delay: number; tier: Tier; mount: boolean }
  | { type: "damage"; id: number; at: Spot; amount: number }
  | { type: "heal"; id: number; at: Spot; amount: number }
  | { type: "die"; id: number; at: Spot; team: "guard" | "raider"; boss: boolean }
  | { type: "dodge"; at: Spot }
  | { type: "burn"; at: Spot }
  | { type: "splash"; at: Spot }
  | { type: "scream"; from: Spot; to: Spot }
  | { type: "drum"; at: Spot }
  | { type: "stomp"; id: number; at: Spot }
  | { type: "leap"; id: number }
  | { type: "vanish"; from: Spot; to: Spot }
  | { type: "steal"; at: Spot; amount: number }
  | { type: "place"; id: number; at: Spot }
  | { type: "fuse"; id: number; at: Spot; name: string; count: number; tier: Tier; evolved: boolean }
  | { type: "ride"; id: number; at: Spot; name: string }
  | { type: "ultimate"; id: number; at: Spot; style: AttackStyle }
  | { type: "trap"; kind: TrapKind; at: Spot; left: number }
  | { type: "dig"; at: Spot }
  | { type: "drop"; id: number }
  | { type: "collect"; at: Spot; value: number }
  | { type: "rescue"; row: number }
  | { type: "warn"; big: boolean; boss: boolean }
  | { type: "wave"; wave: number; big: boolean }
  | { type: "breach"; row: number };

export type Rescue = "siap" | "jalan" | "abis";

export interface Siege {
  time: number;
  level: Level;
  side: Side;
  rng: Rng;
  power: number;
  guards: Guard[];
  raiders: Raider[];
  drops: Drop[];
  cards: Card[];
  rescues: { state: Rescue; x: number }[];
  /** gelombang yang udah keluar */
  wave: number;
  nextWave: number;
  warned: boolean;
  queue: Spawn[];
  shots: Shot[];
  events: SiegeEvent[];
  result: "menang" | "kalah" | null;
  nextSky: number;
  ranks: Ranks;
  /** baris yang barusan dipake, biar acaknya nggak numpuk */
  lastRows: number[];
  waveWeight: number;
  ids: number;
}

export function createSiege(level: Level, deck: readonly GuardKind[], seed: number, ranks: Ranks = {}): Siege {
  return {
    time: 0, level, side: level.side, rng: makeRng(seed), power: level.power, guards: [], raiders: [], drops: [],
    cards: deck.map((kind) => ({ kind, cost: guardSpec(kind).cost, readyAt: 0, recharge: guardSpec(kind).recharge })),
    rescues: Array.from({ length: LANES }, () => ({ state: "siap", x: BREACH_X })),
    wave: 0, nextWave: FIRST_WAVE, warned: false, queue: [], shots: [], events: [], result: null, nextSky: 4, ranks, lastRows: [], waveWeight: 1, ids: 1,
  };
}

/* ------------------------------------------------------------------ pertanyaan */

export const spotOf = (f: Fighter): Spot => ({ x: f.team === "guard" ? f.col : f.x, row: f.row });
export const guardAt = (s: Siege, col: number, row: number): Guard | undefined => s.guards.find((g) => g.col === col && g.row === row && g.hp > 0);
export const inField = (col: number, row: number): boolean => col >= 0 && col < TILES && row >= 0 && row < LANES;
const has = (f: Fighter, ability: Ability, spec: GuardSpec | RaiderSpec = f.spec): boolean => spec.abilities.includes(ability);
/** kuatnya satu kemampuan: level karakter kali tumpukan fusion yang kemampuannya sama */
const strength = (f: Fighter, ability: Ability, spec: GuardSpec | RaiderSpec = f.spec): number => abilityPower(f.rank) * ("boost" in spec ? (spec.boost[ability] ?? 1) : 1);
/** jebakan nggak ngalangin jalan dan nggak bisa diserang */
const solid = (g: Guard): boolean => g.hp > 0 && !isTrap(g.kind);
const tileOf = (g: Guard): Tile => ({ kind: g.kind, recipe: g.recipe, mount: g.mount?.kind ?? null });
/** Karakter ini boleh ditaruh di atas yang udah ada? */
export const canMerge = (there: Guard, extra: GuardKind): boolean => merge(tileOf(there), extra) !== null;
const flying = (s: Siege, r: Raider): boolean => r.leapFrom !== null && s.time < r.leapAt + r.leapFor;

export type Refusal = "belum-siap" | "kurang" | "penuh" | "luar" | "selesai";

/** Kenapa kartu ini nggak bisa ditaruh di petak itu; null = bisa. */
export function refusal(s: Siege, card: Card, col: number, row: number): Refusal | null {
  if (s.result) return "selesai";
  if (!inField(col, row)) return "luar";
  if (s.time < card.readyAt) return "belum-siap";
  if (s.power < card.cost) return "kurang";
  const there = guardAt(s, col, row);
  if (there && !canMerge(there, card.kind)) return "penuh";
  return null;
}

/** Seberapa jauh gelombangnya udah jalan, 0..1. */
export function progress(s: Siege): number {
  const span = s.wave === 0 ? FIRST_WAVE : WAVE_GAP;
  const part = s.wave >= s.level.waves ? 0 : Math.max(0, Math.min(1, 1 - (s.nextWave - s.time) / span));
  return Math.min(1, (s.wave + part) / s.level.waves);
}

export const bossOf = (s: Siege): Raider | undefined => s.raiders.find((r) => r.boss && r.hp > 0);
export const rescuesLeft = (s: Siege): number => s.rescues.filter((r) => r.state === "siap").length;
/** Bintang kalau menang sekarang: semua penyelamat utuh 3, sisa minimal tiga 2. */
export const starsNow = (s: Siege): 1 | 2 | 3 => (rescuesLeft(s) === LANES ? 3 : rescuesLeft(s) >= 3 ? 2 : 1);

/* ------------------------------------------------------------------ perintah pemain */

function rankFor(s: Siege, kind: GuardKind): number {
  // karakter khusus petualangan nggak ada di toko: ikut kuat bareng dunianya
  return isExtra(kind) ? 1 + Math.floor(s.level.index / 10) : (s.ranks[kind] ?? 1);
}

const hpAt = (hp: number, rank: number): number => Math.round(hp * (1 + RANK_STATS * (rank - 1)));

function makeGuard(s: Siege, tile: Tile, col: number, row: number, rank: number): Guard {
  const spec = guardSpec(tile.kind, tile.recipe);
  const mount = tile.mount ? { kind: tile.mount, spec: guardSpec(tile.mount), nextAttack: s.time + 0.8, hits: 0 } : null;
  const hp = isTrap(tile.kind) ? 1 : hpAt(spec.hp + (mount?.spec.hp ?? 0), rank);
  return {
    team: "guard", id: s.ids++, kind: tile.kind, recipe: tile.recipe, spec, mount, col, row, hp, maxHp: hp, rank, hits: 0, struck: 0,
    nextAttack: s.time + 0.6, nextSpecial: s.time + 1, stunUntil: 0, frozenUntil: 0, thawedUntil: 0, burnUntil: 0, burnDps: 0, nextBurn: 0,
    nextPower: makersIn(tile.kind, tile.recipe) > 0 ? s.time + PRODUCER.first : Infinity, nextUltimate: s.time + 2,
    uses: isTrap(tile.kind) ? TRAP[tile.kind].uses : 0, armedAt: isTrap(tile.kind) ? s.time + TRAP[tile.kind].arm : 0,
  };
}

/** Beli dan langsung taruh. Di atas temen yang cocok = fusion atau naik tunggangan. */
export function play(s: Siege, index: number, col: number, row: number): boolean {
  const card = s.cards[index];
  if (!card || refusal(s, card, col, row)) return false;
  s.power -= card.cost;
  card.readyAt = s.time + card.recharge;
  const there = guardAt(s, col, row);
  const joined = there && merge(tileOf(there), card.kind);
  if (!there || !joined) {
    const made = makeGuard(s, { kind: card.kind, recipe: [], mount: null }, col, row, rankFor(s, card.kind));
    s.guards.push(made);
    s.events.push({ type: "place", id: made.id, at: spotOf(made) });
    return true;
  }
  const parts = 1 + there.recipe.length;
  const ride = joined.recipe.length === there.recipe.length;
  // level hasilnya rata-rata semua bahan; naik tunggangan nggak ngubah level
  // level penghasil power cuma ngaruh ke powernya, jadi nggak ikut nentuin kuatnya petarung
  const fighters = parts - makersIn(there.kind, there.recipe);
  const rank = ride
    ? (isMount(there.kind) ? rankFor(s, card.kind) : there.rank)
    : isProducer(card.kind) ? there.rank : (there.rank * fighters + rankFor(s, card.kind)) / (fighters + 1);
  const made = makeGuard(s, joined, col, row, rank);
  // luka lama kebawa sebagian: yang baru gabung bawa darah penuh
  made.hp = Math.round(made.maxHp * Math.min(1, 0.5 + (there.hp / there.maxHp) * 0.5));
  made.nextUltimate = Math.max(made.nextUltimate, there.nextUltimate);
  if (Number.isFinite(there.nextPower)) made.nextPower = there.nextPower;
  s.guards = s.guards.filter((g) => g !== there);
  s.guards.push(made);
  if (ride && made.mount) s.events.push({ type: "ride", id: made.id, at: spotOf(made), name: `${made.spec.name} + ${made.mount.spec.name}` });
  else s.events.push({ type: "fuse", id: made.id, at: spotOf(made), name: made.spec.name, count: made.recipe.length, tier: made.spec.tier, evolved: made.spec.tier > there.spec.tier });
  return true;
}

export const refundOf = (g: Guard): number => Math.floor(((g.spec.cost + (g.mount?.spec.cost ?? 0)) * REFUND * (g.hp / g.maxHp)) / 5) * 5;

/** Angkat penjaga dari petaknya, sebagian power balik. */
export function dig(s: Siege, col: number, row: number): boolean {
  const there = guardAt(s, col, row);
  if (!there || s.result) return false;
  s.power = Math.min(POWER_MAX, s.power + refundOf(there));
  s.guards = s.guards.filter((g) => g !== there);
  s.events.push({ type: "dig", at: spotOf(there) });
  return true;
}

export function collect(s: Siege, id: number): boolean {
  const drop = s.drops.find((d) => d.id === id);
  if (!drop || s.result) return false;
  s.drops = s.drops.filter((d) => d !== drop);
  s.power = Math.min(POWER_MAX, s.power + drop.value);
  s.events.push({ type: "collect", at: { x: drop.x, row: drop.row }, value: drop.value });
  return true;
}

/* ------------------------------------------------------------------ kena dan sembuh */

function hurt(s: Siege, f: Fighter, raw: number): number {
  if (f.hp <= 0) return 0;
  const cover = f.team === "guard" && f.mount ? RIDE[f.mount.kind].guard : 1;
  const amount = Math.min(f.hp, raw * cover * (has(f, "tebal") ? Math.max(0.35, 1 - 0.25 * strength(f, "tebal")) : 1));
  if (amount <= 0) return 0;
  f.hp -= amount;
  s.events.push({ type: "damage", id: f.id, at: spotOf(f), amount: Math.round(amount) });
  if (f.hp <= 0.001) {
    f.hp = 0;
    s.events.push({ type: "die", id: f.id, at: spotOf(f), team: f.team, boss: f.team === "raider" && f.boss });
  }
  return amount;
}

function heal(s: Siege, f: Fighter, amount: number): void {
  const real = Math.min(amount, f.maxHp - f.hp);
  if (real < 1 || f.hp <= 0) return;
  f.hp += real;
  s.events.push({ type: "heal", id: f.id, at: spotOf(f), amount: Math.round(real) });
}

const sturdy = (f: Fighter): number => (f.team === "raider" && f.boss ? 0.35 : 1);

function stun(s: Siege, f: Fighter, seconds: number): void {
  f.stunUntil = Math.max(f.stunUntil, s.time + seconds * sturdy(f));
}

function freeze(s: Siege, f: Fighter, seconds: number): void {
  if (s.time < f.thawedUntil) return;
  f.frozenUntil = s.time + seconds * sturdy(f);
  f.thawedUntil = f.frozenUntil + 2.5;
}

function ignite(s: Siege, f: Fighter, dps: number): void {
  f.burnDps = Math.max(s.time < f.burnUntil ? f.burnDps : 0, dps);
  f.burnUntil = s.time + BURN.seconds;
  if (f.nextBurn < s.time) f.nextBurn = s.time + 0.5;
}

/** Satu pukulan ke satu sasaran, lengkap sama efek nempelnya. */
function strike(s: Siege, by: Fighter, target: Fighter, damage: number, hit: number, spec: GuardSpec | RaiderSpec = by.spec): void {
  if (target.hp <= 0) return;
  if (has(target, "kelit")) {
    target.struck += Math.min(0.6, strength(target, "kelit") / 3);
    if (target.struck >= 0.999) {
      target.struck -= 1;
      s.events.push({ type: "dodge", at: spotOf(target) });
      return;
    }
  }
  const done = hurt(s, target, damage);
  if (by.hp > 0 && (has(by, "isap", spec) || has(by, "tembus", spec))) heal(s, by, done * LIFESTEAL * Math.max(strength(by, "isap", spec), strength(by, "tembus", spec)));
  if (target.hp <= 0) return;
  if (has(by, "bara", spec)) ignite(s, target, BURN.dps * strength(by, "bara", spec));
  if (has(by, "dorong", spec) && hit % 3 === 0) {
    stun(s, target, 0.5 * strength(by, "dorong", spec));
    if (target.team === "raider" && !target.boss) target.x = Math.min(SPAWN_X, target.x + 0.7);
  }
  if (has(by, "dingin", spec)) {
    if (target.team === "raider") target.slowUntil = s.time + 2 * strength(by, "dingin", spec);
    if (hit % 4 === 0) freeze(s, target, 0.8);
  }
}

function steal(s: Siege, by: Fighter): void {
  const amount = (by.team === "guard" ? STEAL_GAIN : Math.min(s.power, STEAL_LOSS)) * Math.min(4, strength(by, "nyolong"));
  if (amount <= 0) return;
  s.power = Math.max(0, Math.min(POWER_MAX, s.power + (by.team === "guard" ? amount : -amount)));
  s.events.push({ type: "steal", at: spotOf(by), amount: by.team === "guard" ? amount : -amount });
}

/** Serangan penjaga nyampe: sasaran utama, terus yang ikut kena. */
function landGuard(s: Siege, by: Guard, shot: Shot, spec: GuardSpec): void {
  const foes = s.raiders.filter((r) => r.hp > 0 && !flying(s, r));
  let target = foes.find((r) => r.id === shot.target);
  // sasarannya keburu tumbang: kena yang di belakangnya
  target ??= foes.filter((r) => r.row === shot.row && Math.abs(r.x - shot.x) < 1.4).sort((a, b) => a.x - b.x)[0];
  if (!target) return;
  const main = target;
  strike(s, by, main, shot.damage, shot.hit, spec);
  const near = (rows: number, wide: number): Raider[] => foes.filter((r) => r !== main && Math.abs(r.row - main.row) <= rows && Math.abs(r.x - main.x) <= wide);
  if (has(by, "kuah", spec)) {
    s.events.push({ type: "splash", at: spotOf(main) });
    for (const r of near(1, 1)) strike(s, by, r, shot.damage * Math.min(1, SPLASH * strength(by, "kuah", spec)), 1, spec);
  }
  if (has(by, "tebas", spec)) for (const r of near(1, 0.9)) strike(s, by, r, shot.damage * Math.min(1, CLEAVE * strength(by, "tebas", spec)), 1, spec);
  if (has(by, "sapu", spec)) {
    for (const r of foes) {
      const gap = r.x - by.col;
      if (r === main || r.row !== by.row || gap < -0.4 || gap > spec.reach) continue;
      strike(s, by, r, shot.damage * (gap > FAR_SWEEP.from && spec.reach > 5 ? FAR_SWEEP.damage : 1), shot.hit, spec);
    }
  } else if (spec.tier >= 1) {
    const behind = foes.filter((r) => r !== main && r.row === main.row && r.x >= main.x - 0.2 && r.x - main.x <= PIERCE.reach).sort((a, b) => a.x - b.x)[0];
    if (behind) strike(s, by, behind, shot.damage * PIERCE.damage, 1, spec);
  }
}

/** Pas pelurunya nyampe (atau ayunannya kena). */
function land(s: Siege, shot: Shot): void {
  const by = s.guards.find((g) => g.id === shot.from) ?? s.raiders.find((r) => r.id === shot.from);
  if (!by) return;
  if (by.team === "guard") {
    if ("boost" in shot.spec) landGuard(s, by, shot, shot.spec);
  } else {
    const target = s.guards.find((g) => g.id === shot.target && g.hp > 0) ?? s.guards.find((g) => solid(g) && g.col === Math.round(shot.x) && g.row === shot.row);
    if (!target) return;
    strike(s, by, target, shot.damage, shot.hit);
    const near = (cols: number, rows: number): Guard[] => s.guards.filter((g) => g !== target && solid(g) && Math.abs(g.col - target.col) <= cols && Math.abs(g.row - target.row) <= rows);
    if (has(by, "kuah")) {
      s.events.push({ type: "splash", at: spotOf(target) });
      for (const g of near(1, 1)) strike(s, by, g, shot.damage * 0.35, 1);
    }
    if (has(by, "tebas")) for (const g of near(0, 1)) strike(s, by, g, shot.damage * CLEAVE, 1);
    if (has(by, "sapu")) for (const g of near(1, 0)) if (g.col < target.col) strike(s, by, g, shot.damage * CLEAVE, 1);
  }
  if (has(by, "nyolong", shot.spec)) steal(s, by);
}

const thrown = (style: AttackStyle): boolean => style !== "pukul" && style !== "sapu" && style !== "tusuk";

function launch(s: Siege, by: Fighter, target: Fighter, damage: number, hit: number, spec: GuardSpec | RaiderSpec, mount: boolean): void {
  const from = spotOf(by);
  const to = spotOf(target);
  const delay = 0.16 + (thrown(spec.style) ? Math.abs(to.x - from.x) / SHOT_SPEED : 0);
  s.events.push({ type: "attack", id: by.id, from, to, style: spec.style, delay, tier: "tier" in spec ? spec.tier : 0, mount });
  s.shots.push({ hitsAt: s.time + delay, from: by.id, target: target.id, row: target.row, x: to.x, damage, hit, spec });
}

function attack(s: Siege, by: Fighter, target: Fighter): void {
  const from = spotOf(by);
  const friends: readonly Fighter[] = by.team === "guard" ? s.guards : s.raiders;
  const commander = friends.some((g) => g !== by && g.hp > 0 && has(g, "komando") && Math.abs(spotOf(g).x - from.x) <= 1.2 && Math.abs(g.row - by.row) <= 1);
  const rage = has(by, "amuk") && by.hp < by.maxHp / 2 ? 0.65 : 1;
  const slow = by.team === "raider" && s.time < by.slowUntil ? 1.4 : 1;
  const ride = by.team === "guard" && by.mount ? RIDE[by.mount.kind].haste : 1;
  by.nextAttack = s.time + by.spec.cooldown * rage * slow * ride * (commander ? 0.8 : 1);
  by.hits += 1;
  const might = by.team === "raider" ? by.might * (by.boss ? BOSS.dmg : 1) : 1 + RANK_STATS * (by.rank - 1);
  const damage = by.spec.dmg * might * (has(by, "jitu") && by.hits % 4 === 0 ? 1 + strength(by, "jitu") : 1);
  launch(s, by, target, damage, by.hits, by.spec, false);
  if (by.team === "guard" && by.spec.tier >= 2) {
    // evolusi kedua: satu serangan tambahan ke tiap baris sebelah
    for (const row of [by.row - 1, by.row + 1]) {
      const side = s.raiders.filter((r) => r.hp > 0 && r.row === row && !flying(s, r) && r.x <= TILES - 0.2 && r.x >= by.col - 0.6 && r.x - by.col <= by.spec.reach).sort((a, b) => a.x - b.x)[0];
      if (side) launch(s, by, side, damage * SPREAD, 1, by.spec, false);
    }
  }
}

/* ------------------------------------------------------------------ giliran */

const helpless = (s: Siege, f: Fighter): boolean => s.time < f.stunUntil || s.time < f.frozenUntil;

/** Penyerang paling depan di baris ini yang udah masuk jangkauan. */
function preyOf(s: Siege, g: Guard, spec: GuardSpec = g.spec): Raider | undefined {
  let best: Raider | undefined;
  for (const r of s.raiders) {
    if (r.hp <= 0 || flying(s, r) || r.x > TILES - 0.2) continue;
    if (r.row !== g.row && !(has(g, "tebas", spec) && Math.abs(r.row - g.row) === 1 && r.x - g.col <= 1.25)) continue;
    const gap = r.x - g.col;
    if (gap < -0.6 || gap > spec.reach) continue;
    // baris sendiri didahuluin
    if (!best || (r.row === g.row && best.row !== g.row) || (r.x < best.x && (r.row === g.row) === (best.row === g.row))) best = r;
  }
  return best;
}

function guardTurn(s: Siege, g: Guard): void {
  if (s.time >= g.nextPower) {
    g.nextPower = s.time + makerEvery(s.ranks[PRODUCER_OF[s.side]] ?? 1);
    dropPower(s, g.col + 0.25, g.row, "karakter", DROP_VALUE * makersIn(g.kind, g.recipe));
  }
  if (!isTrap(g.kind) && !canFight(g.kind, g.recipe)) return;
  if (isTrap(g.kind)) return trapTurn(s, g, g.kind);
  if (helpless(s, g)) return;
  if (g.mount && s.time >= g.mount.nextAttack) {
    const { spec } = g.mount;
    const prey = preyOf(s, g, spec);
    if (prey) {
      g.mount.nextAttack = s.time + spec.cooldown;
      g.mount.hits += 1;
      const damage = spec.dmg * (1 + RANK_STATS * (g.rank - 1)) * (spec.abilities.includes("jitu") && g.mount.hits % 4 === 0 ? 2 : 1);
      launch(s, g, prey, damage, g.mount.hits, spec, true);
    }
  }
  if (g.spec.tier === 3 && s.time >= g.nextUltimate) ultimate(s, g);
  if (s.time >= g.nextSpecial) guardSpecial(s, g);
  if (s.time < g.nextAttack) return;
  const prey = preyOf(s, g);
  if (prey) attack(s, g, prey);
}

/** Jurus pamungkas badan Legenda: tiga baris di depannya disapu habis-habisan. */
function ultimate(s: Siege, g: Guard): void {
  const foes = s.raiders.filter((r) => r.hp > 0 && !flying(s, r) && Math.abs(r.row - g.row) <= 1 && r.x >= g.col - 0.6 && r.x < TILES);
  if (foes.length === 0) return;
  g.nextUltimate = s.time + ULTIMATE.every;
  s.events.push({ type: "ultimate", id: g.id, at: spotOf(g), style: g.spec.style });
  const damage = g.spec.dmg * (1 + RANK_STATS * (g.rank - 1)) * ULTIMATE.damage;
  for (const r of foes) {
    strike(s, g, r, damage * (r.row === g.row ? 1 : 0.6) * (r.boss ? 0.6 : 1), 1);
    stun(s, r, ULTIMATE.stun);
  }
}

function trapTurn(s: Siege, g: Guard, kind: TrapKind): void {
  if (s.time < g.armedAt) return;
  const victim = s.raiders.find((r) => r.hp > 0 && r.row === g.row && !flying(s, r) && Math.abs(r.x - g.col) <= TRAP_REACH);
  if (!victim) return;
  const { damage, stun: seconds, rest } = TRAP[kind];
  const hit = damage * (1 + 0.25 * (g.rank - 1));
  g.uses -= 1;
  g.armedAt = s.time + rest;
  s.events.push({ type: "trap", kind, at: spotOf(g), left: g.uses });
  if (kind === "mercon") {
    for (const r of s.raiders) {
      if (r.hp <= 0 || flying(s, r) || Math.abs(r.row - g.row) > 1 || Math.abs(r.x - g.col) > 1.5) continue;
      hurt(s, r, hit * (r.row === g.row ? 1 : 0.7));
      stun(s, r, seconds);
    }
  } else if (kind === "kubur") hurt(s, victim, victim.boss ? hit : victim.maxHp * 9);
  else {
    hurt(s, victim, hit);
    stun(s, victim, seconds);
    if (kind === "pisang" && victim.hp > 0 && !victim.boss) leap(s, victim, Math.min(SPAWN_X, victim.x + 2.4), victim.row, 0.55);
  }
  if (g.uses <= 0) g.hp = 0;
}

function guardSpecial(s: Siege, g: Guard): void {
  const near = (reach: number, rows: number): Raider[] => s.raiders.filter((r) => r.hp > 0 && !flying(s, r) && Math.abs(r.x - g.col) <= reach && Math.abs(r.row - g.row) <= rows);
  if (has(g, "lompat")) {
    const under = near(STOMP.reach, 0).sort((a, b) => a.x - b.x)[0];
    if (under) {
      g.nextSpecial = s.time + STOMP.every;
      s.events.push({ type: "stomp", id: g.id, at: spotOf(under) });
      strike(s, g, under, STOMP.damage * strength(g, "lompat"), 1);
      stun(s, under, 0.8);
      return;
    }
  }
  if (has(g, "sembuh")) {
    const friend = s.guards
      .filter((a) => solid(a) && a.hp < a.maxHp - 1 && Math.abs(a.col - g.col) <= 2 && Math.abs(a.row - g.row) <= 1)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (friend) {
      g.nextSpecial = s.time + HEAL.every;
      heal(s, friend, HEAL.amount * strength(g, "sembuh") * (g.recipe.length > 0 ? 1.4 : 1));
      return;
    }
  }
  if (has(g, "kentongan") && near(DRUM.reach, 1).length > 0) {
    g.nextSpecial = s.time + DRUM.every;
    for (const r of near(DRUM.reach, 1)) stun(s, r, Math.min(3, DRUM.stun * strength(g, "kentongan")));
    s.events.push({ type: "drum", at: spotOf(g) });
    return;
  }
  if (has(g, "jerit")) {
    const prey = preyOf(s, g);
    if (prey) {
      g.nextSpecial = s.time + SCREAM.every;
      stun(s, prey, Math.min(3.5, SCREAM.stun * strength(g, "jerit")));
      s.events.push({ type: "scream", from: spotOf(g), to: spotOf(prey) });
    }
  }
}

/** Penjaga yang ngalangin jalan: paling deket di depan penyerang. */
function wallOf(s: Siege, r: Raider): Guard | undefined {
  let best: Guard | undefined;
  for (const g of s.guards) {
    if (!solid(g) || g.row !== r.row || g.col > r.x + 0.35) continue;
    if (!best || g.col > best.col) best = g;
  }
  return best;
}

function leap(s: Siege, r: Raider, x: number, row: number, seconds: number): void {
  r.leapFrom = { x: r.x, row: r.row };
  r.leapAt = s.time;
  r.leapFor = seconds;
  r.x = x;
  r.row = row;
}

function raiderTurn(s: Siege, r: Raider): void {
  r.walking = false;
  if (r.leapFrom && s.time >= r.leapAt + r.leapFor) r.leapFrom = null;
  if (flying(s, r) || helpless(s, r)) return;
  if (r.boss) bossTurn(s, r);
  if (flying(s, r)) return;
  if (s.time >= r.nextSpecial) raiderSpecial(s, r);
  const wall = wallOf(s, r);
  if (wall && r.x - wall.col <= r.spec.reach && r.x < TILES + 0.1) {
    if (has(r, "lompat") && !r.leaped && !r.boss) {
      r.leaped = true;
      s.events.push({ type: "leap", id: r.id });
      leap(s, r, wall.col - 0.75, r.row, 0.6);
      return;
    }
    if (s.time >= r.nextAttack) attack(s, r, wall);
    return;
  }
  if (has(r, "tembus") && !r.leaped && !r.boss && r.x < 6.6) {
    r.leaped = true;
    const to = { x: Math.max(1.4, r.x - 2.1), row: r.row };
    s.events.push({ type: "vanish", from: spotOf(r), to });
    r.x = to.x;
    r.stunUntil = s.time + 0.5;
    return;
  }
  const led = s.raiders.some((o) => o !== r && o.hp > 0 && has(o, "komando") && Math.abs(o.x - r.x) <= 1.6 && Math.abs(o.row - r.row) <= 1);
  const rage = has(r, "amuk") && r.hp < r.maxHp / 2 ? 1.5 : 1;
  const slow = s.time < r.slowUntil ? 0.55 : 1;
  r.walking = true;
  r.x -= r.spec.speed * (r.boss ? BOSS.speed : 1) * rage * slow * (led ? 1.25 : 1) * TICK;
}

function raiderSpecial(s: Siege, r: Raider): void {
  if (has(r, "sembuh")) {
    const friend = s.raiders.filter((a) => a.hp > 0 && a.hp < a.maxHp - 1 && Math.abs(a.x - r.x) <= 2 && Math.abs(a.row - r.row) <= 1).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (friend) {
      heal(s, friend, HEAL.amount * r.might);
      r.nextSpecial = s.time + HEAL.every;
    }
  }
  if (has(r, "jerit")) {
    const wall = wallOf(s, r);
    if (wall && r.x - wall.col <= 4 && r.x < TILES) {
      stun(s, wall, SCREAM.stun);
      s.events.push({ type: "scream", from: spotOf(r), to: spotOf(wall) });
      r.nextSpecial = s.time + SCREAM.every + 1;
    }
  }
  if (has(r, "kentongan")) {
    const near = s.guards.filter((g) => solid(g) && Math.abs(g.col - r.x) <= DRUM.reach && Math.abs(g.row - r.row) <= 1);
    if (near.length > 0) {
      for (const g of near) stun(s, g, DRUM.stun);
      s.events.push({ type: "drum", at: spotOf(r) });
      r.nextSpecial = s.time + DRUM.every + 1;
    }
  }
}

function bossTurn(s: Siege, r: Raider): void {
  if (s.time >= r.nextSummon && r.x < TILES) {
    r.nextSummon = s.time + BOSS.summon;
    const pool = s.level.raiders;
    for (let i = 0; i < 2; i++) {
      const kind = pool[Math.floor(s.rng() * pool.length)];
      if (kind) s.queue.push({ at: s.time + 0.4 + i * 0.7, kind, mate: null, row: nextRow(s), boss: false });
    }
    s.events.push({ type: "drum", at: spotOf(r) });
  }
  if (s.time >= r.nextHop && r.x < TILES - 0.5) {
    r.nextHop = s.time + BOSS.hop;
    const row = (r.row + 1 + Math.floor(s.rng() * (LANES - 1))) % LANES;
    s.events.push({ type: "leap", id: r.id });
    leap(s, r, r.x, row, 0.9);
  }
}

function burnTurn(s: Siege, f: Fighter): void {
  if (f.hp <= 0 || s.time > f.burnUntil || s.time < f.nextBurn) return;
  f.nextBurn = s.time + 0.5;
  s.events.push({ type: "burn", at: spotOf(f) });
  hurt(s, f, f.burnDps * 0.5);
}

/* ------------------------------------------------------------------ gelombang, power, penyelamat */

/** Baris acak, tapi nggak numpuk: tiga baris terakhir yang kepake dihindarin. */
function nextRow(s: Siege): number {
  const open = [0, 1, 2, 3, 4].filter((row) => !s.lastRows.includes(row));
  const row = open[Math.floor(s.rng() * open.length)] ?? Math.floor(s.rng() * LANES);
  s.lastRows = [...s.lastRows, row].slice(-2);
  return row;
}

function sendWave(s: Siege): void {
  const { level } = s;
  const big = level.big.includes(s.wave);
  const last = s.wave === level.waves - 1;
  let budget = level.budget(s.wave) * (big ? 1.5 : 1);
  let at = s.time;
  const add = (kind: UnitKind, mate: UnitKind | null, boss: boolean): void => {
    s.queue.push({ at, kind, mate, row: boss ? 2 : nextRow(s), boss });
    at += (big ? 0.7 : 1.5) + s.rng() * (big ? 1.1 : 2.4);
  };
  if (last && level.boss) {
    add(level.boss.kind, level.boss.mate, true);
    budget *= 0.6;
  }
  // yang baru dikenalin pasti muncul di gelombang kedua
  if (level.fresh && s.wave === 1) {
    add(level.fresh, null, false);
    budget -= raiderSpec(level.fresh).weight;
  }
  for (let guard = 0; guard < 40 && budget > 0.4; guard++) {
    // gelombang pertama cuma yang ringan
    const pool = level.raiders.filter((k) => raiderSpec(k).weight <= budget + 0.5 && (s.wave > 0 || raiderSpec(k).weight <= 1.5));
    const kind = pool[Math.floor(s.rng() * pool.length)] ?? (guard === 0 ? level.raiders[0] : undefined);
    if (!kind) break;
    add(kind, null, false);
    budget -= raiderSpec(kind).weight;
  }
  s.waveWeight = Math.max(1, s.queue.length + s.raiders.length);
  s.events.push({ type: "wave", wave: s.wave, big });
  s.wave += 1;
  s.warned = false;
  s.nextWave = s.time + WAVE_GAP + (big ? 6 : 0);
}

function waves(s: Siege): void {
  if (s.wave < s.level.waves) {
    const left = s.queue.length + s.raiders.length;
    // gelombang kemarin hampir abis: yang berikutnya dimajuin
    if (s.wave > 0 && left <= s.waveWeight * 0.3 && s.nextWave - s.time > WAVE_MIN_GAP) s.nextWave = s.time + WAVE_MIN_GAP;
    const big = s.level.big.includes(s.wave);
    if (big && !s.warned && s.nextWave - s.time <= BIG_WARNING) {
      s.warned = true;
      s.events.push({ type: "warn", big, boss: s.level.boss !== null && s.wave === s.level.waves - 1 });
    }
    if (s.time >= s.nextWave) sendWave(s);
  }
  const due = s.queue.filter((q) => s.time >= q.at);
  if (due.length === 0) return;
  s.queue = s.queue.filter((q) => s.time < q.at);
  for (const q of due) s.raiders.push(makeRaider(s, q));
}

function makeRaider(s: Siege, q: Spawn): Raider {
  const spec = raiderSpec(q.kind, q.mate);
  const { might } = s.level;
  const hp = Math.round(spec.hp * might * (q.boss ? BOSS.hp : 1));
  return {
    team: "raider", id: s.ids++, kind: q.kind, mate: q.mate, spec, boss: q.boss, might, row: q.row, x: SPAWN_X, hp, maxHp: hp, rank: 1, hits: 0, struck: 0,
    nextAttack: 0, nextSpecial: s.time + 4, stunUntil: 0, frozenUntil: 0, thawedUntil: 0, burnUntil: 0, burnDps: 0, nextBurn: 0,
    slowUntil: 0, leaped: s.rng() >= LEAP_CHANCE && spec.abilities.includes("lompat"), leapAt: 0, leapFor: 0, leapFrom: null, nextSummon: s.time + 9, nextHop: s.time + BOSS.hop, walking: true,
  };
}

function dropPower(s: Siege, x: number, row: number, from: Drop["from"], value = DROP_VALUE): void {
  const drop: Drop = { id: s.ids++, x, row, value, born: s.time, until: s.time + DROP_LIFE, from };
  s.drops.push(drop);
  s.events.push({ type: "drop", id: drop.id });
}

function sky(s: Siege): void {
  s.drops = s.drops.filter((d) => s.time < d.until);
  if (s.time < s.nextSky) return;
  s.nextSky = s.time + SKY_EVERY * (0.85 + s.rng() * 0.3);
  dropPower(s, 0.6 + s.rng() * (TILES - 2), Math.floor(s.rng() * LANES), "langit");
}

function rescueTurn(s: Siege): void {
  s.rescues.forEach((rescue, row) => {
    if (rescue.state === "siap" && s.raiders.some((r) => r.hp > 0 && r.row === row && r.x <= RESCUE_X && !flying(s, r))) {
      rescue.state = "jalan";
      s.events.push({ type: "rescue", row });
    }
    if (rescue.state !== "jalan") return;
    const before = rescue.x;
    rescue.x += RESCUE_SPEED * TICK;
    for (const r of s.raiders) {
      if (r.hp <= 0 || r.row !== row || r.x > rescue.x + 0.3 || r.x < before - 0.6) continue;
      if (!r.boss) {
        hurt(s, r, r.maxHp * 9);
        continue;
      }
      // bos nggak langsung tumbang, tapi mental jauh dan penyelamatnya abis di situ
      hurt(s, r, r.maxHp * BOSS.rescue);
      if (r.hp > 0) leap(s, r, Math.min(TILES - 1, r.x + 5), row, 0.9);
      stun(s, r, 3);
      rescue.state = "abis";
    }
    if (rescue.x > TILES + 1) rescue.state = "abis";
  });
  const through = s.raiders.find((r) => r.hp > 0 && r.x <= BREACH_X);
  if (through) {
    s.result = "kalah";
    s.events.push({ type: "breach", row: through.row });
  }
}

export function step(s: Siege): void {
  if (s.result) return;
  s.time += TICK;
  waves(s);
  sky(s);
  const due = s.shots.filter((shot) => s.time >= shot.hitsAt);
  if (due.length > 0) {
    s.shots = s.shots.filter((shot) => s.time < shot.hitsAt);
    for (const shot of due) land(s, shot);
  }
  for (const g of s.guards) {
    burnTurn(s, g);
    if (g.hp > 0) guardTurn(s, g);
  }
  for (const r of s.raiders) {
    burnTurn(s, r);
    if (r.hp > 0) raiderTurn(s, r);
  }
  rescueTurn(s);
  s.guards = s.guards.filter((g) => g.hp > 0);
  s.raiders = s.raiders.filter((r) => r.hp > 0);
  if (!s.result && s.wave >= s.level.waves && s.queue.length === 0 && s.raiders.length === 0) s.result = "menang";
}

/** Karakter paling cocok buat dibawa kalau pemain males milih: penahan, penembak, sisanya campur. */
export function suggestDeck(level: Level, owned: readonly GuardKind[]): readonly GuardKind[] {
  const range = (k: GuardKind): number => (isExtra(k) || isProducer(k) ? 0 : UNITS[k].range);
  const wall = (k: GuardKind): boolean => !isExtra(k) && !isProducer(k) && UNITS[k].role === "Penahan";
  const score = (k: GuardKind): number => {
    if (isProducer(k)) return 0;
    if (isExtra(k)) return EXTRAS[k].role === "tunggangan" ? 7 + EXTRAS[k].after / 20 : EXTRAS[k].role === "penusuk" ? 6.8 : 6.2 + EXTRAS[k].after / 20;
    const u = UNITS[k];
    const fresh = u.starter ? 0 : 0.5;
    if (u.role === "Penahan") return 8 + fresh;
    if (u.range === 4) return 10 + fresh;
    if (u.range === 3) return 6 + fresh + (u.ability === "kuah" ? 1 : 0);
    return 5 + fresh;
  };
  const sorted = owned.filter((k) => sideOf(k) === level.side && !isProducer(k)).sort((a, b) => score(b) - score(a));
  const picked: GuardKind[] = [];
  const role = (test: (k: GuardKind) => boolean): void => {
    const found = sorted.find((k) => !picked.includes(k) && test(k));
    if (found && picked.length < level.deck) picked.push(found);
  };
  role((k) => range(k) === 4);
  role(wall);
  role((k) => range(k) === 3 || range(k) === 4);
  role((k) => isTrap(k));
  role((k) => isMount(k));
  for (const k of sorted) if (picked.length < level.deck && !picked.includes(k)) picked.push(k);
  return picked;
}
