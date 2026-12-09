# 프롬프트 하나로 아이패드에 설치 (맥용)

아래 블록을 그대로 복사해서 맥에서 AI에게 붙여넣으세요. 빌드부터 아이패드 설치까지 진행합니다.

```text
VINIL 웹앱을 아이패드 네이티브 앱으로 빌드해서 내 아이패드에 설치해줘.

작업 폴더: 지금 열려 있는 저장소 루트 (app/ 폴더가 들어 있어)
목표: Mac에서 빌드 → USB 연결된 아이패드에 직접 설치. 배포는 불필요.

순서:
1) 환경 확인: node 20+, Xcode, CocoaPods. 없으면 brew로 설치. Xcode 없으면 나에게 알려줘.
2) cd app && bash build-ios.sh
   (의존성 설치, prototype/→www 동기화, ios/ 생성, cap sync를 자동 수행)
   실패하면 에러 그대로 보여주고 멈춰.
3) 서명: Xcode > Settings > Accounts 에서 Team ID 확인 후
   node xcode-sign/apply-signing.mjs "TEAM_ID" dev.vinil.app
4) 기기 확인: xcrun xctrace list devices 로 내 아이패드가 보이는지 확인.
   안 보이면 USB 연결·기기에서 "신뢰" 누르기를 안내.
5) npx cap open ios → Destination을 내 아이패드로 → ⌘R
6) 확인: 앱에서 컬렉션의 "Big Buck Bunny" 판 탭 → 재생 버튼 →
   판 중앙 원형 레이블 안에서 영상이 실제로 재생되는지 확인.
   안 되면 스크린샷 찍어서 보여줘.

참고: WKWebView에서 유튜브가 Error 153으로 막힐 수 있음.
youtube.html 프록시가 이미 준비되어 있고 앱이 자동으로 그 경로를 씀.
그래도 안 되면 docs/06-one-prompt-build.md 의 "증상별 해결" 표를 참고.

각 단계마다 무엇을 했고 결과가 어땠는지 짧게 보고해줘.
```

## 사람이 직접 할 일

| # | 할 일 | 이유 |
|---|---|---|
| 1 | 아이패드를 USB-C로 맥에 연결 + "신뢰" | 물리적 연결 |
| 2 | Xcode > Settings > Accounts에 Apple ID 로그인 | 서명 계정 |
| 3 | 첫 실행 후 설정 > 일반 > VPN 및 기기 관리 > 개발자 앱 > 신뢰 | 서명 신뢰 |

무료 Apple ID로도 본인 아이패드에 설치됩니다. 서명이 **7일 후 만료**되므로 그때 ⌘R로 재설치해야 합니다.

## 전체 문서

상세한 증상별 해결과 검증 기록은 [06-one-prompt-build.md](06-one-prompt-build.md)에 있습니다.
