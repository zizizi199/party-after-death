// npm run sim: cho bot tự chơi để đo cân bằng. Bot không phải người thật, chỉ dùng để so sánh tương đối.
import { Match } from '../src/index.ts';
const G = Number(process.argv[2] ?? 200), P = Number(process.argv[3] ?? 4), rounds: number[] = [], time: number[] = [], n: Record<string, number> = {}, cups = [0, 0, 0, 0], seatWin = [0, 0, 0, 0]; let turns = 0, coins = 0, lead = 0, boardT = 0;
const add = (k: string, v = 1) => { n[k] = (n[k] ?? 0) + v; };
for (let s = 0; s < G; s++) {
  const m = new Match(['A', 'B', 'C', 'D'].slice(0, P).map((id, seat) => ({ id, name: id, seat, bot: true })), { seed: s * 7919 + 1 }); let seen = 0, t = 0;
  while (!m.over) {
    m.tick(1 / 20); t += 1 / 20; if (m.phase !== 'mg' && m.phase !== 'count' && m.phase !== 'mgIntro' && m.phase !== 'reward') boardT += 1 / 20;
    if (m.phase === 'resolve' && seen !== m.step) { seen = m.step; for (const k of m.script!) { add(k.t); if (k.t === 'item') add('do.' + k.item); if (k.t === 'dice') turns++; } }
  }
  rounds.push(m.round); time.push(t / 60); m.final!.order.forEach((o, i) => { cups[i]! += o.cups; coins += o.coins; }); seatWin[m.order.indexOf(m.final!.order[0]!.id)]!++;
  if (m.final!.order[0]!.mgWins === Math.max(...m.final!.order.map((o) => o.mgWins))) lead++;
}
const q = (l: number[], p: number) => [...l].sort((a, b) => a - b)[Math.floor((l.length - 1) * p)]!, f = (x: number) => (x / G).toFixed(2);
console.log({ 'vòng (10%, giữa, 90%, dài nhất)': [0.1, 0.5, 0.9, 1].map((p) => q(rounds, p)).join(' / '), 'phút (bot sẵn sàng ngay)': [0.1, 0.5, 0.9, 1].map((p) => q(time, p).toFixed(0)).join(' / '), 'giây bàn cờ mỗi vòng': (boardT / rounds.reduce((a, b) => a + b, 0)).toFixed(0), 'cúp theo hạng': cups.map(f).join(' / '), 'xu còn lại mỗi người': f(coins / P), 'thắng theo thứ tự đi': seatWin.join(' / '), 'người thắng cũng dẫn minigame': f(lead) });
console.log(Object.entries(n).sort().map(([k, v]) => `${k} ${f(v)}`).join(', '));
