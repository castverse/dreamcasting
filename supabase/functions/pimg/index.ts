// 12/11 배우 사진 후보(컬러 사진 고르기, 고화질 바꾸기): POST { ids: [TMDB 인물 id, 최대 20] }
// -> { "<id>": [{ p: "/path.jpg", w, h, v }] } 세로 사진만, 큰 순과 평점 순. 결과를 저장하지 않음(고르기는 예약 작업이 흑백 판별 후 actor_meta에)
const TOKEN = (Deno.env.get("TMDB_TOKEN") || "").trim();
const ORIGINS = ["https://castverse.app", "https://www.castverse.app", "https://pdavid97.github.io"];
const cors = (o: string | null) => ({ "Access-Control-Allow-Origin": o && ORIGINS.includes(o) ? o : ORIGINS[0], "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json" });
Deno.serve(async (req) => {
  const H = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers: H });
  const b = await req.json().catch(() => ({})) as { ids?: unknown };
  const ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).map((x) => +String(x)).filter((x) => Number.isInteger(x) && x > 0 && x < 1e9))].slice(0, 20);
  const out: Record<string, unknown> = {};
  await Promise.all(ids.map(async (id) => {
    const u = new URL(`https://api.themoviedb.org/3/person/${id}/images`);
    const h: Record<string, string> = { accept: "application/json" }; if (TOKEN.length > 60) h.Authorization = "Bearer " + TOKEN; else u.searchParams.set("api_key", TOKEN);
    try {
      const r = await fetch(u, { headers: h }); if (!r.ok) { out[id] = []; return; }
      const d = await r.json();
      out[id] = ((d.profiles || []) as Record<string, unknown>[]).filter((x) => Number(x.height) > Number(x.width))
        .sort((a, z) => Number(z.width) - Number(a.width) || Number(z.vote_average || 0) - Number(a.vote_average || 0)).slice(0, 12)
        .map((x) => ({ p: x.file_path, w: x.width, h: x.height, v: x.vote_average }));
    } catch { out[id] = []; }
  }));
  return new Response(JSON.stringify(out), { headers: H });
});
