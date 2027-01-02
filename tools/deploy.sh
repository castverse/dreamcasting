#!/usr/bin/env bash
# 드림캐스팅 광장 배포: 커밋 -> 원격 최신 코드 위에 얹기 -> index.html 다시 빌드 -> 문법 검사 -> 푸시 -> 공개 주소 반영 확인
# 사용: bash tools/deploy.sh "커밋 메시지"
# 여러 작업 세션이 동시에 main에 올려도 안전하게:
#  - 원격이 앞서 있으면 내 커밋을 그 위로 rebase. index.html은 손으로 합치지 않고 합쳐진 src 조각으로 다시 만듦
#  - src나 마이그레이션 파일이 충돌하면 멈추고 파일 이름을 알려 줌(자동으로 한쪽을 버리지 않음)
#  - 빌드한 스크립트가 문법 검사를 통과해야만 푸시. 그사이 다른 세션이 먼저 올렸으면 처음부터 다시
set -euo pipefail
cd "$(dirname "$0")/.."
MSG="${1:-업데이트}"
G(){ git -c user.name="Claude" -c user.email="noreply@anthropic.com" "$@"; }

check_js(){
  python3 - <<'E'
import re,subprocess,sys,tempfile
s=open('index.html').read()
m=re.search(r'<script src="(assets/app/app\.[0-9a-f]+\.js)"></script>',s)
if m: src=open(m.group(1)).read()
else:
    js=re.findall(r'<script>(.*?)</script>',s,re.S)
    if not js: sys.exit('index.html에서 스크립트를 찾지 못함')
    src=js[-1]
p=tempfile.NamedTemporaryFile('w',suffix='.js',delete=False);p.write(src);p.close()
r=subprocess.run(['node','--check',p.name],capture_output=True,text=True)
if r.returncode: print(r.stderr[-1500:]);sys.exit('문법 검사 실패: 푸시하지 않음')
E
}

# 합치다 남은 충돌 표시가 있으면 푸시하지 않음(12/22: index.html에 남아 화면 맨 위에 그대로 보였음).
# build.py는 index.html 앞부분을 그대로 두므로 다시 빌드해도 지워지지 않음
check_marks(){
  local CF
  CF=$(grep -rnE '^(<{7,}|>{7,})( |$)' index.html src || true)
  if [ -n "$CF" ]; then echo "충돌 표시가 남아 있어 푸시하지 않음. 양쪽 내용을 확인해 합친 뒤 다시 배포:"; echo "$CF" | cut -c1-160 | head; exit 1; fi
}

rebuild(){ python3 tools/build.py >/dev/null; }

# 1. 내 변경 커밋
rebuild
git add -A
if ! git diff --cached --quiet; then G commit -q -m "$MSG"; fi

git fetch -q origin main && python3 tools/work.py deploycheck || true
# 새 함수의 실행 권한을 적지 않았으면 알림(2027-01-02부터 기본이 닫힘. 화면이 부르는 함수면 화면이 막힘)
python3 tools/grant_check.py FETCH_HEAD || true

for TRY in 1 2 3; do
  # 2. 원격 최신 코드 위로 얹기
  git fetch -q origin main
  if ! git merge-base --is-ancestor FETCH_HEAD HEAD; then
    echo "원격에 다른 세션의 커밋이 있어요: $(git log --oneline HEAD..FETCH_HEAD | wc -l)개. 그 위로 얹습니다"
    if ! G rebase -q FETCH_HEAD >/dev/null 2>&1; then
      while [ -d .git/rebase-merge ] || [ -d .git/rebase-apply ]; do
        CONF=$(git diff --name-only --diff-filter=U)
        OTHER=$(echo "$CONF" | grep -v -e '^index.html$' -e '^assets/app/' || true)
        if [ -n "$OTHER" ]; then
          git rebase --abort
          echo "충돌: 두 세션이 같은 원본 파일을 고쳤어요. 손으로 합쳐야 합니다:"; echo "$OTHER"; exit 1
        fi
        # index.html만 충돌: 원격 쪽을 받아 두고(앞부분 head를 위해) src 조각으로 다시 빌드
        git checkout -q --ours index.html 2>/dev/null || true
        git rm -q --cached -r assets/app >/dev/null 2>&1 || true
        rebuild; git add -A index.html assets/app
        if ! GIT_EDITOR=true G rebase --continue >/dev/null 2>&1; then
          if git diff --cached --quiet && { [ -d .git/rebase-merge ] || [ -d .git/rebase-apply ]; }; then GIT_EDITOR=true G rebase --skip >/dev/null 2>&1 || true; fi
        fi
      done
    fi
  fi
  # 3. 합쳐진 원본으로 다시 빌드
  rebuild
  if ! git diff --quiet index.html || [ -n "$(git status --porcelain assets/app)" ]; then git add -A index.html assets/app; G commit -q -m "index.html 다시 빌드(원격 변경과 합친 원본 기준)"; fi
  # 4. 충돌 표시와 문법 검사
  check_marks
  check_js
  # 5. 푸시. 거절되면(그사이 다른 세션이 올림) 처음부터 다시
  if OUT=$(git -c push.negotiate=true push -q origin HEAD:main 2>&1); then
    echo "푸시 완료: $(git log --oneline -1)"; break
  fi
  echo "$OUT" | grep -v "negotiation" || true
  if [ "$TRY" = 3 ]; then echo "푸시 실패: 세 번 시도했지만 원격이 계속 바뀌어요"; exit 1; fi
  echo "푸시 거절, 원격 변경을 다시 받아 합칩니다 ($TRY/3)"
done

WANT=$(sha1sum index.html | cut -d' ' -f1)
for i in $(seq 1 30); do sleep 10
  GOT=$( (curl -sfL --max-time 20 "https://castverse.app/?t=$RANDOM" || curl -sL --max-time 20 "http://castverse.app/?t=$RANDOM") | sha1sum | cut -d' ' -f1)
  if [ "$GOT" = "$WANT" ]; then echo "공개 주소 반영 확인"; exit 0; fi
done
echo "푸시는 됐지만 5분 안에 공개 주소에 반영되지 않음 (Cloudflare 빌드 대기나 실패일 수 있음. docs/rules/2026-12-24-cloudflare-hosting.md)"
