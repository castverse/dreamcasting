drop function if exists public.device_meta_put(text, jsonb);
delete from app_config where k = 'device_meta';
-- device_link.dev 칸은 남겨 둠(무인 작업 삭제 금지)
