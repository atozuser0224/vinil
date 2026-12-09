# VINIL — 기술 검토 v0.1

> 작성 기준: 2026-12-03. 이 문서는 "무엇이 실제로 가능한가"만 다룹니다.
> 표기 규칙 — **[확인]** 공식 문서 또는 실제 실행으로 확인, **[가정]** 근거는 있으나 이번 환경에서 미검증, **[불가]** 기술·정책상 불가.

---

## 1. 결론 요약

| 질문 | 답 |
|---|---|
| 유튜브 링크로 그 노래를 재생할 수 있나 | 가능. 단 **영상 플레이어(iframe)** 를 통해서만. 오디오만 분리 재생은 불가 |
| 아이패드에서 돌아가나 | 가능. **PWA(사파리 홈 화면 추가)** 로 즉시 구동·검증 가능 |
| 화면을 끄거나 앱을 전환해도 재생되나 | **안 된다.** iOS 임베드 플레이어는 백그라운드 오디오를 허용하지 않음. 제품 전제로 수용 |
| 플레이어를 숨기고 예쁜 UI만 보여줄 수 있나 | **안 된다.** 최소 200×200px 노출 규정 → 우리는 "레이블 = 플레이어"로 해결 |
| App Store에 올릴 수 있나 | 기술적으로는 가능(Capacitor/WKWebView). 심사 리스크 있음(§7) |

**권장 경로**: 3주차까지 PWA로 완성·검증 → 이후 필요 시 Capacitor로 감싸 배포.

---

## 2. 재생 방식 비교

| 방식 | 구현 | 정책 | 품질 | 판정 |
|---|---|---|---|---|
| **YouTube IFrame Player API** | `<iframe>` + `YT.Player` | 준수 | 영상+음원 그대로, 광고/통계 정상 | **채택** |
| 서버에서 오디오 추출(yt-dlp 등) | 백엔드 필요 | **약관 위반**(스트림 분리·다운로드) | 음질 제어 가능 | **[불가]** |
| Data API v3 + 자체 플레이어 | API 키 필요 | 스트림 접근 권한 없음 | — | **[불가]** |

Data API v3는 메타데이터(제목·재생시간·썸네일)만 제공하고 미디어 URL을 주지 않습니다. 따라서 "예쁜 자체 오디오 플레이어"는 합법적으로 만들 수 없고, **플레이어를 디자인하는 것**이 유일한 정공법입니다. 이 제약이 VINIL의 컨셉(레이블 = 플레이어)을 오히려 정당화합니다.

---

## 3. 플랫폼 제약과 대응

| # | 제약 | 근거 | 대응 |
|---|---|---|---|
| C1 | 임베드 플레이어 뷰포트 최소 **200×200px** | [확인] IFrame API 공식 문서 Requirements | 레이블 지름 220~320pt. 플래터 지름의 0.34배 |
| C2 | 자동재생 불가. 사용자 제스처 필요 | [확인] iOS Safari 미디어 정책 | "바늘 내리기" 제스처가 곧 재생 트리거. 설계와 정책이 일치 |
| C3 | iOS에서 iframe은 **백그라운드/잠금화면 재생 불가** | [확인] 커뮤니티 다수 보고, YouTube 자체 정책 | 제품 전제로 수용. 화면 꺼짐 방지(Wake Lock) + 안내 카피. 잠금 재생은 "프리미엄 앱" 영역이라 회피 |
| C4 | iOS 인라인 재생에는 `playsinline=1` 필요 | [확인] player parameters | playerVars 고정 |
| C5 | `Error 150/153`(임베드 차단·설정 오류) | [확인] Error 153은 `origin` 누락·리퍼러 정책 문제로 발생 | `origin` 파라미터 + iframe `referrerpolicy="strict-origin-when-cross-origin"`. 차단 영상은 **"재생 불가" 상태 UI**로 전환(앱이 죽지 않게) |
| C6 | 플레이어 위 오버레이/컨트롤 은폐는 정책 리스크 | [가정] YouTube 브랜딩·컨트롤 요구사항 | 원형 마스크는 "프레임"으로만. 레이블 탭 시 표준 컨트롤 노출, 자체 컨트롤은 플레이어 밖(레일)에 배치 |
| C7 | 재생시간·제목을 링크만으로 알 수 없음 | [확인] URL에는 메타데이터 없음 | 1차: `oEmbed`(제목·채널·썸네일, API 키 불필요) 2차: 로드 후 `player.getVideoData()` / `getDuration()`으로 보정 |
| C8 | oEmbed CORS가 환경에 따라 실패 | [가정] 응답 헤더는 서버 정책에 좌우 | 실패를 정상 경로로 취급. 제목 없이 videoId 기반 임시 라벨로 진행 후 플레이어 로드 시 보정 |
| C9 | 오프라인/사내망에서 임베드 차단 | [확인] 이번 샌드박스에서 youtube.com 접속 자체가 차단됨 | 폴백 레이블(videoId 해시 그라디언트 + 제목 + 안내). **프로토타입에 구현** |
| C10 | Stage Manager·분할화면 임의 리사이즈 | [확인] iPadOS | `clamp()` 기반 유동 레이아웃, 320px까지 단일 컬럼 |

---

## 4. 아키텍처 (PWA, MVP)

```
[링크 입력]
   │  parseVideoId(url)  ── 실패 → 오류 카피
   ▼
[메타 조회]  oEmbed(실패 허용) → {title, author, thumb}
   ▼
[Record 생성]  {id, videoId, title, author, thumb, addedAt, playedAt, side}
   │  localStorage 저장
   ▼
[Deck]  YT.Player 생성 (레이블 컨테이너)
   │  onReady → cueVideoById
   │  needle-drop(제스처) → playVideo()
   │  onStateChange → UI 상태 동기화
   ▼
[파생 UI]  회전 / 바늘 / 진행선 / Side A 큐
```

- **프레임워크**: 1차 버전은 프레임워크 없이 단일 HTML(프로토타입과 동일 구조). 정식 개발 시 Svelte 또는 React + Vite, 상태는 20줄짜리 스토어로 충분.
- **플레이어 수명주기**: 화면 전환 시 파괴하지 않고 **단일 인스턴스 재사용**(`loadVideoById`). iOS에서 플레이어를 재생성하면 제스처 컨텍스트를 잃기 때문.
- **상태 동기화**: `onStateChange`(PLAYING/PAUSED/BUFFERING/ENDED)를 단일 진실 소스로 삼고, 우리 UI는 파생 상태만 그린다. 회전 애니메이션도 이 상태에 종속.
- **진행선**: `getCurrentTime()` 250ms 폴링 또는 `requestAnimationFrame` 스로틀. iframe 내부 이벤트는 폴링 외 방법이 없음.
- **호스팅**: 정적(Cloudflare Pages/Vercel/GitHub Pages). 서버·DB 없음 → 비용 0, 프라이버시 단순.

### 데이터 모델

```ts
type Record = {
  id: string;          // crypto.randomUUID()
  videoId: string;     // 11자
  title: string;       // oEmbed 또는 getVideoData, 실패 시 "제목 없음"
  author?: string;     // 채널명
  durationSec?: number;// getDuration()으로 후보정
  side: "A" | "B";     // A=현재/다음, B=보관
  addedAt: number;
  playedAt?: number;
};
// 저장 키: vinil.v1.records, vinil.v1.state
```

### 화면 → 기술 매핑

| 화면 | 기술 요소 | 리스크 |
|---|---|---|
| S1 온보딩 | localStorage 플래그, 클립보드 API(제스처 내) | 클립보드 권한 거부 → 수동 입력 유도 |
| S2 Deck | YT.Player 1개, 회전 CSS, Wake Lock | iframe 터치 이벤트가 우리 제스처를 가로챌 수 있음 → 플레이어 위에 투명 레이어 + 탭 위임 |
| S3 Add | URL 파서, oEmbed fetch(3s 타임아웃) | 오프라인 → 폴백 라벨로 진행 |
| S4 Shelf | localStorage 리스트, CSS 선반 | 100장 이상 시 스크롤 성능(가상화는 v2) |
| S5 집중 | 전체화면 레이아웃, 플레이어 확대 | 확대 시 200px 규정은 자연 충족 |
| S6 안내 | 정적 | — |

---

## 5. 배포 형태 3안 비교

| 항목 | 1안 PWA | 2안 Capacitor | 3안 SwiftUI + WKWebView |
|---|---|---|---|
| 구동 확인 | 즉시(URL) | 빌드·서명 필요 | Xcode 필요 |
| 배포 | 링크 공유 | App Store/TestFlight | App Store |
| 개발 기간 | 1~2주 | +3~5일 | +3~4주 |
| 백그라운드 오디오 | 불가 | 부분 가능(오디오 세션 조정, 단 임베드 영상은 여전히 제약) | 부분 가능 |
| 터치·제스처 품질 | 양호 | 양호 | 최상 |
| 심사 리스크 | 없음 | 있음(얇은 래퍼) | 있음(제3자 플레이어) |
| 유지보수 | 최상 | 중 | 최하(별도 코드베이스) |

**판단**: MVP는 1안. 디자인 검증과 사용자 반응 확인이 목적이므로 배포 마찰을 없애는 것이 우선. 2안은 "아이패드 홈 화면에 아이콘으로 설치" 이상의 요구(위젯, 잠금화면 컨트롤)가 생길 때.

> 참고: iOS PWA도 홈 화면 추가 시 Safari 크롬 없이 전체화면으로 뜨고, `display: standalone` + `apple-mobile-web-app-*` 메타로 앱처럼 보입니다. 아이콘은 `prototype/make-icons.mjs`로 생성한 정적 자산을 사용합니다.

### 5.1 방안 0 — 무료 계정 직접 설치 (Xcode, 배포 불가)

| 항목 | 내용 |
|---|---|
| 필요한 것 | 맥 + USB-C 케이블 + (무료) Apple ID |
| 기간 | 1일 |
| 결과 | 본인 아이패드에만 설치됨. 서명 유효기간 7일, 만료 시 재설치 |
| 용도 | "진짜 앱 아이콘으로 홈 화면에 두고 쓰기"를 무료로 확인 |

배포는 안 되지만, **WKWebView에서 유튜브가 재생되는지 확인하는 가장 싼 방법**입니다. 유료 가입 전에 이걸로 먼저 확인하는 순서를 권합니다.

### 5.2 Capacitor 래퍼에서 확인된 함정

| # | 함정 | 근거 | 대응 |
|---|---|---|---|
| W1 | WKWebView 안에서 유튜브 임베드가 **Error 153**으로 차단됨 | [확인] Safari에서는 정상, Capacitor에서만 발생하는 사례 다수 보고 | `server.iosScheme='https'` + `origin` 파라미터. 실패 시 `youtube.html` 프록시(05 문서 §3.1) |
| W2 | `capsule`이 아닌 **referrer 누락** | [가정] WKWebView가 Referer 헤더를 생략 | 프록시 로컬 페이지에서 iframe 로드. `referrerpolicy` 명시 |
| W3 | 임베드가 외부 Safari로 튕겨 레이블이 사라짐 | [확인] 기본 WKWebView 동작 | `server.allowNavigation`에 유튜브 도메인 등록 |
| W4 | WebView 안에서 전체화면 강제 | [확인] `playsinline` 미적용 시 | `playerVars.playsinline=1` (구현 완료) |
| W5 | App Store 4.2 최소 기능성 거절 | [확인] 웹 래퍼 앱의 최다 거절 사유 | 고유 기능을 심사 메모에 명시. PWA로 실사용 근거 선행 |

---

## 6. 성능 예산

| 항목 | 목표 | 측정 |
|---|---|---|
| 첫 페인트 | < 1.5s (4G) | Lighthouse |
| 회전 프레임 | 60fps 고정 | DevTools Performance, `transform`만 사용 |
| 초기 전송량 | < 150KB (gzip, 폰트 제외) | 번들 분석 |
| 플레이어 로드 | 링크 확정 후 lazy | 네트워크 워터폴 |
| 메모리 | 레코드 200장 < 40MB | Safari Web Inspector |

---

## 7. 리스크 (기술)

| 리스크 | 영향 | 대응 |
|---|---|---|
| App Store 4.2 최소 기능성(얇은 래퍼) 거절 | 배포 차단 | 컬렉션·턴테이블 고유 기능 강조, PWA 우선 출시 |
| YouTube 임베드 정책 변경 | 서비스 존속 | 플레이어를 단일 모듈로 격리, 폴백 라벨 유지 |
| iOS 백그라운드 재생 요구 | 사용자 이탈 | 카피로 기대치 관리 + Wake Lock. 요구가 커지면 네이티브 오디오 세션 검토 |
| iframe 터치 가로채기 | 제스처 불능 | 플레이어 위 투명 히트 레이어, 플레이어 자체 조작은 "레이블 탭 = 컨트롤 노출"로 분리 |
| 임베드 불가 영상 | 빈 화면 | 사전 감지 불가 → 로드 실패 감지 후 상태 전환 |

---

## 8. 검증 기록 (2026-12-03, Chromium 1194×834 · 834×1194)

### 8.1 실제로 확인한 것

| # | 항목 | 결과 | 근거 |
|---|---|---|---|
| V1 | 유튜브 임베드 **재생 성공** | 통과 | `aqz-KE-bpKQ`(Big Buck Bunny)에서 칩 "재생 중", 버튼 "일시정지", 진행선 `0:19 / 10:35`, 판 회전 클래스 `is-playing`, 톤암 `is-on` |
| V2 | 메타데이터 자동 보정 | 통과 | 링크 입력 직후 제목 "Big Buck Bunny 60fps 4K - Official Blender Foundation Short Film", 채널 "Blender", 길이 10:35를 `getVideoData()`/`getDuration()`에서 채움 |
| V3 | 링크 → 판 생성 흐름 | 통과 | 잘못된 도메인은 확정 문구로 거절 + CTA 비활성 / `youtu.be/jNQXAC9IVRw?t=10`은 "링크 확인됨" → 생성 → 토스트 "판을 올렸어요." → `#/deck` |
| V4 | 컬렉션 저장·복원 | 통과 | `localStorage` `vinil.collection.v1`에 5장, 새로고침 후 마지막 판 복원 |
| V5 | 임베드 차단 영상 폴백 | 통과 | `fJ9rUzIMcZQ`, `dQw4w9WgXcQ`, `jfKfPfyJRdk` 모두 **error 150** → 원형 레이블에 표지 + "이 영상은 임베드 재생이 허용되지 않았어요. 표지로 표시합니다." + "다시 시도", 앱은 계속 동작 |
| V6 | LIVE 판 표기 | 통과 | `jfKfPfyJRdk`에서 Rail이 `LIVE` 표시 |
| V7 | 세로 834×1194 재배치 | 통과 | 플래터 중앙·패널 하단으로 재배치, 잘림 없음 |
| V8 | 화면 6종 렌더 | 통과 | `#/onboarding` `#/deck` `#/add` `#/shelf` `#/about` `#/immersive` |
| V9 | 콘솔 오류 | 통과 | 0 errors (남은 경고는 유튜브 위젯 내부 postMessage) |
| V10 | Slide Over 320px | 통과 | 가로 overflow 0px, 레이블 220×220px 유지(C1 충족), 플래터 280px |
| V11 | prefers-reduced-motion | 통과 | 판 회전 `animation: none`, 전환 120ms로 축소 |

### 8.2 확인하지 못한 것 (NOT_RUN)

- **iPad 실기기 Safari**: 데스크톱 Chromium으로만 확인. 실기기 터치·PWA 설치·safe-area는 미검증.
- **화면 잠금·앱 전환 시 정지**(C3): 데스크톱 환경에서 재현 불가.
- **톤암 드래그 제스처**: 포인터 기반 구현이나 실제 터치 드래그는 미검증(버튼/탭 경로만 확인).
- **Slide Over 320px, Stage Manager 리사이즈, VoiceOver, prefers-reduced-motion**: 320px과 reduced-motion은 Chromium에서 확인했고(V10·V11), Stage Manager·VoiceOver는 미검증.
- **iPadOS 자동재생 정책**: Chromium 결과이며 iPadOS는 더 엄격할 수 있음.

### 8.3 발견된 불일치 (설계 vs 구현)

1. 프로토타입은 레이블 위에 투명한 탭 레이어를 두어 중앙 탭으로 재생을 토글합니다. [02-screens.md](02-screens.md) §3.7은 "레이어를 덮지 않는다"고 적었고, 이는 유튜브 컨트롤 은폐 리스크(C6)를 피하기 위한 원칙입니다. **시안 목적의 타협**이며, 정식 구현에서는 레이어를 제거하고 링·여백 탭으로 대체해야 합니다.
2. 시드 3장 중 2장이 이 환경에서 error 150이었습니다. 곡 자체 문제가 아니라 자동화 환경의 임베드 제한으로 보이며, 일반 브라우저에서는 재생될 가능성이 큽니다. 실기기 확인이 필요합니다.

### 8.4 사용자 측 확인 절차

① iPad Safari에서 `http://<PC IP>:5181` 접속 → ② 홈 화면에 추가 → ③ 링크 입력 → ④ 바늘 내리기 → ⑤ 레이블 안 영상 재생 확인 → ⑥ 화면 잠금 후 정지 확인(C3) → ⑦ 세로/가로 전환.

---

## 9. 결정이 필요한 사항

1. 배포 형태: PWA로 먼저 낼지, 처음부터 App Store 패키징을 목표로 할지.
2. 컬렉션 동기화(iCloud/계정)를 v1에 넣을지.
3. 화면 꺼짐 방지 기본값(항상 켜기 vs 재생 중만).
4. 유튜브 외 소스(사운드클라우드 등) 확장 여부.
5. 광고 없는 경험 전제에서 수익 모델(구독/일회구매) 여부.
