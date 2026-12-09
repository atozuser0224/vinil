# 안티그래비티(Antigravity)용 프롬프트

Xcode를 열지 않고 터미널만으로 아이패드에 설치까지 가는 프롬프트입니다.
안티그래비티 에이전트는 터미널 명령을 실행할 수 있지만 Xcode GUI 클릭은 못 하므로, 그 제약에 맞춰 작성했습니다.

---

## 사용 방법

1. 맥에서 안티그래비티를 엽니다.
2. 워크스페이스로 빈 폴더를 지정합니다(저장소는 에이전트가 클론합니다).
3. 아래 **프롬프트 블록 전체**를 붙여넣습니다.
4. 에이전트가 멈추고 물어보는 지점(Apple ID, 기기 신뢰, Developer Mode)만 직접 처리합니다.

> 터미널 자동 실행 설정이 필요할 수 있습니다. `Settings > Agent > Terminal command auto execution`에서 **Proceed in Sandbox** 또는 **Always Proceed**로 두면 중간 승인 없이 진행됩니다([Agent settings](https://antigravity.google/docs/agent-settings/)).

---

## 프롬프트 (전체 복사)

```text
VINIL 웹앱을 아이패드 네이티브 앱으로 빌드해서, 지금 이 맥에 USB로 연결된 내 아이패드에 설치하고 실행까지 해줘.

중요: 나는 Xcode 화면을 직접 클릭하지 않을 거야. 너도 Xcode GUI를 조작할 수 없으니,
반드시 터미널 명령만으로 끝내야 해. Xcode는 "설치되어 있는 도구"로만 쓰고, 창을 열지 마.

────────────────────────────────────────
저장소
────────────────────────────────────────
https://github.com/atozuser0224/vinil.git

먼저 작업 폴더에 클론해:
  git clone https://github.com/atozuser0224/vinil.git
  cd vinil

이미 클론돼 있으면 git pull 로 최신화해.

────────────────────────────────────────
네가 할 일 (순서 고정)
────────────────────────────────────────
[1] 환경 점검
    node -v                 (20 이상 필요)
    xcode-select -p         (/Applications/Xcode.app/Contents/Developer 여야 함)
    xcodebuild -version
    pod --version
    xcrun devicectl --version

    - node가 없으면 brew install node
    - xcode-select가 Command Line Tools를 가리키면:
        sudo xcode-select -s /Applications/Xcode.app
    - CocoaPods가 없으면: brew install cocoapods
    - Xcode 자체가 없으면 여기서 멈추고 나에게 알려줘. 자동 설치 불가(Apple ID 로그인 필요).

[2] 연결된 아이패드 확인
    cd app && bash deploy-ios.sh --list

    - 기기가 안 보이면 멈추고 나에게 요청해:
        "아이패드를 USB-C로 맥에 연결하고, 아이패드 화면의 '이 컴퓨터를 신뢰?'에서 신뢰를 눌러주세요"
    - 기기가 보이면 다음 단계로.

[3] 빌드 + 서명 + 설치 + 실행 (한 번에)
    bash deploy-ios.sh

    이 스크립트가 전부 처리해:
      npm install → prototype/→www 동기화 → cap add ios → cap sync
      → xcodebuild(자동 서명) → devicectl install → devicectl launch

[4] 스크립트가 팀 ID를 못 찾아서 exit code 2로 멈추면
    멈추고 나에게 이렇게 물어봐:
      "Xcode > Settings > Accounts 에서 Apple ID를 선택하면 오른쪽에 Team ID가 보입니다.
       10자리를 알려주세요. (예: ABCDE12345)"
    답을 받으면:
      bash deploy-ios.sh --team <받은값>

[5] 스크립트가 exit code 3(빌드 실패)으로 멈추면
    로그를 읽어라: /tmp/vinil-xcodebuild.log
    아래 세 경우로 갈린다. 추측하지 말고 로그의 실제 문장을 근거로 판단해.

    (a) "No profiles for 'dev.vinil.app' were found"
        → 무료 개인 계정은 기기 등록이 아직 안 된 상태다.
          이 경우에만 예외적으로 Xcode를 한 번 열어야 한다.
          나에게 이렇게 요청해:
            "Xcode를 열고 Signing & Capabilities에서 Team을 선택한 뒤 ⌘R로 한 번 실행해주세요.
             기기 등록이 끝나면 그 다음부터는 터미널만으로 됩니다."
          내가 했다고 하면 [3]부터 다시 실행해.

    (b) "requires a development team"
        → [4]의 팀 ID 절차로 돌아가.

    (c) "Command Line Tools"
        → sudo xcode-select -s /Applications/Xcode.app 후 [3] 재실행.

[6] 스크립트가 exit code 4(설치 실패)로 멈추면
    로그: /tmp/vinil-install.log
    - "Developer Mode disabled"
        → 나에게 요청: "아이패드 설정 > 개인정보 보호 및 보안 > 개발자 모드 > 켜기 (재부팅 필요)"
    - "device is locked"
        → 나에게 요청: "아이패드 잠금을 해제해주세요"
    - "not connected"
        → USB 재연결과 기기 신뢰를 요청한 뒤 재시도

[7] 설치·실행이 끝나면 검증
    xcrun devicectl device process launch --terminate-existing --device <UDID> dev.vinil.app
    로 앱이 뜨는지 확인하고, 나에게 이렇게 물어봐:
      "아이패드에서 앱이 열렸나요? 컬렉션에서 'Big Buck Bunny' 판을 탭하고
       재생 버튼을 눌렀을 때, 판 중앙 원형 레이블 안에서 영상이 재생되나요?"

    - "재생된다" → 성공. 아래 보고 형식으로 마무리.
    - "안 된다" → 지금 상태를 진단해:
        * 판 중앙에 그라디언트 표지 + "이 영상은 임베드 재생이 허용되지 않았어요" 문구가 뜨면
          → 앱은 정상이고 해당 영상만 임베드 차단된 것. "Me at the zoo"(jNQXAC9IVRw)로 재시도 요청.
        * 완전히 검은 원이면 → www/youtube.html 이 번들에 있는지 확인:
            ls ios/App/App/public/youtube.html
          없으면 bash deploy-ios.sh 재실행으로 재동기화.
        * 앱이 흰 화면이면 → cap sync 누락. bash deploy-ios.sh 재실행.

────────────────────────────────────────
절대 하지 말 것
────────────────────────────────────────
- Xcode GUI 자동화 시도(App Store 설치, Apple ID 로그인 화면 조작). 불가능하므로 사람에게 넘겨.
- Apple Developer 유료 가입 권유. 무료 개인 계정으로 충분하다(7일마다 재설치).
- 코드를 임의로 수정. 문제가 있으면 원인만 보고하고 나에게 물어봐.
- 성공했다고 추측해서 보고. 실제 명령 출력으로 확인한 것만 보고.

────────────────────────────────────────
보고 형식 (각 단계마다)
────────────────────────────────────────
[단계 N] 한 일 → 결과(성공/실패) → 근거(명령 출력 한 줄)

마지막에는 이렇게 정리해:
  - 설치된 앱: VINIL (dev.vinil.app)
  - 기기: <아이패드 이름과 UDID>
  - 서명: <Team ID>, 무료 계정 여부 / 만료 예정일(7일)
  - 재설치 명령: bash app/deploy-ios.sh --team <TEAM_ID>
  - 재생 확인 결과
  - 막힌 지점과 사람이 한 일
```

---

## 에이전트가 자동으로 못 하는 것 (사람이 1회)

| # | 지점 | 왜 | 소요 |
|---|---|---|---|
| 1 | Xcode 설치 | App Store GUI + Apple ID | 10~30분 |
| 2 | Xcode > Settings > Accounts 로그인 | GUI 보안 입력 | 2분 |
| 3 | 아이패드 USB 연결 + "신뢰" | 물리적 조작 | 30초 |
| 4 | 아이패드 Developer Mode 켜기 | 설정 앱 + 재부팅 | 2분 |
| 5 | (무료 계정 최초 1회) ⌘R 실행 | 기기 등록 프로비저닝 | 3분 |

> 5번은 **최초 한 번만**입니다. 기기가 등록되면 이후로는 `deploy-ios.sh`만으로 재설치·배포가 됩니다.

---

## 동작 원리 (왜 GUI 없이 되는가)

```
deploy-ios.sh
  ├─ node/npm        의존성 + prototype/ → www/ 동기화
  ├─ npx cap add ios  ios/ 최초 생성
  ├─ npx cap sync ios 웹 자산을 네이티브 번들로 복사
  ├─ xcodebuild       -allowProvisioningUpdates 로 자동 서명
  │                   DEVELOPMENT_TEAM / CODE_SIGN_STYLE=Automatic
  ├─ devicectl install .app 을 기기에 직접 설치
  └─ devicectl launch  번들 ID로 실행
```

`xcodebuild -allowProvisioningUpdates`가 프로비저닝 프로파일을 자동 생성합니다. 단, **기기가 Apple 계정에 등록되어 있어야** 하므로 무료 계정 최초 1회만 Xcode ⌘R이 필요합니다.

---

## 검증 상태

| 항목 | 상태 |
|---|---|
| `deploy-ios.sh` 구문 | 확인 (bash -n) |
| 기기 목록 파싱(시뮬레이터 제외, UDID 추출) | 확인 (10케이스) |
| 팀ID 검증·codesign 출력 파싱 | 확인 |
| 빌드 로그 오류 분류 3종 | 확인 |
| `--help` / `--list` 인자 처리 | 확인 |
| **xcodebuild 실제 빌드** | **미검증** — 이 환경은 Windows, Xcode 없음 |
| **devicectl 설치·실행** | **미검증** — 실기기 필요 |

미검증 두 항목이 안티그래비티 세션에서 처음 실행되는 지점입니다. 실패하면 스크립트가 exit code와 원인 힌트를 출력하도록 만들어 두었습니다(2=팀ID, 3=빌드, 4=설치).
