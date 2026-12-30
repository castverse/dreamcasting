import { rateDeny } from "../_shared/rate.ts";
import { callAi, GEM_KEY, ANT_KEY } from "./ai.ts";
// 배우 필모를 배역 유형 16(4축)으로 나누는 Edge Function (155_film_types)
// 요청: POST { pid: 배우 id } 한 명, 또는 POST { batch: 5 } 팬이 지정한 배우 중 아직 안 한 배우부터
// 출연작은 TMDB combined_credits(배역 이름, 줄거리)를 쓰고, 유형 판단은 GEMINI_API_KEY 또는 ANTHROPIC_API_KEY가 있을 때만 함
// 키가 없으면 아무것도 저장하지 않고 { error: "no_key" }. 줄거리만으로 판단이 어려운 배역은 "?"로 두고 저장하지 않음(지어내지 않음)
// 같은 배우는 30일에 한 번만 다시 분석. 예비 모델(Claude)이 3편도 못 정했으면 3일 뒤 다시(12/22: 제미나이 충전금이 떨어진 동안 예비 모델이 대부분 "?"로 답해 30일씩 비어 있었음)
// 12/22: { pids: [배우 id 최대 12], dry?, force? }와 batch, force는 service role 또는 x-buddy-key만. dry는 저장하지 않고 코드만 돌려줌(품질 비교용)
// 12/6 비용 계측(187): 이 함수가 부르는 바깥 API(AI, 유튜브, X, fal)를 api_usage에 하루 단위로 기록. 관리자 화면 "비용" 탭에서 봄
const __FN = "rtype", __of = globalThis.fetch.bind(globalThis), __SBU = Deno.env.get("SUPABASE_URL")!, __SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const __svc = (u: string): { s: string; ai?: boolean; n?: number } | null => /generativelanguage\.googleapis\.com/.test(u) ? { s: "gemini", ai: true } : /api\.anthropic\.com/.test(u) ? { s: "anthropic", ai: true }
  : /googleapis\.com\/youtube\/v3\/search/.test(u) ? { s: "youtube", n: 100 } : /googleapis\.com\/youtube\//.test(u) ? { s: "youtube", n: 1 } : /api\.(x|twitter)\.com/.test(u) ? { s: "x", n: 1 } : /fal\.run|queue\.fal\.run/.test(u) ? { s: "fal", n: 1 } : null;
const __rec = (s: string, ok: boolean, i: number, o: number) => { const p = __of(`${__SBU}/rest/v1/rpc/api_use`, { method: "POST", headers: { apikey: __SRK, Authorization: `Bearer ${__SRK}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_svc: s, p_fn: __FN, p_calls: 1, p_in: i, p_out: o, p_err: ok ? 0 : 1 }) }).catch(() => {}); try { (globalThis as any).EdgeRuntime?.waitUntil?.(p); } catch (_) { /* */ } return p; };
globalThis.fetch = (async (input: any, init?: any) => { const url = String(input?.url || input); const r = await __of(input, init); try { const m = __svc(url); if (m) { if (m.ai && r.ok) r.clone().json().then((j: any) => { const g = j.usageMetadata || {}, a = j.usage || {}; __rec(m.s, true, g.promptTokenCount || a.input_tokens || 0, (g.candidatesTokenCount || 0) + (g.thoughtsTokenCount || 0) || a.output_tokens || 0); }).catch(() => __rec(m.s, true, 0, 0)); else __rec(m.s, r.ok, m.n || 1, 0); } } catch (_) { /* */ } return r; }) as typeof fetch;
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, TK = (Deno.env.get("TMDB_TOKEN") || "").trim();
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const ORIGINS = [/^https:\/\/(www\.)?castverse\.app$/, /^https:\/\/pdavid97\.github\.io$/, /^http:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/];
const cors = (o: string | null) => ({ "Access-Control-Allow-Origin": o && ORIGINS.some((r) => r.test(o)) ? o : "https://castverse.app", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info", "Vary": "Origin" });
const j = (o: unknown, c: Record<string, string>, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...c, "Content-Type": "application/json" } });

async function tm(path: string, q: Record<string, string> = {}) {
  const u = new URL("https://api.themoviedb.org/3" + path); const h: Record<string, string> = { accept: "application/json" };
  if (TK.length > 60) h.Authorization = "Bearer " + TK; else u.searchParams.set("api_key", TK);
  for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
  const r = await fetch(u, { headers: h }); return r.ok ? await r.json() : null;
}
const rest = async (path: string, init: RequestInit = {}) => { const r = await fetch(`${SB}/rest/v1/${path}`, { ...init, headers: { ...H, ...(init.headers || {}) } }); return r.ok ? (r.status === 204 ? null : await r.json().catch(() => null)) : null; };

const GUIDE = `배역 유형 16은 네 축의 조합이에요. 각 축에서 한 글자를 골라 네 글자 코드를 만듭니다.
1 온도: W 다정(사람에게 따뜻하고 감정을 드러냄) / C 냉정(차갑고 거리를 둠, 감정을 숨김)
2 빛: L 밝음(유쾌, 순수, 희망) / D 그늘(상처, 복수, 어두운 과거나 죄책감)
3 무기: M 머리(지략, 지식, 말, 계획으로 문제를 품) / P 몸(행동, 싸움, 체력, 직진으로 문제를 품)
4 향하는 곳: G 지킨다(누군가나 무언가를 지키고 헌신) / A 차지한다(성공, 권력, 복수, 승리 등 원하는 것을 손에 넣으려 함)
예: 아이언맨 토니 스타크 CLMG, 올드보이 이우진 CDMA, 나의 아저씨 박동훈 WDMG, 캡틴 아메리카 스티브 로저스 WLPG, 노인을 위한 나라는 없다 안톤 시거 CDPA.`;

function parse(t: string) { const m = t.match(/\[[\s\S]*\]/); if (!m) throw new Error("no json: " + t.slice(0, 120)); return JSON.parse(m[0]) as { i: number; code: string }[]; }
// 12/11 #44 #45: 공통 ai.ts(Gemini 생각 low, 모델이 이 설정을 모르면 설정 없이 한 번 더. Claude는 생각 끔, temperature 없음)
// Gemini가 402, 429, 5xx, 시간 초과면 Claude로. Gemini 키가 없으면 Claude가 주 모델(전과 같음)
async function ask(prompt: string) {
  const r = await callAi(prompt, { feature: "rtype", primary: GEM_KEY ? "gemini" : "claude", json: true, temperature: 0, timeoutMs: 110000, maxTokens: 4000 });
  return { rows: parse(r.text), by: r.svc };
}

type Cr = { id: number; media_type: string; title?: string; name?: string; character?: string; overview?: string; popularity?: number; release_date?: string; first_air_date?: string; poster_path?: string; genre_ids?: number[]; episode_count?: number; vote_count?: number };
async function one(pid: number, force = false, dry = false) {
  const p = (await rest(`people?select=id,name,tmdb_id&id=eq.${pid}`) || [])[0];
  if (!p || !p.tmdb_id) return { pid, error: "no_tmdb" };
  if (!force && !dry) { const r = (await rest(`film_type_run?select=at,n,note&person_id=eq.${pid}`) || [])[0]; if (r && Date.now() - new Date(r.at).getTime() < (r.note === "claude" && (r.n || 0) < 3 ? 3 : 30) * 864e5) return { pid, cached: true }; }
  const cc = await tm(`/person/${p.tmdb_id}/combined_credits`, { language: "ko-KR" });
  const skip = new Set([10763, 10764, 10767, 99]); // 뉴스, 리얼리티, 토크, 다큐
  const seen = new Set<string>();
  const L = ((cc && cc.cast) || [] as Cr[]).filter((c: Cr) => c.character && !/^(self|himself|herself|본인|자신|narrator|voice)/i.test(c.character.trim()) && !(c.genre_ids || []).some((g) => skip.has(g)) && (c.vote_count || 0) >= 3)
    .sort((a: Cr, b: Cr) => (b.popularity || 0) - (a.popularity || 0))
    .filter((c: Cr) => { const k = c.media_type + ":" + c.id; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 12);
  if (!L.length) { if (dry) return { pid, n: 0 }; await rest("film_type_run?on_conflict=person_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify([{ person_id: pid, at: new Date().toISOString(), n: 0, note: "no_credits" }]) }); return { pid, n: 0 }; }
  const lines = L.map((c: Cr, i: number) => `${i}. 《${c.title || c.name}》(${(c.release_date || c.first_air_date || "").slice(0, 4)}) 배역: ${c.character} / 줄거리: ${(c.overview || "없음").replace(/\s+/g, " ").slice(0, 220)}`).join("\n");
  const prompt = `${GUIDE}\n\n배우 ${p.name}의 출연작 목록이에요. 각 작품에서 이 배우가 맡은 배역의 유형 코드를 골라 주세요. 작품과 배역에 대해 아는 것, 줄거리, 배역 이름(직업이나 관계)을 함께 보고 네 축마다 더 가까운 쪽을 고르세요. 한 축이 애매해도 더 가까운 쪽으로 정하면 됩니다. 네 축은 서로 따로 판단하고, 주인공이라고 해서 무조건 다정이나 지킨다로 몰지 마세요. 작품도 배역도 모르고 줄거리로도 이 인물을 짐작할 수 없을 때만 code를 "?"로 하세요.\n${lines}\n\nJSON 배열로만 답하세요. 예: [{"i":0,"code":"WDMA"},{"i":1,"code":"?"}]`;
  const { rows, by } = await ask(prompt);
  const ok = rows.filter((r) => /^[WC][LD][MP][GA]$/.test(String(r.code || "")) && L[r.i]).map((r) => { const c = L[r.i] as Cr;
    return { person_id: pid, wkey: (c.media_type === "tv" ? "tv:" : "movie:") + c.id, title: c.title || c.name, year: +(c.release_date || c.first_air_date || "").slice(0, 4) || null, ch: c.character, poster: c.poster_path ? "https://image.tmdb.org/t/p/w342" + c.poster_path : null, code: r.code, src: by }; });
  if (dry) return { pid, by, of: L.length, rows: ok.map((x) => [x.wkey, x.code]) };
  if (ok.length) await rest("film_type?on_conflict=person_id,wkey", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(ok) });
  await rest("film_type_run?on_conflict=person_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify([{ person_id: pid, at: new Date().toISOString(), n: ok.length, note: by }]) });
  return { pid, n: ok.length, of: L.length, by };
}

Deno.serve(async (req) => {
  const c = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response(null, { headers: c });
  const lim = await rateDeny(req, "rtype", c); if (lim) return lim;
  if (!GEM_KEY && !ANT_KEY) return j({ error: "no_key" }, c);
  if (!TK) return j({ error: "no_tmdb_token" }, c);
  const b = await req.json().catch(() => ({})) as { pid?: number; pids?: number[]; batch?: number; force?: boolean; dry?: boolean };
  const auth = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""), bk = req.headers.get("x-buddy-key") || "";
  const srv = auth === SR || (!!bk && await rest("rpc/buddy_key_ok", { method: "POST", body: JSON.stringify({ p_k: bk }) }).catch(() => false) === true);
  try {
    if (b.pid) return j(await one(+b.pid, srv && !!b.force, srv && !!b.dry), c);
    if (!srv) return j({ error: "forbidden" }, c, 403);
    if (b.pids) { const P = b.pids.slice(0, 12).map(Number).filter(Boolean), out: unknown[] = []; let i = 0;
      await Promise.all([0, 1, 2].map(async () => { while (i < P.length) { const p = P[i++]; try { out.push(await one(p, !!b.force, !!b.dry)); } catch (e) { out.push({ pid: p, error: String(e).slice(0, 160) }); } } }));
      return j({ done: out }, c); }
    const T = await (await fetch(`${SB}/rest/v1/rpc/rtype_targets`, { method: "POST", headers: H, body: JSON.stringify({ n: Math.min(10, b.batch || 5) }) })).json() as { pid: number }[];
    const out = []; for (const t of T || []) { try { out.push(await one(t.pid, !!b.force)); } catch (e) { out.push({ pid: t.pid, error: String(e).slice(0, 160) }); } }
    return j({ done: out }, c);
  } catch (e) { return j({ error: String(e).slice(0, 200) }, c, 500); }
});
