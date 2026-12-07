// SNS 링크 미리보기(11/30): 붙인 글의 공개 미리보기 정보(og 태그)에서 글쓴이, 요약 글, 썸네일 주소를 읽어 topic_link에 저장
// 이미지는 우리 서버에 저장하지 않고 원래 SNS의 이미지 주소만 씀(그 SNS가 내리면 같이 사라짐). 글 요약은 160자까지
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
Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  const ur = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: ANON, Authorization: req.headers.get("authorization") || "" } });
  if (!ur.ok) return j({ error: "login" }, 401, h);
  const user = await ur.json();
  const b = await req.json().catch(() => ({})) as { id?: number };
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
