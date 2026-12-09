#!/usr/bin/env node
/**
 * VINIL — 아이콘 생성기 (의존성 없음)
 *
 * 바이닐 판 + 레이블 그래픽을 PNG로 렌더한다. 순수 zlib/CRC로 PNG를 직접 인코딩한다.
 *   node prototype/make-icons.mjs
 *
 * 생성물: icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png(180)
 * 디자인 정본(docs/00-design-system.md §3)의 색만 사용한다.
 */
import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.dirname(fileURLToPath(import.meta.url));

/* ---- 색 (정본 §3) ---- */
const BG = [0x0E, 0x0C, 0x0B];
const VINYL = [0x0A, 0x0A, 0x0B];
const BRASS = [0xC8, 0xA4, 0x6B];
const PAPER = [0xF3, 0xE9, 0xD9];
const SPINDLE = [0x22, 0x1B, 0x15];
const WOOD = [0x3B, 0x2A, 0x1D];

const mix = (a, b, t) => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t)
];
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
// 부드러운 가장자리(안티에일리어싱) — 반지름 경계에서 1px 폭으로 섞는다.
const edge = (dist, r, px) => clamp01((r - dist) / px + 0.5);

function renderIcon(size, masked) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  // 마스커블 아이콘은 안전 영역(중앙 80%) 안에 판을 그린다.
  const discR = size * (masked ? 0.34 : 0.42);
  const labelR = discR * 0.42;
  const ringOuter = discR;
  const px = Math.max(1, size / 512);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const ang = Math.atan2(dy, dx);

      // 배경: 중앙이 살짝 밝은 원형 조명
      let col = mix(BG, WOOD, 0.35 * clamp01(1 - dist / (size * 0.75)));

      // 판 본체
      const inDisc = edge(dist, discR, px);
      if (inDisc > 0) {
        // 동심원 그루브
        const grooves = 0.5 + 0.5 * Math.sin((dist / discR) * 34);
        const grooveShade = 1 - 0.1 * grooves * (dist > labelR * 1.04 ? 1 : 0);
        const discCol = mix(VINYL, [20, 20, 22], grooveShade * 0.5);
        col = mix(col, discCol, inDisc);
        // 금속 림
        const rim = edge(dist, discR, px) * (1 - edge(dist, discR - size * 0.012, px));
        col = mix(col, BRASS, rim * 0.55);
      }

      // 레이블(종이) + 금속 링
      const inLabel = edge(dist, labelR, px);
      if (inLabel > 0) {
        // 종이 질감: 미세한 대각 노이즈
        const n = ((x * 12 + y * 7) % 11) / 11;
        col = mix(col, mix(PAPER, BRASS, n * 0.16), inLabel);
        const ring = edge(dist, labelR, px) - edge(dist, labelR - size * 0.016, px);
        col = mix(col, BRASS, Math.max(0, ring) * 0.8);
      }

      // 스핀들
      const inSpindle = edge(dist, labelR * 0.12, px);
      if (inSpindle > 0) col = mix(col, SPINDLE, inSpindle);

      // 판 위 빛 스윕(45도)
      if (dist < discR) {
        const sweep = Math.cos(ang - Math.PI * 0.25);
        if (sweep > 0.55) {
          const t = (sweep - 0.55) / 0.45;
          col = mix(col, [255, 255, 255], 0.035 * t);
        }
      }

      const i = (y * size + x) * 4;
      buf[i] = col[0];
      buf[i + 1] = col[1];
      buf[i + 2] = col[2];
      buf[i + 3] = 255;
    }
  }
  return buf;
}

/* ---- PNG 인코딩 ---- */
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(size, rgba) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // filter: none
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // RGBA
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

const targets = [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['icon-maskable-512.png', 512, true],
  ['apple-touch-icon.png', 180, false]
];

for (const [name, size, masked] of targets) {
  const png = encodePng(size, renderIcon(size, masked));
  fs.writeFileSync(path.join(OUT, name), png);
  console.log(`${name}  ${size}x${size}  ${(png.length / 1024).toFixed(1)}KB`);
}
console.log('아이콘 생성 완료');
