/** Kemajuan mode adventure: bintang tiap level, buat dua kubu. */
import type { Side } from "../types.ts";
import { EXTRA_KINDS, EXTRAS, type ExtraKind } from "./guards.ts";
import { LEVEL_COUNT, LEVELS_PER_LAND } from "./levels.ts";

export type Stars = 0 | 1 | 2 | 3;
/** indeks = nomor level (0..29); yang belum menang 0 atau nggak ada */
export type Saga = Record<Side, readonly Stars[]>;

export const newSaga = (): Saga => ({ hantu: [], penjaga: [] });
export const starsAt = (saga: Saga, side: Side, index: number): Stars => saga[side][index] ?? 0;
export const isOpen = (saga: Saga, side: Side, index: number): boolean => index === 0 || starsAt(saga, side, index - 1) > 0;
export const totalStars = (saga: Saga, side: Side): number => saga[side].reduce<number>((n, s) => n + s, 0);
/** level terjauh yang udah kebuka */
export function frontier(saga: Saga, side: Side): number {
  let index = 0;
  while (index < LEVEL_COUNT - 1 && starsAt(saga, side, index) > 0) index++;
  return index;
}

/** Karakter khusus petualangan yang udah kebuka: hadiah nembus level tertentu di kubu itu. */
export const extrasOpen = (saga: Saga, side: Side): readonly ExtraKind[] => EXTRA_KINDS.filter((k) => EXTRAS[k].side === side && starsAt(saga, side, EXTRAS[k].after) > 0);
/** Yang kebuka kalau level ini menang. */
export const extraFrom = (side: Side, index: number): ExtraKind | null => EXTRA_KINDS.find((k) => EXTRAS[k].side === side && EXTRAS[k].after === index) ?? null;

/** berapa dunia yang bosnya udah kalah, dari kubu mana aja */
export function landsBeaten(saga: Saga): number {
  let beaten = 0;
  for (let land = 1; land * LEVELS_PER_LAND <= LEVEL_COUNT; land++) {
    const boss = land * LEVELS_PER_LAND - 1;
    if (starsAt(saga, "penjaga", boss) > 0 || starsAt(saga, "hantu", boss) > 0) beaten = land;
  }
  return beaten;
}

export interface Prize {
  saga: Saga;
  points: number;
  /** pertama kali menang di level ini */
  first: boolean;
  /** bintang barunya lebih banyak dari rekor */
  better: boolean;
}

const LOSE = 15;
const REPLAY = 40;

/** Hadiah satu level. `stars` 0 = kalah. */
export function finish(saga: Saga, side: Side, index: number, stars: Stars): Prize {
  if (stars === 0) return { saga, points: LOSE, first: false, better: false };
  const before = starsAt(saga, side, index);
  const first = before === 0;
  const extra = Math.max(0, stars - Math.max(1, before)) * 20;
  const row = Array.from({ length: Math.max(saga[side].length, index + 1) }, (_, i): Stars => starsAt(saga, side, i));
  if (stars > before) row[index] = stars;
  return { saga: { ...saga, [side]: row }, points: (first ? 80 + 12 * index : REPLAY) + extra, first, better: stars > before };
}

function parseRow(value: unknown): readonly Stars[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, LEVEL_COUNT).map((s): Stars => (s === 1 || s === 2 || s === 3 ? s : 0));
}

export function parseSaga(value: unknown): Saga {
  if (typeof value !== "object" || value === null) return newSaga();
  return { hantu: "hantu" in value ? parseRow(value.hantu) : [], penjaga: "penjaga" in value ? parseRow(value.penjaga) : [] };
}

/** Dua simpanan digabung: tiap level ambil bintang terbanyak. */
export function mergeSaga(a: Saga, b: Saga): Saga {
  const row = (side: Side): Stars[] =>
    Array.from({ length: Math.max(a[side].length, b[side].length) }, (_, i): Stars => {
      const [x, y] = [starsAt(a, side, i), starsAt(b, side, i)];
      return x >= y ? x : y;
    });
  return { hantu: row("hantu"), penjaga: row("penjaga") };
}
