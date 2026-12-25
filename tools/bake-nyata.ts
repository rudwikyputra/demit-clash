/** "Panggang" karakter gaya nyata jadi src/ui/three/nyata/cast.bin. pakai: npm run bake:nyata */
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { MeshoptSimplifier } from "meshoptimizer";
import { assemble, encode, reorder, type Header } from "../src/ui/three/clay/format.ts";
import { bake } from "../src/ui/three/nyata/bake.ts";
import { NYATA } from "../src/ui/three/nyata/cast.ts";
import { nyataHash } from "../src/ui/three/nyata/hash.ts";

await MeshoptSimplifier.ready;
const header: Header = { hash: nyataHash(), blocks: [], figures: {} };
const chunks: Uint8Array[] = [];
let total = 0;

for (const [name, figure] of Object.entries(NYATA)) {
  const start = Date.now();
  const geo = reorder(bake(figure.layers, figure.eyes, MeshoptSimplifier, { budget: figure.budget }));
  header.blocks.push({ name, vertices: geo.positions.length / 3, triangles: geo.indices.length / 3 });
  chunks.push(...encode(geo));
  header.figures[name] = {
    neck: figure.neck, shoulder: figure.shoulder, hip: figure.hip, eyes: figure.eyes[0]?.at[1] ?? figure.neck + 0.12,
    height: figure.height, scale: figure.scale, gait: figure.gait, flames: [],
  };
  total += geo.indices.length / 3;
  console.log(name, `${geo.indices.length / 3} segitiga`, `${Date.now() - start} ms`);
}
const file = assemble(header, deflateSync(Buffer.concat(chunks), { level: 9 }));
writeFileSync(new URL("../src/ui/three/nyata/cast.bin", import.meta.url), file);
console.log(`total ${total} segitiga, cast.bin ${(file.length / 1024).toFixed(0)} KB`);
