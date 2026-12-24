import type { Line, Side, SkillKind, UnitKind } from "./types.ts";

export type AttackStyle = "pukul" | "batu" | "orb" | "teriak" | "sapu" | "doa";

export interface UnitSpec {
  name: string;
  short: string;
  side: Side;
  role: string;
  desc: string;
  lines: readonly Line[];
  slots: 1 | 2;
  hp: number;
  dmg: number;
  /** detik antar serangan */
  cooldown: number;
  /** jangkauan dalam baris */
  range: number;
  /** detik buat pindah satu petak */
  move: number;
  style: AttackStyle;
}

export const UNITS: Record<UnitKind, UnitSpec> = {
  hansip: {
    name: "Hansip", short: "Hansip", side: "penjaga", role: "Penahan",
    desc: "Badan tebel, tameng panci ngurangin damage.",
    lines: ["depan"], slots: 1, hp: 224, dmg: 14, cooldown: 1.1, range: 1, move: 0.55, style: "pukul",
  },
  bocah: {
    name: "Bocah Ketapel", short: "Ketapel", side: "penjaga", role: "Jarak jauh",
    desc: "Nembak batu dari belakang.",
    lines: ["belakang"], slots: 1, hp: 64, dmg: 21, cooldown: 1.15, range: 5, move: 0.45, style: "batu",
  },
  emak: {
    name: "Emak Sapu", short: "Emak", side: "penjaga", role: "Pengusir",
    desc: "Sapunya panjang. Sabetan ketiga bikin musuh mundur.",
    lines: ["depan", "tengah"], slots: 1, hp: 111, dmg: 28, cooldown: 1.2, range: 2, move: 0.5, style: "sapu",
  },
  ustaz: {
    name: "Ustaz", short: "Ustaz", side: "penjaga", role: "Penyembuh",
    desc: "Mulihin darah temen di deketnya.",
    lines: ["tengah", "belakang"], slots: 1, hp: 85, dmg: 7, cooldown: 1.5, range: 3, move: 0.55, style: "doa",
  },
  ronda: {
    name: "Emak Ronda", short: "Ronda", side: "penjaga", role: "Fusion",
    desc: "Kentongannya bikin musuh sekitar kaget, sapunya nyapu jalur.",
    lines: ["depan"], slots: 2, hp: 424, dmg: 18, cooldown: 1.2, range: 2, move: 0.55, style: "sapu",
  },
  pocong: {
    name: "Pocong", short: "Pocong", side: "hantu", role: "Pelompat",
    desc: "Sekali per babak lompat lewatin musuh di depannya.",
    lines: ["depan", "tengah"], slots: 1, hp: 133, dmg: 18, cooldown: 1.15, range: 1, move: 0.55, style: "pukul",
  },
  tuyul: {
    name: "Tuyul", short: "Tuyul", side: "hantu", role: "Pencuri",
    desc: "Tiap kena, nyolong energi jurus lawan.",
    lines: ["tengah", "belakang"], slots: 1, hp: 89, dmg: 15, cooldown: 0.95, range: 3, move: 0.35, style: "orb",
  },
  kunti: {
    name: "Kuntilanak", short: "Kunti", side: "hantu", role: "Pengganggu",
    desc: "Teriakannya bikin lawan diem.",
    lines: ["belakang"], slots: 1, hp: 67, dmg: 10, cooldown: 1.4, range: 5, move: 0.5, style: "teriak",
  },
  gende: {
    name: "Genderuwo", short: "Genderuwo", side: "hantu", role: "Penahan",
    desc: "Gede dan tebel, tapi lambat.",
    lines: ["depan"], slots: 1, hp: 248, dmg: 39, cooldown: 1.8, range: 1, move: 0.85, style: "pukul",
  },
  pocil: {
    name: "Pocil", short: "Pocil", side: "hantu", role: "Fusion",
    desc: "Lompat ke belakang lawan sambil nyolong energi.",
    lines: ["depan", "tengah"], slots: 2, hp: 300, dmg: 17, cooldown: 0.95, range: 2, move: 0.4, style: "orb",
  },
};

export function isUnitKind(value: unknown): value is UnitKind {
  return typeof value === "string" && Object.hasOwn(UNITS, value);
}

export const ROSTER: Record<Side, readonly UnitKind[]> = {
  penjaga: ["hansip", "bocah", "emak", "ustaz"],
  hantu: ["pocong", "tuyul", "kunti", "gende"],
};

export interface Recipe {
  parts: readonly [UnitKind, UnitKind];
  result: UnitKind;
}

export const RECIPES: readonly Recipe[] = [
  { parts: ["hansip", "emak"], result: "ronda" },
  { parts: ["pocong", "tuyul"], result: "pocil" },
];

export function recipeFor(a: UnitKind, b: UnitKind): UnitKind | null {
  const found = RECIPES.find(({ parts: [x, y] }) => (a === x && b === y) || (a === y && b === x));
  return found ? found.result : null;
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
