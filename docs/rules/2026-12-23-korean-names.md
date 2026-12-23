# 배역명과 작품 제목은 한글로 (12/23 David: 《아가씨》의 "Nam Sook-h…")

- **원인**: 작품 페이지(Edge Function wdetail)만 Gemini를 직접 불렀고, Gemini 크레딧이 떨어진 뒤(402) 새로 여는 작품의 배역명이 영어로 남았음. 이제 공통 callAi(Gemini가 안 되면 Claude)를 씀. 새 함수도 AI는 callAi로만
- **한국 작품 배역명은 근거가 있는 것부터**: Edge Function koname이 영화진흥위원회 배역명(kobis_cast)과 한국어 위키백과 출연진에서 찾고, 로마자와 소리가 맞는지 확인(koname/match.ts)한 것만 ch_src에 근거와 함께 남김. koname_apply가 화면이 읽는 tmdb_cache(chko:)로 옮김
- AI가 적은 한국 이름은 로마자와 소리가 맞을 때만 씀(soundsOk). 확인할 수 없으면 영어 그대로 둠. 지어내지 않음. 배우 페이지(meta)와 작품 페이지(wdetail) 모두 같은 검사
- **제목**: TMDB에 한국어 제목이 없는 작품은 Wikidata의 한국어 이름표와 한국어 위키백과 문서 이름만 씀(title_src). 근거가 없으면 원제 그대로. wdetail은 제목이 영어면 ip_work.title의 한글 제목을 씀
- 외국 작품 배역은 그대로 원어 먼저, 괄호에 한국어 읽기("Rachel Green (레이철 그린)")
- **새 작품이 늘면**: koname을 `{"n":20}`으로, 새 제목은 `{"titles":200}`으로 부르고(한꺼번에 2번까지, 더 부르면 위키백과가 429로 막음) `select koname_apply(); select koname_profiles();`. koname_seen에 n이 빈 줄은 실패한 작품이고, 30분 지나면 koname을 부를 때 다시 찾음(468, 지울 필요 없음)
- ip_work.title을 한글로 바꾼 뒤 ipsync가 영어로 되돌리지 않게 트리거 ip_title_keep이 막음(462)
