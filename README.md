# HRA 20기 겨울캠프 우리 조 사이트

https://rhombusbork.github.io/hra_winter_camp/ (`#todo`를 붙이면 할 일부터 열림)

- 조원 할 일: `private/members.json`을 고치고 `node tools/encrypt.mjs`를 돌린 뒤 커밋한다. `private/`는 올리지 않는다. 조원 이름을 다른 파일이나 커밋 메시지에 적지 않는다.
- 우리 조 파일: `private/members.json`의 `folder`에 구글 드라이브 폴더 ID를 적으면 비밀번호 안쪽에 목록이 나온다. ID를 다른 파일에 적지 않는다.
- 비밀번호: `private/password.txt`. 바꾸면 모두 다시 입력해야 한다.
- 시간표와 제출 일정: `.github/workflows/sync.yml`이 두 시간마다 조교단 사이트에서 가져온다(`tools/sync.py`, 2/3까지). `docs/classes.js`는 손으로 고치지 않는다. 이메일, 조별 명단, 구글 독스 링크는 빠진다. 조교단 사이트 모양이 달라지면 이전 내용을 그대로 두고 실패로 표시된다.
- 올리기 전에 `git pull --rebase`.
