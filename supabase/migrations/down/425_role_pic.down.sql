-- 화면만 되돌릴 때는 이 파일 대신: update app_config set v = '{"on":false}' where k = 'role_pic'; select arc_today_refresh();
create or replace function public._arc_role_j(v _arc_role_v) returns jsonb language sql stable set search_path to 'public' as $$
  select jsonb_build_object('id', v.id, 'ch', v.ch, 'o', v.orig, 'op', v.orig_pid, 'img', _arc_face(v.orig_pid), 't', v.title, 'y', v.y, 'po', v.poster, 'rt', v.rtype) $$;
do $do$ declare f text := pg_get_functiondef('public._arc_today_calc(date)'::regprocedure); begin
  execute replace(f, $b$exists (select 1 from role_pic rp where rp.k = _role_key(v.wkey, v.title, v.ch) and rp.ok and rp.cw >= 600)$b$,
    $a$_arc_face(v.orig_pid) is not null and not exists (select 1 from arc_img_small m where m.path = _arc_face(v.orig_pid))$a$); end $do$;
do $do$ declare f text := pg_get_functiondef('public.arc_roles(text,integer,integer)'::regprocedure); begin
  execute replace(f, 'exists (select 1 from role_pic rp where rp.k = _role_key(r.wkey, r.title, r.ch) and rp.ok) desc', '(r.orig_pid is not null) desc'); end $do$;
drop function if exists public.role_pics(bigint[]);
update app_config set v = '{"on":false}' where k = 'role_pic';
select arc_today_refresh();
-- 표 role_pic과 배역 연결(roles.orig_pid)은 그대로 둠. 연결 전 값은 backup.roles_날짜
