# Changelog

이 프로젝트의 주요 변경 사항을 기록한다. 형식은 [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/)를 따르고,
버전은 [Semantic Versioning](https://semver.org/lang/ko/)을 따른다.

## [Unreleased]

## [0.4.19] - 2026-12-02

### Added
- M4: Next-steps 생성 fork와 band 할 일 표시를 켜고 끄는 `/tk-next [on|off]` 명령을 추가했다(전역 `g/m4/next`, 기본 켜짐; PR 배지·코치·M7 인수인계는 영향 없음).

### Changed
- M4: band에서 할 일 텍스트를 눌러 제출하면(drop·거부되지 않으면) 해당 할 일을 완료(`isDone: true`)로 표시해 저장하고, 만든 지 24시간이 지난 미완료 할 일은 복원·저장·fork 프롬프트 시 정리한다(완료 항목은 유지; 근거: 2026-12-02 로컬 store 72개 프로젝트 944개 중 완료 0개).
- `tools/e2e`: `handoff` 시나리오의 저장 toast 판정을 화면 문자열 대신 debug 로그(`$.ui.toast`)로 바꿔, toast 상자 줄바꿈 때문에 toast가 떴는데도 실패하던 오탐을 없앴다.
- 문서: Claude Pro 개인 계정에서는 엔진 제약 1번(`classic.*` bypass)이 생기지 않는다는 실측(2026-11-18, 로컬 2.1.327, 1회)을 `docs/engine-constraints.md`·`tools/e2e/README.md`에 적었다. `probe_classic`은 Team·Enterprise 로그인에서 돌린다.

## [0.4.18] - 2026-11-18

### Added
- M7: 새 대화(새 세션·/clear 뒤) 첫 프롬프트에 24시간 이내의 최신 인수인계 문서를 한 번 자동으로 첨부한다(문서당 1회, /tk-handoff auto on|off, 기본 켜짐). 첨부할 프롬프트는 M4 코치가 판정하지 않고, 자동 첨부가 켜져 있으면 세션 시작 안내 toast를 첫 프롬프트로 미루고, 첨부하면 첨부 알림을, 붙이지 않으면 기존 `/tk-handoff load` 안내를 1회 띄운다. 이번 대화보다 늦게 만든 문서(다른 진행 중 세션)와 이어 가는 대화(`--resume`)에는 붙이지 않는다.
- CI: 매주 Claude Code 새 버전을 확인해 그 버전으로 validate·test·probe를 돌리고 결과를 `engine-watch` 이슈로 남기는 워크플로를 추가했다(고정 버전은 자동으로 올리지 않는다).

## [0.4.17] - 2026-11-18

### Fixed
- `tests/*`: 훅 테스트 126건의 시간 제한을 15초로 올려, 동시 실행 부하에서 킷 기본 5초를 넘겨 실패하던 문제를 막았다.

## [0.4.16] - 2026-11-18

### Changed
- CI와 `tools/ci-local.mjs`의 고정 Claude Code 버전을 2.1.326에서 2.1.327로 올렸다(로컬 2.1.327에서 validate·test 211건·probe_catch·probe_clear_state 통과).

### Fixed
- M4: 다른 모듈이 맥락을 붙일 프롬프트(M7 `/tk-handoff load` 대기, M3 `/edit` 대상 지정, M2 콘솔 에러 첨부 예정)는 프롬프트 코치가 판정하지 않는다. `/tk-handoff load` 뒤 "이어서 진행해."가 모호하다는 질문에 막혀 첨부 문서로 이어 가지 못하던 문제다(2.1.327 실세션 확인).
- M4: "이어서", "이어서 진행해" 같은 확정 응답은 코치가 묻지 않는다.

## [0.4.15] - 2026-11-18

### Changed
- M7: `/tk-handoff load`가 다음 프롬프트에 붙이는 인수인계 문서 앞에 출처(파일 경로) 안내를 넣고 동적 길이 코드 펜스로 감싸, 모델이 사용자의 작업 메모임을 구분하게 했다(M2와 같은 방식).

## [0.4.14] - 2026-11-18

### Added
- `plugin.json`에 `engines["claude-code"]: ">=2.1.323"`을 추가했다. 2.1.323 이상 엔진은 범위 밖이면 설치·업데이트·로드하지 않고, 2.1.322 이하는 이 키를 읽지 않는다. 하한인 2.1.323에서도 validate·test 206건·probe_catch·probe_clear_state가 통과했다.

### Changed
- CI와 `tools/ci-local.mjs`의 고정 Claude Code 버전을 2.1.296에서 2.1.326으로 올렸다(로컬 2.1.326에서 validate·test 206건·probe_catch·probe_clear_state 통과).
- M2·M4: deprecated된 `Text`의 `bold`를 같은 굵기인 `weight="semibold"`로 바꿨다.

### Fixed
- `tests/m6-panel.test.tsx`: 2.1.323부터 `claude plugin validate`가 하는 타입 검사에서 `agent.list` 스텁 값이 `AgentInfo`와 맞지 않는다는 경고(TS2322)를 없앴다.

## [0.4.13] - 2026-11-14

### Fixed
- M3: 계획서 범위 가드(`planDeny`)가 `git check-ignore`로 무시되는 파일을 막지 않도록 고쳤다(추적 중인 파일은 계속 막는다).
- M3: 계획서 범위 밖 거부 사유(`edit.deny.plan`)가 계획과 무관한 파일이면 계획서를 고치지 말고 사용자에게 범위를 넓힐지 먼저 확인하라고 안내하도록 바꿨다.

## [0.4.12] - 2026-11-13

### Security
- M2·M3: 브라우저 콘솔 에러와 DOM `computed style`을 프롬프트에 붙일 때 페이지 출력이 지시로 해석되지 않도록 안내 문구와 동적 길이 코드 펜스(`fenceFor`)로 감싸고 길이를 제한한다(에러 500자·스타일 값 200자).
- M4: Next-steps 제출이 사용자 발화(`asUser: true`)로 위장되지 않게 플러그인 메시지로 보내고, 제안 문구의 제어문자를 공백으로 치환한다.
- M7: 인수인계 파일 경로가 현재 프로젝트 `.claude/takgon/handoff/*.md` 안인지 검증(`..` 순회 차단)해, store에 프로젝트 밖 경로가 있어도 복원·안내·첨부를 거부한다.
- `tools/capture-add-failure.ps1`: `-BaseDir`의 `~/.claude` 하위 검사를 대소문자 무관 비교로 바꾸고, `CLAUDE_CONFIG_DIR` 환경변수가 지정된 경우 그 아래 경로도 거부한다.

### Fixed
- M4·M6: 할 일·핀을 바꿀 때 `$.store`에서 최신 목록을 읽어 갱신한 뒤 state를 맞추도록 바꿔, 다른 세션에서 추가한 항목이 유실되던 문제를 고쳤다.
- M3: `/edit <경로>:<시작>-<끝>`으로 지정한 파일이 이후 수정되면 다음 프롬프트에 최신 파일 발췌를 다시 읽어 붙인다.
- M3: `judgeEdit`에서 `old_string`이 끝 줄바꿈(`\n`)을 포함할 때 끝 행이 한 줄 더 잡혀 범위 밖으로 거부되던 문제를 고쳤다.
- M7: 컨텍스트 임계치 자동 인수인계가 실패하면 포기하지 않고 다음 답변 턴에 최대 3회까지 재시도한다.
- M5: `gh`/`glab` 실행이 시간 초과로 거부되면 미설치 toast 대신 조용히 숨기고, `glab` 오류 문구에 포함된 `401`만으로 인증 실패로 오인하던 문제를 고쳤다(타이머 콜백 거부도 삼킨다).
- M2·M3·M4·M5·M6: `session.start`의 `next` 전 초기화와 `ensureRestored`를 예외 격리해, 한 모듈의 실패가 같은 플러그인의 뒤쪽 훅을 건너뛰게 하던 문제를 고쳤다.
- M8: 다이어그램 캐시(`.svg`·`.png`)를 재사용하기 전에 `.mmd` 원본이 현재 코드와 같은지 비교해, 다르면 `mmdc`를 다시 실행한다.
- `tools/headless.mjs`: 스크린샷 저장 뒤 출력 폴더(`--out`을 준 경우만)에서 이 스크립트가 만든 타임스탬프 이름의 `.png`를 최근 80개(40쌍)만 남기고 정리한다. 이번 실행의 파일은 지우지 않는다.
- M3: Playwright 미설치 안내 문구(`edit.playwrightMissing`)를 M2와 같이 `takgon-mods` 폴더 내 로컬 설치(`npm install && npx playwright install chromium`, 전역 설치 미인식) 안내로 맞췄다.

### Changed
- `tools/e2e/harness.py`: `StoreGuard`가 store를 읽고 쓰는 사이에 파일이 바뀌면 최대 3회 다시 읽어 동시 변경을 보존한다.
- CI(`.github/workflows/ci.yml`, `probe-classic-experiment.yml`)의 GitHub Actions(`checkout`, `setup-node`, `setup-python`)를 커밋 SHA로 고정했다.
- `tests/m4-composer.test.tsx`: 2.1.323 테스트 킷이 테스트의 `ui.render` 훅을 별도 부분으로 나란히 두고 `update`가 버전 비교 재시도를 해 고정 `state.get` 스텁과 충돌하던 점을 반영해 배지 테스트를 고쳤다.

## [0.4.11] - 2026-11-10

### Added
- M3: ai-global-pipeline 계획서 범위 가드. 계획서(`.git/ai-task.md`)의 `# 브랜치`가 현재 브랜치와 같으면 `# 변경 대상 파일` 밖 저장소 파일의 Edit·Write를 거부한다. `/edit`(인자 없이)에 가드 상태를 표시한다.
- M6: 패널 `gate` 탭(`/panel gate`, 6번). Claude·agy·Codex 게이트 차단 로그 최근 50건과 동기화 테스트 결과를 보여 주고, 새 동기화 실패는 이벤트마다 한 번 toast로 알린다.

### Fixed
- M2: Windows에서 "외부 브라우저로 열기"가 `cmd /c start`를 거쳐 URL의 `&`·`|`·`^`가 명령으로 실행될 수 있던 문제를 고쳤다. `rundll32 url.dll,FileProtocolHandler`로 열고, http(s)가 아닌 URL은 열지 않는다.
- 코어·M5·M7: 세션 시작 때 store 읽기가 실패하면 `session.start` 훅이 실패해 `/mods`를 포함한 모든 모듈의 명령 등록과 PR 폴링이 빠지고, 복원 표시가 남아 다음 프롬프트에서도 복원하지 않던 문제를 고쳤다. 이제 기본 언어로 등록을 이어 가고, 복원 표시를 되돌려 다음 프롬프트·명령에서 다시 시도한다.
- M2: Bash 출력의 `http://localhost:3000@evil.example/`처럼 userinfo로 실제 호스트를 숨긴 URL이 로컬 개발 서버로 감지되던 문제를 고쳤다(URL을 파싱해 호스트가 로컬이고 userinfo가 없을 때만 인정). URL 뒤에 붙은 `).`·`,` 같은 문장부호도 URL에서 뺀다.
- M8: `mmdc`를 `cmd /c`로 재시도할 때 Windows가 아니거나 경로에 `& | ^ % < > "`가 있으면 재시도하지 않는다.
- M8: 미리 렌더 중에 끝난 다음 턴의 다이어그램이 영영 렌더되지 않던 문제를 고쳤다. 렌더 중 도착한 가장 최근 답변을 보류했다가 앞 렌더가 끝나면 이어서 렌더한다.
- M8: 다이어그램 미리 렌더를 타이머로 떼어 내 턴 마무리를 붙잡지 않게 하고, 한 번에 하나만 돌게 했다.
- M6: 핀 텍스트를 2,000자로 제한한다(긴 응답을 `/pin`하면 공유 store 4 MiB 상한을 채울 수 있었다). 저장된 긴 핀도 복원할 때 자른다.
- M4·M6: 할 일·핀을 바꿀 때 읽기와 쓰기 사이에 다른 변경이 끼어 유실되던 문제를 고쳤다(atom 안에서 계산한 결과를 store에 쓴다).
- M4: Next-steps fork가 멈추면 이후로 영영 돌지 않던 문제를 고쳤다(5분 지나면 멈춘 것으로 보고 다시 시작).
- M5: PR/MR 갱신이 겹쳐 돌 때(60초 폴링·턴 종료·복원) 진행 중이면 건너뛰어, git·gh·glab 프로세스가 동시에 뜨고 늦게 끝난 옛 결과가 새 결과를 덮던 문제를 고쳤다.
- M5: 연동 모듈을 끄면 마지막 PR 배지가 프롬프트 위 band에 남던 문제를 고쳤다.
- `/mods panel constructor`처럼 `Object.prototype` 속성 이름을 on/off로 받아 모듈이 켜짐으로 처리되던 문제를 고쳤다. 이제 사용법을 보여 준다.
- M2·M6·M8: 목록으로 그리는 요소에 빠졌던 key를 붙였다. M6는 사용량 경고마다 store를 읽던 것을 state 값으로 대체했다.
- M2: headless 실행이 시간 초과로 거부돼도 "node 없음"으로 안내하던 것을 고쳤다. 엔진이 시작 실패와 시간 초과를 같은 거부로 알리므로 걸린 시간으로 가른다(제한 시간의 90% 이상이면 headless 실패).
- M7: 자동 생성과 `/tk-handoff`가 겹쳐 인수인계 파일이 둘 생기던 문제를 고쳤다(이미 만드는 중이면 안내만 하고, 5분 넘게 끝나지 않으면 멈춘 것으로 본다).
- M3: 큰 파일에서 `replace_all` 매치가 많을 때 범위 판정이 매치마다 처음부터 줄 수를 세던 것을 이어서 세도록 고쳤다.
- `tools/headless.mjs`: 응답을 받지 못한 경우(`status` 0)를 `ok: true`로 내던 것을 `false`로 고쳤다.

### Changed
- M5: GitLab 판별 기준을 바꿨다. 원격 호스트 이름에 `gitlab`이 들어 있을 때만 `glab`으로 MR을 조회한다. `gitlab`이 없는 사내 호스트, Bitbucket, Azure DevOps 등은 배지를 숨긴다(이전에는 github.com이 아니면 전부 GitLab으로 봤다). 원격 URL의 경로·사용자 정보에 든 이름은 호스트로 보지 않는다.
- M4·M6: 할 일 목록 검증(`toTasks`)과 터미널 폭 맞춤(`fit`)을 `src/shared/`로 합쳤다. 같은 store 키를 읽는데 M4는 형식이 틀린 항목을 버리고 M6는 보정하던 차이를 없애, id·text가 문자열인 항목은 항상 보존한다(이전에 M4가 버리던 일부 항목이 이제 남을 수 있다). M4 띠의 줄임 표시도 M6와 같은 규칙(공백 압축, 이모지 2칸)을 쓴다.
- M2·M3: headless 출력 해석을 `src/shared/headless.ts`로 합치고 M3도 M2의 엄격한 검증을 쓴다(`element`가 있으면 `selector`·`computedStyle`을 확인한다).
- `src/shared/hash.ts`: 키·다이어그램 캐시가 쓰는 FNV-1a를 한 곳으로 합치고 고정 값 테스트로 지킨다(`projectId`가 바뀌면 store 데이터가 사라진 것처럼 보인다). 쓰이지 않던 `PLUGIN` 상수를 지웠다.
- `tools/release.mjs`: 릴리스 커밋에 하드코딩하던 `Co-Authored-By` 줄을 없애고 환경변수 `RELEASE_TRAILER`로 줄 수 있게 했다. `--push`는 `main`이 아니면 파일을 고치기 전에 멈춘다.
- `tools/ci-local.mjs`: CI처럼 store-backup 시험을 PowerShell 7(`pwsh`)로도 돌린다(`pwsh`가 없으면 건너뛰고 요약에 남긴다).

## [0.4.10] - 2026-10-16

### Changed
- README·`tools/store-backup.ps1`: 열린 세션 검사 설명에서 "`node.exe`로 도는 세션은 세지 못한다"는 문장을 바로잡았다. npm으로 설치한 Claude Code(Windows 2.1.301, `node cli-wrapper.cjs`)도 세션은 네이티브 `claude.exe` 자식 프로세스로 돌아 `Get-Process -Name claude`가 세며, 세션을 띄우면 수가 하나 늘고 닫으면 줄었다. 설정 폴더가 다른 세션과 이름이 같은 다른 프로세스도 센다는 점은 그대로다.

## [0.4.9] - 2026-10-16

### Added
- `tools/test-store-backup.ps1`: `store-backup.ps1`을 가짜 설정 폴더에서 시험하는 34개 점검(백업·같은 이름/이름 변경 복원·깨진·배열·문자열 백업·경로 구분자가 든 `-Marketplace`·`installed_plugins.json` 변형·상대 경로·`-WhatIf`). Windows PowerShell 5.1과 PowerShell 7(`-Shell pwsh.exe`)에서 돌고, CI와 `tools/ci-local.mjs`에 연결했다. 실제 Claude Code 세션은 쓰지 않는다.

### Fixed
- `tools/store-backup.ps1`: 독립 리뷰에서 나온 결함을 고쳤다. `-Marketplace`에 경로 구분자가 있으면 store 폴더 밖에 쓰던 문제(이름 검증 추가), `installed_plugins.json`이 비었거나 `plugins`가 `null`·`{}`일 때 예외로 끝나던 문제, 둘 이상의 마켓플레이스에 설치돼 있으면 조용히 첫 항목을 고르던 문제(중단하고 `-Marketplace` 요구), 배열·문자열 JSON을 정상 store로 보던 문제, 상대 `-ConfigDir`·`-BackupDir`을 PowerShell 현재 위치가 아닌 프로세스 cwd로 풀던 문제, 비어 있거나 실패한 최신 백업 폴더 때문에 이전 백업으로 넘어가지 못하던 문제, 열린 세션이 있으면 `-WhatIf` 미리 보기도 막히던 문제. 덮어쓴 결과가 백업과 다르면 보관한 이전 파일로 되돌린다.

### Changed
- README: `store-backup.ps1`을 임시 `CLAUDE_CONFIG_DIR`의 실제 Claude Code 세션으로 확인한 결과를 반영했다(백업 → 변경 → 복원으로 `/pin list`가 되돌아옴, 마켓플레이스 이름 변경 뒤 새 파일명으로 복원). `Backup`의 경고 문구도 실제 검사 범위(이름이 `claude`인 프로세스)에 맞췄다.
- README: store 백업·복원 절의 안내를 실제 동작에 맞췄다. 열린 세션 검사는 세션 수가 아니라 `claude`라는 이름의 프로세스를 세며(설정 폴더가 다른 세션도 세고 `node.exe`로 도는 세션은 못 센다), 스크립트가 v0.4.8부터 설치본에 들어 있고, 스크립트 백업 폴더 이름은 `yyyyMMdd-HHmmss`다. EPERM 절에 이후 관찰(약 61회 중 6회, 통제 실험 126회·감시 97회 0건)을 더했다.

## [0.4.8] - 2026-10-16

### Changed
- README: EPERM 관찰을 부하 통제 실험 결과로 갱신(CPU·디스크 부하와 새 스크립트 직후 실행 모두 재현 실패). 증거 파일의 프로세스별 CPU(WMI)는 코어 수를 넘는 값이 나올 수 있어 순위로만 읽도록 적었다.

### Added
- `tools/store-backup.ps1`: store 파일 `List`·`Backup`·`Restore` 스크립트. 마켓플레이스 이름에서 파일명(해시)을 계산해 같은 이름이면 덮어쓰고 이름이 바뀌었으면 새 파일명으로 복원한다. 복원 전 현재 파일을 `before-restore-*`로 남기고, 깨진·4 MiB 초과·모호한 백업과 열린 세션이 있을 때 멈추며 `-WhatIf`를 지원한다. PowerShell 5.1·7에서 가짜 설정 폴더로 20개 시나리오를 확인했다.
- `tools/capture-add-failure.ps1`: `marketplace add` 간헐 실패(EPERM)의 정황 증거(에러 전문, 폴더 상태, 후보 프로세스, CPU, 파일 점유)를 남기는 스크립트. `-LogCsv`·`-Label`로 성공한 실행을 포함한 모든 실행의 소요시간과 시스템 CPU·디스크 평균(성능 카운터)을 CSV로 기록하고, 실패를 `eperm`/`network`/`other`로 분류한다. README EPERM 절에 사용법을 안내한다.
- `tools/release.mjs --check-tags`: 태그 `vX.Y.Z`마다 그 커밋의 `plugin.json`·CHANGELOG 최상단 버전이 `X.Y.Z`인지, 현재 버전의 태그가 있고 HEAD의 조상인지 검사한다. CI(`Check release tags` 단계, checkout `fetch-depth: 0`)와 `tools/ci-local.mjs`에 넣어 태그 누락·불일치를 막는다.

## [0.4.7] - 2026-10-14

### Added
- `tools/release.mjs`: `--commit`·`--push` 때 릴리스 커밋에 주석 태그 `vx.y.z`를 만들고 `--push`가 커밋과 함께 태그를 올린다(`git push --follow-tags`). 같은 태그가 이미 있으면 파일을 바꾸기 전에 중단한다. 0.4.2~0.4.6 태그는 소급해서 달았다.

### Changed
- README: EPERM 절의 분리 후 실패 수치를 101회 중 3회(이후 91회는 0건)로 갱신하고, install 성공 표현을 확인한 횟수(17회)로 정확히 고쳤다.

## [0.4.6] - 2026-10-13

### Changed
- README: store 백업·복원 절차를 임시 환경의 실제 세션으로 검증하고 결과를 반영(같은 이름 재설치 시 데이터 유지, 파일 손실 후 백업 복사로 복원, 이름 변경 시 새 파일명으로 복사해 복원). 주의 박스를 줄이고 근거는 백업·복원 절로 옮겼다.
- README: EPERM 절을 실측 수치로 갱신. 옛 방식 13회 중 12회 실패, 마켓플레이스 분리 후에도 19회 중 3회 실패하며 완전히 사라지지는 않았다.

## [0.4.5] - 2026-10-13

### Changed
- README: `plugin update`의 `Host key verification failed` 대처법을 임시 `known_hosts`로 검증해 보강. 호스트 키 등록(`ssh -T git@github.com`)은 지문 확인 후 `yes`로 등록되지만 GitHub SSH 키가 없는 PC에서는 다음 오류(`Permission denied (publickey)`)가 나므로 그런 PC는 HTTPS 환경변수 방법을 쓰도록 구분했고, PowerShell 환경변수 문법의 확인 범위를 명시했다.
- README·`docs/engine-constraints.md`: 마켓플레이스 이름이 바뀌면 store 파일이 갈라진다는 내용을 추정에서 실측으로 바꿈. 임시 환경에서 대화형 세션을 돌려, 이름만 `takgon-alt`로 바꾸면 모듈 설정이 초기값으로 돌아가고 새 파일이 생기며 기존 파일은 유지됨을 확인했다. `marketplace remove` 뒤에 엔진이 만든 실제 파일이 남는 것도 같이 확인했다.

## [0.4.4] - 2026-10-13

### Added
- README: `plugin update`가 `Host key verification failed`로 실패할 때의 대처법. `marketplace update`는 성공하는데 플러그인을 SSH로 클론하다 `known_hosts`에 `github.com` 키가 없어 실패하는 경우로, 이번 한 번만 HTTPS로 받는 환경변수(`GIT_CONFIG_*`)와 호스트 키를 등록하는 방법을 안내한다.
- README 개발 섹션: `tools/ci-local.mjs` 실행 방법과 옵션.

### Changed
- README: store 주의 박스 제목을 완화하고(이름을 바꾸거나 파일을 직접 만질 때 백업), `uninstall`·`marketplace remove` 후 store 유지 확인이 센티널 파일로 CLI 동작만 본 것이라는 한계를 명시.

## [0.4.3] - 2026-10-13

### Changed
- 설치용 마켓플레이스를 파일 1개짜리 별도 저장소 `astromelon/takgon-marketplace`로 분리하고 README 설치 안내를 바꿈. Windows에서 `marketplace add`가 EPERM rename으로 실패하던 문제(#1)를 피하기 위한 것이다. 마켓플레이스 이름 `takgon`은 그대로라 기존 설치도 동작한다. 이 저장소의 `.claude-plugin/marketplace.json`은 개발용 로컬 소스를 위해 유지한다.

### Added
- README: Windows에서 `marketplace add`가 EPERM rename으로 실패할 때의 대처법(재시도, 로컬 디렉터리 소스 등록).
- README: 마켓플레이스 전환 전 store 백업·복원 절차와 주의 문구. store 파일명 해시가 `sha256("<플러그인>@<마켓플레이스 이름>")` 앞 12자리라 마켓플레이스 이름이 같으면 소스를 바꿔도 같은 파일을 쓰며, `uninstall`·`marketplace remove`·소스 전환 뒤에도 파일이 유지됨을 임시 환경에서 확인했다.
- `docs/engine-constraints.md`: store 파일명 해시 규칙과 전환 후 유지 실측을 "기타 관찰"에 기록.
- `tools/ci-local.mjs`: CI와 같은 순서로 릴리스 버전 검사·validate·test·e2e 하네스·probe를 한 번에 돌리는 스크립트. `--keep-going`, `--install-deps`, `--tsc` 지원.

## [0.4.2] - 2026-10-13

### Added
- `tools/release.mjs`: `plugin.json` 버전 올림과 CHANGELOG `[Unreleased]` 정리, 커밋·push를 자동화. `--check`는 두 버전의 일치를 검사하며 CI에서 실행한다.
- README: 업데이트(marketplace update → plugin update) 방법과 새 버전 배포 절차.

### Changed
- README: 저장소가 public으로 바뀐 것을 반영해 설치 시 `gh auth login` 선행 안내를 제거.
- CI: 임시 진단(`probe_classic` 비차단 실행, debug 로그 artifact 업로드)으로 원인을 확정한 뒤 해당 단계를 제거. `cc-plugin-sec-default`가 로그인 없는 CI 러너에서는 놓이지 않아 `classic.*` 훅 bypass가 재현되지 않는다(`not seated: no managed settings and not a Team or Enterprise organization`).
- `tools/e2e/README.md`: `probe_classic`을 CI 제외·로컬 전용으로 표시.
- `docs/engine-constraints.md` 1번: CI 러너에서 bypass가 재현되지 않는 CI 러너에서 bypass가 재현되지 않는 원인을 CI debug 로그로 확인한 사실로 기록(`cc-plugin-sec-default`는 Team·Enterprise 조직이나 managed settings가 있을 때만 맨 바깥에 놓임).

## [0.4.1] - 2026-10-12

문서·줄바꿈 정리 릴리스. 동작 변경은 없다.

### Changed
- `tools/e2e` 화면 판정을 가상 터미널(pyte) 재구성 방식으로 변경. TUI 차분 렌더 때문에 원시 출력에서 빠지던 줄(예: `/issue` 검색 결과 제목·첫 행)도 판정된다. `linear_issue` 판정을 원래의 엄격한 형태로 되돌림.
- `tools/e2e` 시나리오 `mods_status`: 거부 toast 판정을 사유 문구 전체(`it is the user's /browse`)로 엄격하게 변경.
- `SPEC.md` 런타임 제약·저장소 규칙 절의 `classic.SessionStart` 복원 안내를 실측(엔진 제약 1·2번: user 플러그인의 `classic.*` 훅 bypass, `/clear` 뒤 각 모듈 첫 훅에서 `$.store` 지연 복원)에 맞게 수정.
- CI(`.github/workflows/ci.yml`)의 e2e probe 단계에서 `probe_classic` 제외(`probe_catch`, `probe_clear_state`만 실행). CI 러너에서는 `classic.*` 훅 bypass가 재현되지 않아 실패한다(같은 2.1.296의 로컬 실행은 통과). 제약 1번 감시는 로컬에서 `python tools/e2e/run.py probe_classic`으로 한다.
- `SPEC.md` 공통 절의 꺼진 모듈 동작을 실제 코드에 맞게 수정: 타이머는 cancel하지 않고 콜백에서 on/off를 확인해 건너뛰며, 꺼진 모듈의 명령은 `next(e)` 대신 "꺼짐" 안내로 답한다.
- `docs/engine-constraints.md` 1번: CI 러너(`windows-latest`, Claude Code 2.1.296)에서는 `classic.*` 훅 bypass가 재현되지 않고 로컬에서는 재현된다는 관찰 기록(원인은 미확인).

### Added
- GitHub Actions CI(`.github/workflows/ci.yml`): `tools/e2e` 하네스 단위 테스트 및 probe 시나리오 3개(`probe_classic`, `probe_catch`, `probe_clear_state`) 실행 단계 추가.
- `tools/e2e/test_harness.py`: 하네스의 가상 터미널(pyte) 화면 재구성·dirty 줄 수집 및 비표준 CSI(kitty 등) 필터에 대한 단위 테스트 추가.
- `tools/e2e` 시나리오 `linear_issue`: 실제 Linear API로 `/issue` 검색·연결·중복 연결·해제 확인. 하네스가 새 셸을 열지 않아도 사용자 환경변수를 레지스트리에서 읽어 하위 세션에 넘긴다(`user_env`).
- `CLAUDE.md`: Claude Code용 작업 안내 추가 — 개발·검증 명령(validate·test·tsc·`tools/e2e`), `src/index.ts` 단일 진입점과 모듈 폴더 구조, 엔진 제약에서 나온 코딩 규칙, `$.store` 키 규칙(`p/{projectId}/…`·`g/…`), 테스트 규약.
- `.gitattributes`: 텍스트 파일 줄바꿈을 저장소·작업 트리 모두 LF로 통일(`* text=auto eol=lf`). `core.autocrlf` 설정과 무관하게 동작하며, 이미 저장소의 파일은 모두 LF라 재정규화는 없다.

## [0.4.0] - 2026-10-12

`/mods`에 명령 등록 상태를 보여 주고, CI와 실제 세션 E2E 하네스를 갖추고, 실측한 엔진 제약을 업스트림 이슈로 올린다.

### Added
- **core**: `/mods` 목록의 모듈 줄마다 명령 등록 결과 표시(`/panel ✓`, `/browse ✗ (사유)`, 결과 없으면 `?`). 결과는 프로젝트 store `p/{pid}/core/commands`에도 남겨 `/clear` 뒤에도 보인다.
- GitHub Actions CI(`.github/workflows/ci.yml`): push·PR마다 Windows에서 `claude plugin validate`·`claude plugin test` 실행(Claude Code 2.1.296 고정).
  테스트가 Windows 절대 경로(`C:/proj`)를 가정해 Linux에서는 실패하므로 Windows만 돌린다.
- `tools/e2e`: 실제 대화형 세션을 의사 터미널로 띄워 확인하는 E2E 하네스와 시나리오 11개(모델 미사용 6개 기본 실행), 엔진 제약 1·2·3번 감시용 probe 플러그인(`probe_classic`·`probe_clear_state`·`probe_catch`).
- `README.md`: 모듈·명령 표, `/mods` 등록 상태 표시와 `/panel`·`/tk-handoff` 임계치 사용법, 설치(private 저장소 `astromelon/takgon-mods`), 선택 의존성 준비 방법.
- `docs/engine-constraints.md` 7번: 테스트 킷에서 엔진 거부는 `{ deny }`로 답해야 한다는 규약. (`c2c6c99`)
- 업스트림 이슈(초안은 `docs/issues/`):
  - anthropics/claude-code#101453 — 3번: `.catch` 뒤 같은 플러그인 훅 건너뜀
  - anthropics/claude-code#101450 — 4번: matcher 없는 등록 1개 제한 문서화
  - anthropics/claude-code#101451 — 5번: `$`·atom import 제한 문서화
  - anthropics/claude-code#101446 — 6번: `$.model.fork` 시간 상한
  - anthropics/claude-code#101447 — 7번: 테스트 킷 엔진 응답 규약 문서화
  - anthropics/claude-code#101452 — 9번: 스킬 이름 충돌 시 명령 등록 거부
  - mermaid-js/mermaid-cli#1211 — SVG에 쓰인 문자와 겹치는 `@font-face` 조각만 내장

## [0.3.0] - 2026-10-12

임계치 설정과 패널 사용성을 보강하고, 실제 세션에서 명령 등록 거부가 초기화를 연쇄로 막던 문제를 고친다.

### Added
- **M6**: `/panel threshold [1-99]`로 사용량 경고 임계치(컨텍스트·사용 한도, 기본 80%) 설정. 전역 store 키 `g/m6/threshold`. Usage 탭에 현재 임계치 표시.
- **M6**: `/panel <탭>`(pinboard|tasks|agents|usage|handoff)으로 원하는 탭을 바로 열기, 탭 버튼 숫자 단축키 1~5. (`77ce7b0`)
- **M7**: `/tk-handoff threshold [1-99]`로 자동 인수인계 임계치(기본 75%) 설정. 전역 store 키 `g/m7/threshold`. (`ca24cab`)
- `docs/engine-constraints.md`: 실측한 엔진 제약 9건 정리(9번: 스킬 이름 충돌로 인한 초기화 연쇄 실패), `docs/issues/`: claude-code 이슈 초안(4·5번).

### Changed
- **M7**: 명령 이름을 `/handoff` → `/tk-handoff`로 변경. 사용자 스킬 `~/.claude/skills/handoff`와 이름이 겹쳐 등록이 거부됐다.
- 퍼센트 임계치 해석(1~99 정수)을 `shared/settings`의 `toPercent`·`parsePercent`로 모아 M6·M7이 함께 쓴다.

### Fixed
- **명령 등록 거부가 다른 모듈 초기화를 막던 문제**: M7의 `/handoff` 등록이 사용자 스킬과 겹쳐 거부되면, M7 `session.start` 훅이
  실패해 `.catch`가 답하면서 같은 플러그인의 뒤쪽 초기화(M2 `/browse`, M3 `/edit`, M5 `/issue` 등록)까지 건너뛰어졌다(엔진 제약 3번).
  모든 `$.command.register`를 실패해도 넘어가게 하고, 회귀 테스트(`tests/integration.test.tsx`)를 추가했다.
  거부된 명령은 이름과 엔진이 준 사유를 담아 명령마다 세션당 1회 toast로 알린다
  (예: `/browse 명령을 등록하지 못했습니다(it is the user's /browse)`).
- **M2**: playwright 미설치 안내가 전역 설치(`npm i -g`)를 권했지만 headless 스크립트는 전역 모듈을 찾지 못한다. 플러그인 폴더 설치로 안내.
- `plugin.json`·`marketplace.json`에 author·description을 채워 validate 경고 제거. (`0cc5c6f`)

## [0.2.0] - 2026-10-12

0.1.0을 실제 세션에 설치해 점검하면서 드러난 엔진 동작 차이를 바로잡고, GitLab을 지원한다.

### Added
- **M5**: GitLab MR 조회. `origin` 원격이 github.com이면 `gh`, 그 밖(gitlab.com·사내 셀프호스팅)이면 `glab`을 쓴다.
  `glab mr view -F json`으로 MR·파이프라인을, 승인 API로 리뷰 상태를 읽어 band에 `MR !n` 배지를 표시한다.
  glab 미설치·미인증은 원인별 toast 1회, MR 없음은 조용히 숨긴다. (`42909f0`)
- **M6**: Agents 탭이 서브에이전트 실패(`failed`·`killed`)도 기록한다. (`208de6f`)
- `tools/headless.mjs`용 playwright 로컬 의존성(`package.json`). 전역 설치는 ESM이 찾지 못한다. (`d06cf5a`)

### Changed
- **M6**: 서브에이전트 기록을 `classic.SubagentStart/Stop`에서 `agent.spawn` + `$.agent.list()`로 바꿨다. (`208de6f`)
- **M4·M7**: Next-steps·자동 인수인계의 `$.model.fork`를 `$.clock.after`로 떼어 `turn.complete`를 붙잡지 않는다.
  fork에는 시간 상한을 줄 수 없어서다. 한 번에 하나만 돈다. (`208de6f`)
- `PrStatus`에 `provider`(`github` | `gitlab`) 필드를 추가했다(선택, 없으면 github). (`42909f0`)

### Fixed
- **`/clear`·`/resume` 뒤 상태 유실**: `/clear`는 `$.state`를 전부 비우고 `session.start`를 다시 보내지 않는다(실측).
  `restored` state에 복원한 모듈을 기록하고, 비어 있으면 각 모듈이 첫 프롬프트·명령 때 store에서 다시 채운다.
  모듈 설정·언어·핀·할 일·연결 이슈·인수인계 안내가 복원된다(대화형 세션에서 확인). (`208de6f`)
- **`classic.*` 훅이 동작하지 않음**: 내장 보안 플러그인이 user 플러그인의 `classic.*` 훅을 건너뛰게 한다(debug 로그 확인).
  해당 훅을 모두 제거했다. (`208de6f`)
- **M8**: desktop에서 다이어그램이 늘 원본 코드로 보이던 문제. mermaid-cli가 SVG에 넣는 내장 폰트(약 167KB)를
  표시할 때만 빼서 131,072자 한도 안에 든다(예: 197,069자 → 29,999자). 저장 파일은 원본 그대로다. (`b07f40b`)
- 복원 실패가 같은 이벤트의 다른 모듈 훅(명령 처리 등)을 건너뛰게 하던 문제. 훅 안에서 예외를 처리한다. (`208de6f`)

### Removed
- 엔진이 생성하는 `tsconfig.json`을 git 추적에서 뺐다. (`62ae794`)

## [0.1.0] - 2026-10-12

첫 버전. 8개 모듈과 공통 코어.

### Added
- **core**: 단일 진입점, `/mods`(모듈 목록·on/off·`lang ko|en`), store 네임스페이스(`g/…`, `p/{프로젝트 해시}/…`). (`8c431df`, `05fa3c6`)
- **M1 i18n**: Spinner·TurnDuration·ToolProgress·PromptHint·SessionMode 한국어화. (`0b5fb33`)
- **M5 연동**: `gh`로 현재 브랜치 PR 상태 폴링(60초, 턴 완료 시 1회), Linear 이슈 검색·연결·상태 변경(`/issue`). (`c410303`)
- **M4 Composer Bar**: 프롬프트 위 band에 PR 배지와 다음 작업 후보, 모호한 요청을 다듬어 고르게 하는 프롬프트 코치(`/coach`). (`ed0b598`)
- **M6 작업 패널**: `/panel` pane(핀·할 일·에이전트·사용량·인수인계 탭), `/pin`. 컨텍스트·사용 한도 80% toast. (`63870ad`)
- **M7 자동 인수인계**: 컨텍스트 75%에서 세션당 1회 또는 `/handoff`로 작성, `/handoff load`로 다음 프롬프트에 첨부. (`c09dc42`)
- **M8 다이어그램**: 응답의 mermaid 블록을 `mmdc`로 미리 렌더해 desktop은 SVG, terminal은 PNG로 표시. (`af97317`)
- **M3 선택 영역 수정**: `/edit`로 파일 범위·선택·DOM 대상 지정, 범위 밖 Edit·Write 차단. (`23b2c2a`)
- **M2 브라우저**: Bash 출력의 localhost URL 감지, `/browse`로 스크린샷·콘솔 에러 수집과 프롬프트 첨부. (`22eab76`)

### Fixed
- 코치 판정 실패가 다른 모듈의 프롬프트 context 첨부를 막던 문제. (`55aaa64`)
