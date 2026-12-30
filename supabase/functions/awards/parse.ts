// 한국어 위키백과 문서에서 "받은 상"만 읽음(후보 지명은 버림). 규칙으로만 읽고 AI를 쓰지 않으므로 없는 상을 만들어 내지 않음
export type Aw = { y: number; n: string; w: string };
const YR = /(19[4-9]\d|20[0-4]\d)/;
const NOM = /\{\{\s*(nom|후보|nominated|노미네이트|탈락|no|미정|pending|sho|진행)\b[^}]*\}\}|노미네이트|후보/i;
const WON = /\{\{\s*(won|수상|win|winner|yes2?|우승|대상)\b[^}]*\}\}/i;
const NOT_AW = /음악\s?방송|음악\s?프로그램|가요\s?프로|뮤직뱅크|인기가요|음악중심|카운트다운|쇼 ?챔피언|더 ?쇼|1위|음반\s?판매|홍보대사/;

const strip = (s: string) => s.replace(/<!--[\s\S]*?-->/g, "").replace(/<ref[^>]*\/>/gi, "").replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, "");
/** 위키 문법을 글자로. 링크는 보이는 글자만 */
export function plain(s: string): string {
  let t = s.replace(/<br\s*\/?>/gi, ", ").replace(/\[\[(?:파일|File|그림|Image):[^\]]*\]\]/gi, "").replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, "$1").replace(/\[\[([^\]]*)\]\]/g, "$1").replace(/\[https?:\S+\s+([^\]]*)\]/g, "$1").replace(/\[https?:\S+\]/g, "");
  for (let i = 0; i < 4; i++) t = t.replace(/\{\{\s*(?:small|작게|작은 글씨|nowrap|강제줄바꿈|center|lang\|\w+|llang\|\w+|굵게|b)\s*\|([^{}]*)\}\}/gi, "$1");
  t = t.replace(/\{\{\s*·\s*\}\}/g, ", ").replace(/\{\{[^{}]*\}\}/g, "").replace(/\{\{[^{}]*\}\}/g, "").replace(/<[^>]+>/g, "").replace(/'{2,}/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&[lg]t;/g, "");
  return t.replace(/\s+/g, " ").replace(/\s+,/g, ",").replace(/^[\s,:\-–—·]+|[\s,:\-–—·]+$/g, "").trim();
}
/** 이름에 "수상"이 든 절만. 하위 절까지 포함, 음악 방송 1위 같은 하위 절은 뺌 */
export function sections(src: string): { head: string; body: string }[] {
  const L = src.split("\n"), out: { head: string; body: string }[] = []; let lv = 0, cur: { head: string; body: string } | null = null, skip = 0;
  for (const l of L) {
    const m = /^(=+)\s*(.*?)\s*\1\s*$/.exec(l);
    if (m) {
      const d = m[1].length, h = plain(m[2]);
      if (cur && d > lv) { if (skip && d > skip) continue; skip = NOT_AW.test(h) || /^후보/.test(h) ? d : 0; if (!skip) cur.body += "\u0001" + h + "\n"; continue; }
      cur = null; skip = 0;
      if (/수상|수훈/.test(h) && !/소감|논란/.test(h)) { cur = { head: h, body: "" }; lv = d; out.push(cur); }
      continue;
    }
    if (cur && !skip) cur.body += l + "\n";
  }
  return out;
}
const splitTop = (s: string, sep: string[]): string[] => {
  const out: string[] = []; let d = 0, st = 0;
  for (let i = 0; i < s.length; i++) {
    const two = s.slice(i, i + 2);
    if (two === "[[" || two === "{{") { d++; i++; continue; }
    if (two === "]]" || two === "}}") { d = Math.max(0, d - 1); i++; continue; }
    if (!d) for (const p of sep) if (s.startsWith(p, i)) { out.push(s.slice(st, i)); i += p.length - 1; st = i + 1; break; }
  }
  out.push(s.slice(st)); return out;
};
type Cell = { t: string; h: boolean };
/** 위키 표를 칸으로. rowspan, colspan을 펼침 */
export function grid(tbl: string): Cell[][] {
  const rows: { raw: string; h: boolean }[][] = [[]];
  for (const l0 of tbl.split("\n")) {
    const l = l0.trim();
    if (/^\{\|/.test(l) || /^\|\}/.test(l) || /^\|\+/.test(l)) continue;
    if (/^\|-/.test(l)) { rows.push([]); continue; }
    const R = rows[rows.length - 1];
    if (l[0] === "!" || l[0] === "|") for (const c of splitTop(l.slice(1), l[0] === "!" ? ["!!", "||"] : ["||"])) R.push({ raw: c, h: l[0] === "!" });
    else if (R.length) R[R.length - 1].raw += "\n" + l0;
  }
  const out: Cell[][] = [], held: Record<number, { n: number; c: Cell }> = {};
  for (const R of rows) {
    if (!R.length) continue;
    const o: Cell[] = []; let c = 0;
    const fill = () => { while (held[c]) { o[c] = held[c].c; if (--held[c].n <= 0) delete held[c]; c++; } };
    for (const x of R) {
      fill();
      const p = splitTop(x.raw, ["|"]); let at = "", v = x.raw;
      if (p.length > 1 && /=|^\s*(rowspan|colspan|scope|style|align|nowrap)/i.test(p[0]) && !/\[\[|\{\{/.test(p[0])) { at = p[0]; v = p.slice(1).join("|"); }
      const n = (k: string) => Math.min(80, Math.max(1, +(new RegExp(k + "\\s*=\\s*[\"']?\\s*(\\d+)", "i").exec(at) || [])[1] || 1)), rs = n("rowspan"), cs = n("colspan"), cell = { t: v, h: x.h };
      for (let k = 0; k < cs; k++) { o[c] = cell; if (rs > 1) held[c] = { n: rs - 1, c: cell }; c++; }
    }
    fill(); out.push(o);
  }
  return out;
}
/** 시상식 이름으로 쓸 수 있는 소제목인지("영화", "국내", "2010년대" 같은 갈래 이름은 아님) */
const evName = (h: string) => { h = h.replace(/\s*\(.*?\)\s*$/, "").trim(); return h && h.length < 40 && !/^(수상|후보|드라마|영화|연극|뮤지컬|예능|방송|TV|텔레비전|음악|가수|배우|연기|국내|해외|국제|한국|대한민국|기타|그 ?외|주요|시상식|영화제|연도|개인|그룹|솔로|단체|공동|훈장|표창|국가|정부|목록|상$|어워즈$|\d{4})/i.test(h) || /(어워즈|어워드|시상식|영화상|영화대상|뮤지컬대상|예술대상|연기대상|연예대상|영화제|대종상|평론가|협회상)/.test(h) && !/^(시상식|영화제|주요|기타|국내|해외)/.test(h) ? h : ""; };
const works = (s: string) => [...s.matchAll(/[《〈「『]([^》〉」』]+)[》〉」』]/g)].map((m) => plain(m[1])).filter(Boolean);
const tidy = (n: string) => n.replace(/\(\s*\)/g, "").replace(/\s+([,)])/g, "$1").replace(/(,\s*)+$/, "").replace(/\s+/g, " ").replace(/^[\s,:\-–—·*]+|[\s,:\-–—·]+$/g, "").trim();
function add(out: Aw[], y: number, n: string, w: string[]) {
  // 날짜만 있고 시상식 이름이 없는 줄(가수 문서의 "11월 13일 제6회 TOP 10")은 뺌
  const md = /^\s*\d{1,2}\s*월\s*\d{1,2}\s*일\s*/; if (md.test(n)) { n = n.replace(md, ""); if (!/어워|시상식|대상|영화상|예술상|디스크|영화제|가요제|awards?/i.test(n)) return; }
  n = n.replace(/\s*\[[^\]]*\]\s*$/, "");
  n = tidy(n.replace(/^[A-Z]?\s*\|\s*/, "").replace(/\s*\|.*$/, "")).replace(/^(\S+) \1(?=[가-힣\s])/, "$1"); if (n.length < 3 || n.length > 90 || !/[가-힣A-Za-z]/.test(n) || NOT_AW.test(n)) return;
  const wk = [...new Set(w.map(tidy).filter((x) => x && x.length < 60 && !/^[-–—]+$/.test(x)))].slice(0, 4).join(" / ");
  if (!out.some((a) => a.y === y && a.n === n && a.w === wk)) out.push({ y, n, w: wk });
}
function fromTable(tbl: string, head: string, out: Aw[], ev0 = "") {
  const G = grid(tbl); let evR = ""; let cy = -1, ce = -1, cc: number[] = [], cw = -1, cr = -1, ok = false;
  for (const R of G) {
    const T = Array.from(R, (c) => (c ? plain(c.t) : ""));
    // 한 칸이 줄 전체를 차지하면 그 아래 줄들의 시상식 이름
    if (R.length > 2 && R.every((c) => c === R[0])) { evR = evName(T[0]); continue; }
    if (R.filter((c) => c && c.h).length >= 2 || (!ok && T.some((t) => /^(연도|연고|년도|해|날짜|시상 ?연도)$/.test(t)))) {
      const i = (re: RegExp) => T.findIndex((t) => re.test(t.replace(/\s/g, "")));
      if (i(/^(연도|연고|년도|해|날짜|시상연도|수상연도|수상년도|시상일|수상일|일자|년)$/) < 0) { ok = false; continue; }
      cy = i(/^(연도|연고|년도|해|날짜|시상연도|수상연도|수상년도|시상일|수상일|일자|년)$/);
      ce = i(/^(시상식|시상식명|시상|주최|행사|행사명|시상식이름|영화제|영화제\/시상식|시상식\/영화제|시상단체|대회|기관|수여기관|시상기관|시상식및영화제)$/);
      cw = i(/작품|노래|곡$/); cr = i(/^(결과|비고\/결과|수상여부|수상결과)$/);
      cc = T.map((t, k) => (/^(부문|수상부문|시상부문|후보부문|상|상이름|상명|내용|항목|분야|수상내역|수상내용|수상명|수상)/.test(t.replace(/\s/g, "")) && k !== ce && k !== cy && k !== cr && k !== cw ? k : -1)).filter((k) => k >= 0);
      ok = ce >= 0 || cc.length > 0; continue;
    }
    if (!ok) continue;
    const y = +(YR.exec(T[cy] || "") || [])[1]; if (!y) continue;
    if (cr >= 0) { const r = (R[cr] || { t: "" }).t; if (!(WON.test(r) || /수상|대상|^\s*won/i.test(plain(r))) || NOM.test(r)) continue; }
    else { if (/후보|노미/.test(head)) { if (!R.some((c) => c && WON.test(c.t))) continue; } if (R.some((c) => c && NOM.test(c.t))) continue; }
    const same = (a: number, b: number) => a >= 0 && b >= 0 && R[a] === R[b];
    const ev = ce >= 0 ? T[ce] || "" : evR || ev0, cat = cc.filter((k) => !same(k, ce)).map((k) => T[k] || "").filter(Boolean).join(" ");
    const wt = cw >= 0 && !same(cw, ce) ? T[cw] || "" : "", q = works(wt);
    // 한 칸에 "* " 목록으로 여러 상이 든 표는 하나씩 나눔
    for (const one of cat.split(/(?:^|\s)\*\s+/).map((x) => x.trim()).filter((x, i, A) => x || A.length === 1)) add(out, y, [ev, one.replace(/[《〈「『][^》〉」』]*[》〉」』]/g, "")].filter(Boolean).join(" "), q.length ? q : wt.split(/,\s*|\s\/\s/));
  }
}
/** 시상식 이름을 작품처럼 《》로 묶은 문서가 있어 괄호를 벗김 */
const unq = (t: string) => t.replace(/[《〈「『]([^》〉」』]*(?:예술대상|연기대상|연예대상|가요대상|예술상|영화상|영화대상|뮤지컬대상|시상식|영화제|가요제|가요대전|디스크|어워즈|어워드|Awards?|Festival|Choice)[^》〉」』]{0,12})[》〉」』]/gi, "$1");
function fromList(body: string, head: string, out: Aw[], ev0 = "", hy0 = 0) {
  let hy = hy0;
  for (const l of body.split("\n")) {
    const m = /^\s*([*:;#]+)\s*(.*)$/.exec(l); if (!m) { const h = /^\s*'''?\s*(19[4-9]\d|20[0-4]\d)\s*년?\s*'''?\s*$/.exec(l); if (h) hy = +h[1]; continue; }
    const raw = m[2], t = unq(plain(raw)); if (!t) continue;
    const only = /^(19[4-9]\d|20[0-4]\d)\s*년?\s*:?$/.exec(t); if (only) { hy = +only[1]; continue; }
    if (NOM.test(raw) || (/후보|노미/.test(head) && !WON.test(raw) && !/수상/.test(t))) continue;
    // 연도는 줄 맨 앞, 아니면 괄호 안, 아니면 바로 위 연도 줄
    const a = /^\(?((?:19[4-9]\d|20[0-4]\d))\)?\s*(?:년도?)?\.?\s*(?:\d{1,2}\s*월)?\s*(?:\d{1,2}\s*일)?/.exec(t), b = /\(\s*((?:19[4-9]\d|20[0-4]\d))\s*년?[^)]*\)/.exec(t);
    const y = a ? +a[1] : b ? +b[1] : m[1].length > 1 || hy ? hy : 0; if (!y) continue;
    const w = works(t); let n = a ? t.slice(a[0].length) : b ? t.replace(b[0], "") : t;
    n = n.replace(/\(\s*[《〈「『].*?[》〉」』]\s*\)/g, "").replace(/[《〈「『][^》〉」』]*[》〉」』]/g, "").replace(/(\s*,\s*)+/g, ", ").replace(/,\s*$/, "").replace(/\s+수상\s*$/, "");
    if (!/상|훈장|표창|대회|어워|award|명예|prize|인$|1위|입상|선정|스타/i.test(n)) continue;
    add(out, y, ev0 && !n.includes(ev0.slice(0, 3)) ? ev0 + " " + n : n, w);
  }
}
/** 문서 하나에서 받은 상. whole이면 수상 목록 전용 문서라 전체를 읽음 */
export function parseAwards(src0: string, whole = false): Aw[] {
  const src = strip(src0), out: Aw[] = [], S = whole ? [{ head: /'''[^'\n]*후보/.test(src) ? "수상 및 후보" : "수상", body: src }] : sections(src);
  for (const s of S) {
    let rest = "", buf = "", d = 0, ev = "", hy = 0; const head = s.head;
    const flush = () => { fromList(rest, head, out, ev, hy); rest = ""; };
    for (const l0 of s.body.split("\n")) {
      const m = /^(=+)\s*(.*?)\s*\1\s*$/.exec(l0), l = m ? "\u0001" + plain(m[2]) : l0;
      if (l[0] === "\u0001" && !d) { flush(); ev = evName(l.slice(1)); hy = +(/^((?:19|20)\d\d)\s*년?$/.exec(l.slice(1).trim()) || [])[1] || 0; continue; }
      if (/^\s*:*\{\|/.test(l)) d++;
      if (d) buf += l + "\n"; else rest += l + "\n";
      if (d && /^\s*\|\}/.test(l) && --d === 0) { fromTable(buf, head, out, ev); buf = ""; }
    }
    if (buf) fromTable(buf, head, out, ev);
    flush();
  }
  return out.sort((a, b) => b.y - a.y);
}
/** 수상 목록이 따로 있는 문서 이름. 본인 이름이 든 문서만(방탄소년단의 수상 목록 같은 그룹 문서는 뺌)({{본문|이병헌의 수상 및 후보 목록}}) */
export function subPages(src: string, name = ""): string[] {
  return [...new Set(sections(src).flatMap((s) => [...s.body.matchAll(/\{\{\s*(?:본문|참고|주 문서|main|더 보기|상세|상세 내용)\s*\|([^{}]+)\}\}/gi)].flatMap((m) => m[1].split("|"))).map((x) => x.split("#")[0].trim()).filter((x) => /수상/.test(x) && !/=/.test(x) && x.replace(/\s/g, "").includes(name.replace(/\s/g, ""))))].slice(0, 2);
}
/** 이름만 같은 문서가 아닌지: 태어난 해와 배우 분류가 맞아야 함(위키데이터로 이어지지 않은 사람에게만 씀) */
export const isActor = (src: string, birth: number) => !!birth && new RegExp(`\\[\\[분류:\\s*${birth}년 (출생|태어남)`).test(src) && /\[\[분류:[^\]]*배우/.test(src);

// 뉴욕(1회 1935년)과 LA(1회 1975년) 비평가협회상은 12월에 발표하고 이듬해 1월에 시상해, 위키백과가 이듬해로 적기도 함. 회차로 셈한 발표 연도보다 딱 한 해 늦을 때만 발표 연도로(12/30 전도연)
// 오래된 줄은 회차가 틀리게 적힌 것이 있어(마더, 제35회) 2024년부터만
export function announced(a: Aw): Aw {
  const m = /^제\s*(\d+)회\s*(?:미국\s*)?(뉴욕|로스앤젤레스|LA)\s*영화\s*비평가\s*협회/.exec(a.n); if (!m || a.y < 2024) return a;
  const y = +m[1] + (m[2] === "뉴욕" ? 1934 : 1974); return a.y === y + 1 ? { ...a, y } : a;
}
