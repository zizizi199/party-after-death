import { cleanSocial, type EmoteId, EMOTES, isBoard, type Social, SocialGate } from '@pad/shared';
import { sfx } from './audio.ts';
import { ref } from './game/ref.ts';
import { app, nextId } from './store.ts';

const gate = new SocialGate();
/** Quậy được ở phòng chờ, trên bàn cờ và lúc trao giải; trong minigame thì không, để khỏi vướng nút */
export const canPlay = () => { const { screen, view, lobby } = app.get(); return screen === 'room' ? !!lobby : screen === 'game' && (isBoard(view?.phase) || view?.phase === 'reward' || view?.phase === 'end'); };
export function receive(id: string, s: Social) {
  const { view, lobby } = app.get(), who = view?.players.find((p) => p.id === id) ?? lobby?.members.find((m) => m.id === id), a = ref.stage?.actors.get(id); if (!who) return;
  if (s.k === 'chat') { app.set({ chat: [...app.get().chat, { id, name: who.name, seat: who.seat, text: s.v, n: nextId() }].slice(-40) }); sfx.click(); if (a) { a.say = s.v; a.sayT = 4; } return; }
  if (!a || !canPlay()) return;
  if (s.k === 'hop') { if (a.hop <= 0) { a.hop = 0.01; a.vhop = 8.5; a.kick(5); sfx.jump(); } } else { const e = EMOTES[s.v]; a.emote(e.anim, e.dur); a.kick(5); if (s.v === 'khoc') sfx.sad(); else if (s.v === 'cuoi') sfx.laugh(); else sfx.poof(); }
}
/** Mình làm gì thì thấy ngay trên máy mình, rồi mới gửi đi */
export function social(raw: Social) { const s = cleanSocial(raw), ss = app.get().session; if (!s || !ss || !canPlay() || !gate.ok(s.k, performance.now())) return false; receive(ss.me, s); ss.social(s); return true; }
export const hop = () => social({ k: 'hop' });
export const emote = (v: EmoteId) => social({ k: 'emote', v });
