/**
 * Alamat relay Cloudflare. Ini relay punya Gasspol (kode server-nya di repo
 * gasspol: cloudflare/worker.js), dipake bareng: cuma nerusin pesan per kode ruang,
 * dan cuma nerima halaman dari https://rudwikyputra.github.io. Kalau nggak nyaut,
 * atau dikosongin, dua HP nyambung langsung (WebRTC), dikenalin server umum PeerJS.
 */
export const RELAY: string = "wss://gasspol-relay.wiky-01-oke.workers.dev";
