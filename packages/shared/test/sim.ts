// npm run sim: cho bot tự chơi để đo cân bằng. Bot không phải người thật, chỉ dùng để so sánh tương đối.
import { BOARD, Match, routes } from '../src/index.ts';
let many = 0, all = 0; for (let c = 0; c < BOARD.length; c++) for (let d = 1; d <= 6; d++) { all++; if (routes(c, d).size > 1) many++; }
console.log(`Lượt có từ 2 ô đích trở lên: ${((many / all) * 100).toFixed(0)}% tổ hợp ô × xúc xắc`);
const G = 400; let t = 0, rides = 0, loops = 0, betray = 0, deaths = 0, pts = 0, items = 0, lead = 0, turns = 0, ch = 0;
for (let s = 0; s < G; s++) {
  const m = new Match(['A', 'B', 'C', 'D'].map((id, seat) => ({ id, name: id, seat, bot: true })), { seed: s * 7919 + 1 }); let seen = 0;
  while (!m.over) { m.tick(1 / 20); t += 1 / 20; if (m.phase === 'resolve' && seen !== m.round) { seen = m.round; for (const k of m.script!) { if (k.t === 'loop') loops++; if (k.t === 'item' && !k.fail) items++; if (k.t === 'land' && k.betray) betray++; if (k.t === 'death') deaths++; } turns += 4; for (const p of m.players) if (p.plan.move?.kind === 'ride') rides++; else if (routes(p.pos, p.dice).size > 1) ch++; } }
  pts += m.final!.order[0]!.points; if (m.final!.order[0]!.mgWins === Math.max(...m.final!.order.map((o) => o.mgWins))) lead++;
}
const f = (n: number) => (n / G).toFixed(2);
console.log({ 'phút mỗi trận (bot khóa sớm)': f(t / 60), 'điểm người thắng': f(pts), 'tỉ lệ lượt đi ké': (rides / turns).toFixed(2), 'vòng lặp mỗi trận': f(loops), 'cú lừa mỗi trận': f(betray), 'lần gục mỗi trận': f(deaths), 'vật phẩm dùng mỗi trận': f(items), 'người thắng cũng dẫn minigame': f(lead) });
void ch;
