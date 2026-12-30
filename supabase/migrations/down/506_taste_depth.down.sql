-- 506 되돌리기. 급하면 스위치만: update app_config set v = v || '{"on": false}' where k = 'taste_depth'
do $do$ begin
  execute replace(pg_get_functiondef('public.first_pick4'::regproc), E'  if coalesce((select v->''on'' = ''true''::jsonb from app_config where k = ''taste_depth''), false) then v_out := public._depth_mix(v_out, p_w, p_a, p_done); end if;\n', '');
end $do$;
drop function if exists public.taste_depth_put(text, text[], bigint[], bigint[]);
drop function if exists public._depth_mix(jsonb, text[], bigint[], bigint[]);
drop function if exists public._depth_rows(text[], bigint[], bigint[], text[], int);
drop function if exists public._taste_depth(text[], bigint[], bigint[]);
drop table if exists public.taste_depth;
delete from app_config where k = 'taste_depth';
