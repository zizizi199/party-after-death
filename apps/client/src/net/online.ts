import { Client, type Room } from '@colyseus/sdk';
import type { Command, Input, LobbyView, MatchView, MgEvent, MgView, Social } from '@pad/shared';
import type { MgFrame, Session, SessionHooks } from './session.ts';
import { Smoother } from './smooth.ts';

const DELAY = 100; // ms xem trễ để nội suy người khác cho mượt
const TOKEN = 'pad-phien';
const serverUrl = () => import.meta.env.VITE_SERVER_URL || (import.meta.env.DEV ? `${location.protocol}//${location.hostname}:2567` : location.origin);
const store = { get: () => { try { return JSON.parse(sessionStorage.getItem(TOKEN) ?? 'null') as { code: string; token: string } | null; } catch { return null; } }, set: (v: unknown) => { try { if (v) sessionStorage.setItem(TOKEN, JSON.stringify(v)); else sessionStorage.removeItem(TOKEN); } catch { /* trình duyệt chặn lưu trữ */ } } };
export const savedSeat = (code: string) => store.get()?.code === code;

export class OnlineSession implements Session {
  readonly kind = 'online'; me: string;
  private view: MatchView | null = null; private seq = 0; private offset = Infinity; private gone = false; private sm: Smoother;
  private constructor(private room: Room, hooks: SessionHooks) {
    this.me = room.sessionId; this.sm = new Smoother(this.me);
    this.remember();
    room.onMessage('social', (m: { id: string; s: Social }) => hooks.social?.(m.id, m.s));
    room.onMessage('lobby', (l: LobbyView) => hooks.lobby?.(l));
    room.onMessage('view', (v: MatchView) => {
      const o = this.view; if (v.match !== o?.match) this.seq = 0;
      if (v.match !== o?.match || v.round !== o.round || (v.phase !== o.phase && v.phase !== 'mg')) this.sm.reset();
      this.view = v; hooks.view(v);
    });
    room.onMessage('mg', (m: { t: number; v: MgView; e: MgEvent[] }) => { this.offset = Math.min(this.offset + 0.05, performance.now() - m.t); this.sm.push(m.t, m.v, m.e); });
    room.onDrop(() => hooks.link?.('lost'));
    room.onReconnect(() => { this.seq = 0; this.sm.reset(); this.offset = Infinity; this.remember(); hooks.link?.('ok'); });
    room.onLeave(() => { store.set(null); if (!this.gone) hooks.link?.('gone'); });
  }
  get code() { return this.room.roomId; }
  private remember() { store.set({ code: this.room.roomId, token: this.room.reconnectionToken }); }
  static async create(name: string, hooks: SessionHooks) { return new OnlineSession(await new Client(serverUrl()).create('party', { name }), hooks); }
  /** Tải lại trang giữa trận thì lấy lại đúng ghế bằng mã phiên riêng; mã phòng chỉ dùng để vào ghế mới. */
  static async join(code: string, name: string, hooks: SessionHooks) {
    const c = new Client(serverUrl()), s = store.get();
    if (s?.code === code) { try { return new OnlineSession(await c.reconnect(s.token), hooks); } catch { store.set(null); } }
    return new OnlineSession(await c.joinById(code, { name }), hooks);
  }
  lobby(t: 'seat' | 'ready' | 'bots' | 'setup' | 'start', v: unknown = null) { this.room.send(t, v); }
  social(s: Social) { this.room.send('social', s); }
  again() { this.lobby('ready', true); }
  leave() { this.gone = true; store.set(null); void this.room.leave(); }
  send(i: Input) {
    if (!this.view) return; this.sm.input(i);
    const c: Command = { m: this.view.match, r: this.view.round, p: this.view.phase, s: ++this.seq, i }; if (this.view.phase === 'mg' && this.sm.last) c.f = this.sm.last.pid;
    this.room.send('cmd', c);
  }
  frame(now: number, dt: number): MgFrame | null { const p = this.view?.phase; return (p === 'mg' || p === 'count') ? this.sm.frame(now - this.offset, DELAY, dt) : null; }
}
