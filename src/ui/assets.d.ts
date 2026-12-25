/** Model karakter yang udah dipanggang (lihat tools/bake.ts). */
declare module "*.bin" {
  const bytes: Uint8Array;
  export default bytes;
}

/** File suara ikut dibungkus ke halaman sebagai base64 (lihat tools/build.mjs). */
declare module "*.mp3" {
  const base64: string;
  export default base64;
}
