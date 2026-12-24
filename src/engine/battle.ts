import { inBoard } from "./army.ts";
import { type Army, type Cell, COLS, other, type Side, type SkillKind, type UnitKind } from "./types.ts";
import { type AttackStyle, ENERGY_MAX, SKILLS, UNITS } from "./units.ts";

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
/** selama ini nunggu temen yang ngehalangin, baru nyelip serong */
export const PATIENCE = 1.2;

export interface Fighter extends Cell {
  id: number;
  kind: UnitKind;
  side: Side;
  hp: number;
  maxHp: number;
  fromCol: number;
  fromRow: number;
  moveStart: number;
  moveDur: number;
  jumping: boolean;
  nextAttack: number;
  nextSpecial: number;
  stunUntil: number;
  frozenUntil: number;
  shield: number;
  shieldUntil: number;
  hits: number;
  jumped: boolean;
  /** sejak kapan geserannya ketutup temen, null kalau nggak ketutup */
  blockedSince: number | null;
}

export type BattleEvent =
  | { type: "attack"; from: Cell; to: Cell; attacker: number; style: AttackStyle }
  | { type: "damage"; id: number; at: Cell; amount: number }
  | { type: "heal"; id: number; at: Cell; amount: number }
  | { type: "die"; id: number; at: Cell; side: Side }
  | { type: "jump"; id: number }
  | { type: "scream"; from: Cell; to: Cell }
  | { type: "kentongan"; at: Cell }
  | { type: "steal"; at: Cell; side: Side }
  | { type: "skill"; skill: SkillKind; side: Side; at: Cell };

export type Winner = Side | "seri";

export interface Battle {
  time: number;
  fighters: Fighter[];
  energy: Record<Side, number>;
  events: BattleEvent[];
  winner: Winner | null;
}

export function createBattle(hantu: Army, penjaga: Army): Battle {
  let id = 0;
  // Selang-seling urutan gilirannya supaya nggak ada kubu yang selalu jalan duluan.
  const lists = [hantu, penjaga].map((army) => [...army].sort((a, b) => a.col - b.col || a.row - b.row));
  const order: Army = Array.from({ length: Math.max(hantu.length, penjaga.length) }, (_, i) =>
    lists.flatMap((list) => list.slice(i, i + 1)),
  ).flat();
  const fighters = order.map((p): Fighter => {
    const spec = UNITS[p.kind];
    return {
      id: id++, kind: p.kind, side: spec.side, col: p.col, row: p.row, hp: spec.hp, maxHp: spec.hp,
      fromCol: p.col, fromRow: p.row, moveStart: 0, moveDur: 0, jumping: false,
      nextAttack: 0.5 + spec.cooldown * 0.3, nextSpecial: 3, stunUntil: 0, frozenUntil: 0,
      shield: 0, shieldUntil: 0, hits: 0, jumped: false, blockedSince: null,
    };
  });
  return { time: 0, fighters, energy: { hantu: ENERGY_START, penjaga: ENERGY_START }, events: [], winner: null };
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
}

function suddenDeath(time: number): number {
  return time < SUDDEN_DEATH ? 1 : 1 + (time - SUDDEN_DEATH) / 8;
}

function hurt(battle: Battle, target: Fighter, raw: number): void {
  if (target.hp <= 0) return;
  let amount = raw * suddenDeath(battle.time);
  if (target.kind === "hansip") amount *= 0.75;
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

function knockback(battle: Battle, target: Fighter): void {
  if (target.hp <= 0) return;
  const back = { col: target.col, row: target.row + (target.side === "hantu" ? -1 : 1) };
  target.stunUntil = Math.max(target.stunUntil, battle.time + 0.6);
  if (free(battle, back)) moveTo(battle, target, back, 0.2);
}

/** Musuh di kolom yang sama, yang paling deket barisnya. */
function targetInColumn(battle: Battle, f: Fighter): Fighter | undefined {
  return alive(battle, other(f.side))
    .filter((e) => e.col === f.col)
    .sort((a, b) => Math.abs(a.row - f.row) - Math.abs(b.row - f.row))[0];
}

/** Kolom kosong: geser satu kolom ke lawan terdekat, seri berarti ke tengah. */
function shiftColumn(battle: Battle, f: Fighter): void {
  const middle = (COLS - 1) / 2;
  const goal = alive(battle, other(f.side)).sort(
    (a, b) =>
      Math.abs(a.col - f.col) - Math.abs(b.col - f.col) ||
      Math.abs(a.col - middle) - Math.abs(b.col - middle) ||
      Math.abs(a.row - f.row) - Math.abs(b.row - f.row),
  )[0];
  if (!goal) return;
  const col = f.col + Math.sign(goal.col - f.col);
  const side = { col, row: f.row };
  const blocker = fighterAt(battle, side);
  const dur = UNITS[f.kind].move;
  if (!blocker) {
    f.blockedSince = null;
    moveTo(battle, f, side, dur);
    return;
  }
  // Ketutup temen: nunggu dulu. Kelamaan, atau ketutup lawan: muter lewat baris sebelah.
  if (blocker.side === f.side) {
    f.blockedSince ??= battle.time;
    if (battle.time - f.blockedSince < PATIENCE) return;
  }
  const dr = goal.row === f.row ? (f.row < 3 ? 1 : -1) : Math.sign(goal.row - f.row);
  const detour = [{ col, row: f.row + dr }, { col: f.col, row: f.row + dr }, { col, row: f.row - dr }].find((c) => free(battle, c));
  if (!detour) return;
  f.blockedSince = null;
  moveTo(battle, f, detour, dur);
}

function tryJump(battle: Battle, f: Fighter, target: Fighter): boolean {
  if (f.jumped || (f.kind !== "pocong" && f.kind !== "pocil")) return false;
  const dir = Math.sign(target.row - f.row);
  if (dir === 0 || Math.abs(target.row - f.row) > 1) return false;
  const landing = { col: f.col, row: target.row + dir };
  if (!free(battle, landing)) return false;
  f.jumped = true;
  moveTo(battle, f, landing, 0.55, true);
  battle.events.push({ type: "jump", id: f.id });
  return true;
}

function special(battle: Battle, f: Fighter): void {
  if (battle.time < f.nextSpecial) return;
  if (f.kind === "ustaz") {
    const hurtFriend = alive(battle, f.side)
      .filter((a) => a.hp < a.maxHp && Math.abs(a.col - f.col) <= 2 && Math.abs(a.row - f.row) <= 2)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (!hurtFriend) return;
    heal(battle, hurtFriend, 26);
    f.nextSpecial = battle.time + 2.4;
  } else if (f.kind === "kunti") {
    const target = targetInColumn(battle, f);
    if (!target) return;
    target.stunUntil = Math.max(target.stunUntil, battle.time + 1.6);
    battle.events.push({ type: "scream", from: cellOf(f), to: cellOf(target) });
    f.nextSpecial = battle.time + 5;
  } else if (f.kind === "ronda") {
    const near = alive(battle, other(f.side)).filter((e) => Math.abs(e.col - f.col) <= 1 && Math.abs(e.row - f.row) <= 1);
    if (near.length === 0) return;
    for (const e of near) e.stunUntil = Math.max(e.stunUntil, battle.time + 1.3);
    battle.events.push({ type: "kentongan", at: cellOf(f) });
    f.nextSpecial = battle.time + 5;
  }
}

function attack(battle: Battle, f: Fighter, target: Fighter): void {
  const spec = UNITS[f.kind];
  f.nextAttack = battle.time + spec.cooldown;
  f.hits += 1;
  battle.events.push({ type: "attack", from: cellOf(f), to: cellOf(target), attacker: f.id, style: spec.style });
  if (f.kind === "ronda") {
    // sapu satu jalur sejauh jangkauannya
    const swept = alive(battle, other(f.side)).filter((e) => e.col === f.col && Math.abs(e.row - f.row) <= spec.range);
    for (const e of swept) {
      hurt(battle, e, spec.dmg);
      if (f.hits % 3 === 0) knockback(battle, e);
    }
    return;
  }
  hurt(battle, target, spec.dmg);
  if (f.kind === "emak" && f.hits % 3 === 0) knockback(battle, target);
  if (f.kind === "tuyul") steal(battle, f, 0.15);
  if (f.kind === "pocil") steal(battle, f, 0.25);
}

function act(battle: Battle, f: Fighter): void {
  if (f.hp <= 0 || battle.time < f.stunUntil || battle.time < f.frozenUntil || isMoving(battle, f)) return;
  special(battle, f);
  const target = targetInColumn(battle, f);
  if (!target) {
    shiftColumn(battle, f);
    return;
  }
  f.blockedSince = null;
  if (tryJump(battle, f, target)) return;
  const spec = UNITS[f.kind];
  if (Math.abs(target.row - f.row) <= spec.range) {
    if (battle.time >= f.nextAttack && !isMoving(battle, target)) attack(battle, f, target);
    return;
  }
  const ahead = { col: f.col, row: f.row + Math.sign(target.row - f.row) };
  if (free(battle, ahead)) moveTo(battle, f, ahead, spec.move);
}

function judge(battle: Battle): void {
  const hantu = alive(battle, "hantu").length;
  const penjaga = alive(battle, "penjaga").length;
  if (hantu && penjaga) return;
  battle.winner = hantu ? "hantu" : penjaga ? "penjaga" : "seri";
}

export function step(battle: Battle): void {
  if (battle.winner) return;
  battle.time += TICK;
  for (const side of ["hantu", "penjaga"] as const) {
    battle.energy[side] = Math.min(ENERGY_MAX, battle.energy[side] + ENERGY_PER_SEC * TICK);
  }
  for (const f of battle.fighters) act(battle, f);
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
  if (skill === "tameng") return fighterAt(battle, cell)?.side === side;
  if (skill === "beku") return alive(battle, other(side)).some((f) => f.col === cell.col);
  return true;
}

export function cast(battle: Battle, side: Side, skill: SkillKind, cell: Cell): boolean {
  const { cost } = SKILLS[skill];
  if (battle.winner || battle.energy[side] < cost || !canTarget(battle, side, skill, cell)) return false;
  battle.energy[side] -= cost;
  battle.events.push({ type: "skill", skill, side, at: cellOf(cell) });
  if (skill === "beku") {
    for (const f of alive(battle, other(side))) {
      if (f.col === cell.col) f.frozenUntil = battle.time + FREEZE_SECONDS;
    }
  } else if (skill === "tameng") {
    const f = fighterAt(battle, cell);
    if (f) {
      f.shield = SHIELD_HP;
      f.shieldUntil = battle.time + SHIELD_SECONDS;
    }
  } else {
    for (const f of alive(battle, other(side))) {
      const dc = Math.abs(f.col - cell.col);
      const dr = Math.abs(f.row - cell.row);
      if (dc <= 1 && dr <= 1) hurt(battle, f, dc === 0 && dr === 0 ? METEOR_CENTER : METEOR_AROUND);
    }
    judge(battle);
  }
  return true;
}
