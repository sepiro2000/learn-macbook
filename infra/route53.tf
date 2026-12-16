resource "aws_route53_record" "site" {
  for_each = toset(["A", "AAAA"])

  zone_id         = var.route53_zone_id
  name            = var.domain_name
  type            = each.key
  allow_overwrite = var.route53_allow_overwrite

  alias {
    name                   = aws_cloudfront_distribution.site.domain_name
    zone_id                = aws_cloudfront_distribution.site.hosted_zone_id
    evaluate_target_health = false
  }
}
