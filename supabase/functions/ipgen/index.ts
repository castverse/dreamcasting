import { opsDeny } from "../_shared/ops_guard.ts";
// 게임, 애니 실사화 판 초안과 뉴스 감지
// POST { gender: true } : AniList에서 anime_char 성별과 인기(즐겨찾기 수)를 채움(키 없음, 분당 30회). 배역은 주연(MAIN) 중 인기 순
// POST { news: true }   : Google 뉴스 RSS(비상업 이용)에서 실사화, 캐스팅 기사 제목을 모아 DB의 게임, 애니 제목과 배우 이름을 찾아 news_hint에 저장
// POST { trend: 2 }     : (12/1) 지금 뜨는 게임. IGDB 인기 지표(플레이 중, 찜, 방문 등) 상위 중 최근 180일 안에 나온 게임을 골라
//   게임 소개글(storyline, summary)에 이름이 나오는 캐릭터로 남녀 주연을 잡아 할리우드 실사화 초안을 만듦. 실사화 기사가 없어도 됨
//   { trend: 1, q: "Grand Theft Auto VI", ko: "GTA 6" } : 이름으로 한 게임만 바로(운영자 수동)
// POST { make: 3 }      : 뉴스 단서가 있는 작품부터, 그다음 인기 애니 순으로 판 초안을 만들어 승인 대기열에 올림
//   애니(일본 원작): 한국판 실사화(ip2live, 한국 배우 후보). 서구 게임: 할리우드판(k2us, 해외 배우 후보)
//   기사에 나온 배우는 후보로 먼저 넣고, 사실 문구는 기사 제목과 링크만 씀(추측 문구 없음). 원작 그림은 쓰지 않음
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CID = (Deno.env.get("TWITCH_CLIENT_ID") || "").trim(), CS = (Deno.env.get("TWITCH_CLIENT_SECRET") || "").trim();
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const UA = "dreamcasting/1.0 (https://pdavid97.github.io/dreamcasting/)";
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const get = async (p: string) => { const r = await fetch(`${SB}/rest/v1/${p}`, { headers: H }); if (!r.ok) throw new Error(p + " " + await r.text()); return await r.json(); };
async function up(t: string, rows: unknown[], conflict = "", ret = false) {
  const r = await fetch(`${SB}/rest/v1/${t}${conflict ? "?on_conflict=" + conflict : ""}`, { method: "POST", headers: { ...H, Prefer: (conflict ? "resolution=merge-duplicates," : "") + (ret ? "return=representation" : "return=minimal") }, body: JSON.stringify(rows) });
  if (!r.ok) throw new Error(t + " " + await r.text()); return ret ? await r.json() : null;
}
const norm = (s: string) => s.toLowerCase().replace(/[’'`]/g, "'").replace(/[^a-z0-9가-힣' ]+/g, " ").replace(/\s+/g, " ").trim();
const has = (hay: string, needle: string) => { const n = norm(needle); return n.length >= 4 && (" " + hay + " ").includes(" " + n + " "); };
const dec = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
async function rss(q: string, ko: boolean) {
  const u = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&${ko ? "hl=ko&gl=KR&ceid=KR:ko" : "hl=en-US&gl=US&ceid=US:en"}`;
  const r = await fetch(u, { headers: { "User-Agent": UA } }); if (!r.ok) return [];
  const x = await r.text();
  return [...x.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => { const g = (t: string) => dec((m[1].match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)) || [])[1] || ""); return { title: g("title").replace(/\s+-\s+[^-]+$/, ""), url: g("link"), source: g("source"), pub: g("pubDate") }; });
}
let tok = "";
async function igdb(ep: string, body: string) {
  if (!tok) { const t = await (await fetch(`https://id.twitch.tv/oauth2/token?` + new URLSearchParams({ client_id: CID, client_secret: CS, grant_type: "client_credentials" }), { method: "POST" })).json(); tok = t.access_token || ""; }
  await sleep(300);
  const r = await fetch(`https://api.igdb.com/v4/${ep}`, { method: "POST", headers: { "Client-ID": CID, Authorization: `Bearer ${tok}`, "Content-Type": "text/plain" }, body });
  return r.ok ? await r.json() : [];
}
// 12/11 #48: 저장 전에 같은 작품의 최근 실사판(work.live)을 찾아 넣음. 24개월 안이면 입력 트리거가 판을 숨긴 채 저장
async function liveOf(titles: string[]) {
  try { const r = await fetch(`${SB}/functions/v1/prior`, { method: "POST", headers: H, body: JSON.stringify({ live: true, titles }), signal: AbortSignal.timeout(20000) }); return r.ok ? (await r.json()).live || null : null; } catch (_) { return null; }
}
// 12/23: 실사판이 2년 안에 나왔거나 나올 작품은 만들자마자 숨겨지므로(topic_too_recent) 만들기 전에 거름
const liveRecent = (lv: { date?: string } | null) => !!lv && /^\d{4}-\d{2}-\d{2}/.test(lv.date || "") && Date.parse(lv.date!.slice(0, 10)) > Date.now() - 730 * 864e5;
const gslot = (g: string | null) => g === "Female" ? 1 : g === "Male" ? 2 : 0;
/* Wikidata: 게임 항목을 이름으로 찾아 등장인물(P674)의 이름과 성별(P21), 그리고 영어 위키백과 요약문(주연 판단용) */
async function wdChars(name: string) {
  const W = "https://www.wikidata.org/w/api.php?format=json&origin=*&";
  try {
    const s = await (await fetch(W + new URLSearchParams({ action: "wbsearchentities", search: name, language: "en", type: "item", limit: "5" }), { headers: { "User-Agent": UA } })).json();
    for (const it of s.search || []) {
      if (!/video game/i.test(it.description || "")) continue;
      const e = (await (await fetch(W + new URLSearchParams({ action: "wbgetentities", ids: it.id, props: "claims|sitelinks" }), { headers: { "User-Agent": UA } })).json()).entities?.[it.id];
      const ids = (e?.claims?.P674 || []).map((c: any) => c.mainsnak?.datavalue?.value?.id).filter(Boolean).slice(0, 40);
      if (!ids.length) continue;
      const cs = (await (await fetch(W + new URLSearchParams({ action: "wbgetentities", ids: ids.join("|"), props: "labels|claims", languages: "en" }), { headers: { "User-Agent": UA } })).json()).entities || {};
      const wt = e?.sitelinks?.enwiki?.title;
      let text = "";
      if (wt) { const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wt.replace(/ /g, "_"))}`, { headers: { "User-Agent": UA } }); if (r.ok) text = (await r.json()).extract || ""; }
      return { text, chars: ids.map((id: string) => { const c = cs[id]; const sx = c?.claims?.P21?.[0]?.mainsnak?.datavalue?.value?.id; return { name: c?.labels?.en?.value || "", g: sx === "Q6581072" ? 1 : sx === "Q6581097" ? 2 : 0 }; }).filter((x: { name: string }) => x.name) as { name: string; g: number }[] };
    }
  } catch (_) { /* 없으면 건너뜀 */ }
  return { text: "", chars: [] as { name: string; g: number }[] };
}

Deno.serve(async (req) => {
  const deny = await opsDeny(req); if (deny) return deny;
  const b = await req.json().catch(() => ({})) as { gender?: boolean; news?: boolean; make?: number; dry?: boolean; trend?: number; q?: string; ko?: string };
  const out: Record<string, unknown> = {};
  try {
    if (b.gender) {
      const ids = (await get("anime_char?fav=is.null&select=char_id&limit=2000") as { char_id: number }[]).map((x) => x.char_id);
      let n = 0;
      for (let i = 0; i < ids.length; i += 50) {
        const q = `query($ids:[Int]){Page(perPage:50){characters(id_in:$ids){id gender favourites}}}`;
        const r = await fetch("https://graphql.anilist.co", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json", "User-Agent": UA }, body: JSON.stringify({ query: q, variables: { ids: ids.slice(i, i + 50) } }) });
        if (r.status === 429) { await sleep(60000); i -= 50; continue; }
        const d = await r.json();
        for (const c of d?.data?.Page?.characters || []) { await fetch(`${SB}/rest/v1/anime_char?char_id=eq.${c.id}`, { method: "PATCH", headers: H, body: JSON.stringify({ gender: c.gender || null, fav: c.favourites || 0 }) }); n++; }
        await sleep(2100);
      }
      out.gender = n;
    }
    if (b.news) {
      const items = [
        ...(await rss('"live-action" casting game', false)), ...(await rss('"live-action" adaptation cast anime', false)),
        ...(await rss('"video game" movie cast actor', false)), ...(await rss("실사화 캐스팅", true)), ...(await rss("실사판 주연 캐스팅", true)),
      ];
      const games = await get("game?select=id,name,franchise&rating_count=gt.300&limit=1000") as { id: number; name: string; franchise: string | null }[];
      const anime = await get("anime_media?select=id,romaji,english,native&limit=1000") as { id: number; romaji: string; english: string | null; native: string | null }[];
      const ppl = await get("people?select=name,name_en&name_en=not.is.null&limit=20000") as { name: string; name_en: string }[];
      const seen = new Set((await get("news_hint?select=url&limit=5000")).map((x: { url: string }) => x.url));
      const rows: unknown[] = [];
      for (const it of items) {
        if (!it.url || seen.has(it.url)) continue; seen.add(it.url);
        const h = norm(it.title);
        // 제목이 긴 작품을 먼저 맞춤(Red Dead Redemption 2가 Red Dead Redemption보다 먼저)
        const g = games.filter((x) => has(h, x.name) || (x.franchise && has(h, x.franchise))).sort((a, z) => z.name.length - a.name.length)[0];
        const a = anime.filter((x) => [x.english, x.romaji, x.native].some((t) => t && (t.length >= 4) && (has(h, t) || it.title.includes(t)))).sort((p, q) => (q.english || q.romaji).length - (p.english || p.romaji).length)[0];
        if (!g && !a) continue;
        const actors = ppl.filter((p) => has(h, p.name_en) || (/[가-힣]/.test(p.name) && p.name.length >= 2 && it.title.includes(p.name))).map((p) => p.name).slice(0, 4);
        rows.push({ url: it.url, title: it.title.slice(0, 200), source: it.source || null, published: it.pub ? new Date(it.pub).toISOString() : null,
          kind: g ? "game" : "anime", ref: String(g ? g.id : a!.id), ref_title: g ? (g.franchise && has(h, g.franchise) && !has(h, g.name) ? g.franchise : g.name) : (a!.english || a!.romaji), actors });
      }
      if (rows.length) await up("news_hint", rows, "url");
      out.news = { scanned: items.length, hints: rows.length, sample: rows.slice(0, 5) };
    }
    if (b.trend) {
      const n = Math.min(5, Math.max(1, b.trend)), now = Math.floor(Date.now() / 1000);
      const ex = await get("topics?select=title,auto&limit=5000") as { title: string; auto: { key?: string } | null }[];
      const seenKey = new Set(ex.map((t) => t.auto?.key).filter(Boolean)), seenTitle = new Set(ex.map((t) => t.title));
      const GF = "fields name,slug,url,first_release_date,total_rating_count,franchises.name,storyline,summary,game_type;";
      let games: Record<string, any>[] = [], score: Record<number, number> = {}, why: Record<number, string[]> = {};
      if (b.q) games = await igdb("games", `${GF} search "${b.q.replace(/"/g, "")}"; where game_type = (0,8,9,10); limit 1;`);
      else {
        // 인기 지표 종류에서 "지금" 신호만 고름(누적 평가 수가 아니라 플레이 중, 찜, 방문, 시청)
        const types = await igdb("popularity_types", "fields id,name,popularity_source; limit 50;") as { id: number; name: string }[];
        const pick = types.filter((t) => /playing|want to play|visits|peak|watched|hours/i.test(t.name) && !/^played$/i.test(t.name));
        for (const t of pick) {
          const ps = await igdb("popularity_primitives", `fields game_id,value; where popularity_type = ${t.id}; sort value desc; limit 40;`) as { game_id: number }[];
          ps.forEach((p, i) => { score[p.game_id] = (score[p.game_id] || 0) + (40 - i); (why[p.game_id] = why[p.game_id] || []).push(`${t.name} ${i + 1}위`); });
        }
        const ids = Object.keys(score).map(Number);
        if (ids.length) games = await igdb("games", `${GF} where id = (${ids.join(",")}) & first_release_date > ${now - 180 * 86400} & first_release_date < ${now} & game_type = (0,8,9,10); limit 100;`);
        games.sort((a, z) => (score[z.id] || 0) - (score[a.id] || 0));
      }
      const made: unknown[] = [], skip: string[] = [];
      for (const g of games) {
        if (made.length >= n) break;
        const key = "game:" + g.id;
        if (seenKey.has(key)) { skip.push(g.name + ": 이미 초안 있음"); continue; }
        const text = norm(`${g.storyline || ""} ${g.summary || ""}`);
        const cs = await igdb("characters", `fields name,character_gender.name; where games = (${g.id}); limit 200;`) as { name: string; character_gender?: { name: string } }[];
        // 소개글에 성이나 이름(4자 이상)이 나오는 캐릭터만 주연 후보. 나온 횟수가 많은 순
        const cnt = (c: { name: string }) => { const parts = [c.name, ...c.name.split(/\s+/)].filter((p) => norm(p).length >= 4); return Math.max(0, ...parts.map((p) => (" " + text + " ").split(" " + norm(p) + " ").length - 1)); };
        const named = cs.map((c) => ({ c, k: cnt(c), g: gslot(c.character_gender?.name || null) })).filter((x) => x.k > 0 && x.g).sort((a, z) => z.k - a.k);
        const roles: { ch: string; slot: string; gender: number }[] = [];
        const m = named.find((x) => x.g === 2), w = named.find((x) => x.g === 1);
        if (m) roles.push({ ch: m.c.name, slot: "male_lead", gender: 2 }); if (w) roles.push({ ch: w.c.name, slot: "female_lead", gender: 1 });
        // IGDB에 캐릭터나 성별이 아직 없으면(갓 나온 게임) Wikidata의 "등장인물"(P674)과 성별(P21)로 보충
        let src2 = "igdb";
        if (!roles.length) {
          // 성별은 IGDB 또는 Wikidata, 주연 판단은 IGDB 소개글과 위키백과 요약문에 이름이 나온 횟수(안 나오면 주연으로 보지 않음)
          const wd = await wdChars(g.name), t2 = norm(`${g.storyline || ""} ${g.summary || ""} ${wd.text}`);
          // 전체 이름이 나오면 크게, 이름 일부만 나오면 작게. "누구의 이름 없는 가족" 같은 주변 인물은 제외
          const occ = (p: string) => (" " + t2 + " ").split(" " + norm(p) + " ").length - 1;
          const cnt2 = (nm: string) => /unnamed|['’]s\b|\(/i.test(nm) ? 0 : occ(nm) * 10 + Math.max(0, ...nm.split(/\s+/).filter((p) => norm(p).length >= 4).map(occ));
          const pool = new Map<string, number>();
          for (const c of cs) pool.set(c.name, gslot(c.character_gender?.name || null));
          for (const x of wd.chars) if (!pool.get(x.name)) pool.set(x.name, x.g);
          const all = [...pool].map(([nm, gg]) => ({ nm, gg, k: cnt2(nm) })).filter((x) => x.k > 0).sort((p, q) => q.k - p.k);
          // 가장 많이 나온 두 인물 중 성별을 모르는 사람이 있으면 주연을 잘못 잡을 수 있으니 초안을 만들지 않음(운영자가 q로 수동 생성)
          const unk = all.slice(0, 2).find((x) => !x.gg);
          if (unk) { skip.push(`${g.name}: 주연으로 보이는 ${unk.nm}의 성별 정보가 없음`); continue; }
          const ranked = all.filter((x) => x.gg);
          const mm = ranked.find((x) => x.gg === 2), ww = ranked.find((x) => x.gg === 1);
          if (mm) roles.push({ ch: mm.nm, slot: "male_lead", gender: 2 }); if (ww) roles.push({ ch: ww.nm, slot: "female_lead", gender: 1 });
          if (roles.length) src2 = "wikidata";
        }
        if (!roles.length) { skip.push(`${g.name}: 주연 캐릭터를 못 찾음(IGDB 캐릭터 ${cs.length}명, 성별 있는 ${cs.filter((c) => c.character_gender).length}명, 소개글 ${text.length}자)`); continue; }
        const title = (b.q && b.ko) ? b.ko : g.name;
        if (seenTitle.has(title)) { skip.push(title + ": 이미 있음"); continue; }
        const d = g.first_release_date ? new Date(g.first_release_date * 1000) : null;
        const tid = "aug" + g.id, info = d ? `${d.getUTCFullYear()}년 게임` : "게임";
        const fact = d ? `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 발매된 게임` : "";
        const topic = { id: tid, cat: "k2us", title, info, fact, user_made: false, tags: ["게임"], src_medium: "게임", dst_medium: "영화",
          work: { kind: "게임", title: g.name, cast: [] }, work_at: "2099-01-01T00:00:00Z", opens_at: "2099-01-01T00:00:00Z", season: 1,
          auto: { status: "pending", key, src: "trend", chars: src2, trend: (why[g.id] || []).slice(0, 4), igdb: g.url || null, at: new Date().toISOString() } };
        if (b.dry) { made.push({ tid, title, roles, why: why[g.id] || [] }); continue; }
        const lv1 = await liveOf([title, g.name]); if (!b.q && liveRecent(lv1)) { skip.push(title + ": 최근 실사판"); continue; } if (lv1) (topic.work as Record<string, unknown>).live = lv1;
        await up("game", [{ id: g.id, name: g.name, slug: g.slug || null, url: g.url || null, year: d ? d.getUTCFullYear() : null, rating_count: g.total_rating_count || 0, franchise: g.franchises?.[0]?.name || null, updated_at: new Date().toISOString() }], "id");
        await up("topics", [topic]);
        await up("roles", roles.map((r, pos) => ({ topic_id: tid, pos, ch: r.ch, orig: null, descr: "", stage: "dream", kind: "actor", slot: r.slot, gender: r.gender })));
        const rc = await fetch(`${SB}/functions/v1/recommend`, { method: "POST", headers: H, body: JSON.stringify({ tid, limit: 1 }) });
        await fetch(`${SB}/functions/v1/prior`, { method: "POST", headers: H, body: JSON.stringify({ tid }) }).catch(() => null); // 12/6 이미 실사화된 IP면 그 배역 배우를 후보에
        made.push({ tid, title, roles: roles.map((r) => r.ch), why: why[g.id] || [], rec: rc.status }); seenKey.add(key); seenTitle.add(title);
      }
      out.trend = { made, skip: skip.slice(0, 20), checked: games.length };
    }
    if (b.make) {
      const n = Math.min(5, Math.max(1, b.make));
      const ex = await get("topics?select=title,auto&limit=5000") as { title: string; auto: { key?: string } | null }[];
      const seenKey = new Set(ex.map((t) => t.auto?.key).filter(Boolean)), seenTitle = new Set(ex.map((t) => t.title));
      const hints = await get("news_hint?topic_id=is.null&order=published.desc.nullslast&limit=50") as { id: number; url: string; title: string; source: string | null; kind: string; ref: string; ref_title: string; actors: string[] }[];
      const pop = await get("anime_media?select=id&order=popularity.desc.nullslast&limit=80") as { id: number }[];
      const queue = [...hints.map((h) => ({ kind: h.kind, ref: h.ref, hint: h })), ...pop.map((p) => ({ kind: "anime", ref: String(p.id), hint: null as null | typeof hints[0] }))];
      const made: unknown[] = [], skip: string[] = [];
      for (const q of queue) {
        if (made.length >= n) break;
        const key = (q.kind === "game" ? "game:" : "anime:") + q.ref;
        if (seenKey.has(key)) continue;
        let title = "", info = "", src = "", cat = "", roles: { ch: string; slot: string; gender: number; seed?: string }[] = [];
        const hintActors = q.hint?.actors || [];
        if (q.kind === "anime") {
          const m = (await get(`anime_media?id=eq.${q.ref}&select=romaji,english,native,format`))[0]; if (!m) continue;
          const cs = await get(`anime_char?media_id=eq.${q.ref}&select=name,role,gender&order=role.asc,fav.desc.nullslast&limit=40`) as { name: string; role: string; gender: string | null }[];
          title = m.english || m.romaji; src = m.format === "MANGA" ? "만화" : "애니메이션"; cat = "ip2live"; info = `일본 ${src}`;
          const want = [["male_lead", 2, "MAIN"], ["female_lead", 1, "MAIN"], ["male_sub", 2, ""], ["female_sub", 1, ""]] as const;
          const used = new Set<string>();
          for (const [slot, g, role] of want) { const c = cs.find((x) => gslot(x.gender) === g && !used.has(x.name) && (!role || x.role === role)); if (c) { used.add(c.name); roles.push({ ch: c.name, slot, gender: g }); } }
        } else {
          const g = (await get(`game?id=eq.${q.ref}&select=name,franchise,year`))[0]; if (!g) continue;
          title = q.hint?.ref_title || g.name; src = "게임"; cat = "k2us"; info = `${g.year || ""}년 게임`.replace(/^년 /, "");
          // 기사 제목에 나온 캐릭터를 IGDB에서 확인, 없으면 시리즈 대표 캐릭터를 IGDB 검색으로
          const cands = await igdb("characters", `fields name,character_gender.name,games; where games = (${q.ref}); limit 500;`) as { name: string; character_gender?: { name: string } }[];
          const ht = norm(q.hint?.title || "");
          const named = cands.filter((c) => has(ht, c.name));
          for (const c of named.slice(0, 2)) { const gg = gslot(c.character_gender?.name || null); roles.push({ ch: c.name, slot: gg === 1 ? "female_lead" : "male_lead", gender: gg || 2, seed: hintActors[0] }); }
          if (!roles.length) { skip.push(title + ": 기사에 캐릭터 없음"); seenKey.add(key); continue; }
        }
        if (roles.length < 1 || !roles.some((r) => r.slot.endsWith("lead"))) { skip.push(title + ": 배역"); continue; }
        if (seenTitle.has(title)) { skip.push(title + ": 이미 있음"); continue; }
        const tid = (q.kind === "game" ? "aug" : "aua") + q.ref;
        const topic = { id: tid, cat, title, info, fact: q.hint ? `관련 기사: ${q.hint.title}` : "", user_made: false, tags: [src], src_medium: src, dst_medium: "영화",
          work: { kind: src, title, cast: [] }, work_at: "2099-01-01T00:00:00Z", opens_at: "2099-01-01T00:00:00Z", season: 1,
          auto: { status: "pending", key, src: q.hint ? "news" : "pop", news: q.hint ? { t: q.hint.title, u: q.hint.url, s: q.hint.source } : null, at: new Date().toISOString() } };
        if (b.dry) { made.push({ tid, title, cat, roles, actors: hintActors }); seenKey.add(key); continue; }
        const lv2 = await liveOf([title]); if (liveRecent(lv2)) { skip.push(title + ": 최근 실사판"); seenKey.add(key); continue; } if (lv2) (topic.work as Record<string, unknown>).live = lv2;
        await up("topics", [topic]);
        const rs = await up("roles", roles.map((r, pos) => ({ topic_id: tid, pos, ch: r.ch, orig: null, descr: "", stage: "dream", kind: "actor", slot: r.slot, gender: r.gender })), "", true) as { id: number; slot: string }[];
        // 기사에 나온 배우는 첫 배역 후보로 먼저 넣음
        if (hintActors.length) await up("candidates", hintActors.slice(0, 2).map((nm) => ({ role_id: rs[0].id, name: nm, kind: "actor", pick: "seed", in_set: true })));
        const rc = await fetch(`${SB}/functions/v1/recommend`, { method: "POST", headers: H, body: JSON.stringify({ tid, limit: 1 }) });
        await fetch(`${SB}/functions/v1/prior`, { method: "POST", headers: H, body: JSON.stringify({ tid }) }).catch(() => null); // 12/6 이미 실사화된 IP면 그 배역 배우를 후보에
        if (q.hint) await fetch(`${SB}/rest/v1/news_hint?id=eq.${q.hint.id}`, { method: "PATCH", headers: H, body: JSON.stringify({ topic_id: tid }) });
        made.push({ tid, title, cat, roles: roles.length, rec: rc.status }); seenKey.add(key); seenTitle.add(title);
      }
      out.made = made; out.skip = skip.slice(0, 20);
    }
    return j(out);
  } catch (e) { return j({ error: String(e), ...out }, 502); }
});
