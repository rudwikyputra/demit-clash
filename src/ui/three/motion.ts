/** Hitungan gerak murni (tanpa three.js), biar bisa di-test. */

export const clamp01 = (n: number): number => Math.max(0, Math.min(1, n));
/** awal dan akhirnya pelan */
export const smooth = (t: number): number => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
/** ngejar `goal`, sama cepetnya di 30 fps maupun 60 fps */
export const damp = (current: number, goal: number, dt: number, rate: number): number => current + (goal - current) * (1 - Math.exp(-dt * rate));

/** Per: buat mentul abis kena pukul dan kepala yang ketinggalan pas jalan. */
export interface Spring {
  x: number;
  v: number;
}

export const spring = (): Spring => ({ x: 0, v: 0 });

export function springStep(s: Spring, goal: number, dt: number, stiffness: number, damping: number): void {
  // dipotong kecil-kecil biar nggak meledak waktu HP-nya patah-patah
  const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    s.v += ((goal - s.x) * stiffness - s.v * damping) * h;
    s.x += s.v * h;
  }
}

export const ATTACK_SECONDS = 0.46;
const WINDUP = 0.09;
const STRIKE = 0.17;

/**
 * Satu ayunan serang: ancang-ancang dulu (`wind`), baru nyentak (`hit`),
 * terus balik pelan. Dua-duanya 0..1.
 */
export function swing(age: number): { wind: number; hit: number } {
  if (age < 0 || age >= ATTACK_SECONDS) return { wind: 0, hit: 0 };
  if (age < WINDUP) return { wind: smooth(age / WINDUP), hit: 0 };
  if (age < STRIKE) {
    const t = smooth((age - WINDUP) / (STRIKE - WINDUP));
    return { wind: 1 - t, hit: t };
  }
  return { wind: 0, hit: 1 - smooth((age - STRIKE) / (ATTACK_SECONDS - STRIKE)) };
}

/** Bukaan mata (1 melek, mendekati 0 merem). `phase` biar nggak kedip barengan. */
export function blink(time: number, phase: number): number {
  const cycle = 3.4;
  const t = (((time + phase * 1.37) % cycle) + cycle) % cycle;
  const length = 0.14;
  if (t > length) return 1;
  return 1 - 0.9 * Math.sin((Math.PI * t) / length);
}

/** Jatuh dari atas terus mentul sekali: tinggi (0..1) dan gepengnya. */
export function drop(age: number): { height: number; squash: number } {
  const fall = 0.3;
  if (age < 0) return { height: 1, squash: 0 };
  if (age < fall) return { height: 1 - (age / fall) ** 2, squash: -0.6 * (age / fall) };
  const after = age - fall;
  if (after > 0.45) return { height: 0, squash: 0 };
  const fade = 1 - after / 0.45;
  return {
    height: 0.1 * Math.max(0, Math.sin((after / 0.3) * Math.PI)) * fade,
    squash: Math.cos((after / 0.22) * Math.PI) * fade * fade,
  };
}
