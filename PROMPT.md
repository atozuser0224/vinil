# 프롬프트 하나로 아이패드에 설치 (맥용)

아래 블록을 그대로 복사해서 맥에서 AI에게 붙여넣으세요.
저장소를 클론해서 빌드하고, USB로 연결한 아이패드에 설치까지 진행합니다.

---

## 1. 프롬프트 (이 블록 전체를 복사)

```text
VINIL 웹앱을 아이패드 네이티브 앱으로 빌드해서 내 아이패드에 설치해줘.
배포는 필요 없고, 이 맥에 연결된 아이패드 1대에서 동작하면 돼.

저장소: https://github.com/atozuser0224/vinil.git

순서:

1) 클론
   git clone https://github.com/atozuser0224/vinil.git
   cd vinil

2) 환경 확인
   - node 20+, Xcode(전체 앱, Command Line Tools 아님), CocoaPods 확인
   - Xcode가 없으면 나에게 먼저 알려줘 (App Store 설치가 필요해서 자동화 불가)
   - CocoaPods가 없으면 brew install cocoapods

3) 빌드
   cd app
   bash build-ios.sh
   - 이 스크립트가 npm install, prototype/→www 동기화, ios/ 생성, cap sync를 전부 함
   - 처음 한 번은 1~3분 걸림
   - 실패하면 에러 메시지를 그대로 보여주고 멈춰

4) 서명
   - Xcode > Settings > Accounts 에서 내 Apple ID의 Team ID를 확인해줘
   - 확인했으면: node xcode-sign/apply-signing.mjs "TEAM_ID" dev.vinil.app
   - 무료 개인 계정이면 7일마다 재설치가 필요하다고 나에게 알려줘

5) 아이패드 연결 확인
   xcrun xctrace list devices
   - 내 아이패드가 안 보이면 USB 연결과 기기에서 "신뢰" 누르기를 안내해줘

6) Xcode에서 실행
   npx cap open ios
   - Destination을 내 아이패드로 선택
   - ⌘R

7) 설치 후 확인 (중요)
   - 아이패드에서 앱 실행
   - 컬렉션에서 "Big Buck Bunny" 판을 탭 → 재생 버튼
   - 판 중앙 원형 레이블 안에서 영상이 실제로 재생되는지 확인
   - 안 되면 화면을 스크린샷으로 찍어서 보여주고, 무엇이 문제인지 진단해줘

주의: WKWebView 안에서 유튜브가 Error 153으로 막힐 수 있음.
youtube.html 프록시가 이미 준비되어 있고 앱이 자동으로 그 경로를 씀(?shell=native 로 확인 가능).
그래도 안 되면 docs/06-one-prompt-build.md 의 "증상별 해결" 표를 참고해줘.

각 단계마다 무엇을 했고 결과가 어땠는지 짧게 보고해줘.
에러를 만나면 추측하지 말고 로그를 먼저 확인해줘.
```

---

## 2. 저장소를 넘기는 방식 (택 1)

| 방식 | 맥 담당자가 하는 일 | 비고 |
|---|---|---|
| **공개 저장소** (현재) | `git clone https://github.com/atozuser0224/vinil.git` | 별도 초대 불필요. 누구나 받을 수 있음 |
| 협업자 초대 | GitHub에서 Collaborator 추가 후 클론 | 비공개로 돌릴 때 |
| ZIP 전달 | 저장소 → Code → Download ZIP | git 없이도 가능. 단 업데이트 받기 어려움 |

현재 저장소는 **공개**입니다. 비공개로 바꾸려면 GitHub 설정에서 전환하고, 담당자를 Collaborator로 초대해야 클론이 됩니다.

---

## 3. 사람이 직접 할 일 (3가지)

프롬프트가 대부분 처리하지만, 아래 셋은 물리적/계정 문제라 사람이 해야 합니다.

| # | 할 일 | 소요 |
|---|---|---|
| 1 | 아이패드를 **USB-C 케이블로 맥에 연결**하고 아이패드의 "이 컴퓨터를 신뢰?"에서 **신뢰** | 30초 |
| 2 | Xcode > Settings > Accounts 에 **Apple ID 로그인** | 2분 |
| 3 | 첫 실행 후 아이패드 **설정 > 일반 > VPN 및 기기 관리 > 개발자 앱 > 본인 계정 > 신뢰** | 30초 |

> 무료 Apple ID로도 본인 아이패드에 설치됩니다. 단 **서명이 7일 후 만료**되어 앱이 안 열립니다. 그때 ⌘R로 다시 설치하면 됩니다. 매주 재설치가 번거로우면 Apple Developer Program(연 99 USD)에서 1년 유효 + TestFlight 배포가 가능합니다.

---

## 4. 클론에 포함되는 것 / 안 되는 것

`.gitignore` 정책상 아래는 저장소에 없고, 빌드 시 자동 생성됩니다.

| 항목 | 저장소 | 설명 |
|---|---|---|
| `prototype/` | 포함 | **유일한 소스**. 여기만 고치면 된다 |
| `app/build-ios.sh`, `capacitor.config.json` | 포함 | 빌드·설정 |
| `app/www/` | 미포함 | `npm install` 시 `prototype/`에서 자동 복사 |
| `app/ios/` | 미포함 | `build-ios.sh`가 `cap add ios`로 최초 1회 생성 |
| `app/node_modules/` | 미포함 | `npm install`로 설치 |

> 그래서 맥에서는 **반드시 `app/`에서 `bash build-ios.sh`를 먼저 실행**해야 합니다. `ios/` 폴더가 없어서 Xcode로 바로 열면 안 됩니다.

---

## 5. 검증 상태 (정직 기록)

| 항목 | 상태 |
|---|---|
| 공개 저장소 클론 | **확인** — 새 폴더에 클론 후 36개 파일 확인 |
| `npm install` → `www/` 자동 생성 | **확인** — postinstall이 8개 파일 복사 |
| `npx cap doctor` | **확인** — 설정 오류(TypeScript 누락) 발견 후 JSON 전환으로 수정 |
| `npx cap config` 설정 파싱 | **확인** — `iosScheme: https`, `allowNavigation` 유튜브 도메인 반영 |
| `npx cap sync` | **확인** — "Sync finished" |
| `build-ios.sh` 문법·점검 로직 | 확인 (bash -n, JSON 파싱 검증) |
| **`cap add ios` / Xcode 빌드** | **미검증** — 이 환경은 Windows이며 Xcode가 없음 |
| **아이패드 실기기 설치·재생** | **미검증** — 맥에서 확인 필요 |

마지막 두 항목이 이 프롬프트가 맥에서 증명해야 하는 지점입니다. 막히면 에러 메시지나 스크린샷을 보내주세요.
