import {
  AdditiveBlending, BackSide, Box3, BufferAttribute, CanvasTexture, CircleGeometry, Color, DirectionalLight, DoubleSide, Fog, Group, HemisphereLight,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  RingGeometry, Scene, SphereGeometry, Sprite, SRGBColorSpace, type Texture, Vector3, WebGLRenderer, type WebGLRenderTarget,
} from "three";
import { type Battle, type BattleEvent, type Fighter, FREEZE_SECONDS, METEOR_FALL, TICK } from "../../engine/battle.ts";
import { type Army, type Cell, COLS, type Origin, ROWS, type Side, type UnitKind } from "../../engine/types.ts";
import { type AttackStyle, isUnitKind, specOf } from "../../engine/units.ts";
import { type GuardKind, isMeld, isProducer, isTrap, sideOf } from "../../engine/adventure/guards.ts";
import { type Stack, standFigure } from "../adventure/wujud.ts";
import { type Arena, buildArena, disposeScenery, fogColor } from "./arena.ts";
import { createMaterials, type Materials } from "./builder.ts";
import { Effects, type Point, type Melee } from "./fx.ts";
import { type Dress, PLAIN } from "./clay/trim.ts";
import { BOARD, cellPos, cellX, cellZ } from "./layout.ts";
import { buildModel, clayModel, type Rig } from "./models.ts";
import { ATTACK_SECONDS, damp, drop, smooth, type Spring, spring, springStep } from "./motion.ts";
import { applyPose } from "./pose.ts";

const SIDE_COLOR: Record<Side, string> = { hantu: "#c79bff", penjaga: "#ffb347" };
const FUSION_COLOR: Record<Side, string> = { hantu: "#c07bff", penjaga: "#ffd34d" };

export type Tone = "ok" | "gold" | "selected" | "target" | "hover" | "range";
export interface PadMark {
  cell: Cell;
  tone: Tone;
}
const PAD: Record<Tone, [string, number]> = {
  ok: ["#5dffa8", 0.42], gold: ["#ffd34d", 0.6], selected: ["#ffffff", 0.55], target: ["#ff5d5d", 0.5], hover: ["#ffffff", 0.75], range: ["#ff8a6a", 0.22],
};

export type Quality = "tinggi" | "hemat";
export type Demo = "diam" | "jalan" | "serang";
export type PickMode = "petak" | "badan" | "campur";

/** Gaya sabetan ngikutin senjata atau cakar si karakter. */
const MELEE_LOOK: Partial<Record<UnitKind, Melee>> = {
  samurai: "tebas", ninja: "tebas", ksatria: "tebas",
  gende: "cakar", babi: "cakar", vampir: "cakar", serigala: "cakar", tuyul: "cakar", sundel: "cakar", wewe: "cakar", kunti: "cakar",
  hansip: "gebuk", sumo: "gebuk", oni: "gebuk", pocong: "gebuk",
};

function meleeLook(kind: UnitKind | undefined, style: "pukul" | "sapu"): Melee {
  if (style === "sapu") return "sapu";
  return (kind && MELEE_LOOK[kind]) ?? "pukul";
}

interface View {
  kind: UnitKind;
  rig: Rig;
  side: Side;
  x: number;
  z: number;
  lift: number;
  yaw: number;
  walk: number;
  speed: number;
  born: number;
  attackAt: number;
  attackDx: number;
  attackDz: number;
  style: AttackStyle;
  hitAt: number;
  /** arah pukulan terakhir yang kena dia */
  hurtDx: number;
  hurtDz: number;
  recoilX: Spring;
  recoilZ: Spring;
  nod: Spring;
  phase: number;
  diedAt: number;
  blob: Mesh;
  extras: Group;
  shield: Mesh;
  ice: Mesh;
  stars: Sprite[];
  auraRing: Mesh | null;
  motes: Sprite[];
  stored: { col: number; row: number };
  hidden: boolean;
  /** sisa darah lama yang masih nyusut, biar pukulan barusan keliatan */
  trail: number;
}

/** jenis tulisan melayang: kena biasa, kena telak, obat, atau seruan */
type FloatStyle = "hit" | "big" | "heal" | "word";

interface FloatText {
  style: FloatStyle;
  /** geseran ke samping selama naik (piksel) */
  drift: number;
  born: number;
  life: number;
  at: Point;
  text: string;
  color: string;
  size: number;
}

interface Status {
  view: View;
  hp: number | null;
  maxHp: number;
  shield: number;
  badge: boolean;
  /** level karakter; 1 nggak ditulis */
  rank: number;
}

const TILT = 0.06;
/** lama animasi tumbang */
const DEATH_SECONDS = 0.9;
/** lama kamera turun pas perang mulai */
const INTRO_SECONDS = 1.3;
/** bagian layar yang disisain buat tombol, dalam pecahan tinggi atau lebar */
const SAFE = { top: 0.18, bottom: 0.2, side: 0.18 };
/** tinggi ruang di atas petak paling jauh buat kepala karakter */
const UNIT_HEADROOM = 1;
/** ukuran bidak di papan: cukup jelas tapi nggak saling nutupin */
/** serong badan pasukan sendiri waktu diam (radian) */
const OWN_TURN = 1.2;
const UNIT_SCALE = 0.8;

/** warna cahaya tiap dunia: dari atas, pantulan bawah, dan bulan */
const SKIES: Record<Origin, { above: string; below: string; sun: string }> = {
  nusantara: { above: "#c4ccff", below: "#8a6a44", sun: "#fff0d2" },
  jepang: { above: "#ffc4e0", below: "#7a5a54", sun: "#ffe6dc" },
  eropa: { above: "#b4ccff", below: "#4a5a50", sun: "#e2ecff" },
};

/** Bayangan bulat yang pinggirnya lembut. */
function softDisc(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const c = canvas.getContext("2d");
  if (c) {
    const g = c.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  }
  return new CanvasTexture(canvas);
}

const wrapAngle = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (current: number, goal: number, dt: number, rate: number): number => current + (goal - current) * (1 - Math.exp(-dt * rate));

export class Stage {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(36, 1, 0.5, 90);
  private mats: Materials = createMaterials();
  private arena: Arena;
  private fx = new Effects();
  private views = new Map<string, View>();
  private pads: Mesh[] = [];
  private sun = new DirectionalLight("#fff1d6", 2.4);
  private hemi = new HemisphereLight("#b9a6ff", "#6a5230", 1.15);
  /** lampu isi dari arah kamera, biar karakter nggak gelap di atas lantai */
  private fill = new DirectionalLight("#ffffff", 1.1);
  private env: WebGLRenderTarget | null = null;
  private shadowMap = softDisc();
  private battleSince: number | null = null;
  /** lagi nampilin satu karakter dari deket */
  private closeUp: "badan" | "muka" | null = null;
  /** tinggi bidak yang lagi dipajang, buat ngarahin kamera ke mukanya */
  private closeHeight = 1.7;
  /** pake model tanah liat yang lebih realistis */
  private sculpted = true;
  private sway = 0;
  private overlay: CanvasRenderingContext2D;
  private gl: HTMLCanvasElement;
  private labels: HTMLCanvasElement;
  private host: HTMLElement;
  private texts: FloatText[] = [];
  private statuses: Status[] = [];
  private flip = 1;
  private quality: Quality = "tinggi";
  private now = 0;
  private width = 1;
  private height = 1;
  private cameraHome = new Vector3();
  private cameraLook = new Vector3();
  private cameraNow = new Vector3();
  private lookNow = new Vector3();
  private banner: string | null = null;
  private burnAccum = 0;
  /** tampilan lagi diputar 90 derajat lewat CSS (HP dipegang tegak) */
  turned = false;
  /** dipanggil pas meteor beneran nabrak tanah di layar */
  onImpact: () => void = () => {};

  constructor(host: HTMLElement, gl: HTMLCanvasElement, labels: HTMLCanvasElement) {
    this.host = host;
    this.gl = gl;
    this.labels = labels;
    this.renderer = new WebGLRenderer({ canvas: gl, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    const ctx = labels.getContext("2d");
    if (!ctx) throw new Error("kanvas nggak didukung");
    this.overlay = ctx;

    this.scene.background = new Color(fogColor(this.world));
    this.scene.fog = new Fog(fogColor(this.world), 20, 46);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1536, 1536);
    this.sun.shadow.radius = 3;
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -9;
    cam.right = cam.top = 9;
    cam.near = 1;
    cam.far = 30;
    this.sun.shadow.bias = -0.001;
    this.sun.shadow.normalBias = 0.03;
    this.light();
    this.arena = buildArena(this.mats, this.world);
    this.scene.add(this.hemi, this.sun, this.fill, this.arena.root, this.fx.root);

    const disc = new CircleGeometry(0.52, 28);
    const rim = new RingGeometry(0.49, 0.57, 28);
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const pad = new Mesh(disc, new MeshBasicMaterial({ color: "#ffffff", transparent: true, depthWrite: false }));
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(cellX(col), 0.03, cellZ(row));
        const edge = new Mesh(rim, new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.9, depthWrite: false }));
        edge.position.z = 0.005;
        pad.add(edge);
        pad.visible = false;
        this.pads.push(pad);
        this.scene.add(pad);
      }
    }
    this.setView("penjaga");
  }

  private world: Origin = "nusantara";

  /** Ganti lapangan, langit, dan warna cahaya sesuai dunia yang lagi dimainin. */
  setWorld(world: Origin): void {
    if (world === this.world) return;
    this.world = world;
    this.scene.remove(this.arena.root);
    disposeScenery(this.arena.root, this.mats);
    this.arena = buildArena(this.mats, world);
    this.scene.add(this.arena.root);
    const look = SKIES[world];
    this.scene.background = new Color(fogColor(world));
    if (this.scene.fog instanceof Fog) this.scene.fog.color.set(fogColor(world));
    this.hemi.color.set(look.above);
    this.hemi.groundColor.set(look.below);
    this.sun.color.set(look.sun);
    this.light();
    for (const light of this.arena.lights) light.visible = this.quality === "tinggi";
    this.setView(this.flip > 0 ? "penjaga" : "hantu");
  }

  /** Peta pantulan dari warna langit dunia ini: sisi bidak yang nggak kena matahari tetep berbentuk. */
  private light(): void {
    const look = SKIES[this.world];
    const room = new Scene();
    const shell = new SphereGeometry(10, 24, 16);
    const at = shell.getAttribute("position");
    const above = new Color(look.above);
    const below = new Color(look.below);
    const mixed = new Color();
    const colors = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) mixed.copy(below).lerp(above, smooth(at.getY(i) / 14 + 0.5)).toArray(colors, i * 3);
    shell.setAttribute("color", new BufferAttribute(colors, 3));
    const dome = new Mesh(shell, new MeshBasicMaterial({ vertexColors: true, side: BackSide }));
    const panel = new PlaneGeometry(5, 5);
    const lamps = ([[look.sun, 4, -6, 6, 4], ["#8fb4ff", 2.2, 7, 3, -5]] as const).map(([color, strength, x, y, z]) => {
      const lamp = new Mesh(panel, new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), side: DoubleSide }));
      lamp.position.set(x, y, z);
      lamp.lookAt(0, 0, 0);
      return lamp;
    });
    room.add(dome, ...lamps);
    const generator = new PMREMGenerator(this.renderer);
    this.env?.dispose();
    this.env = generator.fromScene(room, 0.04);
    generator.dispose();
    for (const mesh of [dome, ...lamps]) mesh.material.dispose();
    shell.dispose();
    panel.dispose();
    this.scene.environment = this.env.texture;
    this.scene.environmentIntensity = 0.55;
  }

  /** Pinjemin mesin gambarnya ke mode adventure: satu WebGL buat dua mode. */
  lend(): { renderer: WebGLRenderer; mats: Materials; host: HTMLElement; gl: HTMLCanvasElement; labels: HTMLCanvasElement; environment: Texture | null } {
    // abis dipinjem ukurannya bisa berubah, jadi diitung ulang waktu balik
    this.width = 0;
    return { renderer: this.renderer, mats: this.mats, host: this.host, gl: this.gl, labels: this.labels, environment: this.scene.environment };
  }

  /** Kubu pemain selalu di bawah: kameranya yang pindah ke belakang dia. */
  setView(player: Side): void {
    this.flip = player === "penjaga" ? 1 : -1;
    this.arena.tallVillage.visible = this.flip < 0;
    this.arena.tallHantu.visible = this.flip > 0;
    this.sun.position.set(-6.5 * this.flip, 9.5, 5 * this.flip);
    this.fill.position.set(3 * this.flip, 4, 10 * this.flip);
    this.frameCamera();
  }

  /** pengali ketajaman gambar, diturunin kalau HP-nya keteteran */
  sharpness = 1;

  resize(): void {
    const width = Math.max(120, this.host.clientWidth);
    const height = Math.max(120, this.host.clientHeight);
    const dpr = (this.quality === "tinggi" ? Math.min(2, window.devicePixelRatio || 1) : 1) * this.sharpness;
    if (width === this.width && height === this.height && this.renderer.getPixelRatio() === dpr) return;
    this.width = width;
    this.height = height;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    const sharp = Math.min(2, window.devicePixelRatio || 1);
    this.labels.width = Math.round(width * sharp);
    this.labels.height = Math.round(height * sharp);
    this.frameCamera();
  }

  /**
   * Atur jarak kamera biar seluruh lapangan muat di bagian layar yang nggak ketutup tombol.
   * Sisa layar di kanan kirinya diisi suasana kampung.
   */
  private frameCamera(): void {
    const aspect = this.width / this.height;
    this.camera.aspect = aspect;
    this.camera.fov = 30;
    const elevation = (42 * Math.PI) / 180;
    const corners: Vector3[] = [];
    for (const x of [-BOARD.x, BOARD.x]) {
      for (const z of [-BOARD.z, BOARD.z]) corners.push(new Vector3(x, 0, z), new Vector3(x, UNIT_HEADROOM, z));
    }
    // batas aman di layar (-1..1): atas buat papan nama, bawah buat bangku karakter
    const top = 1 - 2 * SAFE.top;
    const bottom = -1 + 2 * SAFE.bottom;
    const side = 1 - 2 * SAFE.side;
    let aim = 0;
    let distance = 20;
    const look = (): void => {
      this.camera.position.set(0, Math.sin(elevation) * distance, (Math.cos(elevation) * distance + aim) * this.flip);
      this.camera.lookAt(0, 0, aim * this.flip);
      this.camera.updateMatrixWorld();
      this.camera.updateProjectionMatrix();
    };
    for (let pass = 0; pass < 5; pass++) {
      let near = 4;
      let far = 90;
      for (let i = 0; i < 24; i++) {
        distance = (near + far) / 2;
        look();
        const points = corners.map((c) => c.clone().project(this.camera));
        const ys = points.map((p) => p.y);
        const fits = Math.max(...ys) - Math.min(...ys) <= top - bottom && points.every((p) => Math.abs(p.x) <= side);
        if (fits) far = distance;
        else near = distance;
      }
      distance = far;
      look();
      const ys = corners.map((c) => c.clone().project(this.camera).y);
      const off = (Math.max(...ys) + Math.min(...ys)) / 2 - (top + bottom) / 2;
      aim -= off * distance * 0.5 * Math.tan((this.camera.fov * Math.PI) / 360);
    }
    look();
    this.cameraHome.copy(this.camera.position);
    this.cameraNow.copy(this.camera.position);
    this.cameraLook.set(0, 0, aim * this.flip);
    this.lookNow.copy(this.cameraLook);
    if (this.scene.fog instanceof Fog) {
      this.scene.fog.near = distance + 6;
      this.scene.fog.far = distance + 26;
    }
  }

  setQuality(quality: Quality): void {
    this.quality = quality;
    const high = quality === "tinggi";
    this.sun.castShadow = high;
    for (const light of this.arena.lights) light.visible = high;
    this.fx.density = high ? 1 : 0.4;
    for (const view of this.views.values()) this.outline(view.rig);
    this.width = 0;
    this.resize();
  }

  /** Ganti antara model boneka lama dan model tanah liat. */
  setSculpted(on: boolean): void {
    if (on === this.sculpted) return;
    this.sculpted = on;
    this.reset();
  }

  /** garis tepi cuma dipake di grafis tinggi: nambah sekali gambar per bidak */
  private outline(rig: Rig): void {
    const shell = rig.root.getObjectByName("garis-tepi");
    if (shell) shell.visible = this.quality === "tinggi";
  }

  private createView(kind: UnitKind, mate: UnitKind | null, x: number, z: number, born: number, rank = 1): View {
    const rig = buildModel(kind, mate, this.mats, this.sculpted, rank);
    this.outline(rig);
    rig.root.scale.multiplyScalar(UNIT_SCALE);
    rig.height *= UNIT_SCALE;
    rig.root.userData["scale"] = rig.root.scale.x;
    // muter badan dulu baru miring, biar miringnya selalu ke arah yang sama di layar
    rig.root.rotation.order = "XZY";
    const spec = specOf(kind, mate);
    const side = spec.side;
    const blob = new Mesh(new CircleGeometry(0.36 * rig.height, 24), new MeshBasicMaterial({ map: this.shadowMap, color: "#05020d", transparent: true, opacity: 0.7, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2;
    // cincin warna kubu di kaki, biar kawan-lawan kebaca sekilas
    const foot = new Mesh(new RingGeometry(0.34, 0.43, 32), new MeshBasicMaterial({ color: SIDE_COLOR[side], transparent: true, opacity: 0.6, blending: AdditiveBlending, depthWrite: false }));
    foot.position.z = 0.004;
    blob.add(foot);
    const extras = new Group();
    const shield = new Mesh(new SphereGeometry(1.05, 16, 12), new MeshBasicMaterial({ color: "#ffd34d", transparent: true, opacity: 0.26, blending: AdditiveBlending, depthWrite: false }));
    const cage = new Mesh(shield.geometry, new MeshBasicMaterial({ color: "#fff2a8", wireframe: true, transparent: true, opacity: 0.35, depthWrite: false }));
    cage.scale.setScalar(1.02);
    shield.add(cage);
    shield.position.y = 0.95;
    const ice = new Mesh(new SphereGeometry(0.95, 7, 5), new MeshStandardMaterial({ color: "#bdeeff", emissive: "#2a6f9a", roughness: 0.12, metalness: 0.1, flatShading: true, transparent: true, opacity: 0.55, depthWrite: false }));
    ice.position.y = 0.85;
    ice.scale.set(0.9, 1.15, 0.9);
    shield.visible = ice.visible = false;
    const stars = [0, 1, 2].map(() => {
      const star = this.fx.glow("#ffe27a", 0.3);
      star.visible = false;
      extras.add(star);
      return star;
    });
    let auraRing: Mesh | null = null;
    const motes: Sprite[] = [];
    if (mate) {
      auraRing = new Mesh(new RingGeometry(0.66, 0.82, 36), new MeshBasicMaterial({ color: FUSION_COLOR[side], transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }));
      auraRing.rotation.x = -Math.PI / 2;
      auraRing.position.y = 0.05;
      extras.add(auraRing);
      for (let i = 0; i < 3; i++) {
        const mote = this.fx.glow(FUSION_COLOR[side], 0.34);
        motes.push(mote);
        extras.add(mote);
      }
    }
    extras.add(shield, ice);
    // tameng, es, dan bintang pusing ngikutin ukuran bidak
    extras.scale.setScalar(0.72);
    rig.root.position.set(x, 0, z);
    blob.position.set(x, 0.025, z);
    extras.position.set(x, 0, z);
    this.scene.add(rig.root, blob, extras);
    return {
      kind, rig, side, x, z, lift: 0, yaw: this.facing(side, 0, 0, x), walk: 0, speed: 0, born, attackAt: -9, attackDx: 0, attackDz: 0,
      style: spec.style, hitAt: -9, hurtDx: 0, hurtDz: 0, recoilX: spring(), recoilZ: spring(), nod: spring(), phase: x * 1.9 + z * 0.7,
      diedAt: 0, blob, extras, shield, ice, stars, auraRing, motes,
      stored: { col: 0, row: 0 }, hidden: false, trail: 1,
    };
  }

  private drop(key: string): void {
    const view = this.views.get(key);
    if (!view) return;
    // bentuk bidak disimpen buat dipake ulang, jadi nggak dibuang di sini
    this.scene.remove(view.rig.root, view.blob, view.extras);
    // peta cahaya dipake bareng, jadi cuma bahan punya bidak ini yang dibuang
    for (const root of [view.blob, view.extras]) {
      root.traverse((o) => {
        if (o instanceof Mesh) {
          o.geometry.dispose();
          if (o.material instanceof MeshBasicMaterial || o.material instanceof MeshStandardMaterial) o.material.dispose();
        } else if (o instanceof Sprite) o.material.dispose();
      });
    }
    this.views.delete(key);
  }

  reset(): void {
    for (const key of [...this.views.keys()]) this.drop(key);
    this.fx.clear();
    this.texts = [];
  }

  /**
   * Arah hadap. Tanpa sasaran, bidak ngadep wilayah lawan (dengan sedikit serong
   * ke tengah); kalau lagi nyerang atau jalan, ngadep ke arah itu.
   */
  private facing(side: Side, dx: number, dz: number, x: number): number {
    // hantu ada di z negatif jadi ngadep +z, penjaga sebaliknya
    const front = side === "hantu" ? 0 : Math.PI;
    if (Math.abs(dx) < 0.01 && Math.abs(dz) < 0.01) {
      // pasukan sendiri (di bawah layar) serong ke tengah, biar mukanya ikut keliatan
      const mine = (side === "penjaga") === this.flip > 0;
      if (mine) return front + (x <= 0 ? 1 : -1) * (side === "hantu" ? 1 : -1) * OWN_TURN;
      return front + (side === "hantu" ? -1 : 1) * x * 0.07;
    }
    return Math.atan2(dx, dz);
  }

  private animate(view: View, dt: number, goalYaw: number, frozen: boolean): void {
    const { rig } = view;
    view.yaw += wrapAngle(goalYaw - view.yaw) * (1 - Math.exp(-dt * 11));
    const amp = frozen ? 0 : Math.min(1, view.speed / 1.3);
    if (!frozen) {
      // kepala ketinggalan dikit dari badan, mentul abis kena pukul
      springStep(view.nod, amp * 0.12, dt, 90, 9);
      springStep(view.recoilX, 0, dt, 170, 15);
      springStep(view.recoilZ, 0, dt, 170, 15);
    }
    const age = frozen ? ATTACK_SECONDS : this.now - view.attackAt;
    const pose = applyPose(rig, {
      time: frozen ? 0 : this.now, phase: view.phase, walk: view.walk, amp, attackAge: age, style: view.style, nod: view.nod.x,
    });
    const born = drop(this.now - view.born);
    const dropIn = born.height * 2.4;
    const hit = this.now - view.hitAt;
    const flinch = hit >= 0 && hit < 0.22 ? Math.sin((Math.PI * hit) / 0.22) : 0;
    const squash = pose.squash + born.squash * 0.22 + flinch * 0.11;
    const base = rig.root.userData["scale"];
    const scale = typeof base === "number" ? base : 1;
    rig.root.position.set(
      view.x + view.attackDx * pose.reach + view.recoilX.x,
      pose.y + view.lift + dropIn,
      view.z + view.attackDz * pose.reach + view.recoilZ.x,
    );
    // badan direbahin dikit menjauhi kamera, ditambah oleng kalau abis kena pukul
    rig.root.rotation.set(-TILT * this.flip + view.recoilZ.x * 0.9, view.yaw, -view.recoilX.x * 0.9);
    rig.root.scale.set(scale * (1 + squash * 0.75), scale * (1 - squash), scale * (1 + squash * 0.75));

    const height = pose.y + view.lift + dropIn;
    view.blob.position.set(rig.root.position.x, 0.025, rig.root.position.z);
    view.blob.scale.setScalar(Math.max(0.35, 1 - height * 0.24));
    view.extras.position.set(rig.root.position.x, height * 0.6, rig.root.position.z);
    if (view.auraRing) {
      view.auraRing.position.y = 0.05 - height * 0.6;
      view.auraRing.rotation.z = this.now;
      view.auraRing.scale.setScalar(1 + Math.sin(this.now * 4) * 0.06);
    }
    view.motes.forEach((mote, i) => {
      const a = this.now * 2.4 + (i * Math.PI * 2) / 3;
      mote.position.set(Math.cos(a) * 0.72, 0.4 + ((this.now * 0.6 + i / 3) % 1) * 1.3, Math.sin(a) * 0.72);
    });
  }

  private setMarks(marks: readonly PadMark[]): void {
    for (const pad of this.pads) pad.visible = false;
    const pulse = 1 + Math.sin(this.now * 6) * 0.05;
    for (const mark of marks) {
      const pad = this.pads[mark.cell.row * COLS + mark.cell.col];
      if (!pad || !(pad.material instanceof MeshBasicMaterial)) continue;
      const [color, opacity] = PAD[mark.tone];
      pad.visible = true;
      pad.scale.setScalar(mark.tone === "hover" ? 1.18 : pulse);
      pad.material.color.set(color);
      pad.material.opacity = opacity;
      const edge = pad.children[0];
      if (edge instanceof Mesh && edge.material instanceof MeshBasicMaterial) edge.material.color.set(color);
    }
  }

  /** Layar nyusun: pasukan sendiri keliatan, lawan masih disembunyiin. */
  /** Satu karakter di tengah lapangan, kameranya deket: buat halaman pratinjau. */
  showcase(kind: UnitKind, mate: UnitKind | null, demo: Demo, yaw: number, dt: number, zoom: "badan" | "muka" = "badan"): void {
    this.battleSince = null;
    this.closeUp = zoom;
    this.banner = null;
    this.statuses = [];
    this.setMarks([]);
    const key = `x:${kind},${mate}`;
    for (const other of [...this.views.keys()]) {
      if (other !== key) this.drop(other);
    }
    let view = this.views.get(key);
    if (!view) {
      view = this.createView(kind, mate, 0, 0, this.now);
      view.phase = 0;
      this.views.set(key, view);
      this.fx.ring({ x: 0, y: 0.08, z: 0 }, "#ffffff", 1.2, 0.5, 0.25);
    }
    this.closeHeight = view.rig.height;
    const facing = yaw + (this.flip > 0 ? 0 : Math.PI);
    view.yaw = facing;
    view.speed = demo === "jalan" ? 1.3 : 0;
    view.walk += demo === "jalan" ? dt * 9 : 0;
    if (demo === "serang" && this.now - view.attackAt > 1.1 && this.now - view.born > 0.8) {
      view.attackAt = this.now;
      view.attackDx = Math.sin(facing);
      view.attackDz = Math.cos(facing);
      const from = { x: 0, y: 1, z: 0 };
      const to = { x: view.attackDx * 2.3, y: 0.7, z: view.attackDz * 2.3 };
      if (view.style === "teriak") this.fx.scream(from, to, 0.08);
      else if (view.style === "tusuk") this.fx.thrust(from, to, "#ffe9b0");
      else if (view.style === "pukul" || view.style === "sapu") this.fx.melee(from, { x: view.attackDx * 1.35, y: 0.95, z: view.attackDz * 1.35 }, meleeLook(view.kind, view.style));
      else this.fx.projectile(from, to, view.style, 0.34, 0.1);
    }
    this.animate(view, dt, facing, false);
  }

  /** `ranks` = level upgrade karakter pemain, biar perlengkapannya langsung keliatan waktu nyusun. */
  showSetup(army: Army, marks: readonly PadMark[], dt: number, ranks: Partial<Record<UnitKind, number>> = {}, face?: (x: number) => number): void {
    this.battleSince = null;
    this.closeUp = null;
    const rankOf = (p: Army[number]): number => ((ranks[p.kind] ?? 1) + (p.mate ? (ranks[p.mate] ?? 1) : (ranks[p.kind] ?? 1))) / 2;
    const wanted = new Map(army.map((p) => [`s:${p.col},${p.row},${p.kind},${p.mate},${rankOf(p)}`, p]));
    for (const key of [...this.views.keys()]) {
      if (!wanted.has(key)) this.drop(key);
    }
    this.statuses = [];
    for (const [key, p] of wanted) {
      let view = this.views.get(key);
      if (!view) {
        const at = cellPos(p);
        view = this.createView(p.kind, p.mate, at.x, at.z, this.now, rankOf(p));
        this.views.set(key, view);
        this.fx.ring({ x: at.x, y: 0.08, z: at.z }, "#ffffff", 0.95, 0.45, 0.22);
      }
      view.speed = 0;
      this.animate(view, dt, face?.(view.x) ?? this.facing(view.side, 0, 0, view.x), false);
      const rank = Math.round(rankOf(p));
      if (p.mate || rank > 1) this.statuses.push({ view, hp: null, maxHp: 0, shield: 0, badge: p.mate !== null, rank });
    }
    this.setMarks(marks);
    this.banner = "Lawan juga lagi nyusun pasukan";
  }

  /** Lobi: dua kubu mejeng madep kamera, tanpa petak pilihan dan tulisan. */
  showLobby(cast: Army, dt: number, ranks: Partial<Record<UnitKind, number>> = {}): void {
    this.showSetup(cast, [], dt, ranks, (x) => -x * 0.12);
    this.statuses = [];
    this.banner = null;
  }

  showBattle(battle: Battle, alpha: number, marks: readonly PadMark[], dt: number): void {
    this.battleSince ??= this.now;
    this.closeUp = null;
    this.banner = null;
    this.statuses = [];
    const time = battle.time + Math.min(TICK, alpha);
    const seen = new Set<string>();
    for (const f of battle.fighters) {
      const key = `b:${f.id}`;
      let view = this.views.get(key);
      if (!view) {
        if (f.hp <= 0) continue;
        const at = cellPos(f);
        view = this.createView(f.kind, f.mate, at.x, at.z, -9, f.rank);
        this.views.set(key, view);
      }
      seen.add(key);
      view.stored = { col: f.col, row: f.row };
      if (f.hp <= 0) {
        this.die(key, view);
        continue;
      }
      this.follow(view, f, time, dt);
      const shield = f.shield > 0 && time < f.shieldUntil ? f.shield : 0;
      this.statuses.push({ view, hp: f.hp / f.maxHp, maxHp: f.maxHp, shield, badge: f.mate !== null, rank: Math.round(f.rank) });
    }
    for (const key of [...this.views.keys()]) {
      if (!seen.has(key)) this.drop(key);
    }
    this.burnAccum += dt;
    if (this.burnAccum > 0.12) {
      this.burnAccum = 0;
      for (const f of battle.fighters) {
        const view = this.views.get(`b:${f.id}`);
        if (view && f.hp > 0 && f.nextBurn > 0 && battle.time <= f.burnUntil) {
          this.fx.burst({ x: view.x, y: 0.5 + Math.random() * 0.8, z: view.z }, "#ff7b25", 3, 0.7, 0.09, -2.5, 0.5);
        }
      }
    }
    this.setMarks(marks);
  }

  /** Tumbang: kelempar ke arah pukulan, mentul, terus tenggelam. */
  private die(key: string, view: View): void {
    if (!view.diedAt) {
      view.diedAt = this.now;
      view.rig.eyes?.scale.set(1, 0.12, 1);
    }
    const age = (this.now - view.diedAt) / DEATH_SECONDS;
    if (age >= 1) {
      this.drop(key);
      return;
    }
    const base = view.rig.root.userData["scale"];
    const scale = typeof base === "number" ? base : 1;
    const fall = smooth(age / 0.45);
    const bounce = age > 0.45 && age < 0.65 ? Math.sin((Math.PI * (age - 0.45)) / 0.2) * 0.12 : 0;
    const sink = smooth((age - 0.65) / 0.35);
    const back = view.side === "hantu" ? -1 : 1;
    view.rig.root.rotation.set(back * fall * 1.45 * (1 - bounce), view.yaw, 0);
    view.rig.root.position.set(view.x + view.hurtDx * fall * 0.45, Math.sin(Math.PI * Math.min(1, age / 0.45)) * 0.35 + bounce - sink * 0.6, view.z + view.hurtDz * fall * 0.45);
    view.rig.root.scale.setScalar(scale * (1 - sink * 0.7));
    view.extras.visible = false;
    view.blob.position.set(view.rig.root.position.x, 0.025, view.rig.root.position.z);
    view.blob.visible = age < 0.65;
  }

  private follow(view: View, f: Fighter, time: number, dt: number): void {
    const to = cellPos(f);
    const progress = f.moveDur > 0 ? Math.max(0, Math.min(1, (time - f.moveStart) / f.moveDur)) : 1;
    const teleporting = progress < 1 && f.teleporting;
    let x = to.x;
    let z = to.z;
    let lift = 0;
    if (teleporting) {
      view.hidden = true;
      view.x = x;
      view.z = z;
    } else {
      view.hidden = false;
      if (progress < 1) {
        const from = cellPos({ col: f.fromCol, row: f.fromRow });
        x = from.x + (to.x - from.x) * progress;
        z = from.z + (to.z - from.z) * progress;
        if (f.jumping) lift = Math.sin(Math.PI * progress) * 1.7;
      }
      const nx = ease(view.x, x, dt, 16);
      const nz = ease(view.z, z, dt, 16);
      const moved = Math.hypot(nx - view.x, nz - view.z);
      view.speed = ease(view.speed, dt > 0 ? moved / dt : 0, dt, 9);
      view.walk += moved * 5.2;
      view.x = nx;
      view.z = nz;
    }
    view.lift = lift;
    view.rig.root.visible = view.blob.visible = view.extras.visible = !view.hidden;
    const frozen = time < f.frozenUntil;
    const stunned = time < f.stunUntil;
    const attacking = this.now - view.attackAt < 0.6;
    view.style = f.spec.style;
    let goal = view.yaw;
    if (!frozen && !stunned) {
      const from = cellPos({ col: f.fromCol, row: f.fromRow });
      if (attacking) goal = this.facing(view.side, view.attackDx, view.attackDz, view.x);
      else if (view.speed > 0.25) goal = this.facing(view.side, x - view.x || to.x - from.x, z - view.z || to.z - from.z, view.x);
      else goal = this.facing(view.side, 0, 0, view.x);
    }
    this.animate(view, dt, goal, frozen);
    view.ice.visible = frozen;
    if (frozen) view.ice.scale.set(0.9, 1.15, 0.9).multiplyScalar(0.85 + 0.15 * ((f.frozenUntil - time) / FREEZE_SECONDS));
    const shielded = f.shield > 0 && time < f.shieldUntil;
    view.shield.visible = shielded;
    if (shielded) {
      view.shield.rotation.y = this.now * 1.4;
      view.shield.scale.setScalar(1 + Math.sin(this.now * 7) * 0.035);
    }
    view.stars.forEach((star, i) => {
      star.visible = stunned && !frozen;
      const a = this.now * 6 + (i * Math.PI * 2) / 3;
      star.position.set(Math.cos(a) * 0.42, view.rig.height + 0.06, Math.sin(a) * 0.42);
    });
  }

  private float(at: Point, text: string, color: string, size: number, life: number, style: FloatStyle = "word"): void {
    const drift = style === "hit" || style === "big" ? Math.random() * 36 - 18 : 0;
    this.texts.push({ born: this.now, life, at, text, color, size, style, drift });
  }

  consume(events: readonly BattleEvent[], battle: Battle): void {
    const chest = (c: Cell, y = 0.85): Point => ({ x: cellX(c.col), y, z: cellZ(c.row) });
    for (const e of events) {
      if (e.type === "attack") {
        const view = this.views.get(`b:${e.attacker}`);
        const from = chest(e.from, 1);
        const to = chest(e.to);
        if (view) {
          const length = Math.hypot(to.x - from.x, to.z - from.z) || 1;
          view.attackAt = this.now;
          view.attackDx = (to.x - from.x) / length;
          view.attackDz = (to.z - from.z) / length;
          view.style = e.style;
          for (const target of this.views.values()) {
            if (target.stored.col !== e.to.col || target.stored.row !== e.to.row || target.side === view.side) continue;
            target.hurtDx = view.attackDx;
            target.hurtDz = view.attackDz;
          }
        }
        // nunggu ayunannya nyampe dulu baru efeknya keluar
        if (e.style === "teriak") this.fx.scream(from, to, 0.08);
        else if (e.style === "tusuk") this.fx.thrust(from, to, "#ffe9b0");
        else if (e.style === "pukul" || e.style === "sapu") this.fx.melee(from, to, meleeLook(view?.kind, e.style));
        else this.fx.projectile(from, to, e.style, 0.24, 0.1);
      } else if (e.type === "damage") {
        const view = this.views.get(`b:${e.id}`);
        if (view) {
          view.hitAt = this.now;
          const push = e.amount >= 40 ? 3.4 : 1.9;
          view.recoilX.v += view.hurtDx * push;
          view.recoilZ.v += view.hurtDz * push;
          view.nod.v += 2.4;
        }
        if (e.amount >= 40) this.fx.shake = Math.max(this.fx.shake, 0.3);
        const p = chest(e.at, 1.6);
        const big = e.amount >= 40;
        this.float({ ...p, x: p.x + Math.random() * 0.5 - 0.25 }, `${e.amount}`, big ? "#ff9a2e" : "#ffffff", big ? 21 : 14, big ? 0.9 : 0.65, big ? "big" : "hit");
      } else if (e.type === "heal") {
        this.fx.plus(chest(e.at, 1.1));
        this.float(chest(e.at, 1.8), `+${e.amount}`, "#4dffa0", 17, 0.85, "heal");
      } else if (e.type === "die") {
        this.fx.soul(chest(e.at, 0.2), SIDE_COLOR[e.side]);
      } else if (e.type === "jump") {
        const view = this.views.get(`b:${e.id}`);
        if (view) this.fx.burst({ x: view.x, y: 0.1, z: view.z }, "#cbbf9d", 12, 1.6);
      } else if (e.type === "teleport") {
        this.fx.smoke(chest(e.from, 0), "#a46ad0");
        this.fx.smoke(chest(e.to, 0), "#c3173c");
      } else if (e.type === "scream") {
        this.fx.ring({ ...chest(e.to), y: 0.1 }, "#ff8fc0", 1.2, 0.6);
        this.float(chest(e.from, 2.1), "HIHIHI!", "#ff8fc0", 15, 0.9);
      } else if (e.type === "kentongan") {
        const at = { ...chest(e.at), y: 0.1 };
        for (let i = 0; i < 3; i++) this.fx.ring(at, "#ffd34d", 2.8, 0.65, i * 0.12);
        this.float(chest(e.at, 2.3), "TONG TONG!", "#ffd34d", 18, 0.9);
      } else if (e.type === "splash") {
        this.fx.burst(chest(e.at, 0.7), "#e0a45a", 18, 2.6, 0.08, 6);
      } else if (e.type === "dodge") {
        this.float(chest(e.at, 1.9), "ngeles!", "#bdeeff", 14, 0.7);
      } else if (e.type === "burn") {
        this.fx.burst(chest(e.at, 1), "#ffb020", 5, 0.8, 0.08, -2, 0.5);
      } else if (e.type === "steal") {
        this.fx.burst(chest(e.at, 1.4), "#8fe6ff", 4, 1, 0.06, -2);
      } else if (e.type === "skill") {
        this.skill(e, battle);
      }
    }
  }

  private skill(e: Extract<BattleEvent, { type: "skill" }>, battle: Battle): void {
    const at = { x: cellX(e.at.col), y: 0, z: cellZ(e.at.row) };
    const living = battle.fighters.filter((f) => f.hp > 0);
    const spot = (c: Cell): Point => ({ x: cellX(c.col), y: 0, z: cellZ(c.row) });
    const shout = (text: string, color: string, point: Point = at): void => this.float({ ...point, y: 2.8 }, text, color, 24, 1.2);
    if (e.skill === "petir") {
      this.fx.lightning(at);
      shout("PETIR!", "#ffe45c");
    } else if (e.skill === "obat") {
      this.fx.mend(at);
      shout("OBAT!", "#7dffb4");
    } else if (e.skill === "ngebut") {
      const friends = living.filter((f) => f.side === e.side);
      this.fx.haste(friends.map(spot));
      shout("NGEBUT!", "#ffd34d", { x: 0, y: 0, z: cellZ(e.side === "hantu" ? 1 : 4) });
    } else if (e.skill === "api") {
      const rows = e.side === "hantu" ? [3, 4, 5] : [0, 1, 2];
      for (const f of living) {
        if (f.col === e.at.col && f.side !== e.side && !rows.includes(f.row)) rows.push(f.row);
      }
      this.fx.inferno(rows.sort().map((row) => spot({ col: e.at.col, row })));
      shout("API!", "#ff9d4a");
    } else if (e.skill === "angin") {
      this.fx.gust({ x: 0, y: 0, z: at.z }, BOARD.x * 2);
      shout("ANGIN!", "#c8f4ff", { x: 0, y: 0, z: at.z });
    } else if (e.skill === "meteor") {
      this.fx.meteor(at, METEOR_FALL, () => this.onImpact());
      this.float({ ...at, y: 2.8 }, "METEOR!", "#ff9d6a", 24, 1.2);
    } else if (e.skill === "beku") {
      const rows = e.side === "hantu" ? [3, 4, 5] : [0, 1, 2];
      for (const f of battle.fighters) {
        if (f.hp > 0 && f.col === e.at.col && f.side !== e.side && !rows.includes(f.row)) rows.push(f.row);
      }
      this.fx.ice(rows.sort().map((row) => ({ x: at.x, y: 0, z: cellZ(row) })), FREEZE_SECONDS);
      this.fx.flash({ ...at, y: 1.5 }, "#8fe0ff", 9, 0.5);
      this.float({ ...at, y: 2.8 }, "BEKU!", "#bdeeff", 24, 1.2);
    } else {
      this.fx.shieldUp(at);
      this.float({ ...at, y: 2.6 }, "TAMENG!", "#ffe27a", 22, 1.1);
    }
  }

  /** Efek gabung: dipanggil dari layar nyusun. */
  fusion(cell: Cell, source: Cell | null, side: Side, name: string): void {
    const at = { ...cellPos(cell), y: 0 };
    this.fx.fusion(at, source ? { ...cellPos(source), y: 0 } : null, FUSION_COLOR[side]);
    this.float({ ...at, y: 2.6 }, "FUSION!", FUSION_COLOR[side], 28, 1.4);
    this.float({ ...at, y: 1.9 }, name, "#ffffff", 17, 1.8);
    // model barunya baru muncul pas cahayanya meledak
    const key = [...this.views.keys()].find((k) => k.startsWith(`s:${cell.col},${cell.row},`));
    if (key) this.drop(key);
    this.pendingBorn.set(`${cell.col},${cell.row}`, this.now + 0.5);
  }

  private pendingBorn = new Map<string, number>();

  private renderedAt = 0;

  /** `dt` 0 berarti lagi jeda. */
  render(dt: number, now: number): void {
    this.now = now;
    // efek jalan sesuai jam beneran, biar tetep pas walau HP-nya patah-patah
    const elapsed = dt === 0 || !this.renderedAt ? 0 : Math.min(0.25, now - this.renderedAt);
    this.renderedAt = now;
    for (const [key, view] of this.views) {
      if (!key.startsWith("s:")) continue;
      const cell = key.slice(2).split(",").slice(0, 2).join(",");
      const born = this.pendingBorn.get(cell);
      if (born === undefined) continue;
      view.born = born;
      this.pendingBorn.delete(cell);
    }
    for (const [key, view] of this.views) {
      if (key.startsWith("s:")) view.rig.root.visible = view.blob.visible = view.extras.visible = now >= view.born;
    }
    this.arena.tick(now);
    this.fx.update(elapsed);
    this.moveCamera(elapsed);
    this.renderer.render(this.scene, this.camera);
    this.drawLabels();
  }

  /**
   * Pas nyusun kameranya diem. Pas perang: turun dari atas, terus ngayun pelan
   * biar kerasa dalemnya lapangan.
   */
  private moveCamera(dt: number): void {
    const age = this.battleSince === null ? null : this.now - this.battleSince;
    const rise = age === null ? 0 : 1 - smooth(age / INTRO_SECONDS);
    this.sway = damp(this.sway, age !== null && age > INTRO_SECONDS ? 1 : 0, dt, 1.2);
    const shake = this.fx.shake * this.fx.shake;
    const goal = this.cameraHome.clone();
    goal.x += Math.sin(this.now * 0.27) * 0.55 * this.sway * this.flip;
    goal.y += rise * 4.5 + Math.sin(this.now * 0.19) * 0.25 * this.sway;
    goal.z += rise * 2.5 * this.flip;
    const look = this.cameraLook.clone();
    if (this.closeUp) {
      if (this.closeUp === "muka") {
        const face = this.closeHeight * 0.76;
        goal.set(0, face + 0.28, (1 + this.closeHeight * 0.75) * this.flip);
        look.set(0, face, 0);
      } else {
        goal.set(0, 2.9, 6.6 * this.flip);
        look.set(0, 0.95, 0);
      }
    }
    const follow = dt > 0 ? 1 - Math.exp(-dt * 7) : 0;
    this.cameraNow.lerp(goal, follow);
    this.lookNow.lerp(look, follow);
    this.camera.position.set(
      this.cameraNow.x + Math.sin(this.now * 71) * shake * 0.7,
      this.cameraNow.y + Math.cos(this.now * 83) * shake * 0.5,
      this.cameraNow.z + Math.sin(this.now * 67) * shake * 0.5,
    );
    this.camera.lookAt(this.lookNow);
  }

  /** Posisi di layar (piksel CSS relatif ke lapangan). */
  private screen(p: Point): { x: number; y: number } {
    const v = new Vector3(p.x, p.y, p.z).project(this.camera);
    return { x: ((v.x + 1) / 2) * this.width, y: ((1 - v.y) / 2) * this.height };
  }

  private write(text: string, x: number, y: number, color: string | CanvasGradient, size: number): void {
    const c = this.overlay;
    c.font = `400 ${size}px "Lilita One", Fredoka, system-ui, sans-serif`;
    c.textAlign = "center";
    c.lineWidth = Math.max(3.5, size * 0.24);
    c.lineJoin = "round";
    c.strokeStyle = "#160a2a";
    c.strokeText(text, x, y);
    c.fillStyle = color;
    c.fillText(text, x, y);
  }

  /** Bar darah: bingkai gelap, isi warna kubu, garis tiap 50 darah, sisa pukulan yang nyusut, dan tameng putih. */
  private healthBar(status: Status, x: number, y: number): void {
    const { view, hp, maxHp, shield } = status;
    if (hp === null) return;
    const c = this.overlay;
    const w = 34;
    const h = 5;
    const left = x - w / 2;
    const top = y - h / 2;
    const block = (from: number, width: number, color: string | CanvasGradient): void => {
      if (width <= 0) return;
      c.fillStyle = color;
      c.fillRect(left + from, top, width, h);
    };
    view.trail = Math.max(hp, view.trail - 0.012);
    c.fillStyle = "#0d0620";
    c.beginPath();
    c.roundRect(left - 2, top - 2, w + 4, h + 4, 4);
    c.fill();
    c.strokeStyle = view.side === "penjaga" ? "#ffd58a" : "#cdb2ff";
    c.lineWidth = 1;
    c.stroke();
    block(0, w * view.trail, "#fff6e0");
    const fill = c.createLinearGradient(0, top, 0, top + h);
    const [light, dark] = view.side === "penjaga" ? ["#ffe27a", "#f08a1c"] : ["#e2a6ff", "#8a43e8"];
    fill.addColorStop(0, light ?? "#fff");
    fill.addColorStop(1, dark ?? "#888");
    block(0, w * hp, fill);
    if (shield > 0 && maxHp > 0) {
      const size = Math.min(w, (w * shield) / maxHp);
      block(Math.min(w * hp, w - size), size, "rgba(214,244,255,.92)");
    }
    c.fillStyle = "rgba(255,255,255,.35)";
    c.fillRect(left, top, w * hp, 1.5);
    c.fillStyle = "rgba(13,6,32,.75)";
    for (let mark = 50; mark < maxHp; mark += 50) c.fillRect(left + (w * mark) / maxHp - 0.5, top, 1, h * 0.7);
  }

  /** Cipratan bintang di belakang angka pukulan telak. */
  private burstMark(x: number, y: number, r: number): void {
    const c = this.overlay;
    c.fillStyle = "rgba(214,40,30,.85)";
    c.beginPath();
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const out = i % 2 ? r * 0.55 : r * (i % 4 ? 0.95 : 1.15);
      const px = x + Math.cos(a) * out * 1.25;
      const py = y + Math.sin(a) * out * 0.8;
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    }
    c.closePath();
    c.fill();
  }

  private drawFloat(t: FloatText): void {
    const c = this.overlay;
    const age = (this.now - t.born) / t.life;
    const p = this.screen(t.at);
    c.globalAlpha = 1 - age * age * age;
    // muncul membesar, terus nyusut dikit ke ukuran aslinya
    const punch = age < 0.12 ? 0.6 + (age / 0.12) * 0.9 : 1 + Math.max(0, 0.28 - age) * 3.1;
    const size = t.size * punch;
    const rise = t.style === "word" ? age * 24 : Math.sin(Math.min(1, age * 1.3) * Math.PI * 0.5) * 34;
    const x = Math.max(46, Math.min(this.width - 46, p.x + t.drift * age));
    const y = Math.max(22, p.y - rise);
    let color: string | CanvasGradient = t.color;
    if (t.style === "big") {
      this.burstMark(x, y - size * 0.34, size * 0.8);
      color = c.createLinearGradient(0, y - size * 0.8, 0, y);
      color.addColorStop(0, "#fff7c2");
      color.addColorStop(1, t.color);
    }
    this.write(t.text, x, y, color, size);
    c.globalAlpha = 1;
  }

  private drawLabels(): void {
    const c = this.overlay;
    const k = this.labels.width / this.width;
    c.setTransform(k, 0, 0, k, 0, 0);
    c.clearRect(0, 0, this.width, this.height);
    for (const status of this.statuses) {
      const { view, hp, badge } = status;
      if (view.hidden) continue;
      const p = this.screen({ x: view.x, y: view.rig.height + view.lift + (view.rig.gait === "melayang" ? 0.3 : 0.12), z: view.z });
      this.healthBar(status, p.x, p.y);
      if (badge) this.write("★", p.x - (hp === null ? 0 : 23), p.y + 4, "#ffd34d", hp === null ? 15 : 12);
      if (status.rank > 1) this.write(`Lv${status.rank}`, p.x + (hp === null ? (badge ? 18 : 0) : 26), p.y + 4, "#9dffc4", 11);
    }
    if (this.banner) {
      // di atas wilayah lawan, yang belum keliatan isinya
      const p = this.screen({ x: 0, y: 0, z: -2.05 * this.flip });
      const half = 190;
      const band = c.createLinearGradient(p.x - half, 0, p.x + half, 0);
      ["rgba(18,9,42,0)", "rgba(18,9,42,.78)", "rgba(18,9,42,.78)", "rgba(18,9,42,0)"].forEach((color, i) => band.addColorStop([0, 0.22, 0.78, 1][i] ?? 1, color));
      c.fillStyle = band;
      c.fillRect(p.x - half, p.y - 25, half * 2, 44);
      this.write("?  ?  ?  ?  ?", p.x, p.y - 5, SIDE_COLOR[this.flip > 0 ? "hantu" : "penjaga"], 17);
      this.write(this.banner, p.x, p.y + 13, "#f7f3ff", 12);
    }
    this.texts = this.texts.filter((t) => this.now - t.born < t.life);
    // angka biasa dulu, yang telak di paling depan
    for (const t of this.texts) if (t.style !== "big") this.drawFloat(t);
    for (const t of this.texts) if (t.style === "big") this.drawFloat(t);
  }

  /**
   * Petak yang dipencet (koordinat layar).
   * - "petak": mau naruh, petak kosong menang.
   * - "badan": mau megang karakter, badannya (sampai kepala) menang.
   * - "campur": lagi ada yang kepilih; kaki dan perut menang atas petak, kepala kalah.
   */
  pick(clientX: number, clientY: number, units: readonly Cell[], mode: PickMode = "petak", lift = 0): Cell | null {
    const box = this.gl.getBoundingClientRect();
    // di HP tegak seluruh layar diputar 90 derajat, jadi sumbunya ditukar
    const x = this.turned ? clientY - box.top : clientX - box.left;
    const y = (this.turned ? box.right - clientX : clientY - box.top) - lift;
    if (x < 0 || y < 0 || x > this.width || y > this.height) return null;
    let nearest: Cell | null = null;
    let nearestScore = 2.4;
    let empty: Cell | null = null;
    let torso: Cell | null = null;
    let body: Cell | null = null;
    let torsoDepth = -Infinity;
    let bodyDepth = -Infinity;
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const at = { x: cellX(col), y: 0, z: cellZ(row) };
        const foot = this.screen(at);
        const rx = Math.abs(this.screen({ ...at, x: at.x + 0.55 }).x - foot.x);
        const ry = Math.abs(this.screen({ ...at, z: at.z + 0.5 * this.flip }).y - foot.y);
        const taken = units.some((u) => u.col === col && u.row === row);
        const score = ((x - foot.x) / rx) ** 2 + ((y - foot.y) / ry) ** 2;
        if (!taken && score <= 0.8) empty = { col, row };
        if (score < nearestScore) {
          nearest = { col, row };
          nearestScore = score;
        }
        if (!taken || Math.abs(x - foot.x) > rx * 0.9 || y > foot.y + ry * 0.5) continue;
        const depth = at.z * this.flip;
        if (y >= this.screen({ ...at, y: 0.8 }).y && depth > torsoDepth) {
          torso = { col, row };
          torsoDepth = depth;
        }
        if (y >= this.screen({ ...at, y: 1.35 }).y && depth > bodyDepth) {
          body = { col, row };
          bodyDepth = depth;
        }
      }
    }
    if (mode === "badan") return body ?? empty ?? nearest;
    if (mode === "campur") return torso ?? empty ?? body ?? nearest;
    return empty ?? body ?? nearest;
  }

  /** Foto satu petak utuh (orang, tunggangan, barang yang ikut kelebur) buat buku resep. */
  figure(stack: Stack): string {
    const scene = new Scene();
    const group = standFigure(stack, this.mats);
    scene.environment = this.scene.environment;
    scene.environmentIntensity = 0.7;
    const sun = new DirectionalLight("#fff1d6", 2.4);
    sun.position.set(-2, 4, 5);
    scene.add(group, sun, new HemisphereLight("#d9ccff", "#6a5230", 1.1));
    group.updateMatrixWorld(true);
    const box = new Box3().setFromObject(group);
    const middle = box.getCenter(new Vector3());
    const size = box.getSize(new Vector3());
    const camera = new PerspectiveCamera(24, 10 / 11, 0.5, 40);
    const room = Math.max(size.y * 1.08, (size.x * 1.08) / camera.aspect) / 2 / Math.tan((camera.fov * Math.PI) / 360) + size.z / 2;
    camera.position.set(middle.x, middle.y + room * 0.16, middle.z + room);
    camera.lookAt(middle);
    return this.snapshot(scene, camera, 320, 352);
  }

  private snapshot(scene: Scene, camera: PerspectiveCamera, width: number, height: number): string {
    const ratio = this.renderer.getPixelRatio();
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height, false);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.render(scene, camera);
    const url = this.gl.toDataURL("image/png");
    this.renderer.setPixelRatio(ratio);
    this.width = 0;
    return url;
  }

  /** Foto kecil karakter buat tombol, dirender pake model yang sama. */
  portrait(kind: GuardKind, rank = 1, full = false, dress: Dress | null = null): string {
    const scene = new Scene();
    const rig = dress ? clayModel(kind, dress, sideOf(kind), this.mats, "ringan") : isUnitKind(kind) ? buildModel(kind, null, this.mats, this.sculpted, rank) : clayModel(kind, isProducer(kind) ? { ...PLAIN, rank } : PLAIN, sideOf(kind), this.mats, "ringan");
    // jebakan dan tunggangan bentuknya rebah, jadi difoto utuh
    const whole = !isMeld(kind) && !isProducer(kind);
    rig.root.rotation.y = 0.32;
    if (rig.gait === "melayang") rig.root.position.y = 0.08;
    scene.environment = this.scene.environment;
    scene.environmentIntensity = 0.7;
    const sun = new DirectionalLight("#fff1d6", 2.4);
    sun.position.set(-2, 4, 5);
    scene.add(rig.root, sun, new HemisphereLight("#d9ccff", "#6a5230", 1.1));
    const height = rig.height * 1.04;
    const camera = new PerspectiveCamera(24, 10 / 11, 0.5, 40);
    // model baru kepalanya lebih kecil, jadi fotonya dideketin ke muka dan badan atas
    const [span, eye, focus] = full ? [0.64, 0.72, 0.5] : this.sculpted ? [0.44, 0.72, 0.64] : [0.62, 0.62, 0.52];
    const distance = (height * span) / Math.tan((camera.fov * Math.PI) / 360);
    camera.position.set(0, height * eye, distance);
    camera.lookAt(0, height * focus, 0);
    if (whole) {
      rig.root.rotation.y = isTrap(kind) ? 0.4 : 0.8;
      rig.root.updateMatrixWorld(true);
      const box = new Box3().setFromObject(rig.root);
      const middle = box.getCenter(new Vector3());
      const size = box.getSize(new Vector3());
      const room = (Math.max(size.y * 1.15, size.x / camera.aspect) * 0.56) / Math.tan((camera.fov * Math.PI) / 360) + size.z / 2;
      camera.position.set(middle.x, middle.y + room * (isTrap(kind) ? 0.5 : 0.2), middle.z + room);
      camera.lookAt(middle);
    }
    return this.snapshot(scene, camera, 200, 220);
  }
}
