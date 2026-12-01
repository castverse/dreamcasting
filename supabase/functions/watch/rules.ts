// 바깥 화제 후보 판정 규칙(12/1 David 피드백). 설명: docs/watch-rules.md, 판정 예시: watch_label 테이블
// 남기는 것: 실제 배우가 나오는 콘텐츠로 작품과 이어지는 것
//   fan_cast(작품 인물을 실제 배우와 맞춰 보기), rumor(실사화 촬영, 캐스팅 루머),
//   synchro(원작과 실사 비교, 싱크로 품평), roundup(여러 작품 소개 영상은 그 작품 구간으로)
// 거르는 것: 배우 연기 편집 영상(12/1 결정, 무단 업로드 우려), 그래픽 패치, 게임 플레이와 방송, 캐릭터 꾸미기, 밈, 배우 없는 AI 실사화와 팬메이드 컨셉 예고편,
//   해설 위주 긴 영상, 저화질, 작품과 관련 없는 배우 영상, 다른 작품 영상
export type Meta = { id: string; title: string; ch?: string; cat?: string; tags?: string[]; desc?: string; dur?: string; def?: string; views?: string | number };
export type Topic = { id: string; title: string; wt: string };
export type Names = { ko: string[]; en: string[] };
export type Verdict = { keep: boolean; kind?: string; why?: string; tid?: string; t?: number; actors?: string[] };

const low = (s: string) => s.toLowerCase();
export const tnorm = (s: string) => low(s).replace(/grand\s*theft\s*auto/g, "gta").replace(/\bvi\b/g, "6").replace(/[\s:\u00b7\-\u2013\u2014'".,!?()\[\]|#《》『』「」<>]/g, "");
export function secs(d?: string) { const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(d || ""); return m ? (+(m[1] || 0)) * 3600 + (+(m[2] || 0)) * 60 + (+(m[3] || 0)) : 0; }

const R = {
  patch: /실사화?\s*패치|그래픽\s*(모드|패치)|realistic\s*(graphics|mod|patch)|photo\s*realistic|ultra\s*realistic|reshade|ray\s*tracing|rtx\s*\d{4}|unreal\s*engine|\bmod(s|ded)?\b/i,
  play: /gameplay|playthrough|playtrough|walkthrough|full\s*game|let'?s\s*play|lets\s*play|\bpart\s*\d+|\bep(isode)?\.?\s*\d+|#\d+\b|stream|live\s*now|\bday\s*\d+|speedrun|mission|플레이|공략|방송|생방|챕터\s*\d|출시\s*\d+일차|\bnpc|police\s*chase|rampage|easter\s*egg/i,
  custom: /outfit|recreat|how\s*to\s*make|character\s*creat|customi[sz]|커마|커스터마이징|꾸미기|코디|look\s*like\s*.*\bin\s*gta/i,
  meme: /meme|literally\s*me|literallyme|relatable|\bjoke\b|shitpost|sigma|\bmog|밈\b|웃긴|짤/i,
  ai: /\b(ai|a\.i\.)\b|인공지능|생성형|sora|veo|kling|runway|midjourney|hailuo|pika|seedance|nano\s*banana/i,
  concept: /what\s*if|imagine|fan[\s-]*made|concept\s*(trailer|video)|made\s*by\s*@|\bremake\b|팬\s*메이드|만약에|상상/i,
  talk: /news|analy[sz]e|analysis|critique|explained|theor(y|ies)|reaction|review|podcast|breakdown|뉴스|해설|분석|리뷰|반응|소식|정리/i,
  edit: /\bedit\b|edits|vibes|feels\s*like|cinematic|\bx\s*(gta|the)|as\s+(jason|lucia)|편집|느낌/i,
  fancast: /fan[\s-]*cast|fancast|dream[\s-]*cast|who\s*should\s*play|\bsees\b|\bsaw\b|thought|looks?\s*like|reminds|resembl|look-?alike|doppelg|캐스팅|가상\s*캐스팅|닮은|닮았|어울리|맡는다면|맡으면/i,
  rumor: /rumou?r|reportedly|might\s*be\s*coming|is\s*coming|coming\s*soon|곧\s*나온|being\s*made|in\s*production|filming|leak|in\s*talks|officially\s*cast|confirmed|루머|촬영|제작\s*(중|확정)|캐스팅\s*(확정|논의|물망)|출연\s*(확정|논의)/i,
  live: /live[\s-]*action|실사|real[\s-]*life|movie|film|영화|드라마/i,
  synchro: /싱크로|비교|comparison|side\s*by\s*side|원작.{0,12}실사|실사.{0,12}(만화|웹툰|원작)|(만화|웹툰).{0,12}실사|vs\.?\s*실사/i,
  roundup: /총정리|라인업|기대작\s*\d+\s*편|\d+\s*편\s*(소개|추천|총정리)|모아\s*봤|top\s*\d+|\d+\s*(movies|shows|series)\s*(to|you)|이번\s*달|\d+월\s*(신작|드라마|영화)/i,
};

function actorsIn(text: string, names: Names, extra: string[]) {
  const lt = " " + low(text).replace(/[#_]/g, " ").replace(/\s+/g, " ") + " ", flat = low(text).replace(/[\s#_]/g, "");
  const out = new Set<string>();
  for (const n of [...names.en, ...extra]) { if (n.length >= 7 && (lt.includes(" " + n + " ") || flat.includes(n.replace(/\s+/g, "")) && n.includes(" "))) out.add(n); }
  for (const n of names.ko) { if (n.length >= 3 && text.includes(n)) out.add(n); }
  return [...out];
}

// 설명란 챕터: "02:32 푸른길" 같은 줄
export function chapters(desc: string) {
  const out: { t: number; label: string }[] = [];
  for (const line of desc.split(/\n/)) {
    const m = /^\s*(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\s*[-–:|]?\s*(.+)$/.exec(line);
    if (m) out.push({ t: (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]), label: m[4].trim() });
  }
  return out.length >= 3 ? out : [];
}

export function topicKeys(t: Topic) {
  const k = new Set<string>();
  for (const s of [t.title, t.wt, ...t.title.split(/[:：]/), ...t.wt.split(/[:：]/)]) { const n = tnorm(s); if (n.length >= 2) k.add(n); }
  return [...k];
}
function topicHits(text: string, topics: Topic[]) {
  const n = tnorm(text);
  return topics.filter((t) => topicKeys(t).some((kk) => n.includes(kk)));
}
// 제목 맨 앞에 나온 작품(《》 『』 안 첫 작품, 없으면 제목에서 가장 먼저 나오는 판)
function leadTopic(title: string, topics: Topic[]) {
  const m = /[《『「<]([^》』」>]{2,40})[》』」>]/.exec(title);
  if (m) { const h = topicHits(m[1], topics); if (h.length) return h[0]; }
  const n = tnorm(title); let best: Topic | undefined, pos = 1e9;
  for (const t of topics) for (const kk of topicKeys(t)) { const i = n.indexOf(kk); if (i >= 0 && i < pos) { pos = i; best = t; } }
  return best;
}

// m: 영상 정보, topic: 이 영상을 찾은 판, topics: 열린 판 전체, extra: 운영자 검색어에서 뽑은 사람 이름
export function judge(m: Meta, topic: Topic, topics: Topic[], names: Names, extra: string[] = []): Verdict[] {
  const title = m.title || "", desc = m.desc || "", tags = (m.tags || []).join(" ");
  const hash = (desc.match(/#[^\s#]+/g) || []).join(" "); // 설명란 해시태그도 제목과 같은 무게로
  const head = `${title} ${tags} ${hash}`, all = `${title} ${tags} ${desc.slice(0, 1200)}`;
  const d = secs(m.dur), cat = String(m.cat || "");
  const no = (why: string): Verdict[] => [{ keep: false, why }];

  if (m.def === "sd") return no("저화질");
  if (R.patch.test(head)) return no("그래픽 패치, 모드");
  if (d > 40 * 60) return no("긴 방송, 플레이 영상");

  // 여러 작품을 소개하는 영상: 판마다 그 구간으로 나눠서
  const ch = chapters(desc);
  const multi = topicHits(title + " " + desc.slice(0, 600), topics).length >= 2 || R.roundup.test(title);
  if (ch.length && multi) {
    const out: Verdict[] = [];
    for (const c of ch) for (const tp of topicHits(c.label, topics)) {
      if (!out.some((x) => x.tid === tp.id)) out.push({ keep: true, kind: "roundup", tid: tp.id, t: c.t });
    }
    return out.length ? out : no("여러 작품 영상인데 이 판 구간이 없음");
  }
  if (multi) { // 구간 표시가 없으면 제목 맨 앞 작품만(영상 첫머리가 그 작품)
    const lt = leadTopic(title, topics);
    return lt ? [{ keep: true, kind: "roundup", tid: lt.id, t: 0 }] : no("여러 작품 영상, 작품별 구간 없음");
  }

  // 이 판과 이어지는지: 제목이나 태그에 작품 이름. 다른 판 이름만 있으면 그 판으로
  const hits = topicHits(head, topics);
  const tp = hits.find((x) => x.id === topic.id) || hits[0];
  if (!tp) return no("작품 이름이 제목, 태그에 없음");

  if (R.custom.test(all)) return no("게임 캐릭터 꾸미기");
  if (R.meme.test(all)) return no("밈, 농담 영상");
  if (R.play.test(title)) return no("게임 플레이, 방송");

  const actors = actorsIn(all, names, extra);
  const aiOrConcept = R.ai.test(all) || R.concept.test(all);

  if (actors.length && R.synchro.test(all)) return [{ keep: true, kind: "synchro", tid: tp.id, actors }];
  if (aiOrConcept) return no(actors.length ? "AI, 팬메이드 컨셉 영상" : "실제 배우 없는 AI, 팬메이드 실사화");
  if (R.rumor.test(all) && R.live.test(all)) return [{ keep: true, kind: "rumor", tid: tp.id, actors }];
  if (d > 5 * 60 && R.talk.test(all)) return no("해설, 리뷰 위주 영상");
  if (actors.length && R.fancast.test(all)) return [{ keep: true, kind: "fan_cast", tid: tp.id, actors }];
  // 12/1 David 결정: 배우 연기 편집 영상은 원 영상 무단 업로드일 수 있어 받지 않음
  if (actors.length && R.edit.test(all) && ["1", "24", "17", "23"].includes(cat)) return no("배우 연기 편집 영상(받지 않음)");
  if (cat === "20") return no(actors.length ? "게임 플레이(배우 이름만 언급)" : "게임 플레이, 실제 배우 없음");
  return no(actors.length ? "배우는 나오지만 작품과 이어지는 장면이 아님" : "실제 배우가 나오지 않음");
}
