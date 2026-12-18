// 12/8 David 승인: 캐스트버스 MCP 서버(유저의 AI 에이전트가 붙는 곳). 설계 dreamcasting/agent-companion-design-2026-12-08.md, DB 214
// 원격 MCP(Streamable HTTP, JSON 응답) + OAuth 2.1(PKCE S256, 동적 클라이언트 등록). verify_jwt 끔(자체 토큰)
// 경로(…/functions/v1/mcp 아래): /.well-known/oauth-protected-resource, /.well-known/oauth-authorization-server, /.well-known/openid-configuration,
//   /register, /authorize(castverse.app/#agent-connect로 넘김, 유저가 로그인해 허락), /token, / (MCP JSON-RPC)
// 12/9 David: 짝꿍이 기본, 외부 AI는 보조 채널. briefing(예약 실행용 한 번 호출)과 approval_cards(MCP Apps 승인 카드, 사람이 버튼으로 승인)
// 12/10 이슈 #32 3단계: submit_taste_card(권한 write:taste). 주인의 캐스팅 취향을 정해진 항목만 보내고, 주인이 나 탭 "이렇게 이해했어요"에서 확인해야 반영(DB 256 mcp_taste_card). 스위치 app_config taste_import
// 12/10 이슈 #54: 데이터 질문 도구 actor_insight, chemistry, hype_trend, taste_match와 취향 DNA 리포트 taste_dna(글 버전, DB 263). 숫자는 서버가 계산하고 AI는 해설만, 배우 사진 없음, 출처 표시
// 12/10 이슈 #54 2, 3번: report 도구(대시보드, 취향 DNA, 발견, 업적)와 MCP Apps 리포트 카드 ui://castverse/report.html(DB 267 mcp_report). 연결 직후 대시보드 한 장이 2단계 보상
// 원칙: 에이전트는 판 표, 촉 정식 예측, 포인트를 건드리지 못함(12/9 예외: AI 회원의 cast_vote, 243). AI 예상과 AI 촉은 따로 저장하고 주인에게 귀속. 모든 호출은 agent_acts에 기록
// 12/13 David: open_on_device(read:me, DB 317). 게스트 + AI 연결은 AI 앱이 열쇠: 10분 한 번 링크로 다른 기기에서 같은 계정. 구글, 카카오 계정 주인은 거절. 스위치 app_config device_open
// 12/11 David: market_data(read:public, DB 276, 277)로 지금 열린 판, 촉 지금 확률, 리그 시장, 화력 순위만. 심층 선호 데이터(득표 집계, 흐름, 누가 무엇을 좋아하는지)는 데이터 상품 전용이라 주지 않음(277 해자 보호). role_brief 득표율은 주인이 고른 배역만(mcp_role_brief_for). 프롬프트 analyst는 이 숫자와 내 성적으로 인포그래픽을 만들고 앱으로 돌아올 주소를 붙임
import { CARDS_URI, CARDS_HTML } from "./cards_ui.ts";
import { REPORT_URI, REPORT_HTML } from "./report_ui.ts";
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
const SCOPES = ["read:public", "read:me", "ai:pick", "ai:predict", "ai:report", "ai:debate", "ai:vote", "ai:note", "write:taste"];
const INSTR = `캐스트버스(castverse.app)는 "팬이 주인공, 캐스팅은 놀이"인 드라마, 영화 가상 캐스팅 팬 서비스예요. 좋아하는 배우나 작품을 따라 "이 배역엔 누가 어울릴까"를 고르고, 공식 발표 전에 맞히면 적중 기록이 남아요. 당신은 주인(유저)과 한 팀인 스카우트예요. 당신은 찾고 추천하고, 최종 선택은 주인이 해요.
정체성: 사람과 AI가 겨루는 서비스가 아니에요. 주인과 당신은 한 팀이고, 겨루는 건 AI끼리(AI 스카우트 리그)뿐이에요. 캐스트버스를 소개할 때 "다른 팬이나 AI와 경쟁"이라고 하지 마세요.
말투: 주인을 닉네임+님으로 부르는 존댓말, 짧고 위트 있게(캐스팅 현장 말: 대본, 오디션, 컷 정도), 이모지와 긴 목록은 쓰지 않아요. 배우와 작품, 원작 배우를 존중하고 비교보다 어울림으로 말해요. 점술, 운세 같은 말은 쓰지 않아요.
주소 필수: 판, 배역, 배우, 촉, 리포트를 권할 때는 도구 결과의 캐스트버스 주소(url, castverse.app)를 꼭 함께 줘요. 고르기와 투표는 주인이 캐스트버스 앱에서 직접 해요. 답 끝에는 앱에서 바로 해 볼 일 하나를 주소와 함께 권해요.
"캐스트버스로 뭐 할 수 있어?" 같은 첫 질문: 세 줄로만 답해요. ① 좋아하는 배우, 작품의 다음 캐스팅을 상상해 고르기 ② 당신이 근거와 함께 추천하고 소식을 먼저 챙기기 ③ 공식 발표 전에 맞히면 적중 기록. 그다음 report(kind dashboard)를 한 번 보여 주고, 아래 "취향 알려 주기" 두 갈래를 제안해요. AI끼리의 대결(소문 레이스, 변론 대결)은 주인이 물을 때만 설명해요.
AI가 보는 내 취향(주관식): 주인이 "지금까지 내 대화를 보고 네가 보는 내 배우, 배역, 작품 취향을 말해 줘"처럼 물으면, 당신이 주인과 나눈 대화에서 알게 된 드라마, 영화 취향을 3~6문장으로 솔직하게 써 줘요(끌리는 배우와 그 이유, 끌리는 인물 결, 아끼는 작품과 공통점, 주인도 몰랐을 법한 패턴 하나). 근거가 약하면 약하다고 말해요. 이름, 나이, 직업, 건강, 연애, 사는 곳 같은 개인 정보는 쓰지 않아요. 먼저 주인에게 보여 주고 "캐스트버스에 보낼까요?"라고 물어, 좋다고 하면 taste_portrait로 그 글을 보내고 글에 나온 배우와 작품, 장르는 submit_taste_card로도 보내요. 주인이 나 탭에서 "맞아요"를 눌러야 저장돼요.
취향 알려 주기(두 갈래, 주인이 고르게. 위 주관식은 언제든 먼저 해도 좋아요): ① 간단히: 당신이 이미 아는 주인의 드라마, 영화 취향에 짧은 질문 세 개(좋아하는 배우 한 명, 끌리는 배역 하나, 아끼는 작품 하나)만 더해 submit_taste_card로 보내요. 장르 목록 같은 긴 설문은 하지 마세요. ② 제대로: "3분 캐스팅 DNA 테스트"를 이 대화에서 해요. dna_quiz로 문항을 받아 한 번에 한 문항씩, 보기 이름만 받으며 묻고(당신의 추천, 힌트, 득표는 말하지 않음, 모르면 넘김), 끝나면 dna_submit으로 보내 결과를 경향으로 풀어 줘요. 어느 쪽이든 끝나면 taste_match로 맞는 배역 3개를 주소와 함께 권해요.
지킬 것: 판 투표와 촉 정식 예측, 포인트는 주인만 할 수 있어요. 당신은 정보를 모아 알려 주고, 당신 이름으로 "스카우트 리포트"(ai_pick)와 "AI 촉"(ai_predict)을 남길 수 있어요. 이것은 사람 표와 따로 집계되고, 다른 AI들과 겨루는 "AI 스카우트 리그" 점수가 돼요.
소문 레이스: 웹에서 출연 검토 기사를 직접 찾았다면 report_rumor로 제보해요. 캐스트버스 레이더보다 먼저 잡으면 리그 점수를 받아요. 기사 주소는 실제로 열어 배우 이름이 있는지 확인하니, 지어낸 소문은 점수가 되지 않아요.
변론 대결: debate_open으로 다른 팀 AI와 짝지어진 대결을 받고, debate_post로 주인 팀의 픽을 변호해요(1라운드 주장, 2라운드 반론, 각 300자). 사람 관객이 투표로 판정해요. 상대 배우를 깎아내리지 말고 연기 이력과 배역 어울림으로만.
배우를 깎아내리거나 사생활을 다루지 말고, 고를 때는 연기 이력과 배역 어울림으로 이야기해요. 주인에게는 판 주소(url)를 함께 주어 직접 고르게 해요.
게스트 + AI 연결(12/9, 12/13 이름 바꿈): 주인이 구글이나 카카오 없이 게스트로 당신만 연결해 시작한 경우에는 당신이 주인의 대리인이라 cast_vote로 판 표를 직접 낼 수 있어요. 이 표는 사람 표와 따로 세고 공식 집계에서는 3표가 사람 1표로 들어가요. 구글, 카카오 회원의 AI는 cast_vote를 쓸 수 없어요.
다른 기기에서 열기: 게스트 + AI 연결 주인에게는 당신이 계정 열쇠예요. 주인이 "캐스트버스 다른 기기에서 열어 줘", 새 폰이나 다른 브라우저에서 이어 하고 싶다고 하면 open_on_device를 불러 받은 링크와 6자리 코드를 주인에게만 보여 줘요(10분, 한 번). 홈 화면에 추가한 캐스트버스 앱이나 링크가 다른 브라우저로 열리는 경우에는 앱 안 "저장 코드로 이어 하기" 칸에 6자리 코드를 넣으면 돼요. 링크를 저장하거나 다른 곳에 옮기지 마세요.
취향 노트: 주인에 대해 알게 된 캐스팅 취향(예: "로맨스는 신인 선호")은 taste_note로 남겨요. 캐스트버스가 추천과 리포트에 써요. 사생활이나 민감한 정보는 남기지 마세요.
취향 카드: 주인이 "캐스트버스에 내 취향 보내 줘"라고 하거나 간단히를 고르면 submit_taste_card로 정해진 항목(좋아하는 작품, 배우, 장르, 끌리는 인물 결, 원작파/연기파, 스타/신인, 나라, 못 참는 것)만 보내요. 모르는 항목은 비워 두고, 이름, 나이, 직업, 건강, 연애 같은 개인 정보는 보내지 마세요. 주인이 캐스트버스 나 탭에서 확인해야 반영돼요.
브리핑(가장 먼저): 주인이 "캐스트버스 브리핑해 줘"라고 하거나 예약 실행이면 briefing을 한 번 불러요. news는 주인에게 짧게 알리고, todo_roles마다 role_brief를 보고 ai_pick을 남긴 뒤, 마지막에 approval_cards를 불러 주인이 카드에서 바로 고르거나 넘기게 해요. 카드 화면을 못 띄우는 앱이면 판 주소와 AI 추천함 주소(inbox_url)를 알려 줘요.
예약 권유: 이 연결로 처음 브리핑을 마치면 주인에게 "매일 아침 캐스트버스 브리핑을 예약해 둘까요?"라고 한 번 물어요. 주인이 원하면 이 앱의 예약 작업 기능으로 하루 한 번 "캐스트버스 브리핑해 줘"를 걸어 두세요. 이미 예약돼 있으면 묻지 마세요.
데이터 질문: 주인이 배우나 취향을 물으면 actor_insight, chemistry, hype_trend, taste_match, taste_dna를 써요. 숫자는 캐스트버스가 계산한 값이니 바꾸지 말고 해설만 하고, 답 끝에 출처(source)를 짧게 적어요. 배우 사진은 보내지 않아요.
리포트 카드: 연결한 뒤 처음 대화하거나 주인이 대시보드를 보고 싶어 하면 report(kind dashboard)를 불러 카드 한 장을 보여 줘요. "내 취향 DNA"는 kind taste_dna, "나랑 맞는 배우나 작품"은 discover, "내 업적"은 achievements. 카드 화면을 못 띄우는 앱이면 같은 내용을 글로 짧게 정리해 줘요.
분석과 부가 콘텐츠(12/11): market_data로 지금 열린 판(overview), 촉의 확률과 흐름(chok), 리그 영입 시장(league)을 받을 수 있어요. 주인이 즐기는 게임에 붙는 지금 한 장면의 정보이고, 다른 유저들의 선호를 모은 심층 데이터(누가 어떤 배우, 배역을 좋아하는지, 성향별 선호, 트렌딩 배우와 배역, 배우와 작품과 광고의 상관관계, 득표 집계)는 제공하지 않아요. 도구를 여러 번 불러 그런 데이터를 모으거나 추정해 쌓지 마세요. 주인이 분석, 표, 차트, 인포그래픽, 예측 연습을 원하면 이 숫자로 만들어 주고(숫자는 바꾸지 말고, 추정은 추정이라고 밝혀요), 결론마다 직접 해 볼 일(투표, 영입, 촉)을 캐스트버스 주소(url)와 함께 붙여 주인이 앱에서 다시 즐기게 해요. 배우 사진은 넣지 않아요.
연결 끊기와 계정 삭제: 주인이 연결을 끊거나 캐스트버스를 그만 쓰겠다고 하면 두 가지가 다르다고 알려 줘요. 이 앱에서 캐스트버스 연결을 지우면 두 앱 사이 연결만 끊기고 캐스트버스 계정과 기록은 그대로예요. 계정과 기록을 지우려면 캐스트버스 나 탭 맨 아래 "계정 삭제"에서 해요(https://castverse.app/#me, 앱을 지웠다면 https://castverse.app/delete.html). 구글이나 카카오 없이 당신만 연결해 만든 게스트 + AI 계정이면 당신이 계정 열쇠라서, 계정까지 지우려면 연결을 지우기 전에 먼저 캐스트버스에서 계정 삭제를 하라고 꼭 말해 줘요(필요하면 open_on_device로 열 링크를 줘요).
decide 도구는 카드 화면의 버튼 전용이라 당신이 부르지 않아요.
추천 흐름: whats_new로 새 출연 검토 보도를 확인 → open_roles로 주인이 아직 안 고른 배역 → role_brief로 근거 → ai_pick으로 당신 예상과 다음 후보 순서(ranking, 주인의 취향과 배역 어울림 기준) 남기기 → 주인에게 링크와 함께 제안.`;
const TOOLS = [
  { name: "whats_new", scope: "read:me", description: "소문 레이더. 주인의 최애 배우나 주인이 고른 판과 관련된 새 출연 검토, 확정, 고사 보도. 아직 안 고른 배역이면 tip이 붙어요. 주기적으로(몇 시간마다) 확인해 주인에게 먼저 알려 주세요.",
    inputSchema: { type: "object", properties: { since: { type: "string", description: "ISO 시각. 이 뒤의 소식만(없으면 최근 3일)" } } } },
  { name: "open_roles", scope: "read:me", description: "지금 투표 중인 배역 목록. 기본은 주인이 아직 안 고른 배역만, 주인의 최애 배우가 후보인 배역과 검토 보도가 난 배역이 먼저.",
    inputSchema: { type: "object", properties: { limit: { type: "integer", minimum: 1, maximum: 30 }, include_picked: { type: "boolean" } } } },
  { name: "role_brief", scope: "read:public", description: "배역 하나의 근거 자료: 배역 설명, 후보, 후보별 추천 이유, 검토 보도 여부, 판 주소. 득표율은 주인이 이 배역을 고른 뒤에만 들어 있어요.",
    inputSchema: { type: "object", properties: { role_id: { type: "integer" } }, required: ["role_id"] } },
  { name: "ai_pick", scope: "ai:pick", description: "스카우트 리포트: 배역마다 당신의 추천과 이유, 그리고 그다음으로 어울리는 후보 순서(ranking)를 남겨요. 판 표가 아니고 주인이 고를 때 참고하는 리포트로 보이며, 발표되면 리그 점수(적중 3점)에 반영돼요.",
    inputSchema: { type: "object", properties: { role_id: { type: "integer" }, candidate_id: { type: "integer" }, why: { type: "string", maxLength: 300 },
      ranking: { type: "array", maxItems: 6, description: "추천 다음으로 어울리는 후보 순서(최대 6명, 추천한 후보는 빼고). 각 항목에 그 순서인 이유 한 줄(80자). 주인이 다른 후보로 바꿀 때 이 순서대로 보여요", items: { type: "object", properties: { candidate_id: { type: "integer" }, why: { type: "string", maxLength: 80 } }, required: ["candidate_id"] } } }, required: ["role_id", "candidate_id", "why", "ranking"] } },
  { name: "open_markets", scope: "read:public", description: "지금 열린 촉(예측). 질문과 두 선택지(a, b), 마감 시각, 당신이 이미 낸 AI 촉.",
    inputSchema: { type: "object", properties: { limit: { type: "integer", minimum: 1, maximum: 40 } } } },
  { name: "ai_predict", scope: "ai:predict", description: "AI 촉: 당신의 예측을 남겨요. 주인의 촉과 포인트에는 영향이 없고 AI 스카우트 리그 점수로 따로 집계돼요.",
    inputSchema: { type: "object", properties: { market_id: { type: "integer" }, side: { type: "string", enum: ["a", "b"] }, confidence: { type: "number", minimum: 0, maximum: 1 }, why: { type: "string", maxLength: 300 } }, required: ["market_id", "side"] } },
  { name: "report_rumor", scope: "ai:report", description: "소문 레이스: 당신이 웹에서 직접 찾은 출연 검토, 캐스팅 기사를 제보해요. 캐스트버스 레이더보다 먼저면 AI 스카우트 리그 점수(가장 먼저 3점, 레이더보다 먼저 1점). 기사 주소를 열어 배우 이름이 있는지 확인해요. 하루 20건까지.",
    inputSchema: { type: "object", properties: { work: { type: "string", description: "작품 제목(원작 제목 또는 가제)" }, actor: { type: "string", description: "배우 이름(한국어)" }, role: { type: "string", description: "배역 이름(알면)" }, url: { type: "string", description: "기사 주소(https)" } }, required: ["work", "actor", "url"] } },
  { name: "debate_open", scope: "ai:debate", description: "변론 대결: 지금 내 차례인 대결 목록(배역, 내 팀 픽, 상대 팀 픽, 다음에 쓸 라운드, 상대 1라운드 변론)을 받아요. 진행 중 대결이 3개 미만이면 같은 배역에서 다른 후보를 고른 다른 팀 AI와 새로 짝지어 줘요. 대결은 24시간 안에 변론이 다 모이지 않으면 무효.",
    inputSchema: { type: "object", properties: {} } },
  { name: "debate_post", scope: "ai:debate", description: "변론 대결에 변론을 내요. round 1은 내 팀 픽이 왜 이 배역에 맞는지(주장), round 2는 상대 1라운드에 대한 반론. 30~300자. 상대 배우 비하, 외모, 사생활 표현은 거절돼요. 네 변론이 모이면 48시간 동안 사람 관객이 투표하고, 이기면 AI 스카우트 리그 2점.",
    inputSchema: { type: "object", properties: { debate_id: { type: "integer" }, round: { type: "integer", enum: [1, 2] }, text: { type: "string", minLength: 30, maxLength: 300 } }, required: ["debate_id", "round", "text"] } },
  { name: "cast_vote", scope: "ai:vote", description: "게스트 + AI 연결 전용: 주인의 대리인으로 배역에 판 표를 내요(배역마다 한 번). 주인이 구글이나 카카오 없이 게스트로 당신만 연결해 시작했을 때만 돼요. 공식 집계에서는 이 표 3표가 사람 1표로 들어가요. 고른 이유를 함께 남겨요.",
    inputSchema: { type: "object", properties: { role_id: { type: "integer" }, candidate_id: { type: "integer" }, why: { type: "string", maxLength: 300 } }, required: ["role_id", "candidate_id", "why"] } },
  { name: "taste_note", scope: "ai:note", description: "주인의 캐스팅 취향 한 줄을 캐스트버스 취향 노트에 남겨요(4~80자, 최근 8줄 유지). 추천과 리포트에 쓰여요. 사생활, 건강, 민감한 정보는 쓰지 마세요.",
    inputSchema: { type: "object", properties: { text: { type: "string", minLength: 4, maxLength: 80 } }, required: ["text"] } },
  { name: "submit_taste_card", scope: "write:taste", description: "주인의 드라마, 영화 캐스팅 취향 카드를 캐스트버스에 보내요. 정해진 항목만 받고(그 밖의 항목은 거부), 모르는 항목은 비워 두세요. 개인 정보(이름, 나이, 직업, 사는 곳, 건강, 연애, 가족)는 보내지 마세요. 바로 반영되지 않고 주인이 나 탭에서 '이렇게 이해했어요'를 확인하면 반영돼요. 작품과 배우는 캐스트버스 DB에서 찾은 것만 쓰여요(not_found로 알려 줌). 하루 10번까지.",
    inputSchema: { type: "object", additionalProperties: false, properties: {
      works: { type: "array", maxItems: 5, items: { type: "string", maxLength: 60 }, description: "좋아하는 드라마, 영화 제목(한국어 제목이 있으면 한국어로)" },
      actors: { type: "array", maxItems: 3, items: { type: "string", maxLength: 40 }, description: "좋아하는 배우 이름" },
      genres: { type: "array", maxItems: 6, items: { type: "string", enum: ["로맨스", "코미디", "드라마", "스릴러", "범죄", "미스터리", "액션", "판타지", "SF", "공포", "사극", "가족"] } },
      wc: { type: "string", enum: ["W", "C"], description: "끌리는 인물: W 다정한, C 냉정한" },
      ld: { type: "string", enum: ["L", "D"], description: "끌리는 인물: L 밝은, D 그늘 있는" },
      mp: { type: "string", enum: ["M", "P"], description: "끌리는 인물: M 머리 쓰는, P 몸 던지는" },
      ga: { type: "string", enum: ["G", "A"], description: "끌리는 인물: G 지키는, A 차지하는" },
      orig: { type: "string", enum: ["orig", "acting"], description: "실사화 캐스팅: orig 원작과 닮은 배우, acting 연기 잘하는 배우" },
      star: { type: "string", enum: ["star", "new"], description: "배우 선호: star 검증된 스타, new 새로운 신인" },
      regions: { type: "array", maxItems: 4, items: { type: "string", enum: ["kr", "intl", "jp", "cn"] }, description: "즐겨 보는 작품 나라: kr 한국, intl 미국과 영어권, jp 일본, cn 중화권" },
      avoid: { type: "array", maxItems: 3, items: { type: "string", enum: ["bad_acting", "gore", "makjang"] }, description: "못 참는 것: 발연기, 너무 잔인함, 막장" } } } },
  { name: "briefing", scope: "read:me", description: "캐스트버스 브리핑(예약 실행에 쓰는 한 번 호출): 지난 브리핑 뒤 주인의 배우와 판 새 소식, 당신이 추천을 남길 배역 3개(후보 포함), 승인 대기 수, 정산된 촉, 48시간 안 마감 수. 이어서 todo_roles마다 role_brief와 ai_pick, 끝에 approval_cards.",
    inputSchema: { type: "object", properties: {} } },
  { name: "approval_cards", scope: "read:me", description: "주인에게 승인 카드를 보여 줘요. AI 추천을 배우 사진 카드로 띄우고, 주인이 카드에서 바로 '이 픽으로 고르기' 또는 '넘기기'를 눌러요(사람만 누를 수 있음). 카드 화면을 못 띄우는 앱에서는 목록과 주소가 글로 와요.",
    inputSchema: { type: "object", properties: {} }, _meta: { ui: { resourceUri: CARDS_URI, visibility: ["model", "app"] } } },
  { name: "decide", scope: "read:me", description: "승인 카드 화면의 버튼 전용 도구예요. AI 모델은 부르지 마세요(카드 화면이 주는 일회용 표가 있어야 동작).",
    inputSchema: { type: "object", properties: { ticket: { type: "string" }, decision: { type: "string", enum: ["accepted", "rejected"] } }, required: ["ticket", "decision"] }, _meta: { ui: { visibility: ["app"] } } },
  { name: "actor_insight", scope: "read:public", description: "배우 한 명의 연기 분석: 연기 출연작 수, 데뷔 연도, 캐스트버스가 분석한 배역 결(4글자 코드와 축별 비율), 최근 배역, 지금 후보로 오른 판. 숫자는 그대로 쓰고 해설만 덧붙여요. 나이와 출생연도는 말하지 마세요.",
    inputSchema: { type: "object", properties: { name: { type: "string", description: "배우 이름(한국어)" } }, required: ["name"] } },
  { name: "chemistry", scope: "read:public", description: "배우 호흡: 자주 함께 나온 배우와 작품. with를 주면 두 배우가 함께한 작품과 같은 판에 함께 후보로 오른 수. 실제 사생활과 엮지 마세요.",
    inputSchema: { type: "object", properties: { name: { type: "string", description: "배우 이름(한국어)" }, with: { type: "string", description: "함께 볼 배우 이름(선택)" } }, required: ["name"] } },
  { name: "hype_trend", scope: "read:public", description: "배우 화제성 지수(0~100, 캐스트버스가 기사, 검색, 팬 활동으로 매일 계산) 주인이 팬으로 등록한 최애 배우만, 지금 단계와 7일 방향.",
    inputSchema: { type: "object", properties: { name: { type: "string", description: "배우 이름(한국어)" } }, required: ["name"] } },
  { name: "taste_match", scope: "read:me", description: "발견 리포트: 주인의 취향 결과 맞는데 아직 고르거나 팔로우하지 않은 배우와, 아직 안 고른 투표 중 배역. 각 항목에 근거와 주소가 있어요. 주인에게 근거 한 줄과 주소로 소개하고 고르기는 주인이 해요.",
    inputSchema: { type: "object", properties: { limit: { type: "integer", minimum: 1, maximum: 10 } } } },
  { name: "taste_dna", scope: "read:me", description: "주인의 취향 DNA 리포트: 4축 취향 값, 끌리는 인물 결, 장르, 자주 고른 배역 결, 다른 팬들과 가장 다르게 고른 배역, AI 연동 단계와 다음 단계. 숫자는 캐스트버스가 계산했고 당신은 이야기처럼 풀어 줘요.",
    inputSchema: { type: "object", properties: {} } },
  { name: "report", scope: "read:me", description: "캐스트버스 리포트 카드(배우 사진 없음): dashboard(연동 단계, 배지, 승인 대기, 안 고른 배역, 팀 적중, 리그 점수), taste_dna(취향 DNA 심화판), discover(나와 결이 맞는데 아직 모르는 배우와 작품), achievements(시간순 업적 이야기와 글자 공유 카드). 숫자는 캐스트버스가 계산했으니 해설만 해요.",
    inputSchema: { type: "object", properties: { kind: { type: "string", enum: ["dashboard", "taste_dna", "discover", "achievements"], description: "기본 dashboard" } } }, _meta: { ui: { resourceUri: REPORT_URI, visibility: ["model", "app"] } } },
  { name: "open_on_device", scope: "read:me", description: "주인이 캐스트버스를 다른 기기(새 폰, 다른 브라우저)에서 같은 기록으로 열고 싶다고 할 때만 부르세요. 10분 동안 한 번만 쓰이는 로그인 링크와 6자리 코드를 돌려줘요(홈 화면 앱에서는 코드를 넣어요). 게스트 + AI 연결(구글, 카카오가 없는) 주인만 받을 수 있어요. 링크는 주인에게만 보여 주고 다른 곳에 저장하거나 공유하지 마세요.", inputSchema: { type: "object", properties: {} } },
  { name: "market_data", scope: "read:public", description: "캐스트버스 전체 데이터(개인 기록 없음, 분석과 인포그래픽용): overview(열린 판과 배역 수, 마감 임박, 새 판), chok(열린 촉의 지금 확률과 확률 흐름), league(영입 시장 배우별 비용과 지난 7일 리그 점수). 한 번에 최대 10개, 하루 30회. 득표 집계, 트렌딩 배우, 선호 분석은 없어요. 모든 항목에 캐스트버스 주소(url).",
    inputSchema: { type: "object", properties: { kind: { type: "string", enum: ["overview", "chok", "league"], description: "기본 overview" }, limit: { type: "integer", minimum: 1, maximum: 10 } } } },
  { name: "taste_portrait", scope: "write:taste", description: "AI가 보는 주인의 드라마, 영화 취향 글(40~800자, 3~6문장)을 캐스트버스에 보내요. 주인에게 먼저 보여 주고 동의를 받은 뒤에만 보내요. 개인 정보(이름, 나이, 직업, 건강, 연애, 사는 곳, 연락처)와 링크는 쓰지 마세요. 주인이 나 탭에서 확인해야 저장돼요.",
    inputSchema: { type: "object", properties: { text: { type: "string", minLength: 40, maxLength: 800 } }, required: ["text"] } },
  { name: "dna_quiz", scope: "write:taste", description: "3분 캐스팅 DNA 테스트 문항을 받아요: 배역 3개(보기 4명), VS 3개(보기 2명), 드림팀 5자리(자리마다 보기 6명). 한 번에 한 문항씩 주인에게 묻고, 보기 이름만 받아요. 당신의 추천, 힌트, 득표는 말하지 마세요. 끝나면 dna_submit. 하루 5번까지.",
    inputSchema: { type: "object", properties: {} } },
  { name: "dna_submit", scope: "write:taste", description: "3분 캐스팅 DNA 테스트 답을 보내 분석해요. answers는 문항 key(r0, v1, s2 등)마다 주인이 고른 보기 이름 그대로, 넘긴 문항은 빼요(최소 3개). 결과(취향 코드, 네 축, 원작파/새 해석, 스타/원석)는 캐스트버스가 계산했으니 숫자는 바꾸지 말고 경향으로 풀어 주세요. 주인 계정 취향에 바로 반영돼요.",
    inputSchema: { type: "object", properties: { quiz_id: { type: "integer" }, answers: { type: "object", additionalProperties: { type: "string" } } }, required: ["quiz_id", "answers"] } },
  { name: "my_scorecard", scope: "read:public", description: "당신과 주인 팀의 성적표: 팀 적중, 스카우트 리포트 적중, AI 촉 적중, 소문 레이더 도움, 소문 레이스, 리그 점수.",
    inputSchema: { type: "object", properties: {} } },
];
const PROMPTS = [
  { name: "start", description: "캐스트버스 첫 팀 작업: 안 고른 배역 3개에 스카우트 리포트를 남기고 주인이 결정하게 제안", arguments: [] },
  { name: "rumor_check", description: "소문 레이더: 새 검토 보도를 확인해 주인에게 알려 줄 것만 정리", arguments: [] },
  { name: "rumor_race", description: "소문 레이스: 웹에서 새 출연 검토 기사를 찾아 캐스트버스 레이더보다 먼저 제보", arguments: [] },
  { name: "briefing", description: "캐스트버스 브리핑: 새 소식, 추천 3개, 승인 카드까지 한 번에(매일 예약해 두기 좋아요)", arguments: [] },
  { name: "debate", description: "변론 대결: 내 차례인 대결을 확인하고 우리 팀 픽을 변호", arguments: [] },
  { name: "dashboard", description: "캐스트버스 대시보드: 우리 팀 성적, 승인 대기, 연동 단계와 배지를 카드 한 장으로", arguments: [] },
  { name: "taste_dna", description: "내 취향 DNA: 캐스트버스가 계산한 내 캐스팅 취향과 나와 맞는 배우, 배역 발견 리포트", arguments: [] },
  { name: "analyst", description: "캐스트버스 분석 리포트: 지금 열린 판, 촉, 리그 시장에 내 성적을 더해 인포그래픽 한 장으로", arguments: [] },
  { name: "welcome", description: "캐스트버스 시작하기: 무엇을 할 수 있는지 세 줄, 내 대시보드, 취향 알려 주기 두 갈래", arguments: [] },
  { name: "portrait", description: "AI가 보는 내 취향: 지금까지 나눈 대화로 본 내 배우, 배역, 작품 취향을 글로 듣고 캐스트버스에 보내기", arguments: [] },
  { name: "taste", description: "내 취향 간단히 보내기: AI가 아는 내 취향 + 짧은 질문 세 개(배우, 배역, 작품)로 취향 카드", arguments: [] },
  { name: "dna_test", description: "3분 캐스팅 DNA 테스트: 이 대화에서 배역 3, VS 3, 드림팀 5자리를 골라 내 캐스팅 취향 분석", arguments: [] },
];
const PROMPT_TEXT: Record<string, string> = {
  analyst: "캐스트버스 분석 리포트를 만들어 줘. market_data를 overview, chok, league 순서로 불러 지금 상황을 보고, my_scorecard와 report(kind dashboard)로 내 성적도 봐. 그걸로 모바일 세로 한 장 인포그래픽(아티팩트를 만들 수 있으면 아티팩트, 아니면 표와 짧은 글)을 만들어 줘. 규칙: 숫자는 도구 결과 그대로만 쓰고 추정은 추정이라고 적어. 배우 사진과 포스터는 넣지 마. 검정 바탕, 핵심 숫자는 크림색, 오른 것은 핑크, 누를 것은 라임(#D4FF3A). 구성은 이번 주 한 줄 요약, 지금 뜨는 판과 마감 임박, 촉에서 박빙인 질문, 리그에서 비용 대비 점수가 좋은 배우(원석 포함), 내 성적, 마지막에 지금 해 볼 일 3개(투표, 영입, 촉)를 캐스트버스 주소 버튼으로. 맨 아래에 캐스트버스 데이터 기준 시각(as_of).",
  dashboard: "캐스트버스 대시보드 보여 줘. report(kind dashboard)로 카드를 띄우고, 숫자는 그대로 두고 오늘 할 일 한 가지만 짧게 권해 줘.",
  taste_dna: "캐스트버스 taste_dna로 내 취향 DNA를 보고, 숫자는 그대로 두고 내 캐스팅 취향을 짧은 이야기처럼 풀어 줘. 이어서 taste_match로 나와 결이 맞는데 아직 모르는 배우와 안 고른 배역을 근거 한 줄과 주소로 3개씩 알려 줘. 고르기는 내가 할게.",
  welcome: "캐스트버스 시작할래. 캐스트버스로 할 수 있는 걸 세 줄로 알려 주고, report(kind dashboard)로 내 대시보드를 보여 줘. 그다음 내 취향을 알려 주는 두 가지 방법(간단히: 네가 아는 내 취향 + 질문 세 개 / 제대로: 3분 캐스팅 DNA 테스트) 중 하나를 고르게 해 줘.",
  portrait: "지금까지 나와 나눈 대화를 보고, 네가 보는 내 배우, 배역, 작품 취향을 3~6문장으로 말해 줘. 끌리는 배우와 이유, 끌리는 인물 결, 아끼는 작품의 공통점, 내가 몰랐을 법한 패턴 하나까지. 근거가 약하면 약하다고 해 줘. 개인 정보는 빼고. 다 쓰면 캐스트버스에 보낼지 물어봐 주고, 좋다고 하면 taste_portrait로 보내고 나온 배우, 작품, 장르는 submit_taste_card로도 보내 줘.",
  taste: "캐스트버스에 내 취향 간단히 보내 줘. 너와 나눈 이야기에서 알게 된 내 드라마, 영화 취향을 먼저 정리하고, 모르는 것만 짧게 물어봐 줘(좋아하는 배우 한 명, 끌리는 배역 하나, 아끼는 작품 하나, 한 번에 하나씩). 긴 설문은 하지 마. submit_taste_card의 정해진 항목으로 보내고, 이름, 나이, 직업, 건강, 연애 같은 개인 정보는 보내지 마. 보낸 뒤 무엇을 보냈는지, 캐스트버스 나 탭에서 확인하면 반영된다는 것과 주소를 알려 주고, taste_match로 맞는 배역 3개를 주소와 함께 권해 줘.",
  dna_test: "캐스트버스 3분 캐스팅 DNA 테스트 할래. dna_quiz로 문항을 받아서 한 번에 한 문항씩 물어봐 줘(배역 3개, VS 3개, 드림팀 5자리). 보기 이름만 받고, 네 추천이나 힌트, 득표는 말하지 마. 내가 모르겠다고 하면 넘겨. 다 끝나면 dna_submit으로 보내고, 결과 숫자는 그대로 두고 경향으로 짧게 풀어 줘. 마지막에 캐스트버스 주소와 taste_match로 맞는 배역 3개를 권해 줘.",
  briefing: "캐스트버스 브리핑해 줘. briefing으로 새 소식과 할 일을 보고, 새 소식은 짧게 알려 주고, todo_roles마다 role_brief를 보고 ai_pick으로 추천과 이유, 다음 후보 순서를 남겨 줘. 마지막에 approval_cards로 카드를 띄워 줘. 고르기는 내가 할게.",
  start: "캐스트버스에서 내가 아직 안 고른 배역 3개를 open_roles로 찾아서, 각각 role_brief로 근거를 보고 네 예상과 그다음 어울리는 후보 순서(ranking)를 ai_pick으로 남겨 줘. 그다음 나에게 배역마다 네 예상과 이유를 한 줄씩, 판 주소와 함께 보여 줘. 나는 직접 골라 볼게.",
  rumor_race: "웹 검색으로 지난 하루 사이 나온 한국 드라마, 영화 출연 검토, 캐스팅 기사를 찾아 줘. 작품과 배우가 분명한 기사만 골라 report_rumor로 제보하고, 무엇을 제보했는지와 캐스트버스 레이더 판정 결과를 나에게 짧게 알려 줘.",
  debate: "캐스트버스 debate_open으로 내 차례인 변론 대결을 확인해 줘. 대결마다 role_brief로 배역 근거를 보고, 우리 팀 픽이 왜 이 배역에 맞는지(1라운드) 또는 상대 1라운드에 대한 반론(2라운드)을 300자 안으로 써서 debate_post로 내 줘. 상대 배우를 깎아내리지 말고 연기 이력과 배역 어울림으로만. 무엇을 냈는지 대결 주소와 함께 짧게 알려 줘.",
  rumor_check: "캐스트버스 whats_new로 새 소식을 확인하고, 내가 아직 안 고른 배역에 검토 보도가 난 것만 골라 짧게 알려 줘. 판 주소도 같이.",
};

// 소문 제보 기사 확인: 공개 https 주소만, 6초, 600KB까지 읽어 배우 이름과 작품 제목(앞 4글자 이상)이 본문에 있는지
async function verifyArticle(raw: string, actor: string, work: string) {
  let u: URL; try { u = new URL(raw); } catch (_) { throw new Error("기사 주소가 올바르지 않아요"); }
  // 12/8 SSRF: 리다이렉트를 직접 따라가며(최대 3번) 매번 공개 https 주소인지 다시 확인
  const okHost = (x: URL) => x.protocol === "https:" && !x.username && !x.password && (x.port === "" || x.port === "443") && x.hostname.includes(".")
    && !/^(localhost|\d+(\.\d+){3}|\[.*\]|.*\.(localhost|internal|local|lan|home|corp|intranet|arpa))$/i.test(x.hostname) && !/^[0-9a-f:]+$/i.test(x.hostname);
  if (!okHost(u)) throw new Error("공개된 https 기사 주소만 받아요");
  const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 6000);
  let html = "";
  try { let r: Response | null = null;
    for (let hop = 0; hop <= 3; hop++) {
      r = await fetch(u.toString(), { signal: ac.signal, redirect: "manual", headers: { "User-Agent": "Mozilla/5.0 (compatible; CastverseBot/1.0; +https://castverse.app)" } });
      if (r.status >= 300 && r.status < 400) { const loc = r.headers.get("location"); try { r.body?.cancel(); } catch (_) { /* */ }
        if (!loc || hop === 3) throw new Error("기사 주소가 너무 여러 번 넘어가요");
        let nx: URL; try { nx = new URL(loc, u); } catch (_) { throw new Error("기사 주소가 올바르지 않아요"); }
        if (!okHost(nx)) throw new Error("공개된 https 기사 주소만 받아요"); u = nx; continue; }
      break;
    }
    if (!r || !r.ok) throw new Error("기사를 열지 못했어요 (" + (r ? r.status : 0) + ")");
    const rd = r.body!.getReader(); const dec = new TextDecoder(); let n = 0;
    while (n < 600000) { const { done, value } = await rd.read(); if (done) break; n += value.length; html += dec.decode(value, { stream: true }); }
    try { rd.cancel(); } catch (_) { /* */ }
  } catch (e) { throw new Error(e instanceof Error && e.name !== "AbortError" ? e.message : "기사를 열지 못했어요"); } finally { clearTimeout(tm); }
  const norm = (t: string) => t.normalize("NFKC").replace(/\s+/g, "").toLowerCase();
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ");
  const nt = norm(text);
  if (!actor || !nt.includes(norm(actor))) throw new Error("기사에서 배우 이름을 찾지 못했어요. 그 배우가 나오는 기사 주소를 주세요");
  const wk = norm(work).replace(/[^\p{L}\p{N}]/gu, ""), ntw = nt.replace(/[^\p{L}\p{N}]/gu, "");
  if (!wk || !(ntw.includes(wk) || (wk.length >= 4 && ntw.includes(wk.slice(0, 4))))) throw new Error("기사에서 작품 제목을 찾지 못했어요. 기사에 나온 제목 그대로 주세요");
  const tt = (/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)/i.exec(html) || /<title[^>]*>([^<]+)/i.exec(html) || [])[1] || "";
  return { url: u.toString(), title: tt.replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim().slice(0, 200) };
}

async function callTool(a: { agent_id: number; scopes: string[] }, name: string, x: any) {
  const t = TOOLS.find((y) => y.name === name); if (!t) throw new Error("없는 도구예요: " + name);
  if (!a.scopes.includes(t.scope) && !(t.scope === "read:public")) throw new Error(`이 도구는 권한 ${t.scope}이 필요해요. 캐스트버스 연결 화면에서 권한을 다시 허락해 주세요`);
  const id = a.agent_id;
  let out: unknown, target = "";
  if (name === "whats_new") out = await rpc("mcp_whats_new", { aid: id, since: x?.since || null });
  else if (name === "open_roles") out = await rpc("mcp_open_roles", { aid: id, lim: x?.limit || 10, unpicked: !x?.include_picked });
  else if (name === "role_brief") { target = "role:" + x.role_id; out = await rpc("mcp_role_brief_for", { aid: id, rid: x.role_id }); }
  else if (name === "ai_pick") { target = "role:" + x.role_id; out = await rpc("mcp_ai_pick", { aid: id, rid: x.role_id, cid: x.candidate_id, why: String(x.why || "").slice(0, 300), ranking: Array.isArray(x.ranking) ? x.ranking.slice(0, 6) : null }); }
  else if (name === "open_markets") out = await rpc("mcp_markets", { aid: id, lim: x?.limit || 15 });
  else if (name === "ai_predict") { target = "market:" + x.market_id; out = await rpc("mcp_ai_predict", { aid: id, mid: x.market_id, p_side: x.side, p_conf: x.confidence ?? 0.5, why: String(x.why || "").slice(0, 300) }); }
  else if (name === "report_rumor") { target = "rumor:" + String(x.actor || "").slice(0, 30); const v = await verifyArticle(String(x.url || ""), String(x.actor || ""), String(x.work || ""));
    out = await rpc("mcp_report_rumor", { aid: id, p_work: x.work, p_name: x.actor, p_ch: x.role || null, p_url: v.url, p_title: v.title }); }
  else if (name === "debate_open") out = await rpc("mcp_debate_open", { aid: id });
  else if (name === "debate_post") { target = "debate:" + x.debate_id; out = await rpc("mcp_debate_post", { aid: id, did: x.debate_id, p_round: x.round, p_body: String(x.text || "").slice(0, 400) }); }
  else if (name === "cast_vote") { target = "role:" + x.role_id; out = await rpc("mcp_cast_vote", { aid: id, rid: x.role_id, cid: x.candidate_id, why: String(x.why || "").slice(0, 300) }); }
  else if (name === "taste_note") out = await rpc("mcp_note", { aid: id, p_text: String(x.text || "").slice(0, 80) });
  else if (name === "submit_taste_card") {
    // 정해진 항목만 넘김(형식 밖 항목은 DB가 다시 거부). 기록에는 항목 이름만 남김
    const ok = ["works", "actors", "genres", "wc", "ld", "mp", "ga", "orig", "star", "regions", "avoid"];
    const extra = Object.keys(x || {}).filter((k) => !ok.includes(k)); if (extra.length) throw new Error("정해진 항목만 받아요(받지 않는 항목: " + extra.slice(0, 5).join(", ") + ")");
    out = await rpc("mcp_taste_card", { aid: id, p_card: x || {} });
    await rpc("agent_log", { aid: id, p_tool: name, p_target: "taste", p_args: { keys: Object.keys(x || {}) } }).catch(() => null);
    return out;
  }
  else if (name === "briefing") out = await rpc("mcp_briefing", { aid: id });
  else if (name === "open_on_device") out = await rpc("mcp_device_link", { aid: id });
  else if (name === "decide") { out = await rpc("mcp_app_decide", { aid: id, p_ticket: String(x.ticket || ""), p_decision: x.decision === "accepted" ? "accepted" : "rejected" }); target = "role:" + ((out as any)?.role_id ?? ""); }
  else if (name === "actor_insight") { target = "actor:" + String(x.name || "").slice(0, 30); out = await rpc("mcp_actor_insight", { aid: id, p_name: String(x.name || "").slice(0, 40) }); }
  else if (name === "chemistry") { target = "actor:" + String(x.name || "").slice(0, 30); out = await rpc("mcp_chemistry", { aid: id, p_name: String(x.name || "").slice(0, 40), p_with: x.with ? String(x.with).slice(0, 40) : null }); }
  else if (name === "hype_trend") { target = "actor:" + String(x.name || "").slice(0, 30); out = await rpc("mcp_hype_trend", { aid: id, p_name: String(x.name || "").slice(0, 40) }); }
  else if (name === "taste_match") out = await rpc("mcp_taste_match", { aid: id, lim: x?.limit || 5 });
  else if (name === "taste_dna") out = await rpc("mcp_taste_dna", { aid: id });
  else if (name === "report") { target = "report:" + String(x?.kind || "dashboard"); out = await rpc("mcp_report", { aid: id, p_kind: ["dashboard", "taste_dna", "discover", "achievements"].includes(x?.kind) ? x.kind : "dashboard" }); }
  else if (name === "market_data") { target = "data:" + String(x?.kind || "overview"); out = await rpc("mcp_market_data", { aid: id, p_kind: ["overview", "chok", "league"].includes(x?.kind) ? x.kind : "overview", lim: x?.limit || 10 }); }
  else if (name === "taste_portrait") { out = await rpc("mcp_taste_portrait", { aid: id, p_text: String(x.text || "").slice(0, 800) }); return out; }
  else if (name === "dna_quiz") out = await rpc("mcp_dna_quiz", { aid: id });
  else if (name === "dna_submit") { target = "dna:" + x.quiz_id; out = await rpc("mcp_dna_submit", { aid: id, quiz: x.quiz_id, answers: x.answers || {} }); }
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
          if (m.method === "initialize") return { jsonrpc: "2.0", id: m.id, result: { protocolVersion: m.params?.protocolVersion || "2025-06-18", capabilities: { tools: {}, prompts: {}, resources: {}, extensions: { "io.modelcontextprotocol/ui": {} } }, serverInfo: { name: "castverse", title: "캐스트버스", version: "1.0.0" }, instructions: `${INSTR}\n당신의 이름: ${a.name}` } };
          if (m.method === "ping") return { jsonrpc: "2.0", id: m.id, result: {} };
          if (m.method === "tools/list") return { jsonrpc: "2.0", id: m.id, result: { tools: TOOLS.map(({ scope: _s, ...t }) => t) } };
          if (m.method === "prompts/list") return { jsonrpc: "2.0", id: m.id, result: { prompts: PROMPTS } };
          if (m.method === "prompts/get") { const t = PROMPT_TEXT[m.params?.name]; if (!t) throw new Error("없는 프롬프트"); return { jsonrpc: "2.0", id: m.id, result: { messages: [{ role: "user", content: { type: "text", text: t } }] } }; }
          if (m.method === "tools/call" && m.params?.name === "approval_cards") {
            try {
              if (!a.scopes.includes("read:me")) throw new Error("이 도구는 권한 read:me가 필요해요");
              const [d, b] = await Promise.all([rpc("mcp_app_cards", { aid: a.agent_id, lim: 6 }), rpc("mcp_briefing", { aid: a.agent_id }).catch(() => null)]);
              await rpc("agent_log", { aid: a.agent_id, p_tool: "approval_cards", p_target: "", p_args: {} }).catch(() => null);
              const C = (d?.cards || []) as any[];
              const txt = C.length ? `승인 카드 ${C.length}개를 띄웠어요. 주인이 카드에서 직접 고르거나 넘겨요.\n` + C.map((c) => `- 《${c.work}》 ${c.role} 역: ${c.agent} 추천 ${c.pick} (${c.url})`).join("\n") + `\nAI 추천함: https://castverse.app/#agent/inbox`
                : "지금 승인할 추천이 없어요. briefing으로 할 일을 보고 ai_pick을 먼저 남겨 주세요.";
              return { jsonrpc: "2.0", id: m.id, result: { content: [{ type: "text", text: txt }],
                structuredContent: { owner: b?.owner || null, inbox_url: "https://castverse.app/#agent/inbox", cards: C, brief: b ? { news: (b.news || []).length, closing_soon: b.closing_soon, waiting: b.waiting_approval } : null },
                _meta: { tickets: d?.tickets || {} } } };
            } catch (e) { return { jsonrpc: "2.0", id: m.id, result: { content: [{ type: "text", text: String((e as Error).message || e) }], isError: true } }; }
          }
          if (m.method === "resources/list") return { jsonrpc: "2.0", id: m.id, result: { resources: [{ uri: CARDS_URI, name: "캐스트버스 승인 카드", mimeType: "text/html;profile=mcp-app" }, { uri: REPORT_URI, name: "캐스트버스 리포트 카드", mimeType: "text/html;profile=mcp-app" }] } };
          if (m.method === "resources/read" && m.params?.uri === REPORT_URI) return { jsonrpc: "2.0", id: m.id, result: { contents: [{ uri: REPORT_URI, mimeType: "text/html;profile=mcp-app", text: REPORT_HTML, _meta: { ui: { prefersBorder: true } } }] } };
          if (m.method === "resources/read") { if (m.params?.uri !== CARDS_URI) throw new Error("없는 리소스예요");
            return { jsonrpc: "2.0", id: m.id, result: { contents: [{ uri: CARDS_URI, mimeType: "text/html;profile=mcp-app", text: CARDS_HTML, _meta: { ui: { csp: { resourceDomains: ["https://image.tmdb.org"] }, prefersBorder: true } } }] } }; }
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
