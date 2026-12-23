// 바깥 링크 1차 규칙(12/23 David: 작품화와 거리가 먼 링크가 많음). 기준 설명: docs/watch-rules.md
// 하는 일: 글자만 봐도 확실히 아닌 것(게임 플레이, 그래픽 패치, 꾸미기, 저화질, 긴 방송, 다른 작품)을 AI를 부르기 전에 버리고, 어느 판 이야기인지 정함
// 남길지는 여기서 정하지 않음. 규칙을 지난 링크는 모두 judge.ts의 AI 판정을 받아야 검수 대기로 감
// 12/23 전에는 판 이름이 둘 이상 걸리면 "여러 작품 소개"로 보고 다른 검사 없이 남겼는데, 짧은 판 이름(ER)이 trailer 같은 낱말 속에서도 걸려 대부분이 그대로 통과했음
export type Meta = { id: string; title: string; ch?: string; cat?: string; tags?: string[]; desc?: string; dur?: string; def?: string; views?: string | number };
export type Topic = { id: string; title: string; wt: string };
export type Pre = { keep: boolean; why?: string; tid?: string; t?: number; label?: string };

const low = (s: string) => s.toLowerCase();
export const tnorm = (s: string) => low(s).replace(/grand\s*theft\s*auto/g, "gta").replace(/\bvi\b/g, "6").replace(/[\s:\u00b7\-\u2013\u2014'".,!?()\[\]|#《》『』「」<>]/g, "");
export function secs(d?: string) { const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(d || ""); return m ? (+(m[1] || 0)) * 3600 + (+(m[2] || 0)) * 60 + (+(m[3] || 0)) : 0; }

const R = {
  patch: /실사화?\s*패치|그래픽\s*(모드|패치)|realistic\s*(graphics|mod|patch)|photo\s*realistic|ultra\s*realistic|reshade|ray\s*tracing|rtx\s*\d{4}|unreal\s*engine|\bmod(s|ded)?\b/i,
  play: /gameplay|playthrough|playtrough|walkthrough|full\s*game|let'?s\s*play|lets\s*play|livestream|live\s*now|live\s*24\/7|speedrun|glitch|플레이\s*(영상|스테이션|타임)|게임\s*플레이|공략|생방송|출시\s*\d+일차|\bnpc|police\s*chase|rampage|easter\s*egg|\bskin\b|unboxing|action\s*figures?|\btoys?\b/i,
  custom: /outfit|character\s*creat|customi[sz]|커마|커스터마이징|꾸미기|코디/i,
};
// 게임 분류 영상은 이런 말이 있을 때만 AI까지 보냄
const CAST = /fan[\s-]*cast|dream[\s-]*cast|recast|casting|cast\s+(as|for)|who\s*(should|would)\s*play|as\s+(jason|lucia)|캐스팅|배역|배우|실사|live[\s-]*action|movie|영화화|드라마화/i;

// 설명란 챕터: "02:32 푸른길" 같은 줄
export function chapters(desc: string) {
  const out: { t: number; label: string }[] = [];
  for (const line of desc.split(/\n/)) {
    const m = /^\s*(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\s*[-–:|]?\s*(.+)$/.exec(line);
    if (m) out.push({ t: (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]), label: m[4].trim() });
  }
  return out.length >= 3 ? out : [];
}

// 판 이름 찾기. 영어 이름은 낱말 단위로(ER이 trailer 속에서 걸리지 않게), 3글자 이하 영어는 대문자까지 같아야 함
// 한글 이름이 3글자 이하면 앞 글자가 한글이 아닐 때만(세븐일레븐은 못 거르므로 나머지는 AI가 봄)
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const KEYS = new Map<string, ((s: string, n: string) => number)[]>();
export function matchers(t: Topic) {
  const c = KEYS.get(t.id + t.title + t.wt); if (c) return c;
  const out: ((s: string, n: string) => number)[] = [], seen = new Set<string>();
  const add = (raw: string) => {
    const s = raw.trim(), n = tnorm(s); if (n.length < 2 && !/^[가-힣]$/.test(n) || seen.has(n)) return; seen.add(n);
    if (/^[\x20-\x7e\u00c0-\u024f]+$/.test(s)) {
      const words = s.replace(/grand\s*theft\s*auto/gi, "gta").replace(/\bvi\b/gi, "6").split(/[^A-Za-z0-9\u00c0-\u024f]+/).filter(Boolean).map(esc);
      if (!words.length) return;
      const re = new RegExp(`(^|[^A-Za-z0-9])${words.join("[^A-Za-z0-9]*")}(?![A-Za-z0-9])`, n.length <= 3 && !/\d/.test(n) ? "" : "i");
      out.push((x) => x.replace(/grand\s*theft\s*auto/gi, "gta").replace(/\bvi\b/gi, "6").search(re));
    } else if (n.length <= 3) out.push((x) => x.search(new RegExp(`(^|[^가-힣])${esc(s).replace(/\s+/g, "\\s*")}`)));
    else out.push((_x, nx) => nx.indexOf(n));
  };
  for (const s of [t.title, t.wt]) { add(s); const h = s.split(/[:：]/)[0]; if (h !== s && tnorm(h).length >= 3) add(h); }
  KEYS.set(t.id + t.title + t.wt, out); return out;
}
export function topicHits(text: string, topics: Topic[]) {
  const n = tnorm(text);
  return topics.map((t) => ({ t, at: Math.min(...matchers(t).map((f) => { const i = f(text, n); return i < 0 ? 1e9 : i; })) })).filter((x) => x.at < 1e9).sort((a, b) => a.at - b.at).map((x) => x.t);
}

// m: 영상 정보, topic: 이 영상을 찾은 판, topics: 열린 판 전체. 여러 작품을 구간으로 소개하면 판마다 하나씩 돌려줌
export function prefilter(m: Meta, topic: Topic, topics: Topic[]): Pre[] {
  const title = m.title || "", desc = m.desc || "", tags = (m.tags || []).join(" , ");
  const hash = (desc.match(/#[^\s#]+/g) || []).join(" ").replace(/#/g, " "); // 설명란 해시태그도 제목과 같은 무게로
  const head = `${title} , ${tags} , ${hash}`, d = secs(m.dur);
  const no = (why: string): Pre[] => [{ keep: false, why }];
  if (m.def === "sd") return no("저화질");
  if (R.patch.test(head)) return no("그래픽 패치, 모드");
  if (R.play.test(title)) return no("게임 플레이, 장난감 영상");
  if (R.custom.test(title)) return no("게임 캐릭터 꾸미기");
  if (d > 40 * 60) return no("40분 넘는 긴 영상");
  if (String(m.cat || "") === "20" && !CAST.test(title + " " + tags + " " + desc.slice(0, 1200))) return no("게임 영상, 캐스팅 이야기 없음");
  const ch = chapters(desc);
  if (ch.length) {
    const out: Pre[] = [];
    for (const c of ch) for (const tp of topicHits(c.label, topics)) if (!out.some((x) => x.tid === tp.id)) out.push({ keep: true, tid: tp.id, t: c.t, label: c.label });
    if (out.length > 1 || out.length && !topicHits(title, topics).some((x) => x.id === out[0].tid)) return out;
  }
  const hits = topicHits(head, topics), tp = hits.find((x) => x.id === topic.id) || hits[0];
  return tp ? [{ keep: true, tid: tp.id }] : no("이 작품 이야기가 아님");
}
