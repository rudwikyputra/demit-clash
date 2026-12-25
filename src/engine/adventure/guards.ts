/** Angka karakter di mode adventure: sebagai penjaga markas (`GuardSpec`) dan sebagai penyerang (`RaiderSpec`). */
import type { Side, UnitKind } from "../types.ts";
import { type Ability, type AttackStyle, SPECIALS, specOf, UNITS } from "../units.ts";

/** Penghasil power tiap kubu: nggak nyerang, cuma ngasilin power. */
export type ProducerKind = "jamu" | "jenglot";
export type GuardKind = UnitKind | ProducerKind;

export interface ProducerInfo {
  name: string;
  short: string;
  side: Side;
  desc: string;
}

export const PRODUCERS: Record<ProducerKind, ProducerInfo> = {
  jamu: { name: "Mbok Jamu", short: "Mbok Jamu", side: "penjaga", desc: "Racikannya ngasilin power terus-terusan. Taruh di belakang." },
  jenglot: { name: "Jenglot", short: "Jenglot", side: "hantu", desc: "Kecil, tapi ngumpulin power terus-terusan. Taruh di belakang." },
};

export const PRODUCER_OF: Record<Side, ProducerKind> = { penjaga: "jamu", hantu: "jenglot" };
export const isProducer = (kind: GuardKind): kind is ProducerKind => kind === "jamu" || kind === "jenglot";
export const nameOf = (kind: GuardKind): string => (isProducer(kind) ? PRODUCERS[kind].name : UNITS[kind].name);
export const shortOf = (kind: GuardKind): string => (isProducer(kind) ? PRODUCERS[kind].short : UNITS[kind].short);

export interface GuardSpec {
  kind: GuardKind;
  mate: UnitKind | null;
  name: string;
  side: Side;
  cost: number;
  /** detik sampai kartunya bisa dipake lagi */
  recharge: number;
  hp: number;
  dmg: number;
  cooldown: number;
  /** jangkauan ke depan, dalam petak */
  reach: number;
  style: AttackStyle;
  abilities: readonly Ability[];
}

/** jangkauan penjaga markas dari jarak serang di mode battle (1..4) */
const REACH = [1.25, 2.3, 5.5, 9] as const;
/** yang deket mukulnya lebih sakit, soalnya harus berdiri di depan */
const PUNCH = [1.75, 1.35, 1.12, 1] as const;

const step = (range: number): 0 | 1 | 2 | 3 => (range <= 1 ? 0 : range === 2 ? 1 : range === 3 ? 2 : 3);
const isWall = (kind: UnitKind): boolean => UNITS[kind].role === "Penahan";

/** Harga power tiap karakter; disetel bareng `npm run balance:adventure`. */
const COST: Record<UnitKind, number> = {
  hansip: 75, bocah: 100, emak: 100, ustaz: 125, bakso: 150, silat: 75,
  pocong: 75, tuyul: 125, kunti: 100, gende: 100, banas: 125, sundel: 75,
  pakrt: 150, sate: 150, wewe: 125, babi: 75,
  samurai: 125, ninja: 100, miko: 150, sumo: 125, oni: 125, kitsune: 150, yuki: 175, kappa: 125,
  ksatria: 100, pemanah: 125, alkemis: 175, pemburu: 150, vampir: 100, serigala: 100, penyihir: 200, tengkorak: 150,
};

/** teriakan Kunti dkk pelan pukulannya, jadi dinaikin biar kepake sendirian */
const DAMAGE: Partial<Record<UnitKind, number>> = { kunti: 24, ustaz: 18, wewe: 18, tuyul: 19, gende: 26 };
const HEALTH: Partial<Record<UnitKind, number>> = { kunti: 80, bocah: 90, pemanah: 100, tuyul: 110, banas: 110 };

export const PRODUCER = { cost: 50, recharge: 6, hp: 130, first: 5, every: 12.5 } as const;

const cache = new Map<string, GuardSpec>();

/** Dua karakter ini bisa digabung di lapangan? Penghasil power nggak ikut fusion. */
export function canMerge(host: GuardKind, mate: GuardKind | null, extra: GuardKind): extra is UnitKind {
  return !mate && !isProducer(host) && !isProducer(extra) && UNITS[host].side === UNITS[extra].side;
}

export function guardSpec(kind: GuardKind, mate: UnitKind | null = null): GuardSpec {
  const key = `${kind}+${mate ?? ""}`;
  const known = cache.get(key);
  if (known) return known;
  const made = build(kind, mate);
  cache.set(key, made);
  return made;
}

function build(kind: GuardKind, mate: UnitKind | null): GuardSpec {
  if (isProducer(kind)) {
    const { name, side } = PRODUCERS[kind];
    return { kind, mate: null, name, side, cost: PRODUCER.cost, recharge: PRODUCER.recharge, hp: PRODUCER.hp, dmg: 0, cooldown: 1, reach: 0, style: "doa", abilities: [] };
  }
  const u = UNITS[kind];
  const at = step(u.range);
  if (!mate) {
    const wall = isWall(kind);
    return {
      kind, mate, name: u.name, side: u.side, cost: COST[kind], recharge: wall ? 16 : 5 + COST[kind] / 50,
      hp: Math.round((HEALTH[kind] ?? u.hp) * (wall ? 4 : 1.7)), dmg: Math.round((DAMAGE[kind] ?? u.dmg) * PUNCH[at]),
      cooldown: u.cooldown, reach: REACH[at], style: u.style, abilities: [u.ability],
    };
  }
  const a = guardSpec(kind);
  const b = guardSpec(mate);
  const joined = specOf(kind, mate);
  const extra = SPECIALS.find(({ pair: [x, y] }) => (x === kind && y === mate) || (x === mate && y === kind))?.extra ?? [];
  return {
    kind, mate, name: joined.name, side: u.side, cost: a.cost + b.cost, recharge: b.recharge,
    hp: Math.round((a.hp + b.hp) * 1.15),
    dmg: Math.round(Math.max(a.dmg, b.dmg) + 0.6 * Math.min(a.dmg, b.dmg)),
    cooldown: Math.min(a.cooldown, b.cooldown),
    reach: Math.max(a.reach, b.reach),
    style: joined.style,
    abilities: [...new Set<Ability>([u.ability, UNITS[mate].ability, ...extra])],
  };
}

export interface RaiderSpec {
  kind: UnitKind;
  mate: UnitKind | null;
  name: string;
  hp: number;
  dmg: number;
  cooldown: number;
  reach: number;
  /** petak per detik */
  speed: number;
  style: AttackStyle;
  abilities: readonly Ability[];
  /** beratnya buat jatah gelombang */
  weight: number;
}

const RAIDER_REACH = [0.8, 1.3, 2.6, 3.4] as const;

export function raiderSpec(kind: UnitKind, mate: UnitKind | null = null): RaiderSpec {
  const s = specOf(kind, mate);
  const at = step(s.range);
  const hp = Math.round((s.hp + 40) * 1.55);
  return {
    kind, mate, name: s.name, hp,
    dmg: s.dmg * ([1.15, 1, 0.8, 0.75] as const)[at],
    cooldown: s.cooldown, reach: RAIDER_REACH[at],
    speed: 0.23 * Math.sqrt(0.5 / s.move),
    style: s.style, abilities: s.abilities,
    weight: Math.max(1, Math.round((hp / 260 + (at >= 2 ? 0.4 : 0)) * 2) / 2),
  };
}

/** Kemampuan versi mode adventure, dibaca pemain waktu milih karakter. */
export const GUARD_TEXT: Record<Ability, string> = {
  tebal: "damage yang masuk berkurang",
  jitu: "tembakan ke-4 dobel",
  dorong: "tiap pukulan ke-3 bikin musuh mundur",
  sembuh: "nyembuhin temen di sekitarnya",
  kuah: "nyiprat ke musuh di baris sebelah",
  kelit: "ngeles tiap serangan ke-3",
  lompat: "nginjek musuh yang deket, sakit banget",
  nyolong: "tiap kena, power lu nambah dikit",
  jerit: "teriakannya bikin musuh berhenti",
  amuk: "makin ngebut kalau darah tinggal separo",
  bara: "musuhnya kebakar",
  tembus: "ngisep darah musuh",
  kentongan: "kentongan bikin musuh sekitar kaget",
  sapu: "kena semua musuh di jangkauannya",
  komando: "temen di sebelahnya nyerang lebih cepet",
  tebas: "kena tiga baris sekaligus",
  dingin: "bikin musuh lambat, kadang beku",
  isap: "tiap kena, darahnya balik",
};
