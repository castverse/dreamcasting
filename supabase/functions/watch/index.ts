// 바깥 화제 모니터링 Edge Function (142_ext_watch). 열린 판마다 바깥 영상과 글을 찾아 운영자 검수 대기열(ext_cand)에 올림
// 출처: 유튜브(공식 API, 비밀값 YOUTUBE_API_KEY), 레딧(공개 검색, 원 게시물이 유튜브/X/인스타/틱톡인 것만),
//       검색 API(비밀값 BRAVE_API_KEY가 있을 때만: X, 인스타그램, 틱톡, Threads, 국내외 커뮤니티의 공개 글)
// 원칙: 원작자 게시물 주소만 후보로. 파일 직링크는 버림. 이미지와 영상은 저장하지 않음(썸네일은 원래 주소)
// 할당량: 유튜브 search 1회 100 단위. 기본 하루 16회(약 1,700 단위). yt 함수가 하루 약 7,600 단위를 씀(무료 1만)
// POST {} 실행, POST { yq: 8, n: 10 } 조절, POST { dry: true } 저장 없이 결과만
import { judge, type Meta, type Topic, type Names } from "./rules.ts";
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
function queries(t: T) {
  if (t.terms.length) return t.terms.slice(0, 3);
  const q = [`${t.wt} live action`];
  if (/[가-힣]/.test(t.title)) q.push(`${t.title} 실사화`); else q.push(`${t.wt} fan cast`);
  return q;
}
async function yt(path: string, q: Record<string, string>) {
  const u = new URL("https://www.googleapis.com/youtube/v3/" + path);
  for (const [k, v] of Object.entries({ ...q, key: YT })) u.searchParams.set(k, v);
  const r = await fetch(u); const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`youtube ${r.status} ${d?.error?.message || ""}`.trim());
  return d;
}
let TOPICS: Topic[] = [], NAMES: Names = { ko: [], en: [] }, EXTRA: string[] = [];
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
// 유튜브 영상 하나를 규칙으로 판정해 후보 행으로(여러 작품 영상은 판마다 구간 링크로 나뉨)
// deno-lint-ignore no-explicit-any
function ytRows(m: Meta, it: any, t: T, q: string): Row[] {
  const home = TOPICS.find((x) => x.id === t.id) || { id: t.id, title: t.title, wt: t.wt };
  const vs = judge(m, home, TOPICS, NAMES, EXTRA);
  if (!vs.some((v) => v.keep)) { DBG.push(`거름 ${m.id} ${vs[0]?.why}: ${m.title.slice(0, 50)}`); return []; }
  const views = Number(it.statistics?.viewCount || 0), at = it.snippet?.publishedAt || null;
  return vs.filter((v) => v.keep).map((v) => ({ url: `https://www.youtube.com/watch?v=${m.id}${v.t ? `&t=${v.t}s` : ""}`, site: "youtube", title: m.title, author: m.ch || "",
    thumb: it.snippet?.thumbnails?.medium?.url || "", at, views, likes: Number(it.statistics?.likeCount || 0), kind: v.kind,
    score: score(views, at, m.title) + (v.kind === "edit" || v.kind === "fan_cast" || v.kind === "synchro" ? 15 : 0), tid: v.tid || t.id, q, src: "youtube", ai: AI.test(m.title + " " + (m.desc || "")) }));
}
async function fromYoutube(t: T, q: string, _keys: string[]): Promise<Row[]> {
  const after = new Date(Date.now() - (t.terms.length ? 180 : 60) * 864e5).toISOString();
  const s = await yt("search", { part: "id", type: "video", q, order: t.terms.length ? "relevance" : "viewCount", publishedAfter: after, maxResults: "15" });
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
  const home = TOPICS.find((x) => x.id === t.id) || { id: t.id, title: t.title, wt: t.wt };
  const vs = judge({ id: url, title, desc: sn, tags: [] }, home, TOPICS, NAMES, EXTRA).filter((v) => v.keep);
  if (!vs.length) return null;
  return { url, site: sns ? "" : "web", title: title.slice(0, 200), author: author || (comm ? COMM[comm] : host), thumb, at, views: null, likes: null,
    score: score(1000, at, title) + (sns ? 10 : 0), tid: vs[0].tid || t.id, kind: vs[0].kind, q, src: comm ? `${src}:community` : src, ai: AI.test(title + " " + sn) };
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

Deno.serve(async (req) => {
  try {
    DBG.length = 0; const b = await req.json().catch(() => ({})) as { yq?: number; n?: number; dry?: boolean; recheck?: boolean; selftest?: boolean };
    [TOPICS, NAMES] = await Promise.all([rpc("watch_topics"), rpc("watch_names")]);
    NAMES = { ko: NAMES?.ko || [], en: NAMES?.en || [] };
    const terms = await (await fetch(`${SB}/rest/v1/watch_term?on_=eq.true&select=q,topic_id`, { headers: H })).json() as { q: string; topic_id: string }[];
    EXTRA = [...new Set(terms.flatMap((w) => { const tp = TOPICS.find((x) => x.id === w.topic_id); const tk = new Set(((tp?.title || "") + " " + (tp?.wt || "")).toLowerCase().split(/[^a-z0-9가-힣]+/));
      const ws = w.q.toLowerCase().split(/\s+/).filter((x) => /^[a-z][a-z.'-]+$/.test(x) && !tk.has(x) && !/^(gta|live|action|trailer|fan|cast|movie|film)$/.test(x));
      return ws.length >= 2 ? [ws.slice(0, 3).join(" ")] : []; }))];
    // 규칙 점검: David 판정(watch_label)과 지금 규칙의 판정을 비교
    if (b.selftest) {
      const labs = await (await fetch(`${SB}/rest/v1/watch_label?select=vid,verdict,reason`, { headers: H })).json() as { vid: string; verdict: string; reason: string }[];
      const { out } = await metas(labs.map((l) => l.vid)); const gta = TOPICS.find((x) => x.id === "aug52189")!;
      const res = out.map((m) => { const l = labs.find((x) => x.vid === m.id)!; const v = judge(m, gta, TOPICS, NAMES, EXTRA); const keep = v.some((x) => x.keep);
        const got = keep ? (v.length > 1 || v[0].kind === "roundup" ? "split" : "ok") : "no"; return { vid: m.id, want: l.verdict, got, why: v[0]?.why || v.map((x) => x.kind + ":" + x.tid).join(" ") }; });
      return j({ total: res.length, mismatch: res.filter((r) => r.want !== r.got && !(r.want === "ok" && r.got === "split")), all: res });
    }
    // 대기 중인 유튜브 후보를 지금 규칙으로 다시 판정
    if (b.recheck) {
      const pend = await (await fetch(`${SB}/rest/v1/ext_cand?status=eq.pending&site=eq.youtube&select=id,url,topic_id,q,title`, { headers: H })).json() as { id: number; url: string; topic_id: string; q: string; title: string }[];
      const vid = (u: string) => (/[?&]v=([A-Za-z0-9_-]{6,20})/.exec(u) || [])[1];
      const { out, raw } = await metas([...new Set(pend.map((p) => vid(p.url)).filter(Boolean))] as string[]);
      const apply: Row[] = [], add: Row[] = [];
      for (const p of pend) {
        const m = out.find((x) => x.id === vid(p.url)); if (!m) continue;
        const tp = TOPICS.find((x) => x.id === p.topic_id) || TOPICS[0];
        const rows = ytRows(m, raw[m.id], { id: tp.id, title: tp.title, wt: tp.wt, cat: "", chs: null, terms: [] }, p.q);
        const same = rows.find((r) => r.url === p.url && r.tid === p.topic_id) || rows.find((r) => r.url === p.url);
        if (!rows.length) apply.push({ id: p.id, keep: false, why: judge(m, tp, TOPICS, NAMES, EXTRA)[0]?.why || "규칙에 맞지 않음" });
        else if (same) apply.push({ id: p.id, keep: true, kind: same.kind, tid: same.tid });
        else { apply.push({ id: p.id, keep: false, why: "작품별 구간 링크로 나눔" }); add.push(...rows); }
        if (same) add.push(...rows.filter((r) => r !== same));
      }
      const r1 = await rpc("watch_apply", { rows: apply }); const r2 = add.length ? await rpc("watch_put", { rows: add, tids: [] }) : null;
      return j({ checked: pend.length, applied: r1, split_added: add.length, put: r2, log: DBG.slice(0, 40) });
    }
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
    return j({ targets: tg.length, searched: done.length, found: list.length, put, srcs: { youtube: !!YT, brave: !!BRAVE, tavily: !!TAV, kakao: !!KAKAO, naver: !!(NVID && NVKEY) }, errs: [...new Set(errs)].slice(0, 6) });
  } catch (e) { return j({ error: String((e as Error)?.message || e) }, 500); }
});
