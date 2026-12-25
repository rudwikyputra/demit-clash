/** Potongan-potongan diam digabung per bahan, jadi sekampung cuma beberapa kali gambar. */
import { BufferAttribute, type BufferGeometry, Color, Euler, type Material, Matrix4, Mesh, Quaternion, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type V3 = readonly [number, number, number];

export interface Put {
  c?: string;
  at?: V3;
  rot?: V3;
  size?: V3;
  /** seberapa digelapin di deket tanah */
  ground?: number;
  /** ulangan tekstur */
  uv?: number;
}

export class Merge {
  private parts: BufferGeometry[] = [];
  /** matriks induk: bikin satu bangunan di titik nol, terus dipindah sekalian */
  base = new Matrix4();

  get empty(): boolean {
    return this.parts.length === 0;
  }

  add(source: BufferGeometry, o: Put = {}): void {
    const g = source.clone();
    const at = o.at ?? [0, 0, 0];
    const rot = o.rot ?? [0, 0, 0];
    const size = o.size ?? [1, 1, 1];
    const local = new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...rot)), new Vector3(...size));
    g.applyMatrix4(new Matrix4().multiplyMatrices(this.base, local));
    const pos = g.getAttribute("position");
    const color = new Color(o.c ?? "#ffffff");
    const colors = new Float32Array(pos.count * 3);
    const own = g.getAttribute("color");
    const dim = o.ground ?? 0.35;
    for (let i = 0; i < pos.count; i++) {
      const k = 1 - dim * Math.max(0, 1 - Math.max(0, pos.getY(i)) / 1.1);
      colors[i * 3] = (own ? own.getX(i) : color.r) * k;
      colors[i * 3 + 1] = (own ? own.getY(i) : color.g) * k;
      colors[i * 3 + 2] = (own ? own.getZ(i) : color.b) * k;
    }
    g.setAttribute("color", new BufferAttribute(colors, 3));
    if (o.uv) {
      const uv = g.getAttribute("uv");
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * o.uv, uv.getY(i) * o.uv);
    }
    this.parts.push(g);
  }

  mesh(material: Material, shadow = true): Mesh {
    const merged = mergeGeometries(this.parts, false);
    for (const p of this.parts) p.dispose();
    this.parts = [];
    const mesh = new Mesh(merged, material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    return mesh;
  }
}
