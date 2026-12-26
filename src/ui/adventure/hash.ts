/** Sidik jari rancangan karakter versi ringan, buat ngecek cast-ringan.bin nggak ketinggalan. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { sourceHash } from "../three/clay/hash.ts";

export function lightHash(): string {
  return createHash("sha256").update(sourceHash()).update(readFileSync(new URL("./cast-power.ts", import.meta.url))).update(readFileSync(new URL("./cast-extra.ts", import.meta.url))).update(readFileSync(new URL("./cast-jauh.ts", import.meta.url))).update(readFileSync(new URL("./cast-baru.ts", import.meta.url))).update(readFileSync(new URL("../three/clay/aspects.ts", import.meta.url))).digest("hex").slice(0, 16);
}
