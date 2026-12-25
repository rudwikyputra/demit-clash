/**
 * Bentuk file model yang udah dipanggang (cast.bin): kepala JSON plus data yang dipadetin.
 * Cara mampatinnya sama kayak Gasspol. Dipake pemanggang, game, dan test.
 */
import type { Flame, Figure } from "./spec.ts";
import type { Vec } from "./shapes.ts";

export interface Geo {
  positions: Float32Array;
  normals: Float32Array;
  /** warna linear */
  colors: Float32Array;
  mats: Uint8Array;
  bones: Uint8Array;
  indices: Uint32Array;
}

export interface Meta {
  neck: number;
  shoulder: Vec;
  hip: Vec;
  eyes: number;
  height: number;
  scale: number;
  gait: Figure["gait"];
  flames: readonly Flame[];
}

export interface Block {
  name: string;
  vertices: number;
  triangles: number;
}

export interface Header {
  hash: string;
  blocks: Block[];
  figures: Record<string, Meta>;
}

export const UNIT = 1 / 8192;

/** Titik diurutin sesuai pertama dipake (yang nggak kepake dibuang), biar nomornya hemat. */
export function reorder(geo: Geo): Geo {
  const map = new Int32Array(geo.positions.length / 3).fill(-1);
  const order: number[] = [];
  const indices = new Uint32Array(geo.indices.length);
  geo.indices.forEach((old, i) => {
    let next = map[old] ?? -1;
    if (next < 0) {
      next = order.length;
      map[old] = next;
      order.push(old);
    }
    indices[i] = next;
  });
  const pick = (from: Float32Array): Float32Array => {
    const out = new Float32Array(order.length * 3);
    order.forEach((old, i) => out.set(from.subarray(old * 3, old * 3 + 3), i * 3));
    return out;
  };
  return { positions: pick(geo.positions), normals: pick(geo.normals), colors: pick(geo.colors), mats: Uint8Array.from(order, (o) => geo.mats[o] ?? 0), bones: Uint8Array.from(order, (o) => geo.bones[o] ?? 0), indices };
}

/** Selisih antar titik, per kolom: hasilnya banyak angka kecil, gampang dimampatin. */
function deltas(values: ArrayLike<number>, stride: number): Uint8Array {
  const count = values.length / stride;
  const out = new Uint8Array(values.length);
  for (let c = 0; c < stride; c++) {
    let previous = 0;
    for (let i = 0; i < count; i++) {
      const v = values[i * stride + c] ?? 0;
      out[c * count + i] = (v - previous) & 255;
      previous = v;
    }
  }
  return out;
}

function undelta(bytes: Uint8Array, stride: number): Uint8Array {
  const count = bytes.length / stride;
  const out = new Uint8Array(bytes.length);
  for (let c = 0; c < stride; c++) {
    let previous = 0;
    for (let i = 0; i < count; i++) {
      previous = (previous + (bytes[c * count + i] ?? 0)) & 255;
      out[i * stride + c] = previous;
    }
  }
  return out;
}

/** `geo` harus udah lewat reorder(). */
export function encode(geo: Geo): Uint8Array[] {
  const n = geo.positions.length / 3;
  const low = new Uint8Array(n * 3);
  const high = new Uint8Array(n * 3);
  for (let c = 0; c < 3; c++) {
    let previous = 0;
    for (let i = 0; i < n; i++) {
      const v = Math.round((geo.positions[i * 3 + c] ?? 0) / UNIT);
      const d = ((v - previous) << 16) >> 16;
      previous = v;
      const zig = ((d << 1) ^ (d >> 31)) & 65535;
      low[c * n + i] = zig & 255;
      high[c * n + i] = zig >> 8;
    }
  }
  const normals = deltas(Array.from(geo.normals, (v) => Math.round(Math.max(-1, Math.min(1, v)) * 127) & 255), 3);
  const colors = deltas(Array.from(geo.colors, (v) => Math.round(Math.sqrt(Math.max(0, Math.min(1, v))) * 255)), 3);
  const t = geo.indices.length;
  const index = [new Uint8Array(t), new Uint8Array(t), new Uint8Array(t)] as const;
  let next = 0;
  geo.indices.forEach((v, i) => {
    const d = next - v;
    if (d < 0) throw new Error("urutan titik salah");
    if (d === 0) next++;
    index[0][i] = d & 255;
    index[1][i] = (d >> 8) & 255;
    index[2][i] = d >> 16;
  });
  return [low, high, normals, colors, deltas(geo.mats, 1), deltas(geo.bones, 1), ...index];
}

/** Baca satu blok dari data yang udah dibuka mampatannya. */
function decode(data: Uint8Array, start: number, block: Block): { geo: Geo; end: number } {
  let at = start;
  const take = (length: number): Uint8Array => data.subarray(at, (at += length));
  const n = block.vertices;
  const t = block.triangles * 3;
  const low = take(n * 3);
  const high = take(n * 3);
  const positions = new Float32Array(n * 3);
  for (let c = 0; c < 3; c++) {
    let previous = 0;
    for (let i = 0; i < n; i++) {
      const zig = (low[c * n + i] ?? 0) | ((high[c * n + i] ?? 0) << 8);
      previous = ((previous + ((zig >>> 1) ^ -(zig & 1))) << 16) >> 16;
      positions[i * 3 + c] = previous * UNIT;
    }
  }
  const rawNormals = undelta(take(n * 3), 3);
  const normals = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) normals[i] = (((rawNormals[i] ?? 0) << 24) >> 24) / 127;
  const rawColors = undelta(take(n * 3), 3);
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) colors[i] = ((rawColors[i] ?? 0) / 255) ** 2;
  const mats = undelta(take(n), 1);
  const bones = undelta(take(n), 1);
  const b0 = take(t);
  const b1 = take(t);
  const b2 = take(t);
  const indices = new Uint32Array(t);
  let next = 0;
  for (let i = 0; i < t; i++) {
    const d = (b0[i] ?? 0) | ((b1[i] ?? 0) << 8) | ((b2[i] ?? 0) << 16);
    indices[i] = next - d;
    if (d === 0) next++;
  }
  return { geo: { positions, normals, colors, mats, bones, indices }, end: at };
}

/** File: 4 byte panjang kepala, kepala JSON, terus data mampat. */
export function assemble(header: Header, payload: Uint8Array): Uint8Array {
  const json = new TextEncoder().encode(JSON.stringify(header));
  const out = new Uint8Array(4 + json.length + payload.length);
  new DataView(out.buffer).setUint32(0, json.length, true);
  out.set(json, 4);
  out.set(payload, 4 + json.length);
  return out;
}

export function open(file: Uint8Array, inflate: (data: Uint8Array) => Uint8Array): { header: Header; geos: Map<string, Geo> } {
  const length = new DataView(file.buffer, file.byteOffset).getUint32(0, true);
  const header: Header = JSON.parse(new TextDecoder().decode(file.subarray(4, 4 + length)));
  const data = inflate(file.subarray(4 + length));
  const geos = new Map<string, Geo>();
  let at = 0;
  for (const block of header.blocks) {
    const { geo, end } = decode(data, at, block);
    geos.set(block.name, geo);
    at = end;
  }
  return { header, geos };
}
