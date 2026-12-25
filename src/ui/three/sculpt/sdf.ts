/**
 * Pahat: bentuk dijelasin sebagai "seberapa jauh titik ini dari permukaan",
 * disatuin lembut kayak tanah liat, terus dijadiin jaring segitiga (surface nets).
 * Tanpa three.js biar bisa di-test.
 */

export type Vec = readonly [number, number, number];
/** warna 0xrrggbb, boleh beda tiap titik (motif kain) */
export type Paint = number | ((x: number, y: number, z: number) => number);

export interface Shape {
  distance: (x: number, y: number, z: number) => number;
  min: Vec;
  max: Vec;
  paint: Paint;
  /** seberapa lebar sambungan lembutnya */
  blend: number;
  /** true: dikerok dari bentuk sebelumnya */
  cut: boolean;
}

const BLEND = 0.02;

function shape(distance: Shape["distance"], min: Vec, max: Vec, paint: Paint, blend: number): Shape {
  return { distance, min, max, paint, blend, cut: false };
}

/** Bentuk yang ngerok, bukan nambah. */
export const carve = (s: Shape): Shape => ({ ...s, cut: true });

/** Bulatan lonjong: jari-jari per sumbu. */
export function egg([cx, cy, cz]: Vec, [rx, ry, rz]: Vec, paint: Paint, blend = BLEND): Shape {
  return shape(
    (x, y, z) => {
      const ax = (x - cx) / rx;
      const ay = (y - cy) / ry;
      const az = (z - cz) / rz;
      const k0 = Math.sqrt(ax * ax + ay * ay + az * az);
      const k1 = Math.sqrt((ax / rx) ** 2 + (ay / ry) ** 2 + (az / rz) ** 2);
      return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
    },
    [cx - rx, cy - ry, cz - rz],
    [cx + rx, cy + ry, cz + rz],
    paint,
    blend,
  );
}

export const ball = (c: Vec, r: number, paint: Paint, blend = BLEND): Shape => egg(c, [r, r, r], paint, blend);

/** Batang dari `a` ke `b`, tebelnya berubah dari `ra` ke `rb`: tulang, jari, rambut. */
export function limb(a: Vec, b: Vec, ra: number, rb: number, paint: Paint, blend = BLEND): Shape {
  const [ax, ay, az] = a;
  const bx = b[0] - ax;
  const by = b[1] - ay;
  const bz = b[2] - az;
  const len2 = bx * bx + by * by + bz * bz || 1e-9;
  const r = Math.max(ra, rb);
  return shape(
    (x, y, z) => {
      const px = x - ax;
      const py = y - ay;
      const pz = z - az;
      const t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / len2));
      return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t);
    },
    [Math.min(ax, b[0]) - r, Math.min(ay, b[1]) - r, Math.min(az, b[2]) - r],
    [Math.max(ax, b[0]) + r, Math.max(ay, b[1]) + r, Math.max(az, b[2]) + r],
    paint,
    blend,
  );
}

/** Kotak bersudut tumpul; `half` itu setengah ukurannya. */
export function slab([cx, cy, cz]: Vec, [hx, hy, hz]: Vec, round: number, paint: Paint, blend = BLEND): Shape {
  return shape(
    (x, y, z) => {
      const qx = Math.abs(x - cx) - hx + round;
      const qy = Math.abs(y - cy) - hy + round;
      const qz = Math.abs(z - cz) - hz + round;
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - round;
    },
    [cx - hx, cy - hy, cz - hz],
    [cx + hx, cy + hy, cz + hz],
    paint,
    blend,
  );
}

/** Gelang rebah (sabuk, pinggiran topi); `deep` buat bikin lonjong depan-belakang. */
export function hoop([cx, cy, cz]: Vec, radius: number, thick: number, paint: Paint, deep = 1, blend = 0.008): Shape {
  const reach = radius + thick;
  return shape(
    (x, y, z) => Math.hypot(Math.hypot(x - cx, (z - cz) / deep) - radius, y - cy) - thick,
    [cx - reach, cy - thick, cz - reach * deep],
    [cx + reach, cy + thick, cz + reach * deep],
    paint,
    blend,
  );
}

/** Kain jatuh: melebar ke bawah, berlipat-lipat, ujung bawahnya robek. */
export function drape(top: number, bottom: number, topR: number, bottomR: number, folds: number, deep: number, paint: Paint, blend = 0.05): Shape {
  const wide = bottomR * 1.2;
  return shape(
    (x, y, z) => {
      const around = Math.atan2(z / deep, x);
      const t = Math.max(0, Math.min(1, (top - y) / (top - bottom)));
      const wave = Math.sin(around * folds + y * 2.5) * 0.11 + Math.sin(around * (folds * 2 + 1) - y * 4) * 0.04;
      const radius = (topR + (bottomR - topR) * t ** 1.35) * (1 + wave * t);
      const hem = bottom + 0.09 * Math.abs(Math.sin(around * 4.5)) + 0.05 * Math.abs(Math.sin(around * 11 + 1));
      // dibagi dikit karena lipatannya bikin jaraknya nggak persis
      return Math.max((Math.hypot(x, z / deep) - radius) * 0.75, y - top, hem - y);
    },
    [-wide, bottom, -wide * deep],
    [wide, top, wide * deep],
    paint,
    blend,
  );
}

const smin = (a: number, b: number, k: number): number => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

export function field(shapes: readonly Shape[], x: number, y: number, z: number): number {
  let d = 1;
  for (const s of shapes) {
    const next = s.distance(x, y, z);
    d = s.cut ? -smin(-d, next, s.blend) : smin(d, next, s.blend);
  }
  return d;
}

/**
 * Warna bagian yang paling nentuin permukaan di titik ini. Kalau dua bagian
 * hampir sama deket (selisih di bawah `soft`), warnanya dicampur biar batasnya
 * nggak bergerigi.
 */
export function paintAt(shapes: readonly Shape[], x: number, y: number, z: number, soft = 0): number {
  let best = Infinity;
  let second = Infinity;
  let paint: Paint = 0xffffff;
  let other: Paint = 0xffffff;
  for (const s of shapes) {
    const d = Math.abs(s.distance(x, y, z));
    if (d < best) {
      [second, other] = [best, paint];
      [best, paint] = [d, s.paint];
    } else if (d < second) {
      [second, other] = [d, s.paint];
    }
  }
  const of = (p: Paint): number => (typeof p === "number" ? p : p(x, y, z));
  const first = of(paint);
  if (second - best >= soft) return first;
  const mix = 0.5 - ((second - best) / soft) * 0.5;
  const next = of(other);
  const blend = (shift: number): number => Math.round(((first >> shift) & 255) * (1 - mix) + ((next >> shift) & 255) * mix);
  return (blend(16) << 16) | (blend(8) << 8) | blend(0);
}

export interface Skin {
  positions: number[];
  normals: number[];
  /** warna 0xrrggbb per titik */
  paints: number[];
  /** 0..1, seberapa kebuka titiknya (bayangan celah) */
  open: number[];
  indices: number[];
}

const BLOCK = 6;

/** Bungkus permukaan bentuk gabungan jadi segitiga, ukuran butirnya `cell`. */
export function polygonise(shapes: readonly Shape[], cell: number): Skin {
  const skin: Skin = { positions: [], normals: [], paints: [], open: [], indices: [] };
  const solid = shapes.filter((s) => !s.cut);
  if (solid.length === 0) return skin;
  const low = [0, 1, 2].map((i) => Math.min(...solid.map((s) => s.min[i] ?? 0)) - cell * 2.3);
  const high = [0, 1, 2].map((i) => Math.max(...solid.map((s) => s.max[i] ?? 0)) + cell * 2.3);
  const [x0 = 0, y0 = 0, z0 = 0] = low;
  const [nx = 2, ny = 2, nz = 2] = [0, 1, 2].map((i) => Math.ceil(((high[i] ?? 0) - (low[i] ?? 0)) / cell) + 1);

  // tiap blok kecil cuma ngitung bentuk yang nyentuh dia, biar cepet
  const blocks = new Map<number, Shape[]>();
  const near = (i: number, j: number, k: number): Shape[] => {
    const bi = Math.floor(i / BLOCK);
    const bj = Math.floor(j / BLOCK);
    const bk = Math.floor(k / BLOCK);
    const key = bi + bj * 1024 + bk * 1048576;
    let list = blocks.get(key);
    if (!list) {
      const from = [x0 + bi * BLOCK * cell, y0 + bj * BLOCK * cell, z0 + bk * BLOCK * cell];
      list = shapes.filter((s) => {
        const margin = s.blend + cell * 3;
        return from.every((at, axis) => (s.min[axis] ?? 0) - margin <= at + BLOCK * cell && (s.max[axis] ?? 0) + margin >= at);
      });
      blocks.set(key, list);
    }
    return list;
  };

  const values = new Float32Array(nx * ny * nz);
  const index = (i: number, j: number, k: number): number => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) values[index(i, j, k)] = field(near(i, j, k), x0 + i * cell, y0 + j * cell, z0 + k * cell);
    }
  }
  const at = (i: number, j: number, k: number): number => values[index(i, j, k)] ?? 1;

  // satu titik di tiap kubus yang dilewatin permukaan
  const vertex = new Int32Array(nx * ny * nz).fill(-1);
  const corner = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, (c >> 2) & 1] as const);
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const;
  const v = new Float64Array(8);
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        let inside = 0;
        for (let c = 0; c < 8; c++) {
          const [dx, dy, dz] = corner[c] ?? [0, 0, 0];
          v[c] = at(i + dx, j + dy, k + dz);
          if ((v[c] ?? 1) < 0) inside++;
        }
        if (inside === 0 || inside === 8) continue;
        let sx = 0;
        let sy = 0;
        let sz = 0;
        let n = 0;
        for (const [a, b] of edges) {
          const va = v[a] ?? 1;
          const vb = v[b] ?? 1;
          if (va < 0 === vb < 0) continue;
          const t = va / (va - vb);
          const [ax, ay, az] = corner[a] ?? [0, 0, 0];
          const [bx, by, bz] = corner[b] ?? [0, 0, 0];
          sx += ax + (bx - ax) * t;
          sy += ay + (by - ay) * t;
          sz += az + (bz - az) * t;
          n++;
        }
        const x = x0 + (i + sx / n) * cell;
        const y = y0 + (j + sy / n) * cell;
        const z = z0 + (k + sz / n) * cell;
        const list = near(i, j, k);
        const e = cell * 0.4;
        const gx = field(list, x + e, y, z) - field(list, x - e, y, z);
        const gy = field(list, x, y + e, z) - field(list, x, y - e, z);
        const gz = field(list, x, y, z + e) - field(list, x, y, z - e);
        const length = Math.hypot(gx, gy, gz) || 1;
        const ux = gx / length;
        const uy = gy / length;
        const uz = gz / length;
        // bayangan celah: jalan dikit keluar, masih mepet bentuk lain apa nggak
        let shade = 0;
        for (let step = 1; step <= 3; step++) {
          const far = step * 0.035;
          shade += Math.max(0, far - field(list, x + ux * far, y + uy * far, z + uz * far)) / far / 2 ** step;
        }
        vertex[index(i, j, k)] = skin.paints.length;
        skin.positions.push(x, y, z);
        skin.normals.push(ux, uy, uz);
        skin.paints.push(paintAt(list, x, y, z, cell * 0.7));
        skin.open.push(Math.max(0, 1 - shade));
      }
    }
  }

  // tiap rusuk yang nembus permukaan nyambungin empat kubus di sekelilingnya
  const size = [nx, ny, nz] as const;
  const around = [[[0, 0, 0], [0, -1, 0], [0, -1, -1], [0, 0, -1]], [[0, 0, 0], [0, 0, -1], [-1, 0, -1], [-1, 0, 0]], [[0, 0, 0], [-1, 0, 0], [-1, -1, 0], [0, -1, 0]]] as const;
  for (let k = 1; k < size[2] - 1; k++) {
    for (let j = 1; j < size[1] - 1; j++) {
      for (let i = 1; i < size[0] - 1; i++) {
        const here = at(i, j, k) < 0;
        for (let axis = 0; axis < 3; axis++) {
          const there = at(i + (axis === 0 ? 1 : 0), j + (axis === 1 ? 1 : 0), k + (axis === 2 ? 1 : 0)) < 0;
          if (here === there) continue;
          const quad = (around[axis] ?? around[0]).map(([di, dj, dk]) => vertex[index(i + di, j + dj, k + dk)] ?? -1);
          const [a = -1, b = -1, c = -1, d = -1] = quad;
          if (a < 0 || b < 0 || c < 0 || d < 0) continue;
          if (here) skin.indices.push(a, b, c, a, c, d);
          else skin.indices.push(a, c, b, a, d, c);
        }
      }
    }
  }
  return skin;
}
