// Halaman contoh gaya baru: dist/nyata.html. FONTS=folder berisi LilitaOne.ttf dan Fredoka-600.ttf buat nempelin hurufnya.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { build } from "esbuild";

// halaman contoh cuma pake model "nyata"; dua file model lama dikosongin biar unduhannya kecil
const skipOld = {
  name: "lewati-model-lama",
  setup: (b) => b.onLoad({ filter: /(clay[\\/]cast|cast-ringan)\.bin$/ }, (a) => (a.path.includes("nyata") ? undefined : { contents: "export default new Uint8Array();", loader: "js" })),
};
const result = await build({
  plugins: [skipOld],
  entryPoints: ["src/ui/preview/nyata.ts"],
  bundle: true,
  format: "iife",
  target: "es2020",
  charset: "utf8",
  loader: { ".bin": "binary" },
  minify: true,
  write: false,
});
const script = result.outputFiles[0].text.replaceAll("</script", "<\\/script");
const fonts = process.env.FONTS
  ? [["Lilita One", 400, "LilitaOne.ttf"], ["Fredoka", 600, "Fredoka-600.ttf"]]
      .map(([family, weight, file]) => `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/ttf;base64,${readFileSync(join(process.env.FONTS, file)).toString("base64")})}`)
      .join("\n")
  : "";
const html = readFileSync("src/ui/preview/nyata.html", "utf8").replace("/*FONTS*/", () => fonts).replace("/*SCRIPT*/", () => script);
mkdirSync("dist", { recursive: true });
writeFileSync("dist/nyata.html", html);
console.log(`dist/nyata.html ${(html.length / 1024).toFixed(0)} KB`);
