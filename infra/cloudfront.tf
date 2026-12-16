resource "aws_cloudfront_origin_access_control" "site" {
  name                              = "${local.prefix}-oac"
  description                       = "learn-macbook site bucket"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

# 보안 헤더: main = 사이트 전체, sandbox = /sandbox/* (아이가 만든 HTML을 실행하는 격리 페이지)
resource "aws_cloudfront_response_headers_policy" "headers" {
  for_each = {
    main    = local.security_headers.main
    sandbox = local.security_headers.sandbox
  }

  name    = "${local.prefix}-${each.key}-headers"
  comment = "learn-macbook ${each.key} security headers (config/security-headers.json)"

  security_headers_config {
    strict_transport_security {
      access_control_max_age_sec = 31536000
      include_subdomains         = false
      preload                    = false
      override                   = true
    }

    content_security_policy {
      content_security_policy = each.value["Content-Security-Policy"]
      override                = true
    }

    content_type_options {
      override = true
    }

    referrer_policy {
      referrer_policy = each.value["Referrer-Policy"]
      override        = true
    }

    frame_options {
      frame_option = each.value["X-Frame-Options"]
      override     = true
    }
  }

  custom_headers_config {
    items {
      header   = "Permissions-Policy"
      value    = each.value["Permissions-Policy"]
      override = true
    }
  }
}

resource "aws_cloudfront_distribution" "site" {
  enabled             = true
  comment             = "learn-macbook (${var.domain_name})"
  aliases             = [var.domain_name]
  default_root_object = "index.html"
  http_version        = "http2and3"
  is_ipv6_enabled     = true
  price_class         = var.price_class

  origin {
    origin_id                = local.origin_id
    domain_name              = aws_s3_bucket.site.bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.site.id
  }

  default_cache_behavior {
    target_origin_id           = local.origin_id
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = data.aws_cloudfront_cache_policy.caching_optimized.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.headers["main"].id
  }

  ordered_cache_behavior {
    path_pattern               = "/sandbox/*"
    target_origin_id           = local.origin_id
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = data.aws_cloudfront_cache_policy.caching_optimized.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.headers["sandbox"].id
  }

  # OAC로 읽으면 없는 파일은 403으로 와요. 둘 다 친절한 404 페이지로.
  # (사이트 안의 이동은 해시(#/...) 라우팅이라 여기에 걸리지 않아요.)
  custom_error_response {
    error_code            = 403
    response_code         = 404
    response_page_path    = "/404.html"
    error_caching_min_ttl = 60
  }

  custom_error_response {
    error_code            = 404
    response_code         = 404
    response_page_path    = "/404.html"
    error_caching_min_ttl = 60
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    acm_certificate_arn      = local.certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }

  lifecycle {
    precondition {
      condition     = contains(keys(local.site_objects), "index.html") && contains(keys(local.site_objects), "404.html")
      error_message = "site/index.html 또는 site/404.html이 없어요. 저장소 전체가 있는 곳에서 terraform을 실행하세요."
    }
    # CloudFront는 같은 계정의 인증서만 써요. 실수로 부모 도메인 계정의 인증서를 넣으면 여기서 멈춰요.
    precondition {
      condition     = var.acm_certificate_arn == "" || split(":", var.acm_certificate_arn)[4] == local.account_id
      error_message = "acm_certificate_arn이 다른 계정(${var.acm_certificate_arn == "" ? "-" : split(":", var.acm_certificate_arn)[4]})의 인증서예요. CloudFront는 같은 계정(${local.account_id})의 us-east-1 인증서만 쓸 수 있어요. 비워 두면 Terraform이 만들어 줘요."
    }
  }
}
