from PIL import Image,ImageDraw,ImageFilter,ImageFont
import random,math
B='/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc';Rg='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
def F(p,s):return ImageFont.truetype(p,s,index=1)
def ctext(d,xy,t,f,fill):w=d.textlength(t,font=f);d.text((xy[0]-w/2,xy[1]),t,font=f,fill=fill)
def grad(w,h,c1,c2):
    im=Image.new('RGB',(w,h));px=im.load()
    for y in range(h):
        k=y/h
        for x in range(w):px[x,y]=tuple(int(c1[i]*(1-k)+c2[i]*k) for i in range(3))
    return im
def hx(s):s=s.lstrip('#');return tuple(int(s[i:i+2],16) for i in (0,2,4))
# 스크린 상영
W,H=2048,872
im=grad(W,H,(20,24,48),(4,4,8));o=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(o)
random.seed(3)
for i in range(26):
    x,y,r=random.random()*W,random.random()*H,random.randint(40,150);c=random.choice([hx('ffb36b'),hx('d8ff3e'),hx('ff6fa8'),hx('9ab4ff')])
    d.ellipse((x-r,y-r,x+r,y+r),fill=c+(random.randint(25,70),))
o=o.filter(ImageFilter.GaussianBlur(28));im.paste(o,(0,0),o);d=ImageDraw.Draw(im)
d.rectangle((0,0,W,70),fill=(0,0,0));d.rectangle((0,H-70,W,H),fill=(0,0,0))
ctext(d,(W/2,250),'NOW CASTING',F(Rg,40),(244,236,216))
ctext(d,(W/2,320),'더 울프 오브 월 스트리트',F(B,130),(255,255,255))
ctext(d,(W/2,520),'2.0   |   내 캐스팅 투표 중',F(B,52),hx('d8ff3e'))
d.rectangle((300,H-130,W-300,H-124),fill=(70,70,80));d.rectangle((300,H-130,300+(W-600)*.42,H-124),fill=hx('d8ff3e'))
im.save('tex/screen_play.png')
# 스크린 대기
im=Image.new('RGB',(W,H),(6,6,10));d=ImageDraw.Draw(im)
g=Image.new('RGBA',(W,H),(0,0,0,0));gd=ImageDraw.Draw(g);ctext(gd,(W/2,300),'CASTVERSE',F(B,190),hx('d8ff3e')+(255,));g2=g.filter(ImageFilter.GaussianBlur(18))
im.paste(g2,(0,0),g2);im.paste(g,(0,0),g);d=ImageDraw.Draw(im);ctext(d,(W/2,560),'오늘의 상영을 기다리는 중',F(Rg,54),(170,166,156))
im.save('tex/screen_idle.png')
# 포스터
P=[('도깨비','미국판','#2c1550','#ffb36b','내 캐스팅 2위'),('궁에는 개꽃이 산다','실사화','#0f2a22','#ffd15c','캐스팅 적중'),('찐한 고백: 183Hz','실사화','#3a1426','#ff9ec1','캐스팅 적중')]
for i,p in enumerate(P):
    w,h=800,1150;im=grad(w,h,hx(p[2]),(7,7,10));d=ImageDraw.Draw(im,'RGBA')
    for k in range(14):d.rectangle((0,k*82,w,k*82+2),fill=(255,255,255,14))
    c=hx(p[3]);d.ellipse((w/2-190,200,w/2+190,580),fill=c+(50,));d.ellipse((w/2-110,280,w/2+110,500),fill=c+(40,))
    words=p[0].split(' ');y=700-len(words)*48
    for t in words:ctext(d,(w/2,y),t,F(B,84),c);y+=98
    ctext(d,(w/2,y+20),p[1],F(B,52),(244,236,216))
    ctext(d,(w/2,h-150),'CASTVERSE  내 캐스팅',F(Rg,32),(255,255,255,140));ctext(d,(w/2,h-100),p[4],F(B,36),c)
    im.save(f'tex/poster{i}.png')
# 배우 액자 실루엣
for i,c in enumerate(['#f2c14e','#ff6fa8']):
    w,h=600,760;im=grad(w,h,(46,46,58),(14,14,20));d=ImageDraw.Draw(im,'RGBA');cc=hx(c)
    d.ellipse((w/2-115,170,w/2+115,400),fill=cc+(190,));d.ellipse((w/2-220,450,w/2+220,900),fill=cc+(190,))
    im.save(f'tex/actor{i}.png')
# 네온
w,h=2048,512;im=Image.new('RGBA',(w,h),(0,0,0,0));d=ImageDraw.Draw(im);f=F(B,300)
tw=d.textlength('CASTVERSE',font=f);d.text(((w-tw)/2,60),'CASTVERSE',font=f,fill=(0,0,0,0),stroke_width=9,stroke_fill=(255,255,255,255))
im.save('tex/neon.png')
# 리시버 화면
im=Image.new('RGB',(512,96),(4,4,6));d=ImageDraw.Draw(im);d.text((20,22),'5.1CH  CASTVERSE',font=F(Rg,40),fill=(244,236,216));im.save('tex/vfd.png')
# 명판
for i,t in enumerate(['최애 배우 1','최애 배우 2']):
    im=Image.new('RGB',(512,96),(26,20,10));d=ImageDraw.Draw(im);ctext(d,(256,14),t,F(B,52),hx('f2c14e'));im.save(f'tex/plaque{i}.png')
print('ok')
