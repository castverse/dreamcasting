// 내 캐스팅 공유 카드(12/30 PT David 결정, 520). 규칙: docs/rules/2026-12-31-share-link-card.md
// POST { tid, rows:[{rid, name, keep}] } -> { code }. 1200x630 그림을 만들어 공개 버킷 share/card/<code>.png에 두고 share_card에 한 줄
// 화면이 보낸 글자는 그리지 않음: 작품, 배역, 배우 이름은 share_card_src가 서버 자료에서 찾은 것만
// code는 고른 내용의 해시라 화면이 먼저 알 수 있고, 같은 캐스팅은 한 번만 그림
import ot from "npm:opentype.js@1.3.4";
import { initWasm, Resvg } from "npm:@resvg/resvg-wasm@2.6.2";
import { chars, chS, draw, nmS, verOf } from "./draw.js";
import { rateDeny } from "../_shared/rate.ts";
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const ORIGINS = ["https://castverse.app"];
const CORS = { "Access-Control-Allow-Origin": "https://castverse.app", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const T = (ms: number) => AbortSignal.timeout(ms);
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const WASM = "https://unpkg.com/@resvg/resvg-wasm@2.6.2/index_bg.wasm", WASM_SHA = "22bf6e9f9a100d972da0411a69c5ba504367fc1fa87b3b64e3f35e53926d2d70";

let ready: Promise<string> | null = null;
const setup = () => ready ??= (async () => {
  const [w, l] = await Promise.all([fetch(WASM, { signal: T(10000) }), fetch("https://castverse.app/brand/icon-192.png", { signal: T(5000) }).catch(() => null)]);
  const b = await w.arrayBuffer();
  if (hex(await crypto.subtle.digest("SHA-256", b)) !== WASM_SHA) throw new Error("wasm");
  await initWasm(b);
  if (!l?.ok) return "";
  let s = ""; for (const x of new Uint8Array(await l.arrayBuffer())) s += String.fromCharCode(x);
  return "data:image/png;base64," + btoa(s);
})().catch((e) => { ready = null; throw e; });
// 구글 글꼴에서 이번 그림에 쓰는 글자만 받음(몇 KB)
async function font(w: number, t: string) {
  const c = await (await fetch(`https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@${w}&text=${encodeURIComponent(t)}`, { headers: { "User-Agent": "castverse" }, signal: T(6000) })).text();
  const u = c.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/)?.[1];
  if (!u) throw new Error("font");
  return ot.parse(await (await fetch(u, { signal: T(6000) })).arrayBuffer());
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const og = req.headers.get("origin"); if (og && !ORIGINS.includes(og)) return j({ error: "origin" }, 403);
  const lim = await rateDeny(req, "sharecard", CORS); if (lim) return lim;
  if (req.method !== "POST") return j({ error: "method" }, 405);
  try {
    const b = await req.json().catch(() => null) as { tid?: string; rows?: { rid?: number; name?: string; keep?: boolean }[] } | null;
    const tid = String(b?.tid || "").slice(0, 60), rows = (Array.isArray(b?.rows) ? b!.rows : []).slice(0, 20).map((r) => ({ rid: Math.floor(+(r?.rid || 0)) || 0, name: String(r?.name || "").slice(0, 80), keep: r?.keep === true }));
    if (!/^[\w-]+$/.test(tid) || !rows.length) return j({ error: "bad" }, 400);
    // 화면(live_castshare.js csCode)과 같은 계산
    const code = hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode([tid, ...rows.map((r) => `${r.rid}:${r.keep ? "=" : r.name}`)].join("|")))).slice(0, 16);
    const old = await (await fetch(`${SB}/rest/v1/share_card?select=code&code=eq.${code}`, { headers: H, signal: T(5000) })).json();
    if (Array.isArray(old) && old.length) return j({ code });
    const s = await (await fetch(`${SB}/rest/v1/rpc/share_card_src`, { method: "POST", headers: H, body: JSON.stringify({ p_tid: tid, p_rows: rows }), signal: T(5000) })).json();
    if (!s?.tid) return j({ error: "not_found" }, 404);
    const d = { title: String(s.title).trim(), ver: verOf(s.cat), rows: s.rows.map((r: { ch: string; name: string | null }) => ({ ch: chS(r.ch), name: r.name ? nmS(r.name) : "원작 그대로" })) };
    const ch = chars(d), [logo, f7, f9] = await Promise.all([setup(), font(700, ch), font(900, ch)]);
    const png = new Resvg(draw(d, f7, f9, logo)).render().asPng();
    const path = `card/${code}.png`;
    const up = await fetch(`${SB}/storage/v1/object/share/${path}`, { method: "POST", headers: { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "image/png", "Cache-Control": "max-age=31536000", "x-upsert": "true" }, body: png, signal: T(10000) });
    if (!up.ok) throw new Error("upload " + up.status);
    const ins = await fetch(`${SB}/rest/v1/share_card`, { method: "POST", headers: { ...H, Prefer: "return=minimal,resolution=ignore-duplicates" }, body: JSON.stringify({ code, tid, rid: s.rows[0].rid, title: `《${d.title}》 내 캐스팅. 너라면 누구?`, descr: d.rows.map((r: { ch: string; name: string }) => `${r.ch} 역 ${r.name}`).join(", ").slice(0, 200), img: `${SB}/storage/v1/object/public/share/${path}` }), signal: T(5000) });
    if (!ins.ok) throw new Error("insert " + ins.status);
    return j({ code });
  } catch (e) { console.error("sharecard", e); return j({ error: "failed" }, 500); }
});
