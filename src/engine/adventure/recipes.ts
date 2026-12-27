/**
 * Dapur fusion mode petualangan. Bahannya skill karakter itu sendiri: tiap skill masuk satu dari enam jenis,
 * dan dua jenis yang paling banyak di satu badan nyatu jadi satu skill gabungan. Pasangan tertentu punya resep rahasia.
 */
import type { Side, UnitKind } from "../types.ts";
import { type Ability, isUnitKind, UNITS } from "../units.ts";
import type { BlastKind } from "./blasts.ts";
import type { GuardKind } from "./guards.ts";

export type SkillType = "bakar" | "sebar" | "beku" | "gerak" | "kuat" | "gaib";
export const SKILL_TYPES: readonly SkillType[] = ["bakar", "sebar", "beku", "gerak", "kuat", "gaib"];
export const TYPE_NAME: Record<SkillType, string> = { bakar: "Bakar", sebar: "Sebar", beku: "Beku", gerak: "Gerak", kuat: "Kuat", gaib: "Gaib" };
export const TYPE_TEXT: Record<SkillType, string> = {
  bakar: "ngebakar musuh", sebar: "sekali serang kena banyak", beku: "bikin lambat atau nggak bisa gerak",
  gerak: "ngedorong, loncat, ngeles, ngebut", kuat: "badannya tebel atau pukulannya dobel", gaib: "nyembuhin, ngisep, neriakin, ngutuk",
};
export const TYPE_COLOR: Record<SkillType, string> = { bakar: "#ff7a2f", sebar: "#3fb4ff", beku: "#a8f0ff", gerak: "#8dff9a", kuat: "#d9a35a", gaib: "#d08bff" };

/** Skill bawaan karakter: jenisnya, dan sebutannya kalau ditaruh di kalimat. */
const BY_ABILITY: Record<Ability, readonly [SkillType, string]> = {
  bara: ["bakar", "ngebakar"], dingin: ["beku", "ngedinginin"],
  kuah: ["sebar", "nyiprat"], sapu: ["sebar", "nyapu"], tebas: ["sebar", "nebas"],
  dorong: ["gerak", "ngedorong"], lompat: ["gerak", "nginjek"], kelit: ["gerak", "ngeles"], amuk: ["gerak", "ngamuk"], nyolong: ["gerak", "nyolong"],
  tebal: ["kuat", "badan tebel"], jitu: ["kuat", "nembak dobel"],
  sembuh: ["gaib", "nyembuhin"], jerit: ["gaib", "neriakin"], komando: ["gaib", "ngomando"], kentongan: ["gaib", "ngagetin"], tembus: ["gaib", "ngisep"], isap: ["gaib", "ngisep darah"],
};
const BY_KIND: Record<Exclude<GuardKind, UnitKind>, readonly [SkillType, string]> = {
  jamu: ["gaib", "ngeracik power"], jenglot: ["gaib", "ngumpulin power"], tombak: ["sebar", "nusuk dua petak"], leak: ["sebar", "ngejilat dua petak"],
  pisang: ["gerak", "bikin kepleset"], mercon: ["bakar", "meledak"], akar: ["beku", "ngelilit"], kubur: ["gaib", "nelen"],
  maung: ["gerak", "nerkam"], naga: ["bakar", "nyembur api"], buaya: ["kuat", "kulit tebel"], siluman: ["beku", "napas beku"],
  sumpit: ["kuat", "nembak dobel"], dawet: ["beku", "ngelempar es"], dalang: ["sebar", "nyerang tiga baris"],
  jerangkong: ["kuat", "nembak dobel"], halimun: ["beku", "kabut dingin"], kuyang: ["gaib", "ngisep darah"],
  bedug: ["gerak", "nabuh bedug"], suster: ["beku", "ngesot dingin"], layangan: ["gerak", "ngincer dari atas"], gayung: ["sebar", "nyiram"],
  jaring: ["beku", "ngejaring"], tawon: ["sebar", "nyengat"], sumur: ["gaib", "nyedot"], paku: ["gaib", "nyantet"],
  kebo: ["kuat", "badan baja"], garuda: ["sebar", "ngibasin sayap"], celeng: ["gerak", "nyeruduk"], gagak: ["gaib", "ngisep darah"],
  obor: ["bakar", "nyalain peluru"], gong: ["kuat", "ngedobelin peluru"], menyan: ["gaib", "ngutuk"], cermin: ["sebar", "mantulin peluru"],
};
const innate = (kind: GuardKind): readonly [SkillType, string] => (isUnitKind(kind) ? BY_ABILITY[UNITS[kind].ability] : BY_KIND[kind]);
export const typeOf = (kind: GuardKind): SkillType => innate(kind)[0];
/** contoh: "ngedorong" buat Emak Sapu */
export const skillWord = (kind: GuardKind): string => innate(kind)[1];

export type ReactionId =
  | "uap" | "kejut" | "badai-api" | "lahar" | "arwah-api" | "beku" | "petir" | "lumpur" | "berkah"
  | "badai-salju" | "bongkah" | "rapuh" | "pasir" | "gema" | "batu";

export interface Reaction {
  id: ReactionId;
  pair: readonly [SkillType, SkillType];
  name: string;
  desc: string;
  /** petunjuk di buku sebelum ketemu */
  hint: string;
  /** jurus besar yang kebuka mulai evolusi kedua */
  blast: BlastKind;
}

export const REACTIONS: readonly Reaction[] = [
  { id: "uap", blast: "sapu", pair: ["bakar", "sebar"], name: "Uap Panas", desc: "Tiap kena, uapnya nyebar ke musuh sekitar dan bikin lambat.", hint: "Yang satu ngebakar, yang satu nyiprat. Ngebul deh." },
  { id: "kejut", blast: "laser", pair: ["bakar", "beku"], name: "Kejut Suhu", desc: "Pukulan ke-3 sakitnya lebih dari dobel.", hint: "Dibakar dulu, abis itu didinginin mendadak." },
  { id: "badai-api", blast: "bakar", pair: ["bakar", "gerak"], name: "Badai Api", desc: "Apinya loncat ke musuh lain di sekitarnya.", hint: "Bara yang didorong-dorong nyampe ke mana-mana." },
  { id: "lahar", blast: "meteor", pair: ["bakar", "kuat"], name: "Lahar", desc: "Pukulan ke-3 ninggalin lahar di tanah.", hint: "Pukulan berat dari yang badannya panas, tanahnya ikut meleleh." },
  { id: "arwah-api", blast: "arwah", pair: ["bakar", "gaib"], name: "Api Arwah", desc: "Musuh yang tumbang meledak dan kena temennya.", hint: "Yang ngebakar ketemu yang ngerti urusan arwah." },
  { id: "beku", blast: "beku", pair: ["sebar", "beku"], name: "Beku Total", desc: "Pukulan ke-4 ngebekuin musuhnya.", hint: "Dinginnya disebar sampai nggak ada yang bisa gerak." },
  { id: "petir", blast: "petir", pair: ["sebar", "gerak"], name: "Petir Berantai", desc: "Pukulan ke-2 nyetrum dua musuh lain.", hint: "Serangannya kena banyak, geraknya cepet. Nyetrum!" },
  { id: "lumpur", blast: "ombak", pair: ["sebar", "kuat"], name: "Lumpur Isap", desc: "Pukulan ke-3 bikin kubangan yang nahan langkah.", hint: "Yang nyiprat dan yang berat, tanahnya jadi becek." },
  { id: "berkah", blast: "arwah", pair: ["sebar", "gaib"], name: "Air Berkah", desc: "Tiap kena, temen yang paling luka ikut sembuh.", hint: "Khasiatnya disebar, temen lu ikut kebagian." },
  { id: "badai-salju", blast: "beku", pair: ["beku", "gerak"], name: "Badai Salju", desc: "Pukulan ke-3 bikin semua musuh sebaris kedinginan.", hint: "Dingin yang dibawa lari." },
  { id: "bongkah", blast: "meteor", pair: ["beku", "kuat"], name: "Bongkah Es", desc: "Pukulan ke-4 nimpuk sampai musuhnya pingsan.", hint: "Dingin, keras, dan berat." },
  { id: "rapuh", blast: "laser", pair: ["beku", "gaib"], name: "Kutukan Rapuh", desc: "Musuh yang kena jadi gampang luka 3 detik.", hint: "Dinginnya sampai ke tulang, terus dikutuk." },
  { id: "pasir", blast: "ombak", pair: ["gerak", "kuat"], name: "Badai Pasir", desc: "Pukulan ke-4 ngedorong musuh sebaris mundur.", hint: "Yang berat ngedorong rame-rame, debunya terbang." },
  { id: "gema", blast: "laser", pair: ["gerak", "gaib"], name: "Gema Gaib", desc: "Tiap serangan bergaung, kena dua kali.", hint: "Geraknya cepet, tapi bayangannya ikut mukul." },
  { id: "batu", blast: "gempa", pair: ["kuat", "gaib"], name: "Arca Penjaga", desc: "Badannya sekeras batu, yang mukul ikut luka.", hint: "Badan keras yang ada penunggunya." },
];

export const reactionBetween = (a: SkillType, b: SkillType): Reaction | null => REACTIONS.find(({ pair: [x, y] }) => (x === a && y === b) || (x === b && y === a)) ?? null;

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
  secret("penjaga", "sahur", ["bedug", "hansip"], "Ronda Sahur", "alot", "Yang jaga malem ditemenin yang suka bangunin orang."),
  secret("penjaga", "angon", ["emak", "kebo"], "Emak Angon", "alot", "Galaknya sama, yang satu punya tanduk.", ["sapu"]),
  secret("penjaga", "gatotkaca", ["dalang", "garuda"], "Gatotkaca", "kuat", "Dalang nyeritain ksatria yang bisa terbang.", ["jitu"]),
  secret("penjaga", "layang-petasan", ["layangan", "mercon"], "Layangan Petasan", "jebak", "Mainan sore yang dikasih sumbu.", ["kuah"]),
  secret("penjaga", "anak-ajaib", ["bocah", "sumpit"], "Anak Ajaib", "cepat", "Dua tukang nembak, dari kecil udah niat."),
  secret("penjaga", "pasar-malam", ["bakso", "sate"], "Pasar Malam", "alot", "Gerobak ketemu gerobak.", ["bara"]),
  secret("penjaga", "jaka-kebo", ["silat", "kebo"], "Jaka Kebo", "alot", "Pendekar desa sama sahabatnya yang bertanduk."),
  secret("penjaga", "takbiran", ["bedug", "ustaz"], "Malam Takbiran", "kuat", "Yang satu nabuh, yang satu ngaji.", ["sembuh"]),
  secret("penjaga", "siskamling", ["hansip", "pakrt"], "Siskamling", "alot", "Yang ngatur jadwal sama yang jaga pos.", ["kentongan"]),
  secret("penjaga", "arisan", ["emak", "jamu"], "Emak Arisan", "deres", "Ngumpul, minum jamu, duit muter."),
  secret("penjaga", "ronin-maung", ["maung", "samurai"], "Ronin Maung", "cepat", "Pedang dari sakura, belang dari hutan.", ["tebas"]),
  secret("penjaga", "yokozuna", ["sumo", "kebo"], "Yokozuna Bule", "alot", "Dua yang paling nggak bisa digeser."),
  secret("penjaga", "ninja-angin", ["layangan", "ninja"], "Ninja Angin", "cepat", "Yang lompat tinggi nebeng benang.", ["kelit"]),
  secret("penjaga", "madu-racun", ["alkemis", "tawon"], "Madu Racun", "jebak", "Orang lab iseng main sama sarang."),
  secret("penjaga", "penakluk-naga", ["ksatria", "naga"], "Penakluk Naga", "kuat", "Zirah besi akhirnya temenan sama yang harusnya diburu.", ["sapu"]),
  secret("penjaga", "nelayan", ["dawet", "jaring"], "Nelayan Kampung", "jebak", "Jualan es, sambil nebar jala.", ["dingin"]),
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
  secret("hantu", "jaga-malam", ["kunti", "suster"], "Jaga Malam", "kuat", "Dua penghuni rumah sakit tua.", ["jerit"]),
  secret("hantu", "keramat", ["babi", "celeng"], "Celeng Keramat", "deres", "Dua-duanya babi, satunya ngepet."),
  secret("hantu", "kiriman", ["gagak", "paku"], "Kiriman Santet", "jebak", "Dianter lewat udara, tengah malem."),
  secret("hantu", "mandi-kembang", ["gayung", "sundel"], "Mandi Kembang", "cepat", "Yang bawa air, yang rambutnya perlu dikeramas.", ["isap"]),
  secret("hantu", "guling-raksasa", ["gende", "pocong"], "Guling Raksasa", "alot", "Yang gede meluk yang dibungkus."),
  secret("hantu", "komplotan", ["babi", "tuyul"], "Komplotan Duit", "deres", "Dua spesialis duit orang.", ["nyolong"]),
  secret("hantu", "ibu-malam", ["kunti", "wewe"], "Ibu-Ibu Malam", "alot", "Ngerumpinya jam dua pagi.", ["sembuh"]),
  secret("hantu", "sumur-api", ["banas", "sumur"], "Sumur Api", "jebak", "Ada yang nyala di dasar sumur.", ["bara"]),
  secret("hantu", "shift-malam", ["sundel", "suster"], "Shift Malam", "cepat", "Dua yang kerjanya lewat tengah malem."),
  secret("hantu", "alas-roban", ["celeng", "gende"], "Penguasa Alas", "kuat", "Penghuni hutan yang paling galak.", ["amuk"]),
  secret("hantu", "ratu-gagak", ["gagak", "penyihir"], "Ratu Gagak", "kuat", "Topi lancip butuh temen berbulu item."),
  secret("hantu", "anjing-kubur", ["serigala", "tengkorak"], "Anjing Kubur", "cepat", "Yang doyan tulang ketemu tulang."),
  secret("hantu", "badai-arwah", ["halimun", "yuki"], "Badai Arwah", "kuat", "Kabut ketemu salju.", ["dingin"]),
  secret("hantu", "mandi-tengah-malam", ["gayung", "kappa"], "Mandi Tengah Malam", "alot", "Gayung sama penghuni air.", ["kuah"]),
  secret("hantu", "dua-kepala", ["kuyang", "leak"], "Dua Kepala", "kuat", "Yang terbang sama yang lidahnya panjang.", ["tembus"]),
  secret("hantu", "santet-kubur", ["kubur", "paku"], "Santet Kubur", "jebak", "Paku dulu, tanahnya nyusul."),
  { side: "hantu", id: "kiamat-kubur", need: ["banas", "kubur", "siluman"], name: "Kiamat Kubur", gift: "kuat", extra: [], nuke: true, hint: "Kepala api, naga, dan lubang tanpa dasar. Abis itu sepi." },
];

/** nomor resep di buku; ini juga yang disimpen di profil */
export type RecipeId = string;
export const secretsOf = (side: Side): readonly Secret[] => SECRETS.filter((r) => r.side === side);
export const RECIPE_IDS: readonly RecipeId[] = [...REACTIONS.map((r) => r.id), ...SECRETS.map((r) => r.id)];
export const isRecipe = (value: unknown): value is RecipeId => typeof value === "string" && RECIPE_IDS.includes(value);

export interface Mix {
  reaction: Reaction | null;
  /** 1 = pas-pasan; naik kalau dua jenis skillnya sama-sama banyak */
  force: number;
  secrets: readonly Secret[];
}

/** Hasil racikan dari semua isi satu badan (termasuk tunggangan), urut dari yang pertama. */
export function mixOf(parts: readonly GuardKind[]): Mix {
  const count = new Map<SkillType, number>();
  for (const part of parts) count.set(typeOf(part), (count.get(typeOf(part)) ?? 0) + 1);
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
