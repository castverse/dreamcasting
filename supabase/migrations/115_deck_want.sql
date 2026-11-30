-- 115 vote_deck(lim, want): 작품 상세, 배우 페이지에서 'VS 한판에서 투표'를 누르면 그 판을 맨 앞에 넣어 카드로 바로 열기 위해
-- want로 지정한 판은 점수 +1000, 이미 다 투표한 판이어도 빠지지 않음
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('public.vote_deck(integer)'::regprocedure);
  n := replace(d, 'vote_deck(lim integer DEFAULT 12)', 'vote_deck(lim integer DEFAULT 12, want text DEFAULT NULL::text)');
  n := replace(n, '- case when b.mine >= b.nroles then 100 else 0 end', '- case when b.mine >= b.nroles and b.id is distinct from want then 100 else 0 end + case when b.id = want then 1000 else 0 end');
  if n = d or position('want text' in n) = 0 or position('b.id = want' in n) = 0 then raise exception 'patch failed'; end if;
  drop function public.vote_deck(integer);
  execute n;
end $$;
grant execute on function public.vote_deck(integer, text) to anon, authenticated;
