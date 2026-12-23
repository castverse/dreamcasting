// 바깥 화제 모니터링 Edge Function (142_ext_watch). 열린 판마다 바깥 영상과 글을 찾아 운영자 검수 대기열(ext_cand)에 올림
// 출처: 유튜브(공식 API, 비밀값 YOUTUBE_API_KEY), 레딧(공개 검색, 원 게시물이 유튜브/X/인스타/틱톡인 것만),
//       검색 API(비밀값 BRAVE_API_KEY가 있을 때만: X, 인스타그램, 틱톡, Threads, 국내외 커뮤니티의 공개 글)
// 원칙: 원작자 게시물 주소만 후보로. 파일 직링크는 버림. 이미지와 영상은 저장하지 않음(썸네일은 원래 주소)
// 할당량: 유튜브 search 1회 100 단위. 기본 하루 16회(약 1,700 단위). yt 함수가 하루 약 7,600 단위를 씀(무료 1만)
// 거르기(12/23 David, docs/watch-rules.md): 1차 규칙(rules.ts) → unchecked로 저장 → 2차 AI 판정(judge.ts) → 맞으면 pending(검수 대기), 아니면 rejected(이유와 함께). AI가 답하지 못하면 unchecked에 남아 다음 실행에서 다시
// service role 또는 x-buddy-key만. POST {} 모으고 판정, { yq: 8, n: 10 } 조절, { dry: true } 저장 없이 모으기만, { judge: true } 밀린 판정만,
//   { audit: "approved|rejected|pending|unchecked", after: id, n: 60 } 저장 없이 새 기준 판정만 보기
import { prefilter, secs, type Meta, type Topic, type Pre } from "./rules.ts";
import { judge, type Ctx, type Item, type Out } from "./judge.ts";
const __FN = "watch", __of = globalThis.fetch.bind(globalThis), __SBU = Deno.env.get("SUPABASE_URL")!, __SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
// 비용 계측(187): AI와 유튜브 호출을 api_usage에
// deno-lint-ignore no-explicit-any
const __rec = (s: string, ok: boolean, n: number, i: number, o: number) => { const p = __of(`${__SBU}/rest/v1/rpc/api_use`, { method: "POST", headers: { apikey: __SRK, Authorization: `Bearer ${__SRK}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_svc: s, p_fn: __FN, p_calls: 1, p_in: i || n, p_out: o, p_err: ok ? 0 : 1 }) }).catch(() => {}); try { (globalThis as any).EdgeRuntime?.waitUntil?.(p); } catch (_) { /* */ } };
// deno-lint-ignore no-explicit-any
globalThis.fetch = (async (input: any, init?: any) => { const u = String(input?.url || input), r = await __of(input, init);
  const ai = /generativelanguage\.googleapis\.com/.test(u) ? "gemini" : /api\.anthropic\.com/.test(u) ? "anthropic" : "";
  // deno-lint-ignore no-explicit-any
  if (ai && r.ok) r.clone().json().then((x: any) => __rec(ai, true, 0, x.usageMetadata?.promptTokenCount || x.usage?.input_tokens || 0, x.usageMetadata?.candidatesTokenCount || x.usage?.output_tokens || 0)).catch(() => {});
  else if (ai) __rec(ai, false, 0, 0, 0); else if (/googleapis\.com\/youtube\/v3\//.test(u)) __rec("youtube", r.ok, /\/search/.test(u) ? 100 : 1, 0, 0);
  return r; }) as typeof fetch;
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const YT = (Deno.env.get("YOUTUBE_API_KEY") || "").trim(), BRAVE = (Deno.env.get("BRAVE_API_KEY") || "").trim();
// 무료 검색 출처(키가 있을 때만 켜짐): Tavily(해외 SNS, 커뮤니티), 카카오 다음 검색(국내 웹문서, 동영상), 네이버 API 허브(카페글, 웹문서)
const TAV = (Deno.env.get("TAVILY_API_KEY") || "").trim(), KAKAO = (Deno.env.get("KAKAO_REST_KEY") || "").trim();
const NVID = (Deno.env.get("NAVER_HUB_KEY_ID") || "").trim(), NVKEY = (Deno.env.get("NAVER_HUB_KEY") || "").trim();
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const norm = (s: string) => s.toLowerCase().replace(/grand\s*theft\s*auto/g, "gta").replace(/\bvi\b/g, "6").replace(/[\s:\u00b7\-\u2013\u2014'".,!?()\[\]|#]/g, "");
const AI = /\b(ai|a\.i\.)\b|인공지능|생성형|sora|veo|kling|runway|midjourney|hailuo|pika|seedance/i;
const HOT = /live\s*action|실사화|실사판|fan\s*cast|팬\s*캐스팅|가상\s*캐스팅|trailer|트레일러|casting|캐스팅|concept/i;
const COMM: Record<string, string> = { "theqoo.net": "더쿠", "ruliweb.com": "루리웹", "dcinside.com": "디시인사이드", "fmkorea.com": "에펨코리아", "instiz.net": "인스티즈",
  "clien.net": "클리앙", "inven.co.kr": "인벤", "natepann.com": "네이트판", "reddit.com": "레딧", "resetera.com": "ResetEra", "9gag.com": "9GAG",
  "cafe.naver.com": "네이버 카페", "cafe.daum.net": "다음 카페", "pann.nate.com": "네이트판", "bbs.ruliweb.com": "루리웹", "gall.dcinside.com": "디시인사이드" };
const DOMS = ["x.com", "instagram.com", "tiktok.com", "threads.net", "youtube.com", "reddit.com", "theqoo.net", "ruliweb.com", "dcinside.com", "fmkorea.com", "instiz.net", "pann.nate.com", "clien.net", "inven.co.kr", "resetera.com"];
// 판 이름만 맞는 일반 영상(게임 플레이, 공식 예고편)은 버리고, 실사화, 가상 캐스팅, AI 영상, 또는 운영자 검색어의 사람 이름이 들어간 것만
const INTENT = /live[\s-]*action|실사화|실사판|fan[\s-]*cast|fancast|dream[\s-]*cast|팬\s*캐스팅|가상\s*캐스팅|드림\s*캐스팅|casting|캐스팅|movie version|film adaptation|영화화|드라마화|as a movie|as a film|cast as/i;
function extra(q: string, t: T) { const tk = new Set((t.title + " " + t.wt).toLowerCase().split(/[^a-z0-9가-힣]+/).filter(Boolean));
  return q.toLowerCase().split(/[^a-z0-9가-힣]+/).filter((w) => w.length >= 3 && !tk.has(w) && !/^(gta|live|action|trailer|실사화|fan|cast)$/.test(w)); }
function relevant(text: string, q: string, t: T) { if (INTENT.test(text) || AI.test(text)) return true; const ex = extra(q, t); return ex.length > 0 && ex.every((w) => text.toLowerCase().includes(w)); }
type T = { id: string; title: string; wt: string; cat: string; chs: string | null; terms: string[] };
type Row = Record<string, unknown>;
const DBG: string[] = [];

function score(views: number, at: string | null, title: string) {
  const days = at ? Math.max(0, (Date.now() - Date.parse(at)) / 864e5) : 30;
  return Math.round(Math.log10(views + 1) * 20 + Math.max(0, 40 - days) + (HOT.test(title) ? 15 : 0) + (AI.test(title) ? 5 : 0));
}
function keysOf(t: T) {
  const k = new Set<string>([norm(t.title), norm(t.wt)].filter((x) => x.length >= 2));
  for (const q of t.terms) { const w = q.split(/\s+/).slice(0, 2).join(" "); if (norm(w).length >= 3) k.add(norm(w)); }
  return [...k];
}
// 찾는 말도 "가상 캐스팅"에 맞춤. 예전의 "작품 + live action"은 게임 홍보 영상과 실사화 예고편을 주로 데려왔음
const LIVE = /^(k2|k2us|k2cn|k2jp|us2k|jp2k|bio)$/;
function queries(t: T) {
  const ko = /[가-힣]/.test(t.title), en = /^[\x20-\x7e]+$/.test(t.wt);
  const q = t.terms.filter((x) => !/live\s*action|실사화\s*$/i.test(x)).slice(0, 2);
  if (ko) q.push(`${t.title} 가상 캐스팅`); 
  if (en) q.push(`${t.wt} fan cast`);
  if (!LIVE.test(t.cat) && ko) q.push(`${t.title} 실사화 캐스팅 배우`);
  if (q.length < 2) q.push(ko ? `${t.title} 리메이크 캐스팅` : `${t.wt} dream cast actors`);
  return [...new Set(q)].slice(0, 3);
}
async function yt(path: string, q: Record<string, string>) {
  const u = new URL("https://www.googleapis.com/youtube/v3/" + path);
  for (const [k, v] of Object.entries({ ...q, key: YT })) u.searchParams.set(k, v);
  const r = await fetch(u); const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`youtube ${r.status} ${d?.error?.message || ""}`.trim());
  return d;
}
let TOPICS: Topic[] = [];
const rpc = async (fn: string, body: unknown = {}) => (await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: "POST", headers: H, body: JSON.stringify(body) })).json();
// deno-lint-ignore no-explicit-any
const toMeta = (it: any): Meta => ({ id: it.id, title: it.snippet?.title || "", ch: it.snippet?.channelTitle || "", cat: it.snippet?.categoryId || "", tags: it.snippet?.tags || [],
  desc: String(it.snippet?.description || "").slice(0, 3000), dur: it.contentDetails?.duration || "", def: it.contentDetails?.definition || "", views: it.statistics?.viewCount || 0 });
async function metas(ids: string[]) {
  const out: Meta[] = []; const raw: Record<string, any> = {};
  for (let i = 0; i < ids.length; i += 50) {
    const v = await yt("videos", { part: "snippet,statistics,contentDetails", id: ids.slice(i, i + 50).join(",") });
    for (const it of v.items || []) { out.push(toMeta(it)); raw[it.id] = it; }
  }
  return { out, raw };
}
// 유튜브 영상 하나를 1차 규칙으로 걸러 후보 행으로(여러 작품 영상은 판마다 구간 링크로 나뉨)
// deno-lint-ignore no-explicit-any
function ytRows(m: Meta, it: any, t: T, q: string): Row[] {
  const vs = prefilter(m, home(t), TOPICS);
  if (!vs.some((v) => v.keep)) { DBG.push(`거름 ${m.id} ${vs[0]?.why}: ${m.title.slice(0, 50)}`); return []; }
  const views = Number(it.statistics?.viewCount || 0), at = it.snippet?.publishedAt || null;
  return vs.map((v) => ({ url: `https://www.youtube.com/watch?v=${m.id}${v.t ? `&t=${v.t}s` : ""}`, site: "youtube", title: m.title, author: m.ch || "",
    thumb: it.snippet?.thumbnails?.medium?.url || "", at, views, likes: Number(it.statistics?.likeCount || 0),
    score: score(views, at, m.title), tid: v.tid || t.id, q, src: "youtube", ai: AI.test(m.title + " " + (m.desc || "")) }));
}
const home = (t: { id: string; title: string; wt: string }): Topic => TOPICS.find((x) => x.id === t.id) || { id: t.id, title: t.title, wt: t.wt };
async function fromYoutube(t: T, q: string, _keys: string[]): Promise<Row[]> {
  const after = new Date(Date.now() - 730 * 864e5).toISOString();
  const s = await yt("search", { part: "id", type: "video", q, order: "relevance", publishedAfter: after, maxResults: "15" });
  const ids = (s.items || []).map((x: { id?: { videoId?: string } }) => x.id?.videoId).filter(Boolean);
  if (!ids.length) return [];
  const { out, raw } = await metas(ids);
  return out.flatMap((m) => ytRows(m, raw[m.id], t, q));
}
const SNS = /^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be|x\.com|twitter\.com|instagram\.com|tiktok\.com|threads\.(net|com))\//i;
async function fromReddit(t: T, q: string, keys: string[]): Promise<{ rows: Row[]; err?: string }> {
  const u = `https://www.reddit.com/search.json?q=${encodeURIComponent(q)}&sort=top&t=month&limit=15`;
  const r = await fetch(u, { headers: { "User-Agent": "dreamcasting-watch/1.0 (by pdavid97)" } });
  if (!r.ok) return { rows: [], err: `reddit ${r.status}` };
  const d = await r.json().catch(() => null);
  const rows: Row[] = [];
  for (const c of d?.data?.children || []) {
    const p = c.data || {}; const title = String(p.title || ""); let url = String(p.url_overridden_by_dest || p.url || "");
    if (!keys.some((k) => norm(title).includes(k)) || !relevant(title, q, t)) continue;
    if (url.startsWith("http://")) url = "https://" + url.slice(7);
    if (!SNS.test(url)) continue; // 레딧에 올라온 원 게시물(유튜브, X 등)만
    const at = p.created_utc ? new Date(p.created_utc * 1000).toISOString() : null;
    rows.push({ url, site: "", title, author: `r/${p.subreddit || ""}`, thumb: "", at, views: null, likes: Number(p.score || 0),
      score: score(Number(p.score || 0) * 50, at, title), tid: t.id, q, src: "reddit", ai: AI.test(title) });
  }
  return { rows };
}
async function fromBrave(t: T, q: string, keys: string[]): Promise<Row[]> {
  const sites = "(site:x.com OR site:instagram.com OR site:tiktok.com OR site:threads.net OR site:theqoo.net OR site:ruliweb.com OR site:dcinside.com OR site:fmkorea.com OR site:instiz.net OR site:reddit.com)";
  const u = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(q + " " + sites)}&count=15&freshness=pm`;
  const r = await fetch(u, { headers: { "X-Subscription-Token": BRAVE, Accept: "application/json" } });
  if (!r.ok) throw new Error(`brave ${r.status}`);
  const d = await r.json().catch(() => null); const rows: Row[] = [];
  for (const x of d?.web?.results || []) {
    const url = String(x.url || ""), title = String(x.title || "").replace(/<[^>]+>/g, ""), sn = String(x.description || "").replace(/<[^>]+>/g, "");
    if (!keys.some((k) => norm(title + sn).includes(k)) || !relevant(title + " " + sn, q, t)) continue;
    const host = (() => { try { return new URL(url).hostname.replace(/^www\.|^m\./, ""); } catch { return ""; } })();
    const comm = Object.keys(COMM).find((h) => host === h || host.endsWith("." + h));
    if (!SNS.test(url) && !comm) continue;
    const at = x.page_age || null;
    rows.push({ url, site: SNS.test(url) ? "" : "web", title: title.slice(0, 200), author: comm ? COMM[comm] : (x.profile?.name || ""),
      thumb: x.thumbnail?.src || "", at, views: null, likes: null, score: score(1000, at, title) + (comm ? 0 : 10), tid: t.id, q, src: comm ? "community" : "brave", ai: AI.test(title + sn) });
  }
  return rows;
}

const ORIG = /^https:\/\/(?:(?:www\.|m\.)?(?:tiktok\.com\/@[^/]+\/(?:video|photo)\/\d+|instagram\.com\/(?:p|reel|reels|tv)\/[\w-]+|(?:x|twitter)\.com\/[^/]+\/status\/\d+|threads\.(?:net|com)\/@[^/]+\/post\/[\w-]+|youtube\.com\/(?:watch\?v=|shorts\/)[\w-]+|reddit\.com\/r\/[^/]+\/comments\/\w+)|youtu\.be\/[\w-]+|(?!(?:www\.|m\.)?(?:tiktok|instagram|x|twitter|threads|youtube|reddit)\.)[^/]+\/.+)/i;
const LISTY = /\/(?:discover|explore|tags?|hashtag|search|results|trending)(?:\/|\?|$)|[?&](?:q|query|keyword|search)=/i;
const PLAY = /\bplayer\b|gameplay|glitch|speedrun|mission|walkthrough|\bclip\b|\bmods?\b|플레이|공략|버그/i;
const strip = (x: unknown) => String(x || "").replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
function webRow(t: T, q: string, keys: string[], src: string, url: string, title: string, sn: string, at: string | null, thumb = "", author = ""): Row | null {
  title = strip(title); sn = strip(sn); if (url.startsWith("http://")) url = "https://" + url.slice(7);
  if (!keys.some((k) => norm(title + sn).includes(k)) || !relevant(title + " " + sn, q, t)) return null;
  const host = (() => { try { return new URL(url).hostname.replace(/^www\.|^m\./, ""); } catch { return ""; } })();
  const comm = Object.keys(COMM).find((h) => host === h || host.endsWith("." + h));
  const sns = SNS.test(url); if (!sns && !comm) return null;
  // 12/1: 원래 게시물 주소만(검색, 태그, 탐색 페이지는 버림). 커뮤니티 글은 제목에 실사화, 캐스팅 같은 말이 있어야 하고 게임 플레이 글은 버림
  if (!ORIG.test(url) || LISTY.test(url)) { DBG.push(`거름 ${url.slice(0, 80)} 원래 게시물 주소 아님`); return null; }
  if (comm && !INTENT.test(title)) { DBG.push(`거름 ${title.slice(0, 50)} 커뮤니티 글인데 제목에 실사화, 캐스팅 없음`); return null; }
  if (PLAY.test(title)) { DBG.push(`거름 ${title.slice(0, 50)} 게임 플레이 글`); return null; }
  const vs = prefilter({ id: url, title, desc: sn, tags: [] }, home(t), TOPICS).filter((v) => v.keep);
  if (!vs.length) return null;
  return { url, site: sns ? "" : "web", title: title.slice(0, 200), author: author || (comm ? COMM[comm] : host), thumb, at, views: null, likes: null,
    score: score(1000, at, title) + (sns ? 10 : 0), tid: vs[0].tid || t.id, ctx: sn.slice(0, 1000), q, src: comm ? `${src}:community` : src, ai: AI.test(title + " " + sn) };
}
async function fromTavily(t: T, q: string, keys: string[]): Promise<Row[]> {
  const r = await fetch("https://api.tavily.com/search", { method: "POST", headers: { Authorization: `Bearer ${TAV}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: q, include_domains: DOMS, time_range: "month", max_results: 15, search_depth: "basic" }) });
  if (!r.ok) throw new Error(`tavily ${r.status}`);
  const d = await r.json().catch(() => null);
  return (d?.results || []).map((x: Record<string, string>) => webRow(t, q, keys, "tavily", x.url, x.title, x.content, x.published_date || null)).filter(Boolean) as Row[];
}
async function fromKakao(t: T, q: string, keys: string[]): Promise<Row[]> {
  const out: Row[] = [];
  for (const kind of ["vclip", "web"]) {
    const r = await fetch(`https://dapi.kakao.com/v2/search/${kind}?query=${encodeURIComponent(q)}&sort=accuracy&size=15`, { headers: { Authorization: `KakaoAK ${KAKAO}` } });
    if (!r.ok) throw new Error(`kakao ${r.status}`);
    const d = await r.json().catch(() => null);
    for (const x of d?.documents || []) { const w = webRow(t, q, keys, "kakao", x.url, x.title, x.contents || "", x.datetime || null, x.thumbnail || "", x.author || ""); if (w) out.push(w); }
  }
  return out;
}
async function fromNaver(t: T, q: string, keys: string[]): Promise<Row[]> {
  const out: Row[] = [];
  for (const kind of ["cafearticle", "webkr"]) {
    const r = await fetch(`https://naverapihub.apigw.ntruss.com/search/v1/${kind}?query=${encodeURIComponent(q)}&display=15`, { headers: { "X-NCP-APIGW-API-KEY-ID": NVID, "X-NCP-APIGW-API-KEY": NVKEY } });
    if (!r.ok) throw new Error(`naver ${kind} ${r.status}`);
    const d = await r.json().catch(() => null);
    for (const x of d?.items || []) { const w = webRow(t, q, keys, "naver", x.link, x.title, x.description || "", null, "", x.cafename || ""); if (w) out.push(w); }
  }
  return out;
}

// 2차 판정. 저장된 후보(rows)를 유튜브는 지금 정보로 다시 읽어 1차 규칙부터 보고, 남은 것만 AI에게
type Cand = { id: number; url: string; site: string; title: string; author: string; topic_id: string | null; ctx?: string | null; q?: string };
const CF = "id,url,site,title,author,topic_id,q";
const vidOf = (u: string) => (/[?&]v=([A-Za-z0-9_-]{6,20})/.exec(u) || /youtu\.be\/([\w-]{6,20})/.exec(u) || [])[1] || "";
async function ctxs(ids: string[]): Promise<Record<string, Ctx>> {
  const out: Record<string, Ctx> = {}; if (!ids.length) return out;
  // deno-lint-ignore no-explicit-any
  const get = async (p: string) => (await fetch(`${SB}/rest/v1/${p}`, { headers: H })).json() as Promise<any[]>;
  const inq = `in.(${ids.map((x) => `"${x}"`).join(",")})`;
  const [ts, rs] = await Promise.all([get(`topics?id=${encodeURIComponent(inq)}&select=id,title,kind:work->>kind,year:work->>year,wt:work->>title,orig:work->>original,cast:work->cast`), get(`roles?topic_id=${encodeURIComponent(inq)}&select=topic_id,ch&order=id`)]);
  for (const t of ts) out[t.id] = { id: t.id, title: t.title, kind: t.kind || "", year: t.year || "", orig: [...new Set([t.wt, t.orig].filter((x) => x && x !== t.title))].join(", "),
    roles: rs.filter((r) => r.topic_id === t.id).slice(0, 6).map((r) => r.ch).join(", "), cast: (Array.isArray(t.cast) ? t.cast : []).slice(0, 5).map((c: { name?: string }) => c.name || "").filter(Boolean).join(", ") };
  return out;
}
async function decide(cands: Cand[], deadline: number): Promise<{ out: (Out & { tid?: string })[]; errs: string[] }> {
  const out: (Out & { tid?: string })[] = [], errs: string[] = [], items: Item[] = [], tidOf = new Map<number, string>();
  const ids = [...new Set(cands.filter((c) => c.site === "youtube").map((c) => vidOf(c.url)).filter(Boolean))];
  const ms = new Map<string, Meta>(); let ytOk = true;
  try { for (const m of (await metas(ids)).out) ms.set(m.id, m); } catch (e) { ytOk = false; errs.push(String((e as Error).message)); }
  const cx = await ctxs([...new Set([...TOPICS.map((t) => t.id), ...cands.map((c) => c.topic_id || "")])].filter(Boolean));
  for (const c of cands) {
    const no = (why: string) => out.push({ id: c.id, keep: false, kind: "", why, actors: [] });
    const m0 = c.site === "youtube" ? ms.get(vidOf(c.url)) : undefined;
    if (c.site === "youtube" && !m0) { if (ytOk) no("지워졌거나 비공개인 영상"); continue; }
    const m: Meta = m0 || { id: c.url, title: c.title, desc: c.ctx || "", tags: [] };
    const own = c.topic_id && cx[c.topic_id] ? { id: c.topic_id, title: cx[c.topic_id].title, wt: cx[c.topic_id].orig.split(", ")[0] || cx[c.topic_id].title } : { id: "", title: "\u0000\u0000", wt: "\u0000\u0000" };
    const vs = prefilter(m, own, TOPICS.some((t) => t.id === own.id) || !own.id ? TOPICS : [own, ...TOPICS]);
    if (!vs[0]?.keep) { no(vs[0]?.why || "규칙에 맞지 않음"); continue; }
    const at = +((/[?&]t=(\d+)/.exec(c.url) || [])[1] || 0);
    const v: Pre = vs.find((x) => x.tid === own.id) || (at ? { keep: true, tid: own.id } : vs[0]);
    if (!v.tid || !cx[v.tid]) { no("이 작품 이야기가 아님"); continue; }
    tidOf.set(c.id, v.tid);
    items.push({ id: c.id, ctx: cx[v.tid], title: m.title, author: m.ch || c.author || "", site: c.site, cat: String(m.cat || ""), tags: (m.tags || []).slice(0, 12).join(", "), desc: m.desc || "", len: secs(m.dur), label: v.label });
  }
  const r = await judge(items, deadline);
  for (const o of r.out) out.push({ ...o, tid: tidOf.get(Number(o.id)) });
  return { out, errs: [...errs, ...r.errs] };
}
async function judgeQueue(n: number, deadline: number) {
  const q = await (await fetch(`${SB}/rest/v1/ext_cand?status=eq.unchecked&select=${CF},ctx&order=score.desc&limit=${n}`, { headers: H })).json() as Cand[];
  if (!Array.isArray(q) || !q.length) return { judged: 0, waiting: 0 };
  const r = await decide(q, deadline);
  const applied = await rpc("watch_apply", { rows: r.out });
  return { asked: q.length, judged: r.out.length, applied, errs: [...new Set(r.errs)].slice(0, 5) };
}

Deno.serve(async (req) => {
  const DL = Date.now() + 140000;
  try {
    const key = req.headers.get("x-buddy-key") || "", auth = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    if (auth !== SR && !(key && await rpc("buddy_key_ok", { p_k: key }).catch(() => false) === true)) return j({ error: "forbidden" }, 403);
    DBG.length = 0; const b = await req.json().catch(() => ({})) as { yq?: number; n?: number; dry?: boolean; judge?: boolean; audit?: string; after?: number };
    TOPICS = await rpc("watch_topics"); if (!Array.isArray(TOPICS)) throw new Error("watch_topics");
    if (b.audit) {
      const st = ["approved", "rejected", "pending", "unchecked"].includes(b.audit) ? b.audit : "pending";
      const q = await (await fetch(`${SB}/rest/v1/ext_cand?status=eq.${st}&id=gt.${Number(b.after) || 0}&select=${CF}&order=id&limit=${Math.min(100, b.n || 60)}`, { headers: H })).json() as Cand[];
      const r = await decide(q, DL);
      return j({ asked: q.length, last: q.at(-1)?.id, errs: r.errs, res: r.out.map((o) => ({ id: o.id, keep: o.keep, kind: o.kind, tid: o.tid, why: o.why })) });
    }
    if (b.judge) return j(await judgeQueue(Math.min(100, b.n || 80), DL));
    const tg = await (await fetch(`${SB}/rest/v1/rpc/watch_targets`, { method: "POST", headers: H, body: JSON.stringify({ n: Math.min(40, b.n || 12) }) })).json() as T[];
    let budget = Math.min(40, b.yq ?? 16); const rows: Row[] = []; const errs: string[] = []; const done: string[] = [];
    const off = new Set<string>(); let ytOff = !YT, rdOff = true, tavN = 0; const TAV_MAX = 25; // Tavily 무료 요금제는 월 1,000크레딧이라 하루 한 번 실행에 25회까지 // 레딧 공개 검색은 서버에서 403. 레딧 앱 키를 받으면 켬
    for (const t of Array.isArray(tg) ? tg : []) {
      const keys = keysOf(t); let any = false;
      for (const q of queries(t)) {
        if (!ytOff && budget > 0) {
          try { rows.push(...await fromYoutube(t, q, keys)); budget--; any = true; }
          catch (e) { const m = String((e as Error).message); errs.push(m); if (/quota|403/i.test(m)) ytOff = true; }
        }
        if (!rdOff) {
          const r = await fromReddit(t, q, keys).catch((e) => ({ rows: [], err: String(e) }));
          rows.push(...r.rows); if (r.err) { errs.push(r.err); if (/40[0-9]|429/.test(r.err)) rdOff = true; } else any = true;
        }
        if (BRAVE) { try { rows.push(...await fromBrave(t, q, keys)); any = true; } catch (e) { errs.push(String((e as Error).message)); } }
        for (const [on, fn, nm] of [[!!TAV && !off.has("tavily"), fromTavily, "tavily"], [!!KAKAO && !off.has("kakao"), fromKakao, "kakao"], [!!(NVID && NVKEY) && !off.has("naver"), fromNaver, "naver"]] as [boolean, (t: T, q: string, k: string[]) => Promise<Row[]>, string][]) {
          if (!on) continue;
          if (nm === "tavily") { if (tavN >= TAV_MAX) continue; tavN++; }
          try { rows.push(...await fn(t, q, keys)); any = true; } catch (e) { const m = String((e as Error).message); errs.push(m); if (/ 40[0-9]| 429/.test(m)) off.add(nm); }
        }
      }
      if (any) done.push(t.id);
      if (ytOff && rdOff && !BRAVE && !TAV && !KAKAO && !(NVID && NVKEY)) break;
    }
    // 같은 주소는 점수 높은 것 하나만
    const best = new Map<string, Row>();
    for (const r of rows) { const k = String(r.url); if (!best.has(k) || (best.get(k)!.score as number) < (r.score as number)) best.set(k, r); }
    const list = [...best.values()];
    if (b.dry) return j({ targets: tg.length, found: list.length, top: list.sort((x, y) => (y.score as number) - (x.score as number)).slice(0, 15), dbg: DBG.slice(0, 20), srcs: { youtube: !!YT, brave: !!BRAVE, tavily: !!TAV, kakao: !!KAKAO, naver: !!(NVID && NVKEY) }, errs: [...new Set(errs)].slice(0, 6) });
    const put = await (await fetch(`${SB}/rest/v1/rpc/watch_put`, { method: "POST", headers: H, body: JSON.stringify({ rows: list, tids: done }) })).json().catch((e) => ({ error: String(e) }));
    const jd = await judgeQueue(80, DL).catch((e) => ({ error: String(e) }));
    return j({ targets: tg.length, searched: done.length, found: list.length, put, judge: jd, srcs: { youtube: !!YT, brave: !!BRAVE, tavily: !!TAV, kakao: !!KAKAO, naver: !!(NVID && NVKEY) }, errs: [...new Set(errs)].slice(0, 6) });
  } catch (e) { return j({ error: String((e as Error)?.message || e) }, 500); }
});
