/** Semua karakter gaya "nyata", plus ciri fusion, mahkota, dan atribut naik level. */
import { CAST as CLAY, CROWN } from "../clay/cast.ts";
import { REGALIA } from "../clay/regalia.ts";
import type { Figure } from "../clay/spec.ts";
import { EXTRA_CAST } from "../../adventure/cast-extra.ts";
import { BOOST_CAST, SHOOTER_CAST } from "../../adventure/cast-jauh.ts";
import { POWER_CAST } from "../../adventure/cast-power.ts";
import { BENDA } from "./cast-benda.ts";
import { HANTU } from "./cast-hantu.ts";
import { LAIN } from "./cast-lain.ts";
import { PENJAGA } from "./cast-penjaga.ts";
import { fit, slung, worn } from "./fit.ts";
import { grain, HIP, type Person, SHOULDER } from "./kit.ts";

/** satu atap buat semua karakter; jamu versi nyata dipake, bukan versi lama */
export const NYATA = { ...PENJAGA, ...HANTU, ...LAIN, ...BENDA };
export type NyataKind = keyof typeof NYATA;
const isNyata = (kind: string): kind is NyataKind => Object.hasOwn(NYATA, kind);

const SOURCE: Record<NyataKind, Figure> = { ...CLAY, ...EXTRA_CAST, ...SHOOTER_CAST, ...BOOST_CAST, ...POWER_CAST };

/** Potongan yang cuma ditempelin ke badan lain, nggak pernah tampil sendirian. */
const piece = (layers: Person["layers"]): Person => ({ neck: 1.25, shoulder: SHOULDER, hip: HIP, height: 1.5, scale: 1, gait: "jalan", budget: 1100, layers, eyes: [] });

/** ciri khas yang kebawa kalau karakter ini jadi bahan fusion */
export const GEAR: Record<string, Person> = Object.fromEntries(
  Object.keys(NYATA).filter(isNyata).map((kind) => [kind, piece(fit(SOURCE[kind].gear, slung, { sat: 0.82, light: 0.82, tone: grain(0.25, 55) }))]),
);

export const EXTRAS: Record<string, Person> = Object.fromEntries(
  [["crown", CROWN] as const, ...Object.entries(REGALIA)].map(([name, f]) => [name, piece(fit(f.gear, worn(), { sat: 0.95, light: 0.92, tone: grain(0.2, 55) }))]),
);
