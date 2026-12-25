/** Lima hantu gaya "nyata". Rancangan asli dari cerita rakyat. */
import { ball, box, cap, cut, ell, line, paint, type Prim, skirt, tor, type Vec } from "../clay/shapes.ts";
import { face, gaze } from "./face.ts";
import { DEWASA, reshape } from "./shape.ts";
import {
  arm, BOTH, crease, fine, grain, grime, HIP, lay, type Limb, legs, mix, noise, type Person, shade, shaggy, SHOULDER, type Toned, toned,
} from "./kit.ts";

const PI = Math.PI;
const base = { neck: 1.25, shoulder: SHOULDER, hip: HIP, height: 1.5, scale: 1, gait: "jalan" as const, budget: 10500 };
const empty = (): Toned[] => [];

/* ------------------------------------------------------------------ pocong */

const KAFAN = "#c9c0a8";
/** lipatan kain kafan yang melilit miring */
function wrapped(p: Prim, amp = 0.0065): Prim {
  return {
    ...p,
    reach: p.reach + amp * 2,
    distance: (x, y, z) => {
      const turn = Math.atan2(z, x);
      return p.distance(x, y, z) + amp * (Math.sin(y * 92 + turn * 2 + noise(x * 14, y * 14, z * 14) * 5) * 0.55 + noise(x * 26, y * 60, z * 26) - 0.5);
    },
  };
}
const tie = (y: number, r: number): Prim => tor([0, y, -0.004], r, 0.012, "#8d8268", { rot: [0.06, 0, 0.05] });
const soil = grime("#5a4a30", 0.75, 0.1, 0.7);
/** kotor, plus garis gelap di sela lilitan */
const dirty = (x: number, y: number, z: number, out: Float32Array): void => {
  soil(x, y, z, out);
  const fold = Math.sin(y * 92 + Math.atan2(z, x) * 2 + noise(x * 14, y * 14, z * 14) * 5);
  const k = fold > 0.45 ? 0.68 : 1;
  for (let i = 0; i < 3; i++) out[i] = (out[i] ?? 0) * k;
};
const faceAt: Vec = [0, 1.362, 0.012];

const pocong: Person = {
  ...base,
  gait: "loncat",
  layers: [
    // muka pucat di dalam kain: mata cekung putih, mulut melas
    toned(grain(0.3, 40), lay("head", "skin", 0.0044,
      ell(faceAt, [0.082, 0.096, 0.082], "#8e9284"),
      paint(ball([-0.033, 1.374, 0.09], 0.036, "#241c2c"), 0.02), paint(ball([0.033, 1.374, 0.09], 0.036, "#241c2c"), 0.02),
      cut(ball([-0.034, 1.374, 0.102], 0.026, "#1a1220"), 0.01), cut(ball([0.034, 1.374, 0.102], 0.026, "#1a1220"), 0.01),
      line([[-0.062, 1.398, 0.072], [-0.012, 1.414, 0.088]], 0.01, 0.01, "#6e7266", 0.01), line([[0.062, 1.398, 0.072], [0.012, 1.414, 0.088]], 0.01, 0.01, "#6e7266", 0.01),
      cut(ell([0, 1.314, 0.092], [0.02, 0.028, 0.032], "#140a10"), 0.008),
      ball([0, 1.344, 0.094], 0.012, "#7a7e70", 0.012),
    )),
    fine(lay("head", "glow", 0.0034, BOTH.map((s) => ball([s * 0.033, 1.373, 0.083], 0.0135, "#eef4ff")))),
    fine(lay("head", "matte", 0.0028, BOTH.map((s) => ball([s * 0.033, 1.372, 0.096], 0.0045, "#120a14")))),
    // kerudung kafan yang ngebungkus kepala, bolong di muka
    toned(dirty, lay("head", "cloth", 0.0062,
      wrapped(ell([0, 1.385, -0.012], [0.112, 0.138, 0.112], KAFAN, { k: 0.02 }), 0.004),
      cut(ell([0, 1.355, 0.112], [0.064, 0.084, 0.08], shade(KAFAN, 0.6)), 0.01),
    )),
    fine(lay("head", "cloth", 0.0058, tor([0, 1.356, 0.066], 0.074, 0.014, shade(KAFAN, 0.86), { rot: [PI / 2, 0, 0], sx: 0.9 }))),
    // ikatan jambul di ubun-ubun
    toned(dirty, lay("head", "cloth", 0.0058, cap([0, 1.5, -0.012], [0, 1.56, -0.016], 0.038, 0.024, KAFAN, 0.012), wrapped(cap([0, 1.56, -0.016], [0.012, 1.66, -0.02], 0.026, 0.066, KAFAN, 0.012), 0.006), tor([0, 1.55, -0.015], 0.028, 0.009, "#8d8268"))),
    // badan terbungkus
    toned(dirty, lay("body", "cloth", 0.0082,
      wrapped(cap([0, 1.2, -0.008], [0, 1.28, -0.008], 0.066, 0.06, KAFAN, 0.05)),
      wrapped(ell([0, 1.095, -0.004], [0.175, 0.135, 0.115], KAFAN, { k: 0.08 })),
      wrapped(cap([0, 1.04, -0.004], [0, 0.82, -0.004], 0.135, 0.108, KAFAN, 0.07)),
      wrapped(cap([0, 0.82, -0.004], [0, 0.52, 0], 0.112, 0.1, KAFAN, 0.05)),
      wrapped(cap([0, 0.52, 0], [0, 0.2, 0], 0.098, 0.064, KAFAN, 0.05)),
      wrapped(cap([0, 0.17, 0], [0, 0.085, 0], 0.052, 0.082, KAFAN, 0.025), 0.008),
    )),
    fine(lay("body", "cloth", 0.0062, tie(1.24, 0.066), tie(0.99, 0.136), tie(0.81, 0.11), tie(0.5, 0.1), tie(0.2, 0.063))),
    ...empty(),
  ],
  eyes: [],
};

/* ------------------------------------------------------------------ kuntilanak */

const GAUN = "#d8d6da";
const RAMBUT = "#0c090d";
const kuntiL: Limb = { shoulder: [-0.152, 1.15, -0.008], elbow: [-0.3, 1.0, 0.08], wrist: [-0.25, 0.93, 0.28] };
const kuntiR: Limb = { shoulder: [0.152, 1.15, -0.008], elbow: [0.3, 1.04, 0.08], wrist: [0.28, 1.08, 0.3] };
const pale = grime("#6a6e86", 0.62, 0.05, 0.55);

const kunti: Person = {
  ...base,
  gait: "melayang",
  layers: [
    ...face({ skin: "#c9c6d2", skull: [0.94, 1.02], jaw: 0.72, chin: 1.2, cheek: 0.65, nose: "mancung", mouth: "teriak", lips: "#5a1024", eye: 0.024, brow: null }),
    // lingkar mata gelap
    fine(lay("head", "skin", 0.0036, BOTH.map((s) => tor([s * 0.037, 1.371, 0.087], 0.0235, 0.0085, "#2a1a36", { rot: [PI / 2, 0, 0], sx: 1.08 })))),
    // rambut awut-awutan ke samping
    toned(grain(0.7, 120), lay("head", "hair", 0.0075,
      ell([0, 1.2, -0.115], [0.21, 0.27, 0.07], RAMBUT, { k: 0.06 }),
      BOTH.flatMap((s) => [
        line([[s * 0.08, 1.43, -0.06], [s * 0.19, 1.29, -0.08], [s * 0.17, 1.13, -0.07], [s * 0.27, 0.99, -0.06]], 0.075, 0.006, RAMBUT, 0.04),
        line([[s * 0.08, 1.33, -0.1], [s * 0.13, 1.12, -0.12], [s * 0.21, 0.96, -0.11], [s * 0.18, 0.84, -0.1]], 0.07, 0.005, RAMBUT, 0.04),
      ]),
    )),
    // rambut panjang: batok, juntaian belakang, dan helai yang nutupin sebagian muka
    toned(grain(0.7, 120), lay("head", "hair", 0.0068,
      ell([0, 1.405, -0.018], [0.108, 0.11, 0.115], RAMBUT, { k: 0.02 }),
      cut(ell([0, 1.34, 0.105], [0.066, 0.1, 0.075], RAMBUT), 0.012),
      cap([0, 1.36, -0.07], [0, 0.93, -0.125], 0.085, 0.05, RAMBUT, 0.05),
    )),
    toned(grain(0.7, 120), lay("head", "hair", 0.0062,
      line([[-0.04, 1.49, 0.05], [-0.105, 1.38, 0.075], [-0.1, 1.2, 0.09], [-0.13, 0.99, 0.085], [-0.11, 0.86, 0.08]], 0.034, 0.006, RAMBUT, 0.012),
      line([[0.02, 1.5, 0.05], [0.09, 1.41, 0.09], [0.082, 1.27, 0.102], [0.1, 1.08, 0.11], [0.08, 0.95, 0.1]], 0.036, 0.006, RAMBUT, 0.012),
      line([[0.05, 1.49, -0.01], [0.14, 1.33, -0.01], [0.15, 1.13, -0.02], [0.18, 0.98, -0.01]], 0.036, 0.006, RAMBUT, 0.012),
      line([[-0.05, 1.49, -0.01], [-0.14, 1.33, -0.02], [-0.16, 1.1, -0.03], [-0.15, 0.94, -0.01]], 0.036, 0.006, RAMBUT, 0.012),
      line([[0.005, 1.5, 0.055], [0.058, 1.43, 0.108], [0.052, 1.34, 0.108], [0.066, 1.24, 0.11]], 0.012, 0.002, RAMBUT, 0.006),
    )),
    toned(pale, lay("body", "cloth", 0.0085,
      crease(ell([0, 1.075, -0.004], [0.118, 0.12, 0.08], GAUN, { k: 0.05 }), 0.004),
      crease(cap([-0.12, 1.15, -0.012], [0.12, 1.15, -0.012], 0.048, 0.048, GAUN, 0.045), 0.003),
      crease(skirt(1.03, 0.14, 0.088, 0.26, 9, 0.8, GAUN, 0.06, 0.13), 0.008, 16),
    )),
    fine(lay("body", "cloth", 0.006, tor([0, 1.222, -0.006], 0.05, 0.011, "#b8b4bc", { rot: [0.14, 0, 0] }))),
    ...arm(-1, kuntiL, { skin: "#bcb4bc", sleeve: GAUN, cover: 1.6, claws: "#2a2030", thick: 0.86, hand: 1.5 }),
    ...arm(1, kuntiR, { skin: "#bcb4bc", sleeve: GAUN, cover: 1.6, claws: "#2a2030", thick: 0.86, hand: 1.5 }),
  ],
  eyes: gaze({ r: 0.024, iris: "#b8001c", white: "#f4eef4", pupil: 0.3, open: 1 }),
};

/* ------------------------------------------------------------------ banaspati */

/** bara: gelap dengan retakan yang nyala */
const ember = (x: number, y: number, z: number, out: Float32Array): void => {
  const n = noise(x * 19, y * 15, z * 19) * 0.65 + noise(x * 47, y * 39, z * 47) * 0.35;
  const hot = Math.max(0, 1 - Math.abs(n - 0.5) * 11);
  const core = Math.max(0, (y - 0.55) / 0.9);
  out[0] = (out[0] ?? 0) * (0.3 + 0.3 * core) + hot * hot * 0.8;
  out[1] = (out[1] ?? 0) * (0.2 + 0.3 * core) + hot * hot * 0.3;
  out[2] = (out[2] ?? 0) * 0.3 + hot * 0.006;
};
const BARA = "#8a2408";

const banasAt: Vec = [0, 1.02, 0];
const b3 = (x: number, y: number, z: number): Vec => [banasAt[0] + x, banasAt[1] + y, banasAt[2] + z];
const banas: Person = {
  flames: [
    { bone: "head", at: b3(0, 0.33, -0.05), size: 0.13, color: "#ff7b25" },
    { bone: "head", at: b3(-0.19, 0.24, -0.08), size: 0.09, color: "#ff5a1f" },
    { bone: "head", at: b3(0.19, 0.24, -0.08), size: 0.09, color: "#ff5a1f" },
    { bone: "head", at: b3(-0.27, 0.0, -0.1), size: 0.08, color: "#ffb020" },
    { bone: "head", at: b3(0.27, 0.0, -0.1), size: 0.08, color: "#ffb020" },
    { bone: "head", at: b3(0, 0.05, -0.26), size: 0.15, color: "#ff6a1f" },
    { bone: "body", at: [0, 0.55, -0.02], size: 0.1, color: "#ff7b25" },
  ],
  ...base,
  neck: 0.78,
  scale: 1,
  gait: "melayang",
  height: 1.45,
  layers: [
    // kepala setan api
    toned(ember, lay("head", "glow", 0.0078,
      ell(banasAt, [0.245, 0.235, 0.215], BARA, { k: 0.04 }),
      ell(b3(0, -0.13, 0.07), [0.17, 0.11, 0.15], BARA, { k: 0.06 }),
      line([b3(-0.19, 0.11, 0.16), b3(-0.07, 0.055, 0.235), b3(0, 0.075, 0.22), b3(0.07, 0.055, 0.235), b3(0.19, 0.11, 0.16)], 0.045, 0.045, "#5a1404", 0.028),
      ell(b3(0, -0.02, 0.22), [0.05, 0.04, 0.045], "#a82c08", { k: 0.03 }),
      cut(ball(b3(-0.09, 0.02, 0.225), 0.06, "#2a0600"), 0.018), cut(ball(b3(0.09, 0.02, 0.225), 0.06, "#2a0600"), 0.018),
      cut(line([b3(-0.14, -0.075, 0.18), b3(-0.06, -0.125, 0.23), b3(0.06, -0.125, 0.23), b3(0.14, -0.075, 0.18)], 0.04, 0.04, "#ffc030"), 0.01),
    )),
    fine(lay("head", "glow", 0.005, BOTH.map((s) => ell(b3(s * 0.088, 0.015, 0.19), [0.038, 0.026, 0.026], "#fff6a0", { rot: [0, 0, s * 0.42] })))),
    fine(lay("head", "gloss", 0.0046, [-0.085, -0.032, 0.032, 0.085].map((x, i) => cap(b3(x, -0.082, 0.222), b3(x * 0.95, -0.13 - (i % 3 === 0 ? 0.02 : 0), 0.235), 0.016, 0.002, "#fff2c0", 0.003)), [-0.05, 0.05].map((x) => cap(b3(x, -0.155, 0.212), b3(x, -0.11, 0.232), 0.013, 0.002, "#fff2c0", 0.003)))),
    // lidah api di sekeliling kepala
    toned(grain(0.6, 26), lay("head", "glow", 0.0092, Array.from({ length: 13 }, (_, i) => {
      const a = -0.55 + (i / 12) * (PI + 1.1);
      const long = 0.16 + (i % 2) * 0.09 + (i > 3 && i < 9 ? 0.05 : 0);
      const from = b3(Math.cos(a) * 0.19, Math.sin(a) * 0.18, -0.04);
      const bend = b3(Math.cos(a) * (0.19 + long * 0.55), Math.sin(a) * (0.18 + long * 0.55) + 0.04, -0.08);
      const tip = b3(Math.cos(a) * (0.19 + long) + (i % 2 ? 0.04 : -0.04), Math.sin(a) * (0.18 + long) + 0.11, -0.1);
      return line([from, bend, tip], 0.07, 0.003, i % 3 ? "#7a1c00" : "#a84400", 0.03);
    }))),
    // ekor api
    toned(ember, lay("body", "glow", 0.0092, shaggy(line([[0, 0.82, -0.02], [0.02, 0.66, -0.04], [-0.05, 0.5, -0.03], [0.04, 0.34, 0]], 0.11, 0.006, "#e8660a", 0.05), 0.026, 18))),
  ],
  eyes: [],
};

/* ------------------------------------------------------------------ tuyul */

const HIJAU = "#76925a";
const tuyulHead: Vec = [0, 1.375, 0.012];
const tuyulL: Limb = { shoulder: [-0.15, 1.13, 0], elbow: [-0.27, 0.96, 0.02], wrist: [-0.24, 0.86, 0.22] };
const tuyulR: Limb = { shoulder: [0.15, 1.13, 0], elbow: [0.27, 0.93, -0.01], wrist: [0.27, 0.79, 0.14] };

const tuyul: Person = {
  ...base,
  layers: [
    ...face({ skin: HIJAU, at: tuyulHead, skull: [1.2, 1.08], jaw: 0.85, chin: 0.8, cheek: 1.35, nose: "mancung", mouth: "nyengir", lips: "#4a5a34", eye: 0.031, gap: 0.042, ears: false, brow: { color: "#3a4a26", thick: 1.2, angle: 1, lift: -0.004 } }),
    // telinga lancip lebar
    toned(grain(0.15, 60), lay("head", "skin", 0.0056, BOTH.flatMap((s) => [
      cap([s * 0.1, 1.375, -0.01], [s * 0.235, 1.445, -0.05], 0.036, 0.003, HIJAU, 0.018),
      cap([s * 0.1, 1.35, -0.01], [s * 0.18, 1.38, -0.035], 0.028, 0.008, HIJAU, 0.016),
      cut(cap([s * 0.125, 1.382, 0.022], [s * 0.19, 1.418, -0.012], 0.012, 0.004, "#8a4a42"), 0.008),
    ]))),
    fine(lay("head", "gloss", 0.0038, BOTH.map((s) => cap([s * 0.016, 1.338, 0.103], [s * 0.018, 1.314, 0.11], 0.0075, 0.001, "#f0e8c8", 0.002)))),
    toned(grain(0.3, 40), lay("body", "skin", 0.0082,
      ell([0, 1.05, -0.02], [0.112, 0.13, 0.084], HIJAU, { k: 0.05 }),
      cap([-0.13, 1.13, -0.02], [0.13, 1.13, -0.02], 0.042, 0.042, HIJAU, 0.04),
      ell([0, 0.9, 0.012], [0.098, 0.105, 0.09], shade(HIJAU, 1.1), { k: 0.06 }),
      ball([0, 0.89, 0.102], 0.008, shade(HIJAU, 0.7), 0.004),
      cap([0, 1.16, -0.01], [0, 1.25, 0.02], 0.038, 0.036, HIJAU, 0.02),
    )),
    // celana kolor cokelat
    toned(grime("#2a1a0c", 0.9, 0.5, 0.5), lay("body", "cloth", 0.0078, crease(ell([0, 0.79, -0.004], [0.108, 0.082, 0.086], "#6a4422", { k: 0.03 }), 0.005), crease(skirt(0.81, 0.6, 0.094, 0.11, 3, 0.8, "#6a4422", 0.03, 0.04), 0.004))),
    ...arm(-1, tuyulL, { skin: HIJAU, sleeve: null, thick: 0.86, claws: "#d8d0b0", hand: 1.2 }),
    ...arm(1, tuyulR, { skin: HIJAU, sleeve: null, thick: 0.86, claws: "#d8d0b0", hand: 1.2 }),
    ...legs({ skin: HIJAU, pants: null, shoe: "nyeker", spread: 1.45, stride: 0.09, thick: 0.95 }),
  ],
  eyes: gaze({ at: tuyulHead, r: 0.031, gap: 0.042, iris: "#c81408", white: "#ffd23a", pupil: 0.3, open: 0.9 }),
};

/* ------------------------------------------------------------------ genderuwo */

const BULU = "#2e1d16";
const MUKA = "#5a3c34";
const gShoulder: Vec = [0.265, 1.2, -0.02];
const gHip: Vec = [0.135, 0.72, -0.01];
const gHead: Vec = [0, 1.385, 0.11];
const fur = (x: number, y: number, z: number, out: Float32Array): void => {
  const strand = noise(x * 95, y * 24, z * 95);
  const patch = noise(x * 9, y * 9, z * 9);
  const k = 0.25 + strand * strand * 2.6 + patch * 0.4;
  out[0] = (out[0] ?? 0) * k * 1.04;
  out[1] = (out[1] ?? 0) * k;
  out[2] = (out[2] ?? 0) * k * 0.98;
};
const giantArm = (s: -1 | 1): Toned[] => {
  const bone = s < 0 ? "armL" : "armR";
  const sh: Vec = [s * gShoulder[0], gShoulder[1], gShoulder[2]];
  const el: Vec = [s * 0.405, 0.92, -0.005];
  const wr: Vec = [s * 0.43, 0.66, 0.08];
  const fingers: Prim[] = [];
  const claws: Prim[] = [];
  for (let i = -1; i <= 2; i++) {
    const a: Vec = [wr[0] + s * i * 0.03 - s * 0.012, wr[1] - 0.085, wr[2] + 0.03];
    const b: Vec = [a[0] + s * i * 0.006, a[1] - 0.085, a[2] + 0.03];
    fingers.push(cap(mix(wr, a, 0.4), a, 0.031, 0.025, MUKA, 0.016), cap(a, b, 0.025, 0.018, MUKA, 0.01));
    claws.push(cap(b, [b[0], b[1] - 0.055, b[2] + 0.028], 0.013, 0.0012, "#d8c8a0", 0.004));
  }
  fingers.push(cap([wr[0] - s * 0.04, wr[1] - 0.03, wr[2] + 0.02], [wr[0] - s * 0.075, wr[1] - 0.1, wr[2] + 0.07], 0.03, 0.02, MUKA, 0.02));
  return [
    toned(fur, lay(bone, "hair", 0.0115, shaggy(cap(sh, el, 0.13, 0.092, BULU, 0.04), 0.032, 30), shaggy(cap(el, mix(el, wr, 0.92), 0.098, 0.068, BULU, 0.04), 0.032, 30))),
    toned(grain(0.4, 45), lay(bone, "skin", 0.0085, ell([wr[0], wr[1] - 0.035, wr[2] + 0.012], [0.062, 0.062, 0.048], MUKA, { k: 0.03 }), fingers)),
    fine(lay(bone, "gloss", 0.006, claws)),
  ];
};

const gende: Person = {
  ...base,
  neck: 1.3,
  shoulder: gShoulder,
  hip: gHip,
  height: 1.6,
  budget: 16000,
  layers: [
    // muka
    toned(grain(0.45, 38), lay("head", "skin", 0.0062,
      ell(gHead, [0.112, 0.112, 0.102], MUKA, { k: 0.03 }),
      ell([0, 1.325, 0.175], [0.092, 0.064, 0.07], MUKA, { k: 0.04 }),
      line([[-0.092, 1.418, 0.175], [-0.03, 1.405, 0.214], [0, 1.4, 0.208], [0.03, 1.405, 0.214], [0.092, 1.418, 0.175]], 0.026, 0.026, shade(MUKA, 0.66), 0.014),
      cut(ball([-0.043, 1.378, 0.212], 0.028, "#180a08"), 0.012), cut(ball([0.043, 1.378, 0.212], 0.028, "#180a08"), 0.012),
      ell([0, 1.345, 0.228], [0.042, 0.03, 0.03], shade(MUKA, 1.08), { k: 0.022 }),
      cut(ball([-0.019, 1.335, 0.258], 0.011, "#160806"), 0.004), cut(ball([0.019, 1.335, 0.258], 0.011, "#160806"), 0.004),
      cut(ell([0, 1.272, 0.222], [0.066, 0.05, 0.062], "#4a0a0c"), 0.012),
    )),
    // rahang bawah mangap
    toned(grain(0.45, 38), lay("head", "skin", 0.0062, line([[-0.072, 1.262, 0.17], [-0.04, 1.212, 0.215], [0, 1.202, 0.228], [0.04, 1.212, 0.215], [0.072, 1.262, 0.17]], 0.022, 0.022, MUKA, 0.016))),
    fine(lay("head", "matte", 0.0062, ell([0, 1.262, 0.168], [0.062, 0.052, 0.035], "#38060a"), ell([0, 1.232, 0.2], [0.036, 0.014, 0.032], "#a8303a", { k: 0.008 }))),
    fine(lay("head", "glow", 0.0042, BOTH.map((s) => ell([s * 0.043, 1.378, 0.192], [0.02, 0.012, 0.014], "#ff3a10", { rot: [0, 0, s * 0.3] })))),
    fine(lay("head", "gloss", 0.0045, BOTH.flatMap((s): Prim[] => [cap([s * 0.046, 1.222, 0.228], [s * 0.052, 1.292, 0.25], 0.014, 0.002, "#f0e4c0", 0.003), cap([s * 0.03, 1.312, 0.246], [s * 0.032, 1.262, 0.252], 0.012, 0.002, "#f0e4c0", 0.002), cap([s * 0.01, 1.308, 0.254], [s * 0.01, 1.288, 0.256], 0.007, 0.003, "#e8dcb8", 0.002)]))),
    // tanduk melengkung
    toned(grain(0.5, 55), lay("head", "gloss", 0.0068, BOTH.map((s) => line([[s * 0.072, 1.465, 0.1], [s * 0.17, 1.52, 0.075], [s * 0.215, 1.6, 0.085], [s * 0.19, 1.685, 0.12]], 0.035, 0.005, "#c8b48c", 0.01)))),
    // surai dan cambang
    toned(fur, lay("head", "hair", 0.0098,
      shaggy(ell([0, 1.42, 0.035], [0.148, 0.13, 0.125], BULU, { k: 0.03 }), 0.035, 30),
      cut(ell([0, 1.355, 0.21], [0.105, 0.11, 0.105], BULU), 0.025),
      BOTH.map((s) => shaggy(cap([s * 0.1, 1.34, 0.12], [s * 0.075, 1.19, 0.17], 0.052, 0.018, BULU, 0.03), 0.018, 36)),
      shaggy(ell([0, 1.245, 0.165], [0.064, 0.05, 0.05], BULU, { k: 0.02 }), 0.02, 36),
    )),
    toned(fur, lay("body", "hair", 0.0122,
      shaggy(ell([0, 1.13, -0.035], [0.27, 0.2, 0.185], BULU, { k: 0.08 }), 0.038, 28),
      shaggy(ell([0, 1.2, -0.085], [0.21, 0.15, 0.15], BULU, { k: 0.08 }), 0.041, 26),
      cap([-0.23, 1.2, -0.025], [0.23, 1.2, -0.025], 0.11, 0.11, BULU, 0.08),
      shaggy(ell([0, 0.91, -0.015], [0.165, 0.15, 0.125], BULU, { k: 0.1 }), 0.029, 28),
      shaggy(ell([0, 0.77, -0.02], [0.17, 0.11, 0.125], BULU, { k: 0.06 }), 0.038, 28),
    )),
    // dada dan perut sedikit lebih terang
    fine(lay("body", "skin", 0.0085, BOTH.map((s) => ell([s * 0.085, 1.11, 0.118], [0.082, 0.062, 0.038], shade(MUKA, 0.8), { k: 0.03 })), paint(ell([0, 1.11, 0.16], [0.012, 0.07, 0.04], "#2a1812"), 0.02))),
    ...giantArm(-1),
    ...giantArm(1),
    ...BOTH.flatMap((s): Toned[] => {
      const bone = s < 0 ? "legL" : "legR";
      const knee: Vec = [s * 0.185, 0.41, 0.045];
      const ankle: Vec = [s * 0.2, 0.095, -0.02];
      return [
        toned(fur, lay(bone, "hair", 0.0112, shaggy(cap([s * gHip[0], gHip[1], gHip[2]], knee, 0.125, 0.086, BULU, 0.04), 0.032, 30), shaggy(cap(knee, ankle, 0.088, 0.055, BULU, 0.04), 0.035, 30))),
        toned(grain(0.4, 45), lay(bone, "skin", 0.0085,
          ell([s * 0.21, 0.052, 0.045], [0.078, 0.052, 0.125], MUKA, { rot: [0, s * 0.25, 0], k: 0.04 }),
          [-1, 0, 1].map((i) => ball([s * 0.235 + i * 0.045, 0.035, 0.165 - Math.abs(i) * 0.014], 0.032, MUKA, 0.012)),
          cut(box([s * 0.21, -0.1, 0.04], [0.2, 0.1, 0.25], 0.001, MUKA), 0.004),
        )),
      ];
    }),
  ],
  eyes: [],
};

export const HANTU = {
  pocong: reshape(pocong, { ...DEWASA, legs: 0.84, torso: 0.86, wide: 1.06, head: 1.42 }),
  kunti: reshape(kunti, { ...DEWASA, legs: 0.84, wide: 1.0, head: 1.38, arms: 0.94, size: 1.02 }),
  banas: reshape(banas, { legs: 1, torso: 1, wide: 1, head: 1, arms: 1, size: 1 }),
  tuyul: reshape(tuyul, { legs: 0.52, torso: 0.7, wide: 0.98, head: 1.62, arms: 0.7, size: 0.8 }),
  gende: reshape(gende, { legs: 0.74, torso: 0.96, wide: 1.06, head: 1.38, arms: 0.95, size: 1.22 }),
};
