#!/usr/bin/env python3
"""작업 중 표: 여러 채팅이 동시에 일할 때 겹치는지 시작 전에 확인(12/21 David).
표는 GitHub 이슈 #97 댓글. 저장소가 공개라 비밀값, 배우 관련 민감한 내용은 적지 않음.

  python3 tools/work.py list
  python3 tools/work.py start "결과 화면 개편" --files src/live_ux.js,src/live_ck.css [--db first_deck] [--lane 코딩]
  python3 tools/work.py done             끝나면 바로. 이 작업 공간의 줄을 닫음
  python3 tools/work.py done 번호 --force  멈춰 버린 다른 채팅의 줄을 닫음(David가 확인한 경우만)
  python3 tools/work.py rules            작업별 규칙 파일 목록
  python3 tools/work.py deploycheck      deploy.sh가 부름. 겹치면 알리기만 하고 막지 않음

겹침: 같은 파일을 고치거나, 서버(DB) 변경이 둘 이상이면 시작하지 않음(종료 코드 1).
24시간 동안 소식이 없는 줄은 끝난 것으로 봄. 고칠 파일이 늘면 start를 다시 함(앞서 적은 파일과 서버는 이어받음). 24시간이 지났으면 이어받지 못하니 전체를 다시 적음.
"""
import sys,json,re,uuid,subprocess,argparse,pathlib,datetime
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
            if not (isinstance(d,dict) and all(isinstance(d.get(k),str) for k in ('lane','what','ws')) and all(isinstance(d.get(k),list) and all(isinstance(x,str) for x in d[k]) for k in ('files','db'))): continue
            if d.get('state')=='on': out.append({**d,'id':c['id']})
        if len(cs)<100: return sorted(out,key=lambda d:d['id'])
        page+=1

def text(d):
    s={'on':'작업 중','done':'끝남','off':'겹쳐서 시작 안 함'}[d['state']]
    return (f"**{s}** [{d['lane']}] {d['what']}\n\n- 파일: {', '.join(d['files']) or '없음'}\n- 서버(DB): {', '.join(d['db']) or '없음'}\n"
            f"<!-- work {json.dumps(d,ensure_ascii=False).replace('-->','')} -->")

def setstate(d,st):
    d={k:d[k] for k in ('lane','what','files','db','ws')};d['state']=st
    return d

def ws():
    """이 작업 공간의 고유값. 응답이 끊겨도 내 줄을 알아보게 댓글에 함께 적음"""
    g=subprocess.run(['git','rev-parse','--absolute-git-dir'],cwd=ROOT,capture_output=True,text=True).stdout.strip()
    f=pathlib.Path(g)/'work_ws'
    if not f.exists(): f.write_text(uuid.uuid4().hex[:12])
    return f.read_text().strip()

def close(d,st='done'): gh('-X','PATCH',f"{REPO}/issues/comments/{d['id']}",body={'body':text(setstate(d,st))})

def clash(files,db,others):
    out=[]
    for d in others:
        same=sorted((set(files)&set(d['files']))-SHARED)
        if same: out.append((d,'같은 파일: '+', '.join(same)))
        if db and d['db']: out.append((d,'서버(DB) 변경은 한 번에 한 채팅만: '+', '.join(d['db'])))
    return out

def show(d): return f"{d['id']} [{d['lane']}] {d['what']} | 파일 {', '.join(d['files']) or '없음'} | 서버 {', '.join(d['db']) or '없음'}"
def split(s): return [x for x in re.split(r'[,\s]+',s or '') if x]
def paths(s):
    out=[]
    for x in split(s):
        q=pathlib.Path(x);q=q if q.is_absolute() else ROOT/q
        if not q.exists() and ((ROOT/'src'/x).exists() or re.fullmatch(r'live_\w+\.(js|css)',x)): q=ROOT/'src'/x
        q=q.resolve()
        if not q.is_relative_to(ROOT): sys.exit(f'저장소 밖 경로: {x}')
        if q.is_dir(): sys.exit(f'폴더 말고 고칠 파일을 적어 주세요: {x}')
        n=q.relative_to(ROOT).as_posix()
        if not q.exists(): print(f'알림: 아직 없는 파일(새로 만들 파일이면 괜찮음): {n}')
        out.append(n)
    return out

def start(a):
    files,db=paths(a.files),split(a.db)
    if not files and not db: sys.exit('--files나 --db 중 하나는 필요(시안, 조사처럼 코드를 안 고치면 표에 적지 않아도 됨)')
    w=ws();now=active(BOARD);old=[d for d in now if d['ws']==w]
    for d in old: files+=d['files'];db+=d['db']
    files,db=sorted(set(files)),sorted(set(db))
    bad=clash(files,db,[d for d in now if d['ws']!=w])
    if not bad:
        d={'lane':a.lane,'what':a.what,'files':files,'db':db,'ws':w,'state':'on'}
        me=gh(f'{REPO}/issues/{BOARD}/comments',body={'body':text(d)})['id']
        # 거의 동시에 시작한 채팅이 있으면 먼저 적은 쪽이 이김
        bad=clash(files,db,[x for x in active(BOARD) if x['id']<me and x['ws']!=w])
        if bad: close({**d,'id':me},'off')
        else:
            for x in old: close(x)
            print(f'시작: {show({**d,"id":me})}\n끝나면 python3 tools/work.py done')
            return
    print('겹쳐서 시작하지 않음:')
    for d,why in bad: print(' -',show(d),'=>',why)
    print('그 작업이 끝난 뒤 하거나, 그 채팅에 이어서 요청')
    sys.exit(1)

def done(a):
    w=ws();now=active(BOARD)
    ds=[d for d in now if (d['id']==a.id if a.id else d['ws']==w)]
    if a.id and any(d['ws']!=w for d in ds) and not a.force: sys.exit('다른 채팅의 줄. 그 채팅이 멈춘 것을 David에게 확인한 뒤 --force')
    for d in ds: close(d);print('끝남:',show(d))
    if not ds: print('닫을 줄 없음')

def deploycheck(a):
    try:
        def git(*x): return subprocess.run(['git','-c','core.quotepath=off',*x],cwd=ROOT,capture_output=True,text=True).stdout.split('\n')
        both=lambda a:'CLAUDE.md' in git('diff','--name-only',a)
        if both('origin/main...HEAD') and both('HEAD...origin/main'): print('알림: CLAUDE.md를 다른 채팅도 고침. 자동으로 양쪽 줄을 모두 남기니, 배포 뒤 같은 규칙이 두 줄로 남았는지 확인')
        ch=[f for f in git('diff','--name-only','origin/main...HEAD') if f and not f.startswith('assets/app/')]
        bad=[(d,w) for d,w in clash(ch,[],[d for d in active(BOARD) if d['ws']!=ws()])]
        for d,w in bad: print('알림: 다른 채팅이 작업 중인 파일을 함께 배포함.',show(d),'=>',w)
    except Exception as e: print('작업 중 표를 확인하지 못함(배포는 계속):',str(e)[:120])

def rules(a):
    for f in sorted((ROOT/'docs/rules').glob('*.md')):
        if f.name!='README.md': print(f'docs/rules/{f.name}:',f.read_text().splitlines()[0].lstrip('# '))

def ls(a):
    r=active(BOARD)
    print('\n'.join(map(show,r)) or '작업 중인 채팅 없음')

p=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
s=p.add_subparsers(dest='c',required=True)
q=s.add_parser('start');q.add_argument('what');q.add_argument('--files');q.add_argument('--db');q.add_argument('--lane',default='코딩');q.set_defaults(f=start)
q=s.add_parser('done');q.add_argument('id',nargs='?',type=int);q.add_argument('--force',action='store_true');q.set_defaults(f=done)
for nm,fn in (('list',ls),('rules',rules),('deploycheck',deploycheck)): s.add_parser(nm).set_defaults(f=fn)
if __name__=='__main__':
    a=p.parse_args()
    try: a.f(a)
    except (RuntimeError,subprocess.TimeoutExpired,FileNotFoundError) as e: sys.exit('작업 중 표 오류: '+str(e)[:300])
