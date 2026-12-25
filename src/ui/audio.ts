/**
 * Musik, suara latar, dan efek suara. Musiknya dua lagu karya Tanner Helland
 * (CC BY 4.0, lihat src/ui/music/CREDITS.md); efek dan jangkrik dibikin WebAudio.
 */
import type { Origin } from "../engine/types.ts";
import PERANG from "./music/perang.mp3";
import SANTAI from "./music/santai.mp3";

export type Mood = "santai" | "perang" | "diam";

export type Sfx =
  | "taruh" | "buang" | "fusion" | "pukul" | "sapu" | "batu" | "orb" | "teriak" | "doa" | "bakso" | "api"
  | "heal" | "mati" | "beku" | "tameng" | "meteor" | "ledakan" | "kentongan" | "loncat" | "gaib" | "menang" | "kalah" | "klik"
  | "panah" | "es" | "petir" | "obat" | "ngebut" | "kobaran" | "angin" | "beli";

type Track = Exclude<Mood, "diam">;

const TRACKS: Record<Track, string> = { santai: SANTAI, perang: PERANG };
/** lagu nyusun sedikit lebih pelan dari lagu perang */
const TRACK_GAIN: Record<Track, number> = { santai: 0.75, perang: 0.85 };

/** tangga nada tiap dunia: slendro, pentatonik Jepang, minor */
const SCALES: Record<Origin, readonly number[]> = {
  nusantara: [220, 251.6, 292, 335, 384.4],
  jepang: [220, 233.1, 293.7, 329.6, 349.2],
  eropa: [220, 261.6, 293.7, 329.6, 415.3],
};
let scale = SCALES.nusantara;

const note = (step: number): number => (scale[((step % 5) + 5) % 5] ?? 220) * 2 ** Math.floor(step / 5);

interface Tone {
  freq: number;
  to?: number;
  type?: OscillatorType;
  gain: number;
  length: number;
  at?: number;
}

export class Sound {
  setWorld(world: Origin): void {
    scale = SCALES[world];
  }

  private ctx: AudioContext | null = null;
  private music: GainNode | null = null;
  private effects: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private mood: Mood = "diam";
  private buffers = new Map<Track, AudioBuffer>();
  private loading = new Set<Track>();
  private playing: { track: Track; source: AudioBufferSourceNode; gain: GainNode; startedAt: number; offset: number } | null = null;
  /** posisi terakhir tiap lagu, biar nggak selalu mulai dari awal */
  private resumeAt: Partial<Record<Track, number>> = {};
  private nextCricket = 0;
  private timer = 0;
  private lastPlayed = new Map<Sfx, number>();
  musicOn = true;
  sfxOn = true;

  /** Browser cuma ngebolehin suara setelah ada pencetan, jadi panggil dari situ. */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    try {
      this.ctx = new AudioContext();
    } catch {
      return;
    }
    const ctx = this.ctx;
    const master = ctx.createDynamicsCompressor();
    master.connect(ctx.destination);
    this.music = ctx.createGain();
    this.effects = ctx.createGain();
    this.music.connect(master);
    this.effects.connect(master);
    this.apply();
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.follow();
    this.timer = window.setInterval(() => this.crickets(), 200);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) void ctx.suspend();
      else void ctx.resume();
    });
  }

  apply(): void {
    if (!this.ctx) return;
    this.music?.gain.setTargetAtTime(this.musicOn ? 0.7 : 0, this.ctx.currentTime, 0.05);
    this.effects?.gain.setTargetAtTime(this.sfxOn ? 0.8 : 0, this.ctx.currentTime, 0.02);
    if (this.musicOn) this.follow();
  }

  setMood(mood: Mood): void {
    if (mood === this.mood) return;
    this.mood = mood;
    this.follow();
  }

  /** Lagu dibuka baru pas dibutuhin, biar HP nggak keberatan. */
  private async load(track: Track): Promise<void> {
    const ctx = this.ctx;
    if (!ctx || this.loading.has(track)) return;
    this.loading.add(track);
    // kasih napas dulu biar pencetan pertama nggak kerasa nyendat
    await new Promise((done) => window.setTimeout(done, 30));
    try {
      const bytes = Uint8Array.from(atob(TRACKS[track]), (c) => c.charCodeAt(0));
      this.buffers.set(track, await ctx.decodeAudioData(bytes.buffer));
    } catch {
      // HP nggak bisa baca lagunya: efek suara tetep jalan
      return;
    }
    this.follow();
  }

  /** Samain lagu yang bunyi sama suasana sekarang, pindahnya halus. */
  private follow(): void {
    const ctx = this.ctx;
    const out = this.music;
    if (!ctx || !out) return;
    const want = this.mood === "diam" ? null : this.mood;
    if (this.playing?.track === want) return;
    const now = ctx.currentTime;
    const old = this.playing;
    if (old) {
      this.resumeAt[old.track] = (old.offset + now - old.startedAt) % (old.source.buffer?.duration ?? 1);
      old.gain.gain.setTargetAtTime(0, now, 0.15);
      old.source.stop(now + 0.8);
      this.playing = null;
    }
    const buffer = want ? this.buffers.get(want) : undefined;
    if (!want) return;
    if (!buffer) {
      if (this.musicOn) void this.load(want);
      return;
    }
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.setValueAtTime(0, now);
    gain.gain.setTargetAtTime(TRACK_GAIN[want], now, 0.25);
    source.connect(gain).connect(out);
    // lagu perang selalu dari awal, lagu santai nyambung
    const offset = want === "santai" ? (this.resumeAt.santai ?? 0) : 0;
    source.start(now, offset);
    this.playing = { track: want, source, gain, startedAt: now, offset };
  }

  private crickets(): void {
    const ctx = this.ctx;
    const out = this.music;
    if (!ctx || !out || ctx.state !== "running") return;
    const now = ctx.currentTime;
    if (now < this.nextCricket) return;
    for (let i = 0; i < 4; i++) this.tone(out, { freq: 4300 + Math.random() * 200, gain: 0.008, length: 0.03, at: now + i * 0.055 });
    this.nextCricket = now + 1.4 + Math.random() * 3;
  }

  dispose(): void {
    window.clearInterval(this.timer);
    void this.ctx?.close();
    this.ctx = null;
  }

  private tone(out: GainNode, { freq, to, type = "sine", gain, length, at }: Tone): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const start = at ?? ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + length);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(gain, start + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(env).connect(out);
    osc.start(start);
    osc.stop(start + length + 0.02);
  }

  private hiss(out: GainNode, gain: number, length: number, from: number, to: number, at?: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.noise) return;
    const start = at ?? ctx.currentTime;
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    source.buffer = this.noise;
    filter.type = "bandpass";
    filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + length);
    env.gain.setValueAtTime(gain, start);
    env.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(filter).connect(env).connect(out);
    source.start(start, Math.random());
    source.stop(start + length + 0.02);
  }

  /** Bilah gamelan: nada dasar plus dua bunyi sampingan yang cepet ilang. */
  private metal(out: GainNode, freq: number, gain: number, length: number, at: number): void {
    this.tone(out, { freq, gain, length, at });
    this.tone(out, { freq: freq * 2.76, gain: gain * 0.28, length: length * 0.4, at });
    this.tone(out, { freq: freq * 5.4, gain: gain * 0.09, length: length * 0.15, at });
  }

  sfx(name: Sfx): void {
    const out = this.effects;
    const ctx = this.ctx;
    if (!ctx || !out || !this.sfxOn) return;
    // bunyi yang sama jangan numpuk dalam sekejap
    const now = ctx.currentTime;
    if (now - (this.lastPlayed.get(name) ?? -1) < 0.07) return;
    this.lastPlayed.set(name, now);
    const chime = (steps: readonly number[], gap: number, mult: number, gain: number): void => {
      steps.forEach((s, i) => this.metal(out, note(s) * mult, gain, 0.6, now + i * gap));
    };
    const table: Record<Sfx, () => void> = {
      klik: () => this.tone(out, { freq: 900, gain: 0.08, length: 0.05 }),
      taruh: () => {
        this.tone(out, { freq: 220, to: 90, gain: 0.35, length: 0.14 });
        this.hiss(out, 0.12, 0.1, 900, 300);
      },
      buang: () => this.tone(out, { freq: 420, to: 120, type: "triangle", gain: 0.2, length: 0.18 }),
      fusion: () => {
        this.tone(out, { freq: 180, to: 1400, type: "sawtooth", gain: 0.12, length: 0.55 });
        this.hiss(out, 0.2, 0.55, 300, 5000);
        chime([0, 2, 4, 5, 7, 9], 0.06, 4, 0.12);
        this.tone(out, { freq: 90, to: 45, gain: 0.5, length: 0.7, at: now + 0.55 });
        this.hiss(out, 0.3, 0.5, 4000, 600, now + 0.55);
      },
      pukul: () => {
        this.tone(out, { freq: 170, to: 70, type: "triangle", gain: 0.22, length: 0.09 });
        this.hiss(out, 0.12, 0.05, 1800, 700);
      },
      sapu: () => this.hiss(out, 0.22, 0.18, 700, 3200),
      batu: () => this.tone(out, { freq: 700, to: 300, type: "triangle", gain: 0.12, length: 0.08 }),
      orb: () => this.tone(out, { freq: 520, to: 980, gain: 0.1, length: 0.14 }),
      doa: () => chime([4, 6], 0.05, 4, 0.06),
      bakso: () => {
        this.tone(out, { freq: 260, to: 130, gain: 0.18, length: 0.12 });
        this.hiss(out, 0.1, 0.2, 2500, 900, now + 0.18);
      },
      api: () => this.hiss(out, 0.2, 0.3, 400, 1600),
      panah: () => {
        this.hiss(out, 0.14, 0.12, 2600, 5200);
        this.tone(out, { freq: 330, to: 180, type: "triangle", gain: 0.1, length: 0.07 });
      },
      es: () => chime([8, 9], 0.035, 4, 0.05),
      petir: () => {
        this.hiss(out, 0.6, 0.12, 8000, 1200);
        this.tone(out, { freq: 1500, to: 60, type: "sawtooth", gain: 0.18, length: 0.35 });
        this.hiss(out, 0.35, 0.8, 900, 70, now + 0.1);
      },
      obat: () => chime([2, 4, 5, 7, 9, 10], 0.07, 2, 0.11),
      ngebut: () => {
        for (let i = 0; i < 5; i++) this.tone(out, { freq: 300 + i * 160, to: 600 + i * 220, type: "triangle", gain: 0.1, length: 0.09, at: now + i * 0.06 });
      },
      kobaran: () => {
        this.hiss(out, 0.5, 0.9, 200, 2200);
        this.tone(out, { freq: 70, to: 140, type: "sawtooth", gain: 0.2, length: 0.8 });
      },
      angin: () => {
        this.hiss(out, 0.55, 0.7, 300, 2800);
        this.hiss(out, 0.25, 0.5, 2000, 500, now + 0.25);
      },
      beli: () => chime([5, 7, 9, 10], 0.07, 3, 0.13),
      teriak: () => {
        for (let i = 0; i < 4; i++) this.tone(out, { freq: 1050 - i * 110, to: 800 - i * 100, type: "sawtooth", gain: 0.05, length: 0.11, at: now + i * 0.12 });
      },
      heal: () => chime([5, 7, 9], 0.07, 2, 0.06),
      mati: () => this.tone(out, { freq: 500, to: 80, gain: 0.18, length: 0.6 }),
      beku: () => {
        chime([9, 7, 8, 5, 6], 0.045, 4, 0.11);
        this.hiss(out, 0.25, 0.9, 6000, 2000);
      },
      tameng: () => {
        this.tone(out, { freq: 200, to: 800, type: "triangle", gain: 0.22, length: 0.3 });
        chime([0, 3, 5], 0.02, 3, 0.12);
      },
      meteor: () => {
        this.hiss(out, 0.28, 0.5, 3000, 200);
        this.tone(out, { freq: 900, to: 120, type: "sawtooth", gain: 0.1, length: 0.5 });
      },
      ledakan: () => {
        this.tone(out, { freq: 120, to: 30, gain: 0.8, length: 0.8 });
        this.hiss(out, 0.55, 0.7, 1800, 90);
      },
      kentongan: () => {
        for (let i = 0; i < 3; i++) {
          this.tone(out, { freq: 610, to: 520, type: "square", gain: 0.12, length: 0.09, at: now + i * 0.14 });
          this.tone(out, { freq: 1220, gain: 0.06, length: 0.05, at: now + i * 0.14 });
        }
      },
      loncat: () => this.tone(out, { freq: 180, to: 520, type: "triangle", gain: 0.15, length: 0.2 }),
      gaib: () => {
        this.hiss(out, 0.2, 0.5, 250, 1800);
        this.tone(out, { freq: 300, to: 90, gain: 0.15, length: 0.45 });
      },
      menang: () => chime([0, 2, 4, 5, 7, 9, 10], 0.11, 2, 0.16),
      kalah: () => chime([5, 3, 2, 1, 0], 0.18, 1, 0.16),
    };
    table[name]();
  }
}
