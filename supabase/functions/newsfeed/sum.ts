// AI 답(JSON 배열)을 읽음. 글 앞뒤에 다른 말이 붙거나 따옴표 하나가 어긋나 전체를 못 읽을 때는 읽을 수 있는 항목만 건짐(12/30: 한 줄이 틀리면 묶음 전체의 요약이 비던 문제)
// deno-lint-ignore no-explicit-any
export function looseArr(text: string): any[] {
  const s = text.slice(Math.max(0, text.indexOf("[")), text.lastIndexOf("]") + 1 || undefined);
  try { const a = JSON.parse(s); if (Array.isArray(a)) return a; } catch (_) { /* 아래에서 한 항목씩 */ }
  // deno-lint-ignore no-explicit-any
  const out: any[] = [];
  for (const m of text.matchAll(/\{\s*"i"\s*:\s*"?(\d+)"?[\s\S]*?\}(?=\s*(?:,\s*\{|\]|$))/g)) {
    try { out.push(JSON.parse(m[0])); continue; } catch (_) { /* 따옴표가 어긋난 항목 */ }
    const f = (k: string, next: string) => (new RegExp(`"${k}"\\s*:\\s*"([\\s\\S]*?)"\\s*${next}`).exec(m[0]) || [])[1]?.replace(/\\"/g, '"');
    const t = f("t", ',\\s*"s"'), sm = f("s", ',\\s*"k"'), k = f("k", "\\}");
    if (t && sm) out.push({ i: +m[1], t, s: sm, k });
  }
  return out;
}
