/**
 * Penghitung main: nyimpen mode, nama, IP, dan negara di satu Durable Object.
 * IP dan nama cuma disimpen KEEP_DAYS hari; angka totalnya disimpen terus.
 * Isinya cuma bisa dibaca pake STATS_KEY. Lihat docs/statistik.md.
 */
import { parseHit } from "../src/online/report.ts";
import { PAGE } from "./page.ts";

const KEEP_DAYS = 30;
const DAY = 86_400_000;
const PER_MINUTE = 20;
const MAX_BODY = 512;
const KEY_MIN = 12;
const TRIES = 10;
const TRY_MS = 600_000;

type Row = Record<string, unknown>;

export interface Storage {
  sql: { exec(query: string, ...bindings: (string | number)[]): { toArray(): Row[] } };
  getAlarm(): Promise<number | null>;
  setAlarm(at: number): Promise<void>;
}

export interface Env {
  ALLOWED_ORIGINS?: string;
  STATS_KEY?: string;
  STATS: { idFromName(name: string): unknown; get(id: unknown): { fetch(request: Request): Promise<Response> } };
}

const reply = (status: number, body: unknown, headers: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });

async function digest(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

/** Banding dua kunci tanpa bocorin seberapa mirip lewat lama jawabnya. */
async function same(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([digest(a), digest(b)]);
  return x.reduce((diff, byte, i) => diff | (byte ^ (y[i] ?? 0)), 0) === 0;
}

export class Stats {
  private readonly storage: Storage;
  private readonly env: Pick<Env, "STATS_KEY">;
  private readonly wrong = new Map<string, { count: number; since: number }>();

  constructor(state: { storage: Storage }, env: Pick<Env, "STATS_KEY">) {
    this.storage = state.storage;
    this.env = env;
    const { sql } = this.storage;
    sql.exec("CREATE TABLE IF NOT EXISTS hits (at INTEGER, ip TEXT, country TEXT, name TEXT, mode TEXT)");
    sql.exec("CREATE INDEX IF NOT EXISTS hits_ip ON hits (ip, at)");
    sql.exec("CREATE INDEX IF NOT EXISTS hits_at ON hits (at)");
    sql.exec("CREATE TABLE IF NOT EXISTS totals (key TEXT PRIMARY KEY, value INTEGER)");
  }

  async fetch(request: Request): Promise<Response> {
    const ip = request.headers.get("x-ip") ?? "?";
    if (request.method === "POST") return this.hit(await request.text(), ip, request.headers.get("x-country") ?? "?");
    return this.read(request.headers.get("authorization") ?? "", ip);
  }

  /** dijalanin Cloudflare sehari sekali selama masih ada catatan */
  async alarm(): Promise<void> {
    this.purge();
    if (this.storage.sql.exec("SELECT 1 FROM hits LIMIT 1").toArray().length > 0) await this.storage.setAlarm(Date.now() + DAY);
  }

  private purge(): void {
    this.storage.sql.exec("DELETE FROM hits WHERE at < ?", Date.now() - KEEP_DAYS * DAY);
  }

  private add(key: string): void {
    this.storage.sql.exec("INSERT INTO totals (key, value) VALUES (?, 1) ON CONFLICT (key) DO UPDATE SET value = value + 1", key);
  }

  private async hit(body: string, ip: string, country: string): Promise<Response> {
    const hit = parseHit(body);
    if (!hit) return reply(400, { error: "bentuk" });
    const { sql } = this.storage;
    const now = Date.now();
    const [recent] = sql.exec("SELECT COUNT(*) AS n FROM hits WHERE ip = ? AND at > ?", ip, now - 60_000).toArray();
    if (Number(recent?.n) >= PER_MINUTE) return reply(429, { error: "kebanyakan" });
    sql.exec("INSERT INTO hits (at, ip, country, name, mode) VALUES (?, ?, ?, ?, ?)", now, ip, country, hit.name, hit.mode);
    this.add("plays");
    this.add(`mode:${hit.mode}`);
    if (hit.first) this.add("players");
    if ((await this.storage.getAlarm()) === null) await this.storage.setAlarm(now + DAY);
    return reply(200, { ok: true });
  }

  private async read(authorization: string, ip: string): Promise<Response> {
    const key = this.env.STATS_KEY ?? "";
    if (key.length < KEY_MIN) return reply(503, { error: `STATS_KEY belum dipasang (minimal ${KEY_MIN} karakter)` });
    const now = Date.now();
    const tries = this.wrong.get(ip);
    if (tries && now - tries.since < TRY_MS && tries.count >= TRIES) return reply(429, { error: "Kebanyakan salah, coba lagi 10 menit lagi" });
    if (!(await same(authorization, `Bearer ${key}`))) {
      this.wrong.set(ip, tries && now - tries.since < TRY_MS ? { count: tries.count + 1, since: tries.since } : { count: 1, since: now });
      return reply(401, { error: "Kunci salah" });
    }
    this.wrong.delete(ip);
    this.purge();
    const { sql } = this.storage;
    return reply(200, {
      totals: sql.exec("SELECT key, value FROM totals").toArray(),
      // tanggalnya ngikutin WIB
      days: sql.exec("SELECT date(at / 1000 + 25200, 'unixepoch') AS day, COUNT(*) AS plays, COUNT(DISTINCT ip) AS ips FROM hits GROUP BY day ORDER BY day DESC").toArray(),
      ips: sql.exec("SELECT ip, MAX(country) AS country, COUNT(*) AS plays, MAX(at) AS last, group_concat(DISTINCT NULLIF(name, '')) AS names FROM hits GROUP BY ip ORDER BY last DESC LIMIT 500").toArray(),
      recent: sql.exec("SELECT at, name, ip, country, mode FROM hits ORDER BY at DESC LIMIT 200").toArray(),
    });
  }
}

/** Negara dari Cloudflare: `request.cf.country`, atau header-nya kalau ada. */
function countryOf(request: Request): string {
  const cf: unknown = "cf" in request ? request.cf : null;
  if (typeof cf === "object" && cf !== null && "country" in cf && typeof cf.country === "string") return cf.country;
  return request.headers.get("cf-ipcountry") ?? "?";
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    const origin = request.headers.get("origin") ?? "";
    const stats = env.STATS.get(env.STATS.idFromName("semua"));
    const headers = new Headers({
      "x-ip": request.headers.get("cf-connecting-ip") ?? "?",
      "x-country": countryOf(request),
    });

    if (pathname === "/hit" && request.method === "POST") {
      // Origin gampang dipalsuin pake alat, tapi nutup halaman lain di browser
      const allowed = (env.ALLOWED_ORIGINS ?? "").split(",").map((o) => o.trim());
      if (!allowed.includes(origin)) return reply(403, { error: "bukan dari game" });
      const body = await request.text();
      if (body.length > MAX_BODY) return reply(413, { error: "kepanjangan" });
      const answer = await stats.fetch(new Request(request.url, { method: "POST", headers, body }));
      return new Response(answer.body, { status: answer.status, headers: { "access-control-allow-origin": origin, "content-type": "application/json" } });
    }
    if (pathname === "/data" && request.method === "GET") {
      headers.set("authorization", request.headers.get("authorization") ?? "");
      return stats.fetch(new Request(request.url, { headers }));
    }
    if (pathname === "/" && request.method === "GET") {
      return new Response(PAGE, {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
          "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
          "referrer-policy": "no-referrer",
          "x-robots-tag": "noindex",
        },
      });
    }
    return reply(404, { error: "nggak ada" });
  },
};
