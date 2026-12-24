import { type Cell, COLS } from "../../engine/types.ts";

export const COL_GAP = 1.62;
const ROW_Z = [-4.55, -3.0, -1.45, 1.45, 3.0, 4.55];

export const cellX = (col: number): number => (col - (COLS - 1) / 2) * COL_GAP;
export const cellZ = (row: number): number => ROW_Z[Math.max(0, Math.min(ROW_Z.length - 1, row))] ?? 0;
export const cellPos = (c: Cell): { x: number; z: number } => ({ x: cellX(c.col), z: cellZ(c.row) });
/** separuh lebar dan panjang lapangan yang harus selalu kelihatan */
export const BOARD = { x: 4.15, z: 5.3 };
