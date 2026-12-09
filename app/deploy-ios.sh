#!/usr/bin/env bash
#
# VINIL — Xcode GUI 없이 빌드 → 서명 → 아이패드 설치 → 실행
#
#   bash app/deploy-ios.sh                 # 팀 ID 자동 감지
#   bash app/deploy-ios.sh --team ABCDE12345
#   bash app/deploy-ios.sh --list          # 연결된 기기만 보기
#
# 에이전트(안티그래비티 등)가 Xcode를 열지 않고 끝까지 가도록 만든 경로다.
# GUI가 필요한 지점(Apple ID 로그인, 기기 "신뢰", Developer Mode)만 사람이 한다.
#
set -uo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$HERE" || exit 1

BOLD=$'\033[1m'; DIM=$'\033[2m'; RED=$'\033[31m'; GRN=$'\033[32m'; YEL=$'\033[33m'; RST=$'\033[0m'
step() { printf '\n%s▸ %s%s\n' "$BOLD" "$1" "$RST"; }
ok()   { printf '  %s✓%s %s\n' "$GRN" "$RST" "$1"; }
warn() { printf '  %s!%s %s\n' "$YEL" "$RST" "$1"; }
die()  { printf '\n%s✗ %s%s\n' "$RED" "$1" "$RST"; exit "${2:-1}"; }

TEAM_ARG=""
LIST_ONLY=0
while [ $# -gt 0 ]; do
  case "$1" in
    --team) TEAM_ARG="${2:-}"; shift 2 ;;
    --list) LIST_ONLY=1; shift ;;
    -h|--help) sed -n '2,12p' "$0"; exit 0 ;;
    *) die "알 수 없는 옵션: $1" ;;
  esac
done

printf '%sVINIL — 무인 빌드·설치%s\n' "$BOLD" "$RST"

# ─────────────────────────────────────────────────────────────
# 0. 기기 목록만 보기
# ─────────────────────────────────────────────────────────────
list_devices() {
  local out
  out="$(xcrun xctrace list devices 2>/dev/null || true)"
  # "== Devices ==" 이후, "== Simulators ==" 이전 줄만 남긴다.
  printf '%s' "$out" | awk '
    /^== Devices ==/ { on=1; next }
    /^== Simulators ==/ { on=0 }
    on && /\(/ { print }
  '
}

if [ "$LIST_ONLY" = "1" ]; then
  step "연결된 기기"
  list_devices | sed 's/^/  /'
  exit 0
fi

# ─────────────────────────────────────────────────────────────
# 1. 도구 확인
# ─────────────────────────────────────────────────────────────
step "1/7 도구 확인"

command -v node >/dev/null 2>&1 || die "node 가 없습니다. https://nodejs.org 에서 LTS를 설치하세요."
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ] || die "node 20 이상 필요 (현재 $(node -v))"
ok "node $(node -v)"

if ! command -v xcodebuild >/dev/null 2>&1; then
  die "Xcode가 없습니다. App Store에서 Xcode를 설치하세요(GUI 필요)."
fi

DEV_DIR="$(xcode-select -p 2>/dev/null || echo '')"
case "$DEV_DIR" in
  *Xcode.app/Contents/Developer) ok "xcode-select → $DEV_DIR" ;;
  *)
    die "xcode-select가 Command Line Tools를 가리킵니다. 'sudo xcode-select -s /Applications/Xcode.app' 실행 후 다시 시도하세요."
    ;;
esac
ok "$(xcodebuild -version | head -1)"

if xcodebuild -checkFirstLaunchStatus >/dev/null 2>&1; then :; else
  die "Xcode 라이선스 동의가 필요합니다. 'sudo xcodebuild -license accept' (GUI 1회 필요)"
fi

command -v pod >/dev/null 2>&1 && ok "CocoaPods $(pod --version | tr -d '\n')" \
  || warn "CocoaPods 없음 → 'brew install cocoapods' 필요할 수 있습니다."

# devicectl 은 Xcode 15+ 에서 제공된다.
if ! xcrun devicectl --version >/dev/null 2>&1; then
  die "xcrun devicectl 을 사용할 수 없습니다. Xcode 15 이상이 필요합니다."
fi
ok "devicectl 사용 가능"

# ─────────────────────────────────────────────────────────────
# 2. 웹 자산 + 네이티브 프로젝트 준비
# ─────────────────────────────────────────────────────────────
step "2/7 프로젝트 준비"

[ -f package.json ] || die "app/package.json 이 없습니다. 저장소 루트에서 실행 중인지 확인하세요."

if [ ! -d node_modules ]; then
  printf '  npm install …\n'
  npm install --no-audit --no-fund >/dev/null 2>&1 || die "npm install 실패"
fi
ok "의존성 준비"

node scripts/sync-web.mjs || die "웹 자산 동기화 실패"
ok "prototype/ → www 동기화"

if [ ! -d ios ]; then
  printf '  iOS 프로젝트 생성 중(1~3분)…\n'
  npx cap add ios >/tmp/vinil-cap-add.log 2>&1 || { tail -20 /tmp/vinil-cap-add.log; die "cap add ios 실패"; }
fi
ok "ios/ 준비"

npx cap sync ios >/tmp/vinil-cap-sync.log 2>&1 || { tail -20 /tmp/vinil-cap-sync.log; die "cap sync 실패"; }
ok "cap sync 완료"

# ─────────────────────────────────────────────────────────────
# 3. 팀 ID 결정
# ─────────────────────────────────────────────────────────────
step "3/7 서명 팀 결정"

TEAM_ID="${TEAM_ARG:-${DEVELOPMENT_TEAM:-}}"

if [ -z "$TEAM_ID" ]; then
  # 1) 기존 프로젝트에 이미 설정돼 있으면 재사용
  if [ -f ios/App/App.xcodeproj/project.pbxproj ]; then
    TEAM_ID="$(grep -o 'DEVELOPMENT_TEAM = [A-Z0-9]\{10\}' ios/App/App.xcodeproj/project.pbxproj 2>/dev/null \
      | head -1 | awk '{print $3}')"
  fi
fi

if [ -z "$TEAM_ID" ]; then
  # 2) Xcode에 로그인된 계정에서 추출 시도
  TEAM_ID="$(security find-identity -v -p codesigning 2>/dev/null \
    | grep -o '([A-Z0-9]\{10\})' | head -1 | tr -d '()' || true)"
fi

if [ -z "$TEAM_ID" ]; then
  cat <<'EOM'
  ✗ 팀 ID를 자동으로 찾지 못했습니다.

  맥에서 한 번만 알려주세요(코드 없이 확인 가능):
    Xcode > Settings > Accounts > Apple ID 선택 > 오른쪽 Team ID

  확인했으면 아래처럼 실행하면 됩니다.
    bash app/deploy-ios.sh --team ABCDE12345

  또는 Xcode에 Apple ID가 아직 없다면(최초 1회, GUI 필요):
    Xcode > Settings > Accounts > + > Apple ID 로그인
EOM
  exit 2
fi

[ ${#TEAM_ID} -eq 10 ] || die "팀 ID 형식이 아닙니다: '$TEAM_ID' (영문 대문자/숫자 10자리)"
ok "TEAM_ID = $TEAM_ID"

BUNDLE_ID="$(node -p "JSON.parse(require('fs').readFileSync('capacitor.config.json','utf8')).appId" 2>/dev/null || echo 'dev.vinil.app')"
ok "BUNDLE_ID = $BUNDLE_ID"

# ─────────────────────────────────────────────────────────────
# 4. 기기 확인
# ─────────────────────────────────────────────────────────────
step "4/7 아이패드 확인"

DEVICES_RAW="$(list_devices)"
[ -n "$DEVICES_RAW" ] || die "연결된 기기가 없습니다. USB-C로 연결하고 아이패드에서 '신뢰'를 누르세요.

  확인: bash app/deploy-ios.sh --list"

# 마지막 UDID 형태를 기기 ID로 사용(여러 대면 첫 번째)
DEVICE_UDID="$(printf '%s' "$DEVICES_RAW" | grep -o '([0-9A-Fa-f-]\{20,\})$' | tr -d '()' | head -1)"

if [ -z "$DEVICE_UDID" ]; then
  printf '%s\n' "$DEVICES_RAW" | sed 's/^/  /'
  die "기기 UDID를 찾지 못했습니다. 위 목록을 확인하세요."
fi
ok "기기 UDID = $DEVICE_UDID"

# Developer Mode 는 iOS 16+ 에서 설치 필수다.
if ! xcrun devicectl device info lockState --device "$DEVICE_UDID" >/dev/null 2>&1; then
  warn "기기 상태를 읽지 못했습니다. Developer Mode가 꺼져 있으면 설치가 실패합니다."
  warn "아이패드: 설정 > 개인정보 보호 및 보안 > 개발자 모드 > 켜기 (재부팅 필요)"
fi

# ─────────────────────────────────────────────────────────────
# 5. 빌드
# ─────────────────────────────────────────────────────────────
step "5/7 빌드 (Debug, 기기용)"

WORKSPACE="ios/App/App.xcworkspace"
[ -d "$WORKSPACE" ] || WORKSPACE="ios/App/App.xcodeproj"
[ -e "$WORKSPACE" ] || die "Xcode 프로젝트를 찾지 못했습니다."

rm -rf build
set -o pipefail
xcodebuild \
  -project "$WORKSPACE" -scheme App -configuration Debug \
  -destination 'generic/platform=iOS' \
  -derivedDataPath build \
  -allowProvisioningUpdates \
  CODE_SIGN_STYLE=Automatic \
  DEVELOPMENT_TEAM="$TEAM_ID" \
  > /tmp/vinil-xcodebuild.log 2>&1
STATUS=$?
set +o pipefail

if [ $STATUS -ne 0 ]; then
  echo
  grep -E 'error:|requires a provisioning profile|No profiles for|Signing for' /tmp/vinil-xcodebuild.log | head -12 | sed 's/^/  /'
  cat <<'EOM'

  ✗ 빌드 실패. 위 메시지로 원인이 갈립니다.

    "No profiles for 'dev.vinil.app' were found"
      → 무료 개인 계정은 기기 등록이 먼저 필요합니다.
        Xcode > Settings > Accounts 에서 계정 로그인 후,
        한 번만 Xcode를 열어 ⌘R로 실행하면 기기가 자동 등록됩니다.
        그 뒤로는 이 스크립트만으로 됩니다.

    "requires a development team"
      → --team 값이 틀렸습니다: bash app/deploy-ios.sh --team ABCDE12345

    "Command Line Tools"
      → sudo xcode-select -s /Applications/Xcode.app

  전체 로그: /tmp/vinil-xcodebuild.log
EOM
  exit 3
fi
ok "빌드 완료"

APP_PATH="$(find build/Build/Products -maxdepth 2 -name 'App.app' -type d 2>/dev/null | head -1)"
[ -n "$APP_PATH" ] || die "App.app 을 찾지 못했습니다. (build/Build/Products 확인)"
ok "산출물: $APP_PATH"

# ─────────────────────────────────────────────────────────────
# 6. 설치
# ─────────────────────────────────────────────────────────────
step "6/7 아이패드에 설치"

if ! xcrun devicectl device install app --device "$DEVICE_UDID" "$APP_PATH" > /tmp/vinil-install.log 2>&1; then
  tail -15 /tmp/vinil-install.log | sed 's/^/  /'
  cat <<'EOM'

  ✗ 설치 실패.

    "Developer Mode disabled"
      → 아이패드: 설정 > 개인정보 보호 및 보안 > 개발자 모드 > 켜기 → 재부팅

    "device is locked"
      → 아이패드 잠금을 해제하고 다시 실행

    "not connected" / "unavailable"
      → USB 케이블을 다시 꽂고, 기기에서 "신뢰"를 누른 뒤 재시도
EOM
  exit 4
fi
ok "설치 완료"

# ─────────────────────────────────────────────────────────────
# 7. 실행
# ─────────────────────────────────────────────────────────────
step "7/7 앱 실행"

if xcrun devicectl device process launch --terminate-existing --device "$DEVICE_UDID" "$BUNDLE_ID" > /tmp/vinil-launch.log 2>&1; then
  ok "앱 실행됨 ($BUNDLE_ID)"
else
  warn "자동 실행은 실패했습니다. 아이패드 홈 화면에서 VINIL 아이콘을 직접 눌러주세요."
  tail -5 /tmp/vinil-launch.log | sed 's/^/    /'
fi

cat <<EOM

${GRN}${BOLD}완료: 아이패드에서 VINIL 이 설치되어 실행 중입니다.${RST}

  확인할 것
    1) 컬렉션에서 "Big Buck Bunny" 판 탭 → 재생 버튼
    2) 판 중앙 원형 레이블 안에서 영상이 실제로 재생되는지

  무료 Apple ID 서명은 7일 후 만료됩니다. 그때 이 스크립트를 다시 실행하면 됩니다.
    bash app/deploy-ios.sh --team $TEAM_ID

EOM
