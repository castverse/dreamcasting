// 내 캐스팅 링크 카드(1200x630) 그림. 글자를 모두 선으로 바꾼 SVG를 돌려줌. 사진, 득표, 원작 배우 이름 없음
// f700, f900: opentype.js 글꼴, logo: PNG data 주소, d: {title, ver, rows:[{ch,name}]}
const W = 1200, H = 630, EDGE = (y) => 478 - y * Math.tan(8 * Math.PI / 180);
const LS = -0.045;
export const chS = (v) => { const s = String(v || "").trim(), m = /^(.*?)\s*\(([^()]*)\)$/.exec(s); if (!m) return s; const a = m[1].trim(), b = m[2].trim(); return !/[가-힣]/.test(a) && /[가-힣]/.test(b) ? b : a; };
export const nmS = (v) => String(v || "").replace(/\s*\(.*\)$/, "").trim();
export function verOf(cat) {
  const v = { k2cn: "중국", k2tw: "대만", k2hk: "홍콩", k2jp: "일본", jp2k: "한국", k2us: "미국", us2k: "한국" }[cat];
  return v ? `${v}에서 다시 만든다면` : cat === "k2" ? "지금 다시 만든다면" : cat === "wn" || cat === "ip2live" ? "실사로 만든다면" : "지금 다시 캐스팅한다면";
}
// 그림에 쓰는 글자 모음(글꼴에서 이 글자만 받음)
export const FIXED = "너라면 누구를캐스팅할래?가상이에요. 실제아니외역…0123456789원작그대로";
export const chars = (d) => [...new Set([...(d.title + d.ver + FIXED + d.rows.map((r) => r.ch + r.name).join(""))])].join("");

export function draw(d, f700, f900, logo) {
  const out = [];
  const ft = (w) => (w === 900 ? f900 : f700), ls = (w) => (w === 900 ? LS : 0);
  const wd = (t, w, s) => { const f = ft(w), g = f.stringToGlyphs(t); return g.reduce((n, x) => n + (x.advanceWidth || 0) / f.unitsPerEm * s, 0) + ls(w) * s * Math.max(0, g.length - 1); };
  const tx = (t, x, y, w, s, fill) => { const f = ft(w); let p = "", cx = x; for (const g of f.stringToGlyphs(t)) { p += g.getPath(cx, y, s).toPathData(1); cx += (g.advanceWidth || 0) / f.unitsPerEm * s + ls(w) * s; } out.push(`<path fill="${fill}" d="${p}"/>`); };
  const cut = (t, w, s, max) => { if (wd(t, w, s) <= max) return t; const a = [...t]; while (a.length > 1 && wd(a.join("") + "…", w, s) > max) a.pop(); return a.join("").trim() + "…"; };
  const wrap = (t, w, s, max) => { const L = []; for (const p of t.split(/\s+/)) { const q = L.length ? L[L.length - 1] + " " + p : p; if (L.length && wd(q, w, s) <= max) L[L.length - 1] = q; else L.push(p); } return L; };
  // 폭과 높이 안에서 가장 큰 크기. 줄 수가 많아도 크게 들어가면 나눔
  const block = (t, w, max, wide, high, min, lh) => { for (let s = max; s > min; s -= 2) { const L = wrap(t, w, s, wide); if (L.length * s * lh <= high && L.every((x) => wd(x, w, s) <= wide)) return { s, L }; } const n = Math.max(1, Math.floor(high / (min * lh))), L = wrap(t, w, min, wide); return { s: min, L: (L.length > n ? [...L.slice(0, n - 1), L.slice(n - 1).join(" ")] : L).map((x) => cut(x, w, min, wide)) }; };

  // 왼쪽: 작품
  let v = 32; while (v > 22 && wd(d.ver, 700, v) > 374) v--;
  tx(d.ver, 52, 98, 700, v, "#F4EBD0");
  const T = block(d.title, 900, 142, 366, 340, 34, 1.1);
  T.L.forEach((x, i) => tx(x, 50, 122 + T.s * (.9 + i * 1.1), 900, T.s, "#fff"));
  if (logo) out.push(`<image x="52" y="512" width="62" height="62" href="${logo}"/>`);
  tx("너라면 누구를", 130, 536, 700, 25, "#fff"); tx("캐스팅할래?", 130, 570, 700, 25, "#fff");

  // 오른쪽: 배역과 배우. SNS가 위아래를 15px쯤 자르므로 28부터 602까지만 씀
  const K = "#0B0B0B"; let R = d.rows, more = 0; if (R.length > 6) { more = R.length - 5; R = R.slice(0, 5); }
  if (more) R = R.concat([{ ch: "", name: `외 ${more}역` }]);
  const N = R.length, top = 34, bot = 556, row = Math.min(230, (bot - top) / N), y0 = top + (bot - top - row * N) / 2;
  R.forEach((r, i) => {
    const y = y0 + row * i, x = EDGE(y + row / 2) + 58, wide = W - x - 44;
    if (N <= 3) { // 배역 이름은 배우 이름 위에
      const c = r.ch ? r.ch + " 역" : "", b = block(r.name, 900, N === 1 ? 150 : 104, wide, N === 1 ? 300 : row - 46, 40, 1.02), h = 34 + b.L.length * b.s * 1.02, yy = N === 1 ? 30 + (526 - h) / 2 : y + (row - h) / 2;
      if (c) tx(cut(c, 700, 30, wide), x, yy + 27, 700, 30, K);
      b.L.forEach((t, j) => tx(t, x - 3, yy + 34 + b.s * (.92 + j * 1.02), 900, b.s, K));
    } else { // 네 배역부터는 한 줄에 나란히
      const cw = 168, m = y + row / 2, cb = block(r.ch, 700, 28, cw, row * .8, 19, 1.15);
      cb.L.forEach((t, j) => tx(t, x, m + cb.s * (.36 + (j - (cb.L.length - 1) / 2) * 1.15), 700, cb.s, K));
      const nx = r.ch ? x + cw + 20 : x, b = block(r.name, 900, Math.min(86, row * .8), W - nx - 40, row * .96, 34, 1);
      b.L.forEach((t, j) => tx(t, nx, m + b.s * (.36 + (j - (b.L.length - 1) / 2)), 900, b.s, K));
    }
  });
  tx("가상 캐스팅이에요. 실제 캐스팅이 아니에요.", EDGE(590) + 58, 595, 700, 21, K);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${K}"/><path fill="#FF7A1A" d="M${EDGE(0)} 0H${W}V${H}H${EDGE(H)}Z"/>${out.join("")}</svg>`;
}
