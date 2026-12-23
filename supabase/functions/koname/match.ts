// 한글 이름이 로마자 이름과 소리가 맞는지 확인(12/23). 표기법이 섞여 있어(Sook-hee, Suk-hui) 음절마다 가능한 로마자를 모두 허용
const L = ["g|k", "kk|gg|k|g", "n", "d|t", "dd|tt|d|t", "r|l|n", "m", "b|p", "bb|pp|b|p", "sh|s", "ss|s", "", "j|ch|z", "jj|j|tch|ch", "ch|c|tch", "k|c|q", "th|t", "ph|p|f", "h"];
const V = ["ah|a", "ae|ai|ay|e|a", "ya|ia", "yae|ye", "eo|uh|u|o|e|au", "e|eh|ae", "yeo|you|yu|yo|yeu|ye|eo|eu", "yeh|ye|yae|ae|ea|e|ie", "oh|o", "wa|oa|ua", "wae|oae|wai|ae", "oe|oi|we|wei|oy|ue", "yoh|yo|io|o", "oo|ou|u|wu|woo", "weo|wo|ueo|uo|won|o", "we|ue", "wi|ui|wee|wy|we", "yoo|you|yu|ue|oo|u", "eu|u|oo|e|ue", "eui|ui|ee|i|e|yi|ey", "ee|ie|yi|ea|i|y"];
const T = ["", "k|g|ck|c", "k|g", "k", "n", "n", "n", "t|d", "ll|l|r", "k|g", "m", "l|p", "l", "l", "l|p", "l", "m", "p|b", "p", "t|s|d", "t|s", "ng", "t|j|d", "t|ch", "k", "t", "p", "h|"];
const SUR: Record<string, string> = { 이: "lee|yi|rhee|ri|rie|li|i|yee", 리: "lee|ri|rhee|li", 박: "park|pak|bak|bark|pahk", 최: "choi|choe|choy", 임: "lim|im|rim|yim|leem", 노: "noh|no|roh|ro", 유: "yoo|yu|you|ryu|ryoo", 류: "ryu|ryoo|yoo|yu|ryoo|lyu", 양: "yang|ryang", 나: "na|ra|rha|nah", 우: "woo|wu|u", 허: "heo|hur|huh|her|heoh", 백: "baek|paik|back|baik|paek|beak", 서: "seo|suh|seoh|su", 차: "cha", 채: "chae", 조: "jo|cho|joe", 구: "goo|koo|ku|gu", 연: "yeon|youn|yun", 윤: "yoon|yun|youn", 문: "moon|mun", 주: "joo|ju|chu|choo", 추: "choo|chu", 염: "yeom|yum|youm", 엄: "eom|um|uhm|eum", 오: "oh|o", 옥: "ok|ock|oak", 원: "won|weon", 신: "shin|sin", 심: "shim|sim", 석: "seok|suk|sok", 성: "seong|sung", 송: "song", 손: "son|sohn", 한: "han|hahn", 황: "hwang|whang", 독고: "dokgo|dokko|dokgoh", 남궁: "namgung|namgoong|namkoong|namkung|namgoong", 선우: "sunwoo|seonwoo", 황보: "hwangbo", 제갈: "jegal|jekal", 사공: "sagong", 서문: "seomoon|seomun" };
const syl = (c: string) => { const n = c.charCodeAt(0) - 0xac00; return n < 0 || n > 11171 ? null : `(?:${L[Math.floor(n / 588)]})(?:${V[Math.floor((n % 588) / 28)]})(?:${T[n % 28]})`; };
const rx = (s: string) => { let o = ""; for (const c of s) { const r = syl(c); if (!r) return null; o += r; } return o; };
const eng = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "");
/** 성이 확실히 하나로 정해지는 로마자 성만 */
const SURKO: Record<string, string> = { kim: "김", nam: "남", park: "박", pak: "박", lee: "이", yi: "이", choi: "최", choe: "최", kang: "강", gang: "강", han: "한", oh: "오", song: "송", son: "손", hong: "홍", hwang: "황", moon: "문", mun: "문", bae: "배", baek: "백", seo: "서", suh: "서", jang: "장", yoon: "윤", yun: "윤", ahn: "안", an: "안", shin: "신", cha: "차", min: "민", kwon: "권", gwon: "권", ha: "하", ma: "마", heo: "허", hur: "허", woo: "우", yang: "양", kwak: "곽", gwak: "곽", ko: "고", go: "고", koo: "구", goo: "구", gu: "구", ku: "구", jin: "진", ji: "지", eom: "엄", won: "원", ryu: "류", shim: "심", sim: "심", noh: "노", chae: "채", bang: "방", pyo: "표", tak: "탁", gil: "길", kil: "길", seok: "석", byun: "변", byeon: "변", ham: "함", bong: "봉", wang: "왕", maeng: "맹", na: "나", do: "도", geum: "금", jeong: "정", chu: "추" };
const KOSUR = new Set(Object.values(SURKO));
// 정규식을 만드는 값이 비싸서(함수의 계산 한도 2초) 한 번 만든 것은 다시 씀
const memo = new Map<string, RegExp | null>();
const re = (k: string, make: () => string | null) => { let r = memo.get(k); if (r === undefined) { const x = make(); r = x === null ? null : new RegExp(`^(?:${x})$`); if (memo.size > 20000) memo.clear(); memo.set(k, r); } return r; };
const tone = (ko: string, e: string) => !!re(ko, () => rx(ko))?.test(e);
const SUR1 = new Set(Object.keys(SUR).concat([...KOSUR]));
/** 이 로마자 첫 낱말이 될 수 있는 한글 성 */
export const surOf = (w: string) => { const e = eng(w); return [...SUR1].filter((s) => (SUR[s] ? SUR[s].split("|").includes(e) : false) || tone(s, e)); };
export function soundFull(ko: string, en: string) { // 성과 이름이 모두 있는 한글이 로마자 전체와 맞는가
  const e = eng(en); if (!e) return false;
  if (tone(ko, e)) return true;
  for (const n of [2, 1]) { const s = SUR[ko.slice(0, n)]; if (s && ko.length > n && re("+" + ko, () => { const r = rx(ko.slice(n)); return r === null ? null : `(?:${s})(?:${r})`; })?.test(e)) return true; }
  return false;
}
export const parts = (ch: string) => ch.replace(/\(.*?\)|\[|\]/g, " ").replace(/["“”].*?["“”]/g, " ").split(/\s*[\/&,]\s*/).map((x) => x.trim()).filter((x) => /[A-Za-z]/.test(x));
const JOB = /\b(detective|officer|captain|chief|king|queen|prince|princess|lady|lord|mr|mrs|ms|miss|dr|doctor|professor|teacher|manager|director|president|chairman|ceo|reporter|prosecutor|lawyer|attorney|judge|nurse|sergeant|general|mother|father|wife|husband|son|daughter|sister|brother|uncle|aunt|man|woman|boy|girl|young|old|little|the|of|and|police|agent|secretary|student|maid|servant|eunuch|court|minister|friend|boss|owner|employee|staff|team|leader|head|madam|grandmother|grandfather|monk|shaman|assistant|senior|junior|no|number|child|adult|teen|teenage|ghost|gangster|thug|host|guest|section|deputy|assemblyman|congressman|inspector|commander|soldier|guard|driver|killer)\b/i;
/** 한국 사람 이름 모양의 로마자인가: 낱말 1~3개, 뜻 있는 영어 낱말이 없고 소유격이 아님 */
export const nameLike = (p: string) => /^[A-Za-z][A-Za-z.\-' ]*$/.test(p) && !/'s\b/.test(p) && !JOB.test(p) && p.split(/\s+/).length <= 3;
/** 후보 한글 낱말들 가운데 이 로마자 이름과 맞는 것. 성이 빠진 후보면 성이 하나로 정해질 때만 붙임 */
export function pick(p: string, toks: string[]): string {
  const w = p.split(/\s+/), s = w.length > 1 ? eng(w[0]) : "", given = w.length > 1 ? w.slice(1).join("") : p;
  const full = new Set<string>(), part = new Set<string>();
  for (const t of toks) {
    if (t.length < 2 || t.length > 5) continue;
    if (soundFull(t, p)) { full.add(t); continue; }
    if (s && SURKO[s] && t.length <= 3 && tone(t, eng(given))) part.add(SURKO[s] + t);
    if (!s && t.length >= 3) { const g = t.slice(1); if (g.length >= 2 && (SUR[t[0]] !== undefined || KOSUR.has(t[0])) && tone(g, eng(p))) part.add(g); }
  }
  if (full.size) return full.size === 1 ? [...full][0] : "";
  return part.size === 1 ? [...part][0] : "";
}
/** 위키 문서를 글줄로: 링크는 보이는 글자만, 틀과 표시는 지움 */
export const plain = (t: string) => t.replace(/<ref[^>]*\/>/g, "").replace(/<ref[\s\S]*?<\/ref>/g, "").replace(/<!--[\s\S]*?-->/g, "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/'{2,}/g, "");
/** AI가 적은 한글이 로마자와 소리가 맞는가. 한국 이름 모양(성과 이름, 또는 붙임표)일 때만 따지고, 나머지는 통과 */
export function soundsOk(ch: string, ko: string) {
  const t = ko.match(/[가-힣]+/g) || [];
  return parts(ch).filter((p) => nameLike(p) && (/^[A-Za-z]+ [A-Za-z]+([- ][A-Za-z]+)?$/.test(p) ? SURKO[eng(p.split(/\s+/)[0])] !== undefined : /-/.test(p))).every((p) => t.some((x) => soundFull(x, p) || !!pick(p, [x])));
}
