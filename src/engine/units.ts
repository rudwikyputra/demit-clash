import type { Line, Origin, Side, SkillKind, UnitKind } from "./types.ts";

export type AttackStyle = "pukul" | "batu" | "orb" | "teriak" | "sapu" | "doa" | "bakso" | "api" | "panah" | "es" | "tusuk";

export type Ability =
  | "tebal" | "jitu" | "dorong" | "sembuh" | "kuah" | "kelit"
  | "lompat" | "nyolong" | "jerit" | "amuk" | "bara" | "tembus"
  | "kentongan" | "sapu" | "komando" | "tebas" | "dingin" | "isap";

export const ABILITY_TEXT: Record<Ability, string> = {
  tebal: "damage yang masuk berkurang",
  jitu: "serangan ke-4 dobel",
  dorong: "tiap serangan ke-3 bikin musuh mundur",
  sembuh: "nyembuhin temen di deketnya",
  kuah: "kuah panasnya nyiprat ke sebelah",
  kelit: "ngeles tiap serangan ke-3",
  lompat: "sekali lompatin musuh",
  nyolong: "nyolong energi jurus lawan",
  jerit: "teriakannya bikin lawan diem",
  amuk: "makin ngebut kalau darah tinggal separo",
  bara: "musuhnya kebakar beberapa detik",
  tembus: "nongol di belakang lawan, ngisep darah",
  kentongan: "kentongan bikin sekitar kaget",
  sapu: "nyapu semua musuh yang segaris",
  komando: "temen di sebelahnya nyerang lebih cepet",
  tebas: "tebasannya kena musuh di kiri kanan sasaran",
  dingin: "serangan ke-3 bikin musuh beku sebentar",
  isap: "tiap kena, darahnya balik",
};

export interface UnitSpec {
  origin: Origin;
  /** udah punya dari awal; yang lain dibeli pake poin */
  starter: boolean;
  name: string;
  short: string;
  side: Side;
  role: string;
  desc: string;
  lines: readonly Line[];
  hp: number;
  dmg: number;
  /** detik antar serangan */
  cooldown: number;
  /** jangkauan dalam baris */
  range: number;
  /** detik buat pindah satu petak */
  move: number;
  style: AttackStyle;
  ability: Ability;
  /** kata tambahan buat nama hasil fusion kalau dia jadi bahan kedua */
  tag: string;
}

export const UNITS: Record<UnitKind, UnitSpec> = {
  hansip: {
    origin: "nusantara", starter: true,
    name: "Hansip", short: "Hansip", side: "penjaga", role: "Penahan",
    desc: "Badan tebel, tameng panci ngurangin damage.",
    lines: ["depan"], hp: 224, dmg: 14, cooldown: 1.1, range: 1, move: 0.55, style: "pukul", ability: "tebal", tag: "Satpam",
  },
  bocah: {
    origin: "nusantara", starter: true,
    name: "Bocah Ketapel", short: "Ketapel", side: "penjaga", role: "Jarak jauh",
    desc: "Nembak batu dari belakang, batu ke-4 dobel.",
    lines: ["belakang"], hp: 63, dmg: 23, cooldown: 1.15, range: 4, move: 0.45, style: "batu", ability: "jitu", tag: "Ketapel",
  },
  emak: {
    origin: "nusantara", starter: true,
    name: "Emak Sapu", short: "Emak", side: "penjaga", role: "Pengusir",
    desc: "Sapunya panjang. Sabetan ketiga bikin musuh mundur.",
    lines: ["depan", "tengah"], hp: 100, dmg: 25, cooldown: 1.2, range: 2, move: 0.5, style: "sapu", ability: "dorong", tag: "Sapu",
  },
  ustaz: {
    origin: "nusantara", starter: true,
    name: "Ustaz", short: "Ustaz", side: "penjaga", role: "Penyembuh",
    desc: "Mulihin darah temen di deketnya.",
    lines: ["tengah", "belakang"], hp: 77, dmg: 8, cooldown: 1.5, range: 3, move: 0.55, style: "doa", ability: "sembuh", tag: "Sakti",
  },
  bakso: {
    origin: "nusantara", starter: true,
    name: "Abang Bakso", short: "Bakso", side: "penjaga", role: "Penyiram",
    desc: "Lempar bakso, kuah panasnya nyiprat ke sebelah.",
    lines: ["tengah", "belakang"], hp: 127, dmg: 16, cooldown: 1.6, range: 3, move: 0.55, style: "bakso", ability: "kuah", tag: "Bakso",
  },
  silat: {
    origin: "nusantara", starter: true,
    name: "Pendekar Silat", short: "Silat", side: "penjaga", role: "Penyerang",
    desc: "Cepet, dan bisa ngeles.",
    lines: ["depan", "tengah"], hp: 129, dmg: 17, cooldown: 0.75, range: 1, move: 0.35, style: "pukul", ability: "kelit", tag: "Silat",
  },
  pocong: {
    origin: "nusantara", starter: true,
    name: "Pocong", short: "Pocong", side: "hantu", role: "Pelompat",
    desc: "Sekali per babak lompat lewatin musuh di depannya.",
    lines: ["depan", "tengah"], hp: 133, dmg: 16, cooldown: 1.15, range: 1, move: 0.55, style: "pukul", ability: "lompat", tag: "Loncat",
  },
  tuyul: {
    origin: "nusantara", starter: true,
    name: "Tuyul", short: "Tuyul", side: "hantu", role: "Pencuri",
    desc: "Tiap kena, nyolong energi jurus lawan.",
    lines: ["tengah", "belakang"], hp: 89, dmg: 15, cooldown: 0.95, range: 3, move: 0.35, style: "orb", ability: "nyolong", tag: "Tuyul",
  },
  kunti: {
    origin: "nusantara", starter: true,
    name: "Kuntilanak", short: "Kunti", side: "hantu", role: "Pengganggu",
    desc: "Teriakannya bikin lawan diem.",
    lines: ["belakang"], hp: 44, dmg: 11, cooldown: 1.4, range: 4, move: 0.5, style: "teriak", ability: "jerit", tag: "Jerit",
  },
  gende: {
    origin: "nusantara", starter: true,
    name: "Genderuwo", short: "Genderuwo", side: "hantu", role: "Penahan",
    desc: "Gede dan tebel. Kalau udah luka, ngamuk.",
    lines: ["depan"], hp: 248, dmg: 39, cooldown: 1.8, range: 1, move: 0.85, style: "pukul", ability: "amuk", tag: "Raksasa",
  },
  banas: {
    origin: "nusantara", starter: true,
    name: "Banaspati", short: "Banaspati", side: "hantu", role: "Pembakar",
    desc: "Kepala api terbang, lemparannya bikin kebakar.",
    lines: ["tengah", "belakang"], hp: 90, dmg: 15, cooldown: 1.5, range: 3, move: 0.45, style: "api", ability: "bara", tag: "Api",
  },
  sundel: {
    origin: "nusantara", starter: true,
    name: "Sundel Bolong", short: "Sundel", side: "hantu", role: "Penyusup",
    desc: "Nongol di belakang lawan dan ngisep darah.",
    lines: ["depan", "tengah"], hp: 121, dmg: 18, cooldown: 1.05, range: 1, move: 0.45, style: "pukul", ability: "tembus", tag: "Bolong",
  },
  pakrt: {
    name: "Pak RT", short: "Pak RT", side: "penjaga", role: "Komandan", origin: "nusantara", starter: false,
    desc: "Toanya bikin temen di sebelahnya lebih gercep.",
    lines: ["tengah", "belakang"], hp: 154, dmg: 17, cooldown: 1.3, range: 3, move: 0.55, style: "teriak", ability: "komando", tag: "RT",
  },
  sate: {
    name: "Tukang Sate", short: "Sate", side: "penjaga", role: "Pembakar", origin: "nusantara", starter: false,
    desc: "Lempar tusuk sate panas, musuhnya kebakar.",
    lines: ["tengah", "belakang"], hp: 120, dmg: 19, cooldown: 1.4, range: 3, move: 0.5, style: "api", ability: "bara", tag: "Sate",
  },
  wewe: {
    name: "Wewe Gombel", short: "Wewe", side: "hantu", role: "Pengasuh", origin: "nusantara", starter: false,
    desc: "Ngemong temennya, darah mereka balik lagi.",
    lines: ["tengah", "belakang"], hp: 141, dmg: 13, cooldown: 1.45, range: 3, move: 0.55, style: "orb", ability: "sembuh", tag: "Wewe",
  },
  babi: {
    name: "Babi Ngepet", short: "Ngepet", side: "hantu", role: "Pencuri", origin: "nusantara", starter: false,
    desc: "Nyeruduk di depan sambil nyolong energi lawan.",
    lines: ["depan"], hp: 134, dmg: 13, cooldown: 0.95, range: 1, move: 0.35, style: "pukul", ability: "nyolong", tag: "Ngepet",
  },
  samurai: {
    name: "Samurai", short: "Samurai", side: "penjaga", role: "Penebas", origin: "jepang", starter: false,
    desc: "Sekali tebas kena tiga lajur.",
    lines: ["depan"], hp: 162, dmg: 19, cooldown: 1.25, range: 1, move: 0.5, style: "pukul", ability: "tebas", tag: "Samurai",
  },
  ninja: {
    name: "Ninja", short: "Ninja", side: "penjaga", role: "Penyusup", origin: "jepang", starter: false,
    desc: "Lompatin barisan depan, serangannya cepet.",
    lines: ["depan", "tengah"], hp: 118, dmg: 19, cooldown: 0.7, range: 1, move: 0.3, style: "pukul", ability: "lompat", tag: "Ninja",
  },
  miko: {
    name: "Miko", short: "Miko", side: "penjaga", role: "Penyembuh", origin: "jepang", starter: false,
    desc: "Manah dari belakang sambil nyembuhin temen.",
    lines: ["belakang"], hp: 82, dmg: 18, cooldown: 1.4, range: 4, move: 0.5, style: "panah", ability: "sembuh", tag: "Suci",
  },
  sumo: {
    name: "Pesumo", short: "Sumo", side: "penjaga", role: "Penahan", origin: "jepang", starter: false,
    desc: "Badannya gede, dorongannya bikin musuh mundur.",
    lines: ["depan"], hp: 244, dmg: 21, cooldown: 1.6, range: 1, move: 0.75, style: "pukul", ability: "dorong", tag: "Sumo",
  },
  oni: {
    name: "Oni", short: "Oni", side: "hantu", role: "Penghancur", origin: "jepang", starter: false,
    desc: "Gada besinya nyapu tiga lajur.",
    lines: ["depan"], hp: 171, dmg: 22, cooldown: 1.7, range: 1, move: 0.7, style: "pukul", ability: "tebas", tag: "Oni",
  },
  kitsune: {
    name: "Kitsune", short: "Kitsune", side: "hantu", role: "Pengecoh", origin: "jepang", starter: false,
    desc: "Rubah api yang licin, susah dikenain.",
    lines: ["tengah", "belakang"], hp: 121, dmg: 23, cooldown: 1.2, range: 3, move: 0.4, style: "api", ability: "kelit", tag: "Rubah",
  },
  yuki: {
    name: "Yuki-onna", short: "Yuki", side: "hantu", role: "Pembeku", origin: "jepang", starter: false,
    desc: "Napas saljunya bikin musuh beku.",
    lines: ["belakang"], hp: 127, dmg: 27, cooldown: 1.3, range: 4, move: 0.5, style: "es", ability: "dingin", tag: "Salju",
  },
  kappa: {
    name: "Kappa", short: "Kappa", side: "hantu", role: "Penyiram", origin: "jepang", starter: false,
    desc: "Semburan airnya nyiprat ke sebelah.",
    lines: ["depan", "tengah"], hp: 160, dmg: 17, cooldown: 1.3, range: 2, move: 0.55, style: "orb", ability: "kuah", tag: "Kappa",
  },
  ksatria: {
    name: "Ksatria", short: "Ksatria", side: "penjaga", role: "Penahan", origin: "eropa", starter: false,
    desc: "Zirah baja, paling susah dirobohin.",
    lines: ["depan"], hp: 170, dmg: 15, cooldown: 1.3, range: 1, move: 0.65, style: "pukul", ability: "tebal", tag: "Baja",
  },
  pemanah: {
    name: "Pemanah", short: "Pemanah", side: "penjaga", role: "Jarak jauh", origin: "eropa", starter: false,
    desc: "Panahnya jauh, tembakan ke-4 dobel.",
    lines: ["belakang"], hp: 71, dmg: 23, cooldown: 1.15, range: 4, move: 0.45, style: "panah", ability: "jitu", tag: "Panah",
  },
  alkemis: {
    name: "Alkemis", short: "Alkemis", side: "penjaga", role: "Peramu", origin: "eropa", starter: false,
    desc: "Botol ramuannya meledak ke sekitar sasaran.",
    lines: ["tengah", "belakang"], hp: 132, dmg: 24, cooldown: 1.6, range: 3, move: 0.55, style: "bakso", ability: "kuah", tag: "Ramuan",
  },
  pemburu: {
    name: "Pemburu Hantu", short: "Pemburu", side: "penjaga", role: "Pengusir", origin: "eropa", starter: false,
    desc: "Cambuk peraknya nyapu yang segaris.",
    lines: ["depan", "tengah"], hp: 160, dmg: 21, cooldown: 1.2, range: 2, move: 0.45, style: "sapu", ability: "sapu", tag: "Cambuk",
  },
  vampir: {
    name: "Vampir", short: "Vampir", side: "hantu", role: "Pengisap", origin: "eropa", starter: false,
    desc: "Makin banyak mukul, makin seger.",
    lines: ["depan", "tengah"], hp: 126, dmg: 19, cooldown: 1.0, range: 1, move: 0.4, style: "pukul", ability: "isap", tag: "Darah",
  },
  serigala: {
    name: "Manusia Serigala", short: "Serigala", side: "hantu", role: "Penyerang", origin: "eropa", starter: false,
    desc: "Ngamuk kalau udah luka.",
    lines: ["depan"], hp: 147, dmg: 17, cooldown: 1.0, range: 1, move: 0.35, style: "pukul", ability: "amuk", tag: "Serigala",
  },
  penyihir: {
    name: "Penyihir", short: "Penyihir", side: "hantu", role: "Peramal", origin: "eropa", starter: false,
    desc: "Bola sihirnya meledak ke sekitar sasaran.",
    lines: ["belakang"], hp: 110, dmg: 27, cooldown: 1.6, range: 4, move: 0.5, style: "orb", ability: "kuah", tag: "Sihir",
  },
  tengkorak: {
    name: "Tengkorak Pemanah", short: "Tulang", side: "hantu", role: "Jarak jauh", origin: "eropa", starter: false,
    desc: "Panah tulang, tembakan ke-4 dobel.",
    lines: ["tengah", "belakang"], hp: 109, dmg: 26, cooldown: 1.2, range: 3, move: 0.5, style: "panah", ability: "jitu", tag: "Tulang",
  },
};

export function isUnitKind(value: unknown): value is UnitKind {
  return typeof value === "string" && Object.hasOwn(UNITS, value);
}

const KINDS: readonly UnitKind[] = Object.keys(UNITS).filter(isUnitKind);

/** Semua karakter tiap kubu, urut dari yang bawaan. */
export const ROSTER: Record<Side, readonly UnitKind[]> = {
  penjaga: KINDS.filter((k) => UNITS[k].side === "penjaga"),
  hantu: KINDS.filter((k) => UNITS[k].side === "hantu"),
};

/** Karakter yang udah dipunya dari awal. */
export const STARTERS: Record<Side, readonly UnitKind[]> = {
  penjaga: ROSTER.penjaga.filter((k) => UNITS[k].starter),
  hantu: ROSTER.hantu.filter((k) => UNITS[k].starter),
};

/** Harga karakter yang bisa dibeli, tergantung dunia asalnya. */
export const PRICE: Record<Origin, number> = { nusantara: 200, jepang: 400, eropa: 600 };

/** Pasangan yang punya nama dan jurus sendiri. */
interface Special {
  pair: readonly [UnitKind, UnitKind];
  name: string;
  short: string;
  lines: readonly Line[];
  extra: readonly Ability[];
}

export const SPECIALS: readonly Special[] = [
  { pair: ["emak", "hansip"], name: "Emak Ronda", short: "Ronda", lines: ["depan"], extra: ["kentongan", "sapu"] },
  { pair: ["pocong", "tuyul"], name: "Pocil", short: "Pocil", lines: ["depan", "tengah"], extra: ["nyolong"] },
  { pair: ["silat", "ustaz"], name: "Pendekar Sakti", short: "P. Sakti", lines: ["depan", "tengah"], extra: ["jitu"] },
  { pair: ["kunti", "sundel"], name: "Ratu Kunti", short: "Ratu", lines: ["tengah", "belakang"], extra: ["bara"] },
  { pair: ["banas", "gende"], name: "Buto Geni", short: "Buto Geni", lines: ["depan"], extra: ["kuah"] },
  { pair: ["ninja", "samurai"], name: "Shogun", short: "Shogun", lines: ["depan"], extra: ["kelit"] },
  { pair: ["serigala", "vampir"], name: "Raja Malam", short: "Raja Malam", lines: ["depan", "tengah"], extra: ["jitu"] },
];

/** Spesifikasi bidak di lapangan, polos atau hasil fusion. */
export interface Spec {
  kind: UnitKind;
  mate: UnitKind | null;
  name: string;
  short: string;
  side: Side;
  lines: readonly Line[];
  slots: 1 | 2;
  hp: number;
  dmg: number;
  cooldown: number;
  range: number;
  move: number;
  style: AttackStyle;
  abilities: readonly Ability[];
}

/** Bonus fusion di atas gabungan dua bahan. */
export const FUSION = { hp: 1.042, dmg: 0.374, cooldown: 1 };

const cache = new Map<string, Spec>();

export function canFuse(a: UnitKind, b: UnitKind): boolean {
  return UNITS[a].side === UNITS[b].side;
}

export function specOf(kind: UnitKind, mate: UnitKind | null = null): Spec {
  const key = `${kind}+${mate ?? ""}`;
  const known = cache.get(key);
  if (known) return known;
  const made = build(kind, mate);
  cache.set(key, made);
  return made;
}

function build(kind: UnitKind, mate: UnitKind | null): Spec {
  const a = UNITS[kind];
  if (!mate) {
    const { name, short, side, lines, hp, dmg, cooldown, range, move, style, ability } = a;
    return { kind, mate, name, short, side, lines, slots: 1, hp, dmg, cooldown, range, move, style, abilities: [ability] };
  }
  const b = UNITS[mate];
  const special = SPECIALS.find(({ pair: [x, y] }) => (x === kind && y === mate) || (x === mate && y === kind));
  const name = special?.name ?? (kind === mate ? `Juragan ${a.short}` : `${a.short} ${b.tag}`);
  const abilities = new Set<Ability>([a.ability, b.ability, ...(special?.extra ?? [])]);
  return {
    kind,
    mate,
    name,
    short: special?.short ?? name,
    side: a.side,
    lines: special?.lines ?? a.lines,
    slots: 2,
    hp: Math.round((a.hp + b.hp) * FUSION.hp),
    dmg: Math.round(Math.max(a.dmg, b.dmg) + FUSION.dmg * Math.min(a.dmg, b.dmg)),
    cooldown: Math.min(a.cooldown, b.cooldown) * FUSION.cooldown,
    range: Math.max(a.range, b.range),
    move: Math.min(a.move, b.move),
    // badan jarak deket yang digabung sama penembak jadi ikut nembak
    style: a.range <= 2 && b.range > 2 ? b.style : a.style,
    abilities: [...abilities],
  };
}

export interface SkillSpec {
  name: string;
  cost: number;
  desc: string;
  /** apa yang dipencet di lapangan; "langsung" = nggak perlu nunjuk */
  target: "kolom musuh" | "baris musuh" | "bidak musuh" | "bidak sendiri" | "area" | "langsung";
}

export const SKILLS: Record<SkillKind, SkillSpec> = {
  beku: { name: "Beku", cost: 4, desc: "Satu lajur musuh membeku 3 detik.", target: "kolom musuh" },
  tameng: { name: "Tameng", cost: 3, desc: "Satu bidak lu dapet pelindung.", target: "bidak sendiri" },
  meteor: { name: "Meteor", cost: 6, desc: "Damage ke satu area 3x3.", target: "area" },
  petir: { name: "Petir", cost: 4, desc: "Nyamber satu musuh, sakit banget.", target: "bidak musuh" },
  obat: { name: "Obat", cost: 4, desc: "Temen di area 3x3 darahnya balik.", target: "area" },
  ngebut: { name: "Ngebut", cost: 4, desc: "Semua bidak lu lebih cepet 5 detik.", target: "langsung" },
  api: { name: "Api", cost: 5, desc: "Satu lajur musuh kebakar.", target: "kolom musuh" },
  angin: { name: "Angin", cost: 3, desc: "Satu baris musuh kedorong mundur.", target: "baris musuh" },
};

export const SKILL_KINDS: readonly SkillKind[] = ["beku", "tameng", "meteor", "petir", "obat", "ngebut", "api", "angin"];

export const ENERGY_MAX = 10;
