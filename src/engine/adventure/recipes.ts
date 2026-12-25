/**
 * Dapur fusion mode petualangan: elemen tiap karakter, reaksi antar elemen, dan resep rahasia.
 * Reaksi yang nyala cuma satu, dari dua elemen yang paling banyak di badannya, jadi campurannya ngaruh.
 */
import type { Side } from "../types.ts";
import type { Ability } from "../units.ts";
import type { BlastKind } from "./blasts.ts";
import type { GuardKind } from "./guards.ts";

export type Element = "api" | "air" | "es" | "angin" | "tanah" | "roh";
export const ELEMENTS: readonly Element[] = ["api", "air", "es", "angin", "tanah", "roh"];
export const ELEMENT_NAME: Record<Element, string> = { api: "Api", air: "Air", es: "Es", angin: "Angin", tanah: "Tanah", roh: "Roh" };
export const ELEMENT_COLOR: Record<Element, string> = { api: "#ff7a2f", air: "#3fb4ff", es: "#a8f0ff", angin: "#8dff9a", tanah: "#d9a35a", roh: "#d08bff" };

export const ELEMENT_OF: Record<GuardKind, Element> = {
  hansip: "tanah", bocah: "tanah", emak: "angin", ustaz: "roh", bakso: "air", silat: "angin", pakrt: "roh", sate: "api",
  samurai: "angin", ninja: "es", miko: "roh", sumo: "tanah", ksatria: "tanah", pemanah: "angin", alkemis: "api", pemburu: "es",
  pocong: "tanah", tuyul: "angin", kunti: "roh", gende: "tanah", banas: "api", sundel: "roh", wewe: "angin", babi: "tanah",
  oni: "api", kitsune: "api", yuki: "es", kappa: "air", vampir: "air", serigala: "angin", penyihir: "es", tengkorak: "tanah",
  jamu: "air", jenglot: "roh", tombak: "tanah", leak: "api",
  pisang: "angin", mercon: "api", akar: "tanah", kubur: "roh", maung: "angin", naga: "api", buaya: "air", siluman: "es",
  sumpit: "angin", dawet: "es", dalang: "roh", obor: "api", gong: "angin", jerangkong: "tanah", halimun: "es", kuyang: "air", menyan: "roh", cermin: "es",
};

export type ReactionId =
  | "uap" | "kejut" | "badai-api" | "lahar" | "arwah-api" | "beku" | "petir" | "lumpur" | "berkah"
  | "badai-salju" | "bongkah" | "rapuh" | "pasir" | "gema" | "batu";

export interface Reaction {
  id: ReactionId;
  pair: readonly [Element, Element];
  name: string;
  desc: string;
  /** petunjuk di buku sebelum ketemu */
  hint: string;
  /** jurus besar yang kebuka mulai evolusi kedua */
  blast: BlastKind;
}

export const REACTIONS: readonly Reaction[] = [
  { id: "uap", blast: "sapu", pair: ["api", "air"], name: "Uap Panas", desc: "Tiap kena, uapnya nyebar ke musuh sekitar dan bikin lambat.", hint: "Yang panas disiram, jadinya ngebul." },
  { id: "kejut", blast: "laser", pair: ["api", "es"], name: "Kejut Suhu", desc: "Pukulan ke-3 sakitnya lebih dari dobel.", hint: "Panas ketemu dingin mendadak, apa pun bisa retak." },
  { id: "badai-api", blast: "bakar", pair: ["api", "angin"], name: "Badai Api", desc: "Apinya loncat ke musuh lain di sekitarnya.", hint: "Bara yang dikipasin makin jadi." },
  { id: "lahar", blast: "meteor", pair: ["api", "tanah"], name: "Lahar", desc: "Pukulan ke-3 ninggalin lahar di tanah.", hint: "Batu yang dipanasin terus lama-lama meleleh." },
  { id: "arwah-api", blast: "arwah", pair: ["api", "roh"], name: "Api Arwah", desc: "Musuh yang tumbang meledak dan kena temennya.", hint: "Yang udah mati pun masih bisa kebakar." },
  { id: "beku", blast: "beku", pair: ["air", "es"], name: "Beku Total", desc: "Pukulan ke-4 ngebekuin musuhnya.", hint: "Siram dulu, baru dinginin." },
  { id: "petir", blast: "petir", pair: ["air", "angin"], name: "Petir Berantai", desc: "Pukulan ke-2 nyetrum dua musuh lain.", hint: "Awan basah yang ketiup kenceng." },
  { id: "lumpur", blast: "ombak", pair: ["air", "tanah"], name: "Lumpur Isap", desc: "Pukulan ke-3 bikin kubangan yang nahan langkah.", hint: "Sawah abis ujan, susah jalan." },
  { id: "berkah", blast: "arwah", pair: ["air", "roh"], name: "Air Berkah", desc: "Tiap kena, temen yang paling luka ikut sembuh.", hint: "Air yang udah didoain." },
  { id: "badai-salju", blast: "beku", pair: ["es", "angin"], name: "Badai Salju", desc: "Pukulan ke-3 bikin semua musuh sebaris kedinginan.", hint: "Dingin yang dateng bareng tiupan." },
  { id: "bongkah", blast: "meteor", pair: ["es", "tanah"], name: "Bongkah Es", desc: "Pukulan ke-4 nimpuk sampai musuhnya pingsan.", hint: "Keras, berat, dan dingin." },
  { id: "rapuh", blast: "laser", pair: ["es", "roh"], name: "Kutukan Rapuh", desc: "Musuh yang kena jadi gampang luka 3 detik.", hint: "Bisikan yang bikin merinding sampai tulang." },
  { id: "pasir", blast: "ombak", pair: ["angin", "tanah"], name: "Badai Pasir", desc: "Pukulan ke-4 ngedorong musuh sebaris mundur.", hint: "Debu yang ketiup rame-rame." },
  { id: "gema", blast: "laser", pair: ["angin", "roh"], name: "Gema Gaib", desc: "Tiap serangan bergaung, kena dua kali.", hint: "Suara yang balik lagi padahal nggak ada orang." },
  { id: "batu", blast: "gempa", pair: ["tanah", "roh"], name: "Arca Penjaga", desc: "Badannya sekeras batu, yang mukul ikut luka.", hint: "Patung yang ada isinya." },
];

export const reactionBetween = (a: Element, b: Element): Reaction | null => REACTIONS.find(({ pair: [x, y] }) => (x === a && y === b) || (x === b && y === a)) ?? null;

/** bonus resep rahasia: damage, darah, kecepatan, isi power, atau kuatnya jebakan */
export type Gift = "kuat" | "alot" | "cepat" | "deres" | "jebak";
export const GIFT_TEXT: Record<Gift, string> = { kuat: "damage +25%", alot: "darah +35%", cepat: "nyerang 15% lebih cepet", deres: "power yang keluar nambah satu jatah", jebak: "jebakannya 60% lebih sakit dan lebih cepet siap" };

export interface Secret {
  id: string;
  side: Side;
  need: readonly GuardKind[];
  name: string;
  gift: Gift;
  /** kemampuan yang ikut nempel */
  extra: readonly Ability[];
  hint: string;
  /** jurus besarnya jadi nuklir pas udah evolusi terakhir */
  nuke?: true;
}

const secret = (side: Side, id: string, need: readonly GuardKind[], name: string, gift: Gift, hint: string, extra: readonly Ability[] = []): Secret => ({ side, id, need, name, gift, hint, extra });

export const SECRETS: readonly Secret[] = [
  secret("penjaga", "ronda", ["emak", "hansip"], "Emak Ronda", "alot", "Yang galak sama sapu, yang jaga malem.", ["kentongan", "sapu"]),
  secret("penjaga", "sakti", ["silat", "ustaz"], "Pendekar Sakti", "kuat", "Jurus aja nggak cukup, harus rajin doa.", ["jitu"]),
  secret("penjaga", "jamu-kuat", ["jamu", "silat"], "Jamu Kuat", "kuat", "Biar kuat latihan, minum dulu.", ["isap"]),
  secret("penjaga", "warung", ["bakso", "jamu"], "Warung Keliling", "deres", "Dua-duanya dagang sambil jalan."),
  secret("penjaga", "usil", ["bocah", "pisang"], "Bocah Usil", "jebak", "Anak kecil yang suka buang sampah sembarangan."),
  secret("penjaga", "komandan", ["pakrt", "tombak"], "Barisan Kampung", "cepat", "Yang teriak, dan yang bawa bambu panjang."),
  secret("penjaga", "petasan-licin", ["mercon", "pisang"], "Pisang Meledak", "jebak", "Kepleset, terus duar."),
  secret("penjaga", "pawang", ["maung", "silat"], "Pendekar Maung", "cepat", "Konon jurusnya niru yang belang-belang."),
  secret("penjaga", "sate-naga", ["naga", "sate"], "Sate Naga", "kuat", "Buat ngipasin satenya, butuh api yang gede banget.", ["kuah"]),
  secret("penjaga", "macan-naga", ["maung", "naga"], "Macan Naga", "alot", "Dua tunggangan yang harusnya musuhan."),
  secret("penjaga", "shogun", ["ninja", "samurai"], "Shogun", "kuat", "Yang satu di terang, yang satu di bayangan.", ["kelit"]),
  secret("penjaga", "panah-petasan", ["mercon", "pemanah"], "Panah Petasan", "jebak", "Biar kena jauh, ujungnya dikasih sumbu.", ["kuah"]),
  secret("penjaga", "satu-rt", ["bakso", "hansip", "pakrt"], "Satu RT", "alot", "Bertiga: yang mimpin, yang jaga, yang bawa makanan.", ["komando"]),
  secret("penjaga", "kuil", ["miko", "ninja", "samurai"], "Tiga Penjaga Kuil", "cepat", "Bertiga dari negeri sakura.", ["sembuh"]),
  secret("penjaga", "sumpit-api", ["obor", "sumpit"], "Sumpit Api", "cepat", "Anak panahnya kecil, tapi dateng dalam keadaan nyala."),
  secret("penjaga", "wayang-suntuk", ["dalang", "gong"], "Wayang Semalam Suntuk", "kuat", "Pertunjukan nggak lengkap tanpa bunyi yang gede ini."),
  secret("penjaga", "es-campur", ["bakso", "dawet"], "Paket Komplit", "alot", "Yang satu anget, yang satu seger. Tinggal bayar.", ["kuah"]),
  { side: "penjaga", id: "kiamat-kampung", need: ["mercon", "naga", "sate"], name: "Kiamat Kampung", gift: "kuat", extra: [], nuke: true, hint: "Bertiga, semuanya main api. Katanya sekali meledak, satu lapangan gosong." },
  secret("hantu", "pocil", ["pocong", "tuyul"], "Pocil", "cepat", "Yang loncat-loncat gendong yang botak.", ["nyolong"]),
  secret("hantu", "ratu", ["kunti", "sundel"], "Ratu Kunti", "kuat", "Dua-duanya rambutnya panjang.", ["bara"]),
  secret("hantu", "buto", ["banas", "gende"], "Buto Geni", "kuat", "Yang gede berbulu, kepalanya kebakar.", ["kuah"]),
  secret("hantu", "pesugihan", ["babi", "jenglot"], "Pesugihan", "deres", "Jalan pintas biar cepet kaya."),
  secret("hantu", "kantong", ["jenglot", "tuyul"], "Kantong Setan", "deres", "Dua yang kecil, dua-duanya doyan ngumpulin.", ["nyolong"]),
  secret("hantu", "beringin", ["akar", "gende"], "Penunggu Beringin", "jebak", "Yang gede ini rumahnya di pohon."),
  secret("hantu", "bangkit", ["kubur", "pocong"], "Pocong Bangkit", "jebak", "Baru dikubur, udah keluar lagi.", ["isap"]),
  secret("hantu", "kuburan-hidup", ["akar", "kubur"], "Kuburan Hidup", "jebak", "Tanahnya nelen, akarnya megangin."),
  secret("hantu", "rawa", ["buaya", "kappa"], "Raja Rawa", "alot", "Dua penghuni air, beda negara."),
  secret("hantu", "leak-api", ["banas", "leak"], "Leak Api", "kuat", "Lidahnya panjang, apinya terbang.", ["bara"]),
  secret("hantu", "buaya-naga", ["buaya", "siluman"], "Buaya Naga", "alot", "Dua yang bersisik, satunya punya tanduk."),
  secret("hantu", "raja-malam", ["serigala", "vampir"], "Raja Malam", "cepat", "Yang satu nunggu purnama, yang satu takut matahari.", ["jitu"]),
  secret("hantu", "trio", ["kunti", "pocong", "tuyul"], "Trio Kuburan", "cepat", "Bertiga: yang ketawa, yang loncat, yang nyolong.", ["jerit"]),
  secret("hantu", "yokai", ["kitsune", "oni", "yuki"], "Tiga Yokai", "kuat", "Bertiga: api, gada, dan salju.", ["dingin"]),
  secret("hantu", "tulang-kutukan", ["jerangkong", "menyan"], "Tulang Kutukan", "cepat", "Tulangnya diasepin dulu sebelum dilempar."),
  secret("hantu", "seribu-kuyang", ["cermin", "kuyang"], "Seribu Kuyang", "kuat", "Kepala yang terbang, terus dipantulin."),
  secret("hantu", "kabut-kunti", ["halimun", "kunti"], "Tawa di Kabut", "kuat", "Kedengeran ketawanya, nggak keliatan orangnya.", ["jerit"]),
  { side: "hantu", id: "kiamat-kubur", need: ["banas", "kubur", "siluman"], name: "Kiamat Kubur", gift: "kuat", extra: [], nuke: true, hint: "Kepala api, naga, dan lubang tanpa dasar. Abis itu sepi." },
];

/** nomor resep di buku; ini juga yang disimpen di profil */
export type RecipeId = string;
export const secretsOf = (side: Side): readonly Secret[] => SECRETS.filter((r) => r.side === side);
export const RECIPE_IDS: readonly RecipeId[] = [...REACTIONS.map((r) => r.id), ...SECRETS.map((r) => r.id)];
export const isRecipe = (value: unknown): value is RecipeId => typeof value === "string" && RECIPE_IDS.includes(value);

export interface Mix {
  reaction: Reaction | null;
  /** 1 = pas-pasan; naik kalau dua elemennya sama-sama banyak */
  force: number;
  secrets: readonly Secret[];
}

/** Hasil racikan dari semua isi satu badan (termasuk tunggangan), urut dari yang pertama. */
export function mixOf(parts: readonly GuardKind[]): Mix {
  const count = new Map<Element, number>();
  for (const part of parts) count.set(ELEMENT_OF[part], (count.get(ELEMENT_OF[part]) ?? 0) + 1);
  // Map nyimpen urutan masuk, dan sort-nya stabil: kalau seri, yang duluan menang
  const [first, second] = [...count.entries()].sort((a, b) => b[1] - a[1]);
  const reaction = first && second ? reactionBetween(first[0], second[0]) : null;
  return {
    reaction,
    force: second ? Math.min(2.2, 1 + 0.3 * (second[1] - 1)) : 1,
    secrets: parts.length < 2 ? [] : SECRETS.filter((r) => r.need.every((k) => parts.includes(k))).sort((a, b) => b.need.length - a.need.length),
  };
}

export const recipesIn = (parts: readonly GuardKind[]): readonly RecipeId[] => {
  const { reaction, secrets } = mixOf(parts);
  return [...(reaction ? [reaction.id] : []), ...secrets.map((r) => r.id)];
};

/** Hadiah nemu resep: poin langsung, plus bonus tiap ngelewatin tonggak. */
export const FIND_POINTS = { reaksi: 25, rahasia: 40 };
export const MILESTONES: readonly { at: number; points: number }[] = [{ at: 5, points: 100 }, { at: 10, points: 200 }, { at: 20, points: 400 }, { at: 30, points: 600 }, { at: RECIPE_IDS.length, points: 1200 }];

export interface Discovery {
  recipes: readonly RecipeId[];
  /** yang beneran baru */
  fresh: readonly RecipeId[];
  points: number;
  milestone: { at: number; points: number } | null;
}
export function discover(known: readonly RecipeId[], found: readonly RecipeId[]): Discovery {
  const fresh = [...new Set(found)].filter((id) => isRecipe(id) && !known.includes(id));
  const recipes = [...known, ...fresh];
  const milestone = MILESTONES.find((m) => known.length < m.at && recipes.length >= m.at) ?? null;
  const points = fresh.reduce((n, id) => n + (REACTIONS.some((r) => r.id === id) ? FIND_POINTS.reaksi : FIND_POINTS.rahasia), 0);
  return { recipes, fresh, points: points + (milestone?.points ?? 0), milestone };
}

/* ------------------------------------------------------------------ evolusi */

/** Tiap evolusi milih satu dari dua jurus: indeks 0 atau 1. */
export type Pick = 0 | 1;
export interface Skill {
  name: string;
  desc: string;
}
/** indeks = tingkat evolusi (1..3) */
export const SKILLS: Record<1 | 2 | 3, readonly [Skill, Skill]> = {
  1: [
    { name: "Tembus", desc: "Serangannya nembus ke musuh di belakang." },
    { name: "Beruntun", desc: "Tiap serangan ke-3 nembak dua kali." },
  ],
  2: [
    { name: "Nyebar", desc: "Ikut nyerang dua baris di sebelahnya." },
    { name: "Kebal", desc: "Damage masuk -30%, lukanya sembuh sendiri." },
  ],
  3: [
    { name: "Pamungkas", desc: "Jurus besarnya lebih sakit dan keluar lebih sering." },
    { name: "Wibawa", desc: "Dia dan temen di sekelilingnya nyerang lebih cepet dan lebih sakit." },
  ],
};
