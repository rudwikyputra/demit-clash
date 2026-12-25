/** Bangun bidak dari model yang udah dipanggang: satu jaring bertulang, sekali gambar. */
import { Bone, BufferAttribute, BufferGeometry, Group, type Material, Matrix4, type MeshStandardMaterial, Skeleton, SkinnedMesh } from "three";
import { unzlibSync } from "fflate";
import castLight from "../../adventure/cast-ringan.bin";
import cast from "./cast.bin";
import { type Geo, type Header, type Meta, open } from "./format.ts";
import { BONES, type Bone as BoneName, MATERIALS, SURFACES } from "./spec.ts";

/** Dari satuan boneka ke ukuran lapangan. */
export const CLAY_SCALE = 1.45;

/**
 * "penuh" buat mode battle dan foto; "ringan" buat mode adventure yang layarnya rame (termasuk dua karakter tambahannya).
 * "nyata" = sebelas karakter gaya baru, masih contoh: datanya cuma kebawa kalau `nyata/load.ts` dipanggil.
 */
export type Detail = "penuh" | "ringan" | "nyata";

interface Library {
  header: Header;
  geos: Map<string, Geo>;
}

const FILES: Partial<Record<Detail, Uint8Array>> = { penuh: cast, ringan: castLight };

/** Daftarin file model tambahan. */
export function addCast(detail: Detail, file: Uint8Array): void {
  FILES[detail] = file;
}
const libraries: Partial<Record<Detail, Library>> = {};
const cache = new Map<string, BufferGeometry>();
const CACHE_MAX = 96;

function load(detail: Detail): Library {
  const file = FILES[detail];
  if (!file) throw new Error(`model ${detail} belum didaftarin`);
  return (libraries[detail] ??= open(file, (data) => unzlibSync(data)));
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

/** Badan `kind`, ditambah barang bawaan: ciri khas bahan fusion dan atribut naik level. */
function geometry(kind: string, gear: readonly string[], detail: Detail): BufferGeometry {
  const key = `${detail}:${kind}+${gear.join("+")}`;
  const made = cache.get(key);
  if (made) return made;
  if (cache.size >= CACHE_MAX) {
    // aman walau masih ada yang nampil: three.js ngunggah ulang kalau digambar lagi
    for (const old of cache.values()) old.dispose();
    cache.clear();
  }
  const host = meta(kind, detail);
  const parts: { geo: Geo; from: Meta }[] = [{ geo: piece(kind, detail), from: host }];
  for (const name of gear) parts.push({ geo: piece(`${name}+`, detail), from: meta(name, detail) });
  const wide = spread(host);
  const count = parts.reduce((n, p) => n + p.geo.mats.length, 0);
  const position = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  const surface = new Float32Array(count * 4);
  const skinIndex = new Uint8Array(count * 4);
  const skinWeight = new Uint8Array(count * 4);
  const index = new Uint32Array(parts.reduce((n, p) => n + p.geo.indices.length, 0));
  const target = pivots(host);
  let base = 0;
  let at = 0;
  parts.forEach(({ geo, from }, part) => {
    const source = pivots(from);
    const trim = part > 0 && (gear[part - 1] ?? "").startsWith("~");
    position.set(geo.positions, base * 3);
    normal.set(geo.normals, base * 3);
    color.set(geo.colors, base * 3);
    // gaya nyata warnanya sengaja kalem, jadi nggak dipekatin
    if (detail !== "nyata") vivid(color, base, geo.mats.length);
    geo.mats.forEach((mat, i) => {
      const bone = geo.bones[i] ?? 0;
      const name = BONES[bone] ?? "body";
      // barang bawaan digeser ngikutin poros badan yang ditumpangin
      const grow = trim && name === "body" ? wide : 1;
      for (let c = 0; c < 3; c++) position[(base + i) * 3 + c] = (position[(base + i) * 3 + c] ?? 0) * (c === 1 ? 1 : grow) + (target[name][c] ?? 0) - (source[name][c] ?? 0);
      surface.set(SURFACES[MATERIALS[mat] ?? "matte"], (base + i) * 4);
      skinIndex[(base + i) * 4] = bone;
      skinWeight[(base + i) * 4] = 255;
    });
    for (const v of geo.indices) index[at++] = v + base;
    base += geo.mats.length;
  });
  const built = new BufferGeometry();
  built.setAttribute("position", new BufferAttribute(position, 3));
  built.setAttribute("normal", new BufferAttribute(normal, 3));
  built.setAttribute("color", new BufferAttribute(color, 3));
  built.setAttribute("aSurf", new BufferAttribute(surface, 4));
  built.setAttribute("skinIndex", new BufferAttribute(skinIndex, 4));
  built.setAttribute("skinWeight", new BufferAttribute(skinWeight, 4, true));
  built.setIndex(new BufferAttribute(index, 1));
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
  const m = meta(kind, detail);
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
