// 12/10 이슈 #35: 지금 소식 기사와 판(작품) 연결 판정. Deno, Node 어디서나 돌도록 바깥 API 없이 순수 함수만 둠
// newsfeed/index.ts가 쓰고, 회귀 검사 tools/news_link_regress.mjs가 같은 함수를 고정 자료(tools/fixtures/news_link_35.json)로 돌림
//
// 판정 재료
//  (a) 작품명이 따옴표나 《》로 표기되거나(aq) 독립 낱말로 나옴(a)
//  (b) 그 작품의 출연진, 감독, 작가, 원작자, 배역명, 후보 배우가 제목이나 요약에 함께 나옴
//  (c) 매체가 맞음: 게임 기사(게임 원작 판이 아닐 때), 예능 출연자 별명('낭만 도깨비'), AI가 본 매체가 game이면 실패
//  (d) AI 판정 about_work가 yes
// 연결 규칙
//  c가 실패하면 잇지 않음
//  흔한 낱말 작품명(목록 AMBIGUOUS + ambiguous_title 표 + app_config news_ambiguous, 엄격 모드): b와 d 둘 다
//  짧은 작품명(글자 3개 이하, 목록에 없음): d와 함께 b 또는 따옴표 표기(aq)
//  보통 작품명: AI 판정이 있으면 d와 함께 a 또는 b, AI 판정이 없으면(키 없음, 실패) a와 b 둘 다
//  AI가 no나 unsure를 주면 어느 경우에도 잇지 않음(d 필요 규칙에 포함)

export type Ctx = { title: string; cat?: string; kind?: string; year?: string; amb?: boolean; people: string[]; chars: string[] };
export type Verdict = "yes" | "no" | "unsure";
export type Judge = { keep?: boolean; medium?: string; reason?: string; works?: string[]; links?: Record<string, string> };
export type Check = {
  v: number; at: string; keep: boolean | null; medium: string | null; reason: string | null; works: string[];
  about_work: Record<string, string>; why: Record<string, string>;
};

// 엄격 모드 기본 목록. 서버 표 ambiguous_title과 app_config news_ambiguous({"titles":[...]})를 실행 때 더함
export const AMBIGUOUS: readonly string[] = [
  "도깨비", "슈퍼맨", "원피스", "터미네이터", "태양", "오즈", "미생", "기생충", "괴물", "시그널", "비밀의 숲", "밀정", "터널", "아바타",
  "마스크", "히어로", "블랙", "파수꾼", "킬러", "마녀", "악마", "천사", "왕", "신", "별", "꽃", "봄", "집", "엄마", "아빠", "친구", "가족", "사랑",
];

// 작품명 뒤에 올 수 있는 조사, 문장부호(가운뎃점은 \u00b7로 씀)
// 12/10 밤 리뷰: 말줄임표, 마침표, 물음표, 느낌표, 괄호, 꺾쇠, 콜론, 슬래시도 경계로(한국 기사 제목의 "송혜교\u2026" 등)
export const PART = /^(은|는|이|가|을|를|의|에|와|과|도|로|으로|에서|처럼|까지|만|보다|,|\s|'|"|’|”|\u00b7|\u2026|\.|\?|!|\(|\)|\[|\]|》|」|』|:|\/|~|$)/;
export function hasWord(h: string, w: string): boolean {
  if (!w) return false;
  let i = h.indexOf(w);
  while (i >= 0) {
    const b = i > 0 ? h[i - 1] : "";
    if (!/[가-힣A-Za-z]/.test(b) && PART.test(h.slice(i + w.length))) return true;
    i = h.indexOf(w, i + 1);
  }
  return false;
}

// 게임 기사 표지
export const GAME = /게임플레이|게임 플레이|신작 게임|게임 신작|게임사|모바일 게임|PC 게임|콘솔 게임|스팀|Steam|플레이스테이션|닌텐도|엑스박스|Xbox|펄어비스|넥슨|넷마블|엔씨소프트|크래프톤|스마일게이트|카카오게임즈|위메이드|컴투스|지스타|게임쇼|사전 등록|사전예약|베타 테스트|CBT|OBT/;
// 연예와 무관한 기사 표지(경제, 군사, 칼럼). 제목에서만 봄
// 12/10 밤 리뷰: 낱말 앞에 한글이 없을 때만(로다주가, 김현주가 같은 이름과 조사를 거르지 않게). 군사 낱말은 연예 낱말이 함께 있으면 거르지 않음
export const NONENT = /(?<![가-힣])(증시|주가|영업이익|어닝|실적 발표|방산|무기 박람회|에어쇼)|\[사설\]|\[칼럼\]|\[기고\]|\[시론\]|\[오피니언\]|\[데스크칼럼\]/;
export const MILIT = /(?<![가-힣])(국방|전투기|미사일)/;
export const ENTW = /영화|드라마|배우|출연|캐스팅|감독|주연|개봉|촬영|예고편|시리즈/;

export const reEsc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const QO = "[《〈「『'‘\"“]", QC = "[》〉」』'’\"”]";
export const quoted = (t: string, w: string) => !!w && new RegExp(`${QO}\\s*${reEsc(w)}\\s*${QC}`).test(t);
// 예능 출연자 별명: '낭만 도깨비', '트롯 도깨비'처럼 따옴표 안에서 작품명 앞에 꾸밈말이 붙은 꼴, '도깨비' 정체, 가면
// 12/10 밤 리뷰: 꾸밈말이 권역판, 리메이크, 시즌 표기('미국판 도깨비', '한국판 슈츠')면 별명이 아님
const REGIONAL = /^(한국|미국|일본|중국|대만|홍콩|태국|인도|영국|프랑스|할리우드|美|日|韓|中|英|佛|미드|일드|중드|영드|실사|원작|웹툰|애니|K-?|리메이크|넷플릭스|극장|영화|드라마|시즌\s?\d*)판?$/i;
export const nick = (t: string, w: string) => !!w && (
  [...t.matchAll(new RegExp(`${QO}([^'’"”》]{1,10})\\s${reEsc(w)}${QC}`, "g"))].some((m) => !REGIONAL.test(m[1].trim())) ||
  new RegExp(`${reEsc(w)}['’"”]?\\s?(의\\s)?(정체|가면)`).test(t));

const isGameBoard = (c: Ctx | undefined) => !!c && /게임/.test(c.kind || "");
const normV = (v: unknown): Verdict | undefined => v === "yes" || v === "no" || v === "unsure" ? v : undefined;

// 수집 단계에서 버릴 기사인지(사생활, 사건 사고 규칙과 같은 자리에서 부름). 버리면 사유, 아니면 null
// q: 이 기사를 찾은 검색어, qIsTopic: 검색어가 판 제목인지, gameOk: 기사 후보 판 중 게임 원작 판이 있는지
export function dropReason(it: { title: string; desc?: string; q?: string; qIsTopic?: boolean }, gameOk = false): string | null {
  const all = it.title + " " + (it.desc || "");
  if (GAME.test(all) && !gameOk) return "game";
  if (NONENT.test(it.title) || (MILIT.test(it.title) && !ENTW.test(all))) return "nonent";
  if (it.qIsTopic && it.q && nick(it.title, it.q)) return "nick";
  return null;
}

// 기사 하나와 후보 판들의 연결 판정
export function decide(title: string, text: string, tids: string[], ctx: Record<string, Ctx>, jd: Judge | undefined, amb: Set<string> = new Set(AMBIGUOUS), now = new Date().toISOString()) {
  const all = title + " " + (text || ""), ok: string[] = [], why: Record<string, string> = {}, aw: Record<string, string> = {};
  for (const id of tids) {
    const c = ctx[id]; if (!c) continue;
    const w = c.title || "";
    const aq = quoted(all, w), a = aq || hasWord(title, w);
    const b = [...(c.people || []), ...(c.chars || [])].some((p) => !!p && p.length >= 2 && p !== w && hasWord(all, p));
    const cBad = (!isGameBoard(c) && (GAME.test(all) || jd?.medium === "game")) || nick(title, w);
    const v = normV(jd?.links?.[id]); const d = v === "yes";
    if (v) aw[id] = v;
    const listed = amb.has(w);
    const short = !listed && (!!c.amb || w.replace(/[^가-힣A-Za-z0-9]/g, "").length <= 3);
    let pass: boolean;
    if (cBad) pass = false;
    else if (listed) pass = d && b;
    else if (short) pass = d && (b || aq);
    else if (jd) pass = d && (a || b);
    else pass = a && b;
    why[id] = `${pass ? "ok" : "no"} a${+a}${aq ? "q" : ""} b${+b} c${cBad ? 0 : 1} d${v || "-"}${listed ? " strict" : short ? " short" : ""}`;
    if (pass) ok.push(id);
  }
  const check: Check = { v: 2, at: now, keep: jd ? jd.keep !== false : null, medium: jd?.medium || null, reason: jd?.reason || null, works: jd?.works || [], about_work: aw, why };
  return { tids: ok.slice(0, 4), check };
}

// AI 답(JSON 배열)을 판정 표로. 깨진 줄은 건너뜀
export function parseJudge(raw: string): Record<number, Judge> {
  const out: Record<number, Judge> = {};
  let a: unknown;
  try { a = JSON.parse(String(raw || "").replace(/^\s*```(json)?|```\s*$/g, "").trim()); } catch (_) { return out; }
  if (!Array.isArray(a)) return out;
  for (const o of a as Record<string, unknown>[]) {
    if (!o || !Number.isFinite(Number(o.i))) continue;
    const links: Record<string, string> = {};
    const L = (o.links || o.about_work || {}) as Record<string, unknown>;
    for (const [k, v] of Object.entries(L)) { const x = normV(typeof v === "object" && v ? (v as Record<string, unknown>).about_work : v); if (x) links[k] = x; }
    out[Number(o.i)] = {
      keep: o.keep !== false, medium: String(o.medium || ""), reason: String(o.reason || "").replace(/[\u2014\u00b7]/g, ", ").slice(0, 160),
      works: Array.isArray(o.works) ? o.works.map(String).slice(0, 4) : [], links,
    };
  }
  return out;
}
