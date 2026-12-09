# 아이패드 빌드 가이드 (맥 담당자용)

이 문서 하나로 맥에서 아이패드 앱을 빌드해 TestFlight까지 올리는 절차를 끝냅니다.
작성 시점 실제 검증 상태는 함께 표기했습니다. **검증되지 않은 단계는 "(미검증)"으로 표시**했고, 그 지점만 맥에서 확인하면 됩니다.

---

## 0. 무엇을 빌드하나

| 항목 | 내용 |
|---|---|
| 앱 | VINIL — 유튜브 링크를 아이패드 턴테이블 위의 판으로 바꾸는 앱 |
| 웹 자산 | `prototype/` (단일 HTML + manifest + 서비스워커 + 아이콘, 총 172KB) |
| 래퍼 | Capacitor 7 (iOS). 네이티브 코드를 거의 쓰지 않는다 |
| 타깃 | iPadOS 16+ (권장 17+), 가로·세로 모두 |
| 지금 상태 | 웹 파트는 Chromium에서 렌더·재생·오프라인 셸까지 검증 완료. **iOS 빌드는 미검증** |

---

## 1. 사전 준비

| 필요 | 확인 |
|---|---|
| macOS 14+ / Xcode 16+ | `xcodebuild -version` |
| Node 20+ | `node -v` |
| Apple Developer Program (유료, 연 99 USD) | TestFlight·App Store 배포에 필요. 본인 기기에서만 돌릴 거면 무료 계정도 가능 |
| CocoaPods | `pod --version` (Xcode 프로젝트 생성 시 사용) |

```bash
# CocoaPods가 없다면
brew install cocoapods
```

---

## 2. 빌드

가장 간단한 방법은 원샷 스크립트입니다. 아래 단계를 순서대로 실행합니다.

```bash
git clone https://github.com/atozuser0224/vinil.git
cd vinil/app
bash build-ios.sh
```

스크립트가 하는 일: 도구 확인 → `npm install` → `prototype/` → `www/` 동기화 → `ios/` 최초 생성 → `cap sync` → 설정 점검 → Xcode 열기.

수동으로 하려면 같은 순서입니다.

```bash
cd app
npm install                 # postinstall이 prototype/ → www/ 복사까지 수행
npx cap add ios             # ios/ 최초 생성 (1회만)
npx cap sync ios            # 웹 자산 동기화 + 네이티브 설정 반영
npx cap open ios            # Xcode 열림
```

Xcode에서:
1. Signing & Capabilities → Team을 본인 계정으로 설정 (또는 `node xcode-sign/apply-signing.mjs "TEAM_ID"`)
2. 대상 기기를 iPad 시뮬레이터 또는 실기기로 선택
3. Run (⌘R)

> `ios/` 폴더는 git에 넣지 않습니다(`.gitignore`). 최초 생성은 각 개발자 머신에서 1회.
> 설정 파일은 `capacitor.config.json`입니다. TypeScript 의존성 없이 동작하려고 `.ts` 대신 JSON을 씁니다.

---

## 3. 맥에서 반드시 확인해야 하는 것 (최우선)

**이 단계가 성공해야 나머지가 의미 있습니다.** 웹 브라우저에서는 동작했지만 WKWebView 안에서 유튜브 임베드가 `Error 153`으로 막히는 사례가 보고되어 있습니다. 원인은 origin/referrer가 WKWebView에서 다르게 전송되기 때문입니다.

### 확인 절차

1. 앱 실행 → 컬렉션의 시드 판(예: "Me at the zoo") 탭
2. "재생" 버튼 → 레이블 안에서 영상이 실제로 재생되는가

### 결과별 대응

| 결과 | 원인 | 대응 |
|---|---|---|
| 정상 재생 | `server.iosScheme: 'https'` 설정으로 해결됨 | 그대로 진행 |
| **Error 153** | WKWebView가 유튜브에 유효한 origin/referrer를 못 보냄 | §3.1 프록시 적용 |
| Error 150 | 해당 영상이 임베드 비허용 | 앱은 표지 폴백으로 정상 동작. 다른 영상으로 재확인 |
| 소리만 안 남 / 전체화면으로 튐 | `playsinline` 미적용 | 이미 `playerVars.playsinline=1` 적용됨. `ios.allowsInlineMediaPlayback` 확인 |

### 3.1 Error 153일 때: 프록시 방식

`app/www/youtube.html`을 만들고, iframe `src`를 이 파일로 바꿉니다. 영상 ID만 넘겨 같은 앱 origin(`https://vinil.local`)에서 유튜브를 로드하면 referrer 검증을 통과합니다.

```html
<!-- app/www/youtube.html -->
<!doctype html>
<meta charset="utf-8">
<style>html,body{margin:0;height:100%;background:#0A0A0B;overflow:hidden}iframe{border:0;width:100%;height:100%}</style>
<iframe id="f" allow="autoplay; encrypted-media" allowfullscreen
        referrerpolicy="strict-origin-when-cross-origin"></iframe>
<script>
  const v = new URLSearchParams(location.search).get('v') || '';
  document.getElementById('f').src =
    'https://www.youtube.com/embed/' + encodeURIComponent(v) +
    '?playsinline=1&rel=0&modestbranding=1&origin=' + encodeURIComponent(location.origin);
</script>
```

그리고 `prototype/index.html`의 플레이어 생성부를 iframe 모드로 바꿉니다.
`YT.Player`는 유튜브 스크립트를 직접 로드하므로 프록시와 함께 쓸 수 없습니다. 성공/실패를 본 뒤 결정하세요.

> 판단 기준: **§3 확인 20분이 99달러와 3주를 아끼는 지점입니다.** 확인 전에는 유료 가입·심사 준비를 하지 마세요.

---

## 4. TestFlight 배포

1. Xcode → Product → Archive
2. Distribute App → App Store Connect → Upload
3. App Store Connect에서 TestFlight 탭 → 내부 테스터(최대 100명) 또는 외부(최대 10,000명) 초대
4. 아이패드에 TestFlight 앱 설치 → 초대 링크 수락 → 설치

내부 테스트는 심사 없이 배포됩니다. 외부 테스트는 Apple의 베타 심사를 거칩니다.

---

## 5. App Store 심사에서 걸릴 수 있는 것

| 리스크 | 내용 | 대응 |
|---|---|---|
| **4.2 최소 기능성** | "웹사이트를 감싼 것뿐"으로 거절. 웹 래퍼 앱이 가장 자주 맞는 사유 | 컬렉션·턴테이블·집중 모드 등 고유 기능을 심사 메모에 명시. PWA로 먼저 실사용 근거 확보 |
| 4.3 스팸 | 유사 앱 다수 | 고유 브랜드·아이콘·스크린샷 준비 |
| 유튜브 브랜딩 | 플레이어 은폐·변형 금지 | 원형 마스크는 프레임으로만. 컨트롤은 그대로 노출 |
| 잠금화면 재생 불가 | iframe 구조의 필연 | 앱 설명·안내 화면에 고지(이미 S6에 있음) |

---

## 6. 검증 체크리스트 (맥에서 채워주세요)

- [ ] `npm install` 성공
- [ ] `npx cap add ios` 성공 (ios/ 생성)
- [ ] Xcode 빌드 성공
- [ ] 시뮬레이터 실행 → 앱 아이콘/스플래시 정상
- [ ] **유튜브 재생 성공 또는 Error 153 확인** ← 가장 중요
- [ ] 세로/가로 회전 시 레이아웃 유지
- [ ] 화면 잠금 후 복귀 시 정지 확인 (예상대로 동작)
- [ ] TestFlight 업로드 성공

---

## 7. 문제가 생기면

`app/`에서 다음을 실행해 로그를 남겨주세요.

```bash
npx cap doctor
npx cap sync ios --verbose
```

그리고 Xcode 콘솔에서 `[vinil]`, `Error`, `origin` 키워드로 검색한 내용을 함께 보내주면 원인을 좁힐 수 있습니다.
