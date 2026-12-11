// 공유 전용 짧은 주소(12/6 David 결정, 184)
// POST { kind, dest, title, desc, img: dataURL(jpeg|png) } + 로그인 토큰 → { url } : 카드 이미지를 공개 버킷 share에 올리고 짧은 주소를 만듦(한 사람 하루 60개까지)
// 12/10 #50: 공유 시트를 열 때 피드 카드(1080x1350)로 짧은 주소를 만들어 판, 배우, 내 캐스팅 주소마다 다른 링크 미리보기
// GET ?c=코드 → X, 카카오가 읽는 미리보기(og, twitter 태그에 그 카드 이미지)와 함께 사이트의 해당 배우나 판으로 바로 이동
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const HOME = "https://castverse.app/";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const esc = (s: string) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const DEST = /^(\?[^#\s<>"'`\\]{1,300})?(#[^\s<>"'`\\]{0,240})?$/;
// 12/10 #50: 주소 뒤 물음표 값은 초대 코드와 공유 정보(r 공유자 닉네임, s 카드 종류, ro 배역, c 후보)만
const QK = new Set(["invite", "r", "s", "ro", "c"]);
const okDest = (d: string) => { const m = d.match(DEST); if (!m) return false; if (!m[1]) return true; const q = new URLSearchParams(m[1].slice(1)); for (const [k, v] of q) { if (!QK.has(k) || v.length > 60) return false; } return true; };
const code = () => { const a = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let s = ""; for (const b of crypto.getRandomValues(new Uint8Array(7))) s += a[b % a.length]; return s; };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const u = new URL(req.url);
  if (req.method === "GET") {
    const c = (u.searchParams.get("c") || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 12);
    const r = c ? await (await fetch(`${SB}/rest/v1/share_link?select=dest,title,descr,img&code=eq.${c}`, { headers: H })).json() : [];
    const x = Array.isArray(r) && r[0];
    if (!x) return Response.redirect(HOME, 302);
    fetch(`${SB}/rest/v1/rpc/share_hit`, { method: "POST", headers: H, body: JSON.stringify({ c }) }).catch(() => {});
    const to = HOME + (x.dest || "");
    const t = esc(x.title || "캐스트버스"), d = esc(x.descr || "다시 캐스팅한다면, 당신의 선택은?"), im = esc(x.img || HOME + "og2.png");
    const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${t}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta property="og:type" content="website"><meta property="og:site_name" content="캐스트버스"><meta property="og:title" content="${t}"><meta property="og:description" content="${d}">
<meta property="og:image" content="${im}"><meta property="og:image:width" content="1080"><meta property="og:image:height" content="1350"><meta property="og:url" content="${esc(u.origin + u.pathname + "?c=" + c)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${t}"><meta name="twitter:description" content="${d}"><meta name="twitter:image" content="${im}">
<meta http-equiv="refresh" content="0;url=${esc(to)}"><link rel="canonical" href="${esc(to)}">
</head><body style="background:#0d0d0f;color:#fff;font-family:sans-serif;text-align:center;padding:40px"><p><a style="color:#d9ff3f" href="${esc(to)}">캐스트버스로 이동</a></p><script>location.replace(${JSON.stringify(to)})</script></body></html>`;
    return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" } });
  }
  if (req.method !== "POST") return j({ error: "method" }, 405);
  try {
    const tok = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const me = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: SR, Authorization: `Bearer ${tok}` } });
    const user = me.ok ? await me.json() : null;
    if (!user?.id) return j({ error: "로그인이 필요해요" }, 401);
    const b = await req.json() as { kind?: string; dest?: string; title?: string; desc?: string; img?: string };
    const dest = String(b.dest || "");
    if (!okDest(dest)) return j({ error: "dest" }, 400);
    const since = new Date(Date.now() - 864e5).toISOString();
    const n = await fetch(`${SB}/rest/v1/share_link?select=code&uid=eq.${user.id}&created_at=gt.${since}`, { headers: { ...H, Prefer: "count=exact", Range: "0-0" } });
    if (+(n.headers.get("content-range") || "0/0").split("/")[1] >= 60) return j({ error: "오늘은 더 만들 수 없어요" }, 429);
    const m = String(b.img || "").match(/^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/);
    if (!m) return j({ error: "img" }, 400);
    const bytes = Uint8Array.from(atob(m[2]), (ch) => ch.charCodeAt(0));
    if (bytes.length > 3_000_000) return j({ error: "too big" }, 413);
    const c = code(), ext = m[1] === "png" ? "png" : "jpg", path = `${c}.${ext}`;
    const up = await fetch(`${SB}/storage/v1/object/share/${path}`, { method: "POST", headers: { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": `image/${m[1]}`, "Cache-Control": "31536000" }, body: bytes });
    if (!up.ok) return j({ error: "upload " + await up.text() }, 502);
    const img = `${SB}/storage/v1/object/public/share/${path}`;
    const ins = await fetch(`${SB}/rest/v1/share_link`, { method: "POST", headers: { ...H, Prefer: "return=minimal" }, body: JSON.stringify({ code: c, uid: user.id, kind: String(b.kind || "").slice(0, 20), dest, title: String(b.title || "").slice(0, 120), descr: String(b.desc || "").slice(0, 200), img }) });
    if (!ins.ok) return j({ error: await ins.text() }, 502);
    return j({ code: c, url: `${SB}/functions/v1/share?c=${c}`, img });
  } catch (e) { return j({ error: String(e) }, 500); }
});
