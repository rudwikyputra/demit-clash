import { type Cell, COLS, ROWS } from "../engine/types.ts";
import type { UnitKind } from "../engine/types.ts";
import { UNITS } from "../engine/units.ts";

export const WORLD_W = 390;
/** Bagian atas langit dipotong biar muat di layar HP. */
export const WORLD_TOP = 96;
export const WORLD_H = 600 - WORLD_TOP;

const FEET = [196, 254, 314, 408, 476, 546];
const SPREAD = [62, 66, 70, 74, 76, 77];
const SIZE = [60, 65, 70, 75, 80, 84];

const at = (list: readonly number[], i: number): number => list[Math.max(0, Math.min(list.length - 1, i))] ?? 0;

export function feet({ col, row }: Cell): { x: number; y: number } {
  return { x: 195 + (col - (COLS - 1) / 2) * at(SPREAD, row), y: at(FEET, row) };
}

export function padRadius(row: number): number {
  return at(SPREAD, row) * 0.4;
}

export function unitWidth(kind: UnitKind, row: number): number {
  return at(SIZE, row) * (kind === "gende" ? 1.22 : UNITS[kind].slots === 2 ? 1.14 : 1);
}

/**
 * Petak yang dipencet. Urutannya: pas di lingkaran petak kosong, lalu badan karakter
 * (yang paling depan di layar), lalu petak terdekat.
 */
export function cellFromPoint(x: number, y: number, units: readonly (Cell & { kind: UnitKind })[]): Cell | null {
  let best: Cell | null = null;
  let bestScore = 2.2;
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const p = feet({ col, row });
      const taken = units.some((u) => u.col === col && u.row === row);
      const rx = padRadius(row);
      if (!taken && ((x - p.x) / rx) ** 2 + ((y - (p.y - 3)) / (rx * 0.45)) ** 2 <= 1) return { col, row };
      const score = ((x - p.x) / (at(SPREAD, row) / 2)) ** 2 + ((y - (p.y - 20)) / 32) ** 2;
      if (score < bestScore) {
        best = { col, row };
        bestScore = score;
      }
    }
  }
  const body = [...units]
    .sort((a, b) => b.row - a.row)
    .find((u) => {
      const p = feet(u);
      const w = unitWidth(u.kind, u.row);
      return Math.abs(x - p.x) <= w * 0.38 && y <= p.y + 6 && y >= p.y - w * 0.9;
    });
  return body ? { col: body.col, row: body.row } : best;
}
