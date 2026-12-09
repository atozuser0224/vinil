#!/usr/bin/env node
/**
 * VINIL 프로토타입 정적 서버 — 의존성 없음 (node 내장 http/fs).
 *
 *   node prototype/serve.mjs
 *   http://127.0.0.1:5181/
 *
 * 포트는 PORT, 바인딩 주소는 HOST 환경변수로 바꿀 수 있습니다.
 * 아이패드에서 같은 Wi-Fi로 접속하려면:  HOST=0.0.0.0 node prototype/serve.mjs
 */
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 5181);
const HOST = process.env.HOST || '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json'
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    'Cache-Control': 'no-store, max-age=0',
    'X-Content-Type-Options': 'nosniff',
    ...headers
  });
  if (body != null) res.end(body);
  else res.end();
}

async function resolveTarget(urlPath) {
  // URL pathname is already percent-encoded in part; decode safely.
  let decoded = '/';
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return { error: 400 };
  }
  if (decoded.includes('\0')) return { error: 400 };

  const relative = decoded.replace(/^\/+/, '');
  const abs = path.resolve(ROOT, relative);
  if (abs !== ROOT && !abs.startsWith(ROOT + path.sep)) return { error: 403 };

  let target = abs;
  try {
    let info = await stat(target);
    if (info.isDirectory()) {
      target = path.join(target, 'index.html');
      info = await stat(target);
    }
    if (!info.isFile()) return { error: 404 };
    return { file: target, size: info.size, mtime: info.mtime };
  } catch {
    return { error: 404 };
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    send(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
    return;
  }

  let pathname = '/';
  try {
    pathname = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`).pathname;
  } catch {
    send(res, 400, 'Bad Request', { 'Content-Type': 'text/plain; charset=utf-8' });
    return;
  }

  const target = await resolveTarget(pathname);
  if (target.error) {
    send(res, target.error, `${target.error} ${pathname}`, {
      'Content-Type': 'text/html; charset=utf-8'
    });
    return;
  }

  const ext = path.extname(target.file).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';

  // 서비스 워커는 root scope를 받아야 index.html을 제어할 수 있다.
  const swHeaders = ext === '.js' && path.basename(target.file) === 'sw.js'
    ? { 'Service-Worker-Allowed': '/' }
    : {};

  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': target.size,
    'Cache-Control': 'no-store, max-age=0',
    'Last-Modified': target.mtime.toUTCString(),
    'X-Content-Type-Options': 'nosniff',
    ...swHeaders
  });

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  const stream = createReadStream(target.file);
  stream.on('error', () => {
    if (!res.headersSent) send(res, 500, 'Internal Server Error', { 'Content-Type': 'text/plain; charset=utf-8' });
    else res.destroy();
  });
  stream.pipe(res);
});

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    console.error(`[vinil] ${PORT} 포트가 이미 사용 중입니다. PORT=5182 node prototype/serve.mjs 처럼 바꿔 실행하세요.`);
  } else {
    console.error('[vinil] server error:', err);
  }
  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  const shown = HOST === '0.0.0.0' || HOST === '::' ? '127.0.0.1' : HOST;
  console.log(`[vinil] prototype served at http://${shown}:${PORT}/`);
  if (HOST === '0.0.0.0' || HOST === '::') {
    for (const nets of Object.values(os.networkInterfaces())) {
      for (const net of nets || []) {
        if (net.family === 'IPv4' && !net.internal) {
          console.log(`[vinil] LAN: http://${net.address}:${PORT}/`);
        }
      }
    }
  } else if (HOST === '127.0.0.1') {
    console.log('[vinil] 아이패드에서 열려면 HOST=0.0.0.0 node prototype/serve.mjs');
  }
  console.log('[vinil] Ctrl+C 로 종료');
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    console.log(`\n[vinil] ${signal} — 서버를 종료합니다.`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1500).unref();
  });
}
