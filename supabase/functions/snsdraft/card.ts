// 인스타그램 카드 한 장(1080x1350, 작품 공식 포스터와 훅, 배우 얼굴이 크게 나온 포스터는 쓰지 않음). SVG → resvg(wasm) → JPEG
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
export type Art = { data: string; w: number; h: number; top: number };
const line = (l: string, xx: number, y: number, sz: number, fill = "#111", more = "") => `<text x="${xx}" y="${y}" font-size="${sz}" fill="${fill}"${more}>${x(l)}</text>`;
/** 포스터(위) + 사선 + 주황 바탕의 훅(크게)과 질문(한 줄). 포스터가 없으면 주황 바탕에 훅만 더 크게 */
export function svg(title: string, hook: string, q: string, art: Art | null, logo: string) {
  let n = art ? 10 : 8; const lim = art ? 2 : 4; let L = even(hook, n);
  while ((L.length > lim || L.some((l) => l.length > n)) && n < 18) { n++; L = even(hook, n); }
  const wide = Math.max(...L.map((l) => [...l].reduce((k, c) => k + (/[ .,:!?'0-9]/.test(c) ? 0.42 : 0.9), 0)), 1), sz = Math.min(art ? 108 : 150, Math.floor(950 / wide)), lh = Math.round(sz * 1.1);
  const qs = Math.min(42, Math.floor(700 / Math.max(1, [...q].length * 0.8)));
  const foot = line(q, 68, 1292, qs) + line("CASTVERSE", 1016, 1292, 32, "#111", ' text-anchor="end"');
  const head = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1080" height="1350" viewBox="0 0 1080 1350" font-family="Pretendard" font-weight="800"><rect width="1080" height="1350" fill="#FF7A1A"/>`;
  const big = (y: number) => L.map((l, i) => line(l, 62, y + i * lh, sz, "#111", ' letter-spacing="-4"')).join("");
  if (!art) return head + wrap(title, 22).slice(0, 2).map((l, i) => line(l, 68, 130 + i * 58, 46)).join("") + big(560 - Math.round((L.length - 1) * lh / 2) + 40)
    + (logo ? `<clipPath id="c"><circle cx="918" cy="1090" r="118"/></clipPath><image x="782" y="954" width="272" height="272" clip-path="url(#c)" xlink:href="${logo}"/>` : "") + foot + "</svg>";
  const H = Math.round(1080 * art.h / art.w), y = Math.max(962 - H, -Math.round(H * Math.min(0.5, Math.max(0, art.top))));
  return head + `<clipPath id="p"><path d="M0 0H1080V802L0 962z"/></clipPath><g clip-path="url(#p)"><image x="0" y="${Math.min(0, y)}" width="1080" height="${H}" preserveAspectRatio="xMidYMin slice" xlink:href="${art.data}"/></g><path d="M0 950L1080 790V802L0 962z" fill="#111"/>`
    + big(L.length === 1 ? 1130 : 1070) + foot + "</svg>";
}
/** 포스터 여러 장을 번호와 함께 한 장에(AI가 고르게) */
export const sheet = (L: string[]) => { const c = 5, r = Math.ceil(L.length / c); return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="${r * 400}" font-family="Pretendard" font-weight="800">` + L.map((d, i) => `<image x="${i % c * 240}" y="${Math.floor(i / c) * 400 + 40}" width="236" height="354" xlink:href="${d}"/>` + `<rect x="${i % c * 240}" y="${Math.floor(i / c) * 400}" width="236" height="40" fill="#fff"/>` + line(String(i), i % c * 240 + 8, Math.floor(i / c) * 400 + 32, 34, "#d00")).join("") + "</svg>"; };
export const dataUrl = (b: Uint8Array, mt = "image/jpeg") => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return `data:${mt};base64,` + btoa(s); };
let up: Promise<unknown> | null = null, font: Uint8Array, logo = "";
export async function draw(make: (logo: string) => string, src: Record<string, Uint8Array> = {}): Promise<Uint8Array> {
  const get = async (k: keyof typeof URLS) => { if (src[k]) return src[k]; const r = await fetch(URLS[k], { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`${k} ${r.status}`); return new Uint8Array(await r.arrayBuffer()); };
  up ||= (async () => { const [w, f, l] = await Promise.all([get("wasm"), get("bold"), get("logo")]); font = f; logo = dataUrl(l, "image/png"); await initWasm(w); })();
  try { await up; } catch (e) { up = null; throw e; }
  const im = new Resvg(make(logo), { font: { fontBuffers: [font], defaultFontFamily: "Pretendard", loadSystemFonts: false } as any }).render();
  return new Uint8Array(jpeg.encode({ data: im.pixels, width: im.width, height: im.height } as any, 90).data);
}
export const render = (title: string, hook: string, q: string, art: Art | null, src: Record<string, Uint8Array> = {}) => draw((l) => svg(title, hook, q, art, l), src);
