// 해시 라우터: #/ , #/lesson/<id>, #/lesson/<id>/<stepNo>, #/playground, #/review, #/badges, #/parents
// 해시 방식이라 CloudFront/S3에 따로 재작성 규칙이 필요 없어요.

export function parseHash(hash) {
  const path = String(hash || '').replace(/^#/, '').replace(/^\/+/, '')
  const parts = path.split('/').filter(Boolean).map((p) => {
    try {
      return decodeURIComponent(p)
    } catch {
      return p
    }
  })
  const [name = 'map', ...params] = parts
  return { name, params }
}

export function href(name, ...params) {
  if (name === 'map') return '#/'
  return '#/' + [name, ...params].map((p) => encodeURIComponent(String(p))).join('/')
}

export function createRouter(routes, { onNotFound } = {}) {
  let current = null
  let cleanup = null

  async function render() {
    const route = parseHash(location.hash)
    const handler = routes[route.name] ?? onNotFound
    if (typeof cleanup === 'function') {
      try {
        cleanup()
      } catch (err) {
        console.error('[router] cleanup failed', err)
      }
    }
    cleanup = null
    current = route
    if (handler) cleanup = await handler(route)
  }

  return {
    start() {
      addEventListener('hashchange', render)
      return render()
    },
    go(name, ...params) {
      const target = href(name, ...params)
      if (location.hash === target) return render()
      location.hash = target
    },
    replace(name, ...params) {
      history.replaceState(null, '', href(name, ...params))
      return render()
    },
    get current() {
      return current
    },
  }
}
