import { callAi } from "./ai.ts";
import { type Item, missing, parseDiff, parseWho, samePrompt, settle, whoPrompt } from "./who.ts";
// 소식 속 배우 확인(12/29 David: 소식 사진에 규칙과 검수). news_item에 새로 들어온 이름은 확인 대기(names는 비어 있음)이고, 이 함수가 AI로 확인한 이름만 names에 들어감
// verify_jwt 켬 + service role 또는 x-buddy-key만. body { n?: 최대 60, ids?: [], dry?: true }. { sums: [ids], dry? }는 이름이 없는 소식까지 요약만 확인
const __FN = "newswho", __of = globalThis.fetch.bind(globalThis), SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const __svc = (u: string) => /generativelanguage\.googleapis\.com/.test(u) ? "gemini" : /api\.anthropic\.com/.test(u) ? "anthropic" : "";
const __rec = (s: string, ok: boolean, i: number, o: number) => { const p = __of(`${SB}/rest/v1/rpc/api_use`, { method: "POST", headers: H, body: JSON.stringify({ p_svc: s, p_fn: __FN, p_calls: 1, p_in: i, p_out: o, p_err: ok ? 0 : 1 }) }).catch(() => {}); try { (globalThis as any).EdgeRuntime?.waitUntil(p); } catch (_) { /* 없음 */ } };
globalThis.fetch = (async (input: any, init?: any) => { const r = await __of(input, init); try { const s = __svc(String(input?.url || input)); if (s) { if (r.ok) r.clone().json().then((j: any) => { const g = j.usageMetadata || {}, a = j.usage || {}; __rec(s, true, g.promptTokenCount || a.input_tokens || 0, (g.candidatesTokenCount || a.output_tokens || 0) + (g.thoughtsTokenCount || 0)); }).catch(() => {}); else __rec(s, false, 0, 0); } } catch (_) { /* 계측 실패는 무시 */ } return r; }) as typeof fetch;

const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
async function rpc(f: string, a: Record<string, unknown>) {
  const r = await fetch(`${SB}/rest/v1/rpc/${f}`, { method: "POST", headers: H, body: JSON.stringify(a) }), t = await r.text();
  if (!r.ok) throw new Error(t.slice(0, 200)); return t ? JSON.parse(t) : null;
}
// 다른 기사의 요약이 붙은 소식 찾기. 실패하면 빈 묶음(요약을 그대로 둠)
async function wrongSums(xs: Item[], end: number): Promise<Item[]> {
  const L = xs.filter((x) => x.summary), P: Item[][] = [], out: Item[] = []; for (let i = 0; i < L.length; i += 12) P.push(L.slice(i, i + 12));
  await Promise.all(P.map(async (q) => { try { const d = parseDiff((await callAi(samePrompt(q), { feature: "newswho", primary: "gemini", json: true, temperature: 0, maxTokens: 6000, timeoutMs: 45000, deadline: end })).text, q.map((x) => x.title)); q.forEach((x, i) => { if (d.has(i)) out.push(x); }); } catch (_) { /* 요약을 그대로 둠 */ } }));
  return out;
}
async function dropSums(ids: number[]) { if (ids.length) { const r = await fetch(`${SB}/rest/v1/news_item?id=in.(${ids.join(",")})`, { method: "PATCH", headers: H, body: JSON.stringify({ summary: null }) }); if (!r.ok) throw new Error((await r.text()).slice(0, 160)); } }
Deno.serve(async (req) => {
  const b = await req.json().catch(() => ({})) as { n?: number; ids?: number[]; sums?: number[]; dry?: boolean };
  const key = req.headers.get("x-buddy-key") || "", au = (req.headers.get("authorization") || "").replace(/^Bearer /i, "");
  if (au !== SR) { const r = await fetch(`${SB}/rest/v1/ops_secret?select=v&k=eq.buddy_wake`, { headers: H }), v = r.ok ? (await r.json())[0]?.v : null; if (!key || !v || key !== v) return j({ error: "forbidden" }, 403); }
  try {
    const end = Date.now() + 130000;
    if (Array.isArray(b.sums)) {
      const r = await fetch(`${SB}/rest/v1/news_item?select=id,title,summary&id=in.(${b.sums.map(Number).slice(0, 200).join(",")})`, { headers: H }), xs = await r.json() as Item[];
      const bad = await wrongSums(xs, end); if (!b.dry) await dropSums(bad.map((x) => x.id));
      return j({ seen: xs.length, bad: bad.map((x) => ({ id: x.id, t: x.title.slice(0, 60), s: String(x.summary).slice(0, 80) })) });
    }
    const L = await rpc("news_who_todo", { p_n: Math.min(60, Math.max(1, +(b.n || 36))), p_ids: Array.isArray(b.ids) ? b.ids.map(Number).slice(0, 60) : null }) as Item[];
    const bad = await wrongSums(L, Date.now() + 50000); if (!b.dry) await dropSums(bad.map((x) => x.id)); bad.forEach((x) => { x.summary = null; });
    const parts: Item[][] = []; for (let i = 0; i < L.length; i += 6) parts.push(L.slice(i, i + 6));
    const errs: string[] = [], done: { id: number; res: unknown }[] = [];
    await Promise.all(parts.map(async (xs) => {
      try {
        const ask = async (q: Item[]) => parseWho((await callAi(whoPrompt(q), { feature: "newswho", primary: "gemini", json: true, temperature: 0, maxTokens: 8000, timeoutMs: 60000, deadline: end })).text);
        const m = await ask(xs) as Map<number, any>;
        // 후보를 빠뜨린 답은 그 소식의 빠진 후보만 모아 두 번까지 더 물어 합침. 실패하면 받은 답까지만 씀
        for (let t = 0; t < 2 && Date.now() < end - 45000; t++) {
          const again = xs.map((_, i) => i).filter((i) => missing(xs[i], m.get(i)).length); if (!again.length) break;
          try { const m2 = await ask(again.map((i) => ({ ...xs[i], cands: missing(xs[i], m.get(i)) }))) as Map<number, any>; again.forEach((i, k) => { if (Array.isArray(m2.get(k))) m.set(i, [...(Array.isArray(m.get(i)) ? m.get(i) : []), ...m2.get(k)]); }); } catch (_) { break; }
        }
        // 답에서 통째로 빠진 소식은 저장하지 않고 다음에 다시
        xs.forEach((x, i) => { if (m.has(i)) done.push({ id: x.id, res: settle(x, m.get(i)) }); });
      } catch (e) { errs.push(String(e).slice(0, 160)); }
    }));
    if (!b.dry && L.length) await rpc("news_who_put", { p_rows: done, p_tried: L.map((x) => x.id) });
    return j({ todo: L.length, done: done.length, wrong: bad.map((x) => x.id), errs, ...(b.dry ? { res: done } : {}) });
  } catch (e) { return j({ error: String(e).slice(0, 200) }, 502); }
});
