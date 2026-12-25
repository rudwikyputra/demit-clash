/** Sidik jari rancangan "nyata", buat ngecek cast.bin nggak ketinggalan. */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";

export function nyataHash(): string {
  const folder = new URL("./", import.meta.url);
  const hash = createHash("sha256");
  for (const name of readdirSync(folder).filter((n) => n.endsWith(".ts") && n !== "load.ts").sort()) {
    hash.update(name).update(readFileSync(new URL(name, folder)));
  }
  return hash.digest("hex").slice(0, 16);
}
