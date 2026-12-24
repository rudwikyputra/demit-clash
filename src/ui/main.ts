import { allowedCell, fuse, move, parseArmy, place, remove, sideOfRow, slotsUsed, unitAt } from "../engine/army.ts";
import { type Battle, canTarget, cast, createBattle, step, TICK } from "../engine/battle.ts";
import { type Bot, botArmy, botThink, createBot } from "../engine/bot.ts";
import { champion, createMatch, finishRound, LIVES, type Match, parseMatch } from "../engine/match.ts";
import { type Army, type Cell, COLS, other, ROWS, type Side, type SkillKind, SLOTS, type UnitKind } from "../engine/types.ts";
import { ENERGY_MAX, recipeFor, RECIPES, ROSTER, SKILLS, UNITS } from "../engine/units.ts";
import { SKILL_ICONS } from "./art.gen.ts";
import { cellFromPoint, WORLD_H, WORLD_TOP, WORLD_W } from "./geometry.ts";
import { type PadMark, Renderer } from "./render.ts";
import { loadSprites, portraitUri } from "./sprites.ts";

function el(id: string): HTMLElement {
  const found = document.getElementById(id);
  if (!found) throw new Error(`#${id} nggak ada`);
  return found;
}

function node<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = ""): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text) n.textContent = text;
  return n;
}

function button(className: string, text: string, onClick: () => void): HTMLButtonElement {
  const b = node("button", className, text);
  b.type = "button";
  b.addEventListener("click", onClick);
  return b;
}

function portrait(kind: UnitKind): HTMLImageElement {
  const img = node("img", "por");
  img.src = portraitUri(kind);
  img.alt = "";
  return img;
}

const SIDE_NAME: Record<Side, string> = { hantu: "Hantu", penjaga: "Penjaga" };
const SKILL_KINDS: readonly SkillKind[] = ["beku", "tameng", "meteor"];
const LINE_NAMES = ["depan", "tengah", "belakang"] as const;

type Phase = "pick" | "setup" | "battle" | "result";

interface State {
  phase: Phase;
  match: Match;
  army: Army;
  /** karakter yang lagi dipegang dari bangku */
  tool: UnitKind | null;
  /** bidak di lapangan yang lagi dipilih */
  selected: Cell | null;
  battle: Battle | null;
  bot: Bot | null;
  aiming: SkillKind | null;
  message: string;
}

const state: State = {
  phase: "pick",
  match: createMatch("penjaga"),
  army: [],
  tool: null,
  selected: null,
  battle: null,
  bot: null,
  aiming: null,
  message: "",
};

const newSeed = (): number => Math.floor(Math.random() * 2 ** 31);

function hearts(side: Side): HTMLElement {
  const box = el(`hearts-${side}`);
  const left = state.match.lives[side];
  box.textContent = "♥".repeat(left) + "♡".repeat(LIVES - left);
  box.setAttribute("aria-label", `sisa ${left} dari ${LIVES} nyawa`);
  return box;
}

function hud(): void {
  hearts("hantu");
  hearts("penjaga");
  el("name-hantu").textContent = state.match.player === "hantu" ? "Hantu (lu)" : "Hantu";
  el("name-penjaga").textContent = state.match.player === "penjaga" ? "Penjaga (lu)" : "Penjaga";
  el("round").textContent = `Babak ${state.match.round}`;
}

function say(message: string): void {
  state.message = message;
  el("hint").textContent = message;
}

/* ------------------------------------------------------------------ layar nyusun */

function lineList(kind: UnitKind): string {
  return LINE_NAMES.filter((n) => UNITS[kind].lines.includes(n)).join(" atau ");
}

function chooseTool(kind: UnitKind): void {
  state.selected = null;
  state.tool = state.tool === kind ? null : kind;
  renderPanel();
  if (!state.tool) return say("Pilih karakter, terus pencet petak yang nyala.");
  const spec = UNITS[kind];
  const recipe = RECIPES.find((r) => r.result === kind);
  if (recipe) {
    const [a, b] = recipe.parts;
    say(`${spec.name} = ${UNITS[a].name} + ${UNITS[b].name}, makan 2 slot. Barisan ${lineList(kind)}. ${spec.desc}`);
  } else {
    say(`${spec.name}: barisan ${lineList(kind)}. ${spec.desc}`);
  }
}

function setupMarks(): PadMark[] {
  const marks: PadMark[] = [];
  const { army, tool, selected } = state;
  const picked = selected ? unitAt(army, selected) : undefined;
  const holding = tool ?? picked?.kind;
  if (selected) marks.push({ cell: selected, tone: "selected" });
  if (!holding) return marks;
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cell = { col, row };
      const there = unitAt(army, cell);
      if (there) {
        const partner = tool ? { kind: tool } : selected ? { cell: selected } : null;
        if (there !== picked && partner && fuse(army, cell, partner)) marks.push({ cell, tone: "gold" });
      } else if (allowedCell(holding, cell) && (picked || slotsUsed(army) + UNITS[holding].slots <= SLOTS)) {
        marks.push({ cell, tone: "ok" });
      }
    }
  }
  return marks;
}

function applyFusion(target: Cell, partner: { kind: UnitKind } | { cell: Cell }): boolean {
  const fused = fuse(state.army, target, partner);
  if (!fused) return false;
  state.army = fused.army;
  state.tool = null;
  state.selected = fused.cell;
  renderPanel();
  const made = unitAt(fused.army, fused.cell);
  say(made ? `Fusion jadi ${UNITS[made.kind].name}! ${UNITS[made.kind].desc}` : "Fusion jadi!");
  return true;
}

function tapSetup(cell: Cell): void {
  if (sideOfRow(cell.row) !== state.match.player) return say("Itu wilayah lawan.");
  const there = unitAt(state.army, cell);
  const { tool, selected } = state;

  if (tool) {
    if (there) {
      if (recipeFor(there.kind, tool)) {
        if (!applyFusion(cell, { kind: tool })) say("Slot lu nggak cukup buat fusion itu.");
        return;
      }
      state.tool = null;
      return select(cell);
    }
    if (!allowedCell(tool, cell)) return say(`${UNITS[tool].name} cuma boleh di barisan ${lineList(tool)}.`);
    const next = place(state.army, tool, cell);
    if (!next) return say("Slot lu udah penuh. Pencet bidak di lapangan buat buang.");
    state.army = next;
    if (slotsUsed(next) + UNITS[tool].slots > SLOTS) state.tool = null;
    renderPanel();
    return say(slotsUsed(next) >= SLOTS ? "Slot penuh. Gas perang!" : `${UNITS[tool].name} masuk. Sisa ${SLOTS - slotsUsed(next)} slot.`);
  }

  if (selected) {
    const picked = unitAt(state.army, selected);
    if (there && there === picked) {
      state.selected = null;
      renderPanel();
      return say("Pilih karakter, terus pencet petak yang nyala.");
    }
    if (there && picked && recipeFor(there.kind, picked.kind) && applyFusion(cell, { cell: selected })) return;
    if (there) return select(cell);
    const next = move(state.army, selected, cell);
    if (!next) return say(picked ? `${UNITS[picked.kind].name} cuma boleh di barisan ${lineList(picked.kind)}.` : "Nggak bisa ke situ.");
    state.army = next;
    return select(cell);
  }

  if (there) return select(cell);
  say("Pilih karakter dulu di bawah.");
}

function select(cell: Cell): void {
  state.selected = cell;
  renderPanel();
  const unit = unitAt(state.army, cell);
  if (unit) say(`${UNITS[unit.kind].name} kepilih. Pencet petak nyala buat pindah.`);
}

/** Tombol fusion buat bidak yang lagi dipilih, kalau bahannya ada atau slotnya cukup. */
function fusionButton(cell: Cell): HTMLButtonElement | null {
  const unit = unitAt(state.army, cell);
  if (!unit) return null;
  for (const recipe of RECIPES) {
    const [a, b] = recipe.parts;
    if (unit.kind !== a && unit.kind !== b) continue;
    const partnerKind = unit.kind === a ? b : a;
    const onBoard = state.army.find((p) => p.kind === partnerKind);
    const partner = onBoard ? { cell: onBoard } : { kind: partnerKind };
    if (!fuse(state.army, cell, partner)) return null;
    return button("act gold", `✨ Fusion jadi ${UNITS[recipe.result].short}`, () => void applyFusion(cell, partner));
  }
  return null;
}

function chip(kind: UnitKind): HTMLButtonElement {
  const spec = UNITS[kind];
  const b = button(spec.slots === 2 ? "chip fused" : "chip", "", () => chooseTool(kind));
  b.append(portrait(kind), node("span", "", spec.short));
  if (spec.slots === 2) b.append(node("em", "", "2 slot"));
  b.setAttribute("aria-pressed", String(state.tool === kind));
  return b;
}

function setupPanel(panel: HTMLElement): void {
  const side = state.match.player;
  const used = slotsUsed(state.army);

  const actions = node("div", "actions");
  const pips = node("span", "pips");
  pips.setAttribute("aria-label", `${used} dari ${SLOTS} slot kepake`);
  for (let i = 0; i < SLOTS; i++) pips.append(node("i", i < used ? "on" : ""));
  actions.append(node("span", "slots-label", `Slot ${used}/${SLOTS}`), pips);
  if (state.selected) {
    const cell = state.selected;
    const fusion = fusionButton(cell);
    if (fusion) actions.append(fusion);
    actions.append(
      button("act", "Buang", () => {
        state.army = remove(state.army, cell);
        state.selected = null;
        renderPanel();
        say("Dibuang. Pilih karakter lain.");
      }),
    );
  }

  const bench = node("div", "bench");
  const fusions = RECIPES.filter((r) => UNITS[r.result].side === side).map((r) => r.result);
  bench.append(...ROSTER[side].map(chip), ...fusions.map(chip));

  const row = node("div", "row");
  row.append(
    button("act", "Kosongin", () => {
      state.army = [];
      state.selected = null;
      renderPanel();
      say("Lapangan lu udah kosong.");
    }),
    button("act", "Susunin dong", () => {
      state.army = botArmy(side, newSeed());
      state.selected = null;
      state.tool = null;
      renderPanel();
      say("Udah gua susunin. Boleh diubah.");
    }),
  );
  const go = button("act go", "Mulai perang", startBattle);
  go.disabled = state.army.length === 0;
  row.append(go);
  panel.append(actions, bench, row);
}

/* ------------------------------------------------------------------ perang */

function startBattle(): void {
  if (state.army.length === 0) return;
  const player = state.match.player;
  const enemy = botArmy(other(player), newSeed());
  state.battle = player === "hantu" ? createBattle(state.army, enemy) : createBattle(enemy, state.army);
  state.bot = createBot(other(player), newSeed());
  state.phase = "battle";
  state.tool = null;
  state.selected = null;
  state.aiming = null;
  renderer?.reset();
  renderPanel();
  say("Mereka berantem sendiri. Lempar jurus kalau energinya cukup.");
}

const skillButtons = new Map<SkillKind, HTMLButtonElement>();
let energyCells: HTMLElement[] = [];
let energyText: HTMLElement | null = null;

function battlePanel(panel: HTMLElement): void {
  const energy = node("div", "energy");
  const cells = node("div", "cells");
  energyCells = Array.from({ length: ENERGY_MAX }, () => node("i"));
  cells.append(...energyCells);
  energyText = node("span", "num");
  energy.append(node("span", "", "Energi"), cells, energyText);

  const skills = node("div", "skills");
  skillButtons.clear();
  for (const kind of SKILL_KINDS) {
    const spec = SKILLS[kind];
    const b = button("skill", "", () => aim(kind));
    const icon = node("span", "ico");
    icon.innerHTML = SKILL_ICONS[kind];
    b.append(node("span", "cost", `${spec.cost}`), icon, node("span", "", spec.name));
    skillButtons.set(kind, b);
    skills.append(b);
  }
  panel.append(energy, skills);
  refreshBattlePanel();
}

function refreshBattlePanel(): void {
  const battle = state.battle;
  if (!battle) return;
  const have = battle.energy[state.match.player];
  const whole = Math.floor(have);
  energyCells.forEach((c, i) => c.classList.toggle("on", i < whole));
  if (energyText) energyText.textContent = `${whole}/${ENERGY_MAX}`;
  for (const [kind, b] of skillButtons) {
    const ready = have >= SKILLS[kind].cost;
    b.classList.toggle("off", !ready);
    b.setAttribute("aria-disabled", String(!ready));
    b.setAttribute("aria-pressed", String(state.aiming === kind));
  }
}

function aim(kind: SkillKind): void {
  const battle = state.battle;
  if (!battle || battle.winner) return;
  const spec = SKILLS[kind];
  if (state.aiming === kind) {
    state.aiming = null;
    say("Batal.");
  } else if (battle.energy[state.match.player] < spec.cost) {
    say(`${spec.name} butuh energi ${spec.cost}.`);
    return;
  } else {
    state.aiming = kind;
    say(`${spec.desc} Pencet ${spec.target} di lapangan.`);
  }
  refreshBattlePanel();
}

function tapBattle(cell: Cell): void {
  const { battle, aiming } = state;
  if (!battle || !aiming || battle.winner) return;
  if (battle.energy[state.match.player] < SKILLS[aiming].cost) {
    say(`Energinya kecolongan. ${SKILLS[aiming].name} butuh ${SKILLS[aiming].cost}.`);
    return;
  }
  if (!cast(battle, state.match.player, aiming, cell)) {
    say(`Sasarannya salah. Pencet ${SKILLS[aiming].target}.`);
    return;
  }
  say(`${SKILLS[aiming].name} dilempar!`);
  state.aiming = null;
  refreshBattlePanel();
}

function battleMarks(): PadMark[] {
  const { battle, aiming } = state;
  if (!battle || !aiming) return [];
  const marks: PadMark[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cell = { col, row };
      if (!canTarget(battle, state.match.player, aiming, cell)) continue;
      // meteor bisa ke mana aja, yang dinyalain cukup petak yang ada lawannya
      if (aiming === "meteor" && !battle.fighters.some((f) => f.hp > 0 && f.side !== state.match.player && f.col === col && f.row === row)) continue;
      if (aiming === "beku" && !battle.fighters.some((f) => f.hp > 0 && f.side !== state.match.player && f.col === col && f.row === row)) continue;
      marks.push({ cell, tone: aiming === "tameng" ? "gold" : "target" });
    }
  }
  return marks;
}

/* ------------------------------------------------------------------ layar lain */

function overlay(children: Node[] | null): void {
  const box = el("overlay");
  box.hidden = !children;
  const card = el("card");
  card.replaceChildren(...(children ?? []));
  card.scrollTop = 0;
}

function startMatch(player: Side): void {
  state.match = createMatch(player);
  state.army = [];
  state.battle = null;
  state.tool = null;
  state.selected = null;
  state.phase = "setup";
  renderer?.reset();
  overlay(null);
  hud();
  renderPanel();
  say("Pilih karakter, terus pencet petak yang nyala.");
}

function showPick(): void {
  state.phase = "pick";
  const title = node("h1");
  title.append(node("span", "h", "Hantu"), " vs ", node("span", "p", "Penjaga Kampung"));
  const choice = (side: Side, face: UnitKind, line: string): HTMLButtonElement => {
    const b = button(`pick ${side}`, "", () => startMatch(side));
    b.append(portrait(face), node("b", "", SIDE_NAME[side]), node("span", "", line));
    return b;
  };
  const picks = node("div", "picks");
  picks.append(choice("penjaga", "emak", "Jagain kampung"), choice("hantu", "gende", "Gentayangin kampung"));
  overlay([title, node("p", "", "Pilih kubu lu. Lawannya bot."), picks, button("act", "Cara main", showHelp)]);
}

function showHelp(): void {
  const rules = node("ul", "rules");
  for (const text of [
    "Susun pasukan: jatahnya 5 slot, satu petak satu karakter, tiap karakter punya barisan sendiri.",
    "Fusion (Hansip + Emak, Pocong + Tuyul) makan 2 slot, tapi jauh lebih kuat.",
    "Pas perang mereka jalan sendiri. Kalau kolomnya kosong, dia geser ke kolom sebelah.",
    "Lu cuma ngelempar jurus: pencet jurusnya, terus pencet sasarannya.",
    "Pasukan abis = kalah babak. Kalah 3 kali = gugur. Lewat 30 detik damage makin sakit, lewat 45 detik darah semua terkuras.",
  ]) {
    rules.append(node("li", "", text));
  }
  const units = node("ul", "units");
  for (const side of ["penjaga", "hantu"] as const) {
    const fusions = RECIPES.filter((r) => UNITS[r.result].side === side).map((r) => r.result);
    for (const kind of [...ROSTER[side], ...fusions]) {
      const li = node("li", side);
      const text = node("div");
      text.append(node("b", "", UNITS[kind].name), node("span", "", UNITS[kind].desc), node("small", "", `Barisan ${lineList(kind)}`));
      li.append(portrait(kind), text);
      units.append(li);
    }
  }
  const back = (): void => {
    if (state.phase === "pick") showPick();
    else if (state.phase === "result") showResult();
    else overlay(null);
  };
  const parts: Node[] = [node("h2", "", "Cara main"), rules, units, button("act go", "Balik", back)];
  if (state.phase !== "pick") parts.push(button("act", "Ulang dari awal / ganti kubu", showPick));
  overlay(parts);
}

function showResult(): void {
  const battle = state.battle;
  if (!battle?.winner) return;
  const player = state.match.player;
  const winner = champion(state.match);
  const parts: Node[] = [];
  if (winner) {
    parts.push(
      node("h2", "", winner === player ? "Lu juara!" : "Lu gugur"),
      node("p", "", `${SIDE_NAME[winner]} menang setelah ${state.match.round - 1} babak.`),
      button("act go", "Main lagi", () => startMatch(player)),
      button("act", "Ganti kubu", showPick),
    );
  } else {
    const title = battle.winner === "seri" ? "Seri" : battle.winner === player ? "Babak ini punya lu!" : "Babak ini kalah";
    parts.push(
      node("h2", "", title),
      node("p", "", `Nyawa: lu ${state.match.lives[player]}, lawan ${state.match.lives[other(player)]}. Susunan lu disimpen, boleh diubah.`),
      button("act go", "Lanjut babak berikutnya", () => {
        state.phase = "setup";
        state.battle = null;
        renderer?.reset();
        overlay(null);
        hud();
        renderPanel();
        say("Ubah susunan kalau mau, terus gas.");
      }),
    );
  }
  overlay(parts);
}

function endRound(): void {
  const battle = state.battle;
  if (!battle?.winner) return;
  state.match = finishRound(state.match, battle.winner);
  state.phase = "result";
  state.aiming = null;
  hud();
  showResult();
}

function renderPanel(): void {
  const panel = el("controls");
  panel.replaceChildren();
  if (state.phase === "setup") setupPanel(panel);
  else if (state.phase === "battle" || state.phase === "result") battlePanel(panel);
  fit();
}

/* ------------------------------------------------------------------ jalan */

let renderer: Renderer | null = null;

function fit(): void {
  const stage = el("stage");
  const width = Math.max(120, Math.min(stage.clientWidth, (stage.clientHeight * WORLD_W) / WORLD_H));
  renderer?.resize(Math.floor(width));
}

let last = 0;
let pending = 0;
let endingAt = 0;

function frame(ms: number): void {
  requestAnimationFrame(frame);
  const now = ms / 1000;
  const dt = Math.min(0.1, last ? now - last : 0);
  last = now;
  const { battle, bot } = state;
  if (renderer) {
    if (battle && (state.phase === "battle" || state.phase === "result")) {
      if (state.phase === "battle" && el("overlay").hidden) {
        // waktu dilambatin selama lagi ngebidik jurus
        pending += dt * (state.aiming ? 0.25 : 1);
        while (pending >= TICK) {
          pending -= TICK;
          if (!battle.winner) {
            if (bot) botThink(battle, bot);
            step(battle);
          }
        }
        renderer.drawBattle(now, battle, battleMarks());
        renderer.consume(battle.events.splice(0));
        refreshBattlePanel();
        if (battle.winner) {
          if (!endingAt) endingAt = now + 0.9;
          else if (now >= endingAt) {
            endingAt = 0;
            endRound();
          }
        }
      } else {
        renderer.drawBattle(now, battle, []);
      }
    } else {
      renderer.drawSetup(now, state.army, state.match.player, state.phase === "setup" ? setupMarks() : []);
    }
  }
}

interface Saved {
  match: Match;
  army: Army;
}

interface Hot {
  data?: unknown;
  snapshot?: (get: () => Saved | null) => void;
  ready?: (start: (data: unknown) => void) => void;
}

declare global {
  interface Window {
    claude?: { hot?: Hot };
  }
}

async function main(): Promise<void> {
  const sprites = await loadSprites();
  const canvas = el("field");
  if (!(canvas instanceof HTMLCanvasElement)) return;
  renderer = new Renderer(canvas, sprites);
  canvas.addEventListener("pointerdown", (event) => {
    const box = canvas.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * WORLD_W;
    const y = WORLD_TOP + ((event.clientY - box.top) / box.height) * WORLD_H;
    const units = state.phase === "battle" ? (state.battle?.fighters.filter((f) => f.hp > 0) ?? []) : state.army;
    const cell = cellFromPoint(x, y, units);
    if (!cell) return;
    if (state.phase === "setup") tapSetup(cell);
    else if (state.phase === "battle") tapBattle(cell);
  });
  el("help").addEventListener("click", showHelp);
  new ResizeObserver(fit).observe(el("stage"));

  const hot = window.claude?.hot;
  hot?.snapshot?.(() => (state.phase === "pick" ? null : { match: state.match, army: state.army }));
  const start = (data: unknown): void => {
    hud();
    const saved = typeof data === "object" && data !== null && "match" in data && "army" in data ? data : null;
    const match = saved ? parseMatch(saved.match) : null;
    if (!saved || !match) return showPick();
    startMatch(match.player);
    state.match = match;
    state.army = parseArmy(saved.army, match.player);
    hud();
    renderPanel();
  };
  if (hot?.ready) hot.ready(start);
  else start(hot?.data);
  requestAnimationFrame(frame);
}

main().catch(() => say("Gambarnya gagal dimuat. Coba muat ulang halaman."));
