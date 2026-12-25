import { strict as assert } from "node:assert";
import { test } from "node:test";
import { botArmy } from "../src/engine/bot.ts";
import { champion } from "../src/engine/match.ts";
import { TICK } from "../src/engine/battle.ts";
import { cleanCode, newCode } from "../src/online/codes.ts";
import { createDuel, type Duel, type Message, type Notice, parseMessage, PROTOCOL } from "../src/online/duel.ts";

function pair(fair = true): { host: Duel; guest: Duel; deliver: () => void; notices: [Notice[], Notice[]]; wire: { to: "host" | "guest"; message: Message }[] } {
  const wire: { to: "host" | "guest"; message: Message }[] = [];
  const notices: [Notice[], Notice[]] = [[], []];
  const host = createDuel(
    { send: (message) => wire.push({ to: "guest", message }), notify: (n) => notices[0].push(n) },
    { host: true, side: "penjaga", rules: { fair, level: 1 } },
  );
  const guest = createDuel({ send: (message) => wire.push({ to: "host", message }), notify: (n) => notices[1].push(n) }, { host: false });
  const deliver = (): void => {
    for (let next = wire.shift(); next; next = wire.shift()) {
      // lewat JSON, kayak di jaringan beneran
      const data: unknown = JSON.parse(JSON.stringify(next.message));
      (next.to === "host" ? host : guest).receive(data);
    }
  };
  return { host, guest, deliver, notices, wire };
}

const kit = (side: "hantu" | "penjaga", seed: number) => ({ army: botArmy(side, seed), ranks: {}, skills: ["beku", "tameng", "meteor"] as const });

const state = (duel: Duel) => duel.battle()?.fighters.map((f) => [f.id, f.kind, f.col, f.row, Math.round(f.hp * 1000)]);

/** Mainin satu babak sampai dua HP punya pemenang; tamu sengaja telat nerima. */
function playRound(p: ReturnType<typeof pair>, seed: number): void {
  assert.ok(p.host.ready(kit("penjaga", seed)));
  assert.ok(p.guest.ready(kit("hantu", seed + 1)));
  p.deliver();
  p.deliver();
  assert.ok(p.host.battle() && p.guest.battle(), "dua-duanya mulai perang");
  for (let i = 0; i < 4000; i++) {
    p.host.advance(TICK);
    if (i % 5 === 0) p.deliver();
    p.guest.advance(TICK);
    if (i === 100) p.guest.cast("meteor", { col: 2, row: 3 });
    if (i === 140) p.host.cast("tameng", p.host.battle()?.fighters.find((f) => f.side === "penjaga" && f.hp > 0) ?? { col: 0, row: 0 });
    if (p.host.battle()?.winner) break;
  }
  for (let i = 0; i < 200; i++) {
    p.deliver();
    p.guest.advance(TICK);
  }
}

test("dua HP ngeliat perang yang sama persis, termasuk jurus dari dua kubu", () => {
  const p = pair();
  p.guest.greet();
  p.deliver();
  assert.equal(p.guest.match().player, "hantu");
  assert.equal(p.host.match().player, "penjaga");
  playRound(p, 5);
  assert.ok(p.host.battle()?.winner);
  assert.equal(p.guest.battle()?.winner, p.host.battle()?.winner);
  assert.deepEqual(state(p.guest), state(p.host));
  assert.deepEqual(p.guest.battle()?.energy, p.host.battle()?.energy);
});

test("pertandingan penuh sampai ada juara, terus main lagi kalau dua-duanya mau", () => {
  const p = pair(false);
  p.guest.greet();
  p.deliver();
  for (let round = 0; round < 12 && !champion(p.host.match()); round++) {
    playRound(p, 20 + round);
    p.host.closeRound();
    p.guest.closeRound();
    assert.deepEqual(p.guest.match().lives, p.host.match().lives);
  }
  assert.ok(champion(p.host.match()));
  assert.equal(p.host.ready(kit("penjaga", 1)), false);
  p.host.again();
  p.deliver();
  assert.equal(p.guest.wantsAgain().other, true);
  assert.ok(champion(p.host.match()), "belum diulang sebelum dua-duanya mau");
  p.guest.again();
  p.deliver();
  assert.equal(champion(p.host.match()), null);
  assert.equal(champion(p.guest.match()), null);
});

test("perang baru mulai kalau dua-duanya siap, dan susunan lawan yang nggak sah ditolak", () => {
  const p = pair();
  p.guest.greet();
  p.deliver();
  p.host.ready(kit("penjaga", 1));
  p.deliver();
  assert.equal(p.host.battle(), null);
  assert.equal(p.guest.otherReady(), true);
  // tamu kubu hantu nggak bisa ngirim pasukan penjaga
  p.host.receive({ k: "ready", round: 1, army: botArmy("penjaga", 3), ranks: {}, skills: [] });
  assert.equal(p.host.battle(), null);
});

test("jurus yang nggak dibawa lawan diabaikan", () => {
  const p = pair();
  p.guest.greet();
  p.deliver();
  p.host.ready(kit("penjaga", 1));
  p.guest.ready(kit("hantu", 2));
  p.deliver();
  p.deliver();
  for (let i = 0; i < 100; i++) p.host.advance(TICK);
  const energy = p.host.battle()?.energy.hantu;
  p.host.receive({ k: "cast", skill: "api", cell: { col: 2, row: 3 } });
  assert.equal(p.host.battle()?.energy.hantu, energy);
});

test("versi beda dikasih tau, pesan ngawur dibuang", () => {
  const p = pair();
  p.host.receive({ k: "hello", v: PROTOCOL + 1 });
  assert.deepEqual(p.notices[0], ["version"]);
  assert.equal(p.host.started(), false);
  for (const junk of [null, 5, "halo", {}, { k: "fight" }, { k: "run", round: 1, to: -1, casts: [], winner: null }, { k: "cast", skill: "x", cell: {} }]) {
    assert.equal(parseMessage(junk), null);
  }
});

test("kode ruang: 4 huruf tanpa I dan O", () => {
  for (let i = 0; i < 50; i++) assert.match(newCode(), /^[A-HJ-NP-Z]{4}$/);
  assert.equal(cleanCode(" ab cd "), "ABCD");
  assert.equal(cleanCode("ABIO"), null);
  assert.equal(cleanCode("ABC"), null);
});

test("ajakan main lagi yang nyampe duluan nggak ilang", () => {
  const p = pair();
  p.guest.greet();
  p.deliver();
  for (let round = 0; round < 12 && !champion(p.host.match()); round++) {
    playRound(p, 20 + round);
    p.host.closeRound();
    // tamu belum kelar animasinya di babak terakhir
    if (!champion(p.host.match())) p.guest.closeRound();
  }
  assert.ok(champion(p.host.match()));
  assert.equal(champion(p.guest.match()), null);
  p.host.again();
  p.deliver();
  p.guest.closeRound();
  assert.equal(p.guest.wantsAgain().other, true);
  p.guest.again();
  p.deliver();
  assert.equal(champion(p.host.match()), null);
  assert.equal(champion(p.guest.match()), null);
});

test("jurus tamu: bidaknya diikutin, nggak bisa dobel, dan ditolaknya dikabarin", () => {
  const p = pair();
  p.guest.greet();
  p.deliver();
  p.host.ready(kit("penjaga", 1));
  p.guest.ready(kit("hantu", 2));
  p.deliver();
  p.deliver();
  for (let i = 0; i < 100; i++) p.host.advance(TICK);
  p.deliver();
  for (let i = 0; i < 100; i++) p.guest.advance(TICK);
  const mine = p.guest.battle()?.fighters.find((f) => f.side === "hantu" && f.hp > 0);
  assert.ok(mine);
  assert.ok(p.guest.cast("tameng", mine));
  assert.equal(p.guest.casting(), true);
  assert.equal(p.guest.cast("tameng", mine), false, "yang pertama belum nyampe");
  p.deliver();
  p.deliver();
  assert.equal(p.guest.casting(), false);
  assert.ok((p.host.battle()?.fighters.find((f) => f.id === mine.id)?.shield ?? 0) > 0);
  // sasaran yang udah nggak sah dikabarin balik
  p.host.receive({ k: "cast", skill: "tameng", cell: { col: 0, row: 5 }, target: null });
  assert.equal(p.wire.at(-1)?.message.k, "nocast");
});
