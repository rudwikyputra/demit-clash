/**
 * Dua pemain otomatis buat nyetel susahnya level dan test: yang mikir (`choose`) dan yang naruh asal (`scatter`).
 * Targetnya: yang mikir menang, yang asal kalah.
 */
import { BOOST, canFight, type GuardKind, guardSpec, isBoost, isMeld, isMount, isProducer, isTrap, makersIn, PRODUCER_OF, type Ranks, sideOf } from "./guards.ts";
import type { Level } from "./levels.ts";
import type { Pick } from "./recipes.ts";
import { affinity, helps, type WorldRule } from "./rules.ts";
import { canMerge, type Card, choosePick, collect, createSiege, type Guard, guardAt, LANES, pendingPick, play, refusal, type Siege, step, suggestDeck, TILES } from "./siege.ts";

export interface Skill {
  /** detik antar keputusan */
  think: number;
  /** peluang tiap power yang jatuh keambil */
  catch: number;
  /** naruh asal, nggak pake mikir */
  careless?: boolean;
  /** suka ngelebur penghasil power ke penembak dari awal: powernya deres dan cepet berevolusi */
  brew?: boolean;
  /** jurus yang selalu dipilih tiap evolusi; kosong = yang mikir milih sendiri */
  picks?: readonly [Pick, Pick, Pick];
}

/** penembak yang udah ada penguat di depannya */
const lift = (s: Siege, g: Guard): number => {
  const ahead = new Set(s.guards.filter((o) => o.row === g.row && o.col >= g.col).flatMap((o) => [o.kind, ...o.recipe].filter(isBoost)));
  return g.spec.reach > 3 ? [...ahead].reduce((n, k) => n * (BOOST[k].more + BOOST[k].copy + BOOST[k].split * 0.8), 1) : 1;
};
const dps = (s: Siege, g: Guard): number => affinity(s.level.rule, [g.kind, ...g.recipe]) * (g.spec.dmg / g.spec.cooldown) * (g.spec.reach > 3 ? 1 + 0.35 * g.spec.tier : 0.5) + (g.mount ? (g.mount.spec.dmg / g.mount.spec.cooldown) * 0.8 : 0);

function choose(s: Siege, brew: boolean): void {
  const cards = s.cards.map((card, index) => ({ card, index, spec: guardSpec(card.kind) }));
  const can = (card: Card): boolean => s.time >= card.readyAt && s.power >= card.cost;
  const free = (cols: readonly number[], row: number): number | undefined => cols.find((c) => !guardAt(s, c, row));
  const producers = s.guards.reduce((n, g) => n + makersIn(g.kind, g.recipe), 0);
  const maker = cards.find((c) => isProducer(c.card.kind));
  const fighters = cards.filter((c) => isMeld(c.card.kind));
  const bite = (c: (typeof cards)[number]): number => (c.spec.dmg / c.spec.cooldown) * affinity(s.level.rule, [c.card.kind]);
  const shooters = fighters.filter((c) => c.spec.reach > 3).sort((a, b) => bite(b) - bite(a));
  const walls = fighters.filter((c) => c.spec.hp > 550);
  const melee = fighters.filter((c) => c.spec.reach <= 3 && c.spec.hp <= 550);
  const traps = cards.filter((c) => isTrap(c.card.kind)).sort((a, b) => b.card.cost - a.card.cost);
  const boosts = cards.filter((c) => isBoost(c.card.kind));
  const mounts = cards.filter((c) => isMount(c.card.kind));

  const rows = Array.from({ length: LANES }, (_, row) => {
    const foes = s.raiders.filter((r) => r.row === row);
    const mine = s.guards.filter((g) => g.row === row && canFight(g.kind, g.recipe));
    const threat = foes.reduce((n, r) => n + r.hp * (r.x < 5 ? 1.6 : 1), 0);
    return { row, foes, mine, threat, power: mine.reduce((n, g) => n + dps(s, g) * lift(s, g), 0), nearest: Math.min(99, ...foes.map((r) => r.x)) };
  });
  const place = (list: typeof cards, cols: readonly number[], row: number): boolean => {
    const col = free(cols, row);
    if (col === undefined) return false;
    const pick = list.find((c) => can(c.card));
    return pick ? play(s, pick.index, col, row) : false;
  };
  const stack = (row: number, list: typeof cards): boolean => {
    const hosts = s.guards.filter((g) => g.row === row && canFight(g.kind, g.recipe) && !isMount(g.kind) && g.spec.reach > 3 && g.recipe.length < s.level.fusionCap).sort((a, b) => b.recipe.length - a.recipe.length);
    for (const host of hosts) for (const c of list) if (can(c.card) && canMerge(host, c.card.kind, s.level.fusionCap) && refusal(s, c.card, host.col, row) === null) return play(s, c.index, host.col, row);
    return false;
  };

  const urgent = rows.filter((r) => r.threat > 0 && r.threat > r.power * Math.max(4, r.nearest * 4.5)).sort((a, b) => a.nearest - b.nearest)[0];
  if (urgent) {
    const spot = Math.floor(urgent.nearest) - 1;
    if (urgent.nearest < 7.5 && spot >= 2 && place(traps, [spot, spot - 1], urgent.row)) return;
    if (place(shooters, [2, 3, 1, 4], urgent.row)) return;
    const front = Math.max(3, Math.min(TILES - 2, spot));
    if (urgent.nearest < 6 && place([...walls, ...melee], [front, front - 1], urgent.row)) return;
    if (place([...mounts, ...melee], [front, 4, 5], urgent.row)) return;
    if (stack(urgent.row, shooters)) return;
    if (producers >= 3) return;
  }
  if (s.level.rule && answer(s, cards, s.level.rule)) return;
  const want = brew ? Math.min(30, 2 + Math.floor(s.time / 9)) : Math.min(10, 2 + Math.floor(s.time / 11));
  if (maker && producers < want) {
    if (!can(maker.card)) return;
    const back = (): boolean => [0, 1].some((col) => [2, 1, 3, 0, 4].some((row) => !guardAt(s, col, row) && play(s, maker.index, col, row)));
    if (!brew && back()) return;
    // belakangnya penuh (atau emang sukanya gitu): dilebur ke penembak, powernya tetep keluar
    const host = s.guards.filter((g) => isMeld(g.kind) && g.spec.reach > 3 && g.recipe.length < s.level.fusionCap).sort((a, b) => b.recipe.length - a.recipe.length)[0];
    if (host && play(s, maker.index, host.col, host.row)) return;
    if (brew && back()) return;
  }
  const weakest = [...rows].sort((a, b) => a.power - b.power)[0];
  if (!weakest) return;
  if (weakest.power < 60 && place(shooters, [2, 3], weakest.row)) return;
  const bare = rows.find((r) => r.power > 0 && !r.mine.some((g) => g.maxHp > 550));
  if (bare && place(walls, [5, 6], bare.row)) return;
  // penguat paling untung di baris yang penembaknya udah lumayan, tiap jenis satu
  const lane = [...rows].sort((a, b) => b.power - a.power).find((r) => r.power > 40 && boosts.some((c) => can(c.card) && !s.guards.some((g) => g.row === r.row && [g.kind, ...g.recipe].includes(c.card.kind))));
  if (lane && place(boosts.filter((c) => !s.guards.some((g) => g.row === lane.row && [g.kind, ...g.recipe].includes(c.card.kind))), [4, 5, 3], lane.row)) return;
  if (s.power < 200) return;
  for (const r of rows) {
    // tunggangan ditaruh di depan, terus dinaikin penusuk
    if (r.mine.some((g) => isMount(g.kind) || g.mount)) continue;
    if (place(mounts, [4], r.row)) return;
  }
  for (const g of s.guards) {
    if (!isMount(g.kind)) continue;
    const rider = [...melee, ...shooters].find((c) => can(c.card));
    if (rider && play(s, rider.index, g.col, g.row)) return;
  }
  if (place(shooters, [2, 3], weakest.row)) return;
  if (stack(weakest.row, shooters)) return;
  const softest = rows.flatMap((r) => r.mine.filter((g) => g.maxHp > 550 && g.hp < g.maxHp * 0.4))[0];
  if (softest) for (const c of walls) if (can(c.card) && canMerge(softest, c.card.kind, s.level.fusionCap) && play(s, c.index, softest.col, softest.row)) return;
}

/** Ngelawan aturan dunianya: lampu atau penjaga purnama di tiap baris, atau semua penembak dibikin tahan dingin. */
function answer(s: Siege, cards: readonly { card: Card; index: number }[], rule: WorldRule): boolean {
  const aids = cards.filter((c) => !isProducer(c.card.kind) && !isTrap(c.card.kind) && helps(rule, [c.card.kind]) && s.time >= c.card.readyAt && s.power >= c.card.cost);
  if (aids.length === 0) return false;
  const mine = s.guards.filter((g) => canFight(g.kind, g.recipe));
  const warded = (g: Guard): boolean => helps(rule, [g.kind, ...g.recipe]);
  // salju: tiap badan harus tahan sendiri; dua lainnya cukup satu per baris
  const needy = mine.filter((g) => g.spec.reach > 3 && !warded(g) && (rule === "salju" || !mine.some((o) => o.row === g.row && warded(o))));
  const host = needy.sort((a, b) => b.recipe.length - a.recipe.length)[0];
  if (!host) return false;
  for (const c of aids) if (canMerge(host, c.card.kind, s.level.fusionCap) && play(s, c.index, host.col, host.row)) return true;
  if (rule === "salju") return false;
  for (const c of aids) for (const col of [1, 2, 3, 4]) if (!guardAt(s, col, host.row) && play(s, c.index, col, host.row)) return true;
  return false;
}

/** Kartu apa aja yang siap, ditaruh di petak mana aja. */
function scatter(s: Siege): void {
  const ready = s.cards.flatMap((card, index) => (s.time >= card.readyAt && s.power >= card.cost ? [index] : []));
  const index = ready[Math.floor(s.rng() * ready.length)];
  if (index === undefined) return;
  play(s, index, Math.floor(s.rng() * TILES), Math.floor(s.rng() * LANES));
}

/** Yang jauh nembus dan nyebar, yang deket nahan; asal = ngacak. */
function evolve(s: Siege, skill: Skill): void {
  for (const g of s.guards) {
    for (let tier = pendingPick(g); tier; tier = pendingPick(g)) {
      const front = g.spec.reach <= 3;
      const crowd = s.guards.filter((o) => o !== g && Math.abs(o.col - g.col) <= 1 && Math.abs(o.row - g.row) <= 1 && canFight(o.kind, o.recipe)).length;
      const wise = { 1: front ? 1 : 0, 2: front ? 1 : 0, 3: crowd >= 2 ? 1 : 0 } as const;
      choosePick(s, g.id, skill.careless ? (s.rng() < 0.5 ? 0 : 1) : (skill.picks?.[tier - 1] ?? wise[tier]));
    }
  }
}

/** Mainin satu level sampai kelar (paling lama 10 menit waktu game). */
export function autoplay(level: Level, owned: readonly GuardKind[], seed: number, ranks: Ranks = {}, skill: Skill = { think: 0.8, catch: 0.9 }): Siege {
  const deck: GuardKind[] = [PRODUCER_OF[level.side], ...suggestDeck(level, owned.filter((k) => sideOf(k) === level.side))];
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
    if (skill.careless) scatter(s);
    else choose(s, skill.brew ?? false);
    evolve(s, skill);
  }
  return s;
}
