// 유닛 6 터미널 활용 · docs/CURRICULUM.md 참고
// 이 파일은 DOM 없이 node에서도 import 돼야 해요 (scripts/check-content.mjs). checks.js 말고는 import하지 마세요.
// 이 유닛 전용 그림은 site/js/art/u6.js 에 'u6-' 접두사로 등록해요.
import { ranOk, cwdIs, exists, missing, fileHas, stdoutHas, all, not } from '../checks.js'

// 보호자 화면용 표준 연결 (docs/research/kr-curriculum.md · intl-pedagogy.md에서 확인된 코드만)
const STD_DATA = 'CSTA 2017 1A-DA-05' // 저장·복사·검색·읽기·고치기·지우기
const STD_CMD = '2022 실과 [6실05-02]' // 컴퓨터에게 명령하는 방법 체험
const STD_MANAGE = '2022 정보 [9정02-02]' // 목적에 맞게 구분하여 관리
const STD_OS = '2022 정보 [9정01-01]' // 운영 체제의 기능

// ── 이 유닛에서 쓰는 작은 판정 도우미 (모두 (ctx) => boolean) ──

/** 방금 명령의 오류 출력(stderr)에 글자(또는 정규식)가 있는지 */
const stderrHas = (text) => (ctx) => {
  const err = String(ctx.stderr ?? '')
  return text instanceof RegExp ? text.test(err) : err.includes(text)
}

/** 일부러 틀려 보는 과제: 명령이 cmd이고 오류로 끝났으며, 오류 출력에 text가 있는지.
 *  (이름 뒤에 / 를 붙였거나 Tab으로 완성한 것도 받아요: 'rmdir 헌종이/') */
const erred = (cmd, text) => (ctx) => ctx.cmd === cmd && ctx.exitCode !== 0 && stderrHas(text)(ctx)

/** 명령 cmd가 오류 없이 끝났고, 인자 중 하나가 name을 가리키는지 (메모.txt · ./메모.txt · ~/practice/메모.txt 모두) */
const ranOn = (cmd, name) => (ctx) =>
  ctx.cmd === cmd && ctx.exitCode === 0 && (ctx.argv ?? []).slice(1).some((a) => a === name || a.endsWith('/' + name))

/** say에 읽을 글을 붙여서 쳤는지 */
const said = (ctx) => ctx.cmd === 'say' && ctx.exitCode === 0 && (ctx.argv ?? []).length > 1

/** 방금 출력에 text가 n번 이상 나왔는지 */
const stdoutCount = (text, n) => (ctx) => String(ctx.stdout ?? '').split(text).length - 1 >= n

/** 보스: 용의자 세 명의 알리바이를 다 읽었는지. 별표로 한 번에 읽어도, 한 명씩 따로 읽어도 돼요. */
const SUSPECTS = ['나비', '콩이', '윙윙']
const readAllAlibis = (ctx) => {
  if (ctx.cmd !== 'cat' || ctx.exitCode !== 0 || !stdoutHas('알리바이')(ctx)) return false
  if (stdoutCount('알리바이', 3)(ctx)) return true
  const cats = (ctx.history ?? []).filter((l) => /^\s*cat\s/.test(l))
  return SUSPECTS.every((n) => cats.some((l) => l.includes(n)))
}

// ── 파일 시스템 (FsSpec: 홈 폴더 기준) ──
const IMG = (name) => `@art:${name}`

// 레슨 1 두 번째 터미널: 앞 실습에서 만든 폴더가 그대로 있는 것처럼 시작해요.
const MKDIR_FS = { 'practice/': { '게임/': {}, '그림/': {}, '음악/': {} } }

// 레슨 2
const FILES_FS = { 'practice/': { '게임/': {} } }
const FILES_FS2 = { 'practice/': { '게임/': {}, '메모.txt': '', '인사.txt': '안녕하세요\n' } }

// 레슨 3 첫 터미널: 쓰는 것만 두어서 나무 그림이 한눈에 들어와요
const CPMV_FS = {
  'practice/': {
    '일기.txt': '오늘은 터미널로 폴더를 만들었다.\n생각보다 재미있다!\n',
    '낙서.txt': '아무 말 대잔치\n',
    '고양이.jpg': IMG('photo-cat'),
    '사진/': {},
  },
}

// 레슨 3 두 번째 터미널: 폴더째 복사
const CPR_FS = {
  'practice/': {
    '일기.txt': '오늘은 터미널로 폴더를 만들었다.\n생각보다 재미있다!\n',
    '사진/': { '고양이.jpg': IMG('photo-cat'), '강아지.png': IMG('photo-dog') },
  },
}

// 레슨 4: 지워도 되는 연습 파일들
const RM_FS = {
  'practice/': {
    '낙서.txt': '아무 말 대잔치\n',
    '메모.txt': '우유 사 오기\n줄넘기 100번\n',
    '고양이.jpg': IMG('photo-cat'),
    '빈상자/': {},
    '헌종이/': { '연습1.txt': '내일 발표할 자료, 지우지 마세요.\n', '연습2.txt': '이것도 연습\n' },
  },
}

// 레슨 6: 숨김 파일 + 별표 연습
const STAR_FS = {
  'practice/': {
    '고양이.jpg': IMG('photo-cat'),
    '바다.jpg': IMG('photo-sea'),
    '강아지.png': IMG('photo-dog'),
    '케이크.png': IMG('photo-cake'),
    '메모.txt': '우유 사 오기\n',
    '일기.txt': '오늘은 별표를 배웠다.\n',
    '숙제.txt': '수학 34쪽\n',
    '노래.mp3': 'ID3',
    '사진/': {},
    '.숨은쪽지': '찾았다! 이름이 점(.)으로 시작하면 숨김 파일이에요.\nls -a 로만 보여요.\n',
  },
}

// 레슨 7: 내 맥에 지을 기지 모양 (나무 그림)
const BASE_TREE = {
  name: '~', label: 'me (홈)', kind: 'home',
  children: [{
    name: 'practice',
    children: [{
      name: 'base',
      children: [{ name: 'maps/' }, { name: 'notes/' }, { name: 'photos/' }, { name: 'hi.txt' }, { name: 'log.txt' }],
    }],
  }],
}

export default {
  id: 'term2',
  no: 6,
  title: '터미널 활용',
  subtitle: '파일을 만들고 복사하기',
  emoji: '🛠️',
  color: '#E26647',
  challenge: '연습실에서 보고서 원본을 남기고 사본만 다른 폴더로 옮기려면 어떤 순서로 할까요?',
  badge: { id: 'badge-term2', name: '터미널 전문가', emoji: '🛠️', desc: '이제 터미널로 파일과 폴더를 만들고 정리할 수 있어요' },
  lessons: [
    // ─────────────────────────────── 1. 폴더 만들기 mkdir ───────────────────────────────
    {
      id: 'term2-1-mkdir',
      title: 'mkdir로 폴더 만들기',
      summary: '폴더 여러 개를 만들고 띄어쓰기가 있는 이름도 써 봐요.',
      minutes: 7,
      standards: [STD_DATA, STD_CMD],
      pair: false,
      steps: [
        {
          type: 'story',
          title: '한 줄로 폴더 만들기',
          art: 'u6-mkdir',
          body: '<p>Finder에서는 <b>새로운 폴더</b>를 눌러 방을 만들었죠? 터미널에서는 <code>mkdir 게임</code> 한 줄이면 <b>게임</b> 폴더가 생겨요.</p><p><b>mkdir</b>은 <b>m</b>a<b>k</b>e <b>dir</b>ectory(디렉터리 만들기)의 줄임말이고, <b>디렉터리</b>는 폴더의 다른 이름이에요.</p>',
          tip: 'mkdir은 성공하면 아무 말도 안 해요. 폴더가 생겼는지는 <code>ls</code>로 확인해요.',
          say: '이번 레슨은 연습 터미널만 써요. 결과를 옆의 폴더 그림에서 찾아보세요.',
        },
        {
          type: 'terminal',
          title: '폴더 만들기',
          body: '<p>여기는 연습 폴더 <code>~/practice</code>예요. 명령을 치면 나무 그림에 새 폴더가 뿅 생겨요.</p>',
          fs: 'home-basic',
          cwd: '~/practice',
          view: 'tree',
          viewRoot: '~/practice',
          tasks: [
            {
              goal: '<code>mkdir 게임</code>을 쳐서 <b>게임</b> 폴더를 만들어요.',
              hint: ['명령 이름, 한 칸 띄우기, 폴더 이름 순서로 써요.', '<code>mkdir</code>은 영어 모드로, <b>게임</b>은 한글 모드로 바꿔서 쳐요.'],
              check: exists('~/practice/게임', 'dir'),
              solution: ['mkdir 게임'],
              praise: '뿅! <b>게임</b> 폴더가 생겼어요.',
            },
            {
              goal: '정말 생겼는지 <code>ls</code>로 확인해요.',
              hint: ['폴더 안을 보여 주는 명령이에요.', '엘(l) 에스(s) 두 글자예요.'],
              check: all(ranOk('ls'), stdoutHas('게임')),
              solution: ['ls'],
            },
            {
              goal: '이름을 띄어 쓰면 폴더를 <b>여러 개 한 번에</b> 만들어요. <code>mkdir 그림 음악</code>을 쳐 보세요.',
              hint: ['mkdir 뒤에 이름 두 개를 한 칸 띄우고 써요.', '<code>mkdir 그림 음악</code> 그대로 쳐요.'],
              check: all(exists('~/practice/그림', 'dir'), exists('~/practice/음악', 'dir')),
              solution: ['mkdir 그림 음악'],
              praise: '폴더 두 개가 한꺼번에 생겼어요!',
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '빈 폴더에서 <code>mkdir 내 게임</code>을 치면 어떻게 될까요?',
          choices: ['<b>내 게임</b> 폴더가 1개 생겨요', '<b>내</b> 폴더 안에 <b>게임</b> 폴더가 생겨요', '<b>내</b> 폴더와 <b>게임</b> 폴더, 2개가 생겨요', '오류가 나고 아무것도 안 생겨요'],
          answer: 2,
          hint: '방금 <code>mkdir 그림 음악</code>에서 띄어쓰기가 무슨 일을 했는지 떠올려 봐요.',
          explain: '맞아요! 터미널에게 띄어쓰기는 "여기서 이름이 끝나요"라는 뜻이에요. 그래서 <b>내</b>, <b>게임</b> 두 폴더가 생겨요.',
        },
        {
          type: 'story',
          title: '띄어쓰기 함정과 따옴표',
          art: 'u6-space-trap',
          body: '<p>유닛 4에서 <code>cd "내 폴더"</code>로 배운 <b>따옴표</b>, 기억나요? 이름 안에 띄어쓰기를 넣고 싶으면 이름 전체를 따옴표로 감싸요. <code>mkdir "내 게임"</code>은 폴더를 <b>딱 1개</b> 만들어요.</p><p>따옴표는 "여기부터 여기까지가 한 이름이에요" 하고 묶어 주는 끈이에요.</p>',
          tip: '큰따옴표 <kbd>"</kbd>는 <kbd>⇧ shift</kbd> + <kbd>\'</kbd> 키예요. 매번 따옴표를 치기는 번거로우니, 터미널에서 쓸 이름은 <b>띄어쓰기 없이</b> 지으면 편해요.',
        },
        {
          type: 'terminal',
          title: '따옴표와 -p',
          body: '<p>앞에서 만든 게임, 그림, 음악 폴더가 그대로 있어요. 이번엔 이름에 띄어쓰기를 넣고, 같은 이름도 만들어 봐요.</p>',
          fs: MKDIR_FS,
          cwd: '~/practice',
          view: 'tree',
          viewRoot: '~/practice',
          tasks: [
            {
              goal: '띄어쓰기가 있는 <b>내 숙제</b> 폴더를 <b>하나</b> 만들어요.',
              hint: ['따옴표가 없으면 <b>내</b>, <b>숙제</b> 두 폴더가 생겨요.', '이름 전체를 큰따옴표로 감싸요.'],
              check: exists('~/practice/내 숙제', 'dir'),
              solution: ['mkdir "내 숙제"'],
              praise: '따옴표 덕분에 폴더가 하나만 생겼어요!',
            },
            {
              goal: '이미 있는 이름으로 또 만들면? <code>mkdir 게임</code>을 쳐서 오류를 읽어 봐요.',
              hint: ['일부러 틀려 보는 미션이에요. 오류가 나야 성공이에요!', '<code>mkdir 게임</code>을 한 번 더 쳐요.'],
              check: erred('mkdir', 'File exists'),
              solution: ['mkdir 게임'],
              praise: '<code>File exists</code>는 "그 이름은 이미 있어요"라는 뜻이에요.',
            },
            {
              goal: '폴더 안의 폴더 안의 폴더를 한 번에! <code>mkdir -p 학교/6학년/수학</code>을 쳐요.',
              hint: ['<code>-p</code>를 붙이면 중간에 없는 폴더까지 한꺼번에 만들어요.', '폴더 이름 사이는 <code>/</code>로 이어요.'],
              check: exists('~/practice/학교/6학년/수학', 'dir'),
              solution: ['mkdir -p 학교/6학년/수학'],
              praise: '학교 → 6학년 → 수학, 세 층이 한 번에 생겼어요! 나무 그림의 <b>6학년</b>을 누르면 <b>수학</b>까지 보여요.',
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'ox',
          question: '같은 폴더 안에 이름이 똑같은 폴더를 하나 더 만들 수 있어요.',
          answer: false,
          hint: 'Finder에서 이름과 위치가 완전히 같은 폴더 두 개를 구별할 수 있었나요?',
          explain: '안 돼요. <code>mkdir: 게임: File exists</code> 오류가 나요. Finder에서도 한 폴더 안에 같은 이름은 둘 수 없었죠?',
        },
        {
          type: 'quiz',
          kind: 'input',
          question: '이름이 ‘여름 방학’인 폴더 <b>하나</b>를 만드는 명령을 써 보세요.',
          answer: ['mkdir "여름 방학"', "mkdir '여름 방학'", 'mkdir 여름\\ 방학', 'mkdir -p "여름 방학"', "mkdir -p '여름 방학'", 'mkdir "여름 방학/"', "mkdir '여름 방학/'"],
          placeholder: '여기에 명령을 써요',
          hint: '이름에 띄어쓰기가 있으니 이름 전체를 따옴표로 감싸요.',
          explain: '<code>mkdir "여름 방학"</code> 정답! 따옴표가 없으면 <b>여름</b>, <b>방학</b> 두 폴더가 생겨요.',
        },
      ],
    },

    // ─────────────────────────────── 2. 파일 만들고 읽기 ───────────────────────────────
    {
      id: 'term2-2-files',
      title: '파일 만들고 읽기',
      summary: '글을 덮어쓸 때와 이어 쓸 때 파일이 어떻게 달라지는지 봐요.',
      minutes: 8,
      standards: [STD_DATA, STD_CMD],
      pair: false,
      steps: [
        {
          type: 'story',
          title: '파일 도구 세 가지',
          art: 'u6-file-tools',
          body: '<p><b>touch</b>는 이름이 같은 파일이 없을 때 빈 파일을 만들어요. 이미 있다면 내용은 그대로 두고 파일의 시각 정보를 바꿔요.</p><p><code>echo 안녕 &gt; 인사.txt</code>는 글을 파일에 쓰고, <code>cat 인사.txt</code>는 그 글을 화면에 보여 줘요.</p>',
          tip: '<code>&gt;</code>는 원래 내용을 지우고 써요. 이 명령은 사이트의 연습 터미널에서만 사용해요.',
        },
        {
          type: 'terminal',
          title: '쓰고 읽기',
          body: '<p>파일을 만들고, 글을 쓰고, 읽어 봐요. 꺾쇠 <code>&gt;</code>는 <kbd>⇧ shift</kbd> + <kbd>.</kbd>(마침표 키)예요.</p>',
          fs: FILES_FS,
          cwd: '~/practice',
          view: 'tree',
          viewRoot: '~/practice',
          tasks: [
            {
              goal: '<code>touch 메모.txt</code>로 빈 파일을 만들어요.',
              hint: ['빈 파일을 만드는 명령은 <b>touch</b>예요.', '이름 끝에 <code>.txt</code>를 붙이면 글 파일이에요.'],
              check: exists('~/practice/메모.txt', 'file'),
              solution: ['touch 메모.txt'],
            },
            {
              goal: '<code>cat 메모.txt</code>로 읽어 봐요. 무엇이 나올까요?',
              hint: ['파일을 읽는 명령은 <b>cat</b>이에요.', '<code>cat</code> 다음에 한 칸 띄우고 파일 이름을 써요.'],
              check: ranOn('cat', '메모.txt'),
              solution: ['cat 메모.txt'],
              praise: '아무것도 안 나왔죠? 빈 파일이라서 그래요.',
            },
            {
              goal: '이번엔 글이 든 파일! <code>echo "안녕하세요" &gt; 인사.txt</code>를 쳐요.',
              hint: ['echo 다음에 쓸 글, 그다음 꺾쇠 <code>&gt;</code>, 마지막에 파일 이름이에요.', '따옴표 안의 글은 마음대로 바꿔도 돼요.'],
              check: fileHas('~/practice/인사.txt', /\S/),
              solution: ['echo "안녕하세요" > 인사.txt'],
              praise: '<b>인사.txt</b>가 생겼어요. 화면에는 아무것도 안 나왔죠? 글이 파일로 갔거든요.',
            },
            {
              goal: '<code>cat 인사.txt</code>로 방금 쓴 글을 읽어요.',
              hint: ['읽는 명령 cat을 써요.', '<code>cat 인사.txt</code>'],
              check: all(ranOn('cat', '인사.txt'), stdoutHas(/\S/)),
              solution: ['cat 인사.txt'],
              praise: '파일에 담긴 글이 화면에 나왔어요!',
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'choice',
          art: {
            name: 'terminal',
            opts: {
              lines: [
                { prompt: 'practice', text: 'echo 사과 > 과일.txt' },
                { prompt: 'practice', text: 'echo 바나나 > 과일.txt' },
                { prompt: 'practice', text: 'cat 과일.txt' },
                { text: '❓', cls: 'hint' },
              ],
              cursor: false,
            },
          },
          question: '이 세 줄을 차례로 치면, 마지막 <code>cat</code>은 무엇을 보여 줄까요?',
          choices: ['사과', '바나나', '사과, 그 아래 줄에 바나나', '오류가 나요'],
          answer: 1,
          hint: '<code>&gt;</code>는 파일에 글을 <b>새로</b> 담아요. 그러면 먼저 들어 있던 사과는 어떻게 될까요?',
          explain: '맞아요! <code>&gt;</code>는 파일을 <b>새로 덮어써요</b>. 그래서 사과는 지워지고 바나나만 남아요.',
        },
        {
          type: 'story',
          title: '덮어쓰기(&gt;)와 이어 쓰기(&gt;&gt;)',
          art: 'u6-redirect',
          body: '<p><code>&gt;</code>는 기존 파일의 내용을 <b>지우고 새로</b> 써요. <code>&gt;&gt;</code>는 원래 글을 그대로 두고 <b>맨 끝에 덧붙여요</b>.</p><p>할 일 목록에 한 줄을 더하려면 어느 쪽을 쓰면 좋을까요?</p>',
        },
        {
          type: 'terminal',
          title: '이어 쓰기',
          body: '<p><b>인사.txt</b>에는 "안녕하세요" 한 줄이 들어 있어요. 여기에 한 줄을 더해 봐요.</p>',
          fs: FILES_FS2,
          cwd: '~/practice',
          view: 'tree',
          viewRoot: '~/practice',
          tasks: [
            {
              goal: '<code>echo 반가워요 &gt;&gt; 인사.txt</code>로 한 줄을 덧붙여요.',
              hint: ['꺾쇠를 <b>두 개</b> 붙여 써요. 하나만 쓰면 "안녕하세요"가 지워져요!', '벌써 지워졌다면 <code>echo 안녕하세요 &gt; 인사.txt</code>로 첫 줄을 다시 쓰고 해 봐요.'],
              check: fileHas('~/practice/인사.txt', /안녕하세요\n.*\S/),
              solution: ['echo 반가워요 >> 인사.txt'],
              praise: '원래 글은 그대로, 끝에 한 줄이 늘었어요.',
            },
            {
              goal: '<code>cat 인사.txt</code>로 두 줄이 다 있는지 확인해요.',
              hint: ['읽는 명령은 cat이에요.', '<code>cat 인사.txt</code>'],
              check: all(ranOk('cat'), stdoutHas('안녕하세요'), stdoutHas(/\n\S/)),
              solution: ['cat 인사.txt'],
            },
            {
              goal: '일부러 틀려 봐요! 확장자를 빼먹고 <code>cat 인사</code>를 쳐서 오류를 읽어요.',
              hint: ['오류가 나야 성공이에요.', '<code>.txt</code>를 빼고 <code>cat 인사</code>만 쳐요.'],
              check: erred('cat', 'No such file or directory'),
              solution: ['cat 인사'],
              praise: '<code>No such file or directory</code>는 "그런 이름의 파일이 없어요"예요. 파일 이름은 <code>.txt</code>까지 다 써야 해요.',
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'order',
          question: '<b>할일.txt</b>에 두 줄을 모두 남기고 읽으려고 해요. 순서대로 눌러 보세요.',
          choices: ['cat 할일.txt', 'echo 숙제하기 &gt; 할일.txt', 'echo 줄넘기 &gt;&gt; 할일.txt'],
          answer: [1, 2, 0],
          hint: '<code>&gt;</code>가 나중에 오면 앞에 쓴 줄을 지워 버려요.',
          explain: '<code>&gt;</code>로 첫 줄을 쓰고, <code>&gt;&gt;</code>로 덧붙이고, <code>cat</code>으로 읽어요.',
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '<code>cat 게임</code>을 쳤더니 <code>cat: 게임: Is a directory</code>가 나왔어요. 무슨 뜻일까요?',
          choices: ['게임은 폴더라서 cat으로 읽을 수 없어요', '게임 파일이 비어 있어요', '게임이라는 이름이 없어요'],
          answer: 0,
          hint: '<b>directory</b>는 무엇의 다른 이름이었죠?',
          explain: '맞아요! directory는 폴더예요. 폴더 안을 보려면 <code>ls 게임</code>을 쳐요.',
        },
      ],
    },

    // ─────────────────────────────── 3. 복사·이동·이름 바꾸기 ───────────────────────────────
    {
      id: 'term2-3-cp-mv',
      title: '복사·이동·이름 바꾸기',
      summary: '원본을 남겨 두는 복사와 원본의 위치를 바꾸는 이동을 비교해요.',
      minutes: 8,
      standards: [STD_DATA, STD_MANAGE],
      pair: false,
      steps: [
        {
          type: 'story',
          title: '복사는 cp, 옮기기는 mv',
          art: 'u6-cp-mv',
          body: '<p><code>cp</code>(copy)는 복사, <code>mv</code>(move)는 이동이에요. 둘 다 <b>명령 → 무엇을 → 어디로</b> 순서로 써요.</p><p><code>mv</code>에서 마지막 자리에 현재 폴더에 없는 새 파일 이름을 쓰면 이름을 바꿀 수 있어요.</p>',
          say: '먼저 대상 폴더와 파일 이름을 확인하세요. 같은 이름이 있으면 덮어쓸 수 있어요.',
        },
        {
          type: 'terminal',
          title: '복사하고 옮기기',
          body: '<p>연습 폴더에 파일이 몇 개 있어요. 나무 그림을 보면서 해 봐요.</p>',
          fs: CPMV_FS,
          cwd: '~/practice',
          view: 'tree',
          viewRoot: '~/practice',
          tasks: [
            {
              goal: '<code>cp 일기.txt 일기-복사.txt</code>로 일기의 복사본을 만들어요.',
              hint: ['복사하는 명령은 <b>cp</b>예요.', 'cp 다음에 원래 파일, 그다음 새 이름을 써요.'],
              check: all(exists('~/practice/일기.txt', 'file'), exists('~/practice/일기-복사.txt', 'file')),
              solution: ['cp 일기.txt 일기-복사.txt'],
              praise: '똑같은 일기가 둘이 됐어요.',
            },
            {
              goal: '<code>mv 고양이.jpg 사진</code>으로 고양이 사진을 <b>사진</b> 폴더에 넣어요.',
              hint: ['옮기는 명령은 <b>mv</b>예요.', 'mv 다음에 무엇을(고양이.jpg), 그다음 어디로(사진)를 써요.'],
              check: all(exists('~/practice/사진/고양이.jpg', 'file'), missing('~/practice/고양이.jpg')),
              solution: ['mv 고양이.jpg 사진'],
              praise: '고양이가 사진 폴더로 쏙 들어갔어요.',
            },
            {
              goal: '<b>낙서.txt</b>의 이름을 <b>낙서장.txt</b>로 바꿔요.',
              hint: ['이름 바꾸기도 mv예요.', 'mv 다음에 지금 이름, 그다음 새 이름을 써요.'],
              check: all(exists('~/practice/낙서장.txt', 'file'), missing('~/practice/낙서.txt')),
              solution: ['mv 낙서.txt 낙서장.txt'],
              praise: '이름표만 바뀌고 내용은 그대로예요.',
            },
            {
              goal: '<code>ls 사진</code>으로 고양이가 잘 들어갔는지 확인해요.',
              hint: ['ls 뒤에 폴더 이름을 쓰면 그 폴더 안을 보여 줘요.', '<code>ls 사진</code>'],
              check: all(ranOk('ls'), stdoutHas('고양이.jpg')),
              solution: ['ls 사진'],
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'choice',
          art: { name: 'tree', opts: { spec: { name: 'practice', children: [{ name: '메모.txt' }, { name: '사진/' }] }, here: 'practice', h: 230, maxIcon: 64 } },
          question: '<b>practice</b> 안에 사진 폴더와 메모.txt가 있어요. 여기에서 <code>mv 메모.txt 사진</code>을 입력하면 메모.txt는 어디에 있을까요?',
          choices: ['원래 자리인 practice 폴더', '휴지통', 'practice와 사진 폴더 둘 다', '사진 폴더 안'],
          answer: 3,
          hint: 'mv는 복사가 아니라 옮기기예요.',
          explain: '맞아요! mv는 옮기기라서 원래 자리에서는 사라져요. 두 곳에 다 있게 하려면 <code>cp</code>를 써요.',
        },
        {
          type: 'story',
          title: '폴더는 cp -r로 통째로',
          art: {
            name: 'terminal',
            opts: {
              lines: [
                { prompt: 'practice', text: 'cp 사진 사진-백업' },
                { text: 'cp: 사진 is a directory (not copied).', cls: 'err' },
                { prompt: 'practice', text: 'cp -r 사진 사진-백업' },
                { prompt: 'practice', text: 'ls' },
                '사진        사진-백업    일기.txt',
                { prompt: 'practice', text: '' },
              ],
            },
          },
          body: '<p>폴더를 cp로 복사하면 "폴더라서 복사하지 않았어요" 오류가 나요. 폴더는 <code>-r</code>을 붙여서 <b>안에 든 것까지 통째로</b> 복사해요.</p>',
          tip: '이 예시는 연습 터미널에서만 해요. 같은 기기 안에만 있는 복사본은 기기를 잃어버리면 함께 사라져요.',
        },
        {
          type: 'terminal',
          title: '폴더째 복사하기',
          body: '<p><b>사진</b> 폴더에 고양이와 강아지 사진이 들어 있어요. 이 폴더의 백업을 만들어 봐요.</p>',
          fs: CPR_FS,
          cwd: '~/practice',
          view: 'tree',
          viewRoot: '~/practice',
          tasks: [
            {
              goal: '먼저 <code>cp 사진 사진-백업</code>을 쳐서 어떤 오류가 나는지 봐요.',
              hint: ['오류가 나야 성공이에요.', '<code>-r</code> 없이 그대로 쳐요.'],
              check: erred('cp', 'is a directory'),
              solution: ['cp 사진 사진-백업'],
              praise: '<code>is a directory (not copied)</code>: "폴더라서 복사 안 했어요"라는 뜻이에요.',
            },
            {
              goal: '이번엔 <code>-r</code>을 붙여서 폴더째 복사해요.',
              hint: ['cp 바로 뒤에 <code>-r</code>을 붙여요.', '<code>cp -r 사진 사진-백업</code>'],
              check: all(exists('~/practice/사진-백업/고양이.jpg', 'file'), exists('~/practice/사진-백업/강아지.png', 'file')),
              solution: ['cp -r 사진 사진-백업'],
              praise: '폴더 안의 사진까지 모두 복사됐어요!',
            },
          ],
        },
        {
          type: 'sort',
          title: 'cp일까, mv일까?',
          body: '<p>하고 싶은 일에 맞는 명령으로 나눠 보세요.</p>',
          buckets: [
            { id: 'cp', label: 'cp (복사)', emoji: '📑' },
            { id: 'mv', label: 'mv (옮기기)', emoji: '🚚' },
          ],
          items: [
            { label: '일기를 망칠까 봐 똑같은 걸 하나 더 만들기', emoji: '👯', bucket: 'cp' },
            { label: '낙서.txt를 낙서장.txt로 고치기', emoji: '🏷️', bucket: 'mv' },
            { label: '흩어진 사진을 사진 폴더에 넣기', emoji: '📦', bucket: 'mv' },
            { label: '사진 폴더를 통째로 백업하기', emoji: '🗂️', bucket: 'cp' },
            { label: '끝나면 원래 자리에 아무것도 안 남아요', emoji: '💨', bucket: 'mv' },
            { label: '끝나도 원래 것이 그대로 있어요', emoji: '✅', bucket: 'cp' },
          ],
          explain: '원래 것이 남으면 cp(복사), 원래 자리에서 사라지면 mv(옮기기)예요. 이름 바꾸기도 옛 이름이 사라지니까 mv예요.',
        },
        {
          type: 'quiz',
          kind: 'input',
          question: '<b>숙제.txt</b>의 이름을 <b>수학숙제.txt</b>로 바꾸는 명령을 써 보세요.',
          answer: ['mv 숙제.txt 수학숙제.txt', 'mv "숙제.txt" "수학숙제.txt"', "mv '숙제.txt' '수학숙제.txt'", 'mv ./숙제.txt ./수학숙제.txt', 'mv ./숙제.txt 수학숙제.txt'],
          placeholder: '여기에 명령을 써요',
          hint: '이름 바꾸기는 mv예요. 지금 이름 → 새 이름 순서로 써요.',
          explain: '<code>mv 숙제.txt 수학숙제.txt</code> 정답! 같은 자리에서 옮기면 이름만 바뀌어요.',
        },
      ],
    },

    // ─────────────────────────────── 4. 조심해서 지우기 ───────────────────────────────
    {
      id: 'term2-4-rm',
      title: '지우기 전에 확인할 것',
      summary: '가상 파일을 살펴보고 지울 것과 남길 것을 판단해요.',
      minutes: 8,
      standards: [STD_DATA, STD_MANAGE],
      pair: false,
      steps: [
        {
          type: 'story',
          title: 'rm에는 휴지통이 없어요',
          art: 'u6-rm-vs-trash',
          body: '<p><b>rm</b>(remove)은 파일을 지워요. 그런데 유닛 2에서 배운 Finder의 휴지통과 달리, <b>휴지통을 거치지 않고 바로</b> 사라져요.</p><p>휴지통에서 꺼낼 수도, ⌘Z로 되돌릴 수도 <b>없어요</b>.</p>',
          say: '삭제는 이 사이트 안에서만 연습하세요. 실제 터미널은 열지 않아요.',
          mood: 'think',
        },
        {
          type: 'story',
          title: '지우기 전 세 가지 약속',
          art: 'u6-rm-habit',
          body: '<p>① <code>ls</code>로 목록 살펴보기<br>② 파일 이름과 내용 확인하기<br>③ <b>사이트의 가상 폴더에서만</b> 연습하기</p><p>필요한 파일인지 확신이 서지 않으면 멈춰요. 폴더를 한꺼번에 지우면 중요한 파일까지 잃을 수 있어요.</p>',
          tip: '실제 맥에서 파일을 정리해야 한다면 보호자와 Finder에서 확인하고 휴지통을 이용하세요.',
        },
        {
          type: 'terminal',
          title: '연습 폴더에서 지우기',
          body: '<p>이 사이트의 가상 파일만 사용해요. 실제 맥에서는 따라 하지 마세요.</p>',
          fs: RM_FS,
          cwd: '~/practice',
          view: 'tree',
          viewRoot: '~/practice',
          tasks: [
            {
              goal: '<code>ls</code>로 연습 폴더에 어떤 파일이 있는지 확인해요.',
              hint: ['폴더 안을 보여 주는 명령이에요.', '<code>ls</code>'],
              check: all(ranOk('ls'), cwdIs('~/practice'), stdoutHas('낙서.txt')),
              solution: ['ls'],
            },
            {
              goal: '지워도 되는 가상 파일은 <b>낙서.txt</b>뿐이에요. 이름을 확인하고 <code>rm 낙서.txt</code>를 입력해요.',
              hint: ['지우는 명령은 <b>rm</b>이에요.', '이름을 두 번 확인하고 <code>rm 낙서.txt</code>'],
              check: all(missing('~/practice/낙서.txt'), exists('~/practice/메모.txt', 'file')),
              solution: ['rm 낙서.txt'],
              praise: '가상 파일이 바로 사라졌어요. 휴지통에 남지 않는다는 점을 기억하세요.',
            },
            {
              goal: '빈 폴더는 <code>rmdir</code>로 지워요. <b>빈상자</b> 폴더를 지워요.',
              hint: ['rmdir은 remove directory, 빈 폴더 지우기예요.', '<code>rmdir 빈상자</code>'],
              check: missing('~/practice/빈상자'),
              solution: ['rmdir 빈상자'],
            },
            {
              goal: '<b>헌종이</b>에는 파일이 있어요. 연습 터미널에서 빈 폴더 전용 명령인 <code>rmdir 헌종이</code>를 입력하면 어떤 메시지가 나올까요?',
              hint: ['오류가 나도 괜찮아요. 오류를 읽는 미션이에요.', '<code>rmdir 헌종이</code>'],
              check: erred('rmdir', 'Directory not empty'),
              solution: ['rmdir 헌종이'],
              praise: '<code>Directory not empty</code>: "폴더가 비어 있지 않아요"라서 지우지 않았어요.',
            },
            {
              goal: '안에 뭐가 들었는지 <code>ls 헌종이</code>로 먼저 확인해요.',
              hint: ['ls 뒤에 폴더 이름을 써요.', '<code>ls 헌종이</code>'],
              check: all(ranOk('ls'), stdoutHas('연습1.txt')),
              solution: ['ls 헌종이'],
            },
            {
              goal: '파일 이름만 보면 필요 없는 글 같네요. <b>헌종이</b> 안의 <b>연습1.txt</b>를 읽고 지워도 될지 판단해요.',
              hint: ['파일을 읽을 때는 cat을 사용해요.', '<code>cat 헌종이/연습1.txt</code>'],
              check: all(ranOk('cat'), stdoutHas('발표할 자료'), exists('~/practice/헌종이/연습1.txt', 'file')),
              solution: ['cat 헌종이/연습1.txt'],
              praise: '내일 쓸 발표 자료였네요. 내용을 확인하고 파일을 남겼어요.',
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'ox',
          question: '<code>rm</code>으로 지운 파일은 휴지통에서 되돌려 놓을 수 있어요.',
          answer: false,
          hint: 'Finder에서 버릴 때와 달리 이 명령은 되돌려 놓을 자리를 남기지 않아요.',
          explain: '아니에요. rm은 휴지통을 거치지 않아서 휴지통에 없어요. 그래서 지우기 전에 꼭 확인해요.',
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '연습 화면에서 <code>rm: 사진: is a directory</code>라는 메시지를 봤어요. 무슨 뜻일까요?',
          choices: ['사진은 폴더라서 rm만으로는 못 지워요', '사진 폴더가 지워졌어요', '사진 폴더가 휴지통으로 갔어요', '사진이라는 이름이 없어요'],
          answer: 0,
          hint: '<b>directory</b>는 폴더예요.',
          explain: '<b>directory</b>는 폴더라는 뜻이에요. 사진 폴더는 그대로 있어요. 무엇이 있는지 확인하고 함부로 지우지 않아요.',
        },
        {
          type: 'quiz',
          kind: 'order',
          question: '연습 터미널에서 가상 파일 하나를 지우는 순서로 정리해요.',
          choices: ['rm 낙서.txt', 'ls', '이름과 내용을 확인해 지울 파일인지 판단하기'],
          answer: [1, 2, 0],
          hint: '먼저 보고, 확인하고, 그다음에 지워요.',
          explain: '목록을 살펴보고 지울 파일이 맞는지 확인해요. 실제 맥의 터미널에서는 따라 하지 마세요.',
        },
      ],
    },

    // ─────────────────────────────── 5. 터미널과 Finder는 같은 세상 ───────────────────────────────
    {
      id: 'term2-5-open-say',
      title: '터미널과 Finder 연결하기',
      summary: 'open 명령으로 같은 폴더를 두 창에서 확인해요.',
      minutes: 7,
      standards: [STD_OS, STD_CMD],
      pair: true,
      steps: [
        {
          type: 'story',
          title: '같은 방, 다른 창문',
          art: 'u6-same-world',
          body: '<p>터미널과 Finder는 <b>같은 폴더</b>를 서로 다른 창문으로 보는 거예요. 터미널로 만든 폴더는 Finder에도 바로 보여요.</p><p><code>open .</code>은 지금 폴더를 <b>Finder 창으로 열고</b>, <code>open 일기.txt</code>는 파일을 <b>두 번 클릭한 것처럼</b> 열어요.</p>',
        },
        {
          type: 'terminal',
          title: 'Finder 그림과 함께',
          body: '<p><b>Finder로 보면</b> 그림에는 지금 폴더가 Finder 창처럼 보여요. 미션을 다 하면 덤으로 <code>open .</code>도 쳐 보세요. 진짜처럼 Finder 창이 뜨고, <kbd>esc</kbd>를 누르면 닫혀요.</p>',
          fs: 'practice',
          cwd: '~/practice',
          view: 'finder',
          viewRoot: '~/practice',
          tasks: [
            {
              goal: '<code>mkdir 보물</code>로 폴더를 만들고, Finder 그림에 나타나는지 봐요.',
              hint: ['폴더 만들기는 mkdir이에요.', '<code>mkdir 보물</code>'],
              check: exists('~/practice/보물', 'dir'),
              solution: ['mkdir 보물'],
              praise: 'Finder 쪽에도 보물 폴더가 생겼죠? 같은 세상이에요!',
            },
            {
              goal: '<code>cd 보물</code>로 들어가요. Finder 그림도 따라 들어가는지 봐요.',
              hint: ['폴더 안으로 들어가는 명령은 cd예요.', '<code>cd 보물</code>'],
              check: cwdIs('~/practice/보물'),
              solution: ['cd 보물'],
              praise: 'Finder 그림도 텅 빈 보물 폴더를 보여 줘요.',
            },
            {
              goal: '보물 폴더에 지도를 남겨요: <code>echo "나무 밑을 파 봐" &gt; 지도.txt</code>',
              hint: ['echo 글 &gt; 파일 순서예요.', '따옴표 안의 글은 마음대로 바꿔도 돼요.'],
              check: fileHas('~/practice/보물/지도.txt', /\S/),
              solution: ['echo "나무 밑을 파 봐" > 지도.txt'],
              praise: '터미널에서 만든 파일이 Finder 그림에 바로 나타났어요.',
            },
            {
              goal: '<code>say 보물 찾았다</code>로 맥에게 말을 시켜 봐요.',
              hint: ['say 다음에 읽을 글을 써요.', '<code>say 보물 찾았다</code>'],
              check: said,
              solution: ['say 보물 찾았다'],
              praise: '소리가 나면 성공! (소리가 안 나면 소리 크기를 확인해요)',
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '<code>open .</code>에서 점(<code>.</code>)은 무슨 뜻일까요?',
          choices: ['지금 있는 폴더', '부모 폴더', '숨김 파일', '문장 끝 마침표'],
          answer: 0,
          hint: '경로에서 점 하나와 점 두 개가 무슨 뜻이었는지 떠올려 봐요.',
          explain: '맞아요! <code>.</code>은 지금 있는 폴더, <code>..</code>은 부모 폴더예요. 그래서 <code>open ..</code>은 한 칸 위 폴더를 열어요.',
        },
        {
          type: 'story',
          title: '파일을 끌어다 놓아 경로 입력하기',
          art: 'u6-drag-path',
          body: '<p>진짜 맥에서 Finder의 파일을 터미널 창으로 <b>끌어다 놓으면</b>, 그 파일의 전체 경로가 글자로 입력돼요. 긴 경로를 직접 칠 필요가 없어요.</p>',
          tip: '경로가 입력되면 확인만 하고 <kbd>control</kbd> + <kbd>C</kbd>로 입력을 취소할 수 있어요.',
        },
        {
          type: 'real',
          title: '내 맥에서 open과 say',
          art: {
            name: 'finder',
            opts: {
              path: ['Macintosh HD', '사용자', 'me'],
              title: 'me',
              items: ['practice', '공용', '다운로드', '데스크탑', '동영상', '문서', '사진', '음악'].map((name) => ({ name, kind: 'folder' })),
            },
          },
          body: '<p>터미널에서 <code>cd ~</code>로 홈 폴더에 간 다음 Finder와 연결해 봐요.</p>',
          steps: [
            '<kbd>⌘ command</kbd> + <kbd>스페이스 바</kbd>로 Spotlight를 열고 <b>터미널</b>을 열어요.',
            '입력 소스가 <b>A</b>(영어)인지 확인하고, 아래 명령을 한 줄씩 직접 쳐요.',
            '<code>open .</code>을 치면 홈 폴더가 Finder 창으로 열려요.',
            'Finder 창의 폴더 하나를 터미널 창으로 끌어다 놓아 보세요. 경로가 입력되면 return을 누르지 말고 <kbd>⌃ control</kbd> + <kbd>C</kbd>로 지워요.',
            '<code>say</code>까지는 영어로, <b>안녕하세요</b>는 한/영을 바꿔서 쳐요. 한글이 들리지 않으면 <code>say hello</code>로 해 봐요.',
          ],
          typeIt: ['cd ~', 'open .', 'say 안녕하세요'],
          checklist: ['<code>open .</code>으로 Finder 창이 열렸어요', '<code>say</code>를 실행해 봤어요', '끌어 놓아서 경로가 입력되는 걸 봤어요'],
        },
        {
          type: 'quiz',
          kind: 'ox',
          question: '터미널에서 <code>mkdir 과학</code>으로 새 폴더를 만들었어요. Finder로 같은 위치를 열면 <b>과학</b> 폴더가 보여요.',
          answer: true,
          hint: '같은 폴더를 터미널과 Finder에서 열었어요. 두 창은 서로 다른 저장 장치를 보고 있을까요?',
          explain: '터미널과 Finder는 같은 폴더를 다른 방법으로 보여 줘요. 어느 쪽에서 만들어도 양쪽에 다 보여요.',
        },
      ],
    },

    // ─────────────────────────────── 6. 숨김 파일과 별표 ───────────────────────────────
    {
      id: 'term2-6-hidden-star',
      title: '숨김 파일과 별표',
      summary: '숨김 파일을 살펴보고 이름이 비슷한 파일을 찾아요.',
      minutes: 8,
      standards: [STD_DATA, STD_MANAGE],
      pair: false,
      steps: [
        {
          type: 'story',
          title: '점으로 시작하는 숨김 파일',
          art: 'u6-hidden',
          body: '<p>이름이 <code>.</code>으로 시작하는 파일은 <b>숨김 파일</b>이에요. 그냥 <code>ls</code>에는 안 나오고, <code>ls -a</code>로 보면 나타나요.</p><p><code>-a</code>는 <b>all</b>(모두)의 a예요.</p>',
          tip: '맥은 설정 같은 것을 이런 숨김 파일에 적어 둬요. 진짜 맥에서는 숨김 파일을 함부로 고치거나 지우지 않아요.',
        },
        {
          type: 'terminal',
          title: '숨김 파일 찾기',
          body: '<p>이 연습 폴더 어딘가에 숨은 쪽지가 있어요. 나무 그림 위 <b>숨김 파일 보기</b> 스위치를 켜면 그림에서도 보여요.</p>',
          fs: STAR_FS,
          cwd: '~/practice',
          view: 'tree',
          viewRoot: '~/practice',
          tasks: [
            {
              goal: '먼저 그냥 <code>ls</code>를 쳐요. 숨김 파일이 보이나요?',
              hint: ['옵션 없이 ls만 쳐요.', '<code>ls</code>'],
              check: all(ranOk('ls'), stdoutHas('일기.txt'), not(stdoutHas('.숨은쪽지'))),
              solution: ['ls'],
              praise: '점으로 시작하는 이름은 하나도 안 보이죠?',
            },
            {
              goal: '이번엔 <code>ls -a</code>로 <b>모두</b> 보여 달라고 해요.',
              hint: ['ls 다음에 한 칸 띄우고 <code>-a</code>를 붙여요.', '<code>ls -a</code>'],
              check: all(ranOk('ls'), stdoutHas('.숨은쪽지')),
              solution: ['ls -a'],
              praise: '<code>.숨은쪽지</code>가 나타났어요! 맨 앞의 <code>.</code>과 <code>..</code>도 보이죠?',
            },
            {
              goal: '<code>cat .숨은쪽지</code>로 쪽지를 읽어요.',
              hint: ['읽는 명령은 cat이에요. 이름 맨 앞의 점도 꼭 써요.', '<code>cat .숨은쪽지</code>'],
              check: all(ranOk('cat'), stdoutHas('찾았다')),
              solution: ['cat .숨은쪽지'],
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '<code>ls -a</code>를 치면 맨 앞에 <code>.</code>과 <code>..</code>이 나와요. 이건 뭘까요?',
          choices: ['맥이 만든 빈 파일 두 개', '둘 다 숨은 쪽지 파일', '<code>.</code>은 지금 폴더, <code>..</code>은 부모 폴더', '오류가 났다는 표시'],
          answer: 2,
          hint: '<code>cd ..</code>을 치면 어디로 갔는지 떠올려 봐요.',
          explain: '맞아요! 모든 폴더 안에는 "지금 여기"(<code>.</code>)와 "부모 폴더"(<code>..</code>)라는 특별한 이름이 숨어 있어요.',
        },
        {
          type: 'story',
          title: '별표로 여러 이름 찾기',
          art: 'u6-star',
          body: '<p><code>*</code>는 이름의 일부를 대신해요. 글자가 하나도 없어도 되고 여러 글자여도 돼요.</p><p><code>*.txt</code>는 지금 폴더에서 <code>.txt</code>로 끝나는 이름을 골라요. 보통 점으로 시작하는 숨김 파일은 빠져요.</p>',
          tip: '별표 하나로 생각보다 많은 파일이 선택될 수 있어요. 여기서는 목록을 보거나 내용을 읽을 때 써요.',
          say: '예를 들어 <code>일기*</code>는 ‘일기’와 ‘일기장’을 모두 골라요.',
        },
        {
          type: 'terminal',
          title: '별표로 한꺼번에',
          body: '<p>사진 파일이 여기저기 흩어져 있어요. 별표로 한 번에 정리해 봐요. 별표는 <kbd>⇧ shift</kbd> + <kbd>8</kbd>이에요.</p>',
          fs: STAR_FS,
          cwd: '~/practice',
          view: 'tree',
          viewRoot: '~/practice',
          tasks: [
            {
              goal: '<code>ls *.txt</code>로 글 파일만 골라 봐요.',
              hint: ['ls 다음에 별표, 점, txt를 붙여 써요.', '<code>ls *.txt</code>'],
              check: all(ranOk('ls'), stdoutHas('숙제.txt'), not(stdoutHas('.jpg'))),
              solution: ['ls *.txt'],
              praise: '.txt로 끝나는 파일 세 개만 나왔어요.',
            },
            {
              goal: '<code>mv *.jpg 사진</code>으로 jpg 사진을 모두 <b>사진</b> 폴더에 넣어요.',
              hint: ['옮기기는 mv, 고르기는 별표예요.', 'mv 다음에 <code>*.jpg</code>, 그다음 폴더 이름 <code>사진</code>을 써요.'],
              check: all(exists('~/practice/사진/고양이.jpg', 'file'), exists('~/practice/사진/바다.jpg', 'file')),
              solution: ['mv *.jpg 사진'],
              praise: '한 줄로 두 장이 함께 옮겨졌어요!',
            },
            {
              goal: '이번엔 png 그림 차례예요. 같은 방법으로 <b>사진</b> 폴더에 넣어요.',
              hint: ['방금 명령에서 jpg만 png로 바꿔요.', '<code>mv *.png 사진</code>'],
              check: all(exists('~/practice/사진/강아지.png', 'file'), exists('~/practice/사진/케이크.png', 'file')),
              solution: ['mv *.png 사진'],
            },
            {
              goal: '<code>ls 사진</code>으로 사진 네 장이 다 모였는지 확인해요.',
              hint: ['ls 뒤에 폴더 이름을 써요.', '<code>ls 사진</code>'],
              check: all(ranOk('ls'), stdoutHas('고양이.jpg'), stdoutHas('케이크.png')),
              solution: ['ls 사진'],
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '폴더에 <code>숙제.txt 일기.txt 일기장.png 노래.mp3</code>가 있어요. 이번엔 별표를 뒤에 붙여서 <code>ls 일기*</code>를 치면 무엇이 나올까요?',
          choices: ['일기.txt', '일기.txt 일기장.png', '일기장.png', '네 개 모두'],
          answer: 1,
          hint: '<code>일기*</code>는 "<b>일기</b>로 시작하고, 뒤는 아무 글자나"라는 뜻이에요.',
          explain: '맞아요! <code>일기*</code>는 일기로 시작하는 이름을 모두 골라요. 그래서 일기.txt와 일기장.png 둘 다 나와요.',
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '<code>ls *.gif</code>를 쳤더니 <code>zsh: no matches found: *.gif</code>가 나왔어요. 왜일까요?',
          choices: ['.gif로 끝나는 이름이 이번 검색에 하나도 맞지 않아서', '별표는 ls와 함께 쓸 수 없어서', '명령 이름을 잘못 쳐서', 'gif 파일을 읽으려면 반드시 사진 앱이 필요해서'],
          answer: 0,
          hint: '<b>no matches found</b>는 "맞는 게 없어요"라는 뜻이에요.',
          explain: '맞아요! 별표에 맞는 이름이 하나도 없으면 zsh는 명령을 아예 실행하지 않고 이렇게 알려 줘요.',
        },
      ],
    },

    // ─────────────────────────────── 7. 진짜 맥: 내 탐험 기지 (id 는 term2-8 그대로) ───────────────────────────────
    {
      id: 'term2-8-real',
      title: '내 맥에 연습 폴더 만들기',
      summary: '폴더 세 개와 메모 두 개를 만들고 Finder에서 확인해요.',
      minutes: 9,
      standards: [STD_DATA, STD_CMD, STD_OS],
      pair: true,
      steps: [
        {
          type: 'story',
          title: '탐험 기록을 담을 폴더',
          art: { name: 'tree', opts: { spec: BASE_TREE, here: 'base', hereLabel: '내 기지', h: 380, maxIcon: 64 } },
          body: '<p>탐험에 쓸 지도와 사진, 메모를 담을 공간을 만들어 볼게요. 홈 폴더의 <code>practice</code> 안에 <code>base</code> 폴더를 만들고, 그 안에 폴더 3개와 메모 2개를 넣어요.</p><p>명령을 입력하기 편하게 영어 소문자 이름을 쓸 거예요.</p>',
          tip: '새 폴더에만 써요. 이미 같은 이름이 있거나 예상과 다르면 멈추고 보호자와 확인해요.',
        },
        {
          type: 'terminal',
          title: '먼저 연습 터미널에서 만들어 보기',
          body: '<p>가상 환경에서 먼저 연습해요. 여기는 이미 홈 폴더(<code>~</code>) 아래에 <code>practice</code>가 있어요.</p>',
          fs: 'home-basic',
          cwd: '~',
          view: 'tree',
          viewRoot: '~/practice',
          tasks: [
            {
              goal: '<code>mkdir ~/practice/base</code>로 기지 폴더를 만들어요.',
              hint: ['<code>practice</code> 안에 새 폴더 <code>base</code>를 만들어요.', '물결 <code>~</code>은 <kbd>⇧ shift</kbd> + <kbd>`</kbd> 키예요.'],
              check: exists('~/practice/base', 'dir'),
              solution: ['mkdir ~/practice/base'],
            },
            {
              goal: '<code>cd ~/practice/base</code>로 기지 안으로 들어가요.',
              hint: ['폴더 이동은 cd예요.', '<code>cd ~/practice/base</code>'],
              check: cwdIs('~/practice/base'),
              solution: ['cd ~/practice/base'],
              praise: '프롬프트의 위치가 <b>base</b>로 바뀌었죠?',
            },
            {
              goal: '<code>mkdir maps notes photos</code>로 폴더 세 개를 한 번에 만들어요.',
              hint: ['mkdir 다음에 이름 세 개를 한 칸씩 띄워 써요.', '<code>mkdir maps notes photos</code>'],
              check: all(exists('~/practice/base/maps', 'dir'), exists('~/practice/base/notes', 'dir'), exists('~/practice/base/photos', 'dir')),
              solution: ['mkdir maps notes photos'],
            },
            {
              goal: '첫 메모: <code>echo "hello base" &gt;&gt; hi.txt</code>',
              hint: ['꺾쇠 두 개로 덧붙여요. 파일이 없으면 새로 생겨요.', '따옴표 안의 글은 바꿔도 돼요.'],
              check: fileHas('~/practice/base/hi.txt', /\S/),
              solution: ['echo "hello base" >> hi.txt'],
            },
            {
              goal: '탐험 일지(log): <code>echo "day 1: base built" &gt;&gt; log.txt</code>',
              hint: ['방금처럼 echo와 &gt;&gt;를 써요.', '파일 이름은 <code>log.txt</code>예요.'],
              check: fileHas('~/practice/base/log.txt', /\S/),
              solution: ['echo "day 1: base built" >> log.txt'],
            },
            {
              goal: '마지막으로 <code>ls</code>! 다섯 개가 다 보이면 리허설 끝이에요.',
              hint: ['폴더 안을 보는 명령이에요.', '<code>ls</code>'],
              check: all(ranOk('ls'), stdoutHas('maps'), stdoutHas('notes'), stdoutHas('photos'), stdoutHas('hi.txt'), stdoutHas('log.txt')),
              solution: ['ls'],
              praise: '연습을 마쳤어요. 이제 보호자와 내 맥에서 해 봐요.',
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'order',
          question: '<code>practice</code>가 준비됐어요. 기지를 만들고 메모를 읽는 순서로 골라요.',
          choices: ['cd ~/practice/base', 'cat hi.txt', 'mkdir ~/practice/base', 'echo "hello base" &gt;&gt; hi.txt'],
          answer: [2, 0, 3, 1],
          hint: '폴더가 있어야 들어갈 수 있고, 파일이 있어야 읽을 수 있어요.',
          explain: '만들고(mkdir) → 들어가고(cd) → 쓰고(echo &gt;&gt;) → 읽어요(cat).',
        },
        {
          type: 'real',
          title: '새 폴더에 탐험 기지 만들기',
          art: { name: 'tree', opts: { spec: BASE_TREE, here: 'base', hereLabel: '내 기지', h: 380, maxIcon: 64 } },
          body: '<p>보호자와 터미널을 열어요. <b>오류나 권한 요청이 나오면 다음 줄을 입력하지 마세요.</b></p>',
          steps: [
            '첫 줄은 연습용 <code>practice</code> 폴더가 없으면 만들어요. 다음 줄로 그 안에 새 <code>base</code> 폴더를 만들어요.',
            '<code>File exists</code>가 나오면 같은 이름이 있다는 뜻이에요. 멈추고 보호자와 새 이름을 정해요. 예를 들어 두 번째와 세 번째 줄의 <code>base</code>를 모두 <code>base2</code>로 바꿔요.',
            '새 폴더에서만 메모를 만들어요. <code>&gt;&gt;</code>는 내용을 덧붙여요. 마지막 <code>ls</code> 결과를 그림과 비교해요.',
          ],
          typeIt: ['mkdir -p ~/practice', 'mkdir ~/practice/base', 'cd ~/practice/base', 'pwd', 'mkdir maps notes photos', 'echo "hello base" >> hi.txt', 'echo "day 1: base built" >> log.txt', 'ls'],
          checkAfter: { pwd: '여기서 멈춰요. 위치가 /practice/base 또는 방금 만든 새 폴더 이름으로 끝나는지 보호자와 확인한 뒤에만 계속하세요.' },
          checklist: ['새 폴더를 만들고 위치를 확인했어요', '<code>ls</code> 결과에 폴더 3개와 메모 2개가 있어요'],
          verify: {
            label: '방금 만든 폴더 중 사진을 담을 폴더 이름만 써 보세요.',
            pattern: '^photos/?$',
            example: 'photos',
            placeholder: '영어 소문자로 된 폴더 이름',
            emptyText: '목록에서 사진을 뜻하는 폴더 이름을 찾아보세요.',
            explainFail: '<code>ls</code> 결과에서 사진을 뜻하는 <code>photos</code>를 찾아 써 보세요.',
          },
        },
        {
          type: 'real',
          title: 'Finder에서 결과 확인하기',
          art: {
            name: 'finder',
            opts: {
              path: ['Macintosh HD', '사용자', 'me', 'practice', 'base'],
              title: 'base',
              items: [{ name: 'hi.txt' }, { name: 'log.txt' }, { name: 'maps', kind: 'folder' }, { name: 'notes', kind: 'folder' }, { name: 'photos', kind: 'folder' }],
            },
          },
          body: '<p>방금 만든 폴더에서 이어서 해요. 창을 다시 열었다면 먼저 <code>cd ~/practice/base</code>로 이동하세요. 이름을 바꿨다면 새 이름을 써요.</p>',
          steps: [
            '터미널에 <code>open .</code>을 쳐요. <b>base</b> 폴더가 Finder 창으로 열려요.',
            'Finder 창에 폴더 3개와 메모 2개가 보이는지 확인해요.',
            '<b>hi.txt</b>를 두 번 클릭해서 열어 봐요. 터미널에서 쓴 글이 보이죠?',
            '마지막으로 <code>say 기지 완성</code>으로 축하해요. (한글 부분은 caps lock 키를 짧게 눌러 한/영을 바꿔서 쳐요)',
          ],
          typeIt: ['open .', 'say 기지 완성'],
          checklist: ['Finder에서 base 폴더를 봤어요', 'hi.txt를 열어서 터미널에서 쓴 글을 봤어요'],
        },
        {
          type: 'quiz',
          kind: 'ox',
          question: '터미널에서 만든 <code>~/practice/base/hi.txt</code>를 Finder로 열었어요. 다른 이름으로 저장하지 않고 글을 고쳐 저장하면, 터미널에서 읽어도 바뀐 글이 보여요.',
          answer: true,
          hint: '이름뿐 아니라 파일이 있는 폴더도 같은지 확인해 봐요.',
          explain: '맞아요! 터미널과 Finder는 같은 파일을 다른 창으로 볼 뿐이에요. 한쪽에서 바꾸면 다른 쪽에서도 바뀌어요.',
        },
        {
          type: 'story',
          title: '터미널과 Finder에서 비교하기',
          art: { name: 'tree', opts: { spec: BASE_TREE, here: 'base', hereLabel: '내 기지', h: 380, maxIcon: 64 } },
          body: '<p>터미널로 만든 폴더와 파일이 Finder에서도 똑같이 보였나요? 다음에 작업을 이어 가려면 어느 경로로 가야 할지 떠올려 보세요.</p><p>실제 맥에서는 새로 만든 폴더 안에서만 연습하고 정리가 필요하면 보호자와 Finder에서 확인해요.</p>',
          say: '다음은 단서를 따라 사라진 쿠키 사건을 해결할 차례예요.',
          mood: 'cheer',
        },
      ],
    },

    // ─────────────────────────────── 8. 보스: 사라진 쿠키 사건 (id 는 term2-7 그대로, 유닛의 마지막 레슨) ───────────────────────────────
    {
      id: 'term2-7-mystery',
      title: '실전 미션 · 사라진 쿠키',
      summary: '파일 속 단서를 찾아 읽고 사건 보고서를 만들어요.',
      minutes: 9,
      standards: [STD_DATA, STD_CMD, STD_MANAGE],
      pair: false,
      steps: [
        {
          type: 'story',
          title: '쿠키는 어디로 갔을까?',
          art: 'u6-cookie-case',
          body: '<p>토요일 오후 4시, 부엌의 쿠키 통이 텅 비었어요! 용의자는 고양이 <b>나비</b>, 강아지 <b>콩이</b>, 로봇청소기 <b>윙윙</b>이에요.</p><p>{name} 탐정, 터미널로 단서를 모아 진짜 범인을 찾아 주세요.</p>',
          say: '탐정 도구는 <code>ls</code>, <code>cd</code>, <code>cat</code>, 그리고 <code>ls -a</code>예요!',
          mood: 'wow',
        },
        {
          type: 'terminal',
          title: '단서 모으기',
          body: '<p>사건 폴더 <code>쿠키사건</code>에서 시작해요. 막히면 <code>ls</code>로 둘러봐요.</p>',
          fs: 'cookie-mystery',
          cwd: '~/practice/쿠키사건',
          view: 'tree',
          viewRoot: '~/practice/쿠키사건',
          tasks: [
            {
              goal: '<b>사건개요.txt</b>를 읽어서 무슨 일인지 알아봐요.',
              hint: ['먼저 <code>ls</code>로 무엇이 있는지 봐요.', '글 파일을 읽는 명령은 <b>cat</b>이에요.'],
              check: all(ranOk('cat'), stdoutHas('사라진 쿠키 사건')),
              solution: ['cat 사건개요.txt'],
            },
            {
              goal: '<b>용의자</b> 폴더의 파일 세 개를 읽어 알리바이를 확인해요. 별표를 쓰면 한 번에 읽을 수 있어요!',
              hint: ['<code>ls 용의자</code>로 파일 이름을 먼저 봐요.', '별표 <code>*</code>는 "아무 이름이나"예요. 폴더 이름 뒤에 <code>/*</code>를 붙여요.'],
              check: readAllAlibis,
              solution: ['cat 용의자/*'],
              praise: '세 용의자의 알리바이를 모두 읽었어요.',
            },
            {
              goal: '이제 <b>증거</b> 폴더로 들어가요.',
              hint: ['폴더 이동은 cd예요. 지금 어디 있는지는 프롬프트에서 봐요.', '<b>쿠키사건</b>에 있으면 <code>cd 증거</code>, <b>용의자</b> 안에 있으면 <code>cd ../증거</code>예요.'],
              check: cwdIs('~/practice/쿠키사건/증거'),
              solution: ['cd 증거'],
            },
            {
              goal: '<b>발자국.txt</b>를 읽어요. 누구의 발자국일까요?',
              hint: ['읽는 명령은 cat이에요.', '<code>cat 발자국.txt</code>'],
              check: all(ranOk('cat'), stdoutHas('실내화')),
              solution: ['cat 발자국.txt'],
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '오후 3시쯤 식탁에서 쿠키가 사라졌어요. 단서를 보면 누가 먹었을까요?',
          body: '<p>나비는 창가에서 자고 있었고, 콩이는 산책 중이었어요. 윙윙은 바닥만 청소해요. 의자에는 작은 실내화 자국이 남았어요.</p>',
          choices: ['고양이 나비', '강아지 콩이', '로봇청소기 윙윙', '셋 다 아닌 것 같아요'],
          answer: 3,
          hint: '발자국은 고양이 것이 아니라 <b>아이 실내화</b> 크기였어요.',
          explain: '명탐정이네요! 나비는 창가에서 낮잠을 잤고, 콩이는 산책 중이었고 식탁에도 못 올라가요. 윙윙은 바닥만 청소하고, 발자국은 <b>아이 실내화</b> 크기였으니 범인은 따로 있어요.',
        },
        {
          type: 'terminal',
          title: '숨은 쪽지와 CCTV',
          body: '<p><b>증거</b> 폴더에서 다시 시작해요. 눈에 안 보이는 증거가 있을지도 몰라요!</p>',
          fs: 'cookie-mystery',
          cwd: '~/practice/쿠키사건/증거',
          view: 'tree',
          viewRoot: '~/practice/쿠키사건',
          tasks: [
            {
              goal: '숨김 파일까지 <b>모두</b> 보여 달라고 해요.',
              hint: ['숨김 파일은 이름이 점으로 시작해요. ls에 옵션을 붙여요.', 'all의 a예요: <code>ls -a</code>'],
              check: all(ranOk('ls'), stdoutHas('.숨은쪽지')),
              solution: ['ls -a'],
              praise: '<code>.숨은쪽지</code>를 찾았어요!',
            },
            {
              goal: '숨은 쪽지를 읽어요.',
              hint: ['읽는 명령은 cat, 이름 맨 앞의 점도 써요.', '<code>cat .숨은쪽지</code>'],
              check: all(ranOk('cat'), stdoutHas('하늘')),
              solution: ['cat .숨은쪽지'],
            },
            {
              goal: '보너스 새 도구! <b>grep</b>은 파일에서 낱말이 든 줄만 골라 보여 줘요. CCTV 기록에서 <b>하늘</b>이 나오는 줄만 골라 봐요: <code>grep 하늘 ../기록/cctv.log</code>',
              hint: ['<code>grep 찾을낱말 파일</code> 순서로 써요. <code>cat ../기록/cctv.log</code>로 다 읽어도 돼요.', '기록 폴더는 한 칸 위(<code>..</code>)에 있어요. <code>grep 하늘 ../기록/cctv.log</code>'],
              check: stdoutHas('하늘이 숙제 공책'),
              solution: ['grep 하늘 ../기록/cctv.log'],
              praise: '하늘이가 숙제하던 시간, 바로 쿠키가 사라진 시간이에요!',
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'input',
          question: '<b>증거</b> 폴더 안에서 <code>.숨은쪽지</code>의 글을 읽으려면 빈칸에 어떤 명령을 써야 할까요?<br><code>___ .숨은쪽지</code>',
          answer: ['cat', 'cat .숨은쪽지'],
          placeholder: '명령 이름을 써요',
          hint: '파일 이름 목록을 보는 명령은 ls예요. 파일 안의 글을 읽는 명령은 고양이를 뜻하는 영어 낱말과 같아요.',
          explain: '<code>cat .숨은쪽지</code>로 글을 읽어요. 쪽지에는 쿠키를 먹은 <b>하늘</b>이가 다음 날 함께 쿠키를 굽겠다고 썼어요.',
        },
        {
          type: 'terminal',
          title: '사건 보고서 만들기',
          body: '<p>탐정은 기록을 남겨요! 이번 유닛에서 배운 명령으로 <b>해결</b> 폴더에 보고서를 정리해요.</p>',
          fs: 'cookie-mystery',
          cwd: '~/practice/쿠키사건',
          view: 'tree',
          viewRoot: '~/practice/쿠키사건',
          tasks: [
            {
              goal: '<b>해결</b> 폴더를 만들어요.',
              hint: ['폴더 만들기는 mkdir이에요.', '<code>mkdir 해결</code>'],
              check: exists('~/practice/쿠키사건/해결', 'dir'),
              solution: ['mkdir 해결'],
            },
            {
              goal: 'echo와 <code>&gt;</code>로 <b>해결/보고서.txt</b>에 범인 이름을 써요. 예: <code>echo "범인은 하늘" &gt; 해결/보고서.txt</code>',
              hint: ['echo 글 &gt; 파일 순서예요.', '파일 이름 앞에 폴더 이름 <code>해결/</code>을 붙여야 그 폴더 안에 생겨요.'],
              check: fileHas('~/practice/쿠키사건/해결/보고서.txt', '하늘'),
              solution: ['echo "범인은 하늘" > 해결/보고서.txt'],
            },
            {
              goal: '숨은 쪽지도 증거로 복사해 둬요: <code>cp 증거/.숨은쪽지 해결/쪽지.txt</code>',
              hint: ['복사는 cp, 무엇을 → 어디로 순서예요.', '원래 쪽지는 증거 폴더에 그대로 남아요.'],
              check: all(exists('~/practice/쿠키사건/해결/쪽지.txt', 'file'), exists('~/practice/쿠키사건/증거/.숨은쪽지', 'file')),
              solution: ['cp 증거/.숨은쪽지 해결/쪽지.txt'],
            },
            {
              goal: '<code>ls 해결</code>로 보고서와 쪽지가 다 있는지 확인해요.',
              hint: ['ls 뒤에 폴더 이름을 써요.', '<code>ls 해결</code>'],
              check: all(ranOk('ls'), stdoutHas('보고서.txt'), stdoutHas('쪽지.txt')),
              solution: ['ls 해결'],
              praise: '사건 보고서 완성!',
            },
          ],
        },
        {
          type: 'sort',
          title: '탐정 도구 상자',
          body: '<p>탐정이 한 일에 쓴 명령을 골라 넣어요.</p>',
          buckets: [
            { id: 'cat', label: 'cat', emoji: '📖' },
            { id: 'ls-a', label: 'ls -a', emoji: '🔦' },
            { id: 'cd', label: 'cd', emoji: '🚪' },
            { id: 'grep', label: 'grep', emoji: '🔍' },
          ],
          items: [
            { label: '사건개요 읽기', emoji: '📄', bucket: 'cat' },
            { label: '숨은 쪽지까지 모두 보기', emoji: '🕵️', bucket: 'ls-a' },
            { label: '증거 폴더로 들어가기', emoji: '📂', bucket: 'cd' },
            { label: '기록에서 "하늘"이 든 줄만 찾기', emoji: '📹', bucket: 'grep' },
            { label: '한 칸 위 폴더로 돌아가기', emoji: '⬆️', bucket: 'cd' },
            { label: '발자국 증거 읽기', emoji: '👣', bucket: 'cat' },
          ],
          explain: 'cat은 읽기, ls -a는 숨은 것까지 보기, cd는 이동, grep은 낱말이 든 줄 찾기예요. 이제 이 도구들로 무엇이든 조사할 수 있어요!',
        },
        {
          type: 'story',
          title: '사건 보고서 완성',
          art: 'u6-cookie-solved',
          body: '<p>하늘이는 가족에게 솔직하게 사과했고, 다음 날 온 가족이 함께 쿠키를 잔뜩 구웠대요. 나비와 콩이, 윙윙도 누명을 벗었어요.</p><p>{name}, 이제 터미널로 폴더를 만들고(<code>mkdir</code>), 글을 쓰고 읽고(<code>echo</code>, <code>cat</code>), 옮기고(<code>cp</code>, <code>mv</code>), 조심해서 지우고(<code>rm</code>), 숨은 단서(<code>ls -a</code>)와 여러 파일(<code>*</code>)까지 다뤄요. <b>터미널 전문가</b>가 됐어요!</p>',
          say: '어떤 증거를 보고 결론을 내렸나요? 파일 하나를 골라 설명해 보세요.',
          mood: 'cheer',
        },
      ],
    },
  ],
}
