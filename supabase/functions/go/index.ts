// 바깥 링크 이동 + 클릭 기록 Edge Function (JWT 검증 끔: 일반 링크로 열리기 때문. 대신 허용된 주소로만 보냄)
// GET /functions/v1/go?t=작품id&p=파트너id&k=종류&u=이동할주소&pl=노출자리id&s=브라우저id&pg=페이지(&nr=1이면 기록만)
// 허용 주소: partners.domains에 등록된 도메인, 지금 소식 원문(news_item.url), 그 작품의 공식 사이트(TMDB homepage), 주제 링크(topics.links), 이야기에 붙인 링크(forum_att, p=forum), 노출 자리(placements.url)
// partners.utm이 켜진 곳은 utm_source=castverse 등을 붙여 보냄(제작사, 플랫폼이 우리 유입을 직접 확인할 수 있게)
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const HOME = "https://castverse.app/";
const get = async (path: string) => { const r = await fetch(`${SB}/rest/v1/${path}`, { headers: H }); return r.ok ? await r.json() : []; };

Deno.serve(async (req) => {
  const q = new URL(req.url).searchParams;
  const raw = q.get("u") || "", tid = (q.get("t") || "").slice(0, 40), pid = (q.get("p") || "").slice(0, 30);
  let to: URL;
  try { to = new URL(raw); } catch { return Response.redirect(HOME, 302); }
  if (to.protocol !== "https:") return Response.redirect(HOME, 302);
  const host = to.hostname.toLowerCase();
  const [partners, topic, pls] = await Promise.all([
    get("partners?select=id,domains,utm&active=eq.true"),
    tid ? get(`topics?select=work,links&id=eq.${encodeURIComponent(tid)}`) : Promise.resolve([]),
    tid ? get(`placements?select=id,url,sponsored&or=(topic_id.eq.${encodeURIComponent(tid)},topic_id.is.null)`) : Promise.resolve([]),
  ]);
  const t = topic[0] || {};
  const hostOf = (u: string) => { try { return new URL(u).hostname.toLowerCase(); } catch { return ""; } };
  const pl = (pls as { id: number; url: string; sponsored: boolean }[]).find((x) => x.url === raw || String(x.id) === q.get("pl"));
  const byDomain = (partners as { id: string; domains: string[]; utm: boolean }[]).find((p) => (p.domains || []).includes(host));
  const ok = !!byDomain || !!pl ||
    (t.work && t.work.homepage && hostOf(t.work.homepage) === host) ||
    ((t.links || []) as { url: string }[]).some((l) => hostOf(l.url) === host);
  // 12/6: 이야기 탭 "지금 소식"에 실린 기사, 영상 원문(news_item.url)도 허용
  const okNews = !ok && (await get(`news_item?select=id&url=eq.${encodeURIComponent(raw)}&limit=1`)).length > 0;
  // 491: 이야기에 유저가 붙인 링크(글이 살아 있을 때만). 출처 표시(utm)는 붙이지 않음
  const okForum = !ok && !okNews && pid === "forum" && await fetch(`${SB}/rest/v1/rpc/forum_link_ok`, { method: "POST", headers: H, body: JSON.stringify({ p_url: raw }) }).then((r) => r.ok ? r.json() : false).catch(() => false) === true;
  if (!ok && !okNews && !okForum) return Response.redirect(HOME, 302);
  const named = (partners as { id: string; utm: boolean }[]).find((p) => p.id === pid);
  // 시청처 버튼은 TMDB 시청 페이지로 가더라도 클릭은 그 플랫폼(p) 몫으로 기록
  const partner = named || byDomain || { id: "official", utm: !okNews && !okForum };
  const utm = pid === "forum" ? false : byDomain ? byDomain.utm : partner.utm;
  if (utm && !to.searchParams.has("utm_source")) {
    to.searchParams.set("utm_source", "castverse");
    to.searchParams.set("utm_medium", pl && pl.sponsored ? "sponsored" : "referral");
    if (tid) to.searchParams.set("utm_campaign", tid);
  }
  // 기록은 click_log(532)가 맡음: 하루 상한을 넘으면 적지 않고, 같은 링크를 곧바로 다시 누른 것과 자동 프로그램은 표시만 함. 어느 쪽이든 이동은 그대로
  const ip = (req.headers.get("cf-connecting-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0] || "").trim();
  if (req.method === "GET" || req.method === "POST") await fetch(`${SB}/rest/v1/rpc/click_log`, {
    method: "POST", headers: H, signal: AbortSignal.timeout(3000),
    body: JSON.stringify({ p_ip: ip.slice(0, 60), p_ua: (req.headers.get("user-agent") || "").slice(0, 300), p: { topic_id: tid || null, partner_id: partner.id, placement_id: pl ? pl.id : null, kind: (q.get("k") || "").slice(0, 20) || null,
      url: raw.slice(0, 500), sid: (q.get("s") || "").slice(0, 40) || null, page: (q.get("pg") || "").slice(0, 40) || null, sponsored: !!(pl && pl.sponsored) } }),
  }).catch(() => {});
  // nr=1: 우리 화면 안에서 재생(유튜브 팝업)한 클릭. 기록만 하고 이동하지 않음
  if (q.get("nr") === "1") return new Response(null, { status: 204, headers: { "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } });
  return new Response(null, { status: 302, headers: { Location: to.toString(), "Cache-Control": "no-store", "Referrer-Policy": "origin" } });
});
