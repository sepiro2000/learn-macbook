// 유닛 2 파일과 폴더 · docs/CURRICULUM.md 참고
// 이 파일은 DOM 없이 node에서도 import 돼야 해요 (scripts/check-content.mjs). checks.js 말고는 import하지 마세요.
// 이 유닛 전용 그림은 site/js/art/u2.js 에 'u2-' 접두사로 등록해요.
import { ran, ranOk, lineIs, cwdIs, exists, missing, fileHas, stdoutHas, did, all, any, not } from '../checks.js'

// ── 이 유닛에서만 쓰는 작은 도우미 ──

/** 그림 파일(FsSpec) */
const IMG = (name) => `@art:${name}`
/** 소리 파일(FsSpec): 내용은 바이너리처럼 보여요 */
const SOUND = 'ID3'
/** 그 시각(아이의 시간대 기준)의 밀리초 — 정보 가져오기 창의 날짜로 보여요 */
const at = (y, m, d, hh = 12, mm = 0) => new Date(y, m - 1, d, hh, mm).getTime()
/** dir 폴더 안에서 이름이 test(문자열이면 그걸로 시작, 정규식이면 맞는지)인 항목이 하나라도 있는지.
 *  type: 'file' | 'dir'. 복사 방법이 여러 가지이거나, 띄어쓰기를 빼먹어도 봐줄 때 써요. */
const hasItemLike = (dir, test, type = 'file') => (ctx) => {
  const home = ctx.home ?? ctx.vfs?.home ?? ''
  const p = dir === '~' ? home : dir.replace(/^~\//, `${home}/`)
  if (!ctx.vfs?.exists(p, 'dir')) return false
  const ok = (name) => (test instanceof RegExp ? test.test(name.normalize('NFC')) : name.startsWith(test))
  return ctx.vfs.list(p).some((e) => e.type === type && ok(e.name))
}

const STD_FILES = 'CSTA 2017 1A-DA-05'
const STD_MANAGE = '2022 정보 [9정02-02]'
const STD_OS = '2022 정보 [9정01-01]'
const STD_PRIVACY = '2022 실과 [6실04-03]'

export default {
  id: 'files',
  no: 2,
  title: '파일과 폴더',
  subtitle: 'Finder로 파일을 만들고 정리하기',
  emoji: '📁',
  color: '#E19415',
  challenge: '과학 보고서와 사진이 뒤섞였어요. 다음 주에도 바로 찾을 수 있게 어떻게 정리할까요?',
  badge: { id: 'badge-files', name: '파일 정리 전문가', emoji: '📁', desc: '이제 파일과 폴더를 만들고, 옮기고, 정리할 수 있어요' },
  lessons: [
    // ───────────────────────────── 1. 파일과 폴더의 차이 ─────────────────────────────
    {
      id: 'files-1-what',
      title: '파일과 폴더의 차이',
      summary: '글과 사진을 파일로 저장하고 폴더로 나누는 이유를 알아봐요.',
      minutes: 6,
      standards: [STD_FILES],
      pair: false,
      steps: [
        {
          type: 'story',
          title: '과학 숙제 파일, 어디에 뒀더라?',
          art: { name: 'u2-basket-vs-rooms', opts: { mode: 'basket' } },
          body: '<p>숙제와 사진, 노래가 한 폴더에 섞여 있어요. 검색하고 싶지만 <b>파일 이름</b>이 기억나지 않아요. 다음에는 어떻게 정리하면 좋을까요?</p>',
          say: '다음 주에 다시 찾는다면 어떤 단서가 필요할까요?',
        },
        {
          type: 'story',
          title: '주제에 따라 나누기',
          art: 'u2-basket-vs-rooms',
          body: '<p>컴퓨터 속 글, 사진, 노래 하나하나를 <b>파일</b>이라고 해요. 파일을 나눠 담는 방은 <b>폴더</b>예요. 사진은 사진 폴더, 숙제는 숙제 폴더에 두면 하나하나 열어 보지 않아도 금방 찾아요.</p>',
        },
        {
          type: 'story',
          title: '파일은 종류가 많아요',
          art: {
            name: 'file-types',
            opts: { cols: 3, files: [{ name: '일기.txt' }, { name: '고양이.jpg' }, { name: '노래.mp3' }, { name: '영상.mp4' }, { name: '안내문.pdf' }, { name: 'Safari.app', app: 'safari', ko: '앱' }] },
          },
          body: '<p>글과 사진, 음악, 영상은 각각 파일로 저장할 수 있어요. 맥에서 쓰는 <b>앱</b>도 여러 파일을 한 묶음으로 담고 있어요.</p>',
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '다음 중 <b>파일이 아닌</b> 것은 무엇일까요?',
          choices: ['여행 사진.jpg', '좋아하는 노래.mp3', '맥북의 트랙패드', '받아쓰기.txt'],
          answer: 2,
          hint: '손으로 만질 수 있는 것이 하나 있어요.',
          explain: '트랙패드는 손으로 만지는 맥북의 <b>부품</b>이에요. 파일은 컴퓨터 안에 저장된 글·사진·노래 같은 정보 덩어리예요.',
        },
        {
          type: 'story',
          title: '홈 폴더는 우리 집 같은 곳',
          art: { name: 'folder-rooms', opts: { here: null } },
          body: '<p>맥 안에는 내 <b>계정 이름</b>이 붙은 <b>홈 폴더</b>가 있어요. 홈 폴더는 우리 집 같은 곳이에요.</p><p>그 안에 데스크탑, 문서, 사진 같은 방(폴더)이 있고, 방마다 물건(파일)이 들어 있어요.</p>',
          tip: '<b>계정</b>은 맥을 켜고 들어갈 때 고르는 \'나\'의 이름표예요. 홈 폴더는 Finder에서 집 모양 아이콘으로 보여요. 이 사이트의 연습장에서는 계정 이름을 <b>me</b>라고 할게요.',
        },
        {
          type: 'finder',
          title: 'Finder 연습장에 들어가 봐요',
          body: '<p>이건 연습용 <b>Finder</b>예요. Finder는 맥 속 폴더와 파일을 둘러보는 앱이에요. 폴더를 두 번 클릭하면 그 방 안으로 들어가요.</p>',
          say: '여기서 연습해도 내 맥의 파일은 바뀌지 않아요.',
          fs: 'home-basic',
          cwd: '~',
          tips: [['두 번 클릭', '폴더 안으로 들어가기 · 파일 열기'], ['esc · 빨간 버튼', '열린 창 닫기']],
          tipsFoot: '폴더는 방, 파일은 방 안의 물건이에요.',
          tasks: [
            {
              goal: '<b>데스크탑</b> 폴더를 두 번 클릭해서 열어 보세요',
              hint: ['파란 폴더 아이콘 중에 ‘데스크탑’을 찾아요', '같은 자리를 빠르게 두 번 톡톡 클릭해요'],
              check: cwdIs('~/Desktop'),
              solution: [{ op: 'open', path: '~/Desktop' }],
              praise: '데스크탑 방에 들어왔어요!',
            },
            {
              goal: '데스크탑 안의 <b>할일.txt</b> 파일을 두 번 클릭해서 열어 보세요',
              hint: ['종이 모양 아이콘이 파일이에요', '할일.txt를 두 번 클릭해요. 다 읽었으면 창을 닫아요'],
              check: did('open', { path: '~/Desktop/할일.txt' }),
              solution: [{ op: 'open', path: '~/Desktop/할일.txt' }],
              praise: '파일을 열면 안에 든 글이 보여요.',
            },
          ],
        },
        {
          type: 'sort',
          title: '물건을 알맞은 방에',
          body: '<p>파일을 알맞은 폴더로 옮겨 주세요. 끌어도 되고, 눌러서 골라도 돼요.</p>',
          buckets: [
            { id: 'photo', label: '사진', emoji: '🖼️' },
            { id: 'song', label: '노래', emoji: '🎵' },
            { id: 'text', label: '글', emoji: '📝' },
          ],
          items: [
            { label: '바다.jpg', emoji: '🏖️', bucket: 'photo' },
            { label: '동요.mp3', emoji: '🎶', bucket: 'song' },
            { label: '일기.txt', emoji: '📔', bucket: 'text' },
            { label: '강아지.png', emoji: '🐶', bucket: 'photo' },
            { label: '줄넘기노래.mp3', emoji: '🎧', bucket: 'song' },
            { label: '독후감.txt', emoji: '📝', bucket: 'text' },
          ],
          explain: '이름 끝의 <code>.jpg</code>, <code>.mp3</code>, <code>.txt</code>를 보면 무슨 파일인지 알 수 있어요. 다음 레슨에서 이 꼬리표를 자세히 알아봐요.',
        },
        {
          type: 'quiz',
          kind: 'ox',
          question: '<b>학교</b> 폴더 안에 과목별로 <b>국어</b>와 <b>과학</b> 폴더를 만들 수 있어요.',
          answer: true,
          hint: '학교 폴더 안에 국어와 과학 자료를 따로 모으려면 어떻게 하면 좋을까요?',
          explain: '폴더 안에 또 폴더를 넣을 수 있어요. 방 안에 서랍장이 있고, 서랍 안에 작은 상자가 있는 것과 같아요.',
        },
      ],
    },

    // ───────────────────────────── 2. 확장자 ─────────────────────────────
    {
      id: 'files-2-ext',
      title: '파일 이름과 확장자',
      summary: '파일 이름 끝에서 종류를 짐작하고 어떤 앱으로 열지 확인해요.',
      minutes: 7,
      standards: [STD_FILES, STD_MANAGE],
      pair: false,
      steps: [
        {
          type: 'story',
          title: '파일 이름의 꼬리표',
          art: { name: 'u2-name-parts', opts: { name: '고양이.jpg' } },
          body: '<p><code>고양이.jpg</code>에서 마지막 점 뒤의 <code>jpg</code>가 <b>확장자</b>예요. 사진과 같은 이미지 파일에 많이 써요.</p><p>확장자를 보면 파일의 종류를 짐작할 수 있어요.</p>',
          say: '이름 끝을 .txt로 바꿔도 사진이 글로 바뀌지는 않아요.',
        },
        {
          type: 'story',
          title: '자주 만나는 확장자',
          art: {
            name: 'file-types',
            opts: { files: [{ name: '숙제.txt' }, { name: '그림.png' }, { name: '여행.jpg' }, { name: '노래.mp3' }, { name: '영상.mp4' }, { name: '안내문.pdf' }, { name: '묶음.zip' }, { name: 'Safari.app', app: 'safari', ko: '앱' }] },
          },
          body: '<p><code>.txt</code>는 글, <code>.jpg</code>·<code>.png</code>는 그림, <code>.mp3</code>는 소리, <code>.mp4</code>는 영상, <code>.pdf</code>는 문서예요. <code>.zip</code>은 여러 파일을 꾹 눌러 담은 <b>압축 파일</b>이고, <code>.app</code>은 앱이에요.</p>',
        },
        {
          type: 'story',
          title: '파일을 열면 어떤 앱이 실행될까요?',
          art: 'u2-ext-apps',
          body: '<p>파일을 두 번 클릭하면 맥은 <b>파일 종류와 기본 앱 설정</b>에 따라 앱을 열어요. 보통 <code>.txt</code>는 <b>텍스트 편집기</b>, <code>.jpg</code>와 <code>.pdf</code>는 <b>미리보기</b>, <code>.html</code>은 웹 브라우저로 열려요.</p>',
          tip: '다른 앱을 설치했거나 설정을 바꿨다면 다른 앱이 열릴 수도 있어요.',
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '<code>고양이.txt</code>는 글로 쓴 관찰 기록이에요. 어떤 앱이 이 파일을 고쳐 쓰기에 가장 알맞을까요?',
          choices: ['미리보기 (사진 보는 앱)', 'Safari (웹 브라우저)', '음악 (노래 듣는 앱)', '텍스트 편집기 (글 쓰는 앱)'],
          answer: 3,
          hint: '점 뒤의 <code>txt</code>가 어떤 자료를 가리키는지 떠올려 봐요.',
          explain: '<code>.txt</code>는 보통 글만 담은 파일에 쓰는 확장자예요. 맥에서는 텍스트 편집기 같은 앱으로 글을 고칠 수 있어요.',
        },
        {
          type: 'sort',
          title: '확장자만 보고 나누기',
          body: '<p>이름에 속지 말고 <b>확장자</b>만 보고 나눠요!</p>',
          buckets: [
            { id: 'text', label: '글', emoji: '📝' },
            { id: 'image', label: '그림', emoji: '🖼️' },
            { id: 'sound', label: '소리', emoji: '🎵' },
            { id: 'video', label: '영상', emoji: '🎬' },
          ],
          items: [
            { label: '노래가사.txt', bucket: 'text' },
            { label: '고양이소리.mp3', bucket: 'sound' },
            { label: '영화포스터.png', bucket: 'image' },
            { label: '사진찍는법.txt', bucket: 'text' },
            { label: '바다영상.mp4', bucket: 'video' },
            { label: '영화음악.mp3', bucket: 'sound' },
            { label: '그림일기.jpg', bucket: 'image' },
            { label: '노래연습.mp4', bucket: 'video' },
          ],
          explain: '<code>노래가사.txt</code>에는 노래 가사가 글로 담겨 있어요. 파일 이름 끝의 확장자가 파일 종류를 짐작할 단서예요.',
        },
        {
          type: 'story',
          title: '확장자가 숨어 있어요',
          art: 'u2-hidden-ext',
          body: '<p>Finder는 일부 확장자를 <b>숨겨서</b> 보여 주기도 해요. <code>고양이.jpg</code>와 <code>고양이.txt</code>가 똑같이 ‘고양이’로 보여 헷갈릴 수 있어요. 연습 화면에서는 확장자를 모두 볼 수 있어요.</p>',
        },
        {
          type: 'real',
          title: '확장자 표시 설정 확인하기',
          art: 'u2-finder-settings',
          body: '<p>설정은 바꾸지 않아도 돼요. 다른 사람과 함께 쓰는 맥이라면 변경하기 전에 먼저 물어보세요.</p>',
          steps: [
            'Dock 맨 왼쪽의 웃는 얼굴 아이콘, <b>Finder</b>를 클릭해요.',
            '화면 맨 위 메뉴 막대에서 <b>Finder</b> &gt; <b>설정…</b>을 골라요. (<kbd>⌘</kbd> + <kbd>,</kbd>를 눌러도 돼요)',
            '설정 창 위쪽에서 <b>고급</b>을 클릭해요.',
            '<b>모든 파일 확장자 보기</b>가 켜져 있는지 확인해요.',
            '설정 창을 닫고 파일 하나를 선택해 <kbd>⌘</kbd> + <kbd>I</kbd>로 정보 창을 열어요. ‘이름 및 확장자’ 부분을 확인해요.',
          ],
          checklist: ['Finder 설정의 <b>고급</b>을 열었어요', '확장자 표시 설정을 확인했어요', '파일의 이름과 확장자를 확인했어요'],
          tip: 'macOS 버전마다 창 모양이 조금 다를 수 있어요.',
        },
        {
          type: 'quiz',
          kind: 'ox',
          question: '친구가 <code>발표.pdf</code>의 이름을 바꾸다가 <code>.pdf</code>까지 지웠어요. 확장자는 꾸밈일 뿐이라 지워도 아무 문제 없어요.',
          answer: false,
          hint: '맥은 파일 이름의 어느 부분을 보고 열 앱을 고를까요?',
          explain: '확장자를 지우면 맥이 어떤 앱으로 열어야 할지 헷갈릴 수 있어요. 이름을 바꿀 때는 <b>점 앞부분</b>만 바꿔요.',
        },
      ],
    },

    // ───────────────────────────── 3. 폴더는 방 ─────────────────────────────
    {
      id: 'files-3-folders',
      title: '폴더 안의 폴더',
      summary: '폴더 사이를 오가며 같은 이름을 쓸 수 있는 곳을 찾아요.',
      minutes: 7,
      standards: [STD_FILES, STD_MANAGE],
      pair: false,
      steps: [
        {
          type: 'story',
          title: '폴더는 무엇을 담을까요?',
          art: { name: 'folder-rooms', opts: { here: '문서' } },
          body: '<p><b>폴더</b>는 파일을 담는 방이에요. 방 이름만 봐도 무엇이 들었는지 짐작할 수 있죠. 깜빡이는 지금 <b>문서</b> 방 앞에 있어요.</p>',
        },
        {
          type: 'story',
          title: '방 안의 서랍, 서랍 안의 상자',
          art: 'u2-nesting',
          body: '<p>폴더 안에는 또 폴더를 넣을 수 있어요. <b>문서</b> 안에 <b>학교</b>, 그 안에 <b>6학년</b>, 그 안에 <b>과학</b>이 있어요. 이렇게 겹겹이 정리하면 파일이 많아도 길을 잃지 않아요.</p>',
          say: '학교 과제를 학년별로 모은 다음 과목별로 나눠 보세요.',
        },
        {
          type: 'finder',
          title: '폴더 열고 돌아오기',
          body: '<p>폴더를 두 번 클릭하면 안으로 들어가요. 창 왼쪽 위의 <b>‹</b> 버튼은 방금 있던 폴더로 돌아가는 <b>뒤로</b> 버튼이에요.</p>',
          fs: 'school',
          cwd: '~/Documents',
          tips: [['두 번 클릭', '폴더 안으로 들어가기'], ['‹ 버튼 · ⌘ [', '뒤로 (방금 있던 폴더)']],
          tipsFoot: '창 맨 위에 지금 있는 폴더 이름이 보여요.',
          tasks: [
            {
              goal: '<b>학교</b> 폴더를 열어요',
              hint: '학교 폴더를 두 번 클릭해요',
              check: cwdIs('~/Documents/학교'),
              solution: [{ op: 'open', path: '~/Documents/학교' }],
            },
            {
              goal: '<b>6학년</b> → <b>과학</b> 폴더까지 들어가요',
              hint: ['먼저 6학년 폴더를 두 번 클릭해요', '6학년 안에서 과학 폴더를 두 번 클릭해요'],
              check: cwdIs('~/Documents/학교/6학년/과학'),
              solution: [{ op: 'open', path: '~/Documents/학교/6학년' }, { op: 'open', path: '~/Documents/학교/6학년/과학' }],
              praise: '세 칸 안쪽까지 들어왔어요! 실험보고서가 보이죠?',
            },
            {
              goal: '<b>뒤로</b> 버튼(‹)을 눌러 <b>6학년</b> 폴더로 돌아가요',
              hint: ['창 왼쪽 위의 ‹ 모양 버튼이에요', '<kbd>⌘</kbd> + <kbd>[</kbd>를 눌러도 뒤로 가요'],
              check: cwdIs('~/Documents/학교/6학년'),
              solution: [{ op: 'back' }],
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'choice',
          art: {
            name: 'finder',
            opts: {
              path: ['Macintosh HD', '사용자', 'me', '문서', '학교', '6학년'],
              items: [{ name: '국어', kind: 'folder' }, { name: '수학', kind: 'folder' }, { name: '과학', kind: 'folder' }, { name: '사회', kind: 'folder' }, { name: '영어', kind: 'folder' }],
            },
          },
          question: '이 Finder 창은 지금 <b>어느 폴더 안</b>을 보여 주고 있을까요?',
          choices: ['문서', '학교', '6학년', '과학'],
          answer: 2,
          hint: '창 맨 위에 적힌 이름을 봐요.',
          explain: '창 맨 위의 이름이 지금 있는 폴더예요. 아래 줄의 문서 › 학교 › 6학년은 여기까지 들어온 길이에요. 과학은 6학년 안에 있는 폴더 중 하나예요.',
        },
        {
          type: 'story',
          title: '한 폴더에서 같은 이름을 쓸 수 있을까요?',
          art: { name: 'u2-same-name', opts: { mode: 'rule' } },
          body: '<p>한 폴더 안에 똑같은 이름을 두 개 둘 수는 없어요. 대신 <b>다른 폴더</b>라면 같은 이름도 괜찮아요. 국어 폴더의 숙제.txt와 수학 폴더의 숙제.txt는 서로 다른 파일이에요.</p>',
        },
        {
          type: 'quiz',
          kind: 'ox',
          question: '한 폴더 안에 <code>숙제.txt</code> 파일 두 개를 나란히 둘 수 있어요.',
          answer: false,
          hint: '주소와 이름이 완전히 같으면 둘 중 열고 싶은 파일을 어떻게 구별할까요?',
          explain: '한 폴더 안에서는 이름이 모두 달라야 해요. 맥은 이름으로 파일을 구별하거든요. 둘 다 두고 싶다면 하나를 <code>숙제2.txt</code>처럼 바꾸거나 다른 폴더에 넣어요.',
        },
        {
          type: 'quiz',
          kind: 'order',
          question: '<b>문서</b> 안에 학교 폴더가 있고, 그 안에 6학년 폴더가 있어요. 홈 폴더에서 출발해 <b>6학년</b>까지 차례로 열어 보세요.',
          choices: ['학교', '6학년', '문서'],
          answer: [2, 0, 1],
          hint: '가장 큰 방부터 열어요.',
          explain: '홈 → <b>문서</b> → <b>학교</b> → <b>6학년</b>. 큰 방에서 작은 방으로 차례차례 들어가요.',
        },
      ],
    },

    // ───────────────────────────── 4. Finder 탐험 ─────────────────────────────
    {
      id: 'files-4-finder',
      title: 'Finder 탐험',
      summary: '사이드바와 경로 막대로 폴더 사이를 이동해요.',
      minutes: 7,
      standards: [STD_OS, STD_FILES],
      pair: false,
      steps: [
        {
          type: 'story',
          title: 'Finder는 파일 탐험 앱',
          art: 'u2-finder-parts',
          body: '<p><b>Finder</b>는 맥 속 폴더와 파일을 둘러보는 앱이에요. Dock 맨 왼쪽의 <b>웃는 얼굴</b> 아이콘을 클릭하면 열려요. 창은 크게 다섯 부분으로 나뉘어요.</p>',
          say: '창 왼쪽에서 자주 쓰는 폴더를 찾아보세요.',
        },
        {
          type: 'story',
          title: '사이드바로 빠르게 이동하기',
          art: { name: 'u2-finder-parts', opts: { highlight: 'sidebar' } },
          body: '<p>창 왼쪽의 <b>사이드바</b>에는 데스크탑, 문서, 다운로드처럼 자주 가는 폴더가 있어요. 한 번만 클릭하면 그 방으로 바로 가요.</p>',
          tip: '맥 안의 진짜 폴더 이름은 영어(Desktop, Documents, Downloads)지만, Finder는 한국어로 보여 줘요.',
        },
        {
          type: 'story',
          title: '경로 막대에서 위치 확인하기',
          art: { name: 'u2-finder-parts', opts: { highlight: 'pathbar' } },
          body: '<p>창 아래의 <b>경로 막대</b>는 지금 폴더까지 오는 길을 보여 줘요. 안 보이면 메뉴 막대에서 <b>보기 &gt; 경로 막대 보기</b>를 골라요(<kbd>option</kbd> + <kbd>⌘</kbd> + <kbd>P</kbd>). 경로 막대의 폴더 이름을 두 번 클릭하면 그 폴더로 가요.</p>',
          tip: '<kbd>⌘</kbd> + <kbd>↑</kbd>를 누르면 한 칸 바깥 폴더(<b>상위 폴더</b>)로 나가요.',
        },
        {
          type: 'finder',
          title: '사이드바로 순간이동',
          body: '<p>사이드바와 경로 막대를 써서 여기저기 다녀 봐요. 사이드바는 <b>한 번</b> 클릭, 창 안의 폴더는 <b>두 번</b> 클릭이에요.</p>',
          fs: 'home-basic',
          cwd: '~/Documents',
          tips: [['사이드바', '한 번 클릭 = 그 폴더로'], ['두 번 클릭', '폴더 안으로 · 파일 열기'], ['⌘ ↑', '상위 폴더 (한 칸 바깥)'], ['경로 막대', '지나온 폴더로 돌아가기']],
          tipsFoot: '진짜 맥에서는 경로 막대의 폴더 이름을 두 번 클릭해요.',
          tasks: [
            {
              goal: '사이드바에서 <b>다운로드</b>를 클릭해 가 보세요',
              hint: ['창 왼쪽 목록을 봐요', '화살표가 아래를 가리키는 다운로드를 한 번 클릭해요'],
              check: cwdIs('~/Downloads'),
              solution: [{ op: 'open', path: '~/Downloads', via: 'sidebar' }],
            },
            {
              goal: '<kbd>⌘</kbd> + <kbd>↑</kbd>를 누르거나 경로 막대의 <b>me</b>(집 모양)를 눌러 <b>홈 폴더</b>로 나가요',
              hint: ['다운로드 바로 바깥이 홈 폴더예요', '창 아래 경로 막대에서 집 모양 me를 클릭해도 돼요'],
              check: cwdIs('~'),
              solution: [{ op: 'up' }],
              praise: '홈 폴더에는 데스크탑, 문서, 사진 같은 방이 다 모여 있어요.',
            },
            {
              goal: '홈 폴더에서 <b>사진</b> 폴더를 열고, <b>바다.jpg</b>를 두 번 클릭해 봐요',
              hint: ['사진 폴더는 사이드바에 없어요. 창 안에서 찾아 두 번 클릭해요', '사진 폴더 안의 바다.jpg를 두 번 클릭해요'],
              check: did('open', { path: '~/Pictures/바다.jpg' }),
              solution: [{ op: 'open', path: '~/Pictures' }, { op: 'open', path: '~/Pictures/바다.jpg' }],
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'choice',
          art: { name: 'finder', opts: { path: ['Macintosh HD', '사용자', 'me', '다운로드'], items: [{ name: '겨울방학-안내.pdf' }] } },
          question: '지금 <b>다운로드</b> 폴더를 보고 있어요. <kbd>⌘</kbd> + <kbd>↑</kbd>를 누르면 어디로 갈까요?',
          choices: ['홈 폴더 (me)', 'Macintosh HD', '데스크탑', '아무 일도 안 일어나요'],
          answer: 0,
          hint: '경로 막대에서 다운로드 바로 앞 칸을 봐요.',
          explain: '<kbd>⌘</kbd> + <kbd>↑</kbd>는 <b>한 칸 바깥</b>(상위 폴더)으로 나가요. 경로 막대에서 다운로드 바로 앞 칸이 me, 곧 홈 폴더예요.',
        },
        {
          type: 'quiz',
          kind: 'input',
          question: '맥 안에서 진짜 이름이 <code>Documents</code>인 폴더를, Finder 사이드바는 한국어로 뭐라고 보여 줄까요?',
          answer: ['문서', '문서 폴더'],
          placeholder: '한글로 써요',
          hint: '숙제나 글을 모아 두는 방이에요. 두 글자!',
          explain: '맞아요, <b>문서</b>예요. <code>Desktop</code>은 데스크탑, <code>Downloads</code>는 다운로드로 보여요.',
        },
        {
          type: 'quiz',
          kind: 'ox',
          question: 'Finder 사이드바의 <b>데스크탑</b> 폴더를 열면, 맥 화면 배경 위에 놓여 있는 파일들이 똑같이 보여요.',
          answer: true,
          hint: '배경 위에 있는 파일을 Finder에서도 찾을 수 있었나요?',
          explain: '<b>데스크탑</b> 폴더가 바로 화면 배경에 보이는 그 자리예요. 한쪽에서 파일을 지우면 다른 쪽에서도 사라져요.',
        },
      ],
    },

    // ───────────────────────────── 5. 만들고 이름 짓기 ─────────────────────────────
    {
      id: 'files-5-make',
      title: '폴더 만들고 이름 바꾸기',
      summary: '폴더를 만들고 나중에도 알아보기 쉽게 이름을 지어요.',
      minutes: 7,
      standards: [STD_FILES, STD_MANAGE],
      pair: false,
      steps: [
        {
          type: 'story',
          title: '새로운 폴더 만들기',
          art: { name: 'combo', opts: { keys: ['⇧', '⌘', 'N'], caption: '새로운 폴더', sub: '메뉴 막대: 파일 > 새로운 폴더' } },
          body: '<p>진짜 맥 Finder에서는 메뉴 막대의 <b>파일 &gt; 새로운 폴더</b>나 <kbd>⇧</kbd> + <kbd>⌘</kbd> + <kbd>N</kbd>으로 폴더를 만들어요. 새 폴더는 <b>무제 폴더</b>라는 이름으로 생기고, 바로 이름을 지을 수 있어요.</p>',
          tip: '이 연습장은 웹 브라우저 안에 있어서 ⇧⌘N을 브라우저가 먼저 가져가요. 연습장에서는 <b>새로운 폴더</b> 버튼을 눌러요.',
          say: '‘무제’는 아직 제목이 없다는 뜻이에요. 어떤 폴더인지 알 수 있게 이름을 붙여 보세요.',
        },
        {
          type: 'story',
          title: '이름 바꾸기는 return',
          art: 'u2-rename',
          body: '<p>파일을 한 번 클릭하고 <kbd>return</kbd>을 누르면 이름을 바꿀 수 있어요. <b>확장자를 그대로 두고</b> 앞부분을 고친 다음 <kbd>return</kbd>으로 확정해요.</p>',
        },
        {
          type: 'finder',
          title: '만들고, 이름 짓고',
          body: '<p>데스크탑을 정리하기 좋게 만들어 봐요. 이름을 다 쓴 다음에는 꼭 <kbd>return</kbd>을 눌러요.</p>',
          fs: {
            'Desktop/': {
              'ㅁㄴㅇㄹ.txt': '화산이 터지면 용암, 화산재, 가스가 나온다.\n다음 주 과학 발표 때 쓸 메모!\n',
              '무제 폴더/': {
                '눈사람.jpg': IMG('photo-mountain'),
                '썰매.jpg': IMG('photo-sea'),
              },
            },
          },
          cwd: '~/Desktop',
          tips: [['새로운 폴더 버튼', '새 폴더 (진짜 맥은 ⇧ ⌘ N)'], ['클릭 → return', '이름 바꾸기'], ['return', '새 이름 확정'], ['esc', '이름 바꾸기 취소']],
          tipsFoot: '이름 칸이 열리면 확장자(.txt)는 그대로 두고 앞부분만 바꿔요.',
          tasks: [
            {
              goal: '<b>새로운 폴더</b> 버튼으로 폴더를 만들고, 이름을 <b>과학 발표</b>로 지어요',
              hint: ['도구 막대의 ‘새로운 폴더’ 버튼을 눌러요', '이름 칸이 열리면 과학 발표라고 쓰고 <kbd>return</kbd>을 눌러요'],
              // 띄어쓰기를 빼먹은 '과학발표'도 괜찮아요
              check: hasItemLike('~/Desktop', /^과학 ?발표$/, 'dir'),
              solution: [{ op: 'newFolder', in: '~/Desktop', name: '과학 발표' }],
              praise: '새 방이 생겼어요!',
            },
            {
              goal: '<b>ㅁㄴㅇㄹ.txt</b>는 이름만 봐서는 뭔지 몰라요. 이름을 <b>화산 메모.txt</b>로 바꿔요',
              hint: ['파일을 한 번 클릭하고 <kbd>return</kbd>을 눌러요', '‘.txt’는 그대로 두고 앞부분만 화산 메모로 바꿔요'],
              check: hasItemLike('~/Desktop', /^화산 ?메모\.txt$/),
              solution: [{ op: 'rename', path: '~/Desktop/ㅁㄴㅇㄹ.txt', to: '화산 메모.txt' }],
            },
            {
              goal: '<b>무제 폴더</b> 안에는 겨울방학 사진이 들어 있어요. 폴더 이름을 <b>겨울방학 사진</b>으로 바꿔요',
              hint: ['무제 폴더를 한 번만 클릭해서 골라요', '<kbd>return</kbd>을 누르고 겨울방학 사진이라고 쓴 다음 다시 <kbd>return</kbd>'],
              check: all(hasItemLike('~/Desktop', /^겨울 ?방학 ?사진$/, 'dir'), missing('~/Desktop/무제 폴더')),
              solution: [{ op: 'rename', path: '~/Desktop/무제 폴더', to: '겨울방학 사진' }],
              praise: '이제 폴더만 봐도 뭐가 들었는지 알겠어요.',
            },
          ],
        },
        {
          type: 'story',
          title: '좋은 이름은 열어 보지 않아도 알아요',
          art: 'u2-good-names',
          body: '<p>좋은 이름은 <b>무엇이 들었는지</b> 바로 알려 줘요. 이름 앞에 <code>2026-12</code>처럼 날짜를 붙이면 이름순으로 볼 때 날짜 순서대로 줄을 서요. ㅁㄴㅇㄹ나 무제 폴더 3 같은 이름은 일주일만 지나도 뭐였는지 까먹어요.</p>',
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '여름에 바다로 놀러 가서 찍은 사진들을 한 폴더에 모았어요. 가장 좋은 폴더 이름은?',
          choices: ['무제 폴더', '사진', 'ㅋㅋㅋ', '2026-08 바다 여행 사진'],
          answer: 3,
          hint: '내년 여름에 다시 찾아볼 때도 언제 어디서 찍었는지 알 수 있는 이름을 골라요.',
          explain: '<b>언제</b>, <b>무엇</b>인지 이름에 다 들어 있어요. ‘사진’만으로는 어떤 사진인지 알 수 없어요.',
        },
        {
          type: 'quiz',
          kind: 'order',
          question: '진짜 맥에서 새 폴더를 만들어 이름을 짓는 순서예요. 차례대로 골라 보세요.',
          choices: ['새 이름을 써요', '메뉴 막대에서 파일 &gt; 새로운 폴더를 골라요', '<kbd>return</kbd>을 눌러 확정해요', '‘무제 폴더’가 생기고 이름 칸이 열려요'],
          answer: [1, 3, 0, 2],
          hint: '폴더가 먼저 생겨야 이름을 쓸 수 있어요.',
          explain: '새로운 폴더 → 무제 폴더가 생겨요 → 새 이름 쓰기 → <kbd>return</kbd>. 마지막 return을 잊지 마요!',
        },
        {
          type: 'quiz',
          kind: 'ox',
          question: 'Finder에서 파일을 한 번 클릭해 고른 다음 <kbd>return</kbd>을 누르면 이름을 고칠 수 있어요.',
          answer: true,
          hint: '파일 이름에 색이 칠해지고 글자를 고칠 수 있을 때를 떠올려 봐요.',
          explain: 'Finder에서 <kbd>return</kbd>을 누르면 <b>이름 변경</b>을 시작해요. 두 번 클릭하면 파일을 열 수 있어요.',
        },
      ],
    },

    // ───────────────────────────── 6. 옮기기와 복사하기 ─────────────────────────────
    {
      id: 'files-6-move',
      title: '옮기기와 복사하기',
      summary: '파일을 직접 옮겨 보고, 복사했을 때와 비교해요.',
      minutes: 8,
      standards: [STD_FILES, STD_MANAGE],
      pair: false,
      steps: [
        {
          type: 'story',
          title: '파일을 끌어서 옮기기',
          art: { name: 'u2-move-vs-copy', opts: { mode: 'move' } },
          body: '<p><b>같은 디스크 안에서</b> 파일을 다른 폴더 위로 끌어다 놓으면 보통 그 폴더로 <b>이동</b>해요. 원래 자리에서는 사라지고 파일은 하나만 남아요.</p>',
          tip: 'USB 메모리 같은 다른 저장 장치로 끌어다 놓으면 옮겨지지 않고 복사돼요.',
        },
        {
          type: 'story',
          title: '복사하면 하나 더 생겨요',
          art: { name: 'u2-move-vs-copy', opts: { mode: 'copy' } },
          body: '<p><kbd>option</kbd> 키를 누른 채 끌어다 놓으면 <b>복사</b>돼요. 또는 파일을 고르고 <b>파일 &gt; 복제</b>(<kbd>⌘</kbd> + <kbd>D</kbd>)를 하면 같은 폴더에 <b>‘복사본’</b>이 생겨요.</p>',
          say: '원본이 그대로 있는지 확인하면 이동과 복사를 구별할 수 있어요.',
        },
        {
          type: 'finder',
          title: '원본과 사본 비교하기',
          body: '<p>끌기가 어려우면 파일을 고르고 도구 막대의 <b>이동</b> 버튼을 눌러도 돼요.</p>',
          fs: {
            'Desktop/': {
              '숙제/': {},
              '백업/': {},
              '독서록.txt': '책 제목: 어린 왕자\n기억에 남는 말: 가장 중요한 것은 눈에 보이지 않아.\n',
              '일기.txt': '12월 13일 맑음\n파일과 폴더를 정리하는 법을 배웠다.\n',
            },
          },
          cwd: '~/Desktop',
          tools: ['duplicate'],
          tips: [['끌어다 놓기', '옮기기'], ['option + 끌기', '복사하기'], ['⌘ D', '복제 (같은 폴더에)'], ['두 번 클릭', '열기']],
          tipsFoot: 'option 키를 누른 채 끌면 초록색 + 표시가 보여요. 그게 복사 표시예요.',
          tasks: [
            {
              goal: '<b>독서록.txt</b>를 끌어다 <b>숙제</b> 폴더 위에 놓아서 옮겨요',
              hint: ['파일을 꾹 누른 채 숙제 폴더 위까지 끌고 가서 손을 떼요', '끌기가 어려우면 파일을 고르고 ‘이동’ 버튼 → 숙제를 골라요'],
              check: all(exists('~/Desktop/숙제/독서록.txt', 'file'), missing('~/Desktop/독서록.txt')),
              solution: [{ op: 'move', path: '~/Desktop/독서록.txt', to: '~/Desktop/숙제' }],
              praise: '데스크탑에서는 사라지고 숙제 폴더로 이사했어요.',
            },
            {
              goal: '<b>일기.txt</b>를 한 번 클릭해 고르고 <b>복제</b>(<kbd>⌘</kbd> + <kbd>D</kbd>)해요',
              hint: ['일기.txt를 한 번 클릭해요', '<kbd>⌘</kbd> + <kbd>D</kbd>를 누르거나 ‘복제’ 버튼을 눌러요'],
              check: exists('~/Desktop/일기 복사본.txt', 'file'),
              solution: [{ op: 'duplicate', path: '~/Desktop/일기.txt' }],
              praise: '‘일기 복사본.txt’가 생겼어요!',
            },
            {
              goal: '이제 <b>백업</b> 폴더 안에도 일기를 하나 넣어 둬요. 원래 <b>일기.txt</b>는 데스크탑에 그대로 있어야 해요',
              hint: ['방금 만든 ‘일기 복사본.txt’를 백업 폴더로 옮기면 돼요', '<kbd>option</kbd> 키를 누른 채 일기.txt를 백업 폴더로 끌어도 돼요'],
              check: all(hasItemLike('~/Desktop/백업', '일기'), exists('~/Desktop/일기.txt', 'file')),
              solution: [{ op: 'move', path: '~/Desktop/일기 복사본.txt', to: '~/Desktop/백업' }],
              praise: '이제 데스크탑 일기가 망가져도 백업이 있어요!',
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '같은 디스크 안에서 데스크탑의 <code>숙제.txt</code>를 <b>학교</b> 폴더로 그냥 끌어다 놓았어요. 이제 어디에 있을까요?',
          choices: ['데스크탑에만 있어요', '학교 폴더에만 있어요', '데스크탑과 학교 폴더 둘 다 있어요', '어디에도 없어요'],
          answer: 1,
          hint: '두 곳에 모두 남기려면 끌어다 놓을 때 어떤 키를 함께 눌러야 했나요?',
          explain: '같은 디스크 안에서 그냥 끌어다 놓으면 보통 <b>이동</b>해요. 다른 디스크로 끌면 보통 복사돼요.',
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '같은 디스크 안에서 <kbd>option</kbd> 키를 누른 채 데스크탑의 <code>숙제.txt</code>를 학교 폴더로 끌어다 놓았어요. 어떻게 될까요?',
          choices: ['데스크탑에만 있어요', '학교 폴더에만 있어요', '데스크탑과 학교 폴더 둘 다 있어요', '이름만 바뀌어요'],
          answer: 2,
          hint: 'option 키는 복사 키예요.',
          explain: 'option 키를 누르고 끌면 <b>복사</b>예요. 끄는 동안 초록색 + 표시가 보여요. 원래 파일은 그대로 있고 학교 폴더에 하나 더 생겨요.',
        },
        {
          type: 'story',
          title: '이름이 같아도 다른 파일',
          art: { name: 'u2-same-name', opts: { mode: 'twins' } },
          body: '<p>파일을 복사하고 나면 원본과 복사본은 <b>별개의 파일</b>이에요. 하나를 고쳐도 다른 하나는 그대로예요.</p><p>같은 디스크에만 두면 기기를 잃어버렸을 때 둘 다 잃을 수 있어요. 중요한 파일은 보호자와 다른 저장 장치에도 <b>백업</b>해 두세요.</p>',
        },
        {
          type: 'quiz',
          kind: 'ox',
          question: '데스크탑의 <code>일기.txt</code>를 고쳐 쓰면, 백업 폴더에 복사해 둔 <code>일기.txt</code>도 저절로 똑같이 바뀌어요.',
          answer: false,
          hint: '종이에 쓴 일기를 복사한 뒤 원본에만 한 줄을 더 쓰면 복사한 종이는 어떻게 될까요?',
          explain: '복사본은 이름만 같은 <b>다른 파일</b>이에요. 한쪽을 고쳐도 다른 쪽은 그대로라서, 백업이 고치기 전 모습을 지켜 줘요.',
        },
      ],
    },

    // ───────────────────────────── 7. 휴지통 ─────────────────────────────
    {
      id: 'files-7-trash',
      title: '휴지통',
      summary: '지운 파일을 되돌리고 휴지통을 비우기 전에 확인해요.',
      minutes: 7,
      standards: [STD_FILES],
      pair: false,
      steps: [
        {
          type: 'story',
          title: '휴지통은 한 번 더 기회',
          art: 'u2-trash-cycle',
          body: '<p>필요 없는 파일은 <b>휴지통</b>에 버려요. 휴지통은 Dock 오른쪽 끝에 있어요. 휴지통에 든 파일은 아직 맥 안에 있어서 <b>다시 꺼낼 수</b> 있어요.</p>',
          say: '휴지통은 진짜 쓰레기통처럼 비우기 전까지는 다시 꺼낼 수 있어요.',
          tip: '설정에 따라 휴지통에 30일 넘게 있던 파일은 저절로 지워질 수도 있어요. 휴지통은 보관함이 아니에요!',
        },
        {
          type: 'story',
          title: '버리기, 되돌리기, 비우기',
          art: { name: 'u2-trash-cycle', opts: { highlight: 'empty' } },
          body: '<p>파일을 고르고 <kbd>⌘</kbd> + <kbd>delete</kbd>를 누르면 <b>휴지통으로 이동</b>해요. 휴지통에서 그 파일을 고르고 <b>되돌려 놓기</b>를 하면 원래 자리로 돌아가요. <b>휴지통을 비우면</b> 이 방법으로 복구할 수 없어요.</p>',
          tip: '진짜 맥에서는 휴지통 안의 파일을 보조 클릭(두 손가락 클릭)해도 ‘되돌려 놓기’가 보여요.',
        },
        {
          type: 'finder',
          title: '버렸다가 되찾기',
          body: '<p>이 연습장에서는 사이드바 아래쪽에 <b>휴지통</b>이 있어요. 휴지통을 열면 도구 막대에 <b>되돌려 놓기</b>와 <b>비우기</b> 버튼이 생겨요. 진짜 맥에서는 Dock의 휴지통을 클릭해서 열어요.</p>',
          fs: {
            'Desktop/': {
              '낙서.txt': '빙글빙글 아무렇게나 쓴 낙서\n…\n맨 아래: 내일 준비물은 리코더!\n',
              '연습.png': IMG('photo-robot'),
              '독후감.txt': '「어린 왕자」를 읽고\n어른들은 숫자를 좋아한다는 말이 재미있었다.\n',
            },
          },
          cwd: '~/Desktop',
          tips: [['⌘ delete', '휴지통으로 이동'], ['되돌려 놓기', '휴지통에서 원래 자리로'], ['비우기', '되돌리기 불가'], ['두 번 클릭', '열기']],
          tipsFoot: '휴지통은 연습장에선 사이드바 맨 아래, 진짜 맥에선 Dock 오른쪽 끝에 있어요.',
          tasks: [
            {
              goal: '<b>낙서.txt</b>를 고르고 <kbd>⌘</kbd> + <kbd>delete</kbd>로 휴지통에 버려요',
              hint: ['낙서.txt를 한 번 클릭해요', '<kbd>⌘</kbd> + <kbd>delete</kbd>를 누르거나 ‘휴지통으로’ 버튼을 눌러요'],
              check: all(missing('~/Desktop/낙서.txt'), exists('~/.Trash/낙서.txt')),
              solution: [{ op: 'trash', path: '~/Desktop/낙서.txt' }],
            },
            {
              goal: '앗, 낙서 맨 아래에 내일 준비물이 적혀 있었대요! 사이드바에서 <b>휴지통</b>을 열어요',
              hint: '사이드바 아래쪽 ‘위치’에 휴지통이 있어요. 한 번 클릭해요',
              check: cwdIs('~/.Trash'),
              solution: [{ op: 'open', path: '~/.Trash', via: 'sidebar' }],
            },
            {
              goal: '<b>낙서.txt</b>를 고르고 <b>되돌려 놓기</b>를 눌러 데스크탑으로 돌려보내요',
              hint: ['휴지통 안의 낙서.txt를 한 번 클릭해요', '도구 막대의 ‘되돌려 놓기’ 버튼을 눌러요'],
              check: exists('~/Desktop/낙서.txt', 'file'),
              solution: [{ op: 'putBack', path: '~/.Trash/낙서.txt' }],
              praise: '휴, 되찾았어요! 비우기 전이라서 가능했어요.',
            },
            {
              goal: '이번엔 정말 필요 없는 <b>연습.png</b>를 휴지통에 넣고, <b>휴지통 비우기</b>까지 해요',
              hint: ['사이드바에서 데스크탑으로 가서 연습.png를 휴지통에 넣어요', '휴지통을 열고 ‘비우기’ 버튼을 눌러요'],
              check: all(did('emptyTrash'), missing('~/Desktop/연습.png'), missing('~/.Trash/연습.png')),
              solution: [{ op: 'trash', path: '~/Desktop/연습.png' }, { op: 'emptyTrash' }],
              praise: '이제 연습.png를 휴지통에서 되찾을 수 없어요.',
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: 'Finder에서 내 맥의 데스크탑에 있는 파일을 골라 <kbd>⌘</kbd> + <kbd>delete</kbd>를 누르면 어디로 갈까요?',
          choices: ['그 자리에서 영원히 사라져요', '인터넷', '다운로드 폴더', '휴지통'],
          answer: 3,
          hint: '실수로 버린 파일을 다시 찾으려면 Dock에서 무엇을 열어야 할까요?',
          explain: '먼저 <b>휴지통</b>으로 가요. 휴지통을 비우기 전까지는 되돌려 놓을 수 있어요.',
        },
        {
          type: 'quiz',
          kind: 'order',
          question: '실수로 버린 사진을 되찾는 순서예요. 차례대로 골라 보세요.',
          choices: ['되돌려 놓기를 골라요', 'Dock의 휴지통을 클릭해 열어요', '휴지통 안에서 그 사진을 찾아 클릭해요'],
          answer: [1, 2, 0],
          hint: '먼저 버린 사진이 있는 곳을 열고, 되찾을 사진을 지정해야 해요.',
          explain: '휴지통 열기 → 사진 고르기 → <b>되돌려 놓기</b>. 그러면 버리기 전 자리로 돌아가요.',
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '하은이는 실수로 버린 사진을 되찾으려고 아래 순서대로 했어요. <b>어느 단계</b>가 잘못됐을까요?',
          choices: ['① 휴지통 비우기를 눌렀어요', '② 휴지통을 열었어요', '③ 되돌려 놓기를 찾았어요', '잘못한 게 없어요'],
          fixedOrder: true,
          answer: 0,
          hint: '되돌릴 수 없게 만드는 단계가 하나 있어요.',
          explain: '휴지통을 <b>비우면</b> ‘되돌려 놓기’를 쓸 수 없어요. 실제 맥의 휴지통은 함께 쓰는 사람과 확인한 뒤 비우세요.',
        },
      ],
    },

    // ───────────────────────────── 8. 파일의 정보 ─────────────────────────────
    {
      id: 'files-8-info',
      title: '파일의 정보, 메타데이터',
      summary: '파일 크기와 위치를 보고 사진에 담긴 정보도 확인해요.',
      minutes: 8,
      standards: [STD_FILES, STD_MANAGE, STD_PRIVACY],
      pair: false,
      steps: [
        {
          type: 'story',
          title: '열지 않고 살짝 보기',
          art: { name: 'combo', opts: { keys: ['space'], caption: '훑어보기', sub: '파일을 고르고 스페이스 바 · 한 번 더 누르면 닫혀요' } },
          body: '<p>파일을 한 번 클릭해 고르고 <kbd>스페이스 바</kbd>를 누르면 <b>훑어보기</b> 창이 떠요. 앱을 열지 않고도 사진이나 글을 빠르게 볼 수 있어요. 스페이스 바를 한 번 더 누르면 닫혀요.</p>',
          say: '사진을 찍은 날짜를 알면 같은 날 찍은 사진을 찾기 쉬워요.',
        },
        {
          type: 'story',
          title: '파일의 성분표, 정보 가져오기',
          art: 'u2-get-info',
          body: '<p>파일을 고르고 <kbd>⌘</kbd> + <kbd>I</kbd>(파일 &gt; 정보 가져오기)를 누르면 <b>종류, 크기, 위치, 날짜</b>가 나와요. 이렇게 파일 내용이 아니라 <b>파일에 대한 정보</b>를 <b>메타데이터</b>라고 해요. 과자 봉지 뒤의 성분표가 과자에 대해 알려 주는 것처럼요!</p>',
        },
        {
          type: 'finder',
          title: '가장 오래된 사진 찾기',
          body: '<p>도구 막대에 <b>훑어보기</b>와 <b>정보</b> 버튼이 생겼어요. 정보 창은 <b>닫기</b>나 <kbd>esc</kbd>로 닫아요.</p>',
          fs: {
            'Desktop/': {
              '추억/': {},
              '바다.jpg': { content: IMG('photo-sea'), mtime: at(2026, 8, 2, 14, 30) },
              '케이크.jpg': { content: IMG('photo-cake'), mtime: at(2025, 12, 25, 10, 5) },
              '산.jpg': { content: IMG('photo-mountain'), mtime: at(2026, 10, 9, 11, 40) },
            },
          },
          cwd: '~/Desktop',
          tools: ['quicklook', 'info'],
          tips: [['스페이스 바', '훑어보기 (다시 누르면 닫혀요)'], ['⌘ I', '정보 가져오기'], ['esc', '정보 창 닫기'], ['끌어다 놓기', '옮기기']],
          tipsFoot: '정보 창의 생성일을 비교해 봐요.',
          tasks: [
            {
              goal: '<b>바다.jpg</b>를 한 번 클릭하고 <kbd>스페이스 바</kbd>로 훑어봐요',
              hint: ['바다.jpg를 한 번만 클릭해요', '<kbd>스페이스 바</kbd>를 누르거나 ‘훑어보기’ 버튼을 눌러요. 닫을 때도 스페이스 바!'],
              check: did('quicklook', { path: '~/Desktop/바다.jpg' }),
              solution: [{ op: 'quicklook', path: '~/Desktop/바다.jpg' }],
            },
            {
              goal: '사진 세 장 중 <b>가장 오래전에</b> 만든 사진을 찾아 <b>추억</b> 폴더로 옮겨요. 사진마다 <kbd>⌘</kbd> + <kbd>I</kbd>로 <b>생성일</b>을 확인해요',
              hint: ['사진을 하나 고르고 <kbd>⌘</kbd> + <kbd>I</kbd>를 눌러 생성일을 봐요', '연도가 가장 작은 사진이 가장 오래된 사진이에요', '케이크.jpg가 2025년이에요. 추억 폴더로 끌어다 놓아요'],
              check: all(exists('~/Desktop/추억/케이크.jpg', 'file'), exists('~/Desktop/바다.jpg'), exists('~/Desktop/산.jpg')),
              solution: [{ op: 'move', path: '~/Desktop/케이크.jpg', to: '~/Desktop/추억' }],
              praise: '메타데이터를 읽고 찾아냈어요!',
            },
          ],
        },
        {
          type: 'quiz',
          kind: 'choice',
          art: {
            name: 'u2-get-info',
            opts: { name: '발표.pdf', kind: 'PDF 문서', size: '1.2MB', where: 'Macintosh HD › 사용자 › me › 문서 › 학교', created: '2026년 11월 3일 화요일 오후 7:10', say: false },
          },
          question: '이 정보 창을 보고 답해요. <code>발표.pdf</code>는 <b>어느 폴더 안</b>에 있을까요?',
          choices: ['문서', '학교', '사용자', '데스크탑'],
          answer: 1,
          hint: '‘위치’ 줄의 맨 끝을 봐요.',
          explain: '<b>위치</b> 줄의 마지막 칸이 파일이 들어 있는 폴더예요. 문서 › 학교 순서니까 학교 폴더 안이에요.',
        },
        {
          type: 'story',
          title: '사진 속 숨은 정보',
          art: 'u2-photo-meta',
          body: '<p>사진 파일에는 찍은 날짜, 찍은 기기, 때로는 <b>찍은 장소</b>까지 메타데이터로 들어 있을 수 있어요. 그래서 집 근처에서 찍은 사진을 인터넷에 올리면 사는 곳이 알려질 수도 있어요. 사진을 보내거나 올리기 전에는 <b>보호자와 먼저</b> 이야기해요.</p>',
          say: '사진을 받은 친구가 어디까지 알 수 있을까요?',
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '집 앞에서 찍은 사진을 모르는 사람도 많이 보는 인터넷 게시판에 올리고 싶어요. 어떻게 할까요?',
          choices: ['사진일 뿐이니까 바로 올려요', '파일 이름만 바꾸고 올려요', '정보 창을 한 번 보고 혼자 올려요', '올리기 전에 보호자에게 먼저 물어봐요'],
          answer: 3,
          hint: '사진에 집 근처 풍경이나 촬영 위치가 남아 있을 수 있어요. 누가 함께 확인해 줄 수 있을까요?',
          explain: '파일 이름을 바꿔도 사진 속 <b>메타데이터</b>는 그대로일 수 있어요. 사진에 보이는 풍경이나 교복도 단서가 되니까, 올리기 전에 보호자와 함께 확인해요.',
        },
        {
          type: 'story',
          title: '폴더 꾸미기',
          art: 'u2-folder-custom',
          body: '<p>macOS 26부터는 폴더를 보조 클릭(두 손가락 클릭)하고 <b>폴더 사용자화</b>를 고르면 색, 기호, 이모지로 꾸밀 수 있어요. 메뉴가 안 보이면 맥 버전이 달라서 그래요. 꾸미지 않아도 좋은 이름만으로 충분해요!</p>',
        },
      ],
    },

    // ───────────────────────────── 9. 보스: 정리 대작전 ─────────────────────────────
    {
      id: 'files-9-boss',
      title: '실전 미션 · 데스크탑 정리',
      summary: '여러 파일을 주제별로 나누고, 필요한 파일을 다시 찾아봐요.',
      minutes: 9,
      standards: [STD_FILES, STD_MANAGE],
      pair: false,
      steps: [
        {
          type: 'story',
          title: '나만의 정리 기준 세우기',
          art: { name: 'u2-messy-desktop', opts: { state: 'before' } },
          body: '<p>사진, 숙제, 노래를 한곳에 모아 두었더니 파일을 찾기가 어려워요. <b>다음 주에도 찾기 쉽게</b> 폴더를 만들어 정리해 봐요.</p>',
          say: '정리할 때 어떤 기준으로 나누면 편할까요?',
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '데스크탑에 사진, 숙제, 노래 파일이 섞여 있어요. 주제별로 정리하려면 무엇부터 할까요?',
          choices: ['파일을 모두 휴지통에 버려요', '어떤 주제로 나눌지 정하고 폴더부터 만들어요', '파일 이름을 전부 1, 2, 3으로 바꿔요', '그냥 두고 필요할 때마다 검색해요'],
          answer: 1,
          hint: '사진과 숙제를 섞이지 않게 보관하려면 파일을 옮길 자리가 먼저 있어야 해요.',
          explain: '먼저 <b>주제</b>(사진, 숙제, 노래)를 정하고 방(폴더)을 만들어 두면, 파일을 하나씩 알맞은 방에 넣기만 하면 돼요.',
        },
        {
          type: 'finder',
          title: '정리 대작전',
          body: '<p><b>할일.txt</b>는 데스크탑에 그대로 두고, 나머지를 주제별 폴더에 정리해요. 끌기가 어려우면 파일을 고르고 <b>이동</b> 버튼을 써도 돼요.</p>',
          fs: {
            'Desktop/': {
              '스크린샷 2026-12-10 오후 3.14.15.png': IMG('photo-screenshot'),
              '바다.jpg': IMG('photo-sea'),
              '고양이.jpg': IMG('photo-cat'),
              '독후감.txt': '「어린 왕자」를 읽고\n어른들은 숫자를 좋아한다는 말이 재미있었다.\n',
              '수학숙제.txt': '34쪽 1번부터 5번까지\n분수의 나눗셈 복습하기\n',
              '수학숙제 복사본.txt': '34쪽 1번부터 5번까지\n분수의 나눗셈 복습하기\n',
              '과학숙제.txt': '물에 뜨는 물체 3가지 찾아 오기\n',
              '좋아하는노래.mp3': SOUND,
              '줄넘기노래.mp3': SOUND,
              '할일.txt': '1. 데스크탑 정리하기!!\n2. 숙제는 숙제 폴더에\n3. 사진은 사진 폴더에\n',
            },
          },
          cwd: '~/Desktop',
          tips: [['새로운 폴더 버튼', '새 폴더 만들기'], ['끌어다 놓기', '폴더로 옮기기'], ['⌘ delete', '휴지통으로'], ['두 번 클릭', '열어서 확인하기']],
          tipsFoot: '확장자를 보면 사진인지, 글인지, 노래인지 알 수 있어요.',
          tasks: [
            {
              goal: '<b>사진</b>, <b>숙제</b>, <b>노래</b> 폴더 세 개를 만들어요',
              hint: ['‘새로운 폴더’ 버튼을 눌러요', '이름 칸에 사진이라고 쓰고 <kbd>return</kbd>. 숙제, 노래도 똑같이 만들어요'],
              check: all(exists('~/Desktop/사진', 'dir'), exists('~/Desktop/숙제', 'dir'), exists('~/Desktop/노래', 'dir')),
              solution: [
                { op: 'newFolder', in: '~/Desktop', name: '사진' },
                { op: 'newFolder', in: '~/Desktop', name: '숙제' },
                { op: 'newFolder', in: '~/Desktop', name: '노래' },
              ],
              praise: '방 세 개 완성!',
            },
            {
              goal: '그림 파일 세 개(<code>.png</code>, <code>.jpg</code>)를 <b>사진</b> 폴더로 옮겨요',
              hint: ['확장자가 .png나 .jpg인 파일을 찾아요', '스크린샷, 바다, 고양이를 하나씩 사진 폴더 위에 놓아요'],
              check: all(
                exists('~/Desktop/사진/스크린샷 2026-12-10 오후 3.14.15.png'),
                exists('~/Desktop/사진/바다.jpg'),
                exists('~/Desktop/사진/고양이.jpg'),
              ),
              solution: [
                { op: 'move', path: '~/Desktop/스크린샷 2026-12-10 오후 3.14.15.png', to: '~/Desktop/사진' },
                { op: 'move', path: '~/Desktop/바다.jpg', to: '~/Desktop/사진' },
                { op: 'move', path: '~/Desktop/고양이.jpg', to: '~/Desktop/사진' },
              ],
            },
            {
              goal: '숙제 파일 세 개(<code>독후감.txt</code>, <code>수학숙제.txt</code>, <code>과학숙제.txt</code>)를 <b>숙제</b> 폴더로 옮겨요',
              hint: ['할일.txt는 숙제가 아니라서 그대로 둬요', '수학숙제 복사본.txt는 다음 과제에서 처리해요'],
              check: all(exists('~/Desktop/숙제/독후감.txt'), exists('~/Desktop/숙제/수학숙제.txt'), exists('~/Desktop/숙제/과학숙제.txt')),
              solution: [
                { op: 'move', path: '~/Desktop/독후감.txt', to: '~/Desktop/숙제' },
                { op: 'move', path: '~/Desktop/수학숙제.txt', to: '~/Desktop/숙제' },
                { op: 'move', path: '~/Desktop/과학숙제.txt', to: '~/Desktop/숙제' },
              ],
            },
            {
              goal: '노래 파일(<code>.mp3</code>) 두 개를 <b>노래</b> 폴더로 옮겨요',
              hint: '확장자가 .mp3인 파일 두 개예요',
              check: all(exists('~/Desktop/노래/좋아하는노래.mp3'), exists('~/Desktop/노래/줄넘기노래.mp3')),
              solution: [
                { op: 'move', path: '~/Desktop/좋아하는노래.mp3', to: '~/Desktop/노래' },
                { op: 'move', path: '~/Desktop/줄넘기노래.mp3', to: '~/Desktop/노래' },
              ],
            },
            {
              goal: '수학숙제와 내용이 똑같은 <b>수학숙제 복사본.txt</b>는 휴지통으로 보내요',
              hint: ['복사본을 한 번 클릭해 골라요', '<kbd>⌘</kbd> + <kbd>delete</kbd>를 누르거나 ‘휴지통으로’ 버튼을 눌러요'],
              check: all(exists('~/.Trash/수학숙제 복사본.txt'), missing('~/Desktop/수학숙제 복사본.txt'), missing('~/Desktop/숙제/수학숙제 복사본.txt')),
              solution: [{ op: 'trash', path: '~/Desktop/수학숙제 복사본.txt' }],
              praise: '정리 대작전 성공!',
            },
          ],
        },
        {
          type: 'story',
          title: '정리한 뒤 달라진 점',
          art: { name: 'u2-messy-desktop', opts: { state: 'after' } },
          body: '<p>폴더 세 개와 할일.txt만 남았어요! 이제 노래가 듣고 싶으면 노래 폴더만 열면 돼요. 이게 바로 <b>정리</b>의 힘이에요.</p>',
          say: '이번에는 할일.txt를 어느 폴더에 두면 좋을까요?',
        },
        {
          type: 'quiz',
          kind: 'ox',
          question: '방금 휴지통에 넣은 <code>수학숙제 복사본.txt</code>는 휴지통을 비우기 전이라면 되돌려 놓을 수 있어요.',
          answer: true,
          hint: '휴지통에 넣는 것과 휴지통을 비우는 일은 두 단계로 나뉘어 있어요.',
          explain: '맞아요. 휴지통을 비우기 전까지는 <b>되돌려 놓기</b>로 원래 자리에 돌려놓을 수 있어요.',
        },
        {
          type: 'quiz',
          kind: 'choice',
          question: '<code>숙제.txt</code>를 고르고 <kbd>⌘</kbd> + <kbd>D</kbd>로 복제했어요. 같은 폴더에 새로 생긴 파일은 원래 파일과 <b>무엇이</b> 다를까요?',
          choices: ['이름', '확장자', '안에 든 글', '아무것도 안 달라요'],
          answer: 0,
          hint: '한 폴더 안에 같은 이름은 둘 수 없었죠?',
          explain: '같은 폴더에 같은 이름을 둘 수 없어서, 복제본은 <code>숙제 복사본.txt</code>처럼 <b>이름</b>에 말이 붙어요. 확장자와 안에 든 글은 똑같아요.',
        },
        {
          type: 'real',
          title: '내 스크린샷 정리하기',
          body: '<p>방금 찍은 연습용 스크린샷만 다뤄요. 파일을 바꾸거나 대치할지 묻는 창이 나오면 <b>취소</b>하세요.</p>',
          steps: [
            '<kbd>⇧</kbd> + <kbd>⌘</kbd> + <kbd>4</kbd>로 이 레슨 제목만 찍어요. 이름이나 알림은 포함하지 마세요.',
            'Finder에서 저장 위치를 열어요. 기본은 데스크탑이에요. 파일이 안 보이면 <kbd>⇧⌘5</kbd>의 <b>옵션</b>을 확인하세요.',
            '방금 찍은 스크린샷을 한 번 클릭하고 <kbd>⌘</kbd> + <kbd>I</kbd>로 크기와 날짜를 확인한 뒤 정보 창을 닫아요.',
            '스크린샷을 선택한 채 <kbd>⌘</kbd> + <kbd>C</kbd>로 복사해요. <kbd>⇧⌘H</kbd>로 홈 폴더를 열고 <b>사진</b> 폴더로 가요.',
            '<kbd>⌘</kbd> + <kbd>V</kbd>를 눌러 사본을 만들어요. 방금 찍은 파일이 맞는지 스페이스 바로 확인해요.',
          ],
          checklist: ['스크린샷을 찍었어요', '저장 위치에서 스크린샷을 찾았어요', '<kbd>⌘</kbd> + <kbd>I</kbd>로 스크린샷의 정보를 봤어요', '<b>사진</b> 폴더에서 스크린샷 사본을 확인했어요'],
          tip: 'macOS 버전이나 설정에 따라 스크린샷 이름이나 저장 위치가 조금 다를 수 있어요.',
        },
      ],
    },
  ],
}
