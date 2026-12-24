import { allowedCell, fuse, place, slotsUsed, unitAt } from "./army.ts";
import { alive, type Battle, canTarget, cast, fighterAt } from "./battle.ts";
import { makeRng, pick, type Rng } from "./rng.ts";
import { type Army, type Cell, COLS, other, ROWS, type Side, type SkillKind, SLOTS, type UnitKind } from "./types.ts";
import { ROSTER, SKILLS, UNITS } from "./units.ts";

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
export function botArmy(side: Side, seed: number, fusionChance = 0.45): Army {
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
    const body = pick(rng, ROSTER[side]);
    const mate = pick(rng, ROSTER[side]);
    const cell = body ? add(body) : null;
    const fused = cell && mate ? fuse(army, cell, { kind: mate }) : null;
    if (fused) army = fused.army;
  }
  const tank: UnitKind = side === "hantu" ? "gende" : "hansip";
  add(tank);
  for (let guard = 0; guard < 40 && slotsUsed(army) < SLOTS; guard++) {
    const kind = pick(rng, ROSTER[side]);
    if (!kind || UNITS[kind].side !== side) break;
    add(kind);
  }
  return army;
}

export interface Bot {
  side: Side;
  rng: Rng;
  nextThink: number;
}

export function createBot(side: Side, seed: number): Bot {
  return { side, rng: makeRng(seed), nextThink: 2 };
}

function bestMeteor(battle: Battle, side: Side): { cell: Cell; hits: number } | null {
  let best: { cell: Cell; hits: number } | null = null;
  const enemies = alive(battle, other(side));
  for (const e of enemies) {
    const hits = enemies.filter((o) => Math.abs(o.col - e.col) <= 1 && Math.abs(o.row - e.row) <= 1).length;
    if (!best || hits > best.hits) best = { cell: { col: e.col, row: e.row }, hits };
  }
  return best;
}

function choose(battle: Battle, bot: Bot): { skill: SkillKind; cell: Cell } | null {
  const energy = battle.energy[bot.side];
  const friends = alive(battle, bot.side);
  const enemies = alive(battle, other(bot.side));
  const dying = friends.find((f) => f.hp < f.maxHp * 0.4 && (f.shield <= 0 || battle.time >= f.shieldUntil));
  if (dying && energy >= SKILLS.tameng.cost && bot.rng() < 0.4) return { skill: "tameng", cell: dying };
  const meteor = bestMeteor(battle, bot.side);
  if (meteor && energy >= SKILLS.meteor.cost && (meteor.hits >= 2 || energy >= 9)) return { skill: "meteor", cell: meteor.cell };
  const crowded = enemies.find((e) => enemies.filter((o) => o.col === e.col).length >= 2);
  if (crowded && energy >= SKILLS.beku.cost && bot.rng() < 0.35) return { skill: "beku", cell: crowded };
  const last = enemies[0];
  if (last && energy >= 9 && fighterAt(battle, last)) return { skill: "beku", cell: last };
  return null;
}

/** Dipanggil tiap tick; bot mikir tiap satu setengah sampai tiga detik. */
export function botThink(battle: Battle, bot: Bot): void {
  if (battle.time < bot.nextThink) return;
  bot.nextThink = battle.time + 1.5 + bot.rng() * 1.5;
  const move = choose(battle, bot);
  if (move && canTarget(battle, bot.side, move.skill, move.cell)) cast(battle, bot.side, move.skill, move.cell);
}
