/** Semua 32 karakter, plus mahkota buat fusion kembar. */
import type { UnitKind } from "../../../engine/types.ts";
import { GAIB } from "./cast-gaib.ts";
import { EROPA } from "./cast-eropa.ts";
import { JEPANG } from "./cast-jepang.ts";
import { KAMPUNG } from "./cast-kampung.ts";
import { figure } from "./kit.ts";
import { mahkota } from "./props.ts";
import type { Figure } from "./spec.ts";

export const CAST: Record<UnitKind, Figure> = { ...KAMPUNG, ...GAIB, ...JEPANG, ...EROPA };
export const CROWN: Figure = figure({ layers: [], gear: [mahkota()] });
