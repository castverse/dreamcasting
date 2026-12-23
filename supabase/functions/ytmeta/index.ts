import { opsDeny } from "../_shared/ops_guard.ts";
// 유튜브 영상 메타데이터 조회(운영 점검용). POST { ids: ["..."] } -> 제목, 채널, 분류, 태그, 설명, 길이, 화질, 조회수
const KEY = (Deno.env.get("YOUTUBE_API_KEY") || "").trim();
Deno.serve(async (req) => {
  const deny = await opsDeny(req); if (deny) return deny;
  const b = await req.json().catch(() => ({})) as { ids?: string[] };
  const u = new URL("https://www.googleapis.com/youtube/v3/videos");
  u.searchParams.set("part", "snippet,statistics,contentDetails"); u.searchParams.set("id", (b.ids || []).slice(0, 50).join(",")); u.searchParams.set("key", KEY);
  const d = await (await fetch(u)).json();
  // deno-lint-ignore no-explicit-any
  const out = (d.items || []).map((it: any) => ({ id: it.id, title: it.snippet?.title, ch: it.snippet?.channelTitle, cat: it.snippet?.categoryId, at: it.snippet?.publishedAt,
    tags: (it.snippet?.tags || []).slice(0, 25), desc: String(it.snippet?.description || "").slice(0, 2500), dur: it.contentDetails?.duration, def: it.contentDetails?.definition,
    views: it.statistics?.viewCount, lang: it.snippet?.defaultAudioLanguage || it.snippet?.defaultLanguage || "" }));
  return new Response(JSON.stringify(out), { headers: { "Content-Type": "application/json" } });
});
