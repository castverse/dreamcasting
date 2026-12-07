-- 12/6 David: "주연 두 사람이 《듄: 파트 2》에서도 함께 나왔어요"처럼 같은 시리즈(속편, 시즌, 파트)라 새로울 게 없는 카드는 빼기
create or replace function public.title_stem(t text) returns text language sql immutable as $$
  select regexp_replace(
    regexp_replace(
      split_part(split_part(split_part(lower(coalesce(t,'')),':',1),'：',1),' - ',1),
      '\s*(part|파트|시즌|season|chapter|챕터|vol\.?|volume|제)?\s*([0-9]+|[ivx]+)\s*(부|편|장)?\s*$','','i'),
    '[^[:alnum:]가-힣]','','g')
$$;
create or replace function public.same_franchise(a text, ae text, b text, be text) returns boolean language sql immutable as $$
  select exists(select 1 from (values (title_stem(a),title_stem(b)),(title_stem(ae),title_stem(be))) v(x,y)
    where char_length(x)>=2 and char_length(y)>=2 and (x=y or x like y||'%' or y like x||'%'))
$$;
do $$ declare d text := pg_get_functiondef('public.work_trivia'::regproc); begin
  if position('same_franchise' in d)=0 then
    d := replace(d, 'and c1.work_id<>w.id', 'and c1.work_id<>w.id and not same_franchise(w.title,w.title_en,ow.title,ow.title_en)');
    execute d;
  end if; end $$;
