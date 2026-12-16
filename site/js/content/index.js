// 모든 유닛을 순서대로 모아요. DOM 없이 node에서도 import 할 수 있어요.
//   UNITS                 유닛 배열 (지도 순서)
//   findLesson(id)        → { unit, lesson, unitIndex, lessonIndex } | null
//   nextLesson(id)        → 바로 다음 레슨 { unit, lesson, unitIndex, lessonIndex } | null (유닛을 넘어가요)
//   allQuizSteps()        → [{ key: 'lessonId#index', unit, lesson, step, index }]
//   findStepByKey(key)    → { key, unit, lesson, step, index } | null
import mac from './units/u1-mac.js'
import files from './units/u2-files.js'
import paths from './units/u3-paths.js'
import term1 from './units/u4-term1.js'
import computer from './units/u5-computer.js'
import term2 from './units/u6-term2.js'
import web from './units/u7-web.js'
import safety from './units/u8-safety.js'
import algo from './units/u9-algo.js'

// 레슨이 아직 없는 유닛은 지도에 나오지 않아요 (작성 중인 유닛 보호).
// 모든 스텝 종류의 작은 예시는 units/u0-sample.js 에 있어요 (지도에는 안 나와요).
export const UNITS = [mac, files, paths, term1, computer, term2, web, safety, algo].filter((u) => u.lessons?.length)

export function findLesson(id) {
  for (let unitIndex = 0; unitIndex < UNITS.length; unitIndex++) {
    const unit = UNITS[unitIndex]
    const lessonIndex = unit.lessons.findIndex((l) => l.id === id)
    if (lessonIndex >= 0) return { unit, lesson: unit.lessons[lessonIndex], unitIndex, lessonIndex }
  }
  return null
}

export function nextLesson(id) {
  const found = findLesson(id)
  if (!found) return null
  let { unitIndex, lessonIndex } = found
  lessonIndex += 1
  while (unitIndex < UNITS.length) {
    const unit = UNITS[unitIndex]
    if (lessonIndex < unit.lessons.length) return { unit, lesson: unit.lessons[lessonIndex], unitIndex, lessonIndex }
    unitIndex += 1
    lessonIndex = 0
  }
  return null
}

export function allQuizSteps() {
  const out = []
  for (const unit of UNITS) {
    for (const lesson of unit.lessons) {
      lesson.steps.forEach((step, index) => {
        if (step.type === 'quiz') out.push({ key: `${lesson.id}#${index}`, unit, lesson, step, index })
      })
    }
  }
  return out
}

export function findStepByKey(key) {
  const m = /^(.*)#(\d+)$/.exec(String(key ?? ''))
  if (!m) return null
  const found = findLesson(m[1])
  if (!found) return null
  const index = Number(m[2])
  const step = found.lesson.steps[index]
  return step ? { key, unit: found.unit, lesson: found.lesson, step, index } : null
}

// 보호자 표시가 개별 실습에만 붙어 있어도 레슨 목록에서 빠지지 않게 한다.
export function withParent(lesson) {
  return Boolean(lesson.pair || lesson.steps.some((s) => s.pair))
}

export function unitStats(unit, store) {
  const total = unit.lessons.length
  const done = unit.lessons.filter((l) => store.isLessonDone(l.id)).length
  const minutes = unit.lessons.reduce((sum, l) => sum + l.minutes, 0)
  return { total, done, minutes }
}
