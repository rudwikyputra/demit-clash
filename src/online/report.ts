/** Bentuk catatan statistik main: dipake game (yang ngirim) dan Worker (yang nyimpen). */

export const MODES = ["normal", "battle", "bareng"] as const;
export type Mode = (typeof MODES)[number];

export const NAME_MAX = 20;

export interface Hit {
  mode: Mode;
  /** boleh kosong: pemainnya milih lewatin */
  name: string;
  /** pertama kali HP ini kecatet, buat ngitung jumlah pemain */
  first: boolean;
}

/** Nama ketikan pemain nggak dipercaya: karakter kontrol dibuang, spasi dirapiin, dipotong. */
export function cleanName(text: string): string {
  const flat = text.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " ").replace(/\s+/g, " ").trim();
  return [...flat].slice(0, NAME_MAX).join("").trim();
}

/** Isi kiriman dari luar: yang bentuknya aneh dibuang. */
export function parseHit(text: string): Hit | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null || !("mode" in value) || !("name" in value) || !("first" in value)) return null;
  const mode = MODES.find((m) => m === value.mode);
  if (!mode || typeof value.name !== "string" || typeof value.first !== "boolean") return null;
  return { mode, name: cleanName(value.name), first: value.first };
}
