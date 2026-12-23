// 로마자로 남은 배역명과 제목의 한글 표기를 찾는 운영용 함수(12/23 David: "Nam Sook-h…" 같은 것을 한글로)
// 근거는 영화진흥위원회 배역명(kobis_cast)과 한국어 위키백과 출연진만. 근거가 없으면 비워 두고 짐작하지 않음
// { n: 40 }        한국 작품 n편의 배역 이름을 찾아 ch_src에 남김(화면에 쓰는 것은 koname_apply)
// { titles: 200 }  한글 제목이 없는 작품의 한국어 제목을 Wikidata에서 찾아 title_src에 남김
import { opsDeny } from "../_shared/ops_guard.ts";
import { nameLike, parts, pick, plain, soundFull, surOf } from "./match.ts";
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" }, UA = { "User-Agent": "korean-title-lookup/1.0", accept: "application/json" };
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const rpc = async (f: string, b: unknown) => { const r = await fetch(`${SB}/rest/v1/rpc/${f}`, { method: "POST", headers: H, body: JSON.stringify(b) }); if (!r.ok) throw new Error(`${f} ${r.status} ${(await r.text()).slice(0, 200)}`); return await r.json(); };
const put = async (t: string, on: string, rows: unknown[]) => { if (!rows.length) return; const r = await fetch(`${SB}/rest/v1/${t}?on_conflict=${on}`, { method: "POST", headers: { ...H, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rows) }); if (!r.ok) throw new Error(`${t} ${r.status} ${(await r.text()).slice(0, 200)}`); };
type Link = { wiki: string; label: string };
/** TMDB 번호로 Wikidata 항목을 찾아 한국어 위키백과 문서 이름과 한국어 이름표 */
async function links(keys: string[]) {
  const out = new Map<string, Link>();
  for (const [m, p] of [["movie", "P4947"], ["tv", "P4983"]]) {
    const ids = keys.filter((k) => k.startsWith(m + ":")).map((k) => k.split(":")[1]).filter((x) => /^\d+$/.test(x));
    if (!ids.length) continue;
    const q = `SELECT ?i ?a ?l WHERE { VALUES ?i { ${ids.map((x) => `"${x}"`).join(" ")} } ?w wdt:${p} ?i . OPTIONAL { ?s schema:about ?w ; schema:isPartOf <https://ko.wikipedia.org/> ; schema:name ?a } OPTIONAL { ?w rdfs:label ?l . FILTER(lang(?l)="ko") } }`;
    const r = await fetch("https://query.wikidata.org/sparql?format=json", { method: "POST", headers: { ...UA, "Content-Type": "application/x-www-form-urlencoded" }, body: "query=" + encodeURIComponent(q), signal: AbortSignal.timeout(60000) });
    if (!r.ok) throw new Error("wikidata " + r.status);
    for (const b of (await r.json()).results.bindings) { const k = `${m}:${b.i.value}`, o = out.get(k); if (!o || (!o.wiki && b.a)) out.set(k, { wiki: b.a?.value || "", label: b.l?.value || "" }); }
  }
  return out;
}
async function pages(titles: string[]) {
  const out = new Map<string, string>();
  for (let i = 0; i < titles.length; i += 20) {
    const r = await fetch("https://ko.wikipedia.org/w/api.php", { method: "POST", headers: { ...UA, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ action: "query", prop: "revisions", rvprop: "content", rvslots: "main", format: "json", formatversion: "2", titles: titles.slice(i, i + 20).join("|") }), signal: AbortSignal.timeout(60000) });
    if (!r.ok) throw new Error("kowiki " + r.status);
    for (const p of (await r.json()).query?.pages || []) out.set(p.title, String(p.revisions?.[0]?.slots?.main?.content || ""));
  }
  return out;
}
type W = { key: string; title: string; cast: { ch: string; name: string; kob: string | null }[] };
const HG = /[가-힣]{2,}/g;
Deno.serve(async (req) => {
  const deny = await opsDeny(req); if (deny) return deny;
  try {
    const b = await req.json().catch(() => ({}));
    if (b.titles) {
      const ks = await rpc("title_src_todo", { lim: Math.min(+b.titles || 100, 300) }) as string[]; if (!ks.length) return j({ n: 0 });
      const l = await links(ks);
      await put("title_src", "key", ks.map((k) => ({ key: k, wiki: l.get(k)?.wiki || null, label: l.get(k)?.label || null, at: new Date().toISOString() })));
      return j({ n: ks.length, found: ks.filter((k) => /[가-힣]/.test((l.get(k)?.wiki || "") + (l.get(k)?.label || ""))).length });
    }
    const ws = await rpc("koname_todo", { lim: Math.min(+b.n || 20, 40) }) as W[]; if (!ws.length) return j({ n: 0 });
    const l = await links(ws.map((w) => w.key)), pg = await pages([...new Set([...l.values()].map((x) => x.wiki).filter(Boolean))]);
    const rows: unknown[] = [], seen: unknown[] = []; let miss = 0;
    for (const w of ws) {
      const txt = plain(pg.get(l.get(w.key)?.wiki || "") || ""), lines = txt.split("\n"), all = [...new Set(txt.match(HG) || [])];
      // 본문 아무 데나 있는 이름은 조사가 붙으므로 앞 3글자, 4글자도 봄
      const pre = [...new Set(all.flatMap((t) => [t, t.slice(0, 3), t.slice(0, 4)]).filter((t) => t.length >= 3 && t.length <= 5))];
      const names = new Set(w.cast.map((c) => c.name));
      let n = 0;
      for (const c of w.cast) {
        const kob = (c.kob || "").match(HG) || [];
        const near = !c.name || !/[가-힣]/.test(c.name) ? [] : lines.flatMap((x, i) => x.includes(c.name) ? [x, ...(/^\s*[|!]/.test(x) ? [lines[i - 1] || "", lines[i + 1] || ""] : [])] : []).flatMap((x) => (x.replaceAll(c.name, " ").match(HG) || []).flatMap((t) => [t, t.replace(/(역|의)$/, "")]));
        let val = "", src = "", ok = true; const got: string[] = [];
        for (const p of parts(c.ch)) {
          if (!nameLike(p)) { ok = false; continue; }
          let v = pick(p, kob); if (v) src ||= "kobis";
          if (!v && (v = pick(p, near))) src ||= "wiki";
          if (!v && p.split(/\s+/).length > 1) { const sn = surOf(p.split(/\s+/)[0]), f = !sn.length ? [] : pre.filter((t) => sn.some((x) => t.startsWith(x)) && !names.has(t) && soundFull(t, p)); if (f.length === 1) { v = f[0]; src ||= "wiki2"; } }
          if (v) got.push(v); else ok = false;
        }
        val = [...new Set(got)].join(" / ");
        // 소리로 맞출 수 없는 호칭(Uncle Kouzuki 등)은 영화진흥위원회에 적힌 배역명을 그대로
        if (!val && c.kob) { const k = c.kob.replace(/\s*역\s*$/, "").replace(/\s+/g, " ").trim(); if (/^[가-힣][가-힣0-9 /]{0,13}$/.test(k)) { val = k; src = "kobis_raw"; } }
        if (val) { n++; rows.push({ key: w.key, ch: c.ch, name: c.name, val, src, whole: ok, at: new Date().toISOString() }); } else miss++;
      }
      seen.push({ key: w.key, wiki: l.get(w.key)?.wiki || null, n, total: w.cast.length, at: new Date().toISOString() });
    }
    const u = new Map(rows.map((r) => [(r as { key: string; ch: string }).key + "|" + (r as { ch: string }).ch, r]));
    await put("ch_src", "key,ch", [...u.values()]); await put("koname_seen", "key", seen);
    return j({ n: ws.length, wiki: pg.size, found: rows.length, miss });
  } catch (e) { return j({ error: String((e as Error)?.message || e) }, 500); }
});
