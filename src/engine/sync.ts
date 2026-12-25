/** Nyocokin kemajuan di HP sama yang di akun, biar nggak ada yang ketimpa data lama. */
import { newProfile, type Profile } from "./progress.ts";
import { isUnitKind } from "./units.ts";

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
    if (isUnitKind(kind)) out[kind] = Math.max(rank, out[kind] ?? 1);
  }
  return out;
}

/** Dua-duanya berubah sendiri-sendiri: ambil yang paling maju, barang belian digabung. */
function merge(mine: Profile, theirs: Profile): Profile {
  const ahead = mine.level > theirs.level || (mine.level === theirs.level && mine.stars >= theirs.stars) ? mine : theirs;
  return {
    level: ahead.level,
    stars: ahead.stars,
    best: Math.max(mine.best, theirs.best),
    points: Math.max(mine.points, theirs.points),
    owned: [...new Set([...theirs.owned, ...mine.owned])],
    ranks: higher(mine.ranks, theirs.ranks),
    skills: mine.skills,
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
