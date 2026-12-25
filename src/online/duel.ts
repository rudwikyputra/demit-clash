/**
 * Pertandingan dua pemain, tanpa DOM dan tanpa jaringan (tinggal disambungin).
 *
 * Kedua HP ngejalanin aturan yang sama persis (engine-nya deterministik), jadi
 * yang dikirim cuma susunan pasukan, jurus yang dilempar, dan sampai tick berapa
 * waktunya udah jalan. HP yang bikin ruang ("host") yang megang jam.
 */
import { parseArmy } from "../engine/army.ts";
import { type Battle, canTarget, cast, createBattle, step, TICK } from "../engine/battle.ts";
import { champion, createMatch, finishRound, type Match } from "../engine/match.ts";
import { parseRanks, type Profile, SKILL_SLOTS } from "../engine/progress.ts";
import { type Army, type Cell, other, type Side, type SkillKind } from "../engine/types.ts";
import { SKILL_KINDS, SKILLS } from "../engine/units.ts";

/** naikin kalau aturan atau bentuk pesannya berubah: dua HP harus sama */
export const PROTOCOL = 2;
/** host ngirim jam tiap segini tick (0,1 detik) */
const SEND_EVERY = 2;
/** tamu ketinggalan lebih dari ini langsung ngejar */
const MAX_LAG = 6;

export interface Rules {
  /** true: semua karakter kebuka dan level 1; false: pake koleksi sendiri */
  fair: boolean;
  /** level host, buat milih dunia (lapangan dan musik) */
  level: number;
}

export interface Kit {
  army: Army;
  ranks: Profile["ranks"];
  skills: readonly SkillKind[];
}

interface Cast {
  at: number;
  side: Side;
  skill: SkillKind;
  cell: Cell;
}

export type Notice =
  /** udah kenalan, saatnya nyusun */
  | "start"
  /** lawan udah siap */
  | "ready"
  | "fight"
  /** lawan minta main lagi */
  | "again"
  | "rematch"
  /** jurus tamu ditolak host (sasarannya udah ilang, misalnya) */
  | "nocast"
  /** versi game dua HP beda */
  | "version";

export type Message =
  | { k: "hello"; v: number }
  | { k: "welcome"; v: number; side: Side; fair: boolean; level: number }
  | { k: "ready"; round: number; army: Army; ranks: Profile["ranks"]; skills: readonly SkillKind[] }
  | { k: "waiting"; round: number }
  | { k: "fight"; round: number; hantu: Army; penjaga: Army; ranks: Record<Side, Profile["ranks"]> }
  /** `target` = nomor bidak yang dituju, biar tetep kena walau dia udah pindah petak */
  | { k: "cast"; skill: SkillKind; cell: Cell; target: number | null }
  | { k: "nocast" }
  | { k: "run"; round: number; to: number; casts: Cast[]; winner: Battle["winner"] }
  | { k: "again"; game: number };

const isSide = (v: unknown): v is Side => v === "hantu" || v === "penjaga";
const isSkill = (v: unknown): v is SkillKind => SKILL_KINDS.some((k) => k === v);
const count = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0;

function parseCell(v: unknown): Cell | null {
  if (typeof v !== "object" || v === null || !("col" in v) || !("row" in v)) return null;
  return count(v.col) && count(v.row) ? { col: v.col, row: v.row } : null;
}

const parseSkills = (v: unknown): SkillKind[] => (Array.isArray(v) ? [...new Set(v.filter(isSkill))].slice(0, SKILL_SLOTS) : []);

function parseCast(v: unknown): Cast | null {
  if (typeof v !== "object" || v === null || !("at" in v) || !("side" in v) || !("skill" in v) || !("cell" in v)) return null;
  const cell = parseCell(v.cell);
  return count(v.at) && isSide(v.side) && isSkill(v.skill) && cell ? { at: v.at, side: v.side, skill: v.skill, cell } : null;
}

/** Pesan dari HP lain nggak dipercaya mentah-mentah: yang bentuknya aneh dibuang. */
export function parseMessage(data: unknown): Message | null {
  if (typeof data !== "object" || data === null || !("k" in data)) return null;
  switch (data.k) {
    case "hello":
      return "v" in data && count(data.v) ? { k: "hello", v: data.v } : null;
    case "welcome":
      if (!("v" in data) || !("side" in data) || !("fair" in data) || !("level" in data)) return null;
      return count(data.v) && isSide(data.side) && typeof data.fair === "boolean" && count(data.level) && data.level >= 1
        ? { k: "welcome", v: data.v, side: data.side, fair: data.fair, level: data.level }
        : null;
    case "ready":
      if (!("round" in data) || !("army" in data) || !("ranks" in data) || !("skills" in data) || !count(data.round) || !Array.isArray(data.army)) return null;
      // kubunya dicek lagi sama host; di sini cuma dibatesin panjangnya
      return {
        k: "ready",
        round: data.round,
        army: [...parseArmy(data.army.slice(0, 10), "hantu"), ...parseArmy(data.army.slice(0, 10), "penjaga")],
        ranks: parseRanks(data.ranks),
        skills: parseSkills(data.skills),
      };
    case "waiting":
      return "round" in data && count(data.round) ? { k: "waiting", round: data.round } : null;
    case "fight": {
      if (!("round" in data) || !("hantu" in data) || !("penjaga" in data) || !("ranks" in data) || !count(data.round)) return null;
      const { ranks } = data;
      if (typeof ranks !== "object" || ranks === null || !("hantu" in ranks) || !("penjaga" in ranks)) return null;
      return {
        k: "fight",
        round: data.round,
        hantu: parseArmy(data.hantu, "hantu"),
        penjaga: parseArmy(data.penjaga, "penjaga"),
        ranks: { hantu: parseRanks(ranks.hantu), penjaga: parseRanks(ranks.penjaga) },
      };
    }
    case "cast": {
      if (!("skill" in data) || !("cell" in data) || !("target" in data) || !isSkill(data.skill)) return null;
      const cell = parseCell(data.cell);
      const target = count(data.target) ? data.target : null;
      return cell ? { k: "cast", skill: data.skill, cell, target } : null;
    }
    case "run": {
      if (!("round" in data) || !("to" in data) || !("casts" in data) || !("winner" in data) || !count(data.round) || !count(data.to) || !Array.isArray(data.casts)) return null;
      const { winner } = data;
      if (winner !== null && winner !== "seri" && !isSide(winner)) return null;
      return { k: "run", round: data.round, to: data.to, casts: data.casts.map(parseCast).filter((c) => c !== null), winner };
    }
    case "nocast":
      return { k: "nocast" };
    case "again":
      return "game" in data && count(data.game) ? { k: "again", game: data.game } : null;
    default:
      return null;
  }
}

interface Options {
  send(message: Message): void;
  notify(notice: Notice): void;
}

export interface Duel {
  readonly host: boolean;
  rules(): Rules;
  match(): Match;
  /** false sampai dua HP udah kenalan */
  started(): boolean;
  battle(): Battle | null;
  /** sisa waktu di antara dua tick, buat animasi */
  lead(): number;
  iAmReady(): boolean;
  otherReady(): boolean;
  wantsAgain(): { me: boolean; other: boolean };
  /** tamu nyapa host setelah nyambung */
  greet(): void;
  receive(data: unknown): void;
  /** susunan gua buat babak ini udah fix */
  ready(kit: Kit): boolean;
  cast(skill: SkillKind, cell: Cell): boolean;
  /** jurus tamu masih di jalan */
  casting(): boolean;
  advance(seconds: number): void;
  /** dipanggil setelah animasi babak kelar: hitung nyawa, balik nyusun */
  closeRound(): void;
  again(): void;
}

export function createDuel(options: Options, start: { host: true; side: Side; rules: Rules } | { host: false }): Duel {
  const { send, notify } = options;
  let rules: Rules = start.host ? start.rules : { fair: true, level: 1 };
  let match = createMatch(start.host ? start.side : "penjaga");
  let started = false;
  let battle: Battle | null = null;
  let tick = 0;
  let pending = 0;
  // host
  let myKit: Kit | null = null;
  let theirKit: (Kit & { round: number }) | null = null;
  let theirSkills: readonly SkillKind[] = [];
  let casts: Cast[] = [];
  let sent = 0;
  let finalSent = false;
  // tamu
  let target = 0;
  let outcome: Battle["winner"] = null;
  let queue: Cast[] = [];
  let casting = false;
  let readyRound = 0;
  let theirReadyRound = 0;
  const again = { me: false, other: false };
  /** pertandingan keberapa di ruang ini, biar ajakan main lagi yang basi nggak kehitung */
  let game = 1;

  function begin(hantu: Army, penjaga: Army, ranks: Record<Side, Profile["ranks"]>): void {
    const boost = rules.fair ? {} : { hantu: { ranks: ranks.hantu }, penjaga: { ranks: ranks.penjaga } };
    battle = createBattle(hantu, penjaga, boost);
    tick = 0;
    pending = 0;
    sent = 0;
    finalSent = false;
    casts = [];
    queue = [];
    target = 0;
    outcome = null;
    casting = false;
    notify("fight");
  }

  /** Host: kalau dua-duanya udah siap, mulai perang. */
  function tryFight(): void {
    if (battle || !myKit || !theirKit || theirKit.round !== match.round) return;
    const mine = match.player;
    const armies = { [mine]: myKit.army, [other(mine)]: theirKit.army };
    const ranks = { [mine]: myKit.ranks, [other(mine)]: theirKit.ranks };
    const fight = {
      hantu: armies["hantu"] ?? [],
      penjaga: armies["penjaga"] ?? [],
      ranks: { hantu: ranks["hantu"] ?? {}, penjaga: ranks["penjaga"] ?? {} },
    };
    theirSkills = theirKit.skills;
    myKit = null;
    theirKit = null;
    send({ k: "fight", round: match.round, ...fight });
    begin(fight.hantu, fight.penjaga, fight.ranks);
  }

  function flush(force: boolean): void {
    if (!battle || finalSent) return;
    if (!force && !casts.length && !battle.winner && tick - sent < SEND_EVERY) return;
    send({ k: "run", round: match.round, to: tick, casts, winner: battle.winner });
    casts = [];
    sent = tick;
    finalSent = battle.winner !== null;
  }

  function hostCast(side: Side, skill: SkillKind, cell: Cell): boolean {
    if (!battle || !cast(battle, side, skill, cell)) return false;
    casts.push({ at: tick, side, skill, cell });
    flush(true);
    return true;
  }

  /** Tamu: jurus yang dijadwalin di tick ini dijalanin dulu. */
  function applyDue(): void {
    while (battle && queue[0] && queue[0].at <= tick) {
      const next = queue.shift();
      if (next) cast(battle, next.side, next.skill, next.cell);
    }
  }

  function receive(data: unknown): void {
    const message = parseMessage(data);
    if (!message) return;
    if (start.host) {
      if (message.k === "hello" && !started) {
        send({ k: "welcome", v: PROTOCOL, side: other(match.player), fair: rules.fair, level: rules.level });
        if (message.v !== PROTOCOL) return notify("version");
        started = true;
        notify("start");
      } else if (message.k === "ready" && started) {
        const side = other(match.player);
        const army = message.army.filter((p) => parseArmy([p], side).length === 1);
        if (army.length === 0 || message.round < match.round) return;
        theirKit = { round: message.round, army: parseArmy(army, side), ranks: message.ranks, skills: message.skills };
        theirReadyRound = message.round;
        notify("ready");
        tryFight();
      } else if (message.k === "cast") {
        const moved = message.target === null ? undefined : battle?.fighters.find((f) => f.id === message.target && f.hp > 0);
        const cell = moved ? { col: moved.col, row: moved.row } : message.cell;
        if (!theirSkills.includes(message.skill) || !hostCast(other(match.player), message.skill, cell)) send({ k: "nocast" });
      }
    } else if (message.k === "welcome" && !started) {
      if (message.v !== PROTOCOL) return notify("version");
      rules = { fair: message.fair, level: message.level };
      match = createMatch(message.side);
      started = true;
      notify("start");
    } else if (message.k === "waiting") {
      theirReadyRound = message.round;
      notify("ready");
    } else if (message.k === "fight" && started && message.round === match.round && !battle) {
      begin(message.hantu, message.penjaga, message.ranks);
    } else if (message.k === "run" && battle && message.round === match.round) {
      target = Math.max(target, message.to);
      queue.push(...message.casts);
      outcome = message.winner;
      if (message.casts.some((c) => c.side === match.player)) casting = false;
    } else if (message.k === "nocast" && casting) {
      casting = false;
      notify("nocast");
    }
    // ajakannya bisa nyampe sebelum animasi babak terakhir di HP ini kelar: disimpen dulu
    if (message.k === "again" && started && message.game === game) {
      again.other = true;
      notify("again");
      tryRematch();
    }
  }

  function tryRematch(): void {
    if (!again.me || !again.other || !champion(match)) return;
    game++;
    again.me = false;
    again.other = false;
    match = createMatch(match.player);
    readyRound = 0;
    theirReadyRound = 0;
    myKit = null;
    theirKit = null;
    battle = null;
    notify("rematch");
  }

  return {
    host: start.host,
    rules: () => rules,
    match: () => match,
    started: () => started,
    battle: () => battle,
    lead: () => (battle && !battle.winner ? Math.min(pending, TICK * 0.999) : 0),
    iAmReady: () => readyRound === match.round && !battle,
    otherReady: () => theirReadyRound === match.round && !battle,
    wantsAgain: () => ({ ...again }),
    greet() {
      if (!start.host) send({ k: "hello", v: PROTOCOL });
    },
    receive,
    ready(kit) {
      if (!started || battle || champion(match) || readyRound === match.round) return false;
      const army = parseArmy(kit.army, match.player);
      if (army.length === 0) return false;
      readyRound = match.round;
      const skills = kit.skills.slice(0, SKILL_SLOTS);
      if (start.host) {
        myKit = { army, ranks: kit.ranks, skills };
        send({ k: "waiting", round: match.round });
        tryFight();
      } else send({ k: "ready", round: match.round, army, ranks: kit.ranks, skills });
      return true;
    },
    cast(skill, cell) {
      if (!battle || battle.winner) return false;
      if (start.host) return hostCast(match.player, skill, cell);
      if (casting || battle.energy[match.player] < SKILLS[skill].cost || !canTarget(battle, match.player, skill, cell)) return false;
      const aimsUnit = SKILLS[skill].target === "bidak sendiri" || SKILLS[skill].target === "bidak musuh";
      const target = aimsUnit ? (battle.fighters.find((f) => f.hp > 0 && f.col === cell.col && f.row === cell.row)?.id ?? null) : null;
      casting = true;
      send({ k: "cast", skill, cell, target });
      return true;
    },
    casting: () => casting,
    advance(seconds) {
      if (!battle) return;
      pending += Math.min(seconds, 2);
      if (start.host) {
        while (pending >= TICK && !battle.winner) {
          step(battle);
          tick++;
          pending -= TICK;
        }
        flush(false);
        return;
      }
      // tamu: jalan nggak boleh ngelewatin jam host; kalau ketinggalan jauh, ngejar
      const lag = target - tick;
      pending = Math.max(pending, (lag - MAX_LAG) * TICK);
      applyDue();
      while (pending >= TICK && tick < target && !battle.winner) {
        step(battle);
        tick++;
        pending -= TICK;
        applyDue();
      }
      if (tick >= target) {
        pending = Math.min(pending, TICK);
        // hasil dari host yang dipake, biar dua HP nggak mungkin beda skor
        if (outcome) battle.winner = outcome;
      }
    },
    closeRound() {
      if (!battle?.winner) return;
      match = finishRound(match, battle.winner);
      battle = null;
    },
    again() {
      if (!champion(match) || again.me) return;
      again.me = true;
      send({ k: "again", game });
      tryRematch();
    },
  };
}
