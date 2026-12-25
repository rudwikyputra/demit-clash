/**
 * Sambungan dua HP. Jalurnya dipilih waktu ruang dibuat atau dimasuki, kayak di
 * Gasspol: relay Cloudflare kalau alamatnya diisi dan nyaut, kalau nggak langsung
 * antar HP (WebRTC lewat PeerJS).
 */
import { Peer, type DataConnection, type PeerOptions } from "peerjs";
import { cleanCode, newCode } from "./codes.ts";

export type Why = "nocode" | "full" | "nolink";

export type LinkEvent =
  | { type: "hosted"; code: string }
  /** lawannya udah nyambung */
  | { type: "met" }
  /** lawannya keluar atau sambungan putus */
  | { type: "gone" }
  | { type: "data"; data: unknown }
  | { type: "error"; why: Why };

export type Route = "relay" | "p2p";

export interface Link {
  route(): Route;
  send(data: unknown): void;
  close(): void;
}

type Listener = (event: LinkEvent) => void;

export interface Options {
  relay: string;
  /** buat test: PeerJS diarahin ke broker sendiri */
  peer?: PeerOptions;
}

const KNOCK_MS = 5000;
const PEER_MS = 15000;
const PREFIX = "hantu-kampung-";

interface Wire {
  t: string;
  d: unknown;
  why: unknown;
  /** nomor tamu di relay: "id" waktu masuk atau keluar, "from" di tiap pesan */
  who: number | null;
}

function read(data: unknown): Wire | null {
  if (typeof data !== "string") return null;
  try {
    const value: unknown = JSON.parse(data);
    if (typeof value !== "object" || value === null || !("t" in value) || typeof value.t !== "string") return null;
    const who = "id" in value ? value.id : "from" in value ? value.from : null;
    return { t: value.t, d: "d" in value ? value.d : null, why: "why" in value ? value.why : null, who: typeof who === "number" ? who : null };
  } catch {
    return null;
  }
}

interface Knock {
  ws: WebSocket;
  answer: Wire;
}

/** Satu percobaan ke ruang relay: jawaban pertamanya, atau null kalau nggak nyaut. */
function knock(relay: string, code: string, hello: "host" | "join"): Promise<Knock | null> {
  return new Promise((resolve) => {
    let ws: WebSocket;
    try {
      ws = new WebSocket(`${relay.replace(/\/$/, "").replace(/^http/, "ws")}/ws/${code}`);
    } catch {
      return resolve(null);
    }
    let done = false;
    const answer = (value: Knock | null): void => {
      if (done) return;
      done = true;
      clearTimeout(slow);
      if (!value) ws.close();
      resolve(value);
    };
    const slow = setTimeout(() => answer(null), KNOCK_MS);
    ws.onopen = () => ws.send(JSON.stringify(hello === "join" ? { t: hello, code } : { t: hello }));
    ws.onmessage = (event) => {
      const message = read(event.data);
      if (message) answer({ ws, answer: message });
    };
    ws.onerror = () => answer(null);
    ws.onclose = () => answer(null);
  });
}

const isFull = (data: unknown): boolean => typeof data === "object" && data !== null && "full" in data;
const isHello = (data: unknown): boolean => typeof data === "object" && data !== null && "k" in data && data.k === "hello";

function relayLink(ws: WebSocket, listen: Listener, hosting: boolean): Link {
  let closed = false;
  // relay-nya bisa nampung lebih dari dua; host cuma ngeladenin tamu pertama
  // tamunya baru dipilih waktu dia nyapa beneran, jadi HP nyasar nggak bisa nempatin kursi
  let partner: number | null = null;
  ws.onmessage = (event) => {
    const message = read(event.data);
    if (!message || closed) return;
    const stranger = hosting && message.who !== partner;
    if (message.t === "msg") {
      if (stranger && isHello(message.d)) {
        if (partner === null) {
          partner = message.who;
          listen({ type: "met" });
          listen({ type: "data", data: message.d });
        } else ws.send(JSON.stringify({ t: "msg", to: message.who, d: { full: true } }));
      } else if (!stranger) {
        if (isFull(message.d)) listen({ type: "error", why: "full" });
        else listen({ type: "data", data: message.d });
      }
    } else if (message.t === "closed" || (message.t === "left" && hosting && partner !== null && message.who === partner)) listen({ type: "gone" });
  };
  ws.onclose = () => {
    if (!closed) listen({ type: "gone" });
  };
  return {
    route: () => "relay",
    send(data) {
      if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ t: "msg", d: data, ...(partner === null ? {} : { to: partner }) }));
    },
    close() {
      closed = true;
      ws.close();
    },
  };
}

function peerLink(listen: Listener, options: Options, start: { host: true; wanted?: string } | { host: false; code: string }): Link {
  let peer: Peer | null = null;
  let other: DataConnection | null = null;
  let closed = false;
  let slow: ReturnType<typeof setTimeout> | undefined;

  const fail = (why: Why): void => {
    if (closed) return;
    close();
    listen({ type: "error", why });
  };
  const close = (): void => {
    closed = true;
    clearTimeout(slow);
    globalThis.removeEventListener?.("pagehide", bye);
    peer?.destroy();
  };
  const use = (connection: DataConnection): void => {
    connection.on("data", (data) => {
      if (closed) return;
      if (isFull(data)) return fail("full");
      listen({ type: "data", data });
    });
    connection.on("close", () => {
      if (!closed && other === connection) {
        other = null;
        listen({ type: "gone" });
      }
    });
  };
  const open = (id: string | null): Peer => (id === null ? new Peer(options.peer ?? {}) : new Peer(id, options.peer ?? {}));

  function host(tries: number, code = newCode()): void {
    const me = open(PREFIX + code);
    peer = me;
    let opened = false;
    clearTimeout(slow);
    slow = setTimeout(() => fail("nolink"), PEER_MS);
    me.on("open", () => {
      clearTimeout(slow);
      if (!opened && !closed) listen({ type: "hosted", code });
      opened = true;
    });
    me.on("error", (error) => {
      if (opened || closed) return;
      if (error.type === "unavailable-id" && tries > 1) {
        me.destroy();
        host(tries - 1);
      } else fail("nolink");
    });
    // broker-nya mutusin: minta diterima lagi buat yang baru mau masuk
    me.on("disconnected", () =>
      setTimeout(() => {
        if (!closed && !me.destroyed) me.reconnect();
      }, 2000),
    );
    me.on("connection", (connection) => {
      connection.on("open", () => {
        if (other) {
          void connection.send({ full: true });
          setTimeout(() => connection.close(), 500);
          return;
        }
        other = connection;
        use(connection);
        listen({ type: "met" });
      });
    });
  }

  function join(code: string): void {
    const me = open(null);
    peer = me;
    slow = setTimeout(() => fail("nolink"), PEER_MS);
    me.on("open", () => {
      const connection = me.connect(PREFIX + code, { reliable: true, serialization: "json" });
      other = connection;
      use(connection);
      connection.on("open", () => {
        clearTimeout(slow);
        listen({ type: "met" });
      });
    });
    me.on("error", (error) => {
      if (other?.open) return;
      fail(error.type === "peer-unavailable" ? "nocode" : "nolink");
    });
  }

  // halaman ditutup atau dimuat ulang: pamit, biar lawan langsung tau
  const bye = (): void => peer?.destroy();
  globalThis.addEventListener?.("pagehide", bye);

  if (start.host) host(5, start.wanted);
  else join(start.code);
  return {
    route: () => "p2p",
    send(data) {
      if (other?.open) void other.send(data);
    },
    close,
  };
}

/** socket lama kadang masih megang kodenya sebentar */
const RETAKE = 4;
const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Bikin ruang. Kodenya dateng lewat event "hosted". `wanted` = kode sebelumnya,
 * dicoba dulu biar link yang udah dikirim tetep bisa dipake.
 */
export async function hostRoom(listen: Listener, options: Options, wanted?: string): Promise<Link> {
  if (options.relay) {
    for (let i = 0; i < RETAKE + 3; i++) {
      const again = wanted !== undefined && i < RETAKE;
      const code = again ? wanted : newCode();
      const found = await knock(options.relay, code, "host");
      if (found?.answer.t === "hosted") {
        const link = relayLink(found.ws, listen, true);
        // dikabarin belakangan, biar pemanggilnya udah megang link-nya
        setTimeout(() => listen({ type: "hosted", code }), 0);
        return link;
      }
      found?.ws.close();
      if (found?.answer.why !== "taken") break;
      if (again) await pause(1500);
    }
  }
  return peerLink(listen, options, { host: true, ...(wanted === undefined ? {} : { wanted }) });
}

/** Masuk ruang temen. `via` diisi "p2p" kalau link undangannya bilang ruangnya langsung. */
export async function joinRoom(text: string, listen: Listener, options: Options, via: string | null = null): Promise<Link | null> {
  const code = cleanCode(text);
  if (!code) {
    listen({ type: "error", why: "nocode" });
    return null;
  }
  // relay-nya jalan tapi nggak punya kode itu
  let missing = false;
  if (options.relay && via !== "p2p") {
    const found = await knock(options.relay, code, "join");
    if (found?.answer.t === "joined") {
      const link = relayLink(found.ws, listen, false);
      setTimeout(() => listen({ type: "met" }), 0);
      return link;
    }
    found?.ws.close();
    missing = found?.answer.why === "nocode";
    if (found?.answer.why === "full") {
      listen({ type: "error", why: "full" });
      return null;
    }
  }
  // bisa jadi ruangnya dibikin lewat jalur langsung; kalau gagal juga, ya emang kodenya nggak ada
  const report: Listener = (event) => listen(missing && event.type === "error" ? { type: "error", why: "nocode" } : event);
  return peerLink(report, options, { host: false, code });
}
