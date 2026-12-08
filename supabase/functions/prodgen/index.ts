// 12/8 David(개선안 1, 계기: 궁에는 개꽃이 산다를 놓침): 제작 중, 기획 중인 한국 드라마와 영화에서 판 초안을 만들어 승인 대기열(topics.auto.status=pending)에 올림
// 대상: work 중 연도가 비어 있는(아직 공개 전) 한국 작품, 판이 없는 것. TMDB 상태가 In Production, Planned, Post Production인 것만
// 신호 순서: 캐스팅 보도(cast_signal) 있는 작품 먼저, 그다음 TMDB 인기
// 배역: AI가 TMDB 소개글, 출연진, 키워드, 우리가 모은 기사 제목과 요약에 "이름이 나온 등장인물"만 뽑음(지어내지 않음). 배우가 이미 알려진 배역은
//   확정 보도(cast_signal confirmed)로 넣어 판이 승인되면 cs_rematch가 바로 투표 마감. 투표할 배역이 하나도 없으면 초안을 만들지 않음
// 분류: 원작이 소설, 웹소설이면 wn(소설 실사화), 웹툰, 만화, 게임이면 ip2live. 오리지널 작품은 아직 카테고리가 없어 건너뜀(skip에 남김)
// POST { n: 3 } 최대 n개 초안. POST { dry: true } 저장 없이 결과만. POST { tmdb: [317322] } 특정 작품만
const __FN = "prodgen", __of = globalThis.fetch.bind(globalThis), __SBU = Deno.env.get("SUPABASE_URL")!, __SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const __rec = (s: string, ok: boolean, i: number, o: number) => { const p = __of(`${__SBU}/rest/v1/rpc/api_use`, { method: "POST", headers: { apikey: __SRK, Authorization: `Bearer ${__SRK}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_svc: s, p_fn: __FN, p_calls: 1, p_in: i, p_out: o, p_err: ok ? 0 : 1 }) }).catch(() => {}); try { (globalThis as any).EdgeRuntime?.waitUntil?.(p); } catch (_) { /* */ } return p; };
globalThis.fetch = (async (input: any, init?: any) => { const url = String(input?.url || input); const r = await __of(input, init); try { const s = /generativelanguage\.googleapis\.com/.test(url) ? "gemini" : /api\.anthropic\.com/.test(url) ? "anthropic" : null; if (s) { if (r.ok) r.clone().json().then((j: any) => { const g = j.usageMetadata || {}, a = j.usage || {}; __rec(s, true, g.promptTokenCount || a.input_tokens || 0, (g.candidatesTokenCount || 0) + (g.thoughtsTokenCount || 0) || a.output_tokens || 0); }).catch(() => __rec(s, true, 0, 0)); else __rec(s, false, 0, 0); } } catch (_) { /* */ } return r; }) as typeof fetch;

const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, TK = (Deno.env.get("TMDB_TOKEN") || "").trim();
const GEM = (Deno.env.get("GEMINI_API_KEY") || "").trim(), ANT = (Deno.env.get("ANTHROPIC_API_KEY") || "").trim();
const GMODEL = (Deno.env.get("GEMINI_MODEL") || "gemini-3.8-flash").trim();
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const get = async (p: string) => { const r = await fetch(`${SB}/rest/v1/${p}`, { headers: H }); if (!r.ok) throw new Error(p + " " + await r.text()); return await r.json(); };
const post = async (t: string, rows: unknown[], ret = false) => {
  const r = await fetch(`${SB}/rest/v1/${t}`, { method: "POST", headers: { ...H, Prefer: ret ? "return=representation" : "return=minimal" }, body: JSON.stringify(rows) });
  if (!r.ok) throw new Error(t + " " + await r.text()); return ret ? await r.json() : null;
};
const rpc = async (f: string, b: unknown) => { const r = await fetch(`${SB}/rest/v1/rpc/${f}`, { method: "POST", headers: H, body: JSON.stringify(b) }); return r.ok ? await r.json() : null; };
async function tmdb(path: string, q: Record<string, string> = {}) {
  const u = new URL("https://api.themoviedb.org/3/" + path); for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
  const h: Record<string, string> = { accept: "application/json" }; if (TK.length > 60) h.Authorization = "Bearer " + TK; else u.searchParams.set("api_key", TK);
  const r = await fetch(u, { headers: h }); return r.ok ? await r.json() : null;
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
      body: JSON.stringify({ model: "claude-haiku-5-5", max_tokens: 2000, messages: [{ role: "user", content: prompt }] }) });
    const o = await r.json(); if (!r.ok) throw new Error("claude " + JSON.stringify(o).slice(0, 200));
    return (o.content || []).map((c: { text?: string }) => c.text || "").join("");
  }
  return "";
}
const norm = (s: string) => String(s || "").normalize("NFKC").replace(/\([^)]*\)/g, "").toLowerCase().replace(/[^가-힣a-z0-9]/g, "");
const LIVE = new Set(["In Production", "Planned", "Post Production", "Pilot"]);
type Role = { ch: string; desc?: string; gender?: number; actor?: string | null };
type Plan = { source?: string; src_title?: string; roles?: Role[] };

Deno.serve(async (req) => {
  const b = await req.json().catch(() => ({})) as { n?: number; dry?: boolean; tmdb?: number[] };
  const n = Math.min(6, Math.max(1, Number(b.n) || 3));
  try {
    const ex = await get("topics?select=title,auto,work->>tmdb_id&limit=5000") as { title: string; auto: { key?: string } | null; tmdb_id: string | null }[];
    const seenId = new Set(ex.map((t) => t.tmdb_id).filter(Boolean).map(String)), seenKey = new Set(ex.map((t) => t.auto?.key).filter(Boolean)), seenT = new Set(ex.map((t) => norm(t.title)));
    let ws = await get(`work?select=id,title,tmdb_id,media&year=is.null&country=eq.KR&media=in.(tv,movie)&tmdb_id=not.is.null&limit=1000`) as { id: number; title: string; tmdb_id: number; media: string }[];
    if (b.tmdb?.length) ws = ws.filter((w) => b.tmdb!.includes(w.tmdb_id));
    ws = ws.filter((w) => !seenId.has(String(w.tmdb_id)) && !seenKey.has(`prod:${w.media}:${w.tmdb_id}`) && !seenT.has(norm(w.title)));
    // 캐스팅 보도가 있는 작품 먼저
    const sig = await get(`cast_signal?select=work_id,work,name,ch,stage,pub&order=pub.asc&limit=2000`) as { work_id: number | null; work: string; name: string; ch: string | null; stage: string; pub: string }[];
    const sigBy = new Map<string, typeof sig>(); for (const s of sig) { const k = s.work_id ? "id" + s.work_id : "t" + norm(s.work); (sigBy.get(k) || sigBy.set(k, []).get(k)!).push(s); }
    const sigOf = (w: { id: number; title: string }) => [...(sigBy.get("id" + w.id) || []), ...(sigBy.get("t" + norm(w.title)) || [])];
    ws.sort((a, c) => sigOf(c).length - sigOf(a).length);
    // TMDB 상세(최대 160편) 후 상태와 인기로 거름
    // 30일 안에 이미 읽고 건너뛴 작품(오리지널, 남은 배역 없음 등)은 다시 읽지 않음(prod_seen, 210)
    const seen = new Set((await get(`prod_seen?select=tmdb_id&at=gt.${new Date(Date.now() - 30 * 864e5).toISOString()}&limit=5000`) as { tmdb_id: number }[]).map((x) => x.tmdb_id));
    if (!b.tmdb?.length) ws = ws.filter((w) => !seen.has(w.tmdb_id) || sigOf(w).length);
    const det: { w: typeof ws[0]; d: any; pop: number; sg: typeof sig }[] = [], skip: string[] = [];
    const list = ws.slice(0, 160);
    for (let i = 0; i < list.length; i += 12) {
      const part = list.slice(i, i + 12);
      const ds = await Promise.all(part.map((w) => tmdb(`${w.media}/${w.tmdb_id}`, { language: "ko-KR", append_to_response: "credits,keywords" }).catch(() => null)));
      part.forEach((w, k) => { const d = ds[k]; if (!d) return; const sg = sigOf(w);
        if (!LIVE.has(d.status)) { if (sg.length) skip.push(`${w.title}: 상태 ${d.status}`); return; }
        det.push({ w, d, pop: d.popularity || 0, sg }); });
    }
    const mark = (w: { tmdb_id: number; media: string }, why: string) => b.dry ? null : fetch(`${SB}/rest/v1/prod_seen?on_conflict=tmdb_id`, { method: "POST", headers: { ...H, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify([{ tmdb_id: w.tmdb_id, media: w.media, why: why.slice(0, 80), at: new Date().toISOString() }]) }).catch(() => null);
    det.sort((a, c) => (c.sg.length - a.sg.length) || (c.pop - a.pop));
    const made: unknown[] = [];
    let calls = 0; // AI는 한 번에 최대 8편까지만 읽음(대부분 오리지널이라 건너뜀)
    for (const x of det) {
      if (made.length >= n || calls >= 8) break;
      const { w, d, sg } = x;
      if (!sg.length && x.pop < 0.5) { skip.push(`${w.title}: 신호 약함`); continue; }
      let ov = String(d.overview || "");
      if (!ov) { const en = await tmdb(`${w.media}/${w.tmdb_id}`, { language: "en-US" }); ov = String(en?.overview || ""); }
      const core = w.title.split(/[:：]/)[0].trim();
      const news = (await get(`news_item?select=title,summary,pub&or=${encodeURIComponent(`(title.ilike.*${core.replace(/[,()*]/g, "")}*,summary.ilike.*${core.replace(/[,()*]/g, "")}*)`)}&order=pub.desc&limit=8`).catch(() => [])) as { title: string; summary: string | null }[];
      const cast = (d.credits?.cast || []).slice(0, 10).map((c: { name: string; character: string; gender: number }) => `${c.name}: ${c.character || "(배역 미상)"}, 성별 ${c.gender}`);
      const kw = ((d.keywords?.keywords || d.keywords?.results || []) as { name: string }[]).map((k) => k.name).slice(0, 15);
      if (!ov && !news.length && !cast.length) { skip.push(`${w.title}: 정보 없음`); continue; }
      const prompt = `한국 ${w.media === "tv" ? "드라마" : "영화"} 《${w.title}》의 가상 캐스팅 판을 만들려고 해. 아래 자료에 나온 내용만 써. 자료에 없는 등장인물 이름이나 배우를 지어내지 마.
자료
- TMDB 소개: ${ov || "(없음)"}
- TMDB 출연진(배우: 배역): ${cast.join(" / ") || "(없음)"}
- TMDB 키워드: ${kw.join(", ") || "(없음)"}
- 캐스팅 보도(배우, 배역, 단계): ${sg.map((s) => `${s.name}, ${s.ch || "배역 미상"}, ${s.stage}`).join(" / ") || "(없음)"}
- 관련 기사: ${news.map((x) => `${x.title}. ${x.summary || ""}`).join(" / ").slice(0, 2500) || "(없음)"}
JSON 하나로 답해. 형식: {"source":"웹소설|소설|웹툰|만화|게임|오리지널|모름","src_title":"원작 제목 또는 빈칸","roles":[{"ch":"등장인물 이름(한국어)","desc":"자료에 나온 설명을 20자 안으로","gender":1 또는 2(1 여자, 2 남자, 모르면 0),"actor":"자료에서 이 배역을 맡는다고 밝힌 배우 이름, 없으면 null"}]}
roles 규칙: 자료에 이름이 나온 주요 등장인물만 최대 5명, 주인공 먼저. 이름 없이 역할만 나온 인물(예: 황제, 팀장)은 넣지 마. 배우 이름만 있고 배역 이름이 없으면 넣지 마.`;
      let plan: Plan = {}; calls++;
      try { const t = await ai(prompt); plan = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); } catch (e) { skip.push(`${w.title}: AI ${String(e).slice(0, 80)}`); continue; }
      const src = plan.source || "모름";
      const cat = /소설/.test(src) ? "wn" : /웹툰|만화|게임/.test(src) ? "ip2live" : null;
      if (!cat) { skip.push(`${w.title}: 원작 ${src}`); await mark(w, "원작 " + src); continue; }
      const roles = (plan.roles || []).filter((r) => r.ch && r.ch.length <= 20 && /[가-힣]/.test(r.ch)).slice(0, 5);
      const open = roles.filter((r) => !r.actor);
      if (!open.length) { await mark(w, "남은 배역 없음"); skip.push(`${w.title}: 남은 배역 없음(${roles.map((r) => r.ch + " " + (r.actor || "")).join(", ")})`); continue; }
      const medium = w.media === "tv" ? "드라마" : "영화", tid = "pr" + w.media[0] + w.tmdb_id;
      const cnt = { 1: 0, 2: 0 } as Record<number, number>;
      const rows = roles.map((r, pos) => { const g = r.gender === 1 || r.gender === 2 ? r.gender : 0; const lead = g ? cnt[g]++ === 0 : pos === 0;
        return { topic_id: tid, pos, ch: r.ch, orig: "", descr: String(r.desc || "").slice(0, 40), stage: "dream", kind: "actor", slot: g ? (g === 2 ? "male_" : "female_") + (lead ? "lead" : "sub") : "lead", gender: g || null, actor: r.actor || null }; });
      const known = rows.filter((r) => r.actor).map((r) => `${r.ch}(${r.actor})`);
      const topic = {
        id: tid, cat, title: w.title, info: `${plan.src_title ? (plan.src_title === w.title ? "동명 " : `《${plan.src_title}》 `) : ""}${src} 원작, 제작 중인 ${medium}`,
        fact: known.length ? `${known.join(", ")}는 출연 보도가 나왔어요. 아직 발표되지 않은 배역을 골라 보세요.` : "아직 캐스팅이 발표되지 않았어요. 발표 전에 골라 두면 적중 기록이 남아요.",
        user_made: false, tags: [...new Set([...(d.genres || []).map((g: { name: string }) => g.name).slice(0, 2), `${src} 원작`])], src_medium: src, dst_medium: medium,
        work: { tmdb_id: w.tmdb_id, kind: medium, title: w.title, tmdb: `https://www.themoviedb.org/${w.media}/${w.tmdb_id}`, poster: d.poster_path ? "https://image.tmdb.org/t/p/w342" + d.poster_path : "" },
        opens_at: "2099-01-01T00:00:00Z", closes_at: "2099-01-15T00:00:00Z", season: 1,
        auto: { status: "pending", key: `prod:${w.media}:${w.tmdb_id}`, src: "prod", signal: { tmdb_status: d.status, pop: Math.round(x.pop * 10) / 10, news: news.length, cast_signal: sg.length }, at: new Date().toISOString() },
      };
      if (b.dry) { made.push({ tid, title: w.title, cat, src, roles: rows.map((r) => r.ch + (r.actor ? `=${r.actor}` : "")) }); continue; }
      await post("topics", [topic]);
      await post("roles", rows.map(({ actor: _a, ...r }) => r));
      // 알려진 배우는 확정 보도로 남겨 둠(판 승인 뒤 cs_rematch가 그 배역 투표를 마감)
      const kn = rows.filter((r) => r.actor);
      if (kn.length) await rpc("cast_signal_add", { rows: kn.map((r) => ({ work: w.title, ch: r.ch, name: r.actor, stage: "confirmed", pub: new Date().toISOString(), note: "prodgen: TMDB 출연진 또는 기사" })) });
      const rc = await fetch(`${SB}/functions/v1/recommend`, { method: "POST", headers: H, body: JSON.stringify({ tid, limit: 1 }) });
      made.push({ tid, title: w.title, cat, src, roles: rows.map((r) => r.ch + (r.actor ? `=${r.actor}` : "")), rec: rc.status });
    }
    return j({ made, skip: skip.slice(0, 40), looked: det.length });
  } catch (e) { return j({ error: String(e) }, 502); }
});
