data "aws_caller_identity" "current" {}

data "aws_route53_zone" "this" {
  zone_id = var.route53_zone_id

  lifecycle {
    postcondition {
      condition     = var.domain_name == trimsuffix(self.name, ".") || endswith(var.domain_name, ".${trimsuffix(self.name, ".")}")
      error_message = "domain_name(${var.domain_name})이 호스팅 영역 ${var.route53_zone_id}(${self.name}) 안에 있지 않아요."
    }
    postcondition {
      condition     = self.private_zone != true
      error_message = "route53_zone_id는 공개(public) 호스팅 영역이어야 해요."
    }
  }
}

data "aws_cloudfront_cache_policy" "caching_optimized" {
  name = "Managed-CachingOptimized"
}
