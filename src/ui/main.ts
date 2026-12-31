import { allowedCell, fuse, move, parseArmy, place, remove, sideOfRow, slotsUsed, unitAt } from "../engine/army.ts";
import { abilityPower, type Battle, type BattleEvent, canTarget, cast, createBattle, distance, RANK_STATS, step, TICK } from "../engine/battle.ts";
import { type Bot, botArmy, botThink, createBot } from "../engine/bot.ts";
import { champion, createMatch, finishRound, LIVES, type Match, parseMatch } from "../engine/match.ts";
import {
  benchOf, buy, buySlot, SLOT_PRICES, slotPrice, difficulty, enemyPool, forfeit, type Game, newGame, newProfile, parseGame, priceOf, type Profile, type Report, settle, shopState,
  MAX_RANK, rankOf, SKILL_SLOTS, STARS_PER_LEVEL, toggleSkill, unlockLevel, upgrade, upgradeCost, upgradeState, WORLDS, worldOf,
} from "../engine/progress.ts";
import { type Army, type Cell, COLS, other, ROWS, type Side, type SkillKind, SLOTS, type UnitKind } from "../engine/types.ts";
import { ABILITY_TEXT, ENERGY_MAX, ROSTER, SKILL_KINDS, SKILLS, specOf, SPECIALS, STARTERS, UNITS } from "../engine/units.ts";
import { EXTRA_KINDS, type GuardKind, isProducer, makerEvery, makerHp, PRODUCER_OF, type ProducerKind, PRODUCERS, type ShopKind } from "../engine/adventure/guards.ts";
import { type Sfx, Sound } from "./audio.ts";
import { homeScreen } from "./home.ts";
import { SKILL_ICONS, SOUND_OFF, SOUND_ON, UI_ICONS } from "./icons.ts";
import { specOfTile } from "../engine/adventure/brews.ts";
import { createAdventure } from "./adventure/screen.ts";
import { Pace } from "./pace.ts";
import { battleEnergy, Calm } from "./score/energy.ts";
import { createLobby } from "./lobby.ts";
import type { Duel, Notice } from "../online/duel.ts";
import { loadMatch, loadProfile, saveMatch, saveProfile, syncProfile } from "./store.ts";
import { NAME_MAX } from "../online/report.ts";
import { NOTICE, playerName, recordPlay, saveName } from "./stats.ts";
import { type PadMark, type PickMode, type Quality, Stage } from "./three/stage.ts";
import { ART } from "./toon/art.ts";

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
const LINE_NAMES = ["depan", "tengah", "belakang"] as const;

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
  profile: Profile;
  /** level dan jurus yang dikunci selama pertandingan ini */
  game: Game;
  /** hadiah pertandingan yang barusan kelar */
  report: Report | null;
  /** terisi selama main bareng temen */
  duel: Duel | null;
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
  profile: newProfile(),
  game: newGame(newProfile(), Math.random),
  report: null,
  duel: null,
};

const sound = new Sound();
let stage: Stage | null = null;
let quality: Quality = "tinggi";
let qualityChosen = false;
const portraits = new Map<GuardKind, string>();
/** level karakter di foto yang sekarang dipajang */
const shotAt = new Map<ShopKind, number>();

/** Fotonya dijepret ulang tiap level karakternya berubah, jadi perlengkapannya keliatan di kartu. */
function refreshPortraits(): void {
  if (!stage) return;
  for (const [kind, rank] of shotAt) {
    const now = rankOf(state.profile, kind);
    if (rank === now) continue;
    shotAt.set(kind, now);
    portraits.set(kind, stage.portrait(kind, now));
  }
}

const pace = new Pace();
const calm = new Calm();

/** lebih dari ini bangkunya digeser */
/** karakter per halaman di bangku */
const BENCH_PAGE = 7;
let benchPage = 0;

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
  const level = state.phase === "pick" ? state.profile.level : state.game.level;
  const online = state.duel !== null && state.phase !== "pick";
  el("round").textContent = online ? `Online · B${state.match.round}` : `Lv ${level} · B${state.match.round}`;
  el("round").setAttribute("aria-label", online ? `Main bareng, babak ${state.match.round}` : `Level ${level}, babak ${state.match.round}`);
}

function say(message: string): void {
  const hint = el("hint");
  hint.textContent = message;
  // animasinya diulang tiap ada petunjuk baru
  hint.classList.remove("show");
  void hint.offsetWidth;
  hint.classList.add("show");
}

/** layar diputar lewat CSS kalau HP dipegang tegak; koordinat sentuhan ikut diputar */
const portraitScreen = window.matchMedia("(orientation: portrait)");
const turned = (): boolean => portraitScreen.matches && !document.body.classList.contains("upright");
const onScreen = (x: number, y: number): { x: number; y: number } => (turned() ? { x: y, y: window.innerWidth - x } : { x, y });

/** tombol kayu bergambar: ikon di atas, tulisan kecil di bawahnya */
function gear(className: string, icon: string, text: string, onClick: () => void): HTMLButtonElement {
  const b = button(className, "", onClick);
  const art = node("span", "art");
  art.innerHTML = icon;
  b.append(art, node("span", "", text));
  return b;
}

const IDLE_HINT = "Tarik karakter ke lapangan, atau pencet karakternya terus pencet petak.";

function lineList(kind: UnitKind, mate: UnitKind | null = null): string {
  const { lines } = specOf(kind, mate);
  return LINE_NAMES.filter((n) => lines.includes(n)).join(" atau ");
}

const rangeText = (range: number): string => (range === 1 ? "Jarak 1 petak (nempel)" : `Jarak ${range} petak`);

const fairDuel = (): boolean => state.duel?.rules().fair ?? false;
/** karakter yang bisa dipake sekarang */
const bench = (side: Side): readonly UnitKind[] => (fairDuel() ? ROSTER[side] : benchOf(state.profile, side));
/** sudah pencet "Siap" dan nunggu lawan: susunan nggak bisa diubah lagi */
const locked = (): boolean => state.phase === "setup" && (state.duel?.iAmReady() ?? false);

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
  say(`${UNITS[kind].name}: ${rangeText(UNITS[kind].range).toLowerCase()}, barisan ${lineList(kind)}. ${UNITS[kind].desc}`);
}

function select(cell: Cell): void {
  state.tool = null;
  state.fusing = null;
  state.selected = cell;
  sound.sfx("klik");
  renderPanel();
  const unit = unitAt(state.army, cell);
  if (!unit) return;
  const spec = specOf(unit.kind, unit.mate);
  say(`${spec.name}, ${rangeText(spec.range).toLowerCase()}: ${powers(unit.kind, unit.mate)}.`);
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
  if (locked()) return say("Susunan lu udah dikirim. Nungguin lawan.");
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
  if (state.phase !== "setup" || locked() || !event.isPrimary || event.button !== 0) return;
  // tarikan lama yang nyangkut (pointerup-nya ilang) diganti yang baru
  cancelDrag();
  const at = onScreen(event.clientX, event.clientY);
  drag = { source, pointer: event.pointerId, x0: at.x, y0: at.y, x: at.x, y: at.y, moving: false };
}

function moveDrag(event: PointerEvent): void {
  if (!drag || event.pointerId !== drag.pointer) return;
  const at = onScreen(event.clientX, event.clientY);
  drag.x = at.x;
  drag.y = at.y;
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
  ghost.style.transform = `translate3d(${drag.x}px, ${drag.y}px, 0)`;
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
  const cell = cancelled ? null : (stage?.pick(event.clientX, event.clientY, state.army, "petak", 14) ?? null);
  if (!cell || sideOfRow(cell.row) !== state.match.player) {
    // dilepas di atas tombol-tombol bawah = dibuang
    const under = document.elementFromPoint(event.clientX, event.clientY);
    if (!cancelled && "cell" in source && under?.closest(".bench, .row, .actions")) return removeUnit(source.cell);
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
  // jangkauan serang bidak yang dipilih, di wilayah lawan
  if (selected && picked && !dragging) {
    const { range } = specOf(picked.kind, picked.mate);
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        if (sideOfRow(row) !== state.match.player && distance(selected, { col, row }) <= range) marks.push({ cell: { col, row }, tone: "range" });
      }
    }
  }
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

function portrait(kind: ShopKind): HTMLImageElement {
  const img = node("img", "por");
  img.src = portraits.get(kind) ?? "";
  img.alt = "";
  img.draggable = false;
  return img;
}

/** foto di toko: gambar kartunnya; kalau belum ada, tetep foto model 3D */
function shopPortrait(kind: ShopKind): HTMLImageElement {
  const img = portrait(kind);
  img.src = ART[kind]?.card ?? img.src;
  return img;
}

function chip(kind: UnitKind): HTMLButtonElement {
  const b = button("chip", "", () => {
    if (!swallowClick) chooseChip(kind);
  });
  b.append(portrait(kind), node("span", "", UNITS[kind].short));
  const rank = fairDuel() ? 1 : rankOf(state.profile, kind);
  if (rank > 1) b.append(node("em", "rank", `Lv${rank}`));
  b.setAttribute("aria-pressed", String(state.tool === kind));
  b.addEventListener("pointerdown", (event) => {
    sound.unlock();
    if (!state.fusing) startDrag(event, { kind });
  });
  return b;
}

function setupPanel(panel: HTMLElement): void {
  if (locked()) {
    const wait = node("p", "waiting", "Nungguin lawan selesai nyusun…");
    panel.append(wait);
    return;
  }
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
      gear("act", UI_ICONS.batal, "Batal", () => {
        deselect();
        renderPanel();
        say(IDLE_HINT);
      }),
    );
  } else if (state.match.round === 1 && !picked) {
    const b = button("act skills-open", "", () => showSkills(() => overlay(null)));
    b.setAttribute("aria-label", "Ganti jurus yang dibawa");
    const minis = node("span", "minis");
    minis.append(...state.profile.skills.map((kind) => icon(kind, "mini")));
    b.append(minis, node("span", "", "Jurus"));
    actions.append(b);
  } else if (state.selected && picked) {
    const cell = state.selected;
    if (!picked.mate) {
      actions.append(
        gear("act gold", UI_ICONS.fusion, "Fusion", () => {
          state.fusing = cell;
          renderPanel();
          say(`Pilih pasangan ${UNITS[picked.kind].name}: karakter di bawah atau yang di lapangan.`);
        }),
      );
    }
    actions.append(gear("act", UI_ICONS.buang, "Buang", () => removeUnit(cell)));
  }

  const owned = bench(side);
  const pages = Math.max(1, Math.ceil(owned.length / BENCH_PAGE));
  benchPage = Math.min(benchPage, pages - 1);
  const seats = node("div", `bench${state.fusing ? " fusing" : ""}`);
  const turn = (text: string, label: string, by: number): HTMLButtonElement => {
    const b = button("turn", text, () => {
      benchPage += by;
      sound.sfx("klik");
      renderPanel();
    });
    b.setAttribute("aria-label", label);
    b.disabled = benchPage + by < 0 || benchPage + by >= pages;
    return b;
  };
  seats.append(...owned.slice(benchPage * BENCH_PAGE, (benchPage + 1) * BENCH_PAGE).map(chip));
  if (pages > 1) {
    seats.prepend(turn("‹", "Karakter sebelumnya", -1));
    seats.append(turn("›", "Karakter berikutnya", 1));
  }

  const row = node("div", "row");
  row.append(
    gear("act", UI_ICONS.sapu, "Kosong", () => {
      state.army = [];
      deselect();
      renderPanel();
      say("Lapangan lu udah kosong.");
    }),
    gear("act", UI_ICONS.susun, "Susunin", () => {
      state.army = botArmy(side, newSeed(), 0.45, bench(side));
      deselect();
      sound.sfx("taruh");
      renderPanel();
      say("Udah gua susunin. Boleh diubah.");
    }),
  );
  const go = gear("act go", UI_ICONS.perang, state.duel ? "Siap!" : "Mulai", state.duel ? sendReady : startBattle);
  go.disabled = state.army.length === 0;
  row.append(go);
  panel.append(actions, seats, row);
}

/* ------------------------------------------------------------------ perang */

function startBattle(): void {
  if (state.army.length === 0) return;
  const player = state.match.player;
  const foe = other(player);
  // jurus masih boleh diganti sampai babak pertama mulai
  if (state.match.round === 1) state.game = { ...state.game, skills: state.profile.skills };
  const { level, foeSkills } = state.game;
  const { might, rank, fusionChance, think } = difficulty(level);
  const enemy = botArmy(foe, newSeed(), fusionChance, enemyPool(foe, level));
  const boost = { [foe]: { might, rank }, [player]: { ranks: state.profile.ranks } };
  state.battle = player === "hantu" ? createBattle(state.army, enemy, boost) : createBattle(enemy, state.army, boost);
  state.bot = createBot(foe, newSeed(), foeSkills, think);
  enterBattle();
  remember();
}

function enterBattle(): void {
  state.phase = "battle";
  deselect();
  drag = null;
  state.aiming = null;
  pending = 0;
  endingAt = 0;
  cancelDrag();
  stage?.reset();
  sound.setMood("perang");
  overlay(null);
  hud();
  renderPanel();
  say("Mereka berantem sendiri. Lempar jurus kalau energinya cukup.");
}

/* ------------------------------------------------------------------ mode adventure */

const adventure = createAdventure({
  node,
  button,
  overlay: (children) => overlay(children),
  say,
  sound,
  panel: () => el("controls"),
  profile: () => state.profile,
  keep: (profile) => keep(profile),
  loan: (land) => {
    if (!stage) throw new Error("grafis belum siap");
    setHome(null);
    stage.reset();
    stage.setWorld(land);
    sound.setWorld(land);
    return stage.lend();
  },
  portrait: (kind) => portraits.get(kind) ?? "",
  figure: (tile) => stage?.figure({ kind: tile.kind, recipe: tile.recipe, mount: tile.mount, herd: tile.herd, tier: specOfTile(tile).tier, rank: 1 }) ?? portraits.get(tile.kind) ?? "",
  quality: () => quality,
  turned,
  shop: (side, back) => showShop(side, back),
  settings: () => settingsRow(),
  back: () => showPick(),
});

/* ------------------------------------------------------------------ main bareng */

const lobby = createLobby({
  node,
  button,
  overlay: (children) => overlay(children),
  level: () => state.profile.level,
  opened: (duel) => {
    state.duel = duel;
  },
  notice: (notice) => duelNotice(notice),
  lost: (message) => {
    // lawan keluar pas animasi babak terakhir: hasilnya tetep dihitung
    if (state.duel && state.phase === "battle" && state.battle?.winner) endRound();
    const winner = state.duel && state.phase === "result" ? champion(state.match) : null;
    const title = winner ? (winner === state.match.player ? "Lu menang!" : "Lu kalah") : "Putus";
    state.duel = null;
    cancelDrag();
    sound.setMood("diam");
    overlay([node("h2", "", title), node("p", "", message), button("act go", "Balik ke lobi", backFromOnline)]);
  },
  back: () => backFromOnline(),
});

function sendReady(): void {
  const { duel } = state;
  if (!duel) return;
  state.game = { ...state.game, skills: state.profile.skills };
  if (!duel.ready({ army: state.army, ranks: state.profile.ranks, skills: state.profile.skills })) return;
  deselect();
  cancelDrag();
  if (duel.battle()) return; // lawan udah nunggu, perang langsung mulai
  sound.sfx("klik");
  renderPanel();
  say(duel.otherReady() ? "Gas!" : "Sip. Nungguin lawan.");
}

function onlineSetup(): void {
  const { duel } = state;
  if (!duel) return;
  setHome(null);
  state.match = duel.match();
  const { level } = duel.rules();
  state.game = { ...state.game, level, skills: state.profile.skills };
  state.army = [];
  state.battle = null;
  state.bot = null;
  state.report = null;
  deselect();
  state.phase = "setup";
  endingAt = 0;
  stage?.reset();
  dressWorld(level);
  stage?.setView(state.match.player);
  sound.setMood("santai");
  overlay(null);
  hud();
  renderPanel();
  say(`Lu pegang ${SIDE_NAME[state.match.player]}. Susun pasukan, terus pencet Siap.`);
}

function duelNotice(notice: Notice): void {
  const { duel } = state;
  if (!duel) return;
  if (notice === "start" || notice === "rematch") {
    recordPlay("bareng");
    return onlineSetup();
  }
  if (notice === "fight") {
    state.battle = duel.battle();
    state.bot = null;
    return enterBattle();
  }
  if (notice === "version") {
    lobby.leave();
    state.duel = null;
    overlay([node("h2", "", "Beda versi"), node("p", "", "Versi game lu sama temen beda. Dua-duanya muat ulang halaman, terus coba lagi."), button("act go", "Balik ke lobi", backFromOnline)]);
    return;
  }
  if (notice === "nocast") return say("Meleset, jurusnya nggak jadi.");
  if (notice === "again") {
    if (state.phase === "result") showResult();
    return;
  }
  if (state.phase === "setup") {
    renderPanel();
    say(duel.iAmReady() ? "Gas!" : "Lawan udah siap, nungguin lu.");
  }
}

let lastDrive = 0;

/** Jam main bareng: dipanggil tiap frame, dan pake timer juga biar tetep jalan kalau tab-nya disembunyiin. */
function driveDuel(): void {
  const now = performance.now() / 1000;
  const gap = lastDrive ? now - lastDrive : 0;
  lastDrive = now;
  state.duel?.advance(gap);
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
  for (const kind of state.game.skills) {
    const spec = SKILLS[kind];
    const b = button("skill", "", () => aim(kind));
    b.append(node("span", "cost", `${spec.cost}`), icon(kind, "ico"), node("b", "", spec.name));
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
    b.style.setProperty("--fill", String(Math.min(1, have / SKILLS[kind].cost)));
    b.classList.toggle("off", !ready);
    b.setAttribute("aria-disabled", String(!ready));
    b.setAttribute("aria-pressed", String(state.aiming === kind));
  }
}

function throwSkill(kind: SkillKind, cell: Cell): boolean {
  if (state.duel) return state.duel.cast(kind, cell);
  return state.battle ? cast(state.battle, state.match.player, kind, cell) : false;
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
  } else if (spec.target === "langsung") {
    state.aiming = null;
    if (throwSkill(kind, { col: 0, row: 0 })) say(`${spec.name} dilempar!`);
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
  if (state.duel?.casting()) return say("Sabar, jurus yang tadi belum nyampe.");
  if (!throwSkill(aiming, cell)) {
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
      // yang dinyalain cukup petak yang ada isinya: temen buat jurus bantuan, lawan buat sisanya
      const helps = HELPS.has(aiming);
      if (!battle.fighters.some((f) => f.hp > 0 && (f.side === state.match.player) === helps && f.col === col && f.row === row)) continue;
      marks.push({ cell, tone: helps ? "gold" : "target" });
    }
  }
  return marks;
}

const HELPS: ReadonlySet<SkillKind> = new Set(["tameng", "obat"]);

const SKILL_SFX: Record<SkillKind, Sfx> = {
  beku: "beku", tameng: "tameng", meteor: "meteor", petir: "petir", obat: "obat", ngebut: "ngebut", api: "kobaran", angin: "angin",
};

const EVENT_SFX: Partial<Record<BattleEvent["type"], Sfx>> = {
  heal: "heal", die: "mati", jump: "loncat", teleport: "gaib", scream: "teriak", kentongan: "kentongan",
};

function hear(events: readonly BattleEvent[]): void {
  for (const e of events) {
    if (e.type === "attack") sound.sfx(e.style);
    else if (e.type === "skill") sound.sfx(SKILL_SFX[e.skill]);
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
  // tombol di belakang kartu nggak bisa dipencet lewat keyboard juga
  for (const part of ["main", "#home"]) document.querySelector(part)?.toggleAttribute("inert", Boolean(children));
  const card = el("card");
  card.replaceChildren(...(children ?? []));
  // ada kotak isian (kode ruang): jangan diputar, biar keyboard HP-nya searah
  document.body.classList.toggle("upright", Boolean(children && card.querySelector("input")));
  card.scrollTop = 0;
}

function icon(kind: SkillKind, className: string): HTMLElement {
  const span = node("span", className);
  span.innerHTML = SKILL_ICONS[kind];
  return span;
}

/** Lapangan, musik, dan warna ngikutin dunia levelnya. */
function dressWorld(level: number): void {
  const { id } = worldOf(level);
  stage?.setWorld(id);
  sound.setWorld(id);
}

function keep(profile: Profile): void {
  state.profile = profile;
  saveProfile(profile);
  refreshPortraits();
}

/** Simpen pertandingan yang lagi jalan, biar muat ulang halaman nggak ngapusnya. */
function remember(): void {
  if (state.duel) return;
  saveMatch({ match: state.match, army: state.army, game: state.game });
}

function startMatch(player: Side, game: Game = newGame(state.profile, Math.random)): void {
  setHome(null);
  lobby.leave();
  state.duel = null;
  state.match = createMatch(player);
  state.game = game;
  saveMatch(null);
  state.army = [];
  state.battle = null;
  state.report = null;
  deselect();
  state.phase = "setup";
  stage?.reset();
  dressWorld(game.level);
  stage?.setView(player);
  sound.setMood("santai");
  overlay(null);
  hud();
  renderPanel();
  say(IDLE_HINT);
}

const starRow = (count: number): string => "★".repeat(count) + "☆".repeat(STARS_PER_LEVEL - count);

/** Ringkasan kemajuan: dunia, level, bintang, poin. */
function progressCard(): HTMLElement {
  const { level, stars, points } = state.profile;
  const box = node("div", "progress");
  const row = node("div", "progress-row");
  const marks = node("span", "stars", starRow(stars));
  marks.setAttribute("aria-label", `${stars} dari ${STARS_PER_LEVEL} bintang`);
  row.append(node("b", "", `Level ${level}`), marks, node("span", "coins", `${points} poin`));
  const next = WORLDS.find((w) => w.from > level);
  box.append(row, node("small", "", next ? `${worldOf(level).name} · ${next.name} kebuka di level ${next.from}` : `${worldOf(level).name} · dunia terakhir`));
  return box;
}

function showPick(): void {
  lobby.leave();
  state.duel = null;
  state.phase = "pick";
  endingAt = 0;
  cancelDrag();
  state.battle = null;
  state.army = [];
  state.report = null;
  deselect();
  stage?.reset();
  dressWorld(state.profile.level);
  sound.setMood("santai");
  stage?.setView("penjaga");
  hud();
  renderPanel();
  stageCast = lobbyCast();
  const saved = unfinished();
  setHome(
    homeScreen(
      { node, button },
      {
        progress: progressCard(),
        logo: logoSource(),
        unfinished: saved ? `babak ${saved.match.round} · ${SIDE_NAME[saved.match.player]}` : null,
        play: () => withName(showModes),
        together: () => withName(() => lobby.open()),
        shop: () => showShop("penjaga", showPick),
        skills: () => showSkills(showPick),
        help: showHelp,
      },
    ),
  );
  overlay(null);
}

/** Karakter yang mejeng di lobi, ngikutin dunia levelnya. */
function lobbyCast(): Army {
  const { id } = worldOf(state.profile.level);
  const spots = { penjaga: [[1, 3], [3, 3], [5, 3]], hantu: [[1, 2], [3, 2], [5, 2]] } as const;
  return (["penjaga", "hantu"] as const).flatMap((side) => {
    const kinds = ROSTER[side].filter((k) => UNITS[k].origin === id);
    return spots[side].flatMap(([col, row], i) => {
      const kind = kinds[i];
      return kind ? [{ kind, mate: null, col, row }] : [];
    });
  });
}

/** Pertandingan lawan bot yang kesimpen dan belum ada juaranya. */
function unfinished(): { match: Match } | null {
  const data: unknown = loadMatch();
  if (typeof data !== "object" || data === null || !("match" in data) || !("game" in data)) return null;
  const match = parseMatch(data.match);
  if (!match || !parseGame(data.game) || champion(match)) return null;
  return { match };
}

/** Logo ditaruh sekali di halaman (layar pembuka); lobi numpang gambar yang sama. */
function logoSource(): string {
  return el("splash-logo").getAttribute("src") ?? "";
}

function setHome(children: Node[] | null): void {
  const home = el("home");
  home.hidden = !children;
  document.body.classList.toggle("lobi", Boolean(children));
  home.replaceChildren(...(children ?? []));
}

/** Pilihan mode: Normal (petualangan jaga markas) yang utama, Battle itu duel susun pasukan. */
function showModes(): void {
  const saved = unfinished();
  const choice = (kind: "normal" | "battle", picture: string, name: string, line: string, onClick: () => void): HTMLButtonElement => {
    const b = button(`pick ${kind}`, "", onClick);
    const art = node("span", "art");
    art.innerHTML = picture;
    b.append(art, node("b", "", name), node("span", "", line));
    return b;
  };
  const normal = choice("normal", UI_ICONS.peta, "Normal", "Petualangan: jaga markas, level demi level", () => adventure.open());
  normal.append(node("small", "tag", "Utama"));
  const battle = saved
    ? choice("battle", UI_ICONS.lanjut, "Battle", `Lanjutin duel babak ${saved.match.round} · ${SIDE_NAME[saved.match.player]}`, () => {
        if (!resume(loadMatch())) showPick();
      })
    : choice("battle", UI_ICONS.perang, "Battle", "Adu susun pasukan lawan bot", showDuelPick);
  const picks = node("div", "picks");
  picks.append(normal, battle);
  overlay([node("h2", "", "Pilih mode"), picks, button("act", "Balik", () => overlay(null))]);
}

/** Pertandingan baru lawan bot (bukan lanjutin yang lama): dicatet di statistik. */
function newMatch(player: Side): void {
  recordPlay("battle");
  startMatch(player);
}

/** Sekali doang, sebelum main pertama: minta nama buat statistik. Boleh dilewatin. */
function withName(next: () => void): void {
  if (playerName() !== null) return next();
  askName(next);
}

function askName(next: () => void): void {
  const input = node("input", "name-input");
  input.maxLength = NAME_MAX;
  input.placeholder = "Nama lu";
  input.value = playerName() ?? "";
  input.setAttribute("autocomplete", "nickname");
  input.setAttribute("aria-label", "Nama lu");
  const done = (name: string): void => {
    saveName(name);
    overlay(null);
    next();
  };
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") done(input.value);
  });
  const row = node("div", "row");
  row.append(button("act wide", "Lewati", () => done(playerName() ?? "")), button("act go", "Lanjut", () => done(input.value)));
  overlay([node("h2", "", "Nama lu siapa?"), input, node("p", "note", NOTICE), row]);
}

function showDuelPick(): void {
  const { id } = worldOf(state.profile.level);
  const face = (side: Side, fallback: UnitKind): UnitKind => ROSTER[side].find((k) => UNITS[k].origin === id && !UNITS[k].starter) ?? fallback;
  const choice = (side: Side, kind: UnitKind, line: string): HTMLButtonElement => {
    const b = button(`pick ${side}`, "", () => newMatch(side));
    b.append(portrait(kind), node("b", "", SIDE_NAME[side]), node("span", "", line));
    return b;
  };
  const picks = node("div", "picks");
  picks.append(
    choice("penjaga", id === "nusantara" ? "emak" : face("penjaga", "emak"), "Jagain kampung"),
    choice("hantu", id === "nusantara" ? "gende" : face("hantu", "gende"), "Gentayangin kampung"),
  );
  overlay([node("h2", "", "Pilih kubu lu"), picks, button("act", "Balik", showModes)]);
}

/** Satu baris karakter di toko: beli dulu, abis itu bisa di-upgrade. */
function shopRow(kind: UnitKind, again: () => void): HTMLLIElement {
  const spec = UNITS[kind];
  const rank = rankOf(state.profile, kind);
  const li = node("li", spec.side);
  const text = node("div");
  const owned = spec.starter || state.profile.owned.includes(kind);
  text.append(
    node("b", "", owned ? `${spec.name} · Lv ${rank}` : spec.name),
    node("span", "", spec.desc),
    node("small", "", `${rangeText(spec.range)} · barisan ${lineList(kind)}`),
  );

  // dihitung ulang waktu dipencet: profil bisa udah diganti isi akun sejak toko dibuka
  const change = (): Profile | null => (owned ? upgrade(state.profile, kind) : buy(state.profile, kind));
  let label: string;
  let hint: string;
  if (owned) {
    const status = upgradeState(state.profile, kind);
    label = status === "mentok" ? "MAX" : `Lv ${rank + 1} · ${upgradeCost(rank)}`;
    hint = status === "mentok" ? `${spec.name} udah level maksimal` : `Upgrade ${spec.name} ke level ${rank + 1}, ${upgradeCost(rank)} poin`;
  } else {
    const status = shopState(state.profile, kind);
    label = status === "terkunci" ? `Buka Lv ${unlockLevel(kind)}` : `Beli ${priceOf(kind)}`;
    hint = status === "terkunci" ? `${spec.name} kebuka di level ${unlockLevel(kind)}` : `Beli ${spec.name}, ${priceOf(kind)} poin`;
  }
  const open = change() !== null;
  const act = button(open ? "act go buy" : "act buy", label, () => {
    const next = change();
    if (next) {
      keep(next);
      if (owned) return showLevelUp(kind, rank, again);
      sound.sfx("beli");
    }
    const top = el("card").scrollTop;
    again();
    el("card").scrollTop = top;
  });
  act.disabled = !open;
  act.setAttribute("aria-label", hint);
  li.append(shopPortrait(kind), text, act);
  return li;
}

const seconds = (n: number): string => `${n.toFixed(1).replace(".", ",").replace(",0", "")} dtk`;

/** Mbok Jamu dan Jenglot: udah punya dari awal, tinggal di-upgrade. */
function makerRow(kind: ProducerKind, again: () => void): HTMLLIElement {
  const spec = PRODUCERS[kind];
  const rank = rankOf(state.profile, kind);
  const li = node("li", spec.side);
  const text = node("div");
  text.append(node("b", "", `${spec.name} · Lv ${rank}`), node("span", "", spec.desc), node("small", "", `Khusus mode Normal · power tiap ${seconds(makerEvery(rank))}`));
  const done = upgradeState(state.profile, kind) === "mentok";
  const open = upgrade(state.profile, kind) !== null;
  const act = button(open ? "act go buy" : "act buy", done ? "MAX" : `Lv ${rank + 1} · ${upgradeCost(rank)}`, () => {
    // dihitung ulang waktu dipencet: profil bisa udah diganti isi akun sejak toko dibuka
    const next = upgrade(state.profile, kind);
    if (!next) return again();
    const before = rankOf(state.profile, kind);
    keep(next);
    showLevelUp(kind, before, again);
  });
  act.disabled = !open;
  act.setAttribute("aria-label", done ? `${spec.name} udah level maksimal` : `Upgrade ${spec.name} ke level ${rank + 1}, ${upgradeCost(rank)} poin`);
  li.append(shopPortrait(kind), text, act);
  return li;
}

/** Slot kartu tambahan buat mode Normal: dibeli pake poin, berlaku di dua kubu, mentok di tiga. */
function slotRow(again: () => void): HTMLElement {
  const list = node("ul", "units shop");
  const li = node("li", "");
  const text = node("div");
  const { slots } = state.profile;
  const price = slotPrice(state.profile);
  text.append(
    node("b", "", `Slot tambahan ${slots}/${SLOT_PRICES.length}`),
    node("span", "", "Tiap slot nambah satu kartu yang bisa dibawa ke satu level, di kubu mana aja."),
  );
  const open = buySlot(state.profile) !== null;
  const act = button(open ? "act go buy" : "act buy", price === null ? "MAX" : `Beli ${price}`, () => {
    // dihitung ulang waktu dipencet: profil bisa udah diganti isi akun sejak toko dibuka
    const next = buySlot(state.profile);
    if (next) {
      keep(next);
      sound.sfx("beli");
    }
    const top = el("card").scrollTop;
    again();
    el("card").scrollTop = top;
  });
  act.disabled = !open;
  act.setAttribute("aria-label", price === null ? "Slot kartu udah maksimal" : `Beli slot kartu, ${price} poin`);
  li.append(text, act);
  list.append(li);
  return list;
}

/** perlengkapan yang nongol di badan tiap naik level */
const GEAR = ["", "", "Selempang pangkat", "Pelindung bahu", "Jubah panjang", "Permata sakti"] as const;

/** Karakter naik level: wujud lama dan barunya disandingin, sama apa aja yang naik. */
function showLevelUp(kind: ShopKind, before: number, back: () => void): void {
  const spec = isProducer(kind) ? PRODUCERS[kind] : UNITS[kind];
  const after = before + 1;
  sound.sfx("evolusi");
  const pair = node("div", `levelup ${spec.side}`);
  for (const rank of [before, after]) {
    const figure = node("figure", rank === after ? "new" : "");
    const img = node("img");
    img.src = stage?.portrait(kind, rank, true) ?? portraits.get(kind) ?? "";
    img.alt = `${spec.name} level ${rank}`;
    figure.append(img, node("figcaption", "", `Lv ${rank}`));
    pair.append(figure);
  }
  const stats = node("ul", "gains");
  const row = (name: string, was: string, now: string): void => {
    const li = node("li");
    li.append(node("span", "", name), node("i", "", was), node("b", "", now));
    stats.append(li);
  };
  if (isProducer(kind)) {
    row("Darah", `${makerHp(before)}`, `${makerHp(after)}`);
    row("Power keluar tiap", seconds(makerEvery(before)), seconds(makerEvery(after)));
  } else {
    const { hp, dmg } = UNITS[kind];
    const power = (rank: number): number => 1 + RANK_STATS * (rank - 1);
    row("Darah", `${Math.round(hp * power(before))}`, `${Math.round(hp * power(after))}`);
    row("Damage", `${Math.round(dmg * power(before))}`, `${Math.round(dmg * power(after))}`);
    row("Kemampuan", `${abilityPower(before)}x`, `${abilityPower(after)}x`);
  }
  overlay([
    node("h2", "", `${spec.name} naik ke Lv ${after}!`), pair, node("p", "level-up", `Dapet ${GEAR[after] ?? "tenaga baru"}`), stats, button("act go", "Mantap", back),
  ]);
}

function showShop(side: Side, back: () => void): void {
  cancelDrag();
  const tabs = node("div", "row");
  for (const s of ["penjaga", "hantu"] as const) {
    const tab = button("act wide", SIDE_NAME[s], () => showShop(s, back));
    tab.setAttribute("aria-pressed", String(s === side));
    tabs.append(tab);
  }
  const parts: Node[] = [
    node("h2", "", "Karakter"),
    node("p", "coins", `Poin lu: ${state.profile.points}`),
    node("p", "note", `Upgrade sampai Lv ${MAX_RANK}: darah dan damage naik, kemampuannya makin OP, dan penampilannya berubah.`),
    tabs,
  ];
  if (__PREVIEW__) {
    parts.push(button("act", "Tambah 3000 poin (pratinjau)", () => {
      keep({ ...state.profile, points: state.profile.points + 3000 });
      showShop(side, back);
    }));
  }
  const groups: [string, readonly UnitKind[]][] = [
    ["Bawaan", STARTERS[side]],
    ...WORLDS.map((w): [string, readonly UnitKind[]] => [w.name, ROSTER[side].filter((k) => !UNITS[k].starter && UNITS[k].origin === w.id)]),
  ];
  const makers = node("ul", "units shop");
  makers.append(makerRow(PRODUCER_OF[side], () => showShop(side, back)));
  parts.push(node("h3", "", "Slot kartu (mode Normal)"), slotRow(() => showShop(side, back)));
  parts.push(node("h3", "", "Penghasil power"), makers);
  for (const [title, kinds] of groups) {
    const list = node("ul", "units shop");
    list.append(...kinds.map((kind) => shopRow(kind, () => showShop(side, back))));
    parts.push(node("h3", "", title), list);
  }
  parts.push(button("act go", "Balik", back));
  overlay(parts);
}

function showSkills(back: () => void, picked: readonly SkillKind[] = state.profile.skills): void {
  cancelDrag();
  const grid = node("div", "skill-grid");
  for (const kind of SKILL_KINDS) {
    const spec = SKILLS[kind];
    const b = button("skill-card", "", () => {
      const next = toggleSkill({ ...state.profile, skills: picked }, kind).skills;
      sound.sfx("klik");
      const top = el("card").scrollTop;
      showSkills(back, next);
      el("card").scrollTop = top;
    });
    const on = picked.includes(kind);
    b.setAttribute("aria-pressed", String(on));
    b.disabled = !on && picked.length >= SKILL_SLOTS;
    const text = node("div");
    text.append(node("b", "", `${spec.name} · ${spec.cost}`), node("span", "", spec.desc));
    b.append(icon(kind, "ico"), text);
    grid.append(b);
  }
  const done = button("act go", picked.length === SKILL_SLOTS ? "Pake ini" : `Pilih ${SKILL_SLOTS - picked.length} lagi`, () => {
    keep({ ...state.profile, skills: picked });
    back();
    if (state.phase === "setup") renderPanel();
  });
  done.disabled = picked.length !== SKILL_SLOTS;
  overlay([
    node("h2", "", `Jurus ${picked.length}/${SKILL_SLOTS}`),
    node("p", "", "Bawa 3 jurus tiap pertandingan. Mau ganti, copot dulu satu. Angkanya harga energi."),
    grid,
    done,
  ]);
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

/** Pertandingan udah jalan tapi belum ada juaranya: keluar sekarang dihitung kalah. */
function playing(): boolean {
  if (state.duel || state.phase === "pick" || champion(state.match)) return false;
  return state.phase === "battle" || state.match.round > 1;
}

function leave(): void {
  // babaknya udah ada pemenang tapi belum dihitung: hitung dulu
  if (state.phase === "battle" && state.battle?.winner) endRound();
  if (playing()) keep(forfeit(state.profile));
  if (state.duel) return backFromOnline();
  saveMatch(null);
  showPick();
}

/** Lanjutin pertandingan lawan bot yang belum kelar, dari muat ulang atau abis main bareng. */
function resume(data: unknown): boolean {
  if (typeof data !== "object" || data === null || !("match" in data) || !("army" in data) || !("game" in data)) return false;
  const match = parseMatch(data.match);
  const game = parseGame(data.game);
  if (!match || !game) return false;
  startMatch(match.player, game);
  state.match = match;
  state.army = parseArmy(data.army, match.player);
  remember();
  hud();
  renderPanel();
  return true;
}

function backFromOnline(): void {
  showPick();
}

function showHelp(): void {
  cancelDrag();
  const rules = node("ul", "rules");
  for (const text of [
    "Susun pasukan: jatahnya 5 slot, satu petak satu karakter, tiap karakter punya barisan sendiri. Bisa ditarik atau dipencet.",
    "Fusion: dua karakter sekubu apa aja bisa digabung (tarik ke atas temennya). Makan 2 slot, kemampuannya dapet dua-duanya, badan dan barisan ikut yang di bawah.",
    "Pas perang mereka jalan sendiri: nyerang musuh terdekat ke kanan, kiri, depan, atau belakang (nggak serong) sesuai jarak serangnya. Yang belum nyampe jalan dulu, muter kalau ketutup.",
    "Fusion dapet jarak serang paling jauh dari dua bahannya.",
    `Tiap karakter bisa di-upgrade pake poin sampai Lv ${MAX_RANK}. Darah, damage, dan kemampuannya naik; lawan di level tinggi juga udah di-upgrade.`,
    "Lu cuma ngelempar jurus (bawa 3): pencet jurusnya, terus pencet sasarannya.",
    "Pasukan abis = kalah babak. Kalah 3 babak = kalah pertandingan. Lewat 30 detik damage makin sakit, lewat 45 detik darah semua terkuras.",
    `Menang pertandingan dapet 1 bintang (2 kalau nyawa lu utuh), kalah atau nyerah ilang 1. Tiap ${STARS_PER_LEVEL} bintang naik level; kalah waktu bintang kosong turun level.`,
    "Makin tinggi level, lawan makin tebel, makin sering fusion dan lempar jurus. Dunia ganti tiap 3 level.",
    "Poin: menang dapet 100 (nambah 20 tiap level), kalah 30, nyerah nggak dapet. Dipake beli dan upgrade karakter.",
  ]) {
    rules.append(node("li", "", text));
  }
  const units = node("ul", "units");
  for (const side of ["penjaga", "hantu"] as const) {
    for (const kind of ROSTER[side]) {
      const li = node("li", side);
      const text = node("div");
      text.append(node("b", "", UNITS[kind].name), node("span", "", UNITS[kind].desc), node("small", "", `${rangeText(UNITS[kind].range)} · barisan ${lineList(kind)}`));
      li.append(portrait(kind), text);
      units.append(li);
    }
  }
  const specials = node("ul", "rules");
  for (const { pair: [a, b], name } of SPECIALS) {
    specials.append(node("li", "", `${UNITS[a].name} + ${UNITS[b].name} = ${name}`));
  }
  const back = (): void => {
    if (state.phase === "pick") showPick();
    else if (state.phase === "result") showResult();
    else overlay(null);
  };
  const rename = button("act", `Nama: ${playerName() || "belum diisi"} (ganti)`, () => askName(showHelp));
  const parts: Node[] = [node("h2", "", "Cara main"), settingsRow(), rename, node("p", "note", NOTICE), rules, node("h3", "", "Fusion khusus"), specials, node("h3", "", "Karakter"), units, button("act go", "Balik", back)];
  const exit = state.duel ? "Keluar dari ruang" : playing() ? "Nyerah dan keluar (ilang 1 bintang)" : "Balik ke lobi";
  if (state.phase !== "pick") parts.push(button("act", exit, leave));
  overlay(parts);
}

/** Kartu akhir pertandingan: bintang, level, poin, dan dunia baru. */
function matchEnd(report: Report, winner: Side): Node[] {
  const player = state.match.player;
  const won = winner === player;
  const parts: Node[] = [
    node("h2", "", won ? "Lu menang!" : "Lu kalah"),
    node("p", "", `${SIDE_NAME[winner]} menang setelah ${state.match.round - 1} babak.`),
    node("p", "reward", `${report.stars === 0 ? "Bintang tetep 0" : `${report.stars > 0 ? "+" : ""}${report.stars} bintang`} · +${report.points} poin`),
  ];
  if (report.level > 0) parts.push(node("p", "level-up", `Naik ke level ${state.profile.level}!`));
  if (report.level < 0) parts.push(node("p", "level-down", `Turun ke level ${state.profile.level}.`));
  parts.push(progressCard());
  if (report.unlocked) {
    parts.push(node("p", "level-up", `Dunia baru kebuka: ${report.unlocked.name}! Lawannya ganti, karakter barunya bisa dibeli di toko.`));
  }
  const menu = node("div", "row");
  menu.append(button("act gold wide", "Toko & upgrade", () => showShop(player, showResult)), button("act wide", "Ke lobi", showPick));
  parts.push(button("act go", "Main lagi", () => withName(() => newMatch(player))), menu);
  return parts;
}

function duelEnd(duel: Duel, winner: Side): Node[] {
  const player = state.match.player;
  const { me, other: theirs } = duel.wantsAgain();
  const again = button("act go", me ? "Nungguin lawan…" : "Main lagi", () => {
    duel.again();
    if (state.phase === "result") showResult();
  });
  again.disabled = me;
  return [
    node("h2", "", winner === player ? "Lu menang!" : "Lu kalah"),
    node("p", "", `${SIDE_NAME[winner]} menang setelah ${state.match.round - 1} babak.`),
    ...(theirs ? [node("p", "level-up", "Lawan ngajak main lagi!")] : []),
    again,
    button("act", "Keluar", backFromOnline),
  ];
}

function showResult(): void {
  const battle = state.battle;
  if (!battle?.winner) return;
  const player = state.match.player;
  const winner = champion(state.match);
  if (winner && state.duel) return overlay(duelEnd(state.duel, winner));
  if (winner && state.report) return overlay(matchEnd(state.report, winner));
  const title = battle.winner === "seri" ? "Seri" : battle.winner === player ? "Babak ini punya lu!" : "Babak ini kalah";
  overlay([
    node("h2", "", title),
    node("p", "", `Nyawa: lu ${state.match.lives[player]}, lawan ${state.match.lives[other(player)]}. Susunan lu disimpen, boleh diubah.`),
    button("act go", "Lanjut babak berikutnya", () => {
      if (state.phase !== "result") return;
      state.phase = "setup";
      state.battle = null;
      endingAt = 0;
      stage?.reset();
      sound.setMood("santai");
      overlay(null);
      hud();
      renderPanel();
      say(state.duel?.otherReady() ? "Lawan udah siap, nungguin lu." : "Ubah susunan kalau mau, terus gas.");
    }),
  ]);
}

function endRound(): void {
  const battle = state.battle;
  if (!battle?.winner) return;
  if (state.duel) {
    state.duel.closeRound();
    state.match = state.duel.match();
  } else state.match = finishRound(state.match, battle.winner);
  state.phase = "result";
  state.aiming = null;
  sound.setMood("diam");
  if (battle.winner !== "seri") sound.sfx(battle.winner === state.match.player ? "menang" : "kalah");
  const winner = champion(state.match);
  if (state.duel) {
    // main bareng: bintang, poin, dan simpanan lawan bot nggak disentuh
  } else if (winner) {
    const { player, lives } = state.match;
    state.report = settle(state.profile, winner === player, lives[player] === LIVES);
    keep(state.report.profile);
    saveMatch(null);
  } else remember();
  hud();
  showResult();
}

function renderPanel(): void {
  const panel = el("controls");
  const scrolled = panel.querySelector(".bench")?.scrollLeft ?? 0;
  panel.replaceChildren();
  if (state.phase === "setup") setupPanel(panel);
  else if (state.phase === "battle" || state.phase === "result") battlePanel(panel);
  const bench = panel.querySelector(".bench");
  if (bench) bench.scrollLeft = scrolled;
}

/* ------------------------------------------------------------------ jalan */

let last = 0;
let pending = 0;
let endingAt = 0;
let stageCast: Army = [];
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
  if (adventure.active()) return adventure.frame(dt, now, gap);
  if (pace.feed(gap)) stage.sharpness = pace.scale;
  stage.turned = turned();
  stage.resize();
  driveDuel();
  const { battle, bot, duel } = state;
  if (battle && (state.phase === "battle" || state.phase === "result")) {
    // main bareng nggak bisa di-pause: jamnya dipegang driveDuel
    const paused = !duel && state.phase === "battle" && !el("overlay").hidden;
    if (duel) pending = duel.lead();
    else if (state.phase === "battle" && !paused) {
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
      sound.setEnergy(calm.settle(battleEnergy(battle, Math.min(state.match.lives.hantu, state.match.lives.penjaga)), battle.time, 3));
      refreshBattlePanel();
      if (battle.winner) {
        if (!endingAt) endingAt = now + 1.3;
        else if (now >= endingAt) {
          endingAt = 0;
          endRound();
        }
      }
    }
  } else if (state.phase === "pick") {
    stage.showLobby(stageCast, dt, state.profile.ranks);
    stage.render(dt, now);
  } else {
    stage.showSetup(state.army, setupMarks(), dt, fairDuel() ? {} : state.profile.ranks);
    stage.render(dt, now);
  }
}

/** Kasih kesempatan browser ngegambar dulu sebelum lanjut kerja berat. */
const nextFrame = (): Promise<void> => new Promise((done) => requestAnimationFrame(() => done()));

function loading(part: number): void {
  const bar = el("splash-bar");
  bar.classList.add("known");
  bar.style.setProperty("--done", String(part));
}

/** Layar pembuka siap dipencet; abis dipencet ilang dan lobinya keliatan. */
function splashReady(skip: boolean): void {
  const splash = el("splash");
  if (skip) {
    splash.hidden = true;
    return;
  }
  loading(1);
  splash.classList.add("ready");
  el("splash-text").textContent = "Ketuk buat mulai";
  splash.addEventListener("click", () => {
    sound.unlock();
    sound.sfx("klik");
    splash.classList.add("out");
    window.setTimeout(() => (splash.hidden = true), 400);
  });
}

async function main(): Promise<void> {
  loadSettings();
  soundButton();
  await nextFrame();
  await nextFrame();
  const gl = canvasEl("field");
  try {
    stage = new Stage(el("stage"), gl, canvasEl("labels"));
  } catch {
    splashReady(true);
    overlay([node("h2", "", "Grafis 3D nggak jalan"), node("p", "", "Browser ini nggak bisa nampilin 3D. Coba buka di Chrome atau browser lain.")]);
    return;
  }
  loading(0.3);
  const everyone = [...ROSTER.penjaga, ...ROSTER.hantu];
  for (const [i, kind] of everyone.entries()) {
    const rank = rankOf(state.profile, kind);
    shotAt.set(kind, rank);
    portraits.set(kind, stage.portrait(kind, rank));
    if (i % 4 === 3) {
      loading(0.3 + (0.7 * i) / everyone.length);
      await nextFrame();
    }
  }
  for (const kind of EXTRA_KINDS) portraits.set(kind, stage.portrait(kind));
  for (const kind of Object.values(PRODUCER_OF)) {
    const rank = rankOf(state.profile, kind);
    shotAt.set(kind, rank);
    portraits.set(kind, stage.portrait(kind, rank));
  }
  stage.setQuality(quality);
  stage.onImpact = () => sound.sfx("ledakan");
  window.addEventListener("blur", cancelDrag);

  gl.addEventListener("pointerdown", (event) => {
    sound.unlock();
    if (adventure.active()) return adventure.down(event);
    // jari kedua waktu lagi narik dicuekin
    if (!event.isPrimary || event.button !== 0 || drag?.moving) return;
    const battling = state.phase === "battle";
    // jurus yang nunjuk satu bidak cuma ngitung kubu yang bisa kena
    const target = battling && state.aiming ? SKILLS[state.aiming].target : null;
    const one = target === "bidak sendiri" || target === "bidak musuh";
    const units = battling
      ? (state.battle?.fighters.filter((f) => f.hp > 0 && (!one || (f.side === state.match.player) === (target === "bidak sendiri"))) ?? [])
      : state.army;
    let mode: PickMode = one ? "campur" : battling || state.tool ? "petak" : "badan";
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
  const full = el("full");
  full.innerHTML = UI_ICONS.penuh;
  full.hidden = !document.fullscreenEnabled;
  full.addEventListener("click", () => {
    if (document.fullscreenElement) return void document.exitFullscreen().catch(() => {});
    // layar penuh sekalian dikunci mendatar, kalau HP-nya ngizinin
    void document.documentElement
      .requestFullscreen()
      .then(() => {
        const lock = Reflect.get(screen.orientation, "lock");
        if (typeof lock === "function") return lock.call(screen.orientation, "landscape");
        return undefined;
      })
      .catch(() => {});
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

  state.profile = loadProfile();
  window.setInterval(driveDuel, 250);

  const hot = window.claude?.hot;
  hot?.snapshot?.(() => (state.phase === "pick" || state.duel ? null : { match: state.match, army: state.army, game: state.game }));
  const start = (data: unknown): void => {
    hud();
    const invite = new URLSearchParams(location.search);
    const code = invite.get("join");
    if (code) {
      // dibuang dari alamat biar muat ulang nggak nyoba masuk ruang lama lagi
      history.replaceState(null, "", location.pathname);
      showPick();
      withName(() => lobby.invited(code, invite.get("via")));
    } else if (location.hash.startsWith("#racik=")) {
      const brew = decodeURIComponent(location.hash.slice(7));
      history.replaceState(null, "", location.pathname);
      showPick();
      withName(() => adventure.shared(brew));
    } else if (!resume(data)) showPick();
    splashReady(Boolean(data));
    void syncProfile((profile) => {
      state.profile = profile;
      // menu utama disegerin; layar lain (toko, jurus, pertandingan) jangan diganggu
      if (state.phase !== "pick") return;
      hud();
      // jangan nutup kartu yang lagi dibuka
      if (el("overlay").hidden && !adventure.active()) showPick();
    });
  };
  if (hot?.ready) hot.ready(start);
  else start(hot?.data);
  requestAnimationFrame(frame);
}

void main();
