#!/usr/bin/env bash
#
# VINIL — 맥에서 한 번에 빌드하고 아이패드에 설치한다.
#
#   bash app/build-ios.sh
#
# 하는 일
#   1. 도구 확인 (node, xcodebuild, CocoaPods)
#   2. 의존성 설치 + prototype/ → app/www 동기화
#   3. Capacitor iOS 프로젝트 생성(없을 때만)
#   4. 유튜브 프록시/임베드 사전 점검 요약 출력
#   5. Xcode 프로젝트를 열어 서명 후 실행하도록 안내
#
# 옵션
#   SKIP_XCODE_OPEN=1   Xcode를 자동으로 열지 않는다
#   FORCE_CLEAN=1       www/ 를 지우고 다시 동기화한다
#
set -uo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"
cd "$HERE" || exit 1

BOLD=$'\033[1m'; DIM=$'\033[2m'; RED=$'\033[31m'; GRN=$'\033[32m'; YEL=$'\033[33m'; RST=$'\033[0m'
step() { printf '\n%s▸ %s%s\n' "$BOLD" "$1" "$RST"; }
ok()   { printf '  %s✓%s %s\n' "$GRN" "$RST" "$1"; }
warn() { printf '  %s!%s %s\n' "$YEL" "$RST" "$1"; }
die()  { printf '\n%s✗ %s%s\n' "$RED" "$1" "$RST"; exit 1; }

printf '%sVINIL — iOS 빌드%s\n' "$BOLD" "$RST"
printf '%s저장소: %s%s\n' "$DIM" "$ROOT" "$RST"

# ─────────────────────────────────────────────────────────────
step "1/5 도구 확인"

command -v node >/dev/null 2>&1 || die "node 가 없습니다. https://nodejs.org 에서 LTS를 설치하세요."
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
[ "$NODE_MAJOR" -ge 20 ] || die "node 20 이상이 필요합니다. 현재: $(node -v)"
ok "node $(node -v)"

if ! command -v xcodebuild >/dev/null 2>&1; then
  die "Xcode가 없습니다. App Store에서 Xcode를 설치한 뒤 'xcode-select --install'을 실행하세요."
fi
ok "$(xcodebuild -version | head -1)"

if xcodebuild -version | head -1 | grep -q "Xcode 1[0-9]\." ; then :; fi

if command -v pod >/dev/null 2>&1; then
  ok "CocoaPods $(pod --version | tr -d '\n')"
else
  warn "CocoaPods가 없습니다. 'brew install cocoapods' 후 다시 실행하세요."
  warn "Capacitor 7은 Swift Package Manager도 지원하지만, 기본 경로는 CocoaPods입니다."
fi

# ─────────────────────────────────────────────────────────────
step "2/5 의존성 설치 + 웹 자산 동기화"

[ -f package.json ] || die "app/package.json 이 없습니다. 저장소 구조가 손상되었습니다."

if [ ! -d node_modules ]; then
  npm install --no-audit --no-fund || die "npm install 실패"
else
  ok "node_modules 이미 있음 (건너뜀)"
fi

if [ "${FORCE_CLEAN:-0}" = "1" ]; then rm -rf www; fi
node scripts/sync-web.mjs || die "웹 자산 동기화 실패"
ok "prototype/ → app/www 동기화 완료"

for f in index.html youtube.html manifest.webmanifest apple-touch-icon.png icon-512.png; do
  [ -f "www/$f" ] || die "www/$f 가 없습니다. prototype/ 에 원본이 있는지 확인하세요."
done
ok "필수 자산 5종 확인"

# ─────────────────────────────────────────────────────────────
step "3/5 iOS 네이티브 프로젝트"

if [ -d ios ]; then
  ok "ios/ 이미 존재 (생성 건너뜀)"
else
  printf '  ios/ 를 새로 만듭니다. 처음 한 번만 걸립니다(1~3분).\n'
  npx cap add ios || die "cap add ios 실패. 'xcodebuild -version'과 Xcode 라이선스 동의를 확인하세요."
  ok "ios/ 생성 완료"
fi

npx cap sync ios || die "cap sync ios 실패"
ok "네이티브 설정 반영 완료"

# ─────────────────────────────────────────────────────────────
step "4/5 재생 경로 점검"

node - <<'JS'
const fs = require('fs');
let cfg;
try {
  cfg = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
} catch (e) {
  console.log(`  \x1b[31m✗\x1b[0m capacitor.config.json 파싱 실패: ${e.message}`);
  process.exit(1);
}
const nav = (cfg.server && cfg.server.allowNavigation) || [];
const checks = [
  ['appId', cfg.appId === 'dev.vinil.app'],
  ['iosScheme https', cfg.server && cfg.server.iosScheme === 'https'],
  ['유튜브 도메인 허용', nav.some((d) => d.includes('youtube.com'))],
  ['webDir www', cfg.webDir === 'www']
];
let bad = 0;
for (const [name, pass] of checks) {
  console.log(`  ${pass ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m'} ${name}`);
  if (!pass) bad++;
}
if (!fs.existsSync('www/youtube.html')) { console.log('  \x1b[31m✗\x1b[0m www/youtube.html 누락'); bad++; }
process.exit(bad ? 1 : 0);
JS
[ $? -eq 0 ] || die "Capacitor 설정 점검 실패"

cat <<'TIP'

  재생 경로는 두 가지입니다.
    A. IFrame API 직접 모드  — 일반 브라우저에서 검증 완료
    B. 프록시 모드           — youtube.html 경유, 앱 셸(WKWebView)에서 자동 선택

  앱을 켜면 자동으로 B 모드로 동작합니다. 별도 설정은 필요 없습니다.

TIP

# ─────────────────────────────────────────────────────────────
step "5/5 Xcode 열기"

if [ "${SKIP_XCODE_OPEN:-0}" = "1" ]; then
  warn "SKIP_XCODE_OPEN=1 이므로 열지 않습니다: npx cap open ios"
else
  printf '  Xcode를 엽니다. 다음 순서로 진행하세요.\n\n'
  cat <<'GUIDE'
    1) 왼쪽 네비게이터에서 App 프로젝트 선택
    2) Signing & Capabilities 탭
       - Team: 본인 Apple ID 선택
       - Bundle Identifier: dev.vinil.app 그대로 두거나 고유값으로 변경
       - (무료 계정이면 Personal Team 선택. 7일마다 재설치 필요)
    3) 상단에서 본인 아이패드 선택
       - 아이패드가 안 보이면: USB로 연결하고 기기에서 "신뢰"를 누른다
    4) ⌘R 로 실행
    5) 첫 실행 시 아이패드에서 설정 > 일반 > VPN 및 기기 관리 >
       개발자 앱 > 본인 계정 > "신뢰"를 누른다

GUIDE
  npx cap open ios
fi

printf '\n%s빌드 준비 완료%s\n' "$GRN$BOLD" "$RST"
printf '%s문제가 생기면 docs/06-one-prompt-build.md 의 "증상별 해결"을 보세요.%s\n\n' "$DIM" "$RST"
