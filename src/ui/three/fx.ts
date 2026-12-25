import {
  AdditiveBlending, BoxGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry,
  DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, type Object3D, OctahedronGeometry, Quaternion,
  RingGeometry, SphereGeometry, Sprite, SpriteMaterial, Euler, Vector3,
} from "three";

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

export class Effects {
  readonly root = new Group();
  /** jumlah percikan dikali segini (mode hemat lebih sedikit) */
  density = 1;
  shake = 0;
  private glowMap = glowTexture();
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

  projectile(from: Point, to: Point, look: "batu" | "orb" | "doa" | "bakso" | "api" | "panah" | "es", life: number): void {
    if (look === "panah") return this.arrow(from, to, life);
    const color = { batu: "#aab2c8", orb: "#5fd8ff", doa: "#7dffb4", bakso: "#b9784f", api: "#ff8a2a", es: "#bdeeff" }[look];
    const solid = look === "batu" || look === "bakso";
    const group = new Group();
    const core = new Mesh(solid ? this.geo.chunk : this.geo.ball, solid ? this.basic(color, 1, false) : this.basic("#ffffff", 0.95));
    core.scale.setScalar(look === "batu" ? 0.13 : look === "bakso" ? 0.18 : 0.11);
    group.add(core);
    if (!solid) group.add(this.glow(color, look === "api" ? 0.95 : 0.7));
    const arc = look === "batu" || look === "bakso" ? 1.1 : look === "api" ? 0.5 : 0.15;
    this.add(group, life, (t) => {
      group.position.set(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t + Math.sin(Math.PI * t) * arc, from.z + (to.z - from.z) * t);
      core.rotation.x += 0.3;
      if (look === "api" || look === "orb" || look === "doa" || look === "es") this.burst(group.position, color, 1, 0.5, 0.05, 0, 0.3);
      if (t >= 1) this.burst(to, color, look === "bakso" ? 10 : 6, 1.8);
    });
  }

  private arrow(from: Point, to: Point, life: number): void {
    const group = new Group();
    const shaft = new Mesh(this.geo.slab, this.basic("#f2d9a6", 1, false));
    shaft.scale.set(0.05, 0.05, 0.62);
    const head = new Mesh(this.geo.cone, this.basic("#ffffff", 1, false));
    head.scale.set(0.09, 0.18, 0.09);
    head.rotation.x = Math.PI / 2;
    head.position.z = 0.36;
    const trail = this.glow("#ffe9b0", 0.45, 0.7);
    group.add(shaft, head, trail);
    group.position.set(from.x, from.y, from.z);
    group.lookAt(to.x, to.y, to.z);
    this.add(group, life, (t) => {
      group.position.set(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t + Math.sin(Math.PI * t) * 0.25, from.z + (to.z - from.z) * t);
      if (t >= 1) this.burst(to, "#ffffff", 5, 1.4);
    });
  }

  /** Sambaran petir dari langit. */
  lightning(at: Point): void {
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
    this.flash({ x: at.x, y: 1, z: at.z }, "#fff7b0", 5, 0.4);
    this.ring({ x: at.x, y: 0.1, z: at.z }, "#ffe45c", 1.8, 0.5);
    this.burst({ x: at.x, y: 0.6, z: at.z }, "#ffe45c", 34, 4, 0.09, 5, 0.8);
    this.shake = Math.max(this.shake, 0.4);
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
  scream(from: Point, to: Point): void {
    for (let i = 0; i < 4; i++) {
      const mesh = new Mesh(this.geo.ring, this.basic("#ff8fc0"));
      this.add(mesh, 0.45, (t) => {
        mesh.position.set(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t, from.z + (to.z - from.z) * t);
        mesh.lookAt(to.x, to.y, to.z);
        mesh.scale.setScalar(0.2 + t * 0.55);
        mesh.material.opacity = 1 - t;
      }, i * 0.09);
    }
  }

  slash(at: Point, color: string): void {
    const mesh = new Mesh(this.geo.arc, this.basic(color, 0.9));
    mesh.position.set(at.x, at.y, at.z);
    const spin = Math.random() * Math.PI;
    this.add(mesh, 0.2, (t) => {
      mesh.rotation.set(-0.7, 0, spin + t * 2.6);
      mesh.scale.setScalar(0.7 + t * 0.6);
      mesh.material.opacity = 1 - t;
    });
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
    let n = 0;
    this.sparks = this.sparks.filter((s) => (s.age += dt) < s.life);
    for (const s of this.sparks) {
      s.vy -= s.gravity * dt;
      s.x += s.vx * dt;
      s.y = Math.max(0.03, s.y + s.vy * dt);
      s.z += s.vz * dt;
      const size = s.size * (1 - s.age / s.life);
      m.compose(pos.set(s.x, s.y, s.z), q.setFromEuler(spin.set(s.age * 7, s.age * 5, 0)), scale.setScalar(size));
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
