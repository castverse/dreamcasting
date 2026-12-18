-- 362 테스트 기록 구분 규칙 (2026-12-18, David 승인, 스모크 테스트 준비)
-- 서버에는 MCP로 qa_test_tag_rule 이름으로 반영됨. 이 파일은 같은 내용의 기록.
-- 1) 테스트 도구는 sid를 'qa_'로 시작, 테스트 계정은 profiles.test_tag에 'qa' 또는 'smoke-YYYYMM'
-- 2) sid를 가진 11개 표에 test_tag 칸, 'qa_' sid면 자동으로 'qa'
-- 3) ux_device는 헤드리스/에뮬레이션 신호(Linux, iOS dpr<3 비PWA, UTC)면 'suspect_bot' (삭제 아님, 집계 제외용 표시)
-- 같은 날 정리: qa 태그 계정 8개, 그 AI 에이전트 14개, 테스트 토론 2개, 자동 점검 봇 기기 924개와 관련 기록을
-- qa_archive 스키마에 백업한 뒤 운영 표에서 삭제(되돌리기: qa_archive.<표>에서 다시 insert).
create or replace function public.qa_tag_by_sid() returns trigger language plpgsql as $$
begin
  if new.test_tag is null and new.sid like 'qa\_%' then new.test_tag := 'qa'; end if;
  return new;
end $$;

create or replace function public.qa_tag_device() returns trigger language plpgsql as $$
begin
  if new.test_tag is null then
    if new.sid like 'qa\_%' then new.test_tag := 'qa';
    elsif new.os = 'Linux' or (new.os = 'iOS' and coalesce(new.dpr,3) < 3 and not coalesce(new.pwa,false)) or new.tz = 'UTC'
      then new.test_tag := 'suspect_bot';
    end if;
  end if;
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['vs_log','out_clicks','ux_events','events','ux_device','device_link','dna_result','invite_gate_use','waitlist','watch_want','guest_cheer'] loop
    execute format('alter table public.%I add column if not exists test_tag text', t);
    execute format('drop trigger if exists trg_qa_tag on public.%I', t);
    if t = 'ux_device' then
      execute format('create trigger trg_qa_tag before insert or update on public.%I for each row execute function public.qa_tag_device()', t);
    else
      execute format('create trigger trg_qa_tag before insert or update on public.%I for each row execute function public.qa_tag_by_sid()', t);
    end if;
  end loop;
end $$;

update public.ux_device set test_tag = test_tag;

create or replace view qa_archive.tagged_summary as
select 'profiles' t, test_tag, count(*) n from public.profiles where test_tag is not null group by 2
union all select 'ux_device', test_tag, count(*) from public.ux_device where test_tag is not null group by 2;
