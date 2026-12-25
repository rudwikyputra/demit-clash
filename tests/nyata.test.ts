import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { inflateSync } from "node:zlib";
import { open } from "../src/ui/three/clay/format.ts";
import { NYATA } from "../src/ui/three/nyata/cast.ts";
import { nyataHash } from "../src/ui/three/nyata/hash.ts";

const file = readFileSync(new URL("../src/ui/three/nyata/cast.bin", import.meta.url));
const { header, geos } = open(new Uint8Array(file), (data) => new Uint8Array(inflateSync(data)));

test("cast.bin gaya nyata nggak ketinggalan dari rancangannya", () => {
  assert.equal(header.hash, nyataHash(), "jalanin: npm run bake:nyata");
});

test("sebelas karakter gaya nyata ada semua dan masih enteng buat HP", () => {
  for (const name of Object.keys(NYATA)) {
    const geo = geos.get(name);
    assert.ok(geo, name);
    assert.ok(geo.indices.length / 3 > 3000 && geo.indices.length / 3 <= 18000, `${name}: ${geo.indices.length / 3} segitiga`);
  }
});
