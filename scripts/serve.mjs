#!/usr/bin/env node
// 의존성 없는 로컬 개발 서버: site/ 폴더를 http://localhost:5173 으로 보여 줘요.
// 사용법: npm run serve   (포트 바꾸기: PORT=8080 npm run serve)
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(fileURLToPath(new URL('../site', import.meta.url)))
// 운영(CloudFront)과 같은 보안 헤더를 보내서, CSP 위반을 개발 중에 바로 알아차려요.
const HEADERS = JSON.parse(readFileSync(new URL('../config/security-headers.json', import.meta.url), 'utf8'))
const PORT = Number(process.env.PORT || 5173)
const HOST = process.env.HOST || '127.0.0.1'
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
}

export function startServer({ port = PORT, host = HOST, quiet = false } = {}) {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x')
      let path = decodeURIComponent(url.pathname)
      if (path.endsWith('/')) path += 'index.html'
      const file = normalize(join(ROOT, path))
      if (file !== ROOT && !file.startsWith(ROOT + sep)) {
        res.writeHead(403).end('forbidden')
        return
      }
      const info = await stat(file).catch(() => null)
      const security = path.startsWith('/sandbox/') ? HEADERS.sandbox : HEADERS.main
      if (!info || !info.isFile()) {
        // CloudFront처럼 404.html을 보여 줘요(없으면 글자로).
        const page = await readFile(join(ROOT, '404.html')).catch(() => null)
        res.writeHead(404, { ...HEADERS.main, 'content-type': page ? TYPES['.html'] : 'text/plain; charset=utf-8' })
        res.end(page ?? '404 없음: ' + path)
        return
      }
      const body = await readFile(file)
      res.writeHead(200, {
        ...security,
        'x-content-type-options': 'nosniff',
        'content-type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream',
        'cache-control': 'no-store',
      })
      res.end(body)
    } catch (err) {
      res.writeHead(500).end(String(err))
    }
  })
  return new Promise((ok) => server.listen(port, host, () => {
    if (!quiet) console.log(`learn-macbook 개발 서버: http://${host}:${server.address().port}/`)
    ok(server)
  }))
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startServer()
}
