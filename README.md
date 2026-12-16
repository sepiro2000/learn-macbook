# learn-macbook

**깜빡이와 함께 배우는 맥북과 컴퓨터.** 초등 고학년·예비 중학생이 브라우저에서 맥북 쓰는 법, 파일과 폴더, 터미널, 컴퓨터와 인터넷의 기본 개념을 그림과 실습으로 배우는 사이트예요.

> A free, open-source Korean learning site for kids (about 11–13) who are new to the Mac: trackpad & shortcuts, files and folders, paths, the macOS Terminal (an in-browser emulator faithful to zsh + BSD tools), how computers and the internet work, digital safety and algorithmic thinking. Static site, no build step, no tracking.

## 무엇을 배우나요

| 단원 | 내용 |
|---|---|
| 1. 맥북 조종법 | 트랙패드 제스처, 특별한 키, 한/영 전환, 앱과 창, 단축키, 화면 찍기, 창 나란히 놓기 |
| 2. 파일과 폴더 마을 | 파일·폴더·확장자, Finder, 만들기·이름 바꾸기·옮기기·복제, 휴지통, 정보 가져오기 |
| 3. 컴퓨터 속 지도 | 폴더 나무, 경로를 주소처럼 읽기, 홈 폴더, 절대·상대 경로 |
| 4. 터미널 첫걸음 | 프롬프트 읽기, `pwd` `ls` `cd`, tab 자동 완성, 오류 메시지 읽기, 진짜 터미널 열기 |
| 5. 컴퓨터 속 세상 | 하드웨어와 소프트웨어, CPU·메모리·저장 장치, 비트와 픽셀, 용량 단위 |
| 6. 터미널로 만들고 정리하기 | `mkdir` `touch` `echo` `cat` `cp` `mv` `rm` `open` `say`, 숨김 파일, 별표(*), 쿠키 사건 추리 |
| 7. 인터넷과 웹 | 인터넷과 웹의 차이, 주소(URL) 읽기, 요청과 응답, 웹페이지는 HTML 파일, 클라우드 |
| 8. 안전한 디지털 생활 | 비밀번호, 개인정보, 가짜 메시지 구별, 가짜 '사람 확인' 함정, 저작권, AI를 똑똑하게 쓰기, 건강한 습관 |
| 9. 생각하는 법: 알고리즘 | 순서, 반복, 조건, 디버깅을 블록 로봇으로 연습 |

레슨 하나는 5~8분이에요. 그림 한 장, 개념 하나, 실습 하나, 확인 퀴즈 2~3문제로 짜여 있어요. 자세한 설계는 [docs/CURRICULUM.md](docs/CURRICULUM.md)에 있어요.

## 특징

- **직접 해 보는 실습**: 브라우저 안의 연습용 터미널과 Finder에서 마음껏 명령을 치고 파일을 옮겨요. 진짜 컴퓨터의 파일은 바뀌지 않아요.
- **진짜 맥과 똑같은 터미널**: 프롬프트(`me@MacBook-Air ~ %`), zsh와 BSD 명령의 출력·오류 문장을 그대로 흉내 내고, 오류마다 한국어 "깜빡이 풀이"를 붙여요. 한/영을 안 바꾸고 친 `ㅣㄴ`은 `ls`로 알아채요.
- **진짜 맥에서 해 보기**: 몇몇 레슨은 실제 맥의 터미널과 설정에서 하는 미션이에요. 명령은 복사하지 않고 직접 쳐요.
- **그림으로 설명**: 모든 그림은 코드로 그린 SVG예요(외부 이미지·폰트 없음).
- **복습과 배지**: 헷갈린 문제가 먼저 나오는 '오늘의 복습', "이제 ○○를 할 수 있어요" 배지. 순위표나 벌점은 없어요.
- **개인정보 없음**: 진도는 브라우저(localStorage)에만 저장해요. 서버, 계정, 광고, 추적이 없어요. 다른 브라우저로 옮길 땐 '진도 코드'를 써요.

## 로컬에서 실행하기

Node.js 20 이상이 필요해요. 사이트 자체는 의존성이 없어요.

```sh
npm run serve          # http://localhost:5173
```

`site/` 폴더를 정적 파일 서버로 열어도 돼요. 단, 보안 헤더(CSP)까지 같게 보려면 `npm run serve`를 쓰세요.

## 테스트

```sh
npm install                       # 테스트용 playwright
npx playwright install chromium   # 처음 한 번
npm test                          # 단위 테스트 (터미널 엔진, 저장소, 라우터 등)
npm run check                     # 콘텐츠 검사: 모든 미션의 정답을 엔진으로 직접 실행해 봐요
npm run test:e2e                  # 브라우저에서 모든 레슨을 처음부터 끝까지 자동으로 풀어요
npm run test:all
```

한 단원만 브라우저로 돌리기: `E2E_UNIT=files npm run test:e2e`

## 폴더 구조

```
site/                 배포되는 정적 사이트 (index.html, 404.html, css, js, sandbox)
  js/core/            저장소, 라우터, DOM 도우미
  js/terminal/        터미널 엔진 (가상 파일 시스템, 파서, zsh 흉내, 명령들) — DOM 없음
  js/widgets/         터미널 화면, Finder 흉내, 화면 키보드, HTML 연습장, 로봇
  js/ui/              지도, 레슨 플레이어, 스텝 종류별 화면
  js/content/units/   단원별 레슨 (u1-mac.js …)
  js/art/             SVG 그림 (kit.js 기본 도구 + 단원별 그림)
  sandbox/frame.html  아이가 쓴 HTML을 안전하게 보여 주는 격리 프레임
  dev/                그림 갤러리(개발용, 배포하지 않음)
config/               보안 헤더 (로컬 서버와 CloudFront가 같이 씀)
infra/                AWS 배포 (Terraform: S3 + CloudFront + ACM + Route 53)
scripts/              개발 서버, 콘텐츠 검사, 스크린샷 도구
docs/                 설계(SPEC), 커리큘럼, 그림 가이드, 배포 안내, 조사 자료
test/                 단위 테스트, 브라우저 E2E 테스트
```

## 배포

S3(비공개) + CloudFront + ACM 인증서 + Route 53을 Terraform으로 만들어요. 도메인 같은 값은 `infra/terraform.tfvars`(git에 올리지 않음)에 넣어요. 자세한 방법은 [docs/DEPLOY.md](docs/DEPLOY.md)를 보세요.

```sh
cd infra
cp terraform.tfvars.example terraform.tfvars   # domain_name, route53_zone_id 채우기
terraform init && terraform apply
```

## 기여하기

- 레슨을 고치거나 더할 때는 [docs/SPEC.md](docs/SPEC.md) §7(콘텐츠 형식)과 [docs/CURRICULUM.md](docs/CURRICULUM.md) §0(설계 원칙)을 먼저 읽어 주세요.
- 맥의 메뉴 이름·단축키·터미널 출력은 진짜 맥과 똑같아야 해요. 확실하지 않으면 빼는 게 나아요.
- 고친 뒤에는 `npm run test:all`이 통과해야 해요.
- 개인정보(이름, 이메일, 계정 ID 등)를 파일에 넣지 마세요.

## 라이선스

[MIT](LICENSE)
