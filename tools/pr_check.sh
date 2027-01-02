#!/usr/bin/env bash
# PR 자동 검사(12/9 #34): 금지 문장부호, 빌드, 문법 검사, 마이그레이션 되돌리기 스크립트
# 사용: bash tools/pr_check.sh [기준 브랜치, 기본 origin/main]
set -uo pipefail
cd "$(dirname "$0")/.."
BASE="${1:-origin/main}"
FAIL=0
MB=$(git merge-base "$BASE" HEAD 2>/dev/null)
if [ -z "$MB" ]; then echo "기준 브랜치($BASE)와 공통 조상을 찾지 못함. git fetch --deepen=200 origin main 뒤 다시 실행"; exit 1; fi
CHANGED=$(git diff --name-only --diff-filter=AM "$MB" HEAD)

# 0. 합치다 남은 충돌 표시(12/22: index.html에 남아 화면 맨 위에 그대로 보였음)
CF=$(grep -nE '^(<{7,}|>{7,})( |$)' index.html src/* 2>/dev/null)
if [ -n "$CF" ]; then echo "충돌 표시가 남아 있음:"; echo "$CF" | cut -c1-160 | head; FAIL=1; fi

# 1. 금지 문장부호(em dash, 가운뎃점): 이번에 더한 줄만 검사. index.html과 assets/app은 src로 만든 결과물이라 제외
#    코드에서 이 글자를 다뤄야 하면(정리용 정규식 등) \u2014, \u00b7 이스케이프로 씀
BAD=$(git diff -U0 "$MB" HEAD -- . ':(exclude)index.html' ':(exclude)assets/app' | python3 -c "
import sys
f=''
for l in sys.stdin.read().splitlines():
    if l.startswith('+++ '): f=l[6:]
    elif l.startswith('+') and ('\u2014' in l or '\u00b7' in l): print(f+': '+l[1:120])
")
if [ -n "$BAD" ]; then echo "금지 문장부호(em dash 또는 가운뎃점)가 더한 줄에 있음:"; echo "$BAD" | head -20; FAIL=1; else echo "문장부호 검사 통과"; fi

# 2. 빌드와 문법 검사(index.html을 src 조각으로 다시 만들고 마지막 스크립트를 node --check)
cp index.html /tmp/pr_check_index.html
if python3 tools/build.py >/dev/null; then
  python3 - <<'E' || FAIL=1
import re,subprocess,sys,tempfile
s=open('index.html').read()
# 12/11부터 스크립트는 assets/app/app.<해시>.js(deploy.sh check_js와 같은 방식)
m=re.search(r'<script src="(assets/app/app\.[0-9a-f]+\.js)"></script>',s)
if m: src=open(m.group(1)).read()
else:
    js=re.findall(r'<script>(.*?)</script>',s,re.S)
    if not js: sys.exit('index.html에서 스크립트를 찾지 못함')
    src=js[-1]
p=tempfile.NamedTemporaryFile('w',suffix='.js',delete=False);p.write(src);p.close()
r=subprocess.run(['node','--check',p.name],capture_output=True,text=True)
if r.returncode: print(r.stderr[-1500:]);sys.exit('문법 검사 실패')
print('빌드와 문법 검사 통과')
E
else echo "빌드 실패"; FAIL=1; fi
cp /tmp/pr_check_index.html index.html

# 3. 새 마이그레이션(248번부터)은 되돌리기 스크립트 supabase/migrations/down/<번호>_*.down.sql 필요
for f in $(echo "$CHANGED" | grep -E '^supabase/migrations/[0-9]+_[^/]*\.sql$' || true); do
  n=$(basename "$f" | grep -oE '^[0-9]+'); [ "$((10#$n))" -lt 248 ] && continue
  if ! ls supabase/migrations/down/${n}_*.down.sql >/dev/null 2>&1; then echo "되돌리기 스크립트 없음: $f (supabase/migrations/down/${n}_이름.down.sql)"; FAIL=1; else echo "되돌리기 스크립트 확인: $f"; fi
done

# 4. 마이그레이션 번호 중복
DUP=$(ls supabase/migrations | grep -oE '^[0-9]+' | sort | uniq -d | awk '$1>=248')
if [ -n "$DUP" ]; then echo "마이그레이션 번호 중복: $DUP"; FAIL=1; fi

# 5. AI 호출 공통 모듈 복사본이 정본(supabase/functions/_shared/ai.ts)과 같은지(12/11 #44)
if [ -f supabase/functions/_shared/ai.ts ]; then if bash tools/sync_ai.sh check; then echo "ai.ts 복사본 확인"; else FAIL=1; fi; fi

# 6. 반복 사고 막기(12/13 QA 근본 원인): 이번에 더한 src 줄만
#    - location.hash= 금지(hashGo 사용). 브라우저 기록이 쌓여 뒤로 가기 덫이 깨짐
#    - 타이머 안에서 rpc를 부르면 화면을 안 볼 때도 돌며 호출 상한을 씀(12/13 topic_tally 상한 소진). document.hidden 확인 필요
#    - 불러오기 함수가 진행 중 약속 없이 자기 자신을 다시 부르면 끝없는 반복(12/12 renderRank2). 경고만
GRD=$(git diff -U0 "$MB" HEAD -- 'src/*.js' | python3 -c "
import sys,re
f='';out=[]
for l in sys.stdin.read().splitlines():
    if l.startswith('+++ '): f=l[6:]; continue
    if not l.startswith('+') or l.startswith('+++'): continue
    t=l[1:]
    if re.search(r'location\.hash\s*=(?!=)',t): out.append('E '+f+': location.hash= 대신 hashGo: '+t.strip()[:100])
    if re.search(r'setInterval\(',t) and re.search(r'\brpc\(|sb\.rpc\(|fetch\(',t) and 'hidden' not in t: out.append('W '+f+': 타이머 안 호출에 document.hidden 확인 없음: '+t.strip()[:100])
print('\n'.join(out))
")
if echo "$GRD" | grep -q '^E '; then echo "$GRD"; FAIL=1; elif [ -n "$GRD" ]; then echo "$GRD"; echo "(경고만)"; else echo "반복 사고 검사 통과"; fi

# 7. 디자인 기준(12/19 David): 새 CSS는 src/live_ds.css의 --ds-* 값만. 새 파일은 실패, 옛 파일은 알림
if python3 tools/ds_check.py "$BASE"; then :; else FAIL=1; fi

# 8. 새 함수의 실행 권한(2027-01-02): 기본이 닫힘이라 grant나 revoke를 적었는지
if python3 tools/grant_check.py "$MB"; then :; else FAIL=1; fi

[ $FAIL = 0 ] && echo "자동 검사 모두 통과" || echo "자동 검사 실패"
exit $FAIL
