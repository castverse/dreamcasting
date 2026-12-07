-- 12/6 David: 나 탭 명함 원형 링 안에 내 아바타(프리셋 또는 직접 올린 사진)
alter table profiles add column if not exists avatar text;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('avatars','avatars',true,524288,array['image/webp','image/jpeg','image/png'])
on conflict (id) do update set public=true,file_size_limit=524288,allowed_mime_types=array['image/webp','image/jpeg','image/png'];
drop policy if exists "avatar own insert" on storage.objects;
drop policy if exists "avatar own update" on storage.objects;
drop policy if exists "avatar own delete" on storage.objects;
create policy "avatar own insert" on storage.objects for insert to authenticated with check (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "avatar own update" on storage.objects for update to authenticated using (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "avatar own delete" on storage.objects for delete to authenticated using (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create or replace function public.set_avatar(a text) returns text
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me(); v text := nullif(btrim(coalesce(a,'')),'');
begin
  if v is not null and v !~ '^p:([1-9]|1[0-2])$' and v !~ ('^' || u::text || '/[A-Za-z0-9._-]{1,60}$') then
    raise exception '고를 수 없는 아바타예요';
  end if;
  update profiles set avatar = v where id = u;
  return v;
end $$;
revoke all on function public.set_avatar(text) from public, anon;
grant execute on function public.set_avatar(text) to authenticated;
-- user_page 프로필에 avatar 추가(서버의 지금 정의를 기준으로 고침)
do $$ declare d text := pg_get_functiondef('public.user_page'::regproc); begin
 if position('''avatar''' in d)=0 then d := replace(d, '''bio'', p.bio,', '''bio'', p.bio, ''avatar'', p.avatar,'); execute d; end if; end $$;
-- 193b: 지난 사진 지우기(remove)에 필요한 내 폴더 읽기
drop policy if exists "avatar own select" on storage.objects;
create policy "avatar own select" on storage.objects for select to authenticated using (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
