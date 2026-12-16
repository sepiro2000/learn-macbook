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

  # 배포할 파일: site/** 에서 개발용 dev/ 폴더와 점(.)으로 시작하는 파일·폴더만 빼고 전부.
  site_root = "${path.module}/../site"
  site_files = toset([
    for f in fileset(local.site_root, "**") : f
    if !startswith(f, "dev/") && !can(regex("(^|/)\\.", f))
  ])

  mime_types = {
    html        = "text/html; charset=utf-8"
    js          = "text/javascript; charset=utf-8"
    mjs         = "text/javascript; charset=utf-8"
    css         = "text/css; charset=utf-8"
    json        = "application/json; charset=utf-8"
    webmanifest = "application/manifest+json"
    svg         = "image/svg+xml"
    png         = "image/png"
    jpg         = "image/jpeg"
    jpeg        = "image/jpeg"
    gif         = "image/gif"
    webp        = "image/webp"
    ico         = "image/x-icon"
    txt         = "text/plain; charset=utf-8"
    woff2       = "font/woff2"
    mp3         = "audio/mpeg"
    wav         = "audio/wav"
  }

  site_objects = {
    for f in local.site_files : f => {
      source       = "${local.site_root}/${f}"
      content_type = lookup(local.mime_types, lower(element(split(".", f), length(split(".", f)) - 1)), "application/octet-stream")
    }
  }

  certificate_arn = var.acm_certificate_arn != "" ? var.acm_certificate_arn : aws_acm_certificate_validation.site[0].certificate_arn
}
