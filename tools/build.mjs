// Bungkus game jadi satu file HTML di dist/index.html.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { build } from "esbuild";

const result = await build({
  entryPoints: ["src/ui/main.ts"],
  bundle: true,
  format: "iife",
  target: "es2020",
  charset: "utf8",
  loader: { ".mp3": "base64", ".bin": "binary" },
  write: false,
});
const script = result.outputFiles[0].text.replaceAll("</script", "<\\/script");
const picture = (name) => readFileSync(`src/ui/brand/${name}`).toString("base64");
const html = readFileSync("src/ui/index.html", "utf8")
  .replace("__LOGO__", () => picture("logo.webp"))
  .replace("__IKON__", () => picture("ikon.png"))
  .replace("/*SCRIPT*/", () => script);
mkdirSync("dist", { recursive: true });
writeFileSync("dist/index.html", html);
console.log(`dist/index.html ${(html.length / 1024).toFixed(0)} KB`);
