# SNS 넘기는 카드 틀
kbj.html(김부장 8관왕, 2027-01-01)이 본보기. 빈 작업 폴더에 kbj.html을 s.html로, render.js를 r.js로 복사하고, PretendardVariable.woff2(npm pretendard)와 사진 파일(so.png, choi.png, yoon.png 자리)을 넣은 뒤 `node r.js`. 카드마다 #s1~#s5, 결과는 k1.jpg~k5.jpg(1080x1350).
render.js 안의 주소 file:///tmp/sns/s.html은 작업 폴더에 맞게 고침. 완성본은 brand/sns/에 새 이름으로 넣고(같은 이름을 덮어쓰면 옛 그림이 남을 수 있음) 배포한 뒤 sns_post.images에 `brand/sns/이름.jpg`.
