// 이슈 #35 회귀 검사: 지금 소식 기사와 판 연결 판정(supabase/functions/newsfeed/link.ts)을 고정 자료로 돌림. 네트워크, 비밀값 필요 없음
// 실행: node tools/news_link_regress.mjs   (Node 22.18 이상. 더 낮으면 node --experimental-strip-types tools/news_link_regress.mjs)
// 확인하는 것
//  1. 연결하면 안 되는 8건(324, 46, 47, 246, 40, 41, 14, 37)은 AI가 잘못 yes라고 해도, AI가 no여도, AI 판정이 없어도 잇지 않음
//  2. 연결해야 하는 3건(321 옥자연 푸른길, 15 송혜교 더 글로리, 267 공유 도깨비 필모)은 AI가 yes면 기대한 판에 모두 이음
//  3. AI가 no나 unsure면 어느 기사도 잇지 않음(yes만 연결)
//  4. 수집 단계 제외(dropReason): 게임 324, 예능 별명 46, 47, 비연예 40. 정상 3건은 제외하지 않음
//  5. AI 답 해석(parseJudge)
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { AMBIGUOUS, decide, dropReason, parseJudge } from "../supabase/functions/newsfeed/link.ts";

const here = dirname(fileURLToPath(import.meta.url));
const F = JSON.parse(readFileSync(join(here, "fixtures/news_link_35.json"), "utf8"));
const amb = new Set([...AMBIGUOUS, ...F.ambiguous]);
let fail = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { fail++; console.log("실패: " + msg); } };
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const ai = (it, v) => v === null ? undefined : { keep: true, medium: "drama", works: [], links: Object.fromEntries(it.cands.map((k) => [k, v])) };

for (const it of F.items) {
  const run = (v) => decide(it.title, it.summary || "", it.cands, F.ctx, ai(it, v), amb, "2026-12-11T00:00:00Z");
  const yes = run("yes"), no = run("no"), uns = run("unsure"), none = run(null);
  const tag = `${it.id} ${it.title.slice(0, 30)}`;
  if (it.expect.length) {
    ok(same(yes.tids, it.expect), `${tag}: AI yes인데 ${JSON.stringify(yes.tids)} (기대 ${JSON.stringify(it.expect)}) ${JSON.stringify(yes.check.why)}`);
  } else {
    ok(!yes.tids.length, `${tag}: AI가 잘못 yes여도 잇지 않아야 하는데 ${JSON.stringify(yes.tids)} ${JSON.stringify(yes.check.why)}`);
    ok(!none.tids.length, `${tag}: AI 판정 없이 이음 ${JSON.stringify(none.tids)}`);
  }
  ok(!no.tids.length, `${tag}: AI no인데 이음 ${JSON.stringify(no.tids)}`);
  ok(!uns.tids.length, `${tag}: AI unsure인데 이음 ${JSON.stringify(uns.tids)}`);
  ok(yes.check.v === 2 && typeof yes.check.why === "object" && yes.check.about_work[it.cands[0]] === "yes", `${tag}: link_check 형식`);
  const gameOk = it.cands.some((t) => /게임/.test(F.ctx[t]?.kind || ""));
  const d = dropReason({ title: it.title, desc: it.summary || "", q: it.q, qIsTopic: true }, gameOk);
  ok(d === it.drop, `${tag}: 수집 단계 제외 ${d} (기대 ${it.drop})`);
  console.log(`${it.expect.length ? "이음" : "안 이음"} ${tag}  yes:${JSON.stringify(yes.tids)} 없음:${JSON.stringify(none.tids)} 제외:${d}  ${Object.values(yes.check.why).join(" | ")}`);
}

// AI 판정이 없을 때: 보통 작품명(더 글로리)은 따옴표 표기 + 출연진으로 잇고, 흔한 낱말(도깨비)과 짧은 작품명(푸른길)은 잇지 않음
{
  const g = (id) => F.items.find((x) => x.id === id);
  const r = (id) => decide(g(id).title, g(id).summary, g(id).cands, F.ctx, undefined, amb).tids;
  ok(same(r(15), ["glory", "aut136283"]), "AI 없이 15 더 글로리는 이어야 함");
  ok(!r(267).length, "AI 없이 267 도깨비(엄격 모드)는 잇지 않아야 함");
  ok(!r(321).length, "AI 없이 321 푸른길(짧은 작품명)은 잇지 않아야 함");
}
// 게임 원작 판이면 게임 기사도 이을 수 있음
{
  const c = { g1: { title: "배틀그라운드", kind: "게임", people: ["김배우"], chars: [] } };
  const t = "'배틀그라운드' 실사화, 김배우 주연 확정 … 크래프톤 원작";
  ok(same(decide(t, "", ["g1"], c, { keep: true, medium: "game", links: { g1: "yes" } }, amb).tids, ["g1"]), "게임 원작 판은 게임 기사와 이어야 함");
  ok(dropReason({ title: t }, true) === null && dropReason({ title: t }, false) === "game", "게임 원작 판이 있을 때만 게임 기사 수집");
}
// 12/10 밤 리뷰(PR #41): 이름+조사 속 경제 낱말, 권역판 표기, 말줄임표 경계
{
  ok(dropReason({ title: "'아이언맨' 로다주가 악당으로?\u2026'캡틴 아메리카' 크리스 에반스도 출연" }) === null, "로다주가의 '주가'는 비연예가 아님(242)");
  ok(dropReason({ title: "김현주가 돌아온다, 새 드라마 주연" }) === null, "김현주가는 비연예가 아님");
  ok(dropReason({ title: "'탑건' 톰 크루즈, 전투기 조종 장면 직접 촬영" }) === null, "연예 낱말과 함께인 전투기는 비연예가 아님");
  ok(dropReason({ title: "방산 수출 늘어, 전투기 계약" }) === "nonent", "군사 기사는 거름");
  ok(dropReason({ title: "증시 급락에 코스피 2% 하락" }) === "nonent", "증시 기사는 거름");
  ok(dropReason({ title: "'미국판 도깨비' 캐스팅 공개", q: "도깨비", qIsTopic: true }) === null, "권역판 표기는 예능 별명이 아님");
  ok(dropReason({ title: "'한국판 슈츠' 장동건 박형식 출연", q: "슈츠", qIsTopic: true }) === null, "한국판 표기는 예능 별명이 아님");
  ok(dropReason({ title: "'美 더 글로리' 캐스팅 공개", q: "더 글로리", qIsTopic: true }) === null, "한자 약칭 권역판은 예능 별명이 아님");
  ok(dropReason({ title: "'실사 원피스' 시즌2 촬영", q: "원피스", qIsTopic: true }) === null, "실사 표기는 예능 별명이 아님");
  ok(dropReason({ title: "복면가왕 '낭만 도깨비' 정체는", q: "도깨비", qIsTopic: true }) === "nick", "예능 별명은 계속 거름");
  const c = { tg: { title: "더 글로리", kind: "드라마", people: ["송혜교"], chars: [] } };
  ok(same(decide("송혜교\u2026'더 글로리' 美 리메이크", "", ["tg"], c, undefined, amb).tids, ["tg"]), "말줄임표 뒤 사람 언급(AI 없음)");
}
// AI 답 해석
{
  const p = parseJudge('```json\n[{"i":0,"keep":false,"medium":"game","links":{"goblin":"no","x":"maybe"},"reason":"게임 기사"},{"i":"1","links":{"a":{"about_work":"yes"}}},{"bad":1}]\n```');
  ok(p[0]?.keep === false && p[0].medium === "game" && p[0].links.goblin === "no" && !("x" in p[0].links) && p[0].reason === "게임 기사", "parseJudge 기본");
  ok(p[1]?.links.a === "yes" && p[1].keep === true, "parseJudge about_work 객체 꼴");
  ok(Object.keys(parseJudge("not json")).length === 0, "parseJudge 깨진 답");
}

console.log(`\n${n}개 확인, 실패 ${fail}개`);
process.exit(fail ? 1 : 0);
