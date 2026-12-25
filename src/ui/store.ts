/**
 * Nyimpen kemajuan pemain (level, poin, karakter, jurus). Disimpen di HP, dan
 * kalau halamannya jalan di Claude juga di penyimpanan pribadi akun pemain,
 * biar nggak ilang waktu ganti HP.
 */
import { newProfile, parseProfile, type Profile } from "../engine/progress.ts";

const KEY = "hantu-profil";

interface Saved {
  profile: Profile;
  /** kapan terakhir berubah; 0 = belum pernah disimpen */
  updated: number;
}

interface CloudDoc {
  get(): Promise<{ exists: boolean; data(): unknown }>;
  set(value: object): Promise<unknown>;
}

interface Hot {
  data?: unknown;
  snapshot?: (get: () => object | null) => void;
  ready?: (start: (data: unknown) => void) => void;
}

interface Use {
  (name: "db"): Promise<{ doc(path: string): CloudDoc } | null>;
  (name: "user"): Promise<{ id(): Promise<string> } | null>;
}

declare global {
  interface Window {
    claude?: { hot?: Hot; use?: Use };
  }
}

function parseSaved(value: unknown): Saved | null {
  if (typeof value !== "object" || value === null || !("profile" in value) || !("updated" in value)) return null;
  const profile = parseProfile(value.profile);
  return profile && typeof value.updated === "number" ? { profile, updated: value.updated } : null;
}

let current: Saved = { profile: newProfile(), updated: 0 };
let cloud: CloudDoc | null = null;
let writing = false;
let dirty = false;

function writeLocal(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // penyimpanan diblokir: kemajuan cuma tahan selama halaman kebuka
  }
}

/** Kirim ke penyimpanan akun, satu-satu biar nggak saling nimpa. */
async function writeCloud(): Promise<void> {
  if (!cloud || writing) {
    dirty = true;
    return;
  }
  writing = true;
  try {
    do {
      dirty = false;
      await cloud.set({ profile: { ...current.profile }, updated: current.updated });
    } while (dirty);
  } catch {
    // nggak kekirim: salinan di HP tetep ada, dicoba lagi di simpan berikutnya
  }
  writing = false;
}

export function loadProfile(): Profile {
  try {
    current = parseSaved(JSON.parse(localStorage.getItem(KEY) ?? "null")) ?? current;
  } catch {
    // data rusak atau diblokir: mulai dari awal
  }
  return current.profile;
}

export function saveProfile(profile: Profile): void {
  current = { profile, updated: Date.now() };
  writeLocal();
  if (cloud) void writeCloud();
}

/** Sambungin penyimpanan akun. `adopt` dipanggil kalau yang di sana lebih baru. */
export async function syncProfile(adopt: (profile: Profile) => void): Promise<void> {
  const use = window.claude?.use;
  if (!use) return;
  try {
    const db = await use("db");
    const user = await use("user");
    if (!db || !user) return;
    const doc = db.doc(`data/users/${await user.id()}/profile`);
    const snapshot = await doc.get();
    const remote = snapshot.exists ? parseSaved(snapshot.data()) : null;
    cloud = doc;
    if (remote && remote.updated > current.updated) {
      current = remote;
      writeLocal();
      adopt(current.profile);
    } else if (current.updated > 0) void writeCloud();
  } catch {
    // nggak dapet izin atau lagi offline: pake salinan di HP
  }
}
