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
/** selama ini nunggu temen yang ngehalangin, baru nyelip serong */
export const PATIENCE = 1.2;
const BURN_SECONDS = 3;
const BURN_DPS = 6;
const SPLASH = 0.55;
const LIFESTEAL = 0.4;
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
  | { type: "splash"; at: Cell }
  | { type: "dodge"; at: Cell }
  | { type: "burn"; at: Cell }
  | { type: "teleport"; id: number; from: Cell; to: Cell }
  | { type: "steal"; at: Cell; side: Side }
  | { type: "skill"; skill: SkillKind; side: Side; at: Cell };

export type Winner = Side | "seri";

export interface Battle {
  time: number;
  fighters: Fighter[];
  energy: Record<Side, number>;
  events: BattleEvent[];
  winner: Winner | null;
  meteors: { at: Cell; side: Side; hitsAt: number }[];
}

export function createBattle(hantu: Army, penjaga: Army): Battle {
  let id = 0;
  // Selang-seling urutan gilirannya supaya nggak ada kubu yang selalu jalan duluan.
  const lists = [hantu, penjaga].map((army) => [...army].sort((a, b) => a.col - b.col || a.row - b.row));
  const order: Army = Array.from({ length: Math.max(hantu.length, penjaga.length) }, (_, i) =>
    lists.flatMap((list) => list.slice(i, i + 1)),
  ).flat();
  const fighters = order.map((p): Fighter => {
    const spec = specOf(p.kind, p.mate);
    return {
      id: id++, kind: p.kind, mate: p.mate, spec, side: spec.side, col: p.col, row: p.row, hp: spec.hp, maxHp: spec.hp,
      fromCol: p.col, fromRow: p.row, moveStart: 0, moveDur: 0, jumping: false, teleporting: false,
      nextAttack: 0.5 + spec.cooldown * 0.3, nextHeal: 3, nextScream: 3, nextDrum: 3,
      struck: 0, burnUntil: 0, nextBurn: 0, stunUntil: 0, frozenUntil: 0,
      shield: 0, shieldUntil: 0, hits: 0, jumped: false, blockedSince: null,
    };
  });
  return { time: 0, fighters, energy: { hantu: ENERGY_START, penjaga: ENERGY_START }, events: [], winner: null, meteors: [] };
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

function suddenDeath(time: number): number {
  return time < SUDDEN_DEATH ? 1 : 1 + (time - SUDDEN_DEATH) / 8;
}

function hurt(battle: Battle, target: Fighter, raw: number): void {
  if (target.hp <= 0) return;
  let amount = raw * suddenDeath(battle.time);
  if (has(target, "tebal")) amount *= 0.75;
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
  const dur = f.spec.move;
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
  if (f.jumped || !has(f, "lompat")) return false;
  const dir = Math.sign(target.row - f.row);
  if (dir === 0 || Math.abs(target.row - f.row) > 1) return false;
  const landing = { col: f.col, row: target.row + dir };
  if (!free(battle, landing)) return false;
  f.jumped = true;
  moveTo(battle, f, landing, 0.55, true);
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
      heal(battle, hurtFriend, f.mate ? 34 : 26);
      f.nextHeal = battle.time + 2.4;
    }
  }
  if (has(f, "jerit") && battle.time >= f.nextScream) {
    const target = targetInColumn(battle, f);
    if (target) {
      target.stunUntil = Math.max(target.stunUntil, battle.time + 1.5);
      battle.events.push({ type: "scream", from: cellOf(f), to: cellOf(target) });
      f.nextScream = battle.time + 5;
    }
  }
  if (has(f, "kentongan") && battle.time >= f.nextDrum) {
    const near = alive(battle, other(f.side)).filter((e) => Math.abs(e.col - f.col) <= 1 && Math.abs(e.row - f.row) <= 1);
    if (near.length > 0) {
      for (const e of near) e.stunUntil = Math.max(e.stunUntil, battle.time + 1.3);
      battle.events.push({ type: "kentongan", at: cellOf(f) });
      f.nextDrum = battle.time + 5;
    }
  }
}

/** Satu pukulan ke satu sasaran, lengkap dengan efek nempelnya. */
function strike(battle: Battle, f: Fighter, target: Fighter, damage: number): void {
  if (target.hp <= 0) return;
  if (has(target, "kelit")) {
    target.struck += 1;
    if (target.struck % 3 === 0) {
      battle.events.push({ type: "dodge", at: cellOf(target) });
      return;
    }
  }
  const before = target.hp;
  hurt(battle, target, damage);
  if (has(f, "tembus")) heal(battle, f, (before - target.hp) * LIFESTEAL);
  if (has(f, "bara") && target.hp > 0) {
    target.burnUntil = battle.time + BURN_SECONDS;
    if (target.nextBurn === 0) target.nextBurn = battle.time + 0.5;
  }
  if (has(f, "dorong") && f.hits % 3 === 0) knockback(battle, target);
}

function attack(battle: Battle, f: Fighter, target: Fighter): void {
  const spec = f.spec;
  const rage = has(f, "amuk") && f.hp < f.maxHp / 2 ? 0.65 : 1;
  f.nextAttack = battle.time + spec.cooldown * rage;
  f.hits += 1;
  battle.events.push({ type: "attack", from: cellOf(f), to: cellOf(target), attacker: f.id, style: spec.style });
  const damage = has(f, "jitu") && f.hits % 4 === 0 ? spec.dmg * 2 : spec.dmg;
  const enemies = alive(battle, other(f.side));
  if (has(f, "sapu")) {
    // sapu satu jalur sejauh jangkauannya
    for (const e of enemies.filter((o) => o.col === f.col && Math.abs(o.row - f.row) <= spec.range)) strike(battle, f, e, damage);
  } else {
    const around = has(f, "kuah")
      ? enemies.filter((o) => o !== target && Math.abs(o.col - target.col) <= 1 && Math.abs(o.row - target.row) <= 1)
      : [];
    strike(battle, f, target, damage);
    if (has(f, "kuah")) {
      battle.events.push({ type: "splash", at: cellOf(target) });
      for (const e of around) strike(battle, f, e, damage * SPLASH);
    }
  }
  if (has(f, "nyolong")) steal(battle, f, f.mate ? 0.22 : 0.15);
}

function burn(battle: Battle, f: Fighter): void {
  if (f.hp <= 0 || f.nextBurn === 0 || battle.time < f.nextBurn) return;
  if (f.nextBurn > f.burnUntil) {
    f.nextBurn = 0;
    return;
  }
  f.nextBurn += 0.5;
  battle.events.push({ type: "burn", at: cellOf(f) });
  hurt(battle, f, BURN_DPS * 0.5);
}

function act(battle: Battle, f: Fighter): void {
  if (f.hp <= 0 || battle.time < f.stunUntil || battle.time < f.frozenUntil || isMoving(battle, f)) return;
  special(battle, f);
  if (tryAmbush(battle, f)) return;
  const target = targetInColumn(battle, f);
  if (!target) {
    shiftColumn(battle, f);
    return;
  }
  f.blockedSince = null;
  if (tryJump(battle, f, target)) return;
  if (Math.abs(target.row - f.row) <= f.spec.range) {
    if (battle.time >= f.nextAttack && !isMoving(battle, target)) attack(battle, f, target);
    return;
  }
  const ahead = { col: f.col, row: f.row + Math.sign(target.row - f.row) };
  if (free(battle, ahead)) moveTo(battle, f, ahead, f.spec.move);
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

export function step(battle: Battle): void {
  if (battle.winner) return;
  battle.time += TICK;
  for (const side of ["hantu", "penjaga"] as const) {
    battle.energy[side] = Math.min(ENERGY_MAX, battle.energy[side] + ENERGY_PER_SEC * TICK);
  }
  land(battle);
  for (const f of battle.fighters) {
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
    battle.meteors.push({ at: cellOf(cell), side, hitsAt: battle.time + METEOR_FALL });
  }
  return true;
}
