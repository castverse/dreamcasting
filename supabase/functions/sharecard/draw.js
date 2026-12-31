// 내 캐스팅 링크 카드(1200x630) 그림. 글자를 모두 선으로 바꾼 SVG를 돌려줌. 득표, 원작 배우 이름 없음
// f700, f900: opentype.js 글꼴, logo: PNG data 주소
// d: {title, ver, rows:[{ch, name, ph}], poster}  ph(공개 라이선스 배우 사진): {data, w, h, fx, fy, fw, fh, by, lic}(얼굴 위치는 0~1), poster: {data, w, h}
// 사진이 한 장도 없으면 이름만 크게, 하나라도 있으면 사선 칸(사진 없는 배우는 주황 칸에 이름)
const W = 1200, H = 630, EDGE = (y) => 478 - y * Math.tan(8 * Math.PI / 180);
const LS = -0.045, TAN = Math.tan(8 * Math.PI / 180);
export const chS = (v) => { const s = String(v || "").trim(), m = /^(.*?)\s*\(([^()]*)\)$/.exec(s); if (!m) return s; const a = m[1].trim(), b = m[2].trim(); return !/[가-힣]/.test(a) && /[가-힣]/.test(b) ? b : a; };
export const nmS = (v) => String(v || "").replace(/\s*\(.*\)$/, "").trim();
export function verOf(cat) {
  const v = { k2cn: "중국", k2tw: "대만", k2hk: "홍콩", k2jp: "일본", jp2k: "한국", k2us: "미국", us2k: "한국" }[cat];
  return v ? `${v}에서 다시 만든다면` : cat === "k2" ? "지금 다시 만든다면" : cat === "wn" || cat === "ip2live" ? "실사로 만든다면" : "지금 다시 캐스팅한다면";
}
// 그림에 쓰는 글자 모음(글꼴에서 이 글자만 받음)
export const FIXED = "너라면 누구를캐스팅할래?가상이에요. 실제아니외역…0123456789원작그대로사진잘라씀,()";
export const chars = (d) => [...new Set([...(d.title + d.ver + FIXED + d.rows.map((r) => r.ch + r.name + (r.ph ? r.ph.by + r.ph.lic : "")).join(""))])].join("");

export function draw(d, f700, f900, logo) {
  const out = [];
  const ft = (w) => (w === 900 ? f900 : f700), ls = (w) => (w === 900 ? LS : 0);
  const wd = (t, w, s) => { const f = ft(w), g = f.stringToGlyphs(t); return g.reduce((n, x) => n + (x.advanceWidth || 0) / f.unitsPerEm * s, 0) + ls(w) * s * Math.max(0, g.length - 1); };
  const tx = (t, x, y, w, s, fill) => { const f = ft(w); let p = "", cx = x; for (const g of f.stringToGlyphs(t)) { p += g.getPath(cx, y, s).toPathData(1); cx += (g.advanceWidth || 0) / f.unitsPerEm * s + ls(w) * s; } out.push(`<path fill="${fill}" d="${p}"/>`); };
  const cut = (t, w, s, max) => { if (wd(t, w, s) <= max) return t; const a = [...t]; while (a.length > 1 && wd(a.join("") + "…", w, s) > max) a.pop(); return a.join("").trim() + "…"; };
  const wrap = (t, w, s, max) => { const L = []; for (const p of t.split(/\s+/)) { const q = L.length ? L[L.length - 1] + " " + p : p; if (L.length && wd(q, w, s) <= max) L[L.length - 1] = q; else L.push(p); } return L; };
  // 폭과 높이 안에서 가장 큰 크기. 줄 수가 많아도 크게 들어가면 나눔
  const block = (t, w, max, wide, high, min, lh) => { for (let s = max; s > min; s -= 2) { const L = wrap(t, w, s, wide); if (L.length * s * lh <= high && L.every((x) => wd(x, w, s) <= wide)) return { s, L }; } const n = Math.max(1, Math.floor(high / (min * lh))), L = wrap(t, w, min, wide); return { s: min, L: (L.length > n ? [...L.slice(0, n - 1), L.slice(n - 1).join(" ")] : L).map((x) => cut(x, w, min, wide)) }; };

  const defs = [], K = "#0B0B0B", photo = d.rows.some((r) => r.ph), wide0 = photo ? 318 : 374, bar = photo ? 588 : H, edge = photo ? (y) => 430 - y * TAN : EDGE;
  // 왼쪽 포스터: 사진이 많아 정신없지 않게 회색으로 낮추고 글자 자리는 더 어둡게(12/30 PT David)
  if (d.poster) {
    const pw = edge(0), k = Math.max(pw / d.poster.w, bar / d.poster.h), w = d.poster.w * k, h = d.poster.h * k;
    defs.push(`<clipPath id="pc"><path d="M0 0H${edge(0)}L${edge(bar)} ${bar}H0Z"/></clipPath><filter id="g" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix type="matrix" values=".115 .387 .039 0 0 .115 .387 .039 0 0 .115 .387 .039 0 0 0 0 0 1 0"/></filter><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B0B0B" stop-opacity=".5"/><stop offset=".5" stop-color="#0B0B0B" stop-opacity=".12"/><stop offset=".72" stop-color="#0B0B0B" stop-opacity=".4"/><stop offset=".84" stop-color="#0B0B0B" stop-opacity=".96"/><stop offset="1" stop-color="#0B0B0B"/></linearGradient>`);
    out.push(`<g clip-path="url(#pc)"><image filter="url(#g)" x="${(pw - w) / 2}" y="${(bar - h) * .3}" width="${w}" height="${h}" href="${d.poster.data}"/><rect width="${pw}" height="${bar}" fill="url(#pg)"/></g>`);
  }

  // 왼쪽: 작품
  let v = 32; while (v > 22 && wd(d.ver, 700, v) > (photo ? 336 : 374)) v--;
  tx(d.ver, 52, 98, 700, v, "#F4EBD0");
  const T = block(d.title, 900, 142, wide0 - 8, photo ? 320 : 340, 34, 1.1);
  T.L.forEach((x, i) => tx(x, 50, 122 + T.s * (.9 + i * 1.1), 900, T.s, "#fff"));
  const ly = photo ? 500 : 512;
  if (logo) out.push(`<image x="52" y="${ly}" width="62" height="62" href="${logo}"/>`);
  tx("너라면 누구를", 130, ly + 24, 700, photo ? 23 : 25, "#fff"); tx("캐스팅할래?", 130, ly + 58, 700, photo ? 23 : 25, "#fff");

  // 오른쪽: 배역과 배우. SNS가 위아래를 15px쯤 자르므로 28부터 602까지만 씀
  let R = d.rows, more = 0; if (R.length > 6) { more = R.length - 5; R = R.slice(0, 5); }
  if (more) R = R.concat([{ ch: "", name: `외 ${more}역` }]);
  const svg = (bg) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs.join("")}</defs><rect width="${W}" height="${H}" fill="${K}"/>${bg}${out.join("")}</svg>`;
  if (photo) return cells(), svg("");
  function cells() {
    defs.push(`<linearGradient id="ng" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity=".78"/><stop offset="1" stop-color="#000" stop-opacity=".92"/></linearGradient>`);
    // 1명은 이름 칸과 사진 칸, 4명까지 한 줄, 그 뒤는 두 줄
    const one = R.length === 1, L = one ? [{ ...R[0], ph: null }, { ph: R[0].ph, ch: "", name: "" }] : R, two = L.length > 4, lines = two ? [L.slice(0, 3), L.slice(3)] : [L], ch = bar / lines.length, G = 7;
    lines.forEach((cs, li) => {
      const y0 = li * ch + (li ? G / 2 : 0), y1 = (li + 1) * ch - (li < lines.length - 1 ? G / 2 : 0), h = y1 - y0, n = cs.length, base = 430 + G, cw = (W - edge(bar / 2)) / n;
      cs.forEach((c, i) => {
        const a = (y) => base + i * cw - y * TAN, z = i === n - 1 ? () => W : (y) => base + (i + 1) * cw - G - y * TAN, x0 = a(y1), x1 = z(y0), id = `c${li}${i}`;
        const shape = `M${a(y0)} ${y0}L${z(y0)} ${y0}L${z(y1)} ${y1}L${a(y1)} ${y1}Z`;
        if (c.ph) {
          // 얼굴을 칸 위쪽 가운데에. 칸을 덮는 것이 먼저, 얼굴이 작으면 키움(칸 높이의 34%까지, 두 줄이면 50%)
          const p = c.ph, bw = x1 - x0, cx = (p.fx + p.fw / 2) * p.w, cy = (p.fy + p.fh / 2) * p.h, k = Math.max(bw / p.w, h / p.h, Math.min((two ? .5 : .34) * h / (p.fh * p.h), 2.4)), ty = y0 + h * (two ? .34 : .33), tx0 = (a(ty) + z(ty)) / 2;
          const ix = Math.min(x0, Math.max(x1 - p.w * k, tx0 - cx * k)), iy = Math.min(y0, Math.max(y1 - p.h * k, ty - cy * k));
          defs.push(`<clipPath id="${id}"><path d="${shape}"/></clipPath>`);
          out.push(`<g clip-path="url(#${id})"><image x="${ix}" y="${iy}" width="${p.w * k}" height="${p.h * k}" preserveAspectRatio="none" href="${p.data}"/>${c.name ? `<rect x="${x0}" y="${y0}" width="${bw}" height="${h}" fill="url(#ng)"/>` : ""}</g>`);
        } else out.push(`<path fill="#FF7A1A" d="${shape}"/>`);
        if (!c.name) return;
        const f = c.ph ? "#fff" : K, pad = two ? 24 : 30, s0 = n === 4 ? 46 : two ? 42 : 62, x = a(y1 - 90) + pad, wide = z(y1 - 20) - x - 14;
        const b = block(c.name, 900, one ? 92 : s0, wide, (one ? 92 : s0) * 2.15, 24, 1.05), yb = y1 - (two ? 16 : 24), yt = yb - b.L.length * b.s * 1.05;
        b.L.forEach((t, j) => tx(t, x - 2, yt + b.s * (.93 + j * 1.05), 900, b.s, f));
        if (c.ch) { const s = two ? 19 : 25; tx(cut(c.ch + " 역", 700, s, wide), x, yt - (two ? 4 : 7), 700, s, f); }
      });
    });
    out.push(`<rect y="${bar}" width="${W}" height="${H - bar}" fill="#FF7A1A"/>`);
    tx("가상 캐스팅이에요. 실제 캐스팅이 아니에요.", 52, 616, 700, 19, K);
    // 찍은 사람과 라이선스(공개 라이선스의 조건이므로 빼지 말 것). 길면 두 줄로
    const cr = [...new Set(R.filter((r) => r.ph).map((r) => `${r.ph.by} (${r.ph.lic})`))].map((t, i, A) => (i ? "" : "사진 ") + t + (i < A.length - 1 ? "," : ", 잘라 씀")), right = (t, y, s) => tx(t, W - 24 - wd(t, 700, s), y, 700, s, K), max = W - 24 - 470;
    const all = cr.join(" "); let s = 14; while (s > 11 && wd(all, 700, s) > max) s--;
    if (wd(all, 700, s) <= max) right(all, 614, s);
    else { let best = null; for (let i = 1; i < cr.length; i++) { const A = cr.slice(0, i).join(" "), B = cr.slice(i).join(" "), m = Math.max(wd(A, 700, 10), wd(B, 700, 10)); if (!best || m < best.m) best = { A, B, m }; } best = best || { A: all, B: "", m: wd(all, 700, 10) }; const q = Math.min(12, 10 * max / best.m); right(best.A, 606, q); if (best.B) right(best.B, 622, q); }
  }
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
  return svg(`<path fill="#FF7A1A" d="M${EDGE(0)} 0H${W}V${H}H${EDGE(H)}Z"/>`);
}
