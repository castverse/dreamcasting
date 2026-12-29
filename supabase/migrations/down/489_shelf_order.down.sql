-- 489 되돌리기: 함수만 없앰. 표(user_shelf_order)와 기록은 남김
drop function if exists public.shelf_order_get();
drop function if exists public.shelf_order_put(text[]);
