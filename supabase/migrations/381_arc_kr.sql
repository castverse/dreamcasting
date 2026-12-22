-- 381 한국 작품 도감 보강 스위치(12/22 David). Edge Function krlist sync가 작품을 넣으려면 켜져 있어야 함(처음엔 꺼짐)
insert into app_config(k, v) values ('arc_kr', '{"on":false}') on conflict (k) do nothing;
