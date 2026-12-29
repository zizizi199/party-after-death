import type { ItemId, LobbyView, MatchView, MgView, Mood, StatMap } from '@pad/shared';
import { create } from 'zustand';
import type { OnlineSession } from './net/online.ts';
import type { Session } from './net/session.ts';

export type Screen = 'home' | 'pick' | 'room' | 'game';
interface State {
  screen: Screen; session: Session | null; view: MatchView | null; viewAt: number; lobby: LobbyView | null;
  link: 'ok' | 'lost'; muted: boolean; touch: boolean; busy: string; error: string; loaded: number;
  /** Đang ngắm mục tiêu cho món này */
  aim: ItemId | null;
  /** Trạng thái trò chọn bí mật và thẻ nhiệm vụ, chỉ đổi khi có thay đổi thật */
  mgv: MgView | null;
  /** Tấm che lúc chuyển màn */
  wipe: { title: string; sub: string; out: boolean; n: number } | null;
  photos: string[];
  /** Lời Diêm Vương đang hiện */
  mc: { text: string; mood: Mood; n: number } | null;
  notice: { icon: string; title: string; text: string; n: number } | null;
  /** Đang xem toàn cảnh bản đồ */
  map: boolean;
  chat: { id: string; name: string; seat: number; text: string; n: number }[]; chatOpen: boolean;
}
export const useApp = create<State>(() => ({ screen: 'home', session: null, view: null, viewAt: 0, lobby: null, link: 'ok', muted: false, touch: matchMedia('(pointer: coarse)').matches, busy: '', error: '', loaded: 0, aim: null, mgv: null, mc: null, notice: null, wipe: null, photos: [], map: false, chat: [], chatOpen: false }));
export const app = { get: useApp.getState, set: useApp.setState };
export const online = () => { const s = app.get().session; return s?.kind === 'online' ? (s as OnlineSession) : null; };
/** Bản xem thử không có máy chủ thì ẩn phần chơi online. */
export const OFFLINE = !!import.meta.env.VITE_OFFLINE;

const KEY = 'pad-ten';
export const savedName = () => { try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; } };
export const saveName = (n: string) => { try { localStorage.setItem(KEY, n); } catch { /* không lưu được thì thôi */ } };
/** Số liệu đổi mỗi khung hình. HUD đọc thẳng, không bắt React vẽ lại cả cây. */
export const live = {
  left: 0, score: {} as Record<string, number>, holder: null as string | null, mad: false, cd: 0, near: false,
  /** Số dư đang hiện trên bàn cờ, chạy theo từng bước của hoạt cảnh */
  stats: {} as StatMap,
  cd2: 0, dur: 1, stage: '',
  /** Phần minh hoạ luật: đang ở bước nào, nút nào đang được bấm (tới thời điểm `till`) */
  demo: { step: 0, press: '', till: 0 },
};
/** Giây còn lại của giai đoạn hiện tại */
export const timeLeft = () => { const { view, viewAt } = app.get(); return view ? Math.max(0, view.endsIn - (performance.now() - viewAt) / 1000) : 0; };
let n = 0;
export const speak = (text: string, mood: Mood) => app.set({ mc: { text, mood, n: ++n } });
let said = '';
/** Biển báo giữa màn hình. `key` để một chuyện không báo hai lần. */
export const announce = (key: string, icon: string, title: string, text = '') => { if (key === said) return; said = key; app.set({ notice: { icon, title, text, n: ++n } }); };
export const nextId = () => ++n;
