import type { SkillKind } from "../engine/types.ts";

const svg = (color: string, body: string): string =>
  `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="${color}" stroke="#190d2b" stroke-width="3"/>${body}</svg>`;

export const SKILL_ICONS: Record<SkillKind, string> = {
  beku: svg("#2a78ab", '<path d="M24 9v30M11 16.5l26 15M37 16.5l-26 15" stroke="#eafcff" stroke-width="3.5" stroke-linecap="round"/><circle cx="24" cy="24" r="4" fill="#eafcff"/>'),
  tameng: svg("#9a6f1e", '<path d="M24 9l13 5v9q-1 12-13 17-12-5-13-17v-9z" fill="#ffc93c" stroke="#190d2b" stroke-width="3" stroke-linejoin="round"/><path d="M24 17v15M17 24h14" stroke="#190d2b" stroke-width="3.5" stroke-linecap="round"/>'),
  petir: svg("#5a4ab8", '<path d="M29 5L12 27h10l-5 16 19-24H25z" fill="#ffe45c" stroke="#190d2b" stroke-width="3" stroke-linejoin="round"/>'),
  obat: svg("#1f8a5c", '<path d="M19 9h10v10h10v10H29v10H19V29H9V19h10z" fill="#d9ffe9" stroke="#190d2b" stroke-width="3" stroke-linejoin="round"/>'),
  ngebut: svg("#b98a14", '<path d="M11 12l13 12-13 12M24 12l13 12-13 12" fill="none" stroke="#fff6c8" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'),
  api: svg("#7a1f2a", '<path d="M25 6q2 9 9 15t3 15q-4 8-13 8t-13-8q-3-9 6-18 0 6 4 8 5-8 4-20z" fill="#ff8a2a" stroke="#190d2b" stroke-width="3" stroke-linejoin="round"/><path d="M24 26q7 6 5 11t-5 5q-6-1-6-7t6-9z" fill="#ffe45c"/>'),
  angin: svg("#2f7f8f", '<path d="M8 19h22q6 0 6-5t-6-4M8 27h30q5 0 4 6t-8 3M8 35h14" fill="none" stroke="#eafcff" stroke-width="4" stroke-linecap="round"/>'),
  meteor: svg("#a5344a", '<path d="M37 8L14 25M41 17L27 30M28 7L13 19" stroke="#ffb347" stroke-width="4" stroke-linecap="round"/><circle cx="19" cy="31" r="10" fill="#ff7b39" stroke="#190d2b" stroke-width="3"/><circle cx="17" cy="29" r="3.5" fill="#ffd166"/>'),
};

export const SOUND_ON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5q3 3.5 0 7M18.5 6q5 6 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
export const SOUND_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

const line = (body: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

/** ikon tombol main: digambar sendiri, garis tebal biar kebaca di tombol kecil */
export const UI_ICONS = {
  /** dua bambu runcing menyilang */
  perang: line('<path d="M4 4l11 11M20 4L9 15M13 17l4-4 3 6zM11 17l-4-4-3 6z"/>'),
  susun: line('<path d="M5 19L15 9M14 4v3M19 9h-3M18 5l-2 2M5 6h2M6 5v2M18 15v2M17 16h2"/>'),
  sapu: line('<path d="M19 4l-7 9M9 11l6 5-4 5-7-5zM7 18l2-2"/>'),
  fusion: line('<path d="M12 3l2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4zM19 17v4M17 19h4"/>'),
  buang: line('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v6M14 11v6"/>'),
  batal: line('<path d="M6 6l12 12M18 6L6 18"/>'),
  toko: line('<path d="M5 9h14l-1 11H6zM9 9V7a3 3 0 0 1 6 0v2"/>'),
  jurus: line('<path d="M13 3L5 14h6l-1 7 9-12h-6z"/>'),
  buku: line('<path d="M12 6c-2-2-5-2-8-1v13c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1zM12 6v13"/>'),
  peta: line('<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14"/>'),
  bareng: line('<path d="M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-4 3-6 6-6s6 2 6 6M16 11a3 3 0 0 0 0-6M17 14c3 0 4 3 4 6"/>'),
  lanjut: line('<path d="M7 5l12 7-12 7z"/>'),
  penuh: line('<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>'),
} as const;
