#!/usr/bin/env python3
"""작업 중 표: 여러 채팅이 동시에 일할 때 겹치는지 시작 전에 확인(12/21 David).
표는 GitHub 이슈 #97 댓글. 저장소가 공개라 비밀값, 배우 관련 민감한 내용은 적지 않음.

  python3 tools/work.py list
  python3 tools/work.py start "결과 화면 개편" --files src/live_ux.js,src/live_ck.css [--db first_deck] [--lane 코딩]
  python3 tools/work.py done [번호]      끝나면 바로. 번호를 빼면 이 작업 공간에서 시작한 것 모두
  python3 tools/work.py rules            작업별 규칙 파일 목록
  python3 tools/work.py deploycheck      deploy.sh가 부름. 겹치면 알리기만 하고 막지 않음

겹침: 같은 파일을 고치거나, 서버(DB) 변경이 둘 이상이면 시작하지 않음(종료 코드 1).
24시간 동안 소식이 없는 줄은 끝난 것으로 봄. 더 걸리면 start를 다시 함(내 옛 줄은 닫힘).
"""
import sys,json,re,subprocess,argparse,pathlib,datetime
ROOT=pathlib.Path(__file__).resolve().parent.parent
REPO='repos/castverse/dreamcasting'
BOARD=97  # 작업 중 표 이슈 번호. 이슈를 새로 만들면 여기만 바꿈
HOURS=24
SHARED={'CLAUDE.md','index.html'}  # 배포 스크립트가 알아서 합치는 파일
OK={'OWNER','MEMBER','COLLABORATOR'}  # 공개 저장소라 바깥 사람 댓글은 읽지 않음
MARK=re.compile(r'<!-- work (\{.*?\}) -->')

def gh(*a,body=None):
    r=subprocess.run(['gh','api',*a]+(['--input','-'] if body is not None else []),
        input=json.dumps(body) if body is not None else None,capture_output=True,text=True,timeout=40)
    if r.returncode: raise RuntimeError((r.stderr or r.stdout).strip()[:300])
    return json.loads(r.stdout) if r.stdout.strip() else None

def board(): return BOARD

def active(n):
    since=(datetime.datetime.now(datetime.timezone.utc)-datetime.timedelta(hours=HOURS)).strftime('%Y-%m-%dT%H:%M:%SZ')
    out=[];page=1
    while True:
        cs=gh(f'{REPO}/issues/{n}/comments?since={since}&per_page=100&page={page}') or []
        for c in cs:
            m=MARK.search(c['body'] or '')
            if not m or c['author_association'] not in OK: continue
            try: d=json.loads(m.group(1))
            except ValueError: continue
            if d.get('state')=='on': out.append({**d,'id':c['id']})
        if len(cs)<100: return sorted(out,key=lambda d:d['id'])
        page+=1

def text(d):
    s={'on':'작업 중','done':'끝남','off':'겹쳐서 시작 안 함'}[d['state']]
    return (f"**{s}** [{d['lane']}] {d['what']}\n\n- 파일: {', '.join(d['files']) or '없음'}\n- 서버(DB): {', '.join(d['db']) or '없음'}\n"
            f"<!-- work {json.dumps(d,ensure_ascii=False).replace('-->','')} -->")

def setstate(d,st):
    d={k:d[k] for k in ('lane','what','files','db')};d['state']=st
    return d

def mine_file():
    g=subprocess.run(['git','rev-parse','--absolute-git-dir'],cwd=ROOT,capture_output=True,text=True).stdout.strip()
    return pathlib.Path(g)/'work_ids'
def mine():
    f=mine_file();return [int(x) for x in f.read_text().split()] if f.exists() else []
def save(ids): mine_file().write_text(' '.join(map(str,ids)))

def close(d,st='done'): gh('-X','PATCH',f"{REPO}/issues/comments/{d['id']}",body={'body':text(setstate(d,st))})

def clash(files,db,others):
    out=[]
    for d in others:
        same=sorted((set(files)&set(d['files']))-SHARED)
        if same: out.append((d,'같은 파일: '+', '.join(same)))
        if db and d['db']: out.append((d,'서버(DB) 변경은 한 번에 한 채팅만: '+', '.join(d['db'])))
    return out

def show(d): return f"{d['id']} [{d['lane']}] {d['what']} | 파일 {', '.join(d['files']) or '없음'} | 서버 {', '.join(d['db']) or '없음'}"
def split(s): return [re.sub(r'^\./','',x.strip()) for x in (s or '').split(',') if x.strip()]

def start(a):
    files,db=split(a.files),split(a.db)
    if not files and not db: sys.exit('--files나 --db 중 하나는 필요(시안, 조사처럼 코드를 안 고치면 표에 적지 않아도 됨)')
    n=board();old=mine();now=active(n)
    bad=clash(files,db,[d for d in now if d['id'] not in old])
    if not bad:
        d={'lane':a.lane,'what':a.what,'files':files,'db':db,'state':'on'}
        me=gh(f'{REPO}/issues/{n}/comments',body={'body':text(d)})['id']
        save(old+[me])
        # 거의 동시에 시작한 채팅이 있으면 먼저 적은 쪽이 이김
        bad=clash(files,db,[x for x in active(n) if x['id']<me and x['id'] not in old])
        if bad: close({**d,'id':me},'off');save(old)
        else:
            for x in now:
                if x['id'] in old: close(x)
            save([me])
            print(f'시작: {show({**d,"id":me})}\n끝나면 python3 tools/work.py done')
            return
    print('겹쳐서 시작하지 않음:')
    for d,why in bad: print(' -',show(d),'=>',why)
    print('그 작업이 끝난 뒤 하거나, 그 채팅에 이어서 요청')
    sys.exit(1)

def done(a):
    n=board();ids=[a.id] if a.id else mine()
    for d in active(n):
        if d['id'] in ids: close(d);print('끝남:',show(d))
    save([i for i in mine() if i not in ids])

def deploycheck(a):
    try:
        def git(*x): return subprocess.run(['git','-c','core.quotepath=off',*x],cwd=ROOT,capture_output=True,text=True).stdout.split('\n')
        ch=[f for f in git('diff','--name-only','origin/main...HEAD') if f and not f.startswith('assets/app/')]
        bad=[(d,w) for d,w in clash(ch,[],[d for d in active(board()) if d['id'] not in mine()])]
        for d,w in bad: print('알림: 다른 채팅이 작업 중인 파일을 함께 배포함.',show(d),'=>',w)
    except Exception as e: print('작업 중 표를 확인하지 못함(배포는 계속):',str(e)[:120])

def rules(a):
    for f in sorted((ROOT/'docs/rules').glob('*.md')):
        if f.name!='README.md': print(f'docs/rules/{f.name}:',f.read_text().splitlines()[0].lstrip('# '))

def ls(a):
    r=active(board())
    print('\n'.join(map(show,r)) or '작업 중인 채팅 없음')

p=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
s=p.add_subparsers(dest='c',required=True)
q=s.add_parser('start');q.add_argument('what');q.add_argument('--files');q.add_argument('--db');q.add_argument('--lane',default='코딩');q.set_defaults(f=start)
q=s.add_parser('done');q.add_argument('id',nargs='?',type=int);q.set_defaults(f=done)
for nm,fn in (('list',ls),('rules',rules),('deploycheck',deploycheck)): s.add_parser(nm).set_defaults(f=fn)
if __name__=='__main__':
    a=p.parse_args()
    try: a.f(a)
    except (RuntimeError,subprocess.TimeoutExpired,FileNotFoundError) as e: sys.exit('작업 중 표 오류: '+str(e)[:300])
