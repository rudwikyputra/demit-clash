/**
 * Ubah satu lapisan bentuk jadi segitiga (surface nets), terus titiknya ditempelin pas ke
 * permukaan, diwarnain, dan dikasih bayangan celah. Sama kayak cara Gasspol.
 * Cuma dipake pas "manggang" model (tools/bake.ts), bukan di HP pemain.
 */
import type { Prim, Vec } from "./shapes.ts";

export interface Surface {
  distance: (x: number, y: number, z: number) => number;
  paint: (x: number, y: number, z: number, out: Float32Array) => void;
  low: number[];
  high: number[];
}

export interface Mesh {
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  indices: Uint32Array;
}

const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);

export function compile(prims: readonly Prim[], softest: number): Surface {
  const solid = prims.filter((p) => p.op === 0);
  const cuts = prims.filter((p) => p.op === 1);
  const paints = prims.filter((p) => p.op === 2);
  const near = (p: Prim, x: number, y: number, z: number): number => {
    const a = x - p.center[0];
    const b = y - p.center[1];
    const c = z - p.center[2];
    return Math.sqrt(a * a + b * b + c * c) - p.reach;
  };
  const distance = (x: number, y: number, z: number): number => {
    let d = 9;
    for (const p of solid) {
      if (near(p, x, y, z) > d + p.k) continue;
      const e = p.distance(x, y, z);
      const h = Math.max(p.k - Math.abs(d - e), 0) / p.k;
      d = Math.min(d, e) - h * h * p.k * 0.25;
    }
    for (const p of cuts) {
      if (near(p, x, y, z) > -d + p.k) continue;
      const e = -p.distance(x, y, z);
      const h = Math.max(p.k - Math.abs(d - e), 0) / p.k;
      d = Math.max(d, e) + h * h * p.k * 0.25;
    }
    return d;
  };
  const mix = (out: Float32Array, color: Vec, s: number): void => {
    for (let i = 0; i < 3; i++) out[i] = (out[i] ?? 0) + ((color[i] ?? 0) - (out[i] ?? 0)) * s;
  };
  const paint = (x: number, y: number, z: number, out: Float32Array): void => {
    let d = 9;
    out.fill(0);
    for (const p of solid) {
      const e = p.distance(x, y, z);
      const h = clamp(0.5 + (0.5 * (d - e)) / p.k);
      mix(out, p.color, h * h * (3 - 2 * h));
      const q = Math.max(p.k - Math.abs(d - e), 0) / p.k;
      d = Math.min(d, e) - q * q * p.k * 0.25;
    }
    for (const p of cuts) mix(out, p.color, clamp(0.5 - p.distance(x, y, z) / 0.008));
    for (const p of paints) {
      const s = clamp(0.5 - (0.5 * p.distance(x, y, z)) / Math.max(p.soft, softest));
      mix(out, p.color, s * s * (3 - 2 * s));
    }
  };
  const low = [0, 1, 2].map((a) => Math.min(...solid.map((p) => (p.center[a] ?? 0) - p.reach)));
  const high = [0, 1, 2].map((a) => Math.max(...solid.map((p) => (p.center[a] ?? 0) + p.reach)));
  return { distance, paint, low, high };
}

const BLOCK = 6;
const EDGES = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]] as const;

/** `occluders` dipake buat bayangan celah: lapisan lain di karakter yang sama. */
export function mesh(surface: Surface, cell: number, occluders: readonly Surface[]): Mesh {
  const { distance, low, high } = surface;
  const pad = cell * 3;
  const [nx = 2, ny = 2, nz = 2] = [0, 1, 2].map((i) => Math.ceil(((high[i] ?? 0) - (low[i] ?? 0) + 2 * pad) / cell) + 1);
  const [ox = 0, oy = 0, oz = 0] = low.map((v) => v - pad);
  const field = new Float32Array(nx * ny * nz).fill(1);
  const slack = BLOCK * cell * 0.5 * 1.7321 * 1.35;
  const active: [number, number, number][] = [];
  const id = (i: number, j: number, k: number): number => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k += BLOCK) {
    for (let j = 0; j < ny; j += BLOCK) {
      for (let i = 0; i < nx; i += BLOCK) {
        const d = distance(ox + (i + BLOCK / 2) * cell, oy + (j + BLOCK / 2) * cell, oz + (k + BLOCK / 2) * cell);
        const on = Math.abs(d) < slack;
        if (on) active.push([i, j, k]);
        for (let c = k; c < Math.min(k + BLOCK, nz); c++) {
          for (let b = j; b < Math.min(j + BLOCK, ny); b++) {
            for (let a = i; a < Math.min(i + BLOCK, nx); a++) field[id(a, b, c)] = on ? distance(ox + a * cell, oy + b * cell, oz + c * cell) : d;
          }
        }
      }
    }
  }
  const at = (i: number, j: number, k: number): number => field[id(i, j, k)] ?? 1;
  const vertex = new Int32Array(nx * ny * nz).fill(-1);
  const points: number[] = [];
  // kubus di luar blok aktif bisa nyebrang batasnya, jadi dilebarin satu
  const cells = (fn: (i: number, j: number, k: number) => void): void => {
    for (const [i, j, k] of active) {
      for (let c = Math.max(k - 1, 0); c < Math.min(k + BLOCK, nz - 1); c++) {
        for (let b = Math.max(j - 1, 0); b < Math.min(j + BLOCK, ny - 1); b++) {
          for (let a = Math.max(i - 1, 0); a < Math.min(i + BLOCK, nx - 1); a++) fn(a, b, c);
        }
      }
    }
  };
  const v = new Float32Array(8);
  cells((i, j, k) => {
    const q = id(i, j, k);
    if ((vertex[q] ?? -1) >= 0) return;
    let inside = 0;
    for (let e = 0; e < 8; e++) {
      v[e] = at(i + (e & 1), j + ((e >> 1) & 1), k + (e >> 2));
      if ((v[e] ?? 1) < 0) inside++;
    }
    if (inside === 0 || inside === 8) return;
    let x = 0;
    let y = 0;
    let z = 0;
    let n = 0;
    for (const [a, b] of EDGES) {
      const va = v[a] ?? 1;
      const vb = v[b] ?? 1;
      if (va < 0 === vb < 0) continue;
      const t = va / (va - vb);
      x += (a & 1) + ((b & 1) - (a & 1)) * t;
      y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
      z += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
      n++;
    }
    vertex[q] = points.length / 3;
    points.push(ox + (i + x / n) * cell, oy + (j + y / n) * cell, oz + (k + z / n) * cell);
  });

  const done = new Uint8Array(nx * ny * nz);
  const indices: number[] = [];
  const quad = (i0: number, i1: number, i2: number, i3: number, flip: boolean): void => {
    const a = vertex[i0] ?? -1;
    const b = vertex[i1] ?? -1;
    const c = vertex[i2] ?? -1;
    const d = vertex[i3] ?? -1;
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) indices.push(a, b, c, a, c, d);
    else indices.push(a, c, b, a, d, c);
  };
  cells((i, j, k) => {
    const q = id(i, j, k);
    if (done[q]) return;
    done[q] = 1;
    const a = at(i, j, k) < 0;
    if (j && k && a !== at(i + 1, j, k) < 0) quad(id(i, j - 1, k - 1), id(i, j, k - 1), q, id(i, j - 1, k), a);
    if (i && k && a !== at(i, j + 1, k) < 0) quad(id(i - 1, j, k - 1), id(i - 1, j, k), q, id(i, j, k - 1), a);
    if (i && j && a !== at(i, j, k + 1) < 0) quad(id(i - 1, j - 1, k), id(i, j - 1, k), q, id(i - 1, j, k), a);
  });

  const count = points.length / 3;
  const positions = new Float32Array(points);
  const normals = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const h = cell * 0.6;
  const color = new Float32Array(3);
  const occluded = (x: number, y: number, z: number): number => {
    let d = distance(x, y, z);
    for (const o of occluders) {
      if (o === surface) continue;
      const near = 0.14;
      if (x < (o.low[0] ?? 0) - near || x > (o.high[0] ?? 0) + near || y < (o.low[1] ?? 0) - near || y > (o.high[1] ?? 0) + near || z < (o.low[2] ?? 0) - near || z > (o.high[2] ?? 0) + near) continue;
      d = Math.min(d, o.distance(x, y, z));
    }
    return d;
  };
  for (let q = 0; q < count; q++) {
    let x = positions[q * 3] ?? 0;
    let y = positions[q * 3 + 1] ?? 0;
    let z = positions[q * 3 + 2] ?? 0;
    let gx = 0;
    let gy = 0;
    let gz = 0;
    // dua kali: tarik titik ke permukaan asli, terus ambil arah normalnya di situ
    for (let pass = 0; pass < 2; pass++) {
      gx = distance(x + h, y, z) - distance(x - h, y, z);
      gy = distance(x, y + h, z) - distance(x, y - h, z);
      gz = distance(x, y, z + h) - distance(x, y, z - h);
      const l = Math.hypot(gx, gy, gz) || 1;
      gx /= l;
      gy /= l;
      gz /= l;
      if (pass) break;
      const d = clamp(distance(x, y, z), -cell * 0.4, cell * 0.4);
      x -= gx * d;
      y -= gy * d;
      z -= gz * d;
    }
    positions.set([x, y, z], q * 3);
    normals.set([gx, gy, gz], q * 3);
    let shade = 0;
    for (const [step, weight] of [[0.018, 1.2], [0.05, 0.9], [0.11, 0.55]] as const) {
      shade += (weight * Math.max(0, step - occluded(x + gx * step, y + gy * step, z + gz * step))) / step;
    }
    const ao = 1 - 0.62 * clamp(shade * 0.5);
    surface.paint(x, y, z, color);
    // celah dibikin lebih anget, bukan abu-abu
    colors.set([(color[0] ?? 0) * ao ** 0.85, (color[1] ?? 0) * ao, (color[2] ?? 0) * ao ** 0.95], q * 3);
  }
  return { positions, normals, colors, indices: new Uint32Array(indices) };
}
