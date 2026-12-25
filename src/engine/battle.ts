import { inBoard } from "./army.ts";
import { type Army, type Cell, COLS, other, type Side, type SkillKind, type UnitKind } from "./types.ts";
import { type Ability, type AttackStyle, ENERGY_MAX, SKILLS, type Spec, specOf } from "./units.ts";

export const TICK = 0.05;
/** mulai detik ini damage makin sakit, biar babak pasti kelar */
export const SUDDEN_DEATH = 30;
const DRAIN_AT = 45;
const ENERGY_START = 3;
const ENERGY_PER_SEC = 1 / 1.5;
export const FREEZE_SECONDS = 3;
const SHIELD_SECONDS = 5;
const SHIELD_HP = 100;
const METEOR_CENTER = 75;
const METEOR_AROUND = 45;
/** jeda dari dilempar sampai meteornya nyampe tanah */
export const METEOR_FALL = 0.5;
const BURN_SECONDS = 3;
const BURN_DPS = 6;
const SPLASH = 0.55;
const LIFESTEAL = 0.4;
/** tebasan yang nyamber lajur sebelah */
const CLEAVE = 0.6;
const COMMAND = 0.8;
const CHILL_SECONDS = 1;
const CHILL_LIMIT = 1.4;
/** abis cair, segini lama nggak bisa dibekuin serangan lagi */
const THAW_GRACE = 1.5;
export const PETIR_DAMAGE = 90;
const HEAL_SKILL = 60;
export const HASTE_SECONDS = 5;
const HASTE_COOLDOWN = 0.6;
const HASTE_MOVE = 0.7;
export const API_SECONDS = 4;
const API_HIT = 25;
const WIND_HIT = 20;
const WIND_STUN = 1.2;
/** detik ke berapa Sundel Bolong nongol di belakang lawan */
const AMBUSH_AT = 2.2;

export interface Fighter extends Cell {
  id: number;
  kind: UnitKind;
  mate: UnitKind | null;
  spec: Spec;
  side: Side;
  hp: number;
  maxHp: number;
  /** pengali darah dan damage (lawan di level tinggi lebih kuat) */
  might: number;
  /** level upgrade (1..5): nambah darah, damage, dan kekuatan kemampuannya */
  rank: number;
  burnDps: number;
  hasteUntil: number;
  thawedUntil: number;
  fromCol: number;
  fromRow: number;
  moveStart: number;
  moveDur: number;
  jumping: boolean;
  /** pindah dengan cara ngilang, bukan jalan */
  teleporting: boolean;
  nextAttack: number;
  nextHeal: number;
  nextScream: number;
  nextDrum: number;
  /** berapa kali kena serang, buat ngeles */
  struck: number;
  burnUntil: number;
  nextBurn: number;
  stunUntil: number;
  frozenUntil: number;
  shield: number;
  shieldUntil: number;
  hits: number;
  jumped: boolean;
}

export type BattleEvent =
  | { type: "attack"; from: Cell; to: Cell; attacker: number; style: AttackStyle }
  | { type: "damage"; id: number; at: Cell; amount: number }
  | { type: "heal"; id: number; at: Cell; amount: number }
  | { type: "die"; id: number; at: Cell; side: Side }
  | { type: "jump"; id: number }
  | { type: "scream"; from: Cell; to: Cell }
  | { type: "kentongan"; at: Cell }
  | { type: "splash"; at: Cell }
  | { type: "dodge"; at: Cell }
  | { type: "burn"; at: Cell }
  | { type: "teleport"; id: number; from: Cell; to: Cell }
  | { type: "steal"; at: Cell; side: Side }
  | { type: "skill"; skill: SkillKind; side: Side; at: Cell };

export type Winner = Side | "seri";

export interface Battle {
  time: number;
  /** dari susunan pasukan: nentuin urutan giliran, sama kalau pertandingannya diulang */
  seed: number;
  fighters: Fighter[];
  energy: Record<Side, number>;
  events: BattleEvent[];
  winner: Winner | null;
  meteors: { at: Cell; side: Side; hitsAt: number }[];
}

/** Tambahan kekuatan satu kubu. */
export interface Boost {
  /** pengali darah dan damage (lawan di level tinggi lebih kuat) */
  might?: number;
  /** level upgrade tiap karakter; yang nggak disebut pake `rank` */
  ranks?: Partial<Record<UnitKind, number>>;
  rank?: number;
}

/** darah dan damage naik segini tiap level upgrade */
export const RANK_STATS = 0.08;
/** kekuatan kemampuan: 1x di level 1, 2x di level 5 */
export const abilityPower = (rank: number): number => 1 + 0.25 * (rank - 1);

export function createBattle(hantu: Army, penjaga: Army, boost: Partial<Record<Side, Boost>> = {}): Battle {
  let id = 0;
  // Selang-seling urutan gilirannya supaya nggak ada kubu yang selalu jalan duluan.
  // tiap kubu diurut dari depan ke belakang, biar cerminannya sama
  const lists = [hantu, penjaga].map((army, side) => [...army].sort((a, b) => a.col - b.col || (side === 0 ? b.row - a.row : a.row - b.row)));
  const order: Army = Array.from({ length: Math.max(hantu.length, penjaga.length) }, (_, i) =>
    lists.flatMap((list) => list.slice(i, i + 1)),
  ).flat();
  const fighters = order.map((p): Fighter => {
    const spec = specOf(p.kind, p.mate);
    const side = boost[spec.side];
    const of = (kind: UnitKind): number => side?.ranks?.[kind] ?? side?.rank ?? 1;
    // hasil fusion: rata-rata level dua bahannya
    const rank = p.mate ? (of(p.kind) + of(p.mate)) / 2 : of(p.kind);
    const power = (side?.might ?? 1) * (1 + RANK_STATS * (rank - 1));
    const hp = Math.round(spec.hp * power);
    return {
      id: id++, kind: p.kind, mate: p.mate, spec, side: spec.side, col: p.col, row: p.row, hp, maxHp: hp, might: power, rank, burnDps: BURN_DPS, hasteUntil: 0, thawedUntil: 0,
      fromCol: p.col, fromRow: p.row, moveStart: 0, moveDur: 0, jumping: false, teleporting: false,
      nextAttack: 0.5 + spec.cooldown * 0.3, nextHeal: 3, nextScream: 3, nextDrum: 3,
      struck: 0, burnUntil: 0, nextBurn: 0, stunUntil: 0, frozenUntil: 0,
      shield: 0, shieldUntil: 0, hits: 0, jumped: false,
    };
  });
  const seed = [...JSON.stringify(order)].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 7);
  return { time: 0, seed, fighters, energy: { hantu: ENERGY_START, penjaga: ENERGY_START }, events: [], winner: null, meteors: [] };
}

export function alive(battle: Battle, side?: Side): Fighter[] {
  return battle.fighters.filter((f) => f.hp > 0 && (!side || f.side === side));
}

export function fighterAt(battle: Battle, cell: Cell): Fighter | undefined {
  return battle.fighters.find((f) => f.hp > 0 && f.col === cell.col && f.row === cell.row);
}

export function isMoving(battle: Battle, f: Fighter): boolean {
  return battle.time < f.moveStart + f.moveDur;
}

function cellOf(f: Cell): Cell {
  return { col: f.col, row: f.row };
}

function free(battle: Battle, cell: Cell): boolean {
  return inBoard(cell) && !fighterAt(battle, cell);
}

function moveTo(battle: Battle, f: Fighter, cell: Cell, dur: number, jumping = false): void {
  f.fromCol = f.col;
  f.fromRow = f.row;
  f.col = cell.col;
  f.row = cell.row;
  f.moveStart = battle.time;
  f.moveDur = dur;
  f.jumping = jumping;
  f.teleporting = false;
}

function has(f: Fighter, ability: Ability): boolean {
  return f.spec.abilities.includes(ability);
}

/** pengali kekuatan kemampuan bidak ini */
const boostOf = (f: Fighter): number => abilityPower(f.rank);

/** jarak antar petak: cuma lurus, nggak serong */
export const distance = (a: Cell, b: Cell): number => Math.abs(a.col - b.col) + Math.abs(a.row - b.row);

function stepTime(battle: Battle, f: Fighter): number {
  return f.spec.move * (battle.time < f.hasteUntil ? HASTE_MOVE : 1);
}

function suddenDeath(time: number): number {
  return time < SUDDEN_DEATH ? 1 : 1 + (time - SUDDEN_DEATH) / 8;
}

function hurt(battle: Battle, target: Fighter, raw: number): void {
  if (target.hp <= 0) return;
  let amount = raw * suddenDeath(battle.time);
  if (has(target, "tebal")) amount *= 1 - 0.25 * boostOf(target);
  if (target.shield > 0 && battle.time < target.shieldUntil) {
    const blocked = Math.min(target.shield, amount);
    target.shield -= blocked;
    amount -= blocked;
  }
  if (amount <= 0) return;
  target.hp -= amount;
  battle.events.push({ type: "damage", id: target.id, at: cellOf(target), amount: Math.round(amount) });
  if (target.hp <= 0) {
    target.hp = 0;
    battle.events.push({ type: "die", id: target.id, at: cellOf(target), side: target.side });
  }
}

function heal(battle: Battle, target: Fighter, amount: number): void {
  const real = Math.min(amount, target.maxHp - target.hp);
  if (real <= 0) return;
  target.hp += real;
  battle.events.push({ type: "heal", id: target.id, at: cellOf(target), amount: Math.round(real) });
}

function steal(battle: Battle, thief: Fighter, amount: number): void {
  const victim = other(thief.side);
  const real = Math.min(amount, battle.energy[victim]);
  if (real <= 0) return;
  battle.energy[victim] -= real;
  battle.energy[thief.side] = Math.min(ENERGY_MAX, battle.energy[thief.side] + real);
  battle.events.push({ type: "steal", at: cellOf(thief), side: thief.side });
}

/** Arah dorongan: menjauh dari penyerang, di sumbu yang paling jauh jaraknya. */
function away(from: Cell, target: Cell): Cell {
  const dc = target.col - from.col;
  const dr = target.row - from.row;
  return Math.abs(dc) > Math.abs(dr)
    ? { col: target.col + Math.sign(dc), row: target.row }
    : { col: target.col, row: target.row + Math.sign(dr) };
}

function knockback(battle: Battle, from: Fighter, target: Fighter): void {
  if (target.hp <= 0) return;
  const back = away(from, target);
  target.stunUntil = Math.max(target.stunUntil, battle.time + 0.6 * boostOf(from));
  if (free(battle, back)) moveTo(battle, target, back, 0.2);
}

const MIDDLE = (COLS - 1) / 2;
const forwardOf = (side: Side): number => (side === "hantu" ? 1 : -1);

/** Musuh paling deket ke segala arah; seri: yang paling lurus, lalu yang lebih ke tengah. */
function nearestEnemy(battle: Battle, f: Fighter): Fighter | undefined {
  return alive(battle, other(f.side)).sort(
    (a, b) =>
      distance(f, a) - distance(f, b) ||
      Math.abs(a.col - f.col) - Math.abs(b.col - f.col) ||
      Math.abs(a.col - MIDDLE) - Math.abs(b.col - MIDDLE) ||
      a.id - b.id,
  )[0];
}

/** Petak sebelah, urutannya: maju, ke arah sasaran, ke samping lain, mundur. */
function neighbours(f: Fighter, at: Cell, goal: Cell): Cell[] {
  const forward = forwardOf(f.side);
  const lean = Math.sign(goal.col - at.col) || Math.sign(MIDDLE - at.col) || 1;
  return [
    { col: at.col, row: at.row + forward },
    { col: at.col + lean, row: at.row },
    { col: at.col - lean, row: at.row },
    { col: at.col, row: at.row - forward },
  ];
}

const key = (c: Cell): number => c.row * COLS + c.col;

/**
 * Langkah pertama ke petak terdekat yang dari situ ada musuh masuk jarak serang,
 * muter lewat samping kalau jalannya ketutup. Buntu total: maju sedeket mungkin.
 */
function approach(battle: Battle, f: Fighter, goal: Fighter): Cell | null {
  const enemies = alive(battle, other(f.side));
  const seen = new Set([key(f)]);
  let frontier: { cell: Cell; first: Cell }[] = neighbours(f, f, goal)
    .filter((c) => free(battle, c))
    .map((c) => ({ cell: c, first: c }));
  for (const { cell } of frontier) seen.add(key(cell));
  while (frontier.length > 0) {
    const found = frontier.find(({ cell }) => enemies.some((e) => distance(cell, e) <= f.spec.range));
    if (found) return found.first;
    frontier = frontier.flatMap(({ cell, first }) =>
      neighbours(f, cell, goal)
        .filter((c) => free(battle, c) && !seen.has(key(c)))
        .map((c) => {
          seen.add(key(c));
          return { cell: c, first };
        }),
    );
  }
  return neighbours(f, f, goal).find((c) => free(battle, c) && distance(c, goal) < distance(f, goal)) ?? null;
}

/** Pelindung baru nggak pernah ngurangin pelindung yang masih nempel. */
function giveShield(battle: Battle, f: Fighter, amount: number): void {
  f.shield = battle.time < f.shieldUntil ? Math.max(f.shield, amount) : amount;
  f.shieldUntil = battle.time + SHIELD_SECONDS;
}

/** Sekali per babak: lompatin musuh yang pas di depannya. */
function tryJump(battle: Battle, f: Fighter): boolean {
  if (f.jumped || !has(f, "lompat")) return false;
  const front = { col: f.col, row: f.row + forwardOf(f.side) };
  if (fighterAt(battle, front)?.side !== other(f.side)) return false;
  const landing = { col: f.col, row: front.row + forwardOf(f.side) };
  if (!free(battle, landing)) return false;
  f.jumped = true;
  moveTo(battle, f, landing, 0.55, true);
  // makin tinggi levelnya, mendarat sambil bawa pelindung
  if (f.rank > 1) giveShield(battle, f, 30 * (f.rank - 1));
  battle.events.push({ type: "jump", id: f.id });
  return true;
}

/** Nongol di petak kosong paling belakang di wilayah lawan, sekali per babak. */
function tryAmbush(battle: Battle, f: Fighter): boolean {
  if (f.jumped || !has(f, "tembus") || battle.time < AMBUSH_AT) return false;
  const rows = f.side === "hantu" ? [5, 4, 3] : [0, 1, 2];
  const cols = [f.col, f.col - 1, f.col + 1, f.col - 2, f.col + 2];
  for (const row of rows) {
    for (const col of cols) {
      if (!free(battle, { col, row })) continue;
      const from = cellOf(f);
      f.jumped = true;
      moveTo(battle, f, { col, row }, 0.5);
      f.teleporting = true;
      battle.events.push({ type: "teleport", id: f.id, from, to: { col, row } });
      return true;
    }
  }
  return false;
}

function special(battle: Battle, f: Fighter): void {
  if (has(f, "sembuh") && battle.time >= f.nextHeal) {
    const hurtFriend = alive(battle, f.side)
      .filter((a) => a.hp < a.maxHp && Math.abs(a.col - f.col) <= 2 && Math.abs(a.row - f.row) <= 2)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (hurtFriend) {
      heal(battle, hurtFriend, (f.mate ? 34 : 26) * boostOf(f));
      f.nextHeal = battle.time + 2.4;
    }
  }
  if (has(f, "jerit") && battle.time >= f.nextScream) {
    const target = nearestEnemy(battle, f);
    if (target && distance(f, target) <= f.spec.range) {
      target.stunUntil = Math.max(target.stunUntil, battle.time + 1.5 * boostOf(f));
      battle.events.push({ type: "scream", from: cellOf(f), to: cellOf(target) });
      f.nextScream = battle.time + 5;
    }
  }
  if (has(f, "kentongan") && battle.time >= f.nextDrum) {
    const near = alive(battle, other(f.side)).filter((e) => Math.abs(e.col - f.col) <= 1 && Math.abs(e.row - f.row) <= 1);
    if (near.length > 0) {
      for (const e of near) e.stunUntil = Math.max(e.stunUntil, battle.time + 1.3 * boostOf(f));
      battle.events.push({ type: "kentongan", at: cellOf(f) });
      f.nextDrum = battle.time + 5;
    }
  }
}

/** Satu pukulan ke satu sasaran, lengkap dengan efek nempelnya. */
function strike(battle: Battle, f: Fighter, target: Fighter, damage: number): void {
  if (target.hp <= 0) return;
  if (has(target, "kelit")) {
    target.struck += boostOf(target) / 3;
    if (target.struck >= 0.999) {
      target.struck -= 1;
      battle.events.push({ type: "dodge", at: cellOf(target) });
      return;
    }
  }
  const before = target.hp;
  hurt(battle, target, damage);
  if (has(f, "tembus") || has(f, "isap")) heal(battle, f, (before - target.hp) * LIFESTEAL * boostOf(f));
  if (has(f, "bara")) ignite(battle, target, BURN_SECONDS, BURN_DPS * boostOf(f));
  if (has(f, "dorong") && f.hits % 3 === 0) knockback(battle, f, target);
  if (has(f, "dingin") && f.hits % 3 === 0 && target.hp > 0 && battle.time >= target.thawedUntil) {
    target.frozenUntil = Math.max(target.frozenUntil, battle.time + Math.min(CHILL_LIMIT, CHILL_SECONDS * boostOf(f)));
    target.thawedUntil = target.frozenUntil + THAW_GRACE;
  }
}

/** Musuh yang kena sapuan: segaris sama sasaran (lurus atau samping), sejauh jangkauan. */
function swept(f: Fighter, target: Fighter, enemies: readonly Fighter[]): Fighter[] {
  const along = (o: Fighter): boolean => {
    if (distance(f, o) > f.spec.range) return false;
    if (target.col === f.col) return o.col === f.col && Math.sign(o.row - f.row) === Math.sign(target.row - f.row);
    if (target.row === f.row) return o.row === f.row && Math.sign(o.col - f.col) === Math.sign(target.col - f.col);
    return false;
  };
  return enemies.filter((o) => o === target || along(o));
}

function attack(battle: Battle, f: Fighter, target: Fighter): void {
  const spec = f.spec;
  const rage = has(f, "amuk") && f.hp < f.maxHp / 2 ? 0.65 - 0.06 * (f.rank - 1) : 1;
  const haste = battle.time < f.hasteUntil ? HASTE_COOLDOWN : 1;
  const commander = alive(battle, f.side)
    .filter((a) => a !== f && has(a, "komando") && Math.abs(a.col - f.col) <= 1 && Math.abs(a.row - f.row) <= 1)
    .sort((a, b) => b.rank - a.rank)[0];
  f.nextAttack = battle.time + spec.cooldown * rage * haste * (commander ? 1 - (1 - COMMAND) * boostOf(commander) : 1);
  f.hits += 1;
  battle.events.push({ type: "attack", from: cellOf(f), to: cellOf(target), attacker: f.id, style: spec.style });
  const damage = spec.dmg * f.might * (has(f, "jitu") && f.hits % 4 === 0 ? 1 + boostOf(f) : 1);
  const enemies = alive(battle, other(f.side));
  if (has(f, "sapu")) {
    for (const e of swept(f, target, enemies)) strike(battle, f, e, damage * (1 + 0.1 * (f.rank - 1)));
  } else {
    const around = has(f, "kuah")
      ? enemies.filter((o) => o !== target && Math.abs(o.col - target.col) <= 1 && Math.abs(o.row - target.row) <= 1)
      : [];
    // tebasan nyamber yang di kiri kanan sasaran, dilihat dari arah serangnya
    const upright = Math.abs(target.row - f.row) >= Math.abs(target.col - f.col);
    const beside = has(f, "tebas")
      ? enemies.filter((o) => (upright ? o.row === target.row && Math.abs(o.col - target.col) === 1 : o.col === target.col && Math.abs(o.row - target.row) === 1))
      : [];
    strike(battle, f, target, damage);
    for (const e of beside) strike(battle, f, e, damage * Math.min(1, CLEAVE * boostOf(f)));
    if (has(f, "kuah")) {
      battle.events.push({ type: "splash", at: cellOf(target) });
      for (const e of around) strike(battle, f, e, damage * Math.min(1, SPLASH * boostOf(f)));
    }
  }
  if (has(f, "nyolong")) steal(battle, f, (f.mate ? 0.22 : 0.15) * boostOf(f));
}

function burn(battle: Battle, f: Fighter): void {
  if (f.hp <= 0 || f.nextBurn === 0 || battle.time < f.nextBurn) return;
  if (f.nextBurn > f.burnUntil) {
    f.nextBurn = 0;
    return;
  }
  f.nextBurn += 0.5;
  battle.events.push({ type: "burn", at: cellOf(f) });
  hurt(battle, f, f.burnDps * 0.5);
}

function act(battle: Battle, f: Fighter): void {
  if (f.hp <= 0 || battle.time < f.stunUntil || battle.time < f.frozenUntil || isMoving(battle, f)) return;
  special(battle, f);
  if (tryAmbush(battle, f)) return;
  const target = nearestEnemy(battle, f);
  if (!target || tryJump(battle, f)) return;
  if (distance(f, target) <= f.spec.range) {
    if (battle.time >= f.nextAttack && !isMoving(battle, target)) attack(battle, f, target);
    return;
  }
  const next = approach(battle, f, target);
  if (next) moveTo(battle, f, next, stepTime(battle, f));
}

function judge(battle: Battle): void {
  const hantu = alive(battle, "hantu").length;
  const penjaga = alive(battle, "penjaga").length;
  if (hantu && penjaga) return;
  battle.winner = hantu ? "hantu" : penjaga ? "penjaga" : "seri";
}

function land(battle: Battle): void {
  const due = battle.meteors.filter((m) => battle.time >= m.hitsAt);
  if (due.length === 0) return;
  battle.meteors = battle.meteors.filter((m) => battle.time < m.hitsAt);
  for (const { at, side } of due) {
    for (const f of alive(battle, other(side))) {
      const dc = Math.abs(f.col - at.col);
      const dr = Math.abs(f.row - at.row);
      if (dc <= 1 && dr <= 1) hurt(battle, f, dc === 0 && dr === 0 ? METEOR_CENTER : METEOR_AROUND);
    }
  }
}

/** Angka acak semu dari nomor tick. */
function scramble(n: number): number {
  let x = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  return (x ^ (x >>> 16)) >>> 0;
}

export function step(battle: Battle): void {
  if (battle.winner) return;
  battle.time += TICK;
  for (const side of ["hantu", "penjaga"] as const) {
    battle.energy[side] = Math.min(ENERGY_MAX, battle.energy[side] + ENERGY_PER_SEC * TICK);
  }
  land(battle);
  // urutan giliran diacak tiap tick (tetap sama kalau diulang), biar nggak ada kubu yang selalu duluan
  const flip = scramble((battle.seed + Math.round(battle.time / TICK)) | 0) & 1;
  for (let i = 0; i < battle.fighters.length; i++) {
    const f = battle.fighters[flip ? (i ^ 1) < battle.fighters.length ? i ^ 1 : i : i];
    if (!f) continue;
    burn(battle, f);
    act(battle, f);
  }
  if (battle.time >= DRAIN_AT) {
    for (const f of alive(battle)) {
      f.hp = Math.max(0, f.hp - f.maxHp * 0.08 * TICK);
      if (f.hp === 0) battle.events.push({ type: "die", id: f.id, at: cellOf(f), side: f.side });
    }
  }
  judge(battle);
}

/** Petak yang sah dipencet buat jurus ini. */
export function canTarget(battle: Battle, side: Side, skill: SkillKind, cell: Cell): boolean {
  if (!inBoard(cell)) return false;
  const { target } = SKILLS[skill];
  if (target === "bidak sendiri") return fighterAt(battle, cell)?.side === side;
  if (target === "bidak musuh") return fighterAt(battle, cell)?.side === other(side);
  if (target === "kolom musuh") return alive(battle, other(side)).some((f) => f.col === cell.col);
  if (target === "baris musuh") return alive(battle, other(side)).some((f) => f.row === cell.row);
  return true;
}

function ignite(battle: Battle, f: Fighter, seconds: number, dps = BURN_DPS): void {
  if (f.hp <= 0) return;
  f.burnDps = f.nextBurn === 0 ? dps : Math.max(f.burnDps, dps);
  f.burnUntil = Math.max(f.burnUntil, battle.time + seconds);
  if (f.nextBurn === 0) f.nextBurn = battle.time + 0.5;
}

const around = (f: Cell, cell: Cell): boolean => Math.abs(f.col - cell.col) <= 1 && Math.abs(f.row - cell.row) <= 1;

const EFFECTS: Record<SkillKind, (battle: Battle, side: Side, cell: Cell) => void> = {
  beku(battle, side, cell) {
    for (const f of alive(battle, other(side))) {
      if (f.col === cell.col) f.frozenUntil = battle.time + FREEZE_SECONDS;
    }
  },
  tameng(battle, _side, cell) {
    const f = fighterAt(battle, cell);
    if (f) giveShield(battle, f, SHIELD_HP);
  },
  meteor(battle, side, cell) {
    battle.meteors.push({ at: cellOf(cell), side, hitsAt: battle.time + METEOR_FALL });
  },
  petir(battle, _side, cell) {
    const f = fighterAt(battle, cell);
    if (f) hurt(battle, f, PETIR_DAMAGE);
  },
  obat(battle, side, cell) {
    for (const f of alive(battle, side)) {
      if (around(f, cell)) heal(battle, f, HEAL_SKILL);
    }
  },
  ngebut(battle, side) {
    for (const f of alive(battle, side)) {
      f.hasteUntil = battle.time + HASTE_SECONDS;
      f.nextAttack = Math.min(f.nextAttack, battle.time + 0.2);
    }
  },
  api(battle, side, cell) {
    for (const f of alive(battle, other(side))) {
      if (f.col !== cell.col) continue;
      hurt(battle, f, API_HIT);
      ignite(battle, f, API_SECONDS);
    }
  },
  angin(battle, side, cell) {
    for (const f of alive(battle, other(side)).filter((e) => e.row === cell.row)) {
      hurt(battle, f, WIND_HIT);
      if (f.hp <= 0) continue;
      f.stunUntil = Math.max(f.stunUntil, battle.time + WIND_STUN);
      const back = { col: f.col, row: f.row + (f.side === "hantu" ? -1 : 1) };
      if (free(battle, back)) moveTo(battle, f, back, 0.25);
    }
  },
};

export function cast(battle: Battle, side: Side, skill: SkillKind, cell: Cell): boolean {
  const { cost } = SKILLS[skill];
  if (battle.winner || battle.energy[side] < cost || !canTarget(battle, side, skill, cell)) return false;
  battle.energy[side] -= cost;
  battle.events.push({ type: "skill", skill, side, at: cellOf(cell) });
  EFFECTS[skill](battle, side, cell);
  judge(battle);
  return true;
}
