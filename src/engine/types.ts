export type Side = "hantu" | "penjaga";

export type UnitKind =
  | "hansip" | "bocah" | "emak" | "ustaz" | "ronda"
  | "pocong" | "tuyul" | "kunti" | "gende" | "pocil";

export type Line = "depan" | "tengah" | "belakang";

export type SkillKind = "beku" | "tameng" | "meteor";

/** row 0..2 milik hantu (belakang ke depan), 3..5 milik penjaga (depan ke belakang). */
export interface Cell {
  col: number;
  row: number;
}

export interface Placement extends Cell {
  kind: UnitKind;
}

export type Army = readonly Placement[];

export const COLS = 5;
export const ROWS = 6;
export const SLOTS = 5;

export function other(side: Side): Side {
  return side === "hantu" ? "penjaga" : "hantu";
}
