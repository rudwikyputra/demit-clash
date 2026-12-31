// Titik tempel barang fusion di tiap pose. Angkanya piksel gambar pose itu: x dari titik pijak (kanan positif),
// y dari bawah. Urutannya [kepala x, y, dada x, y, pinggang x, y, miring kepala (derajat, negatif = dongak)].
// Kalau gambar karakternya diganti, angka di sini ikut dicek.

type Spot7 = readonly [number, number, number, number, number, number, number];
export interface Anchors {
  /** lebar kepala, jadi patokan ukuran barang */
  head: number;
  /** per nama pose; "diam" wajib ada, pose yang nggak dititik numpang itu */
  at: Readonly<Record<string, Spot7>> & { diam: Spot7 };
}

export const ANCHORS: Partial<Record<string, Anchors>> = {
  hansip: { head: 44, at: { diam: [6, 283, -4, 212, -5, 170, 0], angkat: [98, 230, 72, 186, 62, 136, 4], pukul: [125, 193, 90, 152, 72, 116, 8], balik: [42, 232, 28, 182, 18, 132, 4], kena: [-72, 234, -52, 182, -22, 142, -35] } },
  emak: { head: 62, at: { diam: [2, 217, 4, 162, 4, 108, 0], angkat: [12, 188, 2, 138, 0, 92, 4], pukul: [45, 180, 34, 136, 20, 92, 8], balik: [-12, 195, -18, 142, -18, 100, 4], kena: [-86, 188, -58, 138, -40, 94, -30] } },
  pakrt: { head: 54, at: { diam: [-8, 238, -4, 180, -5, 112, 0], angkat: [-12, 234, 14, 175, 20, 114, -8], pukul: [55, 226, 40, 170, 22, 114, 6], balik: [-8, 240, -5, 180, -5, 114, 0], kena: [-45, 220, -22, 165, 4, 110, -30] } },
  bocah: { head: 62, at: { diam: [-2, 182, 0, 122, -4, 86, 0], angkat: [6, 152, 2, 106, 8, 72, 0], pukul: [6, 150, 4, 106, 2, 72, 0], balik: [-18, 156, -14, 106, -10, 72, 0], kena: [-18, 128, 6, 86, 12, 60, -30] } },
  jamu: { head: 52, at: { diam: [0, 248, -8, 190, -10, 140, 0], angkat: [-6, 222, -10, 170, -6, 130, -5], pukul: [12, 218, -8, 170, -8, 126, 12], balik: [-6, 226, -4, 170, -8, 126, 4], kena: [-82, 225, -64, 170, -34, 122, -30] } },
  bakso: { head: 60, at: { diam: [8, 265, 5, 192, 0, 126, 0], angkat: [30, 218, 12, 162, 0, 112, 6], pukul: [68, 208, 40, 152, 20, 106, 10], balik: [0, 228, -4, 170, -6, 112, 4], kena: [-86, 220, -60, 164, -30, 112, -30] } },
  ustaz: { head: 54, at: { diam: [-4, 248, -4, 186, 0, 122, 0], angkat: [62, 200, 42, 152, 36, 106, 6], pukul: [100, 192, 70, 142, 50, 102, 10], balik: [34, 212, 22, 156, 20, 106, 6], kena: [-54, 205, -28, 152, -10, 106, -30] } },
  silat: { head: 56, at: { diam: [-2, 255, 4, 196, 10, 142, 0], angkat: [14, 232, 6, 176, 6, 124, 3], pukul: [50, 220, 36, 166, 26, 114, 8], balik: [-22, 232, -30, 170, -30, 120, 4], kena: [-115, 228, -80, 172, -46, 126, -30] } },
  wujud_jamu_jagoan: { head: 60, at: { diam: [-6, 297, -3, 228, 0, 170, 0], angkat: [33, 215, 20, 150, 20, 115, 4], pukul: [72, 198, 59, 143, 33, 98, 10], balik: [6, 219, -7, 156, -13, 111, 4], kena: [-81, 209, -46, 150, -20, 98, -30] } },
  fusi_emak_hansip: { head: 68, at: { diam: [10, 245, -4, 180, 0, 140, 0], angkat: [-4, 222, -10, 166, -8, 126, 4], pukul: [66, 217, 32, 162, 12, 116, 10], balik: [-4, 228, -10, 166, -10, 128, 4], kena: [-90, 220, -64, 170, -46, 126, -30] } },
};
