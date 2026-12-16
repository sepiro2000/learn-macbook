# 교차 검증과 학습 경로 (critic)

## 정정 (Corrections)
- Terminal.app의 실제 위치 (kr-curriculum 오류, macos-facts가 맞음): kr-curriculum은 'Apple 문서의 /응용 프로그램/유틸리티 = 실제 경로 /Applications/Utilities'라고 하고 이를 퀴즈 정답으로 쓰자고 제안한다. 하지만 Catalina 이후 Terminal.app은 읽기 전용 시스템 볼륨의 /System/Applications/Utilities/Terminal.app에 있다. Finder는 firmlink로 두 Utilities 폴더를 합쳐서 하나처럼 보여 줄 뿐이다. 새 Mac에서 `ls /Applications/Utilities`를 치면 Apple 기본 유틸리티가 대부분 나오지 않아서, 아이가 '터미널이 없다'며 헷갈린다. 그 퀴즈는 /System/Applications/Utilities를 쓰거나 빼야 한다. (eclecticlight.co Catalina boot volume layout, doublecmd 버그 #2544)
- Claude Code 한글 입력 (claude-code 보고서의 'Korean IME input is supported (fixed in v2.0.68)'은 과장이다): macOS 한글 IME 문제는 2026년 내내 계속 보고되었다. 자모가 분리되고, 조합 중인 글자가 보이지 않고, 한글 모드에서 Ctrl 단축키가 무시되는 등이다. Apple Terminal에서도 v2.1.181 회귀 버그가 보고되었다. 이 문제들을 모은 통합 이슈 #87869는 2026-09-21에 비활성 봇이 'not planned'로 닫았고, 11-22에 잠겼다. 고쳐서 닫힌 것이 아니다. 이슈 본문은 브라우저의 claude.ai/code만 실시간 한글 입력이 제대로 된다고 적고 있다. kr-curriculum의 서술이 맞다. 결론적으로 보호자가 아이의 Mac에서 직접 확인해야 하고, 다른 앱에서 쓴 글을 붙여넣는 우회법을 미리 가르쳐야 한다.
- 실제 터미널 첫 미션 위치 (intl-pedagogy의 '~/Desktop/탐험대' 제안은 틀렸다): Desktop은 다음 네 가지 문제를 한꺼번에 일으킨다. (1) 터미널이 처음 들어갈 때 TCC 권한 팝업이 뜬다. (2) iCloud '데스크탑 및 문서' 동기화나 저장 공간 최적화와 엮인다. (3) 한글 폴더 이름은 NFD로 저장되어 외부로 옮기면 자모가 분리된다. (4) Claude Code는 프로젝트 저장 경로에서 영숫자가 아닌 글자를 모두 '-'로 바꾼다. 네 보고서를 종합한 결론은 하나다. 연습과 프로젝트의 루트를 ~/projects 하나로 정하고 영어 소문자, 숫자, 하이픈만 쓴다. 첫 연습 폴더는 ~/projects/playground로 한다. ~/code, ~/study, ~/playground처럼 보고서마다 다른 이름은 하나로 통일한다.
- 범위 (kr-curriculum의 '1단계 약 34시간 + 2단계 맛보기 + 3단계 심화'는 주어진 시간에 맞지 않는다): 2~3개월 동안 주 5회, 20~30분씩 하면 실제 학습 시간은 약 20~27시간, 50~60회다. 34시간짜리 1단계 하나만으로도 이 예산을 넘는다. 알고리즘, AI 원리, 데이터 표현은 학교 실과 [6실05]와 중1 정보에서 배운다. 그래서 이 사이트에서는 짧게 다루거나 다른 단원 사이에 끼워 넣고, 학교가 다루지 않는 빈틈(파일, 폴더, 경로, 터미널, 웹 파일, AI 짝 프로그래밍)에 시간을 집중해야 한다.
- Caps Lock 한/영 설정 (kr-curriculum과 macos-facts는 '켜야 한다'고만 적었다): 한국어 자판 MacBook은 Sierra 이후 Caps Lock과 한/영 전환이 한 키로 합쳐져 있다. 한국어로 처음 설정한 Mac은 보통 이 기능이 이미 켜져 있다(커뮤니티와 블로그 확인, Apple 공식 기본값 문서는 찾지 못함). 수업 문구는 '켜야 해요'가 아니라 '메뉴 막대의 A/한 표시를 보고, 안 바뀌면 시스템 설정 > 키보드 > 텍스트 입력 > 편집에서 확인해요'로 바꾼다.
- Claude Code 권한 수업의 전제 (kr과 intl은 '권한 승인 이해하기'를 핵심 수업으로 삼지만 현재 기본값과 맞지 않는다): v2.1.283부터 대화형 터미널 세션은 모든 요금제에서 auto 모드로 시작한다. 분류기가 사람 대신 판단하므로 아이는 권한 프롬프트를 거의 보지 못한다. 권한 프롬프트 수업을 하려면 보호자가 ~/.claude/settings.json에 {"permissions":{"defaultMode":"default"}}를 넣거나 `claude --permission-mode manual`로 시작해야 한다. 상태 줄에 '⏸ manual mode on'이 보이면 된다. Shift+Tab 순서는 auto에서 시작해 default, acceptEdits, plan으로 돌며, claude-code 보고서의 설명이 맞다. (code.claude.com/docs/en/permission-modes에서 확인)
- Claude Code 종료 키 (claude-code의 'Ctrl+D 두 번'은 조금 부정확하다): 공식 문서에 따르면 빈 입력에서 Ctrl+D를 한 번 누르면 확인 안내가 나오고, 800ms 안에 한 번 더 누르면 종료된다. 입력에 글자가 있으면 Ctrl+D는 커서 뒤 글자를 지운다. 아이에게는 `/exit`(별칭 `/quit`)를 대표 종료 방법으로 가르친다.
- CSTA 2026 표준 코드 (intl-pedagogy): 2026 CSTA PK–12 표준이 2026년 여름에 나왔다는 사실은 확인했다(DOI 10.1145/3820482). 하지만 MS-PRO-RD-18, MS-ALG-PS-05, E5-SYS-HW-12 같은 개별 코드와 경계 진술 문구는 웹 검색으로 독립 확인하지 못했다. 사이트에 '표준 연결' 배지를 달려면 먼저 공식 PDF와 대조해야 한다. 아이 화면에는 넣지 말고 보호자 화면에만 둔다.
- 'Claude Code 설치 = curl | bash' 안내와 안전 규칙이 서로 부딪힌다 (claude-code 보고서 내부의 긴장): 아이 규칙 3번은 'curl … | bash가 보이면 멈추고 부모를 부르기'인데, 공식 설치 명령이 바로 그 형태다. 게다가 macOS Tahoe 26 이후에는 터미널을 거의 쓰지 않던 사용자가 웹, 채팅, 메일에서 복사한 명령을 붙여넣으면 경고가 뜬다(아래 gap 참고). 그러니 설치는 보호자만 하고, 사이트는 이 명령을 아이가 복사하는 미션으로 만들지 않는다.
- Mission Control 제스처: 보고서끼리 충돌하지는 않지만, Apple 문서 본문은 '네 손가락', 각주는 '일부 버전은 세 손가락'으로 서로 다르다. 사이트에는 '세 손가락(또는 네 손가락)으로 쓸어올리기, 또는 control+↑'로 적고, 시스템 설정 > 트랙패드 > 추가 제스처에서 직접 확인하게 하는 macos-facts의 권고가 맞다.

## 빈틈 채우기 (Gap fills)
- [macOS 붙여넣기 경고, 실습 설계에 직접 영향] Apple 지원 문서 127377(ko-kr, Tahoe 26 스크린샷): 터미널을 거의 쓰지 않는 사용자가 웹사이트, 채팅 에이전트, 메시지, 메일에서 복사한 명령을 터미널에 붙여넣으면 macOS가 '악성일 수 있다'는 경고를 띄우고 붙여넣기를 막는다. 버튼은 '그래도 붙여넣기'다. 알려진 악성 코드가 들어 있으면 아예 차단한다. 아이가 learn.example.com(이 사이트 주소)에서 명령을 복사하면 이 경고가 뜰 가능성이 높다. 대책은 세 가지다. (1) 실제 터미널 미션은 명령을 복사하지 않고 직접 타이핑하게 한다. 학습에도 이 편이 낫다. (2) 경고 화면 그림을 미리 보여 주고 '모르는 곳에서 온 명령이면 절대 누르지 않아요, 보호자에게 물어봐요'라고 가르친다. (3) 보호자가 Claude Code 설치 명령을 붙여넣을 때도 이 경고가 뜰 수 있다고 안내한다.
- [보안 수업 소재: ClickFix] 2025~2026년 macOS를 노린 ClickFix 공격이 계속되었다. 가짜 CAPTCHA나 가짜 '유틸리티 설치' 페이지가 '터미널을 열고 이 명령을 붙여넣으세요'라고 시킨다. 명령을 실행하면 AMOS, MacSync 같은 정보 탈취 악성코드가 깔리고, 가짜 시스템 비밀번호 창으로 Mac 비밀번호까지 훔친다. BleepingComputer는 2026-06-23에, Microsoft는 2026-05-06에 보도했다. 터미널을 가르치는 사이트라면 반드시 다뤄야 한다. 퀴즈 규칙 예: '진짜 CAPTCHA는 절대 터미널을 열라고 하지 않아요', '터미널이나 팝업이 비밀번호를 물으면 보호자를 불러요'. 아이 계정에서 sudo로 비밀번호를 칠 때 화면에 아무것도 표시되지 않는다는 점도 함께 알려 준다.
- [진행 상황 저장: Safari의 7일 제한] 보고서들은 학습 진행, Leitner 복습 카드, 배지를 localStorage에 두자고 했다. 그런데 Safari(WebKit ITP)는 사이트에 사용자 상호작용 없이 'Safari를 7일 사용'하면 그 사이트가 스크립트로 저장한 데이터(localStorage, IndexedDB, 서비스 워커 캐시)를 지운다. 2026년에 이 정책이 바뀌었다는 자료는 찾지 못했다. 방학 중 1~2주 쉬면 진행 상황이 사라질 수 있다. 완화책: (1) '진행 상황 백업 코드' 내보내기와 가져오기(JSON이나 짧은 문자열, 보호자 메일로 보내기). (2) Safari > 파일 > 'Dock에 추가' 웹 앱으로 쓰기. macOS Sonoma 이후 지원되고 웹사이트 데이터가 Safari와 분리되며 아이에게는 앱처럼 보인다. 다만 7일 제한이 어떻게 적용되는지는 실기기로 확인해야 한다. (3) navigator.storage.persist()를 요청한다. WebKit은 휴리스틱으로 허용 여부를 정한다. (4) 기기 간 동기화가 필요할 때만 작은 백엔드를 둔다(API Gateway + Lambda + DynamoDB 등). Chrome에는 이 7일 제한이 없다.
- [화면 폭: 왼쪽 브라우저, 오른쪽 터미널] 13인치 MacBook Air(M2 이후)의 기본 해상도는 '1470×956처럼 보임'이고, M1은 1440×900이다. 반으로 나누면 브라우저 창은 약 720~735 CSS px다. 레슨, 퀴즈, 에뮬레이터 화면은 폭 700px 정도에서 한 단 레이아웃으로 깨지지 않게 만들어야 한다. 그림과 터미널을 나란히 놓는 2단 레이아웃은 넓은 화면에서만 쓴다. 타일 단축키는 fn+control+←/→다.
- [Finder의 확장자 숨김] macOS Finder는 기본으로 파일 확장자를 숨긴다. Finder > 설정 > 고급 > '모든 파일 이름 확장자 보기'를 켜야 한다(Apple 문서 mchlp2304에 경로 확인, 정확한 한국어 문구는 실기기로 확인 필요). 이 설정이 꺼져 있으면 'index.html'이 'index'로만 보여서 확장자 수업과 `ls` 결과가 Finder와 어긋난다. W1 첫 미션으로 이 설정을 켜게 한다. 어느 보고서도 다루지 않았다.
- [텍스트 편집기의 함정] 텍스트 편집기(TextEdit)는 새 문서를 서식 있는 텍스트(.rtf)로 만든다. 코드나 .txt로 쓰려면 Format > Make Plain Text가 필요하고, 한국어 메뉴는 '포맷 > 일반 텍스트로 만들기'로 추정된다(실기기 확인 필요). .html 파일도 기본 설정에서는 코드가 아니라 렌더링된 문서로 열린다. 아이가 index.html을 직접 쓰는 단계에서는 이 앱을 피하는 편이 좋다. 대신 사이트 안의 HTML 놀이터(편집 창과 미리보기)를 쓰고, 파일은 터미널(echo, open)이나 Claude Code가 만들게 한다. 필요하면 보호자가 코드 편집기(예: VS Code)를 설치한다.
- [스마트 따옴표] macOS는 메모, 텍스트 편집기 등에서 곧은 따옴표를 둥근 따옴표(“ ”)로 자동으로 바꾼다. 이렇게 바뀐 명령을 터미널에 붙여넣으면 `dquote>`나 `quote>` 프롬프트에서 멈춘다(scriptingosx 등). kr-curriculum이 권한 '메모 앱에 한국어 요청을 써서 붙여넣기'는 한국어 문장에는 괜찮지만 명령이나 코드에는 쓰면 안 된다. 오류 읽기 카드에 'dquote>가 보이면 Ctrl+C로 빠져나와요'를 넣는다.
- [보호자 계정과 기기 설정] Apple 지원 문서 126787: 한국에서 만 14세 미만은 보호자 동의 없이 Apple 계정을 만들 수 없고 반드시 가족 공유에 속해야 한다. 그래서 아이 Mac에는 스크린 타임과 콘텐츠 제한이 걸려 있을 가능성이 크고, learn.example.com(이 사이트 주소)를 허용 목록에 넣어야 할 수 있다. 아이의 macOS 계정이 '표준' 사용자라면 xcode-select --install(Command Line Tools)과 Homebrew 설치에 관리자 암호가 필요하다. 반면 Claude Code 네이티브 설치는 ~/.local에 깔리므로 관리자 권한이 필요 없다. 그러니 설치 작업은 모두 보호자 체크리스트로 옮긴다.
- [보호자용 Claude Code 설정 추가 확인] (1) 출력 스타일은 Default, Proactive, Concise, Explanatory, Learning 다섯 가지다. Learning은 `TODO(human)`을 남겨 아이가 몇 줄을 직접 쓰게 한다. ~/.claude/output-styles/에 '6학년 눈높이 설명' 같은 사용자 정의 스타일을 만들 수 있고, 코딩 지침을 유지하려면 keep-coding-instructions: true를 넣는다. (2) Terminal.app에서 이미지를 붙여넣을 때는 Ctrl+V다(Cmd+V는 iTerm2만). 줄바꿈은 \+Enter나 Ctrl+J로 하고, Shift+Enter는 Apple Terminal에서 기본으로 안 된다. (3) /powerup(애니메이션이 있는 대화형 기능 레슨)과 /rewind(별칭 /undo, /checkpoint)가 있다. 최신 문서로 확인했다. (4) 요금: Free에는 Claude Code가 없다. Pro는 월 $20(연간 결제 시 월 $17, $200 선결제), Max $100, Ultra $200이다.
- [연령 정책 재확인] 소비자 약관(시행일 2025-10-08, 한국어판): '18세 이상 또는 … 더 높은 연령', '계정을 타인에게 제공할 수 없습니다'. 보호자 감독 예외 조항은 없다. Age assurance 문서: 미성년 징후가 있으면 연령 인증(Yoti, Persona)을 요구하거나 계정을 비활성화한다. 이 문서는 Claude Code를 따로 언급하지 않지만 Pro/Max의 Claude Code는 소비자 계정을 쓴다. 한국 개인정보 보호법의 만 14세 기준보다 Anthropic 기준이 더 높다. 따라서 'AI 짝꿍' 단원은 보호자가 계정 주인이자 키보드를 잡는 사람이고, 아이는 기획, 설명, 코드 읽기, 테스트를 맡는 구조로만 설계한다. 사이트는 혼자 써도 된다는 뜻으로 읽힐 문구를 쓰지 않는다.
- [호스팅: 사용자 질문 6번] 에뮬레이터, 퀴즈, 진행 저장을 모두 클라이언트에서 처리하면 S3 + CloudFront 정적 호스팅으로 충분하다. 함정이 몇 가지 있다. (1) OAC는 S3 REST 엔드포인트만 쓸 수 있어서 S3 웹사이트 호스팅의 인덱스 문서 기능을 못 쓴다. (2) CloudFront의 기본 루트 객체(index.html)는 루트에만 적용된다. /world1/ 같은 하위 경로는 CloudFront Function으로 '/'를 '/index.html'로 바꿔 줘야 하며, AWS 공식 블로그 예제가 있다. 기본 루트 객체 값에 앞 슬래시를 붙이면 403이 난다. (3) CloudFront용 ACM 인증서는 us-east-1에서 발급해야 한다. Route 53 별칭으로 learn.example.com(이 사이트 주소)를 연결한다. 위 7일 저장 제한 때문에 기기 간 진행 동기화가 필요하다고 판단될 때만 백엔드를 추가한다.
- [영타 기초] 어느 보고서도 다루지 않았다. 터미널과 Claude Code는 영어 타이핑을 전제로 하는데, 한국 초6은 한글 타자보다 영타가 훨씬 느린 경우가 많다(설계상 추론, 연구로 확인한 것은 아님). 매 세션 처음 2~3분에 명령어 단어(ls, cd, pwd, mkdir, open, clear)로 영타 워밍업을 하고, 명령어 이름의 뜻을 카드로 붙인다(pwd = print working directory 등). 에뮬레이터 입력 성공률이 올라간다.
- [기타 macOS 확인 사항] (1) macOS 15 이후 /usr/bin/trash가 기본으로 들어 있다(man 페이지 기준 15.0에 추가). rm 대신 휴지통으로 보내는 대안으로 소개할 수 있지만, 아이 Mac에서 `which trash`로 먼저 확인한다. (2) Tahoe 이후 ~/.Trash는 TCC와 SIP로 보호되어 터미널에서 `ls ~/.Trash`를 하면 권한 오류가 날 수 있다. 휴지통을 터미널로 들여다보는 미션은 만들지 않는다. (3) 현재 macOS는 27 Golden Gate(2026-06-08 발표, Apple silicon 전용)다. Launchpad는 Tahoe 26에서 '앱'으로 바뀌었다. 앱을 여는 방법은 ⌘+스페이스 하나로 통일한다.
- [일정 맥락] 오늘(2026-12-13) 시작하면 겨울방학(보통 12월 말~2월)과 겹치고, 중학교 입학은 2027년 3월 초다. 2027년 중1은 2022 개정 '정보'(3년간 68시간 이상)를 배우지만 어느 학년에 편성할지는 학교가 정한다. 그러니 사이트 진도는 2월 말까지 W0~W6을 끝내고, W7(AI 짝꿍)은 학기 중 주말에 보호자와 이어 가는 구조가 현실적이다.

## 학습 경로 (Learning path)
# 예비 중1을 위한 맥북·개발 기초 학습 경로 (권장)

## 0. 설계 전제
- **시간 예산**: 10~12주 동안 주 5회, 1회 20~30분이면 약 53회, 22시간 안팎이다. 1회 흐름은 '복습 카드 3장(2분) → 영타 워밍업(2분) → 5~8분 레슨 2개 → 실습 미션이나 퀴즈 1개'로 한다.
- **진도 규칙**: 월드마다 끝에 '보스 미션'을 두고 80% 이상이면 통과한다. 재도전 횟수는 제한하지 않는다. 틀린 문제는 1일, 3일, 7일 뒤에 복습 카드로 다시 낸다.
- **공통 원칙**
  - 그림을 먼저 보여 주고, 한 화면에는 세 문장 이하로 쓴다. 말투는 해요체다.
  - 같은 그림 언어를 계속 쓴다. 폴더는 방, 파일은 물건, '나' 캐릭터가 현재 위치다.
  - 에뮬레이터는 실제 zsh 출력과 오류 문구를 그대로 내고, 그 아래에 쉬운 한국어 해설을 붙인다.
  - 실습 폴더는 한 곳으로 통일한다. 루트는 `~/projects`, 첫 연습 폴더는 `~/projects/playground`이고, 이름은 영어 소문자, 숫자, 하이픈만 쓴다.
  - 실제 터미널에는 명령을 직접 타이핑한다. 복사해서 붙여넣지 않는다.
- **학교와의 관계**: 알고리즘, AI 원리, 데이터 표현은 초6 실과 [6실05]와 중1 정보에서 배운다. 여기서는 짧게 다루거나 다른 단원 사이에 끼워 넣는다. 시간은 학교가 가르치지 않는 빈틈(파일·폴더·경로·터미널·웹 파일·AI 짝 프로그래밍)에 집중한다.

---

## W0. 출발! 맥북 조종법 (5회)
**목표**: 키와 제스처, 앱, 창을 자신 있게 다룬다. 한/영 상태를 스스로 확인한다.
- **레슨**
  - 보조 키 이름과 기호(⌘ ⌥ ⌃ ⇧ fn/🌐)
  - 한/영 전환(Caps Lock, 메뉴 막대의 A/한 표시)과 '코드는 영어 모드에서' 규칙
  - ⌘+스페이스로 앱 열기(Launchpad라는 말은 쓰지 않음)
  - ⌘Q와 빨간 버튼의 차이, ⌘Tab
  - 트랙패드: 탭하여 클릭, 두 손가락 보조 클릭과 스크롤, Mission Control(세 손가락 또는 네 손가락, control+↑)
  - 창 반쪽 배치(fn+control+←/→)
  - 스크린샷(⇧⌘3/4/5), 강제 종료(⌥⌘esc)
  - ' > 이 Mac에 관하여'에서 버전 확인하기
- **실습**
  - 사이트 안 연습칸에서 ⌘C, ⌘V, ⌘Z, ⌘A를 자동 채점한다.
  - OS가 가로채는 단축키(⌘Tab, ⇧⌘4, fn+control+←)는 '진짜 Mac 미션'으로 하고 스스로 체크한다.
  - 브라우저 왼쪽, 메모 앱 오른쪽으로 창을 배치해 본다.
- **퀴즈**: ⌘+스페이스와 control+스페이스 구분하기, 한글 모드에서 `ls`를 치면 어떻게 될까(ㅣㄴ).
- **보스 미션**: 스크린샷을 찍어 데스크탑에 생긴 파일을 찾는다. 이것이 W1로 넘어가는 다리가 된다.
- **범위 밖**: 시스템 설정 깊은 곳, 사용자 계정 관리.

## W1. 파일과 폴더 마을 (Finder) (8회)
**목표**: 파일과 폴더의 차이, 저장·복사·이동·삭제·복구를 이해한다. 파일에는 이름, 확장자, 크기 같은 정보가 있다는 것을 안다.
- **레슨**
  - 출발점 인정하기: '빨래 바구니 + 검색'에서 '방과 서랍'으로
  - 파일 = 물건, 폴더 = 방
  - 홈 폴더(집 아이콘), 사이드바
  - 새로운 폴더(⇧⌘N), 이름 변경(Return)
  - 확장자 보기: Finder > 설정 > 고급 > 모든 파일 이름 확장자 보기를 켜는 것이 첫 미션이다.
  - .png .txt .html .pdf가 무슨 뜻인지
  - 드래그는 '이동', ⌥드래그나 복제(⌘D)는 '복사'
  - 휴지통으로 이동(⌘delete), 되돌려 놓기
  - 훑어보기(스페이스 바), 정보 가져오기(⌘I: 크기, 만든 날짜 = 메타데이터)
  - 폴더 사용자화(색, 이모지)로 꾸미기
  - '최근 항목'은 방이 아니라 검색 결과라는 것
- **실습**
  - 사이트 안 '가짜 Finder'에서 파일 정리 퍼즐
  - 진짜 Mac 미션: 다운로드 폴더 정리하기, W0 스크린샷을 '사진' 폴더로 옮기기
- **퀴즈**: 이 파일은 어떤 앱으로 열릴까? 지운 파일은 어디로 갔을까? 이름만 다른 두 파일은 같은 파일일까?
- **보스 미션**: '내 방 꾸미기'. 주제별 폴더 3개와 파일 6개를 정리하고 그 화면을 스크린샷으로 제출한다.
- **범위 밖**: iCloud 설정 변경, 외장 디스크 포맷, 별칭과 심볼릭 링크(이름만 소개).

## W2. 컴퓨터 속 지도: 트리와 경로 (5회)
**목표**: 파일 시스템이 거꾸로 선 나무라는 것을 이해하고, 경로를 읽고 쓸 줄 안다.
- **레슨**
  - 뿌리 `/`가 위에 있는 거꾸로 나무
  - 한국 주소 비유: 시 → 구 → 동 → 번지 = `/Users/이름/Documents/숙제.txt`
  - 경로 막대(⌥⌘P)에 보이는 'Macintosh HD > 사용자 > 이름 > 데스크탑' = `/Users/이름/Desktop`
  - 한국어 별명과 영어 진짜 이름 표: 데스크탑=Desktop, 문서=Documents, 다운로드=Downloads, 사진=Pictures, 동영상=Movies, 음악=Music, 공용=Public, 응용 프로그램=/Applications(Apple 앱은 /System/Applications)
  - `~` = 우리 집
  - 절대 경로(전체 주소)와 상대 경로(집 안에서 '부엌으로 가')
  - `..` = 부모 폴더(가계도), `.`으로 시작하는 숨김 파일
  - 이동 > 폴더로 이동(⇧⌘G)
  - URL 속에도 경로가 있다는 것(learn.example.com/world2/…)
- **퀴즈**: 트리에서 '나'의 위치 클릭하기, 틀린 경로 찾기, 절대 경로와 상대 경로 구분하기, 경로를 보고 트리 그리기(Parsons형).
- **보스 미션**: 보물 지도 퍼즐. 경로 카드 5장을 보고 트리에서 보물 위치를 찾는다.
- **범위 밖**: firmlink, 볼륨 구조, 권한(rwx).

## W3. 터미널 탐험대 (사이트 안 에뮬레이터) (9회)
**목표**: 프롬프트를 읽고, 이동·조회·생성·복사·이동·삭제 명령을 쓰고, 오류 메시지를 스스로 해석한다.
- **명령 해금 순서**: 레슨 하나에 1~2개씩 연다.
  - `pwd`, `ls` → `cd 폴더`, `cd ..`, `cd ~`
  - Tab 자동 완성, ↑ 기록, `clear`/⌃L
  - `mkdir`(`-p`는 맛보기만) → `touch`, `echo "글" > 파일`, `cat` → `open`(시뮬레이션)
  - `cp`, `mv`(이동과 이름 바꾸기)
  - `rm`: 휴지통에 안 가고 바로 사라진다. 폴더는 `rm -r`. 연습 폴더 안에서만 쓴다.
  - ⌃C로 멈추기, `man ls`와 q로 나오기
- **화면 구성**
  - 프롬프트는 `이름@컴퓨터 ~ %` 형식이다. '@ 뒤에는 네 Mac의 이름이 나와요'라고 안내한다.
  - 옆 트리 그림에서 '나' 캐릭터가 `cd`에 맞춰 움직인다.
  - 한글 입력을 감지하면(ㅣㄴ → ls 추정) 한/영 전환 힌트를 띄운다. ₩가 입력되면 백틱 안내를 한다.
- **오류 읽기 카드**: 실제 문구 그대로 보여 준다.
  - `zsh: command not found: …`
  - `cd: no such file or directory: …`
  - `ls: …: No such file or directory`
  - `mkdir: …: File exists`
  - `rm: …: is a directory`
  - `dquote>`가 나오면 ⌃C
  - 공백이 든 이름에는 따옴표가 필요하다(스크린샷 파일 이름 예).
- **퀴즈**: 출력 예측('이 명령 뒤 pwd는?'), 명령 순서 맞추기, '사라진 쿠키 사건' 미스터리(단계 힌트: 방향 → 명령 이름 → 정답).
- **보스 미션**: 에뮬레이터 안에서 `playground/my-zoo/{cats,dogs}`를 만들고 파일을 옮겨 정리한다. 자동 판정한다.
- **범위 밖**: 파이프와 `grep`(보너스로만), 와일드카드 깊이 다루기, 셸 스크립트, 환경 변수와 PATH, `sudo`, `chmod`, vim.

## W4. 진짜 터미널 미션 (실제 Terminal.app, 화면 왼쪽 사이트·오른쪽 터미널) (5회)
**사전 조건**: 보호자 체크리스트를 먼저 끝낸다.
- 스크린 타임에서 사이트 허용
- 확장자 보기 켜기
- `~/projects` 만들기
- TCC 팝업과 붙여넣기 경고 그림을 미리 함께 보기

**목표**: 에뮬레이터에서 익힌 것을 실제 Mac으로 옮긴다.
- **레슨**
  - ⌘+스페이스 → '터미널'
  - fn+control+←/→로 반반 배치
  - `cd ~/projects/playground`
  - `open .`으로 Finder와 연결
  - Finder에서 파일을 터미널로 끌어다 놓으면 경로가 입력된다.
  - `say "안녕"`(재미)
  - 권한 팝업(허용 안 함/허용)과 `Operation not permitted`
  - macOS 붙여넣기 경고('그래도 붙여넣기'는 보호자와 함께만)
  - 비밀번호를 칠 때 화면에 아무것도 안 보이는 이유
- **실습**: 사이트가 미션을 주면 아이가 직접 타이핑하고, `pwd`와 `ls` 결과를 사이트에 붙여넣어 채점받는다.
- **보스 미션**: '내 탐험 기지'. `~/projects/playground` 안에 폴더 3개와 메모 파일 2개를 만든다. 결과를 Finder 창과 터미널 `ls`로 모두 확인한다.
- **범위 밖**: Homebrew, `xcode-select`, 셸 설정 파일(.zshrc) 수정. 이런 작업은 보호자가 한다.

## W5. 컴퓨터·인터넷·안전 상식 (4회, W3~W6 사이사이에 끼워 넣기)
**목표**: 컴퓨터가 일하는 흐름과 데이터 크기를 이해하고 기본 보안 습관을 익힌다.
- **레슨**
  - 입력 → 처리 → 저장 → 출력
  - 메모리(책상)와 저장장치(책장)
  - 비트, 바이트, KB, MB, GB(정보 가져오기의 파일 크기와 연결)
  - 그림 = 픽셀 = 숫자(픽셀 아트 놀이)
  - 인터넷 패킷은 택배, URL 읽기
  - 비밀번호와 2단계 인증
  - 피싱과 ClickFix: '로봇이 아님을 증명하라며 터미널을 열라고 하면 100% 가짜'
  - 개인정보 7종은 인터넷과 AI에 입력하지 않기
  - 만 14세와 18세 가입 연령, 저작권과 출처 표시
- **퀴즈**: 이 팝업은 진짜일까 가짜일까, 이 파일은 몇 MB일까, 이 정보는 AI에 넣어도 될까.
- **범위 밖**: 이진수 계산 반복 연습, 논리 게이트, 프로토콜 세부, 암호화 원리(이름만).

## W6. 웹페이지 만들기와 코드 읽기 (9회)
**목표**: 웹페이지가 '파일'이라는 것을 안다. HTML(뼈대), CSS(옷), JS(움직임)의 역할을 구분한다. 변수·조건·반복·함수를 코드로 읽고 조금 고친다. 오류를 스스로 읽는다.
- **레슨**
  - 사이트 안 HTML 놀이터(편집 창과 미리보기). 텍스트 편집기는 RTF 함정 때문에 쓰지 않는다.
  - 태그, 제목, 이미지, 링크 → CSS 색과 크기 → 버튼과 JS 클릭
  - PRIMM 순서로 진행: 예측 → 실행 → 조사 → 수정 → 만들기
  - 변수(점수), 조건(만약 ~라면), 반복, 함수
  - 엔트리 블록 ↔ JS 번역 카드
  - 브라우저 개발자 도구 Console의 빨간 오류 읽기
  - 진짜 파일로 저장: 터미널에서 `cd ~/projects/my-page` → 놀이터 코드를 index.html로 저장 → `open index.html`
- **퀴즈**: 이 코드를 실행하면 화면에 뭐가 나올까, 버그 한 줄 찾기, 줄 순서 맞추기(Parsons).
- **보스 미션**: '나를 소개하는 홈페이지'(파일 1개). 버튼을 누르면 무언가 바뀌는 기능을 하나 넣는다.
- **범위 밖**: 프레임워크(React 등), Node/npm, 빌드 도구, 정렬·탐색 효율 비교, 객체지향, 문법 암기. 파이썬은 Command Line Tools를 깐 뒤의 선택 보너스로만 둔다.

## W7. AI 짝꿍과 만들기: 부모님과 함께 (8회: 사이트 3회 + 보호자 동반 실전 5회)
**전제**: Anthropic 약관상 18세 이상만 쓸 수 있고 계정을 남에게 제공할 수 없다. 그래서 보호자가 계정 주인이자 키보드를 잡는 사람이다. 아이는 기획자, 설명자, 검사자 역할을 맡는다. 사이트에는 혼자 써도 된다는 문구를 쓰지 않는다.

**사이트에서 하는 부분 (3회)**
- AI가 하는 일과 한계(틀릴 수 있음, 지어낼 수 있음)
- AI 짝꿍 4규칙
  1. 먼저 생각하고, 힌트를 달라고 묻기
  2. 원하는 것을 자세히 설명하기
  3. 결과를 읽고 실행하고, 한 부분을 내 말로 설명하기
  4. 개인정보를 넣지 않고, AI가 도운 부분을 밝히기
- '주문서 작성기': 목표, 모양, 동작, 확인 방법을 채우면 보호자에게 건넬 요청문이 된다.
- Claude Code 화면 시뮬레이터
  - 폴더 의식: `mkdir -p ~/projects/이름` → `cd` → `claude`
  - '⏸ manual mode on' 상태 줄
  - 권한 프롬프트 Yes/No 퀴즈(`sudo rm -rf` 예시는 No)
  - Esc는 멈춤, Esc 두 번이나 /rewind는 되돌리기
  - git은 '세이브 포인트'라는 개념만

**보호자 동반 실전 (5회)**
- **보호자 사전 설정**
  - 네이티브 설치
  - `~/.claude/settings.json`: language korean, outputStyle Explanatory, defaultMode "default", sudo·rm -rf·curl·wget 거부 규칙
  - 사용량 크레딧(usage credits) 끄기
  - 한글 입력 확인. 안 되면 다른 앱에서 써서 붙여넣는다.
- **프로젝트**: 파일 하나짜리 HTML로 한다. 두더지 잡기, 가위바위보, 10문제 퀴즈 앱, 그림판 중에서 고른다.
- **매 회 진행**
  - 시작과 끝에 `/usage`를 확인한다.
  - 아이는 `open index.html`로 테스트하고 코드 한 부분을 설명한다.
  - "커밋해줘"로 세이브 포인트를 만든다.
  - 두 번 고쳐도 안 되면 `/clear`를 하고 주문서를 다시 쓴다.
- **보스 미션**: 내가 기획한 게임을 가족에게 시연하고 '무엇을 AI가 했고 무엇을 내가 정했는지' 발표한다.
- **범위 밖**: auto, bypass, Proactive 모드, MCP, hooks, 서브에이전트, 배포 자동화, 아이 단독 사용이나 아이 명의 계정, 연령 우회.

---

## 중학교 전 '맛보기 보너스' (시간이 남을 때만, 평가 없음)
- 파이프와 `grep`, `head`, `wc`
- 파이썬 `print`, `input`(보호자가 Command Line Tools를 설치한 뒤)
- 스프레드시트 정렬과 필터
- 리스트와 논리 연산(그리고, 또는, 아니다)
- 이진수 카드 놀이
- 분류기 직접 학습시켜 보기(Teachable Machine류)

## 명시적으로 범위 밖 (예비 중학생 단계)
- Node/npm/npx, Homebrew 직접 사용, PATH와 셸 설정 편집, sudo, chmod와 권한 체계
- git 명령 직접 사용(branch, merge, rebase)과 GitHub 협업
- 셸 스크립트, 정규식, vim, SSH, 해킹이나 CTF 워게임
- 서버, 데이터베이스, 배포(보호자 시연은 가능), 객체지향, 알고리즘 효율 분석
- Claude Code의 고급 기능과 무인(autonomous) 모드

## 진행 일정 예시
| 주차 | 월드 |
|---|---|
| 1 | W0 |
| 2~3 | W1 |
| 4 | W2 |
| 5~6 | W3 (W5-1, W5-2를 끼워 넣기) |
| 7 | W4 |
| 8~9 | W6 (W5-3, W5-4를 끼워 넣기) |
| 10 | W7 사이트 3회 |
| 11~12 | 주말마다 보호자와 실전 프로젝트 |

- 2월 말까지 W6을 끝낸다. W7 실전은 학기 중에도 주말에 이어 간다.
- 진행 상황은 매주 '백업 코드'로 저장한다(Safari 7일 제한 대비).

## 출처
- https://code.claude.com/docs/en/setup
- https://code.claude.com/docs/en/permission-modes
- https://code.claude.com/docs/en/interactive-mode
- https://code.claude.com/docs/en/commands
- https://code.claude.com/docs/en/output-styles
- https://www.anthropic.com/legal/consumer-terms
- https://support.claude.com/en/articles/15171100-age-assurance-on-claude
- https://claude.com/pricing
- https://github.com/anthropics/claude-code/issues/87869
- https://claudeissues.com/issue/70007-korean-ime-input-broken-in-cli-prompt-characters-decompose-into-individual-jamo
- https://claudeissues.com/issue/40291-korean-ime-all-ctrl-key-shortcuts-silently-ignored-when-hangul-input-is-active
- https://support.apple.com/ko-kr/127377
- https://bleepingcomputer.com/news/security/new-macos-clickfix-attack-silently-mounts-dmgs-to-push-infostealer
- https://microsoft.com/en-us/security/blog/2026/05/06/clickfix-campaign-uses-fake-macos-utilities-lures-deliver-infostealers
- https://www.kaspersky.com/blog/macos-clickfix-attack/56187/
- https://webkit.org/?p=14403
- https://docs.didomi.io/releases-and-announcements/announcements/apple-implements-7-day-cap-on-script-writable-storage
- https://www.itnews.com.au/news/apple-cops-flak-for-deleting-local-browser-storage-after-7-days-539833
- https://support.apple.com/104996
- https://pc.watch.impress.co.jp/docs/column/macinfo/1603914.html
- https://support.apple.com/126787
- https://eclecticlight.co/2019/10/08/macos-catalina-boot-volume-layout/
- https://doublecmd.sourceforge.io/mantisbt/view.php?id=2544
- https://keith.github.io/xcode-man-pages/trash.8.html
- https://mjtsai.com/blog/?p=49039
- https://support.apple.com/en-us/guide/mac-help/mchlp2304/
- https://support.apple.com/en-jo/guide/textedit/txtee6663a0e/mac
- https://scriptingosx.com/2019/05/on-smart-quotes-and-terminal/
- https://discussions.apple.com/thread/256083056
- https://support.apple.com/102482
- https://www.drbuho.com/ko/how-to/change-korean-english-keyboard-shortcut-on-macbook
- https://macrumors.com/2026/06/08/apple-announces-macos-golden-gate
- https://csteachers.org/2026-csta-pk-12-computer-science-standards/
- https://csteachers.org/pk12standards/about/
- https://aws.amazon.com/blogs/networking-and-content-delivery/implementing-default-directory-indexes-in-amazon-s3-backed-amazon-cloudfront-origins-using-cloudfront-functions
- https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/DefaultRootObject.html
- https://www.korea.kr/news/policyNewsView.do?newsId=148908454