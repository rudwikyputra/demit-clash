/**
 * "Tanah liat digital" (diambil dari Gasspol, ditulis ulang pake TypeScript): tiap bentuk
 * ngasih tau seberapa jauh sebuah titik dari permukaannya, terus dilebur lembut jadi satu.
 * Satuannya "satuan boneka": karakter orang tingginya sekitar 1,2. +Z ke depan.
 */

export type Vec = readonly [number, number, number];

export interface Prim {
  /** bola pembatas, buat motong hitungan */
  center: Vec;
  reach: number;
  distance: (x: number, y: number, z: number) => number;
  /** warna linear */
  color: Vec;
  /** lebar sambungan lembut */
  k: number;
  /** 0 nambah, 1 ngerok, 2 cuma ngecat */
  op: 0 | 1 | 2;
  /** lebar pinggiran cat */
  soft: number;
}

export interface Opt {
  k?: number;
  /** rotasi euler XYZ (radian) */
  rot?: Vec;
}

const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);

function channel(v: number): number {
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

/** "#rrggbb" jadi warna linear, sama kayak yang dipake three.js. */
export function linear(hex: string): Vec {
  const n = Number.parseInt(hex.slice(1), 16);
  return [channel(((n >> 16) & 255) / 255), channel(((n >> 8) & 255) / 255), channel((n & 255) / 255)];
}

function prim(center: Vec, reach: number, color: string, k: number, distance: Prim["distance"]): Prim {
  return { center, reach, distance, color: linear(color), k, op: 0, soft: 0.01 };
}

/** Balikan rotasi euler XYZ, biar bentuknya bisa dihitung di ruang lokal. */
function local(c: Vec, rot: Vec | undefined, f: (x: number, y: number, z: number) => number): Prim["distance"] {
  const [cx, cy, cz] = c;
  if (!rot) return (x, y, z) => f(x - cx, y - cy, z - cz);
  const [a, b, d] = [Math.cos(rot[0]), Math.cos(rot[1]), Math.cos(rot[2])];
  const [e, g, h] = [Math.sin(rot[0]), Math.sin(rot[1]), Math.sin(rot[2])];
  // matriks rotasi (urutan XYZ kayak three.js), dipake transpose-nya
  const m00 = b * d;
  const m01 = -b * h;
  const m02 = g;
  const m10 = a * h + e * d * g;
  const m11 = a * d - e * h * g;
  const m12 = -e * b;
  const m20 = e * h - a * d * g;
  const m21 = e * d + a * h * g;
  const m22 = a * b;
  return (x, y, z) => {
    const px = x - cx;
    const py = y - cy;
    const pz = z - cz;
    return f(m00 * px + m10 * py + m20 * pz, m01 * px + m11 * py + m21 * pz, m02 * px + m12 * py + m22 * pz);
  };
}

/** Kapsul dari `a` ke `b`, tebelnya berubah dari `ra` ke `rb`. */
export function cap(a: Vec, b: Vec, ra: number, rb: number, color: string, k = 0.03): Prim {
  const [ax, ay, az] = a;
  const bx = b[0] - ax;
  const by = b[1] - ay;
  const bz = b[2] - az;
  const len2 = bx * bx + by * by + bz * bz || 1e-9;
  return prim([ax + bx / 2, ay + by / 2, az + bz / 2], Math.sqrt(len2) / 2 + Math.max(ra, rb), color, k, (x, y, z) => {
    const px = x - ax;
    const py = y - ay;
    const pz = z - az;
    const t = clamp((px * bx + py * by + pz * bz) / len2);
    const dx = px - bx * t;
    const dy = py - by * t;
    const dz = pz - bz * t;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t);
  });
}

/** Bulat lonjong. */
export function ell(c: Vec, r: Vec, color: string, o: Opt = {}): Prim {
  const [rx, ry, rz] = r;
  const least = Math.min(rx, ry, rz);
  return prim(c, Math.max(rx, ry, rz), color, o.k ?? 0.03, local(c, o.rot, (x, y, z) => {
    const a = x / rx;
    const b = y / ry;
    const d = z / rz;
    const k0 = Math.sqrt(a * a + b * b + d * d);
    if (k0 < 1e-6) return -least;
    const e = a / rx;
    const f = b / ry;
    const g = d / rz;
    return (k0 * (k0 - 1)) / Math.sqrt(e * e + f * f + g * g);
  }));
}

export const ball = (c: Vec, r: number, color: string, k = 0.01): Prim => ell(c, [r, r, r], color, { k });

/** Kotak sudut tumpul; `half` setengah ukuran. */
export function box(c: Vec, half: Vec, round: number, color: string, o: Opt = {}): Prim {
  const [hx, hy, hz] = half;
  return prim(c, Math.hypot(hx, hy, hz), color, o.k ?? 0.02, local(c, o.rot, (x, y, z) => {
    const qx = Math.abs(x) - hx + round;
    const qy = Math.abs(y) - hy + round;
    const qz = Math.abs(z) - hz + round;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - round;
  }));
}

/** Tabung sumbu Y. */
export function cyl(c: Vec, radius: number, halfHeight: number, round: number, color: string, o: Opt = {}): Prim {
  return prim(c, Math.hypot(radius, halfHeight), color, o.k ?? 0.02, local(c, o.rot, (x, y, z) => {
    const a = Math.sqrt(x * x + z * z) - radius + round;
    const b = Math.abs(y) - halfHeight + round;
    return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - round;
  }));
}

/** Gelang rebah; `sx` buat lonjong ke samping. */
export function tor(c: Vec, radius: number, thick: number, color: string, o: Opt & { sx?: number } = {}): Prim {
  const sx = o.sx ?? 1;
  return prim(c, radius * Math.max(1, sx) + thick, color, o.k ?? 0.01, local(c, o.rot, (x, y, z) => {
    const q = Math.sqrt((x / sx) * (x / sx) + z * z) - radius;
    return Math.sqrt(q * q + y * y) - thick;
  }));
}

/** Pipa mulus lewat beberapa titik (Catmull-Rom). */
export function line(points: readonly Vec[], ra: number, rb: number, color: string, k = 0.02): Prim {
  const n = points.length - 1;
  const at = (i: number): Vec => points[Math.round(clamp(i, 0, n))] ?? [0, 0, 0];
  const curve = (i: number, t: number): Vec => {
    const p = (axis: 0 | 1 | 2): number => {
      const p1 = at(i)[axis];
      const p2 = at(i + 1)[axis];
      const p0 = i > 0 ? at(i - 1)[axis] : 2 * p1 - p2;
      const p3 = i + 2 <= n ? at(i + 2)[axis] : 2 * p2 - p1;
      return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
    };
    return [p(0), p(1), p(2)];
  };
  const segments: Prim[] = [];
  const steps = n > 1 ? 4 : 1;
  for (let i = 0; i < n; i++) {
    for (let q = 0; q < steps; q++) {
      const u = (i + q / steps) / n;
      const v = (i + (q + 1) / steps) / n;
      segments.push(cap(curve(i, q / steps), curve(i, (q + 1) / steps), ra + (rb - ra) * u, ra + (rb - ra) * v, color));
    }
  }
  return union(segments, color, k);
}

/** Gabungan tajam beberapa bentuk jadi satu. */
function union(parts: readonly Prim[], color: string, k: number): Prim {
  const low = [0, 1, 2].map((a) => Math.min(...parts.map((p) => (p.center[a] ?? 0) - p.reach)));
  const high = [0, 1, 2].map((a) => Math.max(...parts.map((p) => (p.center[a] ?? 0) + p.reach)));
  const center: Vec = [((low[0] ?? 0) + (high[0] ?? 0)) / 2, ((low[1] ?? 0) + (high[1] ?? 0)) / 2, ((low[2] ?? 0) + (high[2] ?? 0)) / 2];
  const reach = Math.hypot((high[0] ?? 0) - center[0], (high[1] ?? 0) - center[1], (high[2] ?? 0) - center[2]);
  return prim(center, reach, color, k, (x, y, z) => {
    let d = 9;
    for (const s of parts) d = Math.min(d, s.distance(x, y, z));
    return d;
  });
}

/** Kain jatuh melebar ke bawah, berlipat, ujungnya bergelombang. */
export function skirt(top: number, bottom: number, topR: number, bottomR: number, folds: number, deep: number, color: string, k = 0.04, torn = 0.03): Prim {
  const wide = bottomR * 1.2;
  const mid = (top + bottom) / 2;
  return prim([0, mid, 0], Math.hypot(wide, (top - bottom) / 2, wide), color, k, (x, y, z) => {
    const around = Math.atan2(z / deep, x);
    const t = clamp((top - y) / (top - bottom));
    const wave = Math.sin(around * folds + y * 2.5) * 0.1 + Math.sin(around * (folds * 2 + 1) - y * 4) * 0.035;
    const radius = (topR + (bottomR - topR) * t ** 1.35) * (1 + wave * t);
    const hem = bottom + torn * Math.abs(Math.sin(around * 4.5)) + torn * 0.5 * Math.abs(Math.sin(around * 11 + 1));
    return Math.max((Math.hypot(x, z / deep) - radius) * 0.75, y - top, hem - y);
  });
}

/** Senyum: bulan sabit buat ngerok mulut atau deretan gigi di dalamnya. */
export function crescent(c: Vec, r: Vec, lift: number, color: string, tilt = 0, fat = 1.2): Prim {
  const outer = ell([0, 0, 0], r, color);
  const inner = ell([0, lift, 0], [r[0] * 1.35, r[1] * fat, r[2] * 2], color);
  return prim(c, Math.max(...r), color, 0.008, local(c, tilt ? [0, 0, tilt] : undefined, (x, y, z) => Math.max(outer.distance(x, y, z), -inner.distance(x, y, z))));
}

export const cut = (p: Prim, k = p.k): Prim => ({ ...p, op: 1, k });
export const paint = (p: Prim, soft = 0.01): Prim => ({ ...p, op: 2, soft });
