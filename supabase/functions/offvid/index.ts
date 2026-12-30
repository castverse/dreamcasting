import { rateDeny } from "../_shared/rate.ts";
// 12/6 David 요청: 감상 링크(공식 스트리밍, TMDB 예고편)가 없는 판은 제작사, 방송사, OTT가 올린 공식 유튜브 영상을 찾아 사이트 안에서 재생
// POST { tid } : 그 판의 topics.work.videos가 비었으면 유튜브 검색 1회(100 단위)로 공식 채널 영상만 골라 넣음. 판마다 30일에 한 번만 검색(work.vq_at)
// 공식 채널 판정: 아래 방송사, OTT, 배급사 이름이 채널명에 있거나, 채널명에 작품명이 들어 있고 "공식/official"이 붙은 채널
// 12/6 비용 계측(187): 이 함수가 부르는 바깥 API(AI, 유튜브, X, fal)를 api_usage에 하루 단위로 기록. 관리자 화면 "비용" 탭에서 봄
const __FN = "offvid", __of = globalThis.fetch.bind(globalThis), __SBU = Deno.env.get("SUPABASE_URL")!, __SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const __svc = (u: string): { s: string; ai?: boolean; n?: number } | null => /generativelanguage\.googleapis\.com/.test(u) ? { s: "gemini", ai: true } : /api\.anthropic\.com/.test(u) ? { s: "anthropic", ai: true }
  : /googleapis\.com\/youtube\/v3\/search/.test(u) ? { s: "youtube", n: 100 } : /googleapis\.com\/youtube\//.test(u) ? { s: "youtube", n: 1 } : /api\.(x|twitter)\.com/.test(u) ? { s: "x", n: 1 } : /fal\.run|queue\.fal\.run/.test(u) ? { s: "fal", n: 1 } : null;
const __rec = (s: string, ok: boolean, i: number, o: number) => { const p = __of(`${__SBU}/rest/v1/rpc/api_use`, { method: "POST", headers: { apikey: __SRK, Authorization: `Bearer ${__SRK}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_svc: s, p_fn: __FN, p_calls: 1, p_in: i, p_out: o, p_err: ok ? 0 : 1 }) }).catch(() => {}); try { (globalThis as any).EdgeRuntime?.waitUntil?.(p); } catch (_) { /* */ } return p; };
globalThis.fetch = (async (input: any, init?: any) => { const url = String(input?.url || input); const r = await __of(input, init); try { const m = __svc(url); if (m) { if (m.ai && r.ok) r.clone().json().then((j: any) => { const g = j.usageMetadata || {}, a = j.usage || {}; __rec(m.s, true, g.promptTokenCount || a.input_tokens || 0, (g.candidatesTokenCount || 0) + (g.thoughtsTokenCount || 0) || a.output_tokens || 0); }).catch(() => __rec(m.s, true, 0, 0)); else __rec(m.s, r.ok, m.n || 1, 0); } } catch (_) { /* */ } return r; }) as typeof fetch;
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, YT = (Deno.env.get("YOUTUBE_API_KEY") || "").trim();
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const ORIGINS = [/^https:\/\/(www\.)?castverse\.app$/, /^https:\/\/pdavid97\.github\.io$/, /^http:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/, /^null$/];
const cors = (o: string | null) => ({ "Access-Control-Allow-Origin": o && ORIGINS.some((r) => r.test(o)) ? o : "https://castverse.app", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info", "Vary": "Origin" });
const OFFICIAL = /^(KBS|KBS ?Drama|KBS ?World|MBC|MBCdrama|MBC ?Drama|SBS|SBS ?Drama|SBS ?Catch|JTBC|JTBC ?Drama|tvN|tvN ?Drama|tvN ?D ENT|OCN|ENA|채널A|TV ?CHOSUN|MBN|CJ ?ENM|Studio ?Dragon|스튜디오드래곤|Netflix|넷플릭스|Netflix ?Korea|TVING|티빙|Disney ?Plus|Disney\+|디즈니\+|디즈니 ?플러스|Coupang ?Play|쿠팡플레이|wavve|웨이브|Prime ?Video|Apple ?TV|HBO|Max|Hulu|Paramount|NBC|ABC|CBS|FOX|AMC|BBC|ITV|Sony ?Pictures|Warner ?Bros|Universal ?Pictures|20th ?Century|Lionsgate|A24|쇼박스|SHOWBOX|롯데엔터테인먼트|Lotte ?Entertainment|NEW|플러스엠|Plus ?M|CJ ?ENM ?Movie|에이스메이커|바른손|키다리스튜디오|TBS|TBS ?公式|フジテレビ|日本テレビ|テレビ朝日|TBSテレビ|NHK|テレビ東京|WOWOW|東宝|TOHO|東映|松竹|iQIYI|爱奇艺|腾讯视频|Tencent ?Video|优酷|Youku|芒果TV|WeTV|Viu)(?![A-Za-z])/i;
const norm = (s: string) => s.toLowerCase().replace(/[\s:\u00b7\-\u2013\u2014'".,!?()\[\]|#]/g, "");
Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  const lim = await rateDeny(req, "offvid", h); if (lim) return lim;
  const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...h, "Content-Type": "application/json" } });
  const b = await req.json().catch(() => ({})) as { tid?: string };
  const tid = typeof b.tid === "string" ? b.tid.slice(0, 40) : "";
  if (!tid) return out({ error: "tid" }, 400);
  const r = await fetch(`${SB}/rest/v1/topics?select=id,title,work&id=eq.${encodeURIComponent(tid)}`, { headers: H });
  const t = r.ok ? (await r.json())[0] : null;
  if (!t) return out({ error: "not found" }, 404);
  const w = t.work || {};
  if ((w.videos || []).length) return out({ videos: w.videos });
  if (w.vq_at && Date.now() - Date.parse(w.vq_at) < 30 * 864e5) return out({ videos: [] });
  if (!YT) return out({ videos: [] });
  // 하루 상한: 이 함수의 유튜브 사용이 2,000 단위(검색 20회)를 넘으면 내일로 미룸(다른 함수와 무료 1만 단위를 나눠 씀)
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const ur = await fetch(`${SB}/rest/v1/api_usage?select=u_in&day=eq.${today}&svc=eq.youtube&fn=eq.offvid`, { headers: H });
  const used = ur.ok ? ((await ur.json()) as { u_in: number }[]).reduce((a, x) => a + (+x.u_in || 0), 0) : 0;
  if (used >= 2000) return out({ videos: [], later: true });
  const title = String(w.title || t.title || ""), orig = String(w.original || ""), year = String(w.year || "");
  const q = `${title}${year ? " " + year : ""} 공식 예고편`;
  const u = new URL("https://www.googleapis.com/youtube/v3/search");
  for (const [k, v] of Object.entries({ part: "snippet", q, type: "video", maxResults: "15", videoEmbeddable: "true", safeSearch: "strict", key: YT })) u.searchParams.set(k, v);
  const yr = await fetch(u); const d = yr.ok ? await yr.json() : { items: [] };
  const nt = norm(title), no = orig ? norm(orig) : "";
  const vids = ((d.items || []) as any[]).filter((x) => {
    const ch = String(x.snippet?.channelTitle || ""), tt = norm(String(x.snippet?.title || ""));
    const has = (nt.length >= 2 && tt.includes(nt)) || (no.length >= 2 && tt.includes(no));
    const off = OFFICIAL.test(ch) || ((norm(ch).includes(nt) || (no && norm(ch).includes(no))) && /공식|official|公式/i.test(ch));
    return has && off && x.id?.videoId;
  }).slice(0, 3).map((x: any) => ({ key: x.id.videoId, name: String(x.snippet.title || "").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").slice(0, 60), type: "Official", ch: String(x.snippet.channelTitle || "").slice(0, 40) }));
  const nw = { ...w, videos: vids, vq_at: new Date().toISOString() };
  await fetch(`${SB}/rest/v1/topics?id=eq.${encodeURIComponent(tid)}`, { method: "PATCH", headers: H, body: JSON.stringify({ work: nw }) });
  return out({ videos: vids });
});
