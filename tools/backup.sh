#!/usr/bin/env bash
# 코드 백업(docs/rules/2026-12-31-code-review.md). GitHub의 모든 브랜치와 기록을 파일 하나(git bundle)로 묶고,
# 그 파일만으로 저장소를 되살려 main과 같은지 확인한 뒤에만 저장함. 옛 백업은 지우지 않음.
# 쓰는 법: bash tools/backup.sh [저장할 폴더]
set -euo pipefail
OUT="${1:-/mnt/project-files/site-backup}"; URL=https://github.com/castverse/dreamcasting.git
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT; mkdir -p "$OUT"
git clone -q --mirror "$URL" "$W/m.git"
git -C "$W/m.git" fsck --connectivity-only >/dev/null 2>&1 || { echo "멈춤: 받은 저장소가 온전하지 않음"; exit 1; }
C=$(git -C "$W/m.git" rev-parse refs/heads/main); F="castverse-code-$(date -u +%F)-${C:0:7}.bundle"
[ -s "$OUT/$F" ] && { echo "이미 있음: $OUT/$F"; exit 0; }
git -C "$W/m.git" bundle create -q "$W/$F" --branches --tags
# 되살리기 시험: 묶음 파일만으로 새 폴더에 풀어 커밋 번호와 사이트 첫 파일이 같은지, 첫 화면이 부르는 파일이 있는지
git clone -q -b main "$W/$F" "$W/r"; [ "$(git -C "$W/r" rev-parse HEAD)" = "$C" ] || { echo "멈춤: 되살린 main이 다름"; exit 1; }
[ -z "$(git -C "$W/r" status --porcelain)" ] || { echo "멈춤: 되살린 파일이 다름"; exit 1; }
for a in $(grep -oE 'assets/app/app\.[0-9a-f]{10}\.(js|css)' "$W/r/index.html" | sort -u); do [ -s "$W/r/$a" ] || { echo "멈춤: $a 없음"; exit 1; }; done
S=$(sha256sum "$W/$F" | cut -d' ' -f1); cp "$W/$F" "$OUT/$F.part"; sleep 10
[ "$(sha256sum "$OUT/$F.part" | cut -d' ' -f1)" = "$S" ] || { echo "멈춤: 저장한 파일이 다름"; exit 1; }
mv "$OUT/$F.part" "$OUT/$F"; echo "$S  $F" >> "$OUT/SHA256SUMS"
echo "백업함: $OUT/$F ($(du -h "$OUT/$F" | cut -f1), 커밋 $(git -C "$W/m.git" rev-list --branches --count)개, 되살리기 시험 통과)"
