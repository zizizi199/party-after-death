// Vẽ lại toàn bộ hình: npm i -D playwright && npx playwright install chromium && node tools/art/bake.mjs
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright');
const dir = dirname(fileURLToPath(import.meta.url)), out = join(dir, '../../apps/client/src/assets');
mkdirSync(join(out, 'icons'), { recursive: true });
const srv = createServer((q, r) => { try { const b = readFileSync(join(dir, q.url.split('?')[0].replaceAll('..', ''))); r.setHeader('content-type', q.url.includes('.js') ? 'text/javascript' : 'text/html'); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const br = await chromium.launch({ executablePath: process.env.CHROME || undefined }), pg = await br.newPage();
pg.on('pageerror', (e) => console.error(e));
await pg.goto(`http://localhost:${srv.address().port}/bake.html`); await pg.waitForFunction(() => document.title === 'ok');
const save = (f, u) => { const b = Buffer.from(u.split(',')[1], 'base64'); writeFileSync(join(out, f), b); console.log(f, (b.length / 1024).toFixed(0) + ' KB'); };
const a = await pg.evaluate(() => window.bakeAtlas());
save('atlas.webp', a.img); writeFileSync(join(out, 'atlas.json'), JSON.stringify(a.json)); console.log(a.json.w, a.json.h, Object.keys(a.json.frames).length, 'khung');
const a2 = await pg.evaluate(() => window.bakeAtlas(true));
save('atlas2.webp', a2.img); writeFileSync(join(out, 'atlas2.json'), JSON.stringify({ w: a2.json.w, h: a2.json.h, frames: a2.json.frames })); console.log(a2.json.w, a2.json.h, Object.keys(a2.json.frames).length, 'khung 2');
for (const [k, f] of [['+nha', 'san-nha'], ['+quan', 'san-quan'], ['+vuon', 'san-vuon'], ['+duong', 'san-duong'], ['=leu', 'san-leu'], ['=noi', 'san-noi'], ['=phong', 'san-phong'], ['=dau', 'san-dau'], ['#cauda', 'san-cauda'], ['#don', 'san-don'], ['#nghia', 'san-nghia'], ['#so', 'san-so'], ['ga', 'san-ga'], ['mua', 'san-mua'], ['anh', 'san-anh'], ['mam', 'san-mam'], ['do', 'san-do'], ['cau', 'san-cau']]) save(`${f}.webp`, await pg.evaluate((k) => window.bakeArena(k), k));
// Đường đi vẽ theo đúng toạ độ ô trong luật chơi
const src = readFileSync(join(dir, '../../packages/shared/src/board.ts'), 'utf8');
const cells = [...src.matchAll(/c\('(\w+)', (-?[\d.]+), (-?[\d.]+), ([\d, ]+)\)/g)].map((m) => ({ type: m[1], x: +m[2], y: +m[3], next: m[4].split(',').map((n) => +n - 1) }));
(await pg.evaluate((o) => window.bakeBoard(o), cells)).forEach((u, i) => save(['ban-co', 'ban-co-vien', 'ban-co-nuoc'][i] + '.webp', u));
for (const [k, u] of Object.entries(await pg.evaluate(() => window.bakeIcons()))) save(`icons/${k}.webp`, u);
mkdirSync(join(out, '../../public'), { recursive: true });
save('../../public/ca-hoi.webp', await pg.evaluate(() => window.bakeXe()));
save('../../public/pho-dem.webp', await pg.evaluate(() => window.bakePho()));
for (const n of [192, 512]) save(`../../public/icon-${n}.png`, await pg.evaluate((n) => window.bakeApp(n), n));
await br.close(); srv.close();
