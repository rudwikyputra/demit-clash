import type { SkillKind } from "../engine/types.ts";

const svg = (color: string, body: string): string =>
  `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="${color}" stroke="#190d2b" stroke-width="3"/>${body}</svg>`;

export const SKILL_ICONS: Record<SkillKind, string> = {
  beku: svg("#2a78ab", '<path d="M24 9v30M11 16.5l26 15M37 16.5l-26 15" stroke="#eafcff" stroke-width="3.5" stroke-linecap="round"/><circle cx="24" cy="24" r="4" fill="#eafcff"/>'),
  tameng: svg("#9a6f1e", '<path d="M24 9l13 5v9q-1 12-13 17-12-5-13-17v-9z" fill="#ffc93c" stroke="#190d2b" stroke-width="3" stroke-linejoin="round"/><path d="M24 17v15M17 24h14" stroke="#190d2b" stroke-width="3.5" stroke-linecap="round"/>'),
  meteor: svg("#a5344a", '<path d="M37 8L14 25M41 17L27 30M28 7L13 19" stroke="#ffb347" stroke-width="4" stroke-linecap="round"/><circle cx="19" cy="31" r="10" fill="#ff7b39" stroke="#190d2b" stroke-width="3"/><circle cx="17" cy="29" r="3.5" fill="#ffd166"/>'),
};

export const SOUND_ON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5q3 3.5 0 7M18.5 6q5 6 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
export const SOUND_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
