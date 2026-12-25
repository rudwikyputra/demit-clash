/** Sidik jari sumber rancangan, buat ngecek cast.bin nggak ketinggalan. */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";

export function sourceHash(): string {
  const folder = new URL("./", import.meta.url);
  const hash = createHash("sha256");
  for (const name of readdirSync(folder).filter((n) => n.endsWith(".ts") && n !== "rig.ts" && n !== "material.ts").sort()) {
    hash.update(name).update(readFileSync(new URL(name, folder)));
  }
  return hash.digest("hex").slice(0, 16);
}
