-- 12/7 David: 페이지마다 "오류 신고"(myCast 참고). 화면 주소, 내용, 기기 정보를 남기고 관리자 화면 "신고와 점검" 탭에서 봄.
-- 비로그인도 신고 가능(하루 전체 300건 상한), 로그인은 한 사람 하루 20건.
create table if not exists public.bug_report(
  id bigserial primary key, at timestamptz not null default now(), user_id uuid, page text not null, kind text not null default 'bug',
  msg text not null, ua text, done boolean not null default false);
alter table public.bug_report enable row level security;
create index if not exists bug_report_at on public.bug_report(at desc);

create or replace function public.report_bug(p text, m text, k text default 'bug', ua text default null)
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); t text := btrim(coalesce(m, ''));
begin
  if char_length(t) < 2 then raise exception '내용을 적어 주세요'; end if;
  if u is not null and (select count(*) from bug_report where user_id = u and at > now() - interval '1 day') >= 20 then raise exception '오늘은 신고를 더 받을 수 없어요. 내일 다시 알려 주세요'; end if;
  if u is null and (select count(*) from bug_report where user_id is null and at > now() - interval '1 day') >= 300 then raise exception '지금은 신고를 받을 수 없어요'; end if;
  insert into bug_report(user_id, page, kind, msg, ua) values (u, left(coalesce(p, ''), 300), case when k in ('bug','data','content','other') then k else 'other' end, left(t, 1000), left(ua, 300));
  return true;
end $$;
grant execute on function public.report_bug(text, text, text, text) to anon, authenticated;

create or replace function public.admin_bug_list(days int default 14)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin
  perform admin_check();
  return jsonb_build_object(
    'bugs', coalesce((select jsonb_agg(to_jsonb(b) || jsonb_build_object('nick', p.nickname) order by b.at desc) from bug_report b left join profiles p on p.id = b.user_id
                      where b.at > now() - make_interval(days => days)), '[]'::jsonb),
    'health', coalesce((select jsonb_agg(to_jsonb(h) order by h.at desc) from health_log h where h.at > now() - make_interval(days => days)), '[]'::jsonb));
end $$;
grant execute on function public.admin_bug_list(int) to authenticated;

create or replace function public.admin_bug_done(bid bigint, d boolean default true)
returns void language plpgsql security definer set search_path to 'public' as $$
begin perform admin_check(); update bug_report set done = d where id = bid; end $$;
grant execute on function public.admin_bug_done(bigint, boolean) to authenticated;
