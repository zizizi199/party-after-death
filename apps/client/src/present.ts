import { type MatchView, MG } from '@pad/shared';
import { sfx } from './audio.ts';
import { ref } from './game/ref.ts';
import { app } from './store.ts';

/** Nhóm các giai đoạn dùng chung một cảnh; đổi nhóm thì kéo màn khói che lúc thay cảnh. */
const scene = (v: MatchView | null) => (!v ? '' : v.phase === 'mgIntro' || v.phase === 'count' || v.phase === 'mg' ? `${v.match}/${v.round}/${v.duel}/${v.mg}` : v.phase === 'reward' || v.phase === 'end' ? `${v.match}/${v.round}/buc` : `${v.match}/${v.round}/ban`);
const label = (v: MatchView): [string, string] => {
  const r = v.rounds > 1 ? `Vòng ${v.round}/${v.rounds}` : '';
  if (v.phase === 'reward') return ['Trao thưởng', r]; if (v.phase === 'end') return ['Công bố kết quả', '']; if (v.phase === 'mgIntro' || v.phase === 'count' || v.phase === 'mg') return [MG[v.mg!].name, v.duel ? 'Quyết đấu' : r]; return ['Bàn cờ Chợ Đêm', r];
};
const IN = 330, OUT = 430;
let next: { v: MatchView; at: number } | null = null, busy = false, n = 0, timer = 0;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const show = (v: MatchView, at: number) => app.set({ view: v, viewAt: at, screen: 'game' });

export function present(v: MatchView) {
  const at = performance.now(), cur = app.get().view;
  if (busy) { next = { v, at }; return; }
  const need = v.phase === 'mgIntro' || v.phase === 'count' || v.phase === 'mg' ? v.mg! : v.phase === 'reward' || v.phase === 'end' ? 'chicken' : 'ban';
  if (scene(cur) === scene(v) || (still.matches && ref.stage?.hasBg(need))) { show(v, at); return; }
  busy = true; next = { v, at }; const [title, sub] = label(v); app.set({ wipe: { title, sub, out: false, n: ++n } }); sfx.wipe();
  const t0 = performance.now(), swap = () => {
    if (!next) return; const st = ref.stage;
    if (st && !st.hasBg(need) && performance.now() - t0 < 10000) { timer = window.setTimeout(swap, 60); return; }
    const q = next; next = null; show(q.v, q.at); requestAnimationFrame(() => requestAnimationFrame(() => { const w = app.get().wipe; if (w) app.set({ wipe: { ...w, out: true } }); busy = false; timer = window.setTimeout(() => { if (!busy) app.set({ wipe: null }); }, OUT); }));
  };
  timer = window.setTimeout(swap, IN);
}
export function stopPresent() { clearTimeout(timer); busy = false; next = null; app.set({ wipe: null }); }
