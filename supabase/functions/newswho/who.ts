// 소식 속 배우 확인: 순수 함수만(tools/news_who_regress.mjs가 그대로 읽어 검사). 규칙 docs/rules/2026-12-29-news-photo.md
export type Who = { n: string; v: "yes" | "no" | "unsure"; main: boolean; q: string; why: string };
export type Item = { id: number; title: string; summary: string | null; works: string[]; chars: string[]; cands: { n: string; d: string }[] };
export const nz = (s: unknown) => String(s ?? "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const cut = (s: unknown, n: number) => String(s ?? "").replace(/[\u2014\u00b7]/g, ", ").trim().slice(0, n);

export function whoPrompt(xs: Item[]) {
  return `아래는 연예 소식의 제목과 요약이야. "후보"는 글자가 같아서 자동으로 뽑힌 배우 이름이고, 괄호 안은 우리가 아는 그 배우의 정보야.
후보마다 두 가지를 따로 답해.
1) is: 소식 속 그 글자가 무엇인지 하나 고르기
- "actor": 우리가 아는 그 배우 본인. 출연, 진행, 회상, 비교, 나열, 함께 언급 등 어떤 맥락이든 그 사람을 가리키면 actor야. 비중은 여기서 따지지 마.
- "word": 사람 이름이 아닌 일반 낱말이나 지명("2위 유지", "역대 최고", "명대사", "집주인", "강남 빌딩")
- "part": 다른 이름, 작품 제목, 회사 이름의 일부("신구문화상", "《나나 올리브에게》")
- "role": 작품 속 배역 이름("사강 역")
- "other": 이름만 같은 다른 사람. 감독, PD, 교수, 정치인, 운동선수이거나 소속 그룹이 배우 정보와 다를 때(예: 정보는 2PM 우영인데 글은 에이티즈 우영). 영문 이름 철자가 조금 다른 것은 이유가 아님
- "unknown": 배우 정보가 "정보 없음"이거나 국적뿐이고, 흔한 이름이라 같은 사람인지 정하기 어려울 때만
2) main: 이 소식의 중심인물이면 true(제목의 주체, 새로 출연하거나 수상하거나 인터뷰한 사람, 주연 발표에 함께 적힌 사람). 회상, 비교, 곁들여 언급된 사람은 false.
q에는 그 이름이 든 글자를 제목이나 요약에서 이어진 그대로 6~30자 옮겨 적어. why는 한국어로 20자 안팎. 후보를 하나도 빠뜨리지 말고 모두 답해.
JSON 배열로만 답해: [{"i":번호,"r":[{"n":"후보 이름 그대로","is":"actor|word|part|role|other|unknown","main":true|false,"q":"옮긴 글","why":"이유"}]}]
${xs.map((x, i) => `${i}. 제목: ${x.title}\n요약: ${x.summary || "없음"}\n작품: ${x.works.join(", ") || "모름"}${x.chars.length ? "\n배역 이름: " + x.chars.join(", ") : ""}\n후보: ${x.cands.map((c) => `${c.n}(${c.d})`).join(", ")}`).join("\n\n")}`;
}

// AI 답을 그대로 믿지 않음. 제목과 요약에 없는 이름은 붙이지 않음. 두 글자 이하 이름은 옮긴 글이 실제 소식에 있고 그 안에 이름이 있을 때만 yes. 답이 없으면 unsure(사진을 붙이지 않고 운영자에게)
const IS: Record<string, [Who["v"], string]> = { actor: ["yes", ""], word: ["no", "사람 이름이 아닌 말"], part: ["no", "다른 이름이나 제목의 일부"], role: ["no", "배역 이름"], other: ["no", "이름만 같은 다른 사람"], unknown: ["unsure", "같은 사람인지 알 수 없음"] };
export const inText = (x: Item, n: string) => nz(x.title + " " + (x.summary || "")).includes(nz(n));
export function settle(x: Item, ans: unknown): Who[] {
  const L = Array.isArray(ans) ? ans as Record<string, unknown>[] : [], text = nz(x.title + " " + (x.summary || "")), chars = new Set(x.chars.map(nz));
  return x.cands.map(({ n }) => {
    if (!inText(x, n)) return { n, v: "no", main: false, q: "", why: "제목과 요약에 이름이 없음" };
    const o = L.find((a) => a && nz(a.n) === nz(n)), k = IS[String(o?.is)], q = cut(o?.q, 60);
    let v: Who["v"] = k ? k[0] : "unsure", why = k ? [k[1], cut(o?.why, 60)].filter(Boolean).join(": ") : "판정을 받지 못함";
    // 세 글자 이상 이름을 낱말이라고 하면 잘못 본 것일 수 있어 운영자가 봄(젠데이아, 안보현)
    if (v === "no" && nz(n).length >= 3 && (o?.is === "word" || o?.is === "part")) v = "unsure";
    if (v === "yes" && nz(n).length <= 2 && (!nz(q).includes(nz(n)) || !text.includes(nz(q)))) { v = "unsure"; why = "근거 글을 소식에서 찾지 못함"; }
    if (v === "yes" && chars.has(nz(n))) { v = "unsure"; why = "이 작품의 배역 이름과 같음"; }
    return { n, v, main: v === "yes" && o?.main === true, q, why };
  });
}
// 답이 빠진 후보가 있는 소식(한 번 더 물어봄)
export const missing = (x: Item, ans: unknown) => x.cands.some((c) => inText(x, c.n) && !(Array.isArray(ans) && ans.some((a) => a && nz(a.n) === nz(c.n))));
export function parseWho(t: string): Map<number, unknown> {
  const s = t.indexOf("["), e = t.lastIndexOf("]"), m = new Map<number, unknown>();
  const a = JSON.parse(s >= 0 && e > s ? t.slice(s, e + 1) : t);
  if (Array.isArray(a)) for (const o of a) if (o && o.r) m.set(+o.i, o.r);
  return m;
}
