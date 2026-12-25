/** Enam penjaga gaya "nyata". Rancangan asli. */
import { ball, box, cap, cut, cyl, ell, line, type Prim, skirt, tor, type Vec } from "../clay/shapes.ts";
import { face, gaze } from "./face.ts";
import { DEWASA, reshape } from "./shape.ts";
import {
  arm, batik, BOTH, bun, crease, fine, grain, grip, HIP, hips, lay, type Limb, legs, mix, noise,
  type Person, plaid, rest, shade, shortHair, SHOULDER, type Toned, toned, torso,
} from "./kit.ts";

const PI = Math.PI;
const base = { neck: 1.25, shoulder: SHOULDER, hip: HIP, height: 1.5, scale: 1, gait: "jalan" as const, budget: 10500 };

const SAWO = "#b0704a";
const TERANG = "#c4875c";
const HITAM = "#17100f";

/** Sabuk melingkar di pinggang. */
const belt = (color: string, y = 0.838, rx = 0.116): Toned => fine(lay("body", "leather", 0.0065, tor([0, y, -0.004], rx * 0.82, 0.02, color, { sx: 1.18 })));

/** Topi pet: batok, lidah depan, dan emblem. */
function cap_(color: string, badge: string | null, brim: string): Toned[] {
  const layers = [
    toned(grain(0.2, 80), lay("head", "cloth", 0.0062,
      crease(ell([0, 1.456, -0.006], [0.103, 0.064, 0.112], color, { k: 0.02 }), 0.002),
      cut(box([0, 1.374, 0], [0.16, 0.045, 0.16], 0.005, color, { rot: [-0.1, 0, 0] }), 0.008),
    )),
    fine(lay("head", "leather", 0.0055, ell([0, 1.428, 0.115], [0.066, 0.011, 0.058], brim, { rot: [0.16, 0, 0] }))),
  ];
  if (badge) layers.push(fine(lay("head", "metal", 0.0045, ell([0, 1.462, 0.104], [0.022, 0.022, 0.008], badge, { rot: [-0.45, 0, 0] }))));
  return layers;
}

/* ------------------------------------------------------------------ hansip */

const HIJAU = "#56703a";
const hansipL: Limb = { shoulder: [-0.176, 1.158, -0.008], elbow: [-0.33, 0.99, 0.02], wrist: [-0.29, 1.13, 0.2] };
const hansipR: Limb = { shoulder: [0.176, 1.158, -0.008], elbow: [0.262, 0.965, 0.07], wrist: [0.19, 0.975, 0.262] };
const lidAt: Vec = [0.14, 0.985, 0.345];

const hansip: Person = {
  ...base,
  layers: [
    ...face({ skin: SAWO, skull: [1.06, 0.98], jaw: 1.45, chin: 1.25, cheek: 1.05, nose: "lebar", mouth: "cemberut", eye: 0.02, brow: { color: HITAM, thick: 1.6, angle: 1, lift: 0.004 } }),
    shortHair(HITAM, { volume: 0.99 }),
    // kumis melintang tebel
    toned(grain(0.5, 140), lay("head", "hair", 0.0042, BOTH.map((s) => line([[s * 0.003, 1.324, 0.115], [s * 0.03, 1.318, 0.114], [s * 0.056, 1.308, 0.096], [s * 0.07, 1.322, 0.078]], 0.0135, 0.004, HITAM)))),
    ...cap_("#5d7a40", "#e8b84a", "#1b1a18"),
    // perut buncit dikit
    toned(grain(0.2, 70), lay("body", "cloth", 0.008, ell([0, 0.93, 0.03], [0.12, 0.105, 0.09], HIJAU, { k: 0.05 }))),
    torso({ shirt: HIJAU, wide: 1.06 }),
    hips("#465c31"),
    belt("#161412"),
    fine(lay("body", "metal", 0.0045, box([0, 0.838, 0.096], [0.024, 0.019, 0.008], 0.004, "#d9b255"))),
    // saku, tutup saku, kancing, pangkat di bahu, kerah
    fine(lay("body", "cloth", 0.0055,
      BOTH.map((s) => box([s * 0.064, 1.065, 0.082], [0.036, 0.036, 0.008], 0.005, shade(HIJAU, 0.9))),
      BOTH.map((s) => box([s * 0.064, 1.104, 0.088], [0.04, 0.012, 0.009], 0.004, shade(HIJAU, 0.78))),
      BOTH.map((s) => box([s * 0.12, 1.2, -0.01], [0.042, 0.009, 0.026], 0.004, "#2d3b20", { rot: [0, 0, s * -0.2] })),
      BOTH.map((s) => box([s * 0.035, 1.207, 0.045], [0.036, 0.01, 0.026], 0.005, shade(HIJAU, 1.12), { rot: [0.55, s * 0.2, s * -0.5] })),
    )),
    fine(lay("body", "metal", 0.004, [0.9, 0.97, 1.04, 1.11].map((y) => ball([0, y, 0.084 + (y > 1 ? 0.008 : 0)], 0.008, "#d9b255")))),
    // tali selempang dari bahu kiri
    fine(lay("body", "leather", 0.0055, line([[-0.12, 1.19, 0.03], [-0.045, 1.08, 0.104], [0.05, 0.94, 0.09], [0.1, 0.85, 0.056]], 0.012, 0.012, "#2a1d12"))),
    ...arm(-1, hansipL, { skin: SAWO, sleeve: HIJAU, cover: 0.82, fist: true, thick: 1.2 }),
    // pentungan kayu
    toned(grain(0.4, 60), lay("armL", "matte", 0.0062, cap([grip(hansipL)[0] + 0.02, grip(hansipL)[1] - 0.09, grip(hansipL)[2] - 0.03], [grip(hansipL)[0] - 0.06, grip(hansipL)[1] + 0.34, grip(hansipL)[2] + 0.06], 0.024, 0.045, "#7a4a22", 0.01))),
    ...arm(1, hansipR, { skin: SAWO, sleeve: HIJAU, cover: 0.82, fist: true, thick: 1.2 }),
    // tutup panci aluminium buat tameng
    toned((x, y, z, out) => {
      const r = Math.hypot(x - lidAt[0], y - lidAt[1]);
      const ringed = 0.86 + 0.18 * Math.sin(r * 210) + 0.1 * noise(x * 60, y * 60, z * 60);
      for (let i = 0; i < 3; i++) out[i] = (out[i] ?? 0) * ringed;
    }, lay("armR", "metal", 0.0068,
      ell(lidAt, [0.176, 0.176, 0.03], "#aab2bd", { k: 0.008 }),
      ell([lidAt[0], lidAt[1], lidAt[2] + 0.02], [0.095, 0.095, 0.028], "#bcc3cc", { k: 0.012 }),
      tor(lidAt, 0.17, 0.011, "#8b929c", { rot: [PI / 2, 0, 0] }),
      cap([lidAt[0], lidAt[1], lidAt[2] + 0.04], [lidAt[0], lidAt[1], lidAt[2] + 0.075], 0.014, 0.024, "#2a2624", 0.006),
    )),
    ...legs({ skin: SAWO, pants: "#465c31", shoe: "bot", color: "#181413", spread: 1.12 }),
    fine(lay("body", "cloth", 0.0065, box([0.125, 0.79, 0.02], [0.016, 0.042, 0.032], 0.012, "#2d3b20"))),
  ],
  eyes: gaze({ r: 0.02, lid: "#9a5c3c", open: 0.55, tilt: -0.1 }),
};

/* ------------------------------------------------------------------ bocah ketapel */

const bocahHead: Vec = [0, 1.372, 0.012];
const bocahL: Limb = { shoulder: [-0.172, 1.158, -0.008], elbow: [-0.19, 1.12, 0.2], wrist: [-0.13, 1.135, 0.405] };
const bocahR: Limb = { shoulder: [0.172, 1.158, -0.008], elbow: [0.33, 1.1, 0.02], wrist: [0.13, 1.16, 0.135] };
const sling = grip(bocahL);
const pouch = grip(bocahR);
const fork: readonly Vec[] = BOTH.map((s): Vec => [sling[0] + s * 0.095, sling[1] + 0.22, sling[2] + 0.01]);

const bocah: Person = {
  ...base,
  layers: [
    ...face({ skin: TERANG, at: bocahHead, skull: [1.12, 1], jaw: 0.95, chin: 0.65, cheek: 1.55, nose: "pesek", mouth: "manyun", lips: "#a0524a", eye: 0.029, gap: 0.04, brow: { color: HITAM, thick: 1.5, angle: 0.8, lift: -0.002 } }),
    shortHair(HITAM, { at: bocahHead, size: 1.04 }),
    // jambul nongol di jidat
    toned(grain(0.6, 120), lay("head", "hair", 0.0048, [-0.03, 0.004, 0.036].map((x) => line([[x - 0.01, 1.49, 0.045], [x + 0.008, 1.475, 0.098], [x + 0.028, 1.456, 0.1]], 0.024, 0.011, HITAM, 0.022)))),
    // topi merah dipake kebalik: lidahnya di belakang
    toned(grain(0.18, 80), lay("head", "cloth", 0.0062,
      ell([0, 1.475, -0.02], [0.116, 0.07, 0.118], "#b32a24", { k: 0.02 }),
      cut(box([0, 1.392, 0.05], [0.2, 0.062, 0.2], 0.005, "#b32a24", { rot: [-0.34, 0, 0] }), 0.008),
    )),
    // lidahnya miring ke samping: topi bocah bandel
    fine(lay("head", "cloth", 0.005, ell([-0.158, 1.43, -0.01], [0.082, 0.013, 0.068], "#8f1d1a", { rot: [0.1, 0.25, 0.32] }), ball([0, 1.548, -0.024], 0.015, "#8f1d1a"), tor([0, 1.456, -0.01], 0.103, 0.006, "#8f1d1a", { rot: [-0.3, 0, 0] }))),
    torso({ shirt: "#b8302a" }),
    // gambar matahari di kaos
    fine(lay("body", "cloth", 0.0042, ell([0.0, 1.052, 0.09], [0.03, 0.03, 0.008], "#f2c14a"), Array.from({ length: 8 }, (_, i) => cap([Math.cos(i * PI / 4) * 0.036, 1.052 + Math.sin(i * PI / 4) * 0.036, 0.09], [Math.cos(i * PI / 4) * 0.054, 1.052 + Math.sin(i * PI / 4) * 0.054, 0.084], 0.007, 0.002, "#f2c14a", 0.002)))),
    hips("#2f4a7a"),
    ...arm(-1, bocahL, { skin: TERANG, sleeve: "#b8302a", cover: 0.55, fist: true, thick: 1.15 }),
    ...arm(1, bocahR, { skin: TERANG, sleeve: "#b8302a", cover: 0.55, fist: true, thick: 1.15 }),
    // ketapel kayu dan karetnya
    toned(grain(0.4, 60), lay("armL", "matte", 0.0055,
      cap([sling[0], sling[1] - 0.11, sling[2]], [sling[0], sling[1] + 0.07, sling[2]], 0.028, 0.032, "#8a5628", 0.016),
      fork.map((tip) => cap([sling[0], sling[1] + 0.06, sling[2]], tip, 0.029, 0.02, "#8a5628", 0.016)),
    )),
    fine(lay("armL", "leather", 0.0038, fork.map((tip) => cap(tip, pouch, 0.008, 0.008, "#f0d49a", 0.002)), ball(pouch, 0.026, "#4a3326"))),
    ...legs({ skin: TERANG, pants: "#2f4a7a", short: true, shoe: "sandal", color: "#2e5f86", spread: 1.25, stride: 0.06 }),
  ],
  eyes: gaze({ at: bocahHead, r: 0.029, gap: 0.04, open: 0.8 }),
};

/* ------------------------------------------------------------------ mbok jamu */

const jamuL: Limb = { shoulder: [-0.158, 1.155, -0.008], elbow: [-0.222, 0.955, 0.05], wrist: [-0.085, 0.93, 0.19] };
const jamuR: Limb = { shoulder: [0.158, 1.155, -0.008], elbow: [0.222, 0.955, 0.05], wrist: [0.085, 0.93, 0.19] };
const bowl: Vec = [0, 0.95, 0.245];
const KEBAYA = "#a8455e";
const bottles: readonly [number, number, number, string][] = [
  [-0.085, 1.22, -0.205, "#c9861c"], [-0.015, 1.25, -0.235, "#8c3a16"], [0.06, 1.23, -0.215, "#d8a828"], [-0.045, 1.215, -0.15, "#5e7a2a"], [0.035, 1.215, -0.145, "#e0b64a"], [0.095, 1.2, -0.165, "#7a2c14"],
];

const jamu: Person = {
  ...base,
  layers: [
    ...face({ skin: TERANG, skull: [0.98, 1], jaw: 0.82, chin: 0.85, cheek: 1.2, nose: "pesek", mouth: "senyum", lips: "#b03a44", eye: 0.025, brow: { color: "#241410", thick: 0.75, angle: -0.35, lift: 0.006 } }),
    ...bun("#171011"),
    // bunga kamboja di sanggul
    fine(lay("head", "cloth", 0.0036, Array.from({ length: 5 }, (_, i) => ball([0.098 + Math.cos(i * PI * 0.4) * 0.022, 1.45 + Math.sin(i * PI * 0.4) * 0.022, 0.038], 0.017, "#f4ecdc", 0.002)), ball([0.101, 1.45, 0.056], 0.011, "#e8a820", 0.002))),
    fine(lay("head", "metal", 0.0042, BOTH.map((s) => ball([s * 0.097, 1.336, 0.0], 0.011, "#e8b84a")))),
    torso({ shirt: KEBAYA, female: true }),
    // bunga kecil-kecil di kebaya
    fine(lay("body", "cloth", 0.0042, Array.from({ length: 46 }, (_, i) => {
      const y = 0.87 + ((i * 0.618) % 1) * 0.3;
      const a = i * 2.4;
      const r = y > 1.0 ? 0.118 : 0.094;
      return ball([Math.cos(a) * r, y, Math.sin(a) * r * 0.7], 0.0095, i % 3 ? "#e8b0b8" : "#f2d27a", 0.001);
    }))),
    // selendang penahan bakul
    fine(lay("body", "cloth", 0.0062, BOTH.map((s) => line([[s * 0.1, 1.205, -0.11], [s * 0.112, 1.215, 0.0], [s * 0.09, 1.12, 0.094], [s * 0.04, 0.98, 0.092]], 0.019, 0.019, "#6e5424")))),
    toned(batik("#c9913f", "#2a160c"), lay("body", "cloth", 0.0062, crease(skirt(0.875, 0.1, 0.108, 0.148, 5, 0.74, "#6a3a1e", 0.04, 0.004), 0.004, 20))),
    belt("#8f6a24", 0.868, 0.1),
    ...arm(-1, jamuL, { skin: TERANG, sleeve: KEBAYA, cover: 1.72 }),
    ...arm(1, jamuR, { skin: TERANG, sleeve: KEBAYA, cover: 1.72 }),
    // mangkok kuningan
    lay("armR", "metal", 0.0058, ell(bowl, [0.088, 0.052, 0.088], "#c99a3c"), cut(ell([bowl[0], bowl[1] + 0.042, bowl[2]], [0.076, 0.046, 0.076], "#7a5416"), 0.006), cut(box([bowl[0], bowl[1] + 0.08, bowl[2]], [0.12, 0.05, 0.12], 0.002, "#c99a3c"), 0.004), tor([bowl[0], bowl[1] + 0.03, bowl[2]], 0.078, 0.006, "#e8c46a")),
    // bakul anyaman di punggung plus botol jamu
    toned((x, y, z, out) => {
      const weave = Math.sin(Math.atan2(z + 0.19, x) * 34) * Math.sin(y * 210);
      const k = 0.82 + 0.3 * Math.max(0, weave) + 0.12 * noise(x * 50, y * 50, z * 50);
      for (let i = 0; i < 3; i++) out[i] = (out[i] ?? 0) * k;
    }, lay("body", "matte", 0.0068,
      cyl([0, 1.075, -0.19], 0.138, 0.105, 0.035, "#a8763a"),
      tor([0, 1.178, -0.19], 0.135, 0.018, "#7a5024"),
      tor([0, 0.975, -0.19], 0.128, 0.014, "#7a5024"),
    )),
    lay("body", "gloss", 0.0058, bottles.flatMap(([x, y, z, color]): Prim[] => [cyl([x, y, z], 0.031, 0.062, 0.012, color), cap([x, y + 0.062, z], [x, y + 0.105, z], 0.018, 0.012, color, 0.016), ball([x, y + 0.12, z], 0.0155, "#4f7a34", 0.004)])),
    ...legs({ skin: TERANG, pants: "#4a2a16", shoe: "sandal", color: "#6a2c22", spread: 0.7, thick: 0.85 }),
  ],
  eyes: gaze({ r: 0.025, lid: "#b87a52", open: 0.85, tilt: 0.06 }),
};

/* ------------------------------------------------------------------ emak sapu */

const emakL: Limb = { shoulder: [-0.16, 1.152, -0.008], elbow: [-0.34, 0.97, -0.01], wrist: [-0.14, 0.9, 0.06] };
const emakR: Limb = { shoulder: [0.16, 1.152, -0.008], elbow: [0.33, 1.08, 0.02], wrist: [0.3, 1.26, 0.13] };
const stickTop: Vec = [0.23, 1.14, 0.19];
const stickEnd: Vec = [0.46, 1.62, 0.02];
const DASTER = "#a8486a";
/** kembang-kembang di daster */
function flowers(): Toned[] {
  const petals: Prim[] = [];
  const hearts: Prim[] = [];
  const bloom = (y: number, a: number, rx: number, rz: number): void => {
    const x = Math.cos(a) * rx;
    const z = Math.sin(a) * rz;
    // dua sumbu di permukaan baju: nyamping dan tegak
    const tx = -Math.sin(a) * 0.013;
    const tz = Math.cos(a) * 0.013;
    for (let i = 0; i < 5; i++) {
      const t = (i / 5) * PI * 2 + y * 30;
      petals.push(ball([x + tx * Math.cos(t), y + 0.013 * Math.sin(t), z + tz * Math.cos(t)], 0.0095, "#f2c4cc", 0.002));
    }
    hearts.push(ball([x * 1.04, y, z * 1.04], 0.0075, "#e8b030", 0.001));
  };
  // rok: makin ke bawah makin lebar
  [0.8, 0.68, 0.55, 0.42, 0.29].forEach((y, row) => {
    const t = (0.9 - y) / 0.7;
    const r = 0.128 + 0.09 * t;
    for (let i = 0; i < 7; i++) bloom(y + (i % 2) * 0.035, (i / 7) * PI * 2 + row * 0.45, r, r * 0.82);
  });
  for (let i = 0; i < 6; i++) bloom(i % 2 ? 1.06 : 0.97, (i / 6) * PI * 2 + 0.5, i % 2 ? 0.14 : 0.112, i % 2 ? 0.096 : 0.088);
  return [fine(lay("body", "cloth", 0.0048, petals)), fine(lay("body", "cloth", 0.0042, hearts))];
}

const emak: Person = {
  ...base,
  layers: [
    ...face({ skin: SAWO, skull: [1.05, 0.98], jaw: 1.2, chin: 1.0, cheek: 1.35, nose: "lebar", mouth: "cemberut", lips: "#94302c", eye: 0.02, brow: { color: "#1a100e", thick: 0.95, angle: 1.45, lift: 0.004 } }),
    ...bun("#1c1315"),
    toned(grain(0.55, 120), lay("head", "hair", 0.0058, ell([0, 1.5, -0.055], [0.062, 0.052, 0.056], "#1c1315", { k: 0.015 }))),
    fine(lay("head", "metal", 0.004, BOTH.map((s) => tor([s * 0.108, 1.332, 0.0], 0.017, 0.0045, "#e8b84a", { rot: [0, 0, PI / 2] })))),
    // tahi lalat
    fine(lay("head", "matte", 0.0032, ball([0.044, 1.318, 0.094], 0.0055, "#3a1c14"))),
    torso({ shirt: DASTER, female: true, wide: 1.14 }),
    toned(grain(0.18, 60), lay("body", "cloth", 0.0075, crease(skirt(0.9, 0.2, 0.125, 0.215, 7, 0.82, DASTER, 0.05, 0.006), 0.005, 18))),
    ...flowers(),
    ...arm(-1, emakL, { skin: SAWO, sleeve: DASTER, cover: 0.55, fist: true, thick: 1.15 }),
    ...arm(1, emakR, { skin: SAWO, sleeve: DASTER, cover: 0.55, fist: true, thick: 1.15 }),
    // sapu lidi diangkat, siap ngegebuk
    toned(grain(0.45, 70), lay("armR", "matte", 0.0055, cap(stickTop, stickEnd, 0.018, 0.02, "#8a5a2c"))),
    fine(lay("armR", "matte", 0.0046, tor(mix(stickTop, stickEnd, 0.95), 0.026, 0.012, "#3a2414", { rot: [0.1, 0, -0.55] }))),
    toned(grain(0.5, 90), fine(lay("armR", "matte", 0.0048, Array.from({ length: 30 }, (_, i) => {
      const a = i * 2.4;
      const r = 0.016 + 0.13 * Math.sqrt((i + 0.5) / 30);
      const tip: Vec = [stickEnd[0] + 0.16 + Math.cos(a) * r, stickEnd[1] + 0.22 + Math.sin(a) * r * 0.55 - Math.cos(a) * r * 0.4, stickEnd[2] + Math.sin(a) * r * 0.6];
      return cap(stickEnd, tip, 0.0075, 0.0032, i % 3 ? "#c29a58" : "#9a7236", 0.004);
    })))),
    ...legs({ skin: SAWO, pants: "#54321a", short: true, shoe: "sandal", color: "#3a2a5a", spread: 0.95, stride: 0.04, thick: 0.9 }),
  ],
  eyes: gaze({ r: 0.02, lid: "#9a5c3c", open: 0.5, tilt: -0.14 }),
};

/* ------------------------------------------------------------------ pendekar silat */

const silatL: Limb = { shoulder: [-0.176, 1.158, -0.008], elbow: [-0.34, 1.0, 0.02], wrist: [-0.3, 1.11, 0.22] };
const silatR: Limb = { shoulder: [0.176, 1.158, -0.008], elbow: [0.27, 0.975, 0.1], wrist: [0.125, 1.06, 0.27] };
const PANGSI = "#1c1a22";

const silat: Person = {
  ...base,
  layers: [
    ...face({ skin: SAWO, skull: [0.92, 1.02], jaw: 0.9, chin: 1.45, cheek: 0.75, nose: "mancung", mouth: "sinis", eye: 0.019, brow: { color: HITAM, thick: 1.45, angle: 1.35, lift: -0.004 } }),
    shortHair(HITAM, { volume: 1.06 }),
    // poni jabrik dan godek
    toned(grain(0.6, 130), lay("head", "hair", 0.0046, line([[0.028, 1.462, 0.092], [-0.012, 1.456, 0.106], [-0.052, 1.432, 0.1]], 0.015, 0.004, HITAM, 0.012), BOTH.map((s) => line([[s * 0.09, 1.4, 0.04], [s * 0.096, 1.33, 0.052]], 0.011, 0.003, HITAM)))),
    // udeng: simpul tinggi di samping
    toned(batik("#d09a48", "#2a120c"), lay("head", "cloth", 0.005, ball([-0.075, 1.45, -0.08], 0.036, "#8a3a18"), line([[-0.08, 1.45, -0.09], [-0.15, 1.4, -0.11], [-0.19, 1.3, -0.11]], 0.028, 0.008, "#8a3a18", 0.012), line([[-0.07, 1.44, -0.1], [-0.11, 1.34, -0.14], [-0.11, 1.24, -0.14]], 0.024, 0.006, "#8a3a18", 0.012))),
    // ikat kepala batik
    toned(batik("#c9913f", "#2a120c"), lay("head", "cloth", 0.0052, tor([0, 1.428, -0.008], 0.091, 0.02, "#7a3018", { rot: [-0.12, 0, 0] }))),
    fine(lay("head", "cloth", 0.0048, BOTH.map((s) => cap([s * 0.01, 1.43, -0.108], [s * 0.05, 1.34, -0.13], 0.016, 0.006, "#7a3018", 0.006)), ball([0, 1.435, -0.11], 0.026, "#7a3018"))),
    torso({ shirt: PANGSI, wide: 1.05 }),
    // dada kebuka bentuk V dan tepi baju
    fine(lay("body", "skin", 0.0046, cap([0, 1.17, 0.07], [0, 1.09, 0.088], 0.024, 0.007, SAWO, 0.01))),
    fine(lay("body", "cloth", 0.0052, BOTH.map((s) => line([[s * 0.048, 1.205, 0.052], [s * 0.026, 1.13, 0.092], [-s * 0.01, 1.04, 0.098]], 0.012, 0.012, "#34303e")))),
    hips(PANGSI),
    belt("#7a4a20", 0.85, 0.118),
    fine(lay("body", "cloth", 0.0062, line([[0.03, 0.85, 0.095], [0.05, 0.77, 0.12], [0.056, 0.66, 0.115]], 0.022, 0.03, "#7a4a20"), line([[0.02, 0.85, 0.095], [-0.01, 0.78, 0.115], [-0.02, 0.71, 0.11]], 0.02, 0.026, "#8a5a2a"))),
    ...arm(-1, silatL, { skin: SAWO, sleeve: PANGSI, cover: 1.45, fist: true }),
    ...arm(1, silatR, { skin: SAWO, sleeve: PANGSI, cover: 1.45, hand: 1.25 }),
    ...legs({ skin: SAWO, pants: PANGSI, shoe: "nyeker", spread: 1.95, stride: 0.09, thick: 1.0 }),
  ],
  eyes: gaze({ r: 0.019, lid: "#9a5c3c", open: 0.38, tilt: -0.2 }),
};

/* ------------------------------------------------------------------ ustaz */

const ustazL: Limb = { shoulder: [-0.172, 1.158, -0.008], elbow: [-0.235, 0.945, 0.02], wrist: [-0.17, 0.95, 0.21] };
const PUTIH = "#dcd8cc";
const beadsAt = grip(ustazL);

const ustaz: Person = {
  ...base,
  layers: [
    ...face({ skin: SAWO, skull: [0.95, 1.06], jaw: 0.92, chin: 0.9, cheek: 0.8, nose: "gede", mouth: "senyum", eye: 0.019, brow: { color: "#d8d4cc", thick: 1.7, angle: -0.6, lift: 0.004 } }),
    shortHair("#b8b4ac", { volume: 0.97 }),
    // janggut putih panjang dan kumis
    toned(grain(0.45, 140), lay("head", "hair", 0.0052,
      ell([0, 1.268, 0.066], [0.06, 0.052, 0.048], "#dcd8ce", { k: 0.02 }),
      line([[0, 1.25, 0.082], [0.004, 1.17, 0.11], [0, 1.1, 0.108]], 0.042, 0.006, "#dcd8ce", 0.022),
      cut(ell([0, 1.307, 0.116], [0.034, 0.016, 0.028], "#dcd8ce"), 0.006),
    )),
    toned(grain(0.45, 140), lay("head", "hair", 0.004, BOTH.map((s) => line([[s * 0.002, 1.325, 0.116], [s * 0.032, 1.314, 0.11], [s * 0.052, 1.29, 0.092]], 0.01, 0.0025, "#e4e0d6")))),
    // peci putih
    toned(grain(0.14, 90), lay("head", "cloth", 0.0062, cyl([0, 1.468, -0.012], 0.094, 0.04, 0.035, "#eeeadf", { rot: [-0.14, 0, 0] }))),
    torso({ shirt: PUTIH }),
    // baju koko: bawahnya jatuh sampai paha, kancing, bordir
    toned(grain(0.16, 70), lay("body", "cloth", 0.0072, crease(skirt(0.93, 0.66, 0.11, 0.135, 4, 0.72, PUTIH, 0.04, 0.002), 0.004, 24))),
    fine(lay("body", "cloth", 0.0048, BOTH.map((s) => line([[s * 0.018, 1.2, 0.072], [s * 0.016, 1.04, 0.096], [s * 0.015, 0.85, 0.09]], 0.0062, 0.0062, "#a89a70")), tor([0, 1.228, -0.006], 0.05, 0.012, PUTIH, { rot: [0.12, 0, 0] }))),
    fine(lay("body", "gloss", 0.004, [0.94, 1.02, 1.1, 1.17].map((y) => ball([0, y, 0.096 - Math.abs(y - 1.05) * 0.1], 0.0075, "#8a7c58")))),
    toned(plaid("#0f2a18", "#8aa870"), lay("body", "cloth", 0.0062, crease(skirt(0.74, 0.12, 0.112, 0.138, 4, 0.76, "#2e6a42", 0.03, 0.002), 0.004, 18))),
    ...arm(-1, ustazL, { skin: SAWO, sleeve: PUTIH, cover: 1.82 }),
    ...arm(1, rest(1), { skin: SAWO, sleeve: PUTIH, cover: 1.82 }),
    fine(lay("armL", "gloss", 0.0046, Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * PI * 2;
      return ball([beadsAt[0] + Math.sin(a) * 0.04, beadsAt[1] - 0.07 - Math.cos(a) * 0.085, beadsAt[2] + 0.01], 0.0105, "#5a2a14", 0.001);
    }), cap([beadsAt[0], beadsAt[1] - 0.155, beadsAt[2] + 0.01], [beadsAt[0], beadsAt[1] - 0.2, beadsAt[2] + 0.01], 0.011, 0.016, "#c9a23c", 0.004))),
    ...legs({ skin: SAWO, pants: "#24503a", shoe: "sandal", color: "#3a2414", spread: 0.62, thick: 0.82 }),
  ],
  eyes: gaze({ r: 0.019, lid: "#9a5c3c", open: 0.22, tilt: 0.1 }),
};

export const PENJAGA = {
  hansip: reshape(hansip, { ...DEWASA, wide: 1.24, legs: 0.66, head: 1.5 }),
  bocah: reshape(bocah, { legs: 0.5, torso: 0.7, wide: 1.0, head: 1.78, arms: 0.68, size: 0.8 }),
  jamu: reshape(jamu, { ...DEWASA, wide: 1.04, legs: 0.7, head: 1.46, size: 0.98 }),
  emak: reshape(emak, { ...DEWASA, wide: 1.24, legs: 0.64, head: 1.5, size: 0.98 }),
  silat: reshape(silat, { ...DEWASA, wide: 1.04, legs: 0.76, torso: 0.94, head: 1.36, arms: 0.92, size: 1.02 }),
  ustaz: reshape(ustaz, { ...DEWASA, wide: 0.98, legs: 0.76, head: 1.4, size: 1.03 }),
};
