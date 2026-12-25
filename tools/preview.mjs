// Halaman pratinjau tampilan (tanpa menu, toko, atau simpanan): dist/preview.html.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { build } from "esbuild";

const result = await build({
  entryPoints: ["src/ui/preview/main.ts"],
  bundle: true,
  format: "iife",
  target: "es2020",
  charset: "utf8",
  loader: { ".bin": "binary" },
  minify: true,
  write: false,
});
const script = result.outputFiles[0].text.replaceAll("</script", "<\\/script");
const html = readFileSync("src/ui/preview/index.html", "utf8").replace("/*SCRIPT*/", () => script);
mkdirSync("dist", { recursive: true });
writeFileSync("dist/preview.html", html);
console.log(`dist/preview.html ${(html.length / 1024).toFixed(0)} KB`);
