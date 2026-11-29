-- 105 욕설, 비속어 필터
-- 사전: supabase/seed/bad_words.tsv (korean-profanity-filter Apache-2.0, badwords-ko MIT. 라이선스는 seed/LICENSE.*)
--   mode sub: 공백과 문장부호를 뺀 글 안에 들어 있으면 막음 / exact: 낱말이 그 말 자체일 때만 막음(미친, 씹 처럼 일반어와 겹치는 것)
--   bad_word_allow: 막으면 안 되는 일반어(시발점, 사발면, 곱씹 등)를 먼저 지운 뒤 검사
-- 유저가 직접 쓰는 글(댓글, 토론, 팬 게시글, 케미 노트, 팬 포스터 한마디, 후보 추천 이유, 닉네임, 소개, 팀 이유, 인생작 메모, 유저 판 제목)에
-- 트리거로 적용. 로그인 유저 요청일 때만 검사(운영 배치와 서비스 키 작업은 통과).
create table if not exists bad_word (w text primary key, mode text not null default 'sub' check (mode in ('sub','exact')), cat text not null default 'profanity', src text not null default '');
create table if not exists bad_word_allow (w text primary key);
alter table bad_word enable row level security;
alter table bad_word_allow enable row level security;
insert into bad_word_allow(w) values ('시발점'),('시발역'),('시발택시'),('시발권'),('사발면'),('곱씹'),('씹어'),('씹는'),('씹히'),('곱씹어'),('앰버'),('덕후'),('쫓아'),('좇아'),('미친듯'),('개봉'),('개인'),('개월'),('개그'),('개발'),('개성'),('개막'),('개편'),('개최'),('개념'),('개선'),('개척'),('개명'),('개사'),('개입')
on conflict do nothing;

create or replace function public.text_bad(t text) returns text language plpgsql stable security definer set search_path to 'public' as $$
declare n text := lower(coalesce(t, '')); a record; toks text[]; c text; hit text;
begin
  if n = '' then return null; end if;
  for a in select w from bad_word_allow loop n := replace(n, a.w, ' '); end loop;
  toks := regexp_split_to_array(n, '[\s\.,!\?~\*\^''"`:;/\\|()\[\]{}<>@#\$%&\+=_-]+');
  select w into hit from bad_word where mode = 'exact' and w = any(toks) limit 1;
  if hit is not null then return hit; end if;
  c := regexp_replace(n, '[\s\.,!\?~\*\^''"`:;/\\|()\[\]{}<>@#\$%&\+=_-]+', '', 'g');
  select w into hit from bad_word where mode = 'sub' and position(w in c) > 0 limit 1;
  return hit;
end $$;
revoke execute on function public.text_bad(text) from public, anon, authenticated;

-- 운영 화면에서 시험해 보기
create or replace function public.text_test(t text) returns text language plpgsql stable security definer set search_path to 'public' as $$
begin perform op_check(); return text_bad(t); end $$;

create or replace function public.text_guard() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare col text; v text; o text; hit text;
begin
  if auth.uid() is null then return new; end if;
  foreach col in array tg_argv loop
    v := to_jsonb(new) ->> col;
    if tg_op = 'UPDATE' then o := to_jsonb(old) ->> col; if v is not distinct from o then continue; end if; end if;
    hit := text_bad(v);
    if hit is not null then
      raise exception using message = '욕설이나 비속어가 들어간 글은 올릴 수 없어요. 표현을 바꿔 다시 써 주세요', hint = 'text_guard';
    end if;
  end loop;
  return new;
end $$;

do $$ declare t record;
begin
  for t in select * from (values ('comments','body'),('thread_comments','body'),('fan_posts','body'),('chem_notes','body'),('fan_art','caption'),
      ('candidates','pitch'),('profiles','nickname,bio'),('sheets','reason'),('collection','note')) x(tb, cols) loop
    execute format('drop trigger if exists text_guard on public.%I', t.tb);
    execute format('create trigger text_guard before insert or update on public.%I for each row execute function public.text_guard(%s)',
      t.tb, (select string_agg(quote_literal(c), ',') from unnest(string_to_array(t.cols, ',')) c));
  end loop;
end $$;
-- 유저가 제안한 판 제목
drop trigger if exists text_guard on public.topics;
create trigger text_guard before insert or update of title on public.topics for each row when (new.user_made) execute function public.text_guard('title');
