// 12/11 David: 지금 소식 기사 속 작품이 작품 페이지(판 또는 TMDB 작품 상세)로 이어지는지 전수 점검
// 화면(src/live_ia.js nwWorks)과 같은 맞추기 규칙(nwMatch, nwBest)을 그대로 불러 씀. 쓰기 없음
// 실행: node tools/news_work_audit.mjs   (공개 anon 키는 index.html에서 읽음)
// 결과: 판, 작품, 없음(화면에 "작품 정보 준비 중") 개수와 없음 목록. 없음 중 TMDB에 있는데 못 찾는 제목이 보이면 규칙을 고칠 것
import fs from "fs";
const src = fs.readFileSync(new URL("../src/live_ia.js", import.meta.url), "utf8");
const m = src.match(/function nwNt[\s\S]*?\nfunction nwBest[^\n]*\n/)[0];
const { nwMatch, nwBest } = new Function(m + ";return {nwMatch,nwBest}")();
const ANON = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").match(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/)[0];
const B = "https://dnzcvbidppzaogtmwamc.supabase.co", H = { "Content-Type": "application/json", Authorization: "Bearer " + ANON, apikey: ANON, Origin: "https://castverse.app" };
const post = (u, d) => fetch(B + u, { method: "POST", headers: H, body: JSON.stringify(d) }).then((r) => r.ok ? r.json() : null).catch(() => null);
const look = (q) => Promise.all([post("/rest/v1/rpc/work_search", { q }), post("/functions/v1/wsearch", { q })]);
const feed = (await post("/rest/v1/rpc/news_feed", { lim: 80 })) || [];
const W = [...new Set(feed.flatMap((x) => (x.lc && x.lc.works) || []))];
const rows = [];
for (const q of W) {
  let [ws, tm] = await look(q); ws = ws || {}; tm = Array.isArray(tm) ? tm : [];
  const q0 = q.replace(/\s*(시즌\s*)?\d+$/, "");
  if (q0 !== q && q0.length >= 2 && ![...(ws.topics || []), ...(ws.works || []), ...tm].some((v) => nwMatch(q, v.title))) {
    const [w2, t2] = await look(q0); ws = { topics: [...(ws.topics || []), ...((w2 || {}).topics || [])], works: [...(ws.works || []), ...((w2 || {}).works || [])] }; tm = [...tm, ...(Array.isArray(t2) ? t2 : [])];
  }
  const tp = nwBest(q, ws.topics || [], (t) => [t.title]), w = nwBest(q, ws.works || [], (v) => [v.title]), L = nwBest(q, tm, (v) => [v.title, v.orig]);
  rows.push([tp ? "판" : w || L ? "작품" : "없음", q, tp ? tp.title : w ? w.title : L ? `${L.title} ${L.year || ""}` : (tm[0] ? `(TMDB 첫 결과: ${tm[0].title})` : "")]);
}
const n = (k) => rows.filter((r) => r[0] === k).length;
console.log(`기사 ${feed.length}건, 기사 속 작품 ${rows.length}개: 판 ${n("판")}, 작품 ${n("작품")}, 없음 ${n("없음")}`);
for (const r of rows.filter((r) => r[0] === "없음")) console.log(`없음\t${r[1]}\t${r[2]}`);
