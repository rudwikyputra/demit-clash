import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import worker, { Stats, type Env, type Storage } from "../cloudflare/worker.ts";
import { cleanName, parseHit } from "../src/online/report.ts";

const GAME = "https://rudwikyputra.github.io";
const KEY = "kunci-buat-test-saja";

function setup(key: string = KEY) {
  const db = new DatabaseSync(":memory:");
  let alarm: number | null = null;
  const storage: Storage = {
    sql: {
      exec: (query, ...bindings) => {
        const rows = db.prepare(query).all(...bindings).map((row) => ({ ...row }));
        return { toArray: () => rows };
      },
    },
    getAlarm: async () => alarm,
    setAlarm: async (at) => {
      alarm = at;
    },
  };
  const stats = new Stats({ storage }, { STATS_KEY: key });
  const env: Env = { ALLOWED_ORIGINS: GAME, STATS: { idFromName: (name) => name, get: () => stats } };
  const hit = (body: unknown, ip = "1.2.3.4", origin = GAME) =>
    worker.fetch(new Request("https://w.test/hit", { method: "POST", body: JSON.stringify(body), headers: { origin, "cf-connecting-ip": ip, "cf-ipcountry": "ID" } }), env);
  const data = (auth: string, ip = "9.9.9.9") => worker.fetch(new Request("https://w.test/data", { headers: { authorization: auth, "cf-connecting-ip": ip } }), env);
  return { db, stats, hit, data };
}

const play = { mode: "battle", name: "Wik", first: true };

test("nama ketikan pemain dirapiin dan dipotong", () => {
  assert.equal(cleanName("  Wik \n\u202E  ganteng  "), "Wik ganteng");
  assert.equal(cleanName("a".repeat(50)).length, 20);
  assert.equal(parseHit('{"mode":"curang","name":"x","first":true}'), null);
  assert.equal(parseHit("bukan json"), null);
});

test("main kecatet lengkap sama IP, negara, dan nama", async () => {
  const { hit, data } = setup();
  assert.equal((await hit(play)).status, 200);
  assert.equal((await hit({ ...play, mode: "normal", first: false })).status, 200);
  const response = await data(`Bearer ${KEY}`);
  assert.equal(response.status, 200);
  const text = await response.text();
  assert.match(text, /"key":"plays","value":2/);
  assert.match(text, /"key":"players","value":1/);
  assert.match(text, /"ip":"1\.2\.3\.4","country":"ID","plays":2/);
  assert.match(text, /"names":"Wik"/);
});

test("kiriman dari halaman lain ditolak", async () => {
  const { hit } = setup();
  assert.equal((await hit(play, "1.2.3.4", "https://lain.test")).status, 403);
});

test("satu IP dibatesin 20 catatan semenit", async () => {
  const { hit } = setup();
  for (let i = 0; i < 20; i++) assert.equal((await hit(play)).status, 200);
  assert.equal((await hit(play)).status, 429);
  assert.equal((await hit(play, "5.6.7.8")).status, 200);
});

test("data cuma kebuka pake kunci yang bener, dan nebak dibatesin", async () => {
  const { data } = setup();
  for (let i = 0; i < 10; i++) assert.equal((await data("Bearer salah")).status, 401);
  assert.equal((await data(`Bearer ${KEY}`)).status, 429);
  assert.equal((await data(`Bearer ${KEY}`, "8.8.8.8")).status, 200);
  assert.equal((await setup("").data("Bearer ")).status, 503);
});

test("catatan IP lewat 30 hari dihapus, totalnya tetep", async () => {
  const { db, stats, hit, data } = setup();
  await hit(play);
  db.prepare("UPDATE hits SET at = at - ?").run(31 * 86_400_000);
  await stats.alarm();
  const text = await (await data(`Bearer ${KEY}`)).text();
  assert.doesNotMatch(text, /1\.2\.3\.4/);
  assert.match(text, /"key":"plays","value":1/);
});
