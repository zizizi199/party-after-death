import { MG } from './constants.ts';
import { PLAYERS } from './minigames/config.ts';
import type { Command, MatchView, MgEvent, MgKind, MgView, Mode } from './types.ts';

/** `full` trận bàn cờ, `mini` năm trò liên tiếp, hoặc mã một trò để chơi riêng trò đó. */
export type SetupId = 'full' | 'mini' | 'team' | MgKind;
export interface GameSetup { mode: Mode; rounds?: number; kinds?: MgKind[]; night?: boolean; name: string; desc: string }
const one = (k: MgKind): GameSetup => ({ mode: 'minigame', rounds: 1, kinds: [k], name: MG[k].name, desc: MG[k].goal });
export const SETUPS: Record<SetupId, GameSetup> = {
  full: { mode: 'quick', name: 'Trận đầy đủ', desc: '10 vòng, 10 trò khác nhau, khoảng 15–25 phút' },
  mini: { mode: 'minigame', rounds: 5, name: 'Chỉ minigame', desc: 'Năm trò liên tiếp, 5–7 phút' },
  team: { mode: 'minigame', rounds: 5, night: true, name: 'Đêm hội đồng đội', desc: 'Năm trò chia phe, đủ 4 người' },
  palanquin: one('palanquin'), portrait: one('portrait'), kitchen: one('kitchen'), shuttle: one('shuttle'), seal: one('seal'),
  pearl: one('pearl'), hotpot: one('hotpot'), grandpa: one('grandpa'), fan: one('fan'), auction: one('auction'),
  odd: one('odd'), noodles: one('noodles'), hide: one('hide'), taxi: one('taxi'),
  ferry: one('ferry'), brake: one('brake'), feast: one('feast'), coffin: one('coffin'), chicken: one('chicken'), photo: one('photo'),
};

/** Số người ít nhất để bắt đầu kiểu chơi này */
export const needPlayers = (s: SetupId) => { const { kinds, night } = SETUPS[s]; return night ? 4 : kinds?.length === 1 ? PLAYERS[kinds[0]!][0] : 2; };

export interface LobbyMember { id: string; name: string; seat: number; ready: boolean; online: boolean; host: boolean }
export interface LobbyView { code: string; members: LobbyMember[]; bots: boolean; setup: SetupId; playing: boolean }

/** Máy chủ → máy khách */
export interface ServerMessages {
  lobby: LobbyView;
  view: MatchView;
  /** t: giờ máy chủ (ms) lúc chụp; e: sự kiện từ gói trước */
  mg: { t: number; v: MgView; e: MgEvent[] };
}
/** Máy khách → máy chủ */
export interface ClientMessages { seat: number; ready: boolean; bots: boolean; setup: SetupId; start: null; cmd: Command }

/** Không có chữ dễ nhầm (0/O, 1/I). */
export const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LEN = 4;
export const cleanName = (s: unknown) => String(s ?? '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
export const cleanCode = (s: unknown) => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LEN);
