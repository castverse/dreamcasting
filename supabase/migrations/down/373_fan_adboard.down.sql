-- 373 되돌리기: 팬 광고판. 먼저 열린 입찰을 모두 돌려준 뒤 지울 것
-- select award(user_id, amount, '팬 광고 입찰 돌려받음', 'ad:'||id||':back') from ad_bid where status='open';
drop function if exists public.admin_ad_hide(bigint, boolean), public.admin_ad_decide(bigint, boolean, text), public.admin_ad_list(text),
  public.ad_review_set(bigint, text, jsonb), public.ad_review_todo(int), public.ad_hall(text, text, int), public.my_ads(),
  public.ad_report_put(bigint, text), public.ad_hit(bigint, boolean), public.ad_serve(text, text), public.ad_close(date),
  public.ad_bid_withdraw(bigint), public.ad_bid_put(text, text, date, int, bigint), public.ad_slot_days(text, text, int),
  public.ad_creative_put(bigint, text, text, text, text, int, text, text, text, text, bigint), public._ad_slot_ok(text, text),
  public._ad_closed(date), public._ad_horizon(uuid), public._ad_tier(int), public._ad_burned(uuid), public._ad_floor(text), public._kst_today(), public._ad_on();
drop table if exists public.ad_report, public.ad_run, public.ad_bid, public.ad_creative;
delete from app_config where k = 'ad_board';
select cron.unschedule('dc-ad-close'); select cron.unschedule('dc-ad-review');
