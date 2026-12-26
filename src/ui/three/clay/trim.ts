/** Atribut mana yang dipasang di karakter level sekian dan evolusi sekian. Dipisah dari pahatannya biar pahatan nggak ikut ke game. */
import type { SkillType } from "../../../engine/adventure/recipes.ts";
import type { Side } from "../../../engine/types.ts";

export const PIECES = ["selempang", "bahu", "jubah", "permata", "serpih", "sayap", "lingkar"] as const;
export type Piece = (typeof PIECES)[number];

/** Nama di file model, misalnya "~sayap-hantu". */
export const pieceName = (piece: Piece, side: Side): string => `~${piece}-${side}`;

/** Level nambah perlengkapan di badan; evolusi fusion nambah cahaya dan sayap di punggung. */
export function trimFor(side: Side, rank: number, tier = 0): readonly string[] {
  const level = Math.round(rank);
  const pieces: Piece[] = [];
  if (level >= 2) pieces.push("selempang");
  if (level >= 3) pieces.push("bahu");
  if (level >= 4) pieces.push("jubah");
  if (level >= 5) pieces.push("permata");
  if (tier === 1) pieces.push("serpih");
  if (tier >= 2) pieces.push("sayap");
  if (tier >= 3) pieces.push("lingkar");
  return pieces.map((piece) => pieceName(piece, side));
}

/** Badan ikut gede dikit tiap naik. */
export const growth = (rank: number, fusions = 0): number => (1 + 0.035 * (Math.round(rank) - 1)) * (fusions > 0 ? 1.07 + 0.028 * fusions : 1);

/**
 * Wujud per jenis skill bahan fusion: warna baju dan atribut yang tumbuh di badan.
 * `main` warna utama, `light` yang nyala, `dark` bayangannya.
 */
export const ELEMENTS: Record<SkillType, { main: string; light: string; dark: string }> = {
  bakar: { main: "#ff5a14", light: "#ffd23a", dark: "#a81e0a" },
  sebar: { main: "#1f86f0", light: "#bfe8ff", dark: "#0e4a8a" },
  beku: { main: "#6fd6f5", light: "#f4feff", dark: "#2a6f9e" },
  gerak: { main: "#2fc25a", light: "#d6ff8a", dark: "#14662c" },
  kuat: { main: "#b07a3c", light: "#ffd27a", dark: "#5e3a1c" },
  gaib: { main: "#9a3df0", light: "#f0c0ff", dark: "#3a1270" },
};

/** mahkota di kepala, zirah di bahu dan tangan, sayap di punggung, pusaran gantiin kaki, bola yang ngelilingin */
export const ASPECTS = ["mahkota", "zirah", "sayap", "pusaran", "orbit"] as const;
export type Aspect = (typeof ASPECTS)[number];
export const aspectName = (aspect: Aspect, element: SkillType): string => `~${aspect}-${element}`;

/** Tampilan satu karakter di luar jenisnya. */
export interface Dress {
  /** bahan fusion yang ciri khasnya ikut nempel */
  mates: readonly string[];
  rank: number;
  tier: number;
  fusions: number;
  /** jenis skill bahan yang paling banyak, dan yang kedua */
  element?: SkillType | null;
  second?: SkillType | null;
  /** karakter yang badannya dipinjem; kepalanya tetep punya yang asli */
  donor?: string | null;
  /** tunggangan yang udah dilebur ke tunggangan ini: kepalanya ikut nongol */
  heads?: readonly string[];
  /** tinggi punggung, buat naro sayap di badan tunggangan */
  back?: number;
  /** lagi nunggang, jadi kakinya nggak boleh diilangin */
  riding?: boolean;
  /** tanda khas resep bernama: atribut dan warna yang nggak dipunya fusion biasa */
  signature?: { aspect: Aspect; element: SkillType };
  /** potongan tambahan yang langsung ditempel, buat jebakan dan penguat gabungan */
  extra?: readonly string[];
}

export const PLAIN: Dress = { mates: [], rank: 1, tier: 0, fusions: 0 };
/** fusion di mode duel cuma sekali, tapi harus langsung keliatan */
export const duelDress = (mate: string | null, rank: number): Dress => (mate ? { mates: [mate], rank, tier: 1, fusions: 3 } : { ...PLAIN, rank });

/**
 * Daftar yang dipasang ke badan `kind`. Selain nama potongan biasa, ada perintah:
 * `=limbs:x` / `=body:x` pinjem tangan-kaki / seluruh badan x, `+head:x:i` kepala tambahan,
 * `@y,z,skala:x` potongan yang digeser, `-legs` kaki dicopot, `!tint:jenis:tingkat` ganti warna baju.
 */
export function gearFor(kind: string, side: Side, dress: Dress): readonly string[] {
  const { element, donor, tier, fusions } = dress;
  const gear: string[] = dress.mates.map((mate) => (mate === kind ? "crown" : mate));
  if (dress.extra) return [...gear, ...dress.extra];
  if (dress.heads) {
    // tunggangan gabungan: kepalanya nambah, punggungnya tumbuh sayap, badannya ganti warna
    const count = dress.heads.length;
    dress.heads.slice(-2).forEach((head, i) => gear.push(`+head:${head}:${i}`));
    if (element && count > 0) {
      gear.push(`@${((dress.back ?? 0.55) - 0.72).toFixed(2)},-0.08,${count >= 2 ? "1.45" : "1.15"}:${aspectName("sayap", element)}`);
      // satu gabungan warnanya masih asli, biar dua hewannya kebaca; dari dua baru ganti bulu
      if (count >= 2) gear.push(`!tint:${element}:${Math.min(3, count)}`);
      if (count >= 3) gear.push(`@0.1,0,1.2:${aspectName("orbit", element)}`);
    }
    return gear;
  }
  gear.push(...trimFor(side, dress.rank, element ? 0 : tier));
  const { signature } = dress;
  const mark = signature ? [aspectName(signature.aspect, signature.element), `!tint:${signature.element}:2`] : [];
  if (donor) {
    gear.push(`=${tier >= 1 ? "body" : "limbs"}:${donor}`);
    // barang bawaan aslinya tetep dibawa, biar masih kenal siapa orangnya
    if (tier >= 1) gear.push(kind);
  }
  if (!element) return [...gear, ...mark];
  if (tier >= 1) gear.push(aspectName("mahkota", element));
  if (tier >= 2) gear.push(aspectName("zirah", element), aspectName("sayap", element), `!tint:${element}:${tier}`);
  if (tier >= 3) {
    gear.push(pieceName("lingkar", side));
    if (!dress.riding) gear.push("-legs", aspectName("pusaran", element));
  }
  if (fusions >= 8) gear.push(`@-0.16,-0.02,0.95:${aspectName("sayap", dress.second ?? element)}`, aspectName("orbit", dress.second ?? element));
  // warnanya punya resep menang dari warna evolusi biasa
  return [...new Set(mark.length > 0 ? [...gear.filter((piece) => !piece.startsWith("!tint")), ...mark] : gear)];
}
