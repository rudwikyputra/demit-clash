// Barang khas tiap karakter nempel di mana. dx/dy dan w dalam satuan lebar kepala badan yang dipasangi
// (dx positif = ke depan, dy positif = ke atas).

export interface Slot {
  at: "head" | "chest" | "waist";
  dx: number;
  dy: number;
  w: number;
  /** digambar di belakang badan */
  behind?: boolean;
}

export const GEAR: Partial<Record<string, Slot>> = {
  // level 1
  hansip: { at: "head", dx: 0.05, dy: 0.42, w: 1.15 },
  emak: { at: "head", dx: -0.05, dy: 0.3, w: 1.15 },
  pakrt: { at: "waist", dx: -0.45, dy: 0, w: 1 },
  ustaz: { at: "head", dx: 0, dy: 0.45, w: 0.95 },
  jamu: { at: "chest", dx: -0.9, dy: -0.35, w: 1.35, behind: true },
  bocah: { at: "waist", dx: -0.35, dy: 0.1, w: 0.6 },
  bakso: { at: "chest", dx: 0, dy: 0.15, w: 1.05 },
  silat: { at: "head", dx: -0.18, dy: 0.22, w: 1.35 },
  kunti: { at: "head", dx: -0.55, dy: -0.3, w: 1.1, behind: true },
  pocong: { at: "head", dx: 0, dy: 0.65, w: 0.8 },
  // Nusantara
  tuyul: { at: "waist", dx: -0.3, dy: -0.1, w: 0.6 },
  gende: { at: "chest", dx: -0.8, dy: 0.1, w: 1.5, behind: true },
  banas: { at: "head", dx: 0, dy: 0.65, w: 1.2 },
  sundel: { at: "head", dx: -0.35, dy: 0.3, w: 0.55 },
  sate: { at: "waist", dx: -0.4, dy: 0.15, w: 0.85 },
  wewe: { at: "chest", dx: 0, dy: -0.2, w: 1.2 },
  babi: { at: "chest", dx: 0.05, dy: 0, w: 0.9 },
  // Jepang
  samurai: { at: "head", dx: -0.05, dy: 0.62, w: 1.3 },
  ninja: { at: "chest", dx: -0.2, dy: 0.2, w: 1.2 },
  miko: { at: "head", dx: -0.45, dy: 0.35, w: 0.8 },
  sumo: { at: "waist", dx: 0, dy: 0, w: 1.45 },
  oni: { at: "head", dx: 0, dy: 0.55, w: 1.2 },
  kitsune: { at: "waist", dx: -1, dy: 0.2, w: 1.6, behind: true },
  yuki: { at: "chest", dx: -0.8, dy: 0.3, w: 1.3, behind: true },
  kappa: { at: "chest", dx: -0.7, dy: -0.2, w: 1.3, behind: true },
  // Eropa
  ksatria: { at: "chest", dx: -1, dy: -0.3, w: 1.2, behind: true },
  pemanah: { at: "head", dx: -0.3, dy: -0.1, w: 1.5, behind: true },
  alkemis: { at: "head", dx: 0.2, dy: 0.2, w: 0.95 },
  pemburu: { at: "head", dx: 0, dy: 0.45, w: 1.5 },
  vampir: { at: "chest", dx: -0.45, dy: -0.55, w: 1.7, behind: true },
  serigala: { at: "head", dx: -0.1, dy: 0.2, w: 1.35 },
  penyihir: { at: "head", dx: -0.05, dy: 0.75, w: 1.4 },
  tengkorak: { at: "waist", dx: -0.45, dy: 0.15, w: 0.85 },
  // bawaan hasil fusion sama jebakan
  pisang: { at: "waist", dx: -0.4, dy: 0.15, w: 0.8 },
  mercon: { at: "chest", dx: -0.75, dy: 0.1, w: 0.95, behind: true },
  jaring: { at: "waist", dx: -0.45, dy: 0.2, w: 0.8 },
  tawon: { at: "chest", dx: -0.8, dy: 0.4, w: 0.85, behind: true },
  akar: { at: "waist", dx: -0.45, dy: 0.15, w: 0.85 },
  kubur: { at: "chest", dx: -0.75, dy: 0, w: 1, behind: true },
  sumur: { at: "waist", dx: -0.45, dy: 0.05, w: 0.65 },
  paku: { at: "waist", dx: 0, dy: 0, w: 1.15 },
};

/** satu lapisan aja per tingkat fusion (Jagoan, Sakti, Legenda), dipake semua karakter */
export const TIER_GEAR: readonly (readonly [string, Slot] | undefined)[] = [
  undefined,
  ["bahu", { at: "chest", dx: -0.4, dy: 0.2, w: 1 }],
  ["zirah", { at: "chest", dx: 0.08, dy: -0.25, w: 1.1 }],
  ["sayap", { at: "chest", dx: -1.5, dy: 0.45, w: 3, behind: true }],
];
