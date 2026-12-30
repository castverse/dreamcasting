import { rateDeny } from "../_shared/rate.ts";
// 배우 화력 시세판의 외부 뉴스: 배우 이름으로 Google News RSS(최근 14일)를 찾아 fire_event(kind news)에 넣음
// 요청이 올 때만 동작하고 배우마다 12시간 캐시(fire_news_at). 예약 작업 없음
// POST { pids: [1217, 94] } 최대 5명
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const rest = (p: string, i: RequestInit = {}) => fetch(`${SB}/rest/v1/${p}`, { ...i, headers: { ...H, ...(i.headers || {}) } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Content-Type": "application/json" };
const dec = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
const CTX = "(드라마 OR 영화 OR 캐스팅 OR 출연 OR 배우)";
async function news(q: string) {
  const u = `https://news.google.com/rss/search?q=${encodeURIComponent(q + " when:14d")}&hl=ko&gl=KR&ceid=KR:ko`;
  try {
    const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 dreamcasting" } }); if (!r.ok) return [];
    const x = await r.text();
    const tag = (blk: string, t: string) => { const a = blk.indexOf(`<${t}`); if (a < 0) return ""; const b = blk.indexOf(">", a); const c = blk.indexOf(`</${t}>`, b); return c < 0 ? "" : dec(blk.slice(b + 1, c)); };
    const items: { t: string; u: string; s: string; d: string }[] = []; let i = 0;
    while (items.length < 30) { const a = x.indexOf("<item>", i); if (a < 0) break; const b = x.indexOf("</item>", a); if (b < 0) break; const blk = x.slice(a, b); items.push({ t: tag(blk, "title"), u: tag(blk, "link"), s: tag(blk, "source"), d: tag(blk, "pubDate") }); i = b + 7; }
    return items;
  } catch { return []; }
}
const kst = (d: string) => { const t = new Date(d); if (isNaN(+t)) return null; return new Date(+t + 9 * 3600e3).toISOString().slice(0, 10); };
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const lim = await rateDeny(req, "firenews", cors); if (lim) return lim;
  const b = await req.json().catch(() => ({})) as { pids?: number[] };
  const pids = [...new Set((Array.isArray(b.pids) ? b.pids : []).map(Number).filter((x) => Number.isInteger(x) && x > 0))].slice(0, 5);
  if (!pids.length) return new Response(JSON.stringify({ error: "pids" }), { status: 400, headers: cors });
  const since = new Date(Date.now() - 12 * 3600e3).toISOString();
  const fresh = await (await rest(`fire_news_at?select=person_id&person_id=in.(${pids.join(",")})&at=gt.${since}`)).json().catch(() => []) as { person_id: number }[];
  const skip = new Set(fresh.map((x) => x.person_id)), todo = pids.filter((p) => !skip.has(p));
  if (!todo.length) return new Response(JSON.stringify({ added: 0, cached: pids.length }), { headers: cors });
  const ppl = await (await rest(`people?select=id,name,aliases&id=in.(${todo.join(",")})`)).json().catch(() => []) as { id: number; name: string; aliases: string[] | null }[];
  let added = 0;
  for (const p of ppl) {
    const names = [p.name, ...((p.aliases || []).filter((a) => /[가-힣]/.test(a)))].slice(0, 2);
    const items = (await news(`"${names[0]}" ${CTX}`)).filter((it) => names.some((n) => it.t.includes(n)));
    const rows = items.slice(0, 8).map((it) => {
      const src = it.s || ""; const t = src && it.t.endsWith(" - " + src) ? it.t.slice(0, -(src.length + 3)) : it.t;
      return { person_id: p.id, day: kst(it.d), kind: "news", title: t.slice(0, 160), url: it.u, src: src.slice(0, 60), detail: {} };
    }).filter((r) => r.day && /^https:\/\//.test(r.url));
    if (rows.length) { const r = await rest("fire_event?on_conflict=person_id,day,kind,title", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify(rows) }); if (r.ok) added += rows.length; }
    await rest("fire_news_at?on_conflict=person_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify([{ person_id: p.id, at: new Date().toISOString() }]) });
  }
  return new Response(JSON.stringify({ added, fetched: ppl.length }), { headers: cors });
});
