-- 262 되돌리기: 새 함수만 지움(표와 데이터는 건드리지 않음. ux_events의 mcp_report 줄은 남김)
drop function if exists public.mcp_taste_dna(bigint);
drop function if exists public.mcp_taste_match(bigint, int);
drop function if exists public._owner_code(uuid);
drop function if exists public.mcp_hype_trend(bigint, text);
drop function if exists public.mcp_chemistry(bigint, text, text);
drop function if exists public.mcp_actor_insight(bigint, text);
drop function if exists public._rtype_words(text);
drop function if exists public._mcp_seen(bigint, uuid, text, jsonb);
drop function if exists public._mcp_person(text);
drop function if exists public._mcp_owner(bigint);
drop function if exists public.my_ai_level();
drop function if exists public._ai_level(uuid);
