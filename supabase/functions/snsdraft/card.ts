// 인스타그램 카드 한 장(1080x1350, 글자만, 배우 사진 없음). SVG → resvg(wasm) → JPEG
import { initWasm, Resvg } from "npm:@resvg/resvg-wasm@2.6.2";
import jpeg from "npm:jpeg-js@0.4.4";
const CDN = "https://cdn.jsdelivr.net/npm/";
export const URLS = {
  wasm: CDN + "@resvg/resvg-wasm@2.6.2/index_bg.wasm",
  bold: CDN + "pretendard@1.3.9/dist/public/static/alternative/Pretendard-ExtraBold.ttf",
  logo: "https://castverse.app/brand/icon-512.png",
};
const x = (t: string) => t.replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]!));
/** 낱말 단위로 줄 나누기 */
export function wrap(t: string, n: number): string[] {
  const out: string[] = []; let l = "";
  for (const w of t.trim().split(/\s+/)) { if (l && (l + " " + w).length > n) { out.push(l); l = w; } else l = l ? l + " " + w : w; }
  if (l) out.push(l); return out;
}
/** 마지막 줄에 한두 글자만 남지 않게 두 줄 길이를 고르게 */
const even = (t: string, n: number) => { const L = wrap(t, n); if (L.length !== 2) return L; for (let k = Math.ceil(t.length / 2); k < n; k++) { const Q = wrap(t, k); if (Q.length === 2) return Q; } return L; };
export function svg(title: string, ask: string, sub: string, logo: string) {
  let n = 9, sz = 124; let L = wrap(ask, n);
  while ((L.length > 4 || L.some((l) => l.length > n)) && n < 16) { n++; sz = Math.floor(1000 / n * 1.02); L = wrap(ask, n); }
  const lh = Math.round(sz * 1.24), y0 = 640 - Math.round((L.length - 1) * lh / 2);
  const T = wrap(title, 22).slice(0, 2), S = even(sub, 24).slice(0, 2);
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1080" height="1350" viewBox="0 0 1080 1350" font-family="Pretendard" font-weight="800"><rect width="1080" height="1350" fill="#F4EBD0"/>`
    + T.map((l, i) => `<text x="80" y="${150 + i * 62}" font-size="46" fill="#B4500F">${x(l)}</text>`).join("")
    + L.map((l, i) => `<text x="76" y="${y0 + i * lh}" font-size="${sz}" letter-spacing="-3" fill="#111">${x(l)}</text>`).join("")
    + S.map((l, i) => `<text x="80" y="${1010 + i * 60}" font-size="44" fill="#333">${x(l)}</text>`).join("")
    + (logo ? `<clipPath id="c"><circle cx="152" cy="1203" r="68"/></clipPath><image x="52" y="1103" width="200" height="200" clip-path="url(#c)" xlink:href="${logo}"/>` : "")
    + `<text x="246" y="1192" font-size="40" fill="#111">CASTVERSE</text><text x="246" y="1242" font-size="32" fill="#333">팬이 하는 상상 캐스팅, 실제 캐스팅이 아니에요</text></svg>`;
}
let up: Promise<unknown> | null = null, font: Uint8Array, logo = "";
export async function render(title: string, ask: string, sub: string, src: Record<string, Uint8Array> = {}): Promise<Uint8Array> {
  const get = async (k: keyof typeof URLS) => { if (src[k]) return src[k]; const r = await fetch(URLS[k], { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`${k} ${r.status}`); return new Uint8Array(await r.arrayBuffer()); };
  up ||= (async () => { const [w, f, l] = await Promise.all([get("wasm"), get("bold"), get("logo")]); font = f; let s = ""; for (let i = 0; i < l.length; i += 8192) s += String.fromCharCode(...l.subarray(i, i + 8192)); logo = "data:image/png;base64," + btoa(s); await initWasm(w); })();
  try { await up; } catch (e) { up = null; throw e; }
  const im = new Resvg(svg(title, ask, sub, logo), { font: { fontBuffers: [font], defaultFontFamily: "Pretendard", loadSystemFonts: false } as any }).render();
  return new Uint8Array(jpeg.encode({ data: im.pixels, width: im.width, height: im.height } as any, 88).data);
}
