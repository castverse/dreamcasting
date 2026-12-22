drop function if exists public.pm_one(bigint);
drop function if exists public.find_more(text);
drop function if exists public.findable_set(boolean);
drop function if exists public.findable_get();
drop function if exists public._can_findable(uuid);
alter table public.profiles drop column if exists findable;
