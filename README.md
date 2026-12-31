# HRA 20기 겨울캠프 우리 조 사이트

https://rhombusbork.github.io/hra_winter_camp/ (`#todo`를 붙이면 할 일, `#plan`을 붙이면 과제 계획부터 열림)

- 조원 할 일: `private/members.json`을 고치고 `node tools/encrypt.mjs`를 돌린 뒤 커밋한다. `private/`는 올리지 않는다. 조원 이름을 다른 파일이나 커밋 메시지에 적지 않는다.
- 할 일 번호(`id`)는 `encrypt.mjs`가 붙인다. 체크와 파일이 이 번호에 달리니 바꾸지 않는다. 필요 없어진 할 일도 `members.json`에서 지우지 말고 사이트의 「회의 정리」로 옮긴다(지우면 아카이브에서도 사라진다).
- 체크, 낸 파일, 아카이브: 구글 Apps Script(`tools/apps-script.gs`)가 시트의 「기록」에 한 줄씩 쌓고, 파일은 드라이브 `folder`의 「할 일」 폴더에 둔다. 기록은 더하기만 하므로 언제든 되돌릴 수 있다. GitHub에는 사이트 코드의 기록만 남는다.
- 저장소 연결: 새 구글 시트 > 확장 프로그램 > Apps Script에 `private/apps-script.gs`를 붙여넣고 `처음설정`을 실행해 승인한 뒤(드라이브 폴더도 링크로는 보기만 되게 바뀐다), 웹 앱(실행: 나, 액세스: 모든 사용자)으로 배포한다. 나온 `/exec` 주소를 `members.json`의 `api`에 적고 암호화해 올린다. `api`가 비어 있으면 체크는 기기마다 따로 남고 드라이브 폴더 칸이 보인다. `api`, `token`, `folder`는 다른 파일에 적지 않는다.
- Apps Script 코드를 고치면 배포 관리에서 새 버전으로 다시 배포해야 반영된다(주소는 그대로).
- 과제 계획: 마감일은 `docs/classes.js`에서 저절로 나온다. 과제별 계획은 `private/members.json`의 `plan`에 있고 비밀번호를 넣어야 보인다. 원본은 `~/hra/docs/겨울캠프/3조_계획.md`이니 바꿀 때 둘 다 고친다.
- 비밀번호: `private/password.txt`. 바꾸면 모두 다시 입력해야 한다.
- 시간표와 제출 일정: `.github/workflows/sync.yml`이 두 시간마다 조교단 사이트에서 가져온다(`tools/sync.py`, 2/3까지). `docs/classes.js`는 손으로 고치지 않는다. 이메일, 조별 명단, 구글 독스 링크는 빠진다. 조교단 사이트 모양이 달라지면 이전 내용을 그대로 두고 실패로 표시된다.
- 올리기 전에 `git pull --rebase`.
