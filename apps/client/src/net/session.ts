import type { BodyView, Input, LobbyView, MatchView, MgEvent, MgView } from '@pad/shared';

/** Khung cảnh minigame tại một thời điểm, đã nội suy, để phần hình chỉ việc vẽ. */
export interface MgFrame { v: MgView; e: MgEvent[] }

/** Chơi với bot (trong máy) và chơi online dùng chung giao diện này, phần hình và UI không cần biết đang ở đâu. */
export interface Session {
  readonly kind: 'local' | 'online';
  me: string;
  send(i: Input): void;
  /** Gọi mỗi khung hình. Trả null khi không ở trong minigame. */
  frame(now: number, dt: number): MgFrame | null;
  again(): void;
  leave(): void;
}
export interface SessionHooks {
  view(v: MatchView): void;
  lobby?(l: LobbyView): void;
  link?(s: 'ok' | 'lost' | 'gone'): void;
}
export type { BodyView };
