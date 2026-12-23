-- 숨긴 글을 먼저 되살린 뒤 걷어 냄
update fan_posts f set hidden = false from post_hide h where h.kind = 'fan' and h.ref = f.id and h.status in ('hidden','confirmed');
update thread_comments c set deleted = false from post_hide h where h.kind = 'talk' and h.ref = c.id and h.status in ('hidden','confirmed');
drop trigger if exists text_guard on public.perf_scores;
drop function if exists public.post_report(text, bigint, text), public.admin_post_reports(boolean), public.admin_post_report_set(text, bigint, text), public._post_mem(text, bigint), public._post_show(text, bigint, boolean);
drop table if exists public.post_report, public.post_hide;
delete from app_config where k = 'post_report';
