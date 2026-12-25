/**
 * Nyimpen kemajuan pemain (level, poin, karakter, jurus) dan pertandingan yang
 * belum kelar. Disimpen di HP; kalau halamannya jalan di Claude, kemajuan juga
 * disalin ke penyimpanan pribadi akun pemain biar nggak ilang waktu ganti HP.
 */
import { parseProfile, type Profile } from "../engine/progress.ts";
import { emptySave, reconcile, type Saved } from "../engine/sync.ts";

const KEY = "hantu-profil";
const MATCH_KEY = "hantu-tanding";
const RETRIES = 3;
const RETRY_MS = 15000;

interface CloudSnapshot {
  exists: boolean;
  data(): unknown;
  metadata?: { fromCache?: boolean };
}

interface CloudDoc {
  get(): Promise<CloudSnapshot>;
  set(value: object): Promise<unknown>;
}

interface Hot {
  data?: unknown;
  snapshot?: (get: () => object | null) => void;
  ready?: (start: (data: unknown) => void) => void;
}

interface Use {
  (name: "db"): Promise<{ doc(path: string): CloudDoc } | null>;
  (name: "user"): Promise<{ id(): Promise<string | null> } | null>;
}

declare global {
  interface Window {
    claude?: { hot?: Hot; use?: Use };
  }
}

function read(key: string): unknown {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    return raw;
  } catch {
    // data rusak atau penyimpanan diblokir
    return null;
  }
}

function write(key: string, value: object | null): void {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch {
    // penyimpanan diblokir: cuma tahan selama halaman kebuka
  }
}

function parseSaved(value: unknown): Saved | null {
  if (typeof value !== "object" || value === null || !("profile" in value) || !("updated" in value)) return null;
  const profile = parseProfile(value.profile);
  if (!profile || typeof value.updated !== "number") return null;
  return { profile, updated: value.updated, base: "base" in value && typeof value.base === "number" ? value.base : 0 };
}

let current: Saved = emptySave();
let cloud: CloudDoc | null = null;
let adopt: (profile: Profile) => void = () => {};
let syncing = false;
let again = false;
let failures = 0;

/** Baca akun dulu baru nulis, biar salinan lama nggak nimpa yang baru. */
async function sync(): Promise<void> {
  if (!cloud) return;
  if (syncing) {
    again = true;
    return;
  }
  syncing = true;
  try {
    do {
      again = false;
      const snapshot = await cloud.get();
      // jawaban dari cache yang bilang "kosong" belum tentu bener
      if (!snapshot.exists && snapshot.metadata?.fromCache) throw new Error("akun belum kebaca");
      const remote = snapshot.exists ? parseSaved(snapshot.data()) : null;
      // ada datanya tapi nggak kebaca (misalnya dari versi lebih baru): jangan ditimpa
      if (snapshot.exists && !remote) break;
      const before = current;
      const { next, push } = reconcile(current, remote && { ...remote, base: remote.updated }, Date.now());
      current = next;
      write(KEY, current);
      if (next.profile !== before.profile) adopt(next.profile);
      if (push) {
        const sent = current.updated;
        await cloud.set({ profile: { ...current.profile }, updated: sent });
        current = { ...current, base: sent };
        write(KEY, current);
      }
    } while (again);
    failures = 0;
  } catch {
    // offline atau ditolak: salinan di HP tetep ada, dicoba lagi
    if (failures++ < RETRIES) window.setTimeout(() => void sync(), RETRY_MS);
  }
  syncing = false;
}

export function loadProfile(): Profile {
  current = parseSaved(read(KEY)) ?? current;
  return current.profile;
}

export function saveProfile(profile: Profile): void {
  current = { profile, updated: Math.max(Date.now(), current.updated + 1), base: current.base };
  write(KEY, current);
  void sync();
}

/** Sambungin penyimpanan akun. `onChange` dipanggil kalau kemajuan berubah gara-gara isi akun. */
export async function syncProfile(onChange: (profile: Profile) => void): Promise<void> {
  adopt = onChange;
  const use = window.claude?.use;
  if (!use) return;
  try {
    const db = await use("db");
    const user = await use("user");
    const id = await user?.id();
    if (!db || !id) return;
    cloud = db.doc(`data/users/${id}/profile`);
    document.addEventListener("visibilitychange", () => void sync());
    await sync();
  } catch {
    // nggak dapet izin: pake salinan di HP
  }
}

export const loadMatch = (): unknown => read(MATCH_KEY);
export const saveMatch = (value: object | null): void => write(MATCH_KEY, value);
