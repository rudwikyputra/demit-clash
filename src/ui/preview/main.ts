/** Halaman pratinjau: perang bot lawan bot yang muter terus, buat menilai tampilan. */
import { createBattle, step, TICK, type Battle } from "../../engine/battle.ts";
import { botArmy, botThink, createBot, type Bot } from "../../engine/bot.ts";
import type { Army, Origin, Side, UnitKind } from "../../engine/types.ts";
import { ROSTER, specOf, UNITS } from "../../engine/units.ts";
import { type Demo, Stage } from "../three/stage.ts";

const SETUP_SECONDS = 1.8;
const AFTER_SECONDS = 2.2;

function el(id: string): HTMLElement {
  const found = document.getElementById(id);
  if (!found) throw new Error(`elemen ${id} nggak ada`);
  return found;
}

function canvas(id: string): HTMLCanvasElement {
  const found = el(id);
  if (!(found instanceof HTMLCanvasElement)) throw new Error(`${id} bukan kanvas`);
  return found;
}

let world: Origin = "nusantara";
let seed = 5;
let army: Army = [];
let foe: Army = [];
let battle: Battle | null = null;
let bots: Bot[] = [];
let waited = 0;
let after = 0;
let pending = 0;
let last = 0;
let frames = 0;
let since = 0;

const stage = new Stage(el("stage"), canvas("field"), canvas("labels"));

type Mode = "perang" | "karakter" | "contoh";
let mode: Mode = "perang";
/** di tab contoh: versi pahatan atau boneka (buat bandingin), dan zoom ke muka */
let realistic = true;
let close = false;
const SAMPLES: readonly UnitKind[] = ["hansip", "kunti"];
let picked = 0;
let fused = false;
let demo: Demo = "diam";
let yaw = 0.35;
let held: number | null = null;
let idle = 0;
const EVERYONE: readonly UnitKind[] = [...ROSTER.penjaga, ...ROSTER.hantu];
const DEMO_LABEL: Record<Demo, string> = { diam: "diam", jalan: "jalan", serang: "serang" };
const NEXT_DEMO: Record<Demo, Demo> = { diam: "jalan", jalan: "serang", serang: "diam" };

/** Karakter yang lagi dilihat dan (kalau fusion) pasangannya: tetangga sekubu. */
function shown(): { kind: UnitKind; mate: UnitKind | null } {
  if (mode === "contoh") return { kind: SAMPLES[picked % SAMPLES.length] ?? "hansip", mate: null };
  const kind = EVERYONE[picked] ?? "hansip";
  if (!fused) return { kind, mate: null };
  const mates = ROSTER[UNITS[kind].side];
  return { kind, mate: mates[(mates.indexOf(kind) + 1) % mates.length] ?? kind };
}

function caption(): void {
  const { kind, mate } = shown();
  const spec = specOf(kind, mate);
  el("name").textContent = spec.name;
  el("desc").textContent = mate ? `${UNITS[kind].name} + ${UNITS[mate].name}` : `${UNITS[kind].role}. Geser buat muter.`;
}
stage.setQuality("tinggi");

/** Penjaga selalu orang kampung; hantunya ngikutin dunia. */
function pool(side: Side): (typeof ROSTER)[Side] {
  const origin: Origin = side === "hantu" ? world : "nusantara";
  return ROSTER[side].filter((k) => UNITS[k].origin === origin);
}

function restart(): void {
  seed += 2;
  army = botArmy("penjaga", seed, 0.8, pool("penjaga"));
  foe = botArmy("hantu", seed + 1, 0.8, pool("hantu"));
  battle = null;
  waited = after = pending = 0;
  stage.reset();
}

function start(): void {
  battle = createBattle(foe, army);
  bots = [createBot("hantu", seed, ["petir", "api", "meteor"]), createBot("penjaga", seed + 9, ["tameng", "beku", "obat"])];
  stage.reset();
}

function frame(ms: number): void {
  requestAnimationFrame(frame);
  const now = ms / 1000;
  const gap = last ? now - last : 0;
  const dt = Math.min(0.1, gap);
  last = now;
  frames++;
  since += gap;
  if (since >= 0.5) {
    el("fps").textContent = `${Math.round(frames / since)} fps`;
    frames = since = 0;
  }
  stage.resize();
  if (mode !== "perang") {
    idle += dt;
    if (held === null && idle > 2.5) yaw += dt * 0.45;
    const { kind, mate } = shown();
    stage.showcase(kind, mate, demo, yaw, dt, mode === "contoh" && close ? "muka" : "badan");
    stage.render(dt, now);
    return;
  }
  if (!battle) {
    waited += dt;
    stage.showSetup(army, [], dt);
    stage.render(dt, now);
    if (waited >= SETUP_SECONDS) start();
    return;
  }
  pending += dt;
  while (pending >= TICK) {
    pending -= TICK;
    if (battle.winner) continue;
    for (const bot of bots) botThink(battle, bot);
    step(battle);
  }
  const events = battle.events.splice(0);
  stage.showBattle(battle, pending, [], dt);
  stage.consume(events, battle);
  stage.render(dt, now);
  if (battle.winner) {
    after += dt;
    if (after > AFTER_SECONDS) restart();
  }
}

for (const button of el("worlds").querySelectorAll<HTMLButtonElement>("[data-world]")) {
  button.addEventListener("click", () => {
    const next = button.dataset["world"];
    if (next !== "nusantara" && next !== "jepang" && next !== "eropa") return;
    world = next;
    for (const b of el("worlds").querySelectorAll("[data-world]")) b.setAttribute("aria-pressed", String(b === button));
    stage.setWorld(world);
    restart();
  });
}
el("quality").addEventListener("click", () => {
  const high = el("quality").getAttribute("aria-pressed") !== "true";
  el("quality").setAttribute("aria-pressed", String(high));
  el("quality").textContent = high ? "Grafis tinggi" : "Grafis hemat";
  stage.setQuality(high ? "tinggi" : "hemat");
});

for (const button of el("modes").querySelectorAll<HTMLButtonElement>("[data-mode]")) {
  button.addEventListener("click", () => {
    const next = button.dataset["mode"];
    if ((next !== "perang" && next !== "karakter" && next !== "contoh") || next === mode) return;
    mode = next;
    picked = 0;
    fused = false;
    el("fusion").setAttribute("aria-pressed", "false");
    for (const b of el("modes").querySelectorAll("[data-mode]")) b.setAttribute("aria-pressed", String(b === button));
    el("show-controls").hidden = el("title").hidden = mode === "perang";
    el("sample-controls").hidden = mode !== "contoh";
    el("fusion").hidden = mode === "contoh";
    stage.setSculpted(mode === "contoh" && realistic);
    restart();
    if (mode !== "perang") caption();
  });
}
const turn = (by: number): void => {
  const count = mode === "contoh" ? SAMPLES.length : EVERYONE.length;
  picked = (picked + by + count) % count;
  caption();
};
el("prev").addEventListener("click", () => turn(-1));
el("next").addEventListener("click", () => turn(1));
el("act").addEventListener("click", () => {
  demo = NEXT_DEMO[demo];
  el("act").textContent = `Gerak: ${DEMO_LABEL[demo]}`;
});
el("fusion").addEventListener("click", () => {
  fused = !fused;
  el("fusion").setAttribute("aria-pressed", String(fused));
  caption();
});

el("style").addEventListener("click", () => {
  realistic = !realistic;
  el("style").setAttribute("aria-pressed", String(realistic));
  el("style").textContent = realistic ? "Versi: realistis" : "Versi: sebelumnya";
  stage.setSculpted(realistic);
});
el("zoom").addEventListener("click", () => {
  close = !close;
  el("zoom").setAttribute("aria-pressed", String(close));
});

const field = canvas("field");
field.addEventListener("pointerdown", (event) => {
  if (mode === "perang") return;
  held = event.clientX;
  field.setPointerCapture(event.pointerId);
});
field.addEventListener("pointermove", (event) => {
  if (held === null) return;
  yaw += (event.clientX - held) * 0.014;
  held = event.clientX;
  idle = 0;
});
for (const type of ["pointerup", "pointercancel"] as const) field.addEventListener(type, () => (held = null));

restart();
requestAnimationFrame(frame);
