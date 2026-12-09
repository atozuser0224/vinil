/**
 * prototype/ → app/www/ 동기화
 *
 * Capacitor는 정적 webDir을 요구한다. 원본은 prototype/ 하나로 유지하고
 * 빌드 시점에만 복사한다(중복 소스 금지).
 *
 *   cd app && npm run sync
 */
import { cp, rm, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, '..');
const SRC = path.resolve(APP, '..', 'prototype');
const DEST = path.resolve(APP, 'www');

const SKIP = new Set(['serve.mjs', 'make-icons.mjs']);

async function main() {
  await rm(DEST, { recursive: true, force: true });
  await mkdir(DEST, { recursive: true });

  const entries = await readdir(SRC, { withFileTypes: true });
  let copied = 0;
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (SKIP.has(entry.name)) continue;
    await cp(path.join(SRC, entry.name), path.join(DEST, entry.name));
    copied++;
  }
  console.log(`[vinil] ${copied}개 파일을 app/www 로 복사했습니다`);
}

main().catch((err) => {
  console.error('[vinil] sync 실패:', err.message);
  process.exit(1);
});
