/**
 * Aturan khusus tiap dunia. Tiap dunia minta jenis skill yang beda, dan karena skill kebawa waktu fusion,
 * karakter apa aja bisa "diajarin" dengan cara dilebur sama yang punya jenis itu.
 */
import type { GuardKind } from "./guards.ts";
import { type SkillType, TYPE_NAME, typeOf } from "./recipes.ts";

export type WorldRule = "gelap" | "salju" | "purnama";

export interface RuleInfo {
  name: string;
  /** jenis skill yang ngelawan aturannya */
  types: readonly SkillType[];
  /** jenis yang serangannya lebih sakit di dunia ini, dan yang loyo */
  strong: readonly SkillType[];
  weak: readonly SkillType[];
  desc: string;
  /** teks gede pas kejadiannya mulai */
  shout: string;
}

export const RULES: Record<WorldRule, RuleInfo> = {
  gelap: { name: "Mati Lampu", types: ["bakar"], strong: ["bakar"], weak: ["beku", "sebar"], shout: "Mati lampu!", desc: "Cuma separo lapangan yang kena lampu kampung. Musuh di tempat gelap nggak keliatan sama penembak. Karakter jenis Bakar jadi lampu: nerangin barisnya sampai ujung dan baris sebelahnya." },
  salju: { name: "Badai Salju", types: ["kuat", "gerak"], strong: ["bakar"], weak: ["beku", "gaib"], shout: "Badai salju!", desc: "Tiap beberapa saat badai lewat dan karakter lu beku. Yang badannya tebel (Kuat) atau banyak gerak (Gerak) tahan dingin." },
  purnama: { name: "Bulan Purnama", types: ["gaib"], strong: ["gaib"], weak: ["gerak", "bakar"], shout: "Bulan purnama!", desc: "Pas purnama musuh ngamuk, ngebut, dan pulih. Baris yang ada karakter jenis Gaib nggak kena pengaruhnya." },
};

/** Ada bahan di badan ini yang ngelawan aturan dunianya. */
export const helps = (rule: WorldRule, parts: readonly GuardKind[]): boolean => parts.some((k) => RULES[rule].types.includes(typeOf(k)));

/** seberapa sakit serangan yang jago dan yang loyo di dunianya */
export const AFFINITY = { strong: 1.3, weak: 0.65 };

/**
 * Pengali serangan satu badan di dunia ini. Satu bahan yang jago cukup buat ngangkat, dan loyonya cuma
 * kalau semua bahannya jenis loyo: jadi karakter loyo tetep kepake asal dilebur sama yang lain.
 */
export function affinity(rule: WorldRule | null, parts: readonly GuardKind[]): number {
  if (!rule || parts.length === 0) return 1;
  const { strong, weak } = RULES[rule];
  if (parts.some((k) => strong.includes(typeOf(k)))) return AFFINITY.strong;
  return parts.every((k) => weak.includes(typeOf(k))) ? AFFINITY.weak : 1;
}
export const typeList = (types: readonly SkillType[]): string => types.map((t) => TYPE_NAME[t]).join(" sama ");

/** Mati lampu: kolom yang dari sananya terang, jangkauan lampu di barisnya dan baris sebelah, dan jarak "kesenggol". */
export const DARK = { home: 4, reach: 9, side: 3, touch: 1.6 };
/** Badai salju: jeda, aba-aba, lama beku. */
export const BLIZZARD = { first: 40, every: 24, warn: 3, freeze: 3.5 };
/** Purnama: jeda, aba-aba, lama, pengali kecepatan dan sakit, pulih per detik (bagian dari darah penuh). */
export const MOON = { first: 45, every: 32, warn: 3, lasts: 9, speed: 1.35, damage: 1.25, heal: 0.025 };
