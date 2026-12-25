/** Seberapa genting keadaannya sekarang, buat musiknya. */
import type { Battle } from "../../engine/battle.ts";
import type { Siege } from "../../engine/adventure/siege.ts";
import type { Energy } from "./compose.ts";

export function siegeEnergy(s: Siege): Energy {
  const alive = s.raiders.filter((r) => r.hp > 0);
  const busy = alive.length > 0 || s.queue.length > 0;
  const last = s.level.waves - 1;
  if (alive.some((r) => r.boss) || (s.warned && s.wave >= last)) return 4;
  if (s.wave > last && busy) return 4;
  // ada yang udah deket markas, atau gelombang besar lagi dateng
  if (s.warned || alive.some((r) => r.x < 1.6)) return 3;
  if (busy) return s.level.big.includes(s.wave - 1) ? 3 : 2;
  return 1;
}

/** `rest` = nyawa ronde yang tersisa di kubu yang paling kepepet. */
export function battleEnergy(b: Battle, rest: number): Energy {
  const alive = b.fighters.filter((f) => f.hp > 0);
  const least = Math.min(alive.filter((f) => f.side === "hantu").length, alive.filter((f) => f.side === "penjaga").length);
  if (least <= 1) return 4;
  return rest <= 1 || least <= 2 ? 3 : 2;
}

/** Naiknya langsung, turunnya nunggu tenang dulu, jadi musiknya nggak kedap-kedip. */
export class Calm {
  private now: Energy = 1;
  private lowSince = 0;

  settle(want: Energy, time: number, wait = 5): Energy {
    // jamnya mundur = babak baru
    if (want >= this.now || time < this.lowSince) {
      this.now = want;
      this.lowSince = time;
    } else if (time - this.lowSince >= wait) {
      this.now = want;
      this.lowSince = time;
    }
    return this.now;
  }
}
