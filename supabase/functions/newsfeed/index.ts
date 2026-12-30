import { opsDeny } from "../_shared/ops_guard.ts";
import { ANT_KEY, callAi, GEM_KEY } from "./ai.ts";
import { atTitle } from "./attitle.ts";
// 12/6 David 요청: 이야기 탭 "지금 소식". 열린 판 작품, 후보 배우, 팬이 많은 배우 이름으로 바깥 뉴스와 유튜브 영상을 모아 news_item에 넣음(183)
// 모으는 것: 캐스팅 확정, 고사, 배우 교체와 하차, 제작발표회, 촬영, 공개, 수상, 예능과 유튜브에서 한 작품 이야기, 배우 사건 사고
// 출처: 빙 뉴스 RSS와 Google 뉴스 RSS(키 없음), 유튜브 검색(YOUTUBE_API_KEY, 한 번에 2회만. watch, yt 함수와 하루 할당량 1만을 나눠 씀)
// 원문은 저장하지 않음. 제목, 출처, 시각, 썸네일 주소(원래 주소), 그리고 AI(GEMINI_API_KEY 또는 ANTHROPIC_API_KEY)가 제목과 짧은 소개글만 보고 쓴 2~3줄 요약
// 사건 사고는 "보도에 따르면"으로 보도 내용만 옮기고 추측하지 않음. 열애, 결혼 등 사생활 소식은 모으지 않음
// POST {} 실행(예약 작업 dc-newsfeed, 하루 3번). POST { dry: true } 저장 없이 결과만. POST { n: 12, yt: 2 } 조절
// 12/6 비용 계측(187): 이 함수가 부르는 바깥 API(AI, 유튜브, X, fal)를 api_usage에 하루 단위로 기록. 관리자 화면 "비용" 탭에서 봄
// 12/10 이슈 #12: 요약에 인용 화자 구분과 '확인된 출연자만' 규칙. 이슈 #35: 판 연결 검증(link_check, 판정 함수는 link.ts), POST { relink: 30 } 또는 { ids: [..], dry: true }, { relink: 30, nohide: true }는 숨기지 않고 연결과 기사 속 작품만 저장
// 12/8 캐스팅 단계(207): cast, decline, replace 기사에서 AI가 작품, 배역, 배우, 단계(검토, 확정, 고사)를 뽑아 cast_signal_add로. POST { casting: 30 } 은 지난 30일 기사 다시 읽기
const __FN = "newsfeed", __of = globalThis.fetch.bind(globalThis), __SBU = Deno.env.get("SUPABASE_URL")!, __SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const __svc = (u: string): { s: string; ai?: boolean; n?: number } | null => /generativelanguage\.googleapis\.com/.test(u) ? { s: "gemini", ai: true } : /api\.anthropic\.com/.test(u) ? { s: "anthropic", ai: true }
  : /googleapis\.com\/youtube\/v3\/search/.test(u) ? { s: "youtube", n: 100 } : /googleapis\.com\/youtube\//.test(u) ? { s: "youtube", n: 1 } : /api\.(x|twitter)\.com/.test(u) ? { s: "x", n: 1 } : /fal\.run|queue\.fal\.run/.test(u) ? { s: "fal", n: 1 } : null;
const __rec = (s: string, ok: boolean, i: number, o: number) => { const p = __of(`${__SBU}/rest/v1/rpc/api_use`, { method: "POST", headers: { apikey: __SRK, Authorization: `Bearer ${__SRK}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_svc: s, p_fn: __FN, p_calls: 1, p_in: i, p_out: o, p_err: ok ? 0 : 1 }) }).catch(() => {}); try { (globalThis as any).EdgeRuntime?.waitUntil?.(p); } catch (_) { /* */ } return p; };
globalThis.fetch = (async (input: any, init?: any) => { const url = String(input?.url || input); const r = await __of(input, init); try { const m = __svc(url); if (m) { if (m.ai && r.ok) r.clone().json().then((j: any) => { const g = j.usageMetadata || {}, a = j.usage || {}; __rec(m.s, true, g.promptTokenCount || a.input_tokens || 0, (g.candidatesTokenCount || 0) + (g.thoughtsTokenCount || 0) || a.output_tokens || 0); }).catch(() => __rec(m.s, true, 0, 0)); else __rec(m.s, r.ok, m.n || 1, 0); } } catch (_) { /* */ } return r; }) as typeof fetch;
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const YT = (Deno.env.get("YOUTUBE_API_KEY") || "").trim();
const GEM = GEM_KEY, ANT = ANT_KEY;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const rest = (p: string, i: RequestInit = {}) => fetch(`${SB}/rest/v1/${p}`, { ...i, headers: { ...H, ...(i.headers || {}) } });
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const dec = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_m, n) => String.fromCharCode(parseInt(n, 16))).trim();
const strip = (s: string) => dec(s).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const shuffle = <X,>(a: X[]) => a.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
import { looseArr } from "./sum.ts";
import { AMBIGUOUS, decide, dropReason, hasWord, parseJudge, type Ctx, type Judge } from "./link.ts";

// 종류 분류(제목 기준). 순서가 우선순위
const KIND: [string, RegExp][] = [
  ["incident", /논란|사고|입건|구속|기소|혐의|음주운전|폭행|고소|고발|경찰 조사|사과문|자숙|물의|피소|소송/],
  ["replace", /하차|교체|대체 투입|중도 하차|대타|새 얼굴로/],
  ["decline", /고사|거절|불발|출연 무산|고심 끝/],
  ["press", /제작발표회|쇼케이스|기자간담회|간담회|프레스|포토콜/],
  ["award", /수상|시상식|트로피|노미네이트|후보에 올|[남여]우(주연|조연)상|신인(연기)?상|연기상|\d관왕/],
  ["shoot", /촬영 시작|크랭크인|크랭크업|첫 촬영|촬영 현장|대본 리딩|촬영 돌입|촬영 종료/],
  ["release", /첫 방송|첫방|공개 확정|공개일|개봉|방영|공개 예정|티저|예고편|포스터 공개/],
  ["cast", /캐스팅|출연 확정|주연|합류|낙점|물망|출연 검토|출연한다/],
  ["variety", /예능|라디오|유튜브|웹예능|토크|인터뷰|비하인드|언급|밝혔|고백|털어놨/],
];
const AWQ = ["남우주연상 수상", "여우주연상 수상", "조연상 신인상 수상", "비평가협회 주연상"]; // 상 이름으로 찾는 검색어
const PRIVATE = /열애|결별|이혼|임신|출산|교제|데이트|연인|결혼|약혼|남편|아내|웨딩|파경|불륜/; // 사생활 기사는 모으지 않음
// 연예 맥락 낱말이 제목이나 소개글에 있어야 함(작품명 "노트북"이 노트북 컴퓨터 기사로 잡히던 문제)
const ENT = /드라마|영화|배우|캐스팅|출연|감독|방송|넷플릭스|티빙|디즈니|웨이브|쿠팡플레이|OTT|시청률|개봉|리메이크|주연|조연|시즌|예능|작품|연기|제작|원작|웹툰|촬영|팬미팅|시상식|소속사|아이돌|가수|컴백|뮤지컬|연극/;
// 같은 소식을 여러 매체가 쓴 경우 하나만: 제목 두 글자 묶음이 40% 넘게 겹치면 같은 소식으로 봄
const bi = (t: string) => { const s = t.replace(/[^가-힣A-Za-z0-9]/g, ""); const o = new Set<string>(); for (let i = 0; i < s.length - 1; i++) o.add(s.slice(i, i + 2)); return o; };
const same = (a: Set<string>, b: Set<string>) => { let n = 0; for (const x of a) if (b.has(x)) n++; return n / Math.max(1, Math.min(a.size, b.size)) > 0.4; };
const kindOf = (t: string) => (KIND.find(([, re]) => re.test(t)) || ["etc"])[0];

const DBG: string[] = [];
function items(x: string) {
  return [...x.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 12).map((m) => {
    const g = (t: string) => dec((m[1].match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)) || [])[1] || "");
    const title = g("title"), src = g("source") || g("News:Source");
    return { title: title.replace(/\s+-\s+[^-]+$/, "").trim(), url: (() => { const l = g("link"); const m = l.match(/[?&]url=([^&]+)/); return m ? decodeURIComponent(m[1]) : l; })(), source: src || (title.match(/\s-\s([^-]+)$/) || [])[1] || "", pub: g("pubDate"), desc: strip(g("description")).slice(0, 300) };
  });
}
// 서버(Supabase)에서는 Google 뉴스 RSS가 503을 줄 때가 많아 빙 뉴스 RSS(최신순)를 먼저 씀. 빙은 OR 묶음을 못 읽어 간단한 검색어(bq)로. 4일 지난 기사는 버림
// 12/29 David: 최애로 담은 배우(F)는 30일 치를 찾음(기본 4일)
async function rss(q: string, bq: string, days = 4) {
  const fresh = (a: ReturnType<typeof items>) => a.filter((x) => !x.pub || Date.now() - new Date(x.pub).getTime() < days * 864e5);
  try {
    const r = await fetch(`https://www.bing.com/news/search?q=${encodeURIComponent(bq)}&format=rss&setlang=ko-KR&cc=KR&qft=sortbydate%3d%221%22`, { headers: { "User-Agent": "Mozilla/5.0 (compatible; dreamcasting)", "Accept-Language": "ko-KR,ko" } });
    const x = await r.text(); const a = items(x);
    if (DBG.length < 2) DBG.push(`b ${r.status} ${x.length} ${a.length}`);
    if (a.length) return fresh(a);
  } catch (e) { if (DBG.length < 3) DBG.push("b err " + String(e).slice(0, 100)); }
  try {
    const r = await fetch(`https://news.google.com/rss/search?q=${encodeURIComponent(q + ` when:${days === 4 ? 3 : days}d`)}&hl=ko&gl=KR&ceid=KR:ko`, { headers: { "User-Agent": "Mozilla/5.0 (compatible; dreamcasting)", "Accept-Language": "ko-KR,ko" } });
    const x = await r.text(); const a = items(x);
    if (DBG.length < 4) DBG.push(`g ${r.status} ${x.length} ${a.length}`);
    return fresh(a);
  } catch (e) { if (DBG.length < 5) DBG.push("g err " + String(e).slice(0, 100)); return []; }
}
// 12/6: 곧 개봉하거나 막 공개된 화제작(TMDB 인기 순). 판이 없어도 소식을 모으려고(예: 듄: 파트 3)
const TMDB = (Deno.env.get("TMDB_TOKEN") || "").trim();
async function upcoming(): Promise<string[]> {
  if (!TMDB) return [];
  const g = async (path: string, q: Record<string, string>) => { const u = new URL("https://api.themoviedb.org/3" + path); for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v); const h: Record<string, string> = { accept: "application/json" }; if (TMDB.length > 60) h.Authorization = "Bearer " + TMDB; else u.searchParams.set("api_key", TMDB); try { const r = await fetch(u, { headers: h }); return r.ok ? (await r.json()).results || [] : []; } catch (_) { return []; } };
  const now = Date.now(), d = (x: string) => x ? (new Date(x).getTime() - now) / 864e5 : NaN;
  const [mu, mn, tv, tm, tt] = await Promise.all([g("/movie/upcoming", { language: "ko-KR", region: "KR" }), g("/movie/now_playing", { language: "ko-KR", region: "KR" }), g("/tv/on_the_air", { language: "ko-KR" }), g("/trending/movie/week", { language: "ko-KR" }), g("/trending/tv/week", { language: "ko-KR" })]);
  // 이번 주 세계 화제작(trending)도 넣음: 개봉 예정 목록 첫 쪽에 안 잡히는 대작(예: 듄: 파트 3) 보강
  const xs = [...mu, ...mn].filter((x: any) => { const k = d(x.release_date); return k > -21 && k < 75; })
    .concat(tm.filter((x: any) => { const k = d(x.release_date); return k > -30 && k < 120; }).map((x: any) => ({ ...x, popularity: (x.popularity || 0) * 2 })))
    // 드라마는 토크쇼, 뉴스, 연속극, 리얼리티를 빼고 한국 드라마이거나 아주 인기 있는 것만
    .concat([...tv, ...tt].filter((x: any) => !(x.genre_ids || []).some((g: number) => [10767, 10763, 10766, 10764].includes(g)) && (x.original_language === "ko" || (x.popularity || 0) > 120)));
  const seen = new Set<string>(); const out: { t: string; p: number }[] = [];
  for (const x of xs as any[]) { const t = String(x.title || x.name || "").trim(); if (t.length < 2 || seen.has(t) || !/[가-힣]/.test(t)) continue; seen.add(t); out.push({ t, p: x.popularity || 0 }); }
  return out.sort((a, b) => b.p - a.p).slice(0, 12).map((x) => x.t);
}
async function ytSearch(q: string) {
  if (!YT) return [];
  const u = new URL("https://www.googleapis.com/youtube/v3/search");
  for (const [k, v] of Object.entries({ part: "snippet", q, type: "video", maxResults: "4", order: "relevance", regionCode: "KR", relevanceLanguage: "ko", publishedAfter: new Date(Date.now() - 4 * 864e5).toISOString(), key: YT })) u.searchParams.set(k, v);
  const r = await fetch(u); if (!r.ok) return [];
  const d = await r.json();
  return (d.items || []).map((x: any) => ({ title: dec(x.snippet?.title || ""), url: `https://www.youtube.com/watch?v=${x.id?.videoId}`, source: x.snippet?.channelTitle || "YouTube", pub: x.snippet?.publishedAt, desc: dec(x.snippet?.description || "").slice(0, 300), thumb: x.snippet?.thumbnails?.high?.url || x.snippet?.thumbnails?.medium?.url || null }));
}
// 12/23: 공통 ai.ts. Gemini가 실패하면(잔액, 한도, 장애) Claude로 넘어감. 마감은 요청 시작부터 140초(함수 제한 150초)
let AI_END = 0;
async function ai(prompt: string): Promise<string> {
  return (await callAi(prompt, { feature: "newsfeed", primary: GEM_KEY ? "gemini" : "claude", json: true, temperature: 0, maxTokens: 8000, timeoutMs: 90000, deadline: AI_END || undefined })).text;
}
// 12/10 이슈 #35: 기사와 판 연결 검증. 제목에 작품명이 있다고 바로 잇지 않음. 규칙과 판정 함수는 link.ts(회귀 검사 tools/news_link_regress.mjs)
async function linkCtx(tids: string[]): Promise<Record<string, Ctx>> {
  if (!tids.length) return {};
  try { const r = await rest("rpc/news_link_ctx", { method: "POST", body: JSON.stringify({ p_tids: [...new Set(tids)] }) }); return r.ok ? await r.json() : {}; } catch (_) { return {}; }
}
// 엄격 모드 목록: 코드 목록 + 서버 표 ambiguous_title + app_config news_ambiguous({"titles":[...]}, 있으면). 읽기만 함
async function ambSet(): Promise<Set<string>> {
  const s = new Set<string>(AMBIGUOUS);
  try { const r = await rest("ambiguous_title?select=t&limit=2000"); if (r.ok) for (const x of await r.json() as { t: string }[]) if (x?.t) s.add(x.t); } catch (_) { /* 코드 목록만 */ }
  try { const r = await rest("app_config?k=eq.news_ambiguous&select=v"); if (r.ok) { const v = (await r.json() as { v: { titles?: unknown } }[])[0]?.v; if (Array.isArray(v?.titles)) for (const t of v.titles) if (typeof t === "string" && t) s.add(t); } } catch (_) { /* 코드 목록만 */ }
  return s;
}
// AI 판정(싼 Gemini 모델, 없으면 Claude Haiku): 기사마다 실을지(keep), 매체, 근거 한 줄, 기사가 다루는 작품 제목(works), 후보 판마다 about_work yes/no/unsure
async function judge(list: { title: string; text: string; cands: { k: string; c: Ctx }[] }[]): Promise<Record<number, Judge>> {
  const out: Record<number, Judge> = {};
  if (!(GEM || ANT) || !list.length) return out;
  const starts: number[] = []; for (let i = 0; i < list.length; i += 15) starts.push(i);
  // 15건씩 묶어 동시에 판정(다시 검증할 때 200건도 시간 안에)
  await Promise.all(starts.map(async (i) => {
    const part = list.slice(i, i + 15);
    const prompt = `아래는 한국 연예 뉴스와 유튜브 영상의 제목과 소개글이야. 캐스팅 앱 "지금 소식"에 실을지와, 함께 적은 후보 작품을 다루는 기사인지 판단해.
- keep: 배우 소식, 드라마, 영화, 웹툰, 소설 원작 작품의 캐스팅, 제작, 촬영, 공개, 수상, 배우가 나온 예능이나 인터뷰면 true. 게임 기사, 연예와 무관한 기사(경제, 기술, 정치, 군사, 작품명을 비유로 쓴 칼럼), 패션 화보나 행사 의상 사진 기사, 노래 경연 출연자 별명 기사면 false.
- medium: 기사가 다루는 대상의 매체 하나(drama, film, webtoon, novel, game, variety, music, other).
- works: 기사가 실제로 다루는 드라마, 영화, 시리즈, 웹툰 제목(기사 표기 그대로). 별명, 게임, 비유로 쓴 제목은 넣지 마.
- links: 후보 작품 키마다 about_work 값. "yes"(그 작품 자체나 그 작품의 리메이크, 출연진 이야기), "no"(같은 낱말이지만 다른 대상: 게임, 별명, 일반 명사, 의상, 비유), "unsure"(판단하기 어려움).
- reason: 판단 근거 한 줄(40자 안팎).
JSON 배열로만 답해: [{"i":번호,"keep":true,"medium":"drama","works":["제목"],"links":{"키":"yes"},"reason":"근거"}]
${part.map((x, k) => `${i + k}. ${x.title}${x.text ? " / " + x.text.slice(0, 220) : ""}${x.cands.length ? "\n   후보: " + x.cands.map((c) => `[${c.k}] 《${c.c.title}》(${c.c.kind || "작품"}${c.c.year ? ", " + c.c.year : ""}${c.c.people.length ? ", " + c.c.people.slice(0, 6).join(", ") : ""})`).join(" ") : ""}`).join("\n")}`;
    try { Object.assign(out, parseJudge(await ai(prompt))); } catch (_) { /* 판정 없이: 흔한 낱말, 짧은 작품명은 잇지 않음 */ }
  }));
  return out;
}

const KINDS = "cast(캐스팅 확정, 출연 논의), decline(출연 고사), replace(배우 교체, 하차), press(제작발표회, 간담회), shoot(촬영, 대본 리딩), release(공개, 방송, 개봉, 예고편), award(수상, 후보), variety(예능, 유튜브, 인터뷰에서 작품이나 배역 이야기), incident(사건 사고, 논란), etc(그 밖)";

// 요약: 제목과 짧은 소개글에 있는 내용만으로 2~3줄. 종류도 한 번 더 확인
// 12/30: 못 받은 항목(답이 깨짐, 제목이 안 맞음)만 모아 두 번까지 더 물음. 이유는 DBG에
type SumIn = { title: string; source: string | null; media: string; desc?: string | null };
async function summarize(items: SumIn[]) {
  const sum: Record<number, { s?: string; k?: string }> = {};
  if (!GEM && !ANT) return sum;
  for (let round = 0; round < 3; round++) {
    const todo = items.map((_, i) => i).filter((i) => !sum[i]?.s), size = round ? 6 : 12, parts: number[][] = [];
    if (!todo.length || AI_END - Date.now() < 25000) break;
    for (let i = 0; i < todo.length; i += size) parts.push(todo.slice(i, i + size));
    await Promise.all(parts.map(async (part) => {
      const prompt = `아래는 한국 연예 뉴스와 유튜브 영상의 제목과 짧은 소개글이야. 각 항목마다 한국어 요약 2~3문장을 써 줘.
규칙: 제목과 소개글에 있는 사실만 쓰고 추측하거나 평가하지 마. 쓸 내용이 적으면 한 문장이면 돼. "제목에 적혀 있어요", "기사에서 다뤘어요"처럼 기사 자체를 설명하는 말과 매체 이름은 쓰지 마.
화자: 따옴표로 인용된 말은 누가 했는지 제목이나 소개글에 적힌 대로만 밝혀. 화자가 적혀 있지 않으면 특정 사람의 말로 쓰지 말고 "~라는 말이 나왔어요"처럼 써.
출연자: 제목이나 소개글에 출연, 참석, 합류한다고 적힌 사람만 출연자로 써. 이름만 언급된 사람(비교, 회상, 다른 작품 이야기)을 출연자나 참석자로 쓰지 마. 영상 소개글의 해시태그나 추천 영상 이름도 출연 근거가 아니야. 사건 사고, 논란은 "보도에 따르면"으로 시작하고 혐의는 확정된 사실처럼 쓰지 마. 줄표(\u2014)와 가운뎃점(\u00b7)을 쓰지 마. 존댓말 "~해요"체로.
그리고 종류를 하나 골라: ${KINDS}
t에는 그 항목 제목의 앞 12글자를 그대로 옮겨 적고(매체 이름은 빼고, 큰따옴표는 빼고), 바로 그 항목의 요약만 s에 써. 다른 항목의 내용을 섞지 마. s 안에서는 큰따옴표 대신 작은따옴표를 써.
JSON 배열로만 답해: [{"i":번호,"t":"제목 앞 12글자","s":"요약","k":"종류"}]
${part.map((i, n) => { const x = items[i]; return `${n}. 제목: ${x.title}${x.source ? ` / 매체: ${x.media === "yt" ? "영상 " : ""}${x.source}` : ""}${x.desc ? " / 소개글: " + x.desc.slice(0, 200) : ""}`; }).join("\n")}`;
      let t = "";
      try {
        t = await ai(prompt); const a = looseArr(t); let miss = 0;
        for (const o of a) { const at = atTitle(part.map((i) => items[i].title), +o.i, o.t); if (at >= 0 && o.s) sum[part[at]] = { s: o.s, k: o.k }; else miss++; }
        if (!a.length || miss) DBG.push(`sum ${round} n${part.length} got${a.length} miss${miss} ${!a.length ? t.slice(0, 160) : ""}`);
      } catch (e) { DBG.push(`sum ${round} err ${String(e).slice(0, 140)}`); }
    }));
  }
  return sum;
}
const tidy = (s?: string) => (s || "").replace(/[\u2014\u00b7]/g, ", ").slice(0, 400) || null;

// 12/6: 수상 기사에서 "배우 본인이 실제로 받은 상"만 뽑아 award_news에 넣음. honors가 Wikidata 기록과 합쳐 배우 페이지 수상 칸에 보여 줌
const NOCER = /^(국제 ?영화제|영화제|시상식|연말 시상식)?\s*(영화 ?부문|드라마 ?부문)?\s*([남여]우|[남녀]자|최우수|우수|주연|조연|신인|연기|배우|인기|스타|대상|공로|상|\s)+$/; // 시상식 이름이 없는 상
type AwIn = { id?: number; url: string; title: string; summary: string | null; names: string[]; pub?: string | null };
async function awardsFrom(list: AwIn[]) {
  const xs = list.filter((x) => x.names?.length);
  if (!xs.length) return 0;
  const prompt = `다음은 연예 수상 기사 제목과 요약이야. 각 기사에서 배우 본인이 실제로 받은 개인 상만 뽑아.
- 후보 지명, 노미네이트, 수상 예정, 작품이 받은 작품상, 감독상, 각본상은 빼.
- 그 배우가 직접 받은 대상, 연기상, 신인상, 인기상은 넣어.
- name은 기사에 함께 적은 배우 목록 안의 이름 그대로.
- award는 시상식과 부문을 한국어로 짧게(예: "LA비평가협회상 여우주연상", "AAA 2026 대상").
- work는 그 상을 받은 작품명(기사에 없으면 빈 문자열), year는 시상 연도 숫자.
- 이번에 새로 받은 상만 넣어. 예전에 받은 상을 소개하거나 추모, 전속계약, 인터뷰 기사에 경력으로 적힌 상은 빼.
- 어느 시상식인지 이름이 적혀 있지 않으면(예: 그냥 "남우주연상", "국제영화제 여우주연상", "2관왕") 넣지 마.
- 확실하지 않으면 넣지 마.
JSON 배열로만 답해: [{"i":번호,"name":"","award":"","work":"","year":2026}]
${xs.map((x, i) => `${i}. 배우 목록: ${x.names.join(", ")} / 제목: ${x.title} / 요약: ${x.summary || ""}`).join("\n")}`;
  let a: { i: number; name: string; award: string; work?: string; year?: number }[] = [];
  try { a = looseArr(await ai(prompt)); } catch (_) { return 0; }
  const rows = a.filter((o) => xs[+o.i] && o.name && o.award && xs[+o.i].names.includes(o.name) && !NOCER.test(String(o.award).trim()) && !/작품상|프로그램상|감독상|각본상/.test(String(o.award))).map((o) => {
    const x = xs[+o.i]; const y = +(o.year || 0) || (x.pub ? new Date(x.pub).getFullYear() : new Date().getFullYear());
    return { name: o.name, award: String(o.award).replace(/[—·]/g, ", ").slice(0, 120), work: (o.work || "").replace(/^[《'"‘“]|[》'"’”]$/g, "").slice(0, 80) || null, year: y, url: x.url, news_id: x.id ?? null };
  });
  if (!rows.length) return 0;
  await rest("award_news?on_conflict=name,award,year", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify(rows) });
  return rows.length;
}

// 12/8 David(207): 캐스팅 기사에서 "작품, 배역, 배우, 단계"를 뽑아 cast_signal로. 검토 보도(rumor)는 판 배역의 첫 소문 시각으로,
// 확정(confirmed)은 관리자 "캐스팅 발표" 탭에서 한 번 눌러 결과 발표(발표 전에 맞힌 팬에게 적중 카드). 판이 없는 작품은 판 제안 대기열로
type CsIn = { id?: number; title: string; summary: string | null; names: string[]; pub?: string | null };
async function castingFrom(list: CsIn[]) {
  const xs = list.filter((x) => x.id);
  if (!xs.length) return 0;
  const prompt = `다음은 한국 연예 캐스팅 기사 제목과 요약이야. 각 기사에서 "어느 작품의 어느 배역을 어느 배우가" 맡는지, 그 단계를 뽑아.
- stage: rumor(출연 제안을 받음, 검토 중, 긍정 검토, 물망, 논의 중, 유력), confirmed(출연 확정, 캐스팅 확정, 공식 발표, 합류 확정), declined(고사, 거절, 불발, 하차)
- work는 기사 속 작품 제목 그대로(따옴표, 가제 표시는 빼고). 작품 제목이 없으면 넣지 마.
- ch는 기사에 나온 배역 이름(예: "개리", "황제 왕언"이면 "왕언"). 없으면 빈 문자열. 지어내지 마.
- name은 배우 이름 그대로. 감독, 작가, 제작사는 넣지 마. 한 기사에 배우가 여럿이면 줄을 나눠.
- 확실하지 않으면 넣지 마.
JSON 배열로만 답해: [{"i":번호,"work":"","ch":"","name":"","stage":"rumor"}]
${xs.map((x, i) => `${i}. 제목: ${x.title} / 요약: ${x.summary || ""}`).join("\n")}`;
  let a: { i: number; work: string; ch?: string; name: string; stage: string }[] = [];
  try { a = looseArr(await ai(prompt)); } catch (_) { return 0; }
  const rows = a.filter((o) => xs[+o.i] && o.work && o.name && ["rumor", "confirmed", "declined"].includes(o.stage)).map((o) => {
    const x = xs[+o.i];
    return { news_id: x.id, work: String(o.work).replace(/^[《'"‘“]|[》'"’”]$/g, "").trim(), ch: (o.ch || "").trim(), name: String(o.name).trim(), stage: o.stage, pub: x.pub || null };
  });
  if (!rows.length) return 0;
  const r = await rest("rpc/cast_signal_add", { method: "POST", body: JSON.stringify({ rows }) });
  return r.ok ? await r.json() : 0;
}

Deno.serve(async (req) => {
  const deny = await opsDeny(req); if (deny) return deny;
  const b = await req.json().catch(() => ({})) as { dry?: boolean; n?: number; yt?: number; awards?: boolean; casting?: number; relink?: number; ids?: number[]; nohide?: boolean; resum?: number };
  AI_END = Date.now() + 140000; DBG.length = 0;
  // 12/10 이슈 #35: 이미 모은 기사의 판 연결 다시 검증. { relink: 30 } 최근 30일 보이는 기사, { ids: [..] } 지정 기사(숨긴 것 포함, 회귀 확인), dry면 저장 없이 결과만
  // 지금 소식에 싣지 않을 기사(수집 단계 제외 사유가 있거나 AI keep false)는 숨김(hidden, 지우지 않음). 숨긴 기사를 다시 보이게 하지는 않음
  if (b.relink || b.ids?.length) {
    try {
      const q = b.ids?.length ? `id=in.(${b.ids.map(Number).filter(Number.isFinite).join(",")})` : `hidden=not.is.true&pub=gt.${new Date(Date.now() - Math.min(60, +b.relink!) * 864e5).toISOString()}`;
      const xs = await (await rest(`news_item?select=id,title,summary,tids,link_check,hidden&${q}&order=id&limit=400`)).json() as { id: number; title: string; summary: string | null; tids: string[]; link_check: any; hidden: boolean }[];
      const tps = await (await rest(`topics?select=id,title&limit=3000`)).json() as { id: string; title: string }[];
      const cand = xs.map((x) => [...new Set([...(x.tids || []), ...((x.link_check?.reported_tids as string[]) || []), ...tps.filter((t) => t.title.length >= 2 && hasWord(x.title, t.title)).map((t) => t.id)])].slice(0, 6));
      const [ctx, amb] = await Promise.all([linkCtx(cand.flat()), ambSet()]);
      const jd = await judge(xs.map((x, i) => ({ title: x.title, text: x.summary || "", cands: cand[i].filter((k) => ctx[k]).map((k) => ({ k, c: ctx[k] })) })));
      const res: unknown[] = []; let changed = 0, hid = 0;
      for (let i = 0; i < xs.length; i++) {
        const x = xs[i]; const r = decide(x.title, x.summary || "", cand[i], ctx, jd[i], amb);
        if (x.link_check?.reported) r.tids = r.tids.filter((t) => !(x.link_check.reported_tids || []).includes(t)); // 신고로 끊은 연결은 다시 잇지 않음
        const drop = dropReason({ title: x.title, desc: x.summary || "" }, cand[i].some((t) => /게임/.test(ctx[t]?.kind || "")));
        // 12/11: nohide면 숨기지 않고 숨김 후보만 표시(hide_suggest). 판 연결과 기사 속 작품(works)만 저장
        const hideWant = !x.hidden && (r.check.keep === false || !!drop), hide = hideWant && !b.nohide;
        const diff = JSON.stringify([...(x.tids || [])].sort()) !== JSON.stringify([...r.tids].sort());
        res.push({ id: x.id, t: x.title.slice(0, 60), from: x.tids, to: r.tids, keep: r.check.keep, drop, medium: r.check.medium, reason: r.check.reason, why: r.check.why, hide });
        if (b.dry) continue;
        if (diff) changed++; if (hide) hid++;
        await rest(`news_item?id=eq.${x.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ tids: r.tids, link_check: { ...(x.link_check || {}), ...r.check, ...(drop ? { drop } : {}), ...(hideWant && !hide ? { hide_suggest: true } : {}) }, ...(hide ? { hidden: true } : {}) }) });
      }
      return j({ n: xs.length, changed, hidden: hid, dry: !!b.dry, res });
    } catch (e) { return j({ error: String(e) }, 502); }
  }
  // 요약이 빈 지난 소식 채우기: { resum: 4 } (최근 4일). 소개글은 제목으로 다시 찾아 붙이고, 못 찾은 소식은 제목만으로 지어내지 않게 비워 둠. dry면 저장 없이 결과만
  if (b.resum) {
    try {
      const xs = await (await rest(`news_item?select=id,title,source,media&summary=is.null&hidden=not.is.true&created_at=gt.${new Date(Date.now() - Math.min(30, +b.resum) * 864e5).toISOString()}&order=id.desc&limit=60`)).json() as (SumIn & { id: number })[];
      const nz = (t: string) => t.replace(/[^가-힣A-Za-z0-9]/g, "").slice(0, 16), all = xs.length; let q = 0;
      await Promise.all(Array.from({ length: 6 }, async () => { while (q < xs.length && AI_END - Date.now() > 70000) { const x = xs[q++]; if (x.media === "yt") continue; const h = (await rss(x.title, x.title, 14)).find((o) => nz(o.title) === nz(x.title)); if (h && h.desc.length > 40) x.desc = h.desc; } }));
      for (let i = xs.length - 1; i >= 0; i--) if (!xs[i].desc) xs.splice(i, 1);
      DBG.length = 0; const sm = await summarize(xs); let k = 0;
      if (!b.dry) for (let i = 0; i < xs.length; i++) if (sm[i]?.s) { await rest(`news_item?id=eq.${xs[i].id}&summary=is.null`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ summary: tidy(sm[i].s) }) }); k++; }
      return j({ from: all, found: xs.length, saved: k, dbg: DBG, res: xs.map((x, i) => [x.id, x.title.slice(0, 40), sm[i]?.s || null, b.dry ? x.desc : undefined]) });
    } catch (e) { return j({ error: String(e) }, 502); }
  }
  // 지난 캐스팅 기사 다시 읽기: { casting: 30 } (최근 30일)
  if (b.casting) {
    try {
      const xs = await (await rest(`news_item?select=id,title,summary,names,pub&kind=in.(cast,decline,replace)&hidden=not.is.true&created_at=gt.${new Date(Date.now() - Math.min(90, +b.casting) * 864e5).toISOString()}&order=id&limit=300`)).json() as CsIn[];
      let k = 0; for (let i = 0; i < xs.length; i += 15) k += await castingFrom(xs.slice(i, i + 15));
      return j({ casting: k, from: xs.length });
    } catch (e) { return j({ error: String(e) }, 502); }
  }
  const n = Math.min(20, Math.max(4, Number(b.n) || 12)), ny = Math.min(4, Math.max(0, b.yt ?? 2));
  try {
    // 지난 수상 소식 다시 읽기: { awards: true }
    if (b.awards) {
      const xs = await (await rest(`news_item?select=id,url,title,summary,names,pub&kind=eq.award&hidden=not.is.true&created_at=gt.${new Date(Date.now() - 30 * 864e5).toISOString()}&limit=200`)).json() as AwIn[];
      let k = 0; for (let i = 0; i < xs.length; i += 15) k += await awardsFrom(xs.slice(i, i + 15));
      return j({ awards: k, from: xs.length });
    }
    const now = new Date().toISOString();
    // 열린 판(표가 많은 순 40개 중 무작위 n개), 그 판의 후보 배우(표 많은 순 60명 중 n명), 팬이 많은 배우(상위 20명 중 n명)
    const topics = await (await rest(`topics?select=id,title,kind:work->>kind&closed_at=is.null&opens_at=lte.${now}&closes_at=gt.${now}&limit=400`)).json() as { id: string; title: string; kind: string | null }[];
    const tv = await (await rest("rpc/news_targets", { method: "POST", body: "{}" })).json().catch(() => null) as { topics?: string[]; people?: string[]; fans?: string[] } | null;
    const hotT = new Set(tv?.topics || []), T = shuffle(topics.filter((t) => hotT.size ? hotT.has(t.id) : true)).slice(0, n);
    const P = shuffle(tv?.people || []).slice(0, n), F = shuffle(tv?.fans || []).slice(0, Math.ceil(n / 2));
    const FS = new Set(tv?.fans || []); // 최애(user_fav, fan_follows) 배우. 판과 이어지지 않은 소식(화보, 인터뷰)도 남김
    const names = [...new Set([...(tv?.people || []), ...(tv?.fans || [])])].filter((x) => x && x.length >= 2);
    const seen = new Set((await (await rest(`news_item?select=url&created_at=gt.${new Date(Date.now() - 20 * 864e5).toISOString()}&limit=5000`)).json() as { url: string }[]).map((x) => x.url));
    const recentT = new Set((await (await rest(`news_item?select=title&created_at=gt.${new Date(Date.now() - 20 * 864e5).toISOString()}&limit=3000`)).json() as { title: string }[]).map((x) => x.title.replace(/[^가-힣A-Za-z0-9]/g, "").slice(0, 18)));
    const recentB = (await (await rest(`news_item?select=title&created_at=gt.${new Date(Date.now() - 4 * 864e5).toISOString()}&limit=1000`)).json() as { title: string }[]).map((x) => x.title);
    const raw: { title: string; url: string; source: string; pub: string; desc: string; thumb?: string | null; media: string; q: string; aw?: boolean }[] = [];
    const WORK = "(캐스팅 OR 출연 OR 제작발표회 OR 촬영 OR 공개 OR 고사 OR 하차 OR 교체 OR 예능 OR 리메이크 OR 실사화)";
    for (const t of T) for (const it of await rss(`"${t.title}" ${WORK}`, `"${t.title}"`)) raw.push({ ...it, media: "news", q: t.title });
    for (const p of [...P, ...F]) for (const it of await rss(`"${p}" (배우 OR 드라마 OR 영화 OR 예능 OR 캐스팅)`, `${p} 배우`, FS.has(p) ? 30 : 4)) raw.push({ ...it, media: "news", q: p });
    for (const p of shuffle(F.length ? F : P).slice(0, ny)) for (const it of await ytSearch(`${p} 인터뷰 예능 작품`)) raw.push({ ...it, media: "yt", q: p });
    // 12/30 David(설경구 플로리다영화비평가협회 남우주연상을 놓침): 판 후보나 최애가 아닌 배우의 상도 찾도록 이름 없이 상 이름으로 찾음. 우리 배우 이름이 든 기사만 아래에서 남김
    for (const q of AWQ) for (const it of await rss(`${q} 배우`, `${q} 배우`)) raw.push({ ...it, media: "news", q, aw: true });
    // 개봉 예정, 막 공개된 화제작: 인기 상위 12편 중 무작위 4편은 기사, 1편은 공식 예고편 영상
    const U = shuffle(await upcoming()).slice(0, 4);
    for (const u of U) for (const it of await rss(`"${u}" (개봉 OR 예고편 OR 공개 OR 시사회 OR 캐스팅 OR 출연 OR 내한)`, `"${u}" 영화`)) raw.push({ ...it, media: "news", q: u });
    for (const u of U.slice(0, Math.min(1, ny))) for (const it of await ytSearch(`${u} 공식 예고편`)) raw.push({ ...it, media: "yt", q: u });
    // 걸러내기: 처음 보는 주소, 비슷한 제목 중복 제거, 사생활 제외, 작품명이나 배우 이름이 실제로 제목에 들어 있는 것만
    // 12/10 이슈 #35: 같은 자리에서 게임 기사(게임 원작 판이 아닐 때), 연예와 무관한 기사(경제, 군사, 칼럼), 판 제목을 예능 별명으로 쓴 기사도 뺌
    const topicT = new Set(topics.map((t) => t.title)), gameT = new Set(topics.filter((t) => /게임/.test(t.kind || "")).map((t) => t.title));
    const fresh: typeof raw = [], fb: Set<string>[] = recentB.map(bi);
    for (const it of raw) {
      if (!it.url || !it.title || seen.has(it.url) || PRIVATE.test(it.title)) continue;
      if (dropReason({ title: it.title, desc: it.desc, q: it.q, qIsTopic: topicT.has(it.q) }, gameT.has(it.q) || [...gameT].some((g) => hasWord(it.title, g)))) continue;
      const key = it.title.replace(/[^가-힣A-Za-z0-9]/g, "").slice(0, 18); if (recentT.has(key)) continue;
      if (it.aw ? kindOf(it.title) !== "award" : !(hasWord(it.title, it.q) || (it.media === "yt" && it.title.includes(it.q)))) continue;
      if (it.media !== "yt" && !ENT.test(it.title + " " + it.desc)) continue;
      it.title = it.title.replace(/·+/g, ", ");
      const bg = bi(it.title); if (fb.some((x) => same(x, bg))) continue; fb.push(bg);
      recentT.add(key); seen.add(it.url); fresh.push(it);
    }
    const items = fresh.map((it) => ({
      url: it.url, title: it.title.slice(0, 200), source: it.source.slice(0, 60), pub: it.pub ? new Date(it.pub).toISOString() : now, media: it.media, thumb: it.thumb || null, desc: it.desc, aw: !!it.aw,
      kind: kindOf(it.title + " " + (it.media === "yt" ? "유튜브" : "")),
      tids: topics.filter((t) => t.title.length >= 2 && hasWord(it.title, t.title)).map((t) => t.id).slice(0, 4),
      names: names.filter((p) => hasWord(it.title, p) || (it.media === "yt" && it.title.includes(p))).slice(0, 6),
    })).filter((x) => x.kind !== "etc" || x.tids.length || x.names.some((n) => FS.has(n))) as { url: string; title: string; source: string; pub: string; media: string; thumb: string | null; desc: string; kind: string; tids: string[]; names: string[]; aw?: boolean; lc?: unknown }[];
    // 12/10 이슈 #35: 판 연결 검증(link.ts decide)과 기사 적합성. AI가 싣지 않기로 한 기사는 버림. 판정과 근거는 news_item.link_check에
    {
      const [ctx, amb] = await Promise.all([linkCtx(items.flatMap((x) => x.tids)), ambSet()]);
      const jd = await judge(items.map((x) => ({ title: x.title, text: x.desc || "", cands: x.tids.filter((k) => ctx[k]).map((k) => ({ k, c: ctx[k] })) })));
      const keep: typeof items = [];
      items.forEach((x, i) => {
        if (jd[i] && jd[i].keep === false) return;
        const r = decide(x.title, x.desc || "", x.tids, ctx, jd[i], amb);
        x.tids = r.tids; x.lc = r.check;
        if (x.kind === "etc" && !x.tids.length && !x.names.some((n) => FS.has(n))) return;
        keep.push(x);
      });
      items.length = 0; items.push(...keep);
    }
    const sum = await summarize(items);
    const OKK = new Set(["cast", "decline", "replace", "press", "shoot", "release", "award", "variety", "incident", "etc"]);
    const allRows = items.map((x, i) => ({ url: x.url, title: x.title, source: x.source, pub: x.pub, media: x.media, thumb: x.thumb, kind: OKK.has(sum[i]?.k || "") ? sum[i].k : x.kind, summary: tidy(sum[i]?.s), tids: x.tids, names: x.names, link_check: x.lc || null }));
    // 12/6: 기사에 함께 나온 배우도 모두 잇기(대상 배우만 넣던 것을 보강)
    await Promise.all(allRows.map(async (r) => { try { const m = await (await rest("rpc/news_names", { method: "POST", body: JSON.stringify({ p_text: r.title + " " + (r.summary || "") }) })).json(); if (Array.isArray(m)) r.names = [...new Set([...m, ...r.names])].slice(0, 6); } catch (_) { /* 그대로 */ } }));
    // 상 이름으로 찾은 기사는 우리 배우가 없으면 버림
    const rows = allRows.filter((r, i) => !items[i].aw || r.names.length);
    let ids: Record<string, number> = {};
    if (!b.dry && rows.length) { const r = await rest("news_item?on_conflict=url&select=id,url", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=representation" }, body: JSON.stringify(rows) }); if (!r.ok) return j({ error: await r.text() }, 502); try { for (const x of await r.json() as { id: number; url: string }[]) ids[x.url] = x.id; } catch (_) { ids = {}; } }
    let aw = 0; if (!b.dry) { try { aw = await awardsFrom(rows.filter((r) => r.kind === "award").map((r) => ({ ...r, id: ids[r.url] })) as AwIn[]); } catch (_) { /* 다음 수집 때 */ } }
    let cs = 0; if (!b.dry) { try { const c = rows.filter((r) => ["cast", "decline", "replace"].includes(r.kind) && ids[r.url]).map((r) => ({ ...r, id: ids[r.url] })); for (let i = 0; i < c.length; i += 15) cs += await castingFrom(c.slice(i, i + 15)); } catch (_) { /* 다음 수집 때 */ } }
    return j({ awards: aw, casting: cs, upcoming: U, topics: T.length, people: P.length + F.length, raw: raw.length, saved: rows.length, ai: GEM ? "gemini" : ANT ? "claude" : "none", dbg: DBG, sample: rows.slice(0, 6).map((r) => [r.kind, r.title, r.summary]) });
  } catch (e) { return j({ error: String(e) }, 502); }
});
