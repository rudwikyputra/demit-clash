/** Pemain musiknya: ngejadwalin nada sebentar sebelum waktunya, dan pindah suasana di ketukan berikutnya. */
import type { Origin } from "../../engine/types.ts";
import { type Bar, BEATS, Composer, type Energy, isDrum, type Note, pitch, type Voice } from "./compose.ts";
import { make, RATE, RECIPES, room } from "./instruments.ts";

const AHEAD = 0.24;
const TICK_MS = 70;
/** panjang gema, detik */
const ROOM = 1.5;
/** seberapa banyak masuk ke gema */
const WET: Partial<Record<Voice, number>> = { bilah: 0.4, petik: 0.34, lonceng: 0.5, suling: 0.55, senar: 0.3, terompet: 0.25, gong: 0.4, simbal: 0.3, tak: 0.12 };
const PAN: Partial<Record<Voice, number>> = { suling: -0.35, kecrek: 0.4, tak: 0.22, dung: -0.15, gesek: 0.25, terompet: -0.2 };

export class Player {
  private ctx: AudioContext;
  /** satu jalur per alat musik (kiri-kanan dan gemanya), jadi tiap nada cukup dua simpul */
  private lanes = new Map<Voice, AudioNode>();
  private wet: ConvolverNode;
  private bus: GainNode;
  private bank = new Map<Voice, { freq: number; buffer: AudioBuffer }[]>();
  private composer: Composer;
  private energy: Energy | null = null;
  private bar: Bar | null = null;
  private beat = 0;
  private nextAt = 0;
  private timer = 0;
  private ready = false;

  constructor(ctx: AudioContext, out: AudioNode, world: Origin) {
    this.ctx = ctx;
    this.bus = ctx.createGain();
    this.wet = ctx.createConvolver();
    // gemanya harus selaju sama mesin suaranya, kalau beda browser nolak
    const { sampleRate } = ctx;
    const impulse = ctx.createBuffer(2, Math.round(sampleRate * ROOM), sampleRate);
    for (const channel of [0, 1]) {
      const echo = room(ROOM, channel, sampleRate);
      impulse.getChannelData(channel).set(echo.subarray(0, impulse.length));
    }
    this.wet.buffer = impulse;
    const back = ctx.createGain();
    back.gain.value = 0.7;
    this.wet.connect(back).connect(this.bus);
    this.bus.connect(out);
    this.composer = new Composer(world, Math.floor(Math.random() * 2 ** 31));
    this.load(0);
    this.timer = window.setInterval(() => this.pump(), TICK_MS);
  }

  /** Alat musiknya dirakit nyicil, satu bunyi tiap giliran. */
  private load(index: number): void {
    const recipe = RECIPES[index];
    if (!recipe) {
      this.ready = true;
      return;
    }
    const data = make(recipe);
    const buffer = this.ctx.createBuffer(1, data.length, RATE);
    buffer.getChannelData(0).set(data);
    const shelf = this.bank.get(recipe.voice) ?? [];
    shelf.push({ freq: recipe.freq, buffer });
    this.bank.set(recipe.voice, shelf);
    window.setTimeout(() => this.load(index + 1), 12);
  }

  setWorld(world: Origin): void {
    if (this.composer.world === world) return;
    this.composer = new Composer(world, Math.floor(Math.random() * 2 ** 31));
    this.bar = null;
  }

  /** null = berhenti pelan-pelan. */
  play(energy: Energy | null): void {
    if (energy === this.energy) return;
    const before = this.energy;
    this.energy = energy;
    const now = this.ctx.currentTime;
    this.bus.gain.cancelScheduledValues(now);
    this.bus.gain.setTargetAtTime(energy === null ? 0 : 1, now, energy === null ? 0.35 : 0.12);
    if (energy === null || before === null) {
      this.bar = null;
      return;
    }
    if (energy > before && this.bar && this.beat < BEATS) {
      // sisa birama ini jadi gulungan drum, abis itu langsung masuk
      this.bar = { ...this.bar, notes: [...this.bar.notes.filter((n) => n.beat < this.beat), ...this.composer.fill(this.beat, energy)] };
    }
  }

  private pump(): void {
    const { ctx } = this;
    if (!this.ready || this.energy === null || ctx.state !== "running") return;
    // abis disembunyiin atau baru mulai: jangan ngejar ketinggalan
    if (!this.bar || this.nextAt < ctx.currentTime - 0.1) {
      this.nextAt = Math.max(this.nextAt, ctx.currentTime + 0.06);
      if (!this.bar) this.beat = BEATS;
    }
    while (this.nextAt < ctx.currentTime + AHEAD) {
      if (!this.bar || this.beat >= BEATS) {
        this.bar = this.composer.next(this.energy);
        this.beat = 0;
      }
      const length = 60 / this.bar.bpm;
      for (const n of this.bar.notes) if (n.beat >= this.beat && n.beat < this.beat + 1) this.sound(n, this.nextAt + (n.beat - this.beat) * length, length);
      this.beat += 1;
      this.nextAt += length;
    }
  }

  private sound(note: Note, at: number, beat: number): void {
    const { ctx } = this;
    const shelf = this.bank.get(note.voice);
    const freq = isDrum(note.voice) ? 0 : pitch(this.composer.world, note.step);
    // rekaman yang nadanya paling deket
    const pick = shelf?.reduce((a, b) => (Math.abs(Math.log2(freq / b.freq)) < Math.abs(Math.log2(freq / a.freq)) ? b : a));
    if (!pick) return;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = pick.buffer;
    if (freq) source.playbackRate.value = freq / pick.freq;
    else source.playbackRate.value = note.voice === "gulung" ? pick.buffer.duration / Math.max(0.2, note.length * beat) : 0.97 + Math.random() * 0.06;
    gain.gain.setValueAtTime(note.gain, at);
    const held = note.voice === "suling" || note.voice === "senar" || note.voice === "terompet";
    const end = at + pick.buffer.duration / source.playbackRate.value;
    // `start` harus duluan: `stop` di bunyi yang belum mulai ditolak browser
    source.connect(gain).connect(this.lane(note.voice));
    source.start(at);
    if (held) {
      const off = at + note.length * beat;
      gain.gain.setTargetAtTime(0, off, note.voice === "senar" ? 0.25 : 0.09);
      source.stop(Math.min(end, off + 1.2));
    }
  }

  private lane(voice: Voice): AudioNode {
    const known = this.lanes.get(voice);
    if (known) return known;
    const side = this.ctx.createStereoPanner();
    side.pan.value = PAN[voice] ?? 0;
    side.connect(this.bus);
    const send = this.ctx.createGain();
    send.gain.value = WET[voice] ?? 0;
    side.connect(send).connect(this.wet);
    this.lanes.set(voice, side);
    return side;
  }

  dispose(): void {
    window.clearInterval(this.timer);
  }
}
