// Bungkus game jadi satu file HTML di dist/index.html.
// PREVIEW=1: halaman pratinjau di dist/pratinjau.html, semua level adventure boleh dibuka.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { build } from "esbuild";

const preview = process.env.PREVIEW === "1";
const output = preview ? "dist/pratinjau.html" : "dist/index.html";
const result = await build({
  entryPoints: ["src/ui/main.ts"],
  bundle: true,
  format: "iife",
  target: "es2020",
  charset: "utf8",
  minify: true,
  loader: { ".bin": "binary", ".css": "text", ".webp": "dataurl" },
  define: { __PREVIEW__: String(preview) },
  write: false,
});
const script = result.outputFiles[0].text.replaceAll("</script", "<\\/script");
let page = readFileSync("src/ui/index.html", "utf8");
if (preview) {
  page = page
    .replace(/<title>.*<\/title>/, "<title>Demit Clash: pratinjau adventure</title>")
    .replace(/(name="claude:search" content=")[^"]*/, "$1Pratinjau mode adventure Demit Clash: jaga markas di lima baris, kumpulin power, taruh dan gabungin karakter, tahan serangan sampai bos. Bisa jadi penjaga atau hantu, 60 level di tiga dunia.");
}
const picture = (name) => readFileSync(`src/ui/brand/${name}`).toString("base64");
const html = page
  .replace("__LOGO__", () => picture("logo.webp"))
  .replace("__IKON__", () => picture("ikon.png"))
  .replace("/*SCRIPT*/", () => script);
mkdirSync("dist", { recursive: true });
writeFileSync(output, html);
console.log(`${output} ${(html.length / 1024).toFixed(0)} KB`);
