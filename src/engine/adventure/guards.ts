/** Angka karakter di mode adventure: sebagai penjaga markas (`GuardSpec`) dan sebagai penyerang (`RaiderSpec`). */
import { RANK_STATS } from "../battle.ts";
import type { Side, UnitKind } from "../types.ts";
import { type Gift, type Mix, mixOf, type Pick } from "./recipes.ts";
import { type Ability, type AttackStyle, isUnitKind, specOf, UNITS } from "../units.ts";

/** Penghasil power tiap kubu: nggak nyerang, cuma ngasilin power. */
export type ProducerKind = "jamu" | "jenglot";
/** Penusuk: jangkauannya dua petak dan nembus temen di depannya. */
export type ReachKind = "tombak" | "leak" | "bedug" | "suster";
/** Jebakan: nggak ngalangin jalan dan nggak bisa diserang, kerjanya pas keinjek. */
export type TrapKind = "pisang" | "mercon" | "akar" | "kubur" | "jaring" | "tawon" | "sumur" | "paku";
/** Tunggangan: bisa berdiri sendiri, atau dinaikin karakter lain. */
export type MountKind = "maung" | "naga" | "buaya" | "siluman" | "kebo" | "garuda" | "celeng" | "gagak";
/** Penembak jarak jauh khusus petualangan. */
export type ShooterKind = "sumpit" | "dalang" | "dawet" | "jerangkong" | "kuyang" | "halimun" | "layangan" | "gayung";
/** Penguat: nggak nyerang, tapi peluru yang lewat di atasnya jadi lebih jahat. */
export type BoostKind = "obor" | "gong" | "menyan" | "cermin";
export type ExtraKind = ShooterKind | BoostKind | ReachKind | TrapKind | MountKind;
/** yang bisa dilebur jadi satu badan */
export type MeldKind = UnitKind | ReachKind | ShooterKind;
/** yang bisa di-upgrade dari toko */
export type ShopKind = UnitKind | ProducerKind;
/** level upgrade tiap karakter; yang nggak ada = level 1 */
export type Ranks = Partial<Record<ShopKind, number>>;
export type GuardKind = UnitKind | ProducerKind | ExtraKind;

export interface ProducerInfo {
  name: string;
  short: string;
  side: Side;
  desc: string;
}

export const PRODUCERS: Record<ProducerKind, ProducerInfo> = {
  jamu: { name: "Mbok Jamu", short: "Mbok Jamu", side: "penjaga", desc: "Racikannya ngasilin power terus-terusan. Bisa fusion sama siapa aja: powernya tetep keluar." },
  jenglot: { name: "Jenglot", short: "Jenglot", side: "hantu", desc: "Kecil, tapi ngumpulin power terus-terusan. Bisa fusion sama siapa aja: powernya tetep keluar." },
};

interface ExtraInfo extends ProducerInfo {
  role: "penembak" | "penguat" | "penusuk" | "jebakan" | "tunggangan";
  cost: number;
  recharge: number;
  /** kebuka setelah level ini (0..29) menang di kubunya */
  after: number;
}

export const EXTRAS: Record<ExtraKind, ExtraInfo> = {
  pisang: { name: "Kulit Pisang", short: "Pisang", side: "penjaga", role: "jebakan", cost: 50, recharge: 14, after: 1, desc: "Jebakan. Yang nginjek kepleset mundur jauh. Bisa dipake 3 kali." },
  tombak: { name: "Prajurit Tombak", short: "Tombak", side: "penjaga", role: "penusuk", cost: 100, recharge: 7, after: 2, desc: "Tombaknya nyampe 2 petak ke depan, walau ada temen di depannya." },
  mercon: { name: "Mercon Bumbung", short: "Mercon", side: "penjaga", role: "jebakan", cost: 100, recharge: 20, after: 4, desc: "Jebakan. Sumbunya nyala dulu, abis itu meledak kena tiga baris. Sekali pake." },
  maung: { name: "Maung", short: "Maung", side: "penjaga", role: "tunggangan", cost: 150, recharge: 16, after: 6, desc: "Harimau penjaga hutan. Nerkam cepet, dan yang nunggangin ikut ngebut." },
  naga: { name: "Naga Jawa", short: "Naga", side: "penjaga", role: "tunggangan", cost: 250, recharge: 28, after: 12, desc: "Nyembur api ke semua musuh sampai 4 petak. Bisa ditunggangin." },
  sumpit: { name: "Kang Sumpit", short: "Sumpit", side: "penjaga", role: "penembak", cost: 100, recharge: 7, after: 3, desc: "Nembak satu baris penuh, cepet banget. Damage-nya kecil, jadi cocok ditaruh di belakang penguat." },
  obor: { name: "Obor Bambu", short: "Obor", side: "penjaga", role: "penguat", cost: 125, recharge: 12, after: 5, desc: "Penguat. Peluru temen yang lewat ikut kebakar: lebih sakit, dan musuhnya kebakar." },
  dawet: { name: "Kang Es Dawet", short: "Es Dawet", side: "penjaga", role: "penembak", cost: 150, recharge: 8, after: 7, desc: "Ngelempar es batu satu baris penuh. Yang kena jadi lambat, kadang beku." },
  gong: { name: "Gong Kembar", short: "Gong", side: "penjaga", role: "penguat", cost: 175, recharge: 16, after: 8, desc: "Penguat. Peluru temen yang lewat bergema jadi dua." },
  dalang: { name: "Ki Dalang", short: "Dalang", side: "penjaga", role: "penembak", cost: 200, recharge: 10, after: 10, desc: "Wayangnya terbang ke tiga baris sekaligus." },
  jerangkong: { name: "Jerangkong", short: "Jerangkong", side: "hantu", role: "penembak", cost: 100, recharge: 7, after: 3, desc: "Ngelempar tulang satu baris penuh, cepet banget. Damage-nya kecil, jadi cocok ditaruh di belakang penguat." },
  menyan: { name: "Kemenyan", short: "Kemenyan", side: "hantu", role: "penguat", cost: 125, recharge: 12, after: 5, desc: "Penguat. Serangan temen yang lewat asepnya kena kutukan: lebih sakit, dan musuhnya jadi rapuh." },
  halimun: { name: "Hantu Halimun", short: "Halimun", side: "hantu", role: "penembak", cost: 150, recharge: 8, after: 7, desc: "Kabut dinginnya nyampe ujung baris. Yang kena jadi lambat, kadang beku." },
  cermin: { name: "Cermin Retak", short: "Cermin", side: "hantu", role: "penguat", cost: 175, recharge: 16, after: 8, desc: "Penguat. Serangan temen yang lewat mantul juga ke dua baris sebelahnya." },
  kuyang: { name: "Kuyang", short: "Kuyang", side: "hantu", role: "penembak", cost: 200, recharge: 10, after: 10, desc: "Kepala terbang. Nyerang tiga baris sekaligus sambil ngisep darah." },
  jaring: { name: "Jaring Ikan", short: "Jaring", side: "penjaga", role: "jebakan", cost: 100, recharge: 18, after: 11, desc: "Jebakan. Ngejaring semua musuh di sekitarnya sampai nggak bisa gerak. Bisa dipake 2 kali." },
  tawon: { name: "Sarang Tawon", short: "Tawon", side: "penjaga", role: "jebakan", cost: 125, recharge: 20, after: 16, desc: "Jebakan. Tawonnya nyengat segerombolan, yang kesengat jadi rapuh. Bisa dipake 2 kali." },
  layangan: { name: "Mang Layangan", short: "Layangan", side: "penjaga", role: "penembak", cost: 175, recharge: 9, after: 9, desc: "Layangannya ngincer musuh yang lagi atau udah gabung, di baris mana pun yang deket, dan sakitnya 60% lebih ke mereka." },
  kebo: { name: "Kebo Bule", short: "Kebo", side: "penjaga", role: "tunggangan", cost: 200, recharge: 22, after: 13, desc: "Kerbau keramat, badannya paling tebel. Serudukannya ngedorong. Yang nunggangin ikut kelindung." },
  bedug: { name: "Kang Bedug", short: "Bedug", side: "penjaga", role: "penusuk", cost: 150, recharge: 10, after: 14, desc: "Bedugnya bikin sekitar kaget, pukulannya nyampe 2 petak dan ngedorong." },
  garuda: { name: "Garuda", short: "Garuda", side: "penjaga", role: "tunggangan", cost: 300, recharge: 30, after: 18, desc: "Kibasan sayapnya nyampe tiga baris. Bisa ditunggangin." },
  paku: { name: "Paku Santet", short: "Santet", side: "hantu", role: "jebakan", cost: 75, recharge: 16, after: 11, desc: "Jebakan. Yang nginjek ngutuk sebarisnya jadi rapuh. Bisa dipake 3 kali." },
  sumur: { name: "Sumur Tua", short: "Sumur", side: "hantu", role: "jebakan", cost: 125, recharge: 24, after: 16, desc: "Jebakan. Yang nyemplung nongol lagi jauh di ujung sana. Bos cuma luka." },
  gayung: { name: "Nenek Gayung", short: "Gayung", side: "hantu", role: "penembak", cost: 175, recharge: 9, after: 9, desc: "Siramannya ngincer musuh yang lagi atau udah gabung, di baris mana pun yang deket, dan sakitnya 60% lebih ke mereka." },
  celeng: { name: "Celeng Item", short: "Celeng", side: "hantu", role: "tunggangan", cost: 200, recharge: 20, after: 13, desc: "Babi hutan yang nyeruduk terus, makin luka makin ngamuk. Yang nunggangin ikut ngebut." },
  suster: { name: "Suster Ngesot", short: "Suster", side: "hantu", role: "penusuk", cost: 150, recharge: 10, after: 14, desc: "Tangannya nyampe 2 petak, dingin banget, dan tiap kena darahnya balik." },
  gagak: { name: "Gagak Raksasa", short: "Gagak", side: "hantu", role: "tunggangan", cost: 300, recharge: 30, after: 18, desc: "Bulunya nyebar ke tiga baris sambil ngisep darah. Bisa ditunggangin." },
  akar: { name: "Akar Beringin", short: "Akar", side: "hantu", role: "jebakan", cost: 50, recharge: 14, after: 1, desc: "Jebakan. Akarnya ngelilit yang lewat sampai nggak bisa gerak. Bisa dipake 3 kali." },
  leak: { name: "Leak", short: "Leak", side: "hantu", role: "penusuk", cost: 100, recharge: 7, after: 2, desc: "Lidahnya nyampe 2 petak ke depan, walau ada temen di depannya." },
  kubur: { name: "Lubang Kubur", short: "Kubur", side: "hantu", role: "jebakan", cost: 125, recharge: 22, after: 4, desc: "Jebakan. Satu musuh ditelen bulat-bulat, terus lubangnya nutup. Bos cuma luka." },
  buaya: { name: "Buaya Putih", short: "Buaya", side: "hantu", role: "tunggangan", cost: 150, recharge: 16, after: 6, desc: "Kulitnya tebel, gigitan ke-4 dobel. Yang nunggangin ikut kelindung." },
  siluman: { name: "Naga Siluman", short: "Naga", side: "hantu", role: "tunggangan", cost: 250, recharge: 28, after: 12, desc: "Napas birunya kena semua musuh sampai 4 petak dan bikin lambat. Bisa ditunggangin." },
};

export const PRODUCER_OF: Record<Side, ProducerKind> = { penjaga: "jamu", hantu: "jenglot" };
export const isProducer = (kind: GuardKind): kind is ProducerKind => kind === "jamu" || kind === "jenglot";
export const isShopKind = (value: unknown): value is ShopKind => isUnitKind(value) || value === "jamu" || value === "jenglot";
export const isExtra = (kind: GuardKind): kind is ExtraKind => Object.hasOwn(EXTRAS, kind);
export const isTrap = (kind: GuardKind): kind is TrapKind => isExtra(kind) && EXTRAS[kind].role === "jebakan";
export const isMount = (kind: GuardKind): kind is MountKind => isExtra(kind) && EXTRAS[kind].role === "tunggangan";
/** Berapa penghasil power yang ada di badan ini; tiap satu ngeluarin satu jatah power. */
export const makersIn = (kind: GuardKind, recipe: readonly GuardKind[]): number => [kind, ...recipe].filter(isProducer).length;
/** Ada yang bisa berantem di badan ini. Penghasil power polos cuma ngasilin power. */
export const canFight = (kind: GuardKind, recipe: readonly GuardKind[] = []): boolean => [kind, ...recipe].some((k) => isMeld(k) || isMount(k));
export const isBoost = (kind: GuardKind): kind is BoostKind => isExtra(kind) && EXTRAS[kind].role === "penguat";
export const isMeld = (kind: GuardKind): kind is MeldKind => !isProducer(kind) && !isTrap(kind) && !isMount(kind) && !isBoost(kind);
const isExtraKey = (key: string): key is ExtraKind => Object.hasOwn(EXTRAS, key);
export const EXTRA_KINDS: readonly ExtraKind[] = Object.keys(EXTRAS).filter(isExtraKey);

export const nameOf = (kind: GuardKind): string => (isProducer(kind) ? PRODUCERS[kind] : isExtra(kind) ? EXTRAS[kind] : UNITS[kind]).name;
export const shortOf = (kind: GuardKind): string => (isProducer(kind) ? PRODUCERS[kind] : isExtra(kind) ? EXTRAS[kind] : UNITS[kind]).short;
export const sideOf = (kind: GuardKind): Side => (isProducer(kind) ? PRODUCERS[kind] : isExtra(kind) ? EXTRAS[kind] : UNITS[kind]).side;

/** paling banyak segini fusion di satu badan, di level terakhir; level sebelumnya dibatasin `Level.fusionCap` */
export const MAX_FUSION = 12;
/** Tingkat evolusi: 0 biasa, 1 Jagoan, 2 Sakti, 3 Legenda. */
export type Tier = 0 | 1 | 2 | 3;
export const TIER_AT = [0, 2, 4, 6] as const;
export const TIER_NAME = ["", "Jagoan", "Sakti", "Legenda"] as const;
export const tierOf = (fusions: number): Tier => (fusions >= TIER_AT[3] ? 3 : fusions >= TIER_AT[2] ? 2 : fusions >= TIER_AT[1] ? 1 : 0);

export interface GuardSpec {
  kind: GuardKind;
  /** semua yang dilebur ke badan ini, urut */
  recipe: readonly GuardKind[];
  tier: Tier;
  name: string;
  side: Side;
  cost: number;
  /** detik sampai kartunya bisa dipake lagi */
  recharge: number;
  hp: number;
  dmg: number;
  cooldown: number;
  /** jangkauan ke depan, dalam petak */
  reach: number;
  style: AttackStyle;
  abilities: readonly Ability[];
  /** kemampuan yang sama numpuk = makin kuat; 1 = biasa */
  boost: Partial<Record<Ability, number>>;
  /** skill gabungan dan resep rahasia yang lagi nyala di badan ini */
  mix: Mix;
  /** nyerang tiga baris dari sananya */
  triple: boolean;
  /** ngincer musuh yang lagi atau udah gabung */
  hunter: boolean;
  gifts: readonly Gift[];
}

/** jangkauan penjaga markas dari jarak serang di mode battle (1..4) */
const REACH = [1.25, 2.3, 5.5, 9] as const;
/** yang deket mukulnya lebih sakit, soalnya harus berdiri di depan */
const PUNCH = [1.75, 1.35, 1.12, 1] as const;

const step = (range: number): 0 | 1 | 2 | 3 => (range <= 1 ? 0 : range === 2 ? 1 : range === 3 ? 2 : 3);
const isWall = (kind: UnitKind): boolean => UNITS[kind].role === "Penahan";

/** Harga power tiap karakter; disetel bareng `npm run balance:adventure`. */
const COST: Record<UnitKind, number> = {
  hansip: 75, bocah: 100, emak: 100, ustaz: 125, bakso: 150, silat: 75,
  pocong: 75, tuyul: 125, kunti: 100, gende: 100, banas: 125, sundel: 75,
  pakrt: 150, sate: 150, wewe: 125, babi: 75,
  samurai: 125, ninja: 100, miko: 150, sumo: 125, oni: 125, kitsune: 150, yuki: 175, kappa: 125,
  ksatria: 100, pemanah: 125, alkemis: 175, pemburu: 150, vampir: 100, serigala: 100, penyihir: 200, tengkorak: 150,
};

/** teriakan Kunti dkk pelan pukulannya, jadi dinaikin biar kepake sendirian */
const DAMAGE: Partial<Record<UnitKind, number>> = { kunti: 24, ustaz: 18, wewe: 18, tuyul: 19, gende: 26 };
const HEALTH: Partial<Record<UnitKind, number>> = { kunti: 80, bocah: 90, pemanah: 100, tuyul: 110, banas: 110 };

export const PRODUCER = { cost: 50, recharge: 6, hp: 130, first: 5, every: 12.5 } as const;
/** tiap level upgrade, power keluar 10% lebih sering */
export const makerEvery = (rank: number): number => PRODUCER.every / (1 + 0.1 * (rank - 1));
export const makerHp = (rank: number): number => Math.round(PRODUCER.hp * (1 + RANK_STATS * (rank - 1)));

/** Angka jebakan. `arm` = detik sampai siap, `rest` = jeda antar pakai. */
export const TRAP: Record<TrapKind, { arm: number; uses: number; rest: number; damage: number; stun: number }> = {
  pisang: { arm: 1, uses: 3, rest: 1.2, damage: 12, stun: 1.1 },
  mercon: { arm: 5, uses: 1, rest: 0, damage: 330, stun: 0.6 },
  akar: { arm: 1, uses: 3, rest: 3.5, damage: 45, stun: 3.2 },
  kubur: { arm: 4, uses: 1, rest: 0, damage: 420, stun: 1 },
  jaring: { arm: 1, uses: 2, rest: 6, damage: 30, stun: 3 },
  tawon: { arm: 2, uses: 2, rest: 5, damage: 130, stun: 0.3 },
  sumur: { arm: 4, uses: 1, rest: 0, damage: 90, stun: 1.5 },
  paku: { arm: 1, uses: 3, rest: 4, damage: 60, stun: 0.2 },
};

const TRAP_TAG: Record<TrapKind, string> = { pisang: "Licin", mercon: "Mercon", akar: "Berakar", kubur: "Kuburan", jaring: "Jaring", tawon: "Sengat", sumur: "Sumur", paku: "Santet" };

/** Jebakan yang dilebur ke badan karakter: aktif sendiri tiap sekian detik kalau ada musuh yang nempel. */
export const CARRY: Record<TrapKind, number> = { pisang: 9, mercon: 14, akar: 10, kubur: 30, jaring: 16, tawon: 14, sumur: 26, paku: 11 };

interface Base {
  name: string;
  side: Side;
  cost: number;
  recharge: number;
  hp: number;
  dmg: number;
  cooldown: number;
  reach: number;
  style: AttackStyle;
  abilities: readonly Ability[];
  /** kata tambahan di nama hasil fusion */
  tag: string;
}

/** `more` = pengali damage; `copy` = peluru kembar; `split` = pantulan ke baris sebelah; tiap tumpukan nambah `stack` */
export const BOOST: Record<BoostKind, { hp: number; tag: string; more: number; copy: number; split: number; stack: number }> = {
  obor: { hp: 320, tag: "Obor", more: 1.6, copy: 0, split: 0, stack: 0.3 },
  menyan: { hp: 320, tag: "Kemenyan", more: 1.45, copy: 0, split: 0, stack: 0.3 },
  gong: { hp: 380, tag: "Gong", more: 1, copy: 0.8, split: 0, stack: 0.2 },
  cermin: { hp: 300, tag: "Cermin", more: 1, copy: 0, split: 0.5, stack: 0.15 },
};

const FIGHTING: Record<ReachKind | ShooterKind | MountKind, Omit<Base, "name" | "side" | "cost" | "recharge">> = {
  tombak: { hp: 210, dmg: 31, cooldown: 1.15, reach: 2.45, style: "tusuk", abilities: ["sapu"], tag: "Tombak" },
  sumpit: { hp: 95, dmg: 11.5, cooldown: 0.72, reach: 9, style: "panah", abilities: ["jitu"], tag: "Sumpit" },
  dawet: { hp: 130, dmg: 19, cooldown: 1.45, reach: 9, style: "es", abilities: ["dingin"], tag: "Dawet" },
  dalang: { hp: 120, dmg: 19, cooldown: 1.35, reach: 9, style: "orb", abilities: [], tag: "Wayang" },
  jerangkong: { hp: 95, dmg: 11.5, cooldown: 0.72, reach: 9, style: "batu", abilities: ["jitu"], tag: "Tulang" },
  halimun: { hp: 130, dmg: 19, cooldown: 1.45, reach: 9, style: "es", abilities: ["dingin"], tag: "Halimun" },
  kuyang: { hp: 130, dmg: 17, cooldown: 1.35, reach: 9, style: "orb", abilities: ["tembus"], tag: "Kuyang" },
  leak: { hp: 190, dmg: 29, cooldown: 1.05, reach: 2.45, style: "tusuk", abilities: ["sapu"], tag: "Leak" },
  bedug: { hp: 270, dmg: 22, cooldown: 1.3, reach: 2.45, style: "pukul", abilities: ["kentongan", "dorong"], tag: "Bedug" },
  suster: { hp: 230, dmg: 25, cooldown: 1.1, reach: 2.45, style: "tusuk", abilities: ["dingin", "isap"], tag: "Suster" },
  layangan: { hp: 110, dmg: 26, cooldown: 1.5, reach: 9, style: "panah", abilities: [], tag: "Layangan" },
  gayung: { hp: 130, dmg: 22, cooldown: 1.55, reach: 9, style: "es", abilities: ["kuah"], tag: "Gayung" },
  kebo: { hp: 950, dmg: 34, cooldown: 1.6, reach: 1.35, style: "pukul", abilities: ["tebal", "dorong"], tag: "Kebo" },
  garuda: { hp: 420, dmg: 22, cooldown: 1.5, reach: 5.5, style: "orb", abilities: [], tag: "Garuda" },
  celeng: { hp: 620, dmg: 42, cooldown: 1.1, reach: 1.5, style: "pukul", abilities: ["dorong", "amuk"], tag: "Celeng" },
  gagak: { hp: 420, dmg: 21, cooldown: 1.5, reach: 5.5, style: "orb", abilities: ["isap"], tag: "Gagak" },
  maung: { hp: 430, dmg: 38, cooldown: 0.85, reach: 1.6, style: "pukul", abilities: ["amuk"], tag: "Maung" },
  buaya: { hp: 760, dmg: 46, cooldown: 1.5, reach: 1.35, style: "pukul", abilities: ["tebal", "jitu"], tag: "Buaya" },
  naga: { hp: 520, dmg: 27, cooldown: 1.7, reach: 4.4, style: "api", abilities: ["sapu", "bara"], tag: "Naga" },
  siluman: { hp: 520, dmg: 27, cooldown: 1.7, reach: 4.4, style: "es", abilities: ["sapu", "dingin"], tag: "Naga" },
};

function base(kind: GuardKind): Base {
  if (isProducer(kind)) {
    const { name, side } = PRODUCERS[kind];
    return { name, side, cost: PRODUCER.cost, recharge: PRODUCER.recharge, hp: PRODUCER.hp, dmg: 0, cooldown: 1, reach: 0, style: "doa", abilities: [], tag: kind === "jamu" ? "Jamu" : "Jenglot" };
  }
  if (isBoost(kind)) {
    const { name, side, cost, recharge } = EXTRAS[kind];
    const { hp, tag } = BOOST[kind];
    return { name, side, cost, recharge, hp, dmg: 0, cooldown: 1, reach: 0, style: "doa", abilities: [], tag };
  }
  if (isTrap(kind)) {
    const { name, side, cost, recharge } = EXTRAS[kind];
    return { name, side, cost, recharge, hp: 70, dmg: 0, cooldown: 1, reach: 0, style: "pukul", abilities: [], tag: TRAP_TAG[kind] };
  }
  if (isExtra(kind)) {
    const { name, side, cost, recharge } = EXTRAS[kind];
    return { ...FIGHTING[kind], name, side, cost, recharge };
  }
  const u = UNITS[kind];
  const at = step(u.range);
  const wall = isWall(kind);
  return {
    name: u.name, side: u.side, cost: COST[kind], recharge: wall ? 16 : 5 + COST[kind] / 50,
    hp: Math.round((HEALTH[kind] ?? u.hp) * (wall ? 4 : 1.7)), dmg: Math.round((DAMAGE[kind] ?? u.dmg) * PUNCH[at]),
    cooldown: u.cooldown, reach: REACH[at], style: u.style, abilities: [u.ability], tag: u.tag,
  };
}

/** Penunggang dapet ini dari tunggangannya. */
export const RIDE = { maung: { haste: 0.75, guard: 1 }, naga: { haste: 0.9, guard: 0.85 }, buaya: { haste: 1, guard: 0.6 }, siluman: { haste: 0.9, guard: 0.85 }, kebo: { haste: 1, guard: 0.55 }, garuda: { haste: 0.8, guard: 0.9 }, celeng: { haste: 0.75, guard: 0.85 }, gagak: { haste: 0.85, guard: 0.85 } } as const satisfies Record<MountKind, { haste: number; guard: number }>;

/** Isi satu petak, seperlunya buat mutusin boleh digabung atau nggak. */
export interface Tile {
  kind: GuardKind;
  recipe: readonly GuardKind[];
  mount: MountKind | null;
  /** tunggangan lain yang udah dilebur ke tunggangannya */
  herd: readonly MountKind[];
  /** jurus yang dipilih di tiap evolusi */
  picks: readonly Pick[];
}

export const tile = (kind: GuardKind, recipe: readonly GuardKind[] = [], mount: MountKind | null = null): Tile => ({ kind, recipe, mount, herd: [], picks: [] });
/** Semua yang ada di petak itu, termasuk tunggangannya. */
export const partsOf = (t: Tile): readonly GuardKind[] => [t.kind, ...t.recipe, ...(t.mount ? [t.mount] : []), ...t.herd];
/** Kebuka semua: yang sekubu bisa dilebur, sampai `cap` fusion. Naik tunggangan pertama nggak makan jatah. */
export function merge(there: Tile, extra: GuardKind, cap: number = MAX_FUSION): Tile | null {
  if (sideOf(there.kind) !== sideOf(extra)) return null;
  if (!rides(there, extra) && there.recipe.length + there.herd.length >= cap) return null;
  if (isMount(extra)) {
    // yang punya kaki naik; tunggangan ketemu tunggangan nyatu; jebakan nempel di badan tunggangannya
    if (isTrap(there.kind)) return { ...tile(extra), recipe: [there.kind, ...there.recipe] };
    if (isMount(there.kind)) return { ...there, recipe: [...there.recipe, extra] };
    return there.mount ? { ...there, herd: [...there.herd, extra] } : { ...there, mount: extra };
  }
  if (isTrap(extra)) return { ...there, recipe: [...there.recipe, extra] };
  // karakter dateng ke jebakan atau penguat: barangnya dipungut
  if (isTrap(there.kind) || (isBoost(there.kind) && isMeld(extra))) return { ...tile(extra), recipe: [there.kind, ...there.recipe] };
  if (isMount(there.kind)) return { kind: extra, recipe: there.recipe.filter((k) => !isMount(k)), mount: there.kind, herd: there.recipe.filter(isMount), picks: [] };
  return { ...there, recipe: [...there.recipe, extra] };
}

/** Pas naruh ini, yang kejadian fusion atau cuma naik tunggangan? */
export const rides = (there: Tile, extra: GuardKind): boolean => isMount(there.kind) !== isMount(extra) && !isTrap(there.kind) && !isTrap(extra) && there.mount === null;

const cache = new Map<string, GuardSpec>();

const TRIPLE: readonly GuardKind[] = ["dalang", "kuyang", "garuda", "gagak"];
/** ngincer musuh yang gabung */
const HUNTERS: readonly GuardKind[] = ["layangan", "gayung"];

/** Angka satu badan, polos atau hasil fusion. Tunggangannya (`steeds`) diitung sendiri, cuma ikut nentuin racikannya. */
export function guardSpec(kind: GuardKind, recipe: readonly GuardKind[] = [], steeds: readonly MountKind[] = []): GuardSpec {
  const key = `${kind}+${recipe.join("+")}/${steeds.join("+")}`;
  const known = cache.get(key);
  if (known) return known;
  const made = build(kind, recipe, steeds);
  if (cache.size > 900) cache.clear();
  cache.set(key, made);
  return made;
}

function fusionName(kind: GuardKind, recipe: readonly GuardKind[], mix: Mix): string {
  const [secret] = mix.secrets;
  if (secret) return secret.name;
  const mate = recipe.find((k) => k !== kind);
  if (mate) return `${shortOf(kind)} ${base(mate).tag}`;
  return recipe.length === 0 || isProducer(kind) ? base(kind).name : isTrap(kind) ? `${shortOf(kind)} Numpuk` : `Juragan ${shortOf(kind)}`;
}

function build(kind: GuardKind, recipe: readonly GuardKind[], steeds: readonly MountKind[]): GuardSpec {
  const host = base(kind);
  const parts = [kind, ...recipe];
  const all = parts.map(base);
  const fusions = recipe.length;
  const mix = mixOf([...parts, ...steeds]);
  const gifts = [...new Set(mix.secrets.map((r) => r.gift))];
  const gift = (g: Gift, value: number): number => (gifts.includes(g) ? value : 1);
  const fights = canFight(kind, recipe);
  // penghasil power, penguat, dan jebakan nggak ikut nentuin cara nyerangnya, cuma nyumbang darah
  const fighters = parts.filter((k) => isMeld(k) || isMount(k)).map(base);
  const lead = fighters[0] ?? host;
  const tier = fights ? tierOf(fusions) : 0;
  const title = TIER_NAME[tier];
  const strongest = Math.max(...all.map((b) => b.dmg));
  const damage = all.reduce((n, b) => n + b.dmg, 0);
  const extra = mix.secrets.flatMap((r) => r.extra);
  const boost: Partial<Record<Ability, number>> = {};
  for (const b of all) for (const a of b.abilities) boost[a] = (boost[a] ?? 0.65) + 0.35;
  for (const a of extra) boost[a] ??= 1;
  const abilities = [...new Set<Ability>([...all.flatMap((b) => b.abilities), ...extra])];
  const reach = Math.max(...all.map((b) => b.reach));
  const thrower = lead.reach < 3 ? fighters.find((m) => m.reach > 3) : undefined;
  const name = fusionName(kind, recipe, mix);
  return {
    kind, recipe, tier, side: host.side, mix, gifts, triple: parts.some((k) => TRIPLE.includes(k)), hunter: parts.some((k) => HUNTERS.includes(k)),
    name: title ? `${name} ${title}` : name,
    cost: all.reduce((n, b) => n + b.cost, 0), recharge: host.recharge,
    hp: Math.round(all.reduce((n, b) => n + b.hp, 0) * (fusions > 0 ? 1.1 : 1) * gift("alot", 1.35)),
    dmg: Math.round((strongest + 0.72 * (damage - strongest)) * gift("kuat", 1.25)),
    cooldown: Math.min(...(fights ? fighters : all).map((b) => b.cooldown)) * 0.985 ** fusions * gift("cepat", 0.85),
    // badan jarak deket yang udah berevolusi jangkauannya nambah
    reach: fights && reach < 3 && tier > 0 ? reach + 0.9 : reach,
    style: thrower?.style ?? lead.style,
    abilities, boost,
  };
}

export interface RaiderSpec {
  kind: UnitKind;
  mate: UnitKind | null;
  name: string;
  hp: number;
  dmg: number;
  cooldown: number;
  reach: number;
  /** petak per detik */
  speed: number;
  style: AttackStyle;
  abilities: readonly Ability[];
  /** beratnya buat jatah gelombang */
  weight: number;
}

const RAIDER_REACH = [0.8, 1.3, 2.6, 3.4] as const;

/** Satu penyerang; `fused` = yang nyatu ke badannya di tengah jalan. */
export function raiderSpec(kind: UnitKind, mate: UnitKind | null = null, fused: readonly UnitKind[] = []): RaiderSpec {
  const solo = single(kind, mate);
  if (fused.length === 0) return solo;
  const parts = [solo, ...fused.map((k) => single(k, null))];
  const total = (value: (p: RaiderSpec) => number): number => parts.reduce((n, p) => n + value(p), 0);
  const strongest = Math.max(...parts.map((p) => p.dmg));
  // cara nyerangnya ngikutin yang jangkauannya paling jauh
  const far = parts.reduce((a, b) => (b.reach > a.reach ? b : a));
  const last = fused.at(-1) ?? kind;
  return {
    ...solo,
    name: fused.length > 1 ? `${UNITS[kind].short} Gabungan` : `${UNITS[kind].short} ${UNITS[last].tag}`,
    hp: total((p) => p.hp),
    dmg: (strongest + 0.8 * (total((p) => p.dmg) - strongest)) * 1.15,
    cooldown: Math.min(...parts.map((p) => p.cooldown)),
    reach: far.reach,
    speed: (total((p) => p.speed) / parts.length) * 1.05,
    style: far.style,
    // dari tiga badan ke atas tebasannya kena petak kiri kanan juga
    abilities: [...new Set<Ability>([...parts.flatMap((p) => p.abilities), ...(fused.length > 1 ? (["tebas"] as const) : [])])],
    weight: total((p) => p.weight),
  };
}

function single(kind: UnitKind, mate: UnitKind | null): RaiderSpec {
  const s = specOf(kind, mate);
  const at = step(s.range);
  const hp = Math.round((s.hp + 40) * 1.55);
  return {
    kind, mate, name: s.name, hp,
    dmg: s.dmg * ([1.15, 1, 0.8, 0.75] as const)[at],
    cooldown: s.cooldown, reach: RAIDER_REACH[at],
    speed: 0.23 * Math.sqrt(0.5 / s.move),
    style: s.style, abilities: s.abilities,
    weight: Math.max(1, Math.round((hp / 260 + (at >= 2 ? 0.4 : 0)) * 2) / 2),
  };
}

/** Kemampuan versi mode adventure, dibaca pemain waktu milih karakter. */
export const GUARD_TEXT: Record<Ability, string> = {
  tebal: "damage yang masuk berkurang",
  jitu: "tembakan ke-4 dobel",
  dorong: "tiap pukulan ke-3 bikin musuh mundur",
  sembuh: "nyembuhin temen di sekitarnya",
  kuah: "nyiprat ke musuh di baris sebelah",
  kelit: "ngeles tiap serangan ke-3",
  lompat: "nginjek musuh yang deket, sakit banget",
  nyolong: "tiap kena, power lu nambah dikit",
  jerit: "teriakannya bikin musuh berhenti",
  amuk: "makin ngebut kalau darah tinggal separo",
  bara: "musuhnya kebakar",
  tembus: "ngisep darah musuh",
  kentongan: "kentongan bikin musuh sekitar kaget",
  sapu: "kena semua musuh di jangkauannya",
  komando: "temen di sebelahnya nyerang lebih cepet",
  tebas: "kena tiga baris sekaligus",
  dingin: "bikin musuh lambat, kadang beku",
  isap: "tiap kena, darahnya balik",
};
