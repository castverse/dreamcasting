// 12/16 David: OTT 주간 톱10(한국). 넷플릭스 공식 국가별 주간 톱10 TSV(넷플릭스가 무료로 공개)에서 한국(KR) 줄만 골라 최신 주를 ott_top10에 저장.
// 파일이 커서 줄 단위로 흘려 읽음. 디즈니플러스, 애플TV+, 훌루는 공식 국가별 자료가 없어 아직 안 함. verify_jwt 끔, service role 또는 x-buddy-key만
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SRC = "https://www.netflix.com/tudum/top10/data/all-weeks-countries.tsv";
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
async function rpc(fn: string, body: unknown) {
  const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(fn + " " + r.status + " " + (await r.text()).slice(0, 200));
  return r.json();
}
Deno.serve(async (req) => {
  if (req.method !== "POST") return j({ error: "POST only" }, 405);
  const key = req.headers.get("x-buddy-key") || "", auth = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const ok = auth === SR || (key && await rpc("buddy_key_ok", { p_k: key }).catch(() => false) === true);
  if (!ok) return j({ error: "forbidden" }, 403);
  const r = await fetch(SRC, { headers: { "user-agent": "Mozilla/5.0 castverse.app" } });
  if (!r.ok || !r.body) return j({ error: "netflix " + r.status }, 502);
  const rd = r.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "", head: string[] | null = null, best = "", rows: any[] = [], lines = 0;
  const take = (line: string) => {
    if (!line) return; lines++;
    if (head && line.indexOf("\tKR\t") < 0) return;
    const c = line.split("\t");
    if (!head) { head = c.map((x) => x.trim()); return; }
    const o: Record<string, string> = {}; head.forEach((h, i) => o[h] = (c[i] || "").trim());
    if (o.country_iso2 !== "KR") return;
    const w = o.week; if (!w) return;
    if (w > best) { best = w; rows = []; }
    if (w === best) rows.push({ platform: "netflix", country: "KR", kind: /film/i.test(o.category) ? "film" : "tv", week: w, rank: +o.weekly_rank, title: o.show_title, season: o.season_title && o.season_title !== "N/A" ? o.season_title : "", weeks: o.cumulative_weeks_in_top_10 || "" });
  };
  for (;;) { const { value, done } = await rd.read(); if (done) break; buf += value; let i; while ((i = buf.indexOf("\n")) >= 0) { take(buf.slice(0, i).replace(/\r$/, "")); buf = buf.slice(i + 1); } }
  take(buf.replace(/\r$/, ""));
  const n = rows.length ? await rpc("ott_top10_put", { p: rows }) : 0;
  return j({ ok: true, week: best, put: n, lines, cols: head });
});
