/**
 * Panggang karakter versi ringan buat mode adventure (layarnya bisa rame sampai 50 karakter),
 * ditambah karakter khusus petualangan dan atribut naik level: src/ui/adventure/cast-ringan.bin. pakai: npm run bake:adventure
 */
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { MeshoptSimplifier } from "meshoptimizer";
import { NEW_MOUNTS, NEW_REACH, NEW_SHOOTERS, NEW_TRAPS } from "../src/ui/adventure/cast-baru.ts";
import { EXTRA_CAST } from "../src/ui/adventure/cast-extra.ts";
import { BOOST_CAST, SHOOTER_CAST } from "../src/ui/adventure/cast-jauh.ts";
import { POWER_CAST } from "../src/ui/adventure/cast-power.ts";
import { lightHash } from "../src/ui/adventure/hash.ts";
import { bake } from "../src/ui/three/clay/bake.ts";
import { CAST, CROWN } from "../src/ui/three/clay/cast.ts";
import { REGALIA } from "../src/ui/three/clay/regalia.ts";
import { ASPECT_GEAR } from "../src/ui/three/clay/aspects.ts";
import { assemble, encode, type Geo, type Header, reorder } from "../src/ui/three/clay/format.ts";

const BODY = 2300;
const GEAR = 520;

await MeshoptSimplifier.ready;
const header: Header = { hash: lightHash(), blocks: [], figures: {} };
const chunks: Uint8Array[] = [];
const add = (name: string, geo: Geo): void => {
  const ordered = reorder(geo);
  header.blocks.push({ name, vertices: ordered.positions.length / 3, triangles: ordered.indices.length / 3 });
  chunks.push(...encode(ordered));
};
for (const [name, figure] of [...Object.entries(CAST), ...Object.entries(POWER_CAST), ...Object.entries(EXTRA_CAST), ...Object.entries(SHOOTER_CAST), ...Object.entries(BOOST_CAST), ...Object.entries(NEW_REACH), ...Object.entries(NEW_SHOOTERS), ...Object.entries(NEW_TRAPS), ...Object.entries(NEW_MOUNTS), ["crown", CROWN] as const, ...Object.entries(REGALIA), ...Object.entries(ASPECT_GEAR)]) {
  const body = bake(figure.layers, figure.eyes, MeshoptSimplifier, { budget: BODY, coarse: 1.35 });
  add(name, body);
  // wujud fusion gede-gede (sayap, zirah), jadi jatah segitiganya lebih longgar
  add(`${name}+`, bake(figure.gear, [], MeshoptSimplifier, { budget: name in ASPECT_GEAR ? GEAR * 1.6 : GEAR, coarse: 1.35 }));
  header.figures[name] = {
    neck: figure.neck, shoulder: figure.shoulder, hip: figure.hip, eyes: figure.eyes[0]?.at[1] ?? figure.neck + 0.2,
    height: figure.height, scale: figure.scale, gait: figure.gait, flames: figure.flames ?? [],
  };
  console.log(name, `${body.indices.length / 3} segitiga`);
}
const file = assemble(header, deflateSync(Buffer.concat(chunks), { level: 9 }));
writeFileSync(new URL("../src/ui/adventure/cast-ringan.bin", import.meta.url), file);
console.log(`cast-ringan.bin ${(file.length / 1024).toFixed(0)} KB`);
