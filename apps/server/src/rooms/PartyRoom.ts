import { type Client, Room } from '@colyseus/core';
import { botReactions, cleanName, cleanSocial, CODE_CHARS, CODE_LEN, type Command, type LobbyView, Match, needPlayers, newRoleBook, type PlayerInfo, Rng, RULES, SEATS, type SetupId, SETUPS, SocialGate } from '@pad/shared';

const TICK = 1 / 40, SEND_EVERY = 2; // tính 40 lần mỗi giây, gửi 20 lần mỗi giây
const HOLD_LOBBY = 45, HOLD_MATCH = 180; // giây giữ ghế khi mất mạng
const inUse = new Set<string>();

interface Member { gate: SocialGate; name: string; seat: number; ready: boolean; online: boolean; order: number }

/** Một phòng sống từ lúc tạo mã tới khi người cuối cùng rời đi, qua nhiều trận. Máy chủ quyết định mọi kết quả. */
export class PartyRoom extends Room {
  maxClients = RULES.maxPlayers;
  maxMessagesPerSecond = 60;
  private members = new Map<string, Member>();
  private match: Match | null = null;
  private book = newRoleBook();
  private withBots = false; private setup: SetupId = 'full'; private acc = 0; private ticks = 0; private sentRev = -1; private n = 0; private matchNo = 0; private step = -1; private rng = new Rng(Math.floor(Math.random() * 2 ** 31));

  onCreate() {
    let code: string;
    do code = Array.from({ length: CODE_LEN }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join(''); while (inUse.has(code));
    inUse.add(code);
    this.roomId = code;
    this.setPrivate(true);
    this.patchRate = null;
    this.onMessage('seat', (c, seat: unknown) => {
      const m = this.members.get(c.sessionId);
      if (!m || this.playing || !Number.isInteger(seat) || !SEATS[seat as number] || [...this.members.values()].some((k) => k !== m && k.seat === seat)) return;
      m.seat = seat as number; this.sendLobby();
    });
    this.onMessage('ready', (c, v: unknown) => { const m = this.members.get(c.sessionId); if (!m || this.playing) return; m.ready = v === true; this.sendLobby(); if (this.match) this.rematch(); });
    this.onMessage('bots', (c, v: unknown) => { if (this.host !== c.sessionId || this.playing) return; this.withBots = v === true; this.sendLobby(); });
    this.onMessage('setup', (c, v: unknown) => { if (this.host !== c.sessionId || this.playing || typeof v !== 'string' || !Object.hasOwn(SETUPS, v)) return; this.setup = v as SetupId; this.sendLobby(); });
    this.onMessage('start', (c) => { if (this.host === c.sessionId && !this.playing && [...this.members].every(([id, m]) => id === c.sessionId || !m.online || m.ready)) this.start(); });
    this.onMessage('cmd', (c, v: Command) => { this.match?.command(c.sessionId, v); });
    // Nhảy, biểu cảm, chat: phát cho những người khác, người gửi tự thấy ngay trên máy mình
    this.onMessage('social', (c, v: unknown) => { const m = this.members.get(c.sessionId), s = cleanSocial(v); if (m && s && m.gate.ok(s.k, Date.now())) this.broadcast('social', { id: c.sessionId, s }, { except: c }); });
    let last = performance.now();
    this.setTimestep(() => { const now = performance.now(); this.loop((now - last) / 1000); last = now; }, 1000 * TICK);
  }

  private get playing() { return !!this.match && !this.match.over; }
  private get host() { return [...this.members].filter(([, m]) => m.online).sort((a, b) => a[1].order - b[1].order)[0]?.[0] ?? null; }

  onJoin(c: Client, o?: { name?: unknown }) {
    const used = new Set([...this.members.values()].map((m) => m.seat));
    this.members.set(c.sessionId, { gate: new SocialGate(), name: cleanName(o?.name) || `Ma ${this.n + 1}`, seat: SEATS.findIndex((_, i) => !used.has(i)), ready: false, online: true, order: this.n++ });
    this.sendAll(c);
  }
  onDrop(c: Client) {
    this.setOnline(c.sessionId, false);
    this.allowReconnection(c, this.playing ? HOLD_MATCH : HOLD_LOBBY).catch(() => {});
  }
  onReconnect(c: Client) { this.match?.resetSeq(c.sessionId); this.setOnline(c.sessionId, true); this.sendAll(c); }
  onLeave(c: Client) { this.match?.setOnline(c.sessionId, false); this.members.delete(c.sessionId); this.sendLobby(); if (this.match?.over) this.rematch(); }
  onDispose() { inUse.delete(this.roomId); }
  private setOnline(id: string, on: boolean) { const m = this.members.get(id); if (m) { m.online = on; if (!on) m.ready = false; } this.match?.setOnline(id, on); this.sendLobby(); }

  private start() {
    const ps: PlayerInfo[] = [...this.members].filter(([, m]) => m.online).map(([id, m]) => ({ id, name: m.name, seat: m.seat }));
    if (this.withBots) SEATS.forEach((s, seat) => { if (!ps.some((p) => p.seat === seat)) ps.push({ id: `bot-${s.id}`, name: s.name, seat, bot: true }); });
    if (ps.length < needPlayers(this.setup)) return;
    for (const m of this.members.values()) m.ready = false;
    this.match = new Match(ps, { ...SETUPS[this.setup], book: this.book, seed: Math.floor(Math.random() * 2 ** 31), id: `${this.roomId}-${++this.matchNo}` });
    this.acc = this.ticks = 0; this.sentRev = -1;
    this.sendLobby();
  }
  /** Cả nhóm còn trong phòng cùng bấm Chơi lại thì vào trận mới luôn. */
  private rematch() { const on = [...this.members.values()].filter((m) => m.online); if (on.length && on.every((m) => m.ready)) this.start(); }

  private loop(dt: number) {
    const m = this.match;
    if (!m) return;
    if (!m.over) {
      this.acc = Math.min(this.acc + dt, 0.25);
      while (this.acc >= TICK) { m.tick(TICK); this.acc -= TICK; this.ticks++; }
    }
    if (m.step !== this.step) { this.step = m.step; if (m.phase === 'resolve' && m.script) for (const r of botReactions(m.script, m.players, this.rng)) this.clock.setTimeout(() => { if (this.match === m) this.broadcast('social', { id: r.id, s: r.s }); }, r.t * 1000); }
    if (m.rev !== this.sentRev) { this.sentRev = m.rev; for (const c of this.clients) c.send('view', m.view(c.sessionId)); }
    if ((m.phase === 'mg' || m.phase === 'count') && this.ticks >= SEND_EVERY) { this.ticks %= SEND_EVERY; const e = m.drainMgEvents(), t = Date.now(); for (const c of this.clients) c.send('mg', { t, v: m.mgView(c.sessionId), e }); }
  }
  private lobby(): LobbyView { const h = this.host; return { code: this.roomId, bots: this.withBots, setup: this.setup, playing: this.playing, members: [...this.members].map(([id, m]) => ({ id, name: m.name, seat: m.seat, ready: m.ready, online: m.online, host: id === h })) }; }
  private sendLobby() { this.broadcast('lobby', this.lobby()); }
  private sendAll(c: Client) { this.sendLobby(); if (this.match) c.send('view', this.match.view(c.sessionId)); }
}
