-- 357 되돌리기 요지: votes_agent_w, _ai_rebalance, votes_agent_rb를 is_agent_member 기준(242)으로, mart 뷰 4개의 by_agent를 is_agent_member(user_id) / member_kind 'agent'로 되돌림.
-- save_member_start, save_code_issue, my_save_state, device_code_take, _save_norm 삭제. guest_save 표와 votes.by_agent, device_tickets.code_hash 칸은 남김(삭제 대신 숨김 원칙).
-- mcp_device_link는 code 줄을 빼고 317 정의로. tag_test_profile은 'saved' 예외를 뺌. 저장 코드 게스트(member_kind saved) 계정이 있으면 제약을 되돌리기 전에 확인할 것.
drop function if exists public.save_member_start(text);
drop function if exists public.save_code_issue();
drop function if exists public.my_save_state();
drop function if exists public.device_code_take(text, text, text);
