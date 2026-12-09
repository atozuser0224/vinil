# VINIL — 아이패드 바이닐 플레이어

유튜브 링크를 붙여넣으면 그 노래가 아이패드 위 턴테이블에서 판이 되어 돌아가는 앱입니다. 기획·디자인 시안·동작 프로토타입이 한 저장소에 있습니다.

> **한 줄 정의** — 링크 한 줄, 판 한 장.
> 영상은 바이닐 중앙 레이블 안에서 원형으로 재생됩니다. (유튜브 임베드 정책상 플레이어를 숨길 수 없어서, 제약을 디자인의 중심으로 끌어왔습니다.)

## 지금 바로 열기

### **https://atozuser0224.github.io/vinil/**

아이패드 사파리에서 위 주소를 열면 바로 동작합니다. 설치할 것이 없습니다.

**홈 화면에 앱처럼 두려면**: 사파리 공유 → **홈 화면에 추가** → 주소창 없는 전체화면으로 실행됩니다.

| | |
|---|---|
| 배포 방식 | GitHub Pages (정적, HTTPS) |
| 앱 자산 | `prototype/` — 이 폴더만 배포됩니다 |
| 오프라인 | 앱 셸이 캐시되어 UI는 뜹니다(영상 재생은 네트워크 필요) |
| 서버·DB | 없음. 컬렉션은 브라우저 `localStorage`에만 저장 |

> 배포 후 반영은 1분 이내이지만, GitHub Pages의 HTTP 캐시 때문에 최대 10분까지 이전 화면이 보일 수 있습니다. 그때는 새로고침하거나 사파리 탭을 닫았다 열면 됩니다.

### 처음 열면 보이는 것

시드 3장(Queen, Rick Astley, Daft Punk)이 미리 들어 있어 링크 없이도 바로 재생해볼 수 있습니다. `+`로 링크를 추가하면 그 영상이 판이 됩니다.

### 링크 넣는 법

1. 앱에서 `+` (또는 첫 화면의 **링크 붙여넣기**)
2. 유튜브 주소 입력 — `youtu.be/…`, `youtube.com/watch?v=…`, `shorts/…`, `embed/…` 모두 인식
3. **판 만들기** → 재킷이 플래터에 오르고 바늘이 내려가며 재생

> 임베드가 막힌 영상은 판 중앙에 표지가 뜨고 "임베드 재생이 허용되지 않았어요" 안내가 나옵니다. 앱은 계속 동작합니다.

```
저장소   https://github.com/atozuser0224/vinil
클론     git clone https://github.com/atozuser0224/vinil.git
```

---

## 네이티브 앱으로도 빌드할 수 있습니다 (선택)

웹만으로 충분하다면 이 절은 건너뛰세요. 홈 화면 아이콘·잠금화면 등 네이티브 통합이 필요할 때만 씁니다.

| 도구 | 넘길 프롬프트 | 특징 |
|---|---|---|
| **안티그래비티** | **[ANTIGRAVITY.md](ANTIGRAVITY.md)** | 터미널만으로 빌드~설치~실행. **Xcode 창을 열지 않음** |
| 일반 AI 어시스턴트 | [PROMPT.md](PROMPT.md) | Xcode를 열어 ⌘R 하는 경로 |

```bash
cd app
bash build-ios.sh     # Xcode를 열어 ⌘R
bash deploy-ios.sh --team ABCDE12345   # 터미널만으로 설치·실행
```

> 저장소에는 `app/www/`, `app/ios/`, `node_modules/`가 없습니다. 스크립트가 `prototype/`에서 생성합니다.

---

## 1. 무엇부터 보면 되나

| 순서 | 문서 | 내용 | 소요 |
|---|---|---|---|
| ⓪ | **[웹에서 바로 열기](https://atozuser0224.github.io/vinil/)** | 아이패드에서 실제로 만져보기 | 3분 |
| ① | **[프로토타입 소스](prototype/index.html)** | 단일 HTML 앱 (라우팅·컬렉션·YouTube) | — |
| ② | [01-proposal.md](docs/01-proposal.md) | 왜 만드는가, 누구를 위한가, 무엇이 다른가 | 10분 |
| ③ | [02-screens.md](docs/02-screens.md) | 화면 6개 정의서 (레이아웃 수치·상태·제스처) | 15분 |
| ④ | [00-design-system.md](docs/00-design-system.md) | 색·타이포·모션·카피 정본 | 8분 |
| ⑤ | [03-technical-review.md](docs/03-technical-review.md) | 유튜브·아이패드 제약과 대응, 검증 범위 | 8분 |
| ⑥ | [04-mvp-plan.md](docs/04-mvp-plan.md) | 3주 일정, 리스크, 열린 결정 | 5분 |
| ⑦ | [ANTIGRAVITY.md](ANTIGRAVITY.md) · [PROMPT.md](PROMPT.md) | 네이티브 빌드 프롬프트 (선택) | 20분 |

## 2. 로컬에서 실행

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

**온라인**: 사파리에서 `https://atozuser0224.github.io/vinil/` → 공유 → 홈 화면에 추가

**같은 Wi-Fi에서 로컬로** (인터넷 없이 테스트):

1. PC에서 위 서버 실행 후 `ipconfig` → `IPv4 주소` 확인 (예: `192.168.0.5`)
2. 아이패드 사파리에서 `http://192.168.0.5:5181` 접속
3. 공유 → **홈 화면에 추가**

> 유튜브 재생은 실제 네트워크가 필요합니다. 임베드가 막힌 환경에서는 판 중앙에 대체 레이블(그라디언트 커버)이 표시되고 UI는 그대로 동작합니다.

> 홈 화면에 설치하면 주소창 없는 전체화면 앱으로 실행됩니다(manifest + 서비스 워커 + 아이콘 포함, 오프라인에서도 셸 표시).

## 2-B. 배포 구조

```
prototype/  ──(push to main)──▶  GitHub Actions  ──▶  GitHub Pages
                                  .github/workflows/pages.yml
```

`prototype/`만 배포합니다. 개발용 `serve.mjs`, `make-icons.mjs`는 제외합니다. 문서와 네이티브 래퍼는 저장소에만 남습니다.

로컬에서 수정 → `git push` → 1분 뒤 사이트에 반영. 서비스 워커가 셸을 network-first로 처리하므로 새로고침 시 최신 버전을 받습니다.

## 2-C. 네이티브 앱 빌드 (선택)

| 방안 | 문서 | 상태 |
|---|---|---|
| PWA (홈 화면 추가) | 위 2절 | **자산 완비·검증 완료** (manifest·SW·아이콘) |
| Capacitor → 아이패드 직접 설치 (무료) | [ANTIGRAVITY.md](ANTIGRAVITY.md) · [docs/07-antigravity-prompt.md](docs/07-antigravity-prompt.md) | 무인 스크립트·프록시 준비 완료. **iOS 실빌드는 맥에서 미검증** |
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
├─ README.md                  ← 지금 이 문서
├─ ANTIGRAVITY.md             안티그래비티용 무인 설치 프롬프트 (선택)
├─ PROMPT.md                  일반 AI용 프롬프트 (선택)
├─ .github/workflows/pages.yml  prototype/ → GitHub Pages 배포
├─ docs/
│  ├─ 00-design-system.md     디자인 정본 (토큰·모션·카피)
│  ├─ 01-proposal.md          기획 제안서
│  ├─ 02-screens.md           화면 정의서 S1–S6
│  ├─ 03-technical-review.md  기술 검토 (제약·검증 기록)
│  ├─ 04-mvp-plan.md          MVP 범위·일정·리스크
│  ├─ 05-ios-build-guide.md   TestFlight/App Store 배포 가이드
│  ├─ 06-one-prompt-build.md  프롬프트 빌드 상세 + 증상별 해결
│  └─ 07-antigravity-prompt.md 안티그래비티 경로 상세 (동작 원리·exit code)
├─ prototype/                 ★ 배포되는 웹 앱 (단일 출처)
│  ├─ index.html              앱 본체
│  ├─ youtube.html            유튜브 프록시 (WKWebView 대응)
│  ├─ manifest.webmanifest    PWA 매니페스트
│  ├─ sw.js                   앱 셸 서비스 워커
│  ├─ icon-*.png / apple-touch-icon.png
│  ├─ make-icons.mjs          아이콘 생성기 (의존성 없음)
│  └─ serve.mjs               로컬 정적 서버
├─ app/                       Capacitor 래퍼 (iOS, 선택)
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
| **웹 배포 (GitHub Pages)** | **확인** — https://atozuser0224.github.io/vinil/ , 자산 7종 200 |
| **배포 사이트에서 유튜브 재생** | **확인** — `jNQXAC9IVRw` 0:09→0:19 완주, `aqz-KE-bpKQ` 0:13→0:43 재생 |
| 배포 사이트 HTTPS 서비스 워커 | 확인 — `activated` |
| 새로고침 후 컬렉션 복원 | 확인 — 5장 유지 |
| 오프라인 앱 셸 | 확인 — 네트워크 끊고 새로고침해도 UI 표시 |
| 세로 모드 배치 | 확인 — 834×1194, 가로 넘침 0px, 레이블 220px |
| 화면 6종 렌더 + 링크 파싱 | 확인 — 1194×834 · 834×1194 · 320 |
| iframe 프록시(앱 셸 경로) | 확인 — `?shell=native`에서 재생 |
| 임베드 차단 영상 폴백 | 확인 — 표지 + 안내 + "다시 시도" |
| 콘솔 오류 | 0 errors |
| iOS 네이티브 빌드·설치 | **미검증** — 이 환경은 Windows, Xcode 없음 |

**알려진 한계**: 4K 고용량 영상(`aqz-KE-bpKQ`)은 헤드리스 브라우저에서 약 30초 후 디코딩 오류로 폴백될 수 있습니다. 일반 사파리에서는 재현되지 않았고, 저용량 영상(`jNQXAC9IVRw`)은 끝까지 정상 재생됩니다.

자세한 근거는 [03-technical-review.md §8](docs/03-technical-review.md)에 정리했습니다.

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
