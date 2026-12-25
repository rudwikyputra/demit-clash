/** Jadiin hasil pahatan jaring three.js, pake rangka yang sama kayak model boneka. */
import { BufferAttribute, BufferGeometry, Color, Group, Mesh, type MeshStandardMaterial } from "three";
import { region } from "../atlas.ts";
import { Bag, meshOf, sphere, type V3 } from "../builder.ts";
import type { Figure } from "./characters.ts";
import { polygonise, type Shape } from "./sdf.ts";

/** Ukuran butir pahatan tiap bagian: makin kecil makin halus dan makin berat. */
const GRAIN = { body: 0.016, head: 0.01, arm: 0.0095, leg: 0.014 };
const HEAD_SCALE = 1.14;

export function sculptGeometry(groups: readonly (readonly Shape[])[], cell: number, lift: number): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const color = new Color();
  for (const shapes of groups) {
    const skin = polygonise(shapes, cell);
    const base = positions.length / 3;
    for (let i = 0; i < skin.paints.length; i++) {
      const y = skin.positions[i * 3 + 1] ?? 0;
      // bayangan celah, ditambah badan bawah agak redup
      const height = Math.max(0, Math.min(1, (y + lift) / 1.3));
      const light = (0.45 + 0.55 * (skin.open[i] ?? 1)) * (0.8 + 0.2 * height);
      color.setHex(skin.paints[i] ?? 0xffffff).multiplyScalar(light);
      colors.push(color.r, color.g, color.b);
    }
    for (const n of skin.positions) positions.push(n);
    for (const n of skin.normals) normals.push(n);
    for (const n of skin.indices) indices.push(n + base);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  // warna udah di titiknya; tekstur diarahin ke petak polos
  const plain = region("polos");
  const uv = new Float32Array((positions.length / 3) * 2);
  for (let i = 0; i < uv.length; i += 2) {
    uv[i] = plain.u + plain.size / 2;
    uv[i + 1] = plain.v + plain.size / 2;
  }
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  return geometry;
}

function eyeballs(figure: Figure): Bag {
  const { z, gap, r, iris, white } = figure.eyes;
  const bag = new Bag();
  const hex = (n: number): string => `#${n.toString(16).padStart(6, "0")}`;
  for (const s of [-1, 1]) {
    bag.add(sphere(r, 24, 18), { c: hex(white), at: [s * gap, 0, z] });
    bag.add(sphere(r * 0.66, 20, 14), { c: hex(iris), at: [s * gap * 0.97, -r * 0.08, z + r * 0.72], size: [1, 1, 0.48] });
    bag.add(sphere(r * 0.32, 16, 12), { c: "#0b0608", at: [s * gap * 0.97, -r * 0.08, z + r * 0.97], size: [1, 1, 0.4] });
    bag.add(sphere(r * 0.14, 10, 8), { c: "#ffffff", at: [s * gap * 0.97 + r * 0.22, r * 0.14, z + r * 1.08] });
  }
  return bag;
}

export interface FigureParts {
  root: Group;
  height: number;
  gait: Figure["gait"];
}

/** Rakit satu karakter pahatan. `detail` > 1 bikin lebih ringan. */
export function assembleFigure(figure: Figure, material: MeshStandardMaterial, detail = 1): FigureParts {
  const root = new Group();
  const group = (parent: Group, name: string, at: V3): Group => {
    const g = new Group();
    g.name = name;
    g.position.set(at[0], at[1], at[2]);
    parent.add(g);
    return g;
  };
  const add = (parent: Group, groups: readonly (readonly Shape[])[], cell: number, lift: number): void => {
    if (groups.length === 0) return;
    const mesh = new Mesh(sculptGeometry(groups, cell * detail, lift), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  };
  const [sx, sy, sz] = figure.shoulder;
  const [hx, hy, hz] = figure.hip;
  const body = group(root, "body", [0, 0, 0]);
  add(body, figure.body, GRAIN.body, 0);
  const head = group(body, "head", [0, figure.neck, 0]);
  add(head, figure.head, GRAIN.head, figure.neck);
  group(head, "eyes", [0, figure.eyes.y, 0]).add(meshOf(eyeballs(figure), material));
  // kepala agak digedein, biar muka kebaca di layar HP
  head.scale.setScalar(HEAD_SCALE);
  for (const side of [-1, 1]) {
    add(group(body, side < 0 ? "armL" : "armR", [side * sx, sy, sz]), figure.arm(side), GRAIN.arm, sy - 0.4);
    add(group(root, side < 0 ? "legL" : "legR", [side * hx, hy, hz]), figure.leg(side), GRAIN.leg, hy - 0.5);
  }
  return { root, height: figure.height, gait: figure.gait };
}
