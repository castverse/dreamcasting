// 바깥 화제 모니터링 Edge Function (142_ext_watch). 열린 판마다 바깥 영상과 글을 찾아 운영자 검수 대기열(ext_cand)에 올림
// 출처: 유튜브(공식 API, 비밀값 YOUTUBE_API_KEY), 레딧(공개 검색, 원 게시물이 유튜브/X/인스타/틱톡인 것만),
//       검색 API(비밀값 BRAVE_API_KEY가 있을 때만: X, 인스타그램, 틱톡, Threads, 국내외 커뮤니티의 공개 글)
// 원칙: 원작자 게시물 주소만 후보로. 파일 직링크는 버림. 이미지와 영상은 저장하지 않음(썸네일은 원래 주소)
// 할당량: 유튜브 search 1회 100 단위. 기본 하루 16회(약 1,700 단위). yt 함수가 하루 약 7,600 단위를 씀(무료 1만)
// POST {} 실행, POST { yq: 8, n: 10 } 조절, POST { dry: true } 저장 없이 결과만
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
async function fromYoutube(t: T, q: string, keys: string[]): Promise<Row[]> {
  const after = new Date(Date.now() - (t.terms.length ? 180 : 60) * 864e5).toISOString();
  const s = await yt("search", { part: "id", type: "video", q, order: t.terms.length ? "relevance" : "viewCount", publishedAfter: after, maxResults: "15" });
  const ids = (s.items || []).map((x: { id?: { videoId?: string } }) => x.id?.videoId).filter(Boolean);
  if (!ids.length) return [];
  const v = await yt("videos", { part: "snippet,statistics", id: ids.join(",") });
  const out: Row[] = []; DBG.push(`${t.id} ${q}: ${ids.length}개, 예: ${(v.items || []).slice(0, 3).map((x: { snippet?: { title?: string } }) => x.snippet?.title).join(" / ")}`);
  for (const it of v.items || []) {
    const title = String(it.snippet?.title || ""), desc = String(it.snippet?.description || "").slice(0, 300);
    if (!keys.some((k) => norm(title + " " + desc).includes(k)) || !relevant(title + " " + desc, q, t)) continue;
    const views = Number(it.statistics?.viewCount || 0), at = it.snippet?.publishedAt || null;
    out.push({ url: `https://www.youtube.com/watch?v=${it.id}`, site: "youtube", title, author: it.snippet?.channelTitle || "",
      thumb: it.snippet?.thumbnails?.medium?.url || "", at, views, likes: Number(it.statistics?.likeCount || 0),
      score: score(views, at, title), tid: t.id, q, src: "youtube", ai: AI.test(title + " " + desc) });
  }
  return out;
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

const strip = (x: unknown) => String(x || "").replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
function webRow(t: T, q: string, keys: string[], src: string, url: string, title: string, sn: string, at: string | null, thumb = "", author = ""): Row | null {
  title = strip(title); sn = strip(sn); if (url.startsWith("http://")) url = "https://" + url.slice(7);
  if (!keys.some((k) => norm(title + sn).includes(k)) || !relevant(title + " " + sn, q, t)) return null;
  const host = (() => { try { return new URL(url).hostname.replace(/^www\.|^m\./, ""); } catch { return ""; } })();
  const comm = Object.keys(COMM).find((h) => host === h || host.endsWith("." + h));
  const sns = SNS.test(url); if (!sns && !comm) return null;
  return { url, site: sns ? "" : "web", title: title.slice(0, 200), author: author || (comm ? COMM[comm] : host), thumb, at, views: null, likes: null,
    score: score(1000, at, title) + (sns ? 10 : 0), tid: t.id, q, src: comm ? `${src}:community` : src, ai: AI.test(title + " " + sn) };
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
    DBG.length = 0; const b = await req.json().catch(() => ({})) as { yq?: number; n?: number; dry?: boolean };
    const tg = await (await fetch(`${SB}/rest/v1/rpc/watch_targets`, { method: "POST", headers: H, body: JSON.stringify({ n: Math.min(40, b.n || 12) }) })).json() as T[];
    let budget = Math.min(40, b.yq ?? 16); const rows: Row[] = []; const errs: string[] = []; const done: string[] = [];
    const off = new Set<string>(); let ytOff = !YT, rdOff = true; // 레딧 공개 검색은 서버에서 403. 레딧 앱 키를 받으면 켬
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
