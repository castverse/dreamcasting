-- 413 되돌리기: 표를 다시 공개 읽기로, 보기를 예전 정의로 (보기 쓰기 권한 회수는 쓰는 곳이 없어 되돌리지 않음)
do $$
declare x record;
begin
  for x in select * from (values
    ('profiles','public read','true'), ('sheets','public read','(user_id = auth.uid()) or can_see(topic_id)'), ('comments','public read','true'),
    ('comment_likes','public read','true'), ('chem_notes','public read','true'), ('director_picks','public read','true'),
    ('sheet_likes','public read','true'), ('collection','public read','true'), ('fan_posts','public read','not hidden'),
    ('metric_reports','public read','status <> ''rejected'''), ('fl_honor','public read','true'),
    ('thread_comments','members read','auth.uid() is not null and not deleted')
  ) v(t, pol, q) loop
    execute format('alter policy %I on public.%I rename to %I', 'own read', x.t, x.pol);
    execute format('alter policy %I on public.%I using (%s)', x.pol, x.t, x.q);
  end loop;
end $$;

create or replace view public.v_sheets with (security_invoker = true, security_barrier = false) as
 select s.id, s.topic_id, s.picks, s.likes, s.updated_at, p.nickname, s.user_id, s.reason,
    case when s.poster_hidden then null::text else s.poster_url end as poster_url, s.poster_kind
   from sheets s join profiles p on p.id = s.user_id;
create or replace view public.v_comments with (security_invoker = true) as
 select c.id, c.role_id, c.pick, c.body, c.likes, c.created_at, p.nickname, c.user_id
   from comments c join profiles p on p.id = c.user_id;
create or replace view public.v_dpicks with (security_invoker = true) as
 select d.role_id, d.candidate_id, p.nickname, d.user_id
   from director_picks d join profiles p on p.id = d.user_id;
create or replace view public.v_chem_notes with (security_invoker = true) as
 select c.id, c.a, c.b, c.body, c.url, c.likes, c.created_at, p.nickname, c.user_id
   from chem_notes c join profiles p on p.id = c.user_id;
create or replace view public.v_leaders as
 select id, nickname, points, fame from profiles order by fame desc, points desc limit 20;
