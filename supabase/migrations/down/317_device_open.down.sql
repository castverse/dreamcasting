drop function if exists public.device_ticket_take(text, text);
drop function if exists public.mcp_device_link(bigint);
drop table if exists public.device_tickets;
delete from app_config where k = 'device_open';
