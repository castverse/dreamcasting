// 소식 속 배우 확인 회귀 검사(12/29, docs/rules/2026-12-29-news-photo.md). 네트워크, 비밀값 없음: node tools/news_who_regress.mjs
import { parseWho, settle } from "../supabase/functions/newswho/who.ts";
let fail = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log("실패: " + m); } };
const T = (title, summary, cands, chars = []) => ({ id: 1, title, summary, works: [], chars, cands: cands.map((x) => ({ n: x, d: "" })) });
const one = (x, a) => settle(x, a)[0];
const A = T("'어벤져스: 둠스데이' 13일째 1위…'듄3'도 2위 유지 [Nbox]", null, ["유지"]);
ok(one(A, [{ n: "유지", v: "no", q: "2위 유지", why: "낱말" }]).v === "no", "유지는 no");
ok(one(A, []).v === "unsure", "답이 없으면 unsure");
ok(one(A, null).v === "unsure", "답이 깨져도 unsure");
ok(one(A, [{ n: "유지", v: "yes", main: true, q: "가수 유지가 출연" }]).v === "unsure", "없는 글을 근거로 대면 yes가 아님");
ok(one(A, [{ n: "유지", v: "yes", main: true, q: "13일째 1위" }]).v === "unsure", "근거에 이름이 없으면 yes가 아님");
const B = T("김선호, 새 드라마 '현혹' 출연 확정", "배우 김선호가 수지와 호흡을 맞춰요.", ["김선호", "수지"]);
const r = settle(B, [{ n: "김선호", v: "yes", main: true, q: "김선호, 새 드라마 '현혹' 출연" }, { n: "수지", v: "yes", main: false, q: "김선호가 수지와 호흡" }, { n: "없는 사람", v: "yes", q: "x" }]);
ok(r.length === 2 && r.every((x) => x.v === "yes") && r[0].main && !r[1].main, "맞는 배우는 yes, 주인공만 main, 후보 밖 이름은 무시");
ok(!settle(B, [{ n: "김선호", v: "no", main: true, q: "김선호" }])[0].main, "no는 main이 될 수 없음");
ok(one(T("'실조찬' 배역 사강 공개", null, ["사강"], ["사강"]), [{ n: "사강", v: "yes", main: true, q: "배역 사강 공개" }]).v === "unsure", "배역 이름과 같으면 사람이 확인");
ok(one(T("Chris Evans, 복귀", null, ["Chris Evans"]), [{ n: "chris evans", v: "yes", main: true, q: "Chris Evans, 복귀" }]).v === "yes", "영문 대소문자");
ok(parseWho('```json\n[{"i":0,"r":[]},{"i":"2","r":[{"n":"a"}]}]\n```').size === 2, "답 해석");
console.log(fail ? `${n}개 가운데 ${fail}개 실패` : `소식 속 배우 확인 ${n}개 통과`); process.exit(fail ? 1 : 0);
