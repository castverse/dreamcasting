-- 319 되돌리기: 이 마이그레이션이 만든 읽기 함수 3개만 지움(표와 데이터 변화 없음)
drop function if exists public.attr_topic_chips(text[]);
drop function if exists public.attr_review_queue(int);
drop function if exists public._attr_label(text, text);
