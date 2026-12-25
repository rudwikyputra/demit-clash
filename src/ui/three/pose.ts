/** Gerak badan satu bidak: diam, jalan, dan serang sesuai gaya senjatanya. */
import type { AttackStyle } from "../../engine/units.ts";
import { blink, swing } from "./motion.ts";
import type { Rig } from "./parts.ts";

export interface PoseInput {
  /** jam buat gerak santai; 0 kalau beku */
  time: number;
  /** beda tiap bidak biar nggak gerak barengan */
  phase: number;
  /** fase langkah */
  walk: number;
  /** 0 diam .. 1 jalan penuh */
  amp: number;
  attackAge: number;
  style: AttackStyle;
  /** kepala yang ketinggalan (radian, dari per) */
  nod: number;
}

export interface Pose {
  /** tinggi dari tanah */
  y: number;
  /** maju ke arah sasaran */
  reach: number;
  /** positif = gepeng, negatif = melar */
  squash: number;
}

export function applyPose(rig: Rig, p: PoseInput): Pose {
  const t = p.time;
  const amp = p.amp;
  const step = Math.sin(p.walk);
  const breathe = Math.sin(t * 2.4 + p.phase);
  const floating = rig.gait === "melayang";

  let y = 0;
  let squash = breathe * 0.012;
  let lean = 0;
  let roll = 0;
  let legs = 0;
  if (rig.gait === "jalan") {
    y = Math.abs(step) * 0.11 * amp;
    squash += (1 - Math.abs(step)) * 0.07 * amp - 0.025 * amp;
    legs = step * 0.9 * amp;
    lean = 0.14 * amp;
    roll = step * 0.09 * amp + Math.sin(t * 1.3 + p.phase) * 0.018 * (1 - amp);
  } else if (rig.gait === "loncat") {
    const hop = Math.abs(Math.sin(p.walk * 0.75));
    const idle = Math.max(0, Math.sin(t * 3 + p.phase * 2));
    y = hop * 0.6 * amp + idle * 0.09 * (1 - amp);
    squash += (0.2 * (1 - hop) ** 3 - 0.1 * hop) * amp + 0.06 * (1 - idle) ** 4 * (1 - amp);
    lean = 0.1 * amp;
  } else {
    y = 0.24 + Math.sin(t * 2 + p.phase) * 0.1;
    lean = 0.26 * amp;
    roll = Math.sin(t * 1.4 + p.phase) * 0.07;
  }

  const { wind, hit } = swing(p.attackAge);
  let reach = 0;
  let twist = 0;
  let bow = 0;
  let headPitch = 0;
  // sudut tangan: x negatif = diangkat ke depan, z = dibuka ke samping
  let rx = -legs * 0.85 - (floating ? 0.4 * amp : 0);
  let lx = legs * 0.85 - (floating ? 0.4 * amp : 0);
  let rz = 0.22 + breathe * 0.04 + (floating ? Math.sin(t * 2 + p.phase) * 0.08 : 0);
  let lz = -rz;
  switch (p.style) {
    case "pukul":
      reach = hit * 0.55 - wind * 0.14;
      twist = wind * 0.55 - hit * 0.45;
      bow = hit * 0.3 - wind * 0.12;
      rx += wind * 1.1 - hit * 2.3;
      rz += wind * 0.5;
      lx -= hit * 0.3 + wind * 0.8;
      break;
    case "sapu":
      reach = hit * 0.3;
      twist = -wind * 0.9 + hit * 1.15;
      bow = hit * 0.18;
      rx -= wind * 1.2 + hit * 1.5;
      lx -= wind * 1.2 + hit * 1.5;
      rz += wind * 0.5 - hit * 0.2;
      break;
    case "tusuk":
      reach = hit * 0.5 - wind * 0.2;
      twist = wind * 0.7 - hit * 0.5;
      bow = hit * 0.24 - wind * 0.1;
      headPitch = hit * 0.2;
      rx += wind * 0.7 - hit * 1.05;
      lx -= hit * 0.7;
      break;
    case "batu":
    case "bakso":
      reach = -wind * 0.12 + hit * 0.14;
      bow = -wind * 0.3 + hit * 0.34;
      twist = wind * 0.35 - hit * 0.2;
      rx += -wind * 2.9 - hit * 0.9;
      lx -= wind * 0.9 - hit * 0.3;
      y += hit * 0.06;
      break;
    case "doa":
      y += (wind * 0.04 + hit * 0.14);
      headPitch = -hit * 0.3;
      rx -= wind * 0.8 + hit * 2.3;
      lx -= wind * 0.8 + hit * 2.3;
      rz += hit * 0.35;
      lz -= hit * 0.35;
      squash -= hit * 0.06;
      break;
    case "teriak":
      bow = -wind * 0.25 + hit * 0.3;
      headPitch = -wind * 0.5 + hit * 0.3;
      rz += hit * 1.1;
      lz -= hit * 1.1;
      rx -= hit * 0.5;
      lx -= hit * 0.5;
      squash += wind * 0.12 - hit * 0.14;
      break;
    case "panah":
      twist = -wind * 0.5 - hit * 0.2;
      reach = -hit * 0.16;
      bow = -hit * 0.14;
      lx -= (wind + hit) * 1.55;
      rx -= wind * 1.4 + hit * 0.3;
      rz += hit * 0.5;
      break;
    default:
      // bola sihir, api, es: dikumpulin dulu terus didorong
      reach = -wind * 0.14 + hit * 0.12;
      bow = -wind * 0.18 + hit * 0.24;
      rx += wind * 0.6 - hit * 1.7;
      lx += wind * 0.6 - hit * 1.7;
      squash += wind * 0.1 - hit * 0.08;
      y += hit * 0.1;
      break;
  }

  rig.body.rotation.set(lean + bow, twist, roll);
  rig.legL.rotation.x = legs;
  rig.legR.rotation.x = -legs;
  rig.armR.rotation.set(rx, 0, rz);
  rig.armL.rotation.set(lx, 0, lz);
  rig.head.rotation.set(-0.12 - lean * 0.5 - bow * 0.45 + headPitch + p.nod, -twist * 0.55, Math.sin(t * 1.6 + p.phase) * 0.05 - roll * 0.6);
  rig.eyes?.scale.set(1, t === 0 ? 1 : blink(t, p.phase), 1);
  rig.flames.forEach((f, i) => f.scale.set(1 + Math.sin(t * 17 + i) * 0.14, 1 + Math.sin(t * 13 + i * 2) * 0.26, 1 + Math.sin(t * 19 + i) * 0.14));
  return { y, reach, squash };
}

/** Kaki ngangkang di pelana. */
export function sit(rig: Rig): void {
  rig.legL.rotation.set(-1.25, 0, -0.55);
  rig.legR.rotation.set(-1.25, 0, 0.55);
}

/** Gerak tunggangan kaki empat: napas, kibas badan, dan nerkam. */
export function poseBeast(rig: Rig, p: Pick<PoseInput, "time" | "phase" | "attackAge">): Pose {
  const t = p.time;
  const breathe = Math.sin(t * 2 + p.phase);
  const { wind, hit } = swing(p.attackAge);
  rig.body.rotation.set(wind * 0.16 - hit * 0.2, Math.sin(t * 0.9 + p.phase) * 0.05, 0);
  rig.head.rotation.set(-0.04 + breathe * 0.03 - wind * 0.3 + hit * 0.42, Math.sin(t * 1.1 + p.phase) * 0.12, 0);
  // kaki depan ikut nyakar
  rig.armR.rotation.set(-hit * 1.1 + wind * 0.2, 0, 0);
  rig.armL.rotation.set(-hit * 0.7 + wind * 0.2, 0, 0);
  rig.legL.rotation.x = rig.legR.rotation.x = hit * 0.3;
  rig.eyes?.scale.set(1, t === 0 ? 1 : blink(t, p.phase), 1);
  return { y: hit * 0.12, reach: hit * 0.5 - wind * 0.18, squash: breathe * 0.012 + wind * 0.08 - hit * 0.06 };
}
