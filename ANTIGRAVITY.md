# 안티그래비티에 붙여넣을 프롬프트

> 사용법: 맥에서 안티그래비티를 열고, 워크스페이스로 빈 폴더를 지정한 뒤, 아래 블록 전체를 붙여넣으세요.
> 에이전트가 터미널만으로 클론→빌드→서명→설치→실행까지 합니다. Xcode 창은 열지 않습니다.
> 상세 설명과 동작 원리는 [docs/07-antigravity-prompt.md](docs/07-antigravity-prompt.md).

```text
VINIL 웹앱을 아이패드 네이티브 앱으로 빌드해서, 지금 이 맥에 USB로 연결된 내 아이패드에 설치하고 실행까지 해줘.

중요: 나는 Xcode 화면을 직접 클릭하지 않을 거야. 너도 Xcode GUI를 조작할 수 없으니,
반드시 터미널 명령만으로 끝내야 해. Xcode는 "설치되어 있는 도구"로만 쓰고, 창을 열지 마.

─────────────── 저장소 ───────────────
https://github.com/atozuser0224/vinil.git

먼저 작업 폴더에 클론해:
  git clone https://github.com/atozuser0224/vinil.git
  cd vinil

이미 클론돼 있으면 git pull 로 최신화해.

─────────────── 네가 할 일 (순서 고정) ───────────────

[1] 환경 점검
    node -v                 (20 이상 필요)
    xcode-select -p         (/Applications/Xcode.app/Contents/Developer 여야 함)
    xcodebuild -version
    pod --version
    xcrun devicectl --version

    - node가 없으면 brew install node
    - xcode-select가 Command Line Tools를 가리키면: sudo xcode-select -s /Applications/Xcode.app
    - CocoaPods가 없으면: brew install cocoapods
    - Xcode 자체가 없으면 여기서 멈추고 나에게 알려줘. 자동 설치 불가.

[2] 연결된 아이패드 확인
    cd app && bash deploy-ios.sh --list

    - 기기가 안 보이면 멈추고 나에게 요청해:
        "아이패드를 USB-C로 맥에 연결하고, 아이패드 화면의 '이 컴퓨터를 신뢰?'에서 신뢰를 눌러주세요"

[3] 빌드 + 서명 + 설치 + 실행 (한 번에)
    bash deploy-ios.sh

    이 스크립트가 전부 처리해:
      npm install → prototype/→www 동기화 → cap add ios → cap sync
      → xcodebuild(자동 서명) → devicectl install → devicectl launch

[4] exit code 2 로 멈추면 (팀 ID 못 찾음)
    나에게 물어봐:
      "Xcode > Settings > Accounts 에서 Apple ID를 선택하면 오른쪽에 Team ID가 보입니다.
       10자리를 알려주세요. (예: ABCDE12345)"
    답을 받으면: bash deploy-ios.sh --team <받은값>

[5] exit code 3 으로 멈추면 (빌드 실패)
    로그를 읽어라: /tmp/vinil-xcodebuild.log
    추측하지 말고 로그의 실제 문장으로 판단해.

    (a) "No profiles for 'dev.vinil.app' were found"
        → 무료 개인 계정은 기기 등록이 아직 안 된 상태. 이 경우만 Xcode가 필요하다.
          나에게 요청: "Xcode를 열고 Signing & Capabilities에서 Team을 선택한 뒤 ⌘R로 한 번 실행해주세요.
                       기기 등록이 끝나면 그 다음부터는 터미널만으로 됩니다."
          내가 했다고 하면 [3]부터 다시.

    (b) "requires a development team" → [4]로.

    (c) "Command Line Tools" → sudo xcode-select -s /Applications/Xcode.app 후 [3] 재실행.

[6] exit code 4 로 멈추면 (설치 실패)
    로그: /tmp/vinil-install.log
    - "Developer Mode disabled"
        → 나에게 요청: "아이패드 설정 > 개인정보 보호 및 보안 > 개발자 모드 > 켜기 (재부팅 필요)"
    - "device is locked" → 나에게 요청: "아이패드 잠금을 해제해주세요"
    - "not connected"    → USB 재연결과 기기 신뢰를 요청한 뒤 재시도

[7] 설치·실행이 끝나면 검증
    나에게 물어봐:
      "아이패드에서 앱이 열렸나요? 컬렉션에서 'Big Buck Bunny' 판을 탭하고
       재생 버튼을 눌렀을 때, 판 중앙 원형 레이블 안에서 영상이 재생되나요?"

    - "재생된다" → 성공. 아래 보고 형식으로 마무리.
    - "안 된다" → 진단해:
        * 그라디언트 표지 + "이 영상은 임베드 재생이 허용되지 않았어요" 가 뜨면
          → 앱은 정상, 영상만 차단. "Me at the zoo"(jNQXAC9IVRw)로 재시도 요청.
        * 완전히 검은 원이면 → ls ios/App/App/public/youtube.html 확인. 없으면 재실행.
        * 흰 화면이면 → cap sync 누락. bash deploy-ios.sh 재실행.

─────────────── 절대 하지 말 것 ───────────────
- Xcode GUI 자동화 시도(App Store 설치, Apple ID 로그인 조작). 불가능하므로 사람에게 넘겨.
- Apple Developer 유료 가입 권유. 무료 개인 계정으로 충분하다(7일마다 재설치).
- 코드를 임의로 수정. 문제가 있으면 원인만 보고하고 나에게 물어봐.
- 성공했다고 추측해서 보고. 실제 명령 출력으로 확인한 것만 보고.

─────────────── 보고 형식 (각 단계마다) ───────────────
[단계 N] 한 일 → 결과(성공/실패) → 근거(명령 출력 한 줄)

마지막 정리:
  - 설치된 앱: VINIL (dev.vinil.app)
  - 기기: <아이패드 이름과 UDID>
  - 서명: <Team ID>, 무료 계정 여부 / 만료 예정일(7일)
  - 재설치 명령: bash app/deploy-ios.sh --team <TEAM_ID>
  - 재생 확인 결과
  - 막힌 지점과 사람이 한 일
```
