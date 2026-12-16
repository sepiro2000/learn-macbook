// 유닛 3 폴더 구조와 경로 · docs/CURRICULUM.md 참고
// 이 파일은 DOM 없이 node에서도 import 돼야 해요 (scripts/check-content.mjs). checks.js 말고는 import하지 마세요.
// 이 유닛 전용 그림은 site/js/art/u3.js 에 'u3-' 접두사로 등록해요.
import { ran, ranOk, lineIs, cwdIs, exists, missing, fileHas, stdoutHas, did, all, any, not } from '../checks.js'

// 보호자 화면용 표준 연결 (확인된 코드만)
const STANDARDS = ['2022 정보 [9정01-01]', '2022 정보 [9정02-02]', 'CSTA 2017 1A-DA-05']

// ── 그림에 쓰는 나무 모양 (tree 그림의 nodes 스펙) ──
// 뿌리 → 사용자 → me → 데스크탑·문서·사진 (레슨 1). Finder처럼 한국어 이름을 label로 줘요
// (localize 옵션은 영어 이름 줄이 더해져 아이콘이 작아져서, 여기서는 label만 써요).
const ROOT_TREE = {
  name: '/', label: 'Macintosh HD', sublabel: '/ (뿌리)',
  children: [
    { name: 'Applications/', label: '응용 프로그램' },
    {
      name: 'Users', label: '사용자',
      children: [{ name: 'me', kind: 'home', children: [{ name: 'Desktop/', label: '데스크탑' }, { name: 'Documents/', label: '문서' }, { name: 'Pictures/', label: '사진' }] }],
    },
  ],
}

// 홈 폴더 둘레 (레슨 3). jiwoo = 같은 맥을 쓰는 다른 가족의 홈 폴더(가상의 이름, 계정 이름은 영어예요)
const HOME_TREE = {
  name: '/', label: 'Macintosh HD',
  children: [
    { name: 'Applications/', label: '응용 프로그램' },
    {
      name: 'Users', label: '사용자',
      children: [
        { name: 'jiwoo/' },
        {
          name: 'me', kind: 'home',
          children: [
            { name: 'Desktop/', label: '데스크탑' }, { name: 'Documents/', label: '문서' }, { name: 'Downloads/', label: '다운로드' },
            { name: 'Pictures/', label: '사진' },
          ],
        },
      ],
    },
  ],
}

// 영어 이름 그대로 (레슨 4 예측 문제)
const EN_TREE = {
  name: '/', label: 'Macintosh HD',
  children: [{ name: 'Users', children: [{ name: 'me', kind: 'home', children: [{ name: 'Desktop/' }, { name: 'Documents/' }, { name: 'Pictures/' }] }] }],
}

// 보물섬 (레슨 5): Finder 미션의 파일 시스템과 그림이 같은 모양이에요.
const ISLAND_TREE = {
  name: '~', label: 'me (홈)', kind: 'home',
  children: [{
    name: '보물섬',
    children: [
      { name: '해변/' },
      { name: '숲', children: [{ name: '큰나무/' }, { name: '옹달샘/' }] },
      { name: '동굴', children: [{ name: '깊은곳/' }] },
    ],
  }],
}

const ISLAND_FS = {
  '보물섬/': {
    '해변/': {
      '쪽지.txt': '다음 카드: ../숲/큰나무\n',
    },
    '숲/': {
      '큰나무/': { '쪽지.txt': '마지막 카드: /Users/me/보물섬/동굴/깊은곳/보물상자\n' },
      '옹달샘/': {},
    },
    '동굴/': {
      '박쥐.txt': '여기는 어두워요. 더 깊이 들어가 봐요!\n',
      '깊은곳/': {
        '보물상자/': { '금화.png': '@art:photo-treasure' },
      },
    },
  },
}

const GOLD = '~/보물섬/동굴/깊은곳/보물상자/금화.png'

export default {
  id: 'paths',
  no: 3,
  title: '폴더 구조와 경로',
  subtitle: '주소처럼 파일의 위치 읽기',
  emoji: '🗺️',
  color: '#109B77',
  challenge: '학교 폴더 안에 6학년 폴더가 있고 그 안에 시간표가 있어요. 이 위치를 경로로 써 볼까요?',
  badge: { id: 'badge-paths', name: '길 찾기 명수', emoji: '🗺️', desc: '이제 경로를 읽고 파일이 어디 있는지 찾을 수 있어요' },
  lessons: [
    // ─────────────────────────────── 1. 폴더를 나무 구조로 읽기 ───────────────────────────────
    {
      id: 'paths-1-tree',
      title: '폴더를 나무 구조로 읽기',
      summary: '폴더 구조에서 상위 폴더와 하위 폴더를 찾아요.',
      minutes: 7,
      standards: STANDARDS,
      pair: false,
      steps: [
        {
          type: 'story',
          title: '컴퓨터 속 나무',
          art: 'u3-upside-down',
          body: '<p>폴더 안에 폴더, 그 안에 또 폴더… 이렇게 이어진 모습을 그림으로 그리면 <b>나무</b>가 돼요.</p><p>다만 컴퓨터 속 나무는 <b>거꾸로</b> 서 있어서, 뿌리가 맨 위에 있고 가지가 아래로 뻗어요.</p>',
          say: '학교 폴더 안에 과목별 폴더가 세 개 있다면 가지가 몇 개일까요?',
          mood: 'cheer',
        },
        {
          type: 'story',
          title: '맨 위 뿌리는 Macintosh HD',
          art: { name: 'u3-tree', opts: { spec: ROOT_TREE, highlight: '/Users/me', h: 380 } },
          body: '<p>폴더 구조의 맨 위를 <b>루트</b>(뿌리)라고 해요. 글자로는 <code>/</code>로 써요. 이 그림에서는 시동 디스크 이름이 <b>Macintosh HD</b>예요.</p><p>뿌리에서 <b>사용자</b> → <b>me</b>를 따라가면 연습용 홈 폴더가 나와요.</p>',
          tip: '<b>me</b>는 유닛 2에서 정한 연습장의 계정 이름이에요. 여러분의 맥에서는 그 자리에 내 <b>계정 이름</b>이 있어요.',
        },
        {
          type: 'story',
          title: '폴더 가족: 부모와 자식',
          art: 'u3-family',
          body: '<p>한 폴더를 기준으로 바로 위 폴더를 <b>부모 폴더</b>, 바로 안에 든 폴더를 <b>자식 폴더</b>라고 해요.</p><p>이 그림에서 부모가 없는 곳은 맨 위의 뿌리예요.</p>',
          tip: '같은 부모 아래에 있는 폴더끼리는 <b>형제</b>예요. 데스크탑·문서·사진이 그렇죠.',
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '이번엔 <b>데스크탑</b>을 기준으로 봐요. 데스크탑 폴더의 <b>부모 폴더</b>는 무엇일까요?',
          choices: ['사용자', 'me (홈 폴더)', '문서', 'Macintosh HD'],
          answer: 1,
          hint: '데스크탑을 품고 있는, 바로 한 칸 위 폴더예요.',
          explain: '데스크탑은 <b>me</b> 바로 아래에 있어요. 문서 폴더는 데스크탑과 부모가 같고, 사용자는 두 단계 위에 있어요.',
        },
        {
          type: 'finder',
          title: '나무를 타고 오르내리기',
          body: '<p>Finder에서 직접 나무를 타 봐요. <b>⌘ + ↑</b>를 누르면 부모 폴더로 한 칸 올라가요. 창 맨 아래 줄을 보면 지금 나무의 어디쯤인지 보여요.</p>',
          fs: 'home-basic',
          cwd: '~/Desktop',
          tasks: [
            {
              goal: '지금은 <b>데스크탑</b>이에요. 부모 폴더인 <b>홈 폴더</b>(집 모양 me)로 한 칸 올라가요.',
              hint: ['부모 폴더 = 한 칸 위예요.', 'Finder 창 안을 한 번 누른 다음, <kbd>⌘ command</kbd>를 누른 채 <kbd>↑</kbd>(위쪽 화살표)를 눌러요.'],
              check: cwdIs('~'),
              solution: [{ op: 'up' }],
            },
            {
              goal: '계속 올라가서 맨 위 뿌리, <b>Macintosh HD</b>까지 가 봐요.',
              hint: ['한 칸씩 계속 올라가요.', '<kbd>⌘</kbd> + <kbd>↑</kbd>를 두 번 더 눌러요. 사용자 → Macintosh HD 순서예요.'],
              check: cwdIs('/'),
              solution: [{ op: 'up' }, { op: 'up' }],
            },
            {
              goal: '이번엔 내려가요. <b>사용자</b> → <b>me</b>(홈 폴더) → <b>사진</b> 순서로 열어 보세요.',
              hint: ['폴더를 두 번 클릭하면 한 칸 내려가요.', '사용자 폴더를 두 번 클릭하고, 그 안의 집 모양 me 폴더, 그다음 사진 폴더를 열어요.'],
              check: cwdIs('~/Pictures'),
              solution: [{ op: 'open', path: '/Users' }, { op: 'open', path: '~' }, { op: 'open', path: '~/Pictures' }],
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'ox',
          question: '위에서 아래로 가지를 그린 폴더 나무에서 부모 폴더를 계속 따라 올라가면 결국 <b>뿌리</b>에 닿아요.',
          answer: true,
          hint: '하위 폴더에서 부모 폴더로 계속 올라가면 어느 쪽 끝에 닿을까요?',
          explain: '이 나무는 뿌리가 맨 위에 있어요. 뿌리까지 올라가면 그 위에 다른 폴더가 없어요.',
        },
        {
          type: 'quiz',
          kind: 'choice',
          art: { name: 'u3-tree', opts: { spec: ROOT_TREE, here: '/Users/me/Pictures', h: 330 } },
          question: '나는 어디? 깜빡이가 서 있는 곳까지 <b>뿌리부터</b> 가는 길을 고르세요.',
          choices: ['Macintosh HD → 사용자 → me → 사진', 'Macintosh HD → 사용자 → 사진', 'Macintosh HD → me → 사용자 → 사진', '사진 → me → 사용자 → Macintosh HD'],
          answer: 0,
          hint: '맨 위 뿌리에서 출발해서, 한 칸도 건너뛰지 말고 내려와요.',
          explain: '정답! 뿌리에서 깜빡이까지 가는 길은 이것 하나뿐이에요. 순서를 바꾸거나 칸을 건너뛰면 길이 끊겨요.',
        },
        {
          type: 'story',
          title: '뿌리에서 목적지까지',
          art: { name: 'u3-tree', opts: { spec: ROOT_TREE, highlight: '/Users/me/Documents', h: 380 } },
          body: '<p>이 그림에서 뿌리부터 목적지까지 가지를 따라 내려가는 길은 <b>하나</b>예요.</p><p>다음 레슨에서는 어느 폴더를 거치는지 <b>글자로 쓰는 법</b>을 배워요.</p>',
          say: '지나온 폴더 이름을 차례로 말해 보세요.',
          mood: 'cheer',
        },
      ],
    },

    // ─────────────────────────────── 2. 집 주소처럼 읽는 경로 ───────────────────────────────
    {
      id: 'paths-2-address',
      title: '집 주소처럼 읽는 경로',
      summary: '파일이 있는 위치를 집 주소처럼 한 줄로 써 봐요.',
      minutes: 7,
      standards: STANDARDS,
      pair: false,
      steps: [
        {
          type: 'story',
          title: '주소는 큰 곳에서 작은 곳으로',
          art: { name: 'address', opts: { parts: ['서울시', '행복구', '나무동', '12번지'], path: ['/', 'Users', 'me', 'Documents', '숙제.txt'] } },
          body: '<p>택배 주소는 시 → 구 → 동 → 번지처럼 <b>큰 곳에서 작은 곳</b> 순서로 써요.</p><p>컴퓨터도 파일이 있는 곳을 똑같은 순서로 한 줄에 쓰는데, 이 한 줄을 <b>경로</b>라고 해요.</p>',
          tip: '경로는 "지나가는 길"이라는 뜻이에요. 뿌리에서 파일까지 지나가는 폴더들을 차례로 적은 거예요.',
          say: '숙제.txt로 가려면 어떤 폴더를 거쳐야 할까요?',
        },
        {
          type: 'story',
          title: '빗금(/)이 하는 두 가지 일',
          art: 'u3-slashes',
          body: '<p>경로 맨 앞의 <code>/</code>는 <b>뿌리</b>(Macintosh HD)를 뜻해요.</p><p>그 뒤에 나오는 <code>/</code>는 폴더 이름 사이를 나누는 <b>칸막이</b>예요. 그래서 <code>/Users/me</code>는 "뿌리 → Users → me"라고 읽어요.</p>',
          tip: '빗금은 <b>슬래시</b>라고도 불러요. 키보드 오른쪽 아래, 오른쪽 shift 바로 왼쪽에 있어요.',
        },
        {
          type: 'story',
          title: '나무 위의 길 = 경로',
          art: 'u3-path-on-tree',
          body: '<p>나무에서 뿌리부터 파일까지 지나는 이름을 차례로 이어 쓰면 경로가 돼요.</p><p>맥의 기본 폴더 중에는 표시 이름과 실제 이름이 다른 것이 있어요. 사용자는 <code>Users</code>, 문서는 <code>Documents</code>로 써요.</p>',
        },
        {
          type: 'quiz',
          kind: 'order',
          question: '문서 폴더 안의 <b>학교</b> 폴더에 <b>시간표.png</b>가 있어요. 계정 이름이 <code>me</code>일 때 뿌리부터 경로를 만들어 보세요.',
          joinPath: true,
          choices: ['학교/', 'me/', '/', '시간표.png', 'Documents/', 'Users/'],
          answer: [2, 5, 1, 4, 0, 3],
          hint: '뿌리 → 사용자 → me(홈 폴더) → 문서 → 학교 → 파일 순서예요.',
          explain: '<code>/Users/me/Documents/학교/시간표.png</code> 완성! 뿌리 <code>/</code>에서 시작해 큰 곳 → 작은 곳으로 한 칸씩 내려가요.',
        },
        {
          type: 'finder',
          title: '경로를 따라 걸어가기',
          body: '<p>경로는 길 안내 쪽지예요. 빗금(/) 사이의 이름을 하나씩 읽으며 폴더를 열어요. <code>me</code> 자리는 집 모양 <b>홈 폴더</b>예요.</p>',
          fs: 'school',
          cwd: '/',
          tasks: [
            {
              goal: '<code>/Users/me/Documents/학교</code>를 따라가요.',
              hint: ['지금은 뿌리(Macintosh HD)예요. <code>Users</code>는 Finder에서 <b>사용자</b>로 보여요.', '사용자 → me(집 모양) → 문서 → 학교 순서로 두 번 클릭해요.'],
              check: cwdIs('~/Documents/학교'),
              solution: [{ op: 'open', path: '/Users' }, { op: 'open', path: '~' }, { op: 'open', path: '~/Documents' }, { op: 'open', path: '~/Documents/학교' }],
            },
            {
              goal: '이어서 <code>/Users/me/Documents/학교/6학년/과학</code>까지 가요.',
              hint: ['앞부분은 이미 왔어요. 남은 건 <code>6학년/과학</code>이에요.', '6학년 → 과학 순서로 두 번 클릭해요.'],
              check: cwdIs('~/Documents/학교/6학년/과학'),
              solution: [{ op: 'open', path: '~/Documents/학교/6학년' }, { op: 'open', path: '~/Documents/학교/6학년/과학' }],
            },
            {
              goal: '창 맨 아래 <b>경로 막대</b>에서 <b>학교</b>를 눌러 한 번에 돌아가요.',
              hint: ['창 맨 아래 줄에 지나온 폴더 이름이 차례로 있어요. 이 줄이 경로 막대예요.', '아래 줄의 ‘학교’를 눌러요. 진짜 Finder에서는 두 번 클릭해요.'],
              check: cwdIs('~/Documents/학교'),
              solution: [{ op: 'open', path: '~/Documents/학교', via: 'pathbar' }],
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '데스크탑에 있는 <b>고양이.jpg</b>의 경로를 <b>바르게</b> 쓴 것은?',
          choices: ['<code>/me/Users/Desktop/고양이.jpg</code>', '<code>/Users/Desktop/고양이.jpg</code>', '<code>/Users/me/Documents/고양이.jpg</code>', '<code>/Users/me/Desktop/고양이.jpg</code>'],
          answer: 3,
          hint: '뿌리 → Users → me → Desktop 순서인지 하나씩 확인해요.',
          explain: '뿌리에서 <code>Users</code> → <code>me</code> → <code>Desktop</code> 순서로 들어가요. <code>Documents</code>로 가면 문서 폴더에 도착해요.',
        },
        {
          type: 'quiz',
          kind: 'input',
          question: '<b>사진</b> 폴더(진짜 이름 <code>Pictures</code>)의 경로를 직접 써 보세요. 내 계정 이름은 <code>me</code>라고 할게요.',
          answer: ['/Users/me/Pictures', '/Users/me/Pictures/'],
          placeholder: '/ 로 시작해요',
          hint: '뿌리 <code>/</code> → <code>Users</code> → <code>me</code> → <code>Pictures</code> 순서로, 이름 사이에 <code>/</code>를 넣어요. 대문자도 똑같이 써요.',
          explain: '<code>/Users/me/Pictures</code> 맞아요! 뿌리, 사용자, 홈 폴더(me), 사진 순서예요. 영어 이름은 보이는 그대로 대문자까지 맞춰 쓰는 습관을 들여요.',
        },
      ],
    },

    // ─────────────────────────────── 3. 홈 폴더 ~ 와 한국어 별명 ───────────────────────────────
    {
      id: 'paths-3-home',
      title: '홈 폴더와 표시 이름',
      summary: '홈 폴더를 줄여 쓰고 Finder와 터미널의 이름을 비교해요.',
      minutes: 8,
      standards: STANDARDS,
      pair: false,
      steps: [
        {
          type: 'story',
          title: '나무 속 내 홈 폴더',
          art: { name: 'u3-tree', opts: { spec: HOME_TREE, here: '/Users/me', hereLabel: '내 홈 폴더', w: 640, h: 380 } },
          body: '<p>유닛 2에서 만난 <b>홈 폴더</b>를 나무에서 찾아봐요. 사용자 폴더 안에는 계정마다 폴더가 하나씩 있고, 내 계정 이름이 붙은 <b>집 모양</b> 폴더가 내 홈 폴더예요.</p><p>그림에서 데스크탑·문서·사진은 홈 폴더 안에 있어요. <b>응용 프로그램</b> 폴더는 뿌리 바로 아래에 있어요.</p>',
          tip: '가족이 한 맥에서 계정을 따로 만들어 쓰면, 사용자 폴더 안에 사람마다 홈 폴더가 하나씩 생겨요. 그림의 <b>jiwoo</b>처럼요.',
          say: '연습용 계정 이름은 me예요. 그림에서 me를 찾아보세요.',
        },
        {
          type: 'story',
          title: '홈 폴더 줄임말: ~',
          art: 'u3-tilde',
          body: '<p>홈 폴더 경로는 자주 쓰니까 줄임말이 있어요. 연습용 계정에서 <b><code>~</code></b>(틸드)는 <code>/Users/me</code>를 뜻해요.</p><p>그래서 <code>~/Documents</code>는 "홈 폴더 안의 문서 폴더"예요.</p>',
          tip: '<code>~</code>는 숫자 1 왼쪽 키를 <b>shift</b>와 함께 눌러서 쳐요. 메뉴 막대가 <b>A</b>(영어)일 때 쳐야 해요.',
        },
        {
          type: 'story',
          title: 'Finder 이름은 별명',
          art: 'u3-two-names',
          body: '<p>Finder에 보이는 <b>문서</b>나 <b>사진</b>은 한국어 표시 이름이에요. 경로를 쓸 때는 <code>Documents</code>, <code>Pictures</code>처럼 <b>실제 이름</b>을 써요.</p><p>내가 ‘학교’라고 만든 폴더는 경로에도 <code>학교</code>로 써요.</p>',
          tip: '홈 폴더 안의 <b>라이브러리</b>(<code>Library</code>)는 맥과 앱이 설정을 보관하는 곳이라 Finder에서 숨겨 둬요. 건드리지 않아요.',
        },
        {
          type: 'sort',
          title: '기본 폴더의 표시 이름과 실제 이름 맞추기',
          body: '<p>진짜 영어 이름과 경로 카드를 알맞은 Finder 별명 바구니에 넣어 보세요.</p>',
          buckets: [
            { id: 'documents', label: '문서', emoji: '📄' },
            { id: 'pictures', label: '사진', emoji: '🖼️' },
            { id: 'movies', label: '동영상', emoji: '🎬' },
            { id: 'music', label: '음악', emoji: '🎵' },
          ],
          items: [
            { label: 'Documents', emoji: '📁', bucket: 'documents' },
            { label: 'Pictures', emoji: '📁', bucket: 'pictures' },
            { label: 'Movies', emoji: '📁', bucket: 'movies' },
            { label: 'Music', emoji: '📁', bucket: 'music' },
            { label: '~/Pictures', emoji: '🧭', bucket: 'pictures' },
            { label: '/Users/me/Movies', emoji: '🧭', bucket: 'movies' },
          ],
          explain: '모두 맞혔어요! 데스크탑(<code>Desktop</code>)과 다운로드(<code>Downloads</code>)는 소리가 비슷해서 쉽지만, 사진은 <code>Pictures</code>, 동영상은 <code>Movies</code>라는 걸 꼭 기억해요.',
        },
        {
          type: 'real',
          title: '진짜 맥: 경로 막대 = 길 표지판',
          art: 'u3-pathbar',
          body: '<p>유닛 2 Finder 탐험에서 본 <b>경로 막대</b>, 기억나요? 경로 막대의 "Macintosh HD › 사용자 › me › 다운로드"를 경로로 쓰면 <code>/Users/me/Downloads</code>예요.</p><p>진짜 Finder에서 경로 막대를 켜고, 지금 있는 곳의 길을 경로로 읽어 봐요.</p>',
          tip: 'macOS 버전에 따라 모양이 조금 다를 수 있어요.',
          steps: [
            'Dock에서 <b>Finder</b>(웃는 얼굴 아이콘)를 눌러 창을 열어요.',
            '화면 맨 위 메뉴 막대에서 <b>보기 &gt; 경로 막대 보기</b>를 눌러요. 단축키는 <kbd>⌥ option</kbd> + <kbd>⌘ command</kbd> + <kbd>P</kbd>예요. (메뉴에 "경로 막대 가리기"가 보이면 이미 켜져 있는 거예요.)',
            '왼쪽 사이드바에서 <b>다운로드</b>를 눌러요.',
            '창 아래 경로 막대를 왼쪽부터 읽어 봐요. "Macintosh HD › 사용자 › (내 계정 이름) › 다운로드"처럼 보일 거예요.',
            '<kbd>⇧ shift</kbd> + <kbd>⌘ command</kbd> + <kbd>H</kbd>를 눌러 홈 폴더로 가요. 경로 막대 끝에 집 모양 아이콘이 보이나요?',
          ],
          checklist: ['경로 막대를 켰어요', '다운로드 폴더에서 경로 막대를 읽어 봤어요', '⇧⌘H로 홈 폴더에 가 봤어요'],
          pair: false,
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '<code>~/Pictures</code>와 <b>같은 곳</b>을 가리키는 경로는? (내 계정 이름은 <code>me</code>예요.)',
          choices: ['<code>/Pictures</code>', '<code>/Users/me/Pictures</code>', '<code>~/me/Pictures</code>', '<code>/Users/Pictures</code>'],
          answer: 1,
          hint: '<code>~</code> 자리에 홈 폴더의 전체 주소를 넣어 봐요.',
          explain: '맞아요! <code>~</code>가 <code>/Users/me</code>로 바뀌니까 <code>/Users/me/Pictures</code>예요. <code>~/me/Pictures</code>라고 쓰면 홈 폴더 안에서 me라는 폴더를 또 찾게 돼요.',
        },
        {
          type: 'quiz',
          kind: 'input',
          question: '<b>다운로드</b> 폴더의 경로를 <code>~</code>를 써서 짧게 써 보세요.',
          answer: ['~/Downloads', '~/Downloads/'],
          placeholder: '~ 로 시작해요',
          hint: '다운로드의 진짜 이름은 <code>Downloads</code>예요. 사이에 <code>/</code>를 넣는 것도 잊지 마요.',
          explain: '<code>~/Downloads</code> 정답! "홈 폴더(~) 안의 Downloads"라는 뜻이에요.',
        },
        {
          type: 'quiz',
          kind: 'ox',
          question: '맥의 여러 사용자가 함께 쓰는 <b>응용 프로그램</b> 폴더(<code>/Applications</code>)는 내 홈 폴더 안에 있어요.',
          answer: false,
          hint: '내 홈 폴더는 <code>/Users/me</code>예요. <code>/Applications</code>의 앞부분과 비교해 봐요.',
          explain: '<code>/Applications</code>는 뿌리 바로 아래에 있어요. 내 홈 폴더가 <code>/Users/me</code>라면 그 안의 폴더는 경로도 <code>/Users/me/</code>로 시작해요.',
        },
      ],
    },

    // ─────────────────────────────── 4. 절대 경로와 상대 경로 ───────────────────────────────
    {
      id: 'paths-4-relative',
      title: '절대 경로와 상대 경로',
      summary: '같은 폴더로 가는 경로를 출발점에 따라 다르게 써요.',
      minutes: 8,
      standards: STANDARDS,
      pair: false,
      steps: [
        {
          type: 'story',
          title: '어디서 출발하는 경로일까요?',
          art: 'u3-abs-vs-rel',
          body: '<p><code>/Users/me/Desktop</code>처럼 뿌리 <code>/</code>부터 쓴 주소가 <b>절대 경로</b>예요. 출발점이 달라도 목적지는 같아요.</p><p><code>Desktop</code>처럼 지금 위치를 기준으로 쓴 길은 <b>상대 경로</b>예요. 지금 있는 폴더에 따라 도착하는 곳이 달라져요.</p>',
          tip: '<code>~</code>는 홈 폴더를 가리키는 줄임말이에요. 터미널에서 <code>~/Desktop</code>은 연습 계정의 절대 경로 <code>/Users/me/Desktop</code>으로 풀어 읽어요.',
          say: '문서 폴더에서 출발할 때도 같은 길을 쓸 수 있을까요?',
        },
        {
          type: 'sort',
          title: '전체 주소일까, 길 안내일까?',
          body: '<p>맨 앞 글자를 보고 나눠 보세요.</p>',
          buckets: [
            { id: 'abs', label: '절대 경로 (전체 주소)', emoji: '📮' },
            { id: 'rel', label: '상대 경로 (길 안내)', emoji: '🧭' },
          ],
          items: [
            { label: '/Users/me/Desktop', emoji: '📁', bucket: 'abs' },
            { label: 'Desktop/할일.txt', emoji: '📄', bucket: 'rel' },
            { label: '/Applications', emoji: '📁', bucket: 'abs' },
            { label: 'Music/동요.mp3', emoji: '🎵', bucket: 'rel' },
            { label: '/', emoji: '💽', bucket: 'abs' },
            { label: 'Pictures/바다.jpg', emoji: '📄', bucket: 'rel' },
          ],
          explain: '여기 나온 카드 중 <code>/</code>로 시작하는 주소는 뿌리부터, 폴더 이름으로 시작하는 주소는 현재 위치부터 읽어요.',
        },
        {
          type: 'story',
          title: '점 하나와 점 두 개',
          art: 'u3-dots',
          body: '<p>길 안내에는 특별한 이름이 두 개 있어요. <code>.</code>(점 하나)는 <b>지금 여기</b>, <code>..</code>(점 두 개)는 <b>부모 폴더</b>, 즉 한 칸 위예요.</p><p>그래서 <code>../..</code>는 두 칸 위, <code>../5학년</code>은 "한 칸 올라가서 5학년으로"예요.</p>',
          tip: '이름이 <code>.</code>으로 시작하는 파일은 <b>숨김 파일</b>이에요. 맥이 쓰는 설정 같은 것이라 Finder에서는 보통 안 보여요.',
        },
        {
          type: 'quiz',
          kind: 'choice',
          art: { name: 'u3-tree', opts: { spec: EN_TREE, here: '/Users/me/Documents', h: 330 } },
          question: '깜빡이가 <code>/Users/me/Documents</code>에 있어요. <code>../Pictures</code>로 가면 어디에 도착할까요?',
          choices: ['<code>/Users/me/Documents/Pictures</code>', '<code>/Users/Pictures</code>', '<code>/Users/me/Pictures</code>', '<code>/Pictures</code>'],
          answer: 2,
          hint: '<code>..</code>로 한 칸 올라가면 me 폴더예요. 거기서 Pictures로 내려가요.',
          explain: '맞아요! <code>..</code>로 Documents의 부모인 <code>/Users/me</code>에 올라간 뒤, 그 안의 Pictures로 내려가요.',
        },
        {
          type: 'finder',
          title: '점 두 개(..)로 오르내리기',
          body: '<p>Finder에서 <b>⌘ + ↑</b>(상위 폴더)를 누르는 건 길 안내의 <code>..</code>(한 칸 위)와 같아요. 길 안내를 따라 움직여 보세요.</p>',
          fs: 'school',
          cwd: '~/Documents/학교/6학년/수학',
          tasks: [
            {
              goal: '지금은 <b>수학</b> 폴더예요. 길 안내 <code>../과학</code>을 따라가요.',
              hint: ['<code>..</code>은 한 칸 위, 6학년이에요.', '<kbd>⌘</kbd> + <kbd>↑</kbd>로 6학년에 올라간 다음, 과학을 두 번 클릭해요.'],
              check: cwdIs('~/Documents/학교/6학년/과학'),
              solution: [{ op: 'up' }, { op: 'open', path: '~/Documents/학교/6학년/과학' }],
            },
            {
              goal: '이번엔 <code>../../5학년</code>이에요.',
              hint: ['<code>../..</code>은 두 칸 위예요. 과학 → 6학년 → 학교.', '<kbd>⌘</kbd> + <kbd>↑</kbd>를 두 번 누르고 5학년을 두 번 클릭해요.'],
              check: cwdIs('~/Documents/학교/5학년'),
              solution: [{ op: 'up' }, { op: 'up' }, { op: 'open', path: '~/Documents/학교/5학년' }],
            },
            {
              goal: '마지막! <code>../6학년/영어</code>로 가 보세요.',
              hint: ['한 칸 올라가면 학교예요. 거기서 6학년, 그다음 영어로 내려가요.', '<kbd>⌘</kbd> + <kbd>↑</kbd>를 한 번 누르고, 6학년 → 영어를 두 번 클릭해요.'],
              check: cwdIs('~/Documents/학교/6학년/영어'),
              solution: [{ op: 'up' }, { op: 'open', path: '~/Documents/학교/6학년' }, { op: 'open', path: '~/Documents/학교/6학년/영어' }],
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'input',
          question: '지금 <code>/Users/me/Documents</code>에 있어요. <b>데스크탑</b>(Desktop)으로 가는 <b>상대 경로</b>를 써 보세요.',
          answer: ['../Desktop', '../Desktop/'],
          placeholder: '여기에 경로를 써요',
          hint: '한 칸 올라가서(<code>..</code>) Desktop으로 내려가요. 둘 사이에 <code>/</code>를 넣어요.',
          explain: '<code>../Desktop</code> 정답! 부모 폴더(me)로 올라갔다가 Desktop으로 내려가요.',
        },
        {
          type: 'real',
          title: '진짜 맥: 폴더로 이동',
          art: 'u3-goto',
          body: '<p>Finder에는 경로를 직접 써서 한 번에 가는 창이 있어요. 전체 주소를 쓰면 지금 어디 있든 바로 그곳으로 가요.</p>',
          steps: [
            'Finder 창을 하나 열어요.',
            '메뉴 막대에서 <b>이동 &gt; 폴더로 이동</b>을 눌러요. 단축키는 <kbd>⇧ shift</kbd> + <kbd>⌘ command</kbd> + <kbd>G</kbd>예요.',
            '칸에 <code>~/Downloads</code>를 한 글자씩 직접 치고 <kbd>return</kbd>을 눌러요. 다운로드 폴더가 열리면 성공!',
            '다시 <kbd>⇧</kbd><kbd>⌘</kbd><kbd>G</kbd>를 누르고, 이번엔 <code>/</code> 한 글자만 쳐서 <kbd>return</kbd>. 뿌리인 Macintosh HD가 열려요.',
            '<kbd>⇧</kbd><kbd>⌘</kbd><kbd>H</kbd>를 눌러 홈 폴더로 돌아와요.',
          ],
          checklist: ['<code>~/Downloads</code>로 다운로드 폴더에 갔어요', '<code>/</code>로 Macintosh HD에 가 봤어요', '홈 폴더로 돌아왔어요'],
          pair: false,
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '다음 중 <b>맞는</b> 말은 무엇일까요?',
          choices: ['절대 경로는 지금 어디에 있든 같은 곳을 가리켜요', '<code>..</code>은 지금 있는 폴더를 뜻해요', '상대 경로는 언제나 <code>/</code>로 시작해요', '<code>../..</code>은 두 칸 아래로 내려가요'],
          answer: 0,
          hint: '전체 주소와 길 안내 중에서, 출발점을 따지는 건 어느 쪽일까요?',
          explain: '맞아요! 절대 경로는 뿌리에서 출발하는 전체 주소라서 어디서 써도 같아요. 상대 경로는 출발점에 따라 도착하는 곳이 달라져요.',
        },
      ],
    },

    // ─────────────────────────────── 5. 보스: 보물 지도 ───────────────────────────────
    {
      id: 'paths-5-boss',
      title: '실전 미션 · 보물 지도',
      summary: '나무 지도와 경로 카드를 읽고 보물상자를 찾아요.',
      minutes: 8,
      standards: STANDARDS,
      pair: false,
      steps: [
        {
          type: 'story',
          title: '보물 지도를 손에 넣었어요',
          art: 'u3-treasure-map',
          body: '<p>깜빡이가 낡은 <b>보물 지도</b>를 찾았어요. 지도에는 폴더 나무와 <b>경로 카드</b>가 그려져 있어요.</p><p>{name}, 지금까지 배운 경로 읽기로 보물상자를 찾아 줄래요?</p>',
          say: '보물섬은 홈 폴더(~) 안에 있대요!',
          mood: 'wow',
        },
        {
          type: 'finder',
          title: '경로 카드 따라 보물찾기',
          body: '<p>카드에 적힌 경로를 차례로 따라가요. 절대 경로인지 상대 경로인지 먼저 살펴보세요.</p>',
          fs: ISLAND_FS,
          cwd: '~',
          tasks: [
            {
              goal: '카드 1: <code>~/보물섬/해변</code>',
              hint: ['<code>~</code>는 홈 폴더(집 모양 me)예요. 지금 바로 거기 있어요!', '보물섬 → 해변 순서로 두 번 클릭해요.'],
              check: cwdIs('~/보물섬/해변'),
              solution: [{ op: 'open', path: '~/보물섬' }, { op: 'open', path: '~/보물섬/해변' }],
            },
            {
              goal: '카드 2: <code>../숲/큰나무</code> (상대 경로라서 지금 있는 해변에서 출발해요)',
              hint: ['<code>..</code>으로 한 칸 올라가면 보물섬이에요.', '<kbd>⌘</kbd> + <kbd>↑</kbd>를 누르고, 숲 → 큰나무를 두 번 클릭해요.'],
              check: cwdIs('~/보물섬/숲/큰나무'),
              solution: [{ op: 'up' }, { op: 'open', path: '~/보물섬/숲' }, { op: 'open', path: '~/보물섬/숲/큰나무' }],
            },
            {
              goal: '카드 3: <code>/Users/me/보물섬/동굴/깊은곳/보물상자</code> (<code>me</code> 자리는 홈 폴더예요)',
              hint: ['<code>/</code>로 시작하는 전체 주소예요. 홈 폴더부터 다시 따라가면 돼요.', '사이드바의 집 모양 me(홈 폴더)를 누르고 보물섬 → 동굴 → 깊은곳 → 보물상자를 열어요.'],
              check: cwdIs('~/보물섬/동굴/깊은곳/보물상자'),
              solution: [
                { op: 'open', path: '~' },
                { op: 'open', path: '~/보물섬' },
                { op: 'open', path: '~/보물섬/동굴' },
                { op: 'open', path: '~/보물섬/동굴/깊은곳' },
                { op: 'open', path: '~/보물섬/동굴/깊은곳/보물상자' },
              ],
            },
            {
              goal: '보물상자에 도착! <b>금화.png</b>를 열어 확인해요.',
              hint: ['보물상자 안에 있는 파일이에요.', '금화.png를 두 번 클릭하거나, 한 번 눌러 고른 다음 스페이스 바를 눌러요.'],
              check: any(did('open', { path: GOLD }), did('quicklook', { path: GOLD })),
              solution: [{ op: 'open', path: GOLD }],
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '<code>me</code>의 홈 폴더 안에 보물섬이 있고, 그 안에 숲, 동굴, 해변이 있어요. 터미널에서 쓸 수 없는 경로는 무엇일까요?',
          choices: ['<code>~/보물섬/숲</code>', '<code>/Users/me/보물섬/동굴</code>', '<code>/사용자/me/보물섬/해변</code>', '<code>/Users/me/보물섬</code>'],
          answer: 2,
          hint: 'Finder의 별명과 진짜 이름을 떠올려 봐요.',
          explain: '찾았어요! <code>사용자</code>는 Finder가 보여 주는 별명이라 경로에서는 통하지 않아요. 진짜 이름으로 <code>/Users/me/보물섬/해변</code>이라고 써야 해요.',
        },
        {
          type: 'quiz',
          kind: 'ox',
          question: '<code>~/보물섬/해변</code>에서 <code>../숲/큰나무</code>를 따라가면 <code>~/보물섬/숲/큰나무</code>에 도착해요.',
          answer: true,
          hint: '<code>..</code>는 한 단계 위를 가리켜요. 해변에서 한 단계 올라가면 어느 폴더에 있을까요?',
          explain: '<code>..</code>로 해변의 부모인 보물섬까지 올라가서 숲 → 큰나무로 가요. 상대 경로는 출발하는 폴더에 따라 도착지가 달라질 수 있어요.',
        },
        {
          type: 'quiz',
          kind: 'order',
          art: 'u3-treasure-map',
          question: '보물상자 속 <b>금화.png</b>의 절대 경로를 만들어요. 홈 폴더는 <code>/Users/me</code>예요.',
          joinPath: true,
          choices: ['동굴/', '/', '보물상자/', 'Users/', '금화.png', 'me/', '깊은곳/', '보물섬/'],
          code: true, // 경로 조각은 한글 이름도 모두 코드 글꼴로 맞춰요
          answer: [1, 3, 5, 7, 0, 6, 2, 4],
          hint: '뿌리 <code>/</code>에서 시작해서 집(Users/me), 보물섬, 그다음 지도에 그려진 길을 따라가요.',
          explain: '<code>/Users/me/보물섬/동굴/깊은곳/보물상자/금화.png</code> 완성! 뿌리에서 금화까지 한 칸도 빠짐없이 이어졌어요.',
        },
        {
          type: 'quiz',
          kind: 'input',
          art: { name: 'u3-tree', opts: { spec: ISLAND_TREE, here: '~/보물섬/숲/큰나무', h: 330 } },
          question: '깜빡이가 <code>~/보물섬/숲/큰나무</code>에 있어요. 옆 폴더 <b>옹달샘</b>으로 가는 <b>상대 경로</b>를 써 보세요.',
          answer: ['../옹달샘', '../옹달샘/'],
          placeholder: '여기에 경로를 써요',
          hint: '큰나무와 옹달샘은 형제예요. 부모(숲)로 한 칸 올라갔다가 내려가요.',
          explain: '<code>../옹달샘</code> 정답! 형제 폴더로 갈 땐 부모로 올라갔다가(<code>..</code>) 옆 폴더로 내려가요.',
        },
        {
          type: 'story',
          title: '웹 주소 속에도 경로가!',
          art: 'u3-url-path',
          body: '<p>인터넷 주소에도 경로가 숨어 있어요. 사이트 이름 뒤의 <code>/animals/cat.html</code> 부분도 <b>경로</b>라고 불러요.</p><p>웹 경로도 빗금(/)으로 구분해요. 서버에 같은 이름의 폴더가 없을 때도 있어요. 유닛 7 인터넷과 웹에서 다시 만나요.</p>',
          tip: '<code>example.com</code>은 설명할 때 쓰라고 따로 정해 둔 연습용 주소예요.',
        },
        {
          type: 'story',
          title: '보물 발견!',
          art: { name: 'u3-treasure-map', opts: { found: true } },
          body: '<p><b>절대 경로</b>와 <b>상대 경로</b>로 같은 보물상자를 찾았어요. 이번에는 출발점을 바꿔서 길을 설명해 보세요.</p><p>유닛 4에서는 이 경로를 <b>터미널</b>에 직접 쳐서 움직여 볼 거예요.</p>',
          say: '경로의 첫 글자를 보고 출발점을 먼저 생각하세요.',
          mood: 'cheer',
        },
      ],
    },
  ],
}
