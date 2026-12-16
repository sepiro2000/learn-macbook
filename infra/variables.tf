variable "aws_region" {
  description = "S3 버킷을 만들 리전."
  type        = string
  default     = "ap-northeast-2"

  validation {
    condition     = can(regex("^[a-z]{2}(-[a-z]+)+-[0-9]$", var.aws_region))
    error_message = "aws_region은 \"ap-northeast-2\" 같은 모양이어야 해요."
  }
}

variable "name_prefix" {
  description = "모든 리소스 이름 앞에 붙는 접두사."
  type        = string
  default     = "learn-macbook"

  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{0,22}[a-z0-9]$", var.name_prefix))
    error_message = "name_prefix는 소문자·숫자·하이픈 2~24자이고, 문자로 시작하고 하이픈으로 끝나지 않아야 해요."
  }
}

variable "domain_name" {
  description = "CloudFront가 서비스할 주소 (예: learn.example.com). route53_zone_id 영역 안에 있어야 해요."
  type        = string

  validation {
    condition     = can(regex("^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z]{2,63}$", var.domain_name))
    error_message = "domain_name은 \"learn.example.com\" 같은 소문자 호스트 이름이어야 해요."
  }
}

variable "route53_zone_id" {
  description = "이 계정의 공개 Route 53 호스팅 영역 ID (Z로 시작, /hostedzone/ 제외). 부모 영역(example.com)이어도 되고, 다른 계정의 부모 영역에서 NS로 위임받은 domain_name 전용 영역이어도 돼요."
  type        = string

  validation {
    condition     = can(regex("^Z[0-9A-Z]{4,32}$", var.route53_zone_id))
    error_message = "route53_zone_id는 \"Z0123456789ABCDEFGHIJ\" 같은 모양이어야 해요 (/hostedzone/ 빼고)."
  }
}

variable "acm_certificate_arn" {
  description = "이미 발급된(ISSUED) us-east-1 ACM 인증서 ARN. 비워 두면 Terraform이 인증서를 만들고 route53_zone_id 영역에 DNS 검증 레코드를 넣어요."
  type        = string
  default     = ""

  validation {
    condition     = var.acm_certificate_arn == "" || can(regex("^arn:aws:acm:us-east-1:[0-9]{12}:certificate/[0-9a-zA-Z-]+$", var.acm_certificate_arn))
    error_message = "acm_certificate_arn은 us-east-1 인증서여야 해요 (arn:aws:acm:us-east-1:<계정>:certificate/<id>). CloudFront는 다른 리전 인증서를 못 써요."
  }
}

variable "price_class" {
  description = "CloudFront 가격 등급. PriceClass_200에 한국·일본 엣지가 들어 있어요."
  type        = string
  default     = "PriceClass_200"

  validation {
    condition     = contains(["PriceClass_100", "PriceClass_200", "PriceClass_All"], var.price_class)
    error_message = "price_class는 PriceClass_100, PriceClass_200, PriceClass_All 중 하나예요."
  }
}

variable "route53_allow_overwrite" {
  description = "같은 이름의 A/AAAA 레코드가 이미 있으면 덮어쓸지 (예전 레코드를 옮겨 올 때만 true)."
  type        = bool
  default     = false
}

variable "tags" {
  description = "모든 리소스에 더할 태그."
  type        = map(string)
  default     = {}
}
