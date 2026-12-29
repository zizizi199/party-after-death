import { cleanCode, cleanName, type LobbyView, type MatchView, type SetupId } from '@pad/shared';
import { sfx } from './audio.ts';
import { LocalSession } from './net/local.ts';
import type { Session, SessionHooks } from './net/session.ts';
import { present, stopPresent } from './present.ts';
import { receive } from './social.ts';
import { app, savedName, saveName } from './store.ts';

const hooks: SessionHooks = {
  view: (v: MatchView) => present(v),
  lobby: (l: LobbyView) => { const { screen, view } = app.get(); app.set({ lobby: l, ...(l.playing || view ? {} : { screen: screen === 'home' ? 'room' : screen }) }); },
  social: receive,
  link: (s) => { if (s === 'gone') { quit(); app.set({ error: 'Đã rời phòng vì mất kết nối quá lâu.' }); } else app.set({ link: s }); },
};
export function playBots(name: string, seat: number, setup: SetupId) {
  const n = cleanName(name) || 'Bạn'; saveName(cleanName(name));
  const s = new LocalSession(n, seat, setup, hooks);
  app.set({ session: s, lobby: null, link: 'ok' });
}
async function connect(label: string, name: string, go: (n: string) => Promise<Session>) {
  const n = cleanName(name); if (!n) { app.set({ error: 'Nhập tên của bạn trước đã.' }); return; }
  saveName(n); app.set({ busy: label, error: '' });
  try {
    const s = await go(n);
    app.set({ session: s, busy: '', link: 'ok', screen: app.get().view || app.get().wipe ? 'game' : 'room' });
    history.replaceState(null, '', `?phong=${(s as Session & { code: string }).code}`);
  } catch (e) {
    const m = String((e as Error).message ?? '');
    app.set({ busy: '', error: /not found/i.test(m) ? 'Không có phòng nào mang mã này.' : /full|locked|reached/i.test(m) ? 'Phòng này đủ 4 người rồi.' : 'Không nối được tới máy chủ. Thử lại sau ít giây.' });
  }
}
const net = () => import('./net/online.ts');
export const createRoom = (name: string) => connect('Đang mở phòng…', name, async (n) => (await net()).OnlineSession.create(n, hooks));
export const joinRoom = (code: string, name: string) => connect('Đang vào phòng…', name, async (n) => (await net()).OnlineSession.join(cleanCode(code), n, hooks));
export function quit() {
  stopPresent(); const wasOnline = app.get().session?.kind === 'online';
  app.get().session?.leave();
  if (wasOnline) history.replaceState(null, '', location.pathname);
  app.set({ photos: [], map: false, chat: [], chatOpen: false, session: null, view: null, lobby: null, mgv: null, aim: null, mc: null, notice: null, screen: 'home', link: 'ok', busy: '' });
}
export const again = () => { sfx.click(); app.set({ photos: [] }); app.get().session?.again(); };

/** Tải lại trang khi đang có ghế trong phòng thì vào thẳng lại, không hỏi gì thêm. */
export async function resume() {
  const code = cleanCode(new URLSearchParams(location.search).get('phong'));
  if (code && savedName() && (await net()).savedSeat(code)) void joinRoom(code, savedName());
}
