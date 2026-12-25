/** "Panggang" semua karakter jadi src/ui/three/clay/cast.bin. pakai: npm run bake */
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { MeshoptSimplifier } from "meshoptimizer";
import { bake } from "../src/ui/three/clay/bake.ts";
import { CAST, CROWN } from "../src/ui/three/clay/cast.ts";
import { REGALIA } from "../src/ui/three/clay/regalia.ts";
import { assemble, encode, reorder, type Geo, type Header } from "../src/ui/three/clay/format.ts";
import { sourceHash } from "../src/ui/three/clay/hash.ts";

await MeshoptSimplifier.ready;
const header: Header = { hash: sourceHash(), blocks: [], figures: {} };
const chunks: Uint8Array[] = [];

function add(name: string, geo: Geo): void {
  const ordered = reorder(geo);
  header.blocks.push({ name, vertices: ordered.positions.length / 3, triangles: ordered.indices.length / 3 });
  chunks.push(...encode(ordered));
}

const only = process.argv.slice(2);
for (const [name, figure] of [...Object.entries(CAST), ["crown", CROWN] as const, ...Object.entries(REGALIA)]) {
  if (only.length > 0 && !only.includes(name)) continue;
  const start = Date.now();
  const body = bake(figure.layers, figure.eyes, MeshoptSimplifier, { budget: 6500 });
  const gear = bake(figure.gear, [], MeshoptSimplifier, { budget: 1500 });
  add(name, body);
  add(`${name}+`, gear);
  header.figures[name] = {
    neck: figure.neck, shoulder: figure.shoulder, hip: figure.hip, eyes: figure.eyes[0]?.at[1] ?? figure.neck + 0.2,
    height: figure.height, scale: figure.scale, gait: figure.gait, flames: figure.flames ?? [],
  };
  console.log(name, `${body.indices.length / 3} segitiga`, `fusion ${gear.indices.length / 3}`, `${Date.now() - start} ms`);
}
const file = assemble(header, deflateSync(Buffer.concat(chunks), { level: 9 }));
writeFileSync(new URL("../src/ui/three/clay/cast.bin", import.meta.url), file);
console.log(`cast.bin ${(file.length / 1024).toFixed(0)} KB`);
