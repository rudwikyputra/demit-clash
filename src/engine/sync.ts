/** Nyocokin kemajuan di HP sama yang di akun, biar nggak ada yang ketimpa data lama. */
import { addBrews } from "./adventure/brews.ts";
import { isShopKind } from "./adventure/guards.ts";
import { mergeSaga } from "./adventure/saga.ts";
import { newProfile, priceOf, type Profile, SLOT_PRICES, upgradeCost } from "./progress.ts";

export interface Saved {
  profile: Profile;
  /** kapan terakhir berubah; 0 = belum pernah diubah */
  updated: number;
  /** `updated` versi akun yang jadi dasar salinan ini; 0 = belum pernah nyambung */
  base: number;
}

export const emptySave = (): Saved => ({ profile: newProfile(), updated: 0, base: 0 });

function higher(mine: Profile["ranks"], theirs: Profile["ranks"]): Profile["ranks"] {
  const out: Profile["ranks"] = { ...theirs };
  for (const [kind, rank] of Object.entries(mine)) {
    if (isShopKind(kind)) out[kind] = Math.max(rank, out[kind] ?? 1);
  }
  return out;
}

/** Total poin yang udah kepake buat karakter, upgrade, dan slot kartu. */
function spent(profile: Pick<Profile, "owned" | "ranks" | "slots">): number {
  let total = profile.owned.reduce((sum, kind) => sum + priceOf(kind), 0);
  for (let i = 0; i < profile.slots; i++) total += SLOT_PRICES[i] ?? 0;
  for (const rank of Object.values(profile.ranks)) {
    for (let r = 1; r < rank; r++) total += upgradeCost(r);
  }
  return total;
}

/** Dua-duanya berubah sendiri-sendiri: ambil yang paling maju, barang belian digabung. */
function merge(mine: Profile, theirs: Profile): Profile {
  const ahead = mine.level > theirs.level || (mine.level === theirs.level && mine.stars >= theirs.stars) ? mine : theirs;
  const owned = [...new Set([...theirs.owned, ...mine.owned])];
  const ranks = higher(mine.ranks, theirs.ranks);
  const slots = Math.max(mine.slots, theirs.slots);
  // poin = pendapatan terbanyak dikurangi semua belanjaan gabungan, biar yang udah dipake nggak balik
  const earned = Math.max(mine.points + spent(mine), theirs.points + spent(theirs));
  return {
    level: ahead.level,
    stars: ahead.stars,
    best: Math.max(mine.best, theirs.best),
    points: Math.max(0, earned - spent({ owned, ranks, slots })),
    owned,
    ranks,
    skills: mine.skills,
    saga: mergeSaga(mine.saga, theirs.saga),
    recipes: [...new Set([...theirs.recipes, ...mine.recipes])],
    brews: addBrews(theirs.brews, mine.brews),
    saved: addBrews(theirs.saved, mine.saved),
    slots,
  };
}

/** `next` = salinan yang harus dipake sekarang; `push` = perlu dikirim ke akun. */
export function reconcile(local: Saved, remote: Saved | null, now: number): { next: Saved; push: boolean } {
  if (!remote) return { next: local, push: local.updated > 0 };
  // akun belum berubah sejak terakhir diliat
  if (remote.updated === local.base) return { next: local, push: local.updated !== local.base };
  // di HP nggak ada perubahan baru: pake punya akun
  if (local.updated === local.base) return { next: { ...remote, base: remote.updated }, push: false };
  const updated = Math.max(now, remote.updated + 1, local.updated + 1);
  return { next: { profile: merge(local.profile, remote.profile), updated, base: remote.updated }, push: true };
}
