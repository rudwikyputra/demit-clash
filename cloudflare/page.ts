/** Halaman statistik. Semua isian pemain ditulis pake textContent, nggak pernah jadi HTML. */
export const PAGE = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Statistik Demit Clash</title>
<style>
:root{color-scheme:dark}
body{margin:0 auto;max-width:720px;padding:16px;background:#1b1238;color:#fff8ee;font:15px/1.4 system-ui,sans-serif}
h1{font-size:22px}h2{font-size:17px;margin-top:24px}
form{display:flex;gap:8px}input{flex:1;min-width:0}
input,button{font:inherit;color:inherit;background:#2a1d52;border:1px solid #f4c96b;border-radius:10px;padding:9px 12px}
.big{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px}
.big div{background:#2a1d52;border-radius:12px;padding:10px}.big b{display:block;font-size:24px}
.wrap{overflow-x:auto}
table{border-collapse:collapse;width:100%;font-size:13px}
td,th{text-align:left;padding:5px 8px;border-bottom:1px solid #3d2b6e;white-space:nowrap}
#note{color:#ffb347}
</style>
</head>
<body>
<h1>Statistik Demit Clash</h1>
<form id="form"><input id="key" type="password" placeholder="Kunci statistik" autocomplete="current-password"><button>Lihat</button></form>
<p id="note" role="status"></p>
<div id="out"></div>
<script>
const out = document.getElementById("out"), note = document.getElementById("note");
const el = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; };
const when = (ms) => new Date(ms).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
function table(title, heads, rows) {
  const t = el("table"), head = el("tr");
  head.append(...heads.map((h) => el("th", h)));
  t.append(head, ...rows.map((cells) => { const tr = el("tr"); tr.append(...cells.map((c) => el("td", c))); return tr; }));
  const wrap = el("div", undefined, "wrap");
  wrap.append(t);
  out.append(el("h2", title), wrap);
}
document.getElementById("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  out.textContent = "";
  note.textContent = "Lagi ngambil…";
  try {
    const response = await fetch("/data", { headers: { authorization: "Bearer " + document.getElementById("key").value } });
    const data = await response.json();
    if (!response.ok) { note.textContent = data.error; return; }
    note.textContent = "";
    const total = (key) => (data.totals.find((t) => t.key === key) || { value: 0 }).value;
    const big = el("div", undefined, "big");
    for (const [label, key] of [["Total main", "plays"], ["Pemain (HP)", "players"], ["Normal", "mode:normal"], ["Battle", "mode:battle"], ["Main bareng", "mode:bareng"]]) {
      const box = el("div", label);
      box.prepend(el("b", total(key)));
      big.append(box);
    }
    out.append(big);
    table("Per hari (30 hari terakhir)", ["Tanggal", "Main", "IP beda"], data.days.map((d) => [d.day, d.plays, d.ips]));
    table("Per IP", ["IP", "Negara", "Nama", "Main", "Terakhir"], data.ips.map((i) => [i.ip, i.country, i.names || "-", i.plays, when(i.last)]));
    table("200 main terakhir", ["Waktu", "Nama", "Mode", "IP", "Negara"], data.recent.map((r) => [when(r.at), r.name || "-", r.mode, r.ip, r.country]));
  } catch {
    note.textContent = "Gagal ngambil data, coba lagi.";
  }
});
</script>
</body>
</html>
`;
