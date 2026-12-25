export type Side = "hantu" | "penjaga";

export type UnitKind =
  // bawaan
  | "hansip" | "bocah" | "emak" | "ustaz" | "bakso" | "silat"
  | "pocong" | "tuyul" | "kunti" | "gende" | "banas" | "sundel"
  // dibeli: Nusantara
  | "pakrt" | "sate" | "wewe" | "babi"
  // dibeli: Jepang
  | "samurai" | "ninja" | "miko" | "sumo" | "oni" | "kitsune" | "yuki" | "kappa"
  // dibeli: Eropa
  | "ksatria" | "pemanah" | "alkemis" | "pemburu" | "vampir" | "serigala" | "penyihir" | "tengkorak";

/** Asal karakter, sekaligus nama dunianya. */
export type Origin = "nusantara" | "jepang" | "eropa";

export type Line = "depan" | "tengah" | "belakang";

export type SkillKind = "beku" | "tameng" | "meteor" | "petir" | "obat" | "ngebut" | "api" | "angin";

/** row 0..2 milik hantu (belakang ke depan), 3..5 milik penjaga (depan ke belakang). */
export interface Cell {
  col: number;
  row: number;
}

/** `mate` terisi kalau bidaknya hasil fusion: badan ikut `kind`, kekuatan gabungan. */
export interface Placement extends Cell {
  kind: UnitKind;
  mate: UnitKind | null;
}

export type Army = readonly Placement[];

export const COLS = 7;
export const ROWS = 6;
export const SLOTS = 5;

export function other(side: Side): Side {
  return side === "hantu" ? "penjaga" : "hantu";
}
