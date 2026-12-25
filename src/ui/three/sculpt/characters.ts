/** Contoh karakter pahatan: proporsi lebih mirip orang, muka dan baju lebih detail. */
import type { UnitKind } from "../../../engine/types.ts";
import { ball, carve, drape, egg, hoop, limb, type Paint, type Shape, slab, type Vec } from "./sdf.ts";

export interface Figure {
  /** poros leher, bahu, dan pinggul */
  neck: number;
  shoulder: Vec;
  hip: Vec;
  gait: "jalan" | "melayang";
  /** tinggi sampai ubun-ubun */
  height: number;
  /** tiap bagian isinya kelompok; tiap kelompok dipahat sendiri */
  body: readonly (readonly Shape[])[];
  head: readonly (readonly Shape[])[];
  /** `side` -1 kiri, 1 kanan */
  arm: (side: number) => readonly (readonly Shape[])[];
  leg: (side: number) => readonly (readonly Shape[])[];
  eyes: { y: number; z: number; gap: number; r: number; iris: number; white: number };
}

/** Variasi warna halus biar permukaannya nggak kayak plastik. */
const grain = (color: number, amount: number): Paint => (x, y, z) => {
  const n = Math.sin(x * 61.7 + y * 23.3) * Math.sin(y * 47.1 - z * 53.9) * Math.sin(z * 31.3 + x * 17.9);
  const k = 1 + n * amount;
  const part = (shift: number): number => Math.max(0, Math.min(255, Math.round(((color >> shift) & 255) * k)));
  return (part(16) << 16) | (part(8) << 8) | part(0);
};

const SIDES = [-1, 1] as const;

/** Tangan lima jari yang menggantung santai. */
function hand([x, y, z]: Vec, side: number, skin: Paint, nail?: number): Shape[] {
  const shapes: Shape[] = [egg([x, y, z], [0.046, 0.068, 0.056], skin, 0.03)];
  [-0.038, -0.013, 0.013, 0.038].forEach((dz, i) => {
    const long = i === 1 || i === 2 ? 0.1 : 0.08;
    const tip: Vec = [x - side * 0.012, y - 0.05 - long, z + dz * 1.15 + 0.012];
    shapes.push(limb([x, y - 0.045, z + dz], tip, 0.0155, 0.012, skin, 0.008));
    if (nail !== undefined) shapes.push(limb(tip, [tip[0] - side * 0.006, tip[1] - 0.04, tip[2] + 0.012], 0.008, 0.002, nail, 0.004));
  });
  shapes.push(limb([x - side * 0.024, y + 0.012, z + 0.036], [x - side * 0.05, y - 0.068, z + 0.076], 0.023, 0.015, skin, 0.015));
  return shapes;
}

/* ------------------------------------------------------------------ hansip */

const SKIN = 0xc98a5e;
const SKIN_PAINT = grain(SKIN, 0.05);
const LIP = 0x9c5547;
const HAIR = 0x1d1418;
const SHIRT = grain(0x5d7f3a, 0.1);
const SHIRT_DARK = grain(0x486a2c, 0.08);
const PANTS = grain(0x33415a, 0.1);
const LEATHER = 0x1c1716;
const BRASS = 0xe3b23c;
const WOOD = grain(0x7a4a26, 0.18);
const TIN = grain(0xaab3c4, 0.08);

const hansip: Figure = {
  neck: 1.46,
  shoulder: [0.305, 1.33, 0],
  hip: [0.12, 0.83, 0],
  gait: "jalan",
  height: 2.1,
  body: [
    [
      egg([0, 0.89, 0], [0.222, 0.14, 0.155], PANTS, 0.06),
      egg([0, 1.04, 0.012], [0.21, 0.17, 0.152], SHIRT, 0.08),
      egg([0, 1.24, 0], [0.262, 0.19, 0.165], SHIRT, 0.11),
      limb([-0.21, 1.345, -0.01], [0.21, 1.345, -0.01], 0.095, 0.095, SHIRT, 0.1),
      limb([0, 1.38, -0.005], [0, 1.52, 0.005], 0.082, 0.072, SKIN_PAINT, 0.02),
      // kerah, saku, pangkat
      limb([-0.015, 1.385, 0.135], [-0.12, 1.445, 0.075], 0.03, 0.022, SHIRT_DARK, 0.006),
      limb([0.015, 1.385, 0.135], [0.12, 1.445, 0.075], 0.03, 0.022, SHIRT_DARK, 0.006),
      ...SIDES.flatMap((s) => [
        slab([s * 0.125, 1.215, 0.152], [0.062, 0.052, 0.022], 0.012, SHIRT_DARK, 0.006),
        slab([s * 0.125, 1.272, 0.156], [0.067, 0.018, 0.024], 0.01, SHIRT_DARK, 0.004),
        slab([s * 0.215, 1.435, -0.005], [0.07, 0.016, 0.048], 0.012, SHIRT_DARK, 0.006),
      ]),
    ],
    // sabuk
    [hoop([0, 0.945, 0.008], 0.2, 0.03, LEATHER, 0.75)],
    // kancing dan gesper
    [
      ...SIDES.map((s) => ball([s * 0.125, 1.262, 0.182], 0.014, BRASS, 0.001)),
      ...[1.035, 1.12, 1.205, 1.29].map((y) => ball([0, y, y < 1.1 ? 0.163 : 0.167], 0.017, BRASS, 0.001)),
      slab([0, 0.945, 0.178], [0.047, 0.036, 0.016], 0.01, BRASS, 0.001),
    ],
  ],
  head: [
    // muka
    [
      egg([0, 0.275, -0.005], [0.186, 0.222, 0.196], SKIN_PAINT),
      egg([0, 0.17, 0.028], [0.152, 0.13, 0.158], SKIN_PAINT, 0.09),
      ball([0, 0.085, 0.118], 0.055, SKIN_PAINT, 0.06),
      ...SIDES.map((s) => ball([s * 0.092, 0.198, 0.112], 0.06, grain(0xc58058, 0.05), 0.07)),
      limb([-0.11, 0.322, 0.142], [0.11, 0.322, 0.142], 0.034, 0.034, SKIN_PAINT, 0.05),
      ...SIDES.map((s) => carve(egg([s * 0.074, 0.262, 0.2], [0.05, 0.034, 0.045], 0xa96c4c, 0.026))),
      limb([0, 0.284, 0.176], [0, 0.205, 0.228], 0.02, 0.03, SKIN_PAINT, 0.034),
      ball([0, 0.196, 0.227], 0.034, grain(0xc07a55, 0.04), 0.022),
      ...SIDES.map((s) => ball([s * 0.03, 0.188, 0.208], 0.022, SKIN_PAINT, 0.018)),
      ...SIDES.map((s) => carve(ball([s * 0.018, 0.17, 0.232], 0.009, 0x6d3f30, 0.006))),
      // kelopak mata atas dan bawah
      ...SIDES.flatMap((s) => [
        limb([s * 0.042, 0.282, 0.176], [s * 0.076, 0.298, 0.188], 0.011, 0.011, SKIN_PAINT, 0.012),
        limb([s * 0.076, 0.298, 0.188], [s * 0.11, 0.279, 0.17], 0.011, 0.009, SKIN_PAINT, 0.012),
        limb([s * 0.046, 0.236, 0.178], [s * 0.104, 0.238, 0.17], 0.008, 0.008, SKIN_PAINT, 0.012),
      ]),
      // kuping
      ...SIDES.flatMap((s) => [
        egg([s * 0.19, 0.235, -0.012], [0.026, 0.062, 0.043], SKIN_PAINT, 0.022),
        carve(egg([s * 0.214, 0.232, -0.003], [0.015, 0.036, 0.022], 0xa96c4c, 0.008)),
      ]),
    ],
    // alis dan kumis
    SIDES.flatMap((s) => [
      limb([s * 0.03, 0.318, 0.192], [s * 0.078, 0.333, 0.187], 0.012, 0.014, HAIR, 0.006),
      limb([s * 0.078, 0.333, 0.187], [s * 0.128, 0.314, 0.156], 0.014, 0.005, HAIR, 0.006),
      limb([0, 0.146, 0.214], [s * 0.055, 0.137, 0.206], 0.022, 0.022, HAIR, 0.01),
      limb([s * 0.055, 0.137, 0.206], [s * 0.108, 0.155, 0.166], 0.022, 0.004, HAIR, 0.01),
    ]),
    // senyum: gigi atas dan bibir
    [limb([-0.034, 0.108, 0.19], [0.034, 0.108, 0.19], 0.0115, 0.0115, 0xf2ece2, 0.006)],
    [
      limb([0, 0.089, 0.198], [-0.036, 0.096, 0.192], 0.0125, 0.01, LIP, 0.008),
      limb([-0.036, 0.096, 0.192], [-0.064, 0.122, 0.178], 0.01, 0.006, LIP, 0.008),
      limb([0, 0.089, 0.198], [0.036, 0.096, 0.192], 0.0125, 0.01, LIP, 0.008),
      limb([0.036, 0.096, 0.192], [0.064, 0.122, 0.178], 0.01, 0.006, LIP, 0.008),
    ],
    // rambut belakang dan cambang
    [
      egg([0, 0.29, -0.035], [0.198, 0.2, 0.188], grain(HAIR, 0.3)),
      carve(egg([0, 0.2, 0.17], [0.23, 0.2, 0.19], HAIR, 0.02)),
      carve(slab([0, 0.0, 0], [0.3, 0.14, 0.3], 0.02, HAIR, 0.02)),
      ...SIDES.map((s) => limb([s * 0.178, 0.31, 0.055], [s * 0.172, 0.22, 0.062], 0.02, 0.01, HAIR, 0.01)),
    ],
    // topi
    [
      egg([0, 0.43, -0.015], [0.213, 0.145, 0.222], SHIRT),
      carve(slab([0, 0.29, 0], [0.34, 0.082, 0.34], 0.01, SHIRT, 0.012)),
      hoop([0, 0.378, -0.012], 0.212, 0.022, SHIRT_DARK, 1.04),
      egg([0, 0.368, 0.19], [0.13, 0.016, 0.085], LEATHER, 0.012),
      egg([0, 0.47, 0.196], [0.034, 0.04, 0.016], BRASS, 0.004),
    ],
  ],
  arm: (s) => {
    const elbow: Vec = [s * 0.055, -0.27, -0.012];
    const wrist: Vec = [s * 0.062, -0.49, 0.062];
    const palm: Vec = [s * 0.064, -0.545, 0.075];
    const skin: Shape[] = [
      limb([s * 0.04, -0.19, -0.006], elbow, 0.06, 0.055, SKIN_PAINT, 0.02),
      limb(elbow, wrist, 0.056, 0.035, SKIN_PAINT, 0.028),
      ...hand(palm, s, SKIN_PAINT),
    ];
    const sleeve: Shape[] = [
      limb([0, -0.01, 0], [s * 0.042, -0.2, -0.008], 0.092, 0.072, SHIRT, 0.03),
      hoop([s * 0.04, -0.19, -0.008], 0.066, 0.016, SHIRT_DARK),
    ];
    // kanan megang pentungan, kiri tameng tutup panci
    const held: Shape[] = s > 0
      ? [limb([palm[0] - 0.01, -0.57, -0.01], [palm[0] - 0.01, -0.585, 0.4], 0.022, 0.033, WOOD, 0.006)]
      : [
          egg([s * 0.085, -0.46, 0.155], [0.205, 0.205, 0.04], TIN, 0.01),
          hoop([s * 0.085, -0.46, 0.17], 0.001, 0.03, LEATHER),
          ball([s * 0.085, -0.46, 0.21], 0.034, LEATHER, 0.008),
        ];
    return [sleeve, skin, held];
  },
  leg: (s) => [
    [
      limb([0, 0, 0], [s * 0.008, -0.34, 0.016], 0.118, 0.09, PANTS, 0.03),
      limb([s * 0.008, -0.34, 0.016], [s * 0.012, -0.56, 0], 0.09, 0.083, PANTS, 0.04),
      // lipatan celana numpuk di atas sepatu
      egg([s * 0.012, -0.57, 0.004], [0.097, 0.05, 0.096], PANTS, 0.03),
    ],
    [
      limb([s * 0.01, -0.6, -0.004], [s * 0.012, -0.75, 0], 0.074, 0.07, LEATHER, 0.02),
      egg([s * 0.015, -0.773, 0.042], [0.086, 0.064, 0.135], LEATHER, 0.04),
      carve(slab([s * 0.015, -0.88, 0.042], [0.14, 0.055, 0.19], 0.01, 0x3a2c22, 0.01)),
    ],
  ],
  eyes: { y: 0.262, z: 0.158, gap: 0.074, r: 0.034, iris: 0x3b2115, white: 0xece4da },
};

/* ------------------------------------------------------------------ kuntilanak */

const PALE = 0xd9d4d2;
const PALE_PAINT = grain(PALE, 0.04);
const GOWN = grain(0xe9e6ee, 0.09);
const GOWN_SHADE = grain(0xc9c4d6, 0.08);
const BLACK = grain(0x141019, 0.45);
const BLOOD = 0x8e1027;
const SOCKET = 0x6f5670;

/** Seuntai rambut: beberapa ruas yang makin tipis. */
function lock(points: readonly Vec[], thick: number, blend = 0.045): Shape[] {
  return points.slice(1).map((to, i) => {
    const from = points[i] ?? to;
    const at = (n: number): number => thick * (1 - (n / points.length) * 0.8);
    return limb(from, to, at(i), at(i + 1), BLACK, blend);
  });
}

/** Rambut panjang: tirai tebel di punggung, ditambah untaian yang lepas-lepas. */
function mane(): Shape[] {
  const locks: Shape[] = [
    egg([0, 0.2, -0.085], [0.212, 0.27, 0.13], BLACK, 0.08),
    egg([0, -0.1, -0.135], [0.22, 0.34, 0.075], BLACK, 0.1),
    egg([0, -0.34, -0.155], [0.19, 0.28, 0.055], BLACK, 0.09),
  ];
  for (let i = 0; i < 23; i++) {
    // dari samping kanan muter lewat belakang ke samping kiri
    const a = 0.1 + (i / 22) * (Math.PI - 0.2);
    const x = Math.cos(a);
    const back = -Math.sin(a);
    const sway = Math.sin(i * 2.7) * 0.025;
    locks.push(...lock([
      [x * 0.08, 0.475, back * 0.09 - 0.01],
      [x * 0.19, 0.34, back * 0.18 - 0.02],
      [x * 0.2 + sway, 0.08, back * 0.17 - 0.04],
      [x * 0.23, -0.24, back * 0.18 - 0.05],
      [x * 0.22 - sway, -0.52 - (i % 4) * 0.055, back * 0.19 - 0.02],
    ], 0.036));
  }
  // belahan tengah: dua sisi nyapu ke samping, satu untai lepas di depan muka
  locks.push(
    ...[-1, 1].flatMap((s) => [
      ...lock([[s * 0.012, 0.478, 0.07], [s * 0.11, 0.43, 0.145], [s * 0.172, 0.3, 0.13], [s * 0.19, 0.08, 0.11], [s * 0.19, -0.2, 0.12], [s * 0.16, -0.42, 0.13]], 0.042, 0.035),
      ...lock([[s * 0.04, 0.485, 0.0], [s * 0.17, 0.4, 0.07], [s * 0.205, 0.2, 0.06], [s * 0.215, -0.08, 0.06], [s * 0.2, -0.34, 0.08]], 0.05, 0.045),
    ]),
    ...lock([[0.01, 0.48, 0.08], [0.085, 0.42, 0.18], [0.12, 0.31, 0.205], [0.15, 0.17, 0.2], [0.155, 0.02, 0.17]], 0.018, 0.01),
  );
  return locks;
}

const kunti: Figure = {
  neck: 1.45,
  shoulder: [0.215, 1.34, 0],
  hip: [0.1, 0.5, 0],
  gait: "melayang",
  height: 2.08,
  body: [
    [
      drape(1.13, 0.08, 0.125, 0.36, 9, 0.82, GOWN),
      egg([0, 1.18, 0], [0.168, 0.17, 0.125], GOWN, 0.09),
      limb([-0.15, 1.33, -0.008], [0.15, 1.33, -0.008], 0.07, 0.07, GOWN, 0.08),
      limb([0, 1.34, -0.005], [0, 1.52, 0.004], 0.058, 0.052, PALE_PAINT, 0.02),
      // garis leher dan ikat pinggang
      limb([-0.085, 1.39, 0.07], [0, 1.27, 0.125], 0.014, 0.014, GOWN_SHADE, 0.006),
      limb([0.085, 1.39, 0.07], [0, 1.27, 0.125], 0.014, 0.014, GOWN_SHADE, 0.006),
      hoop([0, 1.06, 0], 0.142, 0.018, GOWN_SHADE, 0.78),
    ],
  ],
  head: [
    [
      egg([0, 0.275, -0.008], [0.172, 0.215, 0.184], PALE_PAINT),
      egg([0, 0.17, 0.03], [0.125, 0.125, 0.138], PALE_PAINT, 0.09),
      ball([0, 0.075, 0.115], 0.034, PALE_PAINT, 0.07),
      ...SIDES.map((s) => ball([s * 0.082, 0.206, 0.1], 0.052, grain(0xcfc6cc, 0.03), 0.07)),
      ...SIDES.map((s) => carve(egg([s * 0.07, 0.26, 0.19], [0.05, 0.034, 0.046], SOCKET, 0.03))),
      limb([0, 0.27, 0.166], [0, 0.196, 0.205], 0.012, 0.018, PALE_PAINT, 0.026),
      ball([0, 0.19, 0.201], 0.021, PALE_PAINT, 0.018),
      // kelopak mata
      ...SIDES.flatMap((s) => [
        limb([s * 0.04, 0.277, 0.166], [s * 0.072, 0.29, 0.178], 0.01, 0.01, 0xa993ad, 0.01),
        limb([s * 0.072, 0.29, 0.178], [s * 0.106, 0.275, 0.16], 0.01, 0.008, 0xa993ad, 0.01),
      ]),
    ],
    // alis tipis
    SIDES.map((s) => limb([s * 0.028, 0.32, 0.185], [s * 0.112, 0.335, 0.153], 0.0095, 0.005, 0x3a2b3a, 0.004)),
    // bibir, senyum miring
    [
      limb([0, 0.118, 0.176], [-0.04, 0.122, 0.168], 0.0115, 0.008, BLOOD, 0.006),
      limb([-0.04, 0.122, 0.168], [-0.064, 0.138, 0.152], 0.008, 0.005, BLOOD, 0.006),
      limb([0, 0.118, 0.176], [0.042, 0.126, 0.168], 0.0115, 0.008, BLOOD, 0.006),
      limb([0.042, 0.126, 0.168], [0.072, 0.158, 0.146], 0.008, 0.005, BLOOD, 0.006),
    ],
    [
      egg([0, 0.315, -0.042], [0.19, 0.19, 0.19], BLACK),
      carve(egg([0, 0.15, 0.175], [0.148, 0.225, 0.17], BLACK, 0.03)),
      ...mane(),
    ],
    // kamboja di rambut
    [
      ...[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return egg([0.175 + Math.cos(a) * 0.034, 0.4 + Math.sin(a) * 0.034, 0.12], [0.031, 0.031, 0.014], 0xf5efe2, 0.006);
      }),
      ball([0.175, 0.4, 0.133], 0.018, 0xf0b429, 0.004),
    ],
  ],
  arm: (s) => {
    const elbow: Vec = [s * 0.07, -0.27, -0.01];
    const wrist: Vec = [s * 0.09, -0.5, 0.06];
    return [
      [
        limb([0, -0.01, 0], elbow, 0.064, 0.052, GOWN, 0.03),
        limb(elbow, [s * 0.087, -0.45, 0.045], 0.052, 0.082, GOWN, 0.03),
        carve(ball([s * 0.093, -0.5, 0.06], 0.05, GOWN_SHADE, 0.012)),
      ],
      [limb([s * 0.083, -0.4, 0.035], wrist, 0.027, 0.022, PALE_PAINT, 0.015), ...hand([s * 0.092, -0.55, 0.072], s, PALE_PAINT, BLOOD)],
    ];
  },
  leg: () => [],
  eyes: { y: 0.26, z: 0.15, gap: 0.07, r: 0.031, iris: 0xa3121f, white: 0xf2eee8 },
};

export const FIGURES: Partial<Record<UnitKind, Figure>> = { hansip, kunti };
