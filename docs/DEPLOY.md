# 배포 가이드 (S3 + CloudFront)

이 사이트는 **서버가 필요 없는 정적 사이트**예요. 터미널 흉내, 퀴즈, 진도 저장이 전부 브라우저 안에서 돌아가고,
진도는 아이 브라우저의 `localStorage`에만 저장돼요. 그래서 비공개 S3 버킷에 `site/` 폴더를 올리고
CloudFront로 HTTPS 서비스를 하면 끝이에요.

```
브라우저 ──https──▶ CloudFront (내 도메인, TLS 인증서, 보안 헤더, gzip/brotli)
                     ├─ /*          → S3 비공개 버킷 (OAC로만 읽기)       보안 헤더: main
                     └─ /sandbox/*  → 같은 버킷 (아이가 만든 HTML 실행용)   보안 헤더: sandbox
Route 53 ── A/AAAA 별칭 ──▶ CloudFront
```

- 사이트 안 이동은 해시 라우팅(`#/lesson/...`)이라 CloudFront에 재작성 규칙이 필요 없어요.
- 파일은 `Cache-Control: no-cache`로 올라가요. 배포하면 다음 새로고침부터 바로 새 버전이 보이고, 캐시 무효화(invalidation)가 필요 없어요.
- 보안 헤더(CSP 등)는 `config/security-headers.json` 한 곳에서 관리해요. 로컬 개발 서버(`npm run serve`)도 같은 헤더를 보내서 개발 중에 CSP 문제를 바로 알 수 있어요.
- 아이가 HTML 놀이터에서 쓴 코드는 `/sandbox/frame.html`을 `sandbox="allow-scripts"` iframe으로 열어서 실행해요. 출처(origin)가 따로 떨어져 있어서 사이트의 진도 데이터에 손댈 수 없어요.

## 0. 준비물

- Terraform 1.6 이상 (`terraform -version`), AWS CLI v2 (`aws --version`), Node.js 20 이상
- 배포할 AWS 계정의 관리자급 자격 증명. S3 버킷, CloudFront, ACM 인증서, Route 53 레코드를 만들어요.
  - 노트북처럼 다른 컴퓨터에서 실행하는 게 가장 안전해요. 공용 서버에서 한다면 임시 자격 증명(`aws sso login` 등)을 쓰고, 끝나면 바로 로그아웃하세요.
  - `aws sts get-caller-identity`로 계정을 먼저 확인하세요.
- 저장소 전체가 있는 곳에서 실행해야 해요. Terraform은 `config/`를, 업로드 스크립트는 `site/`를 읽어요.

## 1. 도메인의 호스팅 영역 정하기

사이트 주소(예: `learn.example.com`)를 담을 **공개 Route 53 호스팅 영역**이 배포 계정 안에 있어야 해요.

- **부모 도메인 영역(`example.com`)이 같은 계정에 있으면** 그 영역 ID를 그대로 쓰면 돼요. 2단계는 건너뛰어요.
- **부모 도메인이 다른 계정(또는 다른 DNS 업체)에 있으면** 사이트 주소 전용 영역을 이 계정에 만들고 위임해요.

```bash
# 배포 계정에서: 영역을 만들면 영역 ID와 네임서버 4개가 나와요
aws route53 create-hosted-zone --name learn.example.com \
  --caller-reference "learn-macbook-$(date +%s)" \
  --query '{id: HostedZone.Id, ns: DelegationSet.NameServers}'
```

## 2. 위임 (부모 도메인이 다른 곳에 있을 때만)

부모 도메인(`example.com`) 영역에 **NS 레코드**를 만들어요. 이름은 `learn`, 값은 1단계의 네임서버 4개, TTL은 300이면 충분해요.
같은 이름의 A/AAAA/CNAME 레코드가 이미 있으면 먼저 지워요.

```bash
dig +short NS learn.example.com    # 네임서버 4개가 나오면 위임 끝
```

부모 도메인에 CAA 레코드가 있다면 `amazon.com`이 들어 있어야 ACM 인증서가 나와요. CAA가 없으면 신경 쓰지 않아도 돼요.

## 3. 설정 파일

```bash
cd infra
cp terraform.tfvars.example terraform.tfvars   # terraform.tfvars는 .gitignore에 들어 있어요
```

```hcl
domain_name     = "learn.example.com"
route53_zone_id = "Z0123456789ABCDEFGHIJ"    # 1단계 영역 ID (/hostedzone/ 빼고)
# acm_certificate_arn = ""                   # 비워 두면 Terraform이 us-east-1 인증서를 만들고 DNS로 검증해요
```

이미 발급된 인증서가 있으면 `acm_certificate_arn`에 넣으세요. 이때 인증서는 **배포 계정의 us-east-1** 것이어야 해요. CloudFront는 다른 계정이나 다른 리전의 인증서를 못 써요.

## 4. 배포

Terraform은 인프라만 만들고, 사이트 파일은 `npm run deploy`가 따로 올려요.

```bash
cd infra
terraform init
terraform plan      # 만들어질 것: S3 버킷(+정책·암호화·공개 차단), OAC, 보안 헤더 정책 2개,
                    # CloudFront 배포, Route 53 A/AAAA, (인증서를 비워 뒀다면) ACM 인증서 + 검증 레코드
terraform apply

cd ..
npm run deploy -- --dryrun   # 올라갈 파일 미리 보기
npm run deploy               # site/ 를 S3 버킷에 올리기 (dev/와 점 파일 제외)
```

처음에는 CloudFront 배포 생성과 인증서 검증 때문에 5~15분 걸려요. 끝나면 `url` 출력이 사이트 주소예요.
`npm run deploy`를 하기 전에는 버킷이 비어 있어서 사이트가 열리지 않아요.

```bash
curl -sI https://learn.example.com | head -5            # HTTP/2 200
curl -sI https://learn.example.com/nope | head -1       # 404 (친절한 404 페이지)
```

## 5. 내용을 고친 뒤 다시 배포하기

```bash
npm test && npm run check      # 터미널 엔진·콘텐츠 검사 (선택: npm run test:e2e)
npm run deploy                 # 바뀐 파일만 다시 올라가요
```

`site/`에서 지운 파일은 S3에서도 지워지고, 새 파일은 새로 올라가요. `infra/`나 `config/`를 고쳤을 때만 `terraform apply`를 다시 해요.

버킷 이름은 `infra/`의 Terraform 상태에서 읽어요. 상태 파일이 없는 컴퓨터에서는 직접 넣어 주세요.

```bash
SITE_BUCKET=<버킷 이름> npm run deploy    # 이름은 terraform output bucket 으로 확인
```

## 6. 비용

S3 저장(수 MB)과 CloudFront 전송량 정도라서, 가족이 쓰는 규모라면 보통 한 달에 1달러도 안 나와요.
Route 53 호스팅 영역은 영역 하나당 월 0.5달러예요.

## 7. 지우기

```bash
cd infra && terraform destroy
```

1단계에서 손으로 만든 호스팅 영역과 2단계의 NS 레코드는 Terraform이 관리하지 않아서 직접 지워야 해요.
