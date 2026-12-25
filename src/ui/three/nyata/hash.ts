/** Sidik jari semua rancangan, buat ngecek cast.bin nggak ketinggalan (kalau beda: npm run bake). */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";

/** pembangun bidak di game; ngubahnya nggak bikin model basi */
const RUNTIME = ["rig.ts", "material.ts", "trim.ts"];

export function castHash(): string {
  const hash = createHash("sha256");
  const add = (folder: string, keep: (name: string) => boolean): void => {
    const url = new URL(folder, import.meta.url);
    for (const name of readdirSync(url).filter((n) => n.endsWith(".ts") && keep(n)).sort()) hash.update(name).update(readFileSync(new URL(name, url)));
  };
  add("./", () => true);
  add("../clay/", (n) => !RUNTIME.includes(n));
  add("../../adventure/", (n) => n.startsWith("cast-"));
  return hash.digest("hex").slice(0, 16);
}
