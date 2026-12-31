// 공유 카드에 쓸 배우 사진 모으기(521). 규칙: docs/rules/2026-12-31-share-link-card.md
// 화면은 부르지 않음. service role, x-buddy-key, 또는 body.tok(ops_secret share_photo_sha의 원래 값)만. verify_jwt 끔
// {find:n} 위키데이터에서 TMDB 번호가 같은 사람의 대표 사진 -> 위키미디어 공용의 라이선스와 작성자. 이름으로는 찾지 않음(동명이인)
// {todo:n} 얼굴을 볼 사진 목록, {put:[{pid, jpg, w, h, fx, fy, fw, fh}] 또는 [{pid, st:"bad"}]} tools/share_photo.py가 넣음
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const UA = "CastverseSharePhoto/1.0 (https://castverse.app/; hello@castverse.app)";
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const nap = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function rpc(fn: string, b: unknown) { const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: "POST", headers: H, body: JSON.stringify(b) }); if (!r.ok) throw new Error(fn + " " + r.status + " " + (await r.text()).slice(0, 200)); return r.json(); }
async function save(rows: unknown[]) { if (!rows.length) return; const r = await fetch(`${SB}/rest/v1/share_photo?on_conflict=pid`, { method: "POST", headers: { ...H, Prefer: "return=minimal,resolution=merge-duplicates" }, body: JSON.stringify(rows) }); if (!r.ok) throw new Error("save " + r.status + " " + (await r.text()).slice(0, 200)); }
// deno-lint-ignore no-explicit-any
async function wj(u: string, body?: string): Promise<any> { const r = await fetch(u, { method: body ? "POST" : "GET", body, headers: { "User-Agent": UA, Accept: "application/json", ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) }, signal: AbortSignal.timeout(50000) }); if (!r.ok) throw new Error(new URL(u).host + " " + r.status); return r.json(); }
const txt = (s: unknown) => String(s ?? "").replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&(nbsp|#160);/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
// 다시 쓰고 잘라 써도 되는 것만(비영리, 변경 금지는 공용에 없지만 한 번 더 막음)
const FREE = /^(CC BY(-SA)? \d(\.\d)?( [a-z]{2,4})?|CC0( 1\.0)?|Public domain|KOGL Type 1)$/i;

async function find(n: number) {
  const L = await rpc("share_photo_need", { p_lim: n }) as { pid: number; tmdb: number }[];
  if (!L.length) return { need: 0 };
  const q = `SELECT ?t ?f ?b WHERE { VALUES ?t { ${L.map((x) => `"${+x.tmdb}"`).join(" ")} } ?p wdt:P4985 ?t; wdt:P18 ?f. OPTIONAL { ?p wdt:P569 ?b } }`;
  const w = await wj("https://query.wikidata.org/sparql?format=json", "query=" + encodeURIComponent(q));
  const F = new Map<string, Set<string>>(), B = new Map<string, string>();
  for (const b of w.results.bindings) { if (/^\d{4}-\d\d-\d\d/.test(b.b?.value || "") && b.b.value > (B.get(b.t.value) || "")) B.set(b.t.value, b.b.value.slice(0, 10)); const f = decodeURIComponent(b.f.value.split("/Special:FilePath/")[1] || "").replace(/_/g, " "); if (f) { if (!F.has(b.t.value)) F.set(b.t.value, new Set()); F.get(b.t.value)!.add(f); } }
  const names = [...new Set([...F.values()].map((s) => [...s][0]))], I = new Map<string, Record<string, unknown>>();
  for (let i = 0; i < names.length; i += 50) {
    if (i) await nap(2000);
    const m = await wj("https://commons.wikimedia.org/w/api.php", new URLSearchParams({ action: "query", prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "960", iiextmetadatafilter: "Artist|LicenseShortName|Attribution|Credit", titles: names.slice(i, i + 50).map((x) => "File:" + x).join("|"), format: "json", formatversion: "2" }).toString());
    const back = new Map((m.query.normalized || []).map((x: { from: string; to: string }) => [x.to, x.from]));
    for (const p of m.query.pages) if (p.imageinfo) I.set(String(back.get(p.title) || p.title).slice(5), p.imageinfo[0]);
  }
  let ok = 0; const no: Record<string, number> = {};
  const rows = L.map((x) => {
    const f = [...(F.get(String(x.tmdb)) || [])][0], v = f ? I.get(f) as any : null, e = v?.extmetadata || {}, at = new Date().toISOString();
    const lic = txt(e.LicenseShortName?.value).replace(/^CC-BY/i, "CC BY"), by = txt(e.Artist?.value) || txt(e.Attribution?.value);
    const why = !f ? "no_photo" : !v ? "no_info" : !/^image\/(jpeg|png)$/.test(v.mime) ? "mime" : !FREE.test(lic) ? "lic:" + lic.slice(0, 30) : !by || by.length > 60 || /unknown|알 수 없/i.test(by) ? "author" : "";
    if (why) { no[why] = (no[why] || 0) + 1; return { pid: x.pid, st: "none", url: null, page: v?.descriptionurl || null, author: by.slice(0, 200) || null, lic: lic || null, birth: B.get(String(x.tmdb)) || null, at }; }
    ok++; return { pid: x.pid, st: "wait", url: v.thumburl || v.url, page: v.descriptionurl, author: by, lic, birth: B.get(String(x.tmdb)) || null, at };
  });
  await save(rows);
  return { need: L.length, ok, no };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return j({ error: "method" }, 405);
  const b = await req.json().catch(() => ({})), key = req.headers.get("x-buddy-key") || "", auth = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const ok = auth === SR || (key && await rpc("buddy_key_ok", { p_k: key }).catch(() => false) === true) || (typeof b.tok === "string" && await rpc("share_photo_key", { p_t: b.tok }).catch(() => false) === true);
  if (!ok) return j({ error: "forbidden" }, 403);
  try {
    if (b.find) return j(await find(Math.min(200, +b.find || 200)));
    if (b.todo) return j(await (await fetch(`${SB}/rest/v1/share_photo?select=pid,url,author,lic,page,people(name,gender)&st=eq.wait&order=pid&limit=${Math.min(1000, +b.todo || 100)}`, { headers: H })).json());
    if (Array.isArray(b.put)) {
      let n = 0;
      for (const r of b.put.slice(0, 20)) {
        const pid = Math.floor(+r.pid); if (!(pid > 0)) continue;
        const set: Record<string, unknown> = { at: new Date().toISOString() };
        if (r.st === "bad" || r.st === "off") set.st = r.st;
        else {
          const by = Uint8Array.from(atob(String(r.jpg || "")), (c) => c.charCodeAt(0)); if (by[0] !== 0xff || by[1] !== 0xd8) continue;
          const u = await fetch(`${SB}/storage/v1/object/sharephoto/${pid}.jpg`, { method: "POST", headers: { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "image/jpeg", "x-upsert": "true" }, body: by }); if (!u.ok) throw new Error("upload " + u.status);
          Object.assign(set, { st: "ok", w: r.w, h: r.h, fx: r.fx, fy: r.fy, fw: r.fw, fh: r.fh });
        }
        const u = await fetch(`${SB}/rest/v1/share_photo?pid=eq.${pid}`, { method: "PATCH", headers: { ...H, Prefer: "return=minimal" }, body: JSON.stringify(set) }); if (!u.ok) throw new Error("put " + u.status); n++;
      }
      return j({ n });
    }
    return j({ error: "bad" }, 400);
  } catch (e) { console.error("sharephoto", e); return j({ error: String((e as Error)?.message || e).slice(0, 200) }, 500); }
});
