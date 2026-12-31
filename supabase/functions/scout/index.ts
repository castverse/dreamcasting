import { opsDeny } from "../_shared/ops_guard.ts";
import { callAi, GEM_KEY, ANT_KEY } from "./ai.ts";
import { atTitle } from "./attitle.ts";
import { castBuzz } from "./buzz.ts";
// 12/8 David: "기존 DB가 아니라 뉴스나 커뮤니티 동향을 지속적으로 모니터링". 판이 없는 작품도 실사화 신호를 먼저 잡음
// 1) 넓은 검색어로 뉴스를 모음(출연 검토, 물망, 낙점, 드라마화 확정, 판권, 실사화). 빙 뉴스 RSS, 실패하면 구글 뉴스 RSS. NAVER_CLIENT_ID/SECRET 비밀값이 있으면 네이버 뉴스 검색도
// 2) 커뮤니티: 네이버 검색 키가 있으면 카페와 블로그에서 "드라마화 됐으면", "가상캐스팅" 같은 글을 모아 원작 인기 신호로, 감시 중인 작품의 언급 수도 셈
// 3) AI가 기사마다 작품, 원작 매체, 원작 제목, 단계(popular 인기, rights 판권, planning 기획과 제작 확정, rumor 출연 검토, confirmed 출연 확정, declined 고사), 배우, 배역을 뽑음(지어내지 않음)
// 4) scout_add(211)가 ip_watch(감시 목록)에 작품별로 쌓고, 배우가 있는 줄은 cast_signal로 넣어 판 배역과 이음(검토 보도는 rumor_at, 확정 보도는 투표 마감 208)
// 출연 기사는 news_item(kind cast)에도 넣어 지금 소식과 관리자 화면에서 원문을 볼 수 있게 함. 사생활 기사는 모으지 않음
// POST {} 실행(예약 작업 dc-scout, 하루 4번). POST { dry: true } 저장 없이 결과만. POST { days: 30 } 처음 한 번 지난 30일 기사까지(구글 뉴스)
const __FN = "scout", __of = globalThis.fetch.bind(globalThis), __SBU = Deno.env.get("SUPABASE_URL")!, __SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const __rec = (s: string, ok: boolean, i: number, o: number) => { const p = __of(`${__SBU}/rest/v1/rpc/api_use`, { method: "POST", headers: { apikey: __SRK, Authorization: `Bearer ${__SRK}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_svc: s, p_fn: __FN, p_calls: 1, p_in: i, p_out: o, p_err: ok ? 0 : 1 }) }).catch(() => {}); try { (globalThis as any).EdgeRuntime?.waitUntil?.(p); } catch (_) { /* */ } return p; };
globalThis.fetch = (async (input: any, init?: any) => { const url = String(input?.url || input); const r = await __of(input, init); try { const s = /generativelanguage\.googleapis\.com/.test(url) ? "gemini" : /api\.anthropic\.com/.test(url) ? "anthropic" : /openapi\.naver\.com|naverapihub\.apigw\.ntruss\.com/.test(url) ? "naver" : /dapi\.kakao\.com/.test(url) ? "kakao" : /googleapis\.com\/youtube/.test(url) ? "youtube" : /api\.x\.com|api\.twitter\.com/.test(url) ? "x" : null; if (s === "naver" || s === "kakao" || s === "youtube" || s === "x") __rec(s, r.ok, 1, 0); else if (s) { if (r.ok) r.clone().json().then((j: any) => { const g = j.usageMetadata || {}, a = j.usage || {}; __rec(s, true, g.promptTokenCount || a.input_tokens || 0, (g.candidatesTokenCount || 0) + (g.thoughtsTokenCount || 0) || a.output_tokens || 0); }).catch(() => __rec(s, true, 0, 0)); else __rec(s, false, 0, 0); } } catch (_) { /* */ } return r; }) as typeof fetch;

const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const NID = (Deno.env.get("NAVER_CLIENT_ID") || "").trim(), NSEC = (Deno.env.get("NAVER_CLIENT_SECRET") || "").trim();
// 12/14 David: 커뮤니티 언급 수에 카카오(다음 카페, 블로그), 유튜브, 위키백과 조회수, X를 더함. 모두 "개수"만 쓰고 글 내용은 AI에 보내지 않음
// (카카오 검색 결과는 외부 LLM 전달 금지, 2027-01-02부터 신규 이용 중단, 2027-04-02 제공 종료: 그 전에 한 번이라도 불러 둬야 4/2까지 씀)
const KAKAO = (Deno.env.get("KAKAO_REST_KEY") || "").trim(), YTK = (Deno.env.get("YOUTUBE_API_KEY") || "").trim(), XB = (Deno.env.get("X_BEARER") || "").trim();
const WUA = { "User-Agent": "castverse-scout/1.0 (https://castverse.app; support@castverse.app)" };
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const rest = (p: string, i: RequestInit = {}) => fetch(`${SB}/rest/v1/${p}`, { ...i, headers: { ...H, ...(i.headers || {}) } });
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const dec = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(+n)).trim();
const strip = (s: string) => dec(s).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const PRIVATE = /열애|결별|이혼|임신|출산|교제|데이트|연인|결혼|약혼|남편|아내|웨딩|파경|불륜/;
// 작품 제목 속 낱말(이혼조사관 홍말금, 결혼작사 이혼작곡)은 사생활이 아님: 따옴표, 괄호 안 제목을 빼고 검사
const isPrivate = (t: string) => PRIVATE.test(t.replace(/[《<'"‘“「『\[][^》>'"’”」』\]]{1,40}[》>'"’”」』\]]/g, " "));
const UA = { "User-Agent": "Mozilla/5.0 (compatible; castverse)", "Accept-Language": "ko-KR,ko" };

// 출연 단계 신호와 판권, 제작 단계 신호. 특정 작품이나 배우에 묶이지 않은 넓은 검색어
const NEWS_Q = ["출연 검토 드라마", "출연 제안 긍정 검토", "출연 물망 드라마", "주인공 낙점", "캐스팅 논의 중 드라마", "출연 확정 새 드라마",
  "드라마화 확정", "웹소설 원작 드라마 제작", "웹툰 원작 드라마 제작 확정", "영상화 판권 계약", "실사화 확정", "원작 드라마 편성 확정", "원작 영화 제작 확정"];
// 12/17 David: 방송사, OTT 라인업 기사(편성표 정리, 방영 예정). 캐스팅이 오래전에 보도된 작품도 라인업 기사로 다시 잡음. 하루 한 번(UTC 0시대) 또는 {lineup:true}
const LINEUP_PF = ["tvN", "ENA", "JTBC", "KBS", "MBC", "SBS", "넷플릭스", "디즈니플러스", "쿠팡플레이", "티빙", "웨이브", "TV조선", "MBN"];
function lineupQ(): string[] { const y = new Date().getUTCFullYear(), m = new Date().getUTCMonth(), Y = m >= 8 ? [y, y + 1] : [y];
  return [...Y.flatMap((v) => [`${v} 드라마 라인업`, `${v}년 방영 예정 드라마`]), "편성 확정 드라마", "방영 확정 새 드라마", ...LINEUP_PF.map((pf) => `${pf} ${Y[Y.length - 1]} 드라마`)]; }
// 커뮤니티(네이버 카페, 블로그): 원작 인기와 "드라마로 보고 싶다" 신호
const COMM_Q = ["드라마화 됐으면 웹소설", "드라마화 해줬으면 웹툰", "실사화 됐으면", "가상캐스팅 웹소설", "가상캐스팅 웹툰"];

type It = { title: string; url: string; source: string; pub: string | null; desc: string; kind: "news" | "comm" };
function rssItems(x: string): It[] {
  return [...x.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 20).map((m) => {
    const g = (t: string) => dec((m[1].match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)) || [])[1] || "");
    const title = g("title"), l = g("link"), u = l.match(/[?&]url=([^&]+)/);
    return { title: title.replace(/\s+-\s+[^-]+$/, "").trim(), url: u ? decodeURIComponent(u[1]) : l, source: g("source") || g("News:Source") || "", pub: g("pubDate") || null, desc: strip(g("description")).slice(0, 300), kind: "news" as const };
  });
}
async function news(q: string, days: number): Promise<It[]> {
  const fresh = (a: It[]) => a.filter((x) => !x.pub || Date.now() - new Date(x.pub).getTime() < days * 864e5);
  if (days <= 7) {
    try { const r = await fetch(`https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss&setlang=ko-KR&cc=KR&qft=sortbydate%3d%221%22`, { headers: UA }); const a = rssItems(await r.text()); if (a.length) return fresh(a); } catch (_) { /* */ }
  }
  try { const r = await fetch(`https://news.google.com/rss/search?q=${encodeURIComponent(q + ` when:${days}d`)}&hl=ko&gl=KR&ceid=KR:ko`, { headers: UA }); return fresh(rssItems(await r.text())); } catch (_) { return []; }
}
async function naver(kind: "news" | "cafearticle" | "blog", q: string, n = 20): Promise<{ items: It[]; total: number }> {
  if (!NID || !NSEC) return { items: [], total: 0 };
  try {
    // 12/8: 2026-07-31부터 검색 API 새 키는 네이버 클라우드 NAVER API HUB에서만 발급. 주소와 인증 헤더가 바뀜(응답 모양은 같다고 보고, 키를 넣은 뒤 실제 호출로 확인)
    const r = await fetch(`https://naverapihub.apigw.ntruss.com/search/v1/${kind}?query=${encodeURIComponent(q)}&display=${n}&sort=date`, { headers: { "X-NCP-APIGW-API-KEY-ID": NID, "X-NCP-APIGW-API-KEY": NSEC } });
    if (!r.ok) return { items: [], total: 0 };
    const d = await r.json();
    return { total: d.total || 0, items: (d.items || []).map((x: any) => ({ title: strip(x.title || ""), url: x.originallink || x.link, source: x.cafename || x.bloggername || "", pub: x.pubDate || (x.postdate ? `${x.postdate.slice(0, 4)}-${x.postdate.slice(4, 6)}-${x.postdate.slice(6, 8)}` : null), desc: strip(x.description || "").slice(0, 300), kind: kind === "news" ? "news" : "comm" })) };
  } catch (_) { return { items: [], total: 0 }; }
}
// 커뮤니티 언급 수 원천들(개수만)
async function kakaoN(kind: "cafe" | "blog", q: string): Promise<number> {
  if (!KAKAO) return 0;
  try { const r = await fetch(`https://dapi.kakao.com/v2/search/${kind}?query=${encodeURIComponent(q)}&size=1`, { headers: { Authorization: `KakaoAK ${KAKAO}` } }); if (!r.ok) return 0; const d = await r.json(); return +(d?.meta?.total_count || 0); } catch (_) { return 0; }
}
async function ytN(q: string): Promise<number> { // search.list는 하루 100번 따로 셈(offvid와 나눠 씀), 지난 30일 영상만
  if (!YTK) return 0;
  try { const after = new Date(Date.now() - 30 * 864e5).toISOString(); const r = await fetch(`https://www.googleapis.com/youtube/v3/search?part=id&type=video&maxResults=1&regionCode=KR&relevanceLanguage=ko&publishedAfter=${after}&q=${encodeURIComponent(q)}&key=${YTK}`); if (!r.ok) return 0; const d = await r.json(); return +(d?.pageInfo?.totalResults || 0); } catch (_) { return 0; }
}
async function wikiN(title: string): Promise<{ v: number; prev: number; page: string }> { // 한국어 위키백과 문서 조회수, 지난 30일과 그 전 30일
  const z = { v: 0, prev: 0, page: "" };
  try {
    const s = await fetch(`https://ko.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(title)}&srlimit=1&format=json&origin=*`, { headers: WUA });
    if (!s.ok) return z; const page = (await s.json())?.query?.search?.[0]?.title || ""; const k = (x: string) => x.replace(/[^가-힣A-Za-z0-9]/g, "");
    if (!page || !k(page).includes(k(title).slice(0, 6))) return z;
    const d = (n: number) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10).replace(/-/g, "");
    const r = await fetch(`https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/ko.wikipedia/all-access/user/${encodeURIComponent(page.replace(/ /g, "_"))}/daily/${d(61)}/${d(1)}`, { headers: WUA });
    if (!r.ok) return { ...z, page }; const items = ((await r.json())?.items || []) as { timestamp: string; views: number }[]; const cut = d(31) + "00";
    return { page, v: items.filter((x) => x.timestamp >= cut).reduce((a, x) => a + x.views, 0), prev: items.filter((x) => x.timestamp < cut).reduce((a, x) => a + x.views, 0) };
  } catch (_) { return z; }
}
async function xN(q: string): Promise<number> { // Counts: Recent 1번 0.005달러, 지난 7일 글 수
  if (!XB) return 0;
  try { const r = await fetch(`https://api.x.com/2/tweets/counts/recent?granularity=day&query=${encodeURIComponent(q + " lang:ko -is:retweet")}`, { headers: { Authorization: `Bearer ${XB}` } }); if (!r.ok) return 0; const d = await r.json(); return +(d?.meta?.total_tweet_count || 0); } catch (_) { return 0; }
}
// 12/11 #44 #45: 공통 ai.ts(Gemini 생각 low, Claude 생각 끔과 temperature 없음, 동시 3개). Gemini가 402, 429, 5xx, 시간 초과면 Claude로
async function ai(prompt: string): Promise<string> {
  if (!GEM_KEY && !ANT_KEY) return "";
  return (await callAi(prompt, { feature: "scout", primary: GEM_KEY ? "gemini" : "claude", json: true, temperature: 0, timeoutMs: 100000, maxTokens: 6000 })).text;
}
type Row = { i: number; t?: string; work: string; src_medium?: string; src_title?: string; stage: string; name?: string; ch?: string; platform?: string; sum?: string };
async function extract(xs: It[]): Promise<Row[]> {
  const prompt = `다음은 한국 연예 기사와 커뮤니티 글 제목, 요약이야. 각 글에서 "앞으로 드라마나 영화로 만들어질(또는 만들어지길 바라는) 작품" 신호를 뽑아.
- work: 드라마나 영화의 제목(따옴표, 가제 표시 빼고). 제목이 없으면 그 글은 넣지 마. 이미 방송 중이거나 공개된 작품의 시청률, 리뷰, 인터뷰는 넣지 마
- src_medium: 원작 매체(웹소설, 소설, 웹툰, 만화, 게임, 오리지널, 모름). 글에 원작 언급이 없으면 "모름"
- src_title: 원작 제목이 드라마 제목과 다르면 원작 제목, 같거나 모르면 빈칸
- stage: popular(커뮤니티에서 드라마화를 바라는 글, 가상캐스팅 글), rights(판권 계약, 영상화 권리 확보), planning(드라마화 확정, 제작 확정, 편성, 극본이나 연출 확정), rumor(배우 출연 제안, 검토, 긍정 검토, 물망, 유력, 논의 중), confirmed(배우 출연 확정, 캐스팅 확정, 합류), declined(출연 고사, 불발)
- 한 글에 작품이 여럿이면(방송사 라인업, 편성표 정리 기사) 작품마다 줄을 나눠. 라인업 기사의 작품은 stage planning, 출연자가 함께 적혀 있으면 배우마다 stage confirmed 줄도 넣어
- name: 배우 이름(rumor, confirmed, declined일 때만). 한 글에 배우가 여럿이면 줄을 나눠. 감독, 작가, 제작사는 넣지 마
- ch: 기사에 나온 배역 이름. 없으면 빈칸. 지어내지 마
- platform: 방송사나 OTT(예: MBC, 넷플릭스). 없으면 빈칸
- sum: 이 글의 핵심을 한 문장으로(존댓말 해요체, 50자 안)
확실하지 않거나 해당 없으면 넣지 마. t에는 그 기사 제목의 앞 12글자를 그대로 옮겨 적고, 바로 그 기사의 내용만 써.
JSON 배열로만 답해: [{"i":번호,"t":"제목 앞 12글자","work":"","src_medium":"","src_title":"","stage":"","name":"","ch":"","platform":"","sum":""}]
${xs.map((x, i) => `${i}. [${x.kind === "comm" ? "커뮤니티" : "기사"}] ${x.title} / ${x.desc}`).join("\n")}`;
  const t = await ai(prompt);
  try { const a = JSON.parse(t.slice(t.indexOf("["), t.lastIndexOf("]") + 1)); return Array.isArray(a) ? a : []; } catch (_) { return []; }
}

Deno.serve(async (req) => {
  const deny = await opsDeny(req); if (deny) return deny;
  const b = await req.json().catch(() => ({})) as { dry?: boolean; days?: number; comm?: boolean; only_comm?: boolean; lineup?: boolean; titles?: string[]; buzz?: boolean };
  const days = Math.min(60, Math.max(1, Number(b.days) || 3));
  if (b.buzz) { try { return j(await castBuzz(b, { news, ai, isPrivate, rest })); } catch (e) { return j({ error: String(e) }, 502); } }
  try {
    // 1) 모으기
    const got: It[] = [];
    // titles: 정리글, 편성표에서 본 작품 제목으로 직접 찾기(최대 10편, 지난 1년 기사). 이때는 넓은 검색어를 돌리지 않음
    const tl = (b.titles || []).map((t) => String(t).replace(/["<>《》]/g, "").trim()).filter(Boolean).slice(0, 10);
    if (tl.length) { const tq = await Promise.all(tl.flatMap((t) => [news(`"${t}" 출연`, 365), news(`"${t}" 드라마`, 365)])); tq.forEach((a) => got.push(...a)); }
    const doLine = !tl.length && !b.only_comm && (b.lineup || new Date().getUTCHours() < 2);
    // 배우 미정 판(topics.tags '배우 미정', 473): 제목으로 최근 며칠 기사만 먼저 읽음. 예전에 났다가 바뀐 출연 보도로 배역이 닫히지 않게 1년 치는 보지 않음
    if (!tl.length && !b.only_comm) {
      const ur = await rest(`topics?select=title&closed_at=is.null&tags=cs.${encodeURIComponent('{"배우 미정"}')}&closes_at=gt.${new Date().toISOString()}&order=created_at.desc&limit=20`);
      const uw = ur.ok ? await ur.json() as { title: string }[] : [];
      (await Promise.all(uw.map((x) => news(`"${x.title.replace(/["<>《》]/g, "")}" 캐스팅`, days)))).forEach((a) => got.push(...a));
    }
    const nq = b.only_comm || tl.length ? [] : await Promise.all([...NEWS_Q.map((q) => news(q, days)), ...(doLine ? lineupQ().map((q) => news(q, Math.max(days, 14))) : [])]);
    nq.forEach((a) => got.push(...a));
    if (NID && !b.only_comm && !tl.length) {
      const nv = await Promise.all(NEWS_Q.slice(0, 8).map((q) => naver("news", q, 20)));
      nv.forEach((x) => got.push(...x.items));
      const cm = await Promise.all(COMM_Q.flatMap((q) => [naver("cafearticle", q, 15), naver("blog", q, 15)]));
      cm.forEach((x) => got.push(...x.items));
    }
    // 2) 처음 보는 글만, 사생활 제외, 같은 제목 하나만
    const urls = [...new Set(got.map((x) => x.url).filter(Boolean))];
    const seen = new Set<string>();
    for (let i = 0; i < urls.length; i += 20) { // 구글 뉴스 주소가 길어 한 번에 20개씩
      const part = urls.slice(i, i + 20);
      const r = await rest(`scout_seen?select=url&url=in.(${part.map((u) => `"${u.replace(/"/g, "")}"`).map(encodeURIComponent).join(",")})`);
      if (r.ok) for (const x of await r.json() as { url: string }[]) seen.add(x.url);
    }
    const tkey = new Set<string>(), fresh: It[] = [];
    for (const x of got) {
      if (!x.url || !x.title || seen.has(x.url) || isPrivate(x.title)) continue;
      const k = x.title.replace(/[^가-힣A-Za-z0-9]/g, "").slice(0, 20); if (tkey.has(k)) continue; tkey.add(k); seen.add(x.url); fresh.push(x);
    }
    const list = fresh.slice(0, 90); // 넘친 글은 scout_seen에 안 남겨 다음 실행에서 읽음
    // 3) AI로 뽑기(30개씩 나눠 동시에)
    const rows: (Row & { it: It })[] = [];
    const parts: It[][] = []; for (let i = 0; i < list.length; i += 30) parts.push(list.slice(i, i + 30));
    const outs = await Promise.all(parts.map((p) => extract(p).catch(() => [] as Row[])));
    outs.forEach((a, k) => { for (const o of a) { const it = parts[k][atTitle(parts[k].map((x) => x.title), +o.i, o.t)]; if (it && o.work && o.stage) rows.push({ ...o, it }); } });
    if (b.dry) return j({ fetched: got.length, fresh: list.length, rows: rows.slice(0, 60).map((r) => ({ work: r.work, src: r.src_medium, stage: r.stage, name: r.name, ch: r.ch, t: r.it.title })) });
    // 4) 출연 기사는 news_item에도(지금 소식, 관리자 원문 링크)
    const castRows = rows.filter((r) => r.name && ["rumor", "confirmed", "declined"].includes(r.stage) && r.it.kind === "news");
    const ids: Record<string, number> = {};
    if (castRows.length) {
      const ni = [...new Map(castRows.map((r) => [r.it.url, { url: r.it.url, kind: r.stage === "declined" ? "decline" : "cast", title: r.it.title.slice(0, 200), source: r.it.source || null, pub: r.it.pub ? new Date(r.it.pub).toISOString() : null, media: "news", summary: r.sum || null, names: [...new Set(castRows.filter((y) => y.it.url === r.it.url).map((y) => y.name!))] }])).values()];
      const ins = await rest("news_item?on_conflict=url&select=id,url", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=representation" }, body: JSON.stringify(ni) });
      if (ins.ok) for (const x of await ins.json() as { id: number; url: string }[]) ids[x.url] = x.id;
      const miss = ni.filter((x) => !ids[x.url]).map((x) => x.url);
      for (let k = 0; k < miss.length; k += 10) { try { const q = await rest(`news_item?select=id,url&url=in.(${miss.slice(k, k + 10).map((u) => `"${u.replace(/"/g, "")}"`).map(encodeURIComponent).join(",")})`); if (q.ok) for (const x of await q.json() as { id: number; url: string }[]) ids[x.url] = x.id; } catch (_) { /* */ } }
    }
    // 5) 감시 목록과 출연 신호로
    const payload = rows.map((r) => ({ work: String(r.work).replace(/^[《'"‘“]|[》'"’”]$/g, "").trim(), src_medium: r.src_medium || "", src_title: r.src_title || "", stage: r.stage, name: r.name || "", ch: r.ch || "", platform: r.platform || "",
      kind: r.it.kind, title: r.it.title, url: r.it.url, pub: r.it.pub ? new Date(r.it.pub).toISOString() : null, news_id: ids[r.it.url] || null }));
    // 한 번에 많이 넣으면 문장 시간 제한(8초)에 걸려 15줄씩 나눠 넣음
    const add = { new_works: 0, signals: 0, err: 0 };
    for (let i = 0; i < payload.length; i += 15) {
      const r = await rest("rpc/scout_add", { method: "POST", body: JSON.stringify({ rows: payload.slice(i, i + 15) }) });
      const o = await r.json().catch(() => ({})); if (r.ok) { add.new_works += o.new_works || 0; add.signals += o.signals || 0; } else add.err++;
    }
    // 6) 커뮤니티 언급 수: 하루 한 번(UTC 0시대 실행), 감시 점수 상위 작품을 원천별로 세어 더함. 개수만 쓰고 글은 저장하거나 AI에 보내지 않음
    //    원천 스위치 app_config scout_src {naver,kakao,yt,wiki,x}(없으면 키가 있는 것 모두, X는 비용이 있어 x:true일 때만). X 상한은 X 개발자 콘솔 지출 한도로
    let comm = 0; const srcUse: Record<string, number> = {};
    if (new Date().getUTCHours() < 2 || b.comm) {
      const cfg = await (await rest("app_config?select=v&k=eq.scout_src")).json().then((a: any[]) => a?.[0]?.v || {}).catch(() => ({})) as Record<string, boolean>;
      const on = (k: string, dflt: boolean) => cfg[k] === undefined ? dflt : !!cfg[k];
      const top = await (await rest("ip_watch?select=id,title&status=eq.watch&order=score.desc&limit=15")).json() as { id: number; title: string }[];
      for (const [i, w] of top.entries()) {
        const q = `"${w.title}" 드라마`;
        const [nc, nb, kc, kb, yt, wk, xx] = await Promise.all([
          on("naver", true) && NID ? naver("cafearticle", q, 1).then((x) => x.total) : 0, on("naver", true) && NID ? naver("blog", q, 1).then((x) => x.total) : 0,
          on("kakao", true) ? kakaoN("cafe", q) : 0, on("kakao", true) ? kakaoN("blog", q) : 0,
          on("yt", true) && i < 10 ? ytN(`${w.title} 드라마화`) : 0,
          on("wiki", true) ? wikiN(w.title) : { v: 0, prev: 0, page: "" },
          on("x", false) ? xN(`"${w.title}"`) : 0]);
        const cafe = Math.min(500, nc + nb + kc + kb), yv = Math.min(500, yt), x7 = Math.min(2000, xx), wv = (wk as any).v as number, wp = (wk as any).prev as number;
        for (const [k, v] of Object.entries({ naver: nc + nb, kakao: kc + kb, yt: yv, wiki: wv, x: x7 })) if (v) srcUse[k] = (srcUse[k] || 0) + 1;
        // 점수: 원천마다 로그로 줄여 더함(한 원천이 튀어도 전체를 덮지 않게), 위키는 전달보다 늘면 가산
        const sc = Math.log10(1 + cafe) * 10 + Math.log10(1 + yv) * 4 + Math.log10(1 + wv / 30) * 4 + (wp && wv > wp * 1.5 ? 3 : 0) + Math.log10(1 + x7) * 4;
        if (sc >= 1) {
          const parts = [cafe && `카페와 블로그 ${cafe}`, yv && `유튜브 ${yv}`, wv && `위키백과 30일 조회 ${wv}${wp ? `(전달 ${wp})` : ""}`, x7 && `X 7일 ${x7}`].filter(Boolean).join(", ");
          await rest("rpc/scout_add", { method: "POST", body: JSON.stringify({ rows: [{ work: w.title, stage: "popular", kind: "commcount", comm: Math.round(sc), title: `커뮤니티 언급: ${parts}`, url: "" }] }) }); comm++;
        }
      }
    }
    // 7) 읽은 주소 기록
    if (list.length) await rest("scout_seen?on_conflict=url", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify(list.map((x) => ({ url: x.url }))) });
    return j({ fetched: got.length, fresh: list.length, rows: rows.length, cast: castRows.length, add, comm, src: srcUse, keys: { naver: !!NID, kakao: !!KAKAO, yt: !!YTK, x: !!XB } });
  } catch (e) { return j({ error: String(e) }, 502); }
});
