/** Enam penjaga gaya "nyata". Rancangan asli. */
import { ball, box, cap, cut, cyl, ell, line, type Prim, skirt, tor, type Vec } from "../clay/shapes.ts";
import {
  arm, batik, BOTH, bun, crease, eyes, fine, grain, grip, head, HIP, hips, lay, type Limb, legs, mix, noise,
  type Person, plaid, rest, shade, shortHair, SHOULDER, type Toned, toned, torso,
} from "./kit.ts";

const PI = Math.PI;
const base = { neck: 1.25, shoulder: SHOULDER, hip: HIP, height: 1.5, scale: 1, gait: "jalan" as const, budget: 13000 };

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
const hansipR: Limb = { shoulder: [0.176, 1.158, -0.008], elbow: [0.262, 0.965, 0.07], wrist: [0.19, 0.975, 0.262] };
const lidAt: Vec = [0.14, 0.985, 0.345];

const hansip: Person = {
  ...base,
  layers: [
    ...head({ skin: SAWO, jaw: 1.18, brow: HITAM, frown: 0.5 }),
    shortHair(HITAM, { volume: 0.98 }),
    fine(lay("head", "hair", 0.0042, BOTH.map((s) => line([[s * 0.002, 1.322, 0.112], [s * 0.022, 1.319, 0.11], [s * 0.046, 1.312, 0.094]], 0.0095, 0.0038, HITAM)))),
    ...cap_("#5d7a40", "#e8b84a", "#1b1a18"),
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
    ...arm(-1, rest(-1), { skin: SAWO, sleeve: HIJAU, cover: 0.82, fist: true }),
    ...arm(1, hansipR, { skin: SAWO, sleeve: HIJAU, cover: 0.82, fist: true }),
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
  eyes: eyes(),
};

/* ------------------------------------------------------------------ bocah ketapel */

const bocahHead: Vec = [0, 1.39, 0.012];
const bocahL: Limb = { shoulder: [-0.172, 1.158, -0.008], elbow: [-0.19, 1.12, 0.2], wrist: [-0.13, 1.135, 0.405] };
const bocahR: Limb = { shoulder: [0.172, 1.158, -0.008], elbow: [0.33, 1.1, 0.02], wrist: [0.13, 1.16, 0.135] };
const sling = grip(bocahL);
const pouch = grip(bocahR);
const fork: readonly Vec[] = BOTH.map((s): Vec => [sling[0] + s * 0.055, sling[1] + 0.135, sling[2] + 0.005]);

const bocah: Person = {
  ...base,
  scale: 0.76,
  layers: [
    ...head({ skin: TERANG, at: bocahHead, size: 1.24, jaw: 0.92, nose: 0.85, mouth: "senyum", brow: HITAM, frown: 0.45 }),
    shortHair(HITAM, { at: bocahHead, size: 1.24 }),
    // topi merah
    toned(grain(0.18, 80), lay("head", "cloth", 0.0068,
      ell([0, 1.492, -0.004], [0.129, 0.082, 0.14], "#b32a24", { k: 0.02 }),
      cut(box([0, 1.39, 0], [0.2, 0.066, 0.2], 0.005, "#b32a24", { rot: [-0.14, 0, 0] }), 0.008),
    )),
    fine(lay("head", "cloth", 0.0055, ell([0, 1.466, 0.146], [0.08, 0.012, 0.072], "#8f1d1a", { rot: [0.14, 0, 0] }), ball([0, 1.572, -0.004], 0.014, "#8f1d1a"))),
    torso({ shirt: "#b8302a" }),
    // gambar matahari di kaos
    fine(lay("body", "cloth", 0.0042, ell([0.0, 1.052, 0.09], [0.03, 0.03, 0.008], "#f2c14a"), Array.from({ length: 8 }, (_, i) => cap([Math.cos(i * PI / 4) * 0.036, 1.052 + Math.sin(i * PI / 4) * 0.036, 0.09], [Math.cos(i * PI / 4) * 0.054, 1.052 + Math.sin(i * PI / 4) * 0.054, 0.084], 0.007, 0.002, "#f2c14a", 0.002)))),
    hips("#5b5e66"),
    ...arm(-1, bocahL, { skin: TERANG, sleeve: "#b8302a", cover: 0.55, fist: true }),
    ...arm(1, bocahR, { skin: TERANG, sleeve: "#b8302a", cover: 0.55, fist: true }),
    // ketapel kayu dan karetnya
    toned(grain(0.4, 60), lay("armL", "matte", 0.0055,
      cap([sling[0], sling[1] - 0.075, sling[2]], [sling[0], sling[1] + 0.045, sling[2]], 0.017, 0.019, "#7a4a22", 0.012),
      fork.map((tip) => cap([sling[0], sling[1] + 0.04, sling[2]], tip, 0.017, 0.012, "#7a4a22", 0.012)),
    )),
    fine(lay("armL", "leather", 0.0038, fork.map((tip) => cap(tip, pouch, 0.0048, 0.0048, "#e0c08a", 0.002)), ball(pouch, 0.017, "#4a3326"))),
    ...legs({ skin: TERANG, pants: "#5b5e66", short: true, shoe: "sandal", color: "#2e5f86", spread: 1.25, stride: 0.06 }),
  ],
  eyes: eyes({ at: bocahHead, size: 1.24, r: 0.018 }),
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
  scale: 0.97,
  layers: [
    ...head({ skin: TERANG, lips: "#9c3a3a", jaw: 0.95, nose: 0.9, mouth: "senyum", brow: "#241410", frown: -0.2 }),
    ...bun("#171011"),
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
  eyes: eyes({ open: 0.55 }),
};

/* ------------------------------------------------------------------ emak sapu */

const emakL: Limb = { shoulder: [-0.16, 1.152, -0.008], elbow: [-0.245, 0.99, 0.04], wrist: [-0.12, 1.02, 0.18] };
const emakR: Limb = { shoulder: [0.16, 1.152, -0.008], elbow: [0.235, 0.93, 0.03], wrist: [0.115, 0.84, 0.2] };
const stickTop: Vec = [-0.215, 1.115, 0.17];
const stickEnd: Vec = [0.29, 0.5, 0.27];
const DASTER = "#7a4a26";

const emak: Person = {
  ...base,
  scale: 0.98,
  layers: [
    ...head({ skin: SAWO, lips: "#8a3a32", jaw: 1.02, mouth: "rapat", brow: "#1a100e", frown: 1.1 }),
    ...bun("#1c1315"),
    toned(batik("#d09a48", "#3a1c0c"), torso({ shirt: DASTER, female: true, wide: 1.08 })),
    toned(batik("#d09a48", "#3a1c0c"), lay("body", "cloth", 0.0062, crease(skirt(0.9, 0.24, 0.11, 0.205, 7, 0.78, DASTER, 0.05, 0.006), 0.005, 18))),
    ...arm(-1, emakL, { skin: SAWO, sleeve: DASTER, cover: 0.55, fist: true }),
    ...arm(1, emakR, { skin: SAWO, sleeve: DASTER, cover: 0.55, fist: true }),
    // sapu lidi
    toned(grain(0.45, 70), lay("armR", "matte", 0.0055, cap(stickTop, stickEnd, 0.016, 0.018, "#8a5a2c"))),
    fine(lay("armR", "matte", 0.0042, tor(stickEnd, 0.022, 0.012, "#3a2414", { rot: [0.2, 0, 0.75] }), tor(mix(stickEnd, [0.46, 0.14, 0.33], 0.16), 0.031, 0.009, "#3a2414", { rot: [0.2, 0, 0.6] }))),
    toned(grain(0.5, 90), fine(lay("armR", "matte", 0.0046, Array.from({ length: 26 }, (_, i) => {
      const a = i * 2.4;
      const r = 0.012 + 0.085 * Math.sqrt((i + 0.5) / 26);
      const tip: Vec = [0.475 + Math.cos(a) * r, 0.05 + noise(i, 1, 2) * 0.05, 0.335 + Math.sin(a) * r * 0.55];
      return cap(mix(stickEnd, tip, 0.03), tip, 0.0062, 0.0028, i % 3 ? "#b0884a" : "#8c6630", 0.004);
    })))),
    ...legs({ skin: SAWO, pants: "#54321a", short: true, shoe: "sandal", color: "#3a2a5a", spread: 0.95, stride: 0.04, thick: 0.9 }),
  ],
  eyes: eyes({ open: 0.58 }),
};

/* ------------------------------------------------------------------ pendekar silat */

const silatL: Limb = { shoulder: [-0.176, 1.158, -0.008], elbow: [-0.34, 1.0, 0.02], wrist: [-0.3, 1.11, 0.22] };
const silatR: Limb = { shoulder: [0.176, 1.158, -0.008], elbow: [0.27, 0.975, 0.1], wrist: [0.125, 1.06, 0.27] };
const PANGSI = "#1c1a22";

const silat: Person = {
  ...base,
  scale: 1.02,
  layers: [
    ...head({ skin: SAWO, jaw: 1.1, brow: HITAM, frown: 1 }),
    shortHair(HITAM, { volume: 1.04 }),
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
    ...arm(1, silatR, { skin: SAWO, sleeve: PANGSI, cover: 1.45, fist: true }),
    ...legs({ skin: SAWO, pants: PANGSI, shoe: "nyeker", spread: 1.75, stride: 0.05, thick: 1.05 }),
  ],
  eyes: eyes(),
};

/* ------------------------------------------------------------------ ustaz */

const ustazL: Limb = { shoulder: [-0.172, 1.158, -0.008], elbow: [-0.235, 0.945, 0.02], wrist: [-0.17, 0.95, 0.21] };
const PUTIH = "#dcd8cc";
const beadsAt = grip(ustazL);

const ustaz: Person = {
  ...base,
  layers: [
    ...head({ skin: SAWO, jaw: 1.05, mouth: "senyum", brow: "#2a1c16", frown: -0.35 }),
    shortHair("#241a16", { volume: 0.97 }),
    // janggut tipis
    toned(grain(0.6, 140), lay("head", "hair", 0.0048, ell([0, 1.283, 0.058], [0.046, 0.033, 0.042], "#2c201a", { k: 0.012 }), cut(ell([0, 1.314, 0.11], [0.04, 0.022, 0.03], "#2c201a"), 0.006))),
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
  eyes: eyes({ open: 0.48 }),
};

export const PENJAGA = { hansip, bocah, jamu, emak, silat, ustaz };
