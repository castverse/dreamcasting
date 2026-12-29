// 소식 속 배우 확인: 순수 함수만(tools/news_who_regress.mjs가 그대로 읽어 검사). 규칙 docs/rules/2026-12-29-news-photo.md
export type Who = { n: string; v: "yes" | "no" | "unsure"; main: boolean; q: string; why: string };
export type Item = { id: number; title: string; summary: string | null; works: string[]; chars: string[]; cands: { n: string; d: string }[] };
export const nz = (s: unknown) => String(s ?? "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const cut = (s: unknown, n: number) => String(s ?? "").replace(/[\u2014\u00b7]/g, ", ").trim().slice(0, n);

export function whoPrompt(xs: Item[]) {
  return `아래는 연예 소식의 제목과 요약이야. "후보"는 글자가 같아서 자동으로 뽑힌 배우 이름이고, 괄호 안은 우리가 아는 그 배우의 정보야.
후보마다 소식 속 그 글자가 정말 그 배우 본인을 가리키는지 판정해 줘.
no로 할 것(그 사람이 아닐 때만. 주인공이 아니거나 이름만 언급됐다는 것은 no의 이유가 아님): 일반 낱말("2위 유지", "역대 최고", "명대사", "집주인", "강남 빌딩"), 배역이나 캐릭터 이름, 다른 이름이나 회사 이름의 일부("신구문화상", "이정재"의 "이정"), 이름만 같은 다른 사람(감독, PD, 교수, 정치인, 운동선수, 다른 가수와 그룹 멤버). 글에 나온 직업, 소속 그룹, 나이가 배우 정보와 다르면 no.
yes로 할 것: 배우 정보와 어긋나지 않고, 글에서 출연자나 연예인으로 불리는 사람.
unsure로 할 것: 글만 보고 같은 사람인지 정하기 어려울 때. 배우 정보가 "정보 없음"이거나 국적뿐이면 unsure. 추측으로 yes를 주지 마.
main은 그 배우가 이 소식의 주인공일 때만 true(제목의 주체이거나 새로 출연, 수상, 공개하는 사람). 비교, 회상, 곁들여 이름만 나온 사람은 false.
q에는 판정 근거가 된 글자를 제목이나 요약에서 그대로 8~40자 옮겨 적어(후보 이름이 들어 있어야 함). why는 한국어로 20자 안팎. 후보를 하나도 빠뜨리지 말고 모두 답해.
JSON 배열로만 답해: [{"i":번호,"r":[{"n":"후보 이름 그대로","v":"yes|no|unsure","main":true|false,"q":"옮긴 글","why":"이유"}]}]
${xs.map((x, i) => `${i}. 제목: ${x.title}\n요약: ${x.summary || "없음"}\n작품: ${x.works.join(", ") || "모름"}${x.chars.length ? "\n배역 이름: " + x.chars.join(", ") : ""}\n후보: ${x.cands.map((c) => `${c.n}(${c.d})`).join(", ")}`).join("\n\n")}`;
}

// AI 답을 그대로 믿지 않음: 후보에 있는 이름만, 옮긴 글이 실제 소식에 있고 그 안에 이름이 있을 때만 yes. 답이 없는 후보는 unsure(사진을 붙이지 않음)
export function settle(x: Item, ans: unknown): Who[] {
  const L = Array.isArray(ans) ? ans as Record<string, unknown>[] : [], text = nz(x.title + " " + (x.summary || "")), chars = new Set(x.chars.map(nz));
  return x.cands.map(({ n }) => {
    const o = L.find((a) => a && nz(a.n) === nz(n)), q = cut(o?.q, 60), why = cut(o?.why, 60);
    let v = (o && ["yes", "no", "unsure"].includes(String(o.v)) ? String(o.v) : "unsure") as Who["v"], w = why || (o ? "" : "판정을 받지 못함");
    if (v === "yes" && (!nz(q).includes(nz(n)) || !text.includes(nz(q)))) { v = "unsure"; w = "근거 글을 소식에서 찾지 못함"; }
    if (v === "yes" && chars.has(nz(n))) { v = "unsure"; w = "이 작품의 배역 이름과 같음"; }
    return { n, v, main: v === "yes" && o?.main === true, q, why: w };
  });
}
// 답이 빠진 후보가 있는 소식(한 번 더 물어봄)
export const missing = (x: Item, ans: unknown) => x.cands.some((c) => !(Array.isArray(ans) && ans.some((a) => a && nz(a.n) === nz(c.n))));
export function parseWho(t: string): Map<number, unknown> {
  const s = t.indexOf("["), e = t.lastIndexOf("]"), m = new Map<number, unknown>();
  const a = JSON.parse(s >= 0 && e > s ? t.slice(s, e + 1) : t);
  if (Array.isArray(a)) for (const o of a) if (o && o.r) m.set(+o.i, o.r);
  return m;
}
