/** Contoh satu adegan mode Normal dengan gaya baru: penjaga di kiri, hantu datang dari kanan. */
import {
  Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene, Vector3,
} from "three";
import type { Side } from "../../engine/types.ts";
import { xOf, YARD, zOf } from "../adventure/place.ts";
import type { NyataKind } from "../three/nyata/cast.ts";
import { buildKampung } from "./kampung.ts";
import { drawTags, type Tag, vignette } from "./labels.ts";
import { createStock, type Unit } from "./units.ts";

const PI = Math.PI;
/** badan serong ke kamera, biar mukanya keliatan */
const TURN = 0.72;

interface Placed {
  kind: NyataKind;
  col: number;
  row: number;
  name: string;
  level: number;
  hp: number;
  energy: number;
}

const GUARDS: readonly Placed[] = [
  { kind: "bocah", col: 0, row: 1, name: "Bocah Ketapel", level: 2, hp: 0.8, energy: 0.35 },
  { kind: "jamu", col: 0, row: 3, name: "Mbok Jamu", level: 1, hp: 0.85, energy: 0.5 },
  { kind: "ustaz", col: 1, row: 4, name: "Ustaz", level: 1, hp: 0.7, energy: 0.45 },
  { kind: "hansip", col: 3, row: 1, name: "Hansip", level: 2, hp: 0.75, energy: 0.3 },
  { kind: "emak", col: 2, row: 2, name: "Emak Sapu", level: 1, hp: 0.9, energy: 0.6 },
  { kind: "silat", col: 3, row: 3, name: "Pendekar Silat", level: 1, hp: 0.65, energy: 0.3 },
];
const RAIDERS: readonly Placed[] = [
  { kind: "pocong", col: 5.6, row: 0.4, name: "Pocong", level: 1, hp: 0.7, energy: 0.45 },
  { kind: "kunti", col: 6, row: 3, name: "Kuntilanak", level: 1, hp: 0.6, energy: 0.3 },
  { kind: "banas", col: 5, row: 2, name: "Banaspati", level: 1, hp: 0.75, energy: 0.55 },
  { kind: "tuyul", col: 5, row: 4, name: "Tuyul", level: 1, hp: 0.5, energy: 0.8 },
  { kind: "gende", col: 7.6, row: 2, name: "Genderuwo", level: 1, hp: 0.95, energy: 0.2 },
];

export interface Sample {
  scene: Scene;
  camera: PerspectiveCamera;
  resize(width: number, height: number): void;
  tick(now: number): void;
  /** vignette plus tulisan di atas bidak */
  overlay(c: CanvasRenderingContext2D, width: number, height: number): void;
}

export function createSample(): Sample {
  const scene = new Scene();
  scene.background = new Color("#111a30");
  scene.fog = new Fog("#131e38", 22, 40);
  scene.userData["sky"] = { above: new Color("#6a80c8"), below: new Color("#5a3a26"), sun: new Color("#ffd8a8") };
  const hemi = new HemisphereLight("#a4bcff", "#7a5844", 2.9);
  // sinar utama dari obor (anget), sinar bulan dari belakang (dingin)
  const key = new DirectionalLight("#ffe6cc", 3.5);
  key.position.set(-4, 8, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536);
  Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 30 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  const moon = new DirectionalLight("#86a8ff", 1.7);
  moon.position.set(5, 6, -7);
  const kampung = buildKampung();
  scene.add(hemi, key, key.target, moon, moon.target, kampung.root);

  const stock = createStock();
  const placed: { unit: Unit; spec: Placed }[] = [];
  const add = (spec: Placed, side: Side): void => {
    const unit = stock.unit(spec.kind, side);
    unit.root.position.set(xOf(spec.col), 0, zOf(spec.row));
    const facing = side === "penjaga" ? 1 : -1;
    unit.body.rotation.y = facing * (PI / 2 - TURN);
    scene.add(unit.root);
    placed.push({ unit, spec });
  };
  for (const g of GUARDS) add(g, "penjaga");
  for (const r of RAIDERS) add(r, "hantu");

  const camera = new PerspectiveCamera(29, 16 / 9, 0.5, 80);
  let w = 1600;
  let h = 900;
  const resize = (width: number, height: number): void => {
    w = width;
    h = height;
    camera.aspect = width / height;
    // lapangan harus muat: makin kotak layarnya, kameranya mundur
    const tilt = (40 * PI) / 180;
    const half = Math.tan((camera.fov * PI) / 360);
    const distance = Math.max((YARD.x + 1.55) / (half * camera.aspect), (YARD.z + 1.05) / half);
    camera.position.set(0, Math.sin(tilt) * distance + 0.45, Math.cos(tilt) * distance - 0.45);
    camera.lookAt(0, 0.45, -0.45);
    camera.updateProjectionMatrix();
    if (scene.fog instanceof Fog) {
      scene.fog.near = distance + 3.5;
      scene.fog.far = distance + 17;
    }
  };
  resize(w, h);
  const units = placed.map((p) => p.unit);
  const v = new Vector3();

  return {
    scene,
    camera,
    resize,
    tick(now) {
      kampung.tick(now);
      stock.tick(units, now);
    },
    overlay(c, width, height) {
      vignette(c, width, height);
      camera.updateMatrixWorld();
      const tags: Tag[] = placed.map(({ unit, spec }) => {
        v.set(unit.root.position.x, unit.height + unit.body.position.y, unit.root.position.z).project(camera);
        return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height, name: spec.name, level: spec.level, hp: spec.hp, energy: spec.energy, side: unit.side };
      });
      drawTags(c, tags, height / 900);
    },
  };
}
