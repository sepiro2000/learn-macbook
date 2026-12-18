locals {
  prefix     = var.name_prefix
  account_id = data.aws_caller_identity.current.account_id

  tags = merge({
    Project   = "learn-macbook"
    ManagedBy = "terraform"
  }, var.tags)

  bucket_name = "${local.prefix}-site-${local.account_id}-${var.aws_region}"
  origin_id   = "site-s3"

  # 로컬 개발 서버와 같은 보안 헤더 (config/security-headers.json 한 곳에서 관리)
  security_headers = jsondecode(file("${path.module}/../config/security-headers.json"))

  certificate_arn = var.acm_certificate_arn != "" ? var.acm_certificate_arn : aws_acm_certificate_validation.site[0].certificate_arn
}
