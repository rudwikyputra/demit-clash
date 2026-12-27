/**
 * Jurus bos. Tiap bos punya tiga babak: darah penuh, tinggal dua pertiga, dan tinggal sepertiga.
 * Ganti babak = jurusnya ganti atau berkembang.
 */
import type { UnitKind } from "../types.ts";

/** Siapa yang kena: depan bos di barisnya, tiga baris, seluruh lapangan, atau beberapa yang paling tebel. */
export type BossArea = "baris" | "tiga" | "semua" | "jagoan";

export interface BossHit {
  area: BossArea;
  /** dipake kalau `area` = "jagoan" */
  count?: number;
  /** pengali damage serangan biasa bosnya */
  damage: number;
  burn?: number;
  freeze?: number;
  stun?: number;
  /** ngedorong mundur satu petak kalau kosong */
  push?: boolean;
  /** bos sembuh segini dari damage yang masuk */
  drain?: number;
}

export interface BossPhase {
  name: string;
  /** muncul pas babaknya mulai */
  desc: string;
  /** detik antar jurus */
  every: number;
  hit?: BossHit;
  summon?: { kinds: readonly UnitKind[]; count: number };
  /** damage yang masuk dikali segini */
  armor?: number;
  speed?: number;
  /** sekali loncat ngelewatin barisan depan pas babaknya mulai */
  pounce?: boolean;
}

export interface BossInfo {
  phases: readonly [BossPhase, BossPhase, BossPhase];
}

/** darah tinggal segini = masuk babak 2 dan 3 */
export const PHASE_AT = [0.66, 0.33] as const;

export const BOSSES: Record<string, BossInfo> = {
  "gende+banas": {
    phases: [
      { name: "Lempar Bara", desc: "Buto Geni ngelempar bara ke barisnya.", every: 9, hit: { area: "baris", damage: 1.6, burn: 14 } },
      { name: "Hujan Bara", desc: "Baranya nyebar ke tiga baris!", every: 9, hit: { area: "tiga", damage: 1.5, burn: 16 }, armor: 0.85 },
      { name: "Geni Ngamuk", desc: "Badannya jadi api semua: satu lapangan kebakar!", every: 10, hit: { area: "semua", damage: 0.9, burn: 18 }, armor: 0.75, speed: 1.35 },
    ],
  },
  "oni+yuki": {
    phases: [
      { name: "Napas Beku", desc: "Oni Salju ngebekuin barisnya.", every: 10, hit: { area: "baris", damage: 1, freeze: 3 } },
      { name: "Gada Es", desc: "Gadanya ngebekuin tiga baris!", every: 10, hit: { area: "tiga", damage: 1.3, freeze: 3 }, armor: 0.8, summon: { kinds: ["kappa", "yuki"], count: 2 } },
      { name: "Zaman Es", desc: "Seluruh lapangan beku, badannya dilapis es!", every: 12, hit: { area: "semua", damage: 0.8, freeze: 3 }, armor: 0.6 },
    ],
  },
  "serigala+vampir": {
    phases: [
      { name: "Gigitan Malam", desc: "Raja Malam ngisep darah jagoan lu.", every: 8, hit: { area: "jagoan", count: 1, damage: 3, drain: 2 } },
      { name: "Lolongan", desc: "Dia manggil kawanannya!", every: 11, hit: { area: "jagoan", count: 2, damage: 2.5, drain: 1.5 }, summon: { kinds: ["serigala", "vampir"], count: 3 } },
      { name: "Kabut Darah", desc: "Jadi kabut, loncat ke belakang barisan, dan ngisep rame-rame!", every: 8, hit: { area: "tiga", damage: 1.6, drain: 1 }, armor: 0.75, speed: 1.3, pounce: true },
    ],
  },
  "emak+hansip": {
    phases: [
      { name: "Sabetan Sapu", desc: "Emak Ronda nyapu barisnya sampai mundur.", every: 9, hit: { area: "baris", damage: 1.6, push: true, stun: 1 } },
      { name: "Kentongan Warga", desc: "Kentongan dipukul, warga keluar semua!", every: 11, hit: { area: "tiga", damage: 1.1, stun: 1.5 }, summon: { kinds: ["silat", "bocah", "emak"], count: 3 } },
      { name: "Emak Murka", desc: "Sapunya muter: semua kena dorong!", every: 9, hit: { area: "semua", damage: 0.9, push: true, stun: 1.5 }, armor: 0.75, speed: 1.35 },
    ],
  },
  "samurai+ninja": {
    phases: [
      { name: "Tebasan Lurus", desc: "Shogun nebas satu baris.", every: 8, hit: { area: "baris", damage: 2.4 } },
      { name: "Bayangan Kembar", desc: "Bayangannya keluar jadi pasukan!", every: 11, hit: { area: "tiga", damage: 1.4 }, summon: { kinds: ["ninja", "samurai"], count: 3 }, armor: 0.8 },
      { name: "Seribu Tebasan", desc: "Nebas seluruh lapangan sambil loncat ke depan!", every: 9, hit: { area: "semua", damage: 1.1 }, armor: 0.7, speed: 1.25, pounce: true },
    ],
  },
  "ksatria+pemburu": {
    phases: [
      { name: "Panah Buruan", desc: "Panglima manah tiga jagoan lu.", every: 8, hit: { area: "jagoan", count: 3, damage: 2 } },
      { name: "Tameng Baja", desc: "Tamengnya diangkat dan pasukannya maju!", every: 10, hit: { area: "jagoan", count: 4, damage: 1.8, stun: 1.2 }, armor: 0.65, summon: { kinds: ["ksatria", "pemanah"], count: 2 } },
      { name: "Perburuan Besar", desc: "Panahnya turun kayak hujan!", every: 8, hit: { area: "semua", damage: 1.2, stun: 0.8 }, armor: 0.7, speed: 1.3 },
    ],
  },
};

export const bossInfo = (kind: UnitKind, mate: UnitKind | null): BossInfo | null => BOSSES[`${kind}+${mate}`] ?? null;
export const phaseFor = (share: number): 0 | 1 | 2 => (share > PHASE_AT[0] ? 0 : share > PHASE_AT[1] ? 1 : 2);
