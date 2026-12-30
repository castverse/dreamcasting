#!/usr/bin/env bash
# AI 호출 공통 모듈(supabase/functions/_shared/ai.ts)을 쓰는 함수 폴더에 ai.ts로 복사(12/11 #44)
# 사용: bash tools/sync_ai.sh        복사
#       bash tools/sync_ai.sh check  복사본이 정본과 같은지만 확인(다르면 실패)
cd "$(dirname "$0")/../supabase/functions" || exit 1
FAIL=0
for f in buddy rolecard scout prodgen meta rtype watch verify newsfeed vision newswho snsdraft; do
  if [ "${1:-}" = check ]; then cmp -s _shared/ai.ts "$f/ai.ts" || { echo "ai.ts 다름: $f (bash tools/sync_ai.sh)"; FAIL=1; }
  else cp _shared/ai.ts "$f/ai.ts"; fi
done
exit $FAIL
