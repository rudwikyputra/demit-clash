/** Dari petak ke posisi 3D di lapangan mode adventure. Markas di kiri (x negatif), penyerang dari kanan. */
import { LANES, TILES } from "../../engine/adventure/siege.ts";

export const TILE = { x: 1.22, z: 1.2 };
/** `col` boleh pecahan */
export const xOf = (col: number): number => (col - (TILES - 1) / 2) * TILE.x;
export const zOf = (row: number): number => (row - (LANES - 1) / 2) * TILE.z;
/** separuh lebar dan panjang lapangan */
export const YARD = { x: (TILES * TILE.x) / 2, z: (LANES * TILE.z) / 2 };
/** tempat penyelamat baris nunggu */
export const RESCUE_AT = -1.02;
