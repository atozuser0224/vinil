# VINIL — 아이패드 바이닐 플레이어

유튜브 링크를 붙여넣으면 그 노래가 아이패드 위 턴테이블에서 판이 되어 돌아가는 앱의 **기획 + 디자인 시안 + 동작 프로토타입 + 네이티브 빌드 구성**입니다.

> **한 줄 정의** — 링크 한 줄, 판 한 장.
> 영상은 바이닐 중앙 레이블 안에서 원형으로 재생됩니다. (유튜브 임베드 정책상 플레이어를 숨길 수 없어서, 제약을 디자인의 중심으로 끌어왔습니다.)

```
저장소   https://github.com/atozuser0224/vinil
클론     git clone https://github.com/atozuser0224/vinil.git
```

## 아이패드에 설치하려면

```bash
git clone https://github.com/atozuser0224/vinil.git
cd vinil
```

| 도구 | 넘길 프롬프트 | 특징 |
|---|---|---|
| **안티그래비티** | **[ANTIGRAVITY.md](ANTIGRAVITY.md)** | 터미널만으로 빌드~설치~실행. **Xcode 창을 열지 않음** |
| 일반 AI 어시스턴트 | [PROMPT.md](PROMPT.md) | Xcode를 열어 ⌘R 하는 경로 |

안티그래비티는 GUI를 조작할 수 없으므로 `app/deploy-ios.sh`가 `xcodebuild` → `devicectl install` → `devicectl launch`를 대신 수행합니다. 사람이 직접 할 일은 5가지뿐입니다(Apple ID 로그인, USB 연결·신뢰, Developer Mode, 무료 계정 최초 1회 ⌘R).

수동으로 하려면:

```bash
cd app
bash build-ios.sh     # Xcode를 열어 ⌘R
# 또는
bash deploy-ios.sh --team ABCDE12345   # 터미널만으로 설치·실행
```

> 저장소에는 `app/www/`, `app/ios/`, `node_modules/`가 없습니다. 스크립트가 `prototype/`에서 생성합니다.

---

## 1. 무엇부터 보면 되나

| 순서 | 문서 | 내용 | 소요 |
|---|---|---|---|
| ⓪ | **[ANTIGRAVITY.md](ANTIGRAVITY.md)** | 안티그래비티에 붙여넣는 무인 설치 프롬프트 | 20분 |
| ⓪ | **[PROMPT.md](PROMPT.md)** | 일반 AI용 프롬프트 (Xcode ⌘R 경로) | 20분 |
| ① | **[프로토타입 열기](prototype/index.html)** | 실제로 만질 수 있는 화면 (링크 입력 → 판 생성 → 바늘 내리기) | 3분 |
| ② | [01-proposal.md](docs/01-proposal.md) | 왜 만드는가, 누구를 위한가, 무엇이 다른가 | 10분 |
| ③ | [02-screens.md](docs/02-screens.md) | 화면 6개 정의서 (레이아웃 수치·상태·제스처) | 15분 |
| ④ | [00-design-system.md](docs/00-design-system.md) | 색·타이포·모션·카피 정본 | 8분 |
| ⑤ | [03-technical-review.md](docs/03-technical-review.md) | 유튜브·아이패드 제약과 대응, 검증 범위 | 8분 |
| ⑥ | [04-mvp-plan.md](docs/04-mvp-plan.md) | 3주 일정, 리스크, 열린 결정 | 5분 |

## 2. 프로토타입 실행

빌드 도구가 필요 없습니다. 정적 서버만 있으면 됩니다.

```powershell
# 방법 A: 내장 서버
node C:\Users\wagwa\vinil\prototype\serve.mjs
# → http://localhost:5181

# 방법 B: 파이썬이 있다면
python -m http.server 5181 --directory C:\Users\wagwa\vinil\prototype
```

- `http://localhost:5181/#/deck` — 턴테이블 (홈)
- `#/add` 링크 추가 · `#/shelf` 컬렉션 · `#/immersive` 집중 모드 · `#/about` 안내 · `#/onboarding` 첫 화면

### 아이패드에서 여는 법

1. PC와 아이패드를 같은 Wi-Fi에 둡니다.
2. PC에서 서버 실행 후 IPv4 주소 확인: `ipconfig` → `IPv4 주소` (예: `192.168.0.5`)
3. 아이패드 Safari에서 `http://192.168.0.5:5181` 접속
4. 공유 → **홈 화면에 추가** → 전체화면 앱처럼 실행 (PWA 모드)

> 유튜브 재생은 실제 네트워크가 필요합니다. 임베드가 막힌 환경에서는 판 중앙에 대체 레이블(그라디언트 커버)이 표시되고 UI는 그대로 동작합니다.

> 홈 화면에 설치하면 주소창 없는 전체화면 앱으로 실행됩니다(manifest + 서비스 워커 + 아이콘 포함, 오프라인에서도 셸 표시).

## 2-B. 아이패드 빌드 (네이티브 앱)

**프롬프트 하나로 끝내기 → [PROMPT.md](PROMPT.md)**

| 방안 | 문서 | 상태 |
|---|---|---|
| PWA (홈 화면 추가) | 위 2절 | **자산 완비·검증 완료** (manifest·SW·아이콘) |
| Capacitor → 아이패드 직접 설치 (무료) | [docs/06-one-prompt-build.md](docs/06-one-prompt-build.md) | 빌드 스크립트·서명 스크립트·프록시 준비 완료. **iOS 실빌드는 맥에서 미검증** |
| Capacitor → TestFlight/App Store | [docs/05-ios-build-guide.md](docs/05-ios-build-guide.md) | 99 USD/년, 지인 배포용 |

`app/` 폴더가 Capacitor 래퍼입니다. 소스는 `prototype/` 하나로 유지하고 빌드 시 `app/www/`로 복사합니다.

```bash
cd app
bash build-ios.sh      # 의존성·동기화·ios 생성·cap sync 후 Xcode 열기 (⌘R)
bash deploy-ios.sh     # Xcode 없이 빌드→서명→설치→실행 (에이전트/무인용)
```

**재생 경로가 두 개인 이유**: 일반 브라우저는 YouTube IFrame API를 직접 쓰고(검증 완료), WKWebView 앱 셸은 `youtube.html` 프록시를 씁니다(검증 완료). WKWebView에서 API를 직접 쓰면 유튜브가 출처를 검증하지 못해 `Error 153`을 반환하는 사례가 있어, 앱이 환경을 감지해 자동 전환합니다. [03-technical-review.md §5.2](docs/03-technical-review.md)

## 3. 이 패키지에 들어 있는 것

```
vinil/
├─ ANTIGRAVITY.md             ★ 안티그래비티용 무인 설치 프롬프트
├─ PROMPT.md                  ★ 일반 AI용 프롬프트 (Xcode ⌘R 경로)
├─ README.md                  ← 지금 이 문서
├─ docs/
│  ├─ 00-design-system.md     디자인 정본 (토큰·모션·카피)
│  ├─ 01-proposal.md          기획 제안서
│  ├─ 02-screens.md           화면 정의서 S1–S6
│  ├─ 03-technical-review.md  기술 검토 (제약·검증 기록)
│  ├─ 04-mvp-plan.md          MVP 범위·일정·리스크
│  ├─ 05-ios-build-guide.md   TestFlight/App Store 배포 가이드
│  ├─ 06-one-prompt-build.md  프롬프트 빌드 상세 + 증상별 해결
│  └─ 07-antigravity-prompt.md 안티그래비티 경로 상세 (동작 원리·exit code)
├─ prototype/                 웹 자산 (단일 출처)
│  ├─ index.html              앱 본체
│  ├─ youtube.html            유튜브 프록시 (WKWebView 대응)
│  ├─ manifest.webmanifest    PWA 매니페스트
│  ├─ sw.js                   앱 셸 서비스 워커
│  ├─ icon-*.png / apple-touch-icon.png
│  ├─ make-icons.mjs          아이콘 생성기 (의존성 없음)
│  └─ serve.mjs               로컬 정적 서버
├─ app/                       Capacitor 래퍼 (iOS)
│  ├─ build-ios.sh            빌드 + Xcode 열기 (수동 ⌘R 경로)
│  ├─ deploy-ios.sh           무인 빌드·서명·설치·실행 (에이전트 경로)
│  ├─ capacitor.config.json   iosScheme=https, 유튜브 도메인 허용
│  ├─ xcode-sign/apply-signing.mjs  팀ID 자동 설정
│  ├─ scripts/sync-web.mjs    prototype/ → app/www 복사
│  └─ package.json
└─ shots/                     iPad 뷰포트 검증 스크린샷
```

## 4. 핵심 설계 결정 3가지

1. **레이블 = 플레이어.** 유튜브는 임베드 플레이어를 200×200px 이상 노출하도록 요구합니다. 이를 회피하지 않고 판의 중앙 레이블로 삼았습니다. 규정을 지키면서 "판이 돌면 음악이 나온다"는 물리적 인과가 UI가 됩니다.
2. **바늘 = 재생 버튼.** iOS는 사용자 제스처 없이 재생을 허용하지 않습니다. "바늘을 내린다"는 동작이 그 제스처를 자연스럽게 만족합니다. 정책 대응이 곧 인터랙션이 됩니다.
3. **한 번에 한 장.** 알고리즘 피드·무한 스크롤·추천을 넣지 않습니다. 컬렉션에서 판을 고르고, 올리고, 끝까지 듣습니다. 그래서 바이닐입니다.

## 5. 검증 상태

| 항목 | 상태 |
|---|---|
| 문서 6종 작성 | 완료 |
| 화면 6종 렌더 + 링크 파싱 + 저장/복원 | 확인 — Chromium 1194×834 · 834×1194 · 320 |
| **유튜브 재생 (IFrame API 직접)** | **확인** — `aqz-KE-bpKQ` 재생, 0:19/10:35 진행 |
| **유튜브 재생 (iframe 프록시, 앱 셸 경로)** | **확인** — `?shell=native` 모드에서 0:03/10:34 진행 |
| PWA 설치·오프라인 셸 | 확인 — 캐시 7항목, 오프라인 리로드 성공 |
| 임베드 차단 영상 폴백(error 150) | 확인 — 표지 + 안내 + "다시 시도" |
| build-ios.sh / apply-signing.mjs | 문법·검증 로직 확인 (bash -n, 8케이스) |
| **iOS 실빌드·아이패드 설치** | **미검증** — 이 환경은 Windows, Xcode 없음 |
| **WKWebView 실기기 재생** | **미검증** — 데스크톱에서 모드 강제로만 확인 |
| 콘솔 오류 | 0 errors |

자세한 근거와 미검증 항목은 [03-technical-review.md §8](docs/03-technical-review.md), [06-one-prompt-build.md §5](docs/06-one-prompt-build.md)에 표로 정리했습니다.

### 검증 스크린샷 (1194×834 / 834×1194)

| 파일 | 장면 |
|---|---|
| [deck-idle.png](shots/deck-idle.png) | 판을 올려두고 바늘 올림 (기본 상태) |
| [deck-playing.png](shots/deck-playing.png) | 재생 중 — 레이블 안 영상, 톤암 내려감, 진행선 |
| [deck-portrait.png](shots/deck-portrait.png) | 세로 모드 재배치 |
| [add-sheet.png](shots/add-sheet.png) | 링크 입력 시트 + 확인된 링크 |
| [shelf.png](shots/shelf.png) | 컬렉션 선반 (재킷 4장, 카탈로그 각인) |
| [immersive.png](shots/immersive.png) | 집중 모드 |
| [about.png](shots/about.png) | 안내·고지 |
| [onboarding.png](shots/onboarding.png) | 시작 화면 |
