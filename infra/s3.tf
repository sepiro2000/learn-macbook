# 비공개 버킷. CloudFront(OAC)만 읽을 수 있어요.
resource "aws_s3_bucket" "site" {
  bucket = local.bucket_name

  # 안의 파일은 전부 site/ 에서 Terraform이 올린 것이라 지워도 다시 만들 수 있어요.
  force_destroy = true
}

resource "aws_s3_bucket_public_access_block" "site" {
  bucket                  = aws_s3_bucket.site.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_ownership_controls" "site" {
  bucket = aws_s3_bucket.site.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

# SSE-S3면 객체 ETag가 MD5와 같아서 etag = filemd5() 비교가 맞아떨어져요.
resource "aws_s3_bucket_server_side_encryption_configuration" "site" {
  bucket = aws_s3_bucket.site.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

data "aws_iam_policy_document" "site_bucket" {
  statement {
    sid       = "AllowCloudFrontOAC"
    effect    = "Allow"
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.site.arn}/*"]

    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.site.arn]
    }
  }
}

resource "aws_s3_bucket_policy" "site" {
  bucket = aws_s3_bucket.site.id
  policy = data.aws_iam_policy_document.site_bucket.json

  depends_on = [aws_s3_bucket_public_access_block.site]
}

# site/ 의 모든 파일. 내용이 바뀐 파일만 다시 올라가요(etag 비교).
# no-cache: 브라우저와 CloudFront가 매번 ETag로 확인해서, 배포하면 바로 새 버전이 보여요
# (무효화(invalidation) 필요 없음. 사이트가 작아서 비용 차이도 거의 없어요).
resource "aws_s3_object" "site" {
  for_each = local.site_objects

  bucket        = aws_s3_bucket.site.id
  key           = each.key
  source        = each.value.source
  etag          = filemd5(each.value.source)
  content_type  = each.value.content_type
  cache_control = "no-cache"

  depends_on = [aws_s3_bucket_server_side_encryption_configuration.site]
}
