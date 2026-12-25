/** Sebelas karakter gaya "nyata". Dipake dua mode (adventure dan battle), jadi ditaruh di `three/`. */
import { HANTU } from "./cast-hantu.ts";
import { PENJAGA } from "./cast-penjaga.ts";

export const NYATA = { ...PENJAGA, ...HANTU };
export type NyataKind = keyof typeof NYATA;
