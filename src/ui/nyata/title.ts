/**
 * Layar pembuka dan lobi: diorama kampung lawan kuburan di bawah bulan, pakai model yang sama
 * kayak di lapangan. Tulisan dan tombolnya digambar terpisah di kanvas 2D (`title-art.ts`).
 */
import {
  CanvasTexture, Color, CylinderGeometry, DirectionalLight, Fog, Group, HemisphereLight, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, PointLight, Scene, Sprite, SpriteMaterial, SRGBColorSpace,
} from "three";
import type { Side } from "../../engine/types.ts";
import type { NyataKind } from "../three/nyata/cast.ts";
import {
  banana, BUSH, buildTorches, createKit, deadTree, fence, foliage, FOREST, glow, grave, house, jar, type Kit, lampGlows, lantern, pool, tuft,
} from "./kampung.ts";
import { fieldTexture, glowTexture, landTexture, mistTexture } from "./textures.ts";
import { createStock, type Unit } from "./units.ts";

const PI = Math.PI;

interface Actor {
  kind: NyataKind;
  side: Side;
  x: number;
  y: number;
  z: number;
  turn: number;
  size: number;
}

const ACTORS: readonly Actor[] = [
  { kind: "hansip", side: "penjaga", x: -3.4, y: 0, z: 0.3, turn: 0.55, size: 1.02 },
  { kind: "emak", side: "penjaga", x: -3.0, y: 0, z: -0.95, turn: 0.45, size: 1.05 },
  { kind: "silat", side: "penjaga", x: -2.3, y: 0, z: -0.25, turn: 0.45, size: 1.0 },
  { kind: "bocah", side: "penjaga", x: -2.35, y: 0, z: 1.2, turn: 1.25, size: 1.05 },
  { kind: "gende", side: "hantu", x: 3.35, y: 0, z: -1.3, turn: -0.5, size: 1.08 },
  { kind: "kunti", side: "hantu", x: 2.55, y: 0.08, z: 0.4, turn: -0.5, size: 1.05 },
  { kind: "pocong", side: "hantu", x: 3.55, y: 0, z: 0.7, turn: -0.4, size: 1.0 },
  { kind: "banas", side: "hantu", x: 2.2, y: 1.45, z: -0.5, turn: -0.35, size: 0.82 },
  { kind: "tuyul", side: "hantu", x: 2.0, y: 0, z: 1.35, turn: -0.65, size: 0.95 },
];

export interface Title {
  scene: Scene;
  camera: PerspectiveCamera;
  resize(width: number, height: number): void;
  tick(now: number): void;
}

/** Langit malam: biru tua ke kehijauan di kaki langit. */
function skyTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("kanvas nggak didukung");
  const g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#0b1230");
  g.addColorStop(0.55, "#1c2c58");
  g.addColorStop(0.85, "#2c4a6a");
  g.addColorStop(1, "#1a2a3a");
  c.fillStyle = g;
  c.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 160; i++) {
    const x = (i * 197.3) % 512;
    const y = (i * 83.7) % 150;
    c.fillStyle = `rgba(220,230,255,${0.25 + ((i * 7) % 10) / 20})`;
    c.fillRect(x, y, i % 11 ? 1 : 2, i % 11 ? 1 : 2);
  }
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function moonTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("kanvas nggak didukung");
  c.fillStyle = "#e8f0ff";
  c.beginPath();
  c.arc(128, 128, 120, 0, PI * 2);
  c.fill();
  for (let i = 0; i < 60; i++) {
    const a = i * 2.4;
    const r = Math.sqrt((i + 0.5) / 60) * 104;
    c.fillStyle = `rgba(120,140,180,${0.08 + (i % 5) * 0.035})`;
    c.beginPath();
    c.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 4 + ((i * 13) % 19), 0, PI * 2);
    c.fill();
  }
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Beringin tua: batang banyak, akar gantung, tajuk lebar. */
function banyan(k: Kit): void {
  const { wood, rnd } = k;
  for (const [x, z, r] of [[0, 0, 0.42], [-0.36, 0.2, 0.2], [0.4, 0.15, 0.22], [0.12, 0.38, 0.14]] as const) wood.add(new CylinderGeometry(r * 0.62, r, 4, 8), { c: "#3a2c2a", at: [x, 2, z], rot: [z * 0.1, 0, -x * 0.12] });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) wood.add(new CylinderGeometry(0.06, 0.13, 1.9, 6), { c: "#342826", at: [s * (0.7 + i * 0.3), 2.7 + i * 0.35, 0.05 * i], rot: [0, 0, -s * (0.9 + i * 0.12)] });
  for (let i = 0; i < 34; i++) {
    const x = (rnd() - 0.5) * 4.2;
    const length = 0.7 + rnd() * 1.7;
    wood.add(new CylinderGeometry(0.008, 0.016, length, 4), { c: "#4a3a30", at: [x, 3.6 - length / 2, 0.2 + rnd() * 0.5], rot: [0, 0, (rnd() - 0.5) * 0.12], ground: 0 });
  }
  for (const [x, y, rx] of [[-1.6, 3.7, 1.2], [0, 4.1, 1.5], [1.5, 3.8, 1.3], [2.6, 3.3, 0.8]] as const) foliage(k, x, y, 0, rx, 0.75, 60, 0.8, FOREST);
}

/** Serumpun bambu. */
function bambooClump(k: Kit): void {
  const { plain, rnd } = k;
  for (let i = 0; i < 7; i++) {
    const x = (rnd() - 0.5) * 0.9;
    const z = (rnd() - 0.5) * 0.5;
    const lean = (rnd() - 0.5) * 0.14;
    const tall = 3.4 + rnd();
    plain.add(new CylinderGeometry(0.045, 0.06, tall, 7), { c: rnd() < 0.5 ? "#5e7430" : "#6e8038", at: [x - Math.sin(lean) * tall * 0.5, tall / 2, z], rot: [0, 0, lean] });
    for (let y = 0.35; y < tall; y += 0.5) plain.add(new CylinderGeometry(0.064, 0.064, 0.03, 7), { c: "#39461e", at: [x - Math.sin(lean) * y, y, z], rot: [0, 0, lean], ground: 0 });
  }
  foliage(k, 0, 3.3, 0, 0.9, 0.7, 34, 0.55, BUSH);
}

export function createTitle(): Title {
  const scene = new Scene();
  scene.background = new Color("#0b1230");
  scene.fog = new Fog("#1a2a48", 11, 28);
  scene.userData["sky"] = { above: new Color("#6a80c8"), below: new Color("#4a3426"), sun: new Color("#ffd8a8") };
  const hemi = new HemisphereLight("#9ab4ff", "#6a4a38", 2.3);
  const key = new DirectionalLight("#ffdcb4", 3.0);
  key.position.set(-3, 4, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536);
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 24 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  const rim = new DirectionalLight("#8ab0ff", 2.4);
  rim.position.set(3, 4, -5);
  scene.add(hemi, key, key.target, rim, rim.target);

  const root = new Group();
  const ground = new Mesh(new PlaneGeometry(34, 26), new MeshStandardMaterial({ map: landTexture(1400, 1000), roughness: 0.97, metalness: 0 }));
  ground.rotation.x = -PI / 2;
  ground.position.set(0, -0.012, -6);
  const yard = new Mesh(new PlaneGeometry(9, 8), new MeshStandardMaterial({ map: fieldTexture({ width: 9, depth: 8, x: 0, z: 0, cols: 0, lanes: 0 }), transparent: true, roughness: 0.94, metalness: 0 }));
  yard.rotation.x = -PI / 2;
  yard.position.set(-0.3, 0, -0.6);
  ground.receiveShadow = yard.receiveShadow = true;
  root.add(ground, yard);

  const { k, put, finish } = createKit(52);
  const rnd = k.rnd;
  put(-5.0, -4.4, 0.55, 1.05, house);
  put(-1.9, -7.4, 0.12, 0.95, house);
  put(-5.6, -0.6, 0, 1, bambooClump);
  put(5.6, -3.8, -0.1, 1.05, banyan);
  fence(k, [-5.4, -1.9], [-2.2, -3.2], 0.14, "#6a4426");
  // pagar bambu di pojok depan
  fence(k, [-4.3, 2.05], [-2.7, 2.35], 0.3, "#7a6a2e");
  for (const [x, z, s, turn] of [[2.7, -2.7, 1.1, -0.3], [3.9, -1.9, 1, -0.4], [1.5, -4.2, 1.05, 0.1], [4.4, 0.4, 1.1, -0.5], [2.9, 1.9, 0.95, -0.35], [0.9, -5.4, 1, 0]] as const) grave(k, x, z, turn, s);
  deadTree(k, 6.0, -2.0, 1.1);
  for (const [x, z, s] of [[-7.0, -3.0, 1.4], [-3.3, -6.6, 1.3], [0.8, -8.0, 1.2], [-6.0, 1.3, 1.1]] as const) banana(k, x, z, s);
  for (const [x, z, s] of [[-4.4, -1.4, 0.8], [-4.0, -1.1, 0.6]] as const) jar(k, x, z, s, "#6a4226");
  for (const [x, z, r] of [[-3.9, 2.4, 0.4], [3.9, 2.3, 0.5], [-5.2, -2.3, 0.6], [1.2, -6.4, 0.7]] as const) foliage(k, x, r * 0.5, z, r, r * 0.6, 26, r, BUSH);
  for (let i = 0; i < 420; i++) {
    const x = (rnd() - 0.5) * 16;
    const z = -8 + rnd() * 10.8;
    if (Math.abs(x) < 2.6 && z > -2.4) continue;
    tuft(k, x, z, 0.8 + rnd() * 0.8);
  }
  for (let i = 0; i < 24; i++) {
    const x = -13 + i * 1.12 + (rnd() - 0.5) * 0.8;
    const z = -10.5 - (i % 3) - rnd();
    foliage(k, x, 1.0 + rnd() * 1.2, z, 1.2, 1.1, 24, 1.1, FOREST);
  }
  put(-3.55, -0.3, 0, 1, (kit) => lantern(kit, [0, 2.45, -1.2]));
  finish(root);
  const soft = glowTexture();
  const burn = buildTorches(root, [[-4.0, -0.7], [-1.05, -2.6]]);
  lampGlows(root, k.lamps, soft);
  scene.add(root);

  const sky = new Mesh(new PlaneGeometry(60, 20), new MeshBasicMaterial({ map: skyTexture(), fog: false }));
  sky.position.set(0, 6, -20);
  const moon = new Sprite(new SpriteMaterial({ map: moonTexture(), transparent: true, fog: false }));
  moon.position.set(3.1, 6.3, -15);
  moon.scale.set(1.7, 1.7, 1);
  const halo = glow(soft, "#a8c4ff", 0.55, 6, [3.1, 6.3, -15.1]);
  scene.add(sky, halo, moon);

  // kabut ungu di kuburan dan asap tipis di kampung
  const haze = mistTexture();
  const mists = ([
    [2.6, 0.75, 1.4, 3.6, "#9a5cff", 0.36], [3.9, 1.0, -0.4, 4.2, "#7a4ae0", 0.38], [1.9, 0.75, -1.8, 3.8, "#8a62ee", 0.32], [4.6, 1.7, -2.6, 4, "#6a3ac8", 0.3],
    [-1.0, 0.6, -5.5, 6, "#5a7ab8", 0.3], [-4.0, 2.6, -13, 10, "#4a6aa8", 0.34], [5.0, 3.5, -16, 12, "#4a6aa8", 0.3],
  ] as const).map(([x, y, z, w, color, opacity], i) => {
    const sprite = new Sprite(new SpriteMaterial({ map: haze, color, transparent: true, opacity, depthWrite: false }));
    sprite.position.set(x, y, z);
    sprite.scale.set(w, w * 0.36, 1);
    scene.add(sprite);
    return { sprite, x, phase: i * 1.9 };
  });

  const ember = new PointLight("#ffa055", 9, 8, 1.5);
  ember.position.set(-3.2, 2, 0.4);
  const ghost = new PointLight("#9a5cff", 9, 8, 1.5);
  ghost.position.set(3.0, 1.3, 1.1);
  scene.add(ember, ghost);
  scene.add(pool(soft, "#ff8a2c", 0.2, 2.4, -3.0, 0), pool(soft, "#8a4cff", 0.26, 2.4, 2.9, 0.2));

  // percikan api melayang
  const sparks = Array.from({ length: 46 }, (_, i) => {
    const hot = i % 3 !== 0;
    const s = glow(soft, hot ? "#ffb040" : "#b488ff", 0.95, 0.05 + (i % 5) * 0.012, [0, 0, 0]);
    scene.add(s);
    return { s, x: hot ? -4.2 + rnd() * 5.4 : 0.8 + rnd() * 3.8, z: -1.5 + rnd() * 3, speed: 0.12 + rnd() * 0.2, phase: rnd() * 9 };
  });

  const stock = createStock();
  const actors: { unit: Unit; spec: Actor }[] = ACTORS.map((spec) => {
    const unit = stock.unit(spec.kind, spec.side, false);
    unit.root.position.set(spec.x, spec.y, spec.z);
    unit.body.rotation.y = spec.turn;
    unit.root.scale.setScalar(spec.size);
    // bayangan bulat tipis biar nempel di tanah
    const shadow = pool(soft, "#000000", 1, 0.55, spec.x, spec.z);
    shadow.material = new MeshBasicMaterial({ map: soft, color: "#04020a", transparent: true, opacity: 0.75, depthWrite: false });
    scene.add(unit.root, shadow);
    return { unit, spec };
  });
  const units = actors.map((a) => a.unit);

  const camera = new PerspectiveCamera(34, 16 / 9, 0.3, 60);
  const resize = (width: number, height: number): void => {
    camera.aspect = width / height;
    const half = Math.tan((camera.fov * PI) / 360);
    // selebar apa pun layarnya, dua kubunya harus kelihatan
    const distance = Math.max(7.4, 3.95 / (half * camera.aspect));
    camera.position.set(0, 1.75, distance);
    camera.lookAt(0, 1.45, 0);
    camera.updateProjectionMatrix();
  };
  resize(16, 9);

  return {
    scene,
    camera,
    resize,
    tick(now) {
      burn(now);
      stock.tick(units, now);
      for (const m of mists) m.sprite.position.x = m.x + Math.sin(now * 0.18 + m.phase) * 0.45;
      for (const p of sparks) {
        const y = ((now * p.speed + p.phase) % 3) + 0.1;
        p.s.position.set(p.x + Math.sin(now * 0.8 + p.phase) * 0.2, y, p.z);
        p.s.material.opacity = Math.min(1, (3.1 - y) * 0.6);
      }
    },
  };
}

