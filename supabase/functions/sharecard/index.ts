// 내 캐스팅 공유 카드(12/30 PT David 결정, 520). 규칙: docs/rules/2026-12-31-share-link-card.md
// POST { tid, rows:[{rid, name, keep}] } -> { code }. 1200x630 그림을 만들어 공개 버킷 share/card/<code>.png에 두고 share_card에 한 줄
// 화면이 보낸 글자는 그리지 않음: 작품, 배역, 배우 이름은 share_card_src가 서버 자료에서 찾은 것만
// 배우 사진은 521 share_photo에서 확인된 공개 라이선스 사진만(찍은 사람을 그림 아래에 적음), 포스터는 회색으로 낮춰 왼쪽에
// {photos:true, tid, rows}: 화면이 "사진으로 올리기" 이미지를 그릴 배우 사진과 포스터. 카드와 같은 확인을 거친 것만
// {redo:true}(x-buddy-key): 사진을 내린 배우가 든 카드를 다시 그림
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
  const f = await load("KR", w, t), no = [...new Set(t)].filter((c) => c > " " && f.charToGlyphIndex(c) === 0).join("");
  if (!no) return f;
  // 한국어 글꼴에 없는 글자(중국 사진 작성자 이름)는 중국어 글꼴로 채움. 작성자 표기는 라이선스 조건이라 깨지면 안 됨
  const g = await load("SC", w, no).catch(() => null), old = f.stringToGlyphs.bind(f);
  if (g) f.stringToGlyphs = (x: string) => [...x].flatMap((c) => no.includes(c) ? g.stringToGlyphs(c) : old(c));
  return f;
}
async function load(k: string, w: number, t: string) {
  const c = await (await fetch(`https://fonts.googleapis.com/css2?family=Noto+Sans+${k}:wght@${w}&text=${encodeURIComponent(t)}`, { headers: { "User-Agent": "castverse" }, signal: T(6000) })).text();
  const u = c.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/)?.[1];
  if (!u) throw new Error("font");
  return ot.parse(await (await fetch(u, { signal: T(6000) })).arrayBuffer());
}

const b64 = (b: Uint8Array) => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
// JPEG 머리 정보에서 가로, 세로
function jsize(b: Uint8Array) { for (let i = 2; i + 9 < b.length;) { if (b[i] !== 0xff) return null; const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: b[i + 5] << 8 | b[i + 6], w: b[i + 7] << 8 | b[i + 8] }; i += 2 + (b[i + 2] << 8 | b[i + 3]); } return null; }
async function jpg(u: string, h?: Record<string, string>) {
  try { const r = await fetch(u, { headers: h, signal: T(5000) }), b = r.ok ? new Uint8Array(await r.arrayBuffer()) : null; if (!b || b[0] !== 0xff || b[1] !== 0xd8 || b.length > 1500000) return null; const z = jsize(b); return z && { ...z, data: "data:image/jpeg;base64," + b64(b) }; } catch { return null; }
}
type Src = { tid: string; title: string; cat: string; poster: string | null; rows: { rid: number; ch: string; name: string | null; ph: Record<string, any> | null }[] };
type Row = { rid: number; name: string; keep: boolean };
const src = async (tid: string, rows: Row[]): Promise<Src | null> => { const s = await (await fetch(`${SB}/rest/v1/rpc/share_card_src`, { method: "POST", headers: H, body: JSON.stringify({ p_tid: tid, p_rows: rows }), signal: T(5000) })).json(); return s?.tid ? s : null; };
async function pics(s: Src, w: number) {
  const pu = String(s.poster || "").replace(/^(https:\/\/image\.tmdb\.org\/t\/p\/)w\d+\//, `$1w${w}/`);
  const [poster, ...ph] = await Promise.all([/^https:\/\/(image\.tmdb\.org|images\.igdb\.com|castverse\.app)\//.test(pu) ? jpg(pu) : null, ...s.rows.map((r, i) => r.ph && i < shown(s) ? jpg(`${SB}/storage/v1/object/sharephoto/${+r.ph.pid}.jpg`, { apikey: SR, Authorization: `Bearer ${SR}` }) : null)]);
  return { poster, ph: ph.map((p, i) => p ? { ...s.rows[i].ph, by: credit(s.rows[i].ph!.by), ...p } : null) };
}
// 그림을 만들어 올리고 그림에 얼굴이 들어간 사람 번호를 돌려줌
// 플리커 이름에 붙는 사는 곳과 주소 앞부분만 줄임. 이름은 그대로
const credit = (t: string) => String(t).replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "").replace(/ from [A-Z].*$/, "").trim();
const shown = (s: Src) => s.rows.length > 6 ? 5 : 6;
async function make(code: string, s: Src) {
  const lk = setup(), { poster, ph } = await pics(s, 500);
  const d = { title: String(s.title).trim(), ver: verOf(s.cat), poster, rows: s.rows.map((r, i) => ({ ch: chS(r.ch), name: r.name ? nmS(r.name) : "원작 그대로", ph: ph[i] })) };
  const ch = chars(d), [logo, f7, f9] = await Promise.all([lk, font(700, ch), font(900, ch)]);
  const png = new Resvg(draw(d, f7, f9, logo)).render().asPng();
  await put(code, png);
  return { d, pids: s.rows.filter((_, i) => ph[i]).map((r) => +r.ph!.pid) };
}
async function put(code: string, png: Uint8Array) { const up = await fetch(`${SB}/storage/v1/object/share/card/${code}.png`, { method: "POST", headers: { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "image/png", "Cache-Control": "max-age=3600", "x-upsert": "true" }, body: png as BodyInit, signal: T(10000) }); if (!up.ok) throw new Error("upload " + up.status); }
async function redo() {
  const t0 = Date.now(); let n = 0;
  while (Date.now() - t0 < 100000) {
    const L = await (await fetch(`${SB}/rest/v1/share_card?select=code,tid,req&redo=is.true&limit=5`, { headers: H, signal: T(5000) })).json();
    if (!Array.isArray(L) || !L.length) break;
    for (const c of L) {
      const s = c.req && await src(c.tid, c.req); let pids: number[] = [];
      if (s) pids = (await make(c.code, s)).pids;
      else { const o = await fetch("https://castverse.app/og4.png", { signal: T(5000) }); if (!o.ok) throw new Error("og"); await put(c.code, new Uint8Array(await o.arrayBuffer())); }
      const u = await fetch(`${SB}/rest/v1/share_card?code=eq.${c.code}`, { method: "PATCH", headers: { ...H, Prefer: "return=minimal" }, body: JSON.stringify({ redo: false, pids }), signal: T(5000) }); if (!u.ok) throw new Error("patch " + u.status); n++;
    }
  }
  return n;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const og = req.headers.get("origin"); if (og && !ORIGINS.includes(og)) return j({ error: "origin" }, 403);
  const lim = await rateDeny(req, "sharecard", CORS); if (lim) return lim;
  if (req.method !== "POST") return j({ error: "method" }, 405);
  try {
    const b = await req.json().catch(() => null) as { tid?: string; rows?: { rid?: number; name?: string; keep?: boolean }[] } | null;
    if ((b as { redo?: boolean })?.redo) { const k = req.headers.get("x-buddy-key"), ok = k && await (await fetch(`${SB}/rest/v1/rpc/buddy_key_ok`, { method: "POST", headers: H, body: JSON.stringify({ p_k: k }), signal: T(5000) })).json(); return ok === true ? j({ redo: await redo() }) : j({ error: "forbidden" }, 403); }
    const tid = String(b?.tid || "").slice(0, 60), rows = (Array.isArray(b?.rows) ? b!.rows : []).slice(0, 20).map((r) => ({ rid: Math.floor(+(r?.rid || 0)) || 0, name: String(r?.name || "").slice(0, 80), keep: r?.keep === true }));
    if (!/^[\w-]+$/.test(tid) || !rows.length) return j({ error: "bad" }, 400);
    if ((b as { photos?: boolean }).photos) { const s = await src(tid, rows); return s ? j(await pics(s, 780)) : j({ error: "not_found" }, 404); }
    // 화면(live_castshare.js csCode)과 같은 계산
    const code = hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(["2", tid, ...rows.map((r) => `${r.rid}:${r.keep ? "=" : r.name}`)].join("|")))).slice(0, 16);
    const old = await (await fetch(`${SB}/rest/v1/share_card?select=code,pids,redo&code=eq.${code}`, { headers: H, signal: T(5000) })).json();
    const s = await src(tid, rows);
    if (!s) return j({ error: "not_found" }, 404);
    // 같은 캐스팅은 한 번만 그림. 그 뒤에 사진이 새로 채워졌거나 내려갔으면 다시 그림
    const now = s.rows.slice(0, shown(s)).filter((r) => r.ph).map((r) => +r.ph!.pid).sort().join();
    if (Array.isArray(old) && old.length && !old[0].redo && [...old[0].pids].sort().join() === now) return j({ code });
    const { d, pids } = await make(code, s);
    const ins = await fetch(`${SB}/rest/v1/share_card?on_conflict=code`, { method: "POST", headers: { ...H, Prefer: "return=minimal,resolution=merge-duplicates" }, body: JSON.stringify({ code, tid, rid: s.rows[0].rid, title: `《${d.title}》 내 캐스팅. 너라면 누구?`, descr: d.rows.map((r: { ch: string; name: string }) => `${r.ch} 역 ${r.name}`).join(", ").slice(0, 200), img: `${SB}/storage/v1/object/public/share/card/${code}.png`, req: rows, pids, redo: false }), signal: T(5000) });
    if (!ins.ok) throw new Error("insert " + ins.status);
    return j({ code });
  } catch (e) { console.error("sharecard", e); return j({ error: "failed" }, 500); }
});
