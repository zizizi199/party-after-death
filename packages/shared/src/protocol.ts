import { MG } from './constants.ts';
import { PLAYERS } from './minigames/config.ts';
import type { Command, MatchView, MgEvent, MgKind, MgView, Mode, Phase } from './types.ts';

/** `full` trận bàn cờ, `mini` năm trò liên tiếp, hoặc mã một trò để chơi riêng trò đó. */
export type SetupId = 'full' | 'mini' | 'team' | MgKind;
export interface GameSetup { mode: Mode; rounds?: number; kinds?: MgKind[]; night?: boolean; name: string; desc: string }
const one = (k: MgKind): GameSetup => ({ mode: 'minigame', rounds: 1, kinds: [k], name: MG[k].name, desc: MG[k].goal });
export const SETUPS: Record<SetupId, GameSetup> = {
  full: { mode: 'quick', name: 'Trận đầy đủ', desc: 'Đi quanh chợ, ai đủ 3 cúp trước thì thắng. Mỗi vòng một trò khác nhau' },
  mini: { mode: 'minigame', rounds: 5, name: 'Chỉ minigame', desc: 'Năm trò liên tiếp, 5–7 phút' },
  team: { mode: 'minigame', rounds: 5, night: true, name: 'Đêm hội đồng đội', desc: 'Năm trò chia phe, đủ 4 người' },
  palanquin: one('palanquin'), portrait: one('portrait'), kitchen: one('kitchen'), shuttle: one('shuttle'), seal: one('seal'),
  pearl: one('pearl'), hotpot: one('hotpot'), grandpa: one('grandpa'), fan: one('fan'), auction: one('auction'),
  odd: one('odd'), noodles: one('noodles'), hide: one('hide'), taxi: one('taxi'),
  ferry: one('ferry'), brake: one('brake'), feast: one('feast'), coffin: one('coffin'), chicken: one('chicken'), photo: one('photo'),
};

/** Các giai đoạn diễn ra trên bàn cờ */
export const isBoard = (p?: Phase) => p === 'tour' || p === 'order' || p === 'turn' || p === 'resolve' || p === 'fork' || p === 'choice';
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
  social: { id: string; s: Social };
}
/** Máy khách → máy chủ */
export interface ClientMessages { seat: number; ready: boolean; bots: boolean; setup: SetupId; start: null; cmd: Command; social: Social }

/** Quậy trên bàn cờ và phòng chờ: nhảy, thả biểu cảm, chat. Không dính tới luật chơi nên đi kênh riêng, không vào `Match`. */
export type EmoteId = 'cuoi' | 'votay' | 'khoc' | 'so' | 'choang' | 'nem';
/** anim: động tác của nhân vật */
export const EMOTES: Record<EmoteId, { name: string; anim: string; dur: number }> = { cuoi: { name: 'Hả hê', anim: 'win', dur: 1.8 }, votay: { name: 'Vỗ tay', anim: 'clap', dur: 1.8 }, khoc: { name: 'Khóc', anim: 'cry', dur: 2.2 }, so: { name: 'Hoảng', anim: 'scare', dur: 1.6 }, choang: { name: 'Choáng', anim: 'dizzy', dur: 1.8 }, nem: { name: 'Dọa ném', anim: 'toss', dur: 0.9 } };
export const QUICK_CHAT = ['Nhanh lên!', 'Cúp là của tao!', 'Tha cho tao!', 'Đứa nào ném dép đấy?', 'Hên thôi!', 'Chơi lại đi!'];
export type Social = { k: 'hop' } | { k: 'emote'; v: EmoteId } | { k: 'chat'; v: string };
export const CHAT_MAX = 60;
/** Kiểm tra và làm sạch trước khi phát cho cả phòng; sai thì trả null */
export function cleanSocial(s: unknown): Social | null {
  if (!s || typeof s !== 'object') return null; const { k, v } = s as { k?: unknown; v?: unknown };
  if (k === 'hop') return { k }; if (k === 'emote') return typeof v === 'string' && Object.hasOwn(EMOTES, v) ? { k, v: v as EmoteId } : null;
  if (k !== 'chat' || typeof v !== 'string') return null; const t = v.replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, CHAT_MAX); return t ? { k, v: t } : null;
}
/** Giới hạn tốc độ của một người: nhảy và biểu cảm thoải mái hơn chat */
export class SocialGate {
  private last: Record<string, number[]> = {};
  ok(k: Social['k'], now: number) { const [n, ms] = k === 'chat' ? [4, 6000] : [8, 3000], l = (this.last[k] ??= []).filter((t) => now - t < ms); this.last[k] = l; if (l.length >= n) return false; l.push(now); return true; }
}

/** Không có chữ dễ nhầm (0/O, 1/I). */
export const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LEN = 4;
export const cleanName = (s: unknown) => String(s ?? '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
export const cleanCode = (s: unknown) => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LEN);
