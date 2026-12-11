import { callAi } from "./ai.ts";
// 12/8 David: 우리 쪽 AI 짝꿍(house agent, 223). 기본 Gemini, 성능을 보고 바꾸거나 유저가 고름(buddy_models, agents.model)
// buddy_queue에 들어온 유저만 처리(buddy_now가 앱을 열 때 넣고, cron dc-buddy-daily가 매일 넣고, dc-buddy-drain이 남은 큐를 10분마다 깨움). verify_jwt 끔
// 한 유저에 하루 3개 추천(덱 미리 고르기 buddy_prefetch면 하루 80개까지, 231, 238). 배역 근거(role_brief_ai)는 배역과 모델 단위로 한 번 만들어 7일 동안 모든 유저가 같이 씀
// AI 호출: 근거가 없는 배역 묶음 1회(공유) + 유저별 추천 1회(12/9 덱 미리 고르기는 최대 12배역을 5개씩 병렬, 238) + 시간이 남으면 취향 문장 1회(229). 덱 미리 고르기면 한 번에 최대 6배역(231). 새 후보 모드 {addcands:{rid}}는 유저 JWT로 본인만(231) 근거는 우리 데이터만, 지어내지 않음. 배우를 깎아내리거나 외모, 사생활 언급 금지
// 비용 계측: 바깥 AI 호출을 api_usage(fn buddy)에 기록(newsfeed와 같은 방식)
const __FN = "buddy", __of = globalThis.fetch.bind(globalThis), __SBU = Deno.env.get("SUPABASE_URL")!, __SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const __svc = (u: string): { s: string; ai?: boolean } | null => /generativelanguage\.googleapis\.com/.test(u) ? { s: "gemini", ai: true } : /api\.anthropic\.com/.test(u) ? { s: "anthropic", ai: true } : null;
const __rec = (s: string, ok: boolean, i: number, o: number) => { const p = __of(`${__SBU}/rest/v1/rpc/api_use`, { method: "POST", headers: { apikey: __SRK, Authorization: `Bearer ${__SRK}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_svc: s, p_fn: __FN, p_calls: 1, p_in: i, p_out: o, p_err: ok ? 0 : 1 }) }).catch(() => {}); try { (globalThis as any).EdgeRuntime?.waitUntil?.(p); } catch (_) { /* */ } };
globalThis.fetch = (async (input: any, init?: any) => { const url = String(input?.url || input); const r = await __of(input, init); try { const m = __svc(url); if (m) { if (r.ok) r.clone().json().then((j: any) => { const g = j.usageMetadata || {}, a = j.usage || {}; __rec(m.s, true, g.promptTokenCount || a.input_tokens || 0, (g.candidatesTokenCount || 0) + (g.thoughtsTokenCount || 0) || a.output_tokens || 0); }).catch(() => __rec(m.s, true, 0, 0)); else __rec(m.s, false, 0, 0); } } catch (_) { /* */ } return r; }) as typeof fetch;

const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ORIGINS = ["https://castverse.app", "https://www.castverse.app"];
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const j = (o: unknown, s = 200, origin = "") => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json", ...(ORIGINS.includes(origin) ? { "Access-Control-Allow-Origin": origin } : {}) } });
async function rpc(f: string, args: Record<string, unknown>) {
  const r = await fetch(`${SB}/rest/v1/rpc/${f}`, { method: "POST", headers: H, body: JSON.stringify(args) });
  const t = await r.text(); let d: any = null; try { d = JSON.parse(t); } catch (_) { d = t; }
  if (!r.ok) throw new Error(typeof d === "object" && d?.message ? d.message : String(t).slice(0, 200));
  return d;
}

// 모델 추상화: 고른 모델로 부르고, 넘길 수 있는 오류(402, 429, 5xx, 시간 초과)면 다른 모델로(실제로 답한 모델을 돌려줌). 12/11 #44 #45: 공통 ai.ts(Gemini 생각 low, Claude 생각 끔과 temperature 없음, 동시 3개)
async function callModel(model: string, prompt: string): Promise<{ text: string; model: string; ms: number }> {
  const r = await callAi(prompt, { feature: "buddy", primary: model === "claude" ? "claude" : "gemini", json: true, temperature: 0.3, timeoutMs: 60000, maxTokens: 4000 });
  return { text: r.text, model: r.svc, ms: r.ms };
}
const parse = (t: string) => { const s = t.indexOf("{"), e = t.lastIndexOf("}"); return JSON.parse(s >= 0 && e > s ? t.slice(s, e + 1) : t); };
// 12/8 말투와 근거 품질: 유저를 "유저님"으로 부르지 않고 닉네임+님(없으면 생략), 내부 출처나 수치(TMDB, %, 1위) 금지
const VOICE = (nick: string) => `말투: 유저는 ${nick ? `"${nick}님"` : "이름 없이"}으로 부르고 "유저", "유저님", "사용자" 같은 말은 쓰지 마세요. 최애 배우를 이유로 쓸 땐 "${nick ? nick + "님 " : ""}최애 배우"처럼 자연스럽게. 데이터 출처 이름(TMDB 등), 퍼센트, 순위 숫자("1위", "100%"), "팬 투표 지지율" 같은 내부 수치는 쓰지 말고 "많이 골랐어요" 정도로만. 이유가 이 유저의 취향(최애 배우, 전에 고른 배우, 아는 나)과 이어지면 ${nick ? `"${nick}님"을 넣어 ("${nick}님이 전에 고르셨던 배우예요"처럼)` : "그 취향을 넣어"} 개인적으로 말하세요. 이유에는 반드시 연기 이력(출연작, 맡은 배역)이나 이 배역과 어울리는 점을 하나 넣고, 인기나 많이 골랐다는 것만으로 이유를 쓰지 마세요. 12/9 David: 추천 이유는 두 가지 이상을 엮어 한두 문장으로(①이 배역과 맞는 점: 맡아 온 배역의 결, 비슷한 배역, 원작 이미지와의 거리 ②${nick ? nick + "님" : "이 유저"} 취향과 이어지는 점: 최애, 전에 고른 배우나 배역의 결, 좋아하는 장르 ③그 밖의 요소: 같은 장르 경험, 원작 배우 당시 나이대, 상대역 후보와의 호흡). ①은 꼭 넣고 ②나 ③ 중 하나 이상을 더하세요. 유저가 좋아하는 작품에 나왔다는 것만으로는 배역에 맞는 이유가 아니에요.`;
const BAD = /TMDB|tmdb|유저님|사용자님|유저가|유저는|\d+\s*%|\d+\s*위|인기\s*\d|팬 투표 \d/;
const clean = (t: string, nick: string) => String(t || "").replace(/[—·]/g, ", ").replace(/유저님|사용자님/g, nick ? nick + "님" : "").replace(/\s{2,}/g, " ").trim();
const ok = (t: string) => t.length >= 4 && !BAD.test(t);
// 12/9 David: 추천 이유는 연기 이력(출연작, 맡은 배역)이나 이 배역과 어울리는 점을 꼭 담기. 인기, 득표만 말하는 이유는 버림
const FIT = /역|배역|연기|출연|작품|캐릭터|《|맡|분한|경험|결|장르|사극|로코|액션|스릴러|원작|실사/;
const okWhy = (t: string) => ok(t) && FIT.test(t);
// 12/9 David: 추천 이유는 두 가지 이상 엮기(배역 맞춤 + 취향 또는 그 밖의 요소). 이 검사를 못 넘으면 배역 카드 근거로 대체
const ROLEFIT = /역|배역|캐릭터|결|닮|원작|이미지|인물/, TASTE = /님|최애|취향|좋아하|고르셨|골랐|즐겨/, OTHER = /장르|나이대|호흡|케미|상대역|경험|사극|로코|액션|스릴러|범죄|코미디|멜로|드라마/;
const okCombo = (t: string) => okWhy(t) && ROLEFIT.test(t) && (TASTE.test(t) || OTHER.test(t.replace(ROLEFIT, "")));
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
${VOICE(String(ctx.nick || "").slice(0, 16))}
출력 형식: {"lines":[{"t":"...","src":"..."}]}
기록: ${JSON.stringify({ taste: ctx.taste, feedback: L.feedback || [], added: L.added || [], user_lines: (L.notes || []).filter((x: string) => x.startsWith("유저가 직접")), hidden: L.hidden || [] }).slice(0, 6000)}`;
  let r: { text: string; model: string; ms: number };
  try { r = await callModel(model, prompt); } catch (e) {
    await rpc("buddy_log_put", { p_owner: owner, p_aid: ctx.agent.id, p_kind: "notes", p_model: model, p_ms: 0, p_ok: false, p_note: String(e).slice(0, 200) }).catch(() => null);
    return 0;
  }
  const o = parse(r.text);
  const nk = String(ctx.nick || "").slice(0, 16);
  const lines = (o.lines || []).map((x: any) => ({ t: clean(x.t, nk).slice(0, 80), src: clean(x.src, nk).replace(/TMDB|tmdb/g, "").slice(0, 60) })).filter((x: any) => ok(x.t)).slice(0, 5);
  if (!lines.length) return 0;
  const res = await rpc("buddy_notes_put", { p_owner: owner, p_lines: lines });
  return +res?.n || 0;
}

// 2) 유저 한 명: 취향 + 배운 것 + 배역 근거로 남은 수만큼 추천
async function doOwner(owner: string) {
  const ctx = await rpc("buddy_ctx", { p_owner: owner, lim: 14 });
  if (!ctx) return { owner, picks: 0, skip: true };
  const T0 = Date.now();
  // 취향 문장은 추천을 마친 뒤 시간이 남을 때만(함수 제한 150초, AI 호출 하나에 최대 60초)
  const later = async (o: Record<string, unknown>) => ({ ...o, notes: Date.now() - T0 < 50000 ? await maybeNotes(owner, ctx).catch(() => 0) : 0 });
  if (!ctx.left || !(ctx.roles || []).length) return later({ owner, picks: 0, skip: true });
  const model = ctx.agent.model || "gemini", nick = String(ctx.nick || "").slice(0, 16);
  const pref = (ctx.prefer || []).length > 0;
  // 12/9 이슈 15 2번: 덱 미리 고르기는 최대 12배역을 5개씩 나눠 동시에(근거 만들기와 추천을 묶음마다 병렬). 평소(하루 3개)는 한 묶음
  const left = pref ? Math.min(12, ctx.left) : Math.min(6, ctx.left);
  const all: number[] = ctx.roles.slice(0, pref ? left : Math.min(6, left + 3));
  const chunks: number[][] = [];
  if (pref) { for (let i = 0; i < all.length; i += 5) chunks.push(all.slice(i, i + 5)); } else chunks.push(all);
  const res = await Promise.all(chunks.map((c) => pickChunk(owner, ctx, c, pref ? c.length : left, model, nick, pref).catch((e) => ({ n: 0, model, ms: 0, error: String(e).slice(0, 120) }))));
  const n = res.reduce((a, x: any) => a + (x.n || 0), 0);
  return later({ owner, picks: n, chunks: chunks.length, ms: Math.max(0, ...res.map((x: any) => x.ms || 0)) });
}

async function pickChunk(owner: string, ctx: any, rids: number[], left: number, model: string, nick: string, pref: boolean) {
  const B = await ensureBriefs(rids, model);
  const roles = rids.filter((r) => B[r]?.src).map((r) => ({ role_id: r, work: B[r].src.work, role: B[r].src.role, about: B[r].src.about, summary: B[r].brief?.summary || null,
    candidates: (B[r].src.candidates || []).map((c: any) => ({ id: c.candidate_id, name: c.name, share: c.share, rumor: c.rumor, line: (B[r].brief?.cands || []).find((x: any) => +x.id === +c.candidate_id)?.line || c.why || null })) }));
  if (!roles.length) return { n: 0, model, ms: 0 };
  const nr = pref ? 3 : 5;
  const prompt = `당신은 "${ctx.agent.name}", 이 유저와 한 팀인 캐스팅 스카우트예요. ${pref ? `아래 배역 ${roles.length}개 모두에 대해(유저가 지금 덱에서 곧 볼 배역이에요)` : `유저가 아직 안 고른 배역 중 ${left}개를 골라(고르기 쉬운 배역부터)`}, 배역마다 이 유저에게 맞을 후보 한 명과 이유(두 가지 이상을 엮어 90자 안)를 추천하세요.
최종 선택은 유저가 해요. 유저 취향(최애 배우, 최근에 고른 배우, 좋아하는 판 종류)과 "당신이 이 유저에 대해 배운 것"을 참고하되, 배우에 대한 근거는 아래 배역 자료에서만 가져오세요. 유저 최애 배우가 후보에 있으면 우선 고려하되 배역에 맞지 않으면 억지로 고르지 마세요.
배운 것 읽는 법: notes는 당신이 정리한 이 유저의 취향(유저가 직접 쓴 줄이 가장 중요), feedback은 당신의 지난 추천에 유저가 한 결정(다른 배우로 바꿨으면 바꾼 배우 쪽 결을, "이 배우는 그만"이면 그 배우를 다시 추천하지 말 것), added는 유저가 후보에 없던 배우를 직접 올린 기록.
배역마다 추천 다음으로 이 유저에게 맞을 후보 순서(ranking, 최대 ${nr}명, 각 이유 40자 안)도 함께 주세요. 이유에는 가능하면 이 유저의 취향과 이어지는 말을 쓰세요. 설명 없이 짧은 JSON만.
${RULES}
${VOICE(nick)}
출력 형식: {"picks":[{"role_id":숫자,"candidate_id":숫자,"why":"...","ranking":[{"candidate_id":숫자,"why":"..."}]}]}
유저 취향: ${JSON.stringify(ctx.taste).slice(0, 2500)}
당신이 이 유저에 대해 배운 것: ${JSON.stringify({ notes: ctx.learn?.notes || [], feedback: ctx.learn?.feedback || [], added: ctx.learn?.added || [] }).slice(0, 3000)}
배역 자료: ${JSON.stringify(roles).slice(0, 9000)}`;
  let r: { text: string; model: string; ms: number };
  try { r = await callModel(model, prompt); } catch (e) {
    await rpc("buddy_log_put", { p_owner: owner, p_aid: ctx.agent.id, p_kind: "pick", p_model: model, p_ms: 0, p_ok: false, p_note: String(e).slice(0, 200) }).catch(() => null);
    return { n: 0, model, ms: 0, error: String(e).slice(0, 120) };
  }
  let n = 0;
  try {
    const o = parse(r.text);
    for (const p of (o.picks || []).slice(0, left)) {
      const role = roles.find((x) => x.role_id === +p.role_id); if (!role) continue;
      if (!role.candidates.some((c: any) => +c.id === +p.candidate_id)) continue;
      // 말투 후처리: 금지어가 남으면 배역 근거 한 줄로 바꾸고, 그것도 없으면 이 배역은 건너뜀
      let why = clean(p.why, nick);
      if (!okCombo(why)) { const ln0 = (role.candidates.find((c: any) => +c.id === +p.candidate_id) || {}).line, ln = ln0 ? clean(ln0, nick) : "";
        // 두 가지가 안 엮였으면: 배역 카드 근거(배역 맞춤)에 AI가 쓴 취향 이유를 붙이고, 그것도 안 되면 근거 하나라도
        why = ln && okWhy(ln) && ok(why) && TASTE.test(why) ? `${ln.replace(/[.\s]+$/, "")}. ${why}` : ln && okWhy(ln) ? ln : (okWhy(why) ? why : ""); }
      if (!why) continue;
      const ranks = Array.isArray(p.ranking) ? p.ranking.slice(0, 6).map((x: any) => { const w = clean(x.why, nick).slice(0, 80); return { candidate_id: +x.candidate_id, why: okWhy(w) ? w : null }; }) : null;
      const res = await rpc("buddy_pick_put", { p_aid: ctx.agent.id, p_rid: +p.role_id, p_cid: +p.candidate_id, p_why: why.slice(0, 300), p_model: r.model, p_ms: r.ms, p_ranks: ranks }).catch(() => null);
      if (res?.ok) n++;
    }
  } catch (e) {
    await rpc("buddy_log_put", { p_owner: owner, p_aid: ctx.agent.id, p_kind: "parse", p_model: r.model, p_ms: r.ms, p_ok: false, p_note: String(e).slice(0, 200) }).catch(() => null);
  }
  return { n, model: r.model, ms: r.ms };
}

// 4) 후보 추가 때 새 후보 5명(231): 우리 배우 풀에서 서버가 30명을 먼저 뽑고(같은 권역, 같은 성별, 아직 후보 아님) AI는 그중 5명만 고름. 유저x배역 7일 캐시
async function addCands(owner: string, rid: number) {
  const src = await rpc("buddy_addcands_src", { p_owner: owner, p_rid: rid });
  if (!src) return { items: [], closed: true };
  if (src.cached) return { items: src.cached, cached: true };
  const pool = src.pool || [];
  if (pool.length < 5) return { items: [] };
  const used = await rpc("buddy_addcands_used", { p_owner: owner });
  if (+used >= 10) return { items: [], cap: true };
  const ctx = await rpc("buddy_ctx_lite", { p_owner: owner });
  if (!ctx) return { items: [], nobuddy: true };
  const nick = String(ctx.nick || "").slice(0, 16), model = ctx.agent.model || "gemini";
  const prompt = `당신은 "${ctx.agent.name}", 이 유저와 한 팀인 캐스팅 스카우트예요. 아래 배역에 지금 후보로 없는 배우를 새로 올리려 해요.
아래 pool에서만 7명을 고르세요(앞의 5명이 보여 줄 후보이고 나머지 2명은 예비예요. pool에 없는 배우는 절대 쓰지 마세요). 가장 중요한 기준은 이 배역과 작품이에요(12/9): 작품 장르(genres)와 같은 장르에서 주요 배역을 맡은 경험(genre_hits), 원작 배우가 이 배역을 맡을 때 나이(orig_age_then)와 비슷한 나이대(born은 태어난 해), 배역 요약(summary)과 맞는 결. 그다음이 유저 취향(최애 fan, 전에 고른 picked_before, 배운 것)이에요.
already_suggested_elsewhere는 이 유저에게 다른 배역 새 후보로 이미 보여 준 배우예요. 이 배역에 특히 잘 맞을 때만 다시 고르고, 일곱 명 중 최대 1명까지만. 일곱 명이 서로 다른 결이면 더 좋아요.
12/11 David: 카드가 좁아 긴 이유는 안 읽혀요. 배우마다 두 줄로 나눠 쓰세요. fact는 객관적인 근거 한 줄(20자 안, 명사형, works에 있는 작품과 배역이나 장르 경험. 예: "《도깨비》 김신 역", "의학 드라마 주연 3편", "사극 주연 경험"). why는 이 배역과 이어지는 위트 있는 한 줄(30자 안, 해요체, 과장 없이. 예: "교복보다 교단이 더 잘 어울려요", "칼보다 눈빛으로 이기는 타입"). why에 유저 취향을 넣을 땐 짧게("${nick ? nick + "님" : ""} 최애답게"). "전에 고르셨던 배우예요"처럼 유저 기록만으로 된 이유는 쓰지 마세요. 배우에 대한 근거는 works(대표작)에 있는 것만 쓰세요. 나이, 외모, 사생활은 쓰지 마세요.
${RULES}
${VOICE(nick)}
출력 형식: {"picks":[{"id":pool의 id 숫자,"fact":"...","why":"..."}]}
배역: ${JSON.stringify(src.role)}
이미 후보: ${JSON.stringify(src.existing).slice(0, 800)}
유저 취향: ${JSON.stringify({ taste: ctx.taste, notes: ctx.learn?.notes || [] }).slice(0, 2000)}
pool: ${JSON.stringify(pool).slice(0, 7000)}`;
  let r: { text: string; model: string; ms: number };
  try { r = await callModel(model, prompt); } catch (e) {
    await rpc("buddy_log_put", { p_owner: owner, p_aid: ctx.agent.id, p_kind: "addcands", p_model: model, p_ms: 0, p_ok: false, p_note: String(e).slice(0, 200) }).catch(() => null);
    return { items: [], error: true };
  }
  await rpc("buddy_log_put", { p_owner: owner, p_aid: ctx.agent.id, p_kind: "addcands", p_model: r.model, p_ms: r.ms, p_ok: true, p_note: `role ${rid}` }).catch(() => null);
  const ids = new Set(pool.map((x: any) => +x.id));
  const seen = new Set<number>();
  // 12/10 David: 이유가 빈 카드가 나오지 않게. AI 이유가 검사를 못 넘으면 pool의 대표작, 장르 경험으로 짧은 근거를 대신 넣고,
  // 그것도 없으면 그 배우를 빼고 예비 후보로 채움. 걸러진 원문은 buddy_log(kind addcands_why)에 남김
  const byId = new Map<number, any>(pool.map((x: any) => [+x.id, x]));
  const dropped: string[] = [];
  // 대체 이유는 사실만: 출연작 이름(공연, 예능이 섞일 수 있어 "주요 배역"이라고 하지 않음)과, 같은 장르 주연급 경험은 작품명과 떼어 말함
  const fallbackWhy = (p: any) => {
    const ws = (Array.isArray(p?.works) ? p.works : []).map((w: any) => String(w || "").replace(/\s*\(\d{4}\)\s*$/, "").replace(/[\u30fb\u00b7\u2014]/g, " ").trim()).filter((w: string) => w && w.length <= 18).slice(0, 2);
    if (!ws.length) return "";
    const out = clean(`《${ws[0]}》 출연${+p.genre_hits > 0 ? ", 같은 장르 주연급" : ""}`, nick);
    return BAD.test(out) ? "" : out.slice(0, 24);
  };
  const items = (parse(r.text).picks || []).filter((x: any) => ids.has(+x.id) && !seen.has(+x.id) && seen.add(+x.id))
    .map((x: any) => {
      // 12/11: fact(객관 근거, 24자)와 why(위트 한 줄, 40자). 둘을 합쳐 배역 근거 검사를 하고, 길면 문장 끝에서 자름
      const cut = (t: string, n: number) => { t = t.replace(/[.\s]+$/, ""); if (t.length <= n) return t; const k = t.slice(0, n).search(/[,.][^,.]*$/); return k > n * 0.5 ? t.slice(0, k) : ""; };
      let f = cut(clean(x.fact, nick), 24), w = cut(clean(x.why, nick), 40);
      if (BAD.test(w)) w = ""; if (BAD.test(f)) f = "";
      if (!f || !okWhy(f + " " + w)) { const fb = fallbackWhy(byId.get(+x.id)); dropped.push(`${+x.id}:${fb ? "fb" : "drop"}:${(f + "/" + w).slice(0, 25)}`); if (!fb) return null; f = fb; }
      return { id: +x.id, fact: f, why: w };
    }).filter(Boolean).slice(0, 5);
  if (dropped.length) await rpc("buddy_log_put", { p_owner: owner, p_aid: ctx.agent.id, p_kind: "addcands_why", p_model: r.model, p_ms: null, p_ok: true, p_note: `role ${rid} ${dropped.join(" | ")}`.slice(0, 300) }).catch(() => null);
  if (!items.length) return { items: [] };
  const saved = await rpc("buddy_addcands_put", { p_owner: owner, p_rid: rid, p_items: items, p_model: r.model });
  return { items: saved };
}
// 로그인 유저 확인(새 후보 모드는 본인만)
async function userOf(req: Request): Promise<string | null> {
  const a = req.headers.get("authorization") || ""; if (!/^Bearer\s+/i.test(a)) return null;
  const r = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: Deno.env.get("SUPABASE_ANON_KEY") || SR, Authorization: a } });
  if (!r.ok) return null; const u = await r.json().catch(() => null); return u && u.id && u.role === "authenticated" ? u.id : null;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "";
  if (req.method === "OPTIONS") return new Response(null, { headers: ORIGINS.includes(origin) ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info", "Access-Control-Allow-Methods": "POST" } : {} });
  if (req.method !== "POST") return j({ error: "POST only" }, 405, origin);
  const body = await req.json().catch(() => ({}));
  if (body && body.addcands) {
    const uid = await userOf(req); if (!uid) return j({ error: "login" }, 401, origin);
    const rid = +body.addcands.rid; if (!rid) return j({ error: "rid" }, 400, origin);
    try { return j(await addCands(uid, rid), 200, origin); } catch (e) { return j({ items: [], error: String(e).slice(0, 120) }, 200, origin); }
  }
  // 일괄 처리(큐)는 서버만: _buddy_wake가 보내는 x-buddy-key 또는 service role
  const key = req.headers.get("x-buddy-key") || "", auth = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const okKey = auth === SR || (key && await rpc("buddy_key_ok", { p_k: key }).catch(() => false) === true);
  if (!okKey) return j({ error: "forbidden" }, 403, origin);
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
