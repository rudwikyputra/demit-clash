/** File suara ikut dibungkus ke halaman sebagai base64 (lihat tools/build.mjs). */
declare module "*.mp3" {
  const base64: string;
  export default base64;
}
