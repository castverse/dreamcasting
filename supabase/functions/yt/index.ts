// 유튜브 신호 Edge Function (YouTube Data API v3, 비밀값 YOUTUBE_API_KEY)
// 작품마다 최근 30일 안에 올라온 관련 영상(제목에 작품명이 들어간 것)의 조회수 합과 대표 영상을 yt_signal에 저장하고,
// 한국 인기 급상승 동영상(chart=mostPopular, KR) 제목에 작품명이 있으면 trend로 표시. 끝나면 yt_apply()로 리메이크 판 점수에 반영
// 할당량: 작품당 search 100 + videos 1 단위. 기본 하루 40편(약 4,100 단위, 무료 1만 단위 안)
// POST {} : 실행. POST { probe: true } : 키 확인만. POST { n: 10 } : 편수 조절
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, KEY = (Deno.env.get("YOUTUBE_API_KEY") || "").trim();
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const norm = (s: string) => s.toLowerCase().replace(/[\s:\u00b7\-\u2013\u2014'".,!?()\[\]]/g, "");
async function yt(path: string, q: Record<string, string>) {
  const u = new URL("https://www.googleapis.com/youtube/v3/" + path);
  for (const [k, v] of Object.entries({ ...q, key: KEY })) u.searchParams.set(k, v);
  const r = await fetch(u); const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${r.status} ${d?.error?.message || ""}`.trim());
  return d;
}
Deno.serve(async (req) => {
  try {
    if (!KEY) return j({ error: "YOUTUBE_API_KEY 없음" }, 400);
    const b = await req.json().catch(() => ({})) as { probe?: boolean; n?: number };
    const pop: { t: string }[] = [];
    let tok = "";
    for (let p = 0; p < 2; p++) {
      const d = await yt("videos", { part: "snippet", chart: "mostPopular", regionCode: "KR", maxResults: "50", ...(tok ? { pageToken: tok } : {}) });
      for (const v of d.items || []) pop.push({ t: norm(String(v.snippet?.title || "")) });
      tok = d.nextPageToken || ""; if (!tok || b.probe) break;
    }
    if (b.probe) return j({ ok: true, popular: pop.length });
    const tg = await (await fetch(`${SB}/rest/v1/rpc/yt_targets`, { method: "POST", headers: H, body: JSON.stringify({ n: Math.min(90, b.n || 40) }) })).json() as { key: string; title: string; lang: string; med: string }[];
    const after = new Date(Date.now() - 30 * 864e5).toISOString();
    const rows: Record<string, unknown>[] = []; let err = "";
    for (const w of Array.isArray(tg) ? tg : []) {
      const t = String(w.title || "").replace(/\s*\(.*?\)\s*/g, " ").trim(), nt = norm(t);
      if (nt.length < 2) continue;
      try {
        const s = await yt("search", { part: "id", type: "video", q: `${t} ${w.med}`, order: "viewCount", publishedAfter: after, regionCode: "KR", relevanceLanguage: "ko", maxResults: "15" });
        const ids = (s.items || []).map((x: { id?: { videoId?: string } }) => x.id?.videoId).filter(Boolean);
        let views = 0, n = 0, top: Record<string, unknown> | null = null;
        if (ids.length) {
          const v = await yt("videos", { part: "snippet,statistics", id: ids.join(",") });
          for (const it of v.items || []) {
            const title = String(it.snippet?.title || "");
            if (!norm(title).includes(nt)) continue;
            const c = Number(it.statistics?.viewCount || 0); views += c; n++;
            if (!top || c > (top.v as number)) top = { id: it.id, t: title.slice(0, 120), ch: it.snippet?.channelTitle || "", v: c };
          }
        }
        rows.push({ key: w.key, views30: views, vids: n, top, trend: pop.some((p) => p.t.includes(nt)), at: new Date().toISOString() });
      } catch (e) { err = String(e); if (/quota/i.test(err)) break; }
    }
    if (rows.length) await fetch(`${SB}/rest/v1/yt_signal?on_conflict=key`, { method: "POST", headers: { ...H, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rows) });
    const ap = await (await fetch(`${SB}/rest/v1/rpc/yt_apply`, { method: "POST", headers: H, body: "{}" })).json().catch(() => null);
    const best = [...rows].sort((x, y) => (y.views30 as number) - (x.views30 as number)).slice(0, 5).map((r) => [r.key, r.views30, r.vids]);
    return j({ done: rows.length, applied: ap, best, err: err || undefined });
  } catch (e) { return j({ error: String((e as Error)?.message || e) }, 500); }
});
