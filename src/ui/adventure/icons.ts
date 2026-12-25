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
