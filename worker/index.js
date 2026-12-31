// 화면 Worker. 실행되는 주소는 /c/<코드>뿐(wrangler.jsonc run_worker_first). 나머지는 예전처럼 정적 파일
// 사람은 같은 물음표 값과 #판을 그대로 들고 첫 화면으로, SNS 미리보기 로봇은 내 캐스팅 그림이 든 HTML을 받음
// 규칙: docs/rules/2026-12-31-share-link-card.md
const RPC = "https://dnzcvbidppzaogtmwamc.supabase.co/rest/v1/rpc/share_card_get";
const IMG = "https://dnzcvbidppzaogtmwamc.supabase.co/storage/v1/object/public/share/card/";
const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRuemN2YmlkcHB6YW9ndG13YW1jIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUyODgwNzgsImV4cCI6MjExMDg2NDA3OH0.yiKbCh3iuH8_GFpx-ezzbauZNOkffOe5cuIGKUQGBIE"; // 공개 키(화면과 같음)
const BOT = /bot|crawl|spider|facebookexternalhit|facebookcatalog|meta-external|threads|barcelona.*external|whatsapp|telegram|kakaotalk-scrap|slack|discord|line-poker|embedly|preview|curl|yeti/i;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
async function card(code) {
  // 공유하자마자 읽으러 오면 그림이 아직 만들어지는 중일 수 있어 조금 기다림
  for (let i = 0; i < 5; i++) {
    if (i) await new Promise((r) => setTimeout(r, 900));
    try {
      const r = await fetch(RPC, { method: "POST", headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_code: code }), signal: AbortSignal.timeout(3000) });
      const d = r.ok ? await r.json() : null;
      if (d && d.img) return d;
    } catch (_) { /* 다시 */ }
  }
  return null;
}
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    // 사진을 내려 다시 그린 그림이 한 시간 안에 바뀌도록 한 시간만 기억함(521)
    // 그림도 우리 주소로(저장소 주소는 x-robots-tag: none이 붙어 일부 SNS가 안 받을 수 있음)
    const p = u.pathname.match(/^\/c\/([0-9a-f]{16})\.png$/);
    if (p) {
      const r = await fetch(`${IMG}${p[1]}.png`, { cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": 3600, "400-599": 0 } } });
      return r.ok ? new Response(r.body, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff" } }) : Response.redirect(u.origin + "/og4.png", 302);
    }
    const m = u.pathname.match(/^\/c\/([0-9a-f]{16})\/?$/);
    if (!m) return u.pathname.startsWith("/c/") ? Response.redirect(u.origin + "/", 302) : env.ASSETS.fetch(req);
    // 사람의 브라우저: # 뒤는 브라우저가 스스로 이어 붙임
    if (req.headers.get("sec-fetch-mode") === "navigate" && !BOT.test(req.headers.get("user-agent") || "")) return new Response(null, { status: 302, headers: { Location: "/" + u.search, "Cache-Control": "no-store" } });
    const d = await card(m[1]);
    const t = esc(d ? d.title : "캐스팅은 팬이 한다. 캐스트버스"), s = esc(d ? d.descr : "드라마와 영화 속 배역에 내가 원하는 배우를 캐스팅해 보세요"), im = esc(u.origin + (d ? `/c/${m[1]}.png` : "/og4.png"));
    // 옛 브라우저와 앱 속 브라우저도 이 화면을 받을 수 있으므로 바로 옮겨 줌
    const back = JSON.stringify(d ? { r: d.rid, t: d.tid } : {}).replace(/</g, "\\u003c");
    return new Response(`<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${t}</title><meta name="robots" content="noindex"><meta name="description" content="${s}">
<meta property="og:type" content="website"><meta property="og:site_name" content="캐스트버스 CASTVERSE"><meta property="og:title" content="${t}"><meta property="og:description" content="${s}"><meta property="og:url" content="${esc(u.origin + u.pathname + u.search)}">
<meta property="og:image" content="${im}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${s}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:site" content="@castverse_app"><meta name="twitter:title" content="${t}"><meta name="twitter:description" content="${s}"><meta name="twitter:image" content="${im}">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0A0A0A;color:#fff;font:700 16px/1.5 system-ui,sans-serif}a{color:#fff}</style></head>
<body><a href="/">캐스트버스로 가기</a><script>(function(){var d=${back},q=location.search||(d.r?'?s=team&ro='+d.r:'');location.replace('/'+q+(location.hash||(d.t?'#'+encodeURIComponent(d.t):'')))})()</script></body></html>`, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": d ? "public, max-age=3600" : "no-store", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "SAMEORIGIN", "Referrer-Policy": "strict-origin-when-cross-origin" } });
  },
};
