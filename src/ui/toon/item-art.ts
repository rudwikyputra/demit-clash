// Dibikin otomatis sama pack.py dari lembar barang. Jangan diedit tangan.
import barang_akar from "./gambar/barang-akar.webp";
import barang_alkemis from "./gambar/barang-alkemis.webp";
import barang_babi from "./gambar/barang-babi.webp";
import barang_bakso from "./gambar/barang-bakso.webp";
import barang_banas from "./gambar/barang-banas.webp";
import barang_bocah from "./gambar/barang-bocah.webp";
import barang_emak from "./gambar/barang-emak.webp";
import barang_gende from "./gambar/barang-gende.webp";
import barang_hansip from "./gambar/barang-hansip.webp";
import barang_jamu from "./gambar/barang-jamu.webp";
import barang_jaring from "./gambar/barang-jaring.webp";
import barang_kappa from "./gambar/barang-kappa.webp";
import barang_kitsune from "./gambar/barang-kitsune.webp";
import barang_ksatria from "./gambar/barang-ksatria.webp";
import barang_kubur from "./gambar/barang-kubur.webp";
import barang_kunti from "./gambar/barang-kunti.webp";
import barang_mercon from "./gambar/barang-mercon.webp";
import barang_miko from "./gambar/barang-miko.webp";
import barang_ninja from "./gambar/barang-ninja.webp";
import barang_oni from "./gambar/barang-oni.webp";
import barang_pakrt from "./gambar/barang-pakrt.webp";
import barang_paku from "./gambar/barang-paku.webp";
import barang_pemanah from "./gambar/barang-pemanah.webp";
import barang_pemburu from "./gambar/barang-pemburu.webp";
import barang_penyihir from "./gambar/barang-penyihir.webp";
import barang_pisang from "./gambar/barang-pisang.webp";
import barang_pocong from "./gambar/barang-pocong.webp";
import barang_samurai from "./gambar/barang-samurai.webp";
import barang_sate from "./gambar/barang-sate.webp";
import barang_serigala from "./gambar/barang-serigala.webp";
import barang_silat from "./gambar/barang-silat.webp";
import barang_sumo from "./gambar/barang-sumo.webp";
import barang_sumur from "./gambar/barang-sumur.webp";
import barang_sundel from "./gambar/barang-sundel.webp";
import barang_tawon from "./gambar/barang-tawon.webp";
import barang_tengkorak from "./gambar/barang-tengkorak.webp";
import barang_tuyul from "./gambar/barang-tuyul.webp";
import barang_ustaz from "./gambar/barang-ustaz.webp";
import barang_vampir from "./gambar/barang-vampir.webp";
import barang_wewe from "./gambar/barang-wewe.webp";
import barang_yuki from "./gambar/barang-yuki.webp";
import barang_bahu from "./gambar/barang-bahu.webp";
import barang_pusaran from "./gambar/barang-pusaran.webp";
import barang_sayap from "./gambar/barang-sayap.webp";
import barang_zirah from "./gambar/barang-zirah.webp";

export interface ItemArt {
  url: string;
  w: number;
  h: number;
}

export const ITEMS: Partial<Record<string, ItemArt>> = {
  akar: { url: barang_akar, w: 118, h: 160 },
  alkemis: { url: barang_alkemis, w: 160, h: 72 },
  babi: { url: barang_babi, w: 144, h: 160 },
  bakso: { url: barang_bakso, w: 128, h: 160 },
  banas: { url: barang_banas, w: 160, h: 117 },
  bocah: { url: barang_bocah, w: 127, h: 160 },
  emak: { url: barang_emak, w: 160, h: 152 },
  gende: { url: barang_gende, w: 160, h: 68 },
  hansip: { url: barang_hansip, w: 160, h: 103 },
  jamu: { url: barang_jamu, w: 157, h: 160 },
  jaring: { url: barang_jaring, w: 104, h: 160 },
  kappa: { url: barang_kappa, w: 121, h: 160 },
  kitsune: { url: barang_kitsune, w: 159, h: 160 },
  ksatria: { url: barang_ksatria, w: 102, h: 160 },
  kubur: { url: barang_kubur, w: 119, h: 160 },
  kunti: { url: barang_kunti, w: 160, h: 148 },
  mercon: { url: barang_mercon, w: 131, h: 160 },
  miko: { url: barang_miko, w: 160, h: 151 },
  ninja: { url: barang_ninja, w: 160, h: 141 },
  oni: { url: barang_oni, w: 160, h: 112 },
  pakrt: { url: barang_pakrt, w: 160, h: 153 },
  paku: { url: barang_paku, w: 160, h: 133 },
  pemanah: { url: barang_pemanah, w: 143, h: 160 },
  pemburu: { url: barang_pemburu, w: 160, h: 96 },
  penyihir: { url: barang_penyihir, w: 160, h: 117 },
  pisang: { url: barang_pisang, w: 105, h: 160 },
  pocong: { url: barang_pocong, w: 150, h: 160 },
  samurai: { url: barang_samurai, w: 133, h: 160 },
  sate: { url: barang_sate, w: 160, h: 131 },
  serigala: { url: barang_serigala, w: 157, h: 160 },
  silat: { url: barang_silat, w: 156, h: 160 },
  sumo: { url: barang_sumo, w: 160, h: 152 },
  sumur: { url: barang_sumur, w: 102, h: 160 },
  sundel: { url: barang_sundel, w: 160, h: 155 },
  tawon: { url: barang_tawon, w: 101, h: 160 },
  tengkorak: { url: barang_tengkorak, w: 139, h: 160 },
  tuyul: { url: barang_tuyul, w: 160, h: 150 },
  ustaz: { url: barang_ustaz, w: 160, h: 118 },
  vampir: { url: barang_vampir, w: 156, h: 160 },
  wewe: { url: barang_wewe, w: 131, h: 160 },
  yuki: { url: barang_yuki, w: 119, h: 160 },
};
export const TIERS: Partial<Record<string, ItemArt>> = {
  bahu: { url: barang_bahu, w: 160, h: 150 },
  pusaran: { url: barang_pusaran, w: 160, h: 65 },
  sayap: { url: barang_sayap, w: 160, h: 138 },
  zirah: { url: barang_zirah, w: 130, h: 160 },
};
