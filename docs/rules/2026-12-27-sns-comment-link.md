# SNS 댓글에 다는 배역 링크 (2026-12-27 David 결정: Threads 2주 시험)

남의 캐스팅 글에 공식 계정으로 댓글을 달아 유입하는 시험. 게시는 David이 직접 누르고 프로그램으로 올리지 않는다.

- 링크: `https://castverse.app/?s=sns-th&ro=<배역 id>#<판 id>`. 채널은 sns-th(Threads), sns-x, sns-ig. 초대 코드 없이 그 배역 하나를 고를 수 있다(2026-12-23-one-role-link.md와 같은 화면).
- s가 sns-로 시작하면 "친구가 보낸" 문구 대신 배역을 바로 묻는다(src/live_share2.js slSns).
- 링크는 글이 물은 그 배역의 투표가 열려 있을 때만 단다. 하루 최대 5개, 글 하나에 먼저 다는 댓글은 하나.
- 댓글에는 글쓴이가 먼저 말한 배우 이름만 쓴다(12/27 David. 2026-12-23-sns-approve.md의 "배우 이름을 홍보 글에 쓰지 않는다"의 예외는 이 댓글뿐). 누가 더 낫다고 말하지 않고, 배우 사진과 득표 순위를 붙이지 않는다.
- 측정: ux_events의 share_land, share_result, share_gate. share_land와 share_result의 meta.s가 채널.
