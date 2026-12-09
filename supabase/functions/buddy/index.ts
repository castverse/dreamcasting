// 12/8 David: 우리 쪽 AI 짝꿍(house agent, 223). 기본 Gemini, 성능을 보고 바꾸거나 유저가 고름(buddy_models, agents.model)
// buddy_queue에 들어온 유저만 처리(buddy_now가 앱을 열 때 넣고, cron dc-buddy-daily가 매일 넣고, dc-buddy-drain이 남은 큐를 10분마다 깨움). verify_jwt 끔
// 한 유저에 하루 3개 추천. 배역 근거(role_brief_ai)는 배역과 모델 단위로 한 번 만들어 7일 동안 모든 유저가 같이 씀
// AI 호출: 근거가 없는 배역 묶음 1회(공유) + 유저별 추천 1회 + 시간이 남으면 취향 문장 1회(229). 근거는 우리 데이터만, 지어내지 않음. 배우를 깎아내리거나 외모, 사생활 언급 금지
// 비용 계측: 바깥 AI 호출을 api_usage(fn buddy)에 기록(newsfeed와 같은 방식)
const __FN = "buddy", __of = globalThis.fetch.bind(globalThis), __SBU = Deno.env.get("SUPABASE_URL")!, __SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const __svc = (u: string): { s: string; ai?: boolean } | null => /generativelanguage\.googleapis\.com/.test(u) ? { s: "gemini", ai: true } : /api\.anthropic\.com/.test(u) ? { s: "anthropic", ai: true } : null;
const __rec = (s: string, ok: boolean, i: number, o: number) => { const p = __of(`${__SBU}/rest/v1/rpc/api_use`, { method: "POST", headers: { apikey: __SRK, Authorization: `Bearer ${__SRK}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_svc: s, p_fn: __FN, p_calls: 1, p_in: i, p_out: o, p_err: ok ? 0 : 1 }) }).catch(() => {}); try { (globalThis as any).EdgeRuntime?.waitUntil?.(p); } catch (_) { /* */ } };
globalThis.fetch = (async (input: any, init?: any) => { const url = String(input?.url || input); const r = await __of(input, init); try { const m = __svc(url); if (m) { if (r.ok) r.clone().json().then((j: any) => { const g = j.usageMetadata || {}, a = j.usage || {}; __rec(m.s, true, g.promptTokenCount || a.input_tokens || 0, (g.candidatesTokenCount || 0) + (g.thoughtsTokenCount || 0) || a.output_tokens || 0); }).catch(() => __rec(m.s, true, 0, 0)); else __rec(m.s, false, 0, 0); } } catch (_) { /* */ } return r; }) as typeof fetch;

const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const GEM = (Deno.env.get("GEMINI_API_KEY") || "").trim(), ANT = (Deno.env.get("ANTHROPIC_API_KEY") || "").trim();
const GMODEL = (Deno.env.get("GEMINI_MODEL") || "gemini-3.8-flash").trim(), CMODEL = "claude-haiku-5-5";
const ORIGINS = ["https://castverse.app", "https://www.castverse.app"];
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const j = (o: unknown, s = 200, origin = "") => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json", ...(ORIGINS.includes(origin) ? { "Access-Control-Allow-Origin": origin } : {}) } });
async function rpc(f: string, args: Record<string, unknown>) {
  const r = await fetch(`${SB}/rest/v1/rpc/${f}`, { method: "POST", headers: H, body: JSON.stringify(args) });
  const t = await r.text(); let d: any = null; try { d = JSON.parse(t); } catch (_) { d = t; }
  if (!r.ok) throw new Error(typeof d === "object" && d?.message ? d.message : String(t).slice(0, 200));
  return d;
}

// 모델 추상화: 고른 모델로 부르고, 실패하면 다른 모델로(실제로 답한 모델을 돌려줌)
async function callOne(model: string, prompt: string): Promise<string> {
  if (model === "claude") {
    if (!ANT) throw new Error("no ANTHROPIC_API_KEY");
    const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", signal: AbortSignal.timeout(60000), headers: { "x-api-key": ANT, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: CMODEL, max_tokens: 2000, temperature: 0.3, messages: [{ role: "user", content: prompt + "\n\nJSON만 출력하세요." }] }) });
    const o = await r.json(); if (!r.ok) throw new Error("claude " + JSON.stringify(o).slice(0, 200));
    return (o.content || []).map((c: { text?: string }) => c.text || "").join("");
  }
  if (!GEM) throw new Error("no GEMINI_API_KEY");
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GMODEL}:generateContent?key=${GEM}`, { method: "POST", signal: AbortSignal.timeout(60000), headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.3 } }) });
  const o = await r.json(); if (!r.ok) throw new Error("gemini " + JSON.stringify(o).slice(0, 200));
  return o.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("") || "";
}
async function callModel(model: string, prompt: string): Promise<{ text: string; model: string; ms: number }> {
  const order = model === "claude" ? ["claude", "gemini"] : ["gemini", "claude"];
  let last: unknown = null;
  for (const m of order) {
    const t0 = Date.now();
    try { return { text: await callOne(m, prompt), model: m, ms: Date.now() - t0 }; } catch (e) { last = e; }
  }
  throw last instanceof Error ? last : new Error("ai failed");
}
const parse = (t: string) => { const s = t.indexOf("{"), e = t.lastIndexOf("}"); return JSON.parse(s >= 0 && e > s ? t.slice(s, e + 1) : t); };
const RULES = `지킬 것: 주어진 자료에 있는 사실만 쓰고 지어내지 마세요. 배우를 깎아내리거나 외모, 사생활, 열애, 사건 사고를 언급하지 마세요. 연기 이력, 배역 유형, 실사화 이력, 팬 투표 흐름처럼 자료에 있는 근거로만 말하세요. 문장에 em dash(—)와 가운뎃점(·)을 쓰지 마세요. 한국어 존댓말 해요체로 짧게.`;

// 1) 배역 근거: 근거가 없는 배역들을 한 번에 만들어 캐시
async function ensureBriefs(rids: number[], model: string) {
  const out: Record<number, { src: any; brief: any }> = {};
  const need: { rid: number; src: any }[] = [];
  for (const rid of rids) {
    const b = await rpc("buddy_brief", { p_rid: rid, p_model: model });
    out[rid] = { src: b.src, brief: b.cached };
    if (!b.cached && b.src) need.push({ rid, src: b.src });
  }
  if (!need.length) return out;
  const items = need.map(({ rid, src }) => ({ role_id: rid, work: src.work, role: src.role, about: src.about, work_info: src.work_info ? String(JSON.stringify(src.work_info)).slice(0, 600) : null,
    rumor: !!src.rumor_at, candidates: (src.candidates || []).map((c: any) => ({ id: c.candidate_id, name: c.name, why: c.why, share: c.share, rumor: c.rumor })) }));
  const prompt = `당신은 캐스팅 팬 서비스의 스카우트예요. 아래 배역마다 후보별로 "이 배역에 맞는 근거" 한 줄(40자 안)을 써 주세요.
${RULES}
근거가 자료에 없으면 "자료 부족"이라고 쓰세요.
출력 형식: {"roles":[{"role_id":숫자,"cands":[{"id":숫자,"line":"..."}],"summary":"배역 한 줄 요약"}]}
자료: ${JSON.stringify(items)}`;
  try {
    const r = await callModel(model, prompt);
    const o = parse(r.text);
    for (const x of o.roles || []) {
      const rid = +x.role_id; if (!out[rid]) continue;
      const ok = new Set((out[rid].src?.candidates || []).map((c: any) => +c.candidate_id));
      const brief = { summary: String(x.summary || "").slice(0, 120), cands: (x.cands || []).filter((c: any) => ok.has(+c.id)).map((c: any) => ({ id: +c.id, line: String(c.line || "").slice(0, 80) })), by: r.model };
      await rpc("buddy_brief_put", { p_rid: rid, p_model: model, p_brief: brief });
      out[rid].brief = brief;
    }
    await rpc("buddy_log_put", { p_owner: null, p_aid: null, p_kind: "brief", p_model: r.model, p_ms: r.ms, p_ok: true, p_note: `${need.length} roles` });
  } catch (e) {
    await rpc("buddy_log_put", { p_owner: null, p_aid: null, p_kind: "brief", p_model: model, p_ms: 0, p_ok: false, p_note: String(e).slice(0, 200) }).catch(() => null);
  }
  return out;
}

// 3) "클로디가 아는 나": 새 신호(표, 짝꿍 추천에 대한 결정)가 5개 이상 쌓였거나 처음이면 취향 문장 3~5줄을 다시 씀
//    유저가 지운 줄(hidden)은 다시 쓰지 않고, 유저가 직접 쓴 줄은 그대로 둠(buddy_notes.mine). 근거가 된 기록을 src로 짧게
async function maybeNotes(owner: string, ctx: any) {
  const L = ctx.learn || {}, recent = ctx.taste?.recent || [];
  if (recent.length < 3) return 0;
  if (L.built_at && (+L.signals || 0) < 5) return 0;
  const model = ctx.agent.model || "gemini";
  const prompt = `당신은 "${ctx.agent.name}", 이 유저와 한 팀인 캐스팅 스카우트예요. 아래 기록만 보고, 이 유저의 캐스팅 취향을 짧은 문장 3~5줄로 정리하세요.
문장은 유저에게 보여 줄 말투로("~를 좋아해요", "~는 잘 고르지 않아요"), 한 줄 40자 안. 각 줄에 근거가 된 기록을 src로 짧게(예: "고른 배역 14개에서", "추천을 바꾼 3번에서").
기록에 없는 것은 쓰지 마세요. 배우 외모, 사생활은 쓰지 마세요. 아래 hidden 문장과 같은 뜻의 줄은 쓰지 마세요(유저가 지운 줄). 유저가 직접 쓴 줄과 겹치는 말은 다시 쓰지 마세요.
출력 형식: {"lines":[{"t":"...","src":"..."}]}
기록: ${JSON.stringify({ taste: ctx.taste, feedback: L.feedback || [], added: L.added || [], user_lines: (L.notes || []).filter((x: string) => x.startsWith("유저가 직접")), hidden: L.hidden || [] }).slice(0, 6000)}`;
  let r: { text: string; model: string; ms: number };
  try { r = await callModel(model, prompt); } catch (e) {
    await rpc("buddy_log_put", { p_owner: owner, p_aid: ctx.agent.id, p_kind: "notes", p_model: model, p_ms: 0, p_ok: false, p_note: String(e).slice(0, 200) }).catch(() => null);
    return 0;
  }
  const o = parse(r.text);
  const lines = (o.lines || []).map((x: any) => ({ t: String(x.t || "").replace(/[—·]/g, ", ").slice(0, 80), src: String(x.src || "").replace(/[—·]/g, ", ").slice(0, 60) })).filter((x: any) => x.t.length >= 4).slice(0, 5);
  if (!lines.length) return 0;
  const res = await rpc("buddy_notes_put", { p_owner: owner, p_lines: lines });
  return +res?.n || 0;
}

// 2) 유저 한 명: 취향 + 배운 것 + 배역 근거로 남은 수만큼 추천
async function doOwner(owner: string) {
  const ctx = await rpc("buddy_ctx", { p_owner: owner, lim: 6 });
  if (!ctx) return { owner, picks: 0, skip: true };
  const T0 = Date.now();
  // 취향 문장은 추천을 마친 뒤 시간이 남을 때만(함수 제한 150초, AI 호출 하나에 최대 60초)
  const later = async (o: Record<string, unknown>) => ({ ...o, notes: Date.now() - T0 < 50000 ? await maybeNotes(owner, ctx).catch(() => 0) : 0 });
  if (!ctx.left || !(ctx.roles || []).length) return later({ owner, picks: 0, skip: true });
  const model = ctx.agent.model || "gemini", left = Math.min(3, ctx.left);
  const rids: number[] = ctx.roles.slice(0, Math.min(6, left + 3));
  const B = await ensureBriefs(rids, model);
  const roles = rids.filter((r) => B[r]?.src).map((r) => ({ role_id: r, work: B[r].src.work, role: B[r].src.role, about: B[r].src.about, summary: B[r].brief?.summary || null,
    candidates: (B[r].src.candidates || []).map((c: any) => ({ id: c.candidate_id, name: c.name, share: c.share, rumor: c.rumor, line: (B[r].brief?.cands || []).find((x: any) => +x.id === +c.candidate_id)?.line || c.why || null })) }));
  if (!roles.length) return later({ owner, picks: 0 });
  const prompt = `당신은 "${ctx.agent.name}", 이 유저와 한 팀인 캐스팅 스카우트예요. 유저가 아직 안 고른 배역 중 ${left}개를 골라, 배역마다 이 유저에게 맞을 후보 한 명과 이유 한 줄(60자 안)을 추천하세요.
최종 선택은 유저가 해요. 유저 취향(최애 배우, 최근에 고른 배우, 좋아하는 판 종류)과 "당신이 이 유저에 대해 배운 것"을 참고하되, 배우에 대한 근거는 아래 배역 자료에서만 가져오세요. 유저 최애 배우가 후보에 있으면 우선 고려하되 배역에 맞지 않으면 억지로 고르지 마세요.
배운 것 읽는 법: notes는 당신이 정리한 이 유저의 취향(유저가 직접 쓴 줄이 가장 중요), feedback은 당신의 지난 추천에 유저가 한 결정(다른 배우로 바꿨으면 바꾼 배우 쪽 결을, "이 배우는 그만"이면 그 배우를 다시 추천하지 말 것), added는 유저가 후보에 없던 배우를 직접 올린 기록.
배역마다 추천 다음으로 이 유저에게 맞을 후보 순서(ranking, 최대 5명, 각 이유 40자 안)도 함께 주세요. 이유에는 가능하면 이 유저의 취향과 이어지는 말을 쓰세요.
${RULES}
출력 형식: {"picks":[{"role_id":숫자,"candidate_id":숫자,"why":"...","ranking":[{"candidate_id":숫자,"why":"..."}]}]}
유저 취향: ${JSON.stringify(ctx.taste).slice(0, 2500)}
당신이 이 유저에 대해 배운 것: ${JSON.stringify({ notes: ctx.learn?.notes || [], feedback: ctx.learn?.feedback || [], added: ctx.learn?.added || [] }).slice(0, 3000)}
배역 자료: ${JSON.stringify(roles).slice(0, 9000)}`;
  let r: { text: string; model: string; ms: number };
  try { r = await callModel(model, prompt); } catch (e) {
    await rpc("buddy_log_put", { p_owner: owner, p_aid: ctx.agent.id, p_kind: "pick", p_model: model, p_ms: 0, p_ok: false, p_note: String(e).slice(0, 200) }).catch(() => null);
    return { owner, picks: 0, error: String(e).slice(0, 120) };
  }
  let n = 0;
  try {
    const o = parse(r.text);
    for (const p of (o.picks || []).slice(0, left)) {
      const role = roles.find((x) => x.role_id === +p.role_id); if (!role) continue;
      if (!role.candidates.some((c: any) => +c.id === +p.candidate_id)) continue;
      const res = await rpc("buddy_pick_put", { p_aid: ctx.agent.id, p_rid: +p.role_id, p_cid: +p.candidate_id, p_why: String(p.why || "").replace(/[—·]/g, ", ").slice(0, 300), p_model: r.model, p_ms: r.ms, p_ranks: Array.isArray(p.ranking) ? p.ranking.slice(0, 6).map((x: any) => ({ candidate_id: +x.candidate_id, why: String(x.why || "").replace(/[—·]/g, ", ").slice(0, 80) })) : null }).catch(() => null);
      if (res?.ok) n++;
    }
  } catch (e) {
    await rpc("buddy_log_put", { p_owner: owner, p_aid: ctx.agent.id, p_kind: "parse", p_model: r.model, p_ms: r.ms, p_ok: false, p_note: String(e).slice(0, 200) }).catch(() => null);
  }
  return later({ owner, picks: n, model: r.model, ms: r.ms });
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "";
  if (req.method === "OPTIONS") return new Response(null, { headers: ORIGINS.includes(origin) ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Allow-Methods": "POST" } : {} });
  if (req.method !== "POST") return j({ error: "POST only" }, 405, origin);
  const t0 = Date.now(), done: unknown[] = [];
  try {
    // 큐에 든 유저만 처리. 새 유저는 60초 안에만 꺼냄(한 유저 AI 호출은 최대 2번, 각 60초 제한, 함수 제한 150초)
    while (Date.now() - t0 < 60000) {
      // 한 명씩 꺼내 처리(시간이 모자라 남은 유저는 큐에 그대로 남아 dc-buddy-drain이 다시 깨움)
      const owners: string[] = await rpc("buddy_take", { lim: 1 });
      if (!owners.length) break;
      const o = owners[0];
      try { done.push(await doOwner(o)); } catch (e) { done.push({ owner: o, error: String(e).slice(0, 120) }); }
    }
    return j({ ok: true, users: done.length, done, ms: Date.now() - t0 }, 200, origin);
  } catch (e) { return j({ ok: false, error: String(e).slice(0, 200), done }, 500, origin); }
});
