/** Halaman contoh gaya baru: splash, lobi, dan satu adegan mode Normal. Belum nyambung ke game. */
import { Material, Mesh, NeutralToneMapping, PCFShadowMap, WebGLRenderer } from "three";
import { createSample } from "../nyata/scene.ts";
import { createTitle } from "../nyata/title.ts";
import { drawTitle } from "../nyata/title-art.ts";

type View = "splash" | "lobi" | "main";
const viewOf = (name: string | null): View => (name === "lobi" || name === "main" ? name : "splash");

function el(id: string): HTMLElement {
  const found = document.getElementById(id);
  if (!found) throw new Error(`elemen ${id} nggak ada`);
  return found;
}

function canvas(id: string): HTMLCanvasElement {
  const found = el(id);
  if (!(found instanceof HTMLCanvasElement)) throw new Error(`${id} bukan kanvas`);
  return found;
}

function start(): void {
  const wrap = el("wrap");
  const gl = canvas("field");
  const labels = canvas("labels");
  const ctx = labels.getContext("2d");
  if (!ctx) throw new Error("kanvas nggak didukung");
  const renderer = new WebGLRenderer({ canvas: gl, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.08;

  const sample = createSample();
  const title = createTitle();
  let view: View = "splash";
  let saver = false;
  let width = 1;
  let height = 1;
  let sharp = 1;
  let drawn = 0;
  let frames = 0;
  let since = performance.now();

  /** HP tegak: seluruh halaman diputar, kayak game-nya. */
  const resize = (): void => {
    const tall = window.innerHeight > window.innerWidth;
    width = tall ? window.innerHeight : window.innerWidth;
    height = tall ? window.innerWidth : window.innerHeight;
    wrap.style.width = `${width}px`;
    wrap.style.height = `${height}px`;
    wrap.style.transform = tall ? `translateX(${window.innerWidth}px) rotate(90deg)` : "none";
    const dpr = window.devicePixelRatio || 1;
    renderer.setPixelRatio(saver ? Math.min(1, dpr) : Math.min(1.75, dpr));
    renderer.setSize(width, height, false);
    sharp = Math.min(2, dpr);
    labels.width = Math.round(width * sharp);
    labels.height = Math.round(height * sharp);
    sample.resize(width, height);
    title.resize(width, height);
    drawn = 0;
  };

  const show = (next: View): void => {
    view = next;
    drawn = 0;
    for (const b of el("tabs").querySelectorAll("button[data-view]")) b.setAttribute("aria-pressed", String(b.getAttribute("data-view") === next));
  };
  for (const b of el("tabs").querySelectorAll("button[data-view]")) b.addEventListener("click", () => show(viewOf(b.getAttribute("data-view"))));
  el("hemat").addEventListener("click", () => {
    saver = !saver;
    el("hemat").setAttribute("aria-pressed", String(saver));
    renderer.shadowMap.enabled = !saver;
    for (const scene of [sample.scene, title.scene]) {
      scene.traverse((o) => {
        if (o instanceof Mesh && o.material instanceof Material) o.material.needsUpdate = true;
      });
    }
    resize();
  });
  // ketuk di mana aja: splash ke lobi, lobi ke adegan main
  labels.addEventListener("click", () => {
    if (view === "splash") show("lobi");
    else if (view === "lobi") show("main");
  });

  const frame = (ms: number): void => {
    const now = ms / 1000;
    const current = view === "main" ? sample : title;
    current.tick(now);
    renderer.render(current.scene, current.camera);
    // tulisan judul mahal digambarnya, jadi cukup belasan kali sedetik
    if (ms - drawn > (view === "main" ? 30 : 90)) {
      drawn = ms;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, labels.width, labels.height);
      ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
      if (view === "main") sample.overlay(ctx, width, height);
      else drawTitle(ctx, width, height, now, view);
    }
    frames++;
    if (ms - since > 700) {
      el("stat").textContent = `${Math.round((frames * 1000) / (ms - since))} fps · ${Math.round(renderer.info.render.triangles / 1000)}rb segitiga`;
      frames = 0;
      since = ms;
    }
    requestAnimationFrame(frame);
  };
  window.addEventListener("resize", resize);
  resize();
  void document.fonts.load('40px "Lilita One"').then(() => (drawn = 0));
  requestAnimationFrame(frame);
}

try {
  start();
} catch (error) {
  console.error(error);
  el("gagal").hidden = false;
}
