import type { Origin, Side, SkillKind, UnitKind } from "./types.ts";
import { isProducer, isShopKind, type Ranks, type ShopKind } from "./adventure/guards.ts";
import { addBrews, parseBrews } from "./adventure/brews.ts";
import { discover, type Discovery, isRecipe, type RecipeId } from "./adventure/recipes.ts";
import { finish, landsBeaten, newSaga, parseSaga, type Prize, type Saga, type Stars } from "./adventure/saga.ts";
import { isUnitKind, PRICE, ROSTER, SKILL_KINDS, STARTERS, UNITS } from "./units.ts";

export const STARS_PER_LEVEL = 3;
export const LEVELS_PER_WORLD = 3;
export const SKILL_SLOTS = 3;

export interface World {
  id: Origin;
  name: string;
  /** mulai kebuka di level ini */
  from: number;
}

export const WORLDS: readonly [World, ...World[]] = [
  { id: "nusantara", name: "Kampung Nusantara", from: 1 },
  { id: "jepang", name: "Negeri Yokai", from: 1 + LEVELS_PER_WORLD },
  { id: "eropa", name: "Kastil Eropa", from: 1 + LEVELS_PER_WORLD * 2 },
];

export function worldOf(level: number): World {
  return [...WORLDS].reverse().find((w) => level >= w.from) ?? WORLDS[0];
}

export interface Profile {
  level: number;
  stars: number;
  /** level tertinggi yang pernah dicapai; nentuin karakter mana yang boleh dibeli */
  best: number;
  points: number;
  /** karakter yang udah dibeli, dua kubu jadi satu */
  owned: readonly UnitKind[];
  /** level upgrade tiap karakter; yang nggak ada = level 1 */
  ranks: Ranks;
  skills: readonly SkillKind[];
  /** bintang mode adventure */
  saga: Saga;
  /** resep fusion yang udah pernah ketemu */
  recipes: readonly RecipeId[];
  /** racikan terkuat bikinan sendiri, bentuknya kode */
  brews: readonly string[];
  /** racikan temen yang disimpen buat dicoba */
  saved: readonly string[];
  /** slot kartu petualangan tambahan yang udah dibeli */
  slots: number;
}

export function newProfile(): Profile {
  return { level: 1, stars: 0, best: 1, points: 0, owned: [], ranks: {}, skills: ["beku", "tameng", "meteor"], saga: newSaga(), recipes: [], brews: [], saved: [], slots: 0 };
}

export interface Report {
  profile: Profile;
  stars: number;
  points: number;
  /** 1 naik level, -1 turun level */
  level: number;
  /** dunia yang baru pertama kali kebuka */
  unlocked: World | null;
}

/** Hitung hadiah dan hukuman satu pertandingan. `perfect` = menang tanpa kehilangan nyawa. */
export function settle(profile: Profile, won: boolean, perfect: boolean): Report {
  let { level, stars } = profile;
  const gain = won ? (perfect ? 2 : 1) : -1;
  const total = (p: { level: number; stars: number }): number => (p.level - 1) * STARS_PER_LEVEL + p.stars;
  const points = won ? 100 + 20 * (level - 1) : 30;
  stars += gain;
  if (stars >= STARS_PER_LEVEL) {
    level += 1;
    stars -= STARS_PER_LEVEL;
  } else if (stars < 0) {
    if (level > 1) {
      level -= 1;
      stars = STARS_PER_LEVEL - 1;
    } else stars = 0;
  }
  const best = Math.max(profile.best, level);
  const unlocked = worldOf(best) === worldOf(profile.best) ? null : worldOf(best);
  return {
    profile: { ...profile, level, stars, best, points: profile.points + points },
    // perubahan yang beneran kejadian: di dasar level 1 nggak ada yang ilang
    stars: total({ level, stars }) - total(profile),
    points,
    level: level - profile.level,
    unlocked,
  };
}

/**
 * Hasil satu level adventure. Poinnya masuk ke dompet yang sama, dan ngalahin bos satu dunia
 * ikut ngebuka karakter dunia berikutnya di toko.
 */
export function settleSaga(profile: Profile, side: Side, index: number, stars: Stars): { profile: Profile; prize: Prize; opened: World | null } {
  const prize = finish(profile.saga, side, index, stars);
  const reached = WORLDS[Math.min(WORLDS.length - 1, landsBeaten(prize.saga))] ?? WORLDS[0];
  const best = Math.max(profile.best, reached.from);
  return {
    profile: { ...profile, saga: prize.saga, points: profile.points + prize.points, best },
    prize,
    opened: worldOf(best) === worldOf(profile.best) ? null : worldOf(best),
  };
}

/** Resep yang baru ketemu dicatet saat itu juga, walau levelnya nanti kalah. */
export function settleRecipes(profile: Profile, found: readonly RecipeId[]): { profile: Profile; news: Discovery } {
  const news = discover(profile.recipes, found);
  return { profile: news.fresh.length === 0 ? profile : { ...profile, recipes: news.recipes, points: profile.points + news.points }, news };
}

/** Racikan dari lapangan masuk buku; yang disimpen cuma yang paling kuat. */
export function noteBrews(profile: Profile, codes: readonly string[]): Profile {
  const brews = addBrews(profile.brews, codes);
  return brews.length === profile.brews.length && brews.every((c, i) => c === profile.brews[i]) ? profile : { ...profile, brews };
}
export const saveBrew = (profile: Profile, code: string): Profile => ({ ...profile, saved: addBrews(profile.saved, [code]) });
export const dropBrew = (profile: Profile, code: string): Profile => ({ ...profile, saved: profile.saved.filter((c) => c !== code) });

/** Keluar di tengah pertandingan: bintang ilang kayak kalah, tanpa poin (biar nggak bisa ditambang). */
export function forfeit(profile: Profile): Profile {
  return { ...settle(profile, false, false).profile, points: profile.points };
}

/** harga slot kartu ke-1, 2, 3; beli pake poin game */
export const SLOT_PRICES = [800, 1600, 3000] as const;
export const slotPrice = (profile: Profile): number | null => SLOT_PRICES[profile.slots] ?? null;
export function buySlot(profile: Profile): Profile | null {
  const price = slotPrice(profile);
  return price === null || profile.points < price ? null : { ...profile, points: profile.points - price, slots: profile.slots + 1 };
}

export const MAX_RANK = 5;
/** harga naik ke level berikutnya = level sekarang kali segini */
const UPGRADE_STEP = 150;

export const rankOf = (profile: Profile, kind: ShopKind): number => profile.ranks[kind] ?? 1;
export const upgradeCost = (rank: number): number => rank * UPGRADE_STEP;

export type UpgradeState = "belum-punya" | "mentok" | "kurang" | "bisa";

export function upgradeState(profile: Profile, kind: ShopKind): UpgradeState {
  // penghasil power udah punya dari awal
  if (!isProducer(kind) && !UNITS[kind].starter && !profile.owned.includes(kind)) return "belum-punya";
  const rank = rankOf(profile, kind);
  if (rank >= MAX_RANK) return "mentok";
  return profile.points >= upgradeCost(rank) ? "bisa" : "kurang";
}

export function upgrade(profile: Profile, kind: ShopKind): Profile | null {
  if (upgradeState(profile, kind) !== "bisa") return null;
  const rank = rankOf(profile, kind);
  return { ...profile, points: profile.points - upgradeCost(rank), ranks: { ...profile.ranks, [kind]: rank + 1 } };
}

/** Seberapa galak lawan di level ini. `rank` = level upgrade semua bidak bot. */
export function difficulty(level: number): { might: number; rank: number; fusionChance: number; think: number } {
  return {
    rank: Math.min(MAX_RANK, 1 + Math.floor((level - 1) / 4)),
    might: Math.min(1.35, 0.83 + 0.02 * (level - 1)),
    fusionChance: Math.min(0.75, 0.1 + 0.06 * (level - 1)),
    think: Math.max(1.2, 3.2 - 0.18 * (level - 1)),
  };
}

/** Karakter yang dipake bot: penghuni dunia tempat pemain lagi main. */
export function enemyPool(side: Side, level: number): readonly UnitKind[] {
  const { id } = worldOf(level);
  return ROSTER[side].filter((k) => UNITS[k].origin === id);
}

/** Karakter yang bisa dipasang pemain. */
export function benchOf(profile: Profile, side: Side): readonly UnitKind[] {
  return ROSTER[side].filter((k) => UNITS[k].starter || profile.owned.includes(k));
}

export type ShopState = "punya" | "terkunci" | "kurang" | "bisa";

export function priceOf(kind: UnitKind): number {
  return UNITS[kind].starter ? 0 : PRICE[UNITS[kind].origin];
}

export function unlockLevel(kind: UnitKind): number {
  return WORLDS.find((w) => w.id === UNITS[kind].origin)?.from ?? 1;
}

export function shopState(profile: Profile, kind: UnitKind): ShopState {
  if (UNITS[kind].starter || profile.owned.includes(kind)) return "punya";
  if (profile.best < unlockLevel(kind)) return "terkunci";
  return profile.points >= priceOf(kind) ? "bisa" : "kurang";
}

export function buy(profile: Profile, kind: UnitKind): Profile | null {
  if (shopState(profile, kind) !== "bisa") return null;
  return { ...profile, points: profile.points - priceOf(kind), owned: [...profile.owned, kind] };
}

/** Pasang atau copot satu jurus; paling banyak `SKILL_SLOTS`. */
export function toggleSkill(profile: Profile, kind: SkillKind): Profile {
  if (profile.skills.includes(kind)) return { ...profile, skills: profile.skills.filter((s) => s !== kind) };
  if (profile.skills.length >= SKILL_SLOTS) return profile;
  return { ...profile, skills: [...profile.skills, kind] };
}

const isSkill = (value: unknown): value is SkillKind => SKILL_KINDS.some((s) => s === value);

const whole = (value: unknown, min: number): value is number => typeof value === "number" && Number.isInteger(value) && value >= min;

export function parseRanks(value: unknown): Profile["ranks"] {
  if (typeof value !== "object" || value === null) return {};
  const ranks: Profile["ranks"] = {};
  for (const [kind, rank] of Object.entries(value)) {
    if (isShopKind(kind) && whole(rank, 2)) ranks[kind] = Math.min(MAX_RANK, rank);
  }
  return ranks;
}

/** Cek data profil yang disimpen sebelum dipake lagi. */
export function parseProfile(value: unknown): Profile | null {
  if (typeof value !== "object" || value === null) return null;
  if (!("level" in value) || !("stars" in value) || !("best" in value) || !("points" in value)) return null;
  const { level, stars, best, points } = value;
  if (!whole(level, 1) || !whole(stars, 0) || stars >= STARS_PER_LEVEL || !whole(best, level) || !whole(points, 0)) return null;
  const owned = "owned" in value && Array.isArray(value.owned) ? value.owned.filter(isUnitKind).filter((k) => !STARTERS[UNITS[k].side].includes(k)) : [];
  const picked = "skills" in value && Array.isArray(value.skills) ? [...new Set(value.skills.filter(isSkill))].slice(0, SKILL_SLOTS) : [];
  const ranks = "ranks" in value ? parseRanks(value.ranks) : {};
  return {
    level, stars, best, points, ranks,
    slots: "slots" in value && whole(value.slots, 0) ? Math.min(SLOT_PRICES.length, value.slots) : 0,
    saga: "saga" in value ? parseSaga(value.saga) : newSaga(),
    recipes: "recipes" in value && Array.isArray(value.recipes) ? [...new Set(value.recipes.filter(isRecipe))] : [],
    brews: "brews" in value ? parseBrews(value.brews) : [],
    saved: "saved" in value ? parseBrews(value.saved) : [],
    owned: [...new Set(owned)],
    skills: picked.length === SKILL_SLOTS ? picked : newProfile().skills,
  };
}

/** Jurus yang dibawa bot: di dunia pertama tiga jurus dasar, sesudahnya acak. */
export function enemySkills(level: number, random: () => number): readonly SkillKind[] {
  if (worldOf(level).id === "nusantara") return newProfile().skills;
  const pool = [...SKILL_KINDS];
  return Array.from({ length: SKILL_SLOTS }, () => pool.splice(Math.floor(random() * pool.length), 1)[0] ?? "meteor");
}

/** Hal yang dikunci selama satu pertandingan, biar nggak berubah di tengah jalan. */
export interface Game {
  level: number;
  /** jurus yang dibawa pemain */
  skills: readonly SkillKind[];
  foeSkills: readonly SkillKind[];
}

export function newGame(profile: Profile, random: () => number): Game {
  return { level: profile.level, skills: profile.skills, foeSkills: enemySkills(profile.level, random) };
}

export function parseGame(value: unknown): Game | null {
  if (typeof value !== "object" || value === null || !("level" in value) || !("skills" in value) || !("foeSkills" in value)) return null;
  const { level, skills, foeSkills } = value;
  if (!whole(level, 1) || !Array.isArray(skills) || !Array.isArray(foeSkills)) return null;
  const mine = skills.filter(isSkill);
  const theirs = foeSkills.filter(isSkill);
  return mine.length === SKILL_SLOTS && theirs.length === SKILL_SLOTS ? { level, skills: mine, foeSkills: theirs } : null;
}
