import {
  BackSide, BufferAttribute, type BufferGeometry, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, Euler, LatheGeometry,
  Matrix4, Mesh, MeshBasicMaterial, MeshToonMaterial, Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { atlasTexture, region, type Tex, toonRamp } from "./atlas.ts";

export type V3 = readonly [number, number, number];

export interface Look {
  c?: string;
  tex?: Tex;
  at?: V3;
  rot?: V3;
  size?: V3;
}

/** Kumpulan potongan bentuk yang nanti digabung jadi satu mesh (hemat di HP). */
export class Bag {
  private parts: BufferGeometry[] = [];

  add(source: BufferGeometry, look: Look = {}): this {
    const g = source.index ? source.toNonIndexed() : source.clone();
    const [x, y, z] = look.at ?? [0, 0, 0];
    const [rx, ry, rz] = look.rot ?? [0, 0, 0];
    const [sx, sy, sz] = look.size ?? [1, 1, 1];
    g.applyMatrix4(new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(sx, sy, sz)));
    const count = g.getAttribute("position").count;
    const color = new Color(look.c ?? "#ffffff");
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
    g.setAttribute("color", new BufferAttribute(colors, 3));
    const r = region(look.tex ?? "polos");
    const uv = g.getAttribute("uv");
    const wrap = (n: number): number => (n > 1 || n < 0 ? n - Math.floor(n) : n);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, r.u + wrap(uv.getX(i)) * r.size, r.v + wrap(uv.getY(i)) * r.size);
    this.parts.push(g);
    return this;
  }

  get empty(): boolean {
    return this.parts.length === 0;
  }

  geometry(): BufferGeometry {
    const merged = mergeGeometries(this.parts, false);
    for (const p of this.parts) p.dispose();
    this.parts = [];
    return merged;
  }
}

/* bentuk dasar */
export const sphere = (r: number, w = 18, h = 14): BufferGeometry => new SphereGeometry(r, w, h);
export const dome = (r: number, part = 0.5): BufferGeometry => new SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI * part);
export const capsule = (r: number, len: number): BufferGeometry => new CapsuleGeometry(r, len, 4, 12);
export const tube = (top: number, bottom: number, h: number, seg = 14, open = false): BufferGeometry => new CylinderGeometry(top, bottom, h, seg, 1, open);
export const cone = (r: number, h: number, seg = 10): BufferGeometry => new ConeGeometry(r, h, seg);
export const ring = (r: number, thick: number, arc = Math.PI * 2): BufferGeometry => new TorusGeometry(r, thick, 8, 24, arc);
export const box = (w: number, h: number, d: number, round = 0.04): BufferGeometry => new RoundedBoxGeometry(w, h, d, 2, Math.min(round, w / 2, h / 2, d / 2));
/** Bentuk putar dari daftar [jari-jari, tinggi]. */
export const lathe = (profile: readonly (readonly [number, number])[], seg = 20): BufferGeometry =>
  new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), seg);

export interface Materials {
  toon: MeshToonMaterial;
  outline: MeshBasicMaterial;
}

export function createMaterials(): Materials {
  const toon = new MeshToonMaterial({ map: atlasTexture(), gradientMap: toonRamp(), vertexColors: true });
  // garis tepi: cangkang gelap yang digembungin sedikit dan cuma kelihatan sisi belakangnya
  const outline = new MeshBasicMaterial({ color: "#190d2b", side: BackSide });
  outline.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n  transformed += normalize(normal) * 0.028;",
    );
  };
  return { toon, outline };
}

export function meshOf(bag: Bag, mats: Materials, outlined = true): Mesh {
  const mesh = new Mesh(bag.geometry(), mats.toon);
  mesh.castShadow = true;
  if (outlined) {
    const edge = new Mesh(mesh.geometry, mats.outline);
    edge.name = "outline";
    mesh.add(edge);
  }
  return mesh;
}
