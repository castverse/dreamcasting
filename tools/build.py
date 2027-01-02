# src 조각을 합쳐 index.html을 만듦: head(기존 index.html의 <style> 앞부분) + CSS 4개 + body + JS 2개
import pathlib,os
root=pathlib.Path(__file__).resolve().parent.parent
idx=(root/'index.html').read_text()
import re as _re
head=idx[:idx.index('</head>')]
# 글꼴과 앱 스타일은 <body>의 덮개(src/head_boot.html) 뒤에 넣음(12/31): <head>에 두면 스타일을 다 받을 때까지 흰 화면이 보임. 덮개 뒤의 스크립트는 스타일을 기다리므로 순서는 그대로
FONTS='<link href="https://fonts.googleapis.com/css2?family=Anton&family=Black+Han+Sans&family=Inter:wght@500;700&family=Noto+Sans+KR:wght@400;500;700&display=swap" rel="stylesheet">'
head=_re.sub(r'<link href="https://fonts\.googleapis\.com/css2[^>]*rel="stylesheet">\n?|<link rel="stylesheet" href="assets/app/[^>]*>\n?','',head)
head=_re.sub(r'<script id="cvLoad">.*?</script>\n?','',head,flags=_re.S)  # 아래에서 src/head_load.js로 다시 넣음
base=(root/'src/live_base.css')
if not base.exists(): base.write_text(idx[idx.index('<style>')+7:idx.index('/* 확장: 큰 배우 사진')] if '/* 확장: 큰 배우 사진' in idx else '')
css='\n'.join((root/f'src/{n}').read_text() for n in ['live_base.css','live_ext.css','live_v2.css','live_deck.css','live_nav.css','live_app.css','live_c2.css','live_hub.css','live_s1.css','live_s2.css','live_s3.css','live_s4.css','live_s5.css','live_s6.css','live_s7.css','live_feed.css','live_cf.css','live_brand.css','live_agent.css','live_aihint.css','live_pick.css','live_debate.css','live_buddy.css','live_taste.css','live_share2.css','live_fstart.css','live_anchor.css','live_seed.css', 'live_entry.css', 'live_me2.css','live_ap2.css','live_rate.css','live_isl.css','live_hot.css','live_nocasti.css','live_dna9.css','live_save.css','live_lounge.css','live_fsend.css','live_soft.css','live_gacct.css','live_first.css','live_ui2.css','live_adbid.css','live_peek.css','live_vsf2.css','live_ds.css','live_ckf2.css','live_flf2.css','live_onepath.css','live_me3.css','live_talk2.css','live_fit.css','live_root.css','live_done4.css'])
# 모바일 디자인을 모든 화면의 기본으로: 480px 이상을 겨냥한 모바일 규칙(max-width)은 항상 적용, 데스크탑 전용 규칙(min-width)은 뺌
import re
def mobile_only(c):
    out=[];i=0
    while True:
        m=re.search(r'@media\s*\(([^{]*)\{',c[i:])
        if not m: out.append(c[i:]);break
        a=i+m.start();out.append(c[i:a]);q=m.group(1)
        j=i+m.end();d=1
        while d:
            d+=(c[j]=='{')-(c[j]=='}');j+=1
        inner=c[i+m.end():j-1]
        mx=re.search(r'max-width:\s*(\d+)px',q);mn=re.search(r'min-width',q)
        if mn: pass
        elif mx and int(mx.group(1))>=480: out.append(inner)
        else: out.append(c[a:j])
        i=j
    return ''.join(out)
# 새 화면 파일 자동 등록(12/21 David): css, js 목록은 더 늘리지 않음. 새 src/live_*.js, live_*.css는 첫 줄에 "@load 날짜-시각" 표시만 넣으면
# (예: /* @load 20261222-0930 결과 화면 */) 옛 목록 뒤에 표시 순서대로 붙음. 싣지 않을 파일은 "@load off"
LISTED=set(re.findall(r"live_\w+\.(?:js|css)",'\n'.join(l for l in pathlib.Path(__file__).read_text().splitlines() if l.startswith(('css=','js=')))))|{'live_extra.css'}
def auto_files(ext):
    out=[]
    for f in sorted((root/'src').glob('live_*.'+ext)):
        if f.name in LISTED: continue
        m=re.match(r'\s*/\*\s*@load\s+(off|\d{8}-\d{4})\b',f.read_text())
        if not m: raise SystemExit(f'빌드 멈춤: src/{f.name} 첫 줄에 /* @load 20261222-0930 설명 */ 표시가 없음(싣지 않으려면 @load off)')
        if m.group(1)!='off': out.append((m.group(1),f.name))
    return [n for _,n in sorted(out)]
css+=''.join('\n'+(root/'src'/n).read_text() for n in auto_files('css'))
css=mobile_only(css)
body=(root/'src/live_body.html').read_text()
js=(root/'src/live_ext.js').read_text()+'\n'+(root/'src/live_v2.js').read_text()+'\n'+(root/'src/live_deck.js').read_text()+'\n'+(root/'src/live_insight.js').read_text()+'\n'+(root/'src/live_cinema.js').read_text()+'\n'+(root/'src/live_nav.js').read_text()+'\n'+(root/'src/live_fan.js').read_text()+'\n'+(root/'src/live_onb.js').read_text()+'\n'+(root/'src/live_topic.js').read_text()+'\n'+(root/'src/live_shelves.js').read_text()+'\n'+(root/'src/live_reel.js').read_text()+'\n'+(root/'src/live_vs.js').read_text()+'\n'+(root/'src/live_home.js').read_text()+'\n'+(root/'src/live_c2.js').read_text()+'\n'+(root/'src/live_hub.js').read_text()+'\n'+(root/'src/live_fire.js').read_text()+'\n'+(root/'src/live_s1.js').read_text()+'\n'+(root/'src/live_s2.js').read_text()+'\n'+(root/'src/live_s3.js').read_text()+'\n'+(root/'src/live_s4.js').read_text()+'\n'+(root/'src/live_s5.js').read_text()+'\n'+(root/'src/live_s6.js').read_text()+'\n'+(root/'src/live_s7.js').read_text()+'\n'+(root/'src/live_feed.js').read_text()+'\n'+(root/'src/live_cf.js').read_text()+'\n'+(root/'src/live_cf_hub.js').read_text()+'\n'+(root/'src/live_cf_duel.js').read_text()+'\n'+(root/'src/live_cf_share.js').read_text()+'\n'+(root/'src/live_ux.js').read_text()+'\n'+(root/'src/live_photo.js').read_text()+'\n'+(root/'src/live_pdeck.js').read_text()+'\n'+(root/'src/live_acx.js').read_text()+'\n'+(root/'src/live_ia.js').read_text()+'\n'+(root/'src/live_ux2.js').read_text()+'\n'+(root/'src/live_hit.js').read_text()+'\n'+(root/'src/live_agent.js').read_text()+'\n'+(root/'src/live_aihint.js').read_text()+'\n'+(root/'src/live_pick.js').read_text()+'\n'+(root/'src/live_debate.js').read_text()+'\n'+(root/'src/live_buddy.js').read_text()+'\n'+(root/'src/live_taste.js').read_text()+'\n'+(root/'src/live_share2.js').read_text()+'\n'+(root/'src/live_dna.js').read_text()+'\n'+(root/'src/live_gate.js').read_text()+'\n'+(root/'src/live_account.js').read_text()+'\n'+(root/'src/live_trim.js').read_text()+'\n'+(root/'src/live_vsx.js').read_text()+'\n'+(root/'src/live_kq.js').read_text()+'\n'+(root/'src/live_fstart.js').read_text()+'\n'+(root/'src/live_anchor.js').read_text()+'\n'+(root/'src/live_seed.js').read_text()+'\n'+(root/'src/live_nodna.js').read_text()+'\n'+(root/'src/live_entry.js').read_text()+'\n'+(root/'src/live_me2.js').read_text()+'\n'+(root/'src/live_rate.js').read_text()+'\n'+(root/'src/live_ap2.js').read_text()+'\n'+(root/'src/live_isl.js').read_text()+'\n'+(root/'src/live_hot.js').read_text()+'\n'+(root/'src/live_nocasti.js').read_text()+'\n'+(root/'src/live_dna9.js').read_text()+'\n'+(root/'src/live_save.js').read_text()+'\n'+(root/'src/live_lounge.js').read_text()+'\n'+(root/'src/live_fsend.js').read_text()+'\n'+(root/'src/live_soft.js').read_text()+'\n'+(root/'src/live_gacct.js').read_text()+'\n'+(root/'src/live_first.js').read_text()+'\n'+(root/'src/live_ui2.js').read_text()+'\n'+(root/'src/live_adbid.js').read_text()+'\n'+(root/'src/live_vsf2.js').read_text()+'\n'+(root/'src/live_ckf2.js').read_text()+'\n'+(root/'src/live_flf2.js').read_text()+'\n'+(root/'src/live_onepath.js').read_text()+'\n'+(root/'src/live_bh.js').read_text()+'\n'+(root/'src/live_me3.js').read_text()+'\n'+(root/'src/live_talk2.js').read_text()+'\n'+(root/'src/live_root.js').read_text()+'\n'+(root/'src/live_done4.js').read_text()+'\n'+(root/'src/live_qa.js').read_text()
k=body.rindex('}\n</script>')
js+=''.join('\n'+(root/'src'/n).read_text() for n in auto_files('js'))
body=body[:k]+js+'\n'+body[k:]
# 12/11 로딩 개선: 큰 스크립트와 스타일을 index.html 밖의 파일(내용 해시 이름)로 빼서 브라우저가 다음 방문에 다시 받지 않게 하고, 공백을 줄임
import hashlib,subprocess,shutil
# 화면 배율(12/22, src/live_scale.js): vh, vw 단위를 변수로 바꿔 배율을 건 PC 화면에서도 창 높이에 맞게(변수가 없는 휴대폰은 원래 단위 그대로)
def vunits(t):return re.sub(r'(?<![\w.#$}-])(-?(?:\d+\.?\d*|\.\d+))([dsl]?)(vh|vw|vmin|vmax)\b',lambda m:f'calc({m[1]}*var(--{m[2]}{m[3]},1{m[2]}{m[3]}))',t)
css=vunits(css)
# dvh를 모르는 옛 브라우저는 vh로
css=':root{--dvh:1vh;--svh:1vh;--lvh:1vh}@supports (height:1dvh){:root{--dvh:1dvh;--svh:1svh;--lvh:1lvh}}\n'+css
a0=body.rindex('<script>\n{');a1=body.index('</script>',a0)
appjs=vunits(body[a0+len('<script>'):a1])
def mini(src,ext):
    if os.environ.get('DC_NOMIN'):return src
    try:
        r=subprocess.run(['npx','--yes','esbuild@0.24.0','--loader='+ext,'--charset=utf8']+(['--minify'] if ext=='css' else ['--minify-whitespace','--minify-syntax']),input=src.encode(),capture_output=True,timeout=180)
        if r.returncode==0 and len(r.stdout)>len(src)*.5:return r.stdout.decode()
    except Exception:pass
    return src
appjs=mini(appjs,'js');appcss=mini(css,'css')
# 첫 화면에 안 쓰는 함수의 속은 둘째 파일로(1/2 David "속도만 먼저", docs/rules/2027-01-02-split-load.md). 나누지 못하면 예전처럼 한 파일로 만듦. DC_NOSPLIT=1이면 나누지 않음
def split(src):
    import tempfile
    if os.environ.get('DC_NOSPLIT') or not (root/'tools/cold.txt').exists():return src,''
    try:
        nm=pathlib.Path(os.environ.get('DC_NM') or pathlib.Path.home()/'.cache/castverse-split/node_modules')
        if not all((nm/x/'package.json').exists() for x in ('acorn','eslint-scope')):
            nm.parent.mkdir(parents=True,exist_ok=True)
            subprocess.run(['npm','i','--silent','--no-audit','--no-fund','--ignore-scripts','--prefix',str(nm.parent),'acorn@8.19.2','eslint-scope@9.1.3'],check=True,capture_output=True,timeout=60)
        with tempfile.TemporaryDirectory() as t:
            t=pathlib.Path(t);(t/'a.js').write_text(src)
            subprocess.run(['node',str(root/'tools/split.js'),str(t/'a.js'),str(t/'m.js'),str(t/'r.js')],check=True,capture_output=True,timeout=120,env={**os.environ,'DC_NM':str(nm)})
            for f in ('m.js','r.js'):subprocess.run(['node','--check',str(t/f)],check=True,capture_output=True,timeout=60)
            return (t/'m.js').read_text(),(t/'r.js').read_text()
    except Exception as e:
        print('알림: 코드를 나누지 못해 한 파일로 만듦:',(getattr(e,'stderr',b'') or str(e).encode()).decode()[-300:],file=__import__('sys').stderr);return src,''
appjs,restjs=split(appjs)
ad=root/'assets/app';ad.mkdir(parents=True,exist_ok=True)
hj=hashlib.sha1(appjs.encode()).hexdigest()[:10];hc=hashlib.sha1(appcss.encode()).hexdigest()[:10];hr=hashlib.sha1(restjs.encode()).hexdigest()[:10]
# 12/22 직전 배포 파일 남기기: index.html은 브라우저와 CDN에 10분 캐시되므로 옛 파일을 바로 지우면 배포 직후 스타일이 404가 됨.
# 최근 index.html 버전 KEEP_OLD개가 부르는 파일은 남기고(지워졌으면 git에서 되살림) 그보다 오래된 것만 지움. git 기록을 못 읽으면 예전처럼 동작
KEEP_OLD=12
def git_out(*a):
    try:return subprocess.run(['git',*a],cwd=root,capture_output=True,timeout=60,check=True).stdout
    except Exception:return b''
keep={f'app.{hj}.js',f'app.{hc}.css'}|({f'app.{hr}.js'} if restjs else set())
# 원격 main과 합치는 중(커밋 전)에 빌드하면 main 쪽 최근 파일이 HEAD 기록에 없어 지워졌음(12/22). MERGE_HEAD와 origin/main 기록도 함께 봄
hist=dict.fromkeys(h for r in ('HEAD','MERGE_HEAD','origin/main') if git_out('rev-parse','-q','--verify',r) for h in git_out('log',f'-{KEEP_OLD}','--format=%H',r,'--','index.html').decode().split())
ok=lambda n,b:hashlib.sha1(b).hexdigest()[:10]==n[4:14]
for h in hist:
    for n in re.findall(r'"assets/app/(app\.[0-9a-f]{10}\.(?:js|css))"',git_out('show',f'{h}:index.html').decode()):
        if n in keep:continue
        # 이름의 해시와 내용이 다르면(git이 옛 번들끼리 합쳐 충돌 표시가 섞인 일, 12/22) 맞는 내용으로 되살림
        if not ((ad/n).exists() and ok(n,(ad/n).read_bytes())):
            b=next((b for c in hist for b in [git_out('show',f'{c}:assets/app/{n}')] if b and ok(n,b)),None)
            if not b:continue
            (ad/n).write_bytes(b)
        keep.add(n)
for f in ad.glob('app.*'):
    if f.name not in keep:f.unlink()
(ad/f'app.{hj}.js').write_text(appjs)
if restjs:(ad/f'app.{hr}.js').write_text(restjs)
(ad/f'app.{hc}.css').write_text(appcss)
body=body[:a0]+(f'<script>self.cvRest="assets/app/app.{hr}.js"</script>\n' if restjs else '')+f'<script src="assets/app/app.{hj}.js"></script>'+body[a1+len('</script>'):]
(root/'index.html').write_text(head+'<script id="cvLoad">'+mini((root/'src/head_load.js').read_text(),'js').strip()+'</script>\n'+'</head>\n<body>\n<script>'+mini((root/'src/live_scale.js').read_text(),'js').strip()+'</script>\n'+(root/'src/head_boot.html').read_text()+FONTS+f'\n<link rel="stylesheet" href="assets/app/app.{hc}.css">\n'+body+'\n</body>\n</html>\n')
print('built')
