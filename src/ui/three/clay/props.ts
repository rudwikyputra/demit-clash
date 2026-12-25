/** Topi, hiasan kepala, dan barang bawaan. Semua dalam ruang badan standar. */
import { fine, grip, lay, PI, shade, type Side, arm_ } from "./kit.ts";
import { ball, box, cap, cut, cyl, ell, line, type Prim, tor, type Vec } from "./shapes.ts";
import type { Layer } from "./spec.ts";

const BOTH = [-1, 1] as const;
const ring = <T>(n: number, fn: (angle: number, i: number) => T): T[] => Array.from({ length: n }, (_, i) => fn((i / n) * PI * 2, i));

/* ------------------------------------------------------------------ kepala */

export function helm(color: string, trim: string): Layer[] {
  return [
    lay("head", "gloss", 0.01, ell([0, 1.045, -0.012], [0.206, 0.152, 0.196], color, { k: 0.02 }), cut(box([0, 0.9, 0], [0.4, 0.14, 0.4], 0.01, shade(color, 0.6)), 0.008), tor([0, 1.043, -0.012], 0.196, 0.018, trim)),
    fine(lay("head", "metal", 0.006, ell([0, 1.11, 0.165], [0.034, 0.038, 0.016], "#ffc93c", { rot: [-0.45, 0, 0] }))),
  ];
}

export function topi(color: string, button = "#f3ecdc"): Layer[] {
  return [lay("head", "cloth", 0.01, ell([0, 1.055, -0.015], [0.198, 0.125, 0.19], color, { k: 0.02 }), cut(box([0, 0.9, 0], [0.4, 0.145, 0.4], 0.01, shade(color, 0.6)), 0.008), ell([0, 1.062, 0.2], [0.11, 0.016, 0.085], shade(color, 0.82), { rot: [0.12, 0, 0], k: 0.012 }), ball([0, 1.18, -0.02], 0.022, button))];
}

export function peci(color = "#f7f2e4"): Layer[] {
  return [lay("head", "cloth", 0.0095, cyl([0, 1.125, -0.018], 0.14, 0.055, 0.035, color, { rot: [-0.1, 0, 0] }), tor([0, 1.09, -0.014], 0.138, 0.008, shade(color, 0.72), { rot: [-0.1, 0, 0] }))];
}

export function ikat(color: string, o: { y?: number; tail?: boolean } = {}): Layer[] {
  const y = o.y ?? 1.055;
  const prims: Prim[] = [tor([0, y, -0.018], 0.176, 0.022, color, { rot: [-0.08, 0, 0], sx: 1.06 })];
  if (o.tail !== false) for (const s of BOTH) prims.push(line([[0, y - 0.01, -0.195], [s * 0.04, y - 0.07, -0.23], [s * 0.075, y - 0.15, -0.225]], 0.026, 0.016, color));
  return [lay("head", "cloth", 0.008, prims)];
}

export function udeng(color: string, accent: string): Layer[] {
  return [lay("head", "cloth", 0.0095, ell([0, 1.075, -0.035], [0.186, 0.1, 0.17], color, { k: 0.02 }), tor([0, 1.055, -0.02], 0.168, 0.028, color, { rot: [-0.14, 0, 0], sx: 1.07 }), tor([0, 1.075, -0.022], 0.17, 0.007, accent, { rot: [-0.14, 0, 0], sx: 1.07 }), cap([0.03, 1.09, 0.14], [0.08, 1.19, 0.13], 0.036, 0.006, color, 0.015))];
}

export function tanduk(color = "#f1e3bd", size = 1): Layer[] {
  return [fine(lay("head", "gloss", 0.0075, BOTH.map((s) => line([[s * 0.11, 1.09, 0.04], [s * (0.11 + 0.06 * size), 1.09 + 0.085 * size, 0.045], [s * (0.11 + 0.065 * size), 1.09 + 0.165 * size, 0.02]], 0.04 * size, 0.006, color))))];
}

export function kuping(color: string, inner: string, spread = 0.12, tall = 0.19): Layer[] {
  return [lay("head", "hair", 0.0095, BOTH.map((s) => [cap([s * spread, 1.07, -0.02], [s * (spread + 0.075), 1.07 + tall, -0.03], 0.064, 0.008, color, 0.02), cut(cap([s * (spread + 0.012), 1.11, 0.035], [s * (spread + 0.062), 1.02 + tall, 0.015], 0.028, 0.004, inner), 0.012)]).flat())];
}

export function rol(color = "#f775ac"): Layer[] {
  return [lay("head", "gloss", 0.008, ([[-0.11, 1.145, 0.45], [0, 1.175, 0], [0.11, 1.145, -0.45]] as const).map(([x, y, tilt]) => [cyl([x, y, 0.04], 0.042, 0.052, 0.014, color, { rot: [0, 0, PI / 2 + tilt] }), tor([x, y, 0.04], 0.042, 0.006, shade(color, 0.75), { rot: [0, 0, PI / 2 + tilt] })]).flat())];
}

export function kabuto(): Layer[] {
  const red = "#a8222e";
  return [
    lay("head", "gloss", 0.01, ell([0, 1.05, -0.015], [0.21, 0.148, 0.2], red, { k: 0.02 }), cut(box([0, 0.905, 0], [0.4, 0.14, 0.4], 0.01, "#5a1018"), 0.008), tor([0, 1.048, -0.015], 0.2, 0.02, "#ffc93c"),
      BOTH.map((s) => box([s * 0.195, 0.985, -0.04], [0.022, 0.085, 0.105], 0.018, "#7d1a26", { rot: [0, 0, s * 0.3] })), box([0, 0.99, -0.17], [0.15, 0.075, 0.025], 0.018, "#7d1a26", { rot: [0.3, 0, 0] })),
    fine(lay("head", "metal", 0.0065, BOTH.map((s) => line([[s * 0.03, 1.13, 0.175], [s * 0.1, 1.19, 0.18], [s * 0.14, 1.29, 0.15]], 0.02, 0.006, "#ffd34d")), ball([0, 1.125, 0.18], 0.028, "#ffd34d"))),
  ];
}

export function hoodNinja(color: string, band = "#df3f3c"): Layer[] {
  return [
    lay("head", "cloth", 0.01, ell([0, 0.958, -0.008], [0.197, 0.192, 0.19], color, { k: 0.02 }), cut(box([0, 0.962, 0.19], [0.135, 0.056, 0.12], 0.045, shade(color, 0.7)), 0.012), cap([0, 0.8, 0], [0, 0.73, 0], 0.085, 0.11, color, 0.04)),
    fine(lay("head", "cloth", 0.008, tor([0, 1.062, -0.015], 0.172, 0.016, band, { sx: 1.06 }), BOTH.map((s) => line([[0.02, 1.05, -0.19], [0.05 + s * 0.03, 0.98, -0.25], [0.08 + s * 0.05, 0.9, -0.245]], 0.022, 0.014, band)))),
  ];
}

export function capingGunung(): Layer[] {
  return [lay("head", "matte", 0.011, cap([0, 1.12, -0.02], [0, 1.24, -0.02], 0.17, 0.02, "#d9b469", 0.05), cyl([0, 1.11, -0.02], 0.3, 0.012, 0.008, "#d9b469", { rot: [-0.1, 0, 0] }), tor([0, 1.11, -0.02], 0.29, 0.01, "#a9823f", { rot: [-0.1, 0, 0] }))];
}

export function topiLebar(color: string, band: string): Layer[] {
  return [lay("head", "leather", 0.01, cyl([0, 1.09, -0.015], 0.3, 0.013, 0.01, color, { rot: [-0.12, 0, 0] }), cyl([0, 1.155, -0.025], 0.135, 0.075, 0.045, color, { rot: [-0.12, 0, 0] }), cut(ell([0, 1.245, -0.03], [0.035, 0.03, 0.12], shade(color, 0.7)), 0.03), tor([0, 1.112, -0.018], 0.138, 0.015, band, { rot: [-0.12, 0, 0] }))];
}

export function topiSihir(color: string, band: string): Layer[] {
  return [lay("head", "cloth", 0.0105, cyl([0, 1.095, -0.015], 0.3, 0.012, 0.01, color, { rot: [-0.14, 0, 0] }), cap([0, 1.11, -0.02], [0.01, 1.29, -0.06], 0.155, 0.055, color, 0.03), line([[0.01, 1.29, -0.06], [0.05, 1.37, -0.1], [0.15, 1.36, -0.14]], 0.055, 0.008, color), tor([0, 1.13, -0.022], 0.15, 0.018, band, { rot: [-0.14, 0, 0] })), fine(lay("head", "glow", 0.006, ball([0.155, 1.355, -0.14], 0.02, "#ffe27a")))];
}

export function topiBulu(color: string): Layer[] {
  return [lay("head", "cloth", 0.01, ell([0, 1.07, -0.03], [0.195, 0.105, 0.19], color, { k: 0.02 }), cap([0, 1.085, 0.03], [0, 1.075, 0.27], 0.085, 0.01, color, 0.04), cut(box([0, 0.9, 0], [0.4, 0.14, 0.4], 0.01, shade(color, 0.7)), 0.008)), fine(lay("head", "hair", 0.0065, line([[0.13, 1.12, -0.02], [0.2, 1.23, -0.09], [0.22, 1.33, -0.16]], 0.032, 0.006, "#df3f3c")))];
}

export function helmKsatria(): Layer[] {
  return [
    lay("head", "metal", 0.01, ell([0, 1.035, -0.012], [0.208, 0.168, 0.198], "#c9d2e6", { k: 0.02 }), cut(box([0, 0.905, 0], [0.4, 0.13, 0.4], 0.01, "#4a5270"), 0.008), tor([0, 1.038, -0.012], 0.198, 0.016, "#8a93ad"), box([0, 1.0, 0.178], [0.018, 0.085, 0.018], 0.012, "#8a93ad"), BOTH.map((s) => ell([s * 0.185, 0.965, 0.02], [0.03, 0.085, 0.085], "#aab4d0", { k: 0.015 }))),
    fine(lay("head", "cloth", 0.009, line([[0, 1.19, 0.02], [0, 1.29, -0.08], [0, 1.25, -0.2], [0, 1.13, -0.25]], 0.045, 0.022, "#df3f3c"))),
  ];
}

export function pitaMiko(): Layer[] {
  return [fine(lay("head", "cloth", 0.0075, BOTH.map((s) => [cap([0, 1.13, -0.19], [s * 0.13, 1.2, -0.19], 0.012, 0.055, "#fbf7ea", 0.01), line([[s * 0.02, 1.11, -0.2], [s * 0.05, 1.0, -0.25]], 0.02, 0.012, "#df3f3c")]).flat(), ball([0, 1.13, -0.2], 0.035, "#df3f3c")))];
}

export function kacamataLas(): Layer[] {
  return [
    lay("head", "leather", 0.008, tor([0, 1.06, -0.016], 0.18, 0.014, "#8a5529", { rot: [-0.12, 0, 0], sx: 1.04 })),
    fine(lay("head", "metal", 0.0065, BOTH.map((s) => tor([s * 0.06, 1.083, 0.163], 0.038, 0.012, "#ffc93c", { rot: [PI / 2 - 0.35, 0, 0] })))),
    fine(lay("head", "gloss", 0.0065, BOTH.map((s) => ell([s * 0.06, 1.083, 0.162], [0.034, 0.034, 0.014], "#8fe6ff", { rot: [-0.35, 0, 0] })))),
  ];
}

/** Ikatan kain di ubun-ubun pocong. */
export function simpulKafan(): Layer[] {
  return [lay("head", "cloth", 0.009, cap([0, 1.12, -0.02], [0.03, 1.24, -0.025], 0.045, 0.07, "#f3f2fb", 0.03), ring(5, (a) => cap([0.035, 1.24, -0.025], [0.035 + Math.cos(a) * 0.075, 1.31 + Math.sin(a * 2) * 0.015, -0.025 + Math.sin(a) * 0.06], 0.028, 0.008, "#eceafa", 0.015)), tor([0.012, 1.17, -0.022], 0.05, 0.015, "#c4c2dc", { rot: [0, 0, -0.22] }))];
}

/** Mahkota kecil buat fusion dua karakter yang sama. */
export function mahkota(): Layer[] {
  return [fine(lay("head", "metal", 0.007, cyl([0, 1.19, -0.02], 0.085, 0.028, 0.008, "#ffc93c"), cut(cyl([0, 1.21, -0.02], 0.068, 0.04, 0.005, "#c99a1c"), 0.004), ring(5, (a) => cap([Math.sin(a) * 0.078, 1.21, -0.02 + Math.cos(a) * 0.078], [Math.sin(a) * 0.092, 1.27, -0.02 + Math.cos(a) * 0.092], 0.018, 0.005, "#ffd34d", 0.01)), ball([0, 1.19, 0.066], 0.018, "#df3f3c")))];
}

/* ------------------------------------------------------------------ barang di tangan */

const off = (p: Vec, x: number, y: number, z: number): Vec => [p[0] + x, p[1] + y, p[2] + z];

export function pentungan(s: Side): Layer[] {
  const g = grip(s);
  return [fine(lay(arm_(s), "gloss", 0.0065, cap(off(g, 0, -0.04, -0.02), off(g, s * 0.035, 0.22, 0.12), 0.019, 0.032, "#8a5529", 0.008), tor(off(g, 0, -0.008, -0.002), 0.026, 0.01, "#2c2641", { rot: [0.5, 0, 0] })))];
}

export function tutupPanci(s: Side): Layer[] {
  const c = off(grip(s), s * 0.03, 0.02, 0.055);
  return [fine(lay(arm_(s), "metal", 0.0085, cyl(c, 0.135, 0.014, 0.01, "#c9d2e6", { rot: [PI / 2, 0, 0] }), tor(c, 0.13, 0.013, "#7d869f", { rot: [PI / 2, 0, 0] }), ball(off(c, 0, 0, 0.03), 0.032, "#2c2641", 0.008)))];
}

export function sapu(s: Side): Layer[] {
  const g = grip(s);
  const top = off(g, s * 0.07, 0.36, 0.11);
  return [
    fine(lay(arm_(s), "gloss", 0.007, cap(off(g, -s * 0.025, -0.14, -0.04), top, 0.016, 0.016, "#a9713c", 0.006), tor(off(top, s * 0.002, 0.012, 0.004), 0.028, 0.013, "#df3f3c", { rot: [0.3, 0, -s * 0.2] }))),
    fine(lay(arm_(s), "matte", 0.0085, Array.from({ length: 11 }, (_, i) => line([top, off(top, s * 0.01 + (i - 5) * 0.012, 0.1, 0.025 + (i % 3 - 1) * 0.022), off(top, s * 0.02 + (i - 5) * 0.026, 0.205 - Math.abs(i - 5) * 0.008, 0.045 + (i % 3 - 1) * 0.03)], 0.019, 0.006, i % 2 ? "#e8bd58" : "#c99a3a")))),
  ];
}

export function katapel(s: Side): Layer[] {
  const g = grip(s);
  const mid = off(g, 0, 0.06, 0.035);
  return [
    fine(lay(arm_(s), "gloss", 0.006, cap(off(g, 0, -0.04, 0), mid, 0.015, 0.016, "#8a5529"), BOTH.map((k) => cap(mid, off(mid, k * 0.05, 0.08, 0.015), 0.015, 0.012, "#8a5529", 0.012)))),
    fine(lay(arm_(s), "matte", 0.0055, line([off(mid, -0.05, 0.075, 0.015), off(mid, 0, 0.03, -0.045), off(mid, 0.05, 0.075, 0.015)], 0.007, 0.007, "#ff5d4a"))),
  ];
}

export function tasbih(s: Side): Layer[] {
  const g = grip(s);
  return [fine(lay(arm_(s), "gloss", 0.0055, ring(14, (a) => ball([g[0] + s * 0.01 + Math.cos(a) * 0.045, g[1] - 0.05 + Math.sin(a) * 0.066, g[2] + 0.02], 0.0135, "#bd7c3a", 0.004))))];
}

export function mangkok(s: Side): Layer[] {
  const c = off(grip(s), 0, 0.012, 0.055);
  return [
    fine(lay(arm_(s), "gloss", 0.0075, ell(c, [0.085, 0.062, 0.085], "#fbf7ea"), cut(box(off(c, 0, 0.075, 0), [0.12, 0.07, 0.12], 0.002, "#fbf7ea"), 0.006), tor(off(c, 0, 0.005, 0), 0.082, 0.009, "#df3f3c"))),
    fine(lay(arm_(s), "matte", 0.0065, ([[-0.032, 0], [0.032, 0.012], [0, -0.03]] as const).map(([x, z]) => ball(off(c, x, 0.018, z), 0.034, "#a9714f")), ball(off(c, 0.012, 0.055, 0.008), 0.012, "#56a35c"))),
  ];
}

export function sendokSup(s: Side): Layer[] {
  const g = grip(s);
  return [fine(lay(arm_(s), "metal", 0.0065, cap(off(g, 0, -0.03, -0.02), off(g, s * 0.03, 0.15, 0.12), 0.012, 0.012, "#c9d2e6"), ell(off(g, s * 0.035, 0.175, 0.14), [0.052, 0.038, 0.052], "#c9d2e6", { k: 0.008 }), cut(ell(off(g, s * 0.035, 0.195, 0.152), [0.042, 0.032, 0.042], "#8a93ad"), 0.006)))];
}

export function sate(s: Side): Layer[] {
  const g = grip(s);
  const stick = (dx: number): Layer => {
    const to = off(g, s * 0.02 + dx, 0.2, 0.1);
    const at = (t: number): Vec => [g[0] + (to[0] - g[0]) * t, g[1] + (to[1] - g[1]) * t, g[2] + (to[2] - g[2]) * t];
    return fine(lay(arm_(s), "gloss", 0.006, cap(off(g, 0, -0.03, -0.015), to, 0.007, 0.005, "#d9b469", 0.004), [0.5, 0.68, 0.86].map((t) => ball(at(t), 0.027, t > 0.6 && t < 0.8 ? "#7d3a18" : "#a9521f", 0.008))));
  };
  return [stick(-0.045), stick(0.025)];
}

export function toa(s: Side): Layer[] {
  const g = grip(s);
  const back = off(g, 0, 0.035, 0);
  const front = off(g, 0, 0.055, 0.15);
  return [fine(lay(arm_(s), "gloss", 0.0085, cap(back, front, 0.028, 0.092, "#df3f3c", 0.01), cut(ell(off(front, 0, 0.004, 0.075), [0.072, 0.072, 0.07], "#8a1f1c"), 0.006), tor(off(front, 0, 0.003, 0.028), 0.086, 0.01, "#fbf7ea", { rot: [PI / 2 - 0.12, 0, 0] })))];
}

export function pedang(s: Side, blade = "#dfe6f6", o: { length?: number; wide?: number; guard?: string } = {}): Layer[] {
  const g = grip(s);
  const len = o.length ?? 0.34;
  const dir: Vec = [s * 0.14, 0.82, 0.55];
  const at = (t: number): Vec => [g[0] + dir[0] * t, g[1] + dir[1] * t, g[2] + dir[2] * t];
  const w = o.wide ?? 0.022;
  return [
    fine(lay(arm_(s), "metal", 0.0055, cap(at(0.05), at(len), w, 0.004, blade, 0.004))),
    fine(lay(arm_(s), "leather", 0.0065, cap(at(-0.075), at(0.035), 0.015, 0.015, "#2c2641"), cyl(at(0.05), 0.04, 0.008, 0.004, o.guard ?? "#ffc93c", { rot: [0.58, 0, -s * 0.16] }))),
  ];
}

export function kunai(s: Side): Layer[] {
  const g = grip(s);
  return [fine(lay(arm_(s), "metal", 0.0055, cap(off(g, 0, 0.02, 0.02), off(g, 0, 0.055, 0.065), 0.03, 0.022, "#aab4d0", 0.006), cap(off(g, 0, 0.055, 0.065), off(g, 0, 0.11, 0.14), 0.024, 0.002, "#aab4d0", 0.006), tor(off(g, 0, -0.04, -0.03), 0.02, 0.007, "#5a6078", { rot: [0, 0, PI / 2] })))];
}

export function busur(s: Side, color: string): Layer[] {
  const g = off(grip(s), 0, 0, 0.02);
  return [
    fine(lay(arm_(s), "gloss", 0.0065, line([off(g, 0, 0.25, -0.05), off(g, 0, 0.16, 0.035), off(g, 0, 0, 0.02), off(g, 0, -0.16, 0.035), off(g, 0, -0.25, -0.05)], 0.015, 0.015, color))),
    fine(lay(arm_(s), "matte", 0.0045, line([off(g, 0, 0.25, -0.05), off(g, 0, -0.25, -0.05)], 0.004, 0.004, "#eef2ff"), line([off(g, -s * 0.01, 0.015, -0.06), off(g, -s * 0.01, 0.015, 0.17)], 0.006, 0.006, "#a9713c"), cap(off(g, -s * 0.01, 0.015, 0.16), off(g, -s * 0.01, 0.015, 0.215), 0.02, 0.002, "#c9d2e6", 0.003))),
  ];
}

export function gada(s: Side): Layer[] {
  const g = grip(s);
  const dir: Vec = [s * 0.2, 0.82, 0.45];
  const at = (t: number): Vec => [g[0] + dir[0] * t, g[1] + dir[1] * t, g[2] + dir[2] * t];
  return [
    fine(lay(arm_(s), "metal", 0.0085, cap(at(0.03), at(0.34), 0.03, 0.068, "#5a5f78", 0.01), ring(9, (a, i) => cap(at(0.16 + (i % 3) * 0.075), off(at(0.16 + (i % 3) * 0.075), Math.cos(a) * 0.095, 0, Math.sin(a) * 0.095), 0.022, 0.003, "#c9d2e6", 0.006)))),
    fine(lay(arm_(s), "leather", 0.0075, cap(at(-0.07), at(0.035), 0.022, 0.022, "#8a5529"))),
  ];
}

export function botol(s: Side, color: string): Layer[] {
  const c = off(grip(s), 0, -0.01, 0.045);
  return [fine(lay(arm_(s), "glow", 0.0075, ball(c, 0.056, color))), fine(lay(arm_(s), "gloss", 0.006, cap(off(c, 0, 0.045, 0), off(c, 0, 0.098, 0), 0.02, 0.02, "#e6f6ff"), ball(off(c, 0, 0.115, 0), 0.022, "#8a5529")))];
}

export function tongkat(s: Side, orb: string): Layer[] {
  const g = grip(s);
  return [
    fine(lay(arm_(s), "matte", 0.0075, line([off(g, -s * 0.02, -0.26, -0.02), off(g, 0, 0, 0), off(g, s * 0.035, 0.22, 0.04), off(g, s * 0.015, 0.34, 0.035)], 0.016, 0.022, "#7a4a2a"), line([off(g, s * 0.015, 0.34, 0.035), off(g, s * 0.07, 0.39, 0.035), off(g, s * 0.05, 0.45, 0.035)], 0.02, 0.008, "#7a4a2a"))),
    fine(lay(arm_(s), "glow", 0.0075, ball(off(g, s * 0.01, 0.405, 0.038), 0.045, orb))),
  ];
}

export function cambuk(s: Side): Layer[] {
  const g = grip(s);
  return [fine(lay(arm_(s), "leather", 0.006, cap(off(g, 0, -0.045, -0.01), off(g, 0, 0.045, 0.03), 0.018, 0.018, "#8a5529"), line([off(g, 0, 0.045, 0.03), off(g, s * 0.1, 0.1, 0.07), off(g, s * 0.16, 0, 0.09), off(g, s * 0.09, -0.11, 0.08), off(g, s * 0.02, -0.06, 0.07), off(g, s * 0.07, -0.19, 0.08)], 0.011, 0.007, "#e6ecff")))];
}

export function perisai(s: Side): Layer[] {
  const c = off(grip(s), s * 0.035, 0.02, 0.05);
  return [
    fine(lay(arm_(s), "gloss", 0.0085, box(c, [0.1, 0.095, 0.016], 0.014, "#3a62c4"), ell(off(c, 0, -0.075, 0), [0.1, 0.085, 0.016], "#3a62c4", { k: 0.01 }))),
    fine(lay(arm_(s), "metal", 0.006, box(off(c, 0, -0.02, 0.018), [0.018, 0.11, 0.008], 0.005, "#ffc93c"), box(off(c, 0, 0.02, 0.018), [0.075, 0.018, 0.008], 0.005, "#ffc93c"))),
  ];
}

export function bolaSihir(s: Side, color: string): Layer[] {
  return [fine(lay(arm_(s), "glow", 0.0075, ball(off(grip(s), 0, 0.02, 0.055), 0.062, color)))];
}
