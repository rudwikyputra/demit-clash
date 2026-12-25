import { allowedCell, fuse, place, slotsUsed, unitAt } from "./army.ts";
import { alive, type Battle, canTarget, cast, type Fighter } from "./battle.ts";
import { makeRng, pick, type Rng } from "./rng.ts";
import { type Army, type Cell, COLS, other, ROWS, type Side, type SkillKind, SLOTS, type UnitKind } from "./types.ts";
import { SKILLS, STARTERS, UNITS } from "./units.ts";

function cellsFor(army: Army, kind: UnitKind): Cell[] {
  const cells: Cell[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (allowedCell(kind, { col, row }) && !unitAt(army, { col, row })) cells.push({ col, row });
    }
  }
  return cells;
}

/** Petak acak, tapi lebih suka kolom yang udah ada temennya (ngumpul = saling lindung). */
function chooseCell(rng: Rng, army: Army, kind: UnitKind): Cell | undefined {
  const cells = cellsFor(army, kind);
  const covered = cells.filter((c) => army.some((p) => Math.abs(p.col - c.col) <= 1));
  return pick(rng, covered.length && rng() < 0.7 ? covered : cells);
}

/** Susunan pasukan bot: kadang pake fusion, selalu ada penahan. */
export function botArmy(side: Side, seed: number, fusionChance = 0.45, pool: readonly UnitKind[] = STARTERS[side]): Army {
  const rng = makeRng(seed);
  let army: Army = [];
  const add = (kind: UnitKind): Cell | null => {
    const cell = chooseCell(rng, army, kind);
    const next = cell ? place(army, kind, cell) : null;
    if (!next || !cell) return null;
    army = next;
    return cell;
  };

  if (rng() < fusionChance) {
    const body = pick(rng, pool);
    const mate = pick(rng, pool);
    const cell = body ? add(body) : null;
    const fused = cell && mate ? fuse(army, cell, { kind: mate }) : null;
    if (fused) army = fused.army;
  }
  // penahan = yang badannya paling tebel di kumpulannya
  const tank = [...pool].sort((a, b) => UNITS[b].hp - UNITS[a].hp)[0];
  if (tank) add(tank);
  for (let guard = 0; guard < 40 && slotsUsed(army) < SLOTS; guard++) {
    const kind = pick(rng, pool);
    if (!kind || UNITS[kind].side !== side) break;
    add(kind);
  }
  return army;
}

export interface Bot {
  side: Side;
  rng: Rng;
  nextThink: number;
  /** jurus yang dibawa */
  skills: readonly SkillKind[];
  /** jeda paling cepet antar jurus, detik */
  think: number;
}

const DEFAULT_SKILLS: readonly SkillKind[] = ["beku", "tameng", "meteor"];

export function createBot(side: Side, seed: number, skills: readonly SkillKind[] = DEFAULT_SKILLS, think = 1.5): Bot {
  return { side, rng: makeRng(seed), nextThink: Math.max(2, think), skills, think };
}

type Aim = (battle: Battle, bot: Bot) => Cell | null;

/** Petak yang 3x3-nya paling banyak kena, dari daftar bidak. */
function crowd(fighters: readonly Fighter[]): { cell: Cell; hits: number } | null {
  let best: { cell: Cell; hits: number } | null = null;
  for (const e of fighters) {
    const hits = fighters.filter((o) => Math.abs(o.col - e.col) <= 1 && Math.abs(o.row - e.row) <= 1).length;
    if (!best || hits > best.hits) best = { cell: { col: e.col, row: e.row }, hits };
  }
  return best;
}

/** Kapan tiap jurus layak dilempar, dan ke mana. */
const AIMS: Record<SkillKind, Aim> = {
  tameng(battle, bot) {
    const dying = alive(battle, bot.side).find((f) => f.hp < f.maxHp * 0.4 && (f.shield <= 0 || battle.time >= f.shieldUntil));
    return dying && bot.rng() < 0.4 ? dying : null;
  },
  meteor(battle, bot) {
    const best = crowd(alive(battle, other(bot.side)));
    return best && (best.hits >= 2 || battle.energy[bot.side] >= 9) ? best.cell : null;
  },
  beku(battle, bot) {
    const enemies = alive(battle, other(bot.side));
    const crowded = enemies.find((e) => enemies.filter((o) => o.col === e.col).length >= 2);
    if (crowded && bot.rng() < 0.35) return crowded;
    return battle.energy[bot.side] >= 9 ? (enemies[0] ?? null) : null;
  },
  petir(battle, bot) {
    return [...alive(battle, other(bot.side))].sort((a, b) => a.hp - b.hp)[0] ?? null;
  },
  obat(battle, bot) {
    const hurting = alive(battle, bot.side).filter((f) => f.hp < f.maxHp * 0.65);
    return crowd(hurting)?.cell ?? null;
  },
  ngebut(battle, bot) {
    const friends = alive(battle, bot.side);
    return friends.length >= 2 && battle.time > 3 ? (friends[0] ?? null) : null;
  },
  api(battle, bot) {
    const enemies = alive(battle, other(bot.side));
    const lined = enemies.find((e) => enemies.filter((o) => o.col === e.col).length >= 2);
    return lined ?? (battle.energy[bot.side] >= 9 ? (enemies[0] ?? null) : null);
  },
  angin(battle, bot) {
    const enemies = alive(battle, other(bot.side));
    return enemies.find((e) => enemies.filter((o) => o.row === e.row).length >= 2) ?? (battle.energy[bot.side] >= 8 ? (enemies[0] ?? null) : null);
  },
};

function choose(battle: Battle, bot: Bot): { skill: SkillKind; cell: Cell } | null {
  // urutan diacak dikit biar bot nggak selalu ngeluarin jurus yang sama
  const order = [...bot.skills].sort(() => bot.rng() - 0.5);
  for (const skill of order) {
    if (battle.energy[bot.side] < SKILLS[skill].cost) continue;
    const cell = AIMS[skill](battle, bot);
    if (cell) return { skill, cell };
  }
  return null;
}

/** Dipanggil tiap tick; bot mikir tiap beberapa detik, makin tinggi level makin sering. */
export function botThink(battle: Battle, bot: Bot): void {
  if (battle.time < bot.nextThink) return;
  bot.nextThink = battle.time + bot.think + bot.rng() * 1.5;
  const move = choose(battle, bot);
  if (move && canTarget(battle, bot.side, move.skill, move.cell)) cast(battle, bot.side, move.skill, move.cell);
}
