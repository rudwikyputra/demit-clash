/**
 * Penjaga kelancaran: kalau gambarnya telat terus, ketajamannya diturunin setahap demi setahap.
 * Kalau diturunin nggak bikin lebih cepet (berarti bukan salah gambar), balik ke semula dan berhenti nyoba.
 */
const STEPS = [1, 0.82, 0.68, 0.55] as const;
const WINDOW = 40;
/** rata-rata di atas ini = kerasa patah-patah */
const SLOW = 1 / 47;
const WORTH = 0.93;

export class Pace {
  private step = 0;
  private frames = 0;
  private total = 0;
  private before = 0;
  private settled = false;

  /** pengali ketajaman gambar sekarang */
  get scale(): number {
    return STEPS[this.step] ?? 1;
  }

  /** udah nggak bisa diturunin lagi tapi masih lambat */
  spent = false;

  /** Dikasih jeda tiap gambar (detik). Balikannya true kalau ketajamannya barusan berubah. */
  feed(gap: number): boolean {
    // jeda panjang = halaman abis disembunyiin atau lagi muat, bukan lambat
    if (this.settled || gap <= 0 || gap > 0.2) return false;
    this.frames += 1;
    this.total += gap;
    if (this.frames < WINDOW) return false;
    const average = this.total / this.frames;
    this.frames = this.total = 0;
    if (this.before > 0 && average > this.before * WORTH) {
      // barusan diturunin tapi nggak ngaruh
      this.step -= 1;
      this.settled = true;
      this.spent = average > SLOW * 1.4;
      this.before = 0;
      return true;
    }
    this.before = 0;
    if (average <= SLOW) return false;
    if (this.step >= STEPS.length - 1) {
      this.settled = true;
      this.spent = true;
      return false;
    }
    this.before = average;
    this.step += 1;
    return true;
  }
}
