import type { CapacitorConfig } from '@capacitor/cli';

/**
 * VINIL — Capacitor 설정
 *
 * 핵심 판단
 *  1. server.iosScheme 을 https 로 두어야 WKWebView가 https origin으로 취급되고,
 *     유튜브 임베드의 origin/referrer 검사를 통과한다(Error 153 회피의 1차 조건).
 *  2. allowNavigation 에 유튜브 도메인을 넣어 임베드 이동을 WebView 안에서 처리한다.
 *     외부 Safari로 튕기면 레이블이 사라져 앱 컨셉이 깨진다.
 *  3. 정적 자산만 쓰므로 url 서버는 두지 않는다(오프라인에서도 셸이 뜬다).
 */
const config: CapacitorConfig = {
  appId: 'dev.vinil.app',
  appName: 'VINIL',
  webDir: 'www',
  bundledWebRuntime: false,
  ios: {
    contentInset: 'never',
    limitsNavigationsToAppBoundDomains: false,
    backgroundColor: '#0E0C0B'
  },
  server: {
    iosScheme: 'https',
    hostname: 'vinil.local',
    allowNavigation: [
      '*.youtube.com',
      '*.youtube-nocookie.com',
      '*.ytimg.com',
      '*.googlevideo.com',
      '*.google.com',
      '*.gstatic.com'
    ]
  }
};

export default config;
