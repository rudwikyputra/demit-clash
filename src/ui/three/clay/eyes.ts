/** Mata ala Gasspol: bola mata bercincin (iris, pupil), dua titik kilau, kelopak, garis bulu mata. */
import { linear, type Vec } from "./shapes.ts";
import type { Bone, EyeSpec, Material } from "./spec.ts";

export interface Patch {
  bone: Bone;
  mat: Material;
  positions: number[];
  normals: number[];
  colors: number[];
  indices: number[];
}

const SEGMENTS = 18;
const patch = (bone: Bone, mat: Material): Patch => ({ bone, mat, positions: [], normals: [], colors: [], indices: [] });
const mixColor = (a: Vec, b: Vec, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const times = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];

/** Pindahin titik dari ruang mata (z = arah pandang) ke ruang badan. */
function placer(e: EyeSpec): (p: Vec, n: Vec) => [Vec, Vec] {
  const cos = Math.cos(e.yaw);
  const sin = Math.sin(e.yaw);
  const turn = (v: Vec): Vec => [v[0] * cos + v[2] * sin, v[1], -v[0] * sin + v[2] * cos];
  return (p, n) => {
    const at = turn([p[0] * e.stretch[0], p[1] * e.stretch[1], p[2] * e.stretch[2]]);
    const raw: Vec = [n[0] / e.stretch[0], n[1] / e.stretch[1], n[2] / e.stretch[2]];
    const length = Math.hypot(...raw) || 1;
    return [[at[0] + e.at[0], at[1] + e.at[1], at[2] + e.at[2]], turn(times(raw, 1 / length))];
  };
}

/** Jaring (baris x kolom) jadi segitiga. */
function grid(target: Patch, rows: number, cols: number, point: (row: number, col: number) => [Vec, Vec, Vec]): void {
  const base = target.positions.length / 3;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const [p, n, color] = point(r, c);
      target.positions.push(...p);
      target.normals.push(...n);
      target.colors.push(...color);
    }
  }
  for (let r = 0; r + 1 < rows; r++) {
    for (let c = 0; c + 1 < cols; c++) {
      const a = base + r * cols + c;
      target.indices.push(a, a + cols, a + cols + 1, a, a + cols + 1, a + 1);
    }
  }
}

export function buildEye(e: EyeSpec): Patch[] {
  const place = placer(e);
  const R = e.r;
  const ball = patch("eyes", "gloss");
  const shine = patch("eyes", "glow");
  const lash = patch("eyes", "matte");
  const out = [ball, shine, lash];
  const iris = 0.76;
  const pupil = e.pupil;
  const dark: Vec = linear("#07050b");
  const top = linear(e.iris);
  const low = linear(e.iris2);
  const white = linear(e.white);
  // cincin ditaro pas di batas warna biar tepinya tajam
  const rings = [0, pupil * 0.6, pupil, pupil + 0.001, (pupil + iris) / 2, iris * 0.9, iris, iris + 0.001, 1.12, 1.55, 1.95];
  grid(ball, rings.length, SEGMENTS + 1, (row, col) => {
    const theta = rings[row] ?? 0;
    const phi = (col / SEGMENTS) * Math.PI * 2;
    const dir: Vec = [Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)];
    let color: Vec;
    if (row <= 2) color = dark;
    else if (row <= 6) {
      const bottom = 0.5 - 0.5 * Math.sin(phi);
      color = times(mixColor(top, times(low, 1.25), bottom), row === 6 ? 0.3 : row === 5 ? 0.8 : 1);
    } else color = times(white, (dir[1] > 0.45 ? 0.72 : 1) * (theta > 1.3 ? 0.75 : 1));
    const [p, n] = place(times(dir, R), dir);
    return [p, n, color];
  });
  for (const [x, y, z, size] of [[-0.36, 0.44, 0.82, 0.17], [0.34, -0.3, 0.89, 0.08]] as const) {
    const length = Math.hypot(x, y, z);
    const d: Vec = [x / length, y / length, z / length];
    const side = Math.hypot(d[2], d[0]);
    const u: Vec = [d[2] / side, 0, -d[0] / side];
    const v: Vec = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    grid(shine, 2, 9, (row, col) => {
      const a = (col / 8) * Math.PI * 2;
      const s = row * size * R;
      const lift = R * (row ? 1.012 : 1.03);
      const at: Vec = [d[0] * lift + (u[0] * Math.cos(a) + v[0] * Math.sin(a)) * s, d[1] * lift + (u[1] * Math.cos(a) + v[1] * Math.sin(a)) * s, d[2] * lift + (u[2] * Math.cos(a) + v[2] * Math.sin(a)) * s];
      const [p, n] = place(at, d);
      return [p, n, [1, 1, 1]];
    });
  }
  // kelopak atas: setengah kubah yang diangkat ke belakang sebesar `open`
  const open = e.lid === null ? Math.min(1.05, e.open + 0.18) : e.open;
  const lift = (p: Vec): Vec => {
    const y = p[1] * Math.cos(open) + p[2] * Math.sin(open);
    const z = -p[1] * Math.sin(open) + p[2] * Math.cos(open);
    return [p[0] * Math.cos(e.tilt) - y * Math.sin(e.tilt), p[0] * Math.sin(e.tilt) + y * Math.cos(e.tilt), z];
  };
  if (e.lid !== null) {
    const lid = patch("head", "skin");
    const color = linear(e.lid);
    grid(lid, 6, 13, (row, col) => {
      const elevation = (row / 5) * (Math.PI / 2);
      const around = -0.25 + (col / 12) * (Math.PI + 0.5);
      const dir: Vec = [Math.cos(elevation) * Math.cos(around), Math.sin(elevation), Math.cos(elevation) * Math.sin(around)];
      const normal = lift(dir);
      const [p, n] = place(times(normal, R * 1.09), normal);
      return [p, n, times(color, row === 0 ? 0.7 : 1)];
    });
    out.push(lid);
  }
  const line = linear("#1a0e14");
  grid(lash, 5, 13, (row, col) => {
    const around = 0.06 + (col / 12) * (Math.PI - 0.12);
    const turn = (row / 4) * Math.PI * 2;
    const thick = R * 0.075 * (0.35 + 0.65 * Math.sin(around));
    const axis: Vec = [Math.cos(around), 0, Math.sin(around)];
    const dir: Vec = [axis[0] * Math.cos(turn), Math.sin(turn), axis[2] * Math.cos(turn)];
    const at: Vec = [axis[0] * R * 1.1 + dir[0] * thick, dir[1] * thick, axis[2] * R * 1.1 + dir[2] * thick];
    const [p, n] = place(lift(at), lift(dir));
    return [p, n, line];
  });
  return out;
}
