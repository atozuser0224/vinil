/**
 * VINIL — Xcode 서명 설정 자동화
 *
 *   cd app && node xcode-sign/apply-signing.mjs "YOUR_TEAM_ID" [BUNDLE_ID]
 *
 * 하는 일
 *   ios/App/App.xcodeproj/project.pbxproj 를 읽어
 *   1) DEVELOPMENT_TEAM 을 지정 값으로 설정(없으면 생성)
 *   2) PRODUCT_BUNDLE_IDENTIFIER 를 일관되게 설정
 *   3) xcodebuild -showBuildSettings 로 실제 반영 여부 확인
 *
 * 팀 ID 확인: Xcode > Settings > Accounts > 팀 선택 > 하단 Team ID
 */
import { readFile, writeFile, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const PBX = 'ios/App/App.xcodeproj/project.pbxproj';

const teamId = (process.argv[2] || '').trim();
const bundleId = (process.argv[3] || 'dev.vinil.app').trim();

if (!existsSync(PBX)) {
  console.error(`✗ ${PBX} 가 없습니다. 먼저 'bash app/build-ios.sh'를 실행하세요.`);
  process.exit(1);
}
if (!/^[A-Z0-9]{10}$/.test(teamId)) {
  console.error('✗ 팀 ID 형식이 아닙니다(영문 대문자/숫자 10자리).');
  console.error('  Xcode > Settings > Accounts 에서 Team ID를 확인하세요.');
  process.exit(1);
}

const original = await readFile(PBX, 'utf8');
await copyFile(PBX, `${PBX}.bak`);

let next = original;

// DEVELOPMENT_TEAM: 기존 값이 있으면 교체, 없으면 새로 넣는다.
if (/DEVELOPMENT_TEAM\s*=\s*[A-Z0-9]{10};/.test(next)) {
  next = next.replace(/DEVELOPMENT_TEAM\s*=\s*[A-Z0-9]{10};/g, `DEVELOPMENT_TEAM = ${teamId};`);
} else {
  // buildSettings 블록 시작 지점에 삽입
  next = next.replace(
    /(\n(\s*)CODE_SIGN_STYLE = Automatic;)/g,
    `\n$2CODE_SIGN_IDENTITY = "Apple Development";\n$2CODE_SIGN_STYLE = Automatic;\n$2DEVELOPMENT_TEAM = ${teamId};`
  );
}

// 번들 ID 정리
next = next.replace(
  /PRODUCT_BUNDLE_IDENTIFIER\s*=\s*[^;]+;/g,
  `PRODUCT_BUNDLE_IDENTIFIER = ${bundleId};`
);

const changed = next !== original;
if (changed) {
  await writeFile(PBX, next, 'utf8');
  console.log(`✓ DEVELOPMENT_TEAM = ${teamId}`);
  console.log(`✓ PRODUCT_BUNDLE_IDENTIFIER = ${bundleId}`);
  console.log(`  원본 백업: ${PBX}.bak`);
} else {
  console.log('· 변경할 항목이 없습니다. 이미 설정되어 있습니다.');
}

// 실제 반영 확인
try {
  const { stdout } = await run('xcodebuild', [
    '-project', 'ios/App/App.xcodeproj',
    '-scheme', 'App',
    '-showBuildSettings'
  ], { cwd: process.cwd(), maxBuffer: 12 * 1024 * 1024 });

  const team = (stdout.match(/DEVELOPMENT_TEAM = (\w+)/) || [])[1];
  const bundle = (stdout.match(/PRODUCT_BUNDLE_IDENTIFIER = ([\w.]+)/) || [])[1];
  console.log('');
  console.log(`확인: DEVELOPMENT_TEAM=${team || '(없음)'}  BUNDLE_ID=${bundle || '(없음)'}`);
  if (team !== teamId) {
    console.log('! Xcode 빌드 설정에 반영되지 않았습니다. Xcode에서 Signing & Capabilities를 직접 지정하세요.');
    process.exit(2);
  }
} catch (err) {
  console.log('');
  console.log('· xcodebuild 확인은 건너뜁니다(라이선스 동의 전이거나 시뮬레이터 없음).');
  console.log('  Xcode에서 Product > Destination이 본인 아이패드인지 확인하세요.');
}
