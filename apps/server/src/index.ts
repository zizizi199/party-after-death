import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import express from 'express';
import { PartyRoom } from './rooms/PartyRoom.ts';

const port = Number(process.env.PORT ?? 2567), dist = fileURLToPath(new URL('../../client/dist', import.meta.url));
function site(app: express.Application) {
  app.get('/khoe', (_, r) => { r.json({ ok: true }); });
  // Có bản đã build thì phục vụ luôn trang web: một cổng, một đường link cho cả nhóm
  if (existsSync(dist)) app.use(express.static(dist, { setHeaders: (r, f) => { if (f.includes('/assets/')) r.setHeader('cache-control', 'public, max-age=31536000, immutable'); } }));
}

const transport = new WebSocketTransport({ server: createServer(), pingInterval: 4000, pingMaxRetries: 3 });
if (process.env.LAG) transport.simulateLatency(Number(process.env.LAG)); // LAG=80 npm start: giả lập mạng chậm để thử
const server = new Server({ transport, express: site, greet: false });
server.define('party', PartyRoom);
await server.listen(port);
const lan = Object.values(networkInterfaces()).flat().find((i) => i && i.family === 'IPv4' && !i.internal)?.address;
console.log(`Máy chủ Party After Death: http://localhost:${port}${lan ? `  |  cùng Wi-Fi: http://${lan}:${port}` : ''}${existsSync(dist) ? '' : '  (chưa build giao diện, chạy npm run dev hoặc npm run build)'}`);
