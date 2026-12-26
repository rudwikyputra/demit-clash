/** Daftar level mode adventure: 3 dunia, 10 level tiap dunia, buat dua kubu. */
import type { Origin, Side, UnitKind } from "../types.ts";
import { other } from "../types.ts";
import { specOf } from "../units.ts";
import { MAX_FUSION } from "./guards.ts";
import type { WorldRule } from "./rules.ts";

export const LEVELS_PER_LAND = 10;
export const LANDS: readonly [Origin, Origin, Origin] = ["nusantara", "jepang", "eropa"];
export const LEVEL_COUNT = LEVELS_PER_LAND * LANDS.length;

/** Markas yang dijaga, beda bangunan tiap dunia dan kubu. */
export type Base = "kampung" | "candi" | "kuburan" | "beringin" | "kuil" | "gerbang-yokai" | "kastil" | "kastil-gelap";

interface Land {
  name: string;
  /** penyerang, urut dari yang keluar duluan */
  raiders: readonly UnitKind[];
  boss: readonly [UnitKind, UnitKind];
  bases: readonly [Base, Base];
  titles: readonly string[];
}

/** Kuncinya kubu yang dijaga pemain; penyerangnya kubu sebelah. */
const LAND: Record<Side, Record<Origin, Land>> = {
  penjaga: {
    nusantara: {
      name: "Kampung Nusantara", bases: ["kampung", "candi"], boss: ["gende", "banas"],
      raiders: ["pocong", "tuyul", "babi", "gende", "kunti", "banas", "sundel", "wewe"],
      titles: ["Loncatan pertama", "Dompet hilang", "Serudukan malam", "Langkah berat", "Ketawa di atap", "Halaman candi", "Bola api", "Punggung bolong", "Malam satu Suro", "Buto Geni"],
    },
    jepang: {
      name: "Negeri Yokai", bases: ["kuil", "kuil"], boss: ["oni", "yuki"],
      raiders: ["kappa", "kitsune", "oni", "yuki"],
      titles: ["Tamu dari sungai", "Ekor api", "Hujan sakura", "Gada besi", "Lentera padam", "Napas salju", "Festival topeng", "Jembatan kabut", "Malam seratus yokai", "Oni Salju"],
    },
    eropa: {
      name: "Kastil Eropa", bases: ["kastil", "kastil"], boss: ["serigala", "vampir"],
      raiders: ["tengkorak", "serigala", "penyihir", "vampir"],
      titles: ["Tulang berjalan", "Lolongan", "Sapu terbang", "Bulan merah", "Kuali mendidih", "Ruang bawah tanah", "Pesta topeng", "Menara roboh", "Tengah malam", "Raja Malam"],
    },
  },
  hantu: {
    nusantara: {
      name: "Kuburan Kampung", bases: ["kuburan", "beringin"], boss: ["emak", "hansip"],
      raiders: ["silat", "bocah", "emak", "hansip", "bakso", "ustaz", "sate", "pakrt"],
      titles: ["Warga penasaran", "Batu nyasar", "Sapu melayang", "Ronda malam", "Kuah panas", "Pohon beringin", "Bacaan doa", "Asap sate", "Kerja bakti", "Emak Ronda"],
    },
    jepang: {
      name: "Gerbang Yokai", bases: ["gerbang-yokai", "gerbang-yokai"], boss: ["samurai", "ninja"],
      raiders: ["ninja", "samurai", "miko", "sumo"],
      titles: ["Bayangan hitam", "Pedang terhunus", "Panah suci", "Tanah bergetar", "Kuil sepi", "Jimat kertas", "Dohyo malam", "Seribu lonceng", "Barisan bushi", "Shogun"],
    },
    eropa: {
      name: "Kastil Gelap", bases: ["kastil-gelap", "kastil-gelap"], boss: ["ksatria", "pemburu"],
      raiders: ["pemanah", "ksatria", "pemburu", "alkemis"],
      titles: ["Hujan panah", "Zirah baja", "Cambuk perak", "Botol meledak", "Obor warga", "Gerbang besi", "Perburuan", "Lab rahasia", "Pengepungan", "Panglima Pemburu"],
    },
  },
};

/** nama bos yang nggak punya nama fusion khusus */
const BOSS_NAME: Partial<Record<string, string>> = { "oni+yuki": "Oni Salju", "ksatria+pemburu": "Panglima Pemburu" };

export interface Level {
  /** 0..29, dihitung nyambung antar dunia */
  index: number;
  /** nomor di dunianya, 1..10 */
  number: number;
  side: Side;
  land: Origin;
  landName: string;
  title: string;
  base: Base;
  /** penyerang yang bisa muncul, yang terakhir baru kenalan di level ini kalau `fresh` */
  raiders: readonly UnitKind[];
  fresh: UnitKind | null;
  boss: { kind: UnitKind; mate: UnitKind; name: string } | null;
  /** jumlah gelombang; yang terakhir (dan yang tengah di level tinggi) gelombang besar */
  waves: number;
  big: readonly number[];
  /** jatah berat penyerang per gelombang */
  budget: (wave: number) => number;
  /** pengali darah dan damage penyerang */
  might: number;
  /** power di awal */
  power: number;
  /** kartu karakter yang boleh dibawa, di luar penghasil power */
  deck: number;
  /** paling banyak fusion di satu badan di level ini */
  fusionCap: number;
  /** berapa karakter yang bisa nyatu ke satu musuh; 0 = musuh belum bisa fusion */
  foeFusions: number;
  /** detik antar musuh nyoba gabung */
  foeEvery: number;
  /** aturan khusus dunianya; null = level belajar */
  rule: WorldRule | null;
}

export function landName(side: Side, land: Origin): string {
  return LAND[side][land].name;
}

export function bossName(side: Side, land: Origin): string {
  const { boss: [a, b] } = LAND[side][land];
  return BOSS_NAME[`${a}+${b}`] ?? specOf(a, b).name;
}

/** kesulitan dasar tiap dunia */
const LAND_MIGHT = [0.85, 1.12, 1.4] as const;
const LAND_STEP = [0.03, 0.032, 0.035] as const;
/** pengali jumlah penyerang, disetel biar dua kubu sama susahnya */
const CROWD: Record<Side, readonly [number, number, number]> = { penjaga: [1.08, 1, 0.86], hantu: [1.04, 0.74, 0.68] };
/** makin ke belakang makin dikurangin segini per level */
const EASE: Record<Side, readonly [number, number, number]> = { penjaga: [0, 0.008, 0.016], hantu: [0.012, 0.026, 0.036] };

/**
 * Pengali kerumunan tiap level, hasil `npm run tune:adventure`: strategi yang bener menang,
 * naruh asal kalah, dan makin ke belakang makin mepet. Level 1 dan 2 sengaja dilonggarin buat belajar.
 * Dunia 2 dan 3 diambil di tengah antara penghasil power yang di-upgrade dan yang nggak, biar upgrade itu untung tapi nggak wajib.
 */
const TUNED: Record<Side, readonly number[]> = {
  penjaga: [1.83, 1.64, 1.85, 1.57, 1.12, 0.77, 0.71, 0.59, 0.62, 0.52, 3.93, 2.23, 1.82, 1.54, 1.48, 1.16, 1.18, 0.94, 0.77, 0.69, 1.5, 1.2, 1.22, 0.92, 0.86, 0.94, 0.77, 0.64, 0.48, 0.37],
  hantu: [1.47, 1.25, 1.89, 1.68, 1.45, 1.47, 0.48, 0.39, 0.39, 0.36, 2.1, 2.17, 0.97, 1.02, 1.27, 1.12, 0.99, 0.82, 0.87, 0.37, 4.16, 3.62, 3.28, 2.39, 2.73, 2.25, 2.04, 1.99, 1.97, 1.48],
};

export const tunedAt = (side: Side, index: number): number => TUNED[side][index] ?? 1;

/** batas fusion naik pelan-pelan: 2 di level 1, 5 di level 10, 8 di level 20, 12 di level 30 */
export const fusionCap = (index: number): number => 2 + Math.floor((index * (MAX_FUSION - 2)) / (LEVEL_COUNT - 1));
/** musuh mulai bisa gabung dari level ini (0 = level 1) */
const FOE_FROM = 3;
/** aturan dunia mulai dari level 7, abis lampu pertama (Obor Bambu) kebuka */
const RULE_FROM = 6;
const FOE_EVERY = [12, 9, 7] as const;
/** tambahan kuatnya musuh di level terakhir */
const LATE_MIGHT = 0.15;

const RULE_OF: Record<Origin, WorldRule> = { nusantara: "gelap", jepang: "salju", eropa: "purnama" };

export function levelAt(side: Side, index: number, tuned?: number): Level {
  const at = Math.max(0, Math.min(LEVEL_COUNT - 1, Math.floor(index)));
  const world = Math.floor(at / LEVELS_PER_LAND);
  const number = (at % LEVELS_PER_LAND) + 1;
  const land = LANDS[world] ?? "nusantara";
  const info = LAND[side][land];
  // satu jenis baru tiap level (dunia pertama) atau tiap dua level
  const pace = info.raiders.length > 4 ? number : Math.min(info.raiders.length, 1 + Math.ceil(number / 2));
  const known = Math.min(info.raiders.length, pace);
  const before = number === 1 ? 0 : Math.min(info.raiders.length, info.raiders.length > 4 ? number - 1 : 1 + Math.ceil((number - 1) / 2));
  const boss = number === LEVELS_PER_LAND ? { kind: info.boss[0], mate: info.boss[1], name: bossName(side, land) } : null;
  // level bos: kerumunannya kayak level 7, sisanya urusan bosnya
  const heat = boss ? 7 : number;
  const crowd = (CROWD[side][world] ?? 1) * (1 - (EASE[side][world] ?? 0) * (heat - 1));
  const scale = tuned ?? tunedAt(side, at);
  const waves = boss ? 6 : 4 + Math.floor(number / 2);
  return {
    index: at, number, side, land,
    landName: info.name,
    title: info.titles[number - 1] ?? `Level ${number}`,
    base: info.bases[number > 5 ? 1 : 0],
    raiders: info.raiders.slice(0, known),
    fresh: known > before ? (info.raiders[known - 1] ?? null) : null,
    boss,
    waves,
    big: waves >= 7 ? [Math.floor(waves / 2), waves - 1] : [waves - 1],
    budget: (wave) => scale * crowd * (0.8 + world * 0.9 + heat * 0.16) * (1 + wave * (0.3 + heat * 0.016)),
    // dari level 7 musuhnya makin tebel dan sakit, ngimbangin pasukan yang udah berkali-kali fusion
    might: ((LAND_MIGHT[world] ?? 1) + (LAND_STEP[world] ?? 0.03) * (heat - 1)) * (1 + LATE_MIGHT * Math.max(0, (at - 5) / (LEVEL_COUNT - 6))),
    power: 150 + world * 25,
    deck: Math.min(7, world > 0 ? 7 : 2 + number),
    fusionCap: fusionCap(at),
    foeFusions: at < FOE_FROM ? 0 : 1 + world,
    foeEvery: FOE_EVERY[world] ?? 10,
    rule: at < RULE_FROM ? null : RULE_OF[land],
  };
}

export const raiderSide = (side: Side): Side => other(side);
