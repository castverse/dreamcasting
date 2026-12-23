#!/usr/bin/env python3
"""디자인 기준 검사(12/19 David 승인). src/live_ds.css 밖에서 새로 더한 CSS 줄이 기준을 벗어나는지 봄.
- 새 파일: 기준 밖 색, 글꼴이 있으면 실패
- 옛 파일: 알림만(화면을 개편하며 옮기는 동안)
- 매번 전체 색 수와 겹친 변수 정의 수를 보여 줌(줄어드는지 보려고)
쓰는 법: python3 tools/ds_check.py [기준 브랜치, 기본 origin/main]   종료 코드 1 = 실패"""
import re, subprocess, sys, pathlib, collections
ROOT = pathlib.Path(__file__).resolve().parent.parent
DS = 'src/live_ds.css'
HEX = re.compile(r'#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b')
# 그림자와 덮개용 검정, 흰색(투명도 포함)은 허용
OK_HEX = re.compile(r'^#(?:0{3}[0-9a-f]?|f{3}[0-9a-f]?|0{6}(?:[0-9a-f]{2})?|f{6}(?:[0-9a-f]{2})?|111|111111)$', re.I)
FONT = re.compile(r'font-family\s*:\s*([^;}]+)')
FONT_OK = re.compile(r'^\s*(?:inherit|var\(--ds-f-(?:disp|body|num|doc)\))\s*(?:!important)?\s*$')
LIME_TXT = re.compile(r'(?<![-\w])color\s*:\s*(?:var\(--(?:ds-)?cta\)|var\(--hi\)|#d4ff3a)', re.I)

def git(*a):
    return subprocess.run(['git', *a], cwd=ROOT, capture_output=True, text=True).stdout

def main():
    base = sys.argv[1] if len(sys.argv) > 1 else 'origin/main'
    mb = git('merge-base', base, 'HEAD').strip()
    if not mb:
        print('기준 브랜치를 찾지 못해 디자인 검사를 건너뜀'); return 0
    new = set(git('diff', '--name-only', '--diff-filter=A', mb, 'HEAD', '--', 'src/*.css').split())
    diff = git('diff', '-U0', mb, 'HEAD', '--', 'src/*.css')
    errs, warns, f = [], [], ''
    for l in diff.splitlines():
        if l.startswith('+++ '):
            f = l[6:]; continue
        if not l.startswith('+') or l.startswith('+++') or f == DS:
            continue
        t = l[1:]
        if t.strip().startswith('/*'):
            continue
        msgs = []
        bad = [h for h in HEX.findall(t) if not OK_HEX.match(h)]
        if bad:
            msgs.append('기준 밖 색 ' + ', '.join(sorted(set(bad))[:4]) + ' (var(--ds-*) 사용)')
        for m in FONT.findall(t):
            if not FONT_OK.match(m):
                msgs.append('글꼴 ' + m.strip()[:40] + ' (var(--ds-f-disp|body|num))')
        if LIME_TXT.search(t) and not re.search(r'\.(on|cur|sel|act)\b|aria-(pressed|selected|current)|:hover|:active|\.chip|\.seg|tab', t):
            msgs.append('라임 글자: 누를 수 있는 것에만 (정보는 var(--ds-info))')
        for m in msgs:
            (errs if f in new else warns).append(f'{f}: {m}: {t.strip()[:90]}')
    # 전체 현황
    allhex, redef = collections.Counter(), collections.Counter()
    for p in sorted((ROOT / 'src').glob('*.css')):
        s = p.read_text(errors='ignore')
        for h in HEX.findall(s):
            if not OK_HEX.match(h): allhex[h.lower()] += 1
        for v in set(re.findall(r'(?<![-\w])(--(?:bg|card|ink|mute|line|info|cta|up|tier|hi|hi2|ai))\s*:', s)):
            redef[v] += 1
    dup = sum(1 for v, n in redef.items() if n > 1)
    print(f'디자인 현황: 기준 밖 색 {len(allhex)}가지, 여러 파일에서 다시 정의된 옛 색 변수 {dup}개')
    for e in errs[:30]: print('E ' + e)
    for w in warns[:30]: print('W ' + w)
    if len(warns) > 30: print(f'... 알림 {len(warns) - 30}개 더')
    if errs:
        print('디자인 검사 실패(새 파일은 기준 값만)'); return 1
    print('디자인 검사 통과' + (f'(알림 {len(warns)}개, 옛 파일은 옮기는 중이라 알림만)' if warns else ''))
    return 0

if __name__ == '__main__':
    sys.exit(main())
