import { BOARD, CELLS, isBoard, type ItemId, ITEMS, type MatchView, type Pid, RULES, SEATS, travel } from '@pad/shared';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { sfx } from '../audio.ts';
import { ref } from '../game/ref.ts';
import { app, live, timeLeft, useApp } from '../store.ts';
import { Board, Button, Icon, TimeBar, useFrame } from './kit.tsx';

export const face = (seat: number, mood = '') => `${SEATS[seat]!.id}${mood}`;
export const color = (seat: number) => ({ '--c': SEATS[seat]!.color }) as never;
const send = (i: Parameters<NonNullable<ReturnType<typeof app.get>['session']>['send']>[0]) => { sfx.click(); app.get().session?.send(i); };
/** Báo cho máy quay biết thanh trên và bảng dưới chiếm bao nhiêu */
function useSpace(el: React.RefObject<HTMLElement | null>, key: 'dock' | 'top') {
  useLayoutEffect(() => { const e = el.current; if (!e) return; const put = (n: number) => { document.body.dataset[key] = String(n); document.body.style.setProperty(`--${key}`, `${n}px`); }, o = new ResizeObserver(() => put(e.offsetHeight ? e.offsetHeight + 10 : 0)); o.observe(e); return () => { o.disconnect(); put(0); }; }, []);
}

/** Thanh người chơi trên bàn cờ: cúp, xu, số món. Số chạy theo từng bước hoạt cảnh. */
export function BoardHud({ view }: { view: MatchView }) {
  const rows = useRef<Record<Pid, HTMLDivElement | null>>({}), box = useRef<HTMLElement>(null), clock = useRef<HTMLSpanElement>(null), me = app.get().session?.me, timed = view.phase !== 'resolve' && view.phase !== 'tour' && !(view.phase === 'order' && view.order.length), last = useRef(99), { map } = useApp(); useSpace(box, 'top');
  useFrame(() => {
    for (const p of view.players) {
      const el = rows.current[p.id], s = live.stats[p.id] ?? [p.pos, p.coins, p.cups, p.itemCount, p.dir]; if (!el) continue;
      for (const [k, v] of [['xu', s[1]], ['mon', s[3]]] as const) { const n = el.querySelector(`.${k} em`)!, t = String(v); if (n.textContent !== t) { const up = Number(t) > Number(n.textContent); n.textContent = t; const b = n.parentElement!; b.classList.remove('up', 'down'); void b.offsetWidth; b.classList.add(up ? 'up' : 'down'); } }
      el.querySelectorAll('.cups .ic').forEach((c, i) => c.classList.toggle('has', i < s[2])); el.classList.toggle('back', s[4] < 0);
    }
    if (clock.current && timed) { const s = Math.ceil(timeLeft()); if (s !== last.current) { last.current = s; clock.current.textContent = String(s); clock.current.parentElement!.classList.toggle('hot', s <= 5); if (s <= 5 && s > 0) sfx.tick(); } }
  });
  // Đổ xong thì xếp theo thứ tự đi
  const list = view.order.length ? view.order.map((id) => view.players.find((p) => p.id === id)!) : view.players, half = Math.ceil(list.length / 2);
  const chip = (p: MatchView['players'][number]) => <div key={p.id} ref={(e) => { rows.current[p.id] = e; }} className={`chip bc${p.id === me ? ' me' : ''}${p.online ? '' : ' off'}${view.turn === p.id ? ' now' : ''}`} style={color(p.seat)}>
    <Icon n={face(p.seat)} /><i className="rev" title="Đang đi ngược chiều"><Icon n="reverse" alt="Đi ngược chiều" /></i>
    <div><b>{p.name}</b><span className="nums"><span className="cups" aria-label={`${p.cups} cúp`}>{Array.from({ length: RULES.cupsToWin }, (_, i) => <Icon key={i} n="cup" />)}</span><span className="xu"><Icon n="xu" alt="Xu" /><em>{p.coins}</em></span><span className="mon"><Icon n="o-item" alt="Số món đồ" /><em>{p.itemCount}</em></span></span></div></div>;
  return <header ref={box} className="hud board-hud"><div className="side">{list.slice(0, half).map(chip)}</div>
    <div className="mid"><div className="clock small">{timed ? <><Icon n="clock" /><span ref={clock}>{Math.ceil(view.endsIn)}</span></> : <span className="rd">Vòng {view.round}</span>}</div>{view.phase !== 'tour' && <button type="button" className={`ev mapb ${map ? 'on' : ''}`} aria-pressed={map} onClick={() => { sfx.click(); app.set({ map: !map }); }}><Icon n="bando" />{map ? 'Đóng bản đồ' : 'Bản đồ'}</button>}</div>
    <div className="side r">{list.slice(half).map(chip)}</div></header>;
}

/** Lời Diêm Vương */
export function Mc() {
  const { mc } = useApp(); useEffect(() => { if (!mc) return; const t = setTimeout(() => app.set({ mc: null }), 3000); return () => clearTimeout(t); }, [mc?.n]);
  return mc && <div key={mc.n} className="mc" role="status"><Icon n={`vua-${mc.mood}`} /><p>{mc.text}</p></div>;
}
export function Notice() {
  const { notice } = useApp(); useEffect(() => { if (!notice) return; const t = setTimeout(() => app.set({ notice: null }), 1700); return () => clearTimeout(t); }, [notice?.n]);
  return notice && <div key={notice.n} className="notice" role="status"><Icon n={notice.icon} /><div><b>{notice.title}</b>{notice.text && <p>{notice.text}</p>}</div></div>;
}

const TOUR = [['xu', 'Đi vòng quanh chợ, gom xu và nhặt đồ'], ['cup', `Tới chỗ có cúp mà đủ ${RULES.cupPrice} xu là mua được`], ['crown', `Ai đủ ${RULES.cupsToWin} cúp trước thì được sống lại!`]] as const;
/** Bảng dưới cùng: đổ xúc xắc, dùng đồ, chọn đường. Không tới lượt thì chỉ còn một dòng. */
export function Dock({ view }: { view: MatchView }) {
  const { aim, session, map } = useApp(), box = useRef<HTMLElement>(null), [hint, setHint] = useState(''), [tour, setTour] = useState(0), p = view.phase; useSpace(box, 'dock');
  useEffect(() => { app.set({ aim: null }); setHint(''); }, [view.step]);
  useFrame(() => { if (p === 'tour') { const i = Math.min(2, Math.floor(((view.phaseDur - timeLeft()) / view.phaseDur) * 3)); if (i !== tour) setTour(i); } });
  const you = view.you, me = view.players.find((k) => k.id === session?.me), now = view.players.find((k) => k.id === view.turn), mine = !!me && view.turn === me.id, who = (id: Pid) => view.players.find((k) => k.id === id);
  if (!you || !me || p === 'resolve' || p === 'choice') return <section ref={box} className="dock none" />;
  let tell = '', body: React.ReactNode = null; const tip = (t: string) => ({ onMouseEnter: () => setHint(t), onMouseLeave: () => setHint('') }), bar = !(p === 'tour' || (p === 'order' && view.order.length));
  const use = (it: ItemId) => { const a = ITEMS[it].aim; setHint(''); if (a === 'auto') { sfx.click(); setHint(`${ITEMS[it].name}: ${ITEMS[it].desc}`); } else if (a === 'self') send({ t: 'use', item: it }); else { sfx.click(); app.set({ aim: it, map: false }); } };
  const bag = <fieldset disabled={!mine || !!view.used}><legend>{view.used ? 'Đã dùng một món' : 'Túi đồ'}</legend>{[0, 1, 2].map((i) => { const it = you.items[i]; return it ? <button key={i} type="button" className="pickb bag" {...tip(`${ITEMS[it].name}: ${ITEMS[it].desc}`)} onClick={() => use(it)}><Icon n={it} /><small>{ITEMS[it].name}</small></button> : <span key={i} className="pickb empty" />; })}</fieldset>;
  if (p === 'tour') { tell = TOUR[tour]![1]; body = <div className="dkrow mid"><Icon n={TOUR[tour]![0]} size={46} /><Button tone={me.ready ? 'mint' : 'gold'} ic={me.ready ? 'check' : undefined} disabled={me.ready} onClick={() => send({ t: 'ready' })}>{me.ready ? 'Đợi cả hội' : 'Hiểu rồi'}</Button></div>; }
  else if (p === 'order') { const done = !!view.rolls[me.id]; tell = view.order.length ? `${who(view.order[0]!)?.name} đi trước!` : done ? 'Đợi mấy đứa kia đổ…' : 'Đổ xúc xắc, ai cao nhất đi trước'; body = !done && <div className="dkrow mid"><Button big tone="red" ic="xx6" onClick={() => send({ t: 'roll' })}>Đổ xúc xắc</Button></div>; }
  else if (p === 'fork') { tell = mine ? `Còn ${view.fork!.left} bước. Rẽ đường nào?` : `${now?.name} đang chọn đường…`; body = mine && <div className="dkrow mid">{view.fork!.cells.map((c, i) => { const d = 1 + travel(c, view.cup, me.dir); return <button key={c} type="button" className="way" onMouseEnter={() => ref.stage?.board.look(c)} onMouseLeave={() => ref.stage?.board.look(-1)} onClick={() => send({ t: 'way', cell: c })}><Icon n={`o-${BOARD[c]!.type}`} /><span><b>{i ? 'Cầu gỗ' : 'Đường chính'}</b><small>{d <= view.fork!.left ? 'Tới được cúp!' : `Cúp cách ${d} bước`}</small></span></button>; })}</div>; }
  else if (!mine) tell = `Tới lượt ${now?.name ?? ''}, đang tính kế…`;
  else if (aim) {
    const d = ITEMS[aim]; tell = d.aim === 'cell' ? 'Chạm vào ô muốn đặt vỏ chuối' : d.aim === 'num' ? 'Muốn đi mấy bước?' : `${d.name}: nhắm vào ai?`; const cup = travel(me.pos, view.cup, me.dir);
    body = <div className="dkrow mid">{d.aim === 'num' ? <div className="dienums">{Array.from({ length: RULES.dieMax }, (_, i) => <button key={i} type="button" className={i + 1 === cup ? 'cupn' : ''} title={i + 1 === cup ? 'Vừa tới chỗ cúp' : undefined} onClick={() => send({ t: 'use', item: aim, n: i + 1 })}>{i + 1}</button>)}</div>
      : d.aim !== 'cell' && view.players.filter((k) => k.id !== me.id || d.aim === 'any').map((k) => { const no = (aim === 'pick' && !k.itemCount) || (aim === 'magnet' && !k.coins); return <button key={k.id} type="button" className="pickb" disabled={no} style={color(k.seat)} onClick={() => send({ t: 'use', item: aim, target: k.id })}><Icon n={k.id === me.id ? face(k.seat) : `${face(k.seat)}-khoc`} /><small>{k.id === me.id ? 'Chính mình' : no ? (aim === 'pick' ? 'Túi rỗng' : 'Hết xu') : k.name}</small></button>; })}<Button tone="plum" ic="back" onClick={() => app.set({ aim: null })}>Thôi</Button></div>;
  } else { const d = travel(me.pos, view.cup, me.dir); tell = `Cúp cách bạn ${d} bước${me.coins < RULES.cupPrice ? `, còn thiếu ${RULES.cupPrice - me.coins} xu` : ', bạn đủ tiền mua'}`; body = <div className="dkrow">{bag}<Button big tone="red" ic="xx6" onClick={() => send({ t: 'roll' })}>Đổ xúc xắc</Button></div>; }
  if (map && !aim && (p === 'turn' || p === 'fork')) { tell = `${mine ? 'Tới lượt bạn. ' : ''}Cúp cách bạn ${travel(me.pos, view.cup, me.dir)} bước. Kéo để xem quanh bản đồ`; body = null; }
  return <section ref={box} className={`dock ${map && !aim ? 'slim' : ''} ${mine || !isBoard(p) || p === 'tour' || p === 'order' ? '' : 'slim'}`}><p className="tell" role="status">{hint || tell}</p>{bar && <TimeBar />}{body}</section>;
}

const Bag = ({ items, label, onDrop }: { items: ItemId[]; label: string; onDrop: (i: number) => void }) => <><p className="desc">{label}</p><div className="dkrow mid">{items.map((it, i) => <button key={i} type="button" className="pickb bag" onClick={() => onDrop(i)}><Icon n={it} /><small>{ITEMS[it].name}</small></button>)}</div></>;

/** Tiệm Cầm Đồ và đổi đồ khi túi đầy */
export function Choice({ view }: { view: MatchView }) {
  const you = view.you, q = you?.pending, me = view.players.find((p) => p.id === you?.id), [want, setWant] = useState<ItemId | null>(null), full = (you?.items.length ?? 0) >= RULES.maxItems;
  if (!q || !me) return <div className="center low"><p className="sign small">{view.players.find((p) => p.id === view.turn)?.name} đang chọn đồ…</p></div>;
  if (q.kind === 'swap') return <div className="center"><Board title="Túi đầy rồi"><div className="offer solo"><Icon n={q.item} /><span><b>{ITEMS[q.item].name}</b>{ITEMS[q.item].desc}</span></div><Bag items={you!.items} label="Bỏ món nào để lấy món mới?" onDrop={(i) => send({ t: 'swap', drop: i })} /><TimeBar /><div className="row mid"><Button tone="plum" onClick={() => send({ t: 'swap', drop: null })}>Không lấy</Button></div></Board></div>;
  return <div className="center"><Board title={CELLS.shop.name}><p className="goal money"><Icon n="xu" /> Bạn có {me.coins} xu</p>
    {want ? <Bag items={you!.items} label={`Túi đầy. Bỏ món nào để lấy ${ITEMS[want].name}?`} onDrop={(i) => send({ t: 'buy', item: want, drop: i })} />
      : <div className="offers">{q.offers.map((o) => <button key={o.item} type="button" className="offer" disabled={me.coins < o.price} onClick={() => { if (full) { sfx.click(); setWant(o.item); } else send({ t: 'buy', item: o.item }); }}><Icon n={o.item} /><b>{ITEMS[o.item].name}</b><small>{ITEMS[o.item].desc}</small><i><Icon n="xu" />{o.price}</i></button>)}</div>}
    {me.coins >= RULES.cupPrice && !want && <p className="desc">Cúp giá {RULES.cupPrice} xu, tiêu vừa thôi nhé.</p>}
    <TimeBar /><div className="row mid"><Button tone="plum" onClick={() => (want ? setWant(null) : send({ t: 'buy', item: null }))}>{want ? 'Chọn lại' : 'Không mua'}</Button></div></Board></div>;
}

/** Bảng thưởng sau minigame */
export function Reward({ view, fmt }: { view: MatchView; fmt: (n: number) => string }) {
  const you = view.you, [want, setWant] = useState<ItemId | null>(null), me = view.players.find((p) => p.id === you?.id), full = (you?.items.length ?? 0) >= RULES.maxItems, icon = view.mode === 'minigame' ? 'diem' : 'xu', photos = useApp((s) => s.photos);
  return <div className="result open reward"><h2 className="winner"><Icon n="crown" /><span>{view.rank!.filter((r) => r.rank === 1).map((r) => (r.id === you?.id ? 'Bạn' : view.players.find((p) => p.id === r.id)!.name)).join(', ')} đứng nhất!</span></h2>
    {view.mg === 'photo' && photos.length > 0 && <Photos list={photos} />}
    <div className="foot">
      {you?.pick ? <div className="picks">{want ? <><b>Túi đầy, bỏ món nào?</b>{you.items.map((it, i) => <button key={i} type="button" className="pickb bag" onClick={() => send({ t: 'pick', item: want, drop: i })}><Icon n={it} /><small>{ITEMS[it].name}</small></button>)}</> : <><b>Chọn một món:</b>{you.pick.map((it) => <button key={it} type="button" className="pickb bag" title={ITEMS[it].desc} onClick={() => { if (full) { sfx.click(); setWant(it); } else send({ t: 'pick', item: it }); }}><Icon n={it} /><small>{ITEMS[it].name}</small></button>)}</>}</div> : null}
      <ol className="scores">{view.rank!.map((r) => { const p = view.players.find((k) => k.id === r.id)!; return <li key={r.id} className={r.id === you?.id ? 'me' : ''} style={color(p.seat)}><i>{r.rank}</i><Icon n={face(p.seat, r.rank === 1 ? '-vui' : r.rank === view.rank!.length ? '-khoc' : '')} /><b>{p.name}</b><span>{fmt(r.score)}</span><em className="gain">+{r.coins}<Icon n={icon} /></em></li>; })}</ol>
      <div className="row"><Button tone={me?.ready ? 'mint' : 'gold'} ic={me?.ready ? 'check' : undefined} disabled={me?.ready || !!you?.pick || !you} onClick={() => send({ t: 'ready' })}>{me?.ready ? 'Đợi cả hội' : 'Đi tiếp'}</Button></div>
    </div></div>;
}
export function Photos({ list }: { list: string[] }) { return <div className="photos">{list.map((u, i) => <a key={i} href={u} download={`hoi-ban-am-phu-${i + 1}.jpg`} aria-label={`Tải ảnh ${i + 1}`} style={{ rotate: `${[-4, 2, 5][i]}deg` }}><img src={u} alt={`Ảnh chụp lần ${i + 1}`} /></a>)}</div>; }
