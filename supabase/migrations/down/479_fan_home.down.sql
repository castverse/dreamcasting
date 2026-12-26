-- 함수만 거둠. 고른 기록이 든 표(fan_cast, fan_like)와 배역 목록(fan_role)은 남김
drop function if exists fan_home(text, text, text);
drop function if exists fan_like_put(text, bigint, text, text);
drop function if exists fan_cast_put(text, text, bigint, bigint, boolean, text);
drop function if exists fan_more(text, bigint, text);
drop function if exists fan_role_fill();
