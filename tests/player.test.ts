/**
 * Pemain musik diuji pake tiruan WebAudio yang segalak browser: aturan yang bikin browser nolak, di sini juga nolak.
 * (Pernah kejadian: dua aturan ini kelanggar, dan tombol petualangan nggak nongol gara-gara musiknya gagal.)
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { type Sfx, Sound } from "../src/ui/audio.ts";

interface Tally { started: number; tuned: number }

const RATE = 48000;
let clock = 0;
let ticks: (() => void)[] = [];
let tally: Tally = { started: 0, tuned: 0 };
/** alat yang sengaja dirusak, buat ngetes game tetep jalan */
let broken = false;

const finite = (...values: number[]): void => {
  for (const v of values) if (!Number.isFinite(v)) throw new TypeError("bukan angka");
};
class Param {
  value = 1;
  private at(v: number, t: number): this {
    finite(v, t);
    if (t < 0) throw new RangeError("waktu negatif");
    return this;
  }
  setValueAtTime(v: number, t: number): this { return this.at(v, t); }
  setTargetAtTime(v: number, t: number, k: number): this { finite(k); return this.at(v, t); }
  exponentialRampToValueAtTime(v: number, t: number): this {
    if (v === 0) throw new RangeError("nggak boleh nol");
    return this.at(v, t);
  }
  cancelScheduledValues(t: number): this { return this.at(0, t); }
}
class Buffer {
  readonly length: number;
  readonly sampleRate: number;
  private data: Float32Array[];
  constructor(channels: number, length: number, rate: number) {
    if (length < 1 || rate < 8000 || rate > 96000) throw new Error("NotSupportedError");
    this.length = length;
    this.sampleRate = rate;
    this.data = Array.from({ length: channels }, () => new Float32Array(length));
  }
  get duration(): number { return this.length / this.sampleRate; }
  getChannelData(i: number): Float32Array {
    const channel = this.data[i];
    if (!channel) throw new Error("IndexSizeError");
    return channel;
  }
}
class Node {
  gain = new Param();
  pan = new Param();
  frequency = new Param();
  Q = new Param();
  playbackRate = new Param();
  type = "";
  loop = false;
  connect<T>(to: T): T { return to; }
}
class Source extends Node {
  buffer: Buffer | null = null;
  private running = false;
  start(at = 0): void {
    finite(at);
    if (this.running || at < 0) throw new Error("InvalidStateError");
    this.running = true;
    tally.started += 1;
    if (this.buffer) tally.tuned += 1;
  }
  stop(at = 0): void {
    finite(at);
    if (!this.running) throw new Error("InvalidStateError: stop sebelum start");
  }
}
class Convolver extends Node {
  private held: Buffer | null = null;
  get buffer(): Buffer | null { return this.held; }
  set buffer(value: Buffer | null) {
    if (value && value.sampleRate !== RATE) throw new Error("NotSupportedError: laju gema beda sama mesinnya");
    this.held = value;
  }
}
class Context {
  state = "running";
  sampleRate = RATE;
  destination = new Node();
  get currentTime(): number { return clock; }
  createGain(): Node { return new Node(); }
  createDynamicsCompressor(): Node { return new Node(); }
  createStereoPanner(): Node { return new Node(); }
  createBiquadFilter(): Node { return new Node(); }
  createConvolver(): Node {
    if (broken) throw new Error("NotSupportedError");
    return new Convolver();
  }
  createOscillator(): Source { return new Source(); }
  createBufferSource(): Source { return new Source(); }
  createBuffer(channels: number, length: number, rate: number): Buffer { return new Buffer(channels, length, rate); }
}

function setup(): Sound {
  clock = 0;
  ticks = [];
  tally = { started: 0, tuned: 0 };
  const page = {
    setInterval: (run: () => void) => ticks.push(run),
    clearInterval: () => {},
    // alat musiknya langsung dirakit semua
    setTimeout: (run: () => void) => { queueMicrotask(run); return 0; },
  };
  Object.assign(globalThis, { window: page, document: { addEventListener: () => {}, hidden: false }, AudioContext: Context });
  const sound = new Sound();
  sound.unlock();
  return sound;
}
const listen = (seconds: number): number => {
  const before = tally.tuned;
  for (let i = 0; i < seconds * 14; i++) {
    clock += 1 / 14;
    for (const tick of ticks) tick();
  }
  return (tally.tuned - before) / seconds;
};

test("musiknya beneran bunyi di aturan browser, dan makin rame pas genting", async () => {
  broken = false;
  const sound = setup();
  sound.setMood("santai");
  await new Promise((done) => setTimeout(done, 5));
  const calm = listen(12);
  assert.ok(calm > 1, `santai ${calm} nada per detik`);
  sound.setMood("perang");
  let last = calm;
  for (const energy of [1, 2, 3, 4] as const) {
    sound.setEnergy(energy);
    const busy = listen(12);
    assert.ok(busy > last, `suasana ${energy}: ${busy}`);
    last = busy;
  }
  sound.setWorld("jepang");
  assert.ok(listen(8) > 1);
  sound.setMood("diam");
  listen(1);
  assert.equal(listen(4), 0);
});

test("semua efek suara lolos aturan browser", () => {
  broken = false;
  const sound = setup();
  for (const name of [
    "taruh", "buang", "fusion", "pukul", "sapu", "batu", "orb", "teriak", "doa", "bakso", "api", "heal", "mati", "beku", "tameng", "meteor", "ledakan", "kentongan", "loncat", "gaib",
    "menang", "kalah", "klik", "panah", "es", "petir", "obat", "ngebut", "kobaran", "angin", "beli", "tusuk", "evolusi", "pamungkas", "kepleset", "naik",
  ] satisfies Sfx[]) {
    const before = tally.started;
    sound.sfx(name);
    assert.ok(tally.started > before, name);
  }
});

test("musik yang gagal nggak boleh ngeganggu permainan", () => {
  broken = true;
  const sound = setup();
  assert.doesNotThrow(() => {
    sound.setMood("santai");
    sound.setMood("perang");
    sound.setEnergy(3);
    sound.setWorld("eropa");
    sound.sfx("fusion");
  });
  assert.ok(tally.started > 0, "efek suaranya tetep jalan");
});
