# learn-macbook — 기술 명세 (SPEC)

저장소/프로젝트 이름: **learn-macbook**. 로고는 터미널 프롬프트 모양 `~/learn-macbook %`(깜빡이는 커서)에
한국어 부제 "깜빡이와 함께 배우는 맥북과 컴퓨터"를 붙인다.

초등 고학년~예비 중학생이 맥북 사용법, 파일·폴더 개념, 터미널, 컴퓨터·인터넷 기초 개념, 안전한 디지털 생활,
알고리즘적 사고를 익히게 돕는 **정적 웹사이트**.

**범위 결정(2026-12-13, 보호자 요청)**: Claude Code·AI 코딩 단원은 만들지 않는다(체험 시뮬레이터 포함).
터미널과 파일·폴더는 맥을 제대로 쓰는 기초로 유지한다. HTML은 '웹페이지는 파일이다'를 보여 주는 한 레슨에서만 가볍게 쓴다.

- 배포: `site/` 폴더를 그대로 S3에 올리고 CloudFront로 서비스 (서버 없음). 운영 주소(예: `https://learn.example.com`)는
  git에 올리지 않는 `infra/terraform.tfvars`의 Terraform 변수로만 넣고, 코드·문서에는 실제 도메인을 쓰지 않는다.
- 빌드 단계 없음: 브라우저가 ES 모듈을 바로 읽는다. 외부 CDN·트래커·폰트 없음.
- 모든 학습 진도는 브라우저 `localStorage`에만 저장. 서버로 아무것도 보내지 않는다.
- 오픈소스(MIT). 개인 정보(아이 이름, 계정 ID, 도메인)는 코드에 넣지 않는다.

## 1. 디렉터리 구조

```
site/                      ← 배포 루트 (S3에 그대로)
  index.html
  favicon.svg
  css/
    base.css               디자인 토큰, 리셋, 타이포그래피
    app.css                레이아웃, 공통 컴포넌트(카드, 버튼, 배지, 지도)
    steps.css              스텝 렌더러들(story/quiz/real/sort)
    terminal.css           터미널 + 나무 그림(fs-view)
    widgets.css            finder-sim, 키보드, 코드 놀이터, 팝업 창
  js/
    main.js                부팅: store 로드 → 레이아웃 → 라우터 시작
    core/
      dom.js               h(), escapeHtml(), $, $$, fmt()
      events.js            Emitter
      store.js             진도/XP/배지/설정 (localStorage)
      router.js            해시 라우터
      sound.js             WebAudio 효과음 (설정으로 끄기)
      speech.js            say 명령용 speechSynthesis 래퍼
    ui/
      layout.js            상단 바(로고, 이름, XP/레벨, 메뉴)
      onboarding.js        첫 방문: 깜빡이 인사, 닉네임 입력
      map.js               탐험 지도(유닛/레슨 목록)
      lesson-player.js     레슨 실행기 (스텝 하나씩)
      mascot.js            깜빡이 SVG + 말풍선
      badges.js            배지 모음 페이지
      review.js            복습 퀴즈 페이지
      playground.js        자유 터미널 놀이터 페이지
      parents.js           보호자 안내 페이지
      steps/
        index.js           type → renderer 등록부
        story.js quiz.js terminal.js finder.js keyboard.js code.js real.js sort.js
    terminal/              ← DOM 없는 순수 로직 (node 테스트 가능)
      vfs.js               가상 파일 시스템
      parser.js            명령줄 토크나이저 (따옴표, \, ~, *, >, >>)
      shell.js             Shell 클래스: 한 줄 실행 → 출력/종료코드/이벤트
      commands.js          명령 구현
      hangul.js            두벌식 한글 → 영문 자판 변환(오타 힌트)
      presets.js           이름 붙은 파일 시스템 프리셋
    widgets/               ← DOM 컴포넌트
      term-view.js         터미널 화면 컴포넌트
      fs-view.js           가상 파일 시스템 "나무 그림"
      finder-sim.js        Finder 흉내 GUI
      mac-keyboard.js      맥 키보드 그림 + 키 입력 감지
      html-playground.js   HTML 편집기 + 미리보기
      popup-window.js      open 명령이 띄우는 가짜 창(텍스트 편집기/브라우저/Finder)
    art/
      index.js             art(name, opts) → SVG 문자열 레지스트리
      *.js                 일러스트 모음
    content/
      index.js             UNITS 배열 export (모든 유닛 import)
      checks.js            미션 판정 헬퍼
      units/*.js           유닛별 콘텐츠
scripts/
  check-content.mjs        콘텐츠 스키마 검사 (node)
  serve.mjs                로컬 개발 서버 (node, 의존성 없음)
  shot.mjs                 개발용 스크린샷 도구 (헤드리스 크롬, 콘솔 오류·CSP 위반도 출력)
infra/                     Terraform (S3 + CloudFront + ACM + Route53)
test/
  unit/*.test.mjs          node --test (터미널 엔진, store 로직, 콘텐츠 검사)
  e2e/*.test.mjs           Playwright로 실제 브라우저에서 전체 커리큘럼 자동 완주
docs/
  SPEC.md CURRICULUM.md DEPLOY.md
```

## 2. 공통 규칙

- 모듈: 브라우저 네이티브 ES 모듈. 상대 경로 import에 `.js` 확장자 필수.
- `terminal/*.js`, `content/*.js`, `core/store.js`의 순수 로직 부분은 DOM/`window`에 의존하지 않는다
  (node에서 import 가능해야 함). store는 저장소 어댑터를 주입받는다.
- 콘텐츠는 우리 저장소의 신뢰된 코드이므로 HTML 문자열을 허용한다. 단 **사용자 입력(닉네임 등)은
  반드시 `escapeHtml`** 을 거친다. 콘텐츠의 `{name}` 자리표시자는 렌더 시 이스케이프된 닉네임으로 바뀐다.
- 접근성: 모든 버튼은 `<button>`, 포커스 링 유지, 터미널 출력은 `aria-live="polite"`,
  `prefers-reduced-motion` 존중, 본문 18px 이상.
- 대상 화면: 맥북 에어(약 1280~1512 CSS px 폭). 브라우저를 화면 절반(약 640~760px)으로 줄여
  실제 터미널과 나란히 쓸 때도 깨지지 않게 1열 레이아웃으로 바뀐다(브레이크포인트 900px).
- 다크 모드: 사이트는 밝은 테마 기본. 터미널 패널은 항상 어두운 테마.
- 글: 초등 6학년이 읽기 쉬운 해요체. 한 카드에 문장 3~5개 이내. 그림이 먼저, 글은 짧게.
- 한국어 줄바꿈: 사이트 전체가 `word-break: keep-all`(낱말 단위로 줄 바꿈) + `overflow-wrap: break-word`(칸보다 긴 낱말만
  어쩔 수 없이 쪼갬)이다. 경로·명령처럼 띄어쓰기 없이 긴 글(`code`, `kbd`, `.mono`, 입력 칸)은 `overflow-wrap: anywhere`.
  좁은 칸을 만드는 레이아웃(보기·바구니)은 낱말 하나가 들어갈 만큼 최소 폭을 지킨다.
- 한/영(입력 소스) 안내 문구는 사이트 어디서나 같게: "caps lock 키를 짧게 눌러 한/영을 바꿔요 (안 되면 control + 스페이스 바).
  메뉴 막대의 A/한 표시로 확인해요." 키 이름은 Apple 한국어 표기처럼 소문자: command ⌘, option ⌥, control ⌃, shift ⇧,
  caps lock ⇪, return, delete, esc, tab, 스페이스 바. 코드에서는 `ui/steps/quiz.js`의 `INPUT_SOURCE_TEXT`(이 문장 그대로)를
  가져다 쓴다(온보딩·키보드 스텝·보호자 화면). 홈 폴더(`~`)는 UI에서도 '홈 폴더'라고 부른다('집'은 비유로만).

## 3. 디자인 시스템 (base.css 토큰)

```
--bg: #FFF8EE (따뜻한 크림)      --surface: #FFFFFF      --ink: #1F2330      --ink-soft: #5B6170
--brand: #5B5BF7 (보라파랑)       --brand-ink: #FFFFFF
--ok: #1FB57A  --warn: #FFB020  --bad: #F0506E  --info: #2D9CDB
--u-colors: 유닛별 강조색은 콘텐츠의 unit.color 사용
--radius: 18px  --radius-sm: 10px  --shadow: 0 6px 0 rgba(31,35,48,.12) (도톰한 카드 느낌)
--font: -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Pretendard", "Noto Sans KR", sans-serif
--mono: "SF Mono", ui-monospace, Menlo, Monaco, "D2Coding", monospace
터미널: 배경 #1E1E2E, 글자 #E6E6F0, 프롬프트 사용자 #7FE0A8, 경로 #8AB4FF, 오류 #FF8FA3
```
버튼: 큰 둥근 버튼, 누르면 살짝 내려가는(translateY) 피드백. 정답 시 초록 반짝임, 오답 시 좌우 흔들림.

## 4. 마스코트 — 깜빡이

터미널의 깜빡이는 커서(▮)를 닮은 캐릭터. 둥근 직사각형 몸통, 큰 눈 두 개, 가끔 눈을 깜빡인다.
`mascot.js`: `mascotSvg({ mood: 'happy'|'think'|'wow'|'oops'|'cheer', size })`, `say(el, text, mood)`.
말풍선은 스텝의 `say` 필드로 쓴다.

## 5. store (core/store.js)

```js
import { createStore } from './store.js'
const store = createStore({ storage: window.localStorage })   // node 테스트에선 메모리 어댑터
store.state            // 읽기 전용 스냅샷
store.on('change', fn)
store.setProfile({ nickname, username })   // username: 놀이터 터미널 프롬프트용 영문 소문자, 기본 'me' (보호자 페이지에서 바꿈). 레슨 속 터미널·Finder는 언제나 'me'
store.stepDone(lessonId, stepIndex, { xp = 0 })        // 레슨 안 진행 위치 저장
store.recordAnswer(questionKey, correct, firstTry)     // 복습용 기록 (Leitner 상자 1~5)
store.completeLesson(lessonId, { stars })              // 별 1~3, 완료 보너스 XP
store.lessonState(lessonId) → { step, done, stars }
store.isUnlocked(unit, lessonIndex, units) → boolean   // 순서대로 열림 (보호자 '모두 열기' 설정 시 전부)
store.addXp(n)  store.level() → { level, title, xp, next }
store.awardBadge(id) → boolean(새로 받았는지)
store.settings / store.setSetting(key, value)          // sound, unlockAll, reducedMotion
store.exportCode() → string   store.importCode(str)   store.reset()
```
저장 키: `learn-macbook.v1`. 스키마 버전 필드 포함, 손상 시 안전하게 초기화.

깜짝 스티커: 예고 없이 가끔(특정 레슨 완료, 첫 오류 극복, 첫 `say` 사용 등) 스티커를 준다. 스티커 목록은
`content/stickers.js`, 받은 기록은 `store.awardBadge('sticker-<id>')`와 같은 저장소(별도 XP 없음)로 관리.
복습: 지도 화면에 '오늘의 복습 3장' 카드(`store.reviewQueue(3)`) — 퀴즈 키로 원래 퀴즈를 다시 낸다.

XP 규칙: story +5, quiz 첫 시도 정답 +10 / 재시도 정답 +4, terminal·finder·keyboard·code 미션 1개당 +10,
sort +10, real +20, 레슨 완료 +20, 유닛 완료(배지) +50.
레벨(누적 XP): 0 새싹 탐험가 · 300 클릭 탐험가 · 1150 폴더 탐험가 · 2400 터미널 견습생 · 3200 컴퓨터 박사 ·
3800 터미널 마법사 · 4700 인터넷 항해사 · 5400 디지털 지킴이 · 6300 맥북 마스터.
(지도 순서대로, 각 유닛을 끝냈을 때 최대 누적 XP의 약 85%. 전체 최대는 약 7500 XP.)

## 6. 라우팅 (core/router.js) — 해시 라우팅이라 CloudFront 재작성 규칙 불필요

`#/` 지도 · `#/lesson/<lessonId>` 레슨(진행 위치에서 재개) · `#/lesson/<lessonId>/<stepNo>` 특정 스텝 ·
`#/playground` 놀이터 · `#/review` 복습 · `#/badges` 배지 · `#/parents` 보호자 안내.

## 7. 콘텐츠 스키마

```js
// content/units/u2-files.js
export default {
  id: 'files',                 // 고유, kebab-case
  no: 2,                       // 지도에 보이는 번호
  title: '파일과 폴더',
  subtitle: '컴퓨터 속 물건 정리법',
  emoji: '📁',
  color: '#FFB020',
  badge: { id: 'badge-files', name: '폴더 정리왕', emoji: '🗂️', desc: '파일과 폴더를 마스터했어요' },
  lessons: [ {
    id: 'files-1-what-is-file', // 전역 고유
    title: '파일이 뭘까?',
    summary: '한 줄 소개',
    minutes: 7,                 // 한 레슨은 5~8분 (짧게!)
    standards: ['CSTA MS-DAT-DC-22', '2022 정보: 컴퓨팅 시스템'],  // 보호자 화면에만 보이는 표준 연결 태그
    pair: false,                // true면 '보호자와 함께' 표시 (짝 미션)
    steps: [ /* Step */ ],
  } ],
}
```

교육 설계 원칙 (조사 근거: docs/CURRICULUM.md):
- 레슨 하나 = 그림 1장 + 개념 1개 + 실습 1개 + 확인 퀴즈 2~3문항, 5~8분. 한 화면 글은 3문장 안팎.
- **구체성 사라지기**: 실물 그림(집·방·주소) → Finder 화면 → 나무 그림 → 경로 글자 → 터미널 명령, 같은 그림 언어 유지.
- 경로의 주 비유는 **집 주소**(한국 주소는 큰 곳→작은 곳 순서라 `/Users/이름/Documents`와 같은 방향).
  전체 구조는 '거꾸로 선 나무/가계도', `..`은 '부모 폴더'. 비유가 깨지는 지점(cd는 폴더가 아니라 '내 위치'를 옮김)도 짚는다.
- 한 레슨에 새 명령은 1~2개만. 가짜 명령은 만들지 않는다(실제 맥에서 그대로 통해야 함).
- 오류 메시지 읽기는 그 자체로 학습 목표: 원래 영어 오류 + 쉬운 한국어 풀이 + 고치는 방법 한 가지.
- 보상은 '정보형': "이제 cd를 할 수 있어요" 배지, 예고 없는 깜짝 스티커, 연속 학습일은 손실 표현 금지(끊겨도 "다시 시작해요").
  리더보드 없음.
- Claude Code 단원은 범위에서 뺐다(위 범위 결정). `claude` 명령은 실제 맥처럼 `zsh: command not found: claude`.

모든 스텝 공통 선택 필드: `title`, `body`(HTML 문자열), `say`(깜빡이 말풍선), `art`(ArtRef).
ArtRef = `'name'` | `{ name, opts }` | `{ svg: '<svg …>' }`.

### 7.1 story — 설명 카드
`{ type:'story', title, body, art?, say?, tip? }` → 바로 '다음' 가능.
카드마다 🔊 읽어 주기 버튼(speechSynthesis, ko-KR)이 있어 글 읽기 부담을 줄인다(설정으로 끄기).
- `art`가 있으면 900px 넘는 화면에서 [그림 | 글] 2열이고 그림 칸이 더 넓다(무대 최대 1180px, 그림 높이는 화면 높이에 맞춰
  300~520px). 1280×820에서 제목·본문·깜빡이 말풍선이 스크롤 없이 보이게 맞춘 값이다. 900px 이하는 위아래(그림 최대 36vh·340px).

### 7.2 quiz — 확인 퀴즈
```js
{ type:'quiz', kind:'choice', question, choices:[...], answer: 1, explain, hint?, art? }
{ type:'quiz', kind:'ox', question, answer: true, explain }
{ type:'quiz', kind:'order', question, choices:[...], answer:[2,0,1], explain }  // 올바른 순서의 choices 인덱스
{ type:'quiz', kind:'input', question, answer:['ls','ls -G'], explain, placeholder? } // 공백 정리 후 비교, 대소문자 구분
```
틀리면 흔들림 + 힌트, 다시 시도 가능. 정답이면 explain 보여주고 다음 가능. 첫 시도 정답 여부를 기록(별·복습).
퀴즈 키: `${lessonId}#${stepIndex}`.

- 선택 필드 `code: true | false | [true, false, null, …]` — 보기를 코드 글꼴(고정폭)로 보일지. `true`/`false`는 모든 보기,
  배열은 보기마다(`null`이면 자동). 없으면 자동 판단: 보기 전체가 `<code>…</code>`이거나, 첫 낱말이 터미널 명령
  (`ls`, `cd 내 폴더`, `mkdir -p …`)·경로(`~/`, `/`, `./`, `../`)·옵션(`-a`)이거나, `zsh: …` 같은 터미널 출력이면 코드.
  `me (홈 폴더)`, `return 키가 고장 났어요`, `command + C`, '~요/다'로 끝나는 문장은 코드가 아니에요. order도 보기마다 정해요:
  자동일 때 보기의 절반 이상이 코드면 짧은 보기(경로 조각 `학교/`처럼 낱말 1~2개)도 코드 글꼴로 맞추고, 낱말 3개 이상인 사람 말
  ('지울 이름이 맞는지 두 번 확인하기')은 그대로 둬요. 배열로 주면 그 보기만 바꿔요(`code: [null, null, false]`).
- choice 보기 배치(자동): 5개 이상이거나 22자 넘는 보기가 있으면 한 줄에 하나. 3개는 아주 짧을 때만(한글 6자 안팎,
  가장 긴 낱말 4자 이하) 3칸, 조금 짧으면(11자·낱말 6자 이하) 900px 넘는 화면에서만 3칸이고 좁으면 한 줄에 하나.
  그 밖(2·4개)은 2칸. 단 띄어쓰기 없는 긴 낱말(`www.example.com`처럼 한글 7~8자 폭을 넘고 `/`가 없는 것)이 있으면 900px
  넘는 화면에서만 2칸(좁으면 한 줄에 하나), 한글 12자 폭을 넘으면 늘 한 줄에 하나(`cols-2-wide` / `is-list`).
  좁은 칸에서 낱말이 쪼개지지 않게 하려는 규칙이에요.
- `art`: 보기가 한 줄에 하나인(`is-list`) choice 퀴즈이고 그림이 너무 가로로 길지 않으면(가로:세로 < 2.2, `artAspect`)
  퀴즈 칸이 820px 넘을 때 [그림 | 질문·보기] 2열(그림은 칸 위에 붙어 있음, 무대 최대 1080px). 그 밖에는 그림을 위에 두고
  높이를 화면 높이에 맞춰 170~320px로 줄여 보기가 첫 화면에 들어오게 한다.
- input: 대소문자만 틀리면 "명령 이름과 옵션은 대소문자를 가려요(맥의 파일·폴더 이름은 대부분 같게 봐 줘요)" 안내,
  한글로 쓰면 사이트 공통 한/영 안내(§2)를 보여 줘요. 정답이 `return`/`enter` 키 이름이면 "다 쓰면 return 키…" 안내 줄을 숨겨요.

### 7.3 terminal — 터미널 실습 (가장 중요)
```js
{ type:'terminal', title, body, say?,
  fs: 'home-basic',            // 프리셋 이름 또는 FsSpec
  cwd: '~',                    // 시작 위치
  view: 'tree' | 'finder' | 'none',   // 왼쪽 그림 패널 (기본 'tree')
  viewRoot: '~',               // 그림의 뿌리 폴더
  showHidden?: true,           // 그림의 '숨김 파일 보기'를 켠 채로 시작 (점 파일·.Trash 를 다루는 스텝)
  tasks: [ {
    goal: '<code>ls</code>를 쳐서 홈 폴더에 뭐가 있는지 보세요',  // HTML
    hint: '엘(l) 에스(s) 두 글자예요',   // 문자열 또는 배열(단계별 힌트: 방향 → 명령 이름 → 거의 정답)
    check: ranOk('ls'),        // content/checks.js 헬퍼 또는 (ctx) => boolean
    solution: ['ls'],          // 자동 테스트가 이 명령을 그대로 쳐서 check 통과를 확인
    praise?: '잘했어요!',
  } ],
}
```
- 과제는 순서대로 하나씩 보인다. 매 명령 실행 후 **현재 과제**의 check를 평가한다.
- 모든 과제 완료 시 complete. 과제가 없으면(`tasks: []`) 자유 연습으로 바로 다음 가능.
- 힌트는 버튼을 누를 때마다 한 단계씩 더 보여 준다(배열일 때). 마지막 단계에서는 정답 명령을 보여 준다(solution[0]).
- 오류가 난 명령 뒤에는 깜빡이 풀이(8.4)가 붙고, 같은 과제에서 3번 연속 틀리면 힌트 버튼이 반짝인다.
- 터미널 상태(vfs)는 스텝마다 새로 만든다(이전 스텝과 독립). 단 같은 스텝 안에서는 이어진다.
- `solution`은 **앞 과제들의 solution을 모두 실행한 상태에서** 실행해 check를 통과해야 한다.
- `say`는 아래 깜빡이 말풍선(레슨 플레이어 코치)에 나온다. 미션 카드 안에는 넣지 않아서 첫 과제가 밀려 내려가지 않는다.
- 미션 카드(과제 판, §9 `createTaskPanel`)는 지금 과제만 크게 보인다: 잠긴 과제는 💡 힌트 버튼 옆 `🔒 남은 미션 N개` 칩 하나로,
  끝낸 과제가 2개 이상이면 `✓ 끝낸 미션 N개 · 펼쳐 보기` 한 줄로 접는다. 카드가 길어져 스스로 스크롤되면 진행(`2 / 5`) 줄은 위에,
  💡 힌트 줄은 아래에 붙어 늘 보이고, 과제를 마치거나 힌트를 펼치면 카드 안에서만(페이지는 그대로) 그 부분으로 스크롤된다
  (지금 과제 줄이 가려지지 않는 만큼만).
- 넓은 화면 배치: [미션 카드 + 나무 그림 | 터미널]. 스텝 높이는 화면 높이 − 206px(520~880px), 나무 그림은 남는 높이를 다 쓰고
  최소 240px(힌트를 펼치는 동안은 170px). 그림 머리의 `↔ 그림 크게`를 누르면 [나무 그림 | 미션 카드 위 · 터미널 아래]로 바뀌어
  그림이 왼쪽 칸 전체를 쓴다(`↩ 원래대로`로 복귀, 고른 배치는 페이지를 새로 열 때까지 다음 터미널 스텝에도 이어짐).
  900px 이하에서는 미션 카드 → 터미널 → 그림(접기 가능) 순서 1열이고 `↔ 그림 크게`는 숨긴다.
  터미널·Finder·코드·키보드 스텝은 무대 위아래 여백을 줄인다(`.stage-wrap.is-wide`).
- 나무 그림은 처음에 그림 칸에 맞춰 크기를 고른다(§9 fs-view). 깊은 폴더에서 시작하면 지금 위치와 그 안의 항목이 보이게 스크롤한다.

check 컨텍스트 `ctx`:
```js
{ line, argv, cmd, exitCode, stdout, stderr,   // 방금 실행한 명령
  cwd,                                          // 실행 후 현재 위치(절대 경로)
  vfs,                                          // vfs 인스턴스 (exists/stat/read 등)
  history,                                      // 지금까지 친 줄 배열
  home }                                        // 홈 폴더 절대 경로
```
`content/checks.js` 헬퍼 (모두 `(ctx)=>boolean` 반환):
`ran(cmd, ...args?)` 명령 이름(과 인자) 일치 · `ranOk(cmd, ...args?)` 같고 exitCode 0 ·
`lineIs(str|RegExp)` · `cwdIs(path)` (`~` 허용) · `exists(path, 'file'|'dir'?)` · `missing(path)` ·
`fileHas(path, text|RegExp)` · `stdoutHas(text|RegExp)` · `all(...checks)` · `any(...checks)` · `not(check)`.
finder 스텝에서도 같은 헬퍼를 쓰며 ctx 모양이 같다(`line/argv` 대신 `action`).

### 7.4 finder — Finder 흉내 GUI 실습
```js
{ type:'finder', title, body, fs, cwd:'~', tasks:[{ goal, hint, check, solution:[FinderAction] }] }
FinderAction = { op:'open', path } | { op:'newFolder', in, name } | { op:'rename', path, to }
             | { op:'move', path, to } | { op:'trash', path } | { op:'select', path }
             | { op:'info', path }            // 정보 가져오기(⌘I)
             | { op:'copy', path, to? }       // to 가 없으면 같은 폴더에 '… 복사본', 있으면 그 폴더로 복사(이름이 겹치면 '… 2')
             | { op:'duplicate', path } | { op:'quicklook', path } | { op:'back' } | { op:'forward' } | { op:'up' }
             | { op:'putBack', path } | { op:'emptyTrash' } | { op:'showHidden', on? }
```
`npm run check`의 Finder 흉내(scripts/check-content.mjs)는 위 op 를 finder-sim `perform()`과 똑같이 처리한다
(이름 겹침·복사본 이름·휴지통 안 새 폴더 금지 등). 한 동작이 뒤따르는 과제까지 만족하면 그 과제들도 함께 통과한다(화면과 같음).
- 사이드바(즐겨찾기: 데스크탑/문서/다운로드/응용 프로그램…), 아이콘 보기, 아래 경로 막대, 뒤로 가기.
- 표준 폴더는 **화면엔 한국어 이름**(데스크탑/문서/다운로드/음악/사진/동영상/공용/응용 프로그램),
  실제 이름은 영어(Desktop/Documents/…). 경로 막대에도 한국어로 보인다(실제 macOS와 같음).
- 조작: 더블클릭으로 열기, 새로운 폴더 버튼, 이름 변경(선택 후 Return 또는 버튼), 끌어서 폴더로 옮기기,
  휴지통으로 이동(⌘Delete 또는 버튼). 접근성을 위해 끌기 대신 '선택 → 이동할 곳 클릭'도 지원.
- `finderSim.perform(action)`은 UI와 테스트가 함께 쓰는 단일 진입점.
- 아이콘 이름표는 Finder처럼 최대 2줄: 낱말(띄어쓰기) 단위로 줄을 바꾸고, 띄어쓰기 없는 긴 이름은 확장자 앞(`좋아하는노래` / `.mp3`)과
  `_`·`-` 뒤에서 먼저 바꾼다(fs-view `finderLabel`이 `<wbr>`을 넣음). 그래도 넘치면 2줄째 끝을 `…`로 줄이고 전체 이름은 `title`로 보인다.
- 아래 경로 막대가 칸보다 길면 늘 오른쪽 끝(지금 폴더)이 보이게 스크롤한다 — 처음 그릴 때도, 창 폭이 바뀔 때도(ResizeObserver).
- 미션 카드는 터미널 스텝과 같은 과제 판(§7.3: 잠긴·끝낸 과제 접기, 진행·힌트 줄 고정). 스텝 높이는 화면 높이 − 206px(520~800px).

### 7.5 keyboard — 단축키/자판 연습
```js
{ type:'keyboard', title, body, mode:'combo', tasks:[{ goal, keys:['meta','c'], capture:true, hint }] }
{ type:'keyboard', title, body, mode:'text', initialText:'…', tasks:[{ goal, hint, check:(ctx)=>bool }] }
```
- combo + capture:true: 실제 keydown(`metaKey`, `shiftKey`, `altKey`, `ctrlKey`, `key`/`code`)을 감지.
  브라우저가 가로채는 조합(⌘Q ⌘W ⌘T ⌘N ⌘Tab ⌘Space 등)은 capture:false로 하고 화면 키보드를 클릭해서 맞힌다.
- 화면 키보드는 맥북 에어 배열(fn/🌐 ⌃ ⌥ ⌘ 표기)이며 눌린 키가 실시간으로 빛난다.
- text 모드: 진짜 textarea에서 ⌘A/⌘C/⌘V/⌘X/⌘Z를 직접 해 본다. ctx = { text, events:[{combo}] }.
- 아직 안 열린 과제는 과제마다 줄을 만들지 않고 `🔒 남은 미션 N개` 칩 하나로 접는다(좁은 화면에서 화면 키보드가 아래로 밀리지 않게).
  과제 판 공통 동작이다(§7.3, §9 `createTaskPanel`).
- 선택 필드 `reveal: false`(스텝 전체) 또는 과제별 `reveal: false` (combo 모드): '눌러 볼 키' 키캡을 숨기고 `?`로 보여 준다.
  한 번 틀리거나 💡 힌트를 누르면 키캡이 보인다(과제가 바뀌면 다시 숨김). 보스 스텝처럼 '단축키를 기억해서 누르기'를 볼 때 쓴다 —
  이때 goal에는 키 이름을 쓰지 말고 하는 일("복사하는 단축키를 눌러요")을 쓴다.

### 7.6 code — HTML 놀이터
```js
{ type:'code', title, body, starter:'<h1>안녕!</h1>', tasks:[{ goal, hint, check:(ctx)=>bool, solution:'<전체 코드>' }] }
```
왼쪽 편집기(textarea, 탭 들여쓰기, 줄 번호), 오른쪽 미리보기 iframe(`sandbox="allow-scripts"`, srcdoc).
ctx = { code, dom }  (dom = DOMParser로 파싱한 Document. iframe 내부에는 접근하지 않는다).
미션 카드는 터미널 스텝과 같은 과제 판(§7.3). 스텝 높이는 화면 높이 − 206px(520~800px), 1100px 이하에서는 위아래로 쌓는다.

### 7.7 real — 진짜 맥에서 해 보기
```js
{ type:'real', title, body, art?, steps:['Spotlight(⌘ Space)를 열어요', …], typeIt?:['pwd','ls'], copy?:['복사해도 되는 글'], checklist:['터미널을 열었어요', …] }
```
체크리스트를 모두 체크하면 complete. **실제 터미널 명령은 `typeIt`**(복사 버튼 없음, "직접 쳐 보세요")으로 보여 준다 —
웹에서 복사한 명령을 터미널에 붙여넣으면 macOS가 경고를 띄우고, 손으로 치는 것이 학습에도 좋다. `copy`는 명령이 아닌 것(글, 주소)만.
선택 필드 `verify: { label:'터미널에 나온 pwd 결과를 붙여 넣어요', pattern:'^/Users/[a-z0-9._-]+/Desktop/탐험대$', example:'/Users/me/Desktop/탐험대', explainFail:'…' }`
가 있으면 실제 터미널 출력을 붙여 넣어 확인해야 complete(정규식 문자열, 앞뒤 공백 무시, 여러 줄이면 아무 줄이나 맞으면 통과).
verify의 선택 필드 `emptyText`(빈 칸으로 확인을 눌렀을 때 글, HTML), `placeholder`(입력 칸 안내 글)로 문구를 바꿀 수 있다.
기본 문구(label·placeholder·빈 칸·실패 안내)는 `typeIt`이 있으면 '터미널 결과' 말투, 없으면 메모 앱 등 어디에나 맞는 중립 말투다.
`pair: true`인 real 스텝은 '보호자와 함께' 띠를 보여 준다.
- `tip`: 팁 상자(HTML 문자열 또는 문자열 배열 — 여러 개면 상자도 여러 개). story의 tip과 같은 모양으로 순서·명령 아래에 보인다.
- `sideBySide`: '🪟 브라우저와 터미널을 나란히 놓는 법' 접는 안내. 기본은 터미널을 쓰는 스텝(`typeIt`이 있거나
  title·body·steps·checklist에 '터미널'이 나올 때)에서만 보이고, `true`면 늘 보이고 `false`면 늘 숨긴다.
- `typeItIn`: `typeIt`을 어디에 칠지. `'terminal'`(기본) | `'finder'` | 짧은 이름표(`'폴더로 이동 칸'`, `'Spotlight'` 등 그대로 씀).
  터미널이 아니면 안내 글이 "⌨️ 복사하지 말고 〈Finder/이름표〉에 한 글자씩 직접 쳐 보세요."로 바뀌고(입력 소스 A 확인 덧말은
  `typeIt`이 모두 영문일 때만), 줄 앞의 `%` 프롬프트 없이 밝은 입력 칸 모양으로 보인다. 이때는 `typeIt`이 있어도 '터미널을 쓰는
  스텝'으로 치지 않는다(verify 기본 문구·`sideBySide` 기본값은 글에 '터미널'이 나오는지로만 정함).
  예: `{ type:'real', title:'폴더로 바로 가기', typeIt:['~/Documents'], typeItIn:'폴더로 이동 칸', checklist:[…] }`.
- `art`가 있으면 900px 넘는 화면에서 [순서·체크리스트 | 그림] 2열(반반, 무대 최대 1120px, 그림 높이는 화면에 맞춰 280~480px).

### 7.8 sort — 분류 게임
```js
{ type:'sort', title, body, buckets:[{ id:'img', label:'사진 폴더', emoji:'🖼️' }],
  items:[{ label:'여행.jpg', emoji:'🖼️', bucket:'img' }], explain }
```
아이템을 끌거나(또는 클릭 후 바구니 클릭) 바구니에 넣는다. 틀리면 되돌아오며 흔들림. 모두 맞히면 complete.
바구니 배치: 2~3개는 한 줄, 4개는 넓은 화면(900px 넘게)에서 한 줄·좁은 화면에서 2×2, 5개 이상은 칸 폭에 맞춰 여러 줄.
바구니 이름은 띄어쓰기에서만 줄을 바꾸고(낱말이 안 쪼개짐), 칸이 좁으면 개수 표시(0/2)가 아랫줄로 내려간다.
그래도 이름은 짧게(한 낱말 6자 안팎) 쓰는 것이 좋다.

### 7.9 (삭제됨) Claude Code 체험
범위에서 뺐다. 터미널 위젯의 일반 모드 훅(`enterMode`)은 남겨 두되 콘텐츠에서 쓰지 않는다.

## 8. 터미널 엔진 (terminal/*)

### 8.1 vfs.js
```js
const vfs = new VFS({ username:'me' })        // /Users/me 가 home
vfs.home                                       // '/Users/me'
vfs.resolve(path, cwd) → 절대 경로 (~, ., .., 연속 / 처리; 존재 여부와 무관)
vfs.stat(abs) → { type:'file'|'dir', name, size, mtime, hidden, localized? } | null
vfs.exists(abs, type?)  vfs.list(abs, { all }) → Entry[] (이름순, macOS ls 정렬과 같게)
vfs.read(abs) → string   vfs.write(abs, text, { append })   vfs.mkdir(abs, { parents })
vfs.remove(abs, { recursive })   vfs.copy(src, dst, { recursive })   vfs.move(src, dst)
vfs.on('change', ({ op, path, from?, to? }) => …)
vfs.toJSON() / VFS.fromSpec(spec, { username })
```
오류는 `VfsError(code, path)` (code: ENOENT, EEXIST, ENOTDIR, EISDIR, ENOTEMPTY, EINVAL)로 던지고,
명령 쪽에서 macOS와 같은 메시지로 바꾼다.
노드 메타: `localized`(Finder 표시 이름, 예: Documents → '문서'), `hidden`(Finder에서 숨김. ls에는 보임 — 예: Library),
`app: true`(응용 프로그램 .app 묶음).

FsSpec(프리셋 정의) — 집 폴더 기준 중첩 객체:
```js
{ 'Desktop/': { '숙제.txt': '수학 숙제: 34쪽', '사진/': {} }, 'Documents/': {}, '.secret': '쉿!' }
```
`/`로 끝나는 키 = 폴더, 문자열 값 = 파일 내용. 표준 폴더(Desktop, Documents, Downloads, Music, Pictures,
Movies, Public, Library)는 프리셋에 없어도 항상 만들어지고 localized 이름이 붙는다. /Applications에는
Safari.app, 계산기.app 등 몇 개가 있다.

### 8.2 parser.js
`parse(line) → { argv: string[], redirect?: { op:'>'|'>>', target } , error? }`
작은따옴표/큰따옴표, 백슬래시 이스케이프, `~` 확장(따옴표 밖 단어 시작), `*`/`?` 글롭(셸이 vfs에서 확장,
맞는 게 없으면 zsh처럼 `zsh: no matches found: *.png`), `>`/`>>` 리디렉션. 파이프(`|`), `&&`, `;`는
지원하되 단순하게: `;`/`&&`로 여러 명령, `|`는 grep/head/tail/wc/sort에 한해.
백슬래시+줄바꿈은 zsh처럼 사라진다(따옴표 밖, 큰따옴표 안). 닫히지 않은 따옴표·끝에 남은 `|`·`&&`·`||`·`\`는
parse 에서는 오류(error)이고, 대화형 실행(아래 `run(line, { interactive: true })`)에서는 zsh처럼 다음 줄을 이어 받는다.

### 8.3 shell.js
```js
const sh = new Shell({ vfs, username, hostname:'MacBook-Air', env })
sh.cwd  sh.prompt() → { user:'me@MacBook-Air', path:'~', symbol:'%' }   // 'me@MacBook-Air ~ %'
await sh.run(line, { interactive? }) → { stdout, stderr, exitCode, argv, cmd, clear?: true, open?: OpenRequest, say?: string,
                       enterMode?: 'claude', notes?: Note[], incomplete?: kind, ps2?: string }
sh.complete(line, cursor) → { completed, options[] }    // Tab 자동완성(명령 이름 + 경로)
sh.history
```
프롬프트 경로 표시는 zsh 기본(`%1~`)처럼 **마지막 폴더 이름만** (홈이면 `~`).

이어 받기(PS2): `run(line, { interactive: true })`에서 줄이 덜 끝났으면(닫히지 않은 `"`/`'`, 끝의 `|`·`&&`·`||`·`\`)
실행하지 않고 `{ incomplete: 'dquote'|'quote'|'pipe'|'cmdand'|'cmdor'|'backslash', ps2: 'dquote> ' … }`를 돌려준다
(기록에도 안 남음). 각 종류의 첫 번째에만 깜빡이 안내(note)가 붙는다. 다음 줄은 호출하는 쪽이 `앞줄 + '\n' + 새 줄`로 다시 run 한다
(term-view 가 해 줌). 내보내는 도우미: `continuationKind(parseError) → kind|null`, `continuationPrompt(kind) → 'dquote> '`(backslash 는 `'> '`).
interactive 가 아니면(check-content·solution 실행) 예전처럼 오류로 끝난다. 따옴표 안 줄바꿈이 든 인자로 명령이 실패하면
풀이는 "따옴표는 한 줄 안에서 닫아요" 한 줄로 바뀌고 `fix`(줄바꿈을 뺀 명령)가 붙는다.

### 8.4 commands.js — macOS(zsh + BSD 도구)와 같은 동작·오류 문구
필수: `pwd ls(-a -l -G -1 -F -R) cd(인자 없음=홈, -, ..) mkdir(-p) touch cat echo(-n) rm(-r -f -i 거부 안내) rmdir
cp(-r) mv open(. 폴더 파일 -a) say clear history whoami date cal man help(사이트 전용 도움말) which tree(macOS엔 기본으로
없다는 점을 알려 주고 사이트 전용 그림 출력) head tail wc grep sort file exit`. 그 외: `sudo`(체험용으로 거부 + 설명),
`python3`/`node`/`git`/`brew`/`code`(설치·환경이 필요하다는 친절 안내 메시지), 그 외 → `zsh: command not found: X`.
`claude`: 실제 맥처럼 `zsh: command not found: claude` (범위에서 뺌).

오류 문구 예(실제 macOS 기준, 조사로 확정):
`zsh: command not found: sl` · `cd: no such file or directory: abc` · `cd: not a directory: a.txt` ·
`ls: abc: No such file or directory` · `cat: abc: No such file or directory` · `cat: 폴더: Is a directory` ·
`mkdir: abc: File exists` · `rm: abc: is a directory` · `rm: abc: No such file or directory` ·
`rmdir: abc: Directory not empty` · `zsh: no matches found: *.png`.
`mkdir` 오류 이름은 Apple file_cmds `mkdir.c`와 같다: -p 없이 부모가 없으면 **부모 경로**(`mkdir a/b` → `mkdir: a: No such file or directory`,
`mkdir /x/y` → `mkdir: /x: …`), `-p`면 막힌 곳까지의 앞부분, 이미 있으면 적은 이름 그대로(`mkdir: a: File exists`).
오류 뒤에 깜빡이의 **친절한 한국어 풀이**를 한 줄 덧붙인다(별도 스타일, 실제 터미널엔 없다는 표시).
풀이(note) 모양: `{ kind:'info'|'error'|…, text, fix?, suggestion? }`. `fix`(고친 명령 한 줄 전체) 또는 `suggestion`(첫 낱말만 바꿀 명령 이름)이
있으면 term-view 가 풀이 옆에 **'다시 치기'** 버튼을 보이고, 누르면 입력 칸에 고친 줄을 넣어 준다(`fix`가 먼저).

### 8.5 hangul.js
`toQwerty('ㅣㄴ') → 'ls'`, `looksLikeKoreanTypo(word) → string|null`. 명령 자리에 한글 자모가 들어오면
`zsh: command not found: ㅣㄴ` 다음에 "한/영 전환을 안 했나 봐요. 혹시 `ls`를 치려던 거예요?"를 보여 준다.
완성형 음절(예: '니')도 자모로 분해해 변환한다.

## 9. 위젯

- **term-view.js**: `new TermView(container, { shell, onCommand(result, ctx) })`.
  화면 구성: 맥 창 모양(빨노초 점, 제목 `me — -zsh — 80×24`), 출력 영역, 입력 줄(실제 `<input>`으로
  IME 지원 + 깜빡이는 블록 커서 연출). ↑/↓ 기록, Tab 자동완성, ⌃C(줄 취소 `^C`), ⌃L·⌘K(지우기),
  Enter 실행. 클릭하면 입력에 포커스. 출력은 텍스트로만 넣는다(innerHTML 금지, 색은 span 클래스).
  `open` 결과는 popup-window를 띄우고, `say`는 speech.js로 읽어 준다(한국어 음성).
  `api.type(line)`(테스트·데모용: 한 줄 입력+실행), `api.focus()`, `api.destroy()`.
  덜 끝난 줄(§8.3 이어 받기)이면 `dquote> ` 같은 이어 받기 프롬프트를 보이고 다음 줄과 `\n`으로 이어 다시 실행한다.
  이어 받는 중 ⌃C 는 `^C`를 찍고 새 프롬프트로 돌아간다(모은 줄은 버림). 이어 받는 중에는 onCommand 를 부르지 않는다.
  여러 줄 명령(이어 받기로 `\n`이 들어간 줄)을 ↑로 다시 부르면 입력 칸에는 줄바꿈 자리에 `⏎`(`NEWLINE_MARK`)를 보여 주고,
  그대로 return 하면 원래 `\n`으로 되돌려 같은 명령을 실행한다(`<input>`은 줄바꿈을 지우기 때문). 아이가 입력 칸을 비우면
  표시 모드가 풀린다(그 뒤에 직접 친 `⏎`는 글자 그대로). 순수 도우미 `toInputLine`·`fromInputLine`을 내보낸다.
- **fs-view.js**: `new FsView(container, { vfs, root, getCwd, mode:'tree'|'finder', showHidden?, toolbar?, toolsHost?, select?, onPick? })` — vfs를 그림으로.
  `showHidden: true`면 '숨김 파일 보기'를 켠 채 시작. 홈 폴더 칸 이름표는 `~ 홈 폴더`.
  **처음 크기 맞추기**(`fitTree`, 순수 함수로 내보냄): 그림 칸 크기(ResizeObserver)를 보고 보통 크기 → 촘촘하게(잎이 2개 이상이면 목록,
  목록은 4줄마다 옆 칸으로) → 작은 아이콘(`TREE_COMPACT`) → 깊은 곳 접기(`+N` 칩) 순서로 해 보고, 글자가 12px 이상으로 보이는 첫 방법을 쓴다.
  없으면 나무 전체가 0.7배(`FIT_MIN`) 이상으로 들어가는 방법, 그래도 안 되면(깊은 나무) 0.8~1배로 그리고 지금 위치 + 그 안의 항목
  (되면 부모까지)이 보이게 스크롤한다. −/+ 는 0.6~1배 단계(아이가 고른 크기는 유지), 아이가 펼친 폴더 쪽으로 스크롤한다.
  내보내는 순수 도우미: `buildTreeModel`, `layoutTree(root, { metrics, pack, maxRows })`, `treeWires(root, { metrics })`, `fitTree`, `nodesBox`, `cwdFocusBoxes`, `TREE`, `TREE_COMPACT`,
  `labelBreaks(name)`(Finder식 줄바꿈 조각: 확장자 앞, `_`·`-` 뒤 — `'줄넘기노래.mp3'` → `['줄넘기노래', '.mp3']`)와
  `finderLabel(name)`(그 조각 사이에 `<wbr>`을 넣은 노드 배열, finder-sim 아이콘 이름표와 Finder 모드 그림이 씀).
  나무(위에서 아래로 뻗는 폴더 그림, 폴더=노란 폴더 아이콘, 파일=확장자별 아이콘·색), 현재 위치에
  깜빡이가 서 있음, 새로 생긴 노드는 '뿅' 애니메이션, 지워진 노드는 사라지는 애니메이션.
  숨김 파일(이름이 .으로 시작)은 흐리게 또는 숨김 토글. 노드가 많으면 접기/스크롤.
- **finder-sim.js**: 7.4 참고. `new FinderSim(container, { vfs, cwd, onAction(action, ctx) })`, `perform(action)`.
- **mac-keyboard.js**: `new MacKeyboard(container, { highlight:[], onCombo(combo), capture })`.
- **html-playground.js**: `new HtmlPlayground(container, { starter, onChange(ctx) })`.
- **popup-window.js**: `openWindow({ kind:'text'|'browser'|'finder'|'image', title, content | vfs+path, foot? })` —
  사이트 위에 뜨는 맥 창 모양 대화상자, ⌘W/Esc/빨간 점/오른쪽 위 **'닫기 esc'** 버튼으로 닫기. browser 종류는 sandbox iframe(srcdoc).
  창의 종류 클래스는 `pw-kind-${kind}`(안쪽 `.pw-image`·`.pw-url` 같은 부품 클래스와 겹치지 않게). `foot`(문자열)을 주면 창 아래 안내 줄을 바꾼다
  (text 기본: '텍스트 편집기로 열었어요. 연습장이라 고칠 수는 없어요.'; Finder 훑어보기는 '훑어보기로 열었어요.').
- **ui/steps/terminal.js** `createTaskPanel(step, ctx, { kicker?, showSay?, solutionView?, onUseSolution?, useLabel?, emptyText?, collapseLocked?, collapseDone? })`
  — terminal·finder·code·keyboard 스텝이 함께 쓰는 과제 판. `showSay: false`면 카드 안 say 줄을 숨긴다(터미널 스텝은 코치 말풍선으로 보냄).
  `collapseLocked`(기본 true): 잠긴 과제를 힌트 버튼 옆 `🔒 남은 미션 N개` 칩 하나로 접는다(좁은 판에서는 덧말 없이).
  `collapseDone`(기본 true): 끝낸 과제가 2개 이상이면 `✓ 끝낸 미션 N개 · 펼쳐 보기` 한 줄(누르면 펼치기/접기)로 접는다.
  둘 다 false면 예전처럼 과제마다 한 줄. 카드 순서: 머리(진행) → 제목·본문 → 과제 목록 → 칭찬 → 💡 힌트 줄 → 힌트 → 완료.
  카드(또는 카드를 담은 칸 `.sf-left`·`.sc-left`)가 스스로 스크롤되는 900px 넘는 화면에서는 머리와 힌트 줄이 위·아래에 붙고,
  가려진 내용이 있으면 그림자(`tp-more-above`/`tp-more-below`)로 알린다. 힌트를 펼친 동안 판에 `is-hinting`이 붙는다.
- **ui/steps/* 렌더러 계약**: `(step, ctx) => { el, destroy?, ownsSay?, stageClass? }`. `stageClass`(문자열, 공백으로 여러 개)는
  레슨 플레이어가 무대(`.stage`)에 붙인다 — 그림이 있는 story/real/quiz가 무대를 넓힐 때 쓴다(`is-story-art` 1180px ·
  `is-real-art` 1120px · `is-quiz-art` 1080px).

## 10. 아트 (art/*)

`art(name, opts) → SVG 문자열`. 크기는 viewBox 기반, 너비 100%. 한국어 라벨 포함 가능.

공용 그림(art/common.js) 옵션 중 자주 쓰는 것:
- `keyboard { highlight:[…], labels=true, compact, theme, combo?, capsOn? }` — 위쪽 이름표는 `combo: true`면 `[⌘ command] + [C]`처럼
  '+'로 잇고, `false`면 따로따로 늘어놓는다. 안 주면 어림: 조합 키(⌘ ⇧ ⌥ ⌃ fn) 1개 이상 + 다른 키 딱 1개일 때만 조합
  (⌘C, ⇧⌘Z, control+스페이스 바, fn+control+←). caps lock 이름표는 ⇪ 기호. caps lock 키의 작은 점은 불빛(LED)이고
  평소엔 꺼진 어두운 점, `capsOn: true`면 초록으로 켜진다. 이름표가 폭 620을 넘으면 두 줄로 나뉜다.
- `macbook { highlight, labels }` · `desktop { highlight, labels }` — `labels: false`를 **직접 주면** 강조한 곳의 이름표도 숨긴다
  ('여기는 어디?' 퀴즈용 — macbook 단자 돋보기 속 단자 이름과 그림 제목(title)도 숨김). 안 주면 예전처럼 강조한 곳 이름표 하나만 보인다. `labels: true`는 모든 이름표.
- `combo { keys, caption?, sub?, pressed?, theme?, wide? }` — 그림 폭을 내용에 맞춰 360~640으로 줄여서 이야기 카드에서도 키가 크게 보인다
  (`wide: true`면 예전처럼 늘 640). 화살표 키는 큰 화살표 + '왼쪽/오른쪽/위/아래' 이름으로 그린다(kit `comboKeys`도 같음).
- kit `finderWindow({ sidebar: false })` — 사이드바가 없으면 도구 막대(‹ › 제목)가 창 버튼 오른쪽부터 시작한다.

필요한 그림 목록은 CURRICULUM.md의 각 레슨에서 `art:` 이름으로 정하고, art 레지스트리가 모두 제공해야 한다.
없는 이름을 요청하면 개발 중에는 빨간 자리표시 상자를 그린다(check-content가 미리 잡아냄).

## 11. 테스트

- `npm test` → `node --test test/unit` : vfs/parser/shell/명령 오류 문구/hangul/store/콘텐츠 스키마.
- `npm run check` → `scripts/check-content.mjs` : 모든 유닛/레슨/스텝 스키마, id 중복, art 이름 존재,
  quiz answer 범위, terminal/finder 과제의 solution을 **헤드리스로 실제 실행**해서 check 통과 확인.
  스텝·과제에 화면이 쓰지 않는 키(오타 `hints`, story 가 아닌 곳의 `tips` 등)가 있으면 **경고**한다(`tip`은 story·real 에서 지원).
  Finder 흉내는 finder-sim `perform()`과 같게 `info`, `copy`(+`to`) 등 §7.4 의 op 를 모두 처리한다.
  모듈로 불러 쓸 수 있다: `{ finderApply, finderStart, runFinderStep, checkKeys, warnings, errors }`(직접 실행할 때만 검사를 돈다).
- `npm run test:e2e` → Playwright(chromium)로 사이트를 띄우고 모든 레슨을 처음부터 끝까지 자동 완주
  (퀴즈는 정답 클릭, 터미널은 solution 입력, finder는 perform, real은 체크) + 콘솔 오류 0개 확인 +
  900px 이하 레이아웃 스크린샷. 드라이버(test/e2e/driver.mjs)는 '다음'을 누르기 전에 열린 팝업 창을 닫는다(`closePopups(page)` 내보냄).

## 12. 배포

`infra/` Terraform: 비공개 S3 버킷 + CloudFront(OAC, HTTPS 리디렉트, 보안 헤더 정책, gzip/brotli) +
Route53 A/AAAA 별칭. 호스팅 영역은 변수로 받고, ACM 인증서(us-east-1)는 변수로 받거나 비워 두면 Terraform이 만든다.
`site/` 파일(개발용 `site/dev/`와 점 파일 제외)도 Terraform이 `Cache-Control: no-cache`로 올리므로 따로 배포 스크립트나
캐시 무효화가 없다(`cd infra && terraform apply`). 자세한 절차는 docs/DEPLOY.md.
