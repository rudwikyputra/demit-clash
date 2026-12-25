/** Buku resep: skill gabungan, resep rahasia, racikan sendiri, dan racikan kiriman temen. */
import { addBrews, blastOfTile, decodeBrew, encodeBrew, fusionsOf, rate, specOfTile } from "../../engine/adventure/brews.ts";
import { BLASTS } from "../../engine/adventure/blasts.ts";
import { type GuardKind, isExtra, MAX_FUSION, nameOf, partsOf, PRODUCER_OF, shortOf, sideOf, type Tile } from "../../engine/adventure/guards.ts";
import { type SkillType, TYPE_NAME, typeOf, SKILL_TYPES, FIND_POINTS, GIFT_TEXT, MILESTONES, mixOf, REACTIONS, type RecipeId, RECIPE_IDS, type Secret, SECRETS, SKILLS, skillWord, TYPE_TEXT } from "../../engine/adventure/recipes.ts";
import { benchOf, dropBrew, type Profile, saveBrew } from "../../engine/progress.ts";
import type { Side } from "../../engine/types.ts";
import { ROSTER } from "../../engine/units.ts";
import { TYPE_ICON } from "./icons.ts";

export interface BookUi {
  node<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K];
  button(className: string, text: string, onClick: () => void): HTMLButtonElement;
  overlay(children: Node[] | null): void;
  click(): void;
  profile(): Profile;
  keep(profile: Profile): void;
  portrait(kind: GuardKind): string;
  /** foto badan hasil racikan, lengkap sama ciri bahannya */
  figure(tile: Tile): string;
  /** karakter khusus petualangan yang udah kebuka */
  extras(side: Side): readonly GuardKind[];
}

type Tab = "reaksi" | "rahasia" | "racikan" | "temen";
export interface Book {
  open(back: () => void, tab?: Tab): void;
  /** satu racikan; `note` buat racikan yang dateng dari temen */
  show(code: string, back: () => void, note?: string): void;
  enter(back: () => void): void;
  tag(type: SkillType, label?: boolean): HTMLElement;
}

export const recipeName = (id: RecipeId): string => REACTIONS.find((r) => r.id === id)?.name ?? SECRETS.find((r) => r.id === id)?.name ?? "";
export const recipeDesc = (id: RecipeId): string => {
  const secret = SECRETS.find((r) => r.id === id);
  return secret ? (secret.nuke ? "Pas jadi Legenda, jurus besarnya ngabisin satu lapangan." : `Bonusnya ${GIFT_TEXT[secret.gift]}.`) : (REACTIONS.find((r) => r.id === id)?.desc ?? "");
};
const thousands = (n: number): string => n.toLocaleString("id-ID");

export function createBook(ui: BookUi): Book {
  const { node, button } = ui;
  const figures = new Map<string, string>();

  const tag = (type: SkillType, label = false): HTMLElement => {
    const chip = node("span", `el ${type}`);
    chip.innerHTML = TYPE_ICON[type];
    chip.title = TYPE_NAME[type];
    if (label) chip.append(TYPE_NAME[type]);
    return chip;
  };
  const face = (kind: GuardKind, className: string): HTMLImageElement => {
    const img = node("img", className);
    img.src = ui.portrait(kind);
    img.alt = "";
    return img;
  };
  /** Fotonya dijepret satu-satu di gambar berikutnya, biar bukunya langsung kebuka. */
  const pending: (() => void)[] = [];
  function work(): void {
    pending.shift()?.();
    if (pending.length > 0) requestAnimationFrame(work);
  }
  function photo(code: string, made: Tile): HTMLImageElement {
    const img = node("img", "por");
    img.alt = specOfTile(made).name;
    const ready = figures.get(code);
    if (ready) img.src = ready;
    else {
      img.src = ui.portrait(made.kind);
      pending.push(() => {
        const url = ui.figure(made);
        figures.set(code, url);
        img.src = url;
      });
      if (pending.length === 1) requestAnimationFrame(work);
    }
    return img;
  }

  const found = (): readonly RecipeId[] => ui.profile().recipes;

  function progress(): HTMLElement {
    const have = found().length;
    const next = MILESTONES.find((m) => m.at > have);
    const box = node("div", "book-bar");
    const road = node("div", "road");
    const fill = node("div", "fill");
    fill.style.width = `${(have / RECIPE_IDS.length) * 100}%`;
    road.append(fill);
    for (const m of MILESTONES) {
      const pin = node("i", have >= m.at ? "pin done" : "pin");
      pin.style.left = `${(m.at / RECIPE_IDS.length) * 100}%`;
      road.append(pin);
    }
    box.append(road, node("small", "", next ? `${next.at - have} resep lagi dapet bonus ${thousands(next.points)} poin` : "Semua resep udah ketemu. Gila sih."));
    return box;
  }

  /** Semua yang bisa dipake pemain di kubu itu sekarang. */
  const mineOf = (side: Side): readonly GuardKind[] => [...benchOf(ui.profile(), side), ...ui.extras(side), PRODUCER_OF[side]];
  /** Dua karakter contoh buat satu pasangan skill, sebisanya yang udah dipunya pemain. Beda resep, beda contoh. */
  function example(pair: readonly [SkillType, SkillType], turn: number): readonly GuardKind[] {
    const pick = (side: Side, type: SkillType): GuardKind | undefined => {
      const mine = mineOf(side).filter((k) => typeOf(k) === type);
      const pool = mine.length > 0 ? mine : ROSTER[side].filter((k) => typeOf(k) === type);
      return pool[turn % pool.length];
    };
    const sides: readonly Side[] = turn % 2 === 0 ? ["penjaga", "hantu"] : ["hantu", "penjaga"];
    const teams = sides.map((side) => pair.flatMap((type) => pick(side, type) ?? []));
    return teams.find((t) => t.length === 2) ?? [];
  }
  function reactionPage(): Node[] {
    const grid = node("div", "recipes");
    REACTIONS.forEach((r, turn) => {
      const known = found().includes(r.id);
      const li = node("div", known ? "recipe" : "recipe shut");
      const row = node("div", "faces");
      const pair = example(r.pair, turn);
      pair.forEach((kind, i) => {
        if (i > 0) row.append(node("i", "", "+"));
        row.append(face(kind, "por"), known ? tag(typeOf(kind)) : node("span", "el what", "?"));
      });
      li.append(row, node("b", "", known ? r.name : "???"));
      if (known) {
        li.append(
          node("small", "", pair.map((k) => `${shortOf(k)} ${skillWord(k)}`).join(" + ")), node("p", "", r.desc),
          node("small", "", `Jurus besar: ${BLASTS[r.blast].name}`),
        );
      } else li.append(node("p", "", `"${r.hint}"`));
      grid.append(li);
    });
    const who = node("div", "who-has");
    for (const type of SKILL_TYPES) {
      const row = node("div");
      const faces = node("div", "crowd");
      for (const side of ["penjaga", "hantu"] satisfies Side[]) for (const kind of mineOf(side)) if (typeOf(kind) === type) {
        const img = face(kind, "por");
        img.title = `${nameOf(kind)}: ${skillWord(kind)}`;
        faces.append(img);
      }
      const words = node("div");
      words.append(tag(type, true), node("small", "", TYPE_TEXT[type]));
      row.append(words, faces);
      who.append(row);
    }
    return [
      node("p", "note", "Tiap karakter punya skill sendiri. Lebur dua karakter yang jenis skillnya beda, dua-duanya nyatu jadi skill gabungan. Yang nyala: dua jenis yang paling banyak di badannya."),
      grid, node("h3", "", "Karakter lu, menurut skillnya"), who,
    ];
  }

  function secretCard(r: Secret): HTMLElement {
    const known = found().includes(r.id);
    const li = node("div", known ? "recipe" : "recipe shut");
    const row = node("div", "faces");
    r.need.forEach((kind, i) => {
      if (i > 0) row.append(node("i", "", "+"));
      const img = face(kind, "por");
      if (known) img.title = nameOf(kind);
      row.append(img);
    });
    li.append(row, node("b", "", known ? r.name : "???"), node("p", "", known ? `${r.need.map(shortOf).join(" + ")}: ${r.nuke ? "pas Legenda, jurusnya Kiamat" : GIFT_TEXT[r.gift]}` : `"${r.hint}"`));
    return li;
  }
  function secretPage(): Node[] {
    const parts: Node[] = [node("p", "note", `Pasangan tertentu punya nama dan bonus sendiri. Tebak dari bayangannya. Tiap ketemu dapet ${FIND_POINTS.rahasia} poin.`)];
    for (const side of ["penjaga", "hantu"] satisfies Side[]) {
      const grid = node("div", "recipes");
      const mine = SECRETS.filter((r) => r.side === side);
      grid.append(...mine.map(secretCard));
      parts.push(node("h3", "", `${side === "penjaga" ? "Penjaga" : "Hantu"} ${mine.filter((r) => found().includes(r.id)).length}/${mine.length}`), grid);
    }
    return parts;
  }

  function brewRow(code: string, back: () => void): HTMLElement | null {
    const made = decodeBrew(code);
    if (!made) return null;
    const spec = specOfTile(made);
    const b = button("brew", "", () => {
      ui.click();
      show(code, back);
    });
    const words = node("div");
    const { reaction } = spec.mix;
    const line = node("small", "", `Fusion ${fusionsOf(made)}${reaction ? ` · ${reaction.name}` : ""}`);
    words.append(node("b", "", spec.name), line);
    b.append(photo(code, made), words, node("span", "power", thousands(rate(made).total)));
    return b;
  }
  function brewPage(codes: readonly string[], empty: string, back: () => void): Node[] {
    const list = node("div", "brews");
    list.append(...codes.flatMap((code) => brewRow(code, back) ?? []));
    return [codes.length > 0 ? list : node("p", "note", empty)];
  }

  function open(back: () => void, tab: Tab = "reaksi"): void {
    const again = (): void => open(back, tab);
    const top = node("div", "atlas-top");
    top.append(node("h2", "", `Buku Resep ${found().length}/${RECIPE_IDS.length}`), button("act", "Balik", back));
    const tabs = node("div", "tabs");
    const count = (ids: readonly { id: RecipeId }[]): string => `${ids.filter((r) => found().includes(r.id)).length}/${ids.length}`;
    const names: Record<Tab, string> = { reaksi: `Skill gabungan ${count(REACTIONS)}`, rahasia: `Rahasia ${count(SECRETS)}`, racikan: "Racikan gua", temen: "Dari temen" };
    for (const t of ["reaksi", "rahasia", "racikan", "temen"] as const) {
      const b = button("act", names[t], () => {
        ui.click();
        open(back, t);
      });
      b.setAttribute("aria-pressed", String(t === tab));
      tabs.append(b);
    }
    const { brews, saved } = ui.profile();
    const page =
      tab === "reaksi" ? reactionPage()
      : tab === "rahasia" ? secretPage()
      : tab === "racikan" ? [node("p", "note", "Racikan terkuat yang pernah lu bikin, kecatet sendiri abis main. Pencet buat dibagiin ke temen."), ...brewPage(brews, "Belum ada. Fusion satu karakter minimal dua kali, nanti nongol di sini.", again)]
      : [button("act gold", "Masukin kode temen", () => enter(again)), ...brewPage(saved, "Belum ada. Minta kode racikan dari temen lu, terus coba kalahin.", again)];
    const wrap = node("div", "book");
    wrap.append(...page);
    ui.overlay([top, progress(), tabs, wrap]);
  }

  function enter(back: () => void, note = ""): void {
    const input = node("input", "brew-input");
    input.maxLength = 90;
    input.placeholder = "DC…";
    input.autocapitalize = "off";
    input.spellcheck = false;
    input.setAttribute("autocomplete", "off");
    input.setAttribute("aria-label", "Kode racikan");
    const go = (): void => {
      // boleh link utuh, boleh kodenya doang
      const code = input.value.split("racik=").at(-1)?.trim() ?? "";
      if (decodeBrew(code)) show(code, back, "Racikan temen");
      else enter(back, "Kodenya nggak kebaca. Salin ulang yang lengkap ya.");
    };
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") go();
    });
    const row = node("div", "row");
    row.append(input, button("act go", "Buka", go));
    ui.overlay([node("h2", "", "Kode temen"), node("p", note ? "level-down" : "", note || "Tempel kode atau link racikannya di sini."), row, button("act", "Balik", back)]);
  }

  /** Kode dan link yang dikirim ke temen. Di pratinjau nggak ada alamat yang bisa dibuka, jadi kodenya doang. */
  function linkOf(code: string): string | null {
    if (__PREVIEW__ || !location.protocol.startsWith("http")) return null;
    const url = new URL(location.href);
    url.search = "";
    url.hash = `racik=${code}`;
    return url.toString();
  }

  function show(code: string, back: () => void, note = ""): void {
    const made = decodeBrew(code);
    if (!made) return enter(back, "Kodenya nggak kebaca. Salin ulang yang lengkap ya.");
    const profile = ui.profile();
    const spec = specOfTile(made);
    const power = rate(made);
    const mine = profile.brews.includes(code);
    const { reaction } = mixOf(partsOf(made));
    const names = [...(reaction ? [reaction.name] : []), ...spec.mix.secrets.map((r) => r.name)];

    const sheet = node("div", "sheet");
    const left = node("div", "hero");
    left.append(photo(code, made));
    if (made.mount) left.append(face(made.mount, "steed"));
    const right = node("div");
    right.append(node("small", "", note || (mine ? "Racikan lu" : "Racikan temen")), node("h2", "", spec.name));
    const score = node("div", "score");
    for (const [label, value] of [["Kekuatan", power.total], ["Serang", power.serang], ["Tahan", power.tahan]] as const) {
      const cell = node("span");
      cell.append(node("b", "", thousands(value)), label);
      score.append(cell);
    }
    right.append(score);
    const counts = new Map<GuardKind, number>();
    for (const kind of partsOf(made)) counts.set(kind, (counts.get(kind) ?? 0) + 1);
    const owned: readonly GuardKind[] = [...benchOf(profile, sideOf(made.kind)), ...ui.extras(sideOf(made.kind))];
    const missing: string[] = [];
    const bag = node("div", "bag");
    for (const [kind, n] of counts) {
      const lacks = (isExtra(kind) || kind !== "jamu" && kind !== "jenglot") && !owned.includes(kind);
      if (lacks) missing.push(shortOf(kind));
      const item = node("span", lacks ? "lack" : "");
      item.append(face(kind, "por"), tag(typeOf(kind)), node("b", "", n > 1 ? `${shortOf(kind)} x${n}` : shortOf(kind)));
      bag.append(item);
    }
    right.append(bag);
    const skills = made.picks.map((pick, i) => (i === 0 || i === 1 || i === 2 ? SKILLS[i === 0 ? 1 : i === 1 ? 2 : 3][pick].name : ""));
    const big = blastOfTile(made);
    if (names.length + skills.length > 0 || big) right.append(node("p", "note", [...names, ...skills, ...(big ? [`Jurus besar ${BLASTS[big.kind].name}`] : [])].join(" · ")));
    if (missing.length > 0) right.append(node("p", "note", `Lu belum punya: ${missing.join(", ")}.`));
    const best = profile.brews[0];
    const top = best ? decodeBrew(best) : null;
    if (!mine && top) {
      const gap = rate(top).total - power.total;
      right.append(node("p", gap >= 0 ? "level-up" : "level-down", gap >= 0 ? `Punya lu lebih kuat ${thousands(gap)}!` : `Masih lebih kuat ${thousands(-gap)} dari racikan terbaik lu.`));
    }
    sheet.append(left, right);

    const link = linkOf(code);
    const row = node("div", "row");
    const share = button("act go wide", "Bagiin ke temen", () => {
      const text = `Racikan gua di Demit Clash: ${spec.name}, kekuatan ${thousands(power.total)}, fusion ${fusionsOf(made)}/${MAX_FUSION}. Bisa ngalahin? Kode: ${code}`;
      const copy = (): void => {
        // halaman yang dibuka tanpa https nggak punya papan klip
        if (!("clipboard" in navigator)) return void (share.textContent = "Salin kode di bawah ya");
        void navigator.clipboard
          .writeText(link ? `${text}\n${link}` : text)
          .then(() => (share.textContent = "Kesalin, tinggal tempel"))
          .catch(() => (share.textContent = "Salin kode di bawah ya"));
      };
      if ("share" in navigator) void navigator.share({ title: "Demit Clash", text, ...(link ? { url: link } : {}) }).catch((e: unknown) => {
        // dibatalin sama pemainnya: biarin; diblokir: salin aja
        if (!(e instanceof DOMException && e.name === "AbortError")) copy();
      });
      else copy();
    });
    row.append(share);
    if (!mine) {
      const kept = profile.saved.includes(code);
      row.append(
        button("act gold", kept ? "Buang" : "Simpen", () => {
          ui.keep(kept ? dropBrew(ui.profile(), code) : saveBrew(ui.profile(), code));
          show(code, back, note);
        }),
      );
    }
    row.append(button("act", "Balik", back));
    ui.overlay([sheet, row, node("p", "brew-code", code)]);
  }

  return { open, show, enter, tag };
}

/** Kode dari semua badan yang jadi selama satu level. */
export const codesOf = (tiles: readonly Tile[]): readonly string[] => addBrews([], tiles.map(encodeBrew));
