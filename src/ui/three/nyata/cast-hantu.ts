/** Lima hantu gaya "nyata". Rancangan asli dari cerita rakyat. */
import { ball, box, cap, cut, ell, line, paint, type Prim, skirt, tor, type Vec } from "../clay/shapes.ts";
import {
  arm, BOTH, crease, eyes, fine, grain, grime, head, HIP, lay, type Limb, legs, mix, noise, type Person, shade, shaggy, SHOULDER, type Toned, toned,
} from "./kit.ts";

const PI = Math.PI;
const base = { neck: 1.25, shoulder: SHOULDER, hip: HIP, height: 1.5, scale: 1, gait: "jalan" as const, budget: 6500 };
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
    // muka kusam di dalam kain
    toned(grain(0.5, 40), lay("head", "skin", 0.005,
      ell(faceAt, [0.078, 0.092, 0.08], "#5c5048"),
      cut(ball([-0.03, 1.374, 0.098], 0.025, "#15100e"), 0.012), cut(ball([0.03, 1.374, 0.098], 0.025, "#15100e"), 0.012),
      cut(ell([0, 1.317, 0.092], [0.018, 0.026, 0.03], "#120a0a"), 0.01),
      ball([0, 1.344, 0.092], 0.012, "#4a403a", 0.012),
    )),
    fine(lay("head", "glow", 0.0036, BOTH.map((s) => ball([s * 0.029, 1.374, 0.079], 0.0075, "#ffd070")))),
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
const kuntiL: Limb = { shoulder: [-0.152, 1.15, -0.008], elbow: [-0.235, 0.94, 0.03], wrist: [-0.262, 0.75, 0.11] };
const kuntiR: Limb = { shoulder: [0.152, 1.15, -0.008], elbow: [0.235, 0.94, 0.03], wrist: [0.262, 0.75, 0.11] };
const pale = grime("#6a6e86", 0.62, 0.05, 0.55);

const kunti: Person = {
  ...base,
  scale: 1.02,
  gait: "melayang",
  layers: [
    ...head({ skin: "#c4bcc4", lips: "#6a1420", jaw: 0.86, nose: 0.8, mouth: "rapat", brow: null }),
    // lingkar mata gelap
    fine(lay("head", "skin", 0.0042, BOTH.map((s) => tor([s * 0.033, 1.372, 0.083], 0.0165, 0.0055, "#3a2a44", { rot: [PI / 2, 0, 0], sx: 1.2 })))),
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
      crease(skirt(1.03, 0.1, 0.092, 0.235, 9, 0.8, GAUN, 0.06, 0.09), 0.006, 16),
    )),
    fine(lay("body", "cloth", 0.006, tor([0, 1.222, -0.006], 0.05, 0.011, "#b8b4bc", { rot: [0.14, 0, 0] }))),
    ...arm(-1, kuntiL, { skin: "#bcb4bc", sleeve: GAUN, cover: 1.6, claws: "#2a2030", thick: 0.86, hand: 1 }),
    ...arm(1, kuntiR, { skin: "#bcb4bc", sleeve: GAUN, cover: 1.6, claws: "#2a2030", thick: 0.86, hand: 1 }),
  ],
  eyes: eyes({ iris: "#3a0208", white: "#d8ccd4", r: 0.015, open: 0.55, tilt: -0.08 }),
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
const banasHead: Vec = [0, 1.3, 0.05];
const banasL: Limb = { shoulder: [-0.19, 1.13, 0], elbow: [-0.32, 0.93, 0.05], wrist: [-0.3, 0.82, 0.24] };
const banasR: Limb = { shoulder: [0.19, 1.13, 0], elbow: [0.32, 0.93, 0.05], wrist: [0.3, 0.82, 0.24] };
const flameTuft = (at: Vec, to: Vec, r: number): Prim => cap(at, to, r * 0.72, 0.003, "#e8660a", 0.018);

const banas: Person = {
  flames: [
    { bone: "head", at: [0, 1.47, -0.04], size: 0.085, color: "#ff7b25" },
    { bone: "head", at: [-0.085, 1.43, -0.05], size: 0.058, color: "#ff5a1f" },
    { bone: "head", at: [0.085, 1.43, -0.05], size: 0.058, color: "#ff5a1f" },
    { bone: "head", at: [0, 1.32, -0.13], size: 0.095, color: "#ff6a1f" },
    { bone: "body", at: [-0.2, 1.17, -0.06], size: 0.06, color: "#ffb020" },
    { bone: "body", at: [0.2, 1.17, -0.06], size: 0.06, color: "#ffb020" },
    { bone: "body", at: [0, 0.42, -0.04], size: 0.07, color: "#ff7b25" },
  ],
  ...base,
  scale: 1.02,
  gait: "melayang",
  height: 1.55,
  layers: [
    toned(ember, lay("head", "glow", 0.0058,
      ell(banasHead, [0.105, 0.108, 0.105], BARA, { k: 0.02 }),
      ell([0, 1.245, 0.09], [0.074, 0.048, 0.072], BARA, { k: 0.03 }),
      line([[-0.082, 1.34, 0.11], [0, 1.322, 0.16], [0.082, 1.34, 0.11]], 0.022, 0.022, "#5a1404", 0.016),
      cut(ball([-0.04, 1.3, 0.152], 0.03, "#2a0600"), 0.012), cut(ball([0.04, 1.3, 0.152], 0.03, "#2a0600"), 0.012),
      cut(line([[-0.056, 1.248, 0.138], [0, 1.228, 0.17], [0.056, 1.248, 0.138]], 0.018, 0.018, "#ffb020"), 0.006),
    )),
    fine(lay("head", "glow", 0.0036, BOTH.map((s) => ell([s * 0.04, 1.3, 0.132], [0.017, 0.012, 0.012], "#fff08a", { rot: [0, 0, s * 0.35] })))),
    fine(lay("head", "glow", 0.004, [-0.032, -0.011, 0.011, 0.032].map((x) => cap([x, 1.258, 0.15], [x * 0.94, 1.235, 0.153], 0.006, 0.0012, "#ffe0a0", 0.002)))),
    // lidah api jadi rambut
    lay("head", "glow", 0.0066,
      [-0.085, -0.045, 0, 0.045, 0.085].map((x, i) => flameTuft([x, 1.37, -0.01], [x * 1.9 + (i % 2 ? 0.02 : -0.02), 1.55 - Math.abs(x) * 0.5 + (i % 2) * 0.04, -0.07], 0.045)),
      BOTH.map((s) => flameTuft([s * 0.085, 1.33, -0.02], [s * 0.19, 1.42, -0.09], 0.038)),
    ),
    toned(ember, lay("body", "glow", 0.0092,
      shaggy(ell([0, 1.07, -0.01], [0.168, 0.14, 0.11], BARA, { k: 0.06 }), 0.012, 24),
      cap([-0.16, 1.13, -0.01], [0.16, 1.13, -0.01], 0.064, 0.064, BARA, 0.05),
      shaggy(cap([0, 0.96, -0.01], [0, 0.72, -0.02], 0.096, 0.082, BARA, 0.06), 0.02, 18),
      shaggy(line([[0, 0.74, -0.02], [0.012, 0.56, -0.03], [-0.03, 0.4, -0.02], [0.03, 0.27, 0]], 0.084, 0.008, "#e8660a", 0.04), 0.022, 20),
      cap([0, 1.17, 0], [0, 1.23, 0.03], 0.06, 0.055, BARA, 0.03),
    )),
    ...[banasL, banasR].flatMap((limb, i): Toned[] => {
      const bone = i === 0 ? "armL" : "armR";
      return [
        toned(ember, lay(bone, "glow", 0.0078,
          cap(limb.shoulder, limb.elbow, 0.062, 0.043, BARA, 0.02), shaggy(cap(limb.elbow, limb.wrist, 0.045, 0.036, BARA, 0.02), 0.01, 30),
          ball(limb.wrist, 0.042, BARA, 0.02),
          [-1, 0, 1].map((k) => cap(limb.wrist, [limb.wrist[0] + k * 0.035, limb.wrist[1] - 0.07, limb.wrist[2] + 0.07], 0.018, 0.004, "#e8660a", 0.012)),
        )),
        lay(bone, "glow", 0.0062, flameTuft(limb.elbow, [limb.elbow[0] * 1.35, limb.elbow[1] + 0.07, limb.elbow[2] - 0.09], 0.032), flameTuft(limb.shoulder, [limb.shoulder[0] * 1.55, limb.shoulder[1] + 0.13, -0.08], 0.045)),
      ];
    }),
  ],
  eyes: [],
};

/* ------------------------------------------------------------------ tuyul */

const HIJAU = "#76925a";
const tuyulHead: Vec = [0, 1.385, 0.03];
const tuyulL: Limb = { shoulder: [-0.15, 1.13, 0], elbow: [-0.27, 0.96, 0.02], wrist: [-0.24, 0.86, 0.22] };
const tuyulR: Limb = { shoulder: [0.15, 1.13, 0], elbow: [0.27, 0.93, -0.01], wrist: [0.27, 0.79, 0.14] };

const tuyul: Person = {
  ...base,
  scale: 0.66,
  layers: [
    ...head({ skin: HIJAU, at: tuyulHead, size: 1.5, jaw: 0.9, nose: 1.15, ears: "lancip", mouth: "buka", lips: "#4a5a34", brow: "#3a4a26", frown: 1.3 }),
    fine(lay("head", "gloss", 0.0045, BOTH.map((s) => cap([s * 0.024, 1.292, 0.165], [s * 0.026, 1.271, 0.174], 0.0075, 0.001, "#e8e0c0", 0.002)))),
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
  eyes: eyes({ at: tuyulHead, size: 1.5, r: 0.022, iris: "#c81408", white: "#ffd23a", open: 0.75, tilt: -0.14 }),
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
  scale: 1.3,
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
      cut(line([[-0.068, 1.31, 0.215], [0, 1.294, 0.252], [0.068, 1.31, 0.215]], 0.019, 0.019, "#3a0808"), 0.006),
    )),
    fine(lay("head", "glow", 0.0042, BOTH.map((s) => ell([s * 0.043, 1.378, 0.192], [0.02, 0.012, 0.014], "#ff3a10", { rot: [0, 0, s * 0.3] })))),
    fine(lay("head", "gloss", 0.0045, BOTH.flatMap((s): Prim[] => [cap([s * 0.046, 1.287, 0.228], [s * 0.052, 1.345, 0.245], 0.013, 0.002, "#e8dcb8", 0.003), cap([s * 0.02, 1.318, 0.246], [s * 0.022, 1.294, 0.25], 0.008, 0.002, "#d8cca8", 0.002)]))),
    // tanduk melengkung
    toned(grain(0.5, 55), lay("head", "gloss", 0.0068, BOTH.map((s) => line([[s * 0.072, 1.465, 0.1], [s * 0.17, 1.52, 0.075], [s * 0.215, 1.6, 0.085], [s * 0.19, 1.685, 0.12]], 0.035, 0.005, "#a8946c", 0.01)))),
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

export const HANTU = { pocong, kunti, banas, tuyul, gende };
