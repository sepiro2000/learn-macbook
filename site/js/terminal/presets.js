// 이름 붙은 파일 시스템 프리셋 (FsSpec: 홈 폴더 기준).
//   '/'로 끝나는 키 = 폴더, 문자열 값 = 파일 내용, '@art:<이름>' = 그림 파일(open 하면 그 그림).
// 표준 폴더(Desktop, Documents …)와 /Applications 는 프리셋에 없어도 늘 만들어져요.
// 모든 프리셋에 ~/practice 폴더가 있어요(term2 단원의 시작 위치).
// 등장인물·이름은 모두 지어낸 것이에요.
import { VFS, ART_PREFIX } from './vfs.js'

const IMG = (name) => ART_PREFIX + name
const SOUND = 'ID3' // 소리 파일(내용은 바이너리로 보여요)

const HOME_BASIC = {
  'Desktop/': {
    '할일.txt': '오늘 할 일\n1. 수학 숙제 34쪽\n2. 줄넘기 100번\n3. 터미널 배우기!\n',
    '고양이.jpg': IMG('photo-cat'),
  },
  'Documents/': {
    '일기.txt': '12월 13일 맑음\n오늘 처음으로 터미널을 열어 봤다.\n까만 화면이 조금 무서웠는데, 깜빡이가 친절하게 알려 줬다.\n내일은 폴더를 만들어 봐야지.\n',
    '독서록.txt': '책 제목: 어린 왕자\n기억에 남는 말: 가장 중요한 것은 눈에 보이지 않아.\n',
  },
  'Downloads/': {
    '겨울방학-안내.pdf': IMG('doc-pdf'),
  },
  'Pictures/': {
    '바다.jpg': IMG('photo-sea'),
    '강아지.png': IMG('photo-dog'),
  },
  'Music/': {
    '동요.mp3': SOUND,
  },
  'practice/': {},
}

const HOME_MESSY = {
  'Desktop/': {
    '스크린샷 2026-12-10 오후 3.14.15.png': IMG('photo-screenshot'),
    '스크린샷 2026-12-12 오전 9.02.44.png': IMG('photo-screenshot'),
    '바다.jpg': IMG('photo-sea'),
    '고양이.jpg': IMG('photo-cat'),
    '강아지.png': IMG('photo-dog'),
    '독후감.txt': '「어린 왕자」를 읽고\n어른들은 숫자를 좋아한다는 말이 재미있었다.\n',
    '수학숙제.txt': '34쪽 1번부터 5번까지\n분수의 나눗셈 복습하기\n',
    '과학숙제.txt': '물에 뜨는 물체 3가지 찾아 오기\n',
    '좋아하는노래.mp3': SOUND,
    '줄넘기노래.mp3': SOUND,
    '게임설명서.pdf': IMG('doc-pdf'),
    '할일.txt': '1. 데스크탑 정리하기!!\n2. 숙제는 숙제 폴더에\n3. 사진은 사진 폴더에\n',
  },
  'practice/': {},
}

const SCHOOL = {
  'Documents/': {
    '학교/': {
      '시간표.txt': '월: 국어 수학 과학 체육 음악\n화: 영어 국어 사회 수학 미술\n수: 과학 국어 수학 창체\n목: 사회 영어 체육 국어 실과\n금: 수학 과학 국어 음악 동아리\n',
      '5학년/': {
        '추억.txt': '5학년 때 운동회에서 이어달리기 2등을 했다.\n',
      },
      '6학년/': {
        '국어/': { '받아쓰기.txt': '1. 맞히다\n2. 며칠\n3. 웬일\n4. 금세\n5. 어떡해\n' },
        '수학/': { '숙제.txt': '34쪽 1번부터 5번까지\n분수의 나눗셈 복습하기\n' },
        '과학/': { '실험보고서.txt': '실험: 물에 뜨는 물체와 가라앉는 물체\n뜬 것: 나무젓가락, 스티로폼, 사과\n가라앉은 것: 동전, 유리구슬\n알게 된 점: 무게만이 아니라 부피도 중요하다.\n' },
        '사회/': {},
        '영어/': { '단어장.txt': 'apple 사과\nbook 책\ncomputer 컴퓨터\nfile 파일\nfolder 폴더\n' },
      },
    },
  },
  'practice/': {},
}

const TREASURE = {
  '보물섬/': {
    '시작.txt': '보물섬에 온 걸 환영해요!\n보물은 섬 어딘가 깊숙한 곳, "보물상자" 폴더에 숨어 있어요.\n첫 번째 단서는 선착장에 있어요.\n힌트: cd 선착장 한 다음 ls\n',
    '.비밀': '지도 제작자의 비밀 메모\n보물상자는 등대 꼭대기에 있어요. 그런데 등대는 층마다 올라가야 해요!\n',
    '선착장/': {
      '쪽지.txt': '여기까지 잘 왔어요!\n다음 단서는 숲속 큰나무 아래에 있어요.\n힌트: cd ../숲/큰나무\n',
      '갈매기.txt': '끼룩끼룩! 보물? 난 몰라. 숲에 가 봐!\n',
      '나무상자/': {},
    },
    '숲/': {
      '큰나무/': { '쪽지.txt': '거의 다 왔어요!\n보물상자는 등대 맨 꼭대기에 있어요.\n등대는 1층 → 2층 → 꼭대기 순서로 올라가요.\n' },
      '덤불/': { '다람쥐.txt': '도토리 세 개를 찾았어요. 보물은 여기 없어요!\n' },
      '옹달샘/': {},
    },
    '동굴/': {
      '박쥐.txt': '쉿, 우리는 낮잠 자는 중이에요. 보물은 여기 없어요.\n',
    },
    '등대/': {
      '1층/': {
        '안내판.txt': '꼭대기로 가는 계단은 2층에 있어요.\n',
        '2층/': {
          '망원경.txt': '멀리 바다가 반짝여요. 위층에서 무언가 빛나는 것 같아요!\n',
          '꼭대기/': {
            '보물상자/': {
              '축하.txt': '축하해요! 보물상자를 찾았어요!\n진짜 보물은 끝까지 길을 찾아온 탐험가의 실력이에요.\n이제 ls, cd, pwd로 어디든 갈 수 있어요.\n',
              '.비밀': '숨은 것까지 보는 ls -a 를 알다니, 진정한 탐험가예요!\n',
              '금화.png': IMG('photo-treasure'),
            },
          },
        },
      },
    },
  },
  'practice/': {},
}

const COOKIE_LOG = [
  '14:00:12 거실: 나비가 창가로 올라감',
  '14:02:40 창가: 나비 낮잠 시작 (zzz)',
  '14:30:05 현관: 콩이 산책 나감 (아빠와 함께)',
  '14:41:18 부엌: 쿠키 통 그대로 (쿠키 12개)',
  '14:55:33 거실: 하늘이 숙제 공책을 펼침',
  '15:02:47 부엌: 누군가 의자를 식탁 쪽으로 끌고 옴',
  '15:03:10 부엌: 쿠키 통 뚜껑이 열림',
  '15:05:52 거실: 소파 쪽에서 바삭바삭 소리',
  '15:10:00 부엌: 윙윙 청소 시작, 쿠키 부스러기 발견',
  '15:12:31 부엌: 윙윙 "부스러기가 너무 많아요!" 알림',
  '15:20:44 거실: 하늘이 숙제 공책을 덮음',
  '15:30:09 현관: 콩이 산책에서 돌아옴',
  '15:58:21 창가: 나비 기지개 켜며 일어남',
  '16:00:00 부엌: 쿠키 통이 텅 빔 (쿠키 0개), 엄마가 발견!',
].join('\n') + '\n'

const COOKIE_MYSTERY = {
  'practice/': {
    '쿠키사건/': {
      '사건개요.txt': '사라진 쿠키 사건\n\n토요일 오후 4시, 부엌 식탁 위 쿠키 통이 텅 비어 있었어요.\n오후 3시 전까지만 해도 초코칩 쿠키가 12개나 있었는데!\n\n용의자 폴더에는 셋이 있어요: 고양이 나비, 강아지 콩이, 로봇청소기 윙윙.\n증거와 기록 폴더를 조사해서 진짜 범인을 찾아 주세요.\n힌트: ls 로 둘러보고, cat 으로 읽어요. 숨은 것은 ls -a 로!\n',
      '용의자/': {
        '나비.txt': '이름: 나비 (고양이, 3살)\n특징: 높은 곳을 좋아해요. 낮잠 대장이에요.\n알리바이: 오후 2시부터 4시까지 창가에서 낮잠\n',
        '콩이.txt': '이름: 콩이 (강아지, 2살)\n특징: 냄새를 정말 잘 맡아요. 키가 작아서 식탁에 못 올라가요.\n알리바이: 오후 2시 30분부터 3시 30분까지 산책 중\n',
        '윙윙.txt': '이름: 윙윙 (로봇청소기)\n특징: 바닥만 청소해요. 부스러기를 보면 그냥 못 지나가요.\n알리바이: 오후 3시 10분에 부엌 청소 (부스러기 발견!)\n',
      },
      '증거/': {
        '부엌사진.jpg': IMG('photo-kitchen'),
        '발자국.txt': '식탁 옆 의자 위에 작은 발자국이 있어요.\n고양이 발자국이 아니에요. 아이 실내화 크기예요!\n',
        '부스러기.txt': '쿠키 부스러기가 부엌에서 거실 소파 쪽으로 이어져 있어요.\n윙윙이 반쯤 치웠지만, 소파 앞에는 아직 남아 있어요.\n',
        '.숨은쪽지': '(소파 쿠션 밑에서 찾은 쪽지)\n\n미안해요! 숙제하다가 너무 배고파서 쿠키를 먹었어요.\n내일 같이 쿠키를 구워서 통을 꽉 채워 둘게요!\n- 하늘\n',
      },
      '기록/': {
        'cctv.log': COOKIE_LOG,
      },
    },
  },
}

const PRACTICE = {
  'practice/': {
    '메모.txt': '우유 사 오기\n줄넘기 100번\n',
    '일기.txt': '오늘은 터미널로 폴더를 만들었다.\n생각보다 재미있다!\n',
    '낙서.txt': '아무 말 대잔치\n',
    '고양이.jpg': IMG('photo-cat'),
    '강아지.png': IMG('photo-dog'),
    '노래.mp3': SOUND,
    '사진/': {},
    '빈폴더/': {},
    '.숨은파일': '찾았다! 이름이 점(.)으로 시작하면 숨김 파일이에요.\n',
  },
}

const EMPTY_PROJECT = {
  'practice/': {
    'my-site/': {},
  },
}

/** 프리셋 이름 → FsSpec */
export const PRESETS = Object.freeze({
  'home-basic': HOME_BASIC,
  'home-messy': HOME_MESSY,
  school: SCHOOL,
  treasure: TREASURE,
  'cookie-mystery': COOKIE_MYSTERY,
  practice: PRACTICE,
  'empty-project': EMPTY_PROJECT,
})

/** 프리셋 안내 (콘텐츠 작성용): 무엇이 있고, 어디서 시작하면 좋은지 */
export const PRESET_INFO = Object.freeze({
  'home-basic': { title: '기본 홈 폴더', start: '~', about: 'Desktop/Documents/Pictures 등에 파일 몇 개, 빈 ~/practice' },
  'home-messy': { title: '어질러진 데스크탑', start: '~/Desktop', about: '사진·글·소리 파일이 데스크탑에 뒤섞여 있어요 (정리 미션)' },
  school: { title: '학교 폴더', start: '~/Documents', about: '~/Documents/학교/6학년/{국어,수학,과학,사회,영어}' },
  treasure: { title: '보물섬', start: '~/보물섬', about: '방(폴더)마다 단서 쪽지, 숨은 .비밀, 보물상자는 등대/1층/2층/꼭대기/보물상자' },
  'cookie-mystery': { title: '사라진 쿠키 사건', start: '~/practice/쿠키사건', about: '용의자/증거/기록, 숨은 쪽지 증거/.숨은쪽지, grep 할 기록/cctv.log' },
  practice: { title: '연습 폴더', start: '~/practice', about: '복사·이동·지우기·별표 연습용 파일들과 숨김 파일' },
  'empty-project': { title: '빈 프로젝트', start: '~/practice/my-site', about: '빈 ~/practice/my-site 폴더' },
})

/**
 * 프리셋 이름 또는 FsSpec(또는 vfs.toJSON() 결과)으로 새 VFS를 만들어요.
 *   createVfs('treasure', { username: 'me' })
 *   createVfs({ 'Desktop/': { 'a.txt': '안녕' } })
 */
export function createVfs(presetOrSpec = 'home-basic', { username = 'me', now } = {}) {
  let spec = presetOrSpec
  if (typeof presetOrSpec === 'string') {
    spec = PRESETS[presetOrSpec]
    if (!spec) throw new Error(`알 수 없는 프리셋이에요: '${presetOrSpec}' (있는 것: ${Object.keys(PRESETS).join(', ')})`)
  }
  return VFS.fromSpec(spec ?? {}, { username, now })
}

/** 프리셋들이 쓰는 그림 이름 목록 (art 레지스트리가 모두 갖고 있어야 해요) */
export function presetArtNames() {
  const names = new Set()
  const visit = (spec) => {
    for (const value of Object.values(spec)) {
      if (typeof value === 'string' && value.startsWith(ART_PREFIX)) names.add(value.slice(ART_PREFIX.length))
      else if (value && typeof value === 'object') visit(value)
    }
  }
  for (const spec of Object.values(PRESETS)) visit(spec)
  return [...names].sort()
}
