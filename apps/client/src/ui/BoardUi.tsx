import { BOARD, CELLS, type ClaimId, CLAIMS, EVENTS, type ItemId, ITEMS, type MatchView, type Pid, routes, RULES, SEATS } from '@pad/shared';
import { useEffect, useRef, useState } from 'react';
import { sfx } from '../audio.ts';
import { app, live, timeLeft, useApp } from '../store.ts';
import { Board, Button, Icon, TimeBar, useFrame } from './kit.tsx';

export const face = (seat: number, mood = '') => `${SEATS[seat]!.id}${mood}`;
export const color = (seat: number) => ({ '--c': SEATS[seat]!.color }) as never;
const send = (i: Parameters<NonNullable<ReturnType<typeof app.get>['session']>['send']>[0]) => app.get().session?.send(i);

/** Thanh người chơi trên bàn cờ: máu, linh hồn, điểm, vé. Số chạy theo từng bước hoạt cảnh. */
export function BoardHud({ view }: { view: MatchView }) {
  const rows = useRef<Record<Pid, HTMLDivElement | null>>({}), clock = useRef<HTMLSpanElement>(null), me = app.get().session?.me, timed = view.phase === 'plan' || view.phase === 'choice', last = useRef(99);
  useFrame(() => {
    for (const p of view.players) {
      const el = rows.current[p.id], s = live.stats[p.id] ?? [p.pos, p.hp, p.souls, p.points, p.tickets]; if (!el) continue;
      for (const [k, v] of [['hp', s[1]], ['hon', s[2]], ['diem', s[3]], ['ve', s[4]]] as const) { const n = el.querySelector(`.${k} em`)!, t = String(v); if (n.textContent !== t) { const up = Number(t) > Number(n.textContent); n.textContent = t; const b = n.parentElement!; b.classList.remove('up', 'down'); void b.offsetWidth; b.classList.add(up ? 'up' : 'down'); } }
      (el.querySelector('.life') as HTMLElement).style.transform = `scaleX(${s[1] / RULES.maxHp})`;
    }
    if (clock.current && timed) { const s = Math.ceil(timeLeft()); if (s !== last.current) { last.current = s; clock.current.textContent = String(s); clock.current.parentElement!.classList.toggle('hot', s <= 5); if (s <= 5 && s > 0) sfx.tick(); } }
  });
  const chip = (p: MatchView['players'][number]) => <div key={p.id} ref={(e) => { rows.current[p.id] = e; }} className={`chip bc${p.id === me ? ' me' : ''}${p.online ? '' : ' off'}${view.phase === 'plan' && p.ready ? ' set' : ''}`} style={color(p.seat)}>
    <Icon n={face(p.seat)} />{view.phase === 'plan' && p.ready && <i className="ok"><Icon n="check" alt="Đã chốt" /></i>}
    <div><b>{p.name}</b><span className="nums"><span className="diem"><Icon n="diem" alt="Điểm" /><em>{p.points}</em></span><span className="hon"><Icon n="hon" alt="Linh hồn" /><em>{p.souls}</em></span><span className="ve"><Icon n="ve" alt="Vé đi ké" /><em>{p.tickets}</em></span></span><span className="hp"><Icon n="tim" alt="Máu" /><i><u className="life" /></i><em>{p.hp}</em></span></div></div>;
  return <header className="hud board-hud"><div className="side">{view.players.slice(0, 2).map(chip)}</div>
    <div className="mid"><div className="clock small">{timed ? <><Icon n="clock" /><span ref={clock}>{Math.ceil(view.endsIn)}</span></> : <span className="rd">Vòng {view.round}/{view.rounds}</span>}</div>{view.event && <div className="ev"><Icon n={view.event} />{EVENTS[view.event].name}</div>}</div>
    <div className="side r">{view.players.slice(2).map(chip)}</div></header>;
}

/** Lời Diêm Vương */
export function Mc() {
  const { mc } = useApp(); useEffect(() => { if (!mc) return; const t = setTimeout(() => app.set({ mc: null }), 3000); return () => clearTimeout(t); }, [mc?.n]);
  return mc && <div key={mc.n} className="mc" role="status"><Icon n={`vua-${mc.mood}`} /><p>{mc.text}</p></div>;
}
export function Notice() {
  const { notice } = useApp(); useEffect(() => { if (!notice) return; const t = setTimeout(() => app.set({ notice: null }), 2400); return () => clearTimeout(t); }, [notice?.n]);
  return notice && <div key={notice.n} className="notice" role="status"><Icon n={notice.event} /><div><b>{EVENTS[notice.event].name}</b><p>{EVENTS[notice.event].desc}</p></div></div>;
}

/** Bảng chọn: đường đi, đi ké, vật phẩm, hứa hẹn, chốt. */
export function Dock({ view }: { view: MatchView }) {
  const { aim, session } = useApp(), box = useRef<HTMLElement>(null), [talk, setTalk] = useState(false), [hint, setHint] = useState('');
  useEffect(() => { const el = box.current!; const o = new ResizeObserver(() => { document.body.dataset.dock = String(el.offsetHeight + 14); }); o.observe(el); return () => { o.disconnect(); document.body.dataset.dock = '0'; app.set({ aim: null }); }; }, []);
  const you = view.you, me = view.players.find((p) => p.id === session?.me); if (!you || !me) return <section ref={box} className="dock" />;
  const { plan } = you, opts = [...routes(me.pos, me.dice).entries()].sort((a, b) => BOARD[a[0]]!.x - BOARD[b[0]]!.x), others = view.players.filter((p) => p.id !== me.id), name = (id: Pid | null) => view.players.find((p) => p.id === id)?.name ?? '';
  const cell = (c: number) => (BOARD[c]!.type === 'trap' && !view.traps.find((t) => t.cell === c)?.on ? 'trapoff' : BOARD[c]!.type), title = (c: number) => (cell(c) === 'trapoff' ? 'Bẫy đang tắt' : CELLS[BOARD[c]!.type].name);
  const useItem = (it: ItemId) => { sfx.click(); if (plan.item === it && !aim) { send({ t: 'plan', item: null }); return; } if (ITEMS[it].aim === 'self') { app.set({ aim: null }); send({ t: 'plan', item: it }); } else app.set({ aim: aim === it ? null : it }); };
  const noRide = view.event === 'noride', noTicket = view.event !== 'taxi' && me.tickets < 1;
  const act = plan.item ? (plan.target ? `, ném ${ITEMS[plan.item].name} vào ${name(plan.target)}` : plan.cell !== null ? `, nổ pháo ở ô ${title(plan.cell)}` : `, dùng ${ITEMS[plan.item].name}`) : '';
  const say = aim ? (ITEMS[aim].aim === 'player' ? `Ném ${ITEMS[aim].name} vào ai?` : 'Chạm vào ô muốn nổ pháo') : hint || (!plan.move ? `Xúc xắc ra ${me.dice}. Tự lái tới một ô, hoặc đi ké bạn.` : plan.move.kind === 'drive' ? `Bạn lái tới ${title(plan.move.to)}${act}` : `Bạn đi ké ${name(plan.move.on)}${act}`);
  const tip = (t: string) => ({ onMouseEnter: () => setHint(t), onMouseLeave: () => setHint('') });
  return (
    <section ref={box} className={`dock ${plan.locked ? 'locked' : ''}`}>
      <p className="tell" role="status">{plan.locked ? 'Đã chốt. Đang đợi mấy đứa kia…' : say}</p>
      <TimeBar />
      {aim ? <div className="dkrow mid">{ITEMS[aim].aim === 'player' && others.map((p) => <button key={p.id} type="button" className="pickb" style={color(p.seat)} onClick={() => { sfx.click(); send({ t: 'plan', item: aim, target: p.id }); app.set({ aim: null }); }}><Icon n={`${face(p.seat)}-khoc`} /><small>{p.name}</small></button>)}<Button tone="plum" ic="back" onClick={() => app.set({ aim: null })}>Thôi</Button></div>
        : <div className="dkrow">
          <span className="dice" key={`d${view.round}`}><Icon n={`xx${me.dice}`} alt={`Xúc xắc ${me.dice}`} /></span>
          <fieldset disabled={plan.locked}><legend>Tự lái</legend>{opts.map(([c]) => <button key={c} type="button" aria-pressed={plan.move?.kind === 'drive' && plan.move.to === c} className="pickb cell" {...tip(`${title(c)}: ${CELLS[BOARD[c]!.type].desc}`)} onClick={() => { sfx.click(); send({ t: 'plan', move: { kind: 'drive', to: c } }); }}><Icon n={`o-${cell(c)}`} /><small>{title(c)}</small></button>)}</fieldset>
          <fieldset disabled={plan.locked || noRide || noTicket}><legend>{noRide ? 'Cấm đi ké' : view.event === 'taxi' ? 'Đi ké miễn phí' : noTicket ? 'Hết vé đi ké' : 'Đi ké, tốn 1 vé'}</legend>{others.map((p) => <button key={p.id} type="button" aria-pressed={plan.move?.kind === 'ride' && plan.move.on === p.id} className="pickb" style={color(p.seat)} onClick={() => { sfx.click(); send({ t: 'plan', move: { kind: 'ride', on: p.id } }); }}><Icon n={face(p.seat)} /><small>{p.name}</small></button>)}</fieldset>
          <fieldset disabled={plan.locked}><legend>Túi đồ</legend>{[0, 1, 2].map((i) => { const it = you.items[i]; return it ? <button key={i} type="button" aria-pressed={plan.item === it && you.items.indexOf(it) === i} className="pickb bag" {...tip(`${ITEMS[it].name}: ${ITEMS[it].desc}`)} onClick={() => useItem(it)}><Icon n={it} /><small>{ITEMS[it].name}</small></button> : <span key={i} className="pickb empty" />; })}</fieldset>
          <div className="ends"><div className="promise"><Button tone="plum" ic="noi" onClick={() => setTalk(!talk)}>Hứa</Button>{talk && <div className="promises" role="menu">{(Object.keys(CLAIMS) as ClaimId[]).map((c) => <button key={c} type="button" role="menuitem" className={me.claim === c ? 'on' : ''} onClick={() => { sfx.click(); send({ t: 'claim', claim: me.claim === c ? null : c }); setTalk(false); }}>{CLAIMS[c]}</button>)}</div>}</div>
            <Button tone={plan.locked ? 'mint' : 'red'} ic={plan.locked ? 'check' : 'khoa'} disabled={!plan.move} onClick={() => { setTalk(false); send({ t: 'plan', locked: !plan.locked }); }}>{plan.locked ? 'Đổi ý' : 'Chốt'}</Button></div>
        </div>}
    </section>
  );
}

const Bag = ({ items, label, onDrop }: { items: ItemId[]; label: string; onDrop: (i: number) => void }) => <><p className="desc">{label}</p><div className="dkrow mid">{items.map((it, i) => <button key={i} type="button" className="pickb bag" onClick={() => { sfx.click(); onDrop(i); }}><Icon n={it} /><small>{ITEMS[it].name}</small></button>)}</div></>;

/** Tiệm Cầm Đồ và đổi đồ khi túi đầy */
export function Choice({ view }: { view: MatchView }) {
  const you = view.you, q = you?.pending, me = view.players.find((p) => p.id === you?.id), [want, setWant] = useState<ItemId | null>(null), full = (you?.items.length ?? 0) >= RULES.maxItems, busy = view.players.filter((p) => !p.ready);
  if (!q || !me) return <div className="center low"><p className="sign small">Đang đợi {busy.map((p) => p.name).join(', ')} chọn đồ…</p></div>;
  if (q.kind === 'swap') return <div className="center"><Board title="Túi đầy rồi"><div className="offer solo"><Icon n={q.item} /><span><b>{ITEMS[q.item].name}</b>{ITEMS[q.item].desc}</span></div><Bag items={you!.items} label="Bỏ món nào để lấy món mới?" onDrop={(i) => send({ t: 'swap', drop: i })} /><TimeBar /><div className="row mid"><Button tone="plum" onClick={() => send({ t: 'swap', drop: null })}>Không lấy</Button></div></Board></div>;
  return <div className="center"><Board title="Tiệm Cầm Đồ"><p className="goal money"><Icon n="hon" /> Bạn có {me.souls} linh hồn</p>
    {want ? <Bag items={you!.items} label={`Túi đầy. Bỏ món nào để lấy ${ITEMS[want].name}?`} onDrop={(i) => send({ t: 'buy', item: want, drop: i })} />
      : <div className="offers">{q.offers.map((o) => <button key={o.item} type="button" className="offer" disabled={me.souls < o.price} onClick={() => { sfx.click(); if (full) setWant(o.item); else send({ t: 'buy', item: o.item }); }}><Icon n={o.item} /><b>{ITEMS[o.item].name}</b><small>{ITEMS[o.item].desc}</small><i><Icon n="hon" />{o.price}</i></button>)}</div>}
    <TimeBar /><div className="row mid"><Button tone="plum" onClick={() => (want ? setWant(null) : send({ t: 'buy', item: null }))}>{want ? 'Chọn lại' : 'Không mua'}</Button></div></Board></div>;
}

/** Bảng thưởng sau minigame */
export function Reward({ view, fmt }: { view: MatchView; fmt: (n: number) => string }) {
  const you = view.you, [want, setWant] = useState<ItemId | null>(null), me = view.players.find((p) => p.id === you?.id), full = (you?.items.length ?? 0) >= RULES.maxItems, icon = view.mode === 'minigame' ? 'diem' : 'hon', photos = useApp((s) => s.photos);
  return <div className="result open reward"><h2 className="winner"><Icon n="crown" /><span>{view.rank!.filter((r) => r.rank === 1).map((r) => (r.id === you?.id ? 'Bạn' : view.players.find((p) => p.id === r.id)!.name)).join(', ')} đứng nhất!</span></h2>
    {view.mg === 'photo' && photos.length > 0 && <Photos list={photos} />}
    <div className="foot">
      {you?.pick ? <div className="picks">{want ? <><b>Túi đầy, bỏ món nào?</b>{you.items.map((it, i) => <button key={i} type="button" className="pickb bag" onClick={() => { sfx.click(); send({ t: 'pick', item: want, drop: i }); }}><Icon n={it} /><small>{ITEMS[it].name}</small></button>)}</> : <><b>Chọn một món:</b>{you.pick.map((it) => <button key={it} type="button" className="pickb bag" title={ITEMS[it].desc} onClick={() => { sfx.click(); if (full) setWant(it); else send({ t: 'pick', item: it }); }}><Icon n={it} /><small>{ITEMS[it].name}</small></button>)}</>}</div> : null}
      <ol className="scores">{view.rank!.map((r) => { const p = view.players.find((k) => k.id === r.id)!; return <li key={r.id} className={r.id === you?.id ? 'me' : ''} style={color(p.seat)}><i>{r.rank}</i><Icon n={face(p.seat, r.rank === 1 ? '-vui' : r.rank === view.rank!.length ? '-khoc' : '')} /><b>{p.name}</b><span>{fmt(r.score)}</span><em className="gain">+{r.souls}<Icon n={icon} />{r.ticket && <>+1<Icon n="ve" /></>}</em></li>; })}</ol>
      <div className="row"><Button tone={me?.ready ? 'mint' : 'gold'} ic={me?.ready ? 'check' : undefined} disabled={me?.ready || !!you?.pick || !you} onClick={() => send({ t: 'ready' })}>{me?.ready ? 'Đợi cả hội' : 'Đi tiếp'}</Button></div>
    </div></div>;
}
export function Photos({ list }: { list: string[] }) { return <div className="photos">{list.map((u, i) => <a key={i} href={u} download={`hoi-ban-am-phu-${i + 1}.jpg`} aria-label={`Tải ảnh ${i + 1}`} style={{ rotate: `${[-4, 2, 5][i]}deg` }}><img src={u} alt={`Ảnh chụp lần ${i + 1}`} /></a>)}</div>; }
