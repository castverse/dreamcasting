// 12/22 David: 작품 사진은 출연자가 많이 나오는 공식 포스터를 먼저(poster_pick, 383). 고른 포스터가 없으면 원래 TMDB 기본 포스터 그대로
const SB = Deno.env.get("SUPABASE_URL") || "", SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
export async function posterPicks(keys: string[]): Promise<Map<string, string>> {
  const ks = [...new Set(keys.filter((k) => /^(tv|movie):\d{1,9}$/.test(k)))].slice(0, 200);
  if (!ks.length) return new Map();
  try {
    const r = await fetch(`${SB}/rest/v1/poster_pick?select=key,path&path=not.is.null&key=in.(${encodeURIComponent(ks.map((k) => `"${k}"`).join(","))})`, { headers: { apikey: SR, Authorization: `Bearer ${SR}` }, signal: AbortSignal.timeout(3000) });
    const L = r.ok ? await r.json() : [];
    return new Map((L as { key: string; path: string }[]).map((x) => [x.key, x.path]));
  } catch (_) { return new Map(); }
}
// 주소의 크기(w342 등)는 그대로 두고 파일만 바꿈
export const swapPoster = (url: string, path?: string) => path && url ? url.replace(/(\/t\/p\/[a-z0-9]+)\/[^/]+$/, `$1${path}`) : url;
