// 12/29: AI가 번호를 밀어 적으면 다른 기사의 요약이 붙음. 옮겨 적은 제목 앞부분으로 자리를 정하고, 맞는 제목이 없으면 버림(-1)
export function atTitle(titles: string[], i: number, t: unknown): number {
  const nz = (s: unknown) => String(s ?? "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""), k = nz(t).slice(0, 8), hit = (s: string) => k.length >= 3 && nz(s).startsWith(k);
  if (titles[i] !== undefined && hit(titles[i])) return i;
  const L = titles.map((s, n) => hit(s) ? n : -1).filter((n) => n >= 0); return L.length === 1 ? L[0] : -1;
}
