output "url" {
  description = "사이트 주소."
  value       = "https://${var.domain_name}"
}

output "cloudfront_domain_name" {
  description = "CloudFront 배포 도메인 (Route 53 별칭 대상)."
  value       = aws_cloudfront_distribution.site.domain_name
}

output "cloudfront_distribution_id" {
  description = "CloudFront 배포 ID."
  value       = aws_cloudfront_distribution.site.id
}

output "bucket" {
  description = "사이트 파일이 들어 있는 S3 버킷."
  value       = aws_s3_bucket.site.id
}

output "certificate_arn" {
  description = "CloudFront가 쓰는 ACM 인증서."
  value       = local.certificate_arn
}
