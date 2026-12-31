/** Warna, angka tampilan, dan bentuk data yang dipake panggung kartun. */
import type { BoostKind, GuardKind } from "../../engine/adventure/guards.ts";
import type { BlastKind } from "../../engine/adventure/blasts.ts";
import type { ReactionId } from "../../engine/adventure/recipes.ts";
import type { Side } from "../../engine/types.ts";
import type { Melee } from "../three/fx.ts";

/** kanvas tempat gambar, punya panggung utama */
export interface Loan {
  host: HTMLElement;
  gl: HTMLCanvasElement;
  labels: HTMLCanvasElement;
}

export const POWER_COLOR: Record<Side, string> = { penjaga: "#ffc93c", hantu: "#b98aff" };

export type Quality = "tinggi" | "hemat";
export type MarkTone = "boleh" | "fusion" | "tolak" | "angkat" | "jangkauan";
export interface Mark {
  col: number;
  row: number;
  tone: MarkTone;
  /** ramalan hasil fusion di petak ini */
  label?: { text: string; fresh: boolean };
}

export const MARK: Record<MarkTone, [string, number]> = {
  boleh: ["#eafff2", 0.3], fusion: ["#ffd34d", 0.6], tolak: ["#ff5d5d", 0.34], angkat: ["#6fd8ff", 0.5], jangkauan: ["#ffffff", 0.12],
};
export const FUSION_COLOR: Record<Side, string> = { hantu: "#c07bff", penjaga: "#ffd34d" };
/** warna permata di kaki dan serangan tiap tingkat evolusi */
export const TIER_COLOR: Record<Side, readonly [string, string, string, string]> = {
  penjaga: ["#fff0b0", "#ffd34d", "#ff9a2a", "#ff4f3a"], hantu: ["#e6d0ff", "#c07bff", "#5dffd0", "#ff5fd0"],
};
export const THRUST: Partial<Record<GuardKind, string>> = { tombak: "#ffe9b0", leak: "#ff4f5a", bedug: "#ffd34d", suster: "#8fe8ff" };

/** teks yang nongol pas reaksinya nyala; yang nyala terus-terusan nggak ditulis */
export const REACT_WORD: Partial<Record<ReactionId, string>> = { kejut: "KRAK!", beku: "beku!", petir: "bzzt!", bongkah: "BUGH!", pasir: "wusss!", "arwah-api": "DUAR!" };
export const REACT_COLOR: Record<ReactionId, string> = {
  uap: "#e8f2ff", kejut: "#ffffff", "badai-api": "#ff8a2f", lahar: "#ff6a1a", "arwah-api": "#d08bff", beku: "#a8f0ff", petir: "#bfe4ff", lumpur: "#a8834f",
  berkah: "#8dffd0", "badai-salju": "#dff8ff", bongkah: "#a8f0ff", rapuh: "#b06aff", pasir: "#e8c98a", gema: "#c8ffb0", batu: "#d9c3a0",
};
export const BLAST_COLOR: Record<BlastKind, string> = {
  sapu: "#ffe27a", laser: "#ff5fd0", bakar: "#ff8a2f", beku: "#a8f0ff", petir: "#fff08a", ombak: "#5fc4ff", meteor: "#ffb347", gempa: "#e8c98a", arwah: "#d9b8ff", nuklir: "#ff5a3a",
};
export const BOOST_COLOR: Record<BoostKind, string> = { obor: "#ff7a1f", gong: "#ffd34d", menyan: "#7dff6a", cermin: "#7fe8ff" };

export const DEATH_SECONDS = 0.8;

/** Karakter yang lagi ditarik: ngikutin jari, atau diem di tengah petak yang ditunjuk. */
export interface Ghost {
  kind: GuardKind;
  x: number;
  z: number;
  /** lagi ditarik, jadi harus nempel sama jari */
  held: boolean;
  /** boleh ditaruh di situ */
  fits: boolean;
}

export const MELEE: Partial<Record<GuardKind, Melee>> = {
  samurai: "tebas", ninja: "tebas", ksatria: "tebas", gende: "cakar", babi: "cakar", vampir: "cakar", serigala: "cakar", sundel: "cakar",
  maung: "cakar", buaya: "cakar", celeng: "cakar", kebo: "gebuk", hansip: "gebuk", sumo: "gebuk", oni: "gebuk", pocong: "gebuk",
};
