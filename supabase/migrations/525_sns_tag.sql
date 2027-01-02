-- SNS 글 태그(12/30 PT David "제안안 좋아. 워크플로우로 적용하고 실행해줘")
-- src.tag: Threads는 게시할 때 보내는 주제 태그 하나(없으면 작품이 영화인지 드라마인지로 정함), X와 인스타그램은 본문에 든 해시태그 기록(성과를 나눠 볼 때 씀)
create or replace function public._sns_tag() returns trigger language plpgsql set search_path to 'public' as $f$
declare k text; t text;
begin
  if new.kind <> 'post' or new.status in ('posting', 'posted') then return new; end if;
  if new.channel = 'threads' then
    if coalesce(new.src->>'tag', '') <> '' or new.topic_id is null then return new; end if;
    select substring(work->>'tmdb' from '(movie|tv)/') into k from topics where id = new.topic_id;
    t := case k when 'movie' then '영화' when 'tv' then '드라마' end;
  else
    select string_agg(m[1], ' ') into t from regexp_matches(regexp_replace(new.body, '\S*castverse\.app\S*', '', 'g'), '#([0-9A-Za-z가-힣_]+)', 'g') m;
  end if;
  new.src := case when t is null then coalesce(new.src, '{}') - 'tag' else coalesce(new.src, '{}') || jsonb_build_object('tag', t) end;
  return new;
end $f$;
revoke all on function public._sns_tag() from public, anon, authenticated;
create trigger sns_post_tag before insert or update of body, src, topic_id on public.sns_post for each row execute function public._sns_tag();

do $do$ declare d text; n text; begin
  d := pg_get_functiondef('public.sns_claim(bigint)'::regprocedure);
  n := replace(d, $q$'reply_to', s.reply_to)$q$, $q$'reply_to', s.reply_to, 'tag', case when s.kind = 'post' and s.channel = 'threads' then s.src->>'tag' end)$q$);
  if n = d then raise exception 'sns_claim 정의가 달라요'; end if;
  execute n;
end $do$;
