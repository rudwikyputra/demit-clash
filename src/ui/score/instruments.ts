/** Alat musik: tiap bunyi dirakit sekali jadi deretan angka, abis itu tinggal diputer cepet-lambat. */
import type { Voice } from "./compose.ts";

export const RATE = 32000;
const TAU = Math.PI * 2;

/** derau yang selalu sama, biar bunyinya bisa dites */
function noiseFrom(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) / 0xffffffff) * 2 - 1;
  };
}

function render(seconds: number, sample: (t: number, i: number) => number, rate = RATE): Float32Array {
  const out = new Float32Array(Math.round(seconds * rate));
  for (let i = 0; i < out.length; i++) out[i] = sample(i / rate, i);
  return out;
}

/** puncaknya disamain, ujungnya dihalusin biar nggak bunyi "tek" */
function finish(data: Float32Array, peak = 0.9): Float32Array {
  let top = 0;
  for (const v of data) top = Math.max(top, Math.abs(v));
  const tail = Math.min(data.length, Math.round(RATE * 0.02));
  const scale = top > 0 ? peak / top : 0;
  for (let i = 0; i < data.length; i++) {
    const end = data.length - 1 - i;
    data[i] = (data[i] ?? 0) * scale * (end < tail ? end / tail : 1);
  }
  return data;
}

/** saringan satu kutub */
function lowpass(cut: (t: number) => number, rate = RATE): (x: number, t: number) => number {
  let y = 0;
  return (x, t) => (y += (1 - Math.exp((-TAU * cut(t)) / rate)) * (x - y));
}

/** [kelipatan nada, keras, lama] */
type Partial3 = readonly [number, number, number];

/** Logam dipukul: tiap nada sampingan ilang sendiri-sendiri. */
function struck(freq: number, seconds: number, partials: readonly Partial3[], knock: number): Float32Array {
  const noise = noiseFrom(7);
  const soft = lowpass(() => 3500);
  return finish(render(seconds, (t) => {
    let v = 0;
    for (const [ratio, gain, life] of partials) if (freq * ratio < RATE * 0.45) v += Math.sin(TAU * freq * ratio * t) * gain * Math.exp(-t / life);
    return v * Math.min(1, t / 0.002) + soft(noise(), t) * knock * Math.exp(-t / 0.008);
  }));
}

/** Senar dipetik (Karplus-Strong). */
function plucked(freq: number, seconds: number, bright: number, damp: number): Float32Array {
  const noise = noiseFrom(21);
  const size = Math.max(2, Math.round(RATE / freq));
  const line = new Float32Array(size);
  const soft = lowpass(() => bright);
  for (let i = 0; i < size; i++) line[i] = soft(noise(), 0);
  let at = 0;
  return finish(render(seconds, () => {
    const now = line[at] ?? 0;
    const after = line[(at + 1) % size] ?? 0;
    line[at] = (now * 0.5 + after * 0.5) * damp;
    at = (at + 1) % size;
    return now;
  }));
}

function flute(freq: number): Float32Array {
  const noise = noiseFrom(3);
  const air = lowpass(() => freq * 3);
  let phase = 0;
  return finish(render(2.4, (t) => {
    const vib = 1 + Math.sin(TAU * 5.1 * t) * 0.006 * Math.min(1, t / 0.5);
    phase += (TAU * freq * vib) / RATE;
    const env = Math.min(1, t / 0.07) * Math.min(1, (2.4 - t) / 0.4);
    return (Math.sin(phase) + 0.28 * Math.sin(phase * 2) + 0.09 * Math.sin(phase * 3) + air(noise(), t) * 0.35) * env;
  }), 0.8);
}

/** Beberapa gelombang gergaji yang agak sumbang satu sama lain = gerombolan senar. */
function strings(freq: number, seconds: number, attack: number, release: number, cut: (t: number) => number): Float32Array {
  const spread = [-0.0065, -0.0025, 0.0019, 0.0068];
  const phases = spread.map((_, i) => i * 0.23);
  const a = lowpass(cut);
  const b = lowpass(cut);
  return finish(render(seconds, (t) => {
    let v = 0;
    spread.forEach((d, i) => {
      const p = ((phases[i] ?? 0) + (freq * (1 + d)) / RATE) % 1;
      phases[i] = p;
      v += p * 2 - 1;
    });
    return b(a(v, t), t) * Math.min(1, t / attack) * Math.min(1, (seconds - t) / release);
  }), 0.75);
}

function bass(freq: number): Float32Array {
  const soft = lowpass((t) => 180 + 900 * Math.exp(-t / 0.09));
  return finish(render(1.6, (t) => {
    const p = (freq * t) % 1;
    const saw = p * 2 - 1;
    return (soft(saw, t) * 0.8 + Math.sin(TAU * freq * t) * 0.8) * Math.min(1, t / 0.004) * Math.exp(-t / 0.55);
  }));
}

function horn(freq: number): Float32Array {
  const soft = lowpass((t) => 500 + 2600 * Math.min(1, t / 0.06) * Math.exp(-t / 0.7));
  const phases = [0, 0.31, 0.62];
  return finish(render(1.3, (t) => {
    let v = 0;
    [-0.004, 0, 0.0045].forEach((d, i) => {
      const p = ((phases[i] ?? 0) + (freq * (1 + d)) / RATE) % 1;
      phases[i] = p;
      v += p * 2 - 1;
    });
    return soft(v, t) * Math.min(1, t / 0.025) * Math.exp(-t / 0.9) * Math.min(1, (1.3 - t) / 0.2);
  }), 0.8);
}

/** Kulit dipukul: nadanya turun cepet, plus sedikit bunyi telapak. */
function skin(from: number, to: number, fall: number, life: number, slap: number, bright: number): Float32Array {
  const noise = noiseFrom(11);
  const soft = lowpass(() => bright);
  let phase = 0;
  return finish(render(life * 5, (t) => {
    phase += (TAU * (to + (from - to) * Math.exp(-t / fall))) / RATE;
    return Math.sin(phase) * Math.exp(-t / life) * Math.min(1, t / 0.001) + soft(noise(), t) * slap * Math.exp(-t / 0.014);
  }));
}

function shimmer(seconds: number, life: number, low: number, rise = false): Float32Array {
  const noise = noiseFrom(5);
  const under = lowpass(() => low);
  return finish(render(seconds, (t) => {
    const n = noise();
    const high = n - under(n, t);
    return high * (rise ? (t / seconds) ** 2.2 : Math.exp(-t / life) * Math.min(1, t / 0.002));
  }), 0.8);
}

/** Bunyi yang punya nada dirakit di beberapa tinggi, biar nggak aneh pas ditarik jauh. */
const TUNED_AT: Partial<Record<Voice, readonly number[]>> = {
  bilah: [220, 440, 880, 1760], petik: [220, 440, 880], lonceng: [440, 880, 1760], suling: [330, 660, 1320], senar: [110, 220, 440], gesek: [110, 220, 440], bas: [55, 110], terompet: [110, 220, 440, 880],
};
const VOICES: readonly Voice[] = ["bilah", "petik", "lonceng", "suling", "senar", "gesek", "bas", "terompet", "gong", "dung", "tak", "kecrek", "bedug", "hentak", "simbal", "gulung"];

export interface Recipe {
  voice: Voice;
  /** nada aslinya; 0 = perkusi */
  freq: number;
}
/** Semua yang harus dirakit, satu-satu biar HP nggak kaget. */
export const RECIPES: readonly Recipe[] = VOICES.flatMap((voice): Recipe[] => (TUNED_AT[voice] ?? [0]).map((freq) => ({ voice, freq })));

export function make({ voice, freq }: Recipe): Float32Array {
  switch (voice) {
    case "bilah": return struck(freq, 1.9, [[1, 1, 0.75], [1.005, 0.35, 0.9], [2.76, 0.3, 0.22], [5.4, 0.12, 0.08], [8.9, 0.05, 0.03]], 0.25);
    case "petik": return plucked(freq, 1.7, 6500, 0.9965);
    case "lonceng": return struck(freq, 1.7, [[1, 1, 0.6], [2, 0.22, 0.35], [3.01, 0.12, 0.2], [4.1, 0.2, 0.12], [9.6, 0.05, 0.03]], 0.12);
    case "suling": return flute(freq);
    case "senar": return strings(freq, 4.4, 0.7, 1.4, () => 1100);
    case "gesek": return strings(freq, 0.42, 0.012, 0.28, (t) => 900 + 2600 * Math.exp(-t / 0.08));
    case "bas": return bass(freq);
    case "terompet": return horn(freq);
    case "gong": return struck(78, 4.6, [[1, 1, 1.9], [1.012, 0.7, 2.1], [1.52, 0.4, 1.1], [2.02, 0.35, 0.8], [2.74, 0.22, 0.5], [3.9, 0.12, 0.3]], 0.2);
    case "dung": return skin(210, 98, 0.03, 0.13, 0.25, 1800);
    case "tak": return skin(620, 330, 0.012, 0.035, 0.9, 5200);
    case "kecrek": return shimmer(0.14, 0.03, 6000);
    case "bedug": return skin(150, 56, 0.05, 0.3, 0.35, 900);
    case "hentak": return skin(190, 47, 0.028, 0.15, 0.3, 2600);
    case "simbal": return shimmer(2.6, 0.75, 4200);
    case "gulung": return shimmer(1.6, 1, 900, true);
  }
}

/** Gema ruangan buat dicampur tipis. */
export function room(seconds: number, channel: number, rate: number): Float32Array {
  const noise = noiseFrom(101 + channel * 37);
  const soft = lowpass((t) => 5200 * Math.exp(-t / 0.7) + 500, rate);
  return render(seconds, (t) => soft(noise(), t) * Math.exp(-t / (seconds / 4.5)), rate);
}
