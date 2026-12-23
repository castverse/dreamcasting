# 외국 배우 원어 이름 전수 채우기와 점검(12/11). people 중 한글 이름이고 region이 kr이 아닌(비어 있는 사람도) 배우 전부를 Edge Function orig로 계산해 tmdb_cache orig:에 채우고 못 찾은 수를 출력
# 사용: python3 -I tools/orig_fill.py (anon 키는 /tmp/anon 파일)
import json,urllib.request,re,sys,time
anon=open('/tmp/anon').read().strip();B="https://dnzcvbidppzaogtmwamc.supabase.co"
def get(p):
    rq=urllib.request.Request(B+p,headers={"apikey":anon,"Authorization":"Bearer "+anon});return json.loads(urllib.request.urlopen(rq,timeout=60).read())
names=set()
for off in range(0,20000,1000):
    r=get(f"/rest/v1/people?select=name,region&or=(region.is.null,region.neq.kr)&order=id&offset={off}&limit=1000")
    if not r:break
    for x in r:
        if x['name'] and re.search('[가-힣]',x['name']): names.add(x['name'])
am=set(x['name'] for x in get("/rest/v1/actor_meta?select=name&disp=not.is.null"))
names=sorted(names-am)
print(len(names),file=sys.stderr)
out={}
for i in range(0,len(names),30):
    part=names[i:i+30]
    for t in range(2):
        try:
            rq=urllib.request.Request(B+"/functions/v1/orig",data=json.dumps({"names":part}).encode(),method="POST",headers={"Content-Type":"application/json","apikey":anon,"Authorization":"Bearer "+anon})
            out.update(json.loads(urllib.request.urlopen(rq,timeout=150).read()));break
        except Exception as e: time.sleep(3)
json.dump(out,open('/tmp/orig_out.json','w'),ensure_ascii=False)
miss=[n for n in names if not (out.get(n) or {}).get('o')]
print(json.dumps({"total":len(names),"with_orig":len(names)-len(miss),"missing":len(miss)},ensure_ascii=False))
open('/tmp/orig_miss.txt','w').write('\n'.join(miss))
