/** Pemain otomatis sederhana, buat nyetel susahnya level (`npm run balance:adventure`) dan test. */
import type { UnitKind } from "../types.ts";
import { UNITS } from "../units.ts";
import { type GuardKind, guardSpec, isProducer, PRODUCER_OF } from "./guards.ts";
import type { Level } from "./levels.ts";
import { type Card, collect, createSiege, type Guard, guardAt, LANES, play, refusal, type Siege, step, suggestDeck, TILES } from "./siege.ts";

export interface Skill {
  /** detik antar keputusan */
  think: number;
  /** peluang tiap power yang jatuh keambil */
  catch: number;
}

const dps = (g: Guard): number => (g.spec.dmg / g.spec.cooldown) * (g.spec.reach > 3 ? 1 : 0.5);

function choose(s: Siege): void {
  const cards = s.cards.map((card, index) => ({ card, index, spec: guardSpec(card.kind) }));
  const can = (card: Card): boolean => s.time >= card.readyAt && s.power >= card.cost;
  const free = (cols: readonly number[], row: number): number | undefined => cols.find((c) => !guardAt(s, c, row));
  const producers = s.guards.filter((g) => isProducer(g.kind)).length;
  const maker = cards.find((c) => isProducer(c.card.kind));
  const shooters = cards.filter((c) => c.spec.reach > 3).sort((a, b) => b.spec.dmg / b.spec.cooldown - a.spec.dmg / a.spec.cooldown);
  const walls = cards.filter((c) => !isProducer(c.card.kind) && c.spec.hp > 550);
  const melee = cards.filter((c) => !isProducer(c.card.kind) && c.spec.reach <= 3 && c.spec.hp <= 550);

  const rows = Array.from({ length: LANES }, (_, row) => {
    const foes = s.raiders.filter((r) => r.row === row);
    const mine = s.guards.filter((g) => g.row === row && !isProducer(g.kind));
    const threat = foes.reduce((n, r) => n + r.hp * (r.x < 5 ? 1.6 : 1), 0);
    return { row, foes, mine, threat, power: mine.reduce((n, g) => n + dps(g), 0), nearest: Math.min(99, ...foes.map((r) => r.x)) };
  });
  const urgent = rows.filter((r) => r.threat > 0 && r.threat > r.power * Math.max(4, r.nearest * 4.5)).sort((a, b) => a.nearest - b.nearest)[0];

  const place = (list: typeof cards, cols: readonly number[], row: number): boolean => {
    const col = free(cols, row);
    if (col === undefined) return false;
    const pick = list.find((c) => can(c.card));
    return pick ? play(s, pick.index, col, row) : false;
  };
  if (urgent) {
    if (place(shooters, [2, 3, 1, 4], urgent.row)) return;
    const front = Math.max(3, Math.min(TILES - 2, Math.floor(urgent.nearest) - 1));
    if (urgent.nearest < 6 && place([...walls, ...melee], [front, front - 1], urgent.row)) return;
    if (place(melee, [front, 4, 5], urgent.row)) return;
    if (producers >= 3) return;
  }
  const want = Math.min(8, 2 + Math.floor(s.time / 14));
  if (maker && producers < want) {
    if (!can(maker.card)) return;
    for (const col of [0, 1]) for (const row of [2, 1, 3, 0, 4]) if (!guardAt(s, col, row) && play(s, maker.index, col, row)) return;
  }
  const weakest = [...rows].sort((a, b) => a.power - b.power)[0];
  if (!weakest) return;
  if (weakest.power < 60 && place(shooters, [2, 3], weakest.row)) return;
  const bare = rows.find((r) => r.power > 0 && !r.mine.some((g) => g.spec.hp > 550));
  if (bare && place(walls, [5, 4], bare.row)) return;
  if (s.power < 260) return;
  if (place(shooters, [2, 3, 4], weakest.row)) return;
  // udah penuh: gabungin
  for (const { card, index } of [...shooters, ...melee]) {
    const host = weakest.mine.find((g) => !g.mate && refusal(s, card, g.col, g.row) === null);
    if (host && play(s, index, host.col, host.row)) return;
  }
}

/** Mainin satu level sampai kelar (paling lama 10 menit waktu game). */
export function autoplay(level: Level, owned: readonly UnitKind[], seed: number, ranks: Partial<Record<UnitKind, number>> = {}, skill: Skill = { think: 0.8, catch: 0.9 }): Siege {
  const deck: GuardKind[] = [PRODUCER_OF[level.side], ...suggestDeck(level, owned.filter((k) => UNITS[k].side === level.side))];
  const s = createSiege(level, deck, seed, ranks);
  const skipped = new Set<number>();
  let next = 0;
  while (!s.result && s.time < 600) {
    step(s);
    if (s.time < next) continue;
    next = s.time + skill.think;
    for (const d of s.drops) {
      if (skipped.has(d.id) || s.time - d.born < 1) continue;
      if (s.rng() < skill.catch) collect(s, d.id);
      else skipped.add(d.id);
    }
    choose(s);
  }
  return s;
}
