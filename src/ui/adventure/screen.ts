/** Layar mode adventure: peta level, pilih pasukan, terus jaga markasnya. */
import {
  canFight, EXTRA_KINDS, EXTRAS, GUARD_TEXT, type GuardKind, guardSpec, isExtra, isProducer, isTrap, makersIn, nameOf, partsOf, PRODUCER_OF, PRODUCERS, shortOf, TIER_AT, TIER_NAME, type Tile,
} from "../../engine/adventure/guards.ts";
import { decodeBrew, fusionsOf, rate, specOfTile, worthNoting } from "../../engine/adventure/brews.ts";
import { type BlastKind, BLASTS, BORN_WITH } from "../../engine/adventure/blasts.ts";
import { type Discovery, typeOf, type Pick, REACTIONS, type ReactionId, type RecipeId, SECRETS, SKILLS, skillWord, TYPE_NAME } from "../../engine/adventure/recipes.ts";
import { LANDS, LEVEL_COUNT, LEVELS_PER_LAND, landName, type Level, levelAt } from "../../engine/adventure/levels.ts";
import { affinity, RULES, typeList } from "../../engine/adventure/rules.ts";
import { extraFrom, extrasOpen, frontier, isOpen, starsAt, totalStars } from "../../engine/adventure/saga.ts";
import {
  bossOf, bossPhase, makerYield, MAKERS, canMerge, castFor, choosePick, collect, createSiege, dig, forecast, type Guard, guardAt, LANES, pendingPick, play, progress, refundOf, refusal, type Refusal, type Siege, type SiegeEvent, starsNow, step, suggestDeck, TICK, tileOf, TILES,
} from "../../engine/adventure/siege.ts";
import { benchOf, noteBrews, type Profile, settleRecipes, settleSaga } from "../../engine/progress.ts";
import type { Origin, Side, UnitKind } from "../../engine/types.ts";
import { UNITS } from "../../engine/units.ts";
import type { Sfx, Sound } from "../audio.ts";
import { Pace } from "../pace.ts";
import { Calm, siegeEnergy } from "../score/energy.ts";
import CSS from "./adventure.css";
import { type Book, codesOf, createBook, recipeDesc, recipeName } from "./book.ts";
import { FLAG, LIFT, PAUSE, POT, POWER_ICON } from "./icons.ts";
import { xOf, YARD, zOf } from "./place.ts";
import type { Ghost, Loan, Mark, Quality } from "../toon/look.ts";
import { ART, MAP_ART, SHOP_ART } from "../toon/art.ts";
import { SKIN_CSS } from "../toon/skin.ts";
import { FlatStage } from "../toon/stage.ts";
import { recordPlay } from "../stats.ts";

export interface AdventureUi {
  node<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K];
  button(className: string, text: string, onClick: () => void): HTMLButtonElement;
  overlay(children: Node[] | null): void;
  say(message: string): void;
  sound: Sound;
  /** tempat tombol selama main */
  panel(): HTMLElement;
  profile(): Profile;
  keep(profile: Profile): void;
  /** pinjem mesin gambar, langit dan cahayanya udah disetel ke dunia ini */
  loan(land: Origin): Loan;
  portrait(kind: GuardKind): string;
  /** foto badan hasil racikan */
  figure(tile: Tile): string;
  quality(): Quality;
  turned(): boolean;
  shop(side: Side, back: () => void): void;
  settings(): HTMLElement;
  back(): void;
}

export interface Adventure {
  open(): void;
  /** racikan kiriman temen, dibuka dari link */
  shared(code: string): void;
  /** lagi jaga markas: gambar dan sentuhan dipegang layar ini */
  active(): boolean;
  frame(dt: number, now: number, gap: number): void;
  down(event: PointerEvent): void;
}

const DECK_KEY = "demit-pasukan";
/** lapangan kartun digambar di kanvas label, jadi kanvas 3D disembunyiin selama perang; peta dan toko dikasih latar */
const TOON_CSS = `body.in-siege #field{opacity:0}#overlay:has(.atlas){background:#141a3a url(${MAP_ART}) center/cover}#overlay:has(.shop){background:#1b120c url(${SHOP_ART}) center/cover}`;
const ROLE_TAG = { penembak: "Jauh", penguat: "Penguat", penusuk: "2 petak", jebakan: "Jebakan", tunggangan: "Tunggangan" } as const;
const REFUSED: Record<Refusal, string> = {
  "belum-siap": "Kartunya belum siap, tunggu bentar.",
  kurang: "Power lu kurang. Ambil yang jatuh di lapangan.",
  penuh: "Petaknya keisi, dan yang itu nggak bisa digabung.",
  mentok: "Fusion di level ini udah mentok. Level yang lebih tinggi bisa lebih banyak.",
  luar: "Taruh di dalem lapangan.",
  selesai: "Levelnya udah kelar.",
};
/** keterangan di toko ditulis buat mode perang babak, jadi yang nggak pas diganti */
const RAID_NOTE: Partial<Record<UnitKind, string>> = { pocong: "Sekali doang, bisa lompat ngelewatin karakter lu." };
/** selama kartu dipegang, waktunya jalan segini biar sempet mikir */
const SLOW = 0.3;
/** bunyi reaksi; yang nyala tiap pukulan sengaja nggak dibunyiin */
const REACT_SOUND: Partial<Record<ReactionId, Sfx>> = { uap: "ngebul", kejut: "es", lahar: "kobaran", "arwah-api": "ledakan", beku: "es", petir: "setrum", lumpur: "bakso", "badai-salju": "angin", bongkah: "es", pasir: "angin" };
const BLAST_SOUND: Record<BlastKind, Sfx> = { sapu: "pamungkas", laser: "laser", bakar: "kobaran", beku: "beku", petir: "petir", ombak: "angin", meteor: "meteor", gempa: "gempa", arwah: "gaib", nuklir: "nuklir" };
/** jari nutupin petaknya, jadi sasaran tarikan digeser ke atas segini */
const FINGER = 24;

const art = (body: string): string => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="#fff6dc" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
/** gambar tiap jurus evolusi, urutannya sama kayak SKILLS */
const SKILL_ART: Record<1 | 2 | 3, readonly [string, string]> = {
  1: [art('<path d="M4 24h38M33 14l10 10-10 10"/><circle cx="16" cy="24" r="6"/><circle cx="28" cy="24" r="6"/>'), art('<path d="M6 16h22M20 8l9 8-9 8M18 33h22M32 25l9 8-9 8"/>')],
  2: [art('<path d="M6 24h34M32 17l8 7-8 7M6 24q8 0 16-12h12M6 24q8 0 16 12h12"/>'), art('<path d="M24 5l16 6q1 22-16 32Q7 33 8 11zM17 23l5 6 9-11"/>')],
  3: [art('<path d="M24 4l5 13 14 1-11 9 4 14-12-8-12 8 4-14L5 18l14-1z"/>'), art('<circle cx="24" cy="24" r="7"/><path d="M24 4v6M24 38v6M4 24h6M38 24h6M10 10l4 4M34 34l4 4M38 10l-4 4M14 34l-4 4"/>')],
};

interface Session {
  level: Level;
  deck: readonly GuardKind[];
  siege: Siege;
  stage: FlatStage;
  speed: 1 | 2;
  /** kartu yang lagi dipegang */
  held: number | null;
  digging: boolean;
  /** `x`/`y` posisi jari terakhir; dibaca sekali tiap gambar, jadi gerakannya mulus */
  drag: { pointer: number; index: number; x0: number; y0: number; x: number; y: number; lift: number; moving: boolean } | null;
  hover: { col: number; row: number } | null;
  calm: Calm;
  pending: number;
  paused: boolean;
  endingAt: number;
  now: number;
  told: Set<string>;
  /** evolusi yang lagi nunggu dipilihin jurusnya; mulai nongol sesudah cahayanya kelar */
  choosing: { id: number; at: number; shown: boolean } | null;
  /** badan hasil fusion di tiap petak, dicatet ke buku pas levelnya kelar */
  brews: Map<string, Tile>;
  kept: Tile[];
  finds: RecipeId[];
  guess: { key: string; marks: Map<string, NonNullable<Mark["label"]>> };
}

interface Hud {
  purse: HTMLElement;
  power: HTMLElement;
  cards: HTMLButtonElement[];
  dig: HTMLButtonElement;
  fill: HTMLElement;
  flags: HTMLElement[];
  title: HTMLElement;
  root: HTMLElement;
}

export function createAdventure(ui: AdventureUi): Adventure {
  const { node, button, sound } = ui;
  const style = node("style");
  style.textContent = CSS + TOON_CSS + SKIN_CSS;
  document.head.append(style);

  let side: Side = "penjaga";
  let picked = 0;
  let session: Session | null = null;
  let hud: Hud | null = null;
  let everything = false;

  const saga = (): Profile["saga"] => ui.profile().saga;
  /** level dengan jatah kartu pemain: slot yang dibeli di toko ikut diitung */
  const myLevel = (of: Side, index: number): Level => {
    const level = levelAt(of, index);
    return { ...level, deck: level.deck + ui.profile().slots };
  };
  const open = (index: number): boolean => everything || isOpen(saga(), side, index);
  /** karakter dari toko plus karakter khusus petualangan yang udah kebuka */
  const extras = (): readonly GuardKind[] => (everything ? EXTRA_KINDS.filter((k) => EXTRAS[k].side === side) : extrasOpen(saga(), side));
  const owned = (): readonly GuardKind[] => [...benchOf(ui.profile(), side), ...extras()];
  /** gambar kartun; kalau belum ada, foto model 3D-nya */
  const picture = (kind: GuardKind): string => ART[kind]?.card ?? ui.portrait(kind);
  const portrait = (kind: GuardKind, className = "por"): HTMLImageElement => {
    const img = node("img", className);
    img.src = picture(kind);
    img.alt = "";
    img.draggable = false;
    return img;
  };
  const drawn = (className: string, icon: string, text = ""): HTMLElement => {
    const span = node("span", className);
    span.innerHTML = icon;
    if (text) span.append(text);
    return span;
  };

  const book: Book = createBook({
    node, button, overlay: ui.overlay, click: () => sound.sfx("klik"), profile: ui.profile, keep: ui.keep, portrait: picture, figure: ui.figure,
    extras: (s) => (everything ? EXTRA_KINDS.filter((k) => EXTRAS[k].side === s) : extrasOpen(saga(), s)),
  });
  const bookButton = (back: () => void, className = "act"): HTMLButtonElement => {
    const b = button(className, "", () => {
      sound.sfx("klik");
      book.open(back);
    });
    b.append(drawn("art", POT), `Buku Resep`);
    return b;
  };

  /* ---------------------------------------------------------------- peta */

  function showMap(): void {
    sound.setMood("santai");
    const land = Math.floor(picked / LEVELS_PER_LAND);
    const level = myLevel(side, picked);
    const top = node("div", "atlas-top");
    const back = button("act", "Balik", ui.back);
    top.append(node("h2", "", "Petualangan"), node("span", "coins", `★ ${totalStars(saga(), side)} · ${ui.profile().points} poin`), bookButton(showMap), back);

    const sides = node("div", "tabs");
    for (const s of ["penjaga", "hantu"] as const) {
      const tab = button("act", s === "penjaga" ? "Jaga kampung" : "Jaga markas hantu", () => {
        side = s;
        picked = frontier(saga(), s);
        sound.sfx("klik");
        showMap();
      });
      tab.setAttribute("aria-pressed", String(s === side));
      sides.append(tab);
    }
    const lands = node("div", "tabs");
    LANDS.forEach((origin, i) => {
      const first = i * LEVELS_PER_LAND;
      const tab = button("act", landName(side, origin), () => {
        picked = Math.max(first, Math.min(first + LEVELS_PER_LAND - 1, frontier(saga(), side)));
        sound.sfx("klik");
        showMap();
      });
      tab.disabled = !open(first);
      if (tab.disabled) tab.title = "Kalahin bos dunia sebelumnya dulu";
      tab.setAttribute("aria-pressed", String(i === land));
      lands.append(tab);
    });

    const path = node("div", "path");
    path.dataset["land"] = level.land;
    path.dataset["side"] = side;
    for (let n = 0; n < LEVELS_PER_LAND; n++) {
      const index = land * LEVELS_PER_LAND + n;
      const free = open(index);
      const stars = starsAt(saga(), side, index);
      const boss = n === LEVELS_PER_LAND - 1;
      const stop = button(`stop${boss ? " boss" : ""}${free ? "" : " shut"}${free && stars === 0 ? " here" : ""}`, "", () => {
        picked = index;
        sound.sfx("klik");
        showMap();
      });
      stop.disabled = !free;
      stop.setAttribute("aria-pressed", String(index === picked));
      stop.setAttribute("aria-label", `Level ${n + 1}${boss ? ", bos" : ""}, ${free ? `${stars} bintang` : "belum kebuka"}`);
      stop.append(node("i", "", boss ? "Bos" : `${n + 1}`), node("span", "", free ? "★".repeat(stars) + "☆".repeat(3 - stars) : ""));
      const badge = stop.querySelector("i");
      if (boss && badge) badge.style.fontSize = "15px";
      path.append(stop);
    }
    const left = node("div");
    left.append(sides, node("div", "", ""), lands, path);
    lands.style.marginTop = "6px";

    const brief = node("div", "brief");
    const foes = node("div", "foes");
    if (level.boss) {
      const chief = portrait(level.boss.kind, "por chief");
      chief.alt = level.boss.name;
      foes.append(chief);
    }
    for (const kind of level.raiders) {
      const face = portrait(kind, kind === level.fresh ? "por new" : "por");
      face.alt = UNITS[kind].name;
      face.title = UNITS[kind].name;
      foes.append(face);
    }
    const about = level.boss
      ? `Bosnya ${level.boss.name}: tebel, suka pindah baris, dan manggil bantuan.`
      : level.fresh
        ? `Musuh baru: ${UNITS[level.fresh].name}. ${RAID_NOTE[level.fresh] ?? UNITS[level.fresh].desc}`
        : `${level.waves} gelombang.`;
    brief.append(
      node("small", "", `${level.landName} · Level ${level.number}`), node("h3", "", level.title), foes, node("small", "", about),
      button("act go", "Pilih pasukan", () => showDeck(level)),
    );
    if (__PREVIEW__) {
      const all = button("act", everything ? "Kunci lagi levelnya" : "Buka semua level (pratinjau)", () => {
        everything = !everything;
        if (!open(picked)) picked = frontier(saga(), side);
        showMap();
      });
      all.style.fontSize = "12px";
      brief.append(all);
    }
    const atlas = node("div", "atlas");
    atlas.append(left, brief);
    ui.overlay([top, atlas]);
  }

  /* ---------------------------------------------------------------- pilih pasukan */

  function lastDeck(level: Level): readonly GuardKind[] {
    const mine = owned();
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(`${DECK_KEY}-${side}`) ?? "null");
      if (Array.isArray(raw)) {
        const deck = mine.filter((k) => raw.includes(k)).slice(0, level.deck);
        // jatahnya nambah tiap level: sisanya diisiin
        return [...deck, ...suggestDeck(level, mine).filter((k) => !deck.includes(k))].slice(0, level.deck);
      }
    } catch {
      // penyimpanan diblokir: pake saran
    }
    return suggestDeck(level, mine);
  }

  function cardFace(kind: GuardKind, b: HTMLButtonElement): void {
    b.classList.toggle("maker", isProducer(kind));
    b.append(portrait(kind), book.tag(typeOf(kind)));
    b.append(drawn("price", POWER_ICON[side], `${guardSpec(kind).cost}`));
  }

  /** tanda di kartu: jago atau loyo di dunia level ini */
  function fitMark(level: Level, kind: GuardKind, b: HTMLButtonElement): void {
    const fit = affinity(level.rule, [kind]);
    if (fit === 1 || isProducer(kind)) return;
    const mark = node("em", fit > 1 ? "fit good" : "fit bad", fit > 1 ? "▲" : "▼");
    mark.title = fit > 1 ? "Jago di dunia ini" : "Loyo di dunia ini";
    b.append(mark);
  }
  /** aturan dunia level ini dalam satu dua kalimat */
  const ruleLine = (level: Level): string => {
    if (!level.rule) return "";
    const { name, desc, strong, weak } = RULES[level.rule];
    return `${name}: ${desc} Jago di sini: ${typeList(strong)}. Loyo: ${typeList(weak)}, kecuali dilebur sama jenis lain.`;
  };

  /** kalimat pertama aja: keterangan lengkapnya ada di Toko dan Buku Resep */
  const brief = (text: string): string => /^.*?[.!?](?= |$)/.exec(text)?.[0] ?? text;

  const describe = (kind: GuardKind): string => {
    if (isProducer(kind)) return `${PRODUCERS[kind].name}: ${PRODUCERS[kind].desc}`;
    if (isExtra(kind)) return `${EXTRAS[kind].name}: ${EXTRAS[kind].desc} Jenis skill: ${TYPE_NAME[typeOf(kind)]}.`;
    const born = BORN_WITH[kind];
    return `${UNITS[kind].name}: ${reachText(kind)}, ${GUARD_TEXT[UNITS[kind].ability]}.${born ? ` Jurus besarnya ${BLASTS[born].name}: ${BLASTS[born].desc}.` : ""} Jenis skill: ${TYPE_NAME[typeOf(kind)]}.`;
  };

  const reachText = (kind: UnitKind): string => {
    const { reach } = guardSpec(kind);
    return reach >= 8 ? "nembak satu baris penuh" : reach >= 4 ? "nembak setengah baris" : reach >= 2 ? "jangkauan 2 petak" : "jarak deket";
  };

  function showDeck(level: Level, chosen: readonly GuardKind[] = lastDeck(level), note = ""): void {
    const grid = node("div", "squad");
    const maker = PRODUCER_OF[side];
    const fixed = button("card", "", () => showDeck(level, chosen, `${PRODUCERS[maker].name}: ${PRODUCERS[maker].desc} Selalu ikut.`));
    fixed.append(node("span", "nm", shortOf(maker)));
    cardFace(maker, fixed);
    const skill = ui.profile().ranks[maker] ?? 1;
    if (skill > 1) fixed.append(node("em", "rank", `Lv${skill}`));
    fixed.setAttribute("aria-pressed", "true");
    fixed.setAttribute("aria-label", `${PRODUCERS[maker].name}, selalu ikut`);
    grid.append(fixed);
    for (const kind of owned()) {
      const on = chosen.includes(kind);
      const info = describe(kind);
      const b = button("card", "", () => {
        sound.sfx("klik");
        const at = grid.parentElement?.scrollTop ?? 0;
        if (on) showDeck(level, chosen.filter((k) => k !== kind), info);
        else if (chosen.length < level.deck) showDeck(level, [...chosen, kind], info);
        else showDeck(level, chosen, `Jatahnya ${level.deck}. Copot satu dulu. ${info}`);
        const card = document.getElementById("card");
        if (card) card.scrollTop = at;
      });
      b.append(node("span", "nm", shortOf(kind)));
      cardFace(kind, b);
      fitMark(level, kind, b);
      const rank = isExtra(kind) ? 1 : (ui.profile().ranks[kind] ?? 1);
      if (isExtra(kind)) b.append(node("em", "rank", ROLE_TAG[EXTRAS[kind].role]));
      if (rank > 1) b.append(node("em", "rank", `Lv${rank}`));
      b.setAttribute("aria-pressed", String(on));
      b.setAttribute("aria-label", `${nameOf(kind)}, ${guardSpec(kind).cost} power`);
      grid.append(b);
    }
    for (const kind of EXTRA_KINDS) {
      if (EXTRAS[kind].side !== side || owned().includes(kind)) continue;
      const at = EXTRAS[kind].after;
      const where = `${landName(side, LANDS[Math.floor(at / LEVELS_PER_LAND)] ?? "nusantara")} level ${(at % LEVELS_PER_LAND) + 1}`;
      const b = button("card shut", "", () => showDeck(level, chosen, `${describe(kind)} Kebuka abis lu menang di ${where}.`));
      b.append(node("span", "nm", shortOf(kind)));
      cardFace(kind, b);
      b.append(node("em", "rank", "Kunci"));
      b.setAttribute("aria-label", `${EXTRAS[kind].name}, belum kebuka`);
      grid.append(b);
    }
    const top = node("div", "squad-top");
    const go = button("act go", chosen.length > 0 ? "Jaga markas!" : "Pilih minimal satu", () => {
      try {
        localStorage.setItem(`${DECK_KEY}-${side}`, JSON.stringify(chosen));
      } catch {
        // cuma nggak kesimpen
      }
      start(level, [maker, ...chosen]);
    });
    go.disabled = chosen.length === 0;
    top.append(button("act", "Balik", showMap), node("h2", "", `Pasukan ${chosen.length}/${level.deck}`), go);
    const info = node("p", "squad-info", note || "Pencet buat masukin atau copot. Angkanya harga power tiap kali naruh.");
    const law = level.rule ? [node("p", "squad-rule", ruleLine(level))] : [];
    ui.overlay([top, ...law, info, grid]);
  }

  /* ---------------------------------------------------------------- main */

  function start(level: Level, deck: readonly GuardKind[]): void {
    stop();
    recordPlay("normal");
    const stage = new FlatStage(ui.loan(level.land), level);
    stage.setQuality(ui.quality());
    stage.sharpness = pace.scale;
    stage.warm(deck);
    session = {
      level, deck, stage, siege: createSiege(level, deck, Math.floor(Math.random() * 2 ** 31), ui.profile().ranks),
      speed: 1, held: null, digging: false, drag: null, hover: null, calm: new Calm(), pending: 0, paused: false, endingAt: 0, now: 0, told: new Set(), choosing: null, brews: new Map(), kept: [], finds: [], guess: { key: "", marks: new Map() },
    };
    document.body.classList.add("in-siege");
    ui.overlay(null);
    buildHud(session);
    sound.setMood("perang");
    // tiga level pertama yang pake aturan baru: aturannya dijelasin
    const newRule = level.rule && (level.number === 1 || level.index === 6) ? `${RULES[level.rule].name}! ${RULES[level.rule].desc}` : "";
    ui.say(newRule ||
      level.index === 0
        ? `Musuh dateng dari kanan. Tarik ${PRODUCERS[PRODUCER_OF[side]].name} ke kolom paling kiri dulu.`
        : level.index === 1
          ? `Taruh karakter di atas temennya buat fusion. Tiap fusion ke-${TIER_AT[1]}, ${TIER_AT[2]}, sama ${TIER_AT[3]} dia berevolusi, terus lu pilih jurusnya.`
          : level.index === 2
            ? "Lebur dua karakter yang skillnya beda, jadinya skill gabungan. Tanda ? artinya resep yang belum pernah lu temuin."
            : level.index === 6
                ? `Penguat ditaruh di depan penembak: peluru yang lewat di atasnya jadi lebih jahat.`
                : level.index === 3
              ? `${nameOf(PRODUCER_OF[side])}, jebakan, sama tunggangan juga bisa dilebur ke siapa aja.`
            : `${level.landName}, level ${level.number}: ${level.title}.`,
    );
  }

  /** Racikan yang jadi selama level ini masuk buku. */
  function noteAll(s: Session): readonly string[] {
    const codes = codesOf([...s.kept, ...s.brews.values()].filter(worthNoting));
    s.kept = [];
    s.brews.clear();
    if (codes.length > 0) ui.keep(noteBrews(ui.profile(), codes));
    return codes;
  }

  function stop(): void {
    if (!session) return;
    noteAll(session);
    ui.panel().classList.remove("slow");
    session.stage.dispose();
    session = null;
    hud = null;
    document.body.classList.remove("in-siege");
    ui.panel().replaceChildren();
  }

  function buildHud(s: Session): void {
    const root = ui.panel();
    const purse = node("div", "purse");
    purse.dataset["side"] = side;
    purse.innerHTML = POWER_ICON[side];
    const power = node("b", "", "0");
    purse.append(power);
    purse.setAttribute("role", "status");

    const hand = node("div", "hand");
    const cards = s.siege.cards.map((card, index) => {
      const b = button("card", "", () => {});
      cardFace(card.kind, b);
      fitMark(s.level, card.kind, b);
      b.append(node("span", "key", `${index + 1}`));
      b.setAttribute("aria-label", `${nameOf(card.kind)}, ${card.cost} power`);
      b.addEventListener("pointerdown", (event) => grab(event, index));
      // lewat keyboard nggak ada pointerdown
      b.addEventListener("click", (event) => {
        if (event.detail === 0) hold(index);
      });
      return b;
    });
    hand.append(...cards);

    const lift = button("act dig", "", () => {
      if (!session) return;
      session.digging = !session.digging;
      session.held = null;
      sound.sfx("klik");
      if (session.digging) ui.say("Pencet karakter lu buat diangkat. Sebagian powernya balik.");
      refresh(true);
    });
    lift.append(drawn("art", LIFT), node("span", "", "Angkat"));
    lift.setAttribute("aria-label", "Angkat karakter dari lapangan");

    const trail = node("div", "trail");
    const title = node("span", "", "");
    const road = node("div", "road");
    const fill = node("div", "fill");
    road.append(fill);
    const flags = s.level.big.map((wave) => {
      const flag = drawn("flag", FLAG);
      flag.style.right = `${((wave + 0.5) / s.level.waves) * 100}%`;
      flag.style.marginRight = "-8px";
      flag.dataset["wave"] = String(wave);
      road.append(flag);
      return flag;
    });
    trail.append(road, title);

    const pace = node("div", "pace");
    const pause = button("act", "", () => showPause());
    pause.innerHTML = PAUSE;
    pause.setAttribute("aria-label", "Jeda");
    const fast = button("act", "1x", () => {
      if (!session) return;
      session.speed = session.speed === 1 ? 2 : 1;
      fast.textContent = `${session.speed}x`;
      fast.setAttribute("aria-pressed", String(session.speed === 2));
      sound.sfx("klik");
    });
    fast.setAttribute("aria-label", "Kecepatan main");
    pace.append(pause, fast);

    root.replaceChildren(trail, pace, purse, hand, lift);
    hud = { purse, power, cards, dig: lift, fill, flags, title, root };
    refresh(true);
  }

  let refreshed = 0;
  let measured = "";
  /** Nulis ke halaman cuma kalau isinya beda, soalnya ini jalan terus selama main. */
  const write = (element: HTMLElement, text: string): void => {
    if (element.textContent !== text) element.textContent = text;
  };
  function refresh(now = false): void {
    if (!session || !hud) return;
    const t = performance.now();
    if (!now && t - refreshed < 90) return;
    refreshed = t;
    const { siege, held, digging, stage, level } = session;
    ui.panel().classList.toggle("slow", held !== null);
    write(hud.power, `${Math.floor(siege.power)}`);
    // letak kantongnya cuma berubah kalau ukuran layarnya berubah; ngukur itu mahal
    const size = `${window.innerWidth}x${window.innerHeight}`;
    if (now || size !== measured) {
      measured = size;
      stage.purse = { x: hud.purse.offsetLeft + hud.purse.offsetWidth / 2, y: hud.purse.offsetTop + 22 };
    }
    hud.cards.forEach((b, i) => {
      const card = siege.cards[i];
      if (!card) return;
      const wait = Math.max(0, Math.min(1, (card.readyAt - siege.time) / card.recharge));
      b.style.setProperty("--wait", wait.toFixed(3));
      b.classList.toggle("poor", siege.power < card.cost);
      b.setAttribute("aria-pressed", String(held === i));
      b.setAttribute("aria-disabled", String(wait > 0 || siege.power < card.cost));
    });
    hud.dig.setAttribute("aria-pressed", String(digging));
    hud.fill.style.width = `${(progress(siege) * 100).toFixed(1)}%`;
    for (const flag of hud.flags) flag.classList.toggle("done", siege.wave > Number(flag.dataset["wave"]));
    const boss = bossOf(siege);
    if (makerYield(siege) < 1) tell(session, "maker", `Kebanyakan penghasil power: di atas ${MAKERS.full}, hasilnya tinggal seperempat.`);
    write(hud.title, boss ? `${level.boss?.name ?? ""} · ${bossPhase(boss)?.name ?? ""}` : `${level.landName} ${level.number} · Gelombang ${Math.max(1, siege.wave)}/${level.waves}`);
  }

  /** Karakter yang ditarik nempel di jari; kalau pake mouse tanpa narik, dia nongol di petak yang ditunjuk. */
  function follow(s: Session): Ghost | null {
    const card = s.held === null ? undefined : s.siege.cards[s.held];
    if (!card) return null;
    const { drag, stage, siege } = s;
    if (drag?.moving) {
      const at = stage.aim(drag.x, drag.y, drag.lift);
      s.hover = stage.pick(drag.x, drag.y, drag.lift);
      if (!at) return null;
      const fits = s.hover !== null && !refusal(siege, card, s.hover.col, s.hover.row);
      const side = Math.max(-YARD.x - 1.5, Math.min(YARD.x + 1.5, at.x));
      return { kind: card.kind, x: side, z: Math.max(-YARD.z - 1, Math.min(YARD.z + 1.6, at.z)), held: true, fits };
    }
    const { hover } = s;
    if (!hover || refusal(siege, card, hover.col, hover.row)) return null;
    return { kind: card.kind, x: xOf(hover.col), z: zOf(hover.row), held: false, fits: true };
  }

  function shout(text: string): void {
    if (!hud) return;
    hud.root.querySelector(".shout")?.remove();
    const banner = node("div", "shout", text);
    banner.addEventListener("animationend", () => banner.remove());
    // tanpa animasi pun tetep ilang
    window.setTimeout(() => banner.remove(), 2600);
    hud.root.append(banner);
  }

  function bump(element: HTMLElement, name: string): void {
    element.classList.remove(name);
    void element.offsetWidth;
    element.classList.add(name);
  }

  function hold(index: number): void {
    if (!session) return;
    const card = session.siege.cards[index];
    if (!card) return;
    session.digging = false;
    session.held = session.held === index ? null : index;
    session.hover = null;
    sound.sfx("klik");
    if (session.held !== null) {
      if (session.siege.power < card.cost && hud) bump(hud.purse, "short");
      // di tengah perang cukup kalimat pertamanya, biar papannya nggak ketutupan
      ui.say(brief(describe(card.kind)));
    }
    refresh(true);
  }

  function put(col: number, row: number): boolean {
    if (!session || session.held === null) return false;
    const { siege, held } = session;
    const card = siege.cards[held];
    if (!card) return false;
    const why = refusal(siege, card, col, row);
    if (why) {
      ui.say(REFUSED[why]);
      if (why === "kurang" && hud) bump(hud.purse, "short");
      return false;
    }
    play(siege, held, col, row);
    // udah ditaruh: keterangan kartunya minggir
    ui.say("");
    session.held = null;
    session.hover = null;
    refresh(true);
    return true;
  }

  function takePower(event: PointerEvent): boolean {
    if (!session) return false;
    const id = session.stage.pickPower(session.siege, event.clientX, event.clientY);
    if (id === null) return false;
    session.stage.take(id);
    if (!collect(session.siege, id)) return false;
    if (hud) bump(hud.purse, "gain");
    refresh(true);
    return true;
  }

  const locked = (): boolean => !session || session.paused || session.choosing?.shown === true || session.siege.result !== null;

  function grab(event: PointerEvent, index: number): void {
    sound.unlock();
    if (locked() || !session || !event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    hold(index);
    // pencet lagi kartu yang sama = batal, tapi masih boleh ditarik
    const { clientX: x, clientY: y } = event;
    session.drag = { pointer: event.pointerId, index, x0: x, y0: y, x, y, lift: event.pointerType === "mouse" ? 0 : FINGER, moving: false };
  }

  function move(event: PointerEvent): void {
    if (locked() || !session) return;
    const { drag, stage } = session;
    if (drag && event.pointerId === drag.pointer) {
      drag.x = event.clientX;
      drag.y = event.clientY;
      if (!drag.moving && Math.hypot(drag.x - drag.x0, drag.y - drag.y0) > 7) {
        drag.moving = true;
        session.held = drag.index;
        refresh(true);
      }
      return;
    }
    // power bisa disapu: tinggal geser jari (atau lewatin mouse) di atasnya
    if (event.target instanceof HTMLCanvasElement) {
      if (event.pointerType === "mouse" || event.buttons > 0) takePower(event);
      if (event.pointerType === "mouse") session.hover = stage.pick(event.clientX, event.clientY);
    }
  }

  function up(event: PointerEvent, cancelled: boolean): void {
    if (!session?.drag || event.pointerId !== session.drag.pointer) return;
    const { moving, lift } = session.drag;
    session.drag = null;
    if (!moving || locked()) return;
    const cell = cancelled ? null : session.stage.pick(event.clientX, event.clientY, lift);
    if (!cell || !put(cell.col, cell.row)) session.held = null;
    session.hover = null;
    refresh(true);
  }

  function down(event: PointerEvent): void {
    sound.unlock();
    if (locked() || !session || event.button !== 0) return;
    const got = takePower(event);
    const cell = session.stage.pick(event.clientX, event.clientY);
    if (!cell) return;
    if (session.held !== null) {
      put(cell.col, cell.row);
      return;
    }
    const there = guardAt(session.siege, cell.col, cell.row);
    if (session.digging) {
      if (!there) return ui.say("Pencet karakter lu yang mau diangkat.");
      const back = refundOf(there);
      if (dig(session.siege, cell.col, cell.row)) {
        session.digging = false;
        ui.say(`Diangkat. Power balik ${back}.`);
        refresh(true);
      }
      return;
    }
    if (there && !got) ui.say(about(there));
  }

  /** Keterangan karakter yang udah di lapangan, termasuk evolusi berikutnya. */
  function about(g: Guard): string {
    const count = g.recipe.length;
    if (isTrap(g.kind)) return count > 0 ? `${g.spec.name}: ${count + 1} jebakan jadi satu.${reactionOf(g)}` : describe(g.kind);
    if (count === 0) return `${brief(describe(g.kind))}${g.mount ? ` Lagi nunggang ${shortOf(g.mount.kind)}.` : ""}`;
    const makers = makersIn(g.kind, g.recipe);
    const income = makers > 0 ? ` Ngasilin power ${makers}x.` : "";
    const cap = session?.level.fusionCap ?? count;
    if (!canFight(g.kind, g.recipe)) return `${g.spec.name}: fusion ${count}/${cap}.${income}${reactionOf(g)}`;
    return `${g.spec.name}: fusion ${count}/${cap}.${income}${reactionOf(g)} ${ahead(count)}`;
  }

  const reactionOf = (g: Guard): string => {
    const { reaction } = g.spec.mix;
    const big = castFor(g);
    return `${reaction ? ` ${reaction.name}: ${reaction.desc}` : ""}${big ? ` Jurus besar ${BLASTS[big.kind].name}.` : ""}`;
  };

  /** Apa yang nunggu di fusion berikutnya. */
  function ahead(count: number): string {
    const cap = session?.level.fusionCap ?? count;
    if (count >= cap) return "Udah mentok di level ini.";
    const next = TIER_AT.findIndex((at) => at > count);
    if (next !== 1 && next !== 2 && next !== 3) return "Masih bisa dilebur, makin tebel dan makin sakit.";
    if (TIER_AT[next] > cap) return "Evolusi berikutnya butuh level yang lebih tinggi.";
    const [a, b] = SKILLS[next];
    return `${TIER_AT[next] - count} fusion lagi jadi ${TIER_NAME[next]}, pilih ${a.name} atau ${b.name}.`;
  }

  function key(event: KeyboardEvent): void {
    if (session?.choosing?.shown && (event.key === "1" || event.key === "2")) return choose(event.key === "1" ? 0 : 1);
    if (!session || locked()) return;
    const n = Number(event.key);
    if (n >= 1 && n <= session.siege.cards.length) hold(n - 1);
    else if (event.key === "Escape") {
      session.held = null;
      session.digging = false;
      refresh(true);
    } else if (event.key === "p" || event.key === "P") showPause();
  }

  function marks(s: Session): Mark[] {
    const { siege, held, digging, hover } = s;
    const out: Mark[] = [];
    if (digging) for (const g of siege.guards) out.push({ col: g.col, row: g.row, tone: "angkat" });
    const card = held === null ? undefined : siege.cards[held];
    if (!card) return out;
    // ramalannya cukup diitung sekali tiap ada yang berubah
    const key = `${card.kind}:${siege.guards.map((g) => `${g.id}.${g.col}`).join()}`;
    if (s.guess.key !== key) {
      const known = ui.profile().recipes;
      s.guess = { key, marks: new Map() };
      for (const g of siege.guards) {
        const coming = forecast(g, card.kind, siege.level.fusionCap);
        const fresh = coming.some((id) => !known.includes(id));
        const text = fresh ? "?" : coming.map(recipeName).at(-1);
        if (text) s.guess.marks.set(`${g.col},${g.row}`, { text, fresh });
      }
    }
    for (let row = 0; row < LANES; row++) {
      for (let col = 0; col < TILES; col++) {
        const there = guardAt(siege, col, row);
        if (there) {
          const label = s.guess.marks.get(`${col},${row}`);
          if (canMerge(there, card.kind, siege.level.fusionCap)) out.push({ col, row, tone: "fusion", ...(label ? { label } : {}) });
        } else if (hover && (hover.col === col || hover.row === row)) out.push({ col, row, tone: hover.col === col && hover.row === row ? "boleh" : "jangkauan" });
        else out.push({ col, row, tone: "jangkauan" });
      }
    }
    return out;
  }

  /* ---------------------------------------------------------------- kejadian */

  const SOUNDS: Partial<Record<SiegeEvent["type"], Sfx>> = {
    heal: "heal", die: "mati", scream: "teriak", drum: "kentongan", stomp: "pukul", leap: "loncat", vanish: "gaib", place: "taruh", ride: "naik", dig: "buang", collect: "doa", rescue: "ngebut",
  };

  function hear(s: Session, events: readonly SiegeEvent[]): void {
    for (const e of events) {
      if (e.type === "attack") sound.sfx(e.style);
      else if (e.type === "warn") {
        sound.sfx("kentongan");
        shout(e.boss ? `${s.level.boss?.name ?? "Bos"} dateng!` : "Gelombang besar!");
      } else if (e.type === "wave" && s.siege.wave === 1) ui.say("Mereka dateng!");
      else if (e.type === "drop" && s.level.index === 0) tell(s, "power", side === "penjaga" ? "Pencet kendi yang nyala buat ngambil power." : "Pencet bola arwahnya buat ngambil power.");
      else if (e.type === "rescue") tell(s, `jaga-${e.row}`, side === "penjaga" ? "Gerobak sayur nyelametin baris itu. Cuma sekali!" : "Keranda terbang nyelametin baris itu. Cuma sekali!");
      else if (e.type === "fuse") {
        sound.sfx(e.evolved ? "evolusi" : "fusion");
        const made = s.siege.guards.find((g) => g.id === e.id);
        if (made) {
          const at = `${made.col},${made.row}`;
          s.brews.set(at, tileOf(made));
          if (pendingPick(made)) s.choosing ??= { id: made.id, at: s.now + 1.15, shown: false };
        }
        const makers = made ? makersIn(made.kind, made.recipe) : 0;
        const idle = made !== undefined && !canFight(made.kind, made.recipe);
        if (e.evolved) ui.say(`${e.name}! Pilih jurus barunya.`);
        else if (idle) ui.say(`${e.name}: power yang keluar jadi ${makers}x.`);
        else ui.say(`${e.name}, fusion ke-${e.count}. ${makers > 0 ? `Nyerang sambil ngasilin power ${makers}x. ` : ""}${ahead(e.count)}`);
      } else if (e.type === "ride") {
        ui.say(`${e.name}!`);
        const made = s.siege.guards.find((g) => g.id === e.id);
        if (made) s.brews.set(`${made.col},${made.row}`, tileOf(made));
      } else if (e.type === "place") {
        // petaknya dipake lagi: yang lama tetep dicatet
        const at = `${e.at.x},${e.at.row}`;
        const old = s.brews.get(at);
        if (old) s.kept.push(old);
        s.brews.delete(at);
      } else if (e.type === "skill") {
        sound.sfx("naik");
        const made = s.siege.guards.find((g) => g.id === e.id);
        if (made) s.brews.set(`${made.col},${made.row}`, tileOf(made));
      } else if (e.type === "blast") {
        sound.sfx(BLAST_SOUND[e.kind]);
        if (e.kind === "nuklir") shout("KIAMAT!");
        tell(s, `blast-${e.kind}`, `${BLASTS[e.kind].name}: ${BLASTS[e.kind].desc}.`);
      } else if (e.type === "react") {
        const noise = REACT_SOUND[e.id];
        if (noise) sound.sfx(noise);
      } else if (e.type === "mix") find(s, e.found, e.id);
      else if (e.type === "trap") sound.sfx(e.kind === "mercon" ? "ledakan" : e.kind === "pisang" || e.kind === "jaring" ? "kepleset" : "gaib");
      else if (e.type === "ritual") {
        sound.sfx("gaib");
        tell(s, "ritual", "Musuh lagi gabung! Tumbangin salah satunya biar batal.");
      } else if (e.type === "gabung") {
        sound.sfx("fusion");
        tell(s, "gabung", `${e.name}! Yang gabungan lebih tebel, tapi ngejatuhin power pas tumbang.`);
      } else if (e.type === "rule") {
        const rule = RULES[e.rule];
        if (e.phase === "awas") {
          sound.sfx("kentongan");
          shout(`${rule.name} bentar lagi!`);
        } else {
          sound.sfx(e.rule === "salju" ? "angin" : "gaib");
          shout(rule.shout);
        }
      } else if (e.type === "phase") {
        sound.sfx("kentongan");
        shout(e.name);
        ui.say(e.desc);
      } else if (e.type === "skillHit") sound.sfx(e.burn ? "kobaran" : e.freeze ? "beku" : "gempa");
      else if (e.type === "breach") sound.sfx("ledakan");
      const name = SOUNDS[e.type];
      if (name) sound.sfx(name);
    }
  }

  /** Resep yang nyala: yang baru dirayain, yang lama cukup disebut. */
  function find(s: Session, ids: readonly RecipeId[], id: number): void {
    const { profile, news } = settleRecipes(ui.profile(), ids);
    if (news.fresh.length === 0) {
      const name = ids.map(recipeName).at(-1);
      const last = ids.at(-1);
      if (name && last) ui.say(`${name}! ${recipeDesc(last)}`);
      return;
    }
    ui.keep(profile);
    s.finds.push(...news.fresh);
    s.guess.key = "";
    sound.sfx("resep");
    const made = s.siege.guards.find((g) => g.id === id);
    cheer(news, made ? partsOf(tileOf(made)) : []);
  }

  function cheer({ fresh, points, milestone, recipes }: Discovery, parts: readonly GuardKind[]): void {
    if (!hud) return;
    hud.root.querySelector(".found")?.remove();
    const banner = node("div", "found");
    const id = fresh.at(-1) ?? "";
    // yang dipajang karakter yang barusan dilebur, sama skill yang nyumbang
    const pair = REACTIONS.find((r) => r.id === id)?.pair;
    const cast = pair ? pair.flatMap((type) => parts.find((k) => typeOf(k) === type) ?? []) : (SECRETS.find((r) => r.id === id)?.need ?? []);
    banner.append(...cast.map((kind) => portrait(kind)));
    const from = pair ? `${cast.map((k) => `${shortOf(k)} ${skillWord(k)}`).join(" + ")}. ` : "";
    const words = node("div");
    words.append(
      node("small", "", `RESEP BARU! +${points} poin`), node("b", "", fresh.map(recipeName).join(" + ")),
      node("span", "", milestone ? `${recipes.length} resep ketemu, bonus ${milestone.points} poin!` : `${from}${recipeDesc(id)}`),
    );
    banner.append(words);
    window.setTimeout(() => banner.remove(), 3500);
    hud.root.append(banner);
  }

  /* ---------------------------------------------------------------- pilih jurus */

  /** Dua kartu gede. Lapangan berhenti sampai salah satunya dipencet. */
  function offer(s: Session): void {
    const { choosing } = s;
    if (!choosing || !hud) return;
    // selama nunggu bisa aja udah dilebur lagi, jadi nomornya ganti
    const g = s.siege.guards.find((o) => o.id === choosing.id) ?? s.siege.guards.find((o) => pendingPick(o));
    const tier = g && pendingPick(g);
    if (!g || !tier) {
      s.choosing = null;
      return;
    }
    choosing.id = g.id;
    choosing.shown = true;
    s.held = null;
    s.drag = null;
    const box = node("div", "choose");
    const row = node("div");
    SKILLS[tier].forEach((skill, i) => {
      const b = button("", "", () => choose(i === 0 ? 0 : 1));
      b.innerHTML = SKILL_ART[tier][i] ?? "";
      b.append(node("b", "", skill.name), node("span", "", skill.desc));
      row.append(b);
    });
    const big = tier === 2 ? castFor(g) : null;
    box.append(node("h3", "", `${g.spec.name}: pilih jurus`), row);
    if (big) box.append(node("p", "", `Jurus besar kebuka: ${BLASTS[big.kind].name}, ${BLASTS[big.kind].desc}.`));
    hud.root.append(box);
    row.querySelector("button")?.focus({ preventScroll: true });
  }

  function choose(pick: Pick): void {
    const s = session;
    if (!s?.choosing || !hud) return;
    choosePick(s.siege, s.choosing.id, pick);
    hud.root.querySelector(".choose")?.remove();
    const more = s.siege.guards.find((g) => pendingPick(g));
    s.choosing = more ? { id: more.id, at: 0, shown: false } : null;
  }

  function tell(s: Session, id: string, text: string): void {
    if (s.told.has(id)) return;
    s.told.add(id);
    ui.say(text);
  }

  /* ---------------------------------------------------------------- jeda dan akhir */

  function leave(): void {
    stop();
    showMap();
  }

  function showPause(): void {
    if (!session || session.siege.result || session.choosing?.shown) return;
    session.paused = true;
    session.held = null;
    session.drag = null;
    const { level, deck } = session;
    const resume = button("act go", "Lanjut", () => {
      if (!session) return;
      session.paused = false;
      ui.overlay(null);
    });
    const row = node("div", "row");
    row.append(bookButton(showPause, "act gold wide"), button("act wide", "Ulang level", () => start(level, deck)), button("act wide", "Keluar ke peta", leave));
    ui.overlay([node("h2", "", "Jeda"), node("p", "", `${level.landName}, level ${level.number}: ${level.title}`), resume, row, ui.settings()]);
  }

  function finishLevel(s: Session): void {
    const won = s.siege.result === "menang";
    const stars = won ? starsNow(s.siege) : 0;
    const { profile, prize, opened } = settleSaga(ui.profile(), side, s.level.index, stars);
    ui.keep(profile);
    sound.setMood("diam");
    sound.sfx(won ? "menang" : "kalah");
    s.paused = true;
    const { level, deck } = s;
    const parts: Node[] = [node("h2", "", won ? (level.boss ? `${level.boss.name} tumbang!` : "Markas aman!") : "Markas jebol")];
    if (won) {
      const row = node("p", "won", "★".repeat(stars) + "☆".repeat(3 - stars));
      row.setAttribute("aria-label", `${stars} dari 3 bintang`);
      parts.push(row);
      if (stars < 3) parts.push(node("p", "note", side === "penjaga" ? "Tiga bintang kalau semua gerobak masih utuh." : "Tiga bintang kalau semua keranda masih utuh."));
    } else parts.push(node("p", "", "Ada yang lolos sampai markas. Coba tahan pake karakter tebel di depan, penembak di belakang."));
    parts.push(node("p", "reward", `+${prize.points} poin`));
    const gift = won && prize.first ? extraFrom(side, s.level.index) : null;
    if (gift) {
      const box = node("div", "gift");
      const words = node("div");
      words.append(node("b", "", `${EXTRAS[gift].name} gabung!`), node("span", "", EXTRAS[gift].desc));
      box.append(portrait(gift), words);
      parts.push(box);
    }
    if (opened) parts.push(node("p", "level-up", `Karakter ${opened.name} sekarang bisa dibeli di toko!`));
    if (s.finds.length > 0) {
      const box = node("div", "finds");
      box.append(...s.finds.map((id) => node("b", "", recipeName(id))));
      parts.push(node("p", "level-up", `${s.finds.length} resep baru ketemu!`), box);
    }
    const [strongest] = noteAll(s);
    const brew = strongest ? decodeBrew(strongest) : null;
    if (strongest && brew) {
      const b = button("brew", "", () => book.show(strongest, () => finishCard(parts)));
      const words = node("div");
      words.append(node("b", "", specOfTile(brew).name), node("small", "", `Racikan terkuat lu level ini, fusion ${fusionsOf(brew)}. Pencet buat dibagiin.`));
      b.append(portrait(brew.kind), words, node("span", "power", rate(brew).total.toLocaleString("id-ID")));
      parts.push(b);
    }
    const next = level.index + 1;
    const menu = node("div", "row");
    const again = button(won ? "act wide" : "act go wide", won ? "Ulang" : "Coba lagi", () => start(level, deck));
    menu.append(again, bookButton(() => finishCard(parts), "act wide"), button("act gold wide", "Toko & upgrade", () => ui.shop(side, () => finishCard(parts))), button("act wide", "Peta", leave));
    if (won && next < LEVEL_COUNT) {
      parts.push(
        button("act go", next % LEVELS_PER_LAND === 0 ? "Ke dunia berikutnya" : "Level berikutnya", () => {
          picked = next;
          stop();
          showDeck(myLevel(side, next));
        }),
      );
    }
    parts.push(menu);
    finishCard(parts);
  }

  const finishCard = (parts: Node[]): void => ui.overlay(parts);

  /* ---------------------------------------------------------------- jalan */

  const pace = new Pace();
  function frame(dt: number, now: number, gap: number): void {
    const s = session;
    if (!s) return;
    const { siege, stage } = s;
    s.now = now;
    if (stage.quality !== ui.quality()) stage.setQuality(ui.quality());
    stage.turned = ui.turned();
    stage.resize();
    if (!s.paused && pace.feed(gap)) stage.sharpness = pace.scale;
    if (s.choosing && !s.choosing.shown && !s.paused && !siege.result && now >= s.choosing.at) offer(s);
    // milih jurus: musuhnya berhenti, cahayanya tetep jalan
    const running = !s.paused && !siege.result && !s.choosing;
    const speed = s.speed * (s.held === null ? 1 : SLOW);
    if (running) {
      s.pending += dt * speed;
      while (s.pending >= TICK) {
        s.pending -= TICK;
        step(siege);
      }
    }
    const events = siege.events.splice(0);
    hear(s, events);
    if (running) sound.setEnergy(s.calm.settle(siegeEnergy(siege), siege.time));
    const ghost = s.paused ? null : follow(s);
    const flow = s.paused ? 0 : dt * (s.choosing ? 1 : speed);
    stage.show(siege, s.pending, s.paused ? [] : marks(s), flow, ghost);
    stage.consume(events);
    stage.render(flow, now);
    refresh();
    if (siege.result && !s.paused) {
      if (!s.endingAt) {
        s.endingAt = now + 1.6;
        shout(siege.result === "menang" ? "Markas aman!" : "Jebol!");
      } else if (now >= s.endingAt) finishLevel(s);
    }
  }

  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", (e) => up(e, false));
  window.addEventListener("pointercancel", (e) => up(e, true));
  window.addEventListener("keydown", key);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) showPause();
  });

  return {
    open: () => {
      picked = frontier(saga(), side);
      showMap();
    },
    shared: (code) => book.show(code, ui.back, "Tantangan dari temen"),
    active: () => session !== null,
    frame,
    down,
  };
}
