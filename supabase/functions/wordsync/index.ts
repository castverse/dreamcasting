import { opsDeny } from "../_shared/ops_guard.ts";
// 욕설 사전 적재 Edge Function: 저장소의 supabase/seed/bad_words.tsv 를 읽어 bad_word 테이블에 넣음(사전을 고친 뒤 운영자가 한 번씩 실행)
// 사전 출처: lisuugi/korean-profanity-filter(Apache-2.0), badwords-ko 1.0.4(MIT). 라이선스 사본은 supabase/seed/LICENSE.*
// TSV 열: 낱말, mode(sub|exact), cat, src
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const TSV = "https://raw.githubusercontent.com/pdavid97/dreamcasting/main/supabase/seed/bad_words.tsv";
Deno.serve(async (req: Request) => {
  const deny = await opsDeny(req); if (deny) return deny;
  const r0 = await fetch(TSV);
  if (!r0.ok) return new Response(JSON.stringify({ error: "tsv " + r0.status }), { status: 502 });
  const M = new Map<string, Record<string, string>>();
  for (const l of (await r0.text()).split(/\r?\n/)) {
    const [w0, mode, cat, src] = l.split("\t"); const w = (w0 || "").trim();
    if (!w || w.startsWith("#") || M.has(w)) continue;
    M.set(w, { w, mode: mode === "exact" ? "exact" : "sub", cat: cat || "profanity", src: src || "" });
  }
  const rows = [...M.values()];
  for (let i = 0; i < rows.length; i += 1000) {
    const r = await fetch(`${SB}/rest/v1/bad_word?on_conflict=w`, { method: "POST", headers: { ...H, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rows.slice(i, i + 1000)) });
    if (!r.ok) return new Response(JSON.stringify({ error: await r.text() }), { status: 500 });
  }
  return new Response(JSON.stringify({ words: rows.length }), { headers: { "Content-Type": "application/json" } });
});
