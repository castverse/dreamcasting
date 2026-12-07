-- 12/6: 수상 소식을 배우 페이지 수상 기록에 바로 반영.
-- Wikidata(P166)는 시상 뒤 반영이 늦어서, 지금 소식(newsfeed)이 수상 기사를 모으면 AI가 "배우 본인이 실제로 받은 상"만 뽑아 여기에 넣음.
-- honors가 Wikidata 기록과 합쳐 돌려줌(출처 표시 news). 후보 지명, 작품상은 넣지 않음. 잘못 뽑힌 줄은 ok=false로 숨김
create table if not exists public.award_news (
  id bigserial primary key,
  name text not null,
  award text not null,
  year int,
  work text,
  url text,
  news_id bigint references public.news_item(id) on delete set null,
  ok boolean not null default true,
  created_at timestamptz not null default now(),
  unique (name, award, year)
);
alter table public.award_news enable row level security;
-- 읽기와 쓰기는 Edge Function(서비스 키)만. 화면은 honors를 거쳐 받음
revoke all on public.award_news from anon, authenticated;
create index if not exists award_news_name on public.award_news(name) where ok;

-- 같은 상을 기사마다 다르게 부른 경우(예: "LA비평가협회상 여우주연상"과 "LA비평가협회상 주연상") 하나만 남김:
-- 같은 배우, 같은 해, 같은 작품, 시상식 이름(첫 낱말)이 같으면 새 줄은 넣지 않음
create or replace function public.award_news_dedupe() returns trigger language plpgsql as $$
begin
  if exists (select 1 from public.award_news a where a.name = new.name and a.year is not distinct from new.year
      and coalesce(a.work, '') = coalesce(new.work, '') and split_part(a.award, ' ', 1) = split_part(new.award, ' ', 1)) then
    return null;
  end if;
  return new;
end $$;
drop trigger if exists award_news_dedupe on public.award_news;
create trigger award_news_dedupe before insert on public.award_news for each row execute function public.award_news_dedupe();
