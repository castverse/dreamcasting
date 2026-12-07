-- 184 공유 전용 짧은 주소(12/6 David 결정): 공유할 때마다 그 카드 이미지를 X, 카카오 미리보기로 보여 주고 누르면 해당 배우나 판으로 보냄
-- 쓰기는 Edge Function share(서비스 키)만. 카드 이미지는 공개 버킷 share에 저장(사진 없는 글자 카드)
create table if not exists public.share_link (
  code text primary key,
  uid uuid,
  kind text,
  dest text not null,
  title text,
  descr text,
  img text,
  hits int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.share_link enable row level security;
create index if not exists share_link_uid_at on public.share_link(uid, created_at);
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('share', 'share', true, 3145728, array['image/png','image/jpeg'])
on conflict (id) do nothing;
create or replace function public.share_hit(c text) returns void language sql security definer set search_path = public as $$
  update share_link set hits = hits + 1 where code = c $$;
revoke execute on function public.share_hit(text) from public, anon, authenticated;
