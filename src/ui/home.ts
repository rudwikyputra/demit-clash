/** Lobi: layar utama di atas lapangan kampung, tempat milih mode sebelum milih kubu. */
import { UI_ICONS } from "./icons.ts";

export interface HomeUi {
  node<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K];
  button(className: string, text: string, onClick: () => void): HTMLButtonElement;
}

export interface HomeOptions {
  /** kartu level, bintang, dan poin */
  progress: HTMLElement;
  logo: string;
  /** ada pertandingan lawan bot yang belum kelar: keterangan buat tombol lanjutinnya */
  unfinished: string | null;
  duel(): void;
  resume(): void;
  together(): void;
  shop(): void;
  skills(): void;
  help(): void;
}

export function homeScreen({ node, button }: HomeUi, options: HomeOptions): Node[] {
  const art = (className: string, icon: string, lines: readonly string[], onClick: () => void): HTMLButtonElement => {
    const b = button(className, "", onClick);
    const picture = node("span", "art");
    picture.innerHTML = icon;
    b.append(picture, ...lines.map((text, i) => node(i === 0 ? "span" : "small", "", text)));
    return b;
  };

  const logo = node("img", "home-logo");
  logo.src = options.logo;
  logo.alt = "Demit Clash";

  const player = node("div", "home-player");
  player.append(options.progress);

  const side = node("nav", "home-side");
  side.append(
    art("act gold", UI_ICONS.toko, ["Toko"], options.shop),
    art("act", UI_ICONS.jurus, ["Jurus"], options.skills),
    art("act", UI_ICONS.buku, ["Cara main"], options.help),
  );

  // mode petualangan belum ada: tempatnya disiapin, tombolnya mati
  const adventure = art("act mode adventure", UI_ICONS.peta, ["Petualangan", "segera"], () => {});
  adventure.disabled = true;
  const together = art("act gold mode together", UI_ICONS.bareng, ["Main bareng", "lawan temen"], options.together);
  const duel = options.unfinished
    ? art("act go mode duel", UI_ICONS.lanjut, ["Lanjutin duel", options.unfinished], options.resume)
    : art("act go mode duel", UI_ICONS.perang, ["Duel", "lawan bot"], options.duel);
  const modes = node("nav", "home-modes");
  modes.append(adventure, together, duel);

  return [player, logo, side, modes];
}
