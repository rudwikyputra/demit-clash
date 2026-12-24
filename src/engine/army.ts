import { type Army, type Cell, COLS, type Line, type Placement, ROWS, type Side, SLOTS, type UnitKind } from "./types.ts";
import { isUnitKind, recipeFor, UNITS } from "./units.ts";

const LINE_ORDER: readonly Line[] = ["depan", "tengah", "belakang"];

export function sideOfRow(row: number): Side {
  return row < 3 ? "hantu" : "penjaga";
}

export function lineOfRow(row: number): Line {
  const depth = row < 3 ? 2 - row : row - 3;
  return LINE_ORDER[depth] ?? "belakang";
}

export function rowOfLine(side: Side, line: Line): number {
  const depth = LINE_ORDER.indexOf(line);
  return side === "hantu" ? 2 - depth : 3 + depth;
}

export function inBoard({ col, row }: Cell): boolean {
  return col >= 0 && col < COLS && row >= 0 && row < ROWS;
}

export function sameCell(a: Cell, b: Cell): boolean {
  return a.col === b.col && a.row === b.row;
}

export function unitAt(army: Army, cell: Cell): Placement | undefined {
  return army.find((p) => sameCell(p, cell));
}

export function slotsUsed(army: Army): number {
  return army.reduce((n, p) => n + UNITS[p.kind].slots, 0);
}

export function allowedCell(kind: UnitKind, cell: Cell): boolean {
  const spec = UNITS[kind];
  return inBoard(cell) && sideOfRow(cell.row) === spec.side && spec.lines.includes(lineOfRow(cell.row));
}

export function place(army: Army, kind: UnitKind, cell: Cell): Army | null {
  if (!allowedCell(kind, cell) || unitAt(army, cell)) return null;
  if (slotsUsed(army) + UNITS[kind].slots > SLOTS) return null;
  return [...army, { kind, col: cell.col, row: cell.row }];
}

export function remove(army: Army, cell: Cell): Army {
  return army.filter((p) => !sameCell(p, cell));
}

export function move(army: Army, from: Cell, to: Cell): Army | null {
  const unit = unitAt(army, from);
  if (!unit || !allowedCell(unit.kind, to) || unitAt(army, to)) return null;
  return army.map((p) => (p === unit ? { kind: p.kind, col: to.col, row: to.row } : p));
}

/** Petak kosong yang boleh buat `kind`, paling deket ke `near`. */
function nearestFree(army: Army, kind: UnitKind, near: Cell): Cell | null {
  let best: Cell | null = null;
  let bestScore = Infinity;
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cell = { col, row };
      if (!allowedCell(kind, cell) || unitAt(army, cell)) continue;
      const score = Math.abs(col - near.col) * 10 + Math.abs(row - near.row);
      if (score < bestScore) {
        best = cell;
        bestScore = score;
      }
    }
  }
  return best;
}

/**
 * Gabung bidak di `target` sama bahan kedua. Bahan kedua diambil dari bangku
 * (`{ kind }`) atau dari lapangan (`{ cell }`).
 */
export function fuse(army: Army, target: Cell, partner: { kind: UnitKind } | { cell: Cell }): { army: Army; cell: Cell } | null {
  const first = unitAt(army, target);
  if (!first) return null;
  const second = "cell" in partner ? unitAt(army, partner.cell) : undefined;
  if ("cell" in partner && (!second || second === first)) return null;
  const secondKind = "cell" in partner ? second?.kind : partner.kind;
  if (!secondKind) return null;
  const result = recipeFor(first.kind, secondKind);
  if (!result) return null;

  const rest = army.filter((p) => p !== first && p !== second);
  if (slotsUsed(rest) + UNITS[result].slots > SLOTS) return null;
  const preferred: Cell[] = second ? [first, second] : [first];
  const cell = preferred.find((c) => allowedCell(result, c)) ?? nearestFree(rest, result, first);
  if (!cell) return null;
  return { army: [...rest, { kind: result, col: cell.col, row: cell.row }], cell: { col: cell.col, row: cell.row } };
}

/** Susun ulang susunan yang disimpen lewat aturan yang sama, yang nggak sah dibuang. */
export function parseArmy(value: unknown, side: Side): Army {
  if (!Array.isArray(value)) return [];
  let army: Army = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null || !("kind" in item) || !("col" in item) || !("row" in item)) continue;
    const { kind, col, row } = item;
    if (!isUnitKind(kind) || UNITS[kind].side !== side || typeof col !== "number" || typeof row !== "number") continue;
    if (!Number.isInteger(col) || !Number.isInteger(row)) continue;
    army = place(army, kind, { col, row }) ?? army;
  }
  return army;
}
