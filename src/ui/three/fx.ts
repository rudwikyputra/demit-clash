import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry,
  DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, type Object3D, OctahedronGeometry, Quaternion,
  RingGeometry, SphereGeometry, Sprite, SpriteMaterial, Euler, Vector3,
} from "three";
import { smooth } from "./motion.ts";

export interface Point {
  x: number;
  y: number;
  z: number;
}

const MAX_SPARKS = 420;

interface Spark {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  age: number; life: number; size: number; gravity: number;
  color: Color;
}

interface Timed {
  object: Object3D;
  age: number;
  life: number;
  update: (t: number, dt: number) => void;
  dispose: () => void;
}

function glowTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const c = canvas.getContext("2d");
  if (c) {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  }
  return new CanvasTexture(canvas);
}

/** Kanvas 64 piksel yang digambar sekali, dipake bareng semua percikan. */
function drawn(paint: (c: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const c = canvas.getContext("2d");
  if (c) paint(c);
  return new CanvasTexture(canvas);
}

/** Bintang tabrakan: delapan duri, empat panjang empat pendek. */
const starTexture = (): CanvasTexture =>
  drawn((c) => {
    c.translate(32, 32);
    c.fillStyle = "#fff";
    for (let i = 0; i < 8; i++) {
      const long = i % 2 ? 19 : 31;
      c.beginPath();
      c.moveTo(-3.6, 0);
      c.lineTo(0, -long);
      c.lineTo(3.6, 0);
      c.fill();
      c.rotate(Math.PI / 4);
    }
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 15);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(-32, -32, 64, 64);
  });

/** Gumpalan debu/asap: beberapa bulatan lembut numpuk. */
const puffTexture = (): CanvasTexture =>
  drawn((c) => {
    for (const [x, y, r] of [[32, 34, 22], [21, 28, 15], [43, 27, 15], [31, 20, 14], [44, 40, 13], [20, 41, 13]] as const) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,.7)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    }
  });

/** Sabit sabetan: lancip di dua ujung, buntutnya gelap (di mode nambah cahaya = tembus). */
function crescentGeometry(thick: number): BufferGeometry {
  const steps = 26;
  const position = new Float32Array((steps + 1) * 6);
  const color = new Float32Array((steps + 1) * 6);
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const angle = u * Math.PI * 1.3;
    const width = thick * Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.04)) ** 0.8;
    const light = u ** 2.2;
    for (let k = 0; k < 2; k++) {
      const radius = k ? 1 - width : 1;
      position.set([Math.cos(angle) * radius, Math.sin(angle) * radius, 0], i * 6 + k * 3);
      const shade = k ? light * 0.25 : light;
      color.set([shade, shade, shade], i * 6 + k * 3);
    }
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("color", new BufferAttribute(color, 3));
  geometry.setIndex(index);
  return geometry;
}

/** Ekor komet: pangkalnya di titik nol, meruncing ke belakang (-z) sambil meredup. */
function tailGeometry(): BufferGeometry {
  const geometry = new ConeGeometry(1, 1, 10, 4, true).translate(0, 0.5, 0).rotateX(-Math.PI / 2);
  const position = geometry.getAttribute("position");
  const color = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) color.fill((1 + Math.min(0, position.getZ(i))) ** 1.6, i * 3, i * 3 + 3);
  geometry.setAttribute("color", new BufferAttribute(color, 3));
  return geometry;
}

export type Projectile = "batu" | "orb" | "doa" | "bakso" | "api" | "panah" | "es";
/** gaya serangan jarak dekat, tergantung siapa yang mukul */
export type Melee = "pukul" | "tebas" | "cakar" | "gebuk" | "sapu";

const SHOT_COLOR: Record<Projectile, string> = { batu: "#c4ccdf", orb: "#4fd2ff", doa: "#8dffb0", bakso: "#ffb060", api: "#ff7a1f", panah: "#ffe9b0", es: "#a8e8ff" };
const MELEE_COLOR: Record<Melee, string> = { pukul: "#ffd66b", tebas: "#7fd8ff", cakar: "#ff4f6d", gebuk: "#ffb347", sapu: "#ffe27a" };

export class Effects {
  readonly root = new Group();
  /** jumlah percikan dikali segini (mode hemat lebih sedikit) */
  density = 1;
  shake = 0;
  private glowMap = glowTexture();
  private starMap = starTexture();
  private puffMap = puffTexture();
  private timed: Timed[] = [];
  private sparks: Spark[] = [];
  private cloud: InstancedMesh;
  private geo = {
    ball: new SphereGeometry(1, 12, 10),
    ring: new RingGeometry(0.82, 1, 40),
    arc: new RingGeometry(0.42, 0.66, 20, 1, 0, Math.PI * 1.1),
    disc: new CircleGeometry(1, 32),
    cone: new ConeGeometry(1, 1, 7),
    pillar: new CylinderGeometry(1, 1, 1, 20, 1, true),
    rock: new IcosahedronGeometry(1, 0),
    chunk: new DodecahedronGeometry(1, 0),
    slab: new BoxGeometry(1, 1, 1),
    swoosh: crescentGeometry(0.42),
    claw: crescentGeometry(0.17),
    tail: tailGeometry(),
    shard: new OctahedronGeometry(1, 0),
  };

  constructor() {
    this.cloud = new InstancedMesh(
      new OctahedronGeometry(1, 0),
      new MeshBasicMaterial({ color: "#ffffff", transparent: true, blending: AdditiveBlending, depthWrite: false }),
      MAX_SPARKS,
    );
    this.cloud.frustumCulled = false;
    this.cloud.setColorAt(0, new Color("#ffffff"));
    this.cloud.count = 0;
    this.root.add(this.cloud);
  }

  glow(color: string, size: number, opacity = 1): Sprite {
    const sprite = new Sprite(new SpriteMaterial({ map: this.glowMap, color, opacity, transparent: true, blending: AdditiveBlending, depthWrite: false }));
    sprite.scale.setScalar(size);
    return sprite;
  }

  private basic(color: string, opacity = 1, additive = true): MeshBasicMaterial {
    return new MeshBasicMaterial({
      color, opacity, transparent: true, side: DoubleSide, depthWrite: false,
      ...(additive ? { blending: AdditiveBlending } : {}),
    });
  }

  private add(object: Object3D, life: number, update: (t: number, dt: number) => void, delay = 0): void {
    object.visible = delay <= 0;
    this.root.add(object);
    this.timed.push({
      object,
      age: -delay,
      life,
      update,
      dispose: () => {
        object.traverse((o) => {
          if (o instanceof Sprite) o.material.dispose();
          else if (o instanceof Mesh && o.material instanceof MeshBasicMaterial) o.material.dispose();
        });
      },
    });
  }

  burst(at: Point, color: string, count: number, speed = 2.2, size = 0.07, gravity = 4, life = 0.7): void {
    const n = Math.ceil(count * this.density);
    for (let i = 0; i < n && this.sparks.length < MAX_SPARKS; i++) {
      const a = Math.random() * Math.PI * 2;
      const up = Math.random() * 0.9 + 0.1;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.sparks.push({
        x: at.x, y: at.y, z: at.z,
        vx: Math.cos(a) * v * (1 - up * 0.5), vy: up * v, vz: Math.sin(a) * v * (1 - up * 0.5),
        age: 0, life: life * (0.6 + Math.random() * 0.6), size: size * (0.6 + Math.random()), gravity, color: new Color(color),
      });
    }
  }

  ring(at: Point, color: string, radius: number, life = 0.6, delay = 0, additive = true): void {
    const mesh = new Mesh(this.geo.ring, this.basic(color, 1, additive));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(at.x, at.y, at.z);
    this.add(mesh, life, (t) => {
      mesh.scale.setScalar(Math.max(0.01, radius * (1 - (1 - t) ** 3)));
      mesh.material.opacity = 1 - t * t;
    }, delay);
  }

  flash(at: Point, color: string, size: number, life = 0.3, delay = 0): void {
    const sprite = this.glow(color, size);
    sprite.position.set(at.x, at.y, at.z);
    this.add(sprite, life, (t) => {
      sprite.scale.setScalar(size * (0.5 + t * 0.9));
      sprite.material.opacity = 1 - t;
    }, delay);
  }

  /** Bintang nyala yang meletup terus ilang. */
  private star(at: Point, color: string, size: number, delay = 0, life = 0.24): void {
    const sprite = new Sprite(new SpriteMaterial({ map: this.starMap, color, transparent: true, blending: AdditiveBlending, depthWrite: false, depthTest: false, rotation: Math.random() * Math.PI }));
    sprite.position.set(at.x, at.y, at.z);
    this.add(sprite, life, (t) => {
      sprite.scale.setScalar(size * (0.35 + 0.75 * (1 - (1 - t) ** 3)));
      sprite.material.opacity = 1 - t ** 3;
      sprite.material.rotation += 0.05;
    }, delay);
  }

  /** Debu atau asap yang ngembang. */
  private puffs(at: Point, color: string, count: number, spread: number, size: number, delay = 0, rise = 0.4): void {
    const n = Math.ceil(count * this.density);
    for (let i = 0; i < n; i++) {
      const sprite = new Sprite(new SpriteMaterial({ map: this.puffMap, color, transparent: true, depthWrite: false, rotation: Math.random() * 6 }));
      const a = (i / n) * Math.PI * 2 + Math.random();
      const far = spread * (0.6 + Math.random() * 0.6);
      this.add(sprite, 0.55 + Math.random() * 0.25, (t) => {
        const out = 1 - (1 - t) ** 3;
        sprite.position.set(at.x + Math.cos(a) * far * out, at.y + rise * out, at.z + Math.sin(a) * far * out);
        sprite.scale.setScalar(size * (0.5 + out));
        sprite.material.opacity = 0.75 * (1 - t);
      }, delay);
    }
  }

  /** Pecahan padet yang mental terus jatuh. */
  private debris(at: Point, color: string, count: number, size: number, delay = 0): void {
    const n = Math.ceil(count * this.density);
    for (let i = 0; i < n; i++) {
      const piece = new Mesh(i % 2 ? this.geo.chunk : this.geo.shard, new MeshBasicMaterial({ color, transparent: true }));
      piece.scale.setScalar(size * (0.6 + Math.random() * 0.8));
      const a = Math.random() * Math.PI * 2;
      const v = 0.5 + Math.random() * 0.9;
      this.add(piece, 0.5, (t) => {
        piece.position.set(at.x + Math.cos(a) * v * t, Math.max(0.05, at.y + Math.sin(Math.PI * t) * v * 0.7 - t * t * at.y), at.z + Math.sin(a) * v * t);
        piece.rotation.x += 0.3;
        piece.rotation.y += 0.2;
        piece.material.opacity = t > 0.7 ? (1 - t) / 0.3 : 1;
      }, delay);
    }
  }

  /** Kejadian "kena": bintang, inti putih, cincin di tanah, percikan. */
  hit(at: Point, color: string, power = 1, delay = 0): void {
    this.star(at, color, 1.5 * power, delay);
    this.star(at, "#ffffff", 0.8 * power, delay, 0.16);
    this.flash(at, color, 1.3 * power, 0.22, delay);
    this.ring({ x: at.x, y: 0.09, z: at.z }, color, 0.85 * power, 0.35, delay);
    this.later(delay, () => this.burst(at, color, Math.round(9 * power), 3.2, 0.065, 7, 0.4));
  }

  private later(delay: number, run: () => void): void {
    let done = false;
    this.add(new Group(), 0.02, () => {
      if (!done) run();
      done = true;
    }, delay);
  }

  /** Sabit yang nyapu dari satu sisi ke sisi lain, menghadap arah serangan. */
  private swoosh(at: Point, yaw: number, color: string, radius: number, o: { tilt?: number; turn?: 1 | -1; delay?: number; life?: number; thin?: boolean } = {}): void {
    const group = new Group();
    group.position.set(at.x, at.y, at.z);
    group.rotation.set(0, yaw, o.tilt ?? 0);
    const turn = o.turn ?? 1;
    const shape = o.thin ? this.geo.claw : this.geo.swoosh;
    const outer = new Mesh(shape, this.basic(color, 1));
    const core = new Mesh(shape, this.basic("#ffffff", 1));
    for (const mesh of [outer, core]) {
      mesh.material.vertexColors = true;
      mesh.rotation.order = "XYZ";
      group.add(mesh);
    }
    this.add(group, o.life ?? 0.26, (t) => {
      const sweep = 1 - (1 - t) ** 3;
      // tengah sabit berhenti di arah depan (+z)
      const spin = -Math.PI / 2 - Math.PI * 1.15 + sweep * Math.PI * 1.35;
      for (const [mesh, k] of [[outer, 1], [core, 0.93]] as const) {
        mesh.rotation.set(turn > 0 ? Math.PI / 2 : -Math.PI / 2, 0, turn > 0 ? spin + Math.PI : spin);
        mesh.scale.setScalar(radius * k * (0.85 + 0.3 * sweep));
      }
      outer.material.opacity = 1 - t * t;
      core.material.opacity = (1 - t) * 0.9;
    }, o.delay ?? 0);
  }

  /** Serangan jarak dekat. `from` si pemukul, `to` sasarannya. */
  melee(from: Point, to: Point, look: Melee, delay = 0.1): void {
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const yaw = Math.atan2(dx, dz);
    const length = Math.hypot(dx, dz) || 1;
    const color = MELEE_COLOR[look];
    const near = { x: to.x - (dx / length) * 0.45, y: 0.95, z: to.z - (dz / length) * 0.45 };
    const impact = delay + 0.07;
    if (look === "tebas") {
      this.swoosh(near, yaw, color, 0.95, { tilt: 0.55, delay });
      this.swoosh(near, yaw, "#eaf8ff", 0.8, { tilt: -0.55, turn: -1, delay: delay + 0.08 });
      this.hit({ ...to, y: 0.95 }, color, 0.8, impact);
    } else if (look === "cakar") {
      // tiga goresan sejajar
      for (let i = 0; i < 3; i++) this.swoosh(near, yaw, color, 0.56 + i * 0.22, { tilt: 0.75, delay: delay + i * 0.02, life: 0.26, thin: true });
      this.hit({ ...to, y: 0.95 }, color, 0.8, impact);
    } else if (look === "sapu") {
      this.swoosh({ x: near.x, y: 0.55, z: near.z }, yaw, color, 1.35, { life: 0.34, delay });
      this.swoosh({ x: near.x, y: 0.42, z: near.z }, yaw, "#fff6c8", 1.05, { life: 0.3, delay: delay + 0.05 });
      this.puffs({ x: to.x, y: 0.15, z: to.z }, "#c9b48a", 7, 0.9, 0.55, impact);
      this.debris({ x: to.x, y: 0.5, z: to.z }, "#e8bd58", 7, 0.05, impact);
      this.hit({ ...to, y: 0.85 }, color, 0.9, impact);
    } else if (look === "gebuk") {
      this.swoosh(near, yaw, color, 0.8, { tilt: 1.35, delay });
      this.hit({ ...to, y: 0.95 }, color, 1.3, impact);
      this.ring({ x: to.x, y: 0.11, z: to.z }, "#ffffff", 1.25, 0.32, impact);
      this.puffs({ x: to.x, y: 0.12, z: to.z }, "#bfae90", 6, 0.8, 0.5, impact, 0.2);
      this.later(impact, () => (this.shake = Math.max(this.shake, 0.22)));
    } else {
      this.swoosh(near, yaw, color, 0.85, { tilt: (Math.random() - 0.5) * 0.8, turn: Math.random() < 0.5 ? 1 : -1, delay });
      this.hit({ ...to, y: 0.95 }, color, 0.9, impact);
    }
  }

  /** Tusukan panjang: tombak atau lidah yang melesat lurus terus balik. */
  thrust(from: Point, to: Point, color: string, power = 1, delay = 0): void {
    const group = new Group();
    group.position.set(from.x, from.y, from.z);
    group.lookAt(to.x, to.y, to.z);
    const long = Math.max(0.6, Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z)) + 0.35;
    const beam = new Mesh(this.geo.slab, this.basic(color, 0.95));
    const core = new Mesh(this.geo.slab, this.basic("#ffffff", 0.9));
    const tip = this.glow(color, 0.7 * power);
    group.add(beam, core, tip);
    this.add(group, 0.26, (t) => {
      const out = t < 0.35 ? smooth(t / 0.35) : 1 - smooth((t - 0.35) / 0.65);
      const reach = Math.max(0.02, long * out);
      beam.scale.set(0.1 * power, 0.1 * power, reach);
      core.scale.set(0.04 * power, 0.04 * power, reach);
      beam.position.z = core.position.z = reach / 2;
      tip.position.z = reach;
    }, delay);
    this.hit(to, color, 0.8 * power, delay + 0.08);
  }

  /** Karakter berevolusi: cahaya dari lantai, cincin beruntun, percikan sebanyak tingkatnya. */
  evolve(target: Point, color: string, tier: number): void {
    this.fusion(target, null, color);
    for (let i = 0; i < tier + 1; i++) this.ring({ x: target.x, y: 0.1 + i * 0.02, z: target.z }, i % 2 ? "#ffffff" : color, 2.2 + i * 0.7, 0.8, 0.6 + i * 0.12);
    this.flash({ x: target.x, y: 1.1, z: target.z }, color, 6 + tier * 1.5, 0.7, 0.55);
    this.later(0.56, () => {
      this.burst({ x: target.x, y: 1.1, z: target.z }, "#ffffff", 20 + tier * 14, 4.6, 0.1, 2, 1.3);
      this.shake = Math.max(this.shake, 0.25 + tier * 0.1);
    });
  }

  /** Jurus pamungkas: ombak cahaya nyapu ke kanan di beberapa baris sekaligus. */
  sweep(from: Point, toX: number, rows: readonly number[], color: string): void {
    const seconds = 0.75;
    for (const z of rows) {
      const front = new Mesh(this.geo.arc, this.basic("#ffffff", 0.95));
      const wake = new Mesh(this.geo.arc, this.basic(color, 0.8));
      const wave = new Group();
      wave.add(front, wake, this.glow(color, 3));
      this.add(wave, seconds, (t) => {
        const k = smooth(t);
        const size = 1.5 + k * 0.9;
        wave.position.set(from.x + (toX - from.x) * k, 0.75, z);
        front.scale.setScalar(size);
        wake.scale.setScalar(size * 1.25);
        front.rotation.set(0, -Math.PI / 5, -Math.PI / 2);
        wake.rotation.set(0, -Math.PI / 5, -Math.PI / 2);
        front.material.opacity = 0.95 * (1 - t ** 3);
        wake.material.opacity = 0.7 * (1 - t ** 3);
        this.burst({ x: wave.position.x, y: 0.2 + Math.random() * 1.1, z }, color, 3, 1.4, 0.09, -1, 0.5);
      }, 0.12);
    }
    this.flash({ x: from.x, y: 1, z: from.z }, "#ffffff", 5, 0.4);
    this.ring({ x: from.x, y: 0.1, z: from.z }, color, 2.4, 0.5);
    this.later(0.12, () => (this.shake = Math.max(this.shake, 0.5)));
  }

  /** Sinar lurus dari badan sampai ujung baris: ngumpulin cahaya dulu, terus nembak. */
  laser(from: Point, toX: number, color: string, wait: number): void {
    const long = toX - from.x;
    this.flash(from, color, 2.6, wait);
    for (const [tint, wide, solid] of [[color, 0.42, 0.55], ["#ffffff", 0.17, 1]] as const) {
      const beam = new Mesh(this.geo.slab, this.basic(tint, solid));
      this.add(beam, 0.6, (t) => {
        const grow = Math.min(1, t / 0.12);
        const thin = t < 0.6 ? 1 + Math.sin(t * 70) * 0.18 : (1 - t) / 0.4;
        beam.position.set(from.x + (long * grow) / 2, from.y, from.z);
        beam.scale.set(long * grow, wide * thin, wide * thin);
        beam.material.opacity = solid * Math.min(1, thin);
        if (tint === color && t < 0.7) this.burst({ x: from.x + Math.random() * long, y: from.y, z: from.z }, color, 2, 1.6, 0.07, 2, 0.4);
      }, wait);
    }
    this.later(wait, () => (this.shake = Math.max(this.shake, 0.35)));
  }

  /** Kiamat: langit silau, bola api ngembang, terus cincin apinya nyapu satu lapangan. */
  nuke(at: Point, wide: number, wait: number): void {
    const bomb = new Mesh(this.geo.rock, this.basic("#ffdf8a", 1));
    this.add(bomb, wait, (t) => {
      bomb.position.set(at.x, 9 * (1 - t * t) + 0.5, at.z);
      bomb.rotation.set(t * 7, t * 4, 0);
      bomb.scale.setScalar(0.5 + Math.sin(t * 40) * 0.08);
      this.burst(bomb.position, "#ff7b25", 2, 0.9, 0.13, -1, 0.5);
    });
    this.ring({ x: at.x, y: 0.08, z: at.z }, "#ff3d1f", 2.4, wait);
    this.later(wait, () => {
      this.shake = 1.1;
      this.flash({ x: at.x, y: 1.6, z: at.z }, "#fff6d8", wide * 2.6, 0.55);
      this.flash({ x: at.x, y: 1.2, z: at.z }, "#ff8a2a", wide * 1.7, 1.1);
      this.burst({ x: at.x, y: 1, z: at.z }, "#ff8a2a", 60, 9, 0.16, 3, 1.4);
      this.puffs({ x: at.x, y: 1.6, z: at.z }, "#5a4038", 12, 2.4, 1.8);
    });
    const ball = new Mesh(this.geo.rock, this.basic("#ffb347", 0.9));
    this.add(ball, 0.9, (t) => {
      ball.position.set(at.x, 0.9 + t * 1.8, at.z);
      ball.scale.setScalar(0.4 + smooth(t) * 2.2);
      ball.rotation.y = t * 3;
      ball.material.opacity = 0.9 * (1 - t);
    }, wait);
    for (let i = 0; i < 3; i++) this.ring({ x: at.x, y: 0.1 + i * 0.05, z: at.z }, ["#fff0b0", "#ff8a2a", "#ff3d1f"][i] ?? "#ff8a2a", wide, 0.9 + i * 0.15, wait + i * 0.09);
  }

  /** Air bah nyapu ke kanan di beberapa baris. */
  tide(from: Point, toX: number, rows: readonly number[], color: string): void {
    for (const z of rows) {
      const wave = new Group();
      const crest = new Mesh(this.geo.rock, this.basic(color, 0.85));
      const foam = new Mesh(this.geo.rock, this.basic("#ffffff", 0.7));
      crest.scale.set(0.5, 0.7, 0.62);
      foam.scale.set(0.34, 0.26, 0.6);
      foam.position.set(0.16, 0.52, 0);
      wave.add(crest, foam);
      this.add(wave, 0.95, (t) => {
        wave.position.set(from.x + (toX - from.x) * smooth(t), 0.15 + Math.sin(t * Math.PI) * 0.35, z);
        wave.rotation.z = -0.2 - t * 0.3;
        crest.material.opacity = 0.85 * (1 - t ** 4);
        foam.material.opacity = 0.7 * (1 - t ** 4);
        this.burst({ x: wave.position.x, y: 0.5, z: z + Math.random() * 0.6 - 0.3 }, "#e8f8ff", 3, 2, 0.08, 5, 0.5);
      }, 0.1);
    }
    this.shake = Math.max(this.shake, 0.3);
  }

  /** Tanah retak di satu lapangan. */
  quake(cells: readonly Point[]): void {
    this.shake = Math.max(this.shake, 0.9);
    cells.forEach((at, i) => {
      this.debris({ x: at.x, y: 0.2, z: at.z }, "#a8834f", 4, 0.1);
      this.ring({ x: at.x, y: 0.08, z: at.z }, "#e8c98a", 0.9, 0.5, i * 0.02);
    });
  }

  /** Ledakan mercon. */
  blast(at: Point): void {
    this.flash({ x: at.x, y: 0.7, z: at.z }, "#fff0b0", 6, 0.35);
    for (let i = 0; i < 2; i++) this.ring({ x: at.x, y: 0.1, z: at.z }, i ? "#ff7a1f" : "#ffe27a", 2.9, 0.5, i * 0.08);
    this.burst({ x: at.x, y: 0.6, z: at.z }, "#ff8a2a", 40, 5, 0.12, 5, 0.9);
    this.debris({ x: at.x, y: 0.5, z: at.z }, "#7fae3c", 10, 0.08);
    this.puffs({ x: at.x, y: 0.4, z: at.z }, "#8a7a6a", 9, 1.3, 0.9);
    this.shake = Math.max(this.shake, 0.55);
  }

  /** `power` ngegedein pelurunya; `tint` ngganti warnanya (serangan yang udah berevolusi). */
  projectile(from: Point, to: Point, look: Projectile, life: number, delay = 0, power = 1, tint?: string): void {
    const color = tint ?? SHOT_COLOR[look];
    const solid = look === "batu" || look === "bakso";
    const group = new Group();
    const head = new Group();
    group.add(head);
    if (solid) {
      const core = new Mesh(this.geo.chunk, this.basic(look === "batu" ? "#8b93a8" : "#a9653c", 1, false));
      core.scale.setScalar(look === "batu" ? 0.14 : 0.19);
      head.add(core);
    } else if (look === "panah") {
      const shaft = new Mesh(this.geo.slab, this.basic("#c99a5a", 1, false));
      shaft.scale.set(0.05, 0.05, 0.66);
      const tip = new Mesh(this.geo.cone, this.basic("#eef4ff", 1, false));
      tip.scale.set(0.09, 0.2, 0.09);
      tip.rotation.x = Math.PI / 2;
      tip.position.z = 0.4;
      head.add(shaft, tip);
    } else if (look === "es") {
      const crystal = new Mesh(this.geo.shard, this.basic("#e8fbff", 0.95, false));
      crystal.scale.set(0.11, 0.11, 0.34);
      head.add(crystal, this.glow(color, 0.8, 0.8));
    } else {
      const core = new Mesh(this.geo.ball, this.basic("#ffffff", 0.95));
      core.scale.setScalar(0.12);
      head.add(core, this.glow(color, look === "api" ? 1.15 : 0.9));
    }
    head.scale.setScalar(power);
    if (tint && (solid || look === "panah")) head.add(this.glow(tint, 0.9, 0.8));
    const spinners: Mesh[] = [];
    if (look === "orb" || look === "doa") {
      for (let i = 0; i < 2; i++) {
        const halo = new Mesh(this.geo.ring, this.basic(color, 0.85));
        halo.scale.setScalar(0.24 + i * 0.08);
        head.add(halo);
        spinners.push(halo);
      }
    }
    const tail = new Mesh(this.geo.tail, this.basic(color, solid || look === "panah" ? 0.55 : 0.9));
    tail.material.vertexColors = true;
    group.add(tail);
    const wide = (look === "api" ? 0.22 : look === "panah" || look === "batu" ? 0.07 : 0.14) * power;
    const long = look === "api" || look === "orb" ? 1.1 : 0.85;
    const arc = solid ? 1.1 : look === "api" ? 0.5 : look === "panah" ? 0.25 : 0.15;
    const at = (t: number, out: Vector3): Vector3 => out.set(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t + Math.sin(Math.PI * t) * arc, from.z + (to.z - from.z) * t);
    const ahead = new Vector3();
    let landed = false;
    let spin = 0;
    this.add(group, life, (t, dt) => {
      at(t, group.position);
      // menghadap arah geraknya (dilihat dari titik sedikit di depan)
      group.lookAt(at(t + 0.04, ahead));
      spin += dt * 22;
      tail.scale.set(wide * (1 + Math.sin(spin) * 0.15), wide * (1 + Math.cos(spin) * 0.15), long * Math.min(1, t * 2.5));
      if (solid) head.rotation.set(spin * 0.7, spin * 0.4, 0);
      else if (look === "es") head.rotation.z = spin * 0.5;
      spinners.forEach((halo, i) => halo.rotation.set(spin * (i ? 0.45 : 0.3), spin * (i ? -0.3 : 0.5), 0));
      if (look === "api") this.burst(group.position, t % 0.1 < 0.05 ? "#ffd166" : "#ff5a1f", 2, 0.7, 0.075, -2, 0.32);
      else if (!solid && look !== "panah") this.burst(group.position, color, 1, 0.6, 0.05, look === "doa" ? -2 : 1, 0.34);
      else if (look === "bakso") this.burst(group.position, "#ffd9a0", 1, 0.4, 0.045, 5, 0.3);
      if (t >= 1 && !landed) {
        landed = true;
        this.arrive(look, to);
      }
    }, delay);
  }

  /** Ledakan khas tiap jenis peluru pas nyampe. */
  private arrive(look: Projectile, at: Point): void {
    const color = SHOT_COLOR[look];
    const floor = { x: at.x, y: 0.1, z: at.z };
    if (look === "batu") {
      this.hit(at, "#e6ecff", 0.9);
      this.debris(at, "#8b93a8", 7, 0.07);
      this.puffs(floor, "#b5b0a0", 4, 0.55, 0.45);
    } else if (look === "bakso") {
      this.hit(at, color, 1);
      this.burst(at, "#e0a45a", 16, 2.8, 0.08, 7, 0.6);
      this.debris(at, "#a9653c", 4, 0.09);
      this.puffs({ x: at.x, y: at.y + 0.1, z: at.z }, "#f4efe4", 4, 0.35, 0.5, 0, 0.8);
    } else if (look === "api") {
      this.hit(at, color, 1.2);
      this.flash(at, "#ffe08a", 2.2, 0.28);
      for (const [tint, wide, high] of [["#ff5a1f", 0.42, 1.25], ["#ffd166", 0.22, 0.85]] as const) {
        const flame = new Mesh(this.geo.cone, this.basic(tint, 0.9));
        this.add(flame, 0.42, (t) => {
          const k = Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.85));
          flame.scale.set(wide * (0.7 + t * 0.5), high * k + 0.02, wide * (0.7 + t * 0.5));
          flame.position.set(at.x, 0.1 + (high * k) / 2, at.z);
          flame.material.opacity = 0.9 * (1 - t * t);
        });
      }
      this.burst(at, "#ffb020", 18, 2.8, 0.08, -1.5, 0.6);
      this.puffs({ x: at.x, y: at.y + 0.2, z: at.z }, "#5a4a52", 4, 0.45, 0.55, 0.12, 0.9);
    } else if (look === "orb") {
      this.hit(at, color, 1);
      this.ring(at, "#ffffff", 0.9, 0.3);
      this.ring(at, color, 1.35, 0.42, 0.05);
      this.burst(at, color, 16, 2.6, 0.07, 0, 0.5);
    } else if (look === "doa") {
      this.flash(at, color, 2, 0.34);
      this.ring(floor, color, 1.1, 0.5);
      this.ring(floor, "#fff2a8", 0.75, 0.42, 0.07);
      this.star(at, "#fff2a8", 1.4, 0, 0.3);
      this.burst(floor, "#d8ffc8", 16, 1.4, 0.065, -4, 0.75);
    } else if (look === "es") {
      this.hit(at, color, 1);
      this.debris(at, "#cdf3ff", 9, 0.08);
      this.ring(floor, "#ffffff", 1.05, 0.4);
      this.puffs(floor, "#dff6ff", 4, 0.6, 0.45, 0, 0.25);
    } else {
      this.hit(at, "#fff2d0", 0.75);
      this.debris(at, "#c99a5a", 4, 0.045);
    }
  }

  /** Sambaran petir dari langit. */
  lightning(at: Point, scale = 1): void {
    for (let strike = 0; strike < 2; strike++) {
      const group = new Group();
      let x = at.x;
      let y = 7;
      const mat = this.basic(strike ? "#b9a0ff" : "#fff7b0", 1);
      while (y > 0.5) {
        const nx = at.x + (y > 1.6 ? (Math.random() - 0.5) * 0.9 : 0);
        const ny = y - 0.8;
        const bar = new Mesh(this.geo.slab, mat);
        bar.scale.set(strike ? 0.07 : 0.14, Math.hypot(nx - x, 0.8), strike ? 0.07 : 0.14);
        bar.position.set((x + nx) / 2, (y + ny) / 2, at.z);
        bar.rotation.z = Math.atan2(nx - x, 0.8);
        group.add(bar);
        x = nx;
        y = ny;
      }
      this.add(group, 0.35, (t) => {
        mat.opacity = t < 0.6 ? 1 - ((t * 9) % 1) * 0.5 : (1 - t) / 0.4;
      }, strike * 0.1);
    }
    this.flash({ x: at.x, y: 1, z: at.z }, "#fff7b0", 5 * scale, 0.4);
    this.star({ x: at.x, y: 0.9, z: at.z }, "#fff7b0", 3.2 * scale, 0, 0.3);
    this.puffs({ x: at.x, y: 0.12, z: at.z }, "#8a7aa8", 6, 1, 0.7, 0.05);
    this.ring({ x: at.x, y: 0.1, z: at.z }, "#ffe45c", 1.8 * scale, 0.5);
    this.burst({ x: at.x, y: 0.6, z: at.z }, "#ffe45c", 34, 4, 0.09, 5, 0.8);
    this.shake = Math.max(this.shake, 0.4);
  }

  /** Setrum yang loncat dari satu sasaran ke sasaran lain. */
  arc(from: Point, to: Point, color: string): void {
    const group = new Group();
    const mat = this.basic(color, 1);
    const steps = 6;
    let last = from;
    for (let i = 1; i <= steps; i++) {
      const wild = i < steps ? 0.22 : 0;
      const at = {
        x: from.x + ((to.x - from.x) * i) / steps + (Math.random() - 0.5) * wild,
        y: from.y + ((to.y - from.y) * i) / steps + (Math.random() - 0.5) * wild * 2,
        z: from.z + ((to.z - from.z) * i) / steps + (Math.random() - 0.5) * wild,
      };
      const bar = new Mesh(this.geo.slab, mat);
      const reach = Math.hypot(at.x - last.x, at.y - last.y, at.z - last.z);
      bar.scale.set(0.06, 0.06, reach);
      bar.position.set((last.x + at.x) / 2, (last.y + at.y) / 2, (last.z + at.z) / 2);
      bar.lookAt(at.x, at.y, at.z);
      group.add(bar);
      last = at;
    }
    this.add(group, 0.28, (t) => {
      mat.opacity = 1 - t;
      group.visible = (t * 9) % 1 < 0.7;
    });
    this.star(to, color, 1.5, 0, 0.25);
  }

  /** Lingkaran obat di area 3x3. */
  mend(at: Point): void {
    for (let i = 0; i < 3; i++) this.ring({ x: at.x, y: 0.1 + i * 0.03, z: at.z }, "#7dffb4", 2.3 - i * 0.4, 0.8, i * 0.14);
    this.flash({ x: at.x, y: 0.8, z: at.z }, "#9dffc8", 4, 0.6);
    this.burst({ x: at.x, y: 0.2, z: at.z }, "#b7ffd8", 36, 3, 0.08, -2, 1.1);
  }

  /** Garis-garis kuning naik di sekitar bidak yang dibikin ngebut. */
  haste(cells: readonly Point[]): void {
    for (const at of cells) {
      this.ring({ x: at.x, y: 0.08, z: at.z }, "#ffe45c", 1, 0.6);
      this.burst({ x: at.x, y: 0.3, z: at.z }, "#ffd34d", 14, 2.6, 0.07, -3, 0.7);
    }
  }

  /** Semburan api berurutan di sepanjang lajur. */
  inferno(cells: readonly Point[]): void {
    cells.forEach((at, index) => {
      const delay = index * 0.07;
      for (const [color, w, h] of [["#ff5a1f", 0.55, 2.1], ["#ffd166", 0.3, 1.4]] as const) {
        const flame = new Mesh(this.geo.cone, this.basic(color, 0.85));
        this.add(flame, 0.9, (t) => {
          const k = Math.sin(Math.PI * Math.min(1, t * 1.1));
          flame.scale.set(w * (0.6 + k * 0.6), h * k + 0.05, w * (0.6 + k * 0.6));
          flame.position.set(at.x + Math.sin(t * 24 + index) * 0.08, (h * k) / 2, at.z);
          flame.material.opacity = 0.85 * (1 - t * t);
        }, delay);
      }
      this.ring({ x: at.x, y: 0.08, z: at.z }, "#ff7b25", 1.1, 0.7, delay);
      this.burst({ x: at.x, y: 0.5, z: at.z }, "#ffb020", 16, 2.4, 0.09, -2, 0.9);
    });
  }

  /** Hembusan angin nyapu satu baris. */
  gust(at: Point, width: number): void {
    for (let i = 0; i < 9; i++) {
      const arc = new Mesh(this.geo.arc, this.basic(i % 2 ? "#eafcff" : "#8fd8e8", 0.8));
      const y = 0.35 + (i % 3) * 0.45;
      const z = at.z + ((i % 4) - 1.5) * 0.18;
      this.add(arc, 0.5, (t) => {
        arc.position.set(at.x - width / 2 + width * t, y, z);
        arc.rotation.set(-0.9, 0, t * 9 + i);
        arc.scale.setScalar(0.7 + t * 0.4);
        arc.material.opacity = 0.8 * Math.sin(Math.PI * t);
      }, i * 0.05);
    }
    this.burst({ x: at.x, y: 0.4, z: at.z }, "#eafcff", 26, 3.6, 0.07, 1, 0.7);
  }

  /** Gelombang teriakan: cincin berdiri yang jalan ke sasaran. */
  scream(from: Point, to: Point, delay = 0): void {
    for (let i = 0; i < 5; i++) {
      const mesh = new Mesh(this.geo.ring, this.basic(i % 2 ? "#ffffff" : "#ff5fa8"));
      this.add(mesh, 0.42, (t) => {
        mesh.position.set(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t, from.z + (to.z - from.z) * t);
        mesh.lookAt(to.x, to.y, to.z);
        const wobble = 1 + Math.sin(t * 30 + i) * 0.1;
        mesh.scale.set((0.22 + t * 0.75) * wobble, (0.22 + t * 0.75) / wobble, 1);
        mesh.material.opacity = 1 - t * t;
      }, delay + i * 0.06);
    }
    this.hit(to, "#ff7ab8", 0.85, delay + 0.4);
  }

  plus(at: Point): void {
    const group = new Group();
    const mat = this.basic("#7dffb4", 1);
    for (const [w, h] of [[0.09, 0.3], [0.3, 0.09]] as const) {
      const bar = new Mesh(this.geo.slab, mat);
      bar.scale.set(w, h, 0.05);
      group.add(bar);
    }
    this.add(group, 0.9, (t) => {
      group.position.set(at.x, at.y + t * 0.9, at.z);
      group.rotation.y = t * 4;
      mat.opacity = 1 - t * t;
    });
    this.ring({ x: at.x, y: 0.08, z: at.z }, "#7dffb4", 0.75, 0.55);
  }

  soul(at: Point, color: string): void {
    this.burst({ x: at.x, y: at.y + 0.5, z: at.z }, color, 14, 2);
    const wisp = this.glow(color, 1);
    this.add(wisp, 1.1, (t) => {
      wisp.position.set(at.x + Math.sin(t * 9) * 0.2, at.y + 0.5 + t * 2.2, at.z);
      wisp.material.opacity = 0.85 * (1 - t);
      wisp.scale.setScalar(1 - t * 0.6);
    });
  }

  smoke(at: Point, color: string): void {
    for (let i = 0; i < 5; i++) {
      const puff = this.glow(color, 0.8, 0.8);
      const a = (i / 5) * Math.PI * 2;
      this.add(puff, 0.55, (t) => {
        puff.position.set(at.x + Math.cos(a) * t * 0.6, at.y + 0.3 + t * 0.5, at.z + Math.sin(a) * t * 0.6);
        puff.scale.setScalar(0.6 + t);
        puff.material.opacity = 0.8 * (1 - t);
      });
    }
  }

  /** Kristal es nyembul di sepanjang jalur. */
  ice(cells: readonly Point[], duration: number): void {
    cells.forEach((at, index) => {
      const group = new Group();
      group.position.set(at.x, 0, at.z);
      const mat = new MeshBasicMaterial({ color: "#d8f4ff", transparent: true, opacity: 0.92 });
      const deep = new MeshBasicMaterial({ color: "#5fc4ef", transparent: true, opacity: 0.92 });
      for (let i = 0; i < 8; i++) {
        const spike = new Mesh(this.geo.cone, i % 2 ? deep : mat);
        const a = (i / 8) * Math.PI * 2 + index;
        const h = 0.75 + ((i * 37) % 10) / 11;
        spike.scale.set(0.2, h, 0.2);
        spike.position.set(Math.cos(a) * 0.62, h / 2 - 0.08, Math.sin(a) * 0.5);
        spike.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
        group.add(spike);
      }
      const frost = new Mesh(this.geo.disc, this.basic("#8fe0ff", 0.55));
      frost.rotation.x = -Math.PI / 2;
      frost.position.y = 0.05;
      frost.scale.setScalar(0.85);
      group.add(frost);
      const delay = index * 0.06;
      this.add(group, duration, (t) => {
        const grow = Math.min(1, (t * duration) / 0.18);
        const fade = t > 0.85 ? (1 - t) / 0.15 : 1;
        group.scale.set(1, grow * (1 + 0.25 * Math.max(0, 1 - (t * duration) / 0.35)), 1);
        mat.opacity = deep.opacity = 0.92 * fade;
        frost.material.opacity = 0.55 * fade;
      }, delay);
      this.burst({ x: at.x, y: 0.4, z: at.z }, "#dff8ff", 10, 1.8, 0.06, 2, 1);
    });
  }

  meteor(target: Point, fall: number, landed: () => void): void {
    const group = new Group();
    const rock = new Mesh(this.geo.rock, new MeshBasicMaterial({ color: "#7a3a2a" }));
    rock.scale.setScalar(0.66);
    const crust = new Mesh(this.geo.rock, this.basic("#ff7b25", 0.6));
    crust.scale.setScalar(0.82);
    group.add(rock, crust, this.glow("#ff8a2a", 2.6, 0.9));
    this.add(group, fall, (t) => {
      const k = 1 - t * t;
      group.position.set(target.x + k * 2.6, 0.4 + k * 6, target.z - k * 1.6);
      rock.rotation.x += 0.2;
      crust.rotation.y -= 0.25;
      this.burst(group.position, t > 0.5 ? "#ffd166" : "#ff7b25", 3, 0.8, 0.14, -1, 0.45);
      if (t >= 1) {
        this.impact({ x: target.x, y: 0.5, z: target.z });
        landed();
      }
    });
    // tanda jatuhnya
    this.ring({ x: target.x, y: 0.07, z: target.z }, "#ff5d3a", 2, fall);
  }

  private impact(at: Point): void {
    this.shake = 0.55;
    this.flash({ x: at.x, y: 0.9, z: at.z }, "#fff0b0", 6, 0.45);
    this.ring({ x: at.x, y: 0.12, z: at.z }, "#ffd166", 3.1, 0.6);
    this.ring({ x: at.x, y: 0.18, z: at.z }, "#ff7b25", 2.3, 0.7, 0.07);
    this.burst(at, "#ff9a2a", 50, 5, 0.12, 7, 1);
    this.burst(at, "#ffe98a", 25, 3.4, 0.08, 3, 0.8);
    this.star(at, "#ffd166", 4.5, 0, 0.35);
    this.puffs({ x: at.x, y: 0.15, z: at.z }, "#7a5a52", 10, 1.9, 1.2, 0.05, 0.6);
    const scorch = new Mesh(this.geo.disc, new MeshBasicMaterial({ color: "#1a0c0a", transparent: true, opacity: 0.55, depthWrite: false }));
    scorch.rotation.x = -Math.PI / 2;
    scorch.position.set(at.x, 0.04, at.z);
    scorch.scale.set(1.7, 1.5, 1);
    this.add(scorch, 2.4, (t) => {
      scorch.material.opacity = 0.55 * (1 - t);
    });
    for (let i = 0; i < 10; i++) {
      const chunk = new Mesh(this.geo.chunk, new MeshBasicMaterial({ color: i % 2 ? "#6a4a3a" : "#c2562a", transparent: true }));
      chunk.scale.setScalar(0.07 + Math.random() * 0.1);
      const a = Math.random() * Math.PI * 2;
      const v = 1 + Math.random() * 1.8;
      this.add(chunk, 0.8, (t) => {
        chunk.position.set(at.x + Math.cos(a) * v * t, 0.2 + Math.sin(Math.PI * t) * v, at.z + Math.sin(a) * v * t);
        chunk.rotation.x += 0.2;
        chunk.material.opacity = t > 0.7 ? (1 - t) / 0.3 : 1;
      });
    }
  }

  shieldUp(at: Point): void {
    this.flash({ x: at.x, y: 1, z: at.z }, "#ffe27a", 3, 0.45);
    this.ring({ x: at.x, y: 0.1, z: at.z }, "#ffe27a", 1.5, 0.55);
    this.ring({ x: at.x, y: 0.12, z: at.z }, "#fff2a8", 1.1, 0.55, 0.12);
    this.burst({ x: at.x, y: 0.2, z: at.z }, "#ffd34d", 22, 2.6, 0.08, -1.5, 0.9);
  }

  /** Dua roh muter ketemu di tengah, tiang cahaya, terus meledak. */
  fusion(target: Point, source: Point | null, color: string): void {
    const from = source ?? { x: target.x, y: 0, z: target.z + 1.8 };
    for (const [start, phase, tint] of [[from, 0, "#ffffff"], [target, Math.PI, color]] as const) {
      const orb = this.glow(tint, 1.3);
      this.add(orb, 0.55, (t) => {
        const r = (1 - t) * Math.max(0.9, Math.hypot(start.x - target.x, start.z - target.z));
        const a = phase + t * 9;
        orb.position.set(target.x + Math.cos(a) * r, 0.5 + t * 0.9, target.z + Math.sin(a) * r);
        this.burst(orb.position, tint, 2, 0.6, 0.07, 0, 0.4);
      });
    }
    const pillar = new Mesh(this.geo.pillar, this.basic(color, 0.7));
    this.add(pillar, 0.75, (t) => {
      const w = 0.85 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 0.02;
      pillar.scale.set(w, 6, w);
      pillar.position.set(target.x, 3, target.z);
      pillar.rotation.y += 0.2;
      pillar.material.opacity = 0.7 * (1 - t);
    }, 0.45);
    this.flash({ x: target.x, y: 1, z: target.z }, "#ffffff", 5, 0.45, 0.5);
    this.ring({ x: target.x, y: 0.1, z: target.z }, color, 2.2, 0.7, 0.55);
    this.ring({ x: target.x, y: 0.14, z: target.z }, "#ffffff", 1.4, 0.55, 0.62);
    let burst = false;
    this.add(new Group(), 0.05, () => {
      if (!burst) this.burst({ x: target.x, y: 1, z: target.z }, color, 45, 3.6, 0.1, 3, 1.1);
      burst = true;
    }, 0.54);
  }

  update(dt: number): void {
    this.shake = Math.max(0, this.shake - dt * 1.4);
    // efek baru bisa muncul dari dalam update, jadi daftarnya disalin dulu
    const running = this.timed;
    this.timed = [];
    const keep: Timed[] = [];
    for (const e of running) {
      e.age += dt;
      if (e.age < 0) {
        keep.push(e);
        continue;
      }
      e.object.visible = true;
      const t = Math.min(1, e.age / e.life);
      e.update(t, dt);
      if (t < 1) keep.push(e);
      else {
        this.root.remove(e.object);
        e.dispose();
      }
    }
    this.timed = keep.concat(this.timed);
    const m = new Matrix4();
    const q = new Quaternion();
    const spin = new Euler();
    const pos = new Vector3();
    const scale = new Vector3();
    const heading = new Vector3();
    const up = new Vector3(0, 1, 0);
    let n = 0;
    this.sparks = this.sparks.filter((s) => (s.age += dt) < s.life);
    for (const s of this.sparks) {
      s.vy -= s.gravity * dt;
      s.x += s.vx * dt;
      s.y = Math.max(0.03, s.y + s.vy * dt);
      s.z += s.vz * dt;
      const size = s.size * (1 - s.age / s.life);
      const speed = heading.set(s.vx, s.vy, s.vz).length();
      // percikan kenceng ditarik jadi garis
      if (speed > 0.9) q.setFromUnitVectors(up, heading.divideScalar(speed));
      else q.setFromEuler(spin.set(s.age * 7, s.age * 5, 0));
      const stretch = speed > 0.9 ? Math.min(3.6, speed * 1.1) : 1;
      m.compose(pos.set(s.x, s.y, s.z), q, scale.set(size * (stretch > 1 ? 0.6 : 1), size * stretch, size * (stretch > 1 ? 0.6 : 1)));
      this.cloud.setMatrixAt(n, m);
      this.cloud.setColorAt(n, s.color);
      n++;
    }
    this.cloud.count = n;
    this.cloud.instanceMatrix.needsUpdate = true;
    if (this.cloud.instanceColor) this.cloud.instanceColor.needsUpdate = true;
  }

  clear(): void {
    for (const e of this.timed) {
      this.root.remove(e.object);
      e.dispose();
    }
    this.timed = [];
    this.sparks = [];
    this.cloud.count = 0;
    this.shake = 0;
  }
}
