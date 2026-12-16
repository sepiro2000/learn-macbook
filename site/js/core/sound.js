// 아주 작은 WebAudio 효과음. 파일 없이 즉석에서 만들어요.
//   play('correct' | 'wrong' | 'click' | 'complete' | 'levelup' | 'pop')
//   setEnabled(bool)   ← 보호자 페이지의 '효과음' 설정 (main.js가 store 설정과 연결)
// 브라우저 정책상 사용자가 한 번이라도 클릭/키 입력을 한 뒤에만 AudioContext를 만들어요(경고 방지).

let enabled = true
let ctx = null
let gestured = false

if (typeof window !== 'undefined') {
  const mark = () => {
    gestured = true
  }
  window.addEventListener('pointerdown', mark, { capture: true, passive: true })
  window.addEventListener('keydown', mark, { capture: true, passive: true })
}

function hasGesture() {
  if (gestured) return true
  const ua = typeof navigator !== 'undefined' ? navigator.userActivation : null
  return Boolean(ua && ua.hasBeenActive)
}

function audio() {
  if (!enabled || typeof window === 'undefined' || !hasGesture()) return null
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    try {
      ctx = new AC()
    } catch {
      return null
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

/** 음 하나: freq(Hz), at(초 뒤), dur(초) */
function tone(ac, freq, at, dur, { type = 'sine', gain = 0.12, slideTo = null } = {}) {
  const t0 = ac.currentTime + at
  const osc = ac.createOscillator()
  const amp = ac.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur)
  amp.gain.setValueAtTime(0.0001, t0)
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012)
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(amp).connect(ac.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.03)
}

const SOUNDS = {
  click: (ac) => tone(ac, 720, 0, 0.05, { type: 'triangle', gain: 0.05 }),
  pop: (ac) => tone(ac, 520, 0, 0.12, { type: 'sine', gain: 0.1, slideTo: 1040 }),
  correct: (ac) => {
    tone(ac, 659, 0, 0.11, { type: 'triangle', gain: 0.11 })
    tone(ac, 988, 0.09, 0.2, { type: 'triangle', gain: 0.11 })
  },
  wrong: (ac) => {
    tone(ac, 240, 0, 0.13, { type: 'square', gain: 0.035 })
    tone(ac, 190, 0.11, 0.2, { type: 'square', gain: 0.035 })
  },
  complete: (ac) => {
    ;[523, 659, 784, 1047].forEach((f, i) => tone(ac, f, i * 0.09, 0.22, { type: 'triangle', gain: 0.1 }))
  },
  levelup: (ac) => {
    ;[523, 659, 784, 1047, 1319].forEach((f, i) => tone(ac, f, i * 0.08, 0.26, { type: 'triangle', gain: 0.09 }))
    tone(ac, 1568, 0.45, 0.5, { type: 'sine', gain: 0.07 })
  },
}

export function play(name) {
  const fn = SOUNDS[name]
  if (!fn) return
  const ac = audio()
  if (!ac) return
  try {
    fn(ac)
  } catch {
    /* 소리는 없어도 괜찮아요 */
  }
}

export function setEnabled(on) {
  enabled = Boolean(on)
}

export function isEnabled() {
  return enabled
}

export const sound = { play, setEnabled, isEnabled }
export default sound
