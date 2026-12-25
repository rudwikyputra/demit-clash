/** Bentuk data satu karakter tanah liat. */
import type { Prim, Vec } from "./shapes.ts";

/** Urutan tulang; nomornya disimpen di model yang udah dipanggang, jangan diacak. */
export const BONES = ["body", "head", "eyes", "armL", "armR", "legL", "legR"] as const;
export type Bone = (typeof BONES)[number];

/** Jenis permukaan: [kasar, logam, tembus-kulit (negatif = nyala), tekstur]. */
export const SURFACES = {
  skin: [0.55, 0, 1, 0.35],
  cloth: [0.86, 0, 0, 1],
  hair: [0.6, 0.05, 0, 2.2],
  leather: [0.45, 0, 0, 0.5],
  gloss: [0.22, 0, 0, 0],
  metal: [0.3, 0.9, 0, 0],
  matte: [0.75, 0, 0, 0.25],
  glow: [0.5, 0, -1, 0],
} as const satisfies Record<string, readonly [number, number, number, number]>;

export type Material = keyof typeof SURFACES;
export const MATERIALS: readonly Material[] = ["skin", "cloth", "hair", "leather", "gloss", "metal", "matte", "glow"];

export interface Layer {
  bone: Bone;
  mat: Material;
  /** ukuran butir pahatan */
  cell: number;
  prims: readonly Prim[];
  /** detail kecil yang nggak ikut ngasih bayangan */
  loose?: boolean;
}

export interface EyeSpec {
  at: Vec;
  r: number;
  stretch: Vec;
  yaw: number;
  iris: string;
  iris2: string;
  white: string;
  pupil: number;
  /** warna kelopak; kosong = nggak pake kelopak */
  lid: string | null;
  /** seberapa kebuka kelopaknya (radian dari tengah mata) */
  open: number;
  tilt: number;
}

export interface Flame {
  bone: "head" | "body";
  at: Vec;
  size: number;
  color: string;
}

export interface Figure {
  layers: readonly Layer[];
  /** yang ikut nempel kalau dia jadi bahan fusion */
  gear: readonly Layer[];
  eyes: readonly EyeSpec[];
  /** poros leher, bahu kanan (+x), pinggul kanan (+x) */
  neck: number;
  shoulder: Vec;
  hip: Vec;
  /** tinggi sampai ubun-ubun */
  height: number;
  scale: number;
  gait: "jalan" | "loncat" | "melayang";
  flames?: readonly Flame[];
}
