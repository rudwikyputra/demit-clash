/**
 * Racikan pemain: badan hasil fusion yang dicatet di buku, dikasih nilai, dan bisa dibagiin jadi kode pendek.
 * Kodenya cuma isi bahan dan jurusnya, jadi siapa aja yang buka ngitung nama dan nilainya sendiri.
 */
import { type GuardKind, guardSpec, type GuardSpec, BOOST, isBoost, isMount, isTrap, makersIn, MAX_FUSION, merge, type MountKind, partsOf, sideOf, tile, type Tile } from "./guards.ts";
import { castOf } from "./blasts.ts";
import { typeOf, type Pick } from "./recipes.ts";

/** Satu huruf per bahan. Urutannya nggak boleh diubah (kode lama rusak); yang baru ditambah di belakang. */
const KINDS: readonly GuardKind[] = [
  "hansip", "bocah", "emak", "ustaz", "bakso", "silat", "pakrt", "sate", "samurai", "ninja", "miko", "sumo", "ksatria", "pemanah", "alkemis", "pemburu",
  "pocong", "tuyul", "kunti", "gende", "banas", "sundel", "wewe", "babi", "oni", "kitsune", "yuki", "kappa", "vampir", "serigala", "penyihir", "tengkorak",
  "jamu", "jenglot", "tombak", "leak", "pisang", "mercon", "akar", "kubur", "maung", "naga", "buaya", "siluman",
  "sumpit", "dawet", "dalang", "obor", "gong", "jerangkong", "halimun", "kuyang", "menyan", "cermin",
  "bedug", "suster", "layangan", "gayung", "jaring", "tawon", "sumur", "paku", "kebo", "garuda", "celeng", "gagak",
];
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const HEAD = "DC";
const letter = (kind: GuardKind): string => LETTERS[KINDS.indexOf(kind)] ?? "";
const check = (body: string): string => LETTERS[[...body].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) % LETTERS.length] ?? "A";

/** Bahannya diurutin, jadi racikan yang isinya sama kodenya juga sama walau urutan bikinnya beda. */
export function encodeBrew(t: Tile): string {
  const sorted = (kinds: readonly GuardKind[]): string => kinds.map(letter).sort().join("");
  const body = `${letter(t.kind)}${sorted(t.recipe)}${t.mount ? `-${letter(t.mount)}${sorted(t.herd)}` : ""}${t.picks.length > 0 ? `.${t.picks.join("")}` : ""}`;
  return `${HEAD}${body}${check(body)}`;
}

/** null = kodenya salah ketik atau isinya nggak mungkin dibikin. */
export function decodeBrew(code: string): Tile | null {
  const text = code.trim();
  const body = text.slice(HEAD.length, -1);
  if (!text.startsWith(HEAD) || body.length < 2 || body.length > MAX_FUSION + 8 || check(body) !== text.at(-1)) return null;
  const found = /^([A-Za-z2-9]+)(?:-([A-Za-z2-9]+))?(?:\.([01]{1,3}))?$/.exec(body);
  if (!found) return null;
  const read = (part: string | undefined): GuardKind[] | null => {
    const kinds = [...(part ?? "")].map((c) => KINDS[LETTERS.indexOf(c)]);
    return kinds.every((k) => k !== undefined) ? kinds.flatMap((k) => k ?? []) : null;
  };
  const body1 = read(found[1]);
  const steeds = read(found[2]);
  const [kind, ...recipe] = body1 ?? [];
  if (!kind || !steeds) return null;
  const [mount, ...herd] = steeds.filter(isMount);
  const parts = [kind, ...recipe, ...steeds];
  if (!steeds.every(isMount) || (mount && isMount(kind)) || recipe.length + herd.length > MAX_FUSION || parts.some((k) => sideOf(k) !== sideOf(kind))) return null;
  const { tier } = guardSpec(kind, recipe);
  const picks = [...(found[3] ?? "")].map((c): Pick => (c === "1" ? 1 : 0));
  return picks.length > tier ? null : { kind, recipe, mount: mount ?? null, herd, picks };
}

export const steedsOf = (t: Tile): readonly MountKind[] => (t.mount ? [t.mount, ...t.herd] : []);
export const specOfTile = (t: Tile): GuardSpec => guardSpec(t.kind, t.recipe, steedsOf(t));
export const blastOfTile = (t: Tile): ReturnType<typeof castOf> => {
  const { tier, mix } = specOfTile(t);
  return castOf([t.kind, ...t.recipe], tier, typeOf(t.kind), mix, tier >= 3 && (t.picks[2] ?? 0) === 0);
};
export const fusionsOf = (t: Tile): number => t.recipe.length + t.herd.length + (t.mount ? 1 : 0);

export interface Rating {
  serang: number;
  tahan: number;
  total: number;
}
/** Nilai kekuatan di level 1 semua, biar adil dibandingin sama punya temen. */
export function rate(t: Tile): Rating {
  const spec = specOfTile(t);
  const parts = partsOf(t);
  const traps = [t.kind, ...t.recipe].filter(isTrap).length;
  const { reaction, force } = spec.mix;
  const spread = 1 + (spec.tier >= 1 ? 0.2 : 0) + (spec.tier >= 2 && (t.picks[1] ?? 0) === 0 ? 0.35 : 0) + (spec.triple ? 0.45 : 0) + (spec.tier >= 3 ? 0.35 : 0);
  let hit = (spec.dmg / spec.cooldown) * (spec.reach > 3 ? 1.25 : 1) * spread * (reaction && reaction.id !== "batu" && reaction.id !== "berkah" ? 1 + 0.25 * force : 1);
  let body = spec.hp * (spec.abilities.includes("tebal") ? 1.3 : 1) * (reaction?.id === "batu" ? 1.35 : 1) * (t.picks[1] === 1 ? 1.4 : 1);
  if (t.mount) {
    const beast = guardSpec(t.mount, t.herd);
    hit += (beast.dmg / beast.cooldown) * 1.1;
    body += beast.hp;
  }
  // penguat di badan sendiri ikut nguatin pelurunya sendiri
  for (const k of new Set([t.kind, ...t.recipe].filter(isBoost))) hit *= BOOST[k].more + BOOST[k].copy + BOOST[k].split;
  hit += traps * 9;
  const big = blastOfTile(t);
  if (big) hit += (spec.dmg * big.power * (big.kind === "nuklir" ? 40 : 6)) / big.every;
  const bonus = 1 + 0.06 * spec.mix.secrets.length + 0.05 * makersIn(t.kind, t.recipe) + 0.004 * new Set(parts).size ** 2;
  const serang = Math.round(hit * 5 * bonus);
  const tahan = Math.round((body / 9) * bonus);
  return { serang, tahan, total: serang + tahan };
}

/** paling banyak segini yang disimpen di buku; yang paling lemah kebuang duluan */
export const BREW_SLOTS = 24;
/** racikan yang layak dicatet: minimal dua kali fusion */
export const worthNoting = (t: Tile): boolean => fusionsOf(t) >= 2;

const strongest = (codes: readonly string[]): readonly string[] =>
  [...new Set(codes)]
    .flatMap((code) => {
      const made = decodeBrew(code);
      return made ? [{ code, total: rate(made).total }] : [];
    })
    .sort((a, b) => b.total - a.total)
    .slice(0, BREW_SLOTS)
    .map((b) => b.code);

export const addBrews = (book: readonly string[], fresh: readonly string[]): readonly string[] => strongest([...book, ...fresh]);
export const parseBrews = (value: unknown): readonly string[] => (Array.isArray(value) ? strongest(value.filter((v) => typeof v === "string").slice(0, 200)) : []);

/** Dibangun ulang lewat aturan yang sama kayak di lapangan, buat mastiin racikan itu emang bisa dibikin. */
export function rebuild(t: Tile): Tile | null {
  let made: Tile | null = tile(t.kind);
  for (const kind of [...t.recipe, ...steedsOf(t)]) made = made && merge(made, kind);
  return made && { ...made, picks: t.picks };
}
