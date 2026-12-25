import {
  BoxGeometry, BufferAttribute, type BufferGeometry, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, Euler, LatheGeometry,
  Matrix4, Mesh, type MeshBasicMaterial, MeshStandardMaterial, Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Side } from "../../engine/types.ts";
import { atlasTexture, region, type Tex } from "./atlas.ts";
import { clayMaterial, outlineMaterial } from "./clay/material.ts";

export type V3 = readonly [number, number, number];

export interface Look {
  c?: string;
  tex?: Tex;
  at?: V3;
  rot?: V3;
  size?: V3;
}

interface Part {
  geo: BufferGeometry;
  /** bola perkiraan potongan ini, buat ngitung bayangan di celah-celah */
  center: Vector3;
  radius: number;
}

/** Kumpulan potongan bentuk yang nanti digabung jadi satu mesh (hemat di HP). */
export class Bag {
  private parts: Part[] = [];
  /** mata dipisah biar bisa kedip */
  eyes: { bag: Bag; y: number } | null = null;

  add(source: BufferGeometry, look: Look = {}): this {
    const g = source.index ? source.clone() : mergeVertices(source);
    const [x, y, z] = look.at ?? [0, 0, 0];
    const [rx, ry, rz] = look.rot ?? [0, 0, 0];
    const [sx, sy, sz] = look.size ?? [1, 1, 1];
    g.computeBoundingBox();
    const box = g.boundingBox;
    const half = box ? box.getSize(new Vector3()).multiply(new Vector3(sx, sy, sz)).multiplyScalar(0.5) : new Vector3();
    g.applyMatrix4(new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(sx, sy, sz)));
    g.computeBoundingBox();
    const center = g.boundingBox?.getCenter(new Vector3()) ?? new Vector3(x, y, z);
    // benda gabungan (sapu, pedang) udah bawa warnanya sendiri, jangan ditimpa
    if (!g.getAttribute("color")) {
      const count = g.getAttribute("position").count;
      const color = new Color(look.c ?? "#ffffff");
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
      g.setAttribute("color", new BufferAttribute(colors, 3));
      const r = region(look.tex ?? "polos");
      const uv = g.getAttribute("uv");
      const wrap = (n: number): number => (n > 1 || n < 0 ? n - Math.floor(n) : n);
      for (let i = 0; i < uv.count; i++) uv.setXY(i, r.u + wrap(uv.getX(i)) * r.size, r.v + wrap(uv.getY(i)) * r.size);
    }
    this.parts.push({ geo: g, center, radius: Math.cbrt(Math.abs(half.x * half.y * half.z)) });
    return this;
  }

  /** Kantong anak buat mata, porosnya setinggi mata. */
  lids(y: number): Bag {
    this.eyes ??= { bag: new Bag(), y };
    return this.eyes.bag;
  }

  get empty(): boolean {
    return this.parts.length === 0;
  }

  geometry(): BufferGeometry {
    const merged = mergeGeometries(this.parts.map((p) => p.geo), false);
    for (const p of this.parts) p.geo.dispose();
    this.parts = [];
    return merged;
  }

  /**
   * Bayangan yang dibakar ke warna titik: celah antar potongan jadi lebih gelap
   * dan badan bawah agak redup, biar bentuknya kerasa padat.
   * `bags` berisi tiap kantong sama posisinya di badan.
   */
  static occlude(bags: readonly (readonly [Bag, V3])[]): void {
    const all = bags.flatMap(([bag, [ox, oy, oz]]) =>
      bag.parts.map((part) => ({ part, x: part.center.x + ox, y: part.center.y + oy, z: part.center.z + oz })),
    );
    for (const [bag, [ox, oy, oz]] of bags) {
      for (const part of bag.parts) {
        const pos = part.geo.getAttribute("position");
        const normal = part.geo.getAttribute("normal");
        const color = part.geo.getAttribute("color");
        for (let i = 0; i < pos.count; i++) {
          const px = pos.getX(i) + ox;
          const py = pos.getY(i) + oy;
          const pz = pos.getZ(i) + oz;
          let shade = 0;
          for (const other of all) {
            if (other.part === part) continue;
            const r = other.part.radius;
            const dx = other.x - px;
            const dy = other.y - py;
            const dz = other.z - pz;
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 > r * r * 9 || d2 < 1e-6) continue;
            const facing = (normal.getX(i) * dx + normal.getY(i) * dy + normal.getZ(i) * dz) / Math.sqrt(d2);
            if (facing > 0) shade += facing * Math.min(1, (r * r) / d2);
          }
          const height = Math.max(0, Math.min(1, py / 1.15));
          const light = (1 - Math.min(0.46, shade * 0.34)) * (0.74 + 0.26 * height * (2 - height));
          color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light);
        }
      }
    }
  }
}

/* bentuk dasar */

/** Lengkungan dihalusin; yang sisinya sedikit sengaja (atap limas) dibiarin. */
const fine = (seg: number): number => (seg <= 10 ? seg : Math.round(seg * 1.7));

export const sphere = (r: number, w = r < 0.09 ? 12 : 22, h = r < 0.09 ? 9 : 16): BufferGeometry => new SphereGeometry(r, w, h);
export const dome = (r: number, part = 0.5): BufferGeometry => new SphereGeometry(r, 26, 12, 0, Math.PI * 2, 0, Math.PI * part);
export const capsule = (r: number, len: number): BufferGeometry => new CapsuleGeometry(r, len, 5, 16);
export const tube = (top: number, bottom: number, h: number, seg = 14, open = false): BufferGeometry => new CylinderGeometry(top, bottom, h, fine(seg), 1, open);
export const cone = (r: number, h: number, seg = 10): BufferGeometry => new ConeGeometry(r, h, seg < 7 ? seg : seg * 2);
export const ring = (r: number, thick: number, arc = Math.PI * 2): BufferGeometry => new TorusGeometry(r, thick, 8, r < 0.12 ? 18 : 32, arc);
export const box = (w: number, h: number, d: number, round = 0.04): BufferGeometry =>
  Math.min(w, h, d) < 0.05 ? new BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, Math.min(round, w / 2, h / 2, d / 2));
/** Bentuk putar dari daftar [jari-jari, tinggi]. */
export const lathe = (profile: readonly (readonly [number, number])[], seg = 16): BufferGeometry =>
  new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), fine(seg));

export interface Materials {
  /** lapangan dan hiasan */
  prop: MeshStandardMaterial;
  /** bidak, lampu tepinya beda warna tiap kubu */
  unit: Record<Side, MeshStandardMaterial>;
  /** bidak model tanah liat */
  clay: Record<Side, MeshStandardMaterial>;
  /** sama kayak `clay`, tepinya nyala: buat yang udah level mentok atau evolusi tinggi */
  radiant: Record<Side, MeshStandardMaterial>;
  /** garis tepi bidak */
  outline: Record<Side, MeshBasicMaterial>;
}

/** Cahaya di pinggir bentuk, biar bidak lepas dari latar dan kerasa bulat. */
function rim(material: MeshStandardMaterial, color: string, strength: number): MeshStandardMaterial {
  const uniforms = { rimColor: { value: new Color(color).multiplyScalar(strength) } };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = `uniform vec3 rimColor;\n${shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\n  totalEmissiveRadiance += rimColor * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.6);",
    )}`;
  };
  material.customProgramCacheKey = () => "rim";
  return material;
}

export function createMaterials(): Materials {
  const map = atlasTexture();
  const unit = (color: string): MeshStandardMaterial =>
    rim(new MeshStandardMaterial({ map, vertexColors: true, roughness: 0.52, metalness: 0.04 }), color, 0.85);
  return {
    prop: new MeshStandardMaterial({ map, vertexColors: true, roughness: 0.86, metalness: 0 }),
    unit: { hantu: unit("#8f6bff"), penjaga: unit("#ff9d3d") },
    clay: { hantu: clayMaterial("#a586ff", 0.95), penjaga: clayMaterial("#ffc46e", 0.85) },
    radiant: { hantu: clayMaterial("#c79bff", 2.6), penjaga: clayMaterial("#ffd75a", 2.3) },
    outline: { hantu: outlineMaterial("#160830", 0.009), penjaga: outlineMaterial("#2a1204", 0.009) },
  };
}

export function meshOf(bag: Bag, material: MeshStandardMaterial): Mesh {
  const mesh = new Mesh(bag.geometry(), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
