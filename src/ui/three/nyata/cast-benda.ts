/**
 * Hewan, jebakan, dan benda penguat: bentuk lamanya dipake lagi (ukurannya di lapangan tetep),
 * dikasih tekstur, warna yang lebih kalem, bulu berumbai, dan mata yang lebih kecil.
 */
import { EXTRA_CAST } from "../../adventure/cast-extra.ts";
import { BOOST_CAST } from "../../adventure/cast-jauh.ts";
import type { Figure } from "../clay/spec.ts";
import { fit, fitEyes, move, uniform, UNIFORM } from "./fit.ts";
import { grain, type Person, type Tone } from "./kit.ts";

function remake(f: Figure, o: { tone?: Tone; fur?: boolean; budget?: number } = {}): Person {
  const a = uniform("body");
  return {
    neck: f.neck * UNIFORM, shoulder: move(f.shoulder, a), hip: move(f.hip, a), height: f.height * UNIFORM, scale: f.scale, gait: f.gait, budget: o.budget ?? 6000,
    ...(f.flames ? { flames: f.flames.map((x) => ({ ...x, at: move(x.at, a), size: x.size * UNIFORM })) } : {}),
    layers: fit(f.layers, uniform, { sat: 0.82, light: 0.74, tone: o.tone ?? grain(0.45, 46), fur: o.fur ?? false }),
    eyes: fitEyes(f.eyes, uniform, 0.95),
  };
}

export const BENDA = {
  maung: remake(EXTRA_CAST.maung, { fur: true, tone: grain(0.55, 70), budget: 9000 }),
  buaya: remake(EXTRA_CAST.buaya, { tone: grain(0.6, 55), budget: 8500 }),
  naga: remake(EXTRA_CAST.naga, { tone: grain(0.55, 55), budget: 9000 }),
  siluman: remake(EXTRA_CAST.siluman, { tone: grain(0.55, 55), budget: 9000 }),
  pisang: remake(EXTRA_CAST.pisang, { budget: 2500 }),
  mercon: remake(EXTRA_CAST.mercon, { budget: 3500 }),
  akar: remake(EXTRA_CAST.akar, { tone: grain(0.6, 40), budget: 3500 }),
  kubur: remake(EXTRA_CAST.kubur, { tone: grain(0.55, 40), budget: 4000 }),
  obor: remake(BOOST_CAST.obor, { budget: 4000 }),
  gong: remake(BOOST_CAST.gong, { budget: 4000 }),
  menyan: remake(BOOST_CAST.menyan, { budget: 4500 }),
  cermin: remake(BOOST_CAST.cermin, { budget: 4000 }),
};
