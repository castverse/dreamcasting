import { opsDeny } from "../_shared/ops_guard.ts";
// 화제 소설 감지 Edge Function (도서관 정보나루 Open API, 비밀값 DATA4LIB_KEY)
// 1) 인기대출도서(loanItemSrch, 문학 kdc 8, 최근 30일)와 대출 급상승(hotTrend, 어제)에서 소설(분류 8x3)만 골라
// 2) 상위 후보의 제목으로 Google 뉴스 RSS를 찾아 영상화 관련 기사 수와 신호(판권, 드라마화 등)를 붙여
// 3) book_signal에 저장하고 book_score()로 점수와 사건 예측 초안을 만듦
// POST {} : 실행. POST { probe: true } : 응답 모양만 확인. 하루 호출 수십 건(IP 등록 없이 하루 500건 미만 유지)
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, KEY = (Deno.env.get("DATA4LIB_KEY") || "").trim();
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const rest = (p: string, i: RequestInit = {}) => fetch(`${SB}/rest/v1/${p}`, { ...i, headers: { ...H, ...(i.headers || {}) } });
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const day = (d: number) => new Date(Date.now() + 9 * 3600e3 - d * 864e5).toISOString().slice(0, 10);
const dec = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();

async function d4l(path: string, q: Record<string, string>) {
  const u = new URL(`http://data4library.kr/api/${path}`);
  u.searchParams.set("authKey", KEY); u.searchParams.set("format", "json");
  for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
  for (let i = 0; i < 2; i++) {
    try { const r = await fetch(u); const t = await r.text(); try { return JSON.parse(t); } catch { return { _raw: t.slice(0, 300), _status: r.status }; } }
    catch (e) { if (i) return { _err: String(e) }; await sleep(800); }
  }
}
type Doc = { bookname?: string; authors?: string; publisher?: string; publication_year?: string; isbn13?: string; class_no?: string; class_nm?: string; bookImageURL?: string; loan_count?: string | number; ranking?: string | number; difference?: string | number };
const docsOf = (x: any): Doc[] => (x?.response?.docs || []).map((d: any) => d.doc || d);
const hotDocs = (x: any): Doc[] => (x?.response?.results || []).flatMap((r: any) => (r.result?.docs || r.docs || []).map((d: any) => d.doc || d));
// 소설: 한국십진분류 8x3(813 한국소설, 823 중국, 833 일본, 843 영미 등)
const isNovel = (d: Doc) => /^8\d3(\.|$)/.test(String(d.class_no || "")) || /소설/.test(String(d.class_nm || ""));
// 검색용 핵심 제목: "제목 :부제", "제목 = 원제", "(...)" 떼기
const core = (t: string) => t.split(/\s*[:=]\s*|\s+-\s+/)[0].replace(/\s*[\(\[].*?[\)\]]\s*/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
const ADAPT = /판권|영상화|드라마화|영화화|실사화|시리즈화|제작 확정|캐스팅|방영|개봉|각색/;

async function news(q: string) {
  try {
    const r = await fetch(`https://news.google.com/rss/search?q=${encodeURIComponent(q + " when:30d")}&hl=ko&gl=KR&ceid=KR:ko`, { headers: { "User-Agent": "Mozilla/5.0 dreamcasting" } });
    if (!r.ok) return [];
    const x = await r.text();
    const tag = (blk: string, t: string) => { const a = blk.indexOf(`<${t}`); if (a < 0) return ""; const b = blk.indexOf(">", a); const c = blk.indexOf(`</${t}>`, b); return c < 0 ? "" : dec(blk.slice(b + 1, c)); };
    const out: { t: string; u: string; s: string; d: string }[] = []; let i = 0;
    while (out.length < 30) { const a = x.indexOf("<item>", i); if (a < 0) break; const b = x.indexOf("</item>", a); if (b < 0) break; const blk = x.slice(a, b); out.push({ t: tag(blk, "title").slice(0, 160), u: tag(blk, "link"), s: tag(blk, "source"), d: tag(blk, "pubDate") }); i = b + 7; }
    return out;
  } catch { return []; }
}

Deno.serve(async (req) => {
  const deny = await opsDeny(req); if (deny) return deny;
  try {
    if (!KEY) return j({ error: "DATA4LIB_KEY 없음" }, 400);
    let b: { probe?: boolean; news?: number } = {};
    try { b = await req.json(); } catch { /* 빈 본문 */ }
    const loan = await d4l("loanItemSrch", { startDt: day(31), endDt: day(1), kdc: "8", pageNo: "1", pageSize: "200" });
    const hot1 = await d4l("hotTrend", { searchDt: day(1) });
    if (b.probe) {
      const L = docsOf(loan), Ht = hotDocs(hot1);
      return j({ loanKeys: loan ? Object.keys(loan.response || loan) : null, loanN: L.length, loan0: L[0] || loan, novelN: L.filter(isNovel).length, hotN: Ht.length, hot0: Ht[0] || hot1 });
    }
    const M = new Map<string, Record<string, unknown>>();
    docsOf(loan).filter(isNovel).forEach((d, i) => {
      if (!d.isbn13) return;
      M.set(d.isbn13, { isbn13: d.isbn13, title: String(d.bookname || "").trim(), core: core(String(d.bookname || "")), authors: d.authors || null, publisher: d.publisher || null,
        pub_year: d.publication_year || null, kdc: d.class_no || null, cover: d.bookImageURL || null, loan_rank: i + 1, loans: Number(d.loan_count || 0) || null });
    });
    for (const d of hotDocs(hot1).filter(isNovel)) {
      if (!d.isbn13) continue;
      const o = M.get(d.isbn13) || { isbn13: d.isbn13, title: String(d.bookname || "").trim(), core: core(String(d.bookname || "")), authors: d.authors || null, publisher: d.publisher || null,
        pub_year: d.publication_year || null, kdc: d.class_no || null, cover: d.bookImageURL || null };
      o.hot = Number(d.difference || 0) || 1;
      M.set(d.isbn13, o);
    }
    const rows = [...M.values()];
    // 뉴스는 기존 기록에서 3일 넘은 것만, 순위 높은 순으로 최대 n권
    const have = rows.length ? await (await rest(`book_signal?select=isbn13,news_at&isbn13=in.(${rows.map((r) => r.isbn13).join(",")})`)).json() : [];
    const nat = new Map<string, string | null>((Array.isArray(have) ? have : []).map((x: { isbn13: string; news_at: string | null }) => [x.isbn13, x.news_at]));
    const due = rows.filter((r) => { const a = nat.get(String(r.isbn13)); return !a || Date.now() - Date.parse(a) > 3 * 864e5; })
      .sort((x, y) => ((x.loan_rank as number) || 999) - ((y.loan_rank as number) || 999) - ((y.hot ? 50 : 0) - (x.hot ? 50 : 0))).slice(0, b.news || 25);
    for (const r of due) {
      const c = String(r.core);
      if (c.length < 2) continue;
      const it = (await news(`"${c}" (드라마 OR 영화 OR 영상화 OR 판권 OR 드라마화 OR 영화화 OR 웹툰)`)).filter((x) => x.t.includes(c));
      r.news_n = it.length; r.adapt_n = it.filter((x) => ADAPT.test(x.t)).length;
      r.news = it.slice(0, 4).map((x) => ({ t: x.t, u: x.u, s: x.s, d: x.d ? new Date(x.d).toISOString() : null }));
      r.news_at = new Date().toISOString();
      await sleep(350);
    }
    const now = new Date().toISOString();
    const up = rows.map((r) => ({ ...r, last_seen: now }));
    // loan_rank, hot가 이번에 없으면 지움(오래된 순위가 남지 않게)
    for (const r of up) { if (!("loan_rank" in r)) { r.loan_rank = null; r.loans = null; } if (!("hot" in r)) r.hot = null; }
    // 같은 열 묶음으로 나눠 넣기(PostgREST는 한 요청 안의 열이 같아야 함)
    const withNews = up.filter((r) => "news_at" in r), noNews = up.filter((r) => !("news_at" in r));
    for (const part of [withNews, noNews]) if (part.length)
      await rest("book_signal?on_conflict=isbn13", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify(part) });
    const sc = await (await fetch(`${SB}/rest/v1/rpc/book_score`, { method: "POST", headers: H, body: "{}" })).json().catch((e) => String(e));
    return j({ loan: docsOf(loan).length, novels: rows.length, news: due.length, score: sc });
  } catch (e) { return j({ error: String((e as Error)?.stack || e) }, 500); }
});
