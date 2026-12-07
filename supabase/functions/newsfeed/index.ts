// 12/6 David 요청: 이야기 탭 "지금 소식". 열린 판 작품, 후보 배우, 팬이 많은 배우 이름으로 바깥 뉴스와 유튜브 영상을 모아 news_item에 넣음(183)
// 모으는 것: 캐스팅 확정, 고사, 배우 교체와 하차, 제작발표회, 촬영, 공개, 수상, 예능과 유튜브에서 한 작품 이야기, 배우 사건 사고
// 출처: 빙 뉴스 RSS와 Google 뉴스 RSS(키 없음), 유튜브 검색(YOUTUBE_API_KEY, 한 번에 2회만. watch, yt 함수와 하루 할당량 1만을 나눠 씀)
// 원문은 저장하지 않음. 제목, 출처, 시각, 썸네일 주소(원래 주소), 그리고 AI(GEMINI_API_KEY 또는 ANTHROPIC_API_KEY)가 제목과 짧은 소개글만 보고 쓴 2~3줄 요약
// 사건 사고는 "보도에 따르면"으로 보도 내용만 옮기고 추측하지 않음. 열애, 결혼 등 사생활 소식은 모으지 않음
// POST {} 실행(예약 작업 dc-newsfeed, 하루 3번). POST { dry: true } 저장 없이 결과만. POST { n: 12, yt: 2 } 조절
// 12/6 비용 계측(187): 이 함수가 부르는 바깥 API(AI, 유튜브, X, fal)를 api_usage에 하루 단위로 기록. 관리자 화면 "비용" 탭에서 봄
const __FN = "newsfeed", __of = globalThis.fetch.bind(globalThis), __SBU = Deno.env.get("SUPABASE_URL")!, __SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const __svc = (u: string): { s: string; ai?: boolean; n?: number } | null => /generativelanguage\.googleapis\.com/.test(u) ? { s: "gemini", ai: true } : /api\.anthropic\.com/.test(u) ? { s: "anthropic", ai: true }
  : /googleapis\.com\/youtube\/v3\/search/.test(u) ? { s: "youtube", n: 100 } : /googleapis\.com\/youtube\//.test(u) ? { s: "youtube", n: 1 } : /api\.(x|twitter)\.com/.test(u) ? { s: "x", n: 1 } : /fal\.run|queue\.fal\.run/.test(u) ? { s: "fal", n: 1 } : null;
const __rec = (s: string, ok: boolean, i: number, o: number) => { const p = __of(`${__SBU}/rest/v1/rpc/api_use`, { method: "POST", headers: { apikey: __SRK, Authorization: `Bearer ${__SRK}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_svc: s, p_fn: __FN, p_calls: 1, p_in: i, p_out: o, p_err: ok ? 0 : 1 }) }).catch(() => {}); try { (globalThis as any).EdgeRuntime?.waitUntil?.(p); } catch (_) { /* */ } return p; };
globalThis.fetch = (async (input: any, init?: any) => { const url = String(input?.url || input); const r = await __of(input, init); try { const m = __svc(url); if (m) { if (m.ai && r.ok) r.clone().json().then((j: any) => { const g = j.usageMetadata || {}, a = j.usage || {}; __rec(m.s, true, g.promptTokenCount || a.input_tokens || 0, (g.candidatesTokenCount || 0) + (g.thoughtsTokenCount || 0) || a.output_tokens || 0); }).catch(() => __rec(m.s, true, 0, 0)); else __rec(m.s, r.ok, m.n || 1, 0); } } catch (_) { /* */ } return r; }) as typeof fetch;
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const YT = (Deno.env.get("YOUTUBE_API_KEY") || "").trim();
const GEM = (Deno.env.get("GEMINI_API_KEY") || "").trim(), ANT = (Deno.env.get("ANTHROPIC_API_KEY") || "").trim();
const GMODEL = (Deno.env.get("GEMINI_MODEL") || "gemini-3.8-flash").trim();
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const rest = (p: string, i: RequestInit = {}) => fetch(`${SB}/rest/v1/${p}`, { ...i, headers: { ...H, ...(i.headers || {}) } });
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const dec = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_m, n) => String.fromCharCode(parseInt(n, 16))).trim();
const strip = (s: string) => dec(s).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const shuffle = <X,>(a: X[]) => a.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
const PART = /^(은|는|이|가|을|를|의|에|와|과|도|로|으로|에서|처럼|까지|만|보다|,|\s|'|"|’|”|·|$)/;
function hasWord(h: string, w: string) { let i = h.indexOf(w); while (i >= 0) { const b = i > 0 ? h[i - 1] : ""; if (!/[가-힣A-Za-z]/.test(b) && PART.test(h.slice(i + w.length))) return true; i = h.indexOf(w, i + 1); } return false; }

// 종류 분류(제목 기준). 순서가 우선순위
const KIND: [string, RegExp][] = [
  ["incident", /논란|사고|입건|구속|기소|혐의|음주운전|폭행|고소|고발|경찰 조사|사과문|자숙|물의|피소|소송/],
  ["replace", /하차|교체|대체 투입|중도 하차|대타|새 얼굴로/],
  ["decline", /고사|거절|불발|출연 무산|고심 끝/],
  ["press", /제작발표회|쇼케이스|기자간담회|간담회|프레스|포토콜/],
  ["award", /수상|시상식|트로피|노미네이트|후보에 올/],
  ["shoot", /촬영 시작|크랭크인|크랭크업|첫 촬영|촬영 현장|대본 리딩|촬영 돌입|촬영 종료/],
  ["release", /첫 방송|첫방|공개 확정|공개일|개봉|방영|공개 예정|티저|예고편|포스터 공개/],
  ["cast", /캐스팅|출연 확정|주연|합류|낙점|물망|출연 검토|출연한다/],
  ["variety", /예능|라디오|유튜브|웹예능|토크|인터뷰|비하인드|언급|밝혔|고백|털어놨/],
];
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
async function rss(q: string, bq: string) {
  const fresh = (a: ReturnType<typeof items>) => a.filter((x) => !x.pub || Date.now() - new Date(x.pub).getTime() < 4 * 864e5);
  try {
    const r = await fetch(`https://www.bing.com/news/search?q=${encodeURIComponent(bq)}&format=rss&setlang=ko-KR&cc=KR&qft=sortbydate%3d%221%22`, { headers: { "User-Agent": "Mozilla/5.0 (compatible; dreamcasting)", "Accept-Language": "ko-KR,ko" } });
    const x = await r.text(); const a = items(x);
    if (DBG.length < 2) DBG.push(`b ${r.status} ${x.length} ${a.length}`);
    if (a.length) return fresh(a);
  } catch (e) { if (DBG.length < 3) DBG.push("b err " + String(e).slice(0, 100)); }
  try {
    const r = await fetch(`https://news.google.com/rss/search?q=${encodeURIComponent(q + " when:3d")}&hl=ko&gl=KR&ceid=KR:ko`, { headers: { "User-Agent": "Mozilla/5.0 (compatible; dreamcasting)", "Accept-Language": "ko-KR,ko" } });
    const x = await r.text(); const a = items(x);
    if (DBG.length < 4) DBG.push(`g ${r.status} ${x.length} ${a.length}`);
    return fresh(a);
  } catch (e) { if (DBG.length < 5) DBG.push("g err " + String(e).slice(0, 100)); return []; }
}
async function ytSearch(q: string) {
  if (!YT) return [];
  const u = new URL("https://www.googleapis.com/youtube/v3/search");
  for (const [k, v] of Object.entries({ part: "snippet", q, type: "video", maxResults: "4", order: "relevance", regionCode: "KR", relevanceLanguage: "ko", publishedAfter: new Date(Date.now() - 4 * 864e5).toISOString(), key: YT })) u.searchParams.set(k, v);
  const r = await fetch(u); if (!r.ok) return [];
  const d = await r.json();
  return (d.items || []).map((x: any) => ({ title: dec(x.snippet?.title || ""), url: `https://www.youtube.com/watch?v=${x.id?.videoId}`, source: x.snippet?.channelTitle || "YouTube", pub: x.snippet?.publishedAt, desc: dec(x.snippet?.description || "").slice(0, 300), thumb: x.snippet?.thumbnails?.high?.url || x.snippet?.thumbnails?.medium?.url || null }));
}
async function ai(prompt: string): Promise<string> {
  if (GEM) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GMODEL}:generateContent?key=${GEM}`, { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(90000),
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 0 } }) });
    const o = await r.json(); if (!r.ok) throw new Error("gemini " + JSON.stringify(o).slice(0, 200));
    return o.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("") || "";
  }
  if (ANT) {
    const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": ANT, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: "claude-haiku-5-5", max_tokens: 3000, messages: [{ role: "user", content: prompt }] }) });
    const o = await r.json(); if (!r.ok) throw new Error("claude " + JSON.stringify(o).slice(0, 200));
    return (o.content || []).map((c: { text?: string }) => c.text || "").join("");
  }
  return "";
}
const KINDS = "cast(캐스팅 확정, 출연 논의), decline(출연 고사), replace(배우 교체, 하차), press(제작발표회, 간담회), shoot(촬영, 대본 리딩), release(공개, 방송, 개봉, 예고편), award(수상, 후보), variety(예능, 유튜브, 인터뷰에서 작품이나 배역 이야기), incident(사건 사고, 논란), etc(그 밖)";

Deno.serve(async (req) => {
  const b = await req.json().catch(() => ({})) as { dry?: boolean; n?: number; yt?: number };
  const n = Math.min(20, Math.max(4, Number(b.n) || 12)), ny = Math.min(4, Math.max(0, b.yt ?? 2));
  try {
    const now = new Date().toISOString();
    // 열린 판(표가 많은 순 40개 중 무작위 n개), 그 판의 후보 배우(표 많은 순 60명 중 n명), 팬이 많은 배우(상위 20명 중 n명)
    const topics = await (await rest(`topics?select=id,title&closed_at=is.null&opens_at=lte.${now}&closes_at=gt.${now}&limit=400`)).json() as { id: string; title: string }[];
    const tv = await (await rest("rpc/news_targets", { method: "POST", body: "{}" })).json().catch(() => null) as { topics?: string[]; people?: string[]; fans?: string[] } | null;
    const hotT = new Set(tv?.topics || []), T = shuffle(topics.filter((t) => hotT.size ? hotT.has(t.id) : true)).slice(0, n);
    const P = shuffle(tv?.people || []).slice(0, n), F = shuffle(tv?.fans || []).slice(0, Math.ceil(n / 2));
    const names = [...new Set([...(tv?.people || []), ...(tv?.fans || [])])].filter((x) => x && x.length >= 2);
    const seen = new Set((await (await rest(`news_item?select=url&created_at=gt.${new Date(Date.now() - 20 * 864e5).toISOString()}&limit=5000`)).json() as { url: string }[]).map((x) => x.url));
    const recentT = new Set((await (await rest(`news_item?select=title&created_at=gt.${new Date(Date.now() - 4 * 864e5).toISOString()}&limit=3000`)).json() as { title: string }[]).map((x) => x.title.replace(/[^가-힣A-Za-z0-9]/g, "").slice(0, 18)));
    const recentB = (await (await rest(`news_item?select=title&created_at=gt.${new Date(Date.now() - 4 * 864e5).toISOString()}&limit=1000`)).json() as { title: string }[]).map((x) => x.title);
    const raw: { title: string; url: string; source: string; pub: string; desc: string; thumb?: string | null; media: string; q: string }[] = [];
    const WORK = "(캐스팅 OR 출연 OR 제작발표회 OR 촬영 OR 공개 OR 고사 OR 하차 OR 교체 OR 예능 OR 리메이크 OR 실사화)";
    for (const t of T) for (const it of await rss(`"${t.title}" ${WORK}`, `"${t.title}"`)) raw.push({ ...it, media: "news", q: t.title });
    for (const p of [...P, ...F]) for (const it of await rss(`"${p}" (배우 OR 드라마 OR 영화 OR 예능 OR 캐스팅)`, `${p} 배우`)) raw.push({ ...it, media: "news", q: p });
    for (const p of shuffle(F.length ? F : P).slice(0, ny)) for (const it of await ytSearch(`${p} 인터뷰 예능 작품`)) raw.push({ ...it, media: "yt", q: p });
    // 걸러내기: 처음 보는 주소, 비슷한 제목 중복 제거, 사생활 제외, 작품명이나 배우 이름이 실제로 제목에 들어 있는 것만
    const fresh: typeof raw = [], fb: Set<string>[] = recentB.map(bi);
    for (const it of raw) {
      if (!it.url || !it.title || seen.has(it.url) || PRIVATE.test(it.title)) continue;
      const key = it.title.replace(/[^가-힣A-Za-z0-9]/g, "").slice(0, 18); if (recentT.has(key)) continue;
      if (!(hasWord(it.title, it.q) || (it.media === "yt" && it.title.includes(it.q)))) continue;
      if (it.media !== "yt" && !ENT.test(it.title + " " + it.desc)) continue;
      it.title = it.title.replace(/·+/g, ", ");
      const bg = bi(it.title); if (fb.some((x) => same(x, bg))) continue; fb.push(bg);
      recentT.add(key); seen.add(it.url); fresh.push(it);
    }
    const items = fresh.map((it) => ({
      url: it.url, title: it.title.slice(0, 200), source: it.source.slice(0, 60), pub: it.pub ? new Date(it.pub).toISOString() : now, media: it.media, thumb: it.thumb || null, desc: it.desc,
      kind: kindOf(it.title + " " + (it.media === "yt" ? "유튜브" : "")),
      tids: topics.filter((t) => t.title.length >= 2 && hasWord(it.title, t.title)).map((t) => t.id).slice(0, 4),
      names: names.filter((p) => hasWord(it.title, p) || (it.media === "yt" && it.title.includes(p))).slice(0, 6),
    })).filter((x) => x.kind !== "etc" || x.tids.length);
    // 요약: 제목과 짧은 소개글에 있는 내용만으로 2~3줄. 종류도 한 번 더 확인
    let sum: Record<number, { s?: string; k?: string }> = {};
    if (items.length && (GEM || ANT)) {
      for (let i = 0; i < items.length; i += 20) {
        const part = items.slice(i, i + 20);
        const prompt = `아래는 한국 연예 뉴스와 유튜브 영상의 제목과 짧은 소개글이야. 각 항목마다 한국어 요약 2~3문장을 써 줘.
규칙: 제목과 소개글에 있는 사실만 쓰고 추측하거나 평가하지 마. 사건 사고, 논란은 "보도에 따르면"으로 시작하고 혐의는 확정된 사실처럼 쓰지 마. 줄표(—)와 가운뎃점(·)을 쓰지 마. 존댓말 "~해요"체로.
그리고 종류를 하나 골라: ${KINDS}
JSON 배열로만 답해: [{"i":번호,"s":"요약","k":"종류"}]
${part.map((x, k) => `${i + k}. [${x.media === "yt" ? "영상 " + x.source : x.source}] ${x.title}${x.desc ? " / " + x.desc.slice(0, 200) : ""}`).join("\n")}`;
        try { const t = await ai(prompt); const a = JSON.parse(t.replace(/^```json|```$/g, "").trim()); for (const o of a) sum[+o.i] = { s: o.s, k: o.k }; } catch (_) { /* 요약 없이 제목만 */ }
      }
    }
    const OKK = new Set(["cast", "decline", "replace", "press", "shoot", "release", "award", "variety", "incident", "etc"]);
    const rows = items.map((x, i) => ({ url: x.url, title: x.title, source: x.source, pub: x.pub, media: x.media, thumb: x.thumb, kind: OKK.has(sum[i]?.k || "") ? sum[i].k : x.kind, summary: (sum[i]?.s || "").replace(/[—·]/g, ", ").slice(0, 400) || null, tids: x.tids, names: x.names }));
    if (!b.dry && rows.length) { const r = await rest("news_item?on_conflict=url", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify(rows) }); if (!r.ok) return j({ error: await r.text() }, 502); }
    return j({ topics: T.length, people: P.length + F.length, raw: raw.length, saved: rows.length, ai: GEM ? "gemini" : ANT ? "claude" : "none", dbg: DBG, sample: rows.slice(0, 6).map((r) => [r.kind, r.title, r.summary]) });
  } catch (e) { return j({ error: String(e) }, 502); }
});
