// 스텝 type → 렌더러 등록부.
// 렌더러 계약:  renderers[step.type](step, ctx) → { el, destroy?, ownsSay? }
//   ctx = { unit, lesson, index, total, store, nickname, username, questionKey, alreadyDone,
//           complete(outcome), say(text, mood), sound, speech, mode: 'lesson'|'review' }
//   outcome: story {} · quiz { firstTry } · terminal/finder/keyboard/code { tasks:n } · sort {} · real {}
//   complete는 여러 번 불러도 한 번만 처리돼요.
//   ownsSay: true 이면 렌더러가 step.say를 직접 그려요(플레이어가 깜빡이 말풍선에 따로 띄우지 않아요).
//   stageClass: 'is-story-art' 처럼 주면 플레이어가 무대(.stage)에 그 클래스를 붙여요 — 그림이 있는 카드가 넓은 화면에서
//               무대를 넓힐 때 써요(app.css: is-story-art 1120px · is-real-art 1120px · is-quiz-wide 1080px).
import story from './story.js'
import quiz from './quiz.js'
import real from './real.js'
import sort from './sort.js'
import terminal from './terminal.js'
import finder from './finder.js'
import keyboard from './keyboard.js'
import code from './code.js'
import robot from './robot.js'

export const renderers = { story, quiz, real, sort, terminal, finder, keyboard, code, robot }

/** 새 type을 등록하거나 바꿔 끼워요. */
export function registerRenderer(type, fn) {
  renderers[type] = fn
}
