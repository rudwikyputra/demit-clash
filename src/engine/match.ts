import type { Winner } from "./battle.ts";
import type { Side } from "./types.ts";

export const LIVES = 3;

export interface Match {
  player: Side;
  round: number;
  lives: Record<Side, number>;
}

export function createMatch(player: Side): Match {
  return { player, round: 1, lives: { hantu: LIVES, penjaga: LIVES } };
}

/** Kubu yang kalah babak kehilangan satu nyawa. Seri: babak diulang. */
export function finishRound(match: Match, winner: Winner): Match {
  if (winner === "seri") return { ...match, round: match.round + 1 };
  const loser: Side = winner === "hantu" ? "penjaga" : "hantu";
  return { ...match, round: match.round + 1, lives: { ...match.lives, [loser]: match.lives[loser] - 1 } };
}

export function champion(match: Match): Side | null {
  if (match.lives.hantu <= 0) return "penjaga";
  if (match.lives.penjaga <= 0) return "hantu";
  return null;
}

/** Cek data pertandingan yang disimpen sebelum dipake lagi. */
export function parseMatch(value: unknown): Match | null {
  if (typeof value !== "object" || value === null || !("player" in value) || !("round" in value) || !("lives" in value)) return null;
  const { player, round, lives } = value;
  if ((player !== "hantu" && player !== "penjaga") || typeof round !== "number" || !Number.isInteger(round) || round < 1) return null;
  if (typeof lives !== "object" || lives === null || !("hantu" in lives) || !("penjaga" in lives)) return null;
  const count = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n > 0 && n <= LIVES;
  return count(lives.hantu) && count(lives.penjaga) ? { player, round, lives: { hantu: lives.hantu, penjaga: lives.penjaga } } : null;
}
