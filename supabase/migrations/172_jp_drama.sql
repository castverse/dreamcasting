-- 12/5: 일본 드라마와 영화 포함. 카테고리 k2jp(한국 작품의 일본판, 후보 지역 jp)와 jp2k(일본 작품의 한국판, 후보 지역 kr)
-- 다른 세션 수정을 지우지 않도록 서버의 지금 정의를 읽어 필요한 부분만 바꿔 다시 만듦
do $$
declare d text;
begin
  d := pg_get_functiondef('public.dc_cat_region'::regproc);
  if position('''k2jp''' in d) = 0 then
    execute replace(d, 'when ''k2hk'' then ''hk''', 'when ''k2hk'' then ''hk'' when ''k2jp'' then ''jp''');
  end if;
  d := pg_get_functiondef('public.my_style'::regproc);
  if position('k2jp' in d) = 0 then
    execute replace(d, '"k2hk":"hk"}', '"k2hk":"hk","k2jp":"jp"}');
  end if;
  foreach d in array array['role_keepable','yt_apply','yt_targets'] loop
    declare f text := pg_get_functiondef(('public.'||d)::regproc);
    begin
      if position('''jp2k''' in f) = 0 then execute replace(f, '''k2jp'',', '''k2jp'',''jp2k'','); end if;
    end;
  end loop;
end $$;
