import type { SkillType } from "../../engine/adventure/recipes.ts";
import type { Side } from "../../engine/types.ts";

const svg = (box: number, body: string): string => `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true">${body}</svg>`;

/** kendi nyala buat penjaga, bola arwah buat hantu; sama kayak yang jatuh di lapangan */
export const POWER_ICON: Record<Side, string> = {
  penjaga: svg(24, '<path d="M9 3h6l-1 4q6 3 6 8 0 6-8 6t-8-6q0-5 6-8z" fill="#ffb52a" stroke="#3a1c08" stroke-width="1.6" stroke-linejoin="round"/><path d="M8.6 3.4h6.8" stroke="#fff2b0" stroke-width="2.2" stroke-linecap="round"/><path d="M7 14q0-3 3-4" fill="none" stroke="#fff6d0" stroke-width="2" stroke-linecap="round"/>'),
  hantu: svg(24, '<path d="M14 2q-1 3 2 5t4 8q0 7-8 7t-8-7q0-5 4-7t6-6z" fill="#b98aff" stroke="#1e0e44" stroke-width="1.6" stroke-linejoin="round"/><circle cx="9.4" cy="14.6" r="1.7" fill="#1e0e44"/><circle cx="14.8" cy="14.6" r="1.7" fill="#1e0e44"/><path d="M10 18.4q2 1.4 4 0" fill="none" stroke="#1e0e44" stroke-width="1.4" stroke-linecap="round"/>'),
};

/** obor di papan gelombang: penanda gelombang besar */
export const FLAG = '<svg viewBox="0 0 16 24" aria-hidden="true"><path d="M7 10h2v13H7z" fill="#8a5529" stroke="#1c0d06" stroke-width="1"/><path d="M8 1q5 5 3.6 8.600T8 12q-4 0-3.800-3.400T8 1z" fill="#ff8a2a" stroke="#1c0d06" stroke-width="1.200"/><path d="M8 5.500q2 2.500 1.500 4T8 11q-1.500 0-1.500-1.500T8 5.500z" fill="#ffe45c"/></svg>';

const line = (body: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
export const PAUSE = line('<path d="M8 5v14M16 5v14"/>');
/** tangan ngangkat karakter */
export const LIFT = line('<path d="M12 13V3M8 7l4-4 4 4M5 14v3q0 4 7 4t7-4v-3"/>');
/** kompor buku resep: kuali yang ngebul */
export const POT = line('<path d="M4 11h16l-1.500 7q-.5 2-3 2h-7q-2.500 0-3-2zM3 11h18M9 7q-1.500-1.500 0-3M14 7q-1.500-1.500 0-3"/>');

const mark = (body: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
/** lambang jenis skill: bentuknya beda semua, jadi nggak ngandelin warna doang */
export const TYPE_ICON: Record<SkillType, string> = {
  bakar: mark('<path d="M13 2q6 6 5.500 12T12 22q-6.500-.5-6.500-7 0-4 3-6 0 2.500 1.500 3 2-4 3-10z" fill="#ff7a2f"/><path d="M12.500 13q3 3 2.200 5.300T12 20.500q-2.700-.5-2.700-3t3.200-4.500z" fill="#ffe27a"/>'),
  sebar: mark('<path d="M4 12h5M9 12l10-7M9 12h11M9 12l10 7" fill="none" stroke="#3fb4ff" stroke-width="2.600" stroke-linecap="round"/><circle cx="20" cy="5" r="2.200" fill="#bfe8ff"/><circle cx="21" cy="12" r="2.200" fill="#bfe8ff"/><circle cx="20" cy="19" r="2.200" fill="#bfe8ff"/>'),
  beku: mark('<path d="M12 2v20M3.500 7l17 10M20.500 7l-17 10M12 6l-2.500-2.500M12 6l2.500-2.500M12 18l-2.500 2.500M12 18l2.500 2.500" fill="none" stroke="#a8f0ff" stroke-width="2.400" stroke-linecap="round"/>'),
  gerak: mark('<path d="M4 5l7 7-7 7M12 5l7 7-7 7" fill="none" stroke="#8dff9a" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/>'),
  kuat: mark('<path d="M12 2l8.500 3.200q.5 11.300-8.500 16.800Q3 16.500 3.500 5.200z" fill="#d9a35a"/><path d="M12 5.500l5 2q0 6.500-5 10.500z" fill="#fff0cf"/>'),
  gaib: mark('<path d="M12 2.500q7 0 7 8V21l-3.500-2.500L12 21l-3.500-2.500L5 21V10.500q0-8 7-8z" fill="#d08bff"/><circle cx="9.500" cy="10.500" r="1.700" fill="#2a1450"/><circle cx="14.500" cy="10.500" r="1.700" fill="#2a1450"/>'),
};
