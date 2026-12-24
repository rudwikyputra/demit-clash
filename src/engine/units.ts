import type { Line, Side, SkillKind, UnitKind } from "./types.ts";

export type AttackStyle = "pukul" | "batu" | "orb" | "teriak" | "sapu" | "doa" | "bakso" | "api";

export type Ability =
  | "tebal" | "jitu" | "dorong" | "sembuh" | "kuah" | "kelit"
  | "lompat" | "nyolong" | "jerit" | "amuk" | "bara" | "tembus"
  | "kentongan" | "sapu";

export const ABILITY_TEXT: Record<Ability, string> = {
  tebal: "damage yang masuk berkurang",
  jitu: "serangan ke-4 dobel",
  dorong: "tiap serangan ke-3 bikin musuh mundur",
  sembuh: "nyembuhin temen di deketnya",
  kuah: "kuah panasnya nyiprat ke sebelah",
  kelit: "ngeles tiap serangan ke-3",
  lompat: "sekali lompatin musuh",
  nyolong: "nyolong energi jurus lawan",
  jerit: "teriakannya bikin lawan diem",
  amuk: "makin ngebut kalau darah tinggal separo",
  bara: "musuhnya kebakar beberapa detik",
  tembus: "nongol di belakang lawan, ngisep darah",
  kentongan: "kentongan bikin sekitar kaget",
  sapu: "nyapu satu jalur sekaligus",
};

export interface UnitSpec {
  name: string;
  short: string;
  side: Side;
  role: string;
  desc: string;
  lines: readonly Line[];
  hp: number;
  dmg: number;
  /** detik antar serangan */
  cooldown: number;
  /** jangkauan dalam baris */
  range: number;
  /** detik buat pindah satu petak */
  move: number;
  style: AttackStyle;
  ability: Ability;
  /** kata tambahan buat nama hasil fusion kalau dia jadi bahan kedua */
  tag: string;
}

export const UNITS: Record<UnitKind, UnitSpec> = {
  hansip: {
    name: "Hansip", short: "Hansip", side: "penjaga", role: "Penahan",
    desc: "Badan tebel, tameng panci ngurangin damage.",
    lines: ["depan"], hp: 224, dmg: 14, cooldown: 1.1, range: 1, move: 0.55, style: "pukul", ability: "tebal", tag: "Satpam",
  },
  bocah: {
    name: "Bocah Ketapel", short: "Ketapel", side: "penjaga", role: "Jarak jauh",
    desc: "Nembak batu dari belakang, batu ke-4 dobel.",
    lines: ["belakang"], hp: 64, dmg: 21, cooldown: 1.15, range: 5, move: 0.45, style: "batu", ability: "jitu", tag: "Ketapel",
  },
  emak: {
    name: "Emak Sapu", short: "Emak", side: "penjaga", role: "Pengusir",
    desc: "Sapunya panjang. Sabetan ketiga bikin musuh mundur.",
    lines: ["depan", "tengah"], hp: 100, dmg: 25, cooldown: 1.2, range: 2, move: 0.5, style: "sapu", ability: "dorong", tag: "Sapu",
  },
  ustaz: {
    name: "Ustaz", short: "Ustaz", side: "penjaga", role: "Penyembuh",
    desc: "Mulihin darah temen di deketnya.",
    lines: ["tengah", "belakang"], hp: 77, dmg: 8, cooldown: 1.5, range: 3, move: 0.55, style: "doa", ability: "sembuh", tag: "Sakti",
  },
  bakso: {
    name: "Abang Bakso", short: "Bakso", side: "penjaga", role: "Penyiram",
    desc: "Lempar bakso, kuah panasnya nyiprat ke sebelah.",
    lines: ["tengah", "belakang"], hp: 127, dmg: 16, cooldown: 1.6, range: 4, move: 0.55, style: "bakso", ability: "kuah", tag: "Bakso",
  },
  silat: {
    name: "Pendekar Silat", short: "Silat", side: "penjaga", role: "Penyerang",
    desc: "Cepet, dan bisa ngeles.",
    lines: ["depan", "tengah"], hp: 129, dmg: 17, cooldown: 0.75, range: 1, move: 0.35, style: "pukul", ability: "kelit", tag: "Silat",
  },
  pocong: {
    name: "Pocong", short: "Pocong", side: "hantu", role: "Pelompat",
    desc: "Sekali per babak lompat lewatin musuh di depannya.",
    lines: ["depan", "tengah"], hp: 133, dmg: 16, cooldown: 1.15, range: 1, move: 0.55, style: "pukul", ability: "lompat", tag: "Loncat",
  },
  tuyul: {
    name: "Tuyul", short: "Tuyul", side: "hantu", role: "Pencuri",
    desc: "Tiap kena, nyolong energi jurus lawan.",
    lines: ["tengah", "belakang"], hp: 89, dmg: 15, cooldown: 0.95, range: 3, move: 0.35, style: "orb", ability: "nyolong", tag: "Tuyul",
  },
  kunti: {
    name: "Kuntilanak", short: "Kunti", side: "hantu", role: "Pengganggu",
    desc: "Teriakannya bikin lawan diem.",
    lines: ["belakang"], hp: 49, dmg: 11, cooldown: 1.4, range: 5, move: 0.5, style: "teriak", ability: "jerit", tag: "Jerit",
  },
  gende: {
    name: "Genderuwo", short: "Genderuwo", side: "hantu", role: "Penahan",
    desc: "Gede dan tebel. Kalau udah luka, ngamuk.",
    lines: ["depan"], hp: 248, dmg: 39, cooldown: 1.8, range: 1, move: 0.85, style: "pukul", ability: "amuk", tag: "Raksasa",
  },
  banas: {
    name: "Banaspati", short: "Banaspati", side: "hantu", role: "Pembakar",
    desc: "Kepala api terbang, lemparannya bikin kebakar.",
    lines: ["tengah", "belakang"], hp: 90, dmg: 14, cooldown: 1.5, range: 4, move: 0.45, style: "api", ability: "bara", tag: "Api",
  },
  sundel: {
    name: "Sundel Bolong", short: "Sundel", side: "hantu", role: "Penyusup",
    desc: "Nongol di belakang lawan dan ngisep darah.",
    lines: ["depan", "tengah"], hp: 121, dmg: 18, cooldown: 1.05, range: 1, move: 0.45, style: "pukul", ability: "tembus", tag: "Bolong",
  },
};

export function isUnitKind(value: unknown): value is UnitKind {
  return typeof value === "string" && Object.hasOwn(UNITS, value);
}

export const ROSTER: Record<Side, readonly UnitKind[]> = {
  penjaga: ["hansip", "bocah", "emak", "ustaz", "bakso", "silat"],
  hantu: ["pocong", "tuyul", "kunti", "gende", "banas", "sundel"],
};

/** Pasangan yang punya nama dan jurus sendiri. */
interface Special {
  pair: readonly [UnitKind, UnitKind];
  name: string;
  short: string;
  lines: readonly Line[];
  extra: readonly Ability[];
}

const SPECIALS: readonly Special[] = [
  { pair: ["emak", "hansip"], name: "Emak Ronda", short: "Ronda", lines: ["depan"], extra: ["kentongan", "sapu"] },
  { pair: ["pocong", "tuyul"], name: "Pocil", short: "Pocil", lines: ["depan", "tengah"], extra: ["nyolong"] },
  { pair: ["silat", "ustaz"], name: "Pendekar Sakti", short: "P. Sakti", lines: ["depan", "tengah"], extra: ["jitu"] },
  { pair: ["kunti", "sundel"], name: "Ratu Kunti", short: "Ratu", lines: ["tengah", "belakang"], extra: ["bara"] },
  { pair: ["banas", "gende"], name: "Buto Geni", short: "Buto Geni", lines: ["depan"], extra: ["kuah"] },
];

/** Spesifikasi bidak di lapangan, polos atau hasil fusion. */
export interface Spec {
  kind: UnitKind;
  mate: UnitKind | null;
  name: string;
  short: string;
  side: Side;
  lines: readonly Line[];
  slots: 1 | 2;
  hp: number;
  dmg: number;
  cooldown: number;
  range: number;
  move: number;
  style: AttackStyle;
  abilities: readonly Ability[];
}

/** Bonus fusion di atas gabungan dua bahan. */
export const FUSION = { hp: 1.042, dmg: 0.398, cooldown: 1 };

const cache = new Map<string, Spec>();

export function canFuse(a: UnitKind, b: UnitKind): boolean {
  return UNITS[a].side === UNITS[b].side;
}

export function specOf(kind: UnitKind, mate: UnitKind | null = null): Spec {
  const key = `${kind}+${mate ?? ""}`;
  const known = cache.get(key);
  if (known) return known;
  const made = build(kind, mate);
  cache.set(key, made);
  return made;
}

function build(kind: UnitKind, mate: UnitKind | null): Spec {
  const a = UNITS[kind];
  if (!mate) {
    const { name, short, side, lines, hp, dmg, cooldown, range, move, style, ability } = a;
    return { kind, mate, name, short, side, lines, slots: 1, hp, dmg, cooldown, range, move, style, abilities: [ability] };
  }
  const b = UNITS[mate];
  const special = SPECIALS.find(({ pair: [x, y] }) => (x === kind && y === mate) || (x === mate && y === kind));
  const name = special?.name ?? (kind === mate ? `Juragan ${a.short}` : `${a.short} ${b.tag}`);
  const abilities = new Set<Ability>([a.ability, b.ability, ...(special?.extra ?? [])]);
  return {
    kind,
    mate,
    name,
    short: special?.short ?? name,
    side: a.side,
    lines: special?.lines ?? a.lines,
    slots: 2,
    hp: Math.round((a.hp + b.hp) * FUSION.hp),
    dmg: Math.round(Math.max(a.dmg, b.dmg) + FUSION.dmg * Math.min(a.dmg, b.dmg)),
    cooldown: Math.min(a.cooldown, b.cooldown) * FUSION.cooldown,
    range: Math.max(a.range, b.range),
    move: Math.min(a.move, b.move),
    // badan jarak deket yang digabung sama penembak jadi ikut nembak
    style: a.range <= 2 && b.range > 2 ? b.style : a.style,
    abilities: [...abilities],
  };
}

export interface SkillSpec {
  name: string;
  cost: number;
  desc: string;
  /** apa yang dipencet di lapangan */
  target: "kolom musuh" | "bidak sendiri" | "area";
}

export const SKILLS: Record<SkillKind, SkillSpec> = {
  beku: { name: "Beku", cost: 4, desc: "Satu jalur musuh membeku 3 detik.", target: "kolom musuh" },
  tameng: { name: "Tameng", cost: 3, desc: "Satu bidak lu dapet pelindung.", target: "bidak sendiri" },
  meteor: { name: "Meteor", cost: 6, desc: "Damage ke satu area 3x3.", target: "area" },
};

export const ENERGY_MAX = 10;
