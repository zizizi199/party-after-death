import type { Social } from './protocol.ts';
import type { Rng } from './rng.ts';
import type { Pid, PlayerInfo, Step } from './types.ts';

export interface Reaction { id: Pid; s: Social; /** Giây chờ kể từ lúc đoạn diễn bắt đầu */ t: number }
const emo = (v: 'cuoi' | 'votay' | 'khoc' | 'so' | 'choang' | 'nem'): Social => ({ k: 'emote', v }), say = (v: string): Social => ({ k: 'chat', v });
const MAD = ['Nhớ mặt đấy nhé!', 'Ơ kìa, chơi gì kỳ vậy?', 'Đợi đấy, tao trả thù.', 'Bạn bè thế à?'], GLOAT = ['Hehe, xin lỗi nha!', 'Cho mày chừa!', 'Lỡ tay thôi mà.'], ENVY = ['Trời ơi, hụt rồi!', 'Hên thế!', 'Cúp đó là của tao mà!'], JOY = ['Cúp về tay!', 'Đẹp trai lại còn hên!'];
/** Bot quậy lại cho vui: ai bị phá thì tức, ai mua cúp thì mừng. Chỉ để trang trí, không dính luật chơi. */
export function botReactions(script: Step[], players: PlayerInfo[], rng: Rng): Reaction[] {
  const bots = players.filter((p) => p.bot).map((p) => p.id), out: Reaction[] = []; let t = 0, talk = 0;
  const add = (id: Pid, s: Social, d: number) => { if (bots.includes(id)) out.push({ id, s, t: t + d }); }, chat = (id: Pid, l: string[], d: number, p: number) => { if (!talk && bots.includes(id) && rng.chance(p)) { talk = 1; add(id, say(rng.pick(l)), d); } };
  for (const st of script) {
    if (st.t === 'item' && st.target && st.target !== st.by) { if (st.fx.some((f) => f.blocked)) add(st.target, emo('cuoi'), 1.2); else { chat(st.target, MAD, 1.5, 0.45); if (rng.chance(0.4)) add(st.by, emo('cuoi'), 1.3); chat(st.by, GLOAT, 1.6, 0.2); } }
    if (st.t === 'cup') { chat(st.id, JOY, 1.4, 0.5); for (const id of bots) if (id !== st.id) { if (rng.chance(0.35)) add(id, { k: 'hop' }, 1.2 + rng.range(0, 0.8)); chat(id, ENVY, 2, 0.3); } }
    if (st.t === 'cupno' || st.t === 'trip') for (const id of bots) if (id !== st.id && rng.chance(0.35)) add(id, emo(rng.chance(0.5) ? 'cuoi' : 'votay'), 0.8 + rng.range(0, 0.6));
    t += st.dur;
  }
  return out;
}
