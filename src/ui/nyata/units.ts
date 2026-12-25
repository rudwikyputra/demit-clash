/** Bidak gaya "nyata": bangun dari model panggang, kasih lingkaran pijakan, dan gerak santai. */
import {
  AdditiveBlending, type Bone, CircleGeometry, Group, Mesh, MeshBasicMaterial, type MeshStandardMaterial, PlaneGeometry, Sprite, SpriteMaterial,
} from "three";
import type { Side } from "../../engine/types.ts";
import { clayMaterial } from "../three/clay/material.ts";
import { buildClay } from "../three/clay/rig.ts";
import type { NyataKind } from "../three/nyata/cast.ts";
import "../three/nyata/load.ts";
import { flameTexture, glowTexture, ringTexture } from "./textures.ts";

export interface Unit {
  kind: NyataKind;
  root: Group;
  /** badan yang boleh digeser naik turun tanpa mindahin lingkaran */
  body: Group;
  bones: Record<string, Bone>;
  side: Side;
  /** tinggi kepala di dunia, buat naruh tulisan */
  height: number;
  phase: number;
  flames: { sprite: Sprite; size: number; seed: number }[];
  float: boolean;
  hop: boolean;
}

const HEIGHT: Record<NyataKind, number> = {
  hansip: 1.55, bocah: 1.2, jamu: 1.5, emak: 1.52, silat: 1.56, ustaz: 1.57, pocong: 1.68, kunti: 1.6, banas: 1.66, tuyul: 1.08, gende: 2.2,
};

/** ukuran bidak di lapangan */
const SIZE = 1.13;

export interface Stock {
  unit(kind: NyataKind, side: Side, ring?: boolean): Unit;
  tick(units: readonly Unit[], now: number): void;
}

export function createStock(): Stock {
  const skins: Record<Side, MeshStandardMaterial> = { penjaga: clayMaterial("#ffb36a", 0.45), hantu: clayMaterial("#a0a8ff", 0.5) };
  // bulu gelap gampang kebiruan kalau lampu tepinya dingin
  const furry = clayMaterial("#ff9a5a", 0.4);
  const ringMap = ringTexture();
  const soft = glowTexture();
  const fire = flameTexture();
  const flat = new PlaneGeometry(1, 1);
  const disc = new CircleGeometry(0.5, 24);
  let count = 0;

  const sprite = (map: typeof soft, color: string, opacity: number): Sprite =>
    new Sprite(new SpriteMaterial({ map, color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false }));

  return {
    unit(kind, side, ring = true) {
      const built = buildClay(kind, [], kind === "gende" ? furry : skins[side], null, "nyata");
      const root = new Group();
      const body = new Group();
      built.root.scale.setScalar(built.meta.scale * SIZE);
      body.add(built.root);
      root.add(body);
      const wide = kind === "gende" ? 1.45 : kind === "tuyul" || kind === "bocah" ? 0.85 : 1;
      if (ring) {
        const shadow = new Mesh(disc, new MeshBasicMaterial({ map: soft, color: "#05030a", transparent: true, opacity: 0.8, depthWrite: false }));
        shadow.rotation.x = -Math.PI / 2;
        shadow.scale.set(0.95 * wide, 0.7 * wide, 1);
        shadow.position.y = 0.016;
        const circle = new Mesh(flat, new MeshBasicMaterial({ map: ringMap, color: side === "penjaga" ? "#ffc23c" : "#a060ff", transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false }));
        circle.rotation.x = -Math.PI / 2;
        circle.scale.set(1.06 * wide, 1.06 * wide, 1);
        circle.position.y = 0.022;
        root.add(shadow, circle);
      }
      const flames: Unit["flames"] = [];
      if (kind === "banas") {
        const spots = [[0, 1.5, -0.06, 0.82], [-0.17, 1.4, -0.1, 0.56], [0.17, 1.4, -0.1, 0.56], [-0.36, 1.1, -0.06, 0.5], [0.36, 1.1, -0.06, 0.5], [0, 0.55, -0.05, 0.62], [0.02, 0.24, 0, 0.44]] as const;
        for (const [x, y, z, size] of spots) {
          const f = sprite(fire, "#ffffff", 0.75);
          f.center.set(0.5, 0.2);
          f.position.set(x, y, z);
          flames.push({ sprite: f, size, seed: flames.length * 1.7 });
          body.add(f);
        }
        const aura = sprite(soft, "#ff6a14", 0.4);
        aura.position.set(0, 0.95, -0.1);
        aura.scale.set(1.7, 1.9, 1);
        body.add(aura);
      }
      if (kind === "kunti") {
        const aura = sprite(soft, "#7a8cff", 0.2);
        aura.position.set(0, 0.8, -0.2);
        aura.scale.set(1.3, 2, 1);
        body.add(aura);
      }
      return { kind, root, body, bones: built.bones, side, height: HEIGHT[kind] * SIZE, phase: count++ * 1.9, flames, float: built.meta.gait === "melayang", hop: built.meta.gait === "loncat" };
    },

    tick(units, now) {
      for (const u of units) {
        const t = now + u.phase;
        const breathe = Math.sin(t * 2.2);
        const set = (name: string, x: number, y: number, z: number): void => void u.bones[name]?.rotation.set(x, y, z);
        u.body.position.y = u.float ? 0.14 + Math.sin(t * 1.7) * 0.07 : u.hop ? Math.max(0, Math.sin(t * 2.6)) ** 2 * 0.14 : 0;
        u.body.scale.y = 1 + breathe * 0.008;
        set("body", u.kind === "gende" ? 0.08 + breathe * 0.02 : 0, Math.sin(t * 0.9) * 0.04, u.float ? Math.sin(t * 1.3) * 0.05 : 0);
        set("head", breathe * 0.015, Math.sin(t * 0.63) * 0.14, Math.sin(t * 1.1) * 0.02);
        set("armL", breathe * 0.03, 0, -0.02 - breathe * 0.015);
        set("armR", -breathe * 0.03, 0, 0.02 + breathe * 0.015);
        for (const f of u.flames) {
          const k = Math.sin(now * 9 + f.seed * 3);
          f.sprite.scale.set(f.size * (0.75 + k * 0.07), f.size * (1.15 + Math.sin(now * 12 + f.seed) * 0.2), 1);
          f.sprite.material.rotation = k * 0.12;
        }
      }
    },
  };
}
