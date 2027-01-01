import { opsDeny } from "../_shared/ops_guard.ts";
// 공식 계정 게시(docs/rules/2026-12-30-sns-auto.md). David이 승인한 글만 sns_claim이 내주고, 이 함수는 그 글을 한 번만 올림
// 요청: {id} 한 건, {} 남은 승인 글, {check:true} 연결 확인과 토큰 갱신. verify_jwt 끔, 운영용 관문(opsDeny)
// 비밀값(Supabase에 David이 직접 넣음): THREADS_TOKEN, INSTAGRAM_TOKEN 또는 BUFFER_API_KEY(있으면 인스타그램은 Buffer로), X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, X_ACCESS_SECRET
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const rpc = async (f: string, a: Record<string, unknown> = {}) => {
  const r = await fetch(`${SB}/rest/v1/rpc/${f}`, { method: "POST", headers: H, body: JSON.stringify(a), signal: AbortSignal.timeout(15000) }), t = await r.text();
  if (!r.ok) throw new Error(`${f}: ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : null;
};
const env = (k: string) => (Deno.env.get(k) || "").trim();
const wait = (ms: number) => new Promise((o) => setTimeout(o, ms));
// 다른 계정의 열쇠가 들어오면 올리지 않음
const OFFICIAL: Record<string, string> = { threads: "castverse.app", instagram: "castverse.app", x: "castverse_app" };
/** unsure: 올라갔는지 알 수 없는 실패. 다시 시도하지 않고 사람이 확인 */
class PostErr extends Error { constructor(m: string, public unsure = false, public auth = false, public sub = 0) { super(m); } }
const secrets: string[] = [];
const safe = (e: unknown) => { let t = String((e as Error)?.message || e); for (const s of secrets) if (s.length > 6) t = t.split(s).join("(가림)"); return t.replace(/access_token=[^&\s"]+/g, "access_token=(가림)").slice(0, 250); };

/* 토큰: 처음 넣은 값은 비밀값에, 갱신한 값은 서버 전용 표에. 비밀값을 새로 넣으면 그것부터 다시 씀 */
const META: Record<string, { env: string; base: string; ver: string; grant: string }> = {
  threads: { env: "THREADS_TOKEN", base: "https://graph.threads.net", ver: "/v1.0", grant: "th_refresh_token" },
  instagram: { env: "INSTAGRAM_TOKEN", base: "https://graph.instagram.com", ver: "", grant: "ig_refresh_token" },
};
/* 인스타그램 통합 로그인(Unified login) 토큰은 IG로 시작하지 않음. graph.facebook.com을 쓰고 /me가 계정이 아니라서 연결된 계정 번호를 따로 찾음. 갱신도 하지 않음 */
const FB = { base: "https://graph.facebook.com", ver: "/v26.0" };
const unified = (ch: string, tok: string) => ch === "instagram" && !/^IG/.test(tok);
async function account(ch: string, tok: string): Promise<{ id: string; name: string }> {
  if (!unified(ch, tok)) return { id: "me", name: (await meta(ch, tok, "/me", { fields: "id,username" })).username || "" };
  const l: any[] = (await meta(ch, tok, "/me/assigned_instagram_accounts", { fields: "id,username" })).data || [];
  const a = l.find((x) => String(x.username).toLowerCase() === OFFICIAL[ch]) || l[0];
  if (!a) throw new PostErr("이 열쇠에 연결된 인스타그램 계정이 없어요");
  return { id: String(a.id), name: a.username || "" };
}
const sha = async (t: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
async function token(ch: string, refresh = false): Promise<string> {
  const m = META[ch], seed0 = env(m.env); if (!seed0) return "";
  const seed = await sha(seed0); let st: any = null; try { st = JSON.parse((await rpc("sns_tok", { p_ch: ch })) || "null"); } catch (_) { /* 새로 저장 */ }
  if (!st || st.seed !== seed) { st = { seed, tok: seed0, at: Date.now() }; await rpc("sns_tok_put", { p_ch: ch, p_v: JSON.stringify(st) }); }
  secrets.push(seed0, st.tok);
  if (refresh && !unified(ch, st.tok) && Date.now() - st.at > 7 * 864e5) {
    try {
      const r = await fetch(`${m.base}/refresh_access_token?grant_type=${m.grant}&access_token=${encodeURIComponent(st.tok)}`, { signal: AbortSignal.timeout(15000) }), d = await r.json();
      if (r.ok && d.access_token) { st = { seed, tok: d.access_token, at: Date.now() }; secrets.push(st.tok); await rpc("sns_tok_put", { p_ch: ch, p_v: JSON.stringify(st) }); }
    } catch (_) { /* 60일 안에 날마다 다시 시도 */ }
  }
  return st.tok;
}
async function meta(ch: string, tok: string, path: string, q: Record<string, string> = {}, post = false): Promise<any> {
  const m = unified(ch, tok) ? FB : META[ch], pub = path.endsWith("_publish"), p = new URLSearchParams({ ...q, access_token: tok }), u = m.base + m.ver + path;
  let r: Response, t = "";
  try { r = post ? await fetch(u, { method: "POST", body: p, signal: AbortSignal.timeout(40000) }) : await fetch(`${u}?${p}`, { signal: AbortSignal.timeout(20000) }); t = await r.text(); }
  catch (e) { throw new PostErr(safe(e), pub); }
  let d: any = {}; try { d = JSON.parse(t); } catch (_) { /* 아래에서 처리 */ }
  if (!r.ok || d.error) throw new PostErr(d.error?.error_user_msg || d.error?.message || `응답 ${r.status}`, pub && r.status >= 500, d.error?.code === 190, Number(d.error?.error_subcode) || 0);
  if (pub && !d.id) throw new PostErr("번호를 받지 못했어요", true);
  return d;
}
async function ready(ch: string, tok: string, id: string) {
  const f = ch === "threads" ? "status" : "status_code";
  for (let i = 0; i < 20; i++) {
    const d = await meta(ch, tok, `/${id}`, { fields: f }), s = d[f];
    if (s === "FINISHED") return; if (s === "ERROR" || s === "EXPIRED") throw new PostErr("그림이나 글을 준비하지 못했어요");
    await wait(i < 5 ? 1500 : 3500);
  }
  throw new PostErr("준비 시간이 너무 오래 걸려요");
}
/* Threads가 멀쩡한 링크를 가끔 거절함(12/30 첫 게시, 1분 뒤 같은 글은 올라감). 분명히 거절된 경우(올라가지 않음)만 새로 만들어 두 번 더 시도 */
const badLink = (e: unknown) => e instanceof PostErr && !e.unsure && (e.sub === 4279047 || /invalid link attachment/i.test(e.message));
async function postMeta(ch: string, w: any) {
  for (let i = 0; ; i++) try { return await postMetaOnce(ch, w); } catch (e) {
    // 주제 태그 때문에 거절되면(올라가지 않음) 태그 없이 다시
    if (w.tag && e instanceof PostErr && !e.unsure && /topic|tag/i.test(e.message)) { console.log("topic_tag", safe(e)); w.tag = null; continue; }
    if (i > 1 || !badLink(e)) throw e; await wait(i ? 25000 : 10000);
  }
}
async function postMetaOnce(ch: string, w: any) {
  const tok = await token(ch); if (!tok) throw new PostErr("열쇠가 없어요", false, true);
  const th = ch === "threads", ac = unified(ch, tok) ? await account(ch, tok) : { id: "me", name: OFFICIAL[ch] };
  if (ac.name.toLowerCase() !== OFFICIAL[ch]) throw new PostErr(`공식 계정(@${OFFICIAL[ch]})이 아니에요`);
  const path = `/${ac.id}/${th ? "threads" : "media"}`, key = th ? "text" : "caption", im: string[] = w.images, base: Record<string, string> = { [key]: w.body };
  if (w.reply_to && th) base.reply_to_id = w.reply_to;
  if (th && w.tag && !w.reply_to) base.topic_tag = w.tag; // 주제 태그 하나(12/30 PT David, 525)
  if (!th && !im.length) throw new PostErr("인스타그램은 그림이 있어야 올릴 수 있어요");
  let c: any;
  if (im.length > 1) {
    const kids: string[] = [];
    for (const u of im.slice(0, 10)) { const k = await meta(ch, tok, path, { ...(th ? { media_type: "IMAGE" } : {}), image_url: u, is_carousel_item: "true" }, true); await ready(ch, tok, k.id); kids.push(k.id); }
    c = await meta(ch, tok, path, { ...base, media_type: "CAROUSEL", children: kids.join(",") }, true);
  } else c = await meta(ch, tok, path, { ...base, ...(im.length ? { image_url: im[0] } : {}), ...(th ? { media_type: im.length ? "IMAGE" : "TEXT" } : {}) }, true);
  await ready(ch, tok, c.id);
  const p = await meta(ch, tok, path + "_publish", { creation_id: c.id }, true);
  let url: string | null = null; try { url = (await meta(ch, tok, `/${p.id}`, { fields: "permalink" })).permalink || null; } catch (_) { /* 주소만 못 받음 */ }
  return { id: String(p.id), url };
}

/* 인스타그램을 Buffer로 올림(12/30: David의 Facebook 제한 때문에 Meta 비즈니스 포트폴리오를 만들 수 없음). 키는 BUFFER_API_KEY, 권한은 계정과 글 읽기, 글 쓰기, assets 읽기와 쓰기 */
const bufKey = () => { const k = env("BUFFER_API_KEY"); if (k) secrets.push(k); return k; };
async function buf(query: string, variables: Record<string, unknown> = {}, pub = false): Promise<any> {
  let r: Response, t = "";
  try { r = await fetch("https://api.buffer.com", { method: "POST", headers: { Authorization: `Bearer ${bufKey()}`, "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(30000) }); t = await r.text(); }
  catch (e) { throw new PostErr(safe(e), pub); }
  let d: any = null; try { d = JSON.parse(t); } catch (_) { /* 아래 */ }
  const er = d?.errors?.[0], code = er?.extensions?.code || "";
  if (!r.ok || er) throw new PostErr(`Buffer: ${er?.message || `응답 ${r.status}`}`, pub && (r.status >= 500 || code === "UNEXPECTED"), r.status === 401 || code === "UNAUTHORIZED");
  if (!d?.data) throw new PostErr("Buffer 응답을 읽지 못했어요", pub);
  return d.data;
}
const BUF: Record<string, { s: string[]; n: string }> = { instagram: { s: ["instagram"], n: "인스타그램" }, x: { s: ["twitter", "x"], n: "X" } };
/** 공식 채널(인스타그램, X). 다른 계정이 연결돼 있거나 끊겨 있으면 올리지 않음 */
async function bufChannel(ch: string): Promise<{ id: string; org: string; name: string }> {
  const orgs = (await buf("query { account { organizations { id } } }")).account?.organizations || [], other: string[] = [];
  for (const o of orgs) {
    const l = (await buf("query($o: OrganizationId!) { channels(input: { organizationId: $o }) { id name service isDisconnected isLocked } }", { o: o.id })).channels || [];
    for (const c of l) {
      if (!BUF[ch].s.includes(c.service)) continue;
      if (String(c.name).replace(/^@/, "").toLowerCase() !== OFFICIAL[ch]) { other.push(c.name); continue; }
      if (c.isDisconnected || c.isLocked) throw new PostErr(`Buffer와 ${BUF[ch].n} 연결이 끊겼어요. Buffer에서 다시 연결해 주세요`, false, true);
      return { id: c.id, org: o.id, name: OFFICIAL[ch] };
    }
  }
  throw new PostErr(other.length ? `Buffer에 공식 계정(@${OFFICIAL[ch]})이 아닌 계정이 연결돼 있어요` : `Buffer에 ${BUF[ch].n} 계정이 연결되지 않았어요`, false, true);
}
async function bufAsset(org: string, url: string): Promise<string> {
  const r = await fetch("https://uploads.buffer.com/uploads/url", { method: "POST", headers: { Authorization: `Bearer ${bufKey()}`, "Content-Type": "application/json", Prefer: "wait=20" }, body: JSON.stringify({ url, metadata: { filename: new URL(url).pathname.split("/").pop() || "card.jpg", organizationId: org } }), signal: AbortSignal.timeout(30000) });
  const d = await r.json().catch(() => ({})); if (!r.ok || !d.id) throw new PostErr(`그림을 Buffer에 올리지 못했어요 (${d.error || r.status})`);
  if (d.status === "ready") return d.id;
  await wait(5000);
  const a = (await buf("query($o: OrganizationId!, $i: [AssetId!]!) { assets(input: { organizationId: $o, ids: $i }) { edges { node { id status } } } }", { o: org, i: [d.id] })).assets?.edges?.[0]?.node;
  if (a?.status !== "ready") throw new PostErr("그림을 Buffer에 올리지 못했어요"); return d.id;
}
async function postBuffer(w: any) {
  const ig = w.channel === "instagram"; if (ig && !w.images.length) throw new PostErr("인스타그램은 그림이 있어야 올릴 수 있어요");
  const c = await bufChannel(w.channel), ids = await Promise.all(w.images.slice(0, ig ? 10 : 4).map((u: string) => bufAsset(c.org, u)));
  const d = (await buf("mutation($i: CreatePostInput!) { createPost(input: $i) { __typename ... on PostActionSuccess { post { id } } ... on MutationError { message } } }",
    { i: { text: w.body, channelId: c.id, schedulingType: "automatic", mode: "shareNow", ...(ids.length ? { assets: ids.map((id) => ({ image: { id } })) } : {}), ...(ig ? { metadata: { instagram: { type: "post", shouldShareToFeed: true } } } : {}) } }, true)).createPost;
  if (!d?.post?.id) throw new PostErr(`Buffer: ${d?.message || "번호를 받지 못했어요"}`, !d?.message || d.__typename === "UnexpectedError");
  // 여기서부터는 Buffer가 올리는 중. 결과를 끝까지 보고, 모르면 다시 올리지 않고 사람이 확인
  for (let i = 0; i < 8; i++) {
    await wait(i < 3 ? 4000 : 8000);
    let p: any; try { p = (await buf("query($i: PostId!) { post(input: { id: $i }) { status externalLink error { message } } }", { i: d.post.id })).post; } catch (_) { continue; }
    if (p?.status === "sent") return { id: String(d.post.id), url: p.externalLink || null };
    if (p?.status === "error") throw new PostErr(`Buffer: ${p.error?.message || `${BUF[w.channel].n}에서 거절했어요`}`);
  }
  throw new PostErr("Buffer가 아직 올리는 중이에요", true);
}

/* X: OAuth 1.0a 서명 */
const enc = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
export async function oauth(method: string, url: string, k: { ck: string; cs: string; t: string; ts: string }, nonce = crypto.randomUUID().replace(/-/g, ""), at = Math.floor(Date.now() / 1000), extra: Record<string, string> = {}) {
  const o: Record<string, string> = { oauth_consumer_key: k.ck, oauth_nonce: nonce, oauth_signature_method: "HMAC-SHA1", oauth_timestamp: String(at), oauth_token: k.t, oauth_version: "1.0" };
  const all = Object.entries({ ...o, ...extra }).map(([a, b]) => [enc(a), enc(b)]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1).map((x) => x.join("=")).join("&");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(`${enc(k.cs)}&${enc(k.ts)}`), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${method}&${enc(url)}&${enc(all)}`)));
  o.oauth_signature = btoa(String.fromCharCode(...sig));
  return "OAuth " + Object.entries(o).map(([a, b]) => `${enc(a)}="${enc(b)}"`).join(", ");
}
const xk = () => { const k = { ck: env("X_API_KEY"), cs: env("X_API_SECRET"), t: env("X_ACCESS_TOKEN"), ts: env("X_ACCESS_SECRET") }; secrets.push(...Object.values(k)); return Object.values(k).every(Boolean) ? k : null; };
async function xcall(method: string, url: string, init: RequestInit = {}, pub = false) {
  const k = xk(); if (!k) throw new PostErr("열쇠가 없어요", false, true);
  let r: Response, t = "";
  try { r = await fetch(url, { ...init, method, headers: { ...(init.headers || {}), Authorization: await oauth(method, url, k) }, signal: AbortSignal.timeout(40000) }); t = await r.text(); } catch (e) { throw new PostErr(safe(e), pub); }
  let d: any = {}; try { d = JSON.parse(t); } catch (_) { /* 아래 */ }
  if (!r.ok) throw new PostErr(`${d.detail || d.title || d.errors?.[0]?.message || "응답"} (${r.status})`, pub && r.status >= 500, r.status === 401);
  return d;
}
async function postX(w: any) {
  const media: string[] = [];
  for (const u of w.images.slice(0, 4)) {
    const b = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!b.ok) throw new PostErr("그림을 읽지 못했어요");
    const f = new FormData(); f.append("media", await b.blob(), "card");
    media.push(String((await xcall("POST", "https://upload.x.com/1.1/media/upload.json", { body: f })).media_id_string || ""));
  }
  if (media.some((m) => !m)) throw new PostErr("그림을 올리지 못했어요");
  const d = await xcall("POST", "https://api.x.com/2/tweets", { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: w.body, ...(media.length ? { media: { media_ids: media } } : {}) }) }, true);
  if (!d.data?.id) throw new PostErr("번호를 받지 못했어요", true);
  return { id: d.data.id, url: `https://x.com/${OFFICIAL.x}/status/${d.data.id}` };
}

async function check() {
  const out: Record<string, unknown> = {};
  const { sns_conn: old } = await fetch(`${SB}/rest/v1/app_config?k=eq.sns_conn&select=v`, { headers: H }).then((r) => r.json()).then((d) => ({ sns_conn: d[0]?.v || {} })).catch(() => ({ sns_conn: {} as any }));
  for (const ch of ["threads", "instagram", "x"]) {
    let v: any = { ok: false, at: new Date().toISOString() };
    try {
      if (ch === "x") {
        if (!xk()) {
          if (!bufKey()) v.need = true;
          else try { v.name = (await bufChannel("x")).name; v.via = "buffer"; } catch (e) { if (/연결되지 않았어요/.test(safe(e))) v.need = true; else throw e; }
        }
        else if (old.x?.ok && old.x.via !== "buffer" && Date.now() - Date.parse(old.x.at) < 6 * 864e5) v = old.x; // 확인도 돈이 들 수 있어 일주일에 한 번
        else v.name = (await xcall("GET", "https://api.x.com/2/users/me")).data?.username;
      } else if (ch === "instagram" && bufKey()) { v.via = "buffer"; v.name = (await bufChannel("instagram")).name; }
      else { const t = await token(ch, true); if (!t) v.need = true; else v.name = (await account(ch, t)).name; }
      if (v.name) { v.ok = String(v.name).toLowerCase() === OFFICIAL[ch]; if (!v.ok) v.err = `공식 계정(@${OFFICIAL[ch]})이 아니에요`; }
      else if (!v.need) v.err = "계정 이름을 읽지 못했어요";
    } catch (e) { v.err = safe(e); }
    await rpc("sns_conn_put", { p_ch: ch, p_v: v }); out[ch] = v;
  }
  return out;
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
async function stats(dry: boolean) {
  const L: any[] = await fetch(`${SB}/rest/v1/sns_post?status=eq.posted&kind=eq.post&posted_at=gte.${new Date(Date.now() - 30 * 864e5).toISOString()}&select=id,channel,ext_id&order=id.desc&limit=120`, { headers: H }).then((r) => r.json());
  const rows: any[] = [], acct: any[] = [], err: unknown[] = [];
  try {
    const tok = await token("threads");
    for (const p of L.filter((q) => q.channel === "threads" && /^\d+$/.test(q.ext_id || ""))) try {
      const m: Record<string, number | null> = {};
      for (const x of (await meta("threads", tok, `/${p.ext_id}/insights`, { metric: "views,likes,replies,reposts,quotes,shares" })).data || []) m[x.name] = num(x.values?.[0]?.value ?? x.total_value?.value);
      rows.push({ id: p.id, m });
    } catch (e) { err.push({ id: p.id, err: safe(e) }); }
    for (const x of (await meta("threads", tok, "/me/threads_insights", { metric: "followers_count" })).data || []) if (x.name === "followers_count") acct.push({ ch: "threads", followers: num(x.total_value?.value) });
  } catch (e) { err.push({ ch: "threads", err: safe(e) }); }
  // Buffer는 30일 1,000번 한도라 열다섯 글씩 한 번에 물음
  const B = bufKey() ? L.filter((q) => q.channel !== "threads" && /^[0-9a-f]{24}$/.test(q.ext_id || "")) : [];
  for (let i = 0; i < B.length; i += 15) try {
    const d = await buf(`query { ${B.slice(i, i + 15).map((p) => `p${p.id}: post(input: { id: "${p.ext_id}" }) { metrics { type value } metricsUpdatedAt }`).join(" ")} }`);
    for (const p of B.slice(i, i + 15)) { const q = d[`p${p.id}`]; if (q?.metrics?.length) rows.push({ id: p.id, upd: q.metricsUpdatedAt, m: Object.fromEntries(q.metrics.map((x: any) => [String(x.type), num(x.value)])) }); else err.push({ id: p.id, err: "숫자 없음" }); }
  } catch (e) { err.push({ ch: "buffer", err: safe(e) }); }
  if (!dry) await rpc("sns_stat_put", { p_rows: rows, p_acct: acct });
  return { ok: true, posts: L.length, rows, acct, err };
}

Deno.serve(async (req) => {
  const deny = await opsDeny(req); if (deny) return deny;
  const b = await req.json().catch(() => ({}));
  if (b.check === true) return j({ ok: true, conn: await check() });
  // Threads 글 지우기(12/30 PT David "현재 올린 sns 포스팅과 댓글을 다 삭제"). {del:[]}는 권한만 확인, {del:[sns_post 번호]}는 번호로 준 올린 글만. 인스타그램과 X는 Buffer로 지울 수 없음
  if (Array.isArray(b.del)) {
    try {
      const tok = await token("threads"), ac = await account("threads", tok); if (ac.name.toLowerCase() !== OFFICIAL.threads) throw new PostErr("공식 계정이 아니에요");
      const q = await meta("threads", tok, `/${ac.id}/threads_publishing_limit`, { fields: "delete_quota_usage,delete_config" }), out: unknown[] = [];
      for (const i of b.del.filter(Number.isInteger).slice(0, 20)) {
        const s = (await fetch(`${SB}/rest/v1/sns_post?id=eq.${i}&channel=eq.threads&status=eq.posted&select=ext_id`, { headers: H }).then((r) => r.json()))[0];
        if (!/^\d+$/.test(s?.ext_id || "")) { out.push({ id: i, err: "올린 글이 아니에요" }); continue; }
        const r = await fetch(`${META.threads.base}${META.threads.ver}/${s.ext_id}?access_token=${encodeURIComponent(tok)}`, { method: "DELETE", signal: AbortSignal.timeout(20000) }), d = await r.json().catch(() => ({}));
        out.push(r.ok && d.success !== false ? { id: i, ok: true } : { id: i, err: safe(d.error?.message || r.status) });
      }
      return j({ ok: true, quota: q.data, out });
    } catch (e) { return j({ ok: false, err: safe(e) }); }
  }
  // 주제 태그가 받아들여지는지 확인. 준비 칸만 만들고 게시는 하지 않음(하루 뒤 저절로 사라짐)
  if (typeof b.tagtest === "string") {
    try { const c = await meta("threads", await token("threads"), "/me/threads", { media_type: "TEXT", text: "확인용", topic_tag: b.tagtest.slice(0, 50) }, true); return j({ ok: !!c.id }); } catch (e) { return j({ ok: false, err: safe(e) }); }
  }
  // 우리 Threads 글(최근 7일)에 달린 답글 읽기. 읽기만 하고 답은 David이 직접. 아직 우리가 답하지 않은 것만
  if (b.replies === true) {
    try {
      const tok = await token("threads"), out: unknown[] = [];
      const L: any[] = await fetch(`${SB}/rest/v1/sns_post?channel=eq.threads&status=eq.posted&posted_at=gte.${new Date(Date.now() - 7 * 864e5).toISOString()}&select=id,title,ext_id&order=id.desc&limit=20`, { headers: H }).then((r) => r.json());
      for (const p of L.filter((q) => /^\d+$/.test(q.ext_id || ""))) {
        const d: any[] = (await meta("threads", tok, `/${p.ext_id}/conversation`, { fields: "id,text,username,permalink,timestamp,replied_to", limit: "50" })).data || [], mine = new Set(d.filter((x) => x.username === OFFICIAL.threads).map((x) => x.replied_to?.id));
        for (const x of d) if (x.username !== OFFICIAL.threads && !mine.has(x.id)) out.push({ post: p.id, title: p.title, user: x.username, text: String(x.text || "").slice(0, 300), url: x.permalink, at: x.timestamp });
      }
      return j({ ok: true, posts: L.length, out });
    } catch (e) { return j({ ok: false, err: safe(e) }); }
  }
  // 글별 성과 기록(526). 최근 30일 글의 숫자만 읽어 sns_stat에 하루 한 줄. 답에는 숫자만 담음(Threads 응답의 paging 주소에는 열쇠가 들어 있어 원문을 돌려주지 않음)
  if (b.stats === true) return j(await stats(b.dry === true));
  const id = Number.isInteger(b.id) ? b.id : null, res: unknown[] = [];
  for (let n = 0; n < (id ? 1 : 3); n++) {
    const w = await rpc("sns_claim", { p_id: id }); if (!w) break; if (w.skip) { res.push(w); continue; }
    w.images = (w.images || []).map((u: string) => (/^https:\/\//.test(u) ? u : "https://castverse.app/" + u.replace(/^\/+/, "")));
    // 인스타그램은 JPEG만 받음. 우리 그림은 같은 이름의 .jpg를 함께 둠
    if (w.channel === "instagram") w.images = w.images.map((u: string) => (u.startsWith("https://castverse.app/brand/sns/") ? u.replace(/\.png$/, ".jpg") : u));
    let done: any;
    try { const r = w.channel === "x" && xk() ? await postX(w) : w.channel !== "threads" && bufKey() ? await postBuffer(w) : await postMeta(w.channel, w); done = { p_ok: true, p_url: r.url, p_ext: r.id }; }
    catch (e) {
      const x = e as PostErr; done = { p_ok: false, p_err: x.unsure ? `올라갔는지 알 수 없어요. 그 앱에서 먼저 확인해 주세요 (${safe(e)})` : safe(e) };
      if (x.auth) await rpc("sns_conn_put", { p_ch: w.channel, p_v: { ok: false, err: safe(e), at: new Date().toISOString() } }).catch(() => {});
    }
    // 기록이 실패하면 posting에 남고 10분 뒤 사람이 확인하게 됨(다시 올리지 않음)
    for (let i = 0; i < 3; i++) try { await rpc("sns_done", { p_id: w.id, ...done }); break; } catch (_) { await wait(1500); }
    res.push({ id: w.id, ...done });
  }
  return j({ ok: true, res });
});
