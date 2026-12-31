-- 516 공식 계정 댓글: 실제 게시글 주소(post)가 확인된 것만 할 일로 (12/30 PT David "정확한 연관 포스트까지 찾아서 운영툴 링크에 반영해줘")
alter table public.sns_react add column if not exists post text, add column if not exists post_note text;
alter table public.sns_react add constraint sns_react_post_chk check (post is null or post ~ '^https://(www\.instagram\.com/|x\.com/|www\.threads\.com/)');

/* 주소는 확인한 뒤에만 넣음. 같은 계정 표의 플랫폼과 다르면 거절 */
create or replace function public.sns_react_post(p_id bigint, p_post text, p_note text) returns void
 language plpgsql security definer set search_path to 'public' as $$
declare n text;
begin
  select a.net into n from sns_react r join sns_acct a on a.id = r.acct_id where r.id = p_id;
  if n is null then raise exception '없는 할 일'; end if;
  if p_post !~ (case n when 'ig' then '^https://www\.instagram\.com/([\w.]+/)?(p|reel)/[\w-]+' when 'x' then '^https://x\.com/\w+/status/\d+' else '^https://www\.threads\.com/@[\w.]+/post/[\w-]+' end)
    then raise exception '글 주소가 아님'; end if;
  update sns_react set post = p_post, post_note = left(p_note, 80) where id = p_id;
end $$;
revoke all on function public.sns_react_post(bigint, text, text) from public, anon, authenticated;
grant execute on function public.sns_react_post(bigint, text, text) to service_role;

/* 오늘 할 일 숫자도 글이 확인된 것만 */
do $do$ declare d text := pg_get_functiondef('public.ops_today'::regproc); begin
  if position('from sns_react r where _sns_react_live(r))' in d) = 0 then raise exception 'ops_today 모양이 다름'; end if;
  execute replace(d, 'from sns_react r where _sns_react_live(r))', 'from sns_react r where _sns_react_live(r) and r.post is not null)');
end $do$;
