/** Layar "Main bareng": bikin ruang atau gabung, terus nyambungin dua HP. */
import qrcode from "qrcode-generator";
import { other, type Side } from "../engine/types.ts";
import { cleanCode } from "../online/codes.ts";
import { RELAY } from "../online/config.ts";
import { createDuel, type Duel, type Notice } from "../online/duel.ts";
import { hostRoom, joinRoom, type Link, type LinkEvent, type Why } from "../online/link.ts";

export interface LobbyUi {
  node<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K];
  button(className: string, text: string, onClick: () => void): HTMLButtonElement;
  overlay(children: Node[] | null): void;
  /** level host, buat milih dunia */
  level(): number;
  opened(duel: Duel): void;
  notice(notice: Notice): void;
  /** lawan keluar atau sambungan putus di tengah main */
  lost(message: string): void;
  back(): void;
}

export interface Lobby {
  open(): void;
  /** dari link undangan */
  invited(code: string, via: string | null): void;
  leave(): void;
}

/** dua HP saling nyapa tiap segini; diem sebanyak ini kali berarti putus (45 detik) */
const PING_MS = 3000;
const LOST_AFTER = 15;
/** tamu nunggu disapa balik selama ini (60 detik): HP temen bisa lagi buka WhatsApp */
const WELCOME_AFTER = 20;

const SIDE_NAME: Record<Side, string> = { hantu: "Hantu", penjaga: "Penjaga" };

const ASLEEP = "Temen lu belum nyaut. Suruh balik ke halaman game-nya, terus coba lagi.";

const WHY: Record<Why, string> = {
  nocode: "Ruangnya nggak ketemu. Cek kodenya, atau minta temen bikin ruang lagi.",
  full: "Ruangnya udah penuh.",
  nolink: "Nggak bisa nyambung. Cek internet, atau coba ganti Wi-Fi ke data seluler.",
};

/** Halaman di Claude nggak boleh nyambung ke luar, jadi main bareng cuma di versi web. */
export const onlinePossible = (): boolean => !window.claude && "RTCPeerConnection" in window && "WebSocket" in window;

function qrCanvas(text: string): HTMLCanvasElement {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const k = 5;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = (n + 4) * k;
  canvas.className = "qr";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Kode QR undangan");
  const g = canvas.getContext("2d");
  if (!g) return canvas;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = "#000";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) if (qr.isDark(y, x)) g.fillRect((x + 2) * k, (y + 2) * k, k, k);
  }
  return canvas;
}

export function createLobby(ui: LobbyUi): Lobby {
  let link: Link | null = null;
  let duel: Duel | null = null;
  /** naik tiap kali sambungan lama ditinggal, biar kabar telatnya dicuekin */
  let generation = 0;
  let side: Side = "penjaga";
  let fair = true;
  let heartbeat: number | undefined;
  /** berapa kali nengok tanpa kabar dari lawan; diitung per nengok, bukan jam, biar tab yang ditidurin nggak asal nuduh */
  let quiet = 0;
  /** kode ruang yang lagi dipegang host, dan kode lama yang kepaksa diganti */
  let held: string | undefined;
  let replaced: string | undefined;

  const { node, button, overlay } = ui;

  function leave(): void {
    generation++;
    window.clearInterval(heartbeat);
    heartbeat = undefined;
    link?.close();
    link = null;
    duel = null;
  }

  const cancel = (text = "Batal"): HTMLButtonElement =>
    button("act", text, () => {
      leave();
      open();
    });

  function fail(message: string): void {
    leave();
    overlay([node("h2", "", "Yah, gagal"), node("p", "", message), button("act go", "Coba lagi", open), button("act", "Balik ke menu", ui.back)]);
  }

  function waiting(code: string): void {
    const url = new URL(location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("join", code);
    if (link?.route() === "p2p") url.searchParams.set("via", "p2p");
    const invite = url.toString();
    const share = button("act go", "Kirim link ke temen", () => {
      const copy = (): void => {
        void navigator.clipboard
          .writeText(invite)
          .then(() => (share.textContent = "Link kesalin, tinggal tempel"))
          .catch(() => (share.textContent = "Salin link di bawah ya"));
      };
      if ("share" in navigator) void navigator.share({ title: "Hantu vs Penjaga Kampung", text: `Lawan gua! Kode ruang ${code}`, url: invite }).catch(() => {});
      else copy();
    });
    overlay([
      node("h2", "", "Ruang lu"),
      ...(replaced && replaced !== code ? [node("p", "level-down", "Sambungannya sempet putus dan kodenya ganti. Kirim ulang link-nya.")] : []),
      node("p", "code", code),
      node("p", "", "Temen lu buka link-nya, scan QR, atau ketik kode itu di Main bareng."),
      qrCanvas(invite),
      share,
      node("p", "note link", invite),
      node("p", "waiting", "Nungguin temen masuk…"),
      cancel(),
    ]);
  }

  function connecting(text: string): void {
    overlay([node("h2", "", "Main bareng"), node("p", "waiting", text), cancel()]);
  }

  function dropped(): void {
    if (!duel) return;
    if (duel.started()) {
      leave();
      ui.lost("Temen lu keluar, atau sambungannya putus.");
    } else if (duel.host) host(held);
    else fail(WHY.nocode);
  }

  /** Koneksi yang mati mendadak (HP mati, aplikasi ditutup) sering nggak ngabarin: dicek sendiri. */
  function watch(): void {
    quiet = 0;
    let waited = 0;
    window.clearInterval(heartbeat);
    heartbeat = window.setInterval(() => {
      link?.send({ k: "ping" });
      if (duel && !duel.host && !duel.started()) {
        if (++waited > WELCOME_AFTER) fail(ASLEEP);
      } else if (++quiet > LOST_AFTER) dropped();
    }, PING_MS);
  }

  function hear(mine: number, event: LinkEvent): void {
    if (mine !== generation || !duel) return;
    if (event.type === "hosted") {
      held = event.code;
      waiting(event.code);
    }
    else if (event.type === "met") {
      watch();
      duel.greet();
    } else if (event.type === "data") {
      quiet = 0;
      duel.receive(event.data);
    } else if (event.type === "error") fail(WHY[event.why]);
    else dropped();
  }

  async function connect(mine: number, start: (listen: (e: LinkEvent) => void) => Promise<Link | null>): Promise<void> {
    try {
      const made = await start((event) => hear(mine, event));
      if (mine === generation) link = made;
      else made?.close();
    } catch {
      if (mine === generation) fail(WHY.nolink);
    }
  }

  function begin(start: Parameters<typeof createDuel>[1]): void {
    leave();
    const mine = generation;
    duel = createDuel(
      {
        send: (message) => link?.send(message),
        notify: (notice) => {
          if (mine === generation) ui.notice(notice);
        },
      },
      start,
    );
    ui.opened(duel);
  }

  function host(wanted?: string): void {
    replaced = wanted;
    begin({ host: true, side, rules: { fair, level: ui.level() } });
    connecting("Lagi bikin ruang…");
    const mine = generation;
    void connect(mine, (listen) => hostRoom(listen, { relay: RELAY }, wanted));
  }

  function join(text: string, via: string | null): void {
    const code = cleanCode(text);
    if (!code) return fail("Kode ruang itu 4 huruf.");
    begin({ host: false });
    connecting(`Lagi masuk ruang ${code}…`);
    const mine = generation;
    void connect(mine, (listen) => joinRoom(code, listen, { relay: RELAY }, via));
  }

  function hostForm(): void {
    const picks = node("div", "row");
    for (const s of ["penjaga", "hantu"] as const) {
      const b = button("act wide", SIDE_NAME[s], () => {
        side = s;
        hostForm();
      });
      b.setAttribute("aria-pressed", String(s === side));
      picks.append(b);
    }
    const rules = node("div", "row");
    for (const [value, label] of [[true, "Adil"], [false, "Koleksi sendiri"]] as const) {
      const b = button("act wide", label, () => {
        fair = value;
        hostForm();
      });
      b.setAttribute("aria-pressed", String(value === fair));
      rules.append(b);
    }
    overlay([
      node("h2", "", "Bikin ruang"),
      node("p", "", `Kubu lu (temen dapet ${SIDE_NAME[other(side)]}):`),
      picks,
      rules,
      node("p", "note", fair ? "Semua karakter kebuka buat dua-duanya, semua Lv 1." : "Masing-masing pake karakter yang udah dibeli dan level upgrade-nya."),
      button("act go", "Bikin ruang", () => host()),
      cancel("Balik"),
    ]);
  }

  function open(): void {
    leave();
    if (!onlinePossible()) {
      overlay([
        node("h2", "", "Main bareng"),
        node("p", "", "Halaman ini nggak boleh nyambung ke HP lain. Main bareng cuma jalan di versi web game ini."),
        button("act go", "Balik", ui.back),
      ]);
      return;
    }
    const input = node("input", "code-input");
    input.maxLength = 4;
    input.placeholder = "KODE";
    input.autocomplete = "off";
    input.setAttribute("autocapitalize", "characters");
    input.setAttribute("aria-label", "Kode ruang dari temen");
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") join(input.value, null);
    });
    const row = node("div", "row");
    row.append(input, button("act go", "Gabung", () => join(input.value, null)));
    overlay([
      node("h2", "", "Main bareng"),
      node("p", "", "Lawan temen dari HP masing-masing. Nggak perlu akun."),
      button("act gold", "Bikin ruang", hostForm),
      node("p", "", "Atau masuk ke ruang temen:"),
      row,
      node("p", "note", "Menang atau kalah di sini nggak ngubah bintang dan poin lu."),
      button("act", "Balik", () => {
        leave();
        ui.back();
      }),
    ]);
  }

  return { open, invited: (code, via) => join(code, via), leave };
}
