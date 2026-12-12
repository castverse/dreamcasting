# 내 상영관 3D 시안(블렌더)

pip install bpy==5.3.1 후

    python3 tex.py   # tex/ 텍스처 생성
    python3 room.py -- mode=idle|play shot=wide|chair res=0.8 spp=64 out=/tmp/r.png

경로 TEX는 room.py 위쪽에서 바꿀 것. 렌더 시안: claude.ai 아티팩트 '캐스트버스 내 상영관 블렌더 시안'(12/11).

인터랙티브 시안(12/11): room.py가 바닥 장면(base)과 탭 반응 물건 레이어(포스터, 배우 액자, 리클라이너, 스피커, 프로젝터, 캐스티 두 표정)를 모드별(idle, play)로 따로 렌더하고 meta_*.json에 위치를 남김. build.py가 webp로 줄이고 page.html에 위치를 넣어 site/를 만듦. 닉네임 네온은 렌더에 넣지 않고 화면에서 원근 맞춰 덮음(meta sign).
