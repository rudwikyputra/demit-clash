/** "Panggang" semua karakter jadi src/ui/three/nyata/cast.bin. pakai: npm run bake */
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { MeshoptSimplifier } from "meshoptimizer";
import { assemble, encode, type Geo, type Header, reorder } from "../src/ui/three/clay/format.ts";
import { bake } from "../src/ui/three/nyata/bake.ts";
import { EXTRAS, GEAR, NYATA } from "../src/ui/three/nyata/cast.ts";
import { castHash } from "../src/ui/three/nyata/hash.ts";
import type { Person } from "../src/ui/three/nyata/kit.ts";

await MeshoptSimplifier.ready;
const header: Header = { hash: castHash(), blocks: [], figures: {} };
const chunks: Uint8Array[] = [];
let total = 0;

const add = (name: string, geo: Geo): void => {
  const ordered = reorder(geo);
  header.blocks.push({ name, vertices: ordered.positions.length / 3, triangles: ordered.indices.length / 3 });
  chunks.push(...encode(ordered));
  total += ordered.indices.length / 3;
};
const none: Person["layers"] = [];
const all: [string, Person, Person][] = [
  ...Object.entries(NYATA).map(([name, f]): [string, Person, Person] => [name, f, GEAR[name] ?? f]),
  ...Object.entries(EXTRAS).map(([name, f]): [string, Person, Person] => [name, { ...f, layers: none }, f]),
];

for (const [name, figure, gear] of all) {
  const start = Date.now();
  const body = bake(figure.layers, figure.eyes, MeshoptSimplifier, { budget: figure.budget });
  add(name, body);
  add(`${name}+`, bake(gear.layers, [], MeshoptSimplifier, { budget: gear.budget }));
  header.figures[name] = {
    neck: figure.neck, shoulder: figure.shoulder, hip: figure.hip, eyes: figure.eyes[0]?.at[1] ?? figure.neck + 0.12,
    height: figure.height, scale: figure.scale, gait: figure.gait, flames: figure.flames ?? [],
  };
  console.log(name, `${body.indices.length / 3} segitiga`, `${Date.now() - start} ms`);
}
const file = assemble(header, deflateSync(Buffer.concat(chunks), { level: 9 }));
writeFileSync(new URL("../src/ui/three/nyata/cast.bin", import.meta.url), file);
console.log(`total ${total} segitiga, cast.bin ${(file.length / 1024).toFixed(0)} KB`);
