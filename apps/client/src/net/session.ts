import type { BodyView, Input, LobbyView, MatchView, MgEvent, MgView, Social } from '@pad/shared';

/** Khung cảnh minigame tại một thời điểm, đã nội suy, để phần hình chỉ việc vẽ. */
export interface MgFrame { v: MgView; e: MgEvent[] }

/** Chơi với bot (trong máy) và chơi online dùng chung giao diện này, phần hình và UI không cần biết đang ở đâu. */
export interface Session {
  readonly kind: 'local' | 'online';
  me: string;
  send(i: Input): void;
  /** Nhảy, biểu cảm, chat: gửi cho những người khác */
  social(s: Social): void;
  /** Gọi mỗi khung hình. Trả null khi không ở trong minigame. */
  frame(now: number, dt: number): MgFrame | null;
  again(): void;
  leave(): void;
}
export interface SessionHooks {
  view(v: MatchView): void;
  lobby?(l: LobbyView): void;
  social?(id: string, s: Social): void;
  link?(s: 'ok' | 'lost' | 'gone'): void;
}
export type { BodyView };
