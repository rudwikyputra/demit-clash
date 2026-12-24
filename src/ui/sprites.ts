import type { UnitKind } from "../engine/types.ts";
import { GRADIENTS, SCENERY, UNIT_ART } from "./art.gen.ts";
import { WORLD_H, WORLD_TOP, WORLD_W } from "./geometry.ts";

/** viewBox gambar karakter, dikasih ruang biar aura nggak kepotong. */
export const ART = { x: -14, y: -18, w: 228, h: 248, feet: 206 };

function svg(viewBox: string, w: number, h: number, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${w}" height="${h}"><defs>${GRADIENTS}</defs>${body}</svg>`;
}

export function dataUri(markup: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
}

/** Gambar SVG sekali ke kanvas cadangan, habis itu tinggal ditempel tiap frame. */
function raster(markup: string, w: number, h: number): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d")?.drawImage(img, 0, 0, w, h);
      resolve(canvas);
    };
    img.onerror = () => reject(new Error("gambar gagal dimuat"));
    img.src = dataUri(markup);
  });
}

export function portraitUri(kind: UnitKind): string {
  return dataUri(svg("0 0 200 220", 200, 220, UNIT_ART[kind]));
}

export interface Sprites {
  units: Record<UnitKind, HTMLCanvasElement>;
  scenery: HTMLCanvasElement;
}

export async function loadSprites(): Promise<Sprites> {
  const k = 1.5;
  const unit = (kind: UnitKind): Promise<HTMLCanvasElement> =>
    raster(svg(`${ART.x} ${ART.y} ${ART.w} ${ART.h}`, ART.w * k, ART.h * k, UNIT_ART[kind]), ART.w * k, ART.h * k);
  const scale = Math.min(2.5, Math.max(1.5, window.devicePixelRatio || 1));
  const w = Math.round(WORLD_W * scale);
  const h = Math.round(WORLD_H * scale);
  const [hansip, bocah, emak, ustaz, ronda, pocong, tuyul, kunti, gende, pocil, scenery] = await Promise.all([
    unit("hansip"), unit("bocah"), unit("emak"), unit("ustaz"), unit("ronda"),
    unit("pocong"), unit("tuyul"), unit("kunti"), unit("gende"), unit("pocil"),
    raster(svg(`0 ${WORLD_TOP} ${WORLD_W} ${WORLD_H}`, w, h, SCENERY), w, h),
  ]);
  return { units: { hansip, bocah, emak, ustaz, ronda, pocong, tuyul, kunti, gende, pocil }, scenery };
}
