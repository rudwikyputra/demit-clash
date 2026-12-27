/**
 * Susunan satu petak: orangnya, tunggangannya, dan barang yang ikut kelebur. Dipake lapangan
 * dan foto buku resep, jadi yang keliatan di buku sama persis kayak yang di papan.
 */
import { Group, Mesh } from "three";
import { type GuardKind, isBoost, isMount, isProducer, isTrap, isMeld, type MountKind, sideOf } from "../../engine/adventure/guards.ts";
import { mixOf, typeOf, type SkillType } from "../../engine/adventure/recipes.ts";
import type { Side } from "../../engine/types.ts";
import type { Materials } from "../three/builder.ts";
import { clayModel, type Rig } from "../three/models.ts";
import { CLAY_SCALE } from "../three/clay/rig.ts";
import { aspectName, type Dress, growth, PLAIN } from "../three/clay/trim.ts";
import { sit } from "../three/pose.ts";

/** tinggi pelana (satuan rancangan) */
const SADDLE: Record<MountKind, number> = { maung: 0.6, buaya: 0.42, naga: 0.49, siluman: 0.49, kebo: 0.65, garuda: 0.66, celeng: 0.6, gagak: 0.66 };
const STEED = 1.3;
/** tinggi pinggul penunggang */
const HIPS = 0.4;
/** ukuran karakter di lapangan */
export const SIZE = 0.69;
/** badan serong ke kamera, biar mukanya keliatan */
export const TURN = 0.62;

export interface Stack {
  kind: GuardKind;
  recipe: readonly GuardKind[];
  mount: MountKind | null;
  herd: readonly MountKind[];
  tier: number;
  rank: number;
}

/** Dua jenis skill terbanyak di bahan; kalau seri, yang paling baru dilebur yang menang. */
function elements(parts: readonly GuardKind[]): readonly [SkillType | null, SkillType | null] {
  const count = new Map<SkillType, number>();
  for (const part of [...parts].reverse()) count.set(typeOf(part), (count.get(typeOf(part)) ?? 0) + 1);
  const [first, second] = [...count.entries()].sort((a, b) => b[1] - a[1]);
  return [first?.[0] ?? null, second?.[0] ?? null];
}

const SIGNATURE = ["sayap", "zirah", "orbit", "mahkota"] as const;
/** Tanda khas resep bernama, tetap buat resep yang sama: warnanya dari bahan kedua, bentuk atributnya dari namanya. */
function signatureOf(parts: readonly GuardKind[]): Dress["signature"] {
  const [secret] = mixOf(parts).secrets;
  const lead = secret?.need[1] ?? secret?.need[0];
  if (!secret || !lead) return undefined;
  const aspect = SIGNATURE[[...secret.id].reduce((n, c) => n + c.charCodeAt(0), 0) % SIGNATURE.length] ?? "orbit";
  return { aspect, element: typeOf(lead) };
}

/** Yang nempel dan berubah di badan hasil fusion. `steeds` = tunggangannya, ikut nentuin warnanya. */
export function dressOf(kind: GuardKind, recipe: readonly GuardKind[], tier: number, rank: number, steeds: readonly GuardKind[] = []): Dress {
  const [element, second] = elements([...recipe, ...steeds]);
  if (isMount(kind)) {
    const herd = recipe.filter(isMount);
    const [beast, other] = elements(herd);
    return { ...PLAIN, tier, fusions: recipe.length, heads: herd, element: beast, second: other, back: SADDLE[kind] };
  }
  // jebakan dan penguat bentuknya numpuk, diurus `buildPile`
  if (isTrap(kind) || isBoost(kind)) return { ...PLAIN, tier, fusions: recipe.length };
  // dua bahan pertama yang beda ikut nempel di badan; kembar semua dapet mahkota
  const others = [...new Set(recipe.filter((k) => k !== kind && !isTrap(k) && !isMount(k) && !isBoost(k)))].slice(0, 2);
  const twins = recipe.includes(kind) && others.length === 0 && tier < 3;
  // badannya pinjem dari temen yang paling baru dilebur, jadi tiap nambah orang baru wujudnya ganti
  const donor = [...recipe].reverse().find((k) => k !== kind && k !== "kuyang" && (isMeld(k) || isProducer(k))) ?? null;
  const signature = signatureOf([kind, ...recipe, ...steeds]);
  return { mates: twins ? [kind] : others, rank, tier, fusions: recipe.length, element, second, donor, riding: steeds.length > 0, ...(signature ? { signature } : {}) };
}

/** Jebakan atau penguat yang digabung: bahan-bahannya numpuk dan ngelingker, plus atribut jenisnya mencuat dari tengah. */
export function buildPile(kind: GuardKind, recipe: readonly GuardKind[], side: Side, mats: Materials): Rig {
  const extras = recipe.filter((k) => isTrap(k) || isBoost(k)).slice(-7);
  const [element] = elements(extras);
  const grown: string[] = [];
  if (element) grown.push(`@-0.55,-0.08,${(1.25 + 0.12 * Math.min(4, extras.length)).toFixed(2)}:${aspectName("mahkota", element)}`);
  if (element && extras.length >= 2) grown.push(`@-0.48,0,0.95:${aspectName("orbit", element)}`);
  const rig = clayModel(kind, element ? { ...PLAIN, extra: grown } : PLAIN, side, mats, "ringan");
  extras.forEach((extra, i) => {
    const piece = clayModel(extra, PLAIN, side, mats, "ringan").root;
    const top = i % 3 === 0;
    const a = i * 2.2 + 0.7;
    // anaknya ikut skala induk, jadi ukurannya dibanding induk
    piece.scale.setScalar(top ? 0.82 - i * 0.04 : 0.68);
    if (top) piece.position.set(0.03, 0.17 + i * 0.07, 0);
    else piece.position.set(Math.cos(a) * 0.38, 0.01, Math.sin(a) * 0.32);
    piece.rotation.y = top ? 2.1 + i : a;
    rig.root.add(piece);
  });
  if (extras.length > 0) rig.height *= 1.3;
  return rig;
}

/** Satu model di petak, udah diskala sesuai ukuran lapangan. `wide` = ukuran dasarnya. */
export function buildFigure(kind: GuardKind, wanted: Dress, recipe: readonly GuardKind[], side: Side, mats: Materials, wide: number): Rig {
  const pile = isTrap(kind) || isBoost(kind);
  const size = pile ? wide * growth(1, wanted.fusions) : wide;
  const rig = pile ? buildPile(kind, recipe, side, mats) : clayModel(kind, wanted, side, mats, "ringan");
  rig.root.scale.multiplyScalar(size);
  rig.height *= size;
  rig.root.traverse((o) => {
    if (o instanceof Mesh) o.castShadow = o.receiveShadow = false;
  });
  return rig;
}

export interface Steed {
  rig: Rig;
  /** tinggi penunggang dari tanah */
  seat: number;
}

/** Tunggangan beserta semua yang udah dilebur ke dia; `rider` = skala badan penunggangnya. */
export function buildSteed(stack: Pick<Stack, "mount" | "herd">, rider: number, side: Side, mats: Materials): Steed | null {
  const { mount, herd } = stack;
  if (!mount) return null;
  const rig = buildFigure(mount, dressOf(mount, herd, 0, 1), herd, side, mats, SIZE * STEED);
  return { rig, seat: SADDLE[mount] * CLAY_SCALE * SIZE * STEED * growth(1, herd.length) - HIPS * rider };
}

export interface Pal {
  rig: Rig;
  x: number;
  z: number;
  beast: boolean;
}

/** Jebakan, penguat, atau tunggangan yang ikut kelebur di badan orang: nongol kecil di sebelahnya. */
export function buildPals(stack: Pick<Stack, "kind" | "recipe">, side: Side, mats: Materials): Pal[] {
  const { kind, recipe } = stack;
  // yang udah numpuk atau jadi kepala tambahan nggak usah digambar dua kali
  if (isTrap(kind) || isBoost(kind)) return [];
  const extras = [...new Set(recipe.filter((k) => k !== kind && (isTrap(k) || isBoost(k) || (isMount(k) && !isMount(kind)))))].slice(0, 3);
  const spots = [[0.34, 0.36], [0.22, -0.34], [-0.42, 0.3]] as const;
  return extras.map((extra, i) => {
    const beast = isMount(extra);
    const count = recipe.filter((k) => k === extra).length;
    const rig = buildFigure(extra, PLAIN, Array.from({ length: count - 1 }, () => extra), side, mats, SIZE * (beast ? 0.62 : 0.72));
    const [x, z] = spots[i] ?? spots[0];
    return { rig, x: beast ? -0.42 : x, z, beast };
  });
}

/** Susunan diem buat difoto: sama kayak di papan, diputer dikit ke kamera. */
export function standFigure(stack: Stack, mats: Materials): Group {
  const { kind, recipe } = stack;
  const side = sideOf(kind);
  const group = new Group();
  const riding = stack.mount !== null;
  const rig = buildFigure(kind, dressOf(kind, recipe, stack.tier, stack.rank, stack.mount ? [stack.mount, ...stack.herd] : []), recipe, side, mats, SIZE * (riding ? 0.84 : 1));
  rig.root.rotation.y = Math.PI / 2 - TURN;
  if (rig.gait === "melayang") rig.root.position.y = 0.08;
  if (isTrap(kind) || isBoost(kind)) rig.root.scale.multiplyScalar(1.2);
  const steed = buildSteed(stack, rig.root.scale.y, side, mats);
  if (steed) {
    sit(rig);
    rig.root.position.y = steed.seat;
    steed.rig.root.rotation.y = Math.PI / 2 - TURN;
    group.add(steed.rig.root);
  }
  group.add(rig.root);
  for (const pal of buildPals(stack, side, mats)) {
    pal.rig.root.position.set(pal.x, 0, pal.z);
    pal.rig.root.rotation.y = Math.PI / 2 - TURN;
    group.add(pal.rig.root);
  }
  group.rotation.y = 0.5 - (Math.PI / 2 - TURN);
  return group;
}
