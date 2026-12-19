-- 365: 욕설 필터 세 단계(12/18 David): 허용, 가림(●●), 차단
-- 배경: 스모크 테스트에서 "이영애 미모"가 띄어쓰기를 지운 비교로 "애미"에 걸리고, "존잘"은 막히고 "존예"는 통과
-- 1) bad_word.act: block(성적 표현, 혐오 표현, 유해) / mask(일반 욕설). 공개 목록 위에 우리 판단을 따로 쌓음(src='castverse')
-- 2) 두 글자 이하 낱말은 띄어쓰기로 나뉜 낱말 안에서만 찾음(낱말 경계를 넘는 우연한 겹침 방지). 세 글자 이상은 예전처럼 붙여서도 찾음(띄어 쓰기 우회 방지)
-- 3) text_bad()는 차단 단계만 돌려줌(post_talk, post_thread 등 기존 호출은 그대로 차단만 함)
-- 4) text_mask()가 가림 단계 낱말을 ●로 바꾸고, text_guard 트리거가 저장 전에 바꿔 넣음. 닉네임은 가림 대신 차단
-- 5) text_flag에 가림 처리한 낱말을 남겨(차단은 저장이 되돌려지므로 기록되지 않음) 주 1회 검토(오탐이면 bad_word_allow에, 새 욕설이면 bad_word에)

alter table public.bad_word add column if not exists act text not null default 'mask';
update public.bad_word set act = 'block' where cat in ('sexual', 'harmful');
-- 혐오 표현(지역, 성별, 인종, 장애)은 가림이 아니라 차단
update public.bad_word set act = 'block', cat = 'hate'
 where w in ('한녀', '흑형', '칭총', '왜놈', '양키', '짱깨', '짱개', '애자', '쪽발', '흉자', '노무', '김치녀', '된장녀', '한남충', '틀딱', '급식충', '맘충', '병신', '장애인새끼');
-- 팬덤 칭찬 은어(존, 졸, 쫀 + 칭찬말)는 허용
insert into public.bad_word_allow(w)
select x from unnest(array['존잘', '존예', '존멋', '존맛', '존잼', '존귀', '존좋', '존똑', '졸잘', '졸예', '졸멋', '졸맛', '졸잼', '졸좋', '쫀맛', '쫀귀', '존잘남', '존예녀']) x
where not exists (select 1 from public.bad_word_allow a where a.w = x);
-- 칭찬 은어는 bad_word에서 지우지 않음(허용 목록이 검사 전에 지우므로 같은 효과, 운영은 지우는 문장 없이 반영)

create table if not exists public.text_flag (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id uuid,
  tbl text,
  col text,
  act text,
  word text,
  sample text
);
alter table public.text_flag enable row level security;
revoke all on public.text_flag from anon, authenticated;

-- 낱말 찾기 공통: 차단(block) 또는 가림(mask) 단계 중 하나에서 처음 걸린 낱말
create or replace function public._text_hit(t text, p_act text)
 returns text
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare n text := lower(coalesce(t, '')); a record; toks text[]; c text; hit text;
  sep text := '[\s\.,!\?~\*\^''"`:;/\\|()\[\]{}<>@#\$%&\+=_-]+';
begin
  if n = '' then return null; end if;
  for a in select w from bad_word_allow loop n := replace(n, a.w, ' '); end loop;
  toks := regexp_split_to_array(n, sep);
  select w into hit from bad_word where act = p_act and mode = 'exact' and w = any(toks) limit 1;
  if hit is not null then return hit; end if;
  -- 두 글자 이하: 낱말 안에서만
  select b.w into hit from bad_word b, unnest(toks) k
   where b.act = p_act and b.mode = 'sub' and char_length(b.w) <= 2 and position(b.w in k) > 0 limit 1;
  if hit is not null then return hit; end if;
  -- 세 글자 이상: 띄어쓰기와 부호를 지우고도 찾음
  c := regexp_replace(n, sep, '', 'g');
  select w into hit from bad_word where act = p_act and mode = 'sub' and char_length(w) >= 3 and position(w in c) > 0 limit 1;
  return hit;
end $function$;
revoke execute on function public._text_hit(text, text) from public, anon, authenticated;

create or replace function public.text_bad(t text)
 returns text
 language sql
 stable security definer
 set search_path to 'public'
as $$ select _text_hit(t, 'block') $$;

-- 가림: sub 낱말은 들어간 자리마다, exact 낱말은 낱말 전체일 때만 같은 글자 수의 ●로
-- 옛 하드코딩 필터 is_abusive(post_talk, post_thread가 부름)도 같은 목록과 규칙으로
create or replace function public.is_abusive(txt text)
 returns boolean language sql stable security definer set search_path to 'public'
as $$ select text_bad(txt) is not null $$;

create or replace function public.text_mask(t text)
 returns text
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare o text := coalesce(t, ''); n text; b record; a record; pos int;
begin
  if o = '' then return t; end if;
  n := lower(o);
  for a in select w from bad_word_allow loop n := replace(n, a.w, repeat(' ', char_length(a.w))); end loop;
  for b in select w, mode from bad_word where act = 'mask' order by char_length(w) desc loop
    if b.mode = 'sub' then
      pos := position(b.w in n);
      while pos > 0 loop
        o := overlay(o placing repeat('●', char_length(b.w)) from pos for char_length(b.w));
        n := overlay(n placing repeat('●', char_length(b.w)) from pos for char_length(b.w));
        pos := position(b.w in n);
      end loop;
    elsif position(b.w in n) > 0 then
      pos := position(b.w in n);
      while pos > 0 loop
        if (pos = 1 or substr(n, pos - 1, 1) !~ '[[:alnum:]가-힣]') and (pos + char_length(b.w) > char_length(n) or substr(n, pos + char_length(b.w), 1) !~ '[[:alnum:]가-힣]') then
          o := overlay(o placing repeat('●', char_length(b.w)) from pos for char_length(b.w));
          n := overlay(n placing repeat('●', char_length(b.w)) from pos for char_length(b.w));
        else
          n := overlay(n placing repeat('#', char_length(b.w)) from pos for char_length(b.w));
        end if;
        pos := position(b.w in n);
      end loop;
    end if;
  end loop;
  return o;
end $function$;

create or replace function public.text_guard()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare col text; v text; o text; hit text; m text; j jsonb := '{}'::jsonb;
begin
  if auth.uid() is null then return new; end if;
  foreach col in array tg_argv loop
    v := to_jsonb(new) ->> col;
    if v is null then continue; end if;
    if tg_op = 'UPDATE' then o := to_jsonb(old) ->> col; if v is not distinct from o then continue; end if; end if;
    hit := text_bad(v);
    if hit is null and col = 'nickname' then hit := _text_hit(v, 'mask'); end if;
    if hit is not null then
      raise exception using message = '욕설이나 비속어가 들어간 글은 올릴 수 없어요. 표현을 바꿔 다시 써 주세요', hint = 'text_guard';
    end if;
    hit := _text_hit(v, 'mask');
    if hit is not null then
      m := text_mask(v);
      if m is distinct from v then
        insert into text_flag(user_id, tbl, col, act, word, sample) values (auth.uid(), tg_table_name, col, 'mask', hit, left(v, 200));
        j := j || jsonb_build_object(col, m);
      end if;
    end if;
  end loop;
  if j <> '{}'::jsonb then new := jsonb_populate_record(new, j); end if;
  return new;
end $function$;

-- 주간 검토용(관리자)
create or replace function public.admin_text_flags(days integer default 7)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
begin
  perform admin_check();
  return (select coalesce(jsonb_agg(x order by x->>'n' desc), '[]'::jsonb) from (
    select jsonb_build_object('word', word, 'act', act, 'n', count(*), 'ex', (array_agg(sample order by at desc))[1:3]) x
    from text_flag where at > now() - make_interval(days => days) group by word, act) s);
end $function$;
