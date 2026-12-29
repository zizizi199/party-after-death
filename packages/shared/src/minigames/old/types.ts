import type { Pid } from '../../types.ts';

/** Hai trò của tài liệu cũ (Đứng Đúng Màu, Chọn Quan Tài), tạm ngoài vòng bốc thăm. Chỉ giữ phần luật và test. */
export interface BodyView { id: Pid; x: number; y: number; vx: number; vy: number; f: number; st: number; score: number; cd: number }
export type OldEvent =
  | { e: 'grab' | 'throw' | 'dash' | 'fall' | 'safe'; id: Pid }
  | { e: 'bump'; id: Pid; to: Pid; steal: boolean }
  | { e: 'crazy' | 'call' | 'drop' | 'reveal' | 'round' };
export interface ColorView { k: 'color'; left: number; p: BodyView[]; grid: number[]; call: number; stage: 'show' | 'drop'; stageLeft: number; stageDur: number; round: number; rounds: number }
export interface CoffinView {
  k: 'coffin'; left: number; round: number; rounds: number; stage: 'pick' | 'reveal'; stageLeft: number; stageDur: number;
  caps: number[]; say: Record<Pid, number>; picked: Pid[]; mine: number; reveal: Record<Pid, number> | null; caught: number[]; score: Record<Pid, number>;
}
