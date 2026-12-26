/** Bangun bidak dari model yang udah dipanggang: satu jaring bertulang, sekali gambar. */
import { Bone, BufferAttribute, BufferGeometry, Color, Group, type Material, Matrix4, type MeshStandardMaterial, Skeleton, SkinnedMesh } from "three";
import { unzlibSync } from "fflate";
import castLight from "../../adventure/cast-ringan.bin";
import cast from "./cast.bin";
import { type Geo, type Header, type Meta, open } from "./format.ts";
import { BONES, type Bone as BoneName, MATERIALS, SURFACES } from "./spec.ts";
import { ELEMENTS } from "./trim.ts";
import { SKILL_TYPES, type SkillType } from "../../../engine/adventure/recipes.ts";

/** Dari satuan boneka ke ukuran lapangan. */
export const CLAY_SCALE = 1.45;

/** "penuh" buat mode battle dan foto; "ringan" buat mode adventure yang layarnya rame (termasuk dua karakter tambahannya). */
export type Detail = "penuh" | "ringan";

interface Library {
  header: Header;
  geos: Map<string, Geo>;
}

const FILES: Record<Detail, Uint8Array> = { penuh: cast, ringan: castLight };
const libraries: Partial<Record<Detail, Library>> = {};
const cache = new Map<string, BufferGeometry>();
const CACHE_MAX = 96;

function load(detail: Detail): Library {
  return (libraries[detail] ??= open(FILES[detail], (data) => unzlibSync(data)));
}

function meta(name: string, detail: Detail): Meta {
  const found = load(detail).header.figures[name];
  if (!found) throw new Error(`model ${name} belum dipanggang`);
  return found;
}

function piece(name: string, detail: Detail): Geo {
  const found = load(detail).geos.get(name);
  if (!found) throw new Error(`model ${name} belum dipanggang`);
  return found;
}

/** Poros tiap tulang dalam ruang badan. */
function pivots(m: Meta): Record<BoneName, readonly [number, number, number]> {
  const [sx, sy, sz] = m.shoulder;
  const [hx, hy, hz] = m.hip;
  return { body: [0, 0, 0], head: [0, m.neck, 0], eyes: [0, m.eyes, 0], armL: [-sx, sy, sz], armR: [sx, sy, sz], legL: [-hx, hy, hz], legR: [hx, hy, hz] };
}

/** Warna dipekatin dan diterangin dikit, biar karakternya nggak tenggelam di atas lantai. */
function vivid(color: Float32Array, from: number, count: number): void {
  for (let i = from * 3; i < (from + count) * 3; i += 3) {
    const r = color[i] ?? 0;
    const g = color[i + 1] ?? 0;
    const b = color[i + 2] ?? 0;
    const grey = r * 0.3 + g * 0.6 + b * 0.1;
    [r, g, b].forEach((v, c) => (color[i + c] = Math.max(0, Math.min(1, (grey + (v - grey) * 1.22) * 1.12))));
  }
}

/** Atribut naik level dibikin buat badan standar: badan yang lebar dapet atribut yang ikut lebar. */
function spread(host: Meta): number {
  return Math.max(1, Math.min(1.6, host.shoulder[0] / 0.125));
}

interface Borrow {
  /** "body" seluruh badan, "limbs" cuma tangan dan kaki */
  what: "body" | "limbs";
  from: string;
}

interface Plan {
  borrow: Borrow | null;
  legless: boolean;
}

function plan(gear: readonly string[]): Plan {
  let borrow: Borrow | null = null;
  for (const entry of gear) {
    if (entry.startsWith("=body:")) borrow = { what: "body", from: entry.slice(6) };
    else if (entry.startsWith("=limbs:")) borrow = { what: "limbs", from: entry.slice(7) };
  }
  return { borrow, legless: gear.includes("-legs") };
}

/** Ukuran rangka badan hasil gabungan: kalau badannya pinjeman, bahu dan pinggulnya ikut yang punya badan. */
function frame(kind: string, gear: readonly string[], detail: Detail): Meta {
  const host = meta(kind, detail);
  const { borrow, legless } = plan(gear);
  const gait = legless ? "melayang" : host.gait;
  if (borrow?.what !== "body") return { ...host, gait };
  const donor = meta(borrow.from, detail);
  return { ...host, shoulder: donor.shoulder, hip: donor.hip, height: Math.max(host.height, donor.height), gait: legless ? "melayang" : donor.gait };
}

interface Part {
  geo: Geo;
  from: Meta;
  /** tulang mana aja yang diambil dari potongan ini */
  keep: (bone: BoneName) => boolean;
  /** semua titiknya dipindah ke tulang ini */
  onto?: BoneName;
  /** diskala dari `pivot`, terus digeser `shift` */
  scale?: number;
  pivot?: readonly [number, number, number];
  shift?: readonly [number, number, number];
  /** atribut kenaikan yang ikut melebar di badan lebar */
  trim?: boolean;
  /** ini badan (bukan barang), jadi boleh dicat ulang */
  skin?: boolean;
}

const ARMS_LEGS = new Set<BoneName>(["armL", "armR", "legL", "legR"]);
const LEGS = new Set<BoneName>(["legL", "legR"]);

/** Titik tengah kotak kepala satu model. */
function headCentre(geo: Geo): readonly [number, number, number] {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  geo.mats.forEach((_, i) => {
    if (BONES[geo.bones[i] ?? 0] !== "head") return;
    for (let c = 0; c < 3; c++) {
      const v = geo.positions[i * 3 + c] ?? 0;
      low[c] = Math.min(low[c] ?? v, v);
      high[c] = Math.max(high[c] ?? v, v);
    }
  });
  const mid = (c: number): number => (Number.isFinite(low[c]) ? ((low[c] ?? 0) + (high[c] ?? 0)) / 2 : 0);
  return [mid(0), mid(1), mid(2)];
}

function collect(kind: string, gear: readonly string[], detail: Detail): Part[] {
  const { borrow, legless } = plan(gear);
  const wanted = (bone: BoneName): boolean => !(legless && LEGS.has(bone));
  const taken = (bone: BoneName): boolean => (borrow?.what === "body" ? bone === "body" || ARMS_LEGS.has(bone) : borrow ? ARMS_LEGS.has(bone) : false);
  const parts: Part[] = [{ geo: piece(kind, detail), from: meta(kind, detail), keep: (bone) => wanted(bone) && !taken(bone), skin: true }];
  if (borrow) parts.push({ geo: piece(borrow.from, detail), from: meta(borrow.from, detail), keep: (bone) => wanted(bone) && taken(bone), skin: true });
  for (const entry of gear) {
    if (entry.startsWith("=") || entry.startsWith("-") || entry.startsWith("!")) continue;
    if (entry.startsWith("+head:")) {
      const [, name = "", slot = "0"] = entry.split(":");
      const geo = piece(name, detail);
      const own = headCentre(piece(kind, detail));
      const theirs = headCentre(geo);
      const side = slot === "0" ? 1 : -1;
      parts.push({
        geo, from: meta(name, detail), keep: (bone) => bone === "head" || bone === "eyes", onto: "head", scale: 0.82, pivot: theirs, skin: true,
        shift: [own[0] + side * 0.23 - theirs[0], own[1] - 0.05 - theirs[1], own[2] - 0.07 - theirs[2]],
      });
      continue;
    }
    const moved = entry.startsWith("@") ? entry.slice(1, entry.indexOf(":")).split(",").map(Number) : null;
    const name = moved ? entry.slice(entry.indexOf(":") + 1) : entry;
    const [y = 0, z = 0, scale = 1] = moved ?? [];
    parts.push({
      geo: piece(`${name}+`, detail), from: meta(name, detail), keep: wanted, trim: name.startsWith("~"),
      ...(moved ? { scale, pivot: [0, 0.68, -0.13] as const, shift: [0, y, z] as const } : {}),
    });
  }
  return parts;
}

/** Baju, bulu, dan logam dicat ulang warna jenisnya; kulit dibiarin, jadi mukanya tetep sama. */
function tint(color: Float32Array, at: number, mat: string, element: SkillType, level: number, beast: boolean): void {
  const look = ELEMENTS[element];
  const fur = beast && (mat === "hair" || mat === "leather" || mat === "skin");
  const paint = mat === "cloth" ? (beast ? look.dark : look.main) : fur ? look.main : mat === "leather" ? look.dark : mat === "hair" && level >= 3 ? look.light : mat === "metal" && level >= 3 ? "#ffd23a" : null;
  if (!paint) return;
  const mix = fur ? 0.3 + 0.17 * level : 0.92;
  const lum = (color[at] ?? 0) * 0.3 + (color[at + 1] ?? 0) * 0.6 + (color[at + 2] ?? 0) * 0.1;
  const shade = 0.55 + Math.min(1, lum * 1.8) * 0.65;
  const to = new Color(paint);
  [to.r, to.g, to.b].forEach((v, c) => {
    const from = color[at + c] ?? 0;
    color[at + c] = Math.min(1, from + (v * shade - from) * mix);
  });
}

/** Badan `kind`, ditambah barang bawaan: ciri khas bahan fusion, atribut naik level, dan wujud gabungannya. */
function geometry(kind: string, gear: readonly string[], detail: Detail): BufferGeometry {
  const key = `${detail}:${kind}+${gear.join("+")}`;
  const made = cache.get(key);
  if (made) return made;
  if (cache.size >= CACHE_MAX) {
    // aman walau masih ada yang nampil: three.js ngunggah ulang kalau digambar lagi
    for (const old of cache.values()) old.dispose();
    cache.clear();
  }
  const host = frame(kind, gear, detail);
  const parts = collect(kind, gear, detail);
  const wide = spread(host);
  const limit = parts.reduce((n, p) => n + p.geo.mats.length, 0);
  const position = new Float32Array(limit * 3);
  const normal = new Float32Array(limit * 3);
  const color = new Float32Array(limit * 3);
  const surface = new Float32Array(limit * 4);
  const skinIndex = new Uint8Array(limit * 4);
  const skinWeight = new Uint8Array(limit * 4);
  const index: number[] = [];
  const target = pivots(host);
  const paint = gear.find((entry) => entry.startsWith("!tint:"))?.split(":");
  const element = SKILL_TYPES.find((type) => type === paint?.[1]);
  const beast = gear.some((entry) => entry.startsWith("+head:"));
  let count = 0;
  for (const { geo, from, keep, onto, scale = 1, pivot = [0, 0, 0], shift = [0, 0, 0], trim, skin } of parts) {
    const source = pivots(from);
    const slot = new Int32Array(geo.mats.length).fill(-1);
    geo.mats.forEach((mat, i) => {
      const bone = geo.bones[i] ?? 0;
      const name = BONES[bone] ?? "body";
      if (!keep(name)) return;
      const at = count++;
      slot[i] = at;
      const to = onto ?? name;
      // barang bawaan digeser ngikutin poros badan yang ditumpangin
      const grow = trim && to === "body" ? wide : 1;
      for (let c = 0; c < 3; c++) {
        let v = geo.positions[i * 3 + c] ?? 0;
        v = (v - (pivot[c] ?? 0)) * scale + (pivot[c] ?? 0) + (shift[c] ?? 0);
        // kepala tambahan udah diposisiin di ruang badan yang punya
        position[at * 3 + c] = v * (c === 1 ? 1 : grow) + (onto ? 0 : (target[to][c] ?? 0) - (source[name][c] ?? 0));
        normal[at * 3 + c] = geo.normals[i * 3 + c] ?? 0;
        color[at * 3 + c] = geo.colors[i * 3 + c] ?? 0;
      }
      vivid(color, at, 1);
      const material = MATERIALS[mat] ?? "matte";
      if (element && skin) tint(color, at * 3, material, element, Number(paint?.[2] ?? 1), beast);
      surface.set(SURFACES[material], at * 4);
      skinIndex[at * 4] = BONES.indexOf(to);
      skinWeight[at * 4] = 255;
    });
    for (let v = 0; v + 2 < geo.indices.length; v += 3) {
      const corners = [0, 1, 2].map((k) => slot[geo.indices[v + k] ?? 0] ?? -1);
      if (corners.every((c) => c >= 0)) index.push(...corners);
    }
  }
  const built = new BufferGeometry();
  built.setAttribute("position", new BufferAttribute(position.slice(0, count * 3), 3));
  built.setAttribute("normal", new BufferAttribute(normal.slice(0, count * 3), 3));
  built.setAttribute("color", new BufferAttribute(color.slice(0, count * 3), 3));
  built.setAttribute("aSurf", new BufferAttribute(surface.slice(0, count * 4), 4));
  built.setAttribute("skinIndex", new BufferAttribute(skinIndex.slice(0, count * 4), 4));
  built.setAttribute("skinWeight", new BufferAttribute(skinWeight.slice(0, count * 4), 4, true));
  built.setIndex(new BufferAttribute(new Uint32Array(index), 1));
  cache.set(key, built);
  return built;
}

export interface ClayParts {
  root: Group;
  bones: Record<BoneName, Bone>;
  meta: Meta;
}

/** `gear` = nama model yang barang bawaannya ditempelin ke badan ini. */
export function buildClay(kind: string, gear: readonly string[], material: MeshStandardMaterial, outline: Material | null = null, detail: Detail = "penuh"): ClayParts {
  const m = frame(kind, gear, detail);
  const at = pivots(m);
  const root = new Group();
  const make = (name: BoneName, parent: Group | Bone, origin: readonly [number, number, number]): Bone => {
    const bone = new Bone();
    bone.name = name;
    bone.position.set(at[name][0] - origin[0], at[name][1] - origin[1], at[name][2] - origin[2]);
    parent.add(bone);
    return bone;
  };
  const body = make("body", root, [0, 0, 0]);
  const head = make("head", body, at.body);
  const bones: Record<BoneName, Bone> = {
    body,
    head,
    eyes: make("eyes", head, at.head),
    armL: make("armL", body, at.body),
    armR: make("armR", body, at.body),
    legL: make("legL", root, [0, 0, 0]),
    legR: make("legR", root, [0, 0, 0]),
  };
  const mesh = new SkinnedMesh(geometry(kind, gear, detail), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  // batas kasarnya nggak ikut gerak tulang, jadi jangan dibuang dari layar
  mesh.frustumCulled = false;
  root.add(mesh);
  root.updateMatrixWorld(true);
  const skeleton = new Skeleton(BONES.map((name) => bones[name]));
  mesh.bind(skeleton, new Matrix4());
  if (outline) {
    const shell = new SkinnedMesh(mesh.geometry, outline);
    shell.name = "garis-tepi";
    shell.frustumCulled = false;
    root.add(shell);
    shell.bind(skeleton, new Matrix4());
  }
  return { root, bones, meta: m };
}
