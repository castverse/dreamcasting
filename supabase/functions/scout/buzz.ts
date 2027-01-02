// 캐스팅 화제 찾기(12/31 David "응. 시험도해줘.", 규칙 docs/rules/2026-12-31-cast-buzz.md)
// 새 출연 보도가 아니라 "이 캐스팅을 두고 말이 많다"는 기사를 찾아 초록, 노랑, 빨강으로 나눠 운영자만 보는 cast_buzz에 쌓음. 판, 소식, SNS 글은 만들지 않음
// POST {buzz:true} (예약 dc-scout가 하루 4번 함께 부름), {buzz:true,dry:true} 저장 없이 결과만, {buzz:true,days:14} 지난 기사까지
import { atTitle } from "./attitle.ts";
type It = { title: string; url: string; source: string; pub: string | null; desc: string };
type Dep = { news: (q: string, days: number) => Promise<It[]>; ai: (p: string) => Promise<string>; isPrivate: (t: string) => boolean; rest: (p: string, i?: RequestInit) => Promise<Response> };
const Q = ["캐스팅 논란", "미스캐스팅", "캐스팅 갑론을박", "캐스팅 호불호", "캐스팅 반응 엇갈려", "원작 싱크로율 배우", "원작 팬 반응 캐스팅", "실사화 캐스팅 반응", "리메이크 캐스팅 반응", "인종 캐스팅 논란", "가상 캐스팅 화제", "원작 훼손 캐스팅"];
const COLORS = ["green", "yellow", "red"];
const host = (u: string) => { try { return new URL(u).hostname.replace(/^(www|m|mobile|news|n)\./, ""); } catch (_) { return ""; } };

export async function castBuzz(b: { dry?: boolean; days?: number }, { news, ai, isPrivate, rest }: Dep) {
  const cfg = await rest("app_config?select=v&k=eq.cast_buzz").then((r) => r.json()).then((a) => a?.[0]?.v || {}).catch(() => ({})) as { on?: boolean; until?: string };
  if (!b.dry && (!cfg.on || (cfg.until && Date.now() > Date.parse(cfg.until)))) return { skipped: "off" };
  const days = Math.min(30, Math.max(1, Number(b.days) || 2));
  const got = (await Promise.all(Q.map((q) => news(q, days)))).flat();
  // 이 시험이 읽은 주소는 scout_seen에 "buzz:"를 붙여 따로 기억(출연 보도 수집과 서로 가리지 않게)
  const urls = [...new Set(got.map((x) => x.url).filter(Boolean))], seen = new Set<string>();
  for (let i = 0; i < urls.length; i += 20) {
    const r = await rest(`scout_seen?select=url&url=in.(${urls.slice(i, i + 20).map((u) => encodeURIComponent(`"buzz:${u.replace(/"/g, "")}"`)).join(",")})`);
    if (!r.ok) throw new Error("scout_seen " + r.status);
    for (const x of await r.json() as { url: string }[]) seen.add(x.url.slice(5));
  }
  const list: It[] = [];
  for (const x of got) { if (!x.url || !x.title || seen.has(x.url) || isPrivate(x.title)) continue; seen.add(x.url); list.push(x); if (list.length >= 120) break; }
  const old = await rest("cast_buzz?select=work&order=last_seen.desc&limit=40").then((r) => r.ok ? r.json() : []).catch(() => []) as { work: string }[];
  const known = [...new Set(old.map((x) => x.work))].join(", ");
  const parts: It[][] = []; for (let i = 0; i < list.length; i += 40) parts.push(list.slice(i, i + 40));
  let bad = 0; const read: It[] = [];
  const rows = (await Promise.all(parts.map(async (p) => {
    try {
      const t = await ai(`다음은 연예 기사 제목과 요약이야. 드라마나 영화의 "배역에 이 배우가 어울리는지"를 두고 사람들의 의견이 갈리거나 화제가 된 기사만 골라.
고르지 않는 것: 단순 출연 확정이나 검토 보도, 배역과 상관없는 연기력 칭찬, 예능이나 가수나 광고 모델 캐스팅, 뮤지컬과 연극, 시청률, 배우 홍보 인터뷰에서 스스로 말한 싱크로율.
- work: 작품 제목(부제와 시즌은 빼고 시리즈 이름으로). 제목을 모르면 그 기사는 넣지 마. 이미 있는 목록에 같은 작품이 있으면 그 표기 그대로: ${known || "(없음)"}
- role: 화제가 된 배역 이름 하나. 모르면 빈칸. actor: 그 배역의 배우. 모르면 빈칸. 둘 다 모르면 넣지 마. 지어내지 마
- color: green(원작과 닮았는지, 누가 더 어울리는지 같은 취향 이야기), yellow(인종, 국적, 성별, 나이, 역사 고증이 얽힘), red(배우의 범죄 혐의나 사생활, 사망과 사고, 미성년 배우의 외모). 애매하면 더 조심스러운 색
- sum: 무엇을 두고 의견이 갈렸는지 한 문장, 해요체, 60자 안. 외모나 피부색을 평하는 말, 배우를 깎아내리는 말은 옮기지 마
- t: 그 기사 제목의 앞 12글자를 그대로
JSON 배열로만 답해, 없으면 []: [{"i":번호,"t":"","work":"","role":"","actor":"","color":"","sum":""}]
${p.map((x, i) => `${i}. ${x.title} / ${x.desc.slice(0, 200)}`).join("\n")}`);
      const a = JSON.parse(t.slice(t.indexOf("["), t.lastIndexOf("]") + 1)); read.push(...p);
      return (Array.isArray(a) ? a : []).flatMap((o: any) => {
        const it = p[atTitle(p.map((x) => x.title), +o.i, o.t)]; if (!it || !o.work || (!o.role && !o.actor)) return [];
        const c = COLORS.includes(o.color) ? o.color : "yellow";
        return [{ work: String(o.work).replace(/[《》<>"“”]/g, "").trim().slice(0, 80), role: String(o.role || "").slice(0, 40), actor: String(o.actor || "").slice(0, 40), color: c, sum: c === "red" ? "" : String(o.sum || "").slice(0, 120),
          title: it.title.slice(0, 200), url: it.url, source: it.source || host(it.url), pub: it.pub ? new Date(it.pub).toISOString() : null }];
      });
    } catch (_) { bad++; return []; }
  }))).flat();
  if (b.dry) return { fetched: got.length, fresh: list.length, bad, rows };
  let added = 0;
  if (rows.length) { const r = await rest("rpc/cast_buzz_add", { method: "POST", body: JSON.stringify({ rows }) }); if (!r.ok) throw new Error("cast_buzz_add " + r.status + " " + (await r.text()).slice(0, 200)); added = await r.json(); }
  if (read.length) await rest("scout_seen?on_conflict=url", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify(read.map((x) => ({ url: "buzz:" + x.url }))) });
  return { fetched: got.length, fresh: list.length, bad, rows: rows.length, added };
}
