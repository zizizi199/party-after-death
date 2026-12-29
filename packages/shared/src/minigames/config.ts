import type { MgKind } from '../types.ts';

/** Số liệu lấy từ docs/minigames.json v0.1. Thời gian tính bằng ms, khoảng cách theo sân 960x640. */
export const TICK_MS = 50;
export const WORLD = { w: 960, h: 640, r: 22, speed: 240, dashDist: 96, dashMs: 150, dashCdMs: 1800, inputMs: 250 };
export const CFG = {
  ferry: { rounds: 5, phases: [['pick', 5000], ['reveal', 2000]], byPlayers: { 1: [[1, 5], [1, 3], [2, 1]], 2: [[1, 5], [1, 3], [2, 1]], 3: [[1, 5], [2, 2], [3, 1]], 4: [[1, 5], [2, 3], [4, 1]] } as Record<number, [number, number][]> },
  brake: { rounds: 3, phases: [['brief', 1500], ['run', 5000], ['reveal', 3500]], edge: 1000, speed: 200, slide: [100, 200, 300], windowMs: 5000, graceMs: 120 },
  feast: { rounds: 5, phases: [['pick', 5000], ['reveal', 3000]], values: [5, 3, 1, -3], seats: { 1: [0], 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] } as Record<number, number[]> },
  coffin: { rounds: 1, phases: [['play', 45000]], cols: 6, rows: 4, cell: 160, block: 132, warningMs: [1500, 1200, 1000], periodMs: [3000, 2500, 2000], count: [2, 3, 4], /* trong đó mấy quan tài nhắm vào chỗ người đang đứng */ aimed: [1, 2, 2], solidMs: 1800, respawnMs: 1200, shieldMs: 1500, shoveCdMs: 2200, range: 100, push: 110, penalty: 40 },
  chicken: { rounds: 1, phases: [['play', 45000]], carrySpeed: 192, pickRadius: 62, hitRange: 90, hitCdMs: 1100, guardMs: 700, throwSpeed: 600, throwMs: 400, banMs: 650, rageStartsMs: 30000, rageEveryMs: 3000, windupMs: 750, pullMs: 500, pullSpeed: 320 },
  photo: { rounds: 3, phases: [['read', 2000], ['pose', 6500], ['freeze', 1500]], rect: [160, 100, 800, 540], center: [480, 320], centerRadius: 105, chicken: [650, 350], nearRadius: 100, sideThreshold: 400, jumpMs: 700, jumpCdMs: 1500, pushRange: 95, push: 95, pushCdMs: 1600 },
  odd: { rounds: 6, phases: [['show', 3500], ['reveal', 1500]], count: [3, 3, 4, 4, 6, 6], visibleMs: [3200, 2800, 2400, 2000, 1700, 1400], features: ['tail', 'hat', 'teeth', 'feet', 'ears', 'hands'] },
  noodles: { rounds: 5, phases: [['watch', 5000], ['pick', 3000], ['reveal', 1000]], counts: [3, 3, 4, 4, 5], guests: ['helmet', 'horn', 'pumpkin', 'crow', 'bones'], questions: ['unpaid', 'extra', 'chili', 'first', 'last'], enterEveryMs: 300, walkMs: 300, extraAtMs: 1600, chiliAtMs: 2200, payAtMs: 2900, payEndMs: 3600, leaveAtMs: 3700, leaveEveryMs: 250 },
  hide: { rounds: 5, phases: [['hide', 4000], ['hunt', 3000], ['reveal', 2000]], spots: ['coffin', 'altar', 'well', 'bush', 'toilet', 'hotpot'], searches: 2, noiseAt: 2, teamThreshold: { 2: 3, 3: 5, 4: 7 } as Record<number, number> },
  taxi: { rounds: 1, phases: [['play', 60000]], lanes: [80, 240, 400], steerSpeed: 240, maxSpeed: 300, accel: 200, coast: 80, brake: 420, stopSpeed: 60, stunMs: 800, stopRadius: 90, stopHalfWidth: 66, stations: [[600, 0], [1400, 2], [2200, 1], [3000, 0], [3800, 2], [4600, 1]], hazards: [[950, 1], [1750, 2], [2550, 0], [3350, 1], [4150, 2]], hazardRadius: 50, inputMs: 250, assistMs: 2000 },
  // ---------- 11–15, số liệu từ docs/minigames-11-20.json ----------
  pearl: { rounds: 5, phases: [['deal', 1000], ['pass1', 2000], ['pass2', 2000], ['inspect', 2000], ['reveal', 1000]], soloTarget: 3, scans: 2 },
  hotpot: { rounds: 1, phases: [['play', 45000]], arena: [480, 320, 270], speed: 240, aimSpeed: 345, grabRadius: 88, windupMs: 450, holdMs: 1250, cdMs: 1100, rescueRadius: 110, dashDistance: 110, dashMs: 200, dashCdMs: 2200, respawnMs: 1500, shieldMs: 1400, soloTarget: 5 },
  grandpa: { rounds: 1, phases: [['play', 40000]], awakenings: 6, warningMs: 400, openMs: 900, cooldownMs: 2500, bankMs: 2000, stunMs: 1500, teamTarget: 34, inputMs: 250 },
  fan: { rounds: 10, phases: [['aim', 1600], ['brace', 1500], ['reveal', 900]], teamTarget: 21 /* tài liệu ghi 23, hạ theo yêu cầu 29/12/2026 */ },
  auction: { rounds: 5, phases: [['bid', 6500], ['reveal', 1500]], values: [1, 2, 3, 4, 5], soloCoins: 18, teamCoinsEach: 6 },
  // ---------- 16–20 ----------
  palanquin: { rounds: 1, phases: [['play', 45000]], stepMs: 300, maxGap: 2, gates: 10, firstFrontMs: 3000, intervalMs: 4400, backDelayMs: 800, showMs: 2500, tiltMs: 500 },
  portrait: { rounds: 6, phases: [['view', 2000], ['hint', 3000], ['catch', 2000], ['reveal', 1000]], variants: 3, candidates: 6, maxHints: 3 },
  kitchen: { rounds: 2, phases: [['cook', 23000], ['swap', 2000]], buffer: 2, prepMs: 3000, orderMs: 5000, orders: 4, sendCdMs: 400, stunMs: 750 },
  shuttle: { rounds: 1, phases: [['play', 50000]], lanes: 5, stepMs: 300, flightMs: 1550, smashMs: 1050, passMs: 850, restartMs: 1500, cooldownMs: 1300 },
  seal: { rounds: 6, phases: [['plan', 5500], ['stamp', 1500]], grid: 5, maxSide: 3 },
} as const;
export type NoodleAsk = (typeof CFG.noodles.questions)[number];
export const MISSIONS = ['center', 'chicken', 'left', 'jump', 'together'] as const;
export type Mission = (typeof MISSIONS)[number];
/** Nhóm cơ chế, dùng để xếp lịch trận: không lặp nhóm liền nhau nếu còn lựa chọn. */
export const GROUP: Record<MgKind, 'move' | 'secret' | 'time' | 'watch' | 'team'> = { ferry: 'secret', feast: 'secret', brake: 'time', coffin: 'move', chicken: 'move', photo: 'move', odd: 'watch', noodles: 'watch', hide: 'team', taxi: 'team', pearl: 'team', hotpot: 'team', grandpa: 'team', fan: 'team', auction: 'team', palanquin: 'team', portrait: 'team', kitchen: 'team', shuttle: 'team', seal: 'team' };
/** Số người chơi được. Trò ngoài khoảng này không vào vòng bốc thăm. */
export const PLAYERS: Record<MgKind, [number, number]> = { ferry: [2, 4], brake: [2, 4], feast: [2, 4], coffin: [2, 4], chicken: [2, 4], photo: [2, 4], odd: [2, 4], noodles: [2, 4], hide: [3, 4], taxi: [4, 4], pearl: [4, 4], hotpot: [4, 4], grandpa: [4, 4], fan: [4, 4], auction: [4, 4], palanquin: [4, 4], portrait: [4, 4], kitchen: [4, 4], shuttle: [4, 4], seal: [4, 4] };
/** Trò chia phe: `solo` một người đấu cả bọn, `pairs` hai đội hai người. */
export const SIDES: Partial<Record<MgKind, 'solo' | 'pairs'>> = { hide: 'solo', taxi: 'pairs', pearl: 'solo', hotpot: 'solo', grandpa: 'solo', fan: 'solo', auction: 'solo', palanquin: 'pairs', portrait: 'pairs', kitchen: 'pairs', shuttle: 'pairs', seal: 'pairs' };
/** Bộ chơi theo đội 11–20: mất mạng 2 giây thì dừng cả phòng, tổng tối đa 12 giây mỗi trò */
export const TEAM_SET: readonly MgKind[] = ['pearl', 'hotpot', 'grandpa', 'fan', 'auction', 'palanquin', 'portrait', 'kitchen', 'shuttle', 'seal'];
export const PAUSE = { afterMs: 2000, budgetMs: 12000, resumeMs: 2000 };
export const durationMs = (k: MgKind) => CFG[k].rounds * CFG[k].phases.reduce((s, p) => s + p[1], 0);
