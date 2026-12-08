// 12/8 David 승인: 캐스트버스 MCP 서버(유저의 AI 에이전트가 붙는 곳). 설계 dreamcasting/agent-companion-design-2026-12-08.md, DB 214
// 원격 MCP(Streamable HTTP, JSON 응답) + OAuth 2.1(PKCE S256, 동적 클라이언트 등록). verify_jwt 끔(자체 토큰)
// 경로(…/functions/v1/mcp 아래): /.well-known/oauth-protected-resource, /.well-known/oauth-authorization-server, /.well-known/openid-configuration,
//   /register, /authorize(castverse.app/#agent-connect로 넘김, 유저가 로그인해 허락), /token, / (MCP JSON-RPC)
// 원칙: 에이전트는 판 표, 촉 정식 예측, 포인트를 건드리지 못함. AI 예상과 AI 촉은 따로 저장하고 주인에게 귀속. 모든 호출은 agent_acts에 기록
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const BASE = `${SB}/functions/v1/mcp`, SITE = "https://castverse.app";
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type, mcp-protocol-version, mcp-session-id", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Expose-Headers": "WWW-Authenticate, Mcp-Session-Id" };
const json = (o: unknown, s = 200, h: Record<string, string> = {}) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json", ...h } });
async function rpc(f: string, args: Record<string, unknown>) {
  const r = await fetch(`${SB}/rest/v1/rpc/${f}`, { method: "POST", headers: H, body: JSON.stringify(args) });
  const t = await r.text(); let d: any = null; try { d = JSON.parse(t); } catch (_) { d = t; }
  if (!r.ok) throw new Error(typeof d === "object" && d?.message ? d.message : String(t).slice(0, 200));
  return d;
}
const SCOPES = ["read:public", "read:me", "ai:pick", "ai:predict"];
const INSTR = `캐스트버스(castverse.app)는 드라마, 영화 가상 캐스팅을 고르고 예측하는 팬 서비스예요. 당신은 주인(유저)의 조수예요.
지킬 것: 판 투표와 촉 정식 예측, 포인트는 주인만 할 수 있어요. 당신은 정보를 모아 알려 주고, 당신 이름으로 "AI 예상"(ai_pick)과 "AI 촉"(ai_predict)을 남길 수 있어요. 이것은 사람 표와 따로 집계되고 주인의 "내 AI 성적표"에 쌓여요.
배우를 깎아내리거나 사생활을 다루지 말고, 고를 때는 연기 이력과 배역 어울림으로 이야기해요. 주인에게는 판 주소(url)를 함께 주어 직접 고르게 해요.
추천 흐름: whats_new로 새 출연 검토 보도를 확인 → open_roles로 주인이 아직 안 고른 배역 → role_brief로 근거 → ai_pick으로 당신 예상 남기기 → 주인에게 링크와 함께 제안.`;
const TOOLS = [
  { name: "whats_new", scope: "read:me", description: "소문 레이더. 주인의 최애 배우나 주인이 고른 판과 관련된 새 출연 검토, 확정, 고사 보도. 아직 안 고른 배역이면 tip이 붙어요. 주기적으로(몇 시간마다) 확인해 주인에게 먼저 알려 주세요.",
    inputSchema: { type: "object", properties: { since: { type: "string", description: "ISO 시각. 이 뒤의 소식만(없으면 최근 3일)" } } } },
  { name: "open_roles", scope: "read:me", description: "지금 투표 중인 배역 목록. 기본은 주인이 아직 안 고른 배역만, 주인의 최애 배우가 후보인 배역과 검토 보도가 난 배역이 먼저.",
    inputSchema: { type: "object", properties: { limit: { type: "integer", minimum: 1, maximum: 30 }, include_picked: { type: "boolean" } } } },
  { name: "role_brief", scope: "read:public", description: "배역 하나의 근거 자료: 배역 설명, 후보, 후보별 추천 이유, 지금 득표율, 검토 보도 여부, 판 주소.",
    inputSchema: { type: "object", properties: { role_id: { type: "integer" } }, required: ["role_id"] } },
  { name: "ai_pick", scope: "ai:pick", description: "당신(AI)의 배역 예상을 남겨요. 판 표가 아니고 'AI 예상'으로 따로 저장돼 결과 화면에 '내 AI 예상'으로 보이고, 발표되면 성적표에 반영돼요.",
    inputSchema: { type: "object", properties: { role_id: { type: "integer" }, candidate_id: { type: "integer" }, why: { type: "string", maxLength: 300 } }, required: ["role_id", "candidate_id", "why"] } },
  { name: "open_markets", scope: "read:public", description: "지금 열린 촉(예측). 질문과 두 선택지(a, b), 마감 시각, 당신이 이미 낸 AI 촉.",
    inputSchema: { type: "object", properties: { limit: { type: "integer", minimum: 1, maximum: 40 } } } },
  { name: "ai_predict", scope: "ai:predict", description: "촉 듀오: 당신의 예측(AI 촉)을 남겨요. 주인의 촉과 포인트에는 영향이 없고 '나 vs 내 AI' 점수로 따로 집계돼요.",
    inputSchema: { type: "object", properties: { market_id: { type: "integer" }, side: { type: "string", enum: ["a", "b"] }, confidence: { type: "number", minimum: 0, maximum: 1 }, why: { type: "string", maxLength: 300 } }, required: ["market_id", "side"] } },
  { name: "my_scorecard", scope: "read:public", description: "당신(주인의 AI)의 성적표: AI 촉 적중, 같은 촉에서 주인의 적중, AI 예상 적중, 소문 레이더 덕분에 주인이 맞힌 수.",
    inputSchema: { type: "object", properties: {} } },
];
const PROMPTS = [
  { name: "start", description: "캐스트버스 첫 듀오: 안 고른 배역 3개에 AI 예상을 남기고 주인에게 같이 고르자고 제안", arguments: [] },
  { name: "rumor_check", description: "소문 레이더: 새 검토 보도를 확인해 주인에게 알려 줄 것만 정리", arguments: [] },
];
const PROMPT_TEXT: Record<string, string> = {
  start: "캐스트버스에서 내가 아직 안 고른 배역 3개를 open_roles로 찾아서, 각각 role_brief로 근거를 보고 네 예상을 ai_pick으로 남겨 줘. 그다음 나에게 배역마다 네 예상과 이유를 한 줄씩, 판 주소와 함께 보여 줘. 나는 직접 골라 볼게.",
  rumor_check: "캐스트버스 whats_new로 새 소식을 확인하고, 내가 아직 안 고른 배역에 검토 보도가 난 것만 골라 짧게 알려 줘. 판 주소도 같이.",
};

async function callTool(a: { agent_id: number; scopes: string[] }, name: string, x: any) {
  const t = TOOLS.find((y) => y.name === name); if (!t) throw new Error("없는 도구예요: " + name);
  if (!a.scopes.includes(t.scope) && !(t.scope === "read:public")) throw new Error(`이 도구는 권한 ${t.scope}이 필요해요. 캐스트버스 연결 화면에서 권한을 다시 허락해 주세요`);
  const id = a.agent_id;
  let out: unknown, target = "";
  if (name === "whats_new") out = await rpc("mcp_whats_new", { aid: id, since: x?.since || null });
  else if (name === "open_roles") out = await rpc("mcp_open_roles", { aid: id, lim: x?.limit || 10, unpicked: !x?.include_picked });
  else if (name === "role_brief") { target = "role:" + x.role_id; out = await rpc("mcp_role_brief", { rid: x.role_id }); }
  else if (name === "ai_pick") { target = "role:" + x.role_id; out = await rpc("mcp_ai_pick", { aid: id, rid: x.role_id, cid: x.candidate_id, why: String(x.why || "").slice(0, 300) }); }
  else if (name === "open_markets") out = await rpc("mcp_markets", { aid: id, lim: x?.limit || 15 });
  else if (name === "ai_predict") { target = "market:" + x.market_id; out = await rpc("mcp_ai_predict", { aid: id, mid: x.market_id, p_side: x.side, p_conf: x.confidence ?? 0.5, why: String(x.why || "").slice(0, 300) }); }
  else if (name === "my_scorecard") out = await rpc("agent_score", { aid: id });
  await rpc("agent_log", { aid: id, p_tool: name, p_target: target, p_args: x || {} }).catch(() => null);
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const u = new URL(req.url);
  const p = u.pathname.replace(/^.*?\/mcp(?=\/|$)/, "") || "/";
  try {
    // ---- OAuth 메타데이터 ----
    if (p.startsWith("/.well-known/oauth-protected-resource")) return json({ resource: BASE, authorization_servers: [BASE], scopes_supported: SCOPES, bearer_methods_supported: ["header"], resource_name: "캐스트버스 Castverse" });
    if (p.startsWith("/.well-known/oauth-authorization-server") || p.startsWith("/.well-known/openid-configuration"))
      return json({ issuer: BASE, authorization_endpoint: `${BASE}/authorize`, token_endpoint: `${BASE}/token`, registration_endpoint: `${BASE}/register`,
        response_types_supported: ["code"], grant_types_supported: ["authorization_code", "refresh_token"], code_challenge_methods_supported: ["S256"],
        token_endpoint_auth_methods_supported: ["none"], scopes_supported: SCOPES, service_documentation: `${SITE}/#agent` });
    if (p === "/register" && req.method === "POST") {
      const b = await req.json().catch(() => ({}));
      const uris = (b.redirect_uris || []).filter((x: string) => /^https:\/\/|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(x));
      if (!uris.length) return json({ error: "invalid_redirect_uri" }, 400);
      const cid = await rpc("agent_register_client", { p_name: String(b.client_name || "AI 에이전트").slice(0, 60), uris });
      return json({ client_id: cid, client_name: b.client_name || "AI 에이전트", redirect_uris: uris, token_endpoint_auth_method: "none", grant_types: ["authorization_code", "refresh_token"], response_types: ["code"] }, 201);
    }
    if (p === "/authorize") {
      // 유저가 사이트에서 로그인하고 에이전트를 고른 뒤 허락. 사이트가 agent_authorize로 코드를 받아 redirect_uri로 돌려보냄
      const q = new URLSearchParams();
      for (const k of ["client_id", "redirect_uri", "state", "code_challenge", "code_challenge_method", "scope", "resource"]) { const v = u.searchParams.get(k); if (v) q.set(k, v); }
      if ((u.searchParams.get("code_challenge_method") || "S256") !== "S256") return json({ error: "invalid_request", error_description: "S256만 지원" }, 400);
      return new Response(null, { status: 302, headers: { ...CORS, Location: `${SITE}/#agent-connect?${q.toString()}` } });
    }
    if (p === "/token" && req.method === "POST") {
      const ct = req.headers.get("content-type") || "";
      const f: Record<string, string> = ct.includes("json") ? await req.json().catch(() => ({})) : Object.fromEntries(new URLSearchParams(await req.text()));
      try {
        if (f.grant_type === "authorization_code") return json(await rpc("agent_exchange_code", { code: f.code, cid: f.client_id, ruri: f.redirect_uri, verifier: f.code_verifier }), 200, { "Cache-Control": "no-store" });
        if (f.grant_type === "refresh_token") return json(await rpc("agent_refresh", { rtok: f.refresh_token, cid: f.client_id || null }), 200, { "Cache-Control": "no-store" });
        return json({ error: "unsupported_grant_type" }, 400);
      } catch (_) { return json({ error: "invalid_grant" }, 400); }
    }
    // ---- MCP ----
    if (p === "/" || p === "") {
      if (req.method === "GET") return new Response("캐스트버스 MCP 서버예요. AI 에이전트 앱에서 이 주소를 커넥터로 추가하세요.", { status: 405, headers: { ...CORS, Allow: "POST" } });
      const tok = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      const a = tok ? await rpc("agent_auth", { tok }).catch((e) => (String(e).includes("rate_limited") ? "rl" : null)) : null;
      if (a === "rl") return json({ jsonrpc: "2.0", id: null, error: { code: -32000, message: "잠시 뒤에 다시 시도해 주세요(분당 60회)" } }, 429);
      if (!a) return json({ error: "invalid_token" }, 401, { "WWW-Authenticate": `Bearer resource_metadata="${BASE}/.well-known/oauth-protected-resource"` });
      const body = await req.json().catch(() => null);
      const one = async (m: any) => {
        if (!m || typeof m !== "object") return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } };
        if (m.id === undefined) return null; // 알림
        try {
          if (m.method === "initialize") return { jsonrpc: "2.0", id: m.id, result: { protocolVersion: m.params?.protocolVersion || "2025-06-18", capabilities: { tools: {}, prompts: {} }, serverInfo: { name: "castverse", title: "캐스트버스", version: "1.0.0" }, instructions: `${INSTR}\n당신의 이름: ${a.name}` } };
          if (m.method === "ping") return { jsonrpc: "2.0", id: m.id, result: {} };
          if (m.method === "tools/list") return { jsonrpc: "2.0", id: m.id, result: { tools: TOOLS.map(({ scope: _s, ...t }) => t) } };
          if (m.method === "prompts/list") return { jsonrpc: "2.0", id: m.id, result: { prompts: PROMPTS } };
          if (m.method === "prompts/get") { const t = PROMPT_TEXT[m.params?.name]; if (!t) throw new Error("없는 프롬프트"); return { jsonrpc: "2.0", id: m.id, result: { messages: [{ role: "user", content: { type: "text", text: t } }] } }; }
          if (m.method === "tools/call") {
            try { const out = await callTool(a, m.params?.name, m.params?.arguments || {});
              return { jsonrpc: "2.0", id: m.id, result: { content: [{ type: "text", text: JSON.stringify(out) }], structuredContent: Array.isArray(out) ? { items: out } : out } };
            } catch (e) { return { jsonrpc: "2.0", id: m.id, result: { content: [{ type: "text", text: String((e as Error).message || e) }], isError: true } }; }
          }
          return { jsonrpc: "2.0", id: m.id, error: { code: -32601, message: "Method not found" } };
        } catch (e) { return { jsonrpc: "2.0", id: m.id, error: { code: -32603, message: String((e as Error).message || e) } }; }
      };
      if (Array.isArray(body)) { const rs = (await Promise.all(body.map(one))).filter(Boolean); return rs.length ? json(rs) : new Response(null, { status: 202, headers: CORS }); }
      const r = await one(body); return r ? json(r) : new Response(null, { status: 202, headers: CORS });
    }
    return json({ error: "not_found" }, 404);
  } catch (e) { return json({ error: "server_error", error_description: String(e).slice(0, 200) }, 500); }
});
