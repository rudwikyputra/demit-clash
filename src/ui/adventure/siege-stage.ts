/**
 * Penampil 3D mode adventure. Numpang mesin gambar punya `Stage` (satu WebGL buat dua mode),
 * tapi adegan, kamera, dan bidaknya sendiri.
 */
import {
  AdditiveBlending, type CanvasTexture, CircleGeometry, Color, DirectionalLight, DoubleSide, Fog, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  OctahedronGeometry, PerspectiveCamera, PlaneGeometry, RingGeometry, Scene, Sprite, Vector3, type WebGLRenderer, type Texture,
} from "three";
import { type BoostKind, type GuardKind, isBoost, isMount, isTrap, MAX_FUSION, sideOf, type TrapKind } from "../../engine/adventure/guards.ts";
import { type BlastKind, BLASTS } from "../../engine/adventure/blasts.ts";
import { TYPE_COLOR, typeOf, type ReactionId } from "../../engine/adventure/recipes.ts";
import type { Level } from "../../engine/adventure/levels.ts";
import { BREACH_X, type Fighter, LANES, lit, type Siege, type SiegeEvent, type Spot, TICK, TILES } from "../../engine/adventure/siege.ts";
import type { Side } from "../../engine/types.ts";
import type { AttackStyle } from "../../engine/units.ts";
import { disposeScenery } from "../three/arena.ts";
import { haloTexture } from "../three/arena-art.ts";
import type { Materials } from "../three/builder.ts";
import { Effects, type Melee, type Point, type Projectile } from "../three/fx.ts";
import { clayModel, type Rig } from "../three/models.ts";
import { ATTACK_SECONDS, damp, drop as dropIn, smooth, type Spring, spring, springStep } from "../three/motion.ts";
import { type Dress, growth, PLAIN } from "../three/clay/trim.ts";
import { applyPose, poseBeast, sit } from "../three/pose.ts";
import { RESCUE_AT, TILE, xOf, YARD, zOf } from "./place.ts";
import { buildFigure, buildPals, buildSteed, dressOf, SIZE, TURN } from "./wujud.ts";
import { buildPower, buildRescue, POWER_COLOR, type PowerLook } from "./props.ts";
import { buildYard, moodOf, type Yard } from "./scenery.ts";

/** yang dipinjem dari `Stage` */
export interface Loan {
  renderer: WebGLRenderer;
  mats: Materials;
  host: HTMLElement;
  gl: HTMLCanvasElement;
  labels: HTMLCanvasElement;
  environment: Texture | null;
}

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
/** badan musuh gabungan digedein segini per isian */
const FUSED_SIZE = 0.16;
const BOSS_SIZE = 1.55;
/** bagian layar yang disisain buat tombol */
const SAFE = { top: 0.15, bottom: 0.2, left: 0.17, right: 0.055 };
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
const MAX_ZONES = 40;
export const DEATH_SECONDS = 0.8;
const MAX_BLOBS = 90;

interface View {
  id: number;
  kind: GuardKind;
  team: "guard" | "raider";
  rig: Rig;
  scale: number;
  x: number;
  z: number;
  lift: number;
  walk: number;
  speed: number;
  phase: number;
  born: number;
  attackAt: number;
  style: AttackStyle;
  hitAt: number;
  recoil: Spring;
  nod: Spring;
  diedAt: number;
  aura: Mesh | null;
  /** tunggangan di bawahnya */
  mount: { rig: Rig; scale: number; attackAt: number; seat: number } | null;
  role: "orang" | "tunggangan" | "jebakan" | "penguat";
  fusions: number;
  /** warna jenis skill tiap bahan, jadi permata di kakinya */
  gems: readonly string[];
  /** jebakan atau tunggangan yang ikut kelebur, nongol kecil di sebelahnya */
  pals: { rig: Rig; scale: number; x: number; z: number; beast: boolean }[];
  tier: number;
  armed: boolean;
  ice: Mesh | null;
  stars: Sprite[];
  trail: number;
  hp: number;
  boss: boolean;
}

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

interface FloatText {
  born: number;
  life: number;
  at: Point;
  text: string;
  color: string;
  size: number;
  drift: number;
}

export const MELEE: Partial<Record<GuardKind, Melee>> = {
  samurai: "tebas", ninja: "tebas", ksatria: "tebas", gende: "cakar", babi: "cakar", vampir: "cakar", serigala: "cakar", sundel: "cakar",
  maung: "cakar", buaya: "cakar", celeng: "cakar", kebo: "gebuk", hansip: "gebuk", sumo: "gebuk", oni: "gebuk", pocong: "gebuk",
};

export class SiegeStage {
  private scene = new Scene();
  private camera = new PerspectiveCamera(30, 2, 0.5, 90);
  private fx = new Effects();
  private yard: Yard;
  private views = new Map<number, View>();
  private drops = new Map<number, PowerLook>();
  private flying: { look: PowerLook; from: Point; at: number }[] = [];
  private rescues: Mesh[] = [];
  private marks: InstancedMesh;
  private edges: InstancedMesh;
  private blobs: InstancedMesh;
  private gems: InstancedMesh;
  private puddles: InstancedMesh;
  private labels: { x: number; z: number; text: string; fresh: boolean }[] = [];
  private halo: CanvasTexture = haloTexture();
  private hemi: HemisphereLight;
  private sun: DirectionalLight;
  private fill = new DirectionalLight("#ffffff", 1.15);
  private overlay: CanvasRenderingContext2D;
  private texts: FloatText[] = [];
  private bars: View[] = [];
  private width = 1;
  private height = 1;
  private dpr = 0;
  /** lebar kanvas terakhir; beda berarti kanvasnya abis dipinjem buat foto karakter */
  private buffer = 0;
  private home = new Vector3();
  private look = new Vector3();
  private now = 0;
  quality: Quality = "tinggi";
  private side: Side;
  /** petak yang gelap pas mati lampu, dan purnama lagi nyala atau nggak */
  private dark: { col: number; row: number }[] = [];
  private moon = false;
  private ritualSpark = 0;
  turned = false;
  /** titik di layar (piksel lapangan) tempat power yang diambil terbang */
  purse = { x: 60, y: 40 };

  private loan: Loan;

  constructor(loan: Loan, level: Level) {
    this.loan = loan;
    this.side = level.side;
    const ctx = loan.labels.getContext("2d");
    if (!ctx) throw new Error("kanvas nggak didukung");
    this.overlay = ctx;
    const mood = moodOf(level);
    this.scene.background = new Color(mood.fog);
    this.scene.fog = new Fog(mood.fog, 24, 48);
    this.scene.environment = loan.environment;
    this.scene.environmentIntensity = 0.6;
    this.hemi = new HemisphereLight(mood.above, mood.below, 1.35);
    this.sun = new DirectionalLight(mood.sun, 2.5);
    this.sun.position.set(-7, 9, 6);
    this.fill.position.set(2, 4, 10);
    this.yard = buildYard(loan.mats, level);
    this.scene.add(this.hemi, this.sun, this.fill, this.yard.root, this.fx.root);

    const tile = new PlaneGeometry(TILE.x * 0.92, TILE.z * 0.9);
    tile.rotateX(-Math.PI / 2);
    this.marks = new InstancedMesh(tile, new MeshBasicMaterial({ transparent: true, opacity: 1, blending: AdditiveBlending, depthWrite: false }), LANES * TILES);
    const rim = new RingGeometry(0.4, 0.47, 28);
    rim.rotateX(-Math.PI / 2);
    this.edges = new InstancedMesh(rim, new MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false }), LANES * TILES);
    const disc = new CircleGeometry(0.42, 20);
    disc.rotateX(-Math.PI / 2);
    this.blobs = new InstancedMesh(disc, new MeshBasicMaterial({ color: "#0a0616", transparent: true, opacity: 0.34, depthWrite: false }), MAX_BLOBS);
    this.gems = new InstancedMesh(new OctahedronGeometry(0.055, 0), new MeshBasicMaterial({ transparent: true, opacity: 0.95, blending: AdditiveBlending, depthWrite: false }), LANES * TILES * MAX_FUSION);
    const pool = new CircleGeometry(0.62, 18);
    pool.rotateX(-Math.PI / 2);
    this.puddles = new InstancedMesh(pool, new MeshBasicMaterial({ transparent: true, opacity: 0.72, depthWrite: false }), MAX_ZONES * 2);
    for (const mesh of [this.puddles, this.marks, this.edges, this.blobs, this.gems]) {
      mesh.frustumCulled = false;
      mesh.count = 0;
      this.scene.add(mesh);
    }
    for (let row = 0; row < LANES; row++) {
      const mesh = buildRescue(this.side, loan.mats);
      mesh.scale.setScalar(0.74);
      mesh.position.set(xOf(RESCUE_AT), 0, zOf(row));
      mesh.receiveShadow = mesh.castShadow = false;
      this.rescues.push(mesh);
      this.scene.add(mesh);
    }
  }

  /**
   * Model yang bakal dipake digambar sekali di bawah lantai pas level baru kebuka,
   * jadi nggak ada sendatan waktu kartunya pertama kali ditarik.
   */
  warm(kinds: readonly GuardKind[]): void {
    for (const kind of kinds) {
      const { root } = clayModel(kind, PLAIN, sideOf(kind), this.loan.mats, "ringan");
      root.position.set(0, -60, 0);
      this.warming.push(root);
      this.scene.add(root);
    }
  }
  private warming: Rig["root"][] = [];

  /** pengali ketajaman gambar, diturunin kalau HP-nya keteteran */
  sharpness = 1;

  setQuality(quality: Quality): void {
    this.quality = quality;
    this.fx.density = quality === "tinggi" ? 0.8 : 0.35;
    for (const light of this.yard.lights) light.visible = quality === "tinggi";
    this.width = 0;
  }

  dispose(): void {
    for (const view of [...this.views.values()]) this.remove(view);
    this.fx.clear();
    disposeScenery(this.yard.root, this.loan.mats);
    for (const mesh of this.rescues) mesh.geometry.dispose();
    for (const mesh of [this.puddles, this.marks, this.edges, this.blobs, this.gems]) {
      mesh.geometry.dispose();
      if (mesh.material instanceof MeshBasicMaterial) mesh.material.dispose();
      mesh.dispose();
    }
    for (const look of [...this.drops.values(), ...this.flying.map((f) => f.look)]) this.discard(look);
    this.drops.clear();
    this.flying = [];
    this.halo.dispose();
    this.overlay.setTransform(1, 0, 0, 1, 0, 0);
    this.overlay.clearRect(0, 0, this.loan.labels.width, this.loan.labels.height);
  }

  /* ---------------------------------------------------------------- kamera */

  resize(): void {
    const { host, renderer, labels } = this.loan;
    const width = Math.max(120, host.clientWidth);
    const height = Math.max(120, host.clientHeight);
    const dpr = (this.quality === "tinggi" ? Math.min(2, window.devicePixelRatio || 1) : 1) * this.sharpness;
    if (width === this.width && height === this.height && dpr === this.dpr && this.loan.gl.width === this.buffer) return;
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    this.buffer = this.loan.gl.width;
    const sharp = Math.min(2, window.devicePixelRatio || 1);
    labels.width = Math.round(width * sharp);
    labels.height = Math.round(height * sharp);
    this.frame();
  }

  /** Seluruh lapangan muat di bagian layar yang nggak ketutup tombol; markas keliatan di kiri. */
  private frame(): void {
    this.camera.aspect = this.width / this.height;
    const tilt = (46 * Math.PI) / 180;
    const corners: Vector3[] = [];
    for (const x of [-YARD.x, YARD.x]) {
      for (const z of [-YARD.z, YARD.z]) corners.push(new Vector3(x, 0, z), new Vector3(x, 0.9, z));
    }
    const box = { left: -1 + 2 * SAFE.left, right: 1 - 2 * SAFE.right, top: 1 - 2 * SAFE.top, bottom: -1 + 2 * SAFE.bottom };
    let distance = 20;
    let aimX = 0;
    let aimZ = 0;
    const place = (): { x0: number; x1: number; y0: number; y1: number } => {
      this.camera.position.set(aimX, Math.sin(tilt) * distance, Math.cos(tilt) * distance + aimZ);
      this.camera.lookAt(aimX, 0, aimZ);
      this.camera.updateMatrixWorld();
      this.camera.updateProjectionMatrix();
      const points = corners.map((c) => c.clone().project(this.camera));
      const xs = points.map((p) => p.x);
      const ys = points.map((p) => p.y);
      return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    };
    const half = Math.tan((this.camera.fov * Math.PI) / 360);
    for (let pass = 0; pass < 8; pass++) {
      const seen = place();
      distance *= Math.max((seen.x1 - seen.x0) / (box.right - box.left), (seen.y1 - seen.y0) / (box.top - box.bottom)) ** 0.9;
      const now = place();
      aimX += ((now.x0 + now.x1) / 2 - (box.left + box.right) / 2) * distance * half * this.camera.aspect;
      aimZ -= (((now.y0 + now.y1) / 2 - (box.top + box.bottom) / 2) * distance * half) / Math.sin(tilt);
    }
    place();
    this.home.copy(this.camera.position);
    this.look.set(aimX, 0, aimZ);
    if (this.scene.fog instanceof Fog) {
      this.scene.fog.near = distance + 7;
      this.scene.fog.far = distance + 28;
    }
  }

  private screen(p: Point): { x: number; y: number } {
    const v = new Vector3(p.x, p.y, p.z).project(this.camera);
    return { x: ((v.x + 1) / 2) * this.width, y: ((1 - v.y) / 2) * this.height };
  }

  /** Koordinat sentuhan ke piksel lapangan; di HP tegak layarnya diputar, jadi sumbunya ditukar. */
  private local(clientX: number, clientY: number): { x: number; y: number } {
    const box = this.loan.gl.getBoundingClientRect();
    return { x: this.turned ? clientY - box.top : clientX - box.left, y: this.turned ? box.right - clientX : clientY - box.top };
  }

  /** Titik di tanah yang ditunjuk. `lift` = jari nutupin, jadi sasarannya digeser ke atas. */
  aim(clientX: number, clientY: number, lift = 0): { x: number; z: number } | null {
    const { x, y } = this.local(clientX, clientY);
    const ray = new Vector3((x / this.width) * 2 - 1, 1 - ((y - lift) / this.height) * 2, 0.5).unproject(this.camera).sub(this.camera.position);
    if (ray.y >= -1e-4) return null;
    const t = -this.camera.position.y / ray.y;
    return { x: this.camera.position.x + ray.x * t, z: this.camera.position.z + ray.z * t };
  }

  /** Petak yang dipencet. */
  pick(clientX: number, clientY: number, lift = 0): { col: number; row: number } | null {
    const at = this.aim(clientX, clientY, lift);
    if (!at) return null;
    const col = Math.round(at.x / TILE.x + (TILES - 1) / 2);
    const row = Math.round(at.z / TILE.z + (LANES - 1) / 2);
    return col >= 0 && col < TILES && row >= 0 && row < LANES ? { col, row } : null;
  }

  /** Power yang kena jari, jangkauannya dilebihin biar gampang. */
  pickPower(siege: Siege, clientX: number, clientY: number): number | null {
    const { x, y } = this.local(clientX, clientY);
    let best: number | null = null;
    let nearest = Math.max(30, this.height * 0.085);
    for (const d of siege.drops) {
      const at = this.drops.get(d.id)?.root.position;
      if (!at) continue;
      const p = this.screen(at);
      const far = Math.hypot(p.x - x, p.y - y);
      if (far < nearest) {
        nearest = far;
        best = d.id;
      }
    }
    return best;
  }

  /* ---------------------------------------------------------------- bidak */

  private dress(f: Fighter): Dress {
    if (f.team === "raider") {
      if (f.boss) return { mates: f.mate ? [f.mate] : [], rank: 4, tier: 2, fusions: 3 };
      const last = f.fused.at(-1);
      if (!last) return PLAIN;
      // yang gabungan pinjem badan temennya, sama persis caranya kayak fusion pemain
      return { mates: [...new Set(f.fused)].slice(0, 2), donor: last === f.kind ? null : last, element: typeOf(last), second: typeOf(f.kind), rank: 1 + f.fused.length, tier: Math.min(2, f.fused.length), fusions: f.fused.length * 2 };
    }
    return dressOf(f.kind, f.recipe, f.spec.tier, f.rank, f.mount ? [f.mount.kind, ...f.mount.herd] : []);
  }

  private make(f: Fighter): View {
    const side: Side = f.team === "guard" ? this.side : this.side === "hantu" ? "penjaga" : "hantu";
    const boss = f.team === "raider" && f.boss;
    const dress = this.dress(f);
    const saddle = f.team === "guard" ? f.mount : null;
    const recipe = f.team === "guard" ? f.recipe : [];
    // penunggang dikecilin dan tunggangannya digedein, biar dua-duanya keliatan
    const bulk = f.team === "raider" && !boss ? 1 + FUSED_SIZE * f.fused.length : 1;
    const rig = buildFigure(f.kind, dress, recipe, side, this.loan.mats, SIZE * (boss ? BOSS_SIZE : saddle ? 0.84 : bulk));
    let mount: View["mount"] = null;
    const steed = saddle ? buildSteed({ mount: saddle.kind, herd: saddle.herd }, rig.root.scale.y, side, this.loan.mats) : null;
    if (steed) {
      mount = { rig: steed.rig, scale: steed.rig.root.scale.x, attackAt: -9, seat: steed.seat };
      this.scene.add(steed.rig.root);
    }
    const role = f.team === "guard" && isBoost(f.kind) ? "penguat" : f.team === "guard" && isTrap(f.kind) ? "jebakan" : f.team === "guard" && isMount(f.kind) ? "tunggangan" : "orang";
    let aura: Mesh | null = null;
    if (dress.fusions > 0) {
      const color = TIER_COLOR[side][Math.min(3, dress.tier)] ?? FUSION_COLOR[side];
      aura = new Mesh(new RingGeometry(0.42, 0.5 + dress.tier * 0.045, 30), new MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }));
      aura.rotation.x = -Math.PI / 2;
      aura.scale.setScalar(boss ? 1.6 : growth(1, dress.fusions));
      this.scene.add(aura);
    }
    this.scene.add(rig.root);
    const pals = (f.team === "guard" ? buildPals({ kind: f.kind, recipe: f.recipe }, side, this.loan.mats) : []).map((pal): View["pals"][number] => {
      this.scene.add(pal.rig.root);
      return { ...pal, scale: pal.rig.root.scale.x };
    });
    const parts: readonly GuardKind[] = f.team === "guard" ? [...f.recipe, ...(f.mount?.herd ?? [])] : f.fused;
    const view: View = {
      id: f.id, kind: f.kind, team: f.team, rig, scale: rig.root.scale.x, x: xOf(f.team === "guard" ? f.col : f.x), z: zOf(f.row), lift: 0, walk: 0, speed: 0,
      phase: f.id * 1.7, born: f.team === "guard" ? this.now : -9, attackAt: -9, style: f.spec.style, hitAt: -9, recoil: spring(), nod: spring(), diedAt: 0, aura, mount, role,
      fusions: parts.length, gems: parts.map((k) => TYPE_COLOR[typeOf(k)]), pals, tier: dress.tier, armed: true, ice: null, stars: [], trail: 1, hp: 1, boss,
    };
    this.views.set(f.id, view);
    return view;
  }

  private remove(view: View): void {
    this.scene.remove(view.rig.root);
    if (view.mount) this.scene.remove(view.mount.rig.root);
    for (const pal of view.pals) this.scene.remove(pal.rig.root);
    if (view.aura) {
      this.scene.remove(view.aura);
      view.aura.geometry.dispose();
      if (view.aura.material instanceof MeshBasicMaterial) view.aura.material.dispose();
    }
    if (view.ice) this.scene.remove(view.ice);
    for (const star of view.stars) {
      this.scene.remove(star);
      star.material.dispose();
    }
    this.views.delete(view.id);
  }

  private pose(view: View, dt: number, frozen: boolean): void {
    const amp = frozen ? 0 : Math.min(1, view.speed * 1.9);
    if (!frozen) {
      springStep(view.nod, amp * 0.1, dt, 90, 9);
      springStep(view.recoil, 0, dt, 170, 15);
    }
    this.posePals(view);
    if (view.role === "jebakan" || view.role === "penguat") return this.poseTrap(view);
    const time = frozen ? 0 : this.now;
    const attackAge = frozen ? ATTACK_SECONDS : this.now - view.attackAt;
    const pose = view.role === "tunggangan"
      ? poseBeast(view.rig, { time, phase: view.phase, attackAge })
      : applyPose(view.rig, { time, phase: view.phase, walk: view.walk, amp, attackAge, style: view.style, nod: view.nod.x });
    if (view.mount) {
      sit(view.rig);
      const beast = view.mount;
      const step = poseBeast(beast.rig, { time, phase: view.phase, attackAge: frozen ? ATTACK_SECONDS : this.now - beast.attackAt });
      const fall = dropIn(this.now - view.born);
      const squash = step.squash + fall.squash * 0.2;
      beast.rig.root.position.set(view.x + step.reach * 0.8 + view.recoil.x, step.y * SIZE + fall.height * 1.6, view.z);
      beast.rig.root.rotation.set(0, Math.PI / 2 - TURN, 0);
      beast.rig.root.scale.set(beast.scale * (1 + squash * 0.6), beast.scale * (1 - squash), beast.scale * (1 + squash * 0.6));
      // penunggangnya ikut kebawa gerak tunggangan, bukan jalan sendiri
      pose.y = Math.max(0, pose.y) * 0.35 + step.y;
      pose.reach = pose.reach * 0.3 + step.reach;
      view.lift = beast.seat * (1 - squash);
    }
    const born = dropIn(this.now - view.born);
    const hit = this.now - view.hitAt;
    const flinch = hit >= 0 && hit < 0.2 ? Math.sin((Math.PI * hit) / 0.2) : 0;
    const squash = pose.squash + born.squash * 0.24 + flinch * 0.12;
    const forward = view.team === "guard" ? 1 : -1;
    const root = view.rig.root;
    const height = (pose.y + born.height * 2.4) * SIZE + view.lift;
    root.position.set(view.x + forward * pose.reach * 0.8 + view.recoil.x, height, view.z);
    root.rotation.set(0, forward * (Math.PI / 2 - TURN), -view.recoil.x * 0.8);
    root.scale.set(view.scale * (1 + squash * 0.7), view.scale * (1 - squash), view.scale * (1 + squash * 0.7));
    if (view.aura) {
      view.aura.position.set(root.position.x, 0.05, view.z);
      view.aura.rotation.z = this.now;
    }
  }

  /** Yang ikut kelebur duduk di sebelah kakinya, manggut-manggut dikit. */
  private posePals(view: View): void {
    const used = this.now - view.attackAt;
    const hop = used >= 0 && used < 0.3 ? Math.sin((used / 0.3) * Math.PI) * 0.12 : 0;
    view.pals.forEach((pal, i) => {
      const breath = 1 + Math.sin(this.now * 2.4 + i * 2 + view.phase) * 0.03;
      pal.rig.root.position.set(view.x + pal.x, hop, view.z + pal.z);
      pal.rig.root.rotation.set(0, Math.PI / 2 - TURN, 0);
      pal.rig.root.scale.set(pal.scale, pal.scale * breath, pal.scale);
      if (pal.beast) poseBeast(pal.rig, { time: this.now, phase: view.phase + i, attackAge: used });
    });
  }

  /** Jebakan diem aja; yang belum siap masih setengah tenggelam. */
  private poseTrap(view: View): void {
    const age = this.now - view.born;
    const rise = view.armed ? 1 : 0.55 + Math.sin(this.now * 5) * 0.04;
    const pop = age < 0.35 ? smooth(age / 0.35) : 1;
    const used = this.now - view.attackAt;
    const jolt = used >= 0 && used < 0.4 ? Math.sin((used / 0.4) * Math.PI) * 0.3 : 0;
    view.rig.root.position.set(view.x, 0, view.z + 0.08);
    view.rig.root.rotation.set(0, Math.PI / 2 - TURN, 0);
    view.rig.root.scale.set(view.scale * 1.2 * pop * (1 + jolt), view.scale * 1.2 * pop * rise * (1 + jolt), view.scale * 1.2 * pop * (1 + jolt));
    view.rig.flames.forEach((f, i) => {
      f.visible = view.armed;
      f.scale.setScalar(1.2 + Math.sin(this.now * 21 + i) * 0.35);
    });
  }

  private status(view: View, frozen: boolean, stunned: boolean): void {
    if (frozen && !view.ice) {
      view.ice = new Mesh(new CircleGeometry(0.5, 7), new MeshBasicMaterial({ color: "#bdeeff", transparent: true, opacity: 0.75, depthWrite: false }));
      view.ice.rotation.x = -Math.PI / 2;
      this.scene.add(view.ice);
    }
    if (view.ice) {
      view.ice.visible = frozen;
      view.ice.position.set(view.x, 0.06, view.z);
    }
    if (stunned && view.stars.length === 0) {
      for (let i = 0; i < 3; i++) {
        const star = this.fx.glow("#ffe27a", 0.24);
        view.stars.push(star);
        this.scene.add(star);
      }
    }
    view.stars.forEach((star, i) => {
      star.visible = stunned && !frozen;
      const a = this.now * 6 + (i * Math.PI * 2) / 3;
      star.position.set(view.x + Math.cos(a) * 0.3, view.rig.height + view.lift + 0.08, view.z + Math.sin(a) * 0.3);
    });
  }

  /** `alpha` = sisa waktu yang belum jadi satu tick, biar jalannya halus. */
  show(siege: Siege, alpha: number, marks: readonly Mark[], dt: number, ghost: Ghost | null): void {
    const time = siege.time + Math.min(TICK, alpha);
    const seen = new Set<number>();
    this.bars = [];
    for (const f of [...siege.guards, ...siege.raiders]) {
      seen.add(f.id);
      const view = this.views.get(f.id) ?? this.make(f);
      let x = xOf(f.team === "guard" ? f.col : f.x);
      let z = zOf(f.row);
      view.lift = 0;
      if (f.team === "raider" && f.leapFrom) {
        const t = Math.max(0, Math.min(1, (time - f.leapAt) / f.leapFor));
        const from = { x: xOf(f.leapFrom.x), z: zOf(f.leapFrom.row) };
        x = from.x + (x - from.x) * t;
        z = from.z + (z - from.z) * t;
        view.lift = Math.sin(Math.PI * t) * (view.boss ? 1.5 : 1.15);
        view.x = x;
        view.z = z;
        view.speed = 0;
      } else if (f.team === "raider") {
        const old = view.x;
        // kepental atau nembus: langsung pindah; jalan biasa: dihalusin
        view.x = Math.abs(x - old) > 1.5 ? x : damp(old, x, dt, 14);
        view.z = damp(view.z, z, dt, 14);
        const moved = Math.abs(view.x - old);
        view.speed = damp(view.speed, f.walking && dt > 0 ? moved / dt : 0, dt, 8);
        view.walk += moved * 7.5;
      } else view.x = damp(view.x, x, dt, 10); // jurus bos bisa ngedorong mundur
      view.style = f.spec.style;
      view.hp = f.hp / f.maxHp;
      if (f.team === "guard" && view.role === "jebakan") view.armed = time >= f.armedAt;
      const frozen = time < f.frozenUntil;
      this.pose(view, dt, frozen);
      this.status(view, frozen, time < f.stunUntil);
      if (time < f.burnUntil && Math.random() < dt * 9) this.fx.burst({ x: view.x, y: 0.3 + Math.random() * 0.6, z: view.z }, "#ff7b25", 2, 0.6, 0.07, -2.5, 0.45);
      const unseen = f.team === "raider" && !lit(siege, f.x, f.row);
      if (!unseen && (view.role !== "jebakan" || view.fusions > 0) && (view.hp < 0.995 || view.boss || view.fusions > 0)) this.bars.push(view);
    }
    for (const view of [...this.views.values()]) if (!seen.has(view.id)) this.fall(view);
    this.showRescues(siege, dt);
    this.showDrops(siege, dt);
    this.showZones(siege);
    this.showMarks(marks);
    this.showGhost(ghost, dt);
    this.showBlobs();
    this.showGems();
    this.showRule(siege, dt);
    this.showRitual(siege, dt);
  }

  /** Mati lampu, salju turun, dan purnama. */
  private showRule(siege: Siege, dt: number): void {
    const { rule } = siege.level;
    this.moon = siege.time < siege.moonUntil;
    this.dark = [];
    if (rule === "gelap") {
      for (let row = 0; row < LANES; row++) for (let col = 0; col < TILES; col++) if (!lit(siege, col, row)) this.dark.push({ col, row });
    } else if (rule === "salju" && Math.random() < dt * (this.quality === "tinggi" ? 9 : 3)) {
      this.fx.burst({ x: (Math.random() - 0.5) * YARD.x * 2, y: 2.2, z: (Math.random() - 0.5) * YARD.z * 2 }, "#eef8ff", 2, 0.5, 0.05, 1.2, 1.3);
    }
  }

  /** Dua musuh yang lagi gabung disambung kilatan, biar keliatan siapa yang harus ditumbangin. */
  private showRitual(siege: Siege, dt: number): void {
    const going = siege.ritual;
    if (!going) return;
    this.ritualSpark -= dt;
    if (this.ritualSpark > 0) return;
    this.ritualSpark = 0.16;
    const [a, b] = [this.views.get(going.host), this.views.get(going.guest)];
    if (!a || !b) return;
    const color = POWER_COLOR[this.side === "hantu" ? "penjaga" : "hantu"];
    this.fx.arc({ x: a.x, y: 0.7, z: a.z }, { x: b.x, y: 0.7, z: b.z }, color);
    for (const v of [a, b]) this.fx.ring({ x: v.x, y: 0.08, z: v.z }, color, 0.9, 0.3);
  }

  /** Tumbang: kelempar ke belakang, mentul, tenggelam. */
  private fall(view: View): void {
    if (!view.diedAt) {
      view.diedAt = this.now;
      view.rig.eyes?.scale.set(1, 0.12, 1);
      if (view.ice) view.ice.visible = false;
      for (const star of view.stars) star.visible = false;
      if (view.aura) view.aura.visible = false;
      if (view.mount) this.scene.remove(view.mount.rig.root);
      for (const pal of view.pals) this.scene.remove(pal.rig.root);
    }
    const age = (this.now - view.diedAt) / DEATH_SECONDS;
    if (age >= 1) return this.remove(view);
    const back = view.team === "guard" ? -1 : 1;
    const down = smooth(age / 0.45);
    const sink = smooth((age - 0.6) / 0.4);
    const root = view.rig.root;
    root.rotation.set(0, -back * (Math.PI / 2 - TURN), -back * down * 1.4);
    root.position.set(view.x + back * down * 0.4, Math.sin(Math.PI * Math.min(1, age / 0.45)) * 0.35 - sink * 0.5, view.z);
    root.scale.setScalar(view.scale * (1 - sink * 0.7));
  }

  private showBlobs(): void {
    const m = new Matrix4();
    let n = 0;
    const put = (x: number, z: number, size: number): void => {
      if (n < MAX_BLOBS) this.blobs.setMatrixAt(n++, m.makeScale(size, 1, size * 0.78).setPosition(x, 0.025, z));
    };
    for (const v of this.views.values()) if (!v.diedAt) put(v.rig.root.position.x, v.z, (v.boss ? 1.7 : v.mount || v.role === "tunggangan" ? 1.45 : 1) * (v.mount ? 1 : Math.max(0.4, 1 - v.lift * 0.4)));
    for (const r of this.rescues) if (r.visible) put(r.position.x, r.position.z, 1.1);
    this.blobs.count = n;
    this.blobs.instanceMatrix.needsUpdate = true;
  }

  /** Satu permata muter di kaki buat tiap fusion, jadi jumlahnya bisa diitung sekilas. */
  private showGems(): void {
    const m = new Matrix4();
    const color = new Color();
    let n = 0;
    for (const v of this.views.values()) {
      if (v.diedAt || v.fusions === 0 || this.now < v.born) continue;
      const wide = 0.5 + v.tier * 0.03;
      for (let i = 0; i < v.fusions; i++) {
        const a = this.now * 0.9 + (i / v.fusions) * Math.PI * 2;
        this.gems.setMatrixAt(n, m.makeRotationY(-a).setPosition(v.x + Math.cos(a) * wide, 0.13 + Math.sin(this.now * 3 + i) * 0.03, v.z + Math.sin(a) * wide * 0.8));
        this.gems.setColorAt(n++, color.set(v.gems[i] ?? "#ffffff"));
      }
    }
    this.gems.count = n;
    this.gems.instanceMatrix.needsUpdate = true;
    if (this.gems.instanceColor) this.gems.instanceColor.needsUpdate = true;
  }

  /** Lahar nyala, lumpur becek; dua-duanya nyusut pas mau ilang. */
  private showZones(siege: Siege): void {
    const m = new Matrix4();
    const color = new Color();
    let n = 0;
    for (const z of siege.zones.slice(-MAX_ZONES)) {
      const [x, y] = [xOf(z.x), zOf(z.row)];
      const size = Math.max(0, Math.min(1, (z.until - siege.time) * 1.6));
      const hot = z.kind === "lahar";
      const wide = 0.7 + Math.sin(this.now * (hot ? 7 : 2) + z.id) * 0.06;
      const layers: readonly [string, number][] = hot ? [["#7a1c08", 1], ["#ff8a1f", wide]] : [["#3d2a17", 1], ["#7a5a34", wide]];
      layers.forEach(([tint, part], i) => {
        this.puddles.setMatrixAt(n, m.makeScale(size * part, 1, size * part * 0.72).setPosition(x, 0.028 + i * 0.008, y));
        this.puddles.setColorAt(n++, color.set(tint));
      });
      if (hot && Math.random() < 0.05) this.fx.burst({ x: x + Math.random() * 0.6 - 0.3, y: 0.1, z: y }, "#ffb347", 2, 0.8, 0.06, -1.5, 0.5);
    }
    this.puddles.count = n;
    this.puddles.instanceMatrix.needsUpdate = true;
    if (this.puddles.instanceColor) this.puddles.instanceColor.needsUpdate = true;
  }

  private showRescues(siege: Siege, dt: number): void {
    siege.rescues.forEach((r, row) => {
      const mesh = this.rescues[row];
      if (!mesh) return;
      mesh.visible = r.state !== "abis";
      const x = r.state === "jalan" ? xOf(r.x) : xOf(RESCUE_AT);
      mesh.position.x = r.state === "jalan" ? damp(mesh.position.x, x, dt, 26) : x;
      const fly = this.side === "hantu" ? 0.18 + Math.sin(this.now * 2 + row) * 0.06 : 0;
      mesh.position.y = fly + (r.state === "jalan" ? Math.abs(Math.sin(this.now * 22)) * 0.1 : 0);
      mesh.rotation.z = r.state === "jalan" ? -0.12 : 0;
      if (r.state === "jalan" && dt > 0) this.fx.burst({ x: mesh.position.x - 0.5, y: 0.15, z: mesh.position.z }, POWER_COLOR[this.side], 3, 1.6, 0.09, 1, 0.4);
    });
  }

  private discard(look: PowerLook): void {
    this.scene.remove(look.root);
    look.spin.geometry.dispose();
    look.shine.material.dispose();
    if (look.spin.material instanceof MeshBasicMaterial) look.spin.material.dispose();
  }

  private showDrops(siege: Siege, dt: number): void {
    const live = new Set(siege.drops.map((d) => d.id));
    for (const [id, look] of this.drops) {
      if (live.has(id)) continue;
      this.drops.delete(id);
      // diambil: terbang ke kantong; ilang sendiri: langsung dibuang
      if (this.taken.delete(id)) this.flying.push({ look, from: { ...look.root.position }, at: this.now });
      else this.discard(look);
    }
    for (const d of siege.drops) {
      let look = this.drops.get(d.id);
      if (!look) {
        look = buildPower(this.side, this.halo);
        this.drops.set(d.id, look);
        this.scene.add(look.root);
      }
      const age = siege.time - d.born;
      const rest = 0.5 + Math.sin(this.now * 3 + d.id) * 0.07;
      const fall = d.from === "langit" ? Math.max(0, 1 - age / 2.2) * 7 : Math.max(0, Math.sin(Math.min(1, age / 0.6) * Math.PI)) * 0.8;
      look.root.position.set(xOf(d.x), rest + fall, zOf(d.row) + 0.28);
      look.spin.rotation.y = this.now * 1.6;
      const left = d.until - siege.time;
      const blink = left < 3 ? 0.55 + 0.45 * Math.sin(this.now * 12) : 1;
      look.shine.material.opacity = 0.85 * blink;
      look.shine.scale.setScalar(1.15 + Math.sin(this.now * 5 + d.id) * 0.12);
    }
    this.flying = this.flying.filter((f) => {
      const t = (this.now - f.at) / 0.45;
      if (t >= 1) {
        this.discard(f.look);
        return false;
      }
      const goal = this.purseSpot();
      const k = smooth(t);
      f.look.root.position.set(f.from.x + (goal.x - f.from.x) * k, f.from.y + (goal.y - f.from.y) * k, f.from.z + (goal.z - f.from.z) * k);
      f.look.root.scale.setScalar(1 - k * 0.6);
      return true;
    });
    if (dt < 0) this.taken.clear();
  }

  private taken = new Set<number>();
  /** tandain power ini diambil pemain, bukan ilang sendiri */
  take(id: number): void {
    this.taken.add(id);
  }

  /** Titik 3D yang jatuhnya pas di kantong power di layar. */
  private purseSpot(): Point {
    const v = new Vector3((this.purse.x / this.width) * 2 - 1, 1 - (this.purse.y / this.height) * 2, 0.5).unproject(this.camera);
    const ray = v.sub(this.camera.position).normalize();
    return this.camera.position.clone().addScaledVector(ray, this.home.length() * 0.7);
  }

  private showMarks(marks: readonly Mark[]): void {
    const m = new Matrix4();
    const color = new Color();
    const pulse = 0.8 + Math.sin(this.now * 6) * 0.2;
    let edges = 0;
    this.labels = marks.flatMap((k) => (k.label ? [{ x: xOf(k.col), z: zOf(k.row), ...k.label }] : []));
    marks.forEach((mark, i) => {
      const [tint, strength] = MARK[mark.tone];
      const x = xOf(mark.col);
      const z = zOf(mark.row);
      this.marks.setMatrixAt(i, m.makeTranslation(x, 0.02, z));
      this.marks.setColorAt(i, color.set(tint).multiplyScalar(strength * pulse));
      if (mark.tone === "fusion" || mark.tone === "angkat") {
        this.edges.setMatrixAt(edges, m.makeTranslation(x, 0.045, z));
        this.edges.setColorAt(edges++, color.set(tint));
      }
    });
    this.marks.count = marks.length;
    this.edges.count = edges;
    for (const mesh of [this.marks, this.edges]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  private ghost: { key: string; rig: Rig; x: number; z: number; sway: number; scale: number; fit: number } | null = null;

  /** Karakter yang lagi ditarik. Posisinya ngejar jari terus-terusan, bukan lompat antar petak. */
  private showGhost(want: Ghost | null, dt: number): void {
    if (this.ghost && this.ghost.key !== want?.kind) {
      this.scene.remove(this.ghost.rig.root);
      this.ghost = null;
    }
    if (!want) return;
    if (!this.ghost) {
      const rig = buildFigure(want.kind, PLAIN, [], this.side, this.loan.mats, SIZE);
      this.ghost = { key: want.kind, rig, x: want.x, z: want.z, sway: 0, scale: rig.root.scale.x, fit: 1 };
      this.scene.add(rig.root);
    }
    const g = this.ghost;
    const before = g.x;
    g.x = damp(g.x, want.x, Math.max(dt, 1 / 120), want.held ? 42 : 20);
    g.z = damp(g.z, want.z, Math.max(dt, 1 / 120), want.held ? 42 : 20);
    // badannya keayun ngikutin arah tarikan
    g.sway = damp(g.sway, Math.max(-0.5, Math.min(0.5, (g.x - before) * 3)), Math.max(dt, 1 / 120), 10);
    const root = g.rig.root;
    root.position.set(g.x, (want.held ? 0.42 : 0.24) + Math.sin(this.now * 6) * 0.04, g.z);
    root.rotation.set(0, Math.PI / 2 - TURN, -g.sway);
    // di petak yang nggak boleh, dia ngecil: belum bisa ditaruh di situ
    g.fit = damp(g.fit, want.fits ? 1 : 0.78, Math.max(dt, 1 / 120), 14);
    root.scale.setScalar(g.scale * g.fit);
    root.visible = true;
  }

  /* ---------------------------------------------------------------- kejadian */

  private float(at: Point, text: string, color: string, size: number, life: number): void {
    if (this.texts.length < 40) this.texts.push({ born: this.now, life, at, text, color, size, drift: Math.random() * 24 - 12 });
  }

  consume(events: readonly SiegeEvent[]): void {
    const chest = (s: Spot, y = 0.62): Point => ({ x: xOf(s.x), y, z: zOf(s.row) });
    for (const e of events) {
      if (e.type === "attack") {
        const view = this.views.get(e.id);
        const riding = e.mount && view?.mount;
        const from = chest(e.from, riding ? 0.6 : 0.75 + (view?.mount?.seat ?? 0));
        const to = chest(e.to);
        if (riding) riding.attackAt = this.now;
        else if (view) view.attackAt = this.now;
        const kind = riding ? "maung" : view?.kind;
        const mine = view?.team === "guard";
        const power = 1 + e.tier * 0.28;
        const tint = e.tier > 0 ? TIER_COLOR[mine ? this.side : this.side === "hantu" ? "penjaga" : "hantu"][Math.min(3, e.tier)] : undefined;
        if (e.style === "teriak") {
          this.fx.scream(from, to, 0.06);
          if (tint) this.fx.ring({ ...to, y: 0.1 }, tint, 1 + e.tier * 0.4, 0.4, 0.2);
        } else if (e.style === "tusuk") this.fx.thrust(from, { ...to, x: Math.max(to.x, from.x + TILE.x * 1.9) }, tint ?? (kind && THRUST[kind]) ?? "#ffe9b0", power, 0.05);
        else if (e.style === "pukul" || e.style === "sapu") {
          const look = kind && MELEE[kind];
          this.fx.melee(from, to, e.style === "sapu" ? "sapu" : (look ?? "pukul"), 0.08);
          if (tint) {
            this.fx.ring({ ...to, y: 0.1 }, tint, 0.9 + e.tier * 0.45, 0.38, 0.12);
            this.fx.burst(to, tint, 4 + e.tier * 4, 2.6, 0.08, 4, 0.45);
          }
        } else if (e.boosts.length > 0 && !riding) {
          // pelurunya berubah pas ngelewatin penguat: setengah jalan pertama polos, sisanya udah nyala
          const via = Math.max(...e.boosts.map((b) => xOf(b.x)));
          const gate = { x: Math.max(from.x + 0.2, via), y: from.y, z: from.z };
          const part = Math.max(0.12, Math.min(0.85, (gate.x - from.x) / Math.max(0.5, to.x - from.x)));
          const life = Math.max(0.12, e.delay - 0.08);
          const last = e.boosts.at(-1);
          const glow = BOOST_COLOR[last?.kind ?? "obor"];
          const look = e.boosts.some((b) => b.kind === "obor") ? "api" : e.style;
          if (gate.x < to.x - 0.3) this.fx.projectile(from, gate, e.style, life * part, 0.08, power, tint);
          this.fx.projectile(gate.x < to.x - 0.3 ? gate : from, to, look, life * (gate.x < to.x - 0.3 ? 1 - part : 1), 0.08 + (gate.x < to.x - 0.3 ? life * part : 0), power * 1.25, glow);
          this.fx.flash({ ...gate, y: 0.85 }, glow, 1.1, 0.2, 0.08 + life * part);
          for (const v of this.views.values()) if (v.role === "penguat" && Math.abs(v.x - via) < 0.1 && Math.abs(v.z - from.z) < 0.1) v.attackAt = this.now + life * part;
        } else this.breath(from, to, e.style, Math.max(0.1, e.delay - 0.08), power, tint, Boolean(riding));
      } else if (e.type === "damage") {
        const view = this.views.get(e.id);
        if (view) {
          view.hitAt = this.now;
          view.recoil.v += (view.team === "guard" ? -1 : 1) * (e.amount >= 45 ? 2 : 0.9) * (view.boss ? 0.3 : 1);
          view.nod.v += 1.8;
        }
        if (e.amount >= 60) this.float(chest(e.at, 1.1), `${e.amount}`, "#ffb02e", 18, 0.8);
      } else if (e.type === "heal") this.fx.plus(chest(e.at, 0.8));
      else if (e.type === "die") {
        const foe = e.team === "raider";
        this.fx.soul(chest(e.at, 0.1), foe === (this.side === "penjaga") ? "#c79bff" : "#ffb347");
        if (e.boss) {
          for (let i = 0; i < 3; i++) this.fx.ring(chest(e.at, 0.1), "#ffd34d", 3.4, 0.8, i * 0.16);
          this.fx.flash(chest(e.at, 1), "#fff0b0", 6, 0.6);
          this.fx.shake = 0.6;
        }
      } else if (e.type === "dodge") this.float(chest(e.at, 1.2), "ngeles!", "#bdeeff", 12, 0.6);
      else if (e.type === "burn") this.fx.burst(chest(e.at, 0.7), "#ffb020", 4, 0.7, 0.07, -2, 0.45);
      else if (e.type === "splash") this.fx.burst(chest(e.at, 0.5), "#e0a45a", 12, 2.2, 0.07, 6);
      else if (e.type === "scream") {
        this.fx.scream(chest(e.from, 0.8), chest(e.to), 0);
        this.float(chest(e.from, 1.3), "HIHIHI!", "#ff8fc0", 13, 0.8);
      } else if (e.type === "drum") {
        for (let i = 0; i < 2; i++) this.fx.ring(chest(e.at, 0.1), "#ffd34d", 2, 0.55, i * 0.12);
        this.float(chest(e.at, 1.6), "TONG TONG!", "#ffd34d", 14, 0.8);
      } else if (e.type === "stomp") {
        const view = this.views.get(e.id);
        if (view) view.attackAt = this.now;
        this.fx.melee(chest(e.at, 1), chest(e.at), "gebuk", 0);
        this.fx.shake = Math.max(this.fx.shake, 0.3);
      } else if (e.type === "leap") {
        const view = this.views.get(e.id);
        if (view) this.fx.burst({ x: view.x, y: 0.1, z: view.z }, "#cbbf9d", 10, 1.4);
      } else if (e.type === "vanish") {
        this.fx.smoke(chest(e.from, 0), "#a46ad0");
        this.fx.smoke(chest(e.to, 0), "#c3173c");
      } else if (e.type === "steal") {
        if (e.amount < 0) this.float(chest(e.at, 1.2), `${Math.round(e.amount)} power`, "#ff9a9a", 12, 0.7);
      } else if (e.type === "place") this.fx.ring(chest(e.at, 0.08), "#ffffff", 0.85, 0.4, 0.2);
      else if (e.type === "react") this.react(e.id, chest(e.from), chest(e.at), e.to.map((t) => chest(t)));
      else if (e.type === "skill") {
        this.fx.ring(chest(e.at, 0.1), TIER_COLOR[this.side][2], 1.7, 0.5);
        this.float(chest(e.at, 1.7), e.name.toUpperCase(), TIER_COLOR[this.side][2], 20, 1.1);
      } else if (e.type === "ride") {
        this.fx.smoke(chest(e.at, 0), "#e8d8b0");
        this.fx.ring(chest(e.at, 0.1), FUSION_COLOR[this.side], 1.6, 0.5, 0.2);
        this.float(chest(e.at, 1.9), "NAIK!", FUSION_COLOR[this.side], 22, 1.1);
      } else if (e.type === "blast") {
        const view = this.views.get(e.id);
        if (view) view.attackAt = this.now;
        this.unleash(e.kind, view ? { x: view.x, y: 0.7, z: view.z } : chest(e.at, 0.7), chest(e.at, 0.5), e.to.map((t) => chest(t, 0.7)), e.delay);
      } else if (e.type === "trap") {
        for (const view of this.views.values()) if (view.kind === e.kind && Math.abs(view.x - xOf(e.at.x)) < 0.1 && view.z === zOf(e.at.row)) view.attackAt = this.now;
        this.spring(e.kind, chest(e.at, 0.4));
      } else if (e.type === "fuse") {
        const color = TIER_COLOR[this.side][Math.min(3, e.tier)] ?? FUSION_COLOR[this.side];
        if (e.evolved) this.fx.evolve({ ...chest(e.at), y: 0 }, color, e.tier);
        else this.fx.fusion({ ...chest(e.at), y: 0 }, null, color);
        this.float(chest(e.at, 1.95), e.evolved ? "BEREVOLUSI!" : `FUSION ${e.count}!`, color, e.evolved ? 28 : 22, 1.5);
        this.float(chest(e.at, 1.35), e.name, "#ffffff", 14, 1.8);
        this.lateBirth = { id: e.id, at: this.now + 0.42 };
      } else if (e.type === "ritual") this.float(chest(e.at, 1.7), "MAU GABUNG!", "#ff8fc0", 16, e.seconds);
      else if (e.type === "gabung") {
        // yang dua langsung ilang, bukan tumbang
        for (const id of e.gone) {
          const old = this.views.get(id);
          if (old) this.remove(old);
        }
        this.fx.fusion({ ...chest(e.at), y: 0 }, null, "#ff6a8a");
        this.fx.smoke(chest(e.from, 0), "#a46ad0");
        this.float(chest(e.at, 1.95), "GABUNG!", "#ff8fc0", 22, 1.3);
        this.float(chest(e.at, 1.35), e.name, "#ffffff", 13, 1.6);
      } else if (e.type === "phase") {
        for (let i = 0; i < 3; i++) this.fx.ring(chest(e.at, 0.1), "#ff5a3a", 2.6, 0.7, i * 0.14);
        this.fx.flash(chest(e.at, 1), "#ffb0a0", 4, 0.4);
        this.fx.shake = 0.5;
        this.float(chest(e.at, 2.3), `BABAK ${e.step}!`, "#ffd34d", 24, 1.4);
      } else if (e.type === "skillHit") {
        const view = this.views.get(e.id);
        if (view) view.attackAt = this.now;
        const color = e.burn ? "#ff8a2f" : e.freeze ? "#a8f0ff" : "#ffe27a";
        this.float(chest(e.at, 2.1), e.name.toUpperCase(), color, 18, 1.2);
        e.to.slice(0, 14).forEach((spot, i) => {
          const hit = chest(spot);
          this.fx.projectile(chest(e.at, 1.2), hit, e.burn ? "api" : e.freeze ? "es" : "orb", 0.28, i * 0.02, 1.4, color);
          this.fx.burst(hit, color, 6, 2, 0.08, 4, 0.5);
        });
        this.fx.shake = Math.max(this.fx.shake, 0.35);
      } else if (e.type === "rule") {
        if (e.phase !== "mulai") continue;
        if (e.rule === "salju") {
          for (let i = 0; i < 40; i++) this.fx.burst({ x: (Math.random() - 0.5) * YARD.x * 2, y: 0.4 + Math.random() * 1.6, z: (Math.random() - 0.5) * YARD.z * 2 }, "#dff4ff", 3, 2.4, 0.07, 1, 0.9);
          this.fx.shake = 0.3;
        } else this.fx.flash({ x: 0, y: 2, z: 0 }, "#ff6a6a", 9, 0.7);
      } else if (e.type === "dig") this.fx.smoke(chest(e.at, 0), "#c9b48a");
      else if (e.type === "collect") this.float(chest(e.at, 1), `+${e.value}`, POWER_COLOR[this.side], 17, 0.7);
      else if (e.type === "rescue") {
        this.fx.shake = 0.4;
        this.fx.ring({ x: xOf(BREACH_X), y: 0.1, z: zOf(e.row) }, POWER_COLOR[this.side], 1.8, 0.5);
      } else if (e.type === "breach") this.fx.shake = 0.8;
    }
  }

  /** Jurus besar: `from` = yang ngeluarin, `at` = titik jatuhnya. */
  private unleash(kind: BlastKind, from: Point, at: Point, to: readonly Point[], delay: number): void {
    const color = BLAST_COLOR[kind];
    const edge = xOf(TILES - 0.4);
    const row = Math.round(from.z / TILE.z + (LANES - 1) / 2);
    const rows = [row - 1, row, row + 1].filter((r) => r >= 0 && r < LANES).map(zOf);
    const ahead = Array.from({ length: TILES }, (_, col) => ({ x: xOf(col), y: 0.5, z: from.z })).filter((p) => p.x > from.x + 0.4);
    this.float({ ...from, y: 2 }, `${BLASTS[kind].name.toUpperCase()}!`, color, kind === "nuklir" ? 34 : 21, 1.2);
    if (kind === "sapu") this.fx.sweep(from, edge, rows, color);
    else if (kind === "laser") this.fx.laser({ ...from, x: from.x + 0.35 }, edge + 0.6, color, delay);
    else if (kind === "bakar") this.fx.inferno(ahead);
    else if (kind === "beku") this.fx.ice(ahead, 1.6);
    else if (kind === "petir") for (const t of to) this.fx.lightning(t, 0.45);
    else if (kind === "ombak") this.fx.tide(from, edge, rows, color);
    else if (kind === "meteor") this.fx.meteor(at, delay, () => this.fx.blast(at));
    else if (kind === "gempa") this.fx.quake(Array.from({ length: 14 }, (_, i) => ({ x: xOf(2 + ((i * 3) % (TILES - 2)) + 0.3), y: 0, z: zOf(i % LANES) })));
    else if (kind === "arwah") {
      to.forEach((t, i) => this.fx.projectile({ ...from, y: 0.9 + i * 0.12 }, t, "orb", Math.max(0.15, delay - i * 0.02), i * 0.03, 1.5, color));
      this.fx.plus({ ...from, y: 0.9 });
    } else {
      this.fx.nuke({ x: xOf(TILES * 0.62), y: 0, z: 0 }, YARD.x * 1.5, delay);
      for (const z of [0, 2, 4].map(zOf)) this.fx.inferno([5, 7].map((col) => ({ x: xOf(col), y: 0.5, z })));
    }
  }

  private reacted = new Map<ReactionId, number>();
  /** Tiap reaksi punya bentuk sendiri, jadi pemain hafal dari gambarnya. */
  private react(id: ReactionId, from: Point, at: Point, to: readonly Point[]): void {
    // yang nyala terus-terusan cukup sekali-sekali digambar, biar HP-nya nggak keteteran
    if (this.now - (this.reacted.get(id) ?? -1) < 0.14) return;
    this.reacted.set(id, this.now);
    const floor = { ...at, y: 0.1 };
    const word = REACT_WORD[id];
    const color = REACT_COLOR[id];
    if (word) this.float({ ...at, y: 1.25 }, word, color, 15, 0.7);
    if (id === "uap") {
      this.fx.smoke(floor, color);
      this.fx.ring(floor, color, 1.3, 0.45);
    } else if (id === "kejut") {
      this.fx.flash(at, "#ffffff", 1.6, 0.18);
      this.fx.burst(at, "#ff8a2f", 8, 3.4, 0.08, 3, 0.4);
      this.fx.burst(at, "#a8f0ff", 8, 3.4, 0.08, 3, 0.4);
    } else if (id === "badai-api") for (const t of to) this.fx.projectile(at, t, "api", 0.22, 0, 0.8);
    else if (id === "lahar" || id === "lumpur") this.fx.burst(floor, color, 12, 2.2, 0.09, 6, 0.6);
    else if (id === "arwah-api") {
      this.fx.soul(floor, "#ff9a4a");
      this.fx.burst(at, "#d08bff", 16, 4, 0.1, 2, 0.6);
      this.fx.ring(floor, "#ff8a2f", 1.9, 0.45);
    } else if (id === "beku") this.fx.ice([at], 1.2);
    else if (id === "petir") for (const t of to) this.fx.arc(at, t, color);
    else if (id === "berkah") {
      this.fx.plus({ ...at, y: 0.8 });
      this.fx.ring(floor, color, 1, 0.5);
    }
    else if (id === "badai-salju") for (const t of [at, ...to]) this.fx.burst({ ...t, y: 0.9 }, color, 10, 1.6, 0.07, 1.4, 0.8);
    else if (id === "bongkah") {
      this.fx.burst(at, color, 12, 3, 0.12, 7, 0.6);
      this.fx.ring(floor, color, 1.1, 0.4);
    } else if (id === "rapuh") this.fx.ring({ ...at, y: 0.7 }, color, 0.8, 0.5);
    else if (id === "pasir") this.fx.gust(floor, 1.4);
    else if (id === "gema") this.fx.ring({ ...from, y: 0.8 }, color, 1.1, 0.5);
    else this.fx.ring({ ...from, y: 0.1 }, color, 1, 0.5);
  }

  /** Serangan jarak jauh. Napas naga keluar tiga bola beruntun. */
  private breath(from: Point, to: Point, style: Projectile, life: number, power: number, tint: string | undefined, mount: boolean): void {
    const start = { ...from, x: from.x + (to.x > from.x ? 0.3 : -0.3) };
    if (!mount) return this.fx.projectile(start, to, style, life, 0.08, power, tint);
    for (let i = 0; i < 3; i++) this.fx.projectile(start, { ...to, x: to.x + (i - 1) * 0.35 }, style, life + i * 0.04, 0.06 + i * 0.07, 1.15, tint);
  }

  private spring(kind: TrapKind, at: Point): void {
    if (kind === "jaring") {
      this.fx.ring({ ...at, y: 0.1 }, "#e0c48a", 1.9, 0.5);
      this.fx.burst(at, "#e0c48a", 14, 2.4, 0.07, 3, 0.6);
      this.float({ ...at, y: 1.3 }, "kejaring!", "#ffe9b0", 15, 0.9);
    } else if (kind === "tawon") {
      this.fx.burst({ ...at, y: 0.7 }, "#ffd34d", 26, 3.2, 0.06, -0.5, 0.8);
      this.float({ ...at, y: 1.4 }, "BZZZ!", "#ffd34d", 18, 0.9);
    } else if (kind === "sumur") {
      this.fx.soul({ ...at, y: 0.1 }, "#2fd0c0");
      this.fx.ring({ ...at, y: 0.1 }, "#2fd0c0", 1.3, 0.6);
      this.float({ ...at, y: 1.3 }, "nyemplung!", "#a8f0ff", 16, 1);
    } else if (kind === "paku") {
      this.fx.burst(at, "#c07bff", 14, 2.2, 0.08, 2, 0.6);
      this.fx.ring({ ...at, y: 0.1 }, "#c07bff", 1.2, 0.5);
      this.float({ ...at, y: 1.3 }, "disantet!", "#d9b8ff", 16, 1);
    } else if (kind === "mercon") {
      this.fx.blast(at);
      this.float({ ...at, y: 1.5 }, "DUARR!", "#ffb02e", 26, 0.9);
    } else if (kind === "pisang") {
      this.fx.burst(at, "#ffe06a", 14, 3, 0.09, 6, 0.6);
      this.float({ ...at, y: 1.3 }, "kepleset!", "#ffe06a", 15, 0.9);
    } else if (kind === "akar") {
      this.fx.burst(at, "#7fd05a", 14, 1.6, 0.09, -1, 0.7);
      this.fx.ring({ ...at, y: 0.1 }, "#7fd05a", 1, 0.5);
      this.float({ ...at, y: 1.3 }, "kelilit!", "#a8f080", 15, 0.9);
    } else {
      this.fx.soul({ ...at, y: 0.1 }, "#a06aff");
      this.fx.smoke({ ...at, y: 0 }, "#4a2a70");
      this.fx.ring({ ...at, y: 0.1 }, "#8a4ae0", 1.3, 0.6);
      this.float({ ...at, y: 1.3 }, "ketelen!", "#d9b8ff", 16, 1);
    }
  }

  /** hasil fusion baru jatuh pas cahayanya meledak */
  private lateBirth: { id: number; at: number } | null = null;

  /* ---------------------------------------------------------------- gambar */

  render(dt: number, now: number): void {
    this.now = now;
    if (this.lateBirth) {
      const view = this.views.get(this.lateBirth.id);
      if (view) {
        view.born = this.lateBirth.at;
        this.lateBirth = null;
      }
    }
    for (const view of this.views.values()) {
      view.rig.root.visible = now >= view.born;
      if (view.mount) view.mount.rig.root.visible = now >= view.born;
      for (const pal of view.pals) pal.rig.root.visible = now >= view.born;
    }
    this.yard.tick(now);
    this.fx.update(dt);
    const shake = this.fx.shake * this.fx.shake;
    this.camera.position.set(this.home.x + Math.sin(now * 0.25) * 0.18 + Math.sin(now * 71) * shake * 0.6, this.home.y + Math.cos(now * 83) * shake * 0.4, this.home.z + Math.sin(now * 67) * shake * 0.4);
    this.camera.lookAt(this.look);
    this.loan.renderer.render(this.scene, this.camera);
    for (const root of this.warming) this.scene.remove(root);
    this.warming = [];
    this.drawLabels();
  }

  private write(text: string, x: number, y: number, color: string, size: number): void {
    const c = this.overlay;
    c.font = `400 ${size}px "Lilita One", Fredoka, system-ui, sans-serif`;
    c.textAlign = "center";
    c.lineJoin = "round";
    c.lineWidth = Math.max(3, size * 0.24);
    c.strokeStyle = "#160a2a";
    c.strokeText(text, x, y);
    c.fillStyle = color;
    c.fillText(text, x, y);
  }

  /** Angka fusion di kiri bar darah. */
  private badge(x: number, y: number, view: View): void {
    const c = this.overlay;
    c.fillStyle = "#160a2a";
    c.beginPath();
    c.arc(x, y, 8, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = TIER_COLOR[this.side][Math.min(3, view.tier)] ?? "#ffffff";
    c.beginPath();
    c.arc(x, y, 6.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#1c0d06";
    c.font = '600 9px Fredoka, system-ui, sans-serif';
    c.textAlign = "center";
    c.fillText(`${view.fusions}`, x, y + 3.2);
  }

  private bar(view: View): void {
    const c = this.overlay;
    const p = this.screen({ x: view.rig.root.position.x, y: view.rig.height + view.lift + 0.12, z: view.z });
    const w = view.boss ? 62 : 26;
    const h = view.boss ? 6 : 4;
    view.trail = Math.max(view.hp, view.trail - 0.012);
    c.fillStyle = "#0d0620";
    c.beginPath();
    c.roundRect(p.x - w / 2 - 1.5, p.y - h / 2 - 1.5, w + 3, h + 3, 3);
    c.fill();
    c.fillStyle = "#fff6e0";
    c.fillRect(p.x - w / 2, p.y - h / 2, w * view.trail, h);
    const mine = view.team === "guard";
    c.fillStyle = mine ? (view.hp > 0.35 ? "#7de35c" : "#ffb02e") : "#ff5f5f";
    c.fillRect(p.x - w / 2, p.y - h / 2, w * view.hp, h);
    c.fillStyle = "rgba(255,255,255,.35)";
    c.fillRect(p.x - w / 2, p.y - h / 2, w * view.hp, 1.2);
    if (view.fusions > 0) this.badge(p.x - w / 2 - 6, p.y, view);
  }

  /** Petak gelap ditutup sekali jalan (biar tumpukannya nggak dobel gelap), purnama ngemerahin layar. */
  private shade(c: CanvasRenderingContext2D): void {
    if (this.moon) {
      c.fillStyle = "rgba(190,30,60,.14)";
      c.fillRect(0, 0, this.width, this.height);
      const [x, y, r] = [this.width * 0.8, this.height * 0.09, Math.max(12, this.height * 0.045)];
      c.fillStyle = "#ffd9c0";
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    if (this.dark.length === 0) return;
    c.beginPath();
    for (const { col, row } of this.dark) {
      const [x, z, w, d] = [xOf(col), zOf(row), TILE.x / 2, TILE.z / 2];
      // sisi belakang diangkat dikit biar badan yang berdiri di situ ikut ketutup
      const corners = [{ x: x - w, y: 0, z: z + d }, { x: x + w, y: 0, z: z + d }, { x: x + w, y: 0.55, z: z - d }, { x: x - w, y: 0.55, z: z - d }].map((p) => this.screen(p));
      corners.forEach((p, i) => (i === 0 ? c.moveTo(p.x, p.y) : c.lineTo(p.x, p.y)));
      c.closePath();
    }
    c.fillStyle = "rgba(8,4,26,.62)";
    c.fill();
  }

  private drawLabels(): void {
    const c = this.overlay;
    const k = this.loan.labels.width / this.width;
    c.setTransform(k, 0, 0, k, 0, 0);
    c.clearRect(0, 0, this.width, this.height);
    this.shade(c);
    for (const view of this.bars) if (this.now >= view.born) this.bar(view);
    for (const l of this.labels) {
      const p = this.screen({ x: l.x, y: 1.15, z: l.z });
      const bob = l.fresh ? Math.sin(this.now * 6 + l.x) * 2.5 : 0;
      this.write(l.text, p.x, Math.max(20, p.y + bob), l.fresh ? "#ffe14a" : "#eafff2", l.fresh ? 24 : 11);
    }
    this.texts = this.texts.filter((t) => this.now - t.born < t.life);
    for (const t of this.texts) {
      const age = (this.now - t.born) / t.life;
      const p = this.screen(t.at);
      c.globalAlpha = 1 - age ** 3;
      const punch = age < 0.14 ? 0.6 + (age / 0.14) * 0.7 : 1.3 - Math.min(0.3, (age - 0.14) * 1.5);
      this.write(t.text, Math.max(40, Math.min(this.width - 40, p.x + t.drift * age)), Math.max(20, p.y - age * 26), t.color, t.size * punch);
      c.globalAlpha = 1;
    }
  }
}
