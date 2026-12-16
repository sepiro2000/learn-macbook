// 아주 작은 이벤트 발행기. DOM 없이 node에서도 동작해요.
export class Emitter {
  #handlers = new Map()

  on(type, fn) {
    if (!this.#handlers.has(type)) this.#handlers.set(type, new Set())
    this.#handlers.get(type).add(fn)
    return () => this.off(type, fn)
  }

  off(type, fn) {
    this.#handlers.get(type)?.delete(fn)
  }

  emit(type, payload) {
    for (const fn of [...(this.#handlers.get(type) ?? [])]) {
      try {
        fn(payload)
      } catch (err) {
        console.error(`[Emitter] '${type}' handler failed`, err)
      }
    }
  }
}
