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
  /** buka pilihan mode: Normal atau Battle */
  play(): void;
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

  const together = art("act gold mode together", UI_ICONS.bareng, ["Main bareng", "lawan temen"], options.together);
  const play = art("act go mode play", UI_ICONS.perang, ["Main", options.unfinished ? "duel belum kelar" : "pilih mode"], options.play);
  const modes = node("nav", "home-modes");
  modes.append(together, play);

  return [player, logo, side, modes];
}
