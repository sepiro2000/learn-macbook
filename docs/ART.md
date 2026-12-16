# learn-macbook 그림 안내 (ART)

레슨의 설명 그림은 **JS 함수가 만드는 SVG 문자열**이에요. 홈 표지와 탐색 아이콘은 §10을 참고하세요. 외부 파일, `<script>`, 이벤트 속성(`on*=`)은 쓰지 않아요(CSP 안전).
레슨에서는 `art: 'macbook'` 또는 `art: { name: 'tree', opts: { here: '~/Desktop' } }`처럼 불러요(SPEC §7, §10).

```
site/js/art/
  index.js     레지스트리: art(ref, opts) · hasArt(name) · listArt()
  kit.js       그림 부품(아이콘, 창, 키보드, 손, 나무, 집, 화살표, 말풍선 …)  ← 모든 그림은 이걸로 그려요
  common.js    여러 유닛이 함께 쓰는 공용 그림 (아래 표)
  u1.js … u9.js  유닛 전용 그림 (이름은 'u<N>-'으로 시작)
site/dev/gallery.html   개발용 갤러리 (배포 제외): 모든 이름을 640px·360px로 그려 보고 자동 점검
```

## 1. 스타일 한 줄 요약

**설명 그림은 단순한 벡터로 그리고 탐색 아이콘과 깜빡이는 픽셀 형태로 통일해요.**
진짜 맥 화면을 알아볼 수 있을 만큼은 닮게, 잔디테일은 과감히 생략해요. 그림 언어는 단원 내내 같아요:
**폴더 = 하늘색 macOS 폴더(방), 파일 = 확장자 색 띠가 붙은 종이(물건), 깜빡이 = 나/지금 위치.**
Finder를 보여 주는 그림은 하늘색 폴더를 써요. 홈 표지와 유닛 2의 노란 폴더는 학습 주제를 찾기 위한 아이콘이에요.

## 2. 색 (`PALETTE`)

사이트 토큰(css/base.css)과 같은 이름을 써요. 새 색을 만들기 전에 여기서 고르세요.

| 쓰임 | 이름 | 값 |
|---|---|---|
| 글자 | `ink` / `inkSoft` / `inkFaint` | #14213E / #53637B / #687893 |
| 바탕 | `bg` / `bgDeep` / `surface` | #F7F9FC / #EDF1F8 / #FFFFFF |
| 선 | `line` / `lineStrong` | #E0E6EF / #CBD4E1 |
| 강조(파랑) | `brand` / `brandDark` / `brandSoft` | #255FEA / #164DC9 / #EAF2FF |
| 상태 | `ok` `warn` `bad` `info` (+ `…Soft`, `…Dark`) | #109669 #F3AE25 #E04360 #2277CF |
| 터미널 | `termBg` `termInk` `termUser` `termPath` `termErr` `termHint` | #141F33 #E6E6F0 #7FE0A8 #8AB4FF #FF8FA3 #FFD58A |
| 폴더(macOS 하늘색) | `folder` / `folderBack` / `folderEdge` / `folderGlyph` | #74BDF7 / #55A3EA / #3A86D2 / #3C8BD6 |
| 종이 | `paper` / `paperLine` / `paperEdge` | #FFFFFF / #D9DDE7 / #C3C9D6 |
| 피부(중립) | `skin` / `skinShade` / `skinLine` / `nail` | #F7CBA6 / #EDB48A / #C98A62 / #FCE6D6 |
| 맥 금속 | `alu` / `aluLight` / `aluDark` / `aluEdge` | #E4E7EC / #F4F5F8 / #C3C8D1 / #A9AFBB |
| 키 | `keyDark`(실제 맥북 검은 키) / `keyLight` | #262932 / #FFFFFF |
| 창 버튼 | `lightRed` `lightYellow` `lightGreen` `lightOff` | #FF5F57 #FEBC2E #28C840 #D3D6DD |
| Finder | `macBlue`(사이드바 아이콘) / `selectBlue`(선택) / `sidebar` | #2F7BF5 / #2E6FEA / #EEF0F5 |
| 집·자연 | `wood` `wall` `roof` `sky` `grass` `sun` `water` `sand` | |

- 파일 종류 색은 `FILE_TYPES` / `fileType('사진.jpg')` → `{ ext, color, kind, ko }` (txt 회청, pdf 빨강, png 초록, jpg 청록, gif 보라,
  mp3 분홍, mp4 보라, html 주황, css 파랑, js 노랑, py 파랑, zip 갈색, app 브랜드, 그 밖 회색).
- 유닛 색 `UNIT_COLORS[1..9]`, 단계 색 `LEVEL_COLORS`(주소·경로의 큰 곳→작은 곳 순서. 같은 순서 = 같은 색).
- 색만으로 뜻을 전하지 않아요. 강조는 색 + 테두리/굵기/라벨을 함께.
- 그 밖의 도구: `shade(hex, ±0~1)` 밝게/어둡게, `mix(a, b, t)`, `alpha(hex, a)`.

## 3. 선·모서리·그림자·글자

| 항목 | 약속 |
|---|---|
| 캔버스 | 가로 **640** viewBox가 기본(작은 사진은 400×300). 세로는 300~460. 레슨 카드(`.story-art`)는 화면 높이에 따라 최대 300~520px로 바뀌며 **가로:세로 ≈ 1.4~2**가 가장 크게 보여요 |
| 선 굵기 (`STROKE`) | 머리카락 1 · 가는 1.5 · 기본 2 · 굵은 3 · 연결선 3 · 화살표 3.5 · 강조 테 3 |
| 모서리 (`RADIUS`) | xs 4 · sm 8 · md 12(창) · lg 18(카드) · xl 26(큰 판) |
| 그림자 | 카드: 아래로 4~6px 반투명 판(`card({ lip })`, 그림 내부에만 적용) · 창/기기: `softShadow()` filter · 바닥: `groundShadow()` |
| 글자 (`TYPE`) | 제목 26 · 라벨 20 · 본문 18 · 캡션 16 · 작은 14 · 아주 작은 12. **viewBox 640 기준 14 미만은 꼭 필요할 때만**(360px 화면에서 약 8px) |
| 글꼴 | `svg()`가 루트에 사이트 글꼴(`FONT`)을 넣어요. 코드·경로·명령은 `mono: true`(`MONO`) |
| 글자 이어 붙이기 | 글자 바로 뒤에 다른 조각(›, /, 밑줄, 커서)을 `textWidth`로 이어 붙일 땐 `text(…, { fit: true })`(또는 `fit: 폭`). 기기마다 글꼴 폭이 달라도 틈이 고르게 돼요. 가능하면 같은 `<text>` 안 `<tspan>`으로 이어 쓰는 게 제일 좋아요 |
| 아이콘 크기 | 폴더/파일 48~96, 앱 32~64, 선 아이콘 16~32 |
| 강조 | `highlight: true` → 파란 테 + 연한 파란 바탕(아이콘+라벨을 함께 감쌈). Finder 선택 모양은 `selected: true`(회색 판 + 파란 이름표) |

## 4. 좌표 약속 (kit 공통)

- **상자 모양**(`svg`, `macWindow`, `finderWindow`, `terminalWindow`, `keycap`, `speechBubble`, `tree`, `house`, `room`, `card`, `trackpad`): `x, y` = **왼쪽 위**, `w, h` = 크기.
- **아이콘·캐릭터**(`folderIcon`, `fileIcon`, `appIcon`, `driveIcon`, `itemIcon`, `icon`, `numberBubble`, `envelope`): `x, y` = **가운데**, `size` = 아이콘이 들어가는 정사각형 한 변. 라벨은 아이콘 아래에 자동.
- `mascot`: `x` = 가운데, `y` = **발 아래 땅**. `hand`: `x, y` = 트랙패드에 닿는 **손가락 끝들의 가운데**.
- 글자 상자(`pill`, `callout` 라벨, `badge`): `x, y` = 가운데. `comboKeys`/`chipRow`: `anchor: 'middle'`(기본)이면 `x` = 가운데.
- 크기를 미리 알아야 하면 `.measure()`를 써요: `pill.measure`, `speechBubble.measure`, `terminalWindow.measure`, `finderWindow.measure`,
  `comboKeys.measure`, `chipRow.measure`, `macKeyboard.measure`(키마다 위치), `dock.measure`, `menuBar.positions`.

## 5. 이름 규칙

- 공용 그림: `common.js`, 이름은 접두어 없음(아래 표).
- **유닛 그림: 반드시 `'u<N>-'`로 시작하고 `art/u<N>.js`에** 둬요. 예: `'u3-path-parts'`, `'u5-kitchen'`, `'u9-robot-grid'`.
  같은 이름이 두 번 등록되면 index.js가 경고해요.
- 이름은 kebab-case 영어. 그림 안 글자는 한국어(맥 메뉴·키 이름은 Apple 한국어 표기 그대로: CURRICULUM.md §0).
- 터미널 가상 파일의 그림 내용은 `'@art:<이름>'` (vfs.js `ART_PREFIX`). **사진 파일에는 `'@art:photo-cat'`처럼 `photo-*` 이름**을 쓰세요.
  (`photo-cat`, `photo-dog`, `photo-beach`, `photo-cake`, `photo-space`, `photo-mountain`, `photo-robot`, `photo-cookie`)

## 6. kit로 그림 만들기 (유닛 담당 필독)

**모든 레슨 그림은 kit 부품을 다시 써요.** 폴더·파일·창·키·손을 새로 그리지 마세요 — 그래야 단원 내내 같은 그림 언어가 돼요.

```js
// site/js/art/u2.js
import { svg, folderIcon, fileIcon, arrow, callout, mascot, speechBubble, PALETTE as P } from './kit.js'

export default {
  // 옮기기 vs 복사하기
  'u2-move-vs-copy': ({ mode = 'move' } = {}) => {
    let b = folderIcon({ x: 140, y: 150, size: 110, label: '데스크탑', glyph: 'auto' })
    b += folderIcon({ x: 500, y: 150, size: 110, label: '문서', glyph: 'auto', highlight: true })
    b += fileIcon({ x: mode === 'move' ? 500 : 140, y: 300, size: 70, ext: 'txt', label: '숙제.txt' })
    b += arrow({ from: [200, 90], to: [440, 90], curve: -30, label: mode === 'move' ? '옮기기' : 'option 누르고 끌기', color: P.brand })
    b += mascot({ x: 320, y: 380, size: 70, mood: 'wow' })
    return svg({ w: 640, h: 400, title: mode === 'move' ? '파일을 문서 폴더로 옮겨요' : '파일을 복사해요', body: b })
  },
}
```

체크리스트
1. `svg({ w: 640, h, title })` — **title은 그림을 설명하는 한국어 문장**(화면 읽기 프로그램이 읽어요).
2. 사용자 입력이 들어올 수 있는 글자는 kit 함수에 넘기면 알아서 escape 돼요. 직접 `<text>`를 쓸 땐 `esc()`.
3. 그라디언트·clipPath·filter id는 `uid('이름')`으로(한 화면에 그림이 여러 개여도 안 겹침). 같은 SVG 문자열을 두 번 넣지 말고 두 번 호출하세요.
   한 uid로 id를 더 만들 땐 `${id}-c`처럼 **하이픈 + 글자**를 붙이세요(`${id}c`는 다른 uid와 겹칠 수 있어요).
4. 안쪽 `<svg>`를 넣지 마세요(사이트 CSS `.story-art svg { width:100% }`가 안쪽 svg까지 늘려요). 깜빡이는 `mascot()`이 `<g>`로 넣어 줘요.
5. 글자가 viewBox 밖으로 넘치지 않게: `text(…, { maxWidth })`, `fitText`, `wrapText`, `textWidth`(한글 넓게·영문 좁게 어림)로 맞춰요.
6. 갤러리에서 확인: `node scripts/shot.mjs 'dev/gallery.html?only=u2-move-vs-copy' /tmp/x.png --full` — 콘솔 오류 0개여야 해요
   (갤러리는 SVG 문법·id 중복·`<script>`/`on*=`·`<title>`·글자 넘침을 자동 점검해 `console.error`로 알려요).
   새 이름의 견본 opts를 보고 싶으면 `site/dev/gallery.js`의 `VARIANTS`에 한 줄 추가하세요.

## 7. kit.js 부품 목록

| 분류 | export |
|---|---|
| 캔버스·도구 | `svg` `uid` `esc` `attrs` `R` `shade` `mix` `alpha` `card` `groundShadow` `softShadow` `sparkle` |
| 글자 | `text` `textLines` `textWidth` `fitText` `wrapText` |
| 상수 | `PALETTE` `UNIT_COLORS` `LEVEL_COLORS` `FONT` `MONO` `STROKE` `RADIUS` `TYPE` `FILE_TYPES` `LOCALIZED` `APP_KINDS` `ICON_NAMES` `KEY_GLYPH` `HANGUL_JAMO` |
| 아이콘 | `icon(name, {x,y,size,color,sw})` — cmd shift option control capslock delete return tab esc globe apple search wifi battery control-center house desktop doc download apps photo music film cloud trash users user clock lock shield warning info question bulb star heart sparkle check cross plus minus chevron-* arrow-* tri-* folder file hd books speaker camera touchid gear link eye play pointer |
| 폴더·파일·앱 | `folderIcon` `fileIcon` `fileType` `driveIcon` `appIcon` `appKindFor` `itemIcon` `folderGlyphFor` |
| 창 | `macWindow` `trafficLights` `finderWindow` `pathBarChips` `terminalWindow` `promptSpans` `menuBar` `dock` `wallpaper` |
| 키보드 | `keycap` `keyRow` `comboKeys` `keyInfo` `macKeyboard` `macKeyboardRows` |
| 손·트랙패드 | `hand({ fingers: 1~4, motion: tap·click·up·down·left·right·pinch-in·pinch-out })` `trackpad` |
| 라벨 | `pill` `badge` `numberBubble` `callout` `arrow` `speechBubble` |
| 캐릭터 | `mascot({ mood: happy·think·wow·oops·cheer·sleep })` |
| 나무 | `tree({ nodes, here, highlight, localize, hereLabel })` |
| 집·주소 | `house` `room` `chipRow` `envelope` |

자세한 옵션과 예시는 kit.js의 JSDoc에 있어요.

## 8. 공용 그림 (common.js)

| 이름 | opts (모두 선택) | 크기 | 쓰는 곳 |
|---|---|---|---|
| `macbook` | `labels: boolean`, `highlight: 'screen'·'camera'·'keyboard'·'trackpad'·'touchid'·'port-left'·'port-right'·'speaker'` | 640×432 | mac-1. 앞에서 본 모습(좌우 대칭 원근). labels=false + highlight면 그 부분 이름표만. `port-left/right`는 '옆에서 본 모습' 돋보기 카드로 보여 줘요 |
| `keyboard` | `highlight: ['cmd','c']`(기호 '⌘'도 됨, 'cmd'는 양쪽), `labels: true`, `compact: false`(아래 세 줄), `theme: 'dark'·'light'` | 640×~280 | mac-3, mac-4, mac-7 |
| `combo` | `keys: ['⌘','⇧','4']`, `caption`, `sub`, `pressed: true`, `theme` | 640×160~240 | 단축키 카드 |
| `gesture` | `kind: 'tap'·'click'·'secondary-click'·'scroll'·'zoom'·'zoom-out'·'swipe-pages'·'mission-control'·'app-expose'` | 640×380 | mac-2 |
| `desktop` | `labels: boolean`, `highlight: 'menubar'·'dock'·'desktop'·'window'·'apple-menu'·'control-center'` | 640×410 | mac-5 |
| `window-buttons` | `highlight: 'close'·'minimize'·'zoom'` | 640×344 | mac-5, mac-6, mac-9 |
| `finder` | `path: ['Macintosh HD','사용자','me','문서']`, `items: [{ name, kind?, ext?, app? } | '이름']`, `title`, `pathbar: true`, `sidebar: string[]·false`, `current`, `highlight: '이름'`, `selected: '이름'`, `iconSize`, `h` | 640×(자동) | files-3~9, paths-3 |
| `terminal` | `lines: [{ prompt?: true·'Desktop'·{user,host,path}, text, cls?: 'out'·'cmd'·'err'·'hint'·'dim'·'ok' } | '출력'], `title`, `user`, `host`, `fontSize`, `cursor`, `h` | 640×(자동) | term1, term2 |
| `file-types` | `files: ['숙제.txt', { name, ko?, app? }…]`, `cols: 4` | 640×(자동) | files-2 |
| `folder-rooms` | `rooms: [{ label, color?, items: ['숙제.txt', { name:'학교', kind:'folder' }] }]`, `label`, `here: '문서'·null`, `highlight: '방 이름'` | 640×420 | files-1, files-3 (핵심 비유) |
| `tree` | `spec`(=`nodes`): `{ name, label?, sublabel?, kind?, children? }`, `here: '/Users/me/Desktop'`, `highlight: 경로·이름 배열·이름`, `localize: boolean`, `hereLabel`, `hereMood`, `maxIcon`, `h` | 640×(깊이) | paths-1~5, term1 |
| `address` | `parts: ['서울시','강남구','역삼동','123번지']`, `path: ['/','Users','me','Documents','숙제.txt']`, `say` | 640×404 | paths-2 |
| `mascot` | `mood`, `size: 150` | 210×~200 | 어디든 |
| `spotlight` | `query: '터미널'`, `app: 'terminal'`(APP_KINDS), `result` | 640×300 | mac-6, term1-1 |
| `placeholder-photo` | `subject: 'cat'·'dog'·'beach'·'cake'·'space'·'mountain'·'robot'·'cookie'` | 400×300 | '그림 파일' 내용 |
| `photo-cat` … `photo-cookie` | (placeholder-photo의 별명) | 400×300 | `'@art:photo-cat'` |

트리 노드 규칙: 이름이 `/`로 끝나거나 `children`이 있으면 폴더, 뿌리 `/`(또는 Macintosh HD)는 디스크 아이콘, `~`·`kind:'home'`은 집 무늬 폴더,
`.`으로 시작하면 흐리게(숨김), 표준 폴더(Desktop·Documents…)는 앞면 무늬가 자동. `localize: true`면 한국어 이름 + 작은 영어 이름.

## 9. 알려진 한계

- 글자 폭은 어림값이에요(`textWidth`). 글꼴이 다른 기기에서 몇 % 차이가 날 수 있어 라벨에 여유를 두세요.
- 고정폭 글꼴은 맥(Menlo/SF Mono)에서 0.6em 기준. 한글은 대체 글꼴로 보여서 터미널 줄 바꿈 계산(한글 = 2칸)은 근사치예요.
- `keyboard`의 `compact`는 아래 세 줄(caps lock~스페이스)만 보여서 숫자·F키 강조는 안 보여요.
- `macbook`은 앞에서 본 모습이라 옆면 단자가 직접 안 보여요. 이름표는 옆 모서리를 가리키고, `highlight: 'port-left'·'port-right'`면 옆면 돋보기 카드가 나와요
  (M2 이후 맥북 에어: 왼쪽 MagSafe + USB-C 2개, 오른쪽 이어폰 단자, 스피커는 화면 아래 힌지 쪽).
- 손 그림은 오른손 하나(위에서 본 모습). 엄지+세 손가락(앱·데스크탑 보기) 제스처는 아직 없어요.

## 10. 학습 홈과 탐색 아이콘

- [홈 표지](../site/assets/macbook.webp)는 내장 이미지 생성 도구로 만든 2172×724 픽셀 그림을 WebP로 변환한 파일이다. 외부 이미지 요청은 없다. 왼쪽의 제목과 학습 버튼은 HTML이라 진도에 맞춰 바뀐다. 좁은 화면에서는 그림을 아래로 내려 글자와 겹치지 않게 한다.
- [픽셀 아이콘](../site/js/ui/pixels.js)은 유닛·깃발·번개를 직접 그린 SVG다. [깜빡이](../site/js/ui/mascot.js)는 120×140 좌표의 픽셀 모니터로, 설명 그림과 힌트의 안내 역할을 맡는다. [선 아이콘](../site/js/ui/icons.js)은 내비게이션과 버튼에 쓴다.
- 표지와 아이콘이 장식으로 쓰일 때는 보조 기술이 그림 이름을 반복해서 읽지 않도록 한다. 레슨 그림은 제목과 설명을 두고 [그림 확대](../site/js/ui/figure.js)에서 원본 SVG를 옮겨 보여 준다.

유닛 5의 아이콘 편집기는 [기본 그림](../site/js/core/bitmap.js)의 9×8 격자를 쓴다. [픽셀 편집기](../site/js/ui/steps/pixel-editor.js)와 설명 그림의 하트는 같은 행 데이터를 사용한다.

표지 생성에 사용한 프롬프트

```text
Use case: stylized-concept.
Asset type: ultra-wide panoramic banner artwork, 3:1, for a premium Korean MacBook learning website for young teens. Artwork ONLY, no text and no mockup.
Create a gorgeous, meticulously art-directed sunny 16-bit pixel art landscape, as in a lovingly crafted nostalgic indie adventure. Crisp square pixel edges and pixel clusters, coherent medium pixel grid (around 560 × 186 logical pixels), clean limited-color ramps, NO anti-aliasing or brush strokes. Fresh daytime sky blue, periwinkle blues, paper white, bright spring greens. Luminous, confident and uncluttered.
Composition is essential. The LEFT 47 percent must be very open, entirely empty light powder sky blue for later dark text, just a very subtle sky gradient. There is a narrow strip of grassy ground with a few daisy pixels along the very bottom edge, only 7% high at left. All interest and contrast is on the RIGHT HALF.
Focal point: One LARGE silver open modern MacBook Air laptop on a sunlit grassy hill at x=73% y=52%, angled in a slight 3/4 view facing a little to the left so you see its screen, chic thin silver metal base and charcoal keyboard with neat rows and a generous trackpad. Sharp dark navy pixel outlines. Laptop takes up 29% of the overall image WIDTH and about 68% of the overall image HEIGHT, fully inside the image with breathing room above and below. The screen has a saturated cobalt blue desktop wallpaper with two soft electric blue diagonal waves, and one centered dark navy terminal window with a pale top bar, 3 tiny colored dots at left, and a bright white large pixel prompt symbol ">_" inside it. A chunky white pixel arrow cursor with a dark outline overlapping the lower right of the laptop screen. A small floating golden yellow pixel folder to the upper left of the laptop, and 3 tiny gold four pointed sparkle pixels in the air around it.
Behind the laptop ONLY on the right, atmospheric layers of blue and turquoise distant mountains, lovely puffy white pixel clouds highlighted by sun with periwinkle shadows, sparse evergreen trees and lush bushes at the far right edge, a few yellow and white wildflowers in the bright grass. A tiny flock of pixel birds far away. Keep left airy and almost empty, and right beautifully detailed. Full-bleed illustration to the edges. No UI layout, letters, branding, logos, watermark, label, button, readable words, characters, people, animals or faces.
```
