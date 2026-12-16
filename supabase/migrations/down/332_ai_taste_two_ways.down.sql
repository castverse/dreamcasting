update public.app_config set v = jsonb_set(v, '{on}', 'false') where k in ('ai_rewards','taste_mcp');
drop trigger if exists agent_codes_provider on public.agent_codes;
drop function if exists public._agent_code_provider();
drop function if exists public.mcp_dna_submit(bigint, bigint, jsonb);
drop function if exists public.mcp_dna_quiz(bigint);
-- dna_quiz 표와 provider 제약은 남겨 둠(chatgpt, grok 값이 있으면 되돌릴 수 없음)
