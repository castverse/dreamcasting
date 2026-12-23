// 근거로 쓰는 매체(12/12 David: 공신력 있는 언론사와 정부 기관). 여기에 없는 매체(블로그, 위키, 받아쓰기 매체)는 기사로 세지 않음
// 주소의 끝부분이 같으면 같은 매체. 이름은 MSN처럼 다른 곳에 실린 기사의 원래 매체를 알아볼 때 씀
export const OUTLETS: Record<string, string[]> = {
  "yna.co.kr": ["연합뉴스"], "yonhapnewstv.co.kr": ["연합뉴스TV"], "newsis.com": ["뉴시스"], "news1.kr": ["뉴스1"], "newspim.com": ["뉴스핌"],
  "chosun.com": ["조선일보"], "biz.chosun.com": ["조선비즈"], "sportschosun.com": ["스포츠조선"], "joongang.co.kr": ["중앙일보"], "isplus.com": ["일간스포츠"], "donga.com": ["동아일보"], "sports.donga.com": ["스포츠동아"],
  "khan.co.kr": ["경향신문"], "sports.khan.co.kr": ["스포츠경향"], "hani.co.kr": ["한겨레"], "hankookilbo.com": ["한국일보"], "seoul.co.kr": ["서울신문"], "segye.com": ["세계일보"], "sportsworldi.com": ["스포츠월드"], "kmib.co.kr": ["국민일보"], "munhwa.com": ["문화일보"],
  "mk.co.kr": ["매일경제", "매경"], "hankyung.com": ["한국경제", "한경"], "tenasia.co.kr": ["텐아시아"], "sedaily.com": ["서울경제"], "mt.co.kr": ["머니투데이"], "starnewskorea.com": ["스타뉴스"], "edaily.co.kr": ["이데일리"], "fnnews.com": ["파이낸셜뉴스"], "heraldcorp.com": ["헤럴드경제"], "heraldpop.com": ["헤럴드POP", "헤럴드팝"], "asiae.co.kr": ["아시아경제"], "ajunews.com": ["아주경제"], "etoday.co.kr": ["이투데이"], "etnews.com": ["전자신문"],
  "kbs.co.kr": ["KBS"], "imbc.com": ["MBC", "iMBC 연예", "iMBC연예", "iMBC"], "sbs.co.kr": ["SBS", "SBS 연예뉴스"], "jtbc.co.kr": ["JTBC"], "ytn.co.kr": ["YTN", "YTN star"], "mbn.co.kr": ["MBN"], "tvchosun.com": ["TV조선"], "ichannela.com": ["채널A"],
  "osen.co.kr": ["OSEN", "오센"], "newsen.com": ["뉴스엔"], "xportsnews.com": ["엑스포츠뉴스"], "mydaily.co.kr": ["마이데일리"], "sportsseoul.com": ["스포츠서울"], "joynews24.com": ["조이뉴스24"], "inews24.com": ["아이뉴스24"], "tvdaily.co.kr": ["티브이데일리", "TV데일리"], "tf.co.kr": ["더팩트"], "spotvnews.co.kr": ["스포티비뉴스", "SPOTV NEWS"], "nocutnews.co.kr": ["노컷뉴스"], "dispatch.co.kr": ["디스패치"], "tvreport.co.kr": ["TV리포트"], "bntnews.co.kr": ["bnt뉴스", "bntnews"], "cine21.com": ["씨네21"], "sisain.co.kr": ["시사IN"], "ohmynews.com": ["오마이뉴스"],
  "variety.com": ["Variety"], "hollywoodreporter.com": ["The Hollywood Reporter"], "deadline.com": ["Deadline"], "reuters.com": ["Reuters"], "apnews.com": ["AP News"], "bbc.com": ["BBC"], "bbc.co.uk": [],
  "koreatimes.co.kr": ["The Korea Times"], "koreaherald.com": ["The Korea Herald"], "natalie.mu": ["ナタリー"], "oricon.co.jp": ["ORICON NEWS"], "eiga.com": ["映画.com"],
};
// 공식 발표 자리: 한 곳만으로도 확인된 것으로 봄(정부, 공공 기관, 플랫폼과 방송사의 공식 보도 자리)
export const OFFICIAL = ["go.kr", "kofic.or.kr", "kobis.or.kr", "kocca.kr", "korea.kr", "blog.youtube", "about.netflix.com", "oscars.org", "emmys.com", "television.academy", "baeksangawards.co.kr"];
const under = (h: string, d: string) => h === d || h.endsWith("." + d);
const NAME = new Map<string, string>();
const key = (s: string) => s.toLowerCase().replace(/[^가-힣a-z0-9぀-ヿ一-鿿]/g, "");
for (const [d, ns] of Object.entries(OUTLETS)) for (const n of ns) NAME.set(key(n), d);
export function hostOf(u: string) { try { return new URL(u).hostname.replace(/^(www|m|mobile|n|news)\./, ""); } catch (_) { return ""; } }
// 가장 긴(자세한) 주소를 먼저: sports.donga.com은 스포츠동아, donga.com은 동아일보
const DS = Object.keys(OUTLETS).sort((a, b) => b.length - a.length);
export function outletOf(url: string, source: string): { id: string; tier: "official" | "press" } | null {
  const h = hostOf(url); let full = ""; try { full = new URL(url).hostname; } catch (_) { /* */ }
  const o = OFFICIAL.find((d) => under(full, d)); if (o) return { id: o, tier: "official" };
  const d = DS.find((x) => under(full, x)); if (d) return { id: d, tier: "press" };
  if (/(^|\.)(msn\.com|news\.google\.com)$/.test(full) || h === "google.com") { const n = NAME.get(key(source.replace(/\s+on\s+MSN$/i, ""))); if (n) return { id: n, tier: "press" }; }
  return null;
}
