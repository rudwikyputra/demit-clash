/**
 * Jurus besar: serangan yang kena sebaris, tiga baris, atau satu lapangan.
 * Jenisnya ngikutin racikan badannya, jadi campuran yang beda jurusnya juga beda.
 */
import type { GuardKind } from "./guards.ts";
import { type SkillType, type Mix } from "./recipes.ts";

export type BlastKind = "sapu" | "laser" | "bakar" | "beku" | "petir" | "ombak" | "meteor" | "gempa" | "arwah" | "nuklir";

export interface Blast {
  name: string;
  desc: string;
  /** detik dari aba-aba sampai kena */
  delay: number;
  /** pengali damage sekali serang */
  damage: number;
  /** mancingnya: ada musuh di baris sendiri, di tiga baris, atau di mana aja */
  reach: "baris" | "tiga" | "semua";
}

export const BLASTS: Record<BlastKind, Blast> = {
  sapu: { name: "Sapu Jagat", desc: "ombak cahaya nyapu tiga baris", delay: 0.35, damage: 4.2, reach: "tiga" },
  laser: { name: "Sinar Laser", desc: "satu baris ditembus sinar sampai ujung", delay: 0.3, damage: 5.4, reach: "baris" },
  bakar: { name: "Lautan Api", desc: "satu baris kebakar semua", delay: 0.3, damage: 2.4, reach: "baris" },
  beku: { name: "Zaman Es", desc: "satu baris beku di tempat", delay: 0.25, damage: 2, reach: "baris" },
  petir: { name: "Hujan Petir", desc: "enam musuh kesamber, di baris mana aja", delay: 0.2, damage: 3, reach: "semua" },
  ombak: { name: "Banjir Bandang", desc: "tiga baris keseret mundur", delay: 0.35, damage: 1.8, reach: "tiga" },
  meteor: { name: "Batu Langit", desc: "jatuh di kerumunan paling rame, bekasnya jadi lahar", delay: 0.7, damage: 5, reach: "semua" },
  gempa: { name: "Gempa Bumi", desc: "semua musuh di lapangan oleng", delay: 0.3, damage: 1.5, reach: "semua" },
  arwah: { name: "Pasukan Arwah", desc: "lima arwah ngejar musuh paling depan, yang ngirim ikut sembuh", delay: 0.45, damage: 2.8, reach: "semua" },
  nuklir: { name: "Kiamat", desc: "satu lapangan gosong", delay: 1.1, damage: 13, reach: "semua" },
};

/** Yang dari sananya udah punya jurus besar, versi kecil, tanpa perlu fusion. */
export const BORN_WITH: Partial<Record<GuardKind, BlastKind>> = {
  sate: "bakar", ustaz: "laser", miko: "arwah", alkemis: "meteor", samurai: "sapu",
  banas: "bakar", gende: "gempa", yuki: "beku", kappa: "ombak", penyihir: "petir", kitsune: "arwah",
};
const BY_TYPE: Record<SkillType, BlastKind> = { bakar: "bakar", sebar: "ombak", beku: "beku", gerak: "sapu", kuat: "gempa", gaib: "laser" };

export interface Cast {
  kind: BlastKind;
  power: number;
  every: number;
}

/** Jurus besar satu badan; null = belum punya. `pamungkas` = jurus evolusi ketiga itu yang dipilih. */
export function castOf(parts: readonly GuardKind[], tier: number, type: SkillType, mix: Mix, pamungkas: boolean): Cast | null {
  if (tier >= 3 && mix.secrets.some((r) => r.nuke)) return { kind: "nuklir", power: pamungkas ? 1.2 : 1, every: pamungkas ? 30 : 42 };
  if (tier >= 2) return { kind: mix.reaction?.blast ?? BY_TYPE[type], power: pamungkas ? 1.2 : 0.85, every: pamungkas ? 9 : 14 };
  const born = parts.map((k) => BORN_WITH[k]).find((k) => k !== undefined);
  return born ? { kind: born, power: tier >= 1 ? 0.6 : 0.42, every: 20 } : null;
}
