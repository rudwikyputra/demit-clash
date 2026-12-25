/**
 * Penampil 3D mode adventure. Numpang mesin gambar punya `Stage` (satu WebGL buat dua mode),
 * tapi adegan, kamera, dan bidaknya sendiri.
 */
import {
  AdditiveBlending, type CanvasTexture, CircleGeometry, Color, DirectionalLight, DoubleSide, Fog, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  PerspectiveCamera, PlaneGeometry, RingGeometry, Scene, Sprite, Vector3, type WebGLRenderer, type Texture,
} from "three";
import type { GuardKind } from "../../engine/adventure/guards.ts";
import type { Level } from "../../engine/adventure/levels.ts";
import { BREACH_X, type Fighter, LANES, type Siege, type SiegeEvent, type Spot, TICK, TILES } from "../../engine/adventure/siege.ts";
import type { Side } from "../../engine/types.ts";
import type { AttackStyle } from "../../engine/units.ts";
import { disposeScenery } from "../three/arena.ts";
import { haloTexture } from "../three/arena-art.ts";
import type { Materials } from "../three/builder.ts";
import { Effects, type Melee, type Point } from "../three/fx.ts";
import { clayModel, type Rig } from "../three/models.ts";
import { ATTACK_SECONDS, damp, drop as dropIn, smooth, type Spring, spring, springStep } from "../three/motion.ts";
import { applyPose } from "../three/pose.ts";
import { RESCUE_AT, TILE, xOf, YARD, zOf } from "./place.ts";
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
}

const MARK: Record<MarkTone, [string, number]> = {
  boleh: ["#eafff2", 0.3], fusion: ["#ffd34d", 0.6], tolak: ["#ff5d5d", 0.34], angkat: ["#6fd8ff", 0.5], jangkauan: ["#ffffff", 0.12],
};
const FUSION_COLOR: Record<Side, string> = { hantu: "#c07bff", penjaga: "#ffd34d" };
/** ukuran karakter di lapangan */
const SIZE = 0.69;
const BOSS_SIZE = 1.55;
/** badan serong ke kamera, biar mukanya keliatan */
const TURN = 0.62;
/** bagian layar yang disisain buat tombol */
const SAFE = { top: 0.15, bottom: 0.2, left: 0.17, right: 0.055 };
const DEATH_SECONDS = 0.8;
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
  ice: Mesh | null;
  stars: Sprite[];
  trail: number;
  hp: number;
  fused: boolean;
  boss: boolean;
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

const MELEE: Partial<Record<GuardKind, Melee>> = {
  samurai: "tebas", ninja: "tebas", ksatria: "tebas", gende: "cakar", babi: "cakar", vampir: "cakar", serigala: "cakar", sundel: "cakar",
  hansip: "gebuk", sumo: "gebuk", oni: "gebuk", pocong: "gebuk",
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
  private home = new Vector3();
  private look = new Vector3();
  private now = 0;
  private quality: Quality = "tinggi";
  private side: Side;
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
    for (const mesh of [this.marks, this.edges, this.blobs]) {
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
    for (const mesh of [this.marks, this.edges, this.blobs]) {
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
    const dpr = this.quality === "tinggi" ? Math.min(2, window.devicePixelRatio || 1) : 1;
    if (width === this.width && height === this.height && dpr === this.dpr) return;
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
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

  /** Petak yang dipencet. `lift` = jari nutupin, jadi sasarannya digeser ke atas. */
  pick(clientX: number, clientY: number, lift = 0): { col: number; row: number } | null {
    const { x, y } = this.local(clientX, clientY);
    const ray = new Vector3((x / this.width) * 2 - 1, 1 - ((y - lift) / this.height) * 2, 0.5).unproject(this.camera).sub(this.camera.position);
    if (ray.y >= -1e-4) return null;
    const t = -this.camera.position.y / ray.y;
    const col = Math.round((this.camera.position.x + ray.x * t) / TILE.x + (TILES - 1) / 2);
    const row = Math.round((this.camera.position.z + ray.z * t) / TILE.z + (LANES - 1) / 2);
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

  private make(f: Fighter): View {
    const side: Side = f.team === "guard" ? this.side : this.side === "hantu" ? "penjaga" : "hantu";
    const rig = clayModel(f.kind, f.mate, side, this.loan.mats, "ringan");
    const boss = f.team === "raider" && f.boss;
    const size = SIZE * (boss ? BOSS_SIZE : 1);
    rig.root.scale.multiplyScalar(size);
    rig.height *= size;
    rig.root.traverse((o) => {
      if (o instanceof Mesh) o.castShadow = o.receiveShadow = false;
    });
    let aura: Mesh | null = null;
    if (f.mate) {
      aura = new Mesh(new RingGeometry(0.42, 0.53, 30), new MeshBasicMaterial({ color: FUSION_COLOR[side], transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }));
      aura.rotation.x = -Math.PI / 2;
      aura.scale.setScalar(boss ? 1.6 : 1);
      this.scene.add(aura);
    }
    this.scene.add(rig.root);
    const view: View = {
      id: f.id, kind: f.kind, team: f.team, rig, scale: rig.root.scale.x, x: xOf(f.team === "guard" ? f.col : f.x), z: zOf(f.row), lift: 0, walk: 0, speed: 0,
      phase: f.id * 1.7, born: f.team === "guard" ? this.now : -9, attackAt: -9, style: f.spec.style, hitAt: -9, recoil: spring(), nod: spring(), diedAt: 0, aura, ice: null, stars: [],
      trail: 1, hp: 1, fused: f.mate !== null, boss,
    };
    this.views.set(f.id, view);
    return view;
  }

  private remove(view: View): void {
    this.scene.remove(view.rig.root);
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
    const pose = applyPose(view.rig, {
      time: frozen ? 0 : this.now, phase: view.phase, walk: view.walk, amp, attackAge: frozen ? ATTACK_SECONDS : this.now - view.attackAt, style: view.style, nod: view.nod.x,
    });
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
  show(siege: Siege, alpha: number, marks: readonly Mark[], dt: number, ghost: { kind: GuardKind; col: number; row: number } | null): void {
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
      }
      view.style = f.spec.style;
      view.hp = f.hp / f.maxHp;
      const frozen = time < f.frozenUntil;
      this.pose(view, dt, frozen);
      this.status(view, frozen, time < f.stunUntil);
      if (time < f.burnUntil && Math.random() < dt * 9) this.fx.burst({ x: view.x, y: 0.3 + Math.random() * 0.6, z: view.z }, "#ff7b25", 2, 0.6, 0.07, -2.5, 0.45);
      if (view.hp < 0.995 || view.boss) this.bars.push(view);
    }
    for (const view of [...this.views.values()]) if (!seen.has(view.id)) this.fall(view);
    this.showRescues(siege, dt);
    this.showDrops(siege, dt);
    this.showMarks(marks);
    this.showGhost(ghost);
    this.showBlobs();
  }

  /** Tumbang: kelempar ke belakang, mentul, tenggelam. */
  private fall(view: View): void {
    if (!view.diedAt) {
      view.diedAt = this.now;
      view.rig.eyes?.scale.set(1, 0.12, 1);
      if (view.ice) view.ice.visible = false;
      for (const star of view.stars) star.visible = false;
      if (view.aura) view.aura.visible = false;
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
    for (const v of this.views.values()) if (!v.diedAt) put(v.rig.root.position.x, v.z, (v.boss ? 1.7 : 1) * Math.max(0.4, 1 - v.lift * 0.4));
    for (const r of this.rescues) if (r.visible) put(r.position.x, r.position.z, 1.1);
    this.blobs.count = n;
    this.blobs.instanceMatrix.needsUpdate = true;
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

  private ghost: { key: string; root: Rig["root"] } | null = null;

  /** Bayangan karakter yang mau ditaruh, di petak yang ditunjuk. */
  private showGhost(want: { kind: GuardKind; col: number; row: number } | null): void {
    if (this.ghost && this.ghost.key !== want?.kind) {
      this.scene.remove(this.ghost.root);
      this.ghost = null;
    }
    if (!want) return;
    if (!this.ghost) {
      const rig = clayModel(want.kind, null, this.side, this.loan.mats, "ringan");
      rig.root.scale.multiplyScalar(SIZE);
      rig.root.rotation.y = Math.PI / 2 - TURN;
      this.ghost = { key: want.kind, root: rig.root };
      this.scene.add(rig.root);
    }
    this.ghost.root.position.set(xOf(want.col), 0.28 + Math.sin(this.now * 6) * 0.05, zOf(want.row));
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
        const from = chest(e.from, 0.75);
        const to = chest(e.to);
        if (view) view.attackAt = this.now;
        if (e.style === "teriak") this.fx.scream(from, to, 0.06);
        else if (e.style === "pukul" || e.style === "sapu") {
          const look = view && MELEE[view.kind];
          this.fx.melee(from, to, e.style === "sapu" ? "sapu" : (look ?? "pukul"), 0.08);
        } else this.fx.projectile({ ...from, x: from.x + (to.x > from.x ? 0.3 : -0.3) }, to, e.style, Math.max(0.1, e.delay - 0.08), 0.08);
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
      else if (e.type === "fuse") {
        this.fx.fusion({ ...chest(e.at), y: 0 }, null, FUSION_COLOR[this.side]);
        this.float(chest(e.at, 1.9), "FUSION!", FUSION_COLOR[this.side], 24, 1.3);
        this.float(chest(e.at, 1.35), e.name, "#ffffff", 14, 1.7);
        this.lateBirth = { id: e.id, at: this.now + 0.42 };
      } else if (e.type === "dig") this.fx.smoke(chest(e.at, 0), "#c9b48a");
      else if (e.type === "collect") this.float(chest(e.at, 1), `+${e.value}`, POWER_COLOR[this.side], 17, 0.7);
      else if (e.type === "rescue") {
        this.fx.shake = 0.4;
        this.fx.ring({ x: xOf(BREACH_X), y: 0.1, z: zOf(e.row) }, POWER_COLOR[this.side], 1.8, 0.5);
      } else if (e.type === "breach") this.fx.shake = 0.8;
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
    for (const view of this.views.values()) view.rig.root.visible = now >= view.born;
    this.yard.tick(now);
    this.fx.update(dt);
    const shake = this.fx.shake * this.fx.shake;
    this.camera.position.set(this.home.x + Math.sin(now * 0.25) * 0.18 + Math.sin(now * 71) * shake * 0.6, this.home.y + Math.cos(now * 83) * shake * 0.4, this.home.z + Math.sin(now * 67) * shake * 0.4);
    this.camera.lookAt(this.look);
    this.loan.renderer.render(this.scene, this.camera);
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
  }

  private drawLabels(): void {
    const c = this.overlay;
    const k = this.loan.labels.width / this.width;
    c.setTransform(k, 0, 0, k, 0, 0);
    c.clearRect(0, 0, this.width, this.height);
    for (const view of this.bars) if (this.now >= view.born) this.bar(view);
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
