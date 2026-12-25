import { type Cell, COLS } from "../../engine/types.ts";

export const COL_GAP = 1.3;
/** jarak antar baris; di tengah ada sela buat garis batas */
export const ROW_GAP = 1.2;
const ROW_Z = [-3.25, -2.05, -0.85, 0.85, 2.05, 3.25];

export const cellX = (col: number): number => (col - (COLS - 1) / 2) * COL_GAP;
export const cellZ = (row: number): number => ROW_Z[Math.max(0, Math.min(ROW_Z.length - 1, row))] ?? 0;
export const cellPos = (c: Cell): { x: number; z: number } => ({ x: cellX(c.col), z: cellZ(c.row) });
/** separuh lebar dan panjang lapangan yang harus selalu kelihatan */
export const BOARD = { x: (COLS * COL_GAP) / 2, z: 3.85 };
