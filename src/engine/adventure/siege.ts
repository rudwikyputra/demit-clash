/**
 * Mode adventure: jaga markas di kiri dari penyerang yang dateng dari kanan.
 * Lapangan 5 baris x 9 kolom. Penjaga berdiri di petak, penyerang jalan mulus (`x` pecahan).
 * Semua aturan di sini murni, tanpa DOM.
 */
import { makeRng, type Rng } from "../rng.ts";
import type { Side, SkillKind, UnitKind } from "../types.ts";
import { type Ability, type AttackStyle, UNITS } from "../units.ts";
import {
  BOOST, type BoostKind, canFight, CARRY, EXTRAS, type GuardKind, guardSpec, type GuardSpec, isExtra, isMount, isProducer, isBoost, isTrap, makerEvery, makersIn, merge, type MountKind, PRODUCER, PRODUCER_OF, partsOf, raiderSpec, type RaiderSpec, type Ranks, RIDE, rides, sideOf, type Tier,
  type Tile, tile, TRAP, type TrapKind,
} from "./guards.ts";
import { type BlastKind, BLASTS, type Cast, castOf } from "./blasts.ts";
import { type BossHit, bossInfo, type BossPhase, phaseFor } from "./bosses.ts";
import { typeOf, type Pick, type ReactionId, type RecipeId, recipesIn, SKILLS } from "./recipes.ts";
import type { Level } from "./levels.ts";
import { affinity, BLIZZARD, DARK, helps, MOON, type WorldRule } from "./rules.ts";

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
/** penghasil power sampai segini penuh; kelebihannya cuma ngasih `rest`, biar power nggak banjir */
export const MAKERS = { full: 8, rest: 0.25 };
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
const FUSE_REST = 0.6;
const ECHO = { damage: 0.28, burst: 0.8 };
const ZONE = { wide: 0.65, tick: 0.5 };
/** `boss` = pengali damage ke bos; `most` = sasaran paling banyak buat petir dan arwah */
const BLAST = { boss: 0.4, nukeBoss: 0.2, char: 0.92, petir: 6, arwah: 5, push: 1.3 };
/** sapuan jarak jauh nggak sekuat yang deket */
const FAR_SWEEP = { from: 2.6, damage: 0.45 };
/** pemburu gabungan: tambahan sakit, dan sejauh berapa baris dia nyari */
const HUNT = { more: 1.6, rows: 2 };
/** jebakan yang kena segerombolan, dan kutukannya */
const SWARM = { wide: 1.2, curse: 1.3, curseFor: 6, hex: 1.5, hexFor: 7 };
/** pukulan ke bos dari jebakan */
const TRAP_REACH = 0.5;
const BOSS = { hp: 5.5, dmg: 1.25, speed: 0.5, hop: 13, rescue: 0.18, first: 5, turn: 1.6 };
/**
 * Musuh gabung: `ritual` = lama aba-abanya, `rows`/`gap` = sejauh apa pasangannya dicari, `bonus` = tambahan darah,
 * `eager` = seberapa cepet mereka nyoba lagi tiap fusion pemain di atas dua.
 */
export const FOE = { ritual: 1.8, rows: 2, gap: 3, bonus: 1.4, eager: 0.1, retry: 1.5 };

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
  mount: { kind: MountKind; herd: readonly MountKind[]; spec: GuardSpec; nextAttack: number; hits: number } | null;
  /** jurus yang udah dipilih; kalau kurang dari tingkat evolusinya berarti masih nunggu dipilih */
  picks: readonly Pick[];
  col: number;
  row: number;
  /** kapan power berikutnya keluar (khusus penghasil power) */
  nextPower: number;
  nextUltimate: number;
  /** khusus jebakan: sisa pakai tiap jenis dan kapan siap */
  uses: Partial<Record<TrapKind, number>>;
  armedAt: number;
  /** jebakan yang dibawa di badan: kapan bisa aktif lagi */
  charge: Partial<Record<TrapKind, number>>;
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
  /** kena kutukan: damage yang masuk nambah segini kali */
  weakUntil: number;
  weakBy: number;
  /** kena Api Arwah: kalau tumbang sebelum waktunya abis, meledak */
  doom: { damage: number; until: number; from: Spot } | null;
  /** lompat atau nembus cuma sekali */
  leaped: boolean;
  /** lagi melayang (lompat atau pindah baris): mulai, lama, dan dari mana */
  leapAt: number;
  leapFor: number;
  leapFrom: { x: number; row: number } | null;
  nextHop: number;
  walking: boolean;
  /** yang udah nyatu ke badan ini di tengah jalan */
  fused: readonly UnitKind[];
  /** lagi ritual gabung sampai detik ini: diem di tempat */
  ritualUntil: number;
  /** khusus bos: babak jurusnya dan kapan keluar lagi */
  phase: 0 | 1 | 2;
  nextSkill: number;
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
  /** pantulan atau susulan, nggak mancing reaksi lagi */
  echo: boolean;
  /** penguat yang dilewatin pelurunya */
  boosts: readonly BoostKind[];
}

/** Bekas reaksi di tanah. */
export interface Zone {
  id: number;
  kind: "lahar" | "lumpur";
  x: number;
  row: number;
  until: number;
  nextTick: number;
  dps: number;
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
  | { type: "attack"; id: number; from: Spot; to: Spot; style: AttackStyle; delay: number; tier: Tier; mount: boolean; boosts: readonly { kind: BoostKind; x: number }[] }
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
  | { type: "mix"; id: number; at: Spot; found: readonly RecipeId[] }
  | { type: "react"; id: ReactionId; from: Spot; at: Spot; to: readonly Spot[] }
  | { type: "skill"; id: number; at: Spot; name: string }
  | { type: "ride"; id: number; at: Spot; name: string }
  | { type: "blast"; id: number; kind: BlastKind; at: Spot; to: readonly Spot[]; delay: number }
  | { type: "trap"; kind: TrapKind; at: Spot; left: number }
  | { type: "dig"; at: Spot }
  | { type: "drop"; id: number }
  | { type: "collect"; at: Spot; value: number }
  | { type: "rescue"; row: number }
  | { type: "warn"; big: boolean; boss: boolean }
  | { type: "wave"; wave: number; big: boolean }
  | { type: "breach"; row: number }
  | { type: "rule"; rule: WorldRule; phase: "awas" | "mulai" }
  | { type: "phase"; id: number; at: Spot; name: string; desc: string; step: number }
  | { type: "skillHit"; id: number; at: Spot; to: readonly Spot[]; name: string; burn: boolean; freeze: boolean }
  | { type: "ritual"; host: number; guest: number; at: Spot; from: Spot; seconds: number }
  | { type: "gabung"; id: number; gone: readonly [number, number]; at: Spot; from: Spot; name: string; count: number };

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
  zones: Zone[];
  /** dua musuh yang lagi gabung; salah satu tumbang = batal */
  ritual: { host: number; guest: number; at: number } | null;
  nextRitual: number;
  /** kejadian aturan dunia berikutnya (badai atau purnama), udah diaba-aba belum, dan purnamanya sampai kapan */
  nextRule: number;
  ruleWarned: boolean;
  moonUntil: number;
  /** jurus besar yang udah dilempar tapi belum kena */
  casts: { at: number; by: Guard; cast: Cast; aim: Spot }[];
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
    wave: 0, nextWave: FIRST_WAVE, warned: false, queue: [], shots: [], zones: [], ritual: null, nextRitual: 0, nextRule: level.rule === "salju" ? BLIZZARD.first : level.rule === "purnama" ? MOON.first : Infinity, ruleWarned: false, moonUntil: 0, casts: [], events: [], result: null, nextSky: 4, ranks, lastRows: [], waveWeight: 1, ids: 1,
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
export const tileOf = (g: Guard): Tile => ({ kind: g.kind, recipe: g.recipe, mount: g.mount?.kind ?? null, herd: g.mount?.herd ?? [], picks: g.picks });
/** Jurus yang lagi kepake di tingkat evolusi itu; yang belum dipilih dianggep yang pertama. */
const picked = (g: Guard, tier: 1 | 2 | 3, pick: Pick): boolean => g.spec.tier >= tier && (g.picks[tier - 1] ?? 0) === pick;
/** Evolusi yang jurusnya belum dipilih, dari yang paling awal. */
export const pendingPick = (g: Guard): 1 | 2 | 3 | null => {
  const next = g.picks.length + 1;
  return next <= g.spec.tier && (next === 1 || next === 2 || next === 3) ? next : null;
};
/** Resep apa aja yang bakal jadi kalau kartu itu dilebur ke sini. */
export function forecast(there: Guard, extra: GuardKind, cap?: number): readonly RecipeId[] {
  const now = tileOf(there);
  const then = merge(now, extra, cap);
  if (!then) return [];
  const before = recipesIn(partsOf(now));
  return recipesIn(partsOf(then)).filter((id) => !before.includes(id));
}
/** Karakter ini boleh ditaruh di atas yang udah ada? */
export const canMerge = (there: Guard, extra: GuardKind, cap?: number): boolean => merge(tileOf(there), extra, cap) !== null;
const flying = (s: Siege, r: Raider): boolean => r.leapFrom !== null && s.time < r.leapAt + r.leapFor;

export type Refusal = "belum-siap" | "kurang" | "penuh" | "mentok" | "luar" | "selesai";

/** Kenapa kartu ini nggak bisa ditaruh di petak itu; null = bisa. */
export function refusal(s: Siege, card: Card, col: number, row: number): Refusal | null {
  if (s.result) return "selesai";
  if (!inField(col, row)) return "luar";
  if (s.time < card.readyAt) return "belum-siap";
  if (s.power < card.cost) return "kurang";
  const there = guardAt(s, col, row);
  if (there && !canMerge(there, card.kind, s.level.fusionCap)) return canMerge(there, card.kind) ? "mentok" : "penuh";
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
  const steeds = tile.mount ? [tile.mount, ...tile.herd] : [];
  const spec = guardSpec(tile.kind, tile.recipe, steeds);
  const mount = tile.mount ? { kind: tile.mount, herd: tile.herd, spec: guardSpec(tile.mount, tile.herd), nextAttack: s.time + 0.8, hits: 0 } : null;
  const traps = [tile.kind, ...tile.recipe].filter(isTrap);
  const floor = isTrap(tile.kind);
  const hp = floor ? 1 : hpAt(spec.hp + (mount?.spec.hp ?? 0), rank);
  const uses: Guard["uses"] = {};
  const charge: Guard["charge"] = {};
  for (const kind of traps) {
    if (floor) uses[kind] = (uses[kind] ?? 0) + TRAP[kind].uses;
    else charge[kind] = s.time + 3;
  }
  return {
    team: "guard", id: s.ids++, kind: tile.kind, recipe: tile.recipe, spec, mount, picks: tile.picks.slice(0, spec.tier), col, row, hp, maxHp: hp, rank, hits: 0, struck: 0,
    nextAttack: s.time + 0.6, nextSpecial: s.time + 1, stunUntil: 0, frozenUntil: 0, thawedUntil: 0, burnUntil: 0, burnDps: 0, nextBurn: 0,
    nextPower: makersIn(tile.kind, tile.recipe) > 0 ? s.time + PRODUCER.first : Infinity, nextUltimate: s.time + 4,
    uses, charge, armedAt: floor ? s.time + Math.max(...traps.map((k) => TRAP[k].arm)) : 0,
  };
}

/** Pilih jurus buat evolusi yang barusan kebuka. */
export function choosePick(s: Siege, id: number, pick: Pick): boolean {
  const g = s.guards.find((o) => o.id === id);
  const tier = g && pendingPick(g);
  if (!g || !tier) return false;
  g.picks = [...g.picks, pick];
  s.events.push({ type: "skill", id, at: spotOf(g), name: SKILLS[tier][pick].name });
  return true;
}

/** Beli dan langsung taruh. Di atas temen yang cocok = fusion atau naik tunggangan. */
export function play(s: Siege, index: number, col: number, row: number): boolean {
  const card = s.cards[index];
  if (!card || refusal(s, card, col, row)) return false;
  s.power -= card.cost;
  card.readyAt = s.time + card.recharge;
  const there = guardAt(s, col, row);
  const joined = there && merge(tileOf(there), card.kind, s.level.fusionCap);
  if (!there || !joined) {
    const made = makeGuard(s, tile(card.kind), col, row, rankFor(s, card.kind));
    s.guards.push(made);
    s.events.push({ type: "place", id: made.id, at: spotOf(made) });
    return true;
  }
  // ngelebur bikin kartunya cepet siap lagi, biar sempet racik-racik di tengah serangan
  card.readyAt = s.time + card.recharge * FUSE_REST;
  const was = tileOf(there);
  const ride = rides(was, card.kind);
  // level penghasil power dan jebakan cuma ngaruh ke bagiannya sendiri, jadi nggak ikut nentuin kuatnya petarung
  const counts = (k: GuardKind): boolean => !isProducer(k) && !isTrap(k);
  const fighters = [there.kind, ...there.recipe].filter(counts).length;
  const rank = ride
    ? (isMount(there.kind) ? rankFor(s, card.kind) : there.rank)
    : fighters > 0 && !counts(card.kind) ? there.rank : (there.rank * fighters + rankFor(s, card.kind)) / (fighters + 1);
  const made = makeGuard(s, joined, col, row, rank);
  // luka lama kebawa sebagian: yang baru gabung bawa darah penuh
  made.hp = Math.round(made.maxHp * Math.min(1, 0.5 + (there.hp / there.maxHp) * 0.5));
  made.nextUltimate = Math.max(made.nextUltimate, there.nextUltimate);
  if (Number.isFinite(there.nextPower)) made.nextPower = there.nextPower;
  for (const kind of Object.keys(there.charge).filter(isTrapKey)) made.charge[kind] = there.charge[kind] ?? 0;
  if (isTrap(made.kind)) {
    // yang udah kepake nggak keisi lagi, cuma ditambah yang baru
    for (const kind of Object.keys(made.uses).filter(isTrapKey)) made.uses[kind] = (there.uses[kind] ?? 0) + (kind === card.kind ? TRAP[kind].uses : 0);
    made.armedAt = Math.max(there.armedAt, isTrap(card.kind) ? s.time + TRAP[card.kind].arm : 0);
  }
  s.guards = s.guards.filter((g) => g !== there);
  s.guards.push(made);
  if (ride && made.mount) s.events.push({ type: "ride", id: made.id, at: spotOf(made), name: `${made.spec.name} + ${made.mount.spec.name}` });
  else s.events.push({ type: "fuse", id: made.id, at: spotOf(made), name: made.spec.name, count: joined.recipe.length + joined.herd.length, tier: made.spec.tier, evolved: made.spec.tier > there.spec.tier });
  const known = recipesIn(partsOf(was));
  const found = recipesIn(partsOf(joined)).filter((id) => !known.includes(id));
  if (found.length > 0) s.events.push({ type: "mix", id: made.id, at: spotOf(made), found });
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

/** Babak jurus yang lagi jalan; null = bukan bos. */
export const bossPhase = (r: Raider): BossPhase | null => (r.boss ? (bossInfo(r.kind, r.mate)?.phases[r.phase] ?? null) : null);

/** Seberapa banyak damage yang tembus ke penjaga: tunggangan, arca, dan jurus Kebal ngurangin. */
const shell = (g: Guard): number =>
  (g.mount ? Math.min(...[g.mount.kind, ...g.mount.herd].map((k) => RIDE[k].guard)) : 1) * (g.spec.mix.reaction?.id === "batu" ? 1 - 0.18 * g.spec.mix.force : 1) * (picked(g, 2, 1) ? 0.7 : 1);

function hurt(s: Siege, f: Fighter, raw: number): number {
  if (f.hp <= 0) return 0;
  const cover = f.team === "guard" ? shell(f) : (s.time < f.weakUntil ? f.weakBy : 1) * (bossPhase(f)?.armor ?? 1);
  const amount = Math.min(f.hp, raw * cover * (has(f, "tebal") ? Math.max(0.35, 1 - 0.25 * strength(f, "tebal")) : 1));
  if (amount <= 0) return 0;
  f.hp -= amount;
  s.events.push({ type: "damage", id: f.id, at: spotOf(f), amount: Math.round(amount) });
  if (f.hp <= 0.001) {
    f.hp = 0;
    s.events.push({ type: "die", id: f.id, at: spotOf(f), team: f.team, boss: f.team === "raider" && f.boss });
    // numbangin yang gabungan ngejatuhin power
    if (f.team === "raider" && f.fused.length > 0) dropPower(s, f.x, f.row, "karakter", DROP_VALUE * f.fused.length);
    if (f.team === "raider" && f.doom && s.time < f.doom.until) detonate(s, f, f.doom);
  }
  return amount;
}

/** Ledakan Api Arwah; yang ikut tumbang karena ini bisa meledak juga. */
function detonate(s: Siege, dead: Raider, doom: NonNullable<Raider["doom"]>): void {
  dead.doom = null;
  const blown = s.raiders.filter((r) => r !== dead && r.hp > 0 && !flying(s, r) && Math.abs(r.row - dead.row) <= 1 && Math.abs(r.x - dead.x) <= 1.5);
  s.events.push({ type: "react", id: "arwah-api", from: doom.from, at: spotOf(dead), to: blown.map(spotOf) });
  for (const r of blown) hurt(s, r, doom.damage);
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

function curse(r: Raider, until: number, by: number): void {
  r.weakBy = until > r.weakUntil && r.weakUntil <= 0 ? by : Math.max(by, r.weakBy);
  r.weakUntil = Math.max(until, r.weakUntil);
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
  const bounty = spec.hunter && (main.fused.length > 0 || gathering(s, main)) ? HUNT.more : 1;
  strike(s, by, main, shot.damage * bounty, shot.hit, spec);
  if (shot.boosts.includes("obor") && main.hp > 0) ignite(s, main, BURN.dps * 1.3);
  if (shot.boosts.includes("menyan")) curse(main, s.time + 2.5, 1.2);
  if (!shot.echo && spec.mix.reaction) react(s, by, main, shot.damage, shot.hit, spec);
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
  } else if (picked(by, 1, 0) && spec === by.spec) {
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
    // arca: yang mukul ikut luka
    if (target.spec.mix.reaction?.id === "batu") hurt(s, by, shot.damage * 0.4 * target.spec.mix.force);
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

/** Penguat di antara yang nembak dan sasarannya (yang nempel di badan sendiri ikut), tiap jenis diitung sekali. */
function boostsOn(s: Siege, by: Guard, to: number): Map<BoostKind, { x: number; copies: number }> {
  const found = new Map<BoostKind, { x: number; copies: number }>();
  for (const g of s.guards) {
    if (g.hp <= 0 || g.row !== by.row || g.col < by.col || g.col > to) continue;
    for (const kind of [g.kind, ...g.recipe].filter(isBoost)) {
      const old = found.get(kind);
      found.set(kind, { x: Math.max(old?.x ?? 0, g.col), copies: (old?.copies ?? 0) + 1 });
    }
  }
  return found;
}

/** Satu serangan dilepas. Peluru temen yang ngelewatin penguat berubah di tengah jalan. */
function launch(s: Siege, by: Fighter, target: Fighter, damage: number, hit: number, spec: GuardSpec | RaiderSpec, mount: boolean, wait = 0): void {
  // di dunianya ada karakter yang jago dan yang loyo; badan dan tunggangan diitung sendiri-sendiri
  if (by.team === "guard") damage *= affinity(s.level.rule, mount && by.mount ? [by.mount.kind, ...by.mount.herd] : [by.kind, ...by.recipe]);
  if (by.team !== "guard" || !thrown(spec.style)) return fire(s, by, target, damage, hit, spec, mount, wait, []);
  const found = boostsOn(s, by, spotOf(target).x);
  if (found.size === 0) return fire(s, by, target, damage, hit, spec, mount, wait, []);
  let [more, copy, split] = [1, 0, 0];
  for (const [kind, { copies }] of found) {
    const b = BOOST[kind];
    const extra = b.stack * Math.min(3, copies - 1);
    more *= b.more > 1 ? b.more + extra : 1;
    if (b.copy > 0) copy = b.copy + extra;
    if (b.split > 0) split = b.split + extra;
  }
  const passed = [...found].map(([kind, { x }]) => ({ kind, x }));
  fire(s, by, target, damage * more, hit, spec, mount, wait, passed);
  if (copy > 0) fire(s, by, target, damage * more * copy, 1, spec, mount, wait + 0.13, passed);
  if (split > 0) for (const row of [target.row - 1, target.row + 1]) {
    const side = nearestIn(s, by, row, spec.reach);
    if (side) fire(s, by, side, damage * more * split, 1, spec, mount, wait, passed);
  }
}

/** Musuh terdepan di satu baris yang masih kejangkau. */
const nearestIn = (s: Siege, by: Guard, row: number, reach: number): Raider | undefined =>
  s.raiders.filter((r) => r.hp > 0 && r.row === row && !flying(s, r) && visible(s, by, r) && r.x <= TILES - 0.2 && r.x >= by.col - 0.6 && r.x - by.col <= reach).sort((a, b) => a.x - b.x)[0];

function fire(s: Siege, by: Fighter, target: Fighter, damage: number, hit: number, spec: GuardSpec | RaiderSpec, mount: boolean, wait: number, boosts: readonly { kind: BoostKind; x: number }[]): void {
  const from = spotOf(by);
  const to = spotOf(target);
  const delay = 0.16 + wait + (thrown(spec.style) ? Math.abs(to.x - from.x) / SHOT_SPEED : 0);
  s.events.push({ type: "attack", id: by.id, from, to, style: spec.style, delay, tier: "tier" in spec ? spec.tier : 0, mount, boosts });
  s.shots.push({ hitsAt: s.time + delay, from: by.id, target: target.id, row: target.row, x: to.x, damage, hit, spec, echo: wait > 0, boosts: boosts.map((b) => b.kind) });
}

function attack(s: Siege, by: Fighter, target: Fighter): void {
  const from = spotOf(by);
  const friends: readonly Fighter[] = by.team === "guard" ? s.guards : s.raiders;
  const commander = friends.some((g) => g !== by && g.hp > 0 && has(g, "komando") && Math.abs(spotOf(g).x - from.x) <= 1.2 && Math.abs(g.row - by.row) <= 1);
  const rage = has(by, "amuk") && by.hp < by.maxHp / 2 ? 0.65 : 1;
  const slow = by.team === "raider" && s.time < by.slowUntil ? 1.4 : 1;
  const ride = by.team === "guard" && by.mount ? Math.min(...[by.mount.kind, ...by.mount.herd].map((k) => RIDE[k].haste)) : 1;
  // jurus Wibawa: dia sendiri dan yang di sekelilingnya kebagian
  const awe = by.team === "guard" && s.guards.some((g) => g.hp > 0 && picked(g, 3, 1) && Math.abs(g.col - by.col) <= 1 && Math.abs(g.row - by.row) <= 1);
  by.nextAttack = s.time + by.spec.cooldown * rage * slow * ride * (commander ? 0.8 : 1) * (awe ? 0.8 : 1);
  by.hits += 1;
  const might = by.team === "raider" ? by.might * (by.boss ? BOSS.dmg : 1) * (moonstruck(s, by) ? MOON.damage : 1) : 1 + RANK_STATS * (by.rank - 1);
  const damage = by.spec.dmg * might * (awe ? 1.2 : 1) * (has(by, "jitu") && by.hits % 4 === 0 ? 1 + strength(by, "jitu") : 1);
  launch(s, by, target, damage, by.hits, by.spec, false);
  if (by.team === "guard" && picked(by, 1, 1) && by.hits % 3 === 0) launch(s, by, target, damage * ECHO.burst, by.hits, by.spec, false, 0.18);
  if (by.team === "guard" && by.spec.mix.reaction?.id === "gema") launch(s, by, target, damage * ECHO.damage * by.spec.mix.force, 1, by.spec, false, 0.34);
  if (by.team === "guard" && (by.spec.triple || picked(by, 2, 0))) {
    // jurus Nyebar atau yang emang nyerang tiga baris; punya dua-duanya, baris sebelahnya lebih sakit
    const share = by.spec.triple ? (picked(by, 2, 0) ? 1 : 0.8) : SPREAD;
    for (const row of [by.row - 1, by.row, by.row + 1]) {
      const side = row === target.row ? undefined : nearestIn(s, by, row, by.spec.reach);
      if (side) launch(s, by, side, damage * share, 1, by.spec, false);
    }
  }
}

/* ------------------------------------------------------------------ giliran */

const helpless = (s: Siege, f: Fighter): boolean => s.time < f.stunUntil || s.time < f.frozenUntil;

/* ------------------------------------------------------------------ aturan dunia */

const partsIn = (g: Guard): readonly GuardKind[] => [g.kind, ...g.recipe, ...(g.mount ? [g.mount.kind, ...g.mount.herd] : [])];
const lamps = (s: Siege): Guard[] => s.guards.filter((g) => g.hp > 0 && helps("gelap", partsIn(g)));

/** Pas mati lampu: titik ini kena cahaya nggak. */
export function lit(s: Siege, x: number, row: number, sources: readonly Guard[] = lamps(s)): boolean {
  if (s.level.rule !== "gelap" || x <= DARK.home) return true;
  return sources.some((g) => Math.abs(g.row - row) <= 1 && x >= g.col - 1 && x - g.col <= (g.row === row ? DARK.reach : DARK.side));
}
/** Yang keliatan sama penjaga ini: yang kena cahaya, atau udah nempel di depannya. */
const visible = (s: Siege, g: Guard, r: Raider): boolean => r.x - g.col <= DARK.touch || lit(s, r.x, r.row);

/** Purnama ngaruh ke penyerang ini: lagi purnama dan barisnya nggak dijagain. */
export const moonstruck = (s: Siege, r: Raider): boolean => s.time < s.moonUntil && !s.guards.some((g) => g.hp > 0 && g.row === r.row && helps("purnama", partsIn(g)));

function ruleTurn(s: Siege): void {
  const { rule } = s.level;
  if (rule !== "salju" && rule !== "purnama") return;
  const { every, warn } = rule === "salju" ? BLIZZARD : MOON;
  if (!s.ruleWarned && s.time >= s.nextRule - warn) {
    s.ruleWarned = true;
    s.events.push({ type: "rule", rule, phase: "awas" });
  }
  if (s.time < s.nextRule) return;
  s.nextRule = s.time + every;
  s.ruleWarned = false;
  s.events.push({ type: "rule", rule, phase: "mulai" });
  if (rule === "purnama") s.moonUntil = s.time + MOON.lasts;
  else for (const g of s.guards) if (!isTrap(g.kind) && !helps("salju", partsIn(g))) g.frozenUntil = Math.max(g.frozenUntil, s.time + BLIZZARD.freeze);
}

/** Penyerang paling depan di baris ini yang udah masuk jangkauan. */
function preyOf(s: Siege, g: Guard, spec: GuardSpec = g.spec): Raider | undefined {
  if (spec.hunter) {
    const mark = markOf(s, g, spec);
    if (mark) return mark;
  }
  let best: Raider | undefined;
  for (const r of s.raiders) {
    if (r.hp <= 0 || flying(s, r) || r.x > TILES - 0.2 || !visible(s, g, r)) continue;
    if (r.row !== g.row && !(spec.triple && Math.abs(r.row - g.row) === 1) && !(has(g, "tebas", spec) && Math.abs(r.row - g.row) === 1 && r.x - g.col <= 1.25)) continue;
    const gap = r.x - g.col;
    if (gap < -0.6 || gap > spec.reach) continue;
    // baris sendiri didahuluin
    if (!best || (r.row === g.row && best.row !== g.row) || (r.x < best.x && (r.row === g.row) === (best.row === g.row))) best = r;
  }
  return best;
}

const gathering = (s: Siege, r: Raider): boolean => s.time < r.ritualUntil;
/** Buruan si pemburu: yang lagi ritual dulu, terus yang udah gabung, sampai dua baris dari tempatnya. */
function markOf(s: Siege, g: Guard, spec: GuardSpec): Raider | undefined {
  const score = (r: Raider): number => (gathering(s, r) ? 100 : 0) - r.x;
  return s.raiders
    .filter((r) => r.hp > 0 && !flying(s, r) && r.x <= TILES - 0.2 && visible(s, g, r) && (gathering(s, r) || r.fused.length > 0) && Math.abs(r.row - g.row) <= HUNT.rows && r.x - g.col >= -0.6 && r.x - g.col <= spec.reach)
    .sort((a, b) => score(b) - score(a))[0];
}

/** 1 = tiap penghasil masih penuh; makin kelewat banyak makin kecil */
export function makerYield(s: Siege): number {
  const total = s.guards.reduce((n, g) => n + makersIn(g.kind, g.recipe), 0);
  return total <= MAKERS.full ? 1 : (MAKERS.full + (total - MAKERS.full) * MAKERS.rest) / total;
}

function guardTurn(s: Siege, g: Guard): void {
  if (s.time >= g.nextPower) {
    g.nextPower = s.time + makerEvery(s.ranks[PRODUCER_OF[s.side]] ?? 1);
    const jatah = DROP_VALUE * (makersIn(g.kind, g.recipe) + (g.spec.gifts.includes("deres") ? 1 : 0));
    dropPower(s, g.col + 0.25, g.row, "karakter", Math.max(5, Math.round((jatah * makerYield(s)) / 5) * 5));
  }
  if (isTrap(g.kind)) return trapTurn(s, g);
  if (helpless(s, g)) return;
  carryTurn(s, g);
  if (picked(g, 2, 1) && g.hp < g.maxHp) g.hp = Math.min(g.maxHp, g.hp + g.maxHp * 0.02 * TICK);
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
  if (!canFight(g.kind, g.recipe)) return;
  if (s.time >= g.nextUltimate) cast(s, g);
  if (s.time >= g.nextSpecial) guardSpecial(s, g);
  if (s.time < g.nextAttack) return;
  const prey = preyOf(s, g);
  if (prey) attack(s, g, prey);
}

/** Jurus besar badan ini, udah ngitung pilihan evolusinya. */
export const castFor = (g: Guard): Cast | null => castOf([g.kind, ...g.recipe], g.spec.tier, typeOf(g.kind), g.spec.mix, picked(g, 3, 0));

const inReach = (s: Siege, g: Guard, kind: BlastKind): Raider[] => {
  const { reach } = BLASTS[kind];
  const rows = reach === "baris" ? 0 : reach === "tiga" ? 1 : LANES;
  return s.raiders.filter((r) => r.hp > 0 && !flying(s, r) && r.x < TILES && Math.abs(r.row - g.row) <= rows && (reach === "semua" || r.x >= g.col - 0.6));
};
const closest = (foes: readonly Raider[]): Raider[] => [...foes].sort((a, b) => a.x - b.x);
/** titik yang paling rame: paling banyak temennya dalam jangkauan ledakan */
const crowdAt = (foes: readonly Raider[]): Spot => {
  const count = (r: Raider): number => foes.filter((o) => Math.abs(o.row - r.row) <= 1 && Math.abs(o.x - r.x) <= 1.3).length;
  const best = foes.reduce<Raider | null>((top, r) => (top && count(top) >= count(r) ? top : r), null);
  return best ? spotOf(best) : { x: TILES - 1, row: 2 };
};

/** Aba-aba jurus besar. Kenanya belakangan, pas gambarnya nyampe. */
function cast(s: Siege, g: Guard): void {
  const c = castFor(g);
  if (!c) return;
  const foes = inReach(s, g, c.kind);
  if (foes.length === 0) return;
  // yang mahal jangan kebuang buat satu musuh kecil
  if (c.kind === "nuklir" && foes.length < 4 && !foes.some((r) => r.boss || r.x < 2.5)) return;
  g.nextUltimate = s.time + c.every;
  const aim = c.kind === "meteor" ? crowdAt(foes) : spotOf(g);
  const { delay } = BLASTS[c.kind];
  const to = c.kind === "petir" ? closest(foes).slice(0, BLAST.petir) : c.kind === "arwah" ? closest(foes).slice(0, BLAST.arwah) : [];
  s.casts.push({ at: s.time + delay, by: g, cast: c, aim });
  s.events.push({ type: "blast", id: g.id, kind: c.kind, at: aim, to: to.map(spotOf), delay });
}

function burstOut(s: Siege, g: Guard, { kind, power }: Cast, aim: Spot): void {
  const damage = g.spec.dmg * (1 + RANK_STATS * (g.rank - 1)) * BLASTS[kind].damage * power * affinity(s.level.rule, [g.kind, ...g.recipe]);
  const foes = inReach(s, g, kind);
  const land = (r: Raider, share = 1): void => void hurt(s, r, damage * share * (r.boss ? (kind === "nuklir" ? BLAST.nukeBoss : BLAST.boss) : 1));
  switch (kind) {
    case "sapu":
      for (const r of foes) {
        land(r, r.row === g.row ? 1 : 0.6);
        stun(s, r, 0.8 * power);
      }
      return;
    case "laser":
      for (const r of foes) land(r);
      return;
    case "bakar":
      for (const r of foes) {
        land(r);
        ignite(s, r, BURN.dps * 2 * power);
      }
      for (let x = g.col + 1.5; x < TILES; x += 1.5) puddle(s, "lahar", { x, row: g.row }, 2.5, damage * 0.12);
      return;
    case "beku":
      for (const r of foes) {
        land(r);
        freeze(s, r, 2.6 * power);
      }
      return;
    case "petir":
      for (const r of closest(foes).slice(0, BLAST.petir)) {
        land(r);
        stun(s, r, 0.5);
      }
      return;
    case "ombak":
      for (const r of foes) {
        land(r);
        slowDown(s, r, 2);
        if (r.hp > 0 && !r.boss) r.x = Math.min(SPAWN_X, r.x + BLAST.push * power);
      }
      return;
    case "meteor":
      for (const r of foes) {
        if (Math.abs(r.row - aim.row) > 1 || Math.abs(r.x - aim.x) > 1.4) continue;
        land(r, r.row === aim.row ? 1 : 0.65);
        stun(s, r, 0.8);
      }
      return puddle(s, "lahar", aim, 4, damage * 0.1);
    case "gempa":
      for (const r of foes) {
        land(r);
        stun(s, r, 1.7 * power);
      }
      return;
    case "arwah": {
      const chased = closest(foes).slice(0, BLAST.arwah);
      for (const r of chased) land(r);
      if (g.hp > 0) heal(s, g, g.maxHp * 0.04 * chased.length * power);
      return;
    }
    case "nuklir":
      for (const r of foes) {
        // yang bukan bos gosong beneran, setebel apa pun
        if (r.boss) land(r);
        else hurt(s, r, Math.max(damage, r.maxHp * BLAST.char));
        ignite(s, r, BURN.dps * 3);
      }
  }
}


const isTrapKey = (key: string): key is TrapKind => Object.hasOwn(TRAP, key);

/** Satu jebakan kena: `copies` = berapa yang ditumpuk. */
function spring(s: Siege, g: Guard, victim: Raider, kind: TrapKind, copies: number, left: number): void {
  const { damage, stun: seconds } = TRAP[kind];
  const might = (1 + 0.25 * (g.rank - 1)) * (1 + 0.35 * (copies - 1)) * (g.spec.gifts.includes("jebak") ? 1.6 : 1) * affinity(s.level.rule, [kind]);
  const hit = damage * might;
  s.events.push({ type: "trap", kind, at: { x: isTrap(g.kind) ? g.col : victim.x, row: g.row }, left });
  if (kind === "mercon") {
    for (const r of s.raiders) {
      if (r.hp <= 0 || flying(s, r) || Math.abs(r.row - g.row) > 1 || Math.abs(r.x - victim.x) > 1.5) continue;
      hurt(s, r, hit * (r.row === g.row ? 1 : 0.7));
      stun(s, r, seconds);
    }
  } else if (kind === "kubur") {
    // yang udah gabung kegedean buat ditelen bulat-bulat
    hurt(s, victim, victim.boss ? hit : victim.fused.length > 0 ? Math.max(hit, victim.maxHp * 0.6) : victim.maxHp * 9);
  } else if (kind === "jaring" || kind === "tawon") {
    for (const r of s.raiders) {
      if (r.hp <= 0 || flying(s, r) || Math.abs(r.row - g.row) > 1 || Math.abs(r.x - victim.x) > SWARM.wide) continue;
      if (kind === "tawon") curse(r, s.time + SWARM.curseFor, SWARM.curse);
      hurt(s, r, hit);
      stun(s, r, seconds * (1 + 0.2 * (copies - 1)));
    }
  } else if (kind === "paku") {
    for (const r of s.raiders) if (r.hp > 0 && r.row === g.row && r.x < TILES) curse(r, s.time + SWARM.hexFor, SWARM.hex);
    hurt(s, victim, hit);
    stun(s, victim, seconds);
  } else if (kind === "sumur") {
    hurt(s, victim, hit);
    stun(s, victim, seconds);
    if (victim.hp > 0 && !victim.boss && !flying(s, victim)) leap(s, victim, TILES - 0.3, victim.row, 0.8);
  } else {
    hurt(s, victim, hit);
    stun(s, victim, seconds * (1 + 0.2 * (copies - 1)));
    if (kind === "pisang" && victim.hp > 0 && !victim.boss && !flying(s, victim)) leap(s, victim, Math.min(SPAWN_X, victim.x + 2.4), victim.row, 0.55);
  }
  if (g.spec.mix.reaction && victim.hp > 0) react(s, g, victim, 26 * might, 12, g.spec);
}

const copiesOf = (g: Guard, kind: TrapKind): number => [g.kind, ...g.recipe].filter((k) => k === kind).length;

function trapTurn(s: Siege, g: Guard): void {
  if (s.time < g.armedAt) return;
  const victim = s.raiders.find((r) => r.hp > 0 && r.row === g.row && !flying(s, r) && Math.abs(r.x - g.col) <= TRAP_REACH);
  if (!victim) return;
  let [rest, left] = [0, 0];
  // kubur belakangan: yang lain masih kebagian sasaran
  for (const kind of Object.keys(g.uses).filter(isTrapKey).sort((a, b) => Number(a === "kubur") - Number(b === "kubur"))) {
    const uses = g.uses[kind] ?? 0;
    if (uses <= 0) continue;
    g.uses[kind] = uses - 1;
    left += uses - 1;
    rest = Math.max(rest, TRAP[kind].rest);
    spring(s, g, victim, kind, copiesOf(g, kind), uses - 1);
  }
  g.armedAt = s.time + rest * (g.spec.gifts.includes("jebak") ? 0.7 : 1);
  if (left <= 0) g.hp = 0;
}

/** Jebakan yang dibawa di badan: aktif sendiri pas ada musuh yang nempel. */
function carryTurn(s: Siege, g: Guard): void {
  for (const kind of Object.keys(g.charge).filter(isTrapKey)) {
    if (s.time < (g.charge[kind] ?? 0)) continue;
    const victim = s.raiders.filter((r) => r.hp > 0 && r.row === g.row && !flying(s, r) && r.x - g.col > -0.6 && r.x - g.col <= 1.5).sort((a, b) => a.x - b.x)[0];
    if (!victim) return;
    const copies = copiesOf(g, kind);
    g.charge[kind] = s.time + (CARRY[kind] / (1 + 0.25 * (copies - 1))) * (g.spec.gifts.includes("jebak") ? 0.7 : 1);
    spring(s, g, victim, kind, copies, 1);
  }
}

/* ------------------------------------------------------------------ skill gabungan */

const slowDown = (s: Siege, r: Raider, seconds: number): void => void (r.slowUntil = Math.max(r.slowUntil, s.time + seconds * sturdy(r)));

function puddle(s: Siege, kind: Zone["kind"], at: Spot, seconds: number, dps: number): void {
  // numpuk di tempat yang sama = diperpanjang
  const old = s.zones.find((z) => z.kind === kind && z.row === at.row && Math.abs(z.x - at.x) < 0.5);
  if (old) {
    old.until = s.time + seconds;
    old.dps = Math.max(old.dps, dps);
  } else s.zones.push({ id: s.ids++, kind, x: at.x, row: at.row, until: s.time + seconds, nextTick: s.time, dps });
}

/** Efek dua jenis skill yang paling banyak di badan ini, dipicu serangan yang kena. */
function react(s: Siege, by: Guard, main: Raider, damage: number, hit: number, spec: GuardSpec): void {
  const { reaction, force } = spec.mix;
  if (!reaction) return;
  const at = spotOf(main);
  const foes = s.raiders.filter((r) => r !== main && r.hp > 0 && !flying(s, r) && r.x < TILES);
  const near = (rows: number, wide: number): Raider[] => foes.filter((r) => Math.abs(r.row - main.row) <= rows && Math.abs(r.x - main.x) <= wide);
  const show = (to: readonly Raider[] = []): void => void s.events.push({ type: "react", id: reaction.id, from: spotOf(by), at, to: to.map(spotOf) });
  const every = (n: number): boolean => hit % n === 0;
  switch (reaction.id) {
    case "uap": {
      const hitBy = near(1, 1.2);
      show(hitBy);
      for (const r of [main, ...hitBy]) slowDown(s, r, 1.5);
      for (const r of hitBy) hurt(s, r, damage * 0.32 * force);
      return;
    }
    case "kejut":
      if (!every(3)) return;
      show();
      return void hurt(s, main, damage * 1.3 * force);
    case "badai-api": {
      const lit = near(1, 2).slice(0, 2);
      if (every(2)) show(lit);
      for (const r of [main, ...lit]) ignite(s, r, BURN.dps * force);
      return;
    }
    case "lahar":
      if (!every(3)) return;
      show();
      return puddle(s, "lahar", at, 3.5, damage * 0.42 * force);
    case "arwah-api": {
      const doom = { damage: damage * 1.5 * force, until: s.time + 3, from: spotOf(by) };
      if (main.hp <= 0) return detonate(s, main, doom);
      main.doom = doom;
      return;
    }
    case "beku":
      if (!every(4) || main.hp <= 0) return;
      show();
      return freeze(s, main, Math.min(2.4, 1.3 * force));
    case "petir": {
      if (!every(2)) return;
      const chain = foes.filter((r) => Math.abs(r.x - main.x) <= 3).sort((a, b) => Math.hypot(a.x - main.x, a.row - main.row) - Math.hypot(b.x - main.x, b.row - main.row)).slice(0, 2);
      if (chain.length === 0) return;
      show(chain);
      for (const r of chain) hurt(s, r, damage * 0.55 * force);
      return;
    }
    case "lumpur":
      if (!every(3)) return;
      show();
      return puddle(s, "lumpur", at, 3 + force, damage * 0.12 * force);
    case "berkah": {
      const friend = s.guards.filter((g) => solid(g) && g.hp < g.maxHp - 1 && Math.abs(g.col - by.col) <= 3 && Math.abs(g.row - by.row) <= 1).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (!friend) return;
      if (every(3)) s.events.push({ type: "react", id: reaction.id, from: at, at: spotOf(friend), to: [] });
      return heal(s, friend, Math.max(3, damage * 0.4 * force));
    }
    case "badai-salju": {
      if (!every(3)) return;
      const row = foes.filter((r) => r.row === main.row && r.x >= by.col - 0.5);
      show(row);
      for (const r of [main, ...row]) {
        slowDown(s, r, 2.5);
        hurt(s, r, damage * 0.25 * force);
      }
      return;
    }
    case "bongkah":
      if (!every(4)) return;
      show();
      hurt(s, main, damage * 0.7 * force);
      return stun(s, main, Math.min(2, force));
    case "rapuh":
      if (s.time >= main.weakUntil) show();
      return curse(main, s.time + 3, 1 + 0.25 * force);
    case "pasir": {
      if (!every(4)) return;
      const row = near(0, 1.2);
      show(row);
      for (const r of [main, ...row]) if (r.hp > 0 && !r.boss) r.x = Math.min(SPAWN_X, r.x + 0.75 * Math.min(1.6, force));
      return;
    }
    // Gema ada di `attack`, Arca ada di `shell` dan `land`
    case "gema":
    case "batu":
      if (every(5)) show();
  }
}

function zoneTurn(s: Siege): void {
  if (s.zones.length === 0) return;
  s.zones = s.zones.filter((z) => s.time < z.until);
  for (const z of s.zones) {
    if (s.time < z.nextTick) continue;
    z.nextTick = s.time + ZONE.tick;
    for (const r of s.raiders) {
      if (r.hp <= 0 || r.row !== z.row || flying(s, r) || Math.abs(r.x - z.x) > ZONE.wide) continue;
      if (z.kind === "lumpur") slowDown(s, r, 1);
      hurt(s, r, z.dps * ZONE.tick);
    }
  }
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
  if (moonstruck(s, r) && r.hp < r.maxHp) r.hp = Math.min(r.maxHp, r.hp + r.maxHp * MOON.heal * (r.boss ? 0.2 : 1) * TICK);
  if (r.leapFrom && s.time >= r.leapAt + r.leapFor) r.leapFrom = null;
  if (flying(s, r) || helpless(s, r) || s.time < r.ritualUntil) return;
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
  r.x -= r.spec.speed * (r.boss ? BOSS.speed : 1) * rage * slow * (led ? 1.25 : 1) * (moonstruck(s, r) ? MOON.speed : 1) * (bossPhase(r)?.speed ?? 1) * TICK;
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

/** Penjaga yang kena jurus bos. */
function prey(s: Siege, boss: Raider, hit: BossHit): Guard[] {
  const alive = s.guards.filter(solid);
  if (hit.area === "semua") return alive;
  if (hit.area === "jagoan") return [...alive].sort((a, b) => b.recipe.length - a.recipe.length || b.maxHp - a.maxHp).slice(0, hit.count ?? 1);
  const rows = hit.area === "tiga" ? 1 : 0;
  return alive.filter((g) => Math.abs(g.row - boss.row) <= rows && g.col <= boss.x + 0.5);
}

function bossSkill(s: Siege, r: Raider, phase: BossPhase): void {
  const { hit, summon } = phase;
  if (hit) {
    const targets = prey(s, r, hit);
    s.events.push({ type: "skillHit", id: r.id, at: spotOf(r), to: targets.map(spotOf), name: phase.name, burn: hit.burn !== undefined, freeze: hit.freeze !== undefined });
    const damage = r.spec.dmg * r.might * BOSS.dmg * hit.damage;
    let dealt = 0;
    // yang paling kiri digeser duluan, biar petak di belakangnya sempet kosong
    for (const g of [...targets].sort((a, b) => a.col - b.col)) {
      dealt += hurt(s, g, damage);
      if (g.hp <= 0) continue;
      if (hit.burn) ignite(s, g, hit.burn);
      if (hit.stun) stun(s, g, hit.stun);
      // di dunia salju, yang tahan dingin juga tahan jurus bekunya
      if (hit.freeze && !(s.level.rule === "salju" && helps("salju", partsIn(g)))) g.frozenUntil = Math.max(g.frozenUntil, s.time + hit.freeze);
      if (hit.push && g.col > 0 && !s.guards.some((o) => o !== g && o.hp > 0 && o.col === g.col - 1 && o.row === g.row)) g.col -= 1;
    }
    if (hit.drain) heal(s, r, dealt * hit.drain);
  }
  if (summon) {
    for (let i = 0; i < summon.count; i++) {
      const kind = summon.kinds[i % summon.kinds.length];
      if (kind) s.queue.push({ at: s.time + 0.4 + i * 0.6, kind, mate: null, row: nextRow(s), boss: false });
    }
    s.events.push({ type: "drum", at: spotOf(r) });
  }
}

function bossTurn(s: Siege, r: Raider): void {
  const info = bossInfo(r.kind, r.mate);
  if (!info) return;
  // babaknya cuma maju: sembuh nggak ngebalikin ke babak lama
  const now = phaseFor(r.hp / r.maxHp);
  const reached = now > r.phase ? now : r.phase;
  if (reached > r.phase) {
    r.phase = reached;
    r.nextSkill = s.time + BOSS.turn;
    const phase = info.phases[reached];
    s.events.push({ type: "phase", id: r.id, at: spotOf(r), name: phase.name, desc: phase.desc, step: reached + 1 });
    if (phase.pounce && r.x > 2.5) {
      s.events.push({ type: "leap", id: r.id });
      leap(s, r, Math.max(1.6, r.x - 2.5), r.row, 0.9);
      return;
    }
  }
  if (s.time >= r.nextSkill && r.x < TILES) {
    const phase = info.phases[r.phase];
    r.nextSkill = s.time + phase.every;
    bossSkill(s, r, phase);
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

/* ------------------------------------------------------------------ musuh gabung */

/** Boleh ikut ritual: bukan bos, udah masuk lapangan, belum mepet markas. */
const willing = (s: Siege, r: Raider): boolean => r.hp > 0 && !r.boss && !flying(s, r) && r.x < TILES - 0.3 && r.x > 1;

/** Dua musuh paling deket yang kalau disatuin belum lewat batas level. */
function pairUp(s: Siege): readonly [Raider, Raider] | null {
  const pool = s.raiders.filter((r) => willing(s, r));
  let best: readonly [Raider, Raider] | null = null;
  let closeness = Infinity;
  for (const [i, a] of pool.entries()) {
    for (const b of pool.slice(i + 1)) {
      const rows = Math.abs(a.row - b.row);
      const gap = Math.abs(a.x - b.x);
      if (rows > FOE.rows || gap > FOE.gap || a.fused.length + b.fused.length + 1 > s.level.foeFusions) continue;
      if (rows + gap >= closeness) continue;
      closeness = rows + gap;
      // yang badannya paling gede jadi tuan rumah
      best = a.maxHp >= b.maxHp ? [a, b] : [b, a];
    }
  }
  return best;
}

/** Makin jago pemain ngeracik, makin sering musuh ikutan gabung. */
export function ritualEvery(s: Siege): number {
  const best = s.guards.reduce((n, g) => Math.max(n, g.recipe.length), 0);
  return s.level.foeEvery / (1 + FOE.eager * Math.max(0, best - 2));
}

/** Musuh baru mulai gabung dari tengah level. */
export const ritualFrom = (level: Level): number => Math.ceil(level.waves / 2);

function ritualTurn(s: Siege): void {
  const going = s.ritual;
  if (going) {
    const host = s.raiders.find((r) => r.id === going.host && r.hp > 0);
    const guest = s.raiders.find((r) => r.id === going.guest && r.hp > 0);
    if (!host || !guest) {
      // salah satu keburu tumbang: batal, yang satunya lanjut jalan
      for (const r of [host, guest]) if (r) r.ritualUntil = 0;
      s.ritual = null;
      return;
    }
    if (s.time < going.at) return;
    s.ritual = null;
    join(s, host, guest);
    return;
  }
  if (s.level.foeFusions === 0 || s.wave < ritualFrom(s.level) || s.time < s.nextRitual) return;
  const pair = pairUp(s);
  if (!pair) {
    s.nextRitual = s.time + FOE.retry;
    return;
  }
  const [host, guest] = pair;
  s.nextRitual = s.time + ritualEvery(s);
  s.ritual = { host: host.id, guest: guest.id, at: s.time + FOE.ritual };
  host.ritualUntil = guest.ritualUntil = s.time + FOE.ritual;
  host.walking = guest.walking = false;
  s.events.push({ type: "ritual", host: host.id, guest: guest.id, at: spotOf(host), from: spotOf(guest), seconds: FOE.ritual });
}

/** Dua badan jadi satu, di tempatnya tuan rumah. Darah yang udah ilang tetep ilang. */
function join(s: Siege, host: Raider, guest: Raider): void {
  const fused = [...host.fused, guest.kind, ...guest.fused];
  const spec = raiderSpec(host.kind, null, fused);
  const made: Raider = {
    ...host, id: s.ids++, fused, spec, ritualUntil: 0,
    hp: Math.round((host.hp + guest.hp) * FOE.bonus), maxHp: Math.round((host.maxHp + guest.maxHp) * FOE.bonus),
    leaped: host.leaped || guest.leaped, nextAttack: s.time + 0.5, nextSpecial: s.time + 2,
  };
  s.raiders = s.raiders.filter((r) => r !== host && r !== guest);
  s.raiders.push(made);
  s.events.push({ type: "gabung", id: made.id, gone: [host.id, guest.id], at: spotOf(made), from: spotOf(guest), name: spec.name, count: fused.length });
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
    // yang udah gabung tetep diitung sebanyak isinya, jadi gelombang berikutnya nggak keburu maju
    const left = s.queue.length + s.raiders.reduce((n, r) => n + 1 + r.fused.length, 0);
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
    fused: [], ritualUntil: 0, phase: 0, nextSkill: s.time + BOSS.first,
    nextAttack: 0, nextSpecial: s.time + 4, stunUntil: 0, frozenUntil: 0, thawedUntil: 0, burnUntil: 0, burnDps: 0, nextBurn: 0,
    slowUntil: 0, weakUntil: 0, weakBy: 1, doom: null, leaped: s.rng() >= LEAP_CHANCE && spec.abilities.includes("lompat"), leapAt: 0, leapFor: 0, leapFrom: null, nextHop: s.time + BOSS.hop, walking: true,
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
  ritualTurn(s);
  ruleTurn(s);
  zoneTurn(s);
  for (const c of s.casts.filter((o) => s.time >= o.at)) burstOut(s, c.by, c.cast, c.aim);
  s.casts = s.casts.filter((o) => s.time < o.at);
  rescueTurn(s);
  s.guards = s.guards.filter((g) => g.hp > 0);
  s.raiders = s.raiders.filter((r) => r.hp > 0);
  if (!s.result && s.wave >= s.level.waves && s.queue.length === 0 && s.raiders.length === 0) s.result = "menang";
}

/** Karakter paling cocok buat dibawa kalau pemain males milih: penahan, penembak, sisanya campur. */
export function suggestDeck(level: Level, owned: readonly GuardKind[]): readonly GuardKind[] {
  const range = (k: GuardKind): number => (isProducer(k) ? 0 : isExtra(k) ? (EXTRAS[k].role === "penembak" ? 4 : 0) : UNITS[k].range);
  const wall = (k: GuardKind): boolean => !isExtra(k) && !isProducer(k) && UNITS[k].role === "Penahan";
  const score = (k: GuardKind): number => (isProducer(k) ? 0 : worth(k) * affinity(level.rule, [k]));
  const worth = (k: GuardKind): number => {
    if (isProducer(k)) return 0;
    if (isExtra(k)) return EXTRAS[k].role === "tunggangan" ? 7 + EXTRAS[k].after / 20 : EXTRAS[k].role === "penembak" ? 10.2 : EXTRAS[k].role === "penguat" ? 7.5 : EXTRAS[k].role === "penusuk" ? 6.8 : 6.2 + EXTRAS[k].after / 20;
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
  role((k) => isBoost(k));
  role((k) => isTrap(k));
  role((k) => isMount(k));
  const { rule } = level;
  if (rule && !picked.some((k) => helps(rule, [k]))) {
    const helper = sorted.find((k) => helps(rule, [k]));
    if (helper) {
      if (picked.length >= level.deck) picked.pop();
      picked.push(helper);
    }
  }
  for (const k of sorted) if (picked.length < level.deck && !picked.includes(k)) picked.push(k);
  return picked;
}
