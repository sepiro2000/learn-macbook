#!/usr/bin/env node
// site/ 폴더를 S3 버킷에 올려요. 빌드가 없어서 site/ 가 그대로 배포본이에요.
// 사용법: npm run deploy                  (미리 보기: npm run deploy -- --dryrun)
//         SITE_BUCKET=버킷이름 npm run deploy   (Terraform 상태 파일이 없는 컴퓨터에서)
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SITE = fileURLToPath(new URL('../site', import.meta.url))
const INFRA = fileURLToPath(new URL('../infra', import.meta.url))

function fail(message) {
  console.error(message)
  process.exit(1)
}

function bucketName() {
  if (process.env.SITE_BUCKET) return process.env.SITE_BUCKET
  const out = spawnSync('terraform', [`-chdir=${INFRA}`, 'output', '-raw', 'bucket'], { encoding: 'utf8' })
  return out.status === 0 ? out.stdout.trim() : ''
}

// --delete가 버킷을 비우지 않게, 꼭 있어야 하는 파일을 먼저 확인해요.
for (const file of ['index.html', '404.html']) {
  if (!existsSync(join(SITE, file))) fail(`site/${file}이 없어서 멈췄어요.`)
}

const bucket = bucketName()
if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket)) {
  fail('버킷 이름을 알 수 없어요. 먼저 infra/에서 terraform apply를 하거나 SITE_BUCKET=버킷이름을 넣어 주세요.')
}

// no-cache: 브라우저와 CloudFront가 매번 ETag로 확인해서, 캐시 무효화 없이 바로 새 버전이 보여요.
const { status, error } = spawnSync('aws', [
  's3', 'sync', SITE, `s3://${bucket}`,
  '--delete',
  '--cache-control', 'no-cache',
  '--exclude', 'dev/*', // 개발용 그림 갤러리
  '--exclude', '.*', // 점(.)으로 시작하는 파일·폴더
  '--exclude', '*/.*',
  ...process.argv.slice(2),
], { stdio: 'inherit' })
if (error) fail(`aws 명령을 실행하지 못했어요: ${error.message}`)
process.exit(status ?? 1)
