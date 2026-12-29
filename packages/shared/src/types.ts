export type Pid = string;
export type Mode = 'quick' | 'minigame';

export type CellType = 'start' | 'coin' | 'toll' | 'burn' | 'item' | 'shop' | 'bank' | 'event' | 'turn' | 'warp';
export type ItemId = 'plus' | 'minus' | 'cheat' | 'swap' | 'magnet' | 'pick' | 'dep' | 'reverse' | 'banana' | 'tow' | 'mix' | 'movecup' | 'shield';
/** Mã theo bộ 10 minigame: `coffin` là Mưa Quan Tài. */
export type MgKind = 'ferry' | 'brake' | 'feast' | 'coffin' | 'chicken' | 'photo' | 'odd' | 'noodles' | 'hide' | 'taxi' | 'pearl' | 'hotpot' | 'grandpa' | 'fan' | 'auction' | 'palanquin' | 'portrait' | 'kitchen' | 'shuttle' | 'seal';
/** Bàn cờ: `tour` lia bản đồ, `order` đổ xúc xắc giành lượt, `turn` lượt của một người, `resolve` diễn lại, `fork` chọn đường, `choice` mua đồ hoặc đổi đồ. */
export type Phase = 'tour' | 'order' | 'turn' | 'resolve' | 'fork' | 'choice' | 'mgIntro' | 'count' | 'mg' | 'reward' | 'end';
export type Mood = 'calm' | 'laugh' | 'angry' | 'sly';

export interface PlayerInfo { id: Pid; name: string; seat: number; bot?: boolean }

export interface Stats { hits: number; suffered: number; stolen: number; depHits: number; lost: number; steps: number }

/** Phần ai cũng được thấy. Túi đồ của người khác chỉ thấy số món. */
export interface PublicPlayer {
  id: Pid; name: string; seat: number; bot: boolean; online: boolean;
  /** dir: 1 đi xuôi, -1 đi ngược. slow: số bước bị trừ ở lượt tới */
  pos: number; dir: 1 | -1; coins: number; cups: number; slow: number;
  /** Điểm của chế độ Chỉ minigame */
  points: number; itemCount: number; ready: boolean; mgWins: number;
}

/** [ô, xu, cúp, số món, chiều] sau mỗi bước, để số trên màn hình đổi đúng lúc. */
export type StatTuple = [number, number, number, number, number];
export type StatMap = Record<Pid, StatTuple>;

export interface Effect { id: Pid; coins?: number; got?: ItemId; lost?: ItemId; blocked?: boolean; note?: string }
export type StepBody =
  | { t: 'item'; by: Pid; item: ItemId; target: Pid | null; cell: number | null; fx: Effect[] }
  /** plus / minus: bước cộng, trừ thêm; gian: số tự chọn */
  | { t: 'dice'; by: Pid; dice: [number, number]; plus: number; minus: number; total: number; gian: boolean }
  /** who: người đi rồi tới người bị kéo theo. pops: xu cộng trừ khi đi ngang ô thứ i của đường. left: số bước còn lại khi tới cuối đoạn */
  | { t: 'move'; who: Pid[]; path: number[]; pops: { i: number; coins: number }[]; left: number; back?: boolean }
  | { t: 'jump'; to: Record<Pid, number>; why: 'swap' | 'mix' | 'warp' }
  | { t: 'trip'; id: Pid; cell: number; owner: Pid; coins: number }
  | { t: 'cup'; id: Pid; cell: number; n: number }
  | { t: 'cupno'; id: Pid; cell: number; need: number }
  | { t: 'cupnew'; cell: number; from: number }
  | { t: 'land'; id: Pid; cell: number; type: CellType; fx: Effect[]; text?: string; turned?: Pid[] }
  | { t: 'say'; text: string; mood: Mood };
export type Step = StepBody & { dur: number; s: StatMap };

export interface RankRow { id: Pid; rank: number; tied: boolean; score: number; coins: number; pick: ItemId[] | null }
export interface Title { icon: string; name: string; id: Pid; detail: string }
export interface FinalView {
  order: { id: Pid; points: number; cups: number; coins: number; mgWins: number }[];
  titles: Title[];
  /** harm[a][b] = số lần a chơi xấu b */
  harm: Record<Pid, Record<Pid, number>>;
  nemesis: { a: Pid; b: Pid; n: number } | null;
  highlights: { round: number; text: string }[];
}

export type Pending =
  | { kind: 'shop'; offers: { item: ItemId; price: number }[] }
  | { kind: 'swap'; item: ItemId };

export interface MatchView {
  match: string; mode: Mode; rev: number;
  /** Tăng mỗi lần đổi giai đoạn, để phân biệt hai lượt liền nhau */
  step: number;
  phase: Phase; endsIn: number; phaseDur: number;
  /** rounds = 0: không giới hạn, chơi tới khi có người đủ cúp */
  round: number; rounds: number;
  players: PublicPlayer[];
  /** Người đang tới lượt và thứ tự đi của cả trận (rỗng khi chưa đổ xong) */
  turn: Pid | null; order: Pid[]; used: ItemId | null;
  /** Xúc xắc giành lượt đầu trận; hòa thì đổ thêm */
  rolls: Record<Pid, number[]>;
  cup: number; pot: number; bananas: { cell: number; owner: Pid }[];
  fork: { cells: number[]; left: number } | null;
  you: { id: Pid; items: ItemId[]; pick: ItemId[] | null; pending: Pending | null } | null;
  mg: MgKind | null; mgPlayers: Pid[];
  /** Vai đơn và hai đội của trò đang chơi, nếu là trò chia phe */
  solo: Pid | null; teams: Pid[][] | null;
  /** Đang dừng vì có người mất mạng: ai, còn bao nhiêu giây, hoặc đang đếm để chạy tiếp */
  pause: { who: Pid[]; left: number; resume: boolean } | null;
  rank: RankRow[] | null;
  script: Step[] | null;
  final: FinalView | null;
  mc: { text: string; mood: Mood } | null;
}

/** Mọi thao tác client được phép gửi. Server kiểm tra lại toàn bộ. */
export type Input =
  | { t: 'ready' }
  | { t: 'pick'; item: ItemId; drop?: number }
  /** Đổ xúc xắc: giành lượt đầu trận, hoặc để đi trong lượt mình */
  | { t: 'roll' }
  /** Dùng một món trước khi đổ. n: số bước tự chọn của Xúc Xắc Gian */
  | { t: 'use'; item: ItemId; target?: Pid; cell?: number; n?: number }
  /** Chọn đường ở ngã rẽ */
  | { t: 'way'; cell: number }
  | { t: 'buy'; item: ItemId | null; drop?: number }
  | { t: 'swap'; drop: number | null }
  | { t: 'mv'; x: number; y: number }
  | { t: 'dash' }
  | { t: 'act' }
  /**
   * Lệnh một số của minigame. choose: chọn thuyền, bước xoay, cửa, khách, chỗ trốn. brake: ms kể từ lúc xe chạy.
   * steer / pedal: trục lái và ga phanh (-1, 0, 1); hold: đang giữ nút (0, 1). Ba lệnh này phải gửi lại mỗi 100 ms khi còn giữ. scan: soi một người.
   */
  | { t: MgCmd; v: number }
  /** Chọn một nhóm ô, ví dụ hai chỗ Diêm Vương soi */
  | { t: 'set'; l: number[] };
export const MG_CMDS = ['choose', 'brake', 'steer', 'pedal', 'scan', 'hold'] as const;
export type MgCmd = (typeof MG_CMDS)[number];
/** Lệnh kèm mã trận, vòng, giai đoạn, số thứ tự; trong minigame thêm mã pha `f`. Lệnh cũ hoặc trùng bị bỏ. */
export interface Command { m: string; r: number; p: Phase; s: number; f?: string; i: Input }

/** st: 1 lướt, 8 đang hồi sinh, 16 miễn nhiễm, 32 đang nhảy. Toạ độ theo sân 960x640. cd: nút chính, cd2: nút phụ (0..1) */
export interface BodyView { id: Pid; x: number; y: number; vx: number; vy: number; f: number; st: number; cd: number; cd2: number }
export type MgEvent =
  | { e: 'grab' | 'throw' | 'dash' | 'swing' | 'squash' | 'spawn' | 'jump' | 'brake'; id: Pid }
  | { e: 'bump'; id: Pid; to: Pid; steal: boolean }
  | { e: 'land' | 'open'; v: number }
  | { e: 'car'; v: number; w: 'on' | 'off' | 'crash' | 'miss' | 'swap' | 'done' }
  /** p: điểm của cổng, -1 là lật kiệu */
  | { e: 'gate'; v: number; p: number }
  | { e: 'cook'; v: number; w: 'take' | 'wrong' | 'trash' | 'serve' | 'send' }
  | { e: 'kick'; id: Pid; w: 'kick' | 'pass' | 'smash' }
  | { e: 'point'; v: number; lane: number }
  | { e: 'crazy' | 'windup' | 'warn' | 'go' | 'reveal' | 'round' };
interface Head { round: number; rounds: number; stage: string; pid: string; left: number; dur: number; score: Record<Pid, number> }
type Pub<T> = Record<Pid, T>;
export interface FerryView extends Head { k: 'ferry'; boats: [number, number][]; mine: number; reveal: Pub<number> | null; sunk: number[]; delta: Pub<number> | null }
export interface BrakeView extends Head { k: 'brake'; slide: number; at: Pub<number>; delta: Pub<number> | null }
export interface FeastView extends Head { k: 'feast'; dishes: number[]; seat: Pub<number>; mine: number | null; reveal: Pub<number> | null; sum: number; got: Pub<number | null> | null; delta: Pub<number> | null }
export interface RainView extends Head { k: 'coffin'; p: BodyView[]; warn: { c: number; u: number }[]; solid: number[]; hits: Pub<number> }
export interface ChickenView extends Head { k: 'chicken'; p: BodyView[]; c: { x: number; y: number; by: Pid | null; fly: number; mad: boolean; dir: number; pull: boolean; ban: Pid | null } }
export interface PhotoView extends Head { k: 'photo'; p: BodyView[]; card: import('./minigames/config.ts').Mission | null; cards: Pub<import('./minigames/config.ts').Mission> | null; delta: Pub<number> | null }
export interface OddView extends Head { k: 'odd'; n: number; open: boolean; looks: number[] | null; mine: number; answer: number; reveal: Pub<number> | null; delta: Pub<number> | null }
export interface NoodlesView extends Head { k: 'noodles'; guests: { g: number; seat: number; u: number; st: number }[]; ask: import('./minigames/config.ts').NoodleAsk | null; cards: number[]; mine: number; answer: number; reveal: Pub<number> | null; delta: Pub<number> | null }
export interface HideView extends Head { k: 'hide'; king: Pid; mine: number; noisy: number[]; look: number[]; reveal: Pub<number> | null; set: Pid[]; free: number; need: number; max: number }
export interface TaxiView extends Head { k: 'taxi'; mine: number; car: { x: number; s: number; v: number; stun: boolean; dir: number; ped: number; hit: number[]; driver: Pid; pedal: Pid }; teams: { team: Pid[]; stop: number; done: boolean }[] }
export interface PearlView extends Head { k: 'pearl'; king: Pid; ghosts: Pid[]; owner: number; to: (number | null)[] | null; arrows: number[][]; scans: number; scan: number; scanYes: boolean | null; guess: number; path: number[] | null; right: number; need: number }
export interface HotpotView extends Head { k: 'hotpot'; king: Pid; p: BodyView[]; wind: number; held: Pid | null; hold: number; eaten: number; need: number }
export interface GrandpaView extends Head { k: 'grandpa'; king: Pid; eye: 'sleep' | 'warn' | 'open'; wakes: number; cd: number; hand: Pub<boolean>; bank: Pub<number>; prog: Pub<number> | null; stun: Pub<boolean>; sum: number; need: number }
export interface FanView extends Head { k: 'fan'; king: Pid; crew: Pid[]; pos: number[]; plan: (number | null)[] | null; power: number[] | null; strong: number; saved: number; last: number; need: number }
export interface AuctionView extends Head { k: 'auction'; king: Pid; crew: Pid[]; values: number[]; wallet: Pub<number>; bids: Pub<number>; solo: number; team: number; won: number | null }
type Team<T = object> = { team: Pid[]; pts: number } & T;
/** at: làn của đầu trước, đầu sau. front/back: còn mấy giây nữa tới lúc chốt từng đầu */
export interface PalanquinView extends Head { k: 'palanquin'; mine: number; gate: number; gates: number; target: [number, number] | null; front: number; back: number; got: number[]; tilt: number; teams: Team<{ at: number[]; flip: boolean; perfect: number }>[] }
/** hints: [đặc điểm, kiểu]. target chỉ nhân chứng có, rows chỉ người bắt có (trừ lúc lật) */
export interface PortraitView extends Head { k: 'portrait'; mine: number; witness: Pid; catcher: Pid; target: number[] | null; rows: number[][] | null; hints: number[][]; ask: number; pick: number; answer: number; got: number; teams: Team<{ got: number }>[] }
export interface KitchenView extends Head { k: 'kitchen'; mine: number; seller: Pid; chef: Pid; order: number; orders: number; left2: number; recipe: number[] | null; need: number; step: number; queue: number[]; stun: boolean; cd: number; clean: boolean; served: boolean; last: number; ping: number; teams: Team<{ done: number; step: number; served: boolean }>[] }
export interface ShuttleView extends Head { k: 'shuttle'; mine: number; men: { id: Pid; team: number; lane: number; cd: number; aim: number; pass: boolean }[]; ball: { n: number; to: number; lane: number; from: number; kind: 'serve' | 'kick' | 'smash' | 'pass'; dur: number; left: number; only: Pid | null } | null; points: number[]; wait: number; teams: Team[] }
/** pins: hai góc của đội mình (-1 là chưa đặt); rival chỉ có lúc đóng dấu */
export interface SealView extends Head { k: 'seal'; mine: number; before: string; board: string; pins: number[]; rival: number[] | null; areas: number[] | null; teams: Team[] }
export type MgView = PalanquinView | PortraitView | KitchenView | ShuttleView | SealView | FerryView | BrakeView | FeastView | RainView | ChickenView | PhotoView | OddView | NoodlesView | HideView | TaxiView | PearlView | HotpotView | GrandpaView | FanView | AuctionView;
