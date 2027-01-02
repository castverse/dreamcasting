#!/usr/bin/env python3
"""이번에 더하거나 고친 마이그레이션에서 처음 만드는 public 함수마다 실행 권한(grant 또는 revoke)을 적었는지 봄.
사용: python3 tools/grant_check.py [기준 커밋, 기본 origin/main]. 규칙은 docs/rules/2027-01-02-closed-by-default.md"""
import glob, re, subprocess, sys
base = sys.argv[1] if len(sys.argv) > 1 else 'origin/main'
DIR = 'supabase/migrations/'
NEW = re.compile(r'create\s+(?:or\s+replace\s+)?function\s+(?:public\.)?"?(\w+)"?\s*\((.*?)(?:\bas\s+\$|\bas\s+\')', re.I | re.S)
DROP = r'drop\s+function\s+(?:if\s+exists\s+)?(?:public\.)?"?%s\b'
strip = lambda s: re.sub(r'--[^\n]*', '', s)
ch = subprocess.run(['git', 'diff', '--name-only', '--diff-filter=AM', base, '--', DIR], capture_output=True, text=True).stdout.split()
ch = [f for f in ch if re.match(DIR + r'\d+_[^/]*\.sql$', f)]
old = set()
for f in glob.glob(DIR + '*.sql'):
    if f not in ch: old |= {m[0].lower() for m in NEW.findall(strip(open(f).read()))}
bad = []
for f in ch:
    s = strip(open(f).read())
    acl = ' '.join(re.findall(r'\b(?:grant|revoke)\b[^;]*?\bon\s+(?:function|routine)[^;]*;', s, re.I | re.S)).lower()
    for name, head in NEW.findall(s):
        if re.search(r'returns\s+(?:event_)?trigger', head, re.I): continue
        if name.lower() in old and not re.search(DROP % name, s, re.I): continue   # 다시 만들면(create or replace) 권한이 그대로 남음
        if not re.search(r'\b%s\b' % re.escape(name.lower()), acl): bad.append(f'{f}: {name}')
if bad:
    print('실행 권한을 적지 않은 새 함수(화면이 부르면 grant execute ... to anon, authenticated, 서버 안에서만 쓰면 revoke):')
    print('\n'.join(dict.fromkeys(bad))); sys.exit(1)
print('새 함수 실행 권한 확인')
