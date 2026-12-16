
# 국제 표준과 교육학: 만 12세(초6→중1)에게 맥, 파일 시스템, 터미널, AI 코딩을 가르치는 근거

조사 기준일은 2026-12-13입니다. CSTA 2026 표준 원문(PDF 텍스트 추출), 영국 교육부 원문, Terminus 소스코드처럼 1차 자료를 직접 열어 확인한 내용과 2차 자료로만 확인한 내용은 따로 표시했습니다.

---

## 1. CSTA 컴퓨터과학 표준: 2017판과 2026 개정판

### 1-1. 중요한 변화: 2026년 여름 개정판이 나왔습니다
- 공식 명칭은 **"2026 CSTA PK–12 Computer Science Standards"**입니다. CSTA 문서의 일정표에 "Summer 2026 Published"라고 적혀 있습니다. 2017년 이후 처음 나온 대규모 개정이고, 라이선스는 CC BY-NC-SA 4.0입니다.
- 개념 영역이 5개로 다시 짜였습니다. **Algorithms & Design / Programming / Data & Analysis / Systems & Security / Computing & Society**입니다. 2017판의 Computing Systems와 Networks & the Internet은 **Systems & Security** 하나로 합쳐졌습니다.
- 학년 구분과 시수 가정도 달라졌습니다. 초등(PK–5)은 **학년별** 표준이고 연간 20–40시간의 CS 학습을 가정합니다. 중학교(6–8)는 **학년군(grade band)**으로 묶이고, 학년군 전체에서 **1년짜리 과목 분량**을 가정합니다.
- 식별자는 `E5-SYS-HW-12`(5학년), `MS-PRO-RD-18`(중학교) 같은 형식입니다. 2017판 코드(`2-CS-01` 등)와 번호 체계가 다릅니다.
- AI는 별도 영역으로 떼지 않고 모든 영역 안에 녹여 넣었습니다. 프로그래밍 영역 서술에 다음 문장이 있습니다. *"In a world where AI assistants can generate code based on a prompt, the ability to read and interpret code is increasingly important... In middle school, students analyze how key programming constructs work and examine AI-generated code."*

### 1-2. 이 사이트와 관련 있는 2026 표준 (원문 PDF에서 확인)

**5학년 (E5, 만 10–11세): 아이가 이미 갖췄어야 하는 수준**
- **E5-SYS-HW-12**: Explain how hardware and software components... work together to perform input and output operations, processing, and storage. 경계 진술(Boundary Statement)은 키보드 입력→메모리→처리→화면 출력 같은 일상 예시와 역할극을 권장합니다. 논리 게이트, 이진수, 진법은 다루지 않아도 된다고 합니다.
- **E4-SYS-HW-12**: Apply a basic troubleshooting process. 재시작, 연결 확인, 앱 종료 후 다시 열기가 해당합니다.
- **E3-SYS-HW-12**의 경계 진술: *"Students do not need to learn about operating system structures, cloud storage administration, or version control systems."*
- **E5-SYS-SE-13**: CIA triad(기밀성·무결성·가용성)를 설명합니다.
- **E5-PRO-TR-08**: Debug a program using systematic strategies. 경계 진술에 "reproducing the problem, **reading error messages**, tracing code, changing one element at a time"가 명시되어 있습니다.
- **E5-SOC-HU-18**: Evaluate when it is appropriate to use or not use computing technologies.
- **E5-ALG-ML-02**: Train a machine learning model to make a classification or prediction.

**중학교 (MS, 6–8학년, 만 11–14세): 예비 중학생의 목표선**
- Algorithms & Design
  - MS-ALG-PS-02: 흐름도나 의사코드로 알고리즘을 모델링합니다.
  - MS-ALG-PS-03: 주어진 입력으로 알고리즘이 맞는지 검증합니다.
  - **MS-ALG-PS-05**: *Use an AI tool to generate outputs that assist in solving a computational problem.* 경계 진술은 "focus on **interpreting and assessing AI outputs**, not building or programming AI systems"입니다. 생성형 AI 사용이 금지된 환경이면 교사가 만든 출력을 검증하는 것으로 대체할 수 있습니다.
  - MS-ALG-ML-06~08: 머신러닝이 분류·예측을 만드는 방식을 가설로 세우고, 학습 데이터 품질과 편향, 모델의 한계를 다룹니다.
- Programming
  - MS-PRO-PD-12: 절차(함수)를 사용합니다.
  - **MS-PRO-PD-13**: *Use reference documentation...* 오류 메시지를 검색해 원인을 찾는 활동이 포함됩니다.
  - **MS-PRO-PD-14**: 저작권 표시(attribution)와 지식재산의 중요성을 정당화합니다. "learning from others' code vs plagiarizing"을 구분합니다.
  - MS-PRO-VD-16: 여러 자료형의 변수를 다룹니다.
  - MS-PRO-RD-17: 반복·선택·변수·절차의 역할을 분석합니다.
  - **MS-PRO-RD-18**: *Analyze AI-generated code for accuracy and usability.* 경계 진술은 "evaluate whether any functions used actually exist, identify flaws in logic, and describe... complexity and readability"이고, *"Students are not expected to... generate code with AI themselves."*라고 덧붙입니다.
  - MS-PRO-TR-19: 체계적으로 테스트하고 개선합니다. 예시 중 하나가 "using AI to make suggestions"입니다.
- Data & Analysis
  - **MS-DAT-DC-22**: 데이터와 **메타데이터**. 경계 진술에 "viewing file properties"와 사진의 시간·위치 정보 예시가 있습니다.
  - MS-DAT-DC-23: 스프레드시트로 정렬·필터·그룹·요약합니다.
  - MS-DAT-IM-28: 개인정보와 메타데이터 수집의 이익과 위험을 다룹니다.
- Systems & Security
  - MS-SYS-HW-30: 사용자 요구에 따라 컴퓨팅 시스템을 비교합니다(저장 용량, 배터리 등).
  - MS-SYS-SE-32: CIA triad를 지키지 않았을 때의 결과를 설명합니다.
  - **MS-SYS-SE-33**: 피싱, 악성코드, 랜섬웨어, 사회공학 공격과 예방법(강한 비밀번호, 다중 인증)을 평가합니다. 경계 진술에 "do not need to break into systems"가 있습니다.
  - **MS-SYS-NT-34**: 패킷 분할·전송·재조립을 모델링합니다.
  - MS-SYS-NT-35: 인터넷의 회복력을 설명합니다.
- Computing & Society
  - **MS-SOC-ET-40**: *Evaluate when it is appropriate to use AI... based on their capabilities, limitations, and environmental impacts.*
  - MS-SOC-HU-43: 사용자의 결정이 윤리적·사회적 결과를 낳는다는 점을 분석합니다.
- 중학교 수준에서 **기대하지 않는 것**(경계 진술 기준): 디버거나 유닛테스트 프레임워크, **버전 관리 시스템**, 운영체제 내부 구조, 전문 보안 도구.

### 1-3. 2017판 Level 1B(3–5학년)와 Level 2(6–8학년) 중 관련 표준 (CSTA 진도표 PDF에서 확인)
- Computing Systems: 1B-CS-01(내부·외부 부품이 하나의 시스템), 1B-CS-02(하드웨어와 소프트웨어의 협력), 1B-CS-03(흔한 문제 해결 전략) → 2-CS-01, 2-CS-02, 2-CS-03(*Systematically identify and fix problems with computing devices*)
- Networks & the Internet: 1B-NI-04(패킷), 1B-NI-05(개인정보 보호) → 2-NI-04(프로토콜), 2-NI-05(물리적·디지털 보안), 2-NI-06(암호화)
- Data & Analysis: **1A-DA-05**(*Store, copy, search, retrieve, modify, and delete information using a computing device*)는 **K–2학년(Level 1A) 표준**이고 1B까지 이어집니다. 2-DA-07(여러 인코딩 방식), 2-DA-08도 관련됩니다.
- Algorithms & Programming: 1B-AP-08~17 → 2-AP-10(흐름도·의사코드), 2-AP-11(변수), 2-AP-12(제어 구조), 2-AP-13(분해), **2-AP-16**(*Incorporate existing code, media, and libraries... and give attribution*), 2-AP-17(테스트), 2-AP-19(문서화)
- Impacts of Computing: 1B-IC-21(퍼블릭 도메인·CC 사용), 2-IC-20, 2-IC-21(편향·접근성), 2-IC-23(공개와 비공개의 트레이드오프)
- 사이트 설계에 주는 의미: **파일 저장·복사·검색·삭제는 미국 기준으로 초등 저학년(K–2) 기대치입니다.** 아이에게 이 개념이 없다면 첫 단계에서 메우는 것이 맞습니다.

---

## 2. 영국 National Curriculum (Computing) 원문 요점 (gov.uk에서 확인)
- **KS2(7–11세)**에서 관련 있는 항목은 다음과 같습니다.
  - 프로그램을 설계·작성·디버깅하고 문제를 작은 부분으로 분해하기
  - 순차·선택·반복, 변수, 입출력
  - 논리적 추론으로 알고리즘을 설명하고 오류를 찾기
  - 인터넷을 포함한 네트워크 이해
  - 검색 기술을 효과적으로 쓰고 결과가 어떻게 선택·순위화되는지 이해하기
  - 기술을 안전하게 사용하고 우려 사항을 신고하는 방법
- **KS3(11–14세)**에서 관련 있는 항목은 다음과 같습니다.
  - *"use 2 or more programming languages, at least one of which is textual"*: 블록에서 텍스트로 넘어가는 시기가 이때입니다.
  - 리스트, 표, 배열 같은 자료구조와 모듈식 프로그램(함수)
  - 정렬·탐색 알고리즘
  - **Boolean 논리(AND/OR/NOT)와 이진수 변환·덧셈**
  - 하드웨어·소프트웨어 구성 요소와 그 통신
  - 텍스트·소리·그림을 이진수로 표현하기
  - 신뢰성·디자인·사용성을 고려한 디지털 산출물 만들기
  - 온라인 정체성과 프라이버시 보호
- 개정 동향: Curriculum and Assessment Review 최종 보고서가 2025-11-05에 나왔습니다. 정부는 2027년 봄까지 수정안을 내고 **2028년 9월부터 전면 시행**할 계획입니다. GCSE Computer Science는 더 넓은 "Computing GCSE"로 바꾸고, AI와 데이터 리터러시를 강화하는 방향입니다(2차 자료로 확인).
- CSTA와 비교하면: 영국 KS3는 이진수와 Boolean을 명시적으로 요구하고, CSTA 2026의 초등 경계 진술은 이를 제외합니다. 이진수는 **선택 심화 단원**으로 두는 것이 적절합니다.
- 참고로 한국 상황도 확인했습니다. 2022 개정 교육과정에서 중학교 '정보'는 **68시간 이상**(종전 34시간)이고 2025년 중1부터 적용됩니다. 핵심 역량은 컴퓨팅 사고력, 디지털 문화 소양, 인공지능 소양입니다. 아이는 2027년 중학교에서 이 교육과정을 배우게 됩니다.

---

## 3. 파일 시스템 멘탈 모델 공백과 시각적 교수법

### 3-1. The Verge "File Not Found" (Monica Chin, 2021-09-22)
- 원문은 접근이 차단되어 Futurism, Gigazine 등 2차 보도로 확인했습니다.
- Castleton University의 천체물리학 교수 Catherine Garland가 학생들에게 "파일을 어디에 저장했느냐"고 물었을 때 질문 자체를 이해하지 못하는 학생이 있었습니다.
- 프린스턴 학생 Joshua Drossman은 이렇게 말했습니다. "The most intuitive thing would be the laundry basket where you have everything kind of together."
- 천문학 교수 Saavik Ford의 비유는 "빨래 바구니 + 원하는 옷을 가져다주는 로봇(=검색)"입니다.
- 교수들이 전공 수업 초반에 파일과 폴더를 따로 가르치기 시작했다고 합니다. 일부 독자는 세대 문제가 아니라는 반론도 냈습니다.
- 반대 방향의 근거도 있습니다. Bergman·Whittaker 외(2008, ACM TOIS)에 따르면 검색이 좋아져도 사람들은 파일을 찾을 때 **폴더 탐색이 약 56–68%, 검색은 약 4–15%**라고 자기보고했습니다. 검색은 위치를 기억하지 못할 때 쓰는 보조 수단이었습니다.
- 사이트에 주는 의미: Claude Code는 **작업 디렉터리(프로젝트 폴더)** 안에서 경로로 파일을 다룹니다. "빨래 바구니 + 검색" 모델로는 개발을 할 수 없으므로 경로 개념은 반드시 가르쳐야 합니다.

### 3-2. 연구 공백
- 어린이의 파일 시스템 멘탈 모델을 직접 다룬 피어리뷰 연구는 이번 검색에서 찾지 못했습니다.
- 아래 비유 권고는 세 가지에 근거합니다.
  1. 실무 교재: Software Carpentry, 대학 강좌 자료
  2. 비유(analogy) 교수 연구: 비유는 새 개념 도입에 효과적이지만 **구조가 대응될 때만** 유효하고, 오개념을 고착시킬 수도 있습니다.
  3. 교수 원칙: Raspberry Pi Foundation/NCCE의 12원칙 중 "Make concrete", "Unplug, unpack, repack", "Challenge misconceptions"
- 폴더라는 은유 자체가 물리적 서류 캐비닛에서 왔다는 점은 Lancaster 연구에서도 언급됩니다.

### 3-3. 비유별 효과와 깨지는 지점

| 비유 | 잘 맞는 것 | 깨지는 지점 / 주의 |
|---|---|---|
| 서랍장·서류철(캐비닛) | 저장, 이름 붙이기, 분류 (Finder 아이콘 모양과 일치) | 실제 서류철은 무한히 중첩되지 않음. "현재 위치"와 "경로"를 설명하지 못함 |
| 상자 속 상자(마트료시카) | 중첩(폴더 안의 폴더) | 형제 폴더 여러 개, 이동(navigation)을 표현하기 어려움 |
| 나무(트리) | 전체 구조, 루트 `/`, 가지 | 컴퓨터 트리는 **뿌리가 위에 있는 거꾸로 된 나무**라서 명시적으로 알려줘야 함. "부모 폴더 `..`"는 **가계도** 비유가 더 자연스러움 |
| **집·방·주소** | 경로와 `cd`. 절대경로 = 전체 주소, 상대경로 = 집 안에서 "부엌으로 가", `~` = 우리 집, `pwd` = "나 지금 어디야?" | `cd`는 폴더를 옮기는 게 아니라 **'내 위치(셸의 관심)'를 옮기는 것**(Software Carpentry가 지적하는 흔한 오해). 파일 하나가 두 곳에 동시에 있을 수 없음(별칭·심볼릭 링크는 예외) |
| 빨래 바구니 + 검색 로봇 | 아이의 기존 모델(출발점으로 인정) | 코드와 터미널은 경로로 파일을 지정하므로 개발에는 쓸 수 없음 |

- **한국어 주소의 장점**(제 분석이며 연구로 검증된 것은 아님): 한국 주소는 "서울특별시 → ○○구 → ○○동 → 번지"처럼 **큰 단위에서 작은 단위로** 씁니다. 경로 `/Users/이름/Documents/숙제.txt`와 읽는 방향이 같습니다. 작은 단위부터 쓰는 영어 주소보다 대응이 깔끔하므로 주소 비유를 주력으로 쓰기를 권합니다.
- Software Carpentry가 짚은 초보자 오해 목록은 퀴즈 소재로 바로 쓸 수 있습니다.
  - 맨 앞의 `/`(루트)와 중간의 `/`(구분자)를 혼동
  - `cd`는 성공하면 아무것도 출력하지 않아서 `pwd`로 확인해야 함
  - `~`는 경로 맨 앞에서만 홈을 뜻함
  - `.`으로 시작하는 숨김 파일
  - `ls-F`처럼 공백이 빠진 입력은 명령 없음 오류
  - 대소문자 구분(`-s`와 `-S`가 다름)
- 추천 순서는 **구체성 사라지기(concreteness fading)**입니다. 실물(서랍·방 그림) → Finder 아이콘 화면 → 트리 다이어그램 → 경로 텍스트 → 터미널 명령. 각 단계에서 **같은 그림 언어**를 유지합니다(폴더 = 방 색깔, 파일 = 물건 아이콘). 터미널에서 `cd`를 치면 옆의 트리 그림에서 "나" 캐릭터가 이동하도록 연동하는 것이 핵심입니다.
- macOS에서 멘탈 모델이 깨지기 쉬운 지점도 다뤄야 합니다. 바탕화면도 사실은 `~/Desktop` 폴더이고, '최근 항목'은 폴더가 아니라 검색 결과 보기입니다. 다만 이 부분은 현재 macOS 버전에서 별도로 확인해야 합니다.

---

## 4. 터미널을 가르치는 게임과 도구: 무엇이 효과 있고 무엇을 피할지

| 도구 | 메커닉 (확인한 사실) | 가져올 것 | 피할 것 |
|---|---|---|---|
| **MIT Terminus** (Pratusevich & Conrad, 2013 iCampus Prize, GPL-2.0, 웹 jQuery Terminal) | 장소 = 디렉터리, 아이템 = 파일, 주문 = 명령. 시작 명령은 `cd ls less man help exit pwd`. 방에 들어가면 명령이 하나씩 열림(PracticeRoom→`mv`, Library→`grep`, RockyPath→`rm`, ArtisanShop→`touch`, Farm→`cp`, Clearing→`mkdir`, KernelFiles→`sudo`). 첫 아이템 WelcomeLetter가 "Do ls as your first command", "If you forget where you are, type pwd"라고 안내. 표지판 아이템이 `cd ~` 같은 단축키를 알려줌 | 방 = 폴더 세계관, **점진적 명령 해금**, 게임 속 표지판으로 주는 힌트, 장소마다 그림 | 실제 셸에 없는 가짜 명령(`tellme`, `add`, `IHTFP`)은 전이를 방해함. `rm`으로 트롤을 없애는 폭력적 은유, MIT 내부 농담, 실제와 다른 의미(`less`로 상호작용) |
| **bashcrawl** (slackermedia, GitLab) | 실제 파일 시스템에 던전을 만듦. 방 = 디렉터리, 두루마리 = 텍스트 파일(`cat`), 실행 스크립트 = 아이템이나 몬스터. `cd`, `ls -F`, `cat`, 변수 사용. "meant for absolute beginners", zsh/bash 필요 | **실제 터미널 미션**으로 바로 옮겨 쓸 수 있음(맥 zsh에서 동작) | 라이선스가 불명확하다는 지적. 전투 테마 |
| **GameShell** (Hyvernat & Lepigre, Université Savoie Mont Blanc) | 실제 bash 세션에서 미션을 수행하고 "checked" 되면 다음 단계로. 진행 상황 저장(`gameshell-save.sh`). 교사가 미션을 직접 만들 수 있음. 대상은 대학 1학년과 고교생, 언어는 영·불·이 | 미션 → 자동 확인 → 다음 미션 구조, 저장과 재개, 커스텀 미션 | 한국어 없음, 12세에게는 텍스트량이 많음 |
| **TermAdventure** (ITiCSE 2021, Comenius University) | 명령을 칠 때마다 PROMPT_COMMAND로 테스트를 돌려 **즉시 자동 판정**. 레벨은 DAG 구조, 대화체 서술, 문자를 한 글자씩 출력. 25명 수강 후 만족도 **8.4/10**(학습 효과 통제 비교는 없음) | 즉시 피드백, 대화체 톤, **모든 과제의 자동 테스트**(버그 난 과제가 가장 큰 불만이었음) | 저자들은 웹 시뮬레이션이 실제 셸과 단절될 수 있다고 경고함. 따라서 에뮬레이터 다음에 실제 터미널 단계가 꼭 필요함 |
| **Command Line Murders** (Noah Veltman) | 탐정 이야기, `cat instructions`로 시작, 단계별 힌트 파일 `hint1`~`hint8`, 정답 파일 | **단계별 힌트**(조금씩 공개), 미스터리 서사 | 살인 테마는 12세에게 부적합하므로 "사라진 쿠키 사건" 같은 미스터리로 바꿀 것 |
| **OverTheWire Bandit** | 레벨 0부터 시작하는 워게임. `man`, `help`, 검색, 채팅으로 스스로 해결하도록 유도. "you'll face many situations in which you have no idea what to do" | 매뉴얼 읽기, 오류 검색 습관(MS-PRO-PD-13과 연결) | SSH와 해킹(CTF) 틀, 높은 좌절도. 이 나이에는 "해커"보다 "탐험가·탐정" 틀이 적합함(CSTA도 "do not need to break into systems") |
| **Linux Journey** (현재 LabEx가 호스팅) | Grasshopper 트랙(Command Line 등), 브라우저 실습 환경 | 짧은 단원, 트랙 구조 | 성인 대상이라 텍스트 위주 |
| **Codecademy Learn the Command Line** | 약 4시간, 4개 레슨(파일 시스템 탐색 → 보기·변경 → 리다이렉션 → 환경 설정), 레슨마다 퀴즈 1개 | 레슨 순서(탐색 → 조작 → 파이프)를 참고 | 일부 기능 유료 |
| **Software Carpentry Unix Shell** | 트리 그림(루트 `/` 위에 `/Users/nelle`)을 먼저 그린 뒤 명령을 가르침 | 그림을 먼저 보여주는 순서, 오개념 박스 | 성인 연구자 대상 |

**종합한 설계 원칙**
1. **세계관**: 폴더 = 방, 파일 = 물건이나 두루마리, 명령 = 주문 또는 도구로 둡니다. 비폭력적이고 탐험·수집·퍼즐 중심으로 만듭니다.
2. **실제 의미 보존**: 에뮬레이터는 실제 zsh의 출력 형식과 오류 문구(예: `zsh: command not found: ...`, `cd: no such file or directory: ...`)를 그대로 재현합니다. 그 옆에 쉬운 한국어 해설을 붙입니다. 가짜 명령은 만들지 않습니다.
3. **점진적 해금**: 한 레슨에 새 명령은 1–2개만 엽니다. 순서는 `pwd`, `ls`, `cd`, `cd ..`, `cd ~` → `mkdir`, `touch`, `cat`/`open` → `cp`, `mv` → `rm`(되돌릴 수 없다는 경고와 함께) 순입니다.
4. **즉시 자동 판정**과 **단계별 힌트**(1단계 방향 → 2단계 명령 이름 → 3단계 정답)를 둡니다.
5. **2단계 전이**: 사이트 안 에뮬레이터에서 먼저 익히고, 실제 Mac 터미널 미션으로 옮깁니다. 예를 들어 "실제 터미널에서 `~/Desktop/탐험대` 폴더를 만들고 `pwd` 결과를 붙여넣기" 같은 방식입니다.
6. **오류 메시지 읽기**를 학습 목표로 명시합니다(E5-PRO-TR-08).

---

## 5. 동기와 게이미피케이션: 만 12세 자기주도 학습

### 핵심 연구
- **게이미피케이션 메타분석**(Sailer & Homner 2020, *Educational Psychology Review*): 인지 g = .49(k=19), 동기 g = .36(k=16), 행동 g = .25(k=9)로 모두 작지만 유의한 효과였습니다. **게임 서사(game fiction)와 사회적 상호작용**이 행동 결과의 유의한 조절변수였고, 경쟁에 협력을 결합하는 방식이 효과적이었습니다.
- **외적 보상의 역효과**(Deci, Koestner & Ryan 1999, 128개 연구): 참여 조건부 d = −0.40, 완료 조건부 d = −0.36, 수행 조건부 d = −0.28로 **미리 예고된 유형 보상**이 자유 선택 상황의 내적 동기를 떨어뜨렸습니다. Lepper, Greene & Nisbett(1973)의 유아 그림 실험에서도 **보상을 기대한** 집단만 이후 그림 그리기가 줄었고, 예상치 못한 보상을 받은 집단은 줄지 않았습니다.
- **SDT(자기결정성 이론)와 게임**(Ryan, Rigby & Przybylski 2006): 자율성, 유능감, 관계성이 각각 독립적으로 게임의 즐거움과 지속 플레이를 예측했습니다.
- **스트릭(연속 기록)**(Silverman & Barasch 2023, *J. Consumer Research*, 7개 연구): 연속 기록이 살아 있으면 참여가 늘었습니다. 하지만 **끊어진 기록을 보여주면 이탈**했고, 스스로를 탓할 때 이 효과가 커졌습니다. **기록을 복구할 수 있으면 부정적 효과가 약해졌습니다.** 효과 크기는 작지만 안정적이었습니다.
- **리더보드**: 하위 성취 학생의 동기를 떨어뜨린다는 보고가 반복됩니다. 이 사이트는 학습자가 한 명이므로 리더보드는 필요 없습니다.
- **인출 연습**: Dunlosky 외(2013)는 10가지 학습 기법 중 **연습 시험과 분산 연습** 두 가지만 "high utility"로 평가했습니다. Agarwal, Nunes & Blunt(2021)는 실제 교실 실험 50개, 효과크기 49개, n=5,374를 분석했고 57%가 중간 이상의 효과를 보였습니다. **객관식과 단답형을 섞어 쓰라고** 권고합니다. Karpicke, Blunt & Smith(2016)는 **초등학생에게서도** 인출 연습 효과가 뚜렷하다고 보고했습니다.
- **학습 단위 길이**: Guo, Kim & Rubin(2014, edX 690만 시청 세션)에서 *"median engagement time is at most 6 minutes, regardless of total video length"*였습니다. 성인 MOOC 자료지만 Mayer의 분절(segmenting) 원칙과 함께 레슨을 6분 안팎 단위로 쪼개는 근거가 됩니다.
- **피드백**(Shute 2008): 평가하지 않고, 지지적이며, 시기적절하고, 구체적이어야 합니다. 정오만 알려주기보다 **이유를 설명하는 피드백**이 낫고, 한 번에 조금씩 주는 것이 좋습니다.
- **멀티미디어 원칙**(Mayer): 정합성(불필요한 장식 제거, 19개 중 18개 실험에서 지지), 신호주기(핵심 강조, 28개 중 26개 지지), 대화체(personalization)가 해당합니다. 아동 대상 근거는 별도로 확인하지 못했습니다.
- **코드 학습 교수법**: PRIMM(Predict–Run–Investigate–Modify–Make), Use–Modify–Create, "Read and explore code first"가 있습니다. Parsons 문제(줄 순서 맞추기)는 코드를 직접 짜는 것과 학습 효과가 같으면서 시간이 덜 듭니다(Ericson 외).

### 사이트 적용 수치(근거 기반 권고)
- **1레슨 = 5–8분**으로 합니다. 구성은 그림 1장 + 개념 1개 + 실습 1개 + 인출 퀴즈 2–3문항입니다. 하루 권장량은 2–4레슨(약 20–30분)입니다.
- **퀴즈 유형**
  - 출력 예측("`pwd`를 치면?" 트리 그림과 함께)
  - 트리에서 "내 위치" 클릭
  - 명령 직접 입력(자동 채점)
  - Parsons형 명령 순서 맞추기
  - 틀린 경로 찾기
  - 절대경로와 상대경로 구분
- **분산 복습**: 앞 단원 카드를 1일·3일·7일 뒤에 다시 냅니다(Leitner 상자 방식, localStorage 저장). 홈 화면에 "오늘의 복습 3장"을 둡니다.
- **숙달 기반 진행**: 약 80% 이상이면 다음 단계로 갑니다. 재시도는 무제한이고, 틀린 문제는 설명과 함께 다시 출제합니다.
- **보상 설계**
  - 배지는 "이제 너는 `cd`를 할 수 있어"처럼 **능력을 알려주는 정보형**으로 만듭니다. "10개 하면 선물" 같은 통제형은 피합니다.
  - 깜짝 스티커는 **예고 없이** 줍니다.
  - 스트릭은 쓰되 **'얼리기·복구' 기능**을 넣고 손실 프레이밍 메시지는 금지합니다.
  - 진행 상황은 **세계지도(= 파일 트리)**에 방이 하나씩 밝혀지는 식으로 보여줍니다.
- **자율성**: 미션 순서 일부를 직접 고르게 하고, 아바타와 탐험대 이름, 자유 실험실(sandbox)을 둡니다.
- **관계성**: "엄마·아빠에게 보여주기" 카드를 두고, 부모와 함께하는 페어 미션을 넣습니다.
- **읽기 부담 줄이기**: 그림을 먼저 보여줍니다. 한 화면에 3문장 이하, 해요체로 씁니다. 용어는 첫 등장 때 그림 툴팁으로 설명하고, 선택형 음성 읽기를 넣습니다(모달리티 원칙).

---

## 6. 아이에게 AI 코딩 도우미를 책임 있게 쓰게 하는 지침

### 국제 지침
- **CSTA 2026**: MS-ALG-PS-05(AI 출력을 **해석·평가**), MS-PRO-RD-18(**AI가 만든 코드를 읽고 판단**하기: 함수가 실제로 있는지, 논리 결함, 가독성), MS-SOC-ET-40(AI를 언제 써야 하는지 판단), MS-PRO-PD-14(출처 표시)가 해당합니다. 중학교 기대치는 "AI로 만들기"보다 "AI가 만든 것을 읽고 검증하기"입니다.
- **UNESCO**
  - 2023 생성형 AI 지침은 교실에서 생성형 AI를 쓸 최소 연령으로 **13세를 검토**하라고 권고했습니다. 16세 상향 논의도 언급되어 있습니다.
  - 2024-08 *AI Competency Framework for Students*는 4개 차원(Human-centred mindset / Ethics of AI / AI techniques & applications / AI system design)과 3개 수준(Understand / Apply / Create)으로 12개 역량을 정의합니다.
- **EC·OECD AILit Framework**: 2026-06-18 최종판이 발표되었습니다. 학습자가 AI에 **engage with, create with, manage, shape(design)** 하는 4개 차원과 19개 역량으로 구성되며, PISA 2029 미디어·AI 리터러시 평가에 반영될 예정입니다.
- **TeachAI 학생 서약 예시**(Code.org가 공동 저자)
  - "I will not share personal or confidential information with an AI tool."
  - "If I use AI, I will review its work for mistakes."
  - "I will be honest about when I use AI."
  - "I will not turn in work that is fully created by an AI as my own."
- **Code.org**: Hour of AI, *AI Discoveries*(6–8학년), *Coding with AI*(6–12학년, 1주, LLM을 "support tool"로 사용, 레슨마다 윤리 질문 포함), *How AI Works* 영상이 있습니다.
- **ISTE**: ISTELive 26(2026)에서 *Profile of an AI-Ready Graduate*를 확장 발표했습니다. 핵심 메시지는 AI가 사실 검색을 대신하는 것이 아니라 비판적 사고를 깊게 해야 한다는 것입니다.
- **Raspberry Pi Foundation**
  - Experience AI(Google DeepMind 공동 개발, 11–14세)가 있습니다.
  - 2026-09 블로그 "think first, prompt second"의 메시지는 **"Who does the thinking, gets the learning."**입니다. LLM은 기본적으로 정답을 그냥 알려주는(telling) 방식이므로 **힌트(guiding)나 질문(challenging)을 요청하는 프롬프트**를 가르치라고 합니다.
- **Anthropic AI Fluency 4D**(Dakan & Feller, CC BY-NC-SA 4.0): **Delegation**(무엇을 맡길지), **Description**(어떻게 설명할지), **Discernment**(결과를 분별하기), **Diligence**(책임과 투명성). 아이용 "AI 짝꿍 4규칙"으로 바꾸기 좋습니다.
- **AI4K12 Five Big Ideas**: Perception, Representation & Reasoning, Learning, Natural Interaction, Societal Impact.

### 반드시 알아야 할 제약: Claude 연령 정책
- Anthropic Consumer Terms(한국어판 시행일 2025-10-08)에 따르면 **이용자는 만 18세 이상이거나, 그 지역에서 동의에 필요한 최소 연령 중 더 높은 연령 이상**이어야 합니다.
- 도움말 센터에 따르면 *"Claude, our consumer product, is only available to people over 18 years"*입니다. 2026년부터는 미성년으로 의심되는 계정을 비활성화하고 Yoti나 Persona로 연령 확인을 요구합니다.
- 보호자 감독 아래 미성년자가 사용하는 경우에 대한 예외 조항은 확인되지 않았습니다.
- API로 미성년자 대상 서비스를 만드는 **조직**에게는 별도 가이드가 있습니다(연령 확인, 콘텐츠 필터, 아동 안전 시스템 프롬프트, AI임을 고지, COPPA 등 준수).
- Common Sense Media는 2026-03-25 평가에서 Claude를 청소년에게 "moderate risk"로 평가하고 정서적 지원 용도로는 사용하지 말라고 권했습니다.
- **결론**: 사용자의 7번 목표("아이가 스스로 Claude Code로 개발")는 현재 약관과 충돌합니다. 사이트의 Claude Code 단계는 다음 셋 중 하나로 설계하는 것이 안전합니다.
  - (a) **부모가 계정 주인이자 운전자인 페어 프로그래밍**: 아이는 기획, 설명, 코드 읽기, 테스트를 맡습니다.
  - (b) 사이트 안에서 **Claude Code 작업 흐름을 시뮬레이션**하는 연습: 계획 → 권한 승인 → 결과 읽기 → 실행·테스트 → 저장.
  - (c) 실제 단독 사용은 약관상 가능한 시점까지 미룹니다.
- 최종 판단은 부모가 최신 약관을 직접 확인하고 내려야 합니다.

---

## 7. 예비 중학생 목표선 제안 (표준 매핑)
- 0단계 **맥북 기본**: 키보드, 트랙패드, 앱, 창, 문제 해결(재시작·강제 종료). E3/E4-SYS-HW-12에 해당합니다.
- 1단계 **파일과 폴더(Finder)**: 저장, 복사, 이동, 이름 바꾸기, 삭제와 휴지통, 확장자, 정보 가져오기(메타데이터). 1A-DA-05, MS-DAT-DC-22에 해당합니다.
- 2단계 **트리와 경로**: 주소 비유, 절대경로와 상대경로, `~`, `..`
- 3단계 **터미널 탐험**(에뮬레이터 → 실제 터미널): `pwd ls cd mkdir touch cat open cp mv rm clear`, 탭 자동완성, 위 화살표(명령 기록), `man`과 `--help`(MS-PRO-PD-13), 오류 메시지 읽기
- 4단계 **컴퓨터는 어떻게 일할까**: 입력·처리·저장·출력, 메모리와 저장장치, 운영체제와 앱(E5-SYS-HW-12). 인터넷과 패킷(MS-SYS-NT-34), URL과 브라우저. 보안(비밀번호, 2단계 인증, 피싱)(MS-SYS-SE-33)
- 5단계 **알고리즘과 프로그래밍 기초**: 순서, 반복, 조건, 변수, 함수, 흐름도(MS-ALG-PS-02). PRIMM 방식으로 코드를 먼저 읽고, 체계적으로 디버깅(E5-PRO-TR-08). 텍스트 언어로 전환(KS3)
- 6단계 **데이터**: 스프레드시트 정렬·필터(MS-DAT-DC-23), CSV 파일, 개인정보(MS-DAT-IM-28)
- 7단계 **AI 리터러시**: LLM이 하는 일과 한계, 환각, 언제 쓸지(MS-SOC-ET-40), AI 코드 읽고 검증하기(MS-PRO-RD-18), 출처 표시(MS-PRO-PD-14)
- 8단계 **AI와 함께 만들기**(부모 동반): 계획 → 프롬프트 → 결과 읽기 → 실행·테스트 → 저장점. Git은 CSTA 중학교 기대치 밖이지만 Claude Code 작업의 안전망이므로 "세이브 포인트" 수준으로만 다룹니다.
- 선택 심화: 이진수와 Boolean(영국 KS3), 머신러닝 분류기 직접 학습시켜 보기(E5-ALG-ML-02)


## 확인된 사실 (Key facts)
- CSTA published the '2026 CSTA PK–12 Computer Science Standards' in Summer 2026 (CC BY-NC-SA 4.0); it is the first major revision since 2017.
- CSTA 2026 concepts: Algorithms & Design, Programming, Data & Analysis, Systems & Security, Computing & Society. Systems & Security merges the 2017 'Computing Systems' and 'Networks & the Internet'.
- CSTA 2026 assumes 20–40 hours of CS per year in PK–5, and 'the equivalent of a yearlong course' per grade band for middle school (grades 6–8) and high school.
- CSTA 2026 identifiers look like E5-SYS-HW-12 (grade 5) and MS-PRO-RD-18 (middle school). Middle school spans grades 6–8, ages 11–14.
- MS-ALG-PS-05: 'Use an AI tool to generate outputs that assist in solving a computational problem.' The boundary statement focuses on interpreting and assessing AI outputs, not building AI systems.
- MS-PRO-RD-18: 'Analyze AI-generated code for accuracy and usability in a programming project.' The boundary statement covers checking whether functions actually exist and finding logic flaws, and says students are not expected to generate code with AI themselves.
- MS-SOC-ET-40: 'Evaluate when it is appropriate to use AI and other emerging technologies to solve a problem based on their capabilities, limitations, and environmental impacts.'
- MS-PRO-PD-13 (use reference documentation, including searching common error messages) and MS-PRO-PD-14 (attribution and intellectual property) are middle school standards.
- MS-DAT-DC-22's boundary statement explicitly includes 'viewing file properties' as metadata, with photo time and location as an example.
- MS-SYS-SE-33 covers phishing, malware, ransomware, social engineering, strong passwords and MFA. Its boundary statement says students 'do not need to break into systems'.
- The CSTA 2026 boundary statements for middle school exclude version control systems, debugging software, and unit testing frameworks. E3-SYS-HW-12 excludes OS structures and cloud storage administration.
- E5-SYS-HW-12's boundary statement excludes logic gates, machine-level binary, and number base systems at grade 5.
- E5-PRO-TR-08 lists 'reading error messages' as a systematic debugging strategy.
- In CSTA 2017, 1A-DA-05 'Store, copy, search, retrieve, modify, and delete information using a computing device' is a Level 1A (grades K–2) standard.
- CSTA 2017 Level 2 standards include 2-CS-03 (systematically identify and fix problems with computing devices), 2-NI-04 (protocols), 2-AP-10 (flowcharts/pseudocode), and 2-AP-16 (incorporate existing code with attribution).
- UK KS3 requires using '2 or more programming languages, at least one of which is textual', simple Boolean logic (AND/OR/NOT), and binary representation and arithmetic.
- UK KS2 includes 'use search technologies effectively, appreciate how results are selected and ranked' and understanding computer networks including the internet.
- England's Curriculum and Assessment Review final report was published 5 Nov 2025. The new curriculum is planned for full implementation from September 2028.
- Korea's 2022 revised curriculum sets middle school 정보 at 68+ hours (up from 34), applied from 중1 in 2025. Core competencies: 컴퓨팅 사고력, 디지털 문화 소양, 인공지능 소양.
- The Verge 'File Not Found' by Monica Chin was published September 22, 2021, and popularized the 'laundry basket' mental model quote from Princeton student Joshua Drossman.
- Bergman, Whittaker et al. (2008, ACM TOIS): users self-reported navigating folders in about 56–68% of file retrievals versus searching in about 4–15%, even with improved desktop search.
- Software Carpentry notes that 'change directory' is misleading: cd changes the shell's working directory, not anything on disk. cd prints nothing on success.
- MIT Terminus maps locations to directories, items to files, and spells to commands. Starting commands are cd, ls, less, man, help, exit, pwd. Rooms unlock mv, grep, rm, touch, cp, mkdir, and sudo progressively.
- Terminus' first item, WelcomeLetter, tells the player 'Do ls as your first command' and 'If you forget where you are, type pwd'.
- Terminus includes non-real commands (tellme, add, IHTFP) and uses rm to remove trolls.
- bashcrawl creates a dungeon of real directories and files. Rooms are directories, scrolls are text files read with cat, and it is 'meant for absolute beginners'.
- GameShell (Hyvernat & Lepigre, Université Savoie Mont Blanc) runs missions in a real bash session and checks them to advance. It is available in English, French and Italian.
- TermAdventure (ITiCSE 2021) auto-checks after every command via PROMPT_COMMAND. 25 students rated it 8.4/10 (SD 1.3); buggy exercises were the main complaint.
- Command Line Murders provides graded hint files hint1 through hint8 and starts with 'cat instructions'.
- Codecademy 'Learn the Command Line' takes about 4 hours across 4 lessons, each with a quiz.
- Sailer & Homner (2020) gamification meta-analysis: cognitive g=.49, motivational g=.36, behavioral g=.25. Game fiction and social interaction moderated behavioral outcomes.
- Deci, Koestner & Ryan (1999, 128 studies): engagement-, completion- and performance-contingent rewards undermined free-choice intrinsic motivation (d=-0.40, -0.36, -0.28).
- Lepper, Greene & Nisbett (1973): only preschoolers who expected an award later drew less. Children who got an unexpected award or no award did not.
- Silverman & Barasch (2023, JCR, 7 studies): highlighting intact streaks increases engagement versus broken streaks. Being able to repair a broken streak attenuates the drop.
- Dunlosky et al. (2013) rated only practice testing and distributed practice as 'high utility' among 10 learning techniques.
- Agarwal, Nunes & Blunt (2021): 50 classroom experiments, 49 effect sizes, n=5,374. 57% showed medium or large benefits from retrieval practice; recommends mixing multiple-choice and short-answer.
- Guo, Kim & Rubin (2014, 6.9M edX sessions): 'median engagement time is at most 6 minutes, regardless of total video length'.
- UNESCO's 2023 generative AI guidance asked countries to consider a minimum age of 13 for AI use in classrooms.
- UNESCO AI Competency Framework for Students (8 Aug 2024): 12 competencies across 4 dimensions (Human-centred mindset, Ethics of AI, AI techniques and applications, AI system design) and 3 levels (Understand, Apply, Create).
- The EC/OECD AI Literacy (AILit) Framework was launched 18 June 2026: 4 dimensions (engage with, create with, manage, shape AI) and 19 competences. It will inform PISA 2029.
- The TeachAI student agreement includes: 'I will not share personal or confidential information with an AI tool' and 'If I use AI, I will review its work for mistakes.'
- Code.org 'Coding with AI' is a one-week unit for grades 6–12 that frames LLMs as a support tool. 'AI Discoveries' is its grades 6–8 course.
- Raspberry Pi Foundation (Sept 2026): 'Who does the thinking, gets the learning.' LLMs default to 'telling', so learners should prompt for hints (guiding) and questions (challenging).
- Anthropic AI Fluency 4D framework: Delegation, Description, Discernment, Diligence (Dakan & Feller, CC BY-NC-SA 4.0).
- Anthropic Consumer Terms (Korean version effective 2025-10-08) require users to be at least 18, or the local minimum age of consent if higher. Claude's consumer product is 'only available to people over 18'.
- Since 2026, Anthropic disables suspected under-18 accounts and requires age verification via Yoti or Persona. No supervised-minor exception was found.
- Common Sense Media (25 Mar 2026) rated Claude 'moderate risk' for teens and advised that teens not use it for mental health or emotional support.

## 권고 (Recommendations)
- Order the curriculum as: (0) Mac basics, (1) files and folders in Finder, (2) tree and paths, (3) terminal exploration (emulator first, then the real Terminal), (4) how computers and the internet work plus security, (5) algorithms and programming with PRIMM, (6) data and spreadsheets, (7) AI literacy, (8) building with AI alongside a parent. Optional enrichment: binary and Boolean logic (UK KS3) and training a classifier (E5-ALG-ML-02).
- Treat files and folders as filling a K–2 gap (CSTA 2017 1A-DA-05). Start there without making the child feel behind: frame it as 'the secret map of your computer'.
- Make the house/room/address metaphor the main one for paths. Point out that Korean addresses run from big to small (시→구→동→번지), the same left-to-right order as /Users/이름/Documents. Use the 'upside-down family tree' for the whole structure and '부모 폴더' for '..'. Explicitly flag where the metaphors break: cd moves you, not the folder; a file is in one place only (aliases are the exception); Recents and search are views, not rooms.
- Use concreteness fading in every path and terminal lesson: real-world picture → Finder screenshot → tree diagram → path text → terminal command. When the child types cd in the emulator, animate a '나' character moving on a live tree diagram beside it.
- Build the terminal emulator to reproduce real zsh output and error strings exactly, such as 'zsh: command not found: xyz' and 'cd: no such file or directory: xyz', with a short Korean explanation underneath. Never invent fake commands, which is Terminus's mistake.
- Unlock 1–2 commands per lesson in this order: pwd, ls, cd, cd .., cd ~ → mkdir, touch, cat, open → cp, mv → rm (with an explicit 'no Trash, no undo' warning) → clear, Tab completion, the up arrow, man and --help.
- Use a non-violent explorer or detective story: folders are rooms, files are items or scrolls, missions are puzzles. Adapt the Command Line Murders idea into something like 'the missing cookie mystery' with graded hints (direction → command name → full answer). Avoid a 'hacker' or CTF framing at this age.
- Auto-check every mission immediately, as TermAdventure does, and give elaborated, non-evaluative feedback that explains why. Write automated tests for every mission, since buggy exercises were TermAdventure's top student complaint.
- After the emulator, add real Terminal transfer missions. For example: create ~/Desktop/탐험대 in the real Mac Terminal, then paste the output of pwd and ls back into the site for checking.
- Keep lessons to about 5–8 minutes: one illustration, one concept, one hands-on task and 2–3 retrieval questions. Suggest 2–4 lessons (20–30 minutes) a day.
- Mix quiz types: predict the output, click 'where am I' on the tree, type the command (auto-graded), Parsons-style ordering of commands, spot the wrong path, absolute or relative. Mix multiple-choice with typed answers.
- Add spaced review with a simple Leitner box in localStorage that resurfaces cards after 1, 3 and 7 days, shown as '오늘의 복습 3장' on the home screen. Gate progress on mastery (about 80%) with unlimited retries.
- Design rewards to inform, not control: competence badges ('이제 cd를 할 수 있어요'), surprise stickers that are never announced in advance, and a world map where rooms light up as progress. If using streaks, add a freeze or repair option and never use loss-framed messages. No leaderboards.
- Support autonomy by letting the child choose mission order within a unit, name the avatar or explorer team, and use a free sandbox. Support relatedness with 'show your parent' share cards and parent-child pair missions.
- Keep reading load low: picture first, no more than about 3 short sentences per screen, friendly 해요체 Korean, glossary tooltips with pictures, optional read-aloud, and no decorative clutter (Mayer's coherence and signaling principles).
- Teach error-message reading as a skill in its own right (E5-PRO-TR-08, MS-PRO-PD-13). Show the original English error, a Korean gloss, and a one-step fix.
- Turn AI literacy into four 'AI 짝꿍 규칙' adapted from AI Fluency 4D, TeachAI and Raspberry Pi: (1) 먼저 생각하고 물어보기 (think first, prompt second; ask for hints rather than answers); (2) 원하는 것을 자세히 설명하기; (3) AI 결과를 읽고 확인하기 (does it run, do the functions exist, can I explain it); (4) 개인정보 넣지 않기, AI가 도운 부분 밝히기.
- Make reading and explaining code the main expected skill, following MS-PRO-RD-18: after Claude produces something, the child must predict what it does, run it, and explain one part in their own words before moving on.
- Because Anthropic's consumer terms require users to be 18+, design the Claude Code stage as parent-led pair programming. The parent is the account holder and stays present; the child plans, describes, reads, tests and approves alongside. Add an in-site simulated Claude Code workflow (plan → permission prompt → read the diff → run and test → save point) so the child can practise the workflow without an account. Tell the parent to check the current terms themselves before letting the child use it independently.
- Introduce git only as a 'save point' safety net for AI-assisted projects, and label it as beyond CSTA's middle-school expectations.
- Present 'hacker' wargames like OverTheWire Bandit only as a much-later stretch goal. Prefer Terminus- and bashcrawl-style exploration for the target age.
- Map each lesson to a CSTA 2026 or UK KS2/KS3 code in a parent-facing view, such as a small '표준 연결' tag, so the parent can see coverage against the 2027 middle-school 정보 course.

## 불확실 (Uncertain)
- The original Verge article could not be fetched (domain blocked). Quotes and attributions (Catherine Garland, Joshua Drossman, Saavik Ford) come from secondary coverage (Futurism, Gigazine, PC Gamer).
- CSTA 2026's exact publication date is only confirmed as 'Summer 2026'. One news report says July 15, 2026.
- No peer-reviewed study specifically on children's mental models of hierarchical file systems was found. Metaphor recommendations rest on practitioner materials, general analogy research and reasoning. The Korean address-order point is my own design analysis, not a tested finding.
- The OECD/EC AILit final framework's exact domain names (whether the fourth is 'Designing AI' or 'Shaping AI') were confirmed only through secondary summaries and the EC news page wording 'engage with, create with, manage and shape AI'.
- UNESCO's 12 individual competency names were not verified from the full text. Only the 4 dimensions and 3 levels were confirmed.
- Whether Anthropic's terms allow any form of supervised minor use of Claude Code under a parent's account is not addressed in the help articles found. They say only that users must be 18+. Anthropic's policies may change, so the parent should check the current terms.
- Reports that Code.org rebranded as 'CodeAI' in June 2026 come from GeekWire and a Code.org page mentioning a 'CodeAI unit'. This was not confirmed on an official announcement page.
- The exact content-area names of Korea's 2022 middle school 정보 curriculum (likely 컴퓨팅 시스템, 데이터, 알고리즘과 프로그래밍, 인공지능, 디지털 문화) were not verified from the official NCIC document.
- Adesope et al. (2017)'s overall effect size (often quoted as g≈0.61) and the exact verbal-reward effect size in Deci et al. (1999) were not verified from full text.
- Lesson-length guidance (about 5–8 minutes) is extrapolated from adult MOOC data (Guo et al. 2014) and Mayer's segmenting principle. Child-specific evidence for an optimal length was not found.
- Mayer's multimedia principles were confirmed mainly with adult or college samples; child-specific evidence was not confirmed.
- Kano's 'Terminal Quest' story details, and 'hacker' games such as Hacknet and Bitburner, were not researched in depth or verified.
- macOS-specific points where the mental model breaks (Recents being a saved search, Desktop being ~/Desktop, iCloud Desktop & Documents sync, Path Bar hidden by default) need verification against the current macOS version by the Mac-UI researcher.
- Low-performer harms from leaderboards come from individual studies and conference papers, not a definitive meta-analysis.

## 출처 (Sources)
- https://csteachers.org/2026-csta-pk-12-computer-science-standards/
- https://csteachers.org/middle-school-foundational-standards/
- https://csteachers.org/pk12standards/about/
- https://csteachers.org/resources-library/ai-and-beyond-updates-to-the-2026-csta-standards/
- https://csteachers.org/wp-content/uploads/2025/03/2017-csta-k-12-standards-progression-chart.pdf
- https://www.gov.uk/government/publications/national-curriculum-in-england-computing-programmes-of-study/national-curriculum-in-england-computing-programmes-of-study
- https://computingatschool.org.uk/forum-news-blogs/2025/november/car-final-report-summary
- https://www.gov.uk/government/news/new-curriculum-to-give-young-people-the-skills-for-life-and-work
- https://www.etnews.com/20211124000068
- https://www.korea.kr/news/policyNewsView.do?newsId=148908454
- https://dn.vivasam.com/vs/aidtsc/reason/22%EA%B0%9C%EC%A0%95_%EC%A4%91%ED%95%99%EA%B5%90%20%EC%A0%95%EB%B3%B4_AI%20%EB%94%94%EC%A7%80%ED%84%B8%EA%B5%90%EA%B3%BC%EC%84%9C%20%EC%84%A0%EC%A0%95%EC%82%AC%EC%9C%A0%EC%84%9C.pdf
- https://www.theverge.com/22684730/students-file-folder-directory-structure-education-gen-z
- https://futurism.com/gen-z-kids-file-systems
- https://www.gigazine.net/gsc_news/en/20210928-students-file-folder-directory-structure
- https://www.tau.ac.il/education/muse/publications/101.pdf
- https://eprints.lancs.ac.uk/85711/1/IWW042_AAM.pdf
- https://cris.openu.ac.il/en/publications/improved-search-engines-and-navigation-preference-in-personal-inf-2/
- https://swcarpentry.github.io/shell-novice/02-filedir.html
- https://teachcomputing.org/pedagogy
- https://static.raspberrypi.org/files/curriculum/quickreads/11-Pedagogy_Summary_PRIMM_V4_2023.pdf
- https://github.com/mprat/Terminus
- https://raw.githubusercontent.com/mprat/Terminus/master/Web/static/javascript/GameObjects.js
- https://raw.githubusercontent.com/mprat/Terminus/master/Web/static/javascript/Room.js
- https://icampusprize.mit.edu/?p=1102
- https://junior-devleague.github.io/JDLA-Web-Development/morea/2_Intro_to_Command_Line/experience-terminus.html
- https://opensource.com/article/19/10/learn-bash-command-line-games
- https://github.com/phyver/GameShell
- https://ar5iv.labs.arxiv.org/html/2104.05456
- https://github.com/veltman/clmystery
- https://overthewire.org/wargames/bandit/
- https://labex.io/linuxjourney
- https://www.codecademy.com/learn/learn-the-command-line
- https://opus.bibliothek.uni-augsburg.de/opus4/frontdoor/index/index/docId/109056
- https://pubmed.ncbi.nlm.nih.gov/10589297/
- https://www.selfdeterminationtheory.org/SDT/documents/2001_DeciKoestnerRyan.pdf
- https://www.doi.org/10.1007/S11031-006-9051-8
- https://www.colorado.edu/business/news/2023/04/20/research-streaks-marketing-tech-barasch
- https://www.psychologytoday.com/us/blog/ulterior-motives/202306/how-broken-streaks-sap-motivation
- https://link.springer.com/10.1007/s10648-021-09595-9
- https://retrievalpractice.org/review
- https://www.frontiersin.org/articles/10.3389/fpsyg.2016.00350/full
- https://www.aft.org/ae/fall2013/dunlosky
- https://www.cs.rochester.edu/hci/pubs/pdfs/edX-MOOC-video-production-and-engagement_LAS-2014.pdf
- https://myweb.fsu.edu/vshute/pdf/shute%202008_b.pdf
- https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf
- https://par.nsf.gov/servlets/purl/10432947
- https://trepo.tuni.fi/bitstream/10024/130150/1/GaLA_Conf_2020_paper_leaderboard.pdf
- https://news.un.org/en/story/2023/09/1140477
- https://fdtech.cs.rptu.de/en/wissenschaftstransfer/ki-kompetenzrahmen-schuelerinnen
- https://education.ec.europa.eu/node/3537
- https://edtechinnovationhub.com/news/european-commission-and-oecd-set-19-ai-literacy-competences-for-schools
- https://teachai.org/toolkit-student
- https://www.teachai.org/toolkit-principles
- https://code.org/curriculum/coding-with-ai
- https://code.org/curriculum/artificial-intelligence-discoveries
- https://code.org/hourofai
- https://www.geekwire.com/2026/as-schools-debate-whether-to-let-kids-use-ai-this-nonprofit-is-helping-them-learn-how-it-works/
- https://edtechmagazine.com/k12/article/2026/07/istelive-26-what-does-ai-ready-graduate-look
- https://iste.org/ai
- https://www.raspberrypi.org/blog/encouraging-learners-to-think-first-prompt-second-using-large-language-models-to-learn/
- https://experience-ai.org/en-IN/units
- https://ai4k12.org/
- https://www.anthropic.com/ai-fluency
- https://www.anthropic.com/legal/consumer-terms
- https://support.claude.com/en/articles/15171100-age-assurance-on-claude
- https://support.claude.com/en/articles/13117299
- https://support.claude.com/en/articles/9307344-responsible-use-of-anthropic-s-models-guidelines-for-organizations-serving-minors
- https://www.commonsensemedia.org/ai-ratings
- https://institute.commonsensemedia.org/sites/default/files/risk-assessments/csm-ai-risk-assessment-claude-03252026%20%281%29.pdf