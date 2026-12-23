// 로마자(개정 로마자 표기와 흔한 관용 표기) 한국 이름을 한글로 바꿈. 전체가 읽히지 않으면 null
const SUR: Record<string, string> = { kim: "김", gim: "김", lee: "이", yi: "이", rhee: "이", park: "박", bak: "박", pak: "박", choi: "최", choe: "최", jung: "정", chung: "정", jeong: "정", kang: "강", gang: "강", cho: "조", jo: "조", yoon: "윤", yun: "윤", jang: "장", chang: "장", lim: "임", im: "임", han: "한", oh: "오", o: "오", seo: "서", suh: "서", shin: "신", sin: "신", kwon: "권", gwon: "권", hwang: "황", ahn: "안", an: "안", song: "송", yoo: "유", yu: "유", ryu: "류", hong: "홍", jeon: "전", jun: "전", chun: "천", cheon: "천", ko: "고", go: "고", moon: "문", mun: "문", son: "손", bae: "배", baek: "백", paik: "백", heo: "허", huh: "허", nam: "남", noh: "노", no: "노", roh: "노", ha: "하", kwak: "곽", gwak: "곽", seong: "성", sung: "성", cha: "차", joo: "주", ju: "주", woo: "우", u: "우", min: "민", byeon: "변", byun: "변", na: "나", ra: "라", eom: "엄", um: "엄", eum: "음", ki: "기", gi: "기", gu: "구", koo: "구", ku: "구", yang: "양", do: "도", ma: "마", wang: "왕", hyun: "현", hyeon: "현", tak: "탁", ji: "지", ok: "옥", jin: "진", yeo: "여", in: "인", ri: "리", gye: "계", bu: "부", pyo: "표", seol: "설", sol: "설", maeng: "맹", myung: "명", myeong: "명", chae: "채", cheong: "청", gong: "공", kong: "공", ban: "반", sa: "사", yeom: "염", yum: "염", bang: "방", pyeon: "편", ham: "함", kook: "국", guk: "국", ryeo: "려", hur: "허", shim: "심", sim: "심", choo: "추", chu: "추", jae: "재", gil: "길", kil: "길", pyun: "편", tae: "태", eun: "은", jegal: "제갈", namgoong: "남궁", namgung: "남궁", hwangbo: "황보", seonwoo: "선우", sunwoo: "선우" };
const ALIAS: [RegExp, string][] = [[/ah(?![aeiouyw])/g, "a"], [/woo/g, "u"], [/wook/g, "uk"], [/oo/g, "u"], [/hee/g, "hui"], [/ee/g, "i"], [/jung/g, "jeong"], [/sung/g, "seong"], [/chul/g, "cheol"], [/young/g, "yeong"], [/yung/g, "yeong"], [/hyun/g, "hyeon"], [/hyuk/g, "hyeok"], [/joon/g, "jun"], [/sook/g, "suk"], [/yoon/g, "yun"], [/shi/g, "si"], [/kyu/g, "gyu"], [/kyung/g, "gyeong"], [/sun(?!g)/g, "seon"], [/eon(?=$)/g, "eon"]];
const INI: [string, number][] = [["kk", 1], ["tt", 4], ["pp", 8], ["ss", 10], ["jj", 13], ["ch", 14], ["g", 0], ["k", 15], ["n", 2], ["d", 3], ["t", 16], ["r", 5], ["l", 5], ["m", 6], ["b", 7], ["p", 17], ["s", 9], ["j", 12], ["h", 18], ["", 11]];
const VOW: [string, number][] = [["yi", 20], ["yae", 3], ["yeo", 6], ["wae", 10], ["ae", 1], ["ya", 2], ["eo", 4], ["ye", 7], ["wa", 9], ["oe", 11], ["yo", 12], ["wo", 14], ["we", 15], ["wi", 16], ["yu", 17], ["eu", 18], ["ui", 19], ["a", 0], ["e", 5], ["o", 8], ["u", 13], ["i", 20]];
const FIN: [string, number][] = [["ng", 21], ["k", 1], ["g", 1], ["n", 4], ["t", 19], ["l", 8], ["m", 16], ["p", 17], ["b", 17], ["", 0]];
function part(s: string): string | null {
  // 앞에서부터 음절을 읽되, 다음 음절이 읽히는 경우만 받아들임(백트래킹)
  if (!s) return "";
  for (const [i, ii] of INI) {
    if (!s.startsWith(i)) continue;
    const r1 = s.slice(i.length);
    for (const [v, vi] of VOW) {
      if (!r1.startsWith(v)) continue;
      const r2 = r1.slice(v.length);
      for (const [f, fi] of FIN) {
        if (!r2.startsWith(f)) continue;
        const rest = part(r2.slice(f.length));
        if (rest !== null) return String.fromCharCode(0xac00 + (ii * 21 + vi) * 28 + fi) + rest;
      }
    }
  }
  return null;
}
export function rr(name: string): string | null {
  const w = name.trim().toLowerCase().replace(/[^a-z\s-]/g, "").split(/\s+/).filter(Boolean);
  if (w.length < 2 || w.length > 3) return null;
  const sur = SUR[w[0]]; if (!sur) return null;
  let given = "";
  for (const raw of w.slice(1).join("-").split("-")) {
    let p = raw.replace(/^k(?!k)/, "g"); for (const [re, to] of ALIAS) p = p.replace(re, to);
    const h = part(p); if (h === null || !h) return null; given += h;
  }
  if (given.length < 1 || given.length > 3) return null;
  return sur + given;
}

// 12/5: 일본어 로마자(헵번식) 이름을 한글(외래어 표기법)로. 예: Hideki Noguchi -> 히데키 노구치. 읽히지 않으면 null
const JV: Record<string, string> = { a: "ㅏ", i: "ㅣ", u: "ㅜ", e: "ㅔ", o: "ㅗ" };
const JC: [string, string, string][] = [ // 로마자 자음, 낱말 첫소리, 가운데 소리
  ["ky", "ㄱ", "ㅋ"], ["gy", "ㄱ", "ㄱ"], ["sh", "ㅅ", "ㅅ"], ["ch", "ㅈ", "ㅊ"], ["ts", "ㅆ", "ㅆ"], ["ny", "ㄴ", "ㄴ"], ["hy", "ㅎ", "ㅎ"], ["my", "ㅁ", "ㅁ"], ["ry", "ㄹ", "ㄹ"], ["by", "ㅂ", "ㅂ"], ["py", "ㅍ", "ㅍ"], ["j", "ㅈ", "ㅈ"],
  ["k", "ㄱ", "ㅋ"], ["g", "ㄱ", "ㄱ"], ["s", "ㅅ", "ㅅ"], ["z", "ㅈ", "ㅈ"], ["t", "ㄷ", "ㅌ"], ["d", "ㄷ", "ㄷ"], ["n", "ㄴ", "ㄴ"], ["h", "ㅎ", "ㅎ"], ["f", "ㅎ", "ㅎ"], ["b", "ㅂ", "ㅂ"], ["p", "ㅍ", "ㅍ"], ["m", "ㅁ", "ㅁ"], ["y", "", ""], ["r", "ㄹ", "ㄹ"], ["w", "", ""], ["", "ㅇ", "ㅇ"]];
const L = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ", V = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";
const jamo = (l: string, v: string, t = 0) => String.fromCharCode(0xac00 + (L.indexOf(l) * 21 + V.indexOf(v)) * 28 + t);
function jword(w0: string): string | null {
  const w = w0.toLowerCase().replace(/[āâ]/g, "a").replace(/[ūû]/g, "u").replace(/[ōô]/g, "o").replace(/oh(?=[^aeiou]|$)/g, "o").replace(/ou(?=[^aeiou]|$)/g, "o").replace(/uu/g, "u").replace(/oo/g, "o");
  let out = "", i = 0;
  while (i < w.length) {
    const c = w[i];
    if (c === "n" && (i === w.length - 1 || !/[aeiouy]/.test(w[i + 1]))) { if (!out) return null; const k = out.charCodeAt(out.length - 1) - 0xac00; out = out.slice(0, -1) + String.fromCharCode(0xac00 + k - (k % 28) + 4); i++; if (w[i] === "'") i++; continue; }
    if (i + 1 < w.length && c === w[i + 1] && !/[aeioun]/.test(c)) { if (!out) return null; const k = out.charCodeAt(out.length - 1) - 0xac00; out = out.slice(0, -1) + String.fromCharCode(0xac00 + k - (k % 28) + 19); i++; continue; }
    const m = JC.find(([r]) => w.startsWith(r, i) && /[aeiou]/.test(w[i + r.length] || "")); if (!m) return null;
    const [r, ini, mid] = m; let l = out ? mid : ini; const vv = w[i + r.length]; let v = JV[vv];
    const yg = r.endsWith("y") && r.length === 2 || r === "y";
    if (yg || r === "sh") v = vv === "a" ? "ㅑ" : vv === "u" ? "ㅠ" : vv === "o" ? "ㅛ" : v; // 샤 슈 쇼, 갸 큐 료
    if (r === "ts") v = "ㅡ";
    if (r === "w") { l = "ㅇ"; v = vv === "a" ? "ㅘ" : vv === "o" ? "ㅗ" : v; }
    if (r === "y") l = "ㅇ";
    if (r === "f" && vv === "u") v = "ㅜ";
    if (!l) l = "ㅇ";
    out += jamo(l, v); i += r.length + 1;
  }
  return out || null;
}
export function jr(name: string): string | null {
  const ws = name.trim().split(/\s+/).filter(Boolean); if (!ws.length || ws.length > 3 || ws.some((x) => /[^a-zA-Zāâūûōô'-]/.test(x))) return null;
  const hs = ws.map((x) => jword(x.replace(/-/g, ""))); return hs.every(Boolean) ? hs.join(" ") : null;
}
