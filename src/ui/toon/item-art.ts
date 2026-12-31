// Dibikin otomatis sama pack.py dari lembar barang. Jangan diedit tangan.
import barang_akar from "./gambar/barang-akar.webp";
import barang_bakso from "./gambar/barang-bakso.webp";
import barang_bocah from "./gambar/barang-bocah.webp";
import barang_emak from "./gambar/barang-emak.webp";
import barang_hansip from "./gambar/barang-hansip.webp";
import barang_jamu from "./gambar/barang-jamu.webp";
import barang_jaring from "./gambar/barang-jaring.webp";
import barang_kubur from "./gambar/barang-kubur.webp";
import barang_kunti from "./gambar/barang-kunti.webp";
import barang_mercon from "./gambar/barang-mercon.webp";
import barang_pakrt from "./gambar/barang-pakrt.webp";
import barang_paku from "./gambar/barang-paku.webp";
import barang_pisang from "./gambar/barang-pisang.webp";
import barang_pocong from "./gambar/barang-pocong.webp";
import barang_silat from "./gambar/barang-silat.webp";
import barang_sumur from "./gambar/barang-sumur.webp";
import barang_tawon from "./gambar/barang-tawon.webp";
import barang_ustaz from "./gambar/barang-ustaz.webp";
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
  bakso: { url: barang_bakso, w: 128, h: 160 },
  bocah: { url: barang_bocah, w: 127, h: 160 },
  emak: { url: barang_emak, w: 160, h: 152 },
  hansip: { url: barang_hansip, w: 160, h: 103 },
  jamu: { url: barang_jamu, w: 157, h: 160 },
  jaring: { url: barang_jaring, w: 104, h: 160 },
  kubur: { url: barang_kubur, w: 119, h: 160 },
  kunti: { url: barang_kunti, w: 160, h: 148 },
  mercon: { url: barang_mercon, w: 131, h: 160 },
  pakrt: { url: barang_pakrt, w: 160, h: 153 },
  paku: { url: barang_paku, w: 160, h: 133 },
  pisang: { url: barang_pisang, w: 105, h: 160 },
  pocong: { url: barang_pocong, w: 150, h: 160 },
  silat: { url: barang_silat, w: 156, h: 160 },
  sumur: { url: barang_sumur, w: 102, h: 160 },
  tawon: { url: barang_tawon, w: 101, h: 160 },
  ustaz: { url: barang_ustaz, w: 160, h: 118 },
};
export const TIERS: Partial<Record<string, ItemArt>> = {
  bahu: { url: barang_bahu, w: 160, h: 150 },
  pusaran: { url: barang_pusaran, w: 160, h: 65 },
  sayap: { url: barang_sayap, w: 160, h: 138 },
  zirah: { url: barang_zirah, w: 130, h: 160 },
};
