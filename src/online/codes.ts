/** Kode ruang: 4 huruf, tanpa I dan O (mirip 1 dan 0). Sama kayak Gasspol. */
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
export const CODE_PATTERN = /^[A-HJ-NP-Z]{4}$/;

export function newCode(random: () => number = Math.random): string {
  return Array.from({ length: 4 }, () => LETTERS[Math.floor(random() * LETTERS.length)]).join("");
}

/** Rapiin ketikan orang: huruf besar, buang spasi. null kalau bukan kode. */
export function cleanCode(text: string): string | null {
  const code = text.replace(/\s/g, "").toUpperCase();
  return CODE_PATTERN.test(code) ? code : null;
}
