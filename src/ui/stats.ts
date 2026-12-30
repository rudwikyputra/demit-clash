/**
 * Ngitung berapa kali game dimainin. Kirimannya nggak pernah ditungguin: kalau
 * offline atau Worker-nya mati, game tetep jalan. Cuma versi web yang ngirim.
 */
import { STATS, STATS_ORIGIN } from "../online/config.ts";
import { cleanName, type Hit, type Mode } from "../online/report.ts";

const NAME_KEY = "demit-nama";
const COUNTED_KEY = "demit-dicatat";

export const NOTICE = "Nama, alamat IP, negara, dan mode yang lu mainin dicatat buat statistik. Catatan IP dan nama dihapus setelah 30 hari.";

/** null = belum pernah ditanya; "" = ditanya tapi dilewatin */
let name: string | null = read(NAME_KEY);

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // penyimpanan diblokir: cuma tahan selama halaman kebuka
  }
}

export const playerName = (): string | null => name;

export function saveName(text: string): void {
  name = cleanName(text);
  write(NAME_KEY, name);
}

/** Dipanggil tiap pertandingan atau level baru dimulai. */
export function recordPlay(mode: Mode): void {
  // belum ditanya nama berarti belum liat pemberitahuannya: jangan dicatat
  if (name === null || !STATS || location.origin !== STATS_ORIGIN) return;
  const hit: Hit = { mode, name, first: read(COUNTED_KEY) === null };
  void fetch(`${STATS}/hit`, { method: "POST", body: JSON.stringify(hit), keepalive: true })
    .then((response) => {
      if (response.ok) write(COUNTED_KEY, "1");
    })
    .catch(() => {});
}
