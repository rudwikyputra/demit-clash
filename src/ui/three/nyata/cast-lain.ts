/**
 * Sisa karakter gaya "nyata" yang badannya orang atau mirip orang. Ciri khas tiap karakter
 * ngikutin rancangan lamanya (barangnya dipinjem lewat `fit`), badannya dibikin ulang.
 */
import { CAST as CLAY } from "../clay/cast.ts";
import * as p from "../clay/props.ts";
import { ball, box, cap, cut, cyl, ell, line, skirt, tor, type Vec } from "../clay/shapes.ts";
import type { Layer } from "../clay/spec.ts";
import { EXTRA_CAST } from "../../adventure/cast-extra.ts";
import { fit, fitEyes, held, worn } from "./fit.ts";
import {
  batik, BOTH, crease, fine, grain, grip, HEAD, lay, noise, rest, shortHair, type Toned, toned,
} from "./kit.ts";
import { furCoat, type Look, person, POSE } from "./person.ts";

const PI = Math.PI;
const SAWO = "#b0704a";
const TERANG = "#c4875c";
const GELAP = "#8a5236";
const HITAM = "#17100f";

const hat = (layers: readonly Layer[], size = 0.58): Toned[] => fit(layers, worn({ head: size }), { sat: 0.82, light: 0.8 });
const item = (layers: readonly Layer[], limb: ReturnType<typeof rest>, s = 1.32): Toned[] => fit(layers, held(limb, s), { sat: 0.82, light: 0.82 });
/** pasang lapisan lama apa adanya di badan baru */
const dress = (layers: readonly Layer[]): Toned[] => fit(layers, worn(), { sat: 0.82, light: 0.82 });
/** kepala hewan atau siluman: bentuk lamanya dikecilin, matanya ikut */
const beastHead = (kind: keyof typeof CLAY, size = 0.66): Toned[] => fit(CLAY[kind].layers.filter((l) => l.bone === "head"), worn({ head: size }), { sat: 0.72, light: 0.66, tone: grain(0.55, 75) });
const beastEyes = (kind: keyof typeof CLAY, size = 0.66): ReturnType<typeof fitEyes> => fitEyes(CLAY[kind].eyes, worn({ head: size }), 0.7);

const moustache = (color: string, at: Vec = HEAD): Toned => fine(lay("head", "hair", 0.0042, BOTH.map((s) => line([[s * 0.002, at[1] - 0.05, at[2] + 0.104], [s * 0.022, at[1] - 0.053, at[2] + 0.102], [s * 0.046, at[1] - 0.062, at[2] + 0.086]], 0.0095, 0.0038, color))));
const beard = (color: string): Toned => toned(grain(0.6, 140), lay("head", "hair", 0.0048, ell([0, 1.283, 0.058], [0.05, 0.038, 0.045], color, { k: 0.012 }), cut(ell([0, 1.314, 0.11], [0.04, 0.022, 0.03], color), 0.006)));
/** handuk di leher */
const towel = (): Toned => toned(grain(0.25, 80), fine(lay("body", "cloth", 0.006, tor([0, 1.215, 0.004], 0.068, 0.022, "#c9c4bc", { rot: [0.14, 0, 0] }), box([-0.055, 1.12, 0.096], [0.028, 0.08, 0.012], 0.01, "#c9c4bc", { rot: [-0.14, 0, 0.06] }))));
const apron = (color: string): Toned => toned(grain(0.25, 60), fine(lay("body", "cloth", 0.006, box([0, 0.83, 0.098], [0.085, 0.15, 0.008], 0.012, color, { rot: [-0.08, 0, 0] }), tor([0, 0.94, -0.004], 0.094, 0.008, color, { sx: 1.18 }))));
const sash = (color: string): Toned => fine(lay("body", "cloth", 0.006, line([[0.13, 1.18, 0.03], [0.03, 1.05, 0.108], [-0.1, 0.9, 0.07]], 0.022, 0.026, color), line([[0.13, 1.18, 0.02], [0.03, 1.04, -0.108], [-0.1, 0.9, -0.07]], 0.022, 0.026, color)));
const udder = (color: string): Toned => fine(lay("body", "cloth", 0.0055, tor([0, 0.855, -0.004], 0.1, 0.024, color, { sx: 1.16 })));
const fangs = (color = "#e8dfc8", len = 0.03): Toned => fine(lay("head", "gloss", 0.0032, BOTH.map((s) => cap([s * 0.016, 1.312, 0.106], [s * 0.019, 1.312 - len, 0.112], 0.0065, 0.001, color, 0.002))));
const horns = (size = 1, color = "#cfc0a0"): Toned => fine(lay("head", "gloss", 0.0048, BOTH.map((s) => line([[s * 0.06, 1.45, 0.02], [s * (0.06 + 0.045 * size), 1.45 + 0.055 * size, 0.03], [s * (0.06 + 0.042 * size), 1.45 + 0.125 * size, 0.01]], 0.024 * size, 0.003, color))));
const tongue = (): Toned[] => [
  fine(lay("head", "gloss", 0.0055, line([[0, 1.308, 0.09], [0, 1.28, 0.13], [0.02, 1.2, 0.14], [-0.008, 1.1, 0.135], [0.02, 1.02, 0.165]], 0.024, 0.014, "#9a1a28"))),
  fine(lay("head", "glow", 0.0048, cap([0.02, 1.02, 0.165], [0.033, 0.97, 0.19], 0.02, 0.002, "#e8761a", 0.006))),
];
const hairFlower = (color: string): Toned => fine(lay("head", "cloth", 0.0036, Array.from({ length: 5 }, (_, i) => ball([0.096 + Math.cos(i * PI * 0.4) * 0.018, 1.452 + Math.sin(i * PI * 0.4) * 0.018, 0.05], 0.014, color, 0.002)), ball([0.098, 1.452, 0.063], 0.009, "#d8a030", 0.002)));
/** otot perut dan garis badan buat yang telanjang dada */
const ribs = (color: string): Toned => fine(lay("body", "skin", 0.0055, [1.0, 0.955, 0.91].flatMap((y) => BOTH.map((s) => cap([s * 0.015, y, 0.074], [s * 0.085, y - 0.018, 0.045], 0.009, 0.005, color, 0.008)))));

const make = (o: Look) => person(o);

/* ------------------------------------------------------------------ kampung */

const bakso = make({
  skin: GELAP,
  head: { nose: 1.2, brow: HITAM, mouth: "senyum" },
  hair: { style: "short", color: HITAM },
  wide: 1.1,
  top: { color: "#34588c", cover: 0.82 },
  bottom: { kind: "long", color: "#2c2a34" },
  shoe: "sandal", shoeColor: "#5a3a1e",
  belt: "#2a1c10",
  arms: [POSE.hold(-1), POSE.hold(1)],
  fist: true,
  extra: [moustache(HITAM), ...hat(p.topi("#c9c2b4", "#8a2a20")), towel(), apron("#b08a4a"), ...item(p.sendokSup(1), POSE.hold(1)), ...item(p.mangkok(-1), POSE.hold(-1), 1.05)],
});

const pakrt = make({
  skin: SAWO,
  head: { jaw: 1.14, nose: 1.15, brow: "#4a3c40" },
  hair: { style: "short", color: "#4a4044" },
  wide: 1.16,
  top: { color: "#a8884e", cover: 0.82, tone: batik("#5a3a18", "#3a2410") },
  bottom: { kind: "long", color: "#2e3650" },
  shoe: "bot", shoeColor: "#1c1614",
  belt: "#17120f", collar: "#8a6c38",
  arms: [rest(-1), POSE.raise(1)],
  fist: true,
  extra: [moustache("#2c2228"), ...hat(p.peci("#1c161a"), 0.62), ...item(p.toa(1), POSE.raise(1), 1.15)],
});

const sate = make({
  skin: GELAP,
  head: { brow: HITAM, mouth: "senyum" },
  hair: { style: "short", color: HITAM },
  top: { color: "#cfc9bc", cover: 0.55, tone: (x, y, z, out) => {
    const red = (((y / 0.07) % 1) + 1) % 1 < 0.35;
    if (red) [0.32, 0.02, 0.02].forEach((v, i) => (out[i] = v));
    for (let i = 0; i < 3; i++) out[i] = (out[i] ?? 0) * (0.9 + 0.2 * noise(x * 60, y * 60, z * 60));
  } },
  bottom: { kind: "short", color: "#2c2a38" },
  shoe: "sandal", shoeColor: "#5a3a1e",
  arms: [POSE.hold(-1), POSE.hold(1)],
  fist: true,
  extra: [toned(batik("#c9913f", "#1c0c06"), lay("head", "cloth", 0.0055, tor([0, 1.428, -0.008], 0.092, 0.019, "#3a2418", { rot: [-0.12, 0, 0] }))), towel(), sash("#1f5a4c"), ...item(p.sate(1), POSE.hold(1), 1.2), fine(lay("armL", "matte", 0.005, box([-0.23, 0.94, 0.3], [0.07, 0.007, 0.055], 0.006, "#a8874a", { rot: [0.2, 0, 0] }), cap([-0.23, 0.93, 0.24], [-0.23, 0.9, 0.2], 0.011, 0.011, "#6a4422")))],
});

/* ------------------------------------------------------------------ hantu Nusantara */

const sundel = make({
  skin: "#bfb4c4", female: true,
  head: { lips: "#5a0c1c", jaw: 0.86, nose: 0.8, mouth: "rapat", brow: "#2a1a26", frown: -0.4 },
  hair: { style: "long", color: "#0e0a10", length: 0.5 },
  top: { color: "#d2c6cc", cover: 1.6, flared: true },
  bottom: { kind: "skirt", color: "#d2c6cc", hem: 0.12, flare: 0.2, torn: 0.03, tone: (x, y, z, out) => { const low = Math.max(0, (0.5 - y) / 0.4); for (let i = 0; i < 3; i++) out[i] = (out[i] ?? 0) * (1 - low * 0.4) * (0.9 + 0.2 * noise(x * 40, y * 30, z * 40)); } },
  claws: "#5a0a1c", thick: 0.86, gait: "melayang",
  arms: [POSE.wide(-1), POSE.wide(1)],
  eyes: { iris: "#2a0838", white: "#d8c8de", r: 0.015, open: 0.5 },
  extra: [hairFlower("#8a1030"), fine(lay("body", "cloth", 0.006, tor([0, 0.9, -0.004], 0.094, 0.016, "#7a0c28", { sx: 1.12 }))), fine(lay("body", "matte", 0.0055, ell([0, 1.05, -0.086], [0.05, 0.068, 0.014], "#14040a"), tor([0, 1.05, -0.09], 0.056, 0.012, "#6a0a1c", { rot: [PI / 2, 0, 0] })))],
});

const wewe = make({
  skin: "#8a9e7a", female: true, wide: 1.12, thick: 1.05,
  head: { nose: 1.45, lips: "#4a3a3a", jaw: 1.02, brow: "#8a8490", frown: 0.6, mouth: "buka" },
  hair: { style: "long", color: "#a8a4b0", length: 0.5 },
  top: { color: "#4a3060", cover: 1.5, flared: true },
  bottom: { kind: "skirt", color: "#4a3060", hem: 0.1, flare: 0.23, torn: 0.04 },
  claws: "#3a0820", gait: "melayang", scale: 1.03,
  arms: [POSE.hold(-1), POSE.wide(1)],
  eyes: { iris: "#4a0a20", white: "#e8dc90", r: 0.018, open: 0.6, tilt: 0.14 },
  extra: [sash("#6a1020"), fine(lay("armL", "glow", 0.0055, ball([-0.235, 0.74, 0.27], 0.044, "#e8a85a"))), fine(lay("armL", "leather", 0.0048, tor([-0.235, 0.795, 0.27], 0.02, 0.006, "#3a2414", { rot: [PI / 2, 0, 0] }), box([-0.235, 0.69, 0.27], [0.024, 0.008, 0.024], 0.006, "#3a2414"), cap([-0.235, 0.8, 0.27], [-0.235, 0.89, 0.24], 0.004, 0.004, "#3a2414")))],
});

const babi = make({
  skin: "#4e3540", head: null, wide: 1.28, thick: 1.4,
  top: null,
  bottom: { kind: "short", color: "#3a2a20" },
  claws: "#1c0e14", spread: 1.5,
  arms: [POSE.wide(-1), POSE.wide(1)],
  eyes: beastEyes("babi", 0.72),
  extra: [...beastHead("babi", 0.72), ...furCoat("#4a3038", { wide: 1.3 }), udder("#2a1c14")],
});

/* ------------------------------------------------------------------ Negeri Yokai */

const samurai = make({
  skin: TERANG, wide: 1.14,
  head: { jaw: 1.12, brow: HITAM, frown: 1 },
  top: { color: "#6a1a20", cover: 1.5 },
  bottom: { kind: "long", color: "#221f30" },
  shoe: "bot", shoeColor: "#2a1214",
  belt: "#b08a30", scale: 1.06,
  arms: [rest(-1), POSE.hold(1)],
  fist: true,
  extra: [
    moustache(HITAM), ...hat(p.kabuto(), 0.56),
    fine(lay("body", "gloss", 0.006, [0.95, 1.01, 1.07].map((y) => tor([0, y, -0.002], 0.104, 0.011, "#a07c28", { sx: 1.26 })), BOTH.map((s) => box([s * 0.075, 0.74, 0.092], [0.058, 0.085, 0.012], 0.01, "#4a1016", { rot: [-0.1, s * 0.3, 0] })))),
    fine(lay("armL", "gloss", 0.006, box([-0.215, 1.13, -0.008], [0.028, 0.072, 0.072], 0.02, "#4a1016", { rot: [0, 0, -0.25] }))),
    fine(lay("armR", "gloss", 0.006, box([0.215, 1.13, -0.008], [0.028, 0.072, 0.072], 0.02, "#4a1016", { rot: [0, 0, 0.25] }))),
    ...item(p.pedang(1), POSE.hold(1), 1.5),
  ],
});

const ninja = make({
  skin: TERANG, wide: 0.94, thick: 0.92,
  head: { mouth: "kosong", ears: "kosong", brow: HITAM, frown: 0.9 },
  top: { color: "#1c1a30", cover: 1.9 },
  bottom: { kind: "long", color: "#1c1a30" },
  shoe: "bot", shoeColor: "#121020",
  belt: "#7a1c1c", scale: 0.97, spread: 1.6, stride: 0.05,
  arms: [POSE.guard(-1), POSE.guard(1)],
  fist: true,
  eyes: { iris: "#1c2a4a", tilt: -0.12 },
  extra: [
    toned(grain(0.2, 70), lay("head", "cloth", 0.0058,
      ell([0, 1.394, -0.008], [0.109, 0.122, 0.118], "#1c1a30", { k: 0.02 }),
      cut(box([0, 1.38, 0.11], [0.066, 0.025, 0.07], 0.02, "#15132a"), 0.008),
      cap([0, 1.29, 0.004], [0, 1.22, -0.004], 0.055, 0.072, "#1c1a30", 0.03),
    )),
    fine(lay("head", "cloth", 0.005, tor([0, 1.44, -0.008], 0.096, 0.011, "#8a1c1c", { sx: 1.04 }), BOTH.map((s) => line([[0.012, 1.44, -0.108], [0.035 + s * 0.022, 1.38, -0.15], [0.06 + s * 0.04, 1.3, -0.14]], 0.014, 0.007, "#8a1c1c")))),
    ...item(p.kunai(1), POSE.guard(1)), ...item(p.kunai(-1), POSE.guard(-1)),
  ],
});

const miko = make({
  skin: "#d8a080", female: true,
  head: { jaw: 0.9, nose: 0.82, mouth: "senyum", lips: "#9c3a3a", brow: HITAM, frown: -0.2 },
  hair: { style: "long", color: "#14101a", length: 0.44 },
  top: { color: "#d4d0c4", cover: 1.75, flared: true },
  bottom: { kind: "skirt", color: "#8a1c18", hem: 0.16, flare: 0.19 },
  shoe: "sandal", shoeColor: "#5a3a1e",
  belt: "#6a1410",
  arms: [POSE.hold(-1), POSE.clasp(1)],
  extra: [fine(lay("body", "cloth", 0.005, BOTH.map((s) => line([[s * 0.05, 1.2, 0.058], [s * 0.012, 1.11, 0.098], [-s * 0.012, 1.02, 0.09]], 0.008, 0.008, "#8a1c18")))), ...hat(p.pitaMiko()), ...item(p.busur(-1, "#7a181c"), POSE.hold(-1), 1.7)],
});

const sumo = make({
  skin: "#c8906a", wide: 1.55, thick: 1.75,
  head: { jaw: 1.35, nose: 1.15, brow: HITAM, frown: 0.8 },
  top: null,
  bottom: { kind: "none", color: "#222252" },
  spread: 1.75, scale: 1.12,
  arms: [POSE.wide(-1), POSE.wide(1)],
  extra: [
    shortHair(HITAM, { volume: 0.98 }),
    toned(grain(0.5, 120), lay("head", "hair", 0.0055, cap([0, 1.482, -0.045], [0, 1.515, 0.03], 0.022, 0.03, HITAM, 0.012))),
    toned(grain(0.12, 80), lay("body", "skin", 0.0095, ell([0, 0.96, 0.02], [0.2, 0.16, 0.155], "#c8906a", { k: 0.06 }), BOTH.map((s) => ell([s * 0.09, 1.09, 0.06], [0.1, 0.062, 0.07], "#c8906a", { k: 0.03 })), ball([0, 0.93, 0.174], 0.012, "#8a5a3a", 0.01))),
    toned(grain(0.2, 70), lay("body", "cloth", 0.008, tor([0, 0.84, 0.012], 0.165, 0.038, "#22224a", { sx: 1.1 }), ell([0, 0.77, 0], [0.17, 0.08, 0.135], "#22224a", { k: 0.02 }), box([0, 0.7, 0.14], [0.052, 0.1, 0.02], 0.018, "#22224a", { rot: [-0.1, 0, 0] }))),
  ],
});

const oni = make({
  skin: "#8a2a22", wide: 1.42, thick: 1.45,
  head: { jaw: 1.35, nose: 1.55, ears: "lancip", mouth: "buka", brow: "#1c060a", frown: 1.4, lips: "#4a1010" },
  hair: { style: "none", color: "#1c1018" },
  top: null,
  bottom: { kind: "short", color: "#a8862a", tone: (x, y, z, out) => { if (Math.sin(Math.atan2(z, x) * 9 + y * 40) > 0.6) [0.03, 0.015, 0.008].forEach((v, i) => (out[i] = v)); for (let i = 0; i < 3; i++) out[i] = (out[i] ?? 0) * (0.85 + 0.3 * noise(x * 50, y * 50, z * 50)); } },
  claws: "#d8c8a0", spread: 1.55, scale: 1.16,
  arms: [POSE.wide(-1), POSE.hold(1)],
  fist: true,
  eyes: { iris: "#6a1004", white: "#e8c840", r: 0.018, open: 0.5, tilt: -0.24 },
  extra: [horns(1.05), fangs(), toned(grain(0.7, 90), lay("head", "hair", 0.0075, [[0, 1.47, -0.03, 0.075], [-0.07, 1.445, -0.04, 0.062], [0.07, 1.445, -0.04, 0.062], [0, 1.41, -0.09, 0.08], [-0.085, 1.37, -0.06, 0.05], [0.085, 1.37, -0.06, 0.05]].map(([x = 0, y = 0, z = 0, r = 0]) => ball([x, y, z], r, "#160c14", 0.02)))), udder("#3a1c10"), ribs("#7a221c"), ...item(p.gada(1), POSE.hold(1), 1.6)],
});

const FOX = "#9a5218";
const kitsune = make({
  skin: FOX, head: null, female: true,
  top: { color: "#d8ccb8", cover: 1.6, flared: true },
  bottom: { kind: "skirt", color: "#d8ccb8", hem: 0.2, flare: 0.18 },
  claws: "#1c0e14", scale: 0.98,
  arms: [POSE.clasp(-1), POSE.raise(1)],
  eyes: beastEyes("kitsune"),
  extra: [...beastHead("kitsune"), sash("#7a0c28"), ...dress(CLAY.kitsune.gear.filter((l) => l.bone === "body")), ...item(p.bolaSihir(1, "#ffb45a"), POSE.raise(1), 1.1)],
});

const yuki = make({
  skin: "#b8ccda", female: true,
  head: { jaw: 0.86, nose: 0.8, mouth: "rapat", lips: "#4a5a8a", brow: "#4a6a9a", frown: -0.35 },
  hair: { style: "long", color: "#7aa8c8", length: 0.5 },
  top: { color: "#b8d0dc", cover: 1.75, flared: true },
  bottom: { kind: "skirt", color: "#b8d0dc", hem: 0.1, flare: 0.21, torn: 0.025 },
  thick: 0.86, gait: "melayang", claws: "#6aa8d8",
  arms: [rest(-1), POSE.raise(1)],
  eyes: { iris: "#0a4a7a", white: "#e8f4ff", r: 0.016, open: 0.55 },
  extra: [
    fine(lay("body", "cloth", 0.005, BOTH.map((s) => line([[s * 0.05, 1.2, 0.058], [s * 0.012, 1.11, 0.098], [-s * 0.012, 1.02, 0.09]], 0.009, 0.009, "#2a5a8a")))),
    fine(lay("body", "cloth", 0.0055, tor([0, 0.9, -0.004], 0.094, 0.02, "#2a5a8a", { sx: 1.12 }))),
    fine(lay("head", "glow", 0.0045, [[-0.055, 1.47, 0.045, 0.06], [0, 1.485, 0.055, 0.09], [0.055, 1.47, 0.045, 0.06]].map(([x = 0, y = 0, z = 0, h = 0]) => cap([x, y, z], [x * 1.4, y + h, z - 0.01], h * 0.2, 0.001, "#7ac8f0", 0.004)))),
    fine(lay("armR", "glow", 0.0048, cap([0.335, 1.32, 0.16], [0.345, 1.46, 0.19], 0.004, 0.026, "#7ac8f0", 0.004), cap([0.345, 1.46, 0.19], [0.35, 1.52, 0.2], 0.026, 0.002, "#c8ecff", 0.004))),
  ],
});

const kappa = make({
  skin: "#4a7a34", head: null, thick: 0.95,
  top: null,
  bottom: { kind: "none", color: "#4a7a34" },
  claws: "#c8bc80", scale: 0.93, stride: 0.04,
  arms: [POSE.hold(-1), POSE.hold(1)],
  eyes: beastEyes("kappa", 0.62),
  extra: [...beastHead("kappa", 0.62), toned(grain(0.2, 60), lay("body", "skin", 0.0075, ell([0, 0.98, 0.052], [0.085, 0.16, 0.05], "#a89c60", { k: 0.02 }), [0.9, 0.96, 1.02, 1.08].map((y) => cut(line([[-0.085, y, 0.095], [0, y - 0.008, 0.108], [0.085, y, 0.095]], 0.004, 0.004, "#6a5c30"), 0.004)))), ...dress(CLAY.kappa.gear), udder("#35572a"), ...item(p.bolaSihir(1, "#7ae0ff"), POSE.hold(1), 1.05)],
});

/* ------------------------------------------------------------------ Kastil Eropa */

const ksatria = make({
  skin: TERANG, wide: 1.14, thick: 1.12,
  head: { jaw: 1.1, brow: "#5a3418", frown: 0.7 },
  top: { color: "#8c94a4", cover: 1.9, tone: grain(0.3, 40) },
  bottom: { kind: "long", color: "#5a6274" },
  shoe: "bot", shoeColor: "#4a5060",
  belt: "#3a2a1a", scale: 1.07,
  arms: [POSE.hold(-1), POSE.hold(1)],
  fist: true,
  eyes: { iris: "#1c3a6a" },
  extra: [
    ...hat(p.helmKsatria(), 0.56),
    fine(lay("body", "metal", 0.0065, ell([0, 1.085, 0.02], [0.155, 0.11, 0.095], "#a8b0c0", { k: 0.01 }), BOTH.map((s) => ell([s * 0.19, 1.175, -0.008], [0.072, 0.056, 0.072], "#a8b0c0", { k: 0.008 })))),
    fine(lay("body", "cloth", 0.0055, box([0, 0.86, 0.108], [0.06, 0.2, 0.008], 0.008, "#223c7a", { rot: [-0.06, 0, 0] }), box([0, 0.9, 0.121], [0.01, 0.066, 0.004], 0.003, "#b08a30"), box([0, 0.925, 0.121], [0.042, 0.01, 0.004], 0.003, "#b08a30"))),
    ...item(p.pedang(1, "#d8dee8", { length: 0.33, wide: 0.026 }), POSE.hold(1), 1.55), ...item(p.perisai(-1), POSE.hold(-1), 1.5),
  ],
});

const pemanah = make({
  skin: "#cc9470", wide: 0.95,
  head: { ears: "lancip", jaw: 0.92, nose: 0.85, brow: "#5a2c10", frown: 0.4 },
  hair: { style: "short", color: "#6a3a14" },
  top: { color: "#2c5a34", cover: 0.9 },
  bottom: { kind: "long", color: "#5a3a1e" },
  shoe: "bot", shoeColor: "#3a2412",
  belt: "#2a1a0e", collar: "#b8ac90", scale: 0.98,
  arms: [POSE.reach(-1), { shoulder: [0.172, 1.158, -0.008], elbow: [0.34, 1.12, 0.02], wrist: [0.12, 1.14, 0.13] }],
  fist: true,
  eyes: { iris: "#1c4a24" },
  extra: [...hat(p.topiBulu("#2f5a30"), 0.57), sash("#3a2412"), ...dress(CLAY.pemanah.gear.filter((l) => l.bone === "body")), ...item(p.busur(-1, "#5a3818"), POSE.reach(-1), 1.6)],
});

const alkemis = make({
  skin: TERANG,
  head: { nose: 1.2, brow: "#7a3a10", frown: -0.3, mouth: "senyum" },
  top: { color: "#523424", cover: 1.8, flared: true },
  bottom: { kind: "skirt", color: "#523424", hem: 0.22, flare: 0.17 },
  shoe: "bot", shoeColor: "#2a1a0e",
  arms: [POSE.raise(-1), POSE.hold(1)],
  fist: true,
  extra: [
    toned(grain(0.7, 80), lay("head", "hair", 0.0072, [[0, 1.47, -0.01, 0.075], [-0.066, 1.45, 0, 0.062], [0.066, 1.45, 0, 0.062], [-0.09, 1.39, -0.04, 0.056], [0.09, 1.39, -0.04, 0.056], [0, 1.41, -0.08, 0.075]].map(([x = 0, y = 0, z = 0, r = 0]) => ball([x, y, z], r, "#9a4e18", 0.02)), cut(ell([0, 1.34, 0.11], [0.08, 0.1, 0.08], "#9a4e18"), 0.012))),
    ...hat(p.kacamataLas(), 0.59), apron("#a8843c"), ...item(p.botol(1, "#5ac88a"), POSE.hold(1), 1.1), ...item(p.botol(-1, "#c85a94"), POSE.raise(-1), 1.1),
  ],
});

const pemburu = make({
  skin: SAWO, wide: 1.08,
  head: { jaw: 1.14, brow: "#2a180c", frown: 1.1 },
  hair: { style: "short", color: "#33200f" },
  top: { color: "#3a2a1c", cover: 1.85 },
  bottom: { kind: "long", color: "#1e1c28" },
  shoe: "bot", shoeColor: "#1c1008",
  belt: "#1c1008", spread: 1.3,
  arms: [rest(-1), POSE.hold(1)],
  fist: true,
  extra: [
    beard("#3c2816"), moustache("#3c2816"), ...hat(p.topiLebar("#2c1e14", "#8a90a0"), 0.57),
    // jubah panjang di belakang
    toned(grain(0.3, 45), lay("body", "leather", 0.0075, crease(skirt(1.16, 0.3, 0.115, 0.2, 6, 0.72, "#3a2a1c", 0.02, 0.012), 0.006, 14), cut(box([0, 0.65, 0.16], [0.11, 0.5, 0.15], 0.02, "#1c1008"), 0.012))),
    sash("#1c1008"), fine(lay("body", "metal", 0.0042, box([0, 1.09, 0.116], [0.008, 0.038, 0.005], 0.002, "#b8c0d0"), box([0, 1.104, 0.116], [0.025, 0.008, 0.005], 0.002, "#b8c0d0"))),
    ...item(p.cambuk(1), POSE.hold(1), 1.5),
  ],
});

const vampir = make({
  skin: "#b4aec4",
  head: { ears: "lancip", jaw: 0.92, nose: 0.9, mouth: "rapat", lips: "#6a0c24", brow: "#140c18", frown: 0.9 },
  hair: { style: "short", color: "#120a18" },
  top: { color: "#1c1928", cover: 1.85 },
  bottom: { kind: "long", color: "#14121e" },
  shoe: "bot", shoeColor: "#0e0a12",
  claws: "#5a0a1c", scale: 1.03,
  arms: [POSE.wide(-1), POSE.clasp(1)],
  eyes: { iris: "#8a0010", white: "#d8c8d4", tilt: -0.14 },
  extra: [
    fangs("#e8e4f0", 0.02),
    fine(lay("body", "cloth", 0.005, box([0, 1.08, 0.088], [0.034, 0.1, 0.008], 0.008, "#c8c4d4", { rot: [-0.06, 0, 0] }), BOTH.map((s) => cap([0, 1.19, 0.078], [s * 0.038, 1.19, 0.07], 0.005, 0.018, "#6a0a20", 0.005)), ball([0, 1.19, 0.086], 0.012, "#c8102c"))),
    // jubah dan kerah tinggi
    toned(grain(0.2, 40), lay("body", "cloth", 0.0075, crease(skirt(1.18, 0.14, 0.12, 0.25, 5, 0.6, "#1a0e20", 0.02, 0.025), 0.007, 13), cut(box([0, 0.65, 0.2], [0.17, 0.56, 0.19], 0.03, "#4a0618"), 0.015))),
    toned(grain(0.2, 50), lay("body", "cloth", 0.006, BOTH.map((s) => cap([s * 0.04, 1.2, -0.06], [s * 0.15, 1.38, -0.05], 0.03, 0.006, "#4a0618", 0.015)), BOTH.map((s) => cap([s * 0.03, 1.19, -0.07], [s * 0.13, 1.26, -0.055], 0.04, 0.012, "#4a0618", 0.015)))),
  ],
});

const serigala = make({
  skin: "#4c4c5c", head: null, wide: 1.3, thick: 1.4,
  top: null,
  bottom: { kind: "short", color: "#27407a" },
  claws: "#d8d8e0", spread: 1.55, scale: 1.1,
  arms: [POSE.wide(-1), POSE.wide(1)],
  eyes: beastEyes("serigala", 0.68),
  extra: [...beastHead("serigala", 0.68), ...furCoat("#50505f", { wide: 1.34, amp: 0.024 }), udder("#1c2c58"), fine(lay("body", "hair", 0.0075, line([[0, 0.8, -0.09], [0, 0.72, -0.22], [0, 0.82, -0.32], [0, 0.98, -0.35]], 0.035, 0.062, "#50505f"), cap([0, 0.98, -0.35], [0, 1.1, -0.34], 0.062, 0.006, "#8a8a98", 0.02)))],
});

const penyihir = make({
  skin: "#7a9a64", female: true,
  head: { nose: 1.75, jaw: 0.86, mouth: "senyum", lips: "#4a1a5a", brow: "#3a0e4a", frown: -0.5 },
  hair: { style: "long", color: "#6a2a6a", length: 0.46 },
  top: { color: "#291850", cover: 1.75, flared: true },
  bottom: { kind: "skirt", color: "#291850", hem: 0.1, flare: 0.22, torn: 0.035 },
  claws: "#2a0a3a", gait: "melayang",
  arms: [POSE.wide(-1), POSE.hold(1)],
  eyes: { iris: "#4a1060", r: 0.017, open: 0.6, tilt: -0.1 },
  extra: [sash("#8a6a1c"), ...hat(p.topiSihir("#221240", "#a8821c"), 0.56), ...item(p.tongkat(1, "#5ae8c4"), POSE.hold(1), 1.6)],
});

const BONE = "#b8ac88";
/** tulang-belulang: badan kurus dengan rusuk kebuka */
function skeleton(kind: "tengkorak", extra: Toned[], o: Partial<Look> = {}) {
  return person({
    skin: BONE, head: null, thick: 0.5,
    top: null, bottom: { kind: "none", color: BONE },
    eyes: [],
    ...o,
    extra: [...fit(CLAY[kind].layers.filter((l) => l.bone === "head"), worn({ head: 0.62 }), { sat: 0.8, light: 0.72, tone: grain(0.45, 60) }), ...extra, fine(lay("body", "matte", 0.0062, [1.14, 1.085, 1.03, 0.975].map((y, i) => tor([0, y, 0], 0.1 - i * 0.006, 0.011, BONE, { sx: 1.2, rot: [0.14, 0, 0] })), cap([0, 1.18, 0.09], [0, 0.98, 0.09], 0.013, 0.011, BONE)))],
  });
}
const thinTorso = (p0: ReturnType<typeof person>): ReturnType<typeof person> => ({
  ...p0,
  // dada kosong: badan orang diganti tulang punggung dan panggul
  layers: p0.layers.filter((l) => !(l.bone === "body" && l.mat === "skin")).concat(toned(grain(0.4, 60), lay("body", "matte", 0.0065, cap([0, 0.8, -0.03], [0, 1.25, -0.02], 0.022, 0.02, BONE), cap([-0.15, 1.158, -0.01], [0.15, 1.158, -0.01], 0.02, 0.02, BONE), ell([0, 0.79, -0.004], [0.095, 0.052, 0.062], BONE), cut(ball([0, 0.79, 0.062], 0.024, "#6a5c3a"), 0.008)))),
});

const tengkorak = thinTorso(skeleton("tengkorak", [...hat(CLAY.tengkorak.layers.filter((l) => l.mat === "metal"), 0.62), ...item(p.busur(-1, "#4a3020"), POSE.hold(-1), 1.6)], { arms: [POSE.hold(-1), rest(1)] }));

/* ------------------------------------------------------------------ adventure */

const jenglot = make({
  skin: "#5e3e2c", thick: 0.72, wide: 0.86,
  head: { jaw: 0.84, nose: 0.82, ears: "lancip", mouth: "buka", lips: "#2a1410", brow: "#140c18", frown: 1.2 },
  hair: { style: "long", color: "#2c2434", length: 0.6 },
  top: { color: "#261a34", cover: 0.5 },
  bottom: { kind: "skirt", color: "#261a34", hem: 0.3, flare: 0.17, torn: 0.05 },
  claws: "#d8c8a0", scale: 0.8,
  arms: [POSE.hold(-1), POSE.reach(1)],
  eyes: { iris: "#c84808", white: "#e8d070", r: 0.02, open: 0.8, tilt: -0.1 },
  extra: [fangs("#e8dfc8", 0.028), sash("#8a5e10"), ...item(p.bolaSihir(-1, "#a866e8"), POSE.hold(-1), 1.05)],
});

/** tombak dipegang dua tangan, ujungnya ke depan */
const tombak = make({
  skin: SAWO,
  head: { brow: HITAM, frown: 0.9 },
  hair: { style: "short", color: HITAM },
  top: { color: "#1c2844", cover: 0.82 },
  bottom: { kind: "short", color: "#1e1a24" },
  shoe: "sandal", shoeColor: "#3a2414",
  belt: "#3a200e", spread: 1.45, stride: 0.09,
  arms: [POSE.guard(-1), POSE.hold(1)],
  fist: true,
  extra: [moustache(HITAM), toned(batik("#c9913f", "#2a120c"), lay("head", "cloth", 0.0055, ell([0, 1.452, -0.028], [0.102, 0.056, 0.092], "#4a1612", { k: 0.015 }), tor([0, 1.432, -0.008], 0.09, 0.018, "#4a1612", { rot: [-0.14, 0, 0] }), cap([0.02, 1.45, 0.08], [0.05, 1.51, 0.07], 0.022, 0.004, "#4a1612", 0.01))), toned(batik("#d09a48", "#2a1408"), lay("body", "cloth", 0.006, crease(skirt(0.89, 0.6, 0.108, 0.135, 5, 0.76, "#5a3416", 0.03, 0.002), 0.004, 20))), ...item(EXTRA_CAST.tombak.gear, POSE.hold(1), 1.4)],
});

const leak = make({
  skin: "#7a2e22", wide: 1.08,
  head: { jaw: 1.22, nose: 1.4, ears: "lancip", mouth: "buka", lips: "#3a0c0c", brow: "#c8bc9c", frown: 1.4 },
  hair: { style: "long", color: "#b8ac90", length: 0.55 },
  top: { color: "#b0a48c", cover: 0.6 },
  bottom: { kind: "skirt", color: "#b0a48c", hem: 0.34, flare: 0.2, torn: 0.04, tone: (x, y, z, out) => { if ((((y / 0.11) % 1) + 1) % 1 < 0.45) [0.012, 0.008, 0.012].forEach((v, i) => (out[i] = v)); for (let i = 0; i < 3; i++) out[i] = (out[i] ?? 0) * (0.85 + 0.3 * noise(x * 40, y * 40, z * 40)); } },
  claws: "#e0d0a0", scale: 1.04,
  arms: [POSE.raise(-1), POSE.raise(1)],
  eyes: { iris: "#a01408", white: "#e8dcc0", r: 0.025, open: 1.1 },
  extra: [fangs("#e8dfc8", 0.042), ...tongue(), sash("#14101a"), fine(lay("head", "metal", 0.0045, tor([0, 1.443, -0.006], 0.098, 0.011, "#b8922c", { rot: [-0.16, 0, 0] }), ball([0, 1.462, 0.096], 0.018, "#b8922c")))],
});

const sumpit = make({
  skin: SAWO, thick: 0.95,
  head: { brow: HITAM, mouth: "rapat", frown: 0.6 },
  hair: { style: "long", color: HITAM, length: 0.3 },
  top: null,
  bottom: { kind: "short", color: "#4a1a16" },
  belt: "#a8821c", spread: 1.35, stride: 0.06,
  arms: [POSE.clasp(-1), POSE.hold(1)],
  fist: true,
  extra: [
    toned(batik("#c9913f", "#2a120c"), lay("head", "cloth", 0.0052, tor([0, 1.43, -0.008], 0.094, 0.017, "#7a1c14", { rot: [-0.12, 0, 0] }))),
    fine(lay("head", "hair", 0.0055, [-1, 0, 1].flatMap((i) => [cap([i * 0.028, 1.45, -0.07], [i * 0.075, 1.62 - Math.abs(i) * 0.03, -0.11], 0.019, 0.012, "#cfc6b0", 0.006), cap([i * 0.065, 1.585 - Math.abs(i) * 0.026, -0.103], [i * 0.082, 1.645 - Math.abs(i) * 0.03, -0.118], 0.016, 0.003, "#1c1216", 0.005)]))),
    fine(lay("body", "gloss", 0.0045, [{ y: 1.19, r: 0.085, n: 16 }, { y: 1.14, r: 0.11, n: 18 }].flatMap(({ y, r, n }) => Array.from({ length: n }, (_, i) => ball([Math.cos((i / n) * PI * 2) * r, y - Math.max(0, Math.sin((i / n) * PI * 2)) * 0.05, Math.sin((i / n) * PI * 2) * r * 0.8], 0.011, ["#a8821c", "#8a201c", "#1c6a60"][i % 3] ?? "#a8821c", 0.002))))),
    toned(batik("#d8a820", "#3a0c08"), lay("body", "cloth", 0.0055, box([0, 0.66, 0.092], [0.052, 0.14, 0.012], 0.01, "#7a1c14", { rot: [-0.06, 0, 0] }))),
    fine(lay("armL", "gloss", 0.0042, tor([-0.2, 1.01, -0.018], 0.042, 0.009, "#a8821c", { rot: [0, 0, -0.25] }))),
    toned(grain(0.3, 60), fine(lay("armR", "matte", 0.0052, cap([0.25, 0.86, 0.1], [0.14, 1.26, 0.56], 0.018, 0.015, "#4a2810", 0.004), [0.25, 0.5, 0.75].map((t) => tor([0.25 - 0.11 * t, 0.86 + 0.4 * t, 0.1 + 0.46 * t], 0.019, 0.006, "#a8821c", { rot: [0.75, 0, 0.2] }))))),
  ],
});

const dalang = make({
  skin: TERANG, wide: 1.04,
  head: { jaw: 1.08, mouth: "senyum", brow: "#b8b2a8", frown: -0.2 },
  hair: { style: "short", color: "#5a5458" },
  top: { color: "#17111e", cover: 1.82 },
  bottom: { kind: "skirt", color: "#4a2a12", hem: 0.14, flare: 0.14, tone: batik("#c9913f", "#1c0c06") },
  shoe: "sandal", shoeColor: "#3a2414",
  belt: "#a8821c", collar: "#a8821c",
  arms: [POSE.raise(-1), POSE.raise(1)],
  fist: true,
  extra: [moustache("#b8b2a8"), toned(batik("#c9913f", "#2a160c"), lay("head", "cloth", 0.0055, ell([0, 1.452, -0.028], [0.103, 0.056, 0.093], "#341a0c", { k: 0.015 }), tor([0, 1.432, -0.008], 0.091, 0.018, "#341a0c", { rot: [-0.14, 0, 0] }), ball([0, 1.415, -0.11], 0.028, "#341a0c", 0.015))), fine(lay("body", "metal", 0.0042, [1.0, 1.08, 1.15].map((y) => ball([0, y, 0.096 - Math.abs(y - 1.05) * 0.1], 0.0075, "#b8922c")))), ...wayang(-1), ...wayang(1)],
});
/** wayang kulit di tangan yang diangkat */
function wayang(s: -1 | 1): Toned[] {
  const [gx, gy, gz] = grip(POSE.raise(s));
  const x = gx + s * 0.01;
  const z = gz + 0.02;
  const bone = s < 0 ? "armL" : "armR";
  const gold = "#b8861c";
  return [
    toned(grain(0.6, 90), fine(lay(bone, "metal", 0.0045, ell([x, gy + 0.19, z], [0.04, 0.082, 0.008], gold, { k: 0.008 }), ell([x, gy + 0.3, z], [0.028, 0.032, 0.008], gold, { k: 0.008 }), cap([x, gy + 0.325, z], [x - s * 0.04, gy + 0.39, z], 0.022, 0.003, gold, 0.008), line([[x + s * 0.028, gy + 0.23, z], [x + s * 0.085, gy + 0.2, z], [x + s * 0.1, gy + 0.27, z]], 0.008, 0.004, gold), cap([x, gy + 0.13, z], [x, gy + 0.06, z], 0.032, 0.046, "#7a1c14", 0.008)))),
    fine(lay(bone, "matte", 0.0045, cap([x, gy - 0.06, z], [x, gy + 0.12, z], 0.0075, 0.006, "#3a2010"))),
  ];
}

const dawet = make({
  skin: TERANG,
  head: { brow: "#2a1a1e", mouth: "senyum", frown: -0.3 },
  hair: { style: "short", color: "#2a1a1e" },
  top: { color: "#cbc6b6", cover: 0.55 },
  bottom: { kind: "short", color: "#22506a" },
  shoe: "sandal", shoeColor: "#5a3a1e",
  arms: [rest(-1), POSE.hold(1)],
  fist: true,
  extra: [...hat(p.capingGunung(), 0.57), apron("#3a7a38"), toned(grain(0.15, 60), lay("body", "gloss", 0.007, box([0, 1.03, -0.17], [0.13, 0.14, 0.075], 0.03, "#22608a"))), fine(lay("body", "gloss", 0.0055, [[-0.065, 1.18, -0.17, 0.3], [0.01, 1.2, -0.19, 0.9], [0.072, 1.18, -0.16, 0.5]].map(([x = 0, y = 0, z = 0, r = 0]) => box([x, y, z], [0.036, 0.034, 0.036], 0.01, "#a8d0dc", { rot: [r, r * 2, 0.3] })))), fine(lay("body", "leather", 0.005, BOTH.map((s) => line([[s * 0.085, 1.21, -0.09], [s * 0.095, 1.21, 0.03], [s * 0.085, 1.08, 0.095], [s * 0.08, 0.95, 0.085]], 0.012, 0.012, "#2a1a0e")))), fine(lay("armR", "gloss", 0.0048, cyl([0.245, 0.96, 0.275], 0.034, 0.055, 0.008, "#8ac080"), tor([0.245, 1.012, 0.275], 0.032, 0.006, "#d8e0d8"), Array.from({ length: 6 }, (_, i) => ball([0.245 + Math.cos(i * 1.05) * 0.018, 1.022, 0.275 + Math.sin(i * 1.05) * 0.018], 0.01, i % 2 ? "#3a8a34" : "#d8e4e8", 0.002)), cap([0.25, 1.0, 0.275], [0.27, 1.09, 0.28], 0.0055, 0.0055, "#c8405a")))],
});

const jerangkong = thinTorso(person({
  skin: BONE, head: null, thick: 0.5,
  top: null,
  bottom: { kind: "skirt", color: "#4a2458", hem: 0.3, flare: 0.17, torn: 0.06 },
  eyes: [],
  arms: [rest(-1), POSE.hold(1)],
  extra: [
    toned(grain(0.45, 60), lay("head", "matte", 0.0055, ell([0, 1.4, -0.01], [0.102, 0.1, 0.106], BONE, { k: 0.02 }), ell([0, 1.335, 0.03], [0.068, 0.045, 0.066], BONE, { k: 0.028 }), BOTH.map((s) => cut(ell([s * 0.038, 1.384, 0.096], [0.029, 0.032, 0.044], "#17081f"), 0.008)), cut(cap([0, 1.356, 0.1], [0, 1.345, 0.094], 0.004, 0.011, "#17081f"), 0.004), cut(ell([0, 1.311, 0.09], [0.042, 0.011, 0.034], "#17081f"), 0.004))),
    fine(lay("head", "glow", 0.0036, BOTH.map((s) => ball([s * 0.036, 1.383, 0.072], 0.012, "#e8a818")))),
    toned(batik("#8a5ac0", "#1a0c24"), lay("head", "cloth", 0.0055, ell([0, 1.462, -0.022], [0.104, 0.052, 0.1], "#2c1844", { k: 0.015 }), tor([0, 1.442, -0.012], 0.096, 0.017, "#2c1844", { rot: [-0.14, 0, 0] }))),
    fine(lay("body", "matte", 0.0062, [1.14, 1.085, 1.03, 0.975].map((y, i) => tor([0, y, 0], 0.1 - i * 0.006, 0.012, BONE, { sx: 1.2, rot: [0.14, 0, 0] })), cap([0, 1.18, 0.09], [0, 0.98, 0.09], 0.013, 0.011, BONE))),
    fine(lay("armR", "matte", 0.0052, cap([0.235, 0.83, 0.26], [0.26, 1.12, 0.33], 0.019, 0.019, "#c8bc98"), BOTH.flatMap((k) => [ball([0.235 + k * 0.022, 0.81, 0.255], 0.027, "#c8bc98", 0.01), ball([0.26 + k * 0.022, 1.14, 0.335], 0.029, "#c8bc98", 0.01)]))),
  ],
}));

/** kuyang: cuma kepala terbang, di bawahnya organ yang nyala */
const kuyang = make({
  skin: "#c49a88", female: true,
  head: { ears: "lancip", jaw: 0.86, nose: 0.82, mouth: "buka", lips: "#6a0c1c", brow: "#140c10", frown: 1 },
  hair: { style: "long", color: "#120c10", length: 0.34 },
  top: null, bottom: { kind: "none", color: "#c49a88" },
  gait: "melayang",
  eyes: { iris: "#a00c1c", white: "#e8d8d0", r: 0.018, open: 1 },
  extra: [
    fangs("#e8dfc8", 0.032), hairFlower("#a8a49c"),
    toned(grain(0.7, 100), lay("head", "hair", 0.0072, BOTH.map((s) => line([[s * 0.07, 1.42, -0.07], [s * 0.17, 1.34, -0.17], [s * 0.15, 1.18, -0.25], [s * 0.22, 1.05, -0.28]], 0.048, 0.006, "#120c10")), line([[0, 1.44, -0.09], [0, 1.3, -0.2], [0.02, 1.12, -0.28]], 0.055, 0.007, "#120c10"))),
    toned(grain(0.5, 70), fine(lay("head", "gloss", 0.0055, [-0.04, -0.013, 0.018, 0.044].map((x, i) => line([[x * 0.6, 1.27, 0], [x + 0.022 * (i % 2 ? 1 : -1), 1.14, 0.02], [x * 1.3, 1.02, -0.012], [x + 0.032 * (i % 2 ? -1 : 1), 0.89 + (i % 2) * 0.04, 0.02]], 0.02, 0.006, i % 2 ? "#a83a5c" : "#7a1830", 0.008))))),
    fine(lay("head", "glow", 0.0048, BOTH.map((s) => ball([s * 0.017, 1.17, 0.044], 0.024, "#d8243c", 0.012)), cap([0, 1.162, 0.044], [0, 1.12, 0.044], 0.027, 0.005, "#d8243c", 0.012))),
  ],
});
/** badan kuyang dibuang, sisa kepala */
const floatingHead = { ...kuyang, layers: kuyang.layers.filter((l) => l.bone === "head") };

const halimun = make({
  skin: "#9ab4c8", female: true,
  head: { jaw: 0.9, nose: 0.82, mouth: "buka", lips: "#4a5a8a", brow: "#7a94b4", frown: -0.6 },
  hair: { style: "long", color: "#b8ccdc", length: 0.42 },
  top: { color: "#5a7aa4", cover: 1.7, flared: true },
  bottom: { kind: "skirt", color: "#5a7aa4", hem: 0.2, flare: 0.21, torn: 0.06 },
  gait: "melayang", thick: 0.86,
  arms: [POSE.wide(-1), POSE.raise(1)],
  eyes: { iris: "#0f4a8a", white: "#e8f4ff", r: 0.017, open: 0.7 },
  extra: [
    toned(grain(0.3, 30), lay("body", "matte", 0.009, [[0.17, 0.3, 0.1], [-0.18, 0.34, 0.04], [0.06, 0.2, 0.17], [-0.09, 0.21, 0.16], [0.02, 0.24, -0.17], [0.2, 0.44, -0.08], [-0.19, 0.19, -0.1]].map(([x = 0, y = 0, z = 0], i) => ball([x, y, z], 0.1 - (i % 3) * 0.016, i % 2 ? "#b4c8d8" : "#8aa4c0", 0.06)))),
    fine(lay("head", "gloss", 0.0042, [-1, 0, 1].map((i) => cap([i * 0.045, 1.478 - Math.abs(i) * 0.012, 0.052], [i * 0.066, 1.555 - Math.abs(i) * 0.03, 0.04], 0.015, 0.002, "#5ab0dc")))),
    ...item(p.bolaSihir(1, "#7ad8ff"), POSE.raise(1), 1.05),
  ],
});

export const LAIN = {
  bakso, pakrt, sate, sundel, wewe, babi,
  samurai, ninja, miko, sumo, oni, kitsune, yuki, kappa,
  ksatria, pemanah, alkemis, pemburu, vampir, serigala, penyihir, tengkorak,
  jenglot, tombak, leak, sumpit, dalang, dawet, jerangkong, kuyang: floatingHead, halimun,
};
