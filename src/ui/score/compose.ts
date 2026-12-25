/**
 * Pengarang musik: bikin satu birama demi satu birama, ngikutin seberapa genting keadaannya.
 * Murni angka (nggak nyentuh WebAudio), jadi bisa dites. Nggak ada rekaman yang diputer ulang:
 * lagu temanya dibawain bergantian sama kalimat baru yang dikarang di tempat.
 */
import { makeRng, type Rng } from "../../engine/rng.ts";
import type { Origin } from "../../engine/types.ts";

/** 0 santai, 1 siaga, 2 gelombang biasa, 3 gelombang besar, 4 gelombang akhir atau bos. */
export type Energy = 0 | 1 | 2 | 3 | 4;

export type Voice =
  | "bilah" | "petik" | "lonceng" | "suling" | "senar" | "gesek" | "bas" | "terompet"
  | "gong" | "dung" | "tak" | "kecrek" | "bedug" | "hentak" | "simbal" | "gulung";

export interface Note {
  voice: Voice;
  /** ketukan ke berapa di birama ini, boleh pecahan */
  beat: number;
  /** anak tangga nada; +5 = naik seoktaf. Perkusi selalu 0. */
  step: number;
  /** panjang dalam ketukan */
  length: number;
  gain: number;
}

export interface Bar {
  bpm: number;
  notes: readonly Note[];
  /** nomor kalimat, buat ngecek nggak ada kalimat yang diulang mentah-mentah */
  phrase: number;
  energy: Energy;
}

export const BEATS = 4;
export const TEMPO: Record<Energy, number> = { 0: 86, 1: 98, 2: 114, 3: 128, 4: 144 };
export const isDrum = (voice: Voice): boolean => ["gong", "dung", "tak", "kecrek", "bedug", "hentak", "simbal", "gulung"].includes(voice);

/** Tangga nada tiap dunia (Hz mulai dari A3): slendro, pentatonik Jepang, minor. Dipake efek suara juga. */
export const SCALES: Record<Origin, readonly number[]> = {
  nusantara: [220, 251.6, 292, 335, 384.4],
  jepang: [220, 233.1, 293.7, 329.6, 349.2],
  eropa: [220, 261.6, 293.7, 329.6, 415.3],
};
export const pitch = (world: Origin, step: number): number => (SCALES[world][((step % 5) + 5) % 5] ?? 220) * 2 ** Math.floor(step / 5);

/** [ketukan, anak tangga, panjang] */
type Cell = readonly [number, number, number];
type Motif = readonly Cell[];

interface Flavor {
  lead: Voice;
  /** lagu tema: empat birama, balik lagi di tiap bagian ganjil */
  theme: readonly [Motif, Motif, Motif, Motif];
  /** jalannya nada dasar, delapan birama */
  roads: readonly (readonly number[])[];
  /** pola kendang: [ketukan, bunyi, keras] */
  drum: readonly (readonly [number, "dung" | "tak", number])[];
}

const FLAVOR: Record<Origin, Flavor> = {
  nusantara: {
    lead: "bilah",
    theme: [
      [[0, 5, 1], [1, 7, 0.5], [1.5, 8, 0.5], [2, 7, 1], [3, 5, 1]],
      [[0, 3, 1], [1, 5, 0.5], [1.5, 4, 0.5], [2, 3, 2]],
      [[0, 5, 0.5], [0.5, 7, 0.5], [1, 8, 1], [2, 10, 1], [3, 8, 0.5], [3.5, 7, 0.5]],
      [[0, 8, 0.5], [0.5, 7, 0.5], [1, 5, 1], [2, 3, 1], [3, 5, 1]],
    ],
    roads: [[0, 0, 3, 3, 2, 2, 3, 0], [0, 3, 0, 2, 0, 3, 4, 0]],
    drum: [[0, "dung", 1], [0.75, "tak", 0.5], [1, "tak", 0.8], [1.5, "dung", 0.6], [2, "dung", 0.9], [2.5, "tak", 0.6], [2.75, "tak", 0.45], [3, "tak", 0.9], [3.5, "dung", 0.7]],
  },
  jepang: {
    lead: "petik",
    theme: [
      [[0, 8, 1.5], [1.5, 7, 0.5], [2, 6, 1], [3, 5, 1]],
      [[0, 7, 1], [1, 8, 1], [2, 10, 2]],
      [[0, 9, 0.5], [0.5, 8, 0.5], [1, 7, 1], [2, 8, 0.5], [2.5, 7, 0.5], [3, 6, 1]],
      [[0, 7, 1], [1, 6, 0.5], [1.5, 5, 0.5], [2, 5, 2]],
    ],
    roads: [[0, 0, 2, 3, 0, 4, 3, 0], [0, 2, 0, 3, 4, 3, 2, 0]],
    drum: [[0, "dung", 1], [1, "tak", 0.6], [1.5, "tak", 0.5], [2, "dung", 0.9], [2.5, "dung", 0.6], [3, "tak", 0.9], [3.75, "tak", 0.4]],
  },
  eropa: {
    lead: "lonceng",
    theme: [
      [[0, 5, 0.5], [0.5, 6, 0.5], [1, 8, 1], [2, 7, 0.5], [2.5, 6, 0.5], [3, 8, 1]],
      [[0, 9, 1], [1, 10, 1], [2, 8, 2]],
      [[0, 7, 0.5], [0.5, 8, 0.5], [1, 7, 0.5], [1.5, 6, 0.5], [2, 5, 1], [3, 6, 1]],
      [[0, 4, 1], [1, 6, 1], [2, 5, 2]],
    ],
    roads: [[0, 0, 2, 2, 3, 3, 0, 4], [0, 1, 2, 3, 0, 2, 4, 0]],
    drum: [[0, "dung", 1], [0.5, "tak", 0.45], [1, "tak", 0.8], [2, "dung", 0.95], [2.25, "dung", 0.5], [2.5, "tak", 0.5], [3, "tak", 0.9], [3.5, "tak", 0.5]],
  },
};

/** pola irama kalimat baru, dari jarang sampai rapet */
const RHYTHMS: readonly (readonly (readonly [number, number])[])[] = [
  [[0, 2], [2, 1], [3, 1]], [[0, 1.5], [1.5, 0.5], [2, 2]], [[0, 1], [1, 1], [2, 2]],
  [[0, 1], [1, 0.5], [1.5, 0.5], [2, 1], [3, 1]], [[0, 0.5], [0.5, 1], [1.5, 0.5], [2, 1], [3, 0.5], [3.5, 0.5]], [[0, 0.75], [0.75, 0.75], [1.5, 0.5], [2, 1], [3, 1]],
  [[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 0.5], [2.5, 0.5], [3, 1]], [[0, 0.5], [0.5, 0.25], [0.75, 0.25], [1, 1], [2, 0.5], [2.5, 0.25], [2.75, 0.25], [3, 1]],
];

const SECTION = 8;

export class Composer {
  private rng: Rng;
  private flavor: Flavor;
  /** birama ke berapa dari awal */
  private bar = 0;
  private motifs: Motif[] = [];
  private road: readonly number[] = [];
  private phrases = 0;
  private last: Energy | null = null;
  private walk = 7;

  readonly world: Origin;

  constructor(world: Origin, seed: number) {
    this.world = world;
    this.rng = makeRng(seed);
    this.flavor = FLAVOR[world];
  }

  private pick<T>(list: readonly T[], fallback: T): T {
    return list[Math.floor(this.rng() * list.length)] ?? fallback;
  }

  /** Kalimat baru satu birama: jalan selangkah-selangkah, mendarat di nada dasar biramanya. */
  private invent(root: number, dense: boolean, ending: boolean): Motif {
    const from = dense ? 3 : 0;
    const rhythm = this.pick(RHYTHMS.slice(from, dense ? 8 : 5), [[0, 2], [2, 2]]);
    const cells = rhythm.map(([beat, length], i): Cell => {
      const strong = beat === 0 || beat === 2;
      const pull = this.walk > 10 ? -1 : this.walk < 4 ? 1 : this.rng() < 0.5 ? -1 : 1;
      this.walk += pull * (this.rng() < 0.24 ? 2 : 1);
      if (strong) {
        // cari nada paling deket yang masih satu keluarga sama nada dasarnya
        const family = [root, root + 3, root + 5, root + 8, root + 10];
        this.walk = family.reduce((a, b) => (Math.abs(b - this.walk) < Math.abs(a - this.walk) ? b : a), root + 5);
      }
      if (ending && i === rhythm.length - 1) this.walk = root + 5;
      return [beat, Math.max(2, Math.min(12, this.walk)), length];
    });
    return cells;
  }

  /** Tema digubah: digeser, dihias, atau dibalik ujungnya, jadi nggak pernah persis sama. */
  private vary(motif: Motif, root: number): Motif {
    const way = Math.floor(this.rng() * 4);
    if (way === 0) return motif.map(([b, s, l]): Cell => [b, s + (s > 8 ? -1 : 1) * (b === 0 ? 0 : 1), l]);
    if (way === 1) return motif.flatMap(([b, s, l]): Cell[] => (l >= 1 && b % 2 === 1 ? [[b, s, l / 2], [b + l / 2, s + 1, l / 2]] : [[b, s, l]]));
    if (way === 2) return motif.map(([b, s, l], i): Cell => [b, i === motif.length - 1 ? root + 5 : s, l]);
    return motif.map(([b, s, l]): Cell => [b, b >= 2 ? 15 - s : s, l]).map(([b, s, l]): Cell => [b, Math.max(2, Math.min(12, s)), l]);
  }

  /** Delapan birama baru: bagian ganjil bawa tema, bagian genap karangan baru. */
  private compose(energy: Energy): void {
    const section = Math.floor(this.bar / SECTION);
    this.road = this.pick(this.flavor.roads, [0, 0, 3, 0, 0, 2, 3, 0]);
    const themed = section % 2 === 0;
    const { theme } = this.flavor;
    const fresh = [0, 1, 2, 3].map((i) => this.invent(this.road[i] ?? 0, energy >= 2, i === 3));
    const base: readonly Motif[] = themed ? theme : fresh;
    this.motifs = Array.from({ length: SECTION }, (_, i): Motif => {
      const plain = base[i % 4] ?? [];
      const root = this.road[i] ?? 0;
      if (i < 4) return section === 0 || !themed ? plain : this.vary(plain, root);
      // paruh kedua: jawab kalimat pertama, bukan ngulang
      return i % 4 === 3 ? this.invent(root, energy >= 2, true) : this.vary(this.vary(plain, root), root);
    });
  }

  next(energy: Energy): Bar {
    const spot = this.bar % SECTION;
    if (spot === 0) this.compose(energy);
    const rise = this.last !== null && energy > this.last;
    this.last = energy;
    const root = this.road[spot] ?? 0;
    const motif = this.motifs[spot] ?? [];
    const notes: Note[] = [];
    const add = (voice: Voice, beat: number, step: number, length: number, gain: number): void => void notes.push({ voice, beat, step, length, gain });
    this.melody(add, motif, energy, spot);
    this.harmony(add, root, energy, spot);
    this.beat(add, energy, spot, rise);
    this.bar += 1;
    this.phrases += 1;
    return { bpm: TEMPO[energy], notes, phrase: this.phrases, energy };
  }

  private melody(add: Add, motif: Motif, energy: Energy, spot: number): void {
    const { lead } = this.flavor;
    // napas: pas santai, tiap empat birama melodinya diem dan suling yang jawab
    const rest = energy === 0 && spot % 4 === 3;
    const loud = [0.5, 0.5, 0.56, 0.6, 0.62][energy] ?? 0.5;
    if (!rest) for (const [beat, step, length] of motif) add(lead, beat, step, length, loud * (beat === 0 ? 1 : 0.82));
    if (energy === 0 && (rest || spot % 4 === 1)) for (const [beat, step, length] of motif.filter(([b]) => b % 1 === 0)) add("suling", beat, step + (rest ? 0 : -2), Math.max(1, length), 0.3);
    if (energy >= 3) for (const [beat, step, length] of motif) add(energy === 4 ? "terompet" : "suling", beat, step + (energy === 4 ? 0 : 5), length, energy === 4 ? 0.3 : 0.24);
    // hiasan cepet di sela-sela, kayak saron panerus
    if (energy >= 2) {
      for (let i = 0; i < 8; i++) {
        const near = [...motif].reverse().find(([b]) => b <= i / 2)?.[1] ?? 5;
        add(lead, i / 2 + (energy >= 3 ? 0.25 : 0), near + 5 + (i % 2 ? 1 : 0), 0.4, energy >= 3 ? 0.17 : 0.12);
      }
    }
  }

  private harmony(add: Add, root: number, energy: Energy, spot: number): void {
    if (energy <= 1) for (const s of [root - 5, root, root + 3]) add("senar", 0, s, 4, energy === 0 ? 0.17 : 0.14);
    else {
      // gesekan pendek yang ngejar: makin genting makin rapet
      const slots = energy === 2 ? 8 : 16;
      const shape = energy === 2 ? [0, 3, 5, 3] : [0, 3, 5, 3, 0, 5, 3, 8];
      for (let i = 0; i < slots; i++) {
        const accent = i % (slots / 4) === 0;
        add("gesek", (i * 4) / slots, root + (shape[i % shape.length] ?? 0) - 5, 4 / slots, (accent ? 0.3 : 0.18) * (energy === 4 ? 1.15 : 1));
      }
    }
    if (energy === 0) {
      if (spot % 2 === 0) add("bas", 0, root - 10, 3, 0.36);
      return;
    }
    const line: readonly (readonly [number, number])[] = energy === 1
      ? [[0, 0], [2, 3]]
      : energy === 2 ? [[0, 0], [1.5, 0], [2, 3], [3, 5]]
        : [[0, 0], [0.5, 0], [1, 0], [1.5, 3], [2, 0], [2.5, 0], [3, 5], [3.5, 3]];
    for (const [beat, up] of line) add("bas", beat, root - 10 + up, energy >= 3 ? 0.45 : 0.9, 0.5 + energy * 0.03);
    if (energy === 4) for (const beat of spot % 2 ? [0, 1.5, 3] : [0, 2.5]) add("terompet", beat, root - 5, 0.7, 0.34);
  }

  private beat(add: Add, energy: Energy, spot: number, rise: boolean): void {
    if (rise) add("simbal", 0, 0, 4, 0.5);
    if (spot % (energy === 0 ? 4 : 8) === 0) add("gong", 0, 0, 4, energy === 0 ? 0.42 : 0.6);
    if (energy === 0) {
      if (spot % 2 === 1) add("tak", 3, 0, 0.5, 0.12);
      return;
    }
    for (const [beat, voice, hard] of this.flavor.drum) {
      if (energy === 1 && beat % 1 !== 0) continue;
      add(voice, beat, 0, 0.5, hard * (energy === 1 ? 0.3 : 0.44) * (0.9 + this.rng() * 0.2));
    }
    // pecutan kecil di akhir kalimat, beda-beda
    if (spot % 4 === 3 && energy >= 1) for (let i = 0; i < 2 + Math.floor(this.rng() * 3); i++) add(this.rng() < 0.5 ? "tak" : "dung", 3 + i * 0.25, 0, 0.25, 0.26 + i * 0.05);
    const shakes = energy === 1 ? 4 : energy === 4 ? 16 : 8;
    for (let i = 0; i < shakes; i++) add("kecrek", (i * 4) / shakes, 0, 0.25, (i % (shakes / 4) === 0 ? 0.07 : 0.13) * (energy === 1 ? 0.6 : 1));
    if (energy >= 3) for (const beat of energy === 4 ? [0, 0.75, 1.5, 2, 2.75, 3.5] : [0, 1.5, 2, 3.5]) add("bedug", beat, 0, 1, beat === 0 ? 0.62 : 0.42);
    if (energy === 4) {
      for (let i = 0; i < 4; i++) add("hentak", i, 0, 0.5, 0.6);
      if (spot % 4 === 0) add("simbal", 0, 0, 4, 0.34);
    }
  }

  /** Pengantar naik: sisa birama diganti gulungan drum, abis itu masuk ke suasana baru. */
  fill(from: number, energy: Energy): readonly Note[] {
    const notes: Note[] = [];
    const span = BEATS - from;
    if (span <= 0) return notes;
    notes.push({ voice: "gulung", beat: from, step: 0, length: span, gain: 0.3 + energy * 0.06 });
    const hits = Math.round(span * 4);
    for (let i = 0; i < hits; i++) {
      const k = i / hits;
      notes.push({ voice: i % 3 === 2 ? "tak" : energy >= 3 ? "bedug" : "dung", beat: from + i / 4, step: 0, length: 0.25, gain: 0.2 + k * 0.36 });
    }
    return notes;
  }
}

type Add = (voice: Voice, beat: number, step: number, length: number, gain: number) => void;
