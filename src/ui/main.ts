import { allowedCell, fuse, move, parseArmy, place, remove, sideOfRow, slotsUsed, unitAt } from "../engine/army.ts";
import { type Battle, type BattleEvent, canTarget, cast, createBattle, step, TICK } from "../engine/battle.ts";
import { type Bot, botArmy, botThink, createBot } from "../engine/bot.ts";
import { champion, createMatch, finishRound, LIVES, type Match, parseMatch } from "../engine/match.ts";
import { type Army, type Cell, COLS, other, ROWS, type Side, type SkillKind, SLOTS, type UnitKind } from "../engine/types.ts";
import { ABILITY_TEXT, ENERGY_MAX, ROSTER, SKILLS, specOf, UNITS } from "../engine/units.ts";
import { type Sfx, Sound } from "./audio.ts";
import { SKILL_ICONS, SOUND_OFF, SOUND_ON } from "./icons.ts";
import { type PadMark, type PickMode, type Quality, Stage } from "./three/stage.ts";

function el(id: string): HTMLElement {
  const found = document.getElementById(id);
  if (!found) throw new Error(`#${id} nggak ada`);
  return found;
}

function canvasEl(id: string): HTMLCanvasElement {
  const found = el(id);
  if (!(found instanceof HTMLCanvasElement)) throw new Error(`#${id} bukan kanvas`);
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
  b.addEventListener("click", () => {
    sound.unlock();
    onClick();
  });
  return b;
}

const SIDE_NAME: Record<Side, string> = { hantu: "Hantu", penjaga: "Penjaga" };
const SKILL_KINDS: readonly SkillKind[] = ["beku", "tameng", "meteor"];
const LINE_NAMES = ["depan", "tengah", "belakang"] as const;
const SPECIAL_PAIRS: readonly (readonly [UnitKind, UnitKind])[] = [
  ["emak", "hansip"], ["silat", "ustaz"], ["pocong", "tuyul"], ["kunti", "sundel"], ["gende", "banas"],
];

type Phase = "pick" | "setup" | "battle" | "result";

interface State {
  phase: Phase;
  match: Match;
  army: Army;
  /** karakter yang lagi dipegang dari bangku (cara pencet) */
  tool: UnitKind | null;
  /** bidak di lapangan yang lagi dipilih */
  selected: Cell | null;
  /** bidak yang lagi nunggu pasangan fusion */
  fusing: Cell | null;
  battle: Battle | null;
  bot: Bot | null;
  aiming: SkillKind | null;
}

const state: State = {
  phase: "pick",
  match: createMatch("penjaga"),
  army: [],
  tool: null,
  selected: null,
  fusing: null,
  battle: null,
  bot: null,
  aiming: null,
};

const sound = new Sound();
let stage: Stage | null = null;
let quality: Quality = "tinggi";
let qualityChosen = false;
const portraits = new Map<UnitKind, string>();

const newSeed = (): number => Math.floor(Math.random() * 2 ** 31);

/* ------------------------------------------------------------------ setelan */

const SETTINGS_KEY = "hantu-setelan";

function loadSettings(): void {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "null");
    if (typeof raw !== "object" || raw === null) return;
    if ("music" in raw && typeof raw.music === "boolean") sound.musicOn = raw.music;
    if ("sfx" in raw && typeof raw.sfx === "boolean") sound.sfxOn = raw.sfx;
    if ("quality" in raw && (raw.quality === "tinggi" || raw.quality === "hemat")) {
      quality = raw.quality;
      qualityChosen = true;
    }
  } catch {
    // penyimpanan diblokir: pake setelan bawaan
  }
}

function saveSettings(): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ music: sound.musicOn, sfx: sound.sfxOn, ...(qualityChosen ? { quality } : {}) }));
  } catch {
    // nggak apa-apa, cuma nggak kesimpen
  }
}

function soundButton(): void {
  const b = el("mute");
  const on = sound.musicOn || sound.sfxOn;
  b.innerHTML = on ? SOUND_ON : SOUND_OFF;
  b.setAttribute("aria-label", on ? "Matiin suara" : "Nyalain suara");
}

/* ------------------------------------------------------------------ umum */

function hud(): void {
  const me = state.match.player;
  for (const [slot, side] of [["foe", other(me)], ["me", me]] as const) {
    const left = state.match.lives[side];
    el(`name-${slot}`).textContent = slot === "me" ? `${SIDE_NAME[side]} (lu)` : SIDE_NAME[side];
    const hearts = el(`hearts-${slot}`);
    hearts.textContent = "♥".repeat(left) + "♡".repeat(LIVES - left);
    hearts.setAttribute("aria-label", `sisa ${left} dari ${LIVES} nyawa`);
    el(`who-${slot}`).dataset.side = side;
  }
  el("round").textContent = `Babak ${state.match.round}`;
}

function say(message: string): void {
  el("hint").textContent = message;
}

const IDLE_HINT = "Tarik karakter ke lapangan, atau pencet karakternya terus pencet petak.";

function lineList(kind: UnitKind, mate: UnitKind | null = null): string {
  const { lines } = specOf(kind, mate);
  return LINE_NAMES.filter((n) => lines.includes(n)).join(" atau ");
}

function powers(kind: UnitKind, mate: UnitKind | null): string {
  return specOf(kind, mate).abilities.map((a) => ABILITY_TEXT[a]).join(", ");
}

/* ------------------------------------------------------------------ layar nyusun */

function deselect(): void {
  state.tool = null;
  state.selected = null;
  state.fusing = null;
}

function chooseChip(kind: UnitKind): void {
  if (state.fusing) {
    if (!applyFusion(state.fusing, { kind })) say("Slot lu nggak cukup buat fusion itu.");
    return;
  }
  const next = state.tool === kind ? null : kind;
  deselect();
  state.tool = next;
  sound.sfx("klik");
  renderPanel();
  if (!next) return say(IDLE_HINT);
  say(`${UNITS[kind].name}: barisan ${lineList(kind)}. ${UNITS[kind].desc}`);
}

function select(cell: Cell): void {
  state.tool = null;
  state.fusing = null;
  state.selected = cell;
  sound.sfx("klik");
  renderPanel();
  const unit = unitAt(state.army, cell);
  if (unit) say(`${specOf(unit.kind, unit.mate).name}: ${powers(unit.kind, unit.mate)}. Tarik buat pindah.`);
}

function placeUnit(kind: UnitKind, cell: Cell): boolean {
  if (!allowedCell(kind, cell)) {
    say(`${UNITS[kind].name} cuma boleh di barisan ${lineList(kind)}.`);
    return false;
  }
  const next = place(state.army, kind, cell);
  if (!next) {
    say("Slot lu udah penuh. Tarik bidak keluar lapangan buat buang.");
    return false;
  }
  state.army = next;
  state.selected = null;
  state.fusing = null;
  if (slotsUsed(next) >= SLOTS) state.tool = null;
  sound.sfx("taruh");
  renderPanel();
  say(slotsUsed(next) >= SLOTS ? "Slot penuh. Gas perang!" : `${UNITS[kind].name} masuk. Sisa ${SLOTS - slotsUsed(next)} slot.`);
  return true;
}

function applyFusion(target: Cell, partner: { kind: UnitKind } | { cell: Cell }): boolean {
  const fused = fuse(state.army, target, partner);
  if (!fused) return false;
  state.army = fused.army;
  deselect();
  const made = unitAt(fused.army, fused.cell);
  if (made) {
    const spec = specOf(made.kind, made.mate);
    stage?.fusion(fused.cell, "cell" in partner ? partner.cell : null, spec.side, spec.name);
    say(`Fusion jadi ${spec.name}: ${powers(made.kind, made.mate)}.`);
  }
  sound.sfx("fusion");
  renderPanel();
  return true;
}

function removeUnit(cell: Cell): void {
  state.army = remove(state.army, cell);
  deselect();
  sound.sfx("buang");
  renderPanel();
  say("Dibuang. Slotnya balik.");
}

function moveUnit(from: Cell, to: Cell): void {
  const unit = unitAt(state.army, from);
  const next = move(state.army, from, to);
  if (!unit || !next) {
    if (unit) say(`${specOf(unit.kind, unit.mate).name} cuma boleh di barisan ${lineList(unit.kind, unit.mate)}.`);
    return;
  }
  state.army = next;
  deselect();
  state.selected = to;
  sound.sfx("taruh");
  renderPanel();
  say("Dipindah.");
}

function tapSetup(cell: Cell): void {
  if (sideOfRow(cell.row) !== state.match.player) return say("Itu wilayah lawan. Punya lu yang di bawah.");
  const there = unitAt(state.army, cell);
  const { tool, selected, fusing } = state;
  if (fusing) {
    if (!there) return say("Pilih karakter buat pasangannya, di lapangan atau di bawah.");
    if (!applyFusion(fusing, { cell })) say("Itu nggak bisa digabung (udah hasil fusion).");
    return;
  }
  if (tool) {
    if (there) return select(cell);
    placeUnit(tool, cell);
    return;
  }
  if (selected) {
    if (there && selected.col === cell.col && selected.row === cell.row) {
      deselect();
      renderPanel();
      return say(IDLE_HINT);
    }
    if (there) return select(cell);
    return moveUnit(selected, cell);
  }
  if (there) return select(cell);
  say(IDLE_HINT);
}

/* ------------------------------------------------------------------ tarik & lepas */

type Source = { kind: UnitKind } | { cell: Cell };

interface Drag {
  source: Source;
  pointer: number;
  x0: number;
  y0: number;
  x: number;
  y: number;
  moving: boolean;
}

let drag: Drag | null = null;
/** biar pencetan setelah narik nggak dianggap pencet biasa */
let swallowClick = false;

function dragged(source: Source): { kind: UnitKind; mate: UnitKind | null } | null {
  if ("kind" in source) return { kind: source.kind, mate: null };
  const unit = unitAt(state.army, source.cell);
  return unit ? { kind: unit.kind, mate: unit.mate } : null;
}

function cancelDrag(): void {
  drag = null;
  el("ghost").hidden = true;
}

function startDrag(event: PointerEvent, source: Source): void {
  if (state.phase !== "setup" || !event.isPrimary || event.button !== 0) return;
  // tarikan lama yang nyangkut (pointerup-nya ilang) diganti yang baru
  cancelDrag();
  drag = { source, pointer: event.pointerId, x0: event.clientX, y0: event.clientY, x: event.clientX, y: event.clientY, moving: false };
}

function moveDrag(event: PointerEvent): void {
  if (!drag || event.pointerId !== drag.pointer) return;
  drag.x = event.clientX;
  drag.y = event.clientY;
  const ghost = el("ghost");
  if (!drag.moving) {
    if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) < 9) return;
    drag.moving = true;
    const held = dragged(drag.source);
    if (ghost instanceof HTMLImageElement && held) ghost.src = portraits.get(held.kind) ?? "";
    ghost.hidden = false;
    state.tool = null;
    state.fusing = null;
    state.selected = "cell" in drag.source ? drag.source.cell : null;
    say("kind" in drag.source ? "Lepas di petak yang nyala. Lepas di atas temen = fusion." : "Lepas buat pindah, di atas temen = fusion, di luar lapangan = buang.");
  }
  ghost.style.transform = `translate(${drag.x}px, ${drag.y}px)`;
}

function endDrag(event: PointerEvent, cancelled: boolean): void {
  if (!drag || event.pointerId !== drag.pointer) return;
  const moved = drag.moving;
  finishDrag(event, cancelled);
  // apa pun hasilnya, tombol-tombol di bawah disamain lagi sama keadaan sekarang
  if (moved && state.phase === "setup") renderPanel();
}

function finishDrag(event: PointerEvent, cancelled: boolean): void {
  if (!drag || event.pointerId !== drag.pointer) return;
  const { source, moving } = drag;
  cancelDrag();
  if (state.phase !== "setup") return;
  if (!moving) {
    if (!cancelled && "cell" in source) tapSetup(source.cell);
    return;
  }
  swallowClick = true;
  window.setTimeout(() => (swallowClick = false), 60);
  const cell = cancelled ? null : (stage?.pick(event.clientX, event.clientY - 14, state.army) ?? null);
  if (!cell || sideOfRow(cell.row) !== state.match.player) {
    // dilepas di luar lapangan sendiri
    const box = el("controls").getBoundingClientRect();
    if (!cancelled && "cell" in source && event.clientY >= box.top) return removeUnit(source.cell);
    deselect();
    renderPanel();
    return say(cell ? "Itu wilayah lawan." : IDLE_HINT);
  }
  const there = unitAt(state.army, cell);
  if ("kind" in source) {
    if (!there) return void placeUnit(source.kind, cell);
    if (!applyFusion(cell, { kind: source.kind })) say("Nggak bisa digabung: slot kurang atau udah hasil fusion.");
    return;
  }
  if (cell.col === source.cell.col && cell.row === source.cell.row) return select(source.cell);
  if (!there) return moveUnit(source.cell, cell);
  if (!applyFusion(cell, { cell: source.cell })) {
    say("Nggak bisa digabung (udah hasil fusion).");
    deselect();
    renderPanel();
  }
}

/** Petak yang dinyalain waktu nyusun. */
function setupMarks(): PadMark[] {
  const marks: PadMark[] = [];
  const { army, selected, fusing } = state;
  const dragging = drag?.moving ? drag.source : null;
  const picked = selected ? unitAt(army, selected) : undefined;
  if (selected) marks.push({ cell: selected, tone: "selected" });

  if (fusing) {
    for (const p of army) {
      if (fuse(army, fusing, { cell: p })) marks.push({ cell: p, tone: "gold" });
    }
  } else {
    const source: Source | null = dragging ?? (state.tool ? { kind: state.tool } : selected ? { cell: selected } : null);
    const held = source ? dragged(source) : null;
    if (source && held) {
      for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
          const cell = { col, row };
          const there = unitAt(army, cell);
          if (there) {
            // emas cuma kalau dilepas di sini beneran jadi fusion
            if (dragging && there !== picked && fuse(army, cell, source)) marks.push({ cell, tone: "gold" });
          } else if (allowedCell(held.kind, cell, held.mate) && ("cell" in source || slotsUsed(army) < SLOTS)) {
            marks.push({ cell, tone: "ok" });
          }
        }
      }
    }
  }
  if (drag?.moving) {
    const hover = stage?.pick(drag.x, drag.y - 14, army);
    if (hover && sideOfRow(hover.row) === state.match.player) marks.push({ cell: hover, tone: "hover" });
  }
  return marks;
}

function portrait(kind: UnitKind): HTMLImageElement {
  const img = node("img", "por");
  img.src = portraits.get(kind) ?? "";
  img.alt = "";
  img.draggable = false;
  return img;
}

function chip(kind: UnitKind): HTMLButtonElement {
  const b = button("chip", "", () => {
    if (!swallowClick) chooseChip(kind);
  });
  b.append(portrait(kind), node("span", "", UNITS[kind].short));
  b.setAttribute("aria-pressed", String(state.tool === kind));
  b.addEventListener("pointerdown", (event) => {
    sound.unlock();
    if (!state.fusing) startDrag(event, { kind });
  });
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
  const picked = state.selected ? unitAt(state.army, state.selected) : undefined;
  if (state.fusing) {
    actions.append(
      button("act", "Batal fusion", () => {
        deselect();
        renderPanel();
        say(IDLE_HINT);
      }),
    );
  } else if (state.selected && picked) {
    const cell = state.selected;
    if (!picked.mate) {
      actions.append(
        button("act gold", "✨ Fusion", () => {
          state.fusing = cell;
          renderPanel();
          say(`Pilih pasangan ${UNITS[picked.kind].name}: karakter di bawah atau yang di lapangan.`);
        }),
      );
    }
    actions.append(button("act", "Buang", () => removeUnit(cell)));
  }

  const bench = node("div", state.fusing ? "bench fusing" : "bench");
  bench.append(...ROSTER[side].map(chip));

  const row = node("div", "row");
  row.append(
    button("act", "Kosongin", () => {
      state.army = [];
      deselect();
      renderPanel();
      say("Lapangan lu udah kosong.");
    }),
    button("act", "Susunin dong", () => {
      state.army = botArmy(side, newSeed());
      deselect();
      sound.sfx("taruh");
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
  deselect();
  drag = null;
  state.aiming = null;
  pending = 0;
  endingAt = 0;
  cancelDrag();
  stage?.reset();
  sound.setMood("perang");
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
    sound.sfx("klik");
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
      if (aiming !== "tameng" && !battle.fighters.some((f) => f.hp > 0 && f.side !== state.match.player && f.col === col && f.row === row)) continue;
      marks.push({ cell, tone: aiming === "tameng" ? "gold" : "target" });
    }
  }
  return marks;
}

const EVENT_SFX: Partial<Record<BattleEvent["type"], Sfx>> = {
  heal: "heal", die: "mati", jump: "loncat", teleport: "gaib", scream: "teriak", kentongan: "kentongan",
};

function hear(events: readonly BattleEvent[]): void {
  for (const e of events) {
    if (e.type === "attack") sound.sfx(e.style);
    else if (e.type === "skill") sound.sfx(e.skill);
    else {
      const name = EVENT_SFX[e.type];
      if (name) sound.sfx(name);
    }
  }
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
  deselect();
  state.phase = "setup";
  stage?.reset();
  stage?.setView(player);
  sound.setMood("santai");
  overlay(null);
  hud();
  renderPanel();
  say(IDLE_HINT);
}

function showPick(): void {
  state.phase = "pick";
  endingAt = 0;
  cancelDrag();
  state.battle = null;
  state.army = [];
  deselect();
  stage?.reset();
  sound.setMood("santai");
  const title = node("h1");
  title.append(node("span", "h", "Hantu"), " vs ", node("span", "p", "Penjaga Kampung"));
  const choice = (side: Side, face: UnitKind, line: string): HTMLButtonElement => {
    const b = button(`pick ${side}`, "", () => startMatch(side));
    b.append(portrait(face), node("b", "", SIDE_NAME[side]), node("span", "", line));
    return b;
  };
  const picks = node("div", "picks");
  picks.append(choice("penjaga", "emak", "Jagain kampung"), choice("hantu", "gende", "Gentayangin kampung"));
  renderPanel();
  overlay([title, node("p", "", "Pilih kubu lu. Lawannya bot."), picks, button("act", "Cara main & setelan", showHelp)]);
}

function settingsRow(): HTMLElement {
  const row = node("div", "settings");
  const toggle = (label: () => string, flip: () => void): HTMLButtonElement => {
    const b = button("act", label(), () => {
      flip();
      saveSettings();
      soundButton();
      b.textContent = label();
    });
    return b;
  };
  row.append(
    toggle(() => `Musik: ${sound.musicOn ? "nyala" : "mati"}`, () => {
      sound.musicOn = !sound.musicOn;
      sound.apply();
    }),
    toggle(() => `Efek suara: ${sound.sfxOn ? "nyala" : "mati"}`, () => {
      sound.sfxOn = !sound.sfxOn;
      sound.apply();
    }),
    toggle(() => `Grafis: ${quality}`, () => {
      quality = quality === "tinggi" ? "hemat" : "tinggi";
      qualityChosen = true;
      stage?.setQuality(quality);
    }),
  );
  return row;
}

function showHelp(): void {
  cancelDrag();
  const rules = node("ul", "rules");
  for (const text of [
    "Susun pasukan: jatahnya 5 slot, satu petak satu karakter, tiap karakter punya barisan sendiri. Bisa ditarik atau dipencet.",
    "Fusion: dua karakter sekubu apa aja bisa digabung (tarik ke atas temennya). Makan 2 slot, kemampuannya dapet dua-duanya, badan dan barisan ikut yang di bawah.",
    "Pas perang mereka jalan sendiri. Kalau kolomnya kosong, dia geser ke kolom sebelah.",
    "Lu cuma ngelempar jurus: pencet jurusnya, terus pencet sasarannya.",
    "Pasukan abis = kalah babak. Kalah 3 kali = gugur. Lewat 30 detik damage makin sakit, lewat 45 detik darah semua terkuras.",
  ]) {
    rules.append(node("li", "", text));
  }
  const units = node("ul", "units");
  for (const side of ["penjaga", "hantu"] as const) {
    for (const kind of ROSTER[side]) {
      const li = node("li", side);
      const text = node("div");
      text.append(node("b", "", UNITS[kind].name), node("span", "", UNITS[kind].desc), node("small", "", `Barisan ${lineList(kind)}`));
      li.append(portrait(kind), text);
      units.append(li);
    }
  }
  const specials = node("ul", "rules");
  for (const [a, b] of SPECIAL_PAIRS) {
    specials.append(node("li", "", `${UNITS[a].name} + ${UNITS[b].name} = ${specOf(a, b).name}`));
  }
  const back = (): void => {
    if (state.phase === "pick") showPick();
    else if (state.phase === "result") showResult();
    else overlay(null);
  };
  const parts: Node[] = [node("h2", "", "Cara main"), settingsRow(), rules, node("h3", "", "Fusion khusus"), specials, node("h3", "", "Karakter"), units, button("act go", "Balik", back)];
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
        stage?.reset();
        sound.setMood("santai");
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
  sound.setMood("diam");
  if (battle.winner !== "seri") sound.sfx(battle.winner === state.match.player ? "menang" : "kalah");
  hud();
  showResult();
}

function renderPanel(): void {
  const panel = el("controls");
  panel.replaceChildren();
  if (state.phase === "setup") setupPanel(panel);
  else if (state.phase === "battle" || state.phase === "result") battlePanel(panel);
}

/* ------------------------------------------------------------------ jalan */

let last = 0;
let pending = 0;
let endingAt = 0;
let slowFrames = 0;
let frames = 0;

/** Kalau HP-nya keteteran, turunin grafis sendiri (kecuali pemain udah milih). */
function watchSpeed(gap: number): void {
  if (qualityChosen || quality === "hemat" || gap > 0.5 || document.hidden) return;
  frames++;
  if (gap > 0.036) slowFrames++;
  if (frames < 180) return;
  if (slowFrames > 90) {
    quality = "hemat";
    stage?.setQuality(quality);
    say("Grafis gua turunin ke hemat biar lancar.");
  }
  frames = 0;
  slowFrames = 0;
}

function frame(ms: number): void {
  requestAnimationFrame(frame);
  if (!stage) return;
  const now = ms / 1000;
  const gap = last ? now - last : 0;
  const dt = Math.min(0.1, gap);
  last = now;
  watchSpeed(gap);
  stage.resize();
  const { battle, bot } = state;
  if (battle && (state.phase === "battle" || state.phase === "result")) {
    const paused = state.phase === "battle" && !el("overlay").hidden;
    if (state.phase === "battle" && !paused) {
      // waktu dilambatin selama lagi ngebidik jurus
      pending += dt * (state.aiming ? 0.25 : 1);
      while (pending >= TICK) {
        pending -= TICK;
        if (battle.winner) continue;
        if (bot) botThink(battle, bot);
        step(battle);
      }
    }
    const events = battle.events.splice(0);
    hear(events);
    stage.showBattle(battle, pending, paused ? [] : battleMarks(), paused ? 0 : dt);
    stage.consume(events, battle);
    stage.render(paused ? 0 : dt, now);
    if (state.phase === "battle" && !paused) {
      refreshBattlePanel();
      if (battle.winner) {
        if (!endingAt) endingAt = now + 1.3;
        else if (now >= endingAt) {
          endingAt = 0;
          endRound();
        }
      }
    }
  } else {
    stage.showSetup(state.phase === "setup" ? state.army : [], state.phase === "setup" ? setupMarks() : [], dt);
    stage.render(dt, now);
  }
}

interface Hot {
  data?: unknown;
  snapshot?: (get: () => { match: Match; army: Army } | null) => void;
  ready?: (start: (data: unknown) => void) => void;
}

declare global {
  interface Window {
    claude?: { hot?: Hot };
  }
}

function main(): void {
  loadSettings();
  soundButton();
  const gl = canvasEl("field");
  try {
    stage = new Stage(el("stage"), gl, canvasEl("labels"));
  } catch {
    overlay([node("h2", "", "Grafis 3D nggak jalan"), node("p", "", "Browser ini nggak bisa nampilin 3D. Coba buka di Chrome atau browser lain.")]);
    return;
  }
  for (const side of ["penjaga", "hantu"] as const) {
    for (const kind of ROSTER[side]) portraits.set(kind, stage.portrait(kind));
  }
  stage.setQuality(quality);
  stage.onImpact = () => sound.sfx("ledakan");
  window.addEventListener("blur", cancelDrag);

  gl.addEventListener("pointerdown", (event) => {
    sound.unlock();
    // jari kedua waktu lagi narik dicuekin
    if (!event.isPrimary || event.button !== 0 || drag?.moving) return;
    const battling = state.phase === "battle";
    // Tameng cuma bisa ke bidak sendiri, jadi lawan nggak ikut diitung
    const shielding = battling && state.aiming === "tameng";
    const units = battling
      ? (state.battle?.fighters.filter((f) => f.hp > 0 && (!shielding || f.side === state.match.player)) ?? [])
      : state.army;
    let mode: PickMode = shielding ? "campur" : battling || state.tool ? "petak" : "badan";
    const { selected } = state;
    if (!battling && !state.tool && selected && !state.fusing) {
      // pencet badan bidak yang kepilih selalu kena dia; selain itu petak kosong masih bisa dituju
      const held = stage?.pick(event.clientX, event.clientY, units, "badan");
      mode = held && held.col === selected.col && held.row === selected.row ? "badan" : "campur";
    }
    const cell = stage?.pick(event.clientX, event.clientY, units, mode);
    if (!cell) return;
    if (battling) return tapBattle(cell);
    if (state.phase !== "setup") return;
    // bidak sendiri bisa ditarik; yang lain langsung dianggap pencet
    if (sideOfRow(cell.row) === state.match.player && unitAt(state.army, cell) && !state.fusing) startDrag(event, { cell });
    else tapSetup(cell);
  });
  window.addEventListener("pointermove", moveDrag);
  window.addEventListener("pointerup", (e) => endDrag(e, false));
  window.addEventListener("pointercancel", (e) => endDrag(e, true));
  gl.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    say("Grafiknya keputus sebentar. Kalau nggak balik, muat ulang halaman.");
  });
  el("help").addEventListener("click", () => {
    sound.unlock();
    showHelp();
  });
  el("mute").addEventListener("click", () => {
    sound.unlock();
    const on = !(sound.musicOn || sound.sfxOn);
    sound.musicOn = sound.sfxOn = on;
    sound.apply();
    saveSettings();
    soundButton();
  });
  window.addEventListener("pointerdown", () => sound.unlock(), { once: true });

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

main();
