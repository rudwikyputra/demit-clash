/** Atribut mana yang dipasang di karakter level sekian dan evolusi sekian. Dipisah dari pahatannya biar pahatan nggak ikut ke game. */
import type { Side } from "../../../engine/types.ts";

export const PIECES = ["selempang", "bahu", "jubah", "permata", "serpih", "sayap", "lingkar"] as const;
export type Piece = (typeof PIECES)[number];

/** Nama di file model, misalnya "~sayap-hantu". */
export const pieceName = (piece: Piece, side: Side): string => `~${piece}-${side}`;

/** Level nambah perlengkapan di badan; evolusi fusion nambah cahaya dan sayap di punggung. */
export function trimFor(side: Side, rank: number, tier = 0): readonly string[] {
  const level = Math.round(rank);
  const pieces: Piece[] = [];
  if (level >= 2) pieces.push("selempang");
  if (level >= 3) pieces.push("bahu");
  if (level >= 4) pieces.push("jubah");
  if (level >= 5) pieces.push("permata");
  if (tier === 1) pieces.push("serpih");
  if (tier >= 2) pieces.push("sayap");
  if (tier >= 3) pieces.push("lingkar");
  return pieces.map((piece) => pieceName(piece, side));
}

/** Badan ikut gede dikit tiap naik. */
export const growth = (rank: number, fusions = 0): number => (1 + 0.035 * (Math.round(rank) - 1)) * (fusions > 0 ? 1.07 + 0.028 * fusions : 1);

/** Tampilan satu karakter di luar jenisnya. */
export interface Dress {
  /** bahan fusion yang ciri khasnya ikut nempel */
  mates: readonly string[];
  rank: number;
  tier: number;
  fusions: number;
}

export const PLAIN: Dress = { mates: [], rank: 1, tier: 0, fusions: 0 };
/** fusion di mode duel cuma sekali, tapi harus langsung keliatan */
export const duelDress = (mate: string | null, rank: number): Dress => (mate ? { mates: [mate], rank, tier: 1, fusions: 3 } : { ...PLAIN, rank });
