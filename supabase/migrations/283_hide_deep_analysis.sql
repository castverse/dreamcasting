-- 283 심화 분석 숨김(12/11 David). 후보별 득표 흐름, 세대와 성별 선호, 같은 픽 사람들의 다른 선택은 T3(유료) 성격이라 화면에서 내리고 공개 실행 권한도 회수
revoke execute on function public.topic_deep(text) from anon, authenticated, public;
revoke execute on function public.deep_unlock_buy(text) from anon, authenticated, public;
