# 맥에서 프롬프트 하나로 아이패드에 설치하기

이 문서 한 장만 있으면 됩니다. 맥 앞에 앉은 사람이 아래 **프롬프트 블록**을 복사해 AI에게 붙여넣으면, 클론부터 아이패드 설치까지 끝냅니다.

> 저장소: `https://github.com/atozuser0224/vinil.git` (공개)

---

## 1. 프롬프트 (복사해서 그대로 붙여넣기)

```text
VINIL이라는 웹앱을 아이패드 네이티브 앱으로 빌드해서 내 아이패드에 설치해줘.

저장소: https://github.com/atozuser0224/vinil.git
목표: Mac에서 클론→빌드하고, USB로 연결한 아이패드에 직접 설치까지. 배포는 안 해도 돼.

다음 순서로 진행해줘:

0) 클론
   git clone https://github.com/atozuser0224/vinil.git
   cd vinil

1) 환경 확인
   - node 20 이상, Xcode, CocoaPods가 있는지 확인
   - 없으면 brew로 설치하고, Xcode가 없으면 나에게 먼저 알려줘

2) 빌드 준비
   cd app
   bash build-ios.sh
   - 이 스크립트가 의존성 설치, prototype/ → www 동기화, ios/ 생성, cap sync를 모두 해줘
   - 중간에 실패하면 에러 메시지를 그대로 보여주고 멈춰

3) 서명 설정
   - Xcode > Settings > Accounts 에서 내 Apple ID의 Team ID를 확인해줘
   - 확인했으면: node xcode-sign/apply-signing.mjs "TEAM_ID" dev.vinil.app
   - 무료 계정이면 7일마다 재설치가 필요하다고 안내해줘

4) 아이패드 연결 확인
   - xcrun xctrace list devices 로 내 아이패드가 보이는지 확인
   - 안 보이면 USB 연결과 기기에서 "신뢰" 누르기를 안내해줘

5) Xcode에서 실행
   - npx cap open ios 로 Xcode 열고
   - Destination을 내 아이패드로 설정
   - ⌘R

6) 설치 후 확인
   - 아이패드에서 앱이 열리면, 컬렉션의 "Big Buck Bunny" 판을 탭
   - 재생 버튼을 눌러 판 중앙 레이블 안에서 영상이 실제로 재생되는지 확인
   - 안 되면 화면을 스크린샷으로 찍어서 나에게 보여줘

중요: 유튜브 임베드가 WKWebView에서 Error 153으로 막힐 수 있어.
그 경우에는 이미 youtube.html 프록시가 준비되어 있으니, 앱이 자동으로 그 경로를 쓰는지 확인해줘.
그래도 안 되면 docs/06-one-prompt-build.md 의 "증상별 해결" 표를 보고 조치해줘.

각 단계마다 무엇을 했고 결과가 어땠는지 짧게 보고해줘.
```

---

## 2. 사람이 직접 할 일 (3가지만)

프롬프트가 대부분 처리하지만, 아래 셋은 물리적/계정 문제라 사람이 해야 합니다.

| # | 할 일 | 소요 |
|---|---|---|
| 1 | 아이패드를 **USB-C 케이블로 맥에 연결**하고, 아이패드 화면의 "이 컴퓨터를 신뢰?"에서 **신뢰** 누르기 | 30초 |
| 2 | Xcode > Settings > Accounts 에 **Apple ID 로그인** (무료 계정 가능) | 2분 |
| 3 | 첫 실행 시 아이패드 **설정 > 일반 > VPN 및 기기 관리 > 개발자 앱 > 본인 계정 > 신뢰** | 30초 |

> 무료 Apple ID로도 본인 아이패드에 설치됩니다. 단 **서명이 7일 후 만료**되어 앱이 안 열립니다. 그때 ⌘R로 다시 설치하면 됩니다. 매주 재설치가 번거로우면 Apple Developer Program(연 99 USD)에 가입하면 1년 유효 + TestFlight 배포가 가능합니다.

---

## 3. 무슨 일이 일어나는가 (기술 요약)

```
prototype/                 ← 유일한 소스. 여기만 고치면 된다
  index.html               앱 본체 (라우팅·턴테이블·컬렉션)
  youtube.html             유튜브 프록시 (WKWebView 대응)
  manifest / sw / 아이콘    PWA 자산
        │
        │  node scripts/sync-web.mjs
        ▼
app/www/                   ← 빌드 시 자동 생성 (직접 수정 금지)
        │
        │  npx cap sync ios
        ▼
app/ios/                   ← Xcode 프로젝트 (최초 1회 생성)
        │
        │  Xcode ⌘R
        ▼
아이패드
```

### 재생 경로가 두 개인 이유

| 환경 | 경로 | 상태 |
|---|---|---|
| 일반 브라우저(Safari·Chrome) | YouTube IFrame API 직접 호출 | **검증 완료** |
| 앱 셸(WKWebView) | `youtube.html` 프록시 경유 | **검증 완료**(모드 강제 테스트) |

WKWebView 안에서 IFrame API를 직접 쓰면 유튜브가 출처를 검증하지 못해 `Error 153`을 반환하는 사례가 보고되어 있습니다. `youtube.html`은 앱과 같은 출처에서 유튜브를 초기화하고, 재생 명령·상태·재생시간을 `postMessage`로 주고받습니다.

앱은 `isNativeShell()`로 환경을 감지해 자동으로 프록시 모드를 씁니다. 별도 설정은 필요 없습니다.

---

## 4. 증상별 해결

| 증상 | 원인 | 해결 |
|---|---|---|
| `command not found: node` | Node 미설치 | `brew install node` |
| `xcodebuild: error: tool 'xcodebuild' requires Xcode` | Command Line Tools만 설치됨 | App Store에서 Xcode 설치 후 `sudo xcode-select -s /Applications/Xcode.app` |
| `cap add ios` 실패 | Xcode 라이선스 미동의 | `sudo xcodebuild -license accept` |
| `pod: command not found` | CocoaPods 미설치 | `brew install cocoapods` |
| 아이패드가 Destination에 안 보임 | 케이블/신뢰 문제 | USB 재연결, 기기에서 "신뢰", Xcode > Window > Devices 확인 |
| `Signing for "App" requires a development team` | 팀 미설정 | `node xcode-sign/apply-signing.mjs "TEAM_ID"` 또는 Xcode에서 Team 선택 |
| 앱은 열리는데 **영상이 안 나옴** (검은 원) | 임베드 차단 또는 프록시 실패 | 아래 5절 |
| 앱이 흰 화면 | 자산 누락 | `cd app && node scripts/sync-web.mjs && npx cap sync ios` 후 재빌드 |
| "신뢰할 수 없는 개발자" | 서명 미신뢰 | 설정 > 일반 > VPN 및 기기 관리 > 개발자 앱 > 신뢰 |
| 7일 후 앱이 안 열림 | 무료 서명 만료 | Xcode에서 ⌘R 재설치(또는 유료 계정) |
| 소리가 안 남 / 음소거 | 아이패드 무음 스위치·집중 모드 | 제어센터 확인. iOS는 하드웨어 무음 시 영상도 무음 |
| 잠금화면에서 멈춤 | **정상 동작** | iframe 구조의 필연. 제품 전제로 수용(안내 화면에 고지됨) |

### 5. 영상이 안 나올 때 진단 순서

1. **다른 영상으로 시도** — `fJ9rUzIMcZQ`(Bohemian Rhapsody)는 임베드가 막혀 있을 수 있습니다. `aqz-KE-bpKQ`(Big Buck Bunny)로 확인하세요.
2. **폴백이 뜨는지 확인** — 검은 원 대신 그라디언트 표지 + "이 영상은 임베드 재생이 허용되지 않았어요" 문구가 뜨면 앱은 정상이고 영상만 차단된 것입니다.
3. **프록시 로드 확인** — Xcode 콘솔에서 `youtube.html`이 로드되는지 확인. 안 되면 `www/`에 파일이 있는지 확인: `ls app/www/youtube.html`
4. **네트워크 확인** — 앱은 오프라인에서 UI만 뜹니다. 와이파이가 잡혀 있는지 확인하세요.

---

## 5. 검증 상태 (정직 기록)

| 항목 | 상태 |
|---|---|
| 웹 UI·라우팅·컬렉션·폴백 | 확인 (Chromium 1194×834 / 834×1194 / 320) |
| IFrame API 직접 재생 | 확인 (`aqz-KE-bpKQ`) |
| 프록시 모드 재생 | **확인** (`?shell=native` 강제 모드, 0:03/10:34 진행) |
| PWA 설치·오프라인 셸 | 확인 |
| `build-ios.sh` 문법·설정 점검 | 확인 (bash -n, 검증 로직 실행) |
| `apply-signing.mjs` 팀ID 규칙 | 확인 (8개 케이스) |
| **실제 iOS 빌드·아이패드 설치** | **미검증** — 이 환경은 Windows이며 Xcode가 없습니다 |
| **WKWebView 실기기 재생** | **미검증** — 프록시 경로는 데스크톱에서 검증했으나 실기기 확인 필요 |

마지막 두 항목이 이 문서의 프롬프트가 맥에서 확인해야 하는 지점입니다.
