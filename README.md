# MacBook Lab (learn-macbook)

맥북을 처음 쓰는 초등 고학년과 예비 중학생을 위한 한국어 학습 사이트예요. 단축키로 정리한 메모를 캡처하고, 그 파일을 Finder에서 찾고, 같은 위치를 경로와 터미널로 표현해 봐요. 마지막엔 블록으로 로봇을 움직이며 프로그램을 고쳐 봐요.

> A Korean-language Mac learning site for older elementary students. Interactive lessons, a simulated Finder and shell, browser-local progress, no sign-in or build step.

[초등 6학년 커리큘럼 검토와 권장 진도](docs/REVIEW.md) · [전체 레슨과 실습 목록](docs/CURRICULUM.md) · [개발 명세](docs/SPEC.md)

## 무엇을 배우나요

| 유닛 | 레슨 | 예상 시간 | 주요 활동 |
|---|---:|---:|---|
| 1. 맥북 첫걸음 | 10 | 76분 | 트랙패드 제스처, 한/영 전환, 앱과 창, 단축키, 캡처 |
| 2. 파일과 폴더 | 9 | 66분 | Finder에서 파일 만들기·이름 바꾸기·이동·복사·복구, 확장자와 파일 정보 |
| 3. 폴더 구조와 경로 | 5 | 38분 | 폴더 나무, 홈 폴더, 표시 이름, 절대 경로와 상대 경로 |
| 4. 터미널 기초 | 8 | 60분 | 프롬프트, `pwd` `ls` `cd`, 자동 완성, 오류 읽기, 보물섬 탐색 |
| 5. 컴퓨터의 원리 | 8 | 62분 | CPU·메모리·저장장치, 0과 1로 아이콘 만들기, 파일 크기와 문제 해결 |
| 6. 터미널 활용 | 8 | 64분 | 파일 생성과 복사, 이동, 숨김 파일, 삭제 전 확인, 쿠키 사건 추리 |
| 7. 인터넷과 웹 | 7 | 51분 | 웹 주소, 요청과 응답, HTML 편집, 검색과 출처, 클라우드 공유 |
| 8. 디지털 안전 | 7 | 53분 | 계정, 가짜 메시지, 개인정보와 저작권, AI 답변 검토, 휴식 |
| 9. 알고리즘 | 6 | 43분 | 로봇을 움직이는 블록으로 순서·반복·조건·디버깅 연습 |

9개 유닛, 68개 레슨, 510단계예요. 레슨에 표시된 예상 시간은 각각 6~9분이고 합계는 8시간 33분이에요. 실제 실습과 복습 시간은 아이의 속도에 따라 달라져요.

## 시작하는 방법

- 학습 홈에서 바로 시작해요. 별명은 선택 사항이에요. 유닛을 누르면 레슨별 예상 시간과 보호자 동반 표시를 볼 수 있어요.
- 순서대로 레슨이 열려요. 유닛 8 디지털 안전은 처음부터 선택할 수 있어요. 보호자 메뉴의 설정에서 모든 레슨을 열 수도 있어요.
- 브라우저 속 터미널과 Finder는 연습용이에요. macOS의 zsh와 일부 명령을 흉내 내고, 오류에 한국어 설명을 붙여요. 실제 맥의 파일은 그대로예요.
- ‘내 맥에서 실습하기’에서는 기기로 옮겨 연습해요. 실제 터미널 활동은 보호자와 함께 명령을 읽고 한 줄씩 직접 입력해요.
- 설명 그림은 확대할 수 있어요. 유닛 5에서 0과 1로 그린 그림은 프로필 아이콘으로 쓸 수 있어요. 오늘의 복습은 헷갈린 문제를 우선으로 최대 세 문제를 골라요. 유닛을 마치면 배지와 함께 설명해 볼 질문이 나와요.
- 진도와 터미널 연습실 파일은 이 브라우저에 저장해요. 보호자 → 진도 관리에서 백업 코드를 만들 수 있어요. 연습실 파일과 명령 기록은 백업에 포함되지 않아요.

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
npm run check                     # 콘텐츠 구조, 그림, 자동으로 확인할 수 있는 미션 풀이 검사
npm run test:e2e                  # 브라우저에서 모든 레슨을 처음부터 끝까지 자동으로 풀어요
npm run test:all
```

한 단원만 브라우저로 돌리기: `E2E_UNIT=files npm run test:e2e`

## 폴더 구조

```
site/                 배포되는 정적 사이트 (index.html, 404.html, assets, css, js, sandbox)
  assets/             학습 홈의 WebP 표지
  js/core/            저장소, 라우터, DOM 도우미
  js/terminal/        터미널 엔진 (가상 파일 시스템, 파서, zsh 흉내, 명령들) — DOM 없음
  js/widgets/         터미널 화면, Finder 흉내, 화면 키보드, HTML 연습장, 로봇
  js/ui/              학습 홈과 프로필, 레슨 플레이어, 복습, 배지, 보호자 안내
  js/content/units/   단원별 레슨 (u1-mac.js …)
  js/art/             SVG 그림 (kit.js 기본 도구 + 단원별 그림)
  sandbox/frame.html  아이가 쓴 HTML을 안전하게 보여 주는 격리 프레임
  dev/                그림 갤러리(개발용, 배포하지 않음)
config/               보안 헤더 (로컬 서버와 CloudFront가 같이 씀)
infra/                AWS 배포 (Terraform: S3 + CloudFront + ACM + Route 53)
scripts/              개발 서버, 콘텐츠 검사, 스크린샷 도구, 배포(S3 업로드)
docs/                 설계(SPEC), 커리큘럼, 그림 가이드, 배포 안내, 조사 자료
test/                 단위 테스트, 브라우저 E2E 테스트
```

## 배포

S3(비공개) + CloudFront + ACM 인증서 + Route 53을 Terraform으로 만들고, `site/` 파일은 `npm run deploy`(`aws s3 sync`)로 올려요. 도메인 같은 값은 `infra/terraform.tfvars`(git에 올리지 않음)에 넣어요. 자세한 방법은 [docs/DEPLOY.md](docs/DEPLOY.md)를 보세요.

```sh
cd infra
cp terraform.tfvars.example terraform.tfvars   # domain_name, route53_zone_id 채우기
terraform init && terraform apply             # 인프라 만들기 (처음 한 번, 인프라가 바뀔 때)
cd .. && npm run deploy                       # site/ 올리기 (내용을 고칠 때마다)
```

## 기여하기

- 레슨을 고치거나 더할 때는 [docs/SPEC.md](docs/SPEC.md) §7(콘텐츠 형식)과 [docs/CURRICULUM.md](docs/CURRICULUM.md) §0(설계 원칙)을 먼저 읽어 주세요.
- 맥 메뉴와 단축키는 Apple의 한국어 자료로 확인해요. 모형과 실제 동작의 차이나 버전별 차이가 있으면 안내해 주세요.
- 고친 뒤에는 `npm run test:all`이 통과해야 해요.
- 개인정보(이름, 이메일, 계정 ID 등)를 파일에 넣지 마세요.

## 라이선스

[MIT](LICENSE)
