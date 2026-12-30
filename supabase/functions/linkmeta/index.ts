import { rateDeny } from "../_shared/rate.ts";
// SNS 링크 미리보기(11/30): 붙인 글의 공개 미리보기 정보(og 태그)에서 글쓴이, 요약 글, 썸네일 주소를 읽어 topic_link에 저장
// 이미지는 우리 서버에 저장하지 않고 원래 SNS의 이미지 주소만 씀(그 SNS가 내리면 같이 사라짐). 글 요약은 160자까지
// POST { att } 이야기 포럼에 붙인 링크(forum_att, 491): 올린 본인만. 공개 https 주소만 따라가고, 썸네일은 유튜브만(다른 곳 그림은 가져오지 않음)
// POST { id } (로그인 사용자 JWT). 붙인 본인은 바로, 다른 사람은 미리보기가 48시간 지났을 때만 다시 읽음(SNS 이미지 주소가 며칠 뒤 만료되기 때문)
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const ORIGINS = [/^https:\/\/(www\.)?castverse\.app$/, /^https:\/\/pdavid97\.github\.io$/, /^http:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/];
const cors = (o: string | null) => ({ "Access-Control-Allow-Origin": o && ORIGINS.some((r) => r.test(o)) ? o : "https://castverse.app", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info", "Vary": "Origin" });
const j = (o: unknown, s: number, h: Record<string, string>) => new Response(JSON.stringify(o), { status: s, headers: { ...h, "Content-Type": "application/json" } });
const ent = (s: string) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&#x27;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));
function meta(html: string, k: string) {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${k}["'][^>]*>`, "i"); const m = html.match(re); if (!m) return "";
  const c = m[0].match(/content=["']([^"']*)["']/i); return c ? ent(c[1]).trim() : "";
}
const okHost = (x: URL) => x.protocol === "https:" && !x.username && !x.password && (x.port === "" || x.port === "443") && x.hostname.includes(".")
  && !/^(localhost|\d+(\.\d+){3}|\[.*\]|.*\.(localhost|internal|local|lan|home|corp|intranet|arpa))$/i.test(x.hostname) && !/^[0-9a-f:]+$/i.test(x.hostname);
// 넘어가는 주소마다 공개 주소인지 다시 보고(최대 3번), 이름이 안쪽 주소로 풀리면 열지 않음. 6초, 400KB까지만
async function pub(u: URL) {
  if (!okHost(u)) return false;
  for (const t of ["A", "AAAA"] as const) {
    const l = await Deno.resolveDns(u.hostname, t).catch(() => [] as string[]);
    if (l.some((ip) => /^(0|10|127)\.|^169\.254\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|^::1?$|^f[cd]|^fe80|^::ffff:/i.test(ip))) return false;
  }
  return true;
}
async function safeHtml(raw: string) {
  let u = new URL(raw); const sig = AbortSignal.timeout(6000);
  for (let hop = 0; hop <= 3; hop++) {
    if (!await pub(u)) return "";
    const r = await fetch(u, { signal: sig, redirect: "manual", headers: { "User-Agent": "Mozilla/5.0 (compatible; CastverseBot/1.0; +https://castverse.app)", "Accept-Language": "ko-KR,ko;q=0.9" } });
    const loc = r.headers.get("location");
    if (r.status >= 300 && r.status < 400 && loc) { r.body?.cancel().catch(() => {}); u = new URL(loc, u); continue; }
    if (!r.ok || !/html/i.test(r.headers.get("content-type") || "")) { r.body?.cancel().catch(() => {}); return ""; }
    const cs = (/charset=([\w-]+)/i.exec(r.headers.get("content-type") || "") || [])[1] || "utf-8";
    const rd = r.body!.getReader(), bufs: Uint8Array[] = []; let n = 0;
    while (n < 400000) { const { done, value } = await rd.read(); if (done) break; bufs.push(value); n += value.length; }
    rd.cancel().catch(() => {});
    const all = new Uint8Array(n); let o = 0; for (const b of bufs) { all.set(b, o); o += b.length; }
    let t = new TextDecoder("utf-8").decode(all); const mc = /utf-?8/i.test(cs) ? (/<meta[^>]+charset=["']?([\w-]+)/i.exec(t) || [])[1] || cs : cs;
    if (!/utf-?8/i.test(mc)) try { t = new TextDecoder(mc).decode(all); } catch { /* 모르는 글자 묶음이면 그대로 */ }
    return t;
  }
  return "";
}
async function attMeta(id: number, uid: string) {
  const l = (await (await fetch(`${SB}/rest/v1/forum_att?id=eq.${id}&kind=eq.link&select=id,user_id,url,meta_at`, { headers: H })).json())?.[0];
  if (!l || l.user_id !== uid) return { error: "none" };
  if (l.meta_at) return { ok: true, cached: true };
  const host = new URL(l.url).hostname.replace(/^www\.|^m\./, ""); let title = "", desc = "", img = "";
  if (/^(youtube\.com|youtu\.be)$/.test(host)) {
    const o = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(l.url)}`, { signal: AbortSignal.timeout(6000) }).then((r) => r.ok ? r.json() : null).catch(() => null);
    if (o) { title = o.title || ""; desc = o.author_name || ""; img = /^https:\/\/i\.ytimg\.com\//.test(o.thumbnail_url || "") ? o.thumbnail_url : ""; }
  } else {
    const h = await safeHtml(l.url).catch(() => "");
    title = meta(h, "og:title") || ent((/<title[^>]*>([^<]+)/i.exec(h) || [])[1] || "").trim(); desc = meta(h, "og:description") || meta(h, "description");
  }
  const cut = (t: string, n: number) => t.replace(/\s+/g, " ").trim().slice(0, n) || null;
  const body = { title: cut(title, 120), summary: cut(desc, 160), thumb: img || null, meta_at: new Date().toISOString() };
  await fetch(`${SB}/rest/v1/forum_att?id=eq.${l.id}`, { method: "PATCH", headers: { ...H, Prefer: "return=minimal" }, body: JSON.stringify(body) });
  return { ok: true, ...body };
}
Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  const lim = await rateDeny(req, "linkmeta", h); if (lim) return lim;
  const ur = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: ANON, Authorization: req.headers.get("authorization") || "" } });
  if (!ur.ok) return j({ error: "login" }, 401, h);
  const user = await ur.json();
  const b = await req.json().catch(() => ({})) as { id?: number; att?: number };
  if (b.att) return j(await attMeta(Number(b.att) || 0, user.id), 200, h);
  const rows = await (await fetch(`${SB}/rest/v1/topic_link?id=eq.${Number(b.id)}&select=id,user_id,url,host,meta_at`, { headers: H })).json();
  const l = rows?.[0]; if (!l) return j({ error: "none" }, 404, h);
  const age = l.meta_at ? Date.now() - new Date(l.meta_at).getTime() : Infinity;
  if (age < (l.user_id === user.id ? 10 * 60e3 : 48 * 3600e3)) return j({ ok: true, cached: true }, 200, h);
  let html = "";
  try {
    const r = await fetch(l.url, { headers: { "User-Agent": "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)", "Accept-Language": "ko-KR,ko;q=0.9" }, redirect: "follow" });
    if (r.ok) html = (await r.text()).slice(0, 400000);
  } catch { /* 못 읽으면 빈 미리보기 */ }
  let title = meta(html, "og:title"), desc = meta(html, "og:description") || meta(html, "description"), img = meta(html, "og:image");
  if (l.host === "youtube" && !title) {
    const o = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(l.url)}`).then((r) => r.ok ? r.json() : null).catch(() => null);
    if (o) { title = o.author_name || ""; desc = o.title || ""; img = o.thumbnail_url || ""; }
  }
  // Threads, 인스타그램 제목 "Threads의 이름(@아이디)님" 꼴을 "이름 @아이디"로 정리
  title = title.replace(/^(Threads|Instagram)의\s*/, "").replace(/\((@[^)]+)\)님?\s*$/, " $1").replace(/님$/, "").trim();
  const okImg = /^https:\/\//.test(img) ? img.slice(0, 1000) : null;
  const body = { title: title.slice(0, 120) || null, summary: desc.replace(/\s+/g, " ").slice(0, 160) || null, thumb: okImg, meta_at: new Date().toISOString() };
  await fetch(`${SB}/rest/v1/topic_link?id=eq.${l.id}`, { method: "PATCH", headers: { ...H, Prefer: "return=minimal" }, body: JSON.stringify(body) });
  return j({ ok: true, ...body }, 200, h);
});
