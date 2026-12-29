import { ASK_TEXT, type AuctionView, CLUES, FOOD_NAMES, type KitchenView, type PalanquinView, type PortraitView, type SealView, type ShuttleView, CFG, type FanView, type GrandpaView, GUEST_NAMES, type HideView, type HotpotView, LOT_NAMES, type PearlView, STALL_NAMES, type MatchView, type MgView, type NoodlesView, type TaxiView } from '@pad/shared';
import { useRef } from 'react';
import { sfx } from '../audio.ts';
import { bid, cook, held, pushMove, roleAct } from '../game/input.ts';
import { ref } from '../game/ref.ts';
import type { FanScene } from '../game/scenes/fan.ts';
import type { ShuttleScene } from '../game/scenes/shuttle.ts';
import type { PearlScene } from '../game/scenes/pearl.ts';
import { app, live } from '../store.ts';
import { face } from './BoardUi.tsx';
import { Icon, useFrame } from './kit.tsx';

type P<T> = { m: T; play: boolean; me: string; view: MatchView };
const send = (v: number) => { sfx.click(); app.get().session?.send({ t: 'choose', v }); };

/** Bảng điều khiển riêng của các trò thêm sau. Trò nào chạm thẳng vào cảnh thì không cần bảng. */
export function GamePanel(p: P<MgView>) {
  switch (p.m.k) {
    case 'noodles': return <Noodles {...p} m={p.m} />;
    case 'hide': return <Hide {...p} m={p.m} />;
    case 'taxi': return <Taxi {...p} m={p.m} />;
    case 'pearl': return <Pearl {...p} m={p.m} />;
    case 'hotpot': return <Hotpot {...p} m={p.m} />;
    case 'grandpa': return <Grandpa {...p} m={p.m} />;
    case 'fan': return <Fan {...p} m={p.m} />;
    case 'auction': return <Auction {...p} m={p.m} />;
    case 'palanquin': return <Palanquin {...p} m={p.m} />;
    case 'portrait': return <Portrait {...p} m={p.m} />;
    case 'kitchen': return <Kitchen {...p} m={p.m} />;
    case 'shuttle': return <Shuttle {...p} m={p.m} />;
    case 'seal': return <Seal {...p} m={p.m} />;
    default: return null;
  }
}
function Noodles({ m, play }: P<NoodlesView>) {
  if (!m.ask) return null; const show = m.stage === 'reveal';
  return <><div key={m.round} className="askbar">{ASK_TEXT[m.ask]}</div><div className="picker">{m.cards.map((g, i) => <button key={g} type="button" disabled={!play || show || m.mine >= 0} aria-pressed={m.mine === g} className={`guest ${m.mine === g ? 'on' : ''} ${show ? (g === m.answer ? 'right' : g === m.mine ? 'wrong' : '') : ''}`} onClick={() => send(g)}><Icon n={`khach-${g}`} /><b>{GUEST_NAMES[g]}</b><i>{i + 1}</i></button>)}</div></>;
}
function Hide({ m, play, me }: P<HideView>) {
  const king = m.king === me, left = m.need - m.free;
  const t = !play ? '' : m.stage === 'hide' ? (king ? 'Nhắm mắt lại, bọn ma đang trốn…' : m.mine < 0 ? 'Chọn chỗ trốn!' : 'Trốn kỹ chưa? Vẫn đổi chỗ được.') : m.stage === 'hunt' ? (king ? `Chọn chỗ để mở: ${m.look.length}/${CFG.hide.searches}` : 'Suỵt, Diêm Vương đang tìm…') : '';
  return <div className="askbar">{t && <span>{t}</span>}<small>Trốn thoát <em>{m.free}</em>/{m.need}{left > 0 ? '' : ', phe ma đủ rồi!'}</small></div>;
}
function Hold({ v, ic, name, k, red, flip }: { v: number; ic: string; name: string; k: string; red?: boolean; flip?: boolean }) {
  const { touch } = app.get(), off = () => { if (held.v === v) { held.v = 0; pushMove(); } };
  return <button type="button" className={`hold ${red ? 'red' : ''}`} aria-label={name} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); held.v = v; pushMove(); }} onPointerUp={off} onPointerCancel={off} onLostPointerCapture={off}><span className={flip ? 'turn-d' : ''}><Icon n={ic} /></span>{name}{!touch && <i>{k}</i>}</button>;
}
function Taxi({ m, play, me, view }: P<TaxiView>) {
  const dot = useRef<HTMLElement>(null), drive = m.car.driver === me, mine = m.teams[m.mine]!, seat = (id: string) => view.players.find((p) => p.id === id)?.seat ?? 0;
  useFrame(() => { if (dot.current) dot.current.style.left = `${Math.min(1, live.cd) * 100}%`; });
  const drop = mine.stop % 2 === 1, G = <div className="gauge"><b>{mine.done ? 'Về đích rồi!' : drive ? 'Bạn đang lái' : 'Bạn giữ ga phanh'}</b>{mine.done ? 'Đợi xe kia…' : drop ? 'Trạm kế: trả khách' : 'Trạm kế: đón khách'}<div title="Vùng xanh là đủ chậm để đón, trả khách"><u ref={dot} /></div></div>;
  return <>
    <div className="race">{m.teams.map((t, i) => <div key={i} className={i === m.mine ? 'me' : ''}>{t.team.map((id) => <Icon key={id} n={face(seat(id))} />)}{[0, 1, 2, 3, 4, 5].map((k) => <u key={k} className={k < t.stop ? 'on' : ''} />)}</div>)}</div>
    {play && <div className="drive">{drive ? <Hold key="u" v={-1} ic="nhay" name="Lên" k="W" /> : <Hold key="b" v={-1} ic="phanh" name="Phanh" k="A" red />}{G}{drive ? <Hold key="d" v={1} ic="nhay" name="Xuống" k="S" flip /> : <Hold key="g" v={1} ic="dash" name="Ga" k="D" />}</div>}
  </>;
}

const who = (v: MatchView, id: string) => v.players.find((p) => p.id === id);
function Pearl({ m, play, me, view }: P<PearlView>) {
  const king = m.king === me, pass = m.stage.startsWith('pass'), n = m.stage === 'pass1' ? 1 : 2, mine = m.ghosts.indexOf(me), f = (i: number) => <Icon n={face(who(view, m.ghosts[i]!)?.seat ?? 0)} alt={who(view, m.ghosts[i]!)?.name} />, can = king ? m.stage === 'inspect' || (m.stage === 'pass1' && m.scans > 0 && m.scan < 0) : pass;
  const t = !play || m.stage === 'reveal' ? '' : m.stage === 'deal' ? (king ? 'Phe ma đang giấu ngọc…' : m.owner === mine ? 'Ngọc đang ở bụng bạn!' : `Ngọc ở bụng ${who(view, m.ghosts[m.owner]!)?.name ?? ''}`) : king ? (m.stage === 'inspect' ? 'Ngọc ở bụng ai? Chọn đi!' : m.stage === 'pass1' ? (m.scan >= 0 ? 'Quả cầu đang soi…' : m.scans > 0 ? 'Muốn soi trộm ai không?' : 'Nhìn kỹ các mũi tên…') : 'Nhìn kỹ các mũi tên…') : pass ? (m.owner === mine ? `Lần ${n}: bạn giữ ngọc, chỉ vào ai là đưa cho người đó` : `Lần ${n}: chỉ đại một đứa để lừa thầy bói`) : 'Giữ mặt tỉnh bơ nào…';
  return <><div className="askbar">{t && <span>{t}</span>}<small>Thầy bói đoán đúng <em>{m.right}</em>/{m.need}{king && m.scans >= 0 ? `, còn ${m.scans} lần soi` : ''}</small></div>
    {m.arrows.length > 0 && <div className="trail">{m.arrows.map((a, k) => <div key={k}><b>Lần {k + 1}</b>{a.map((j, i) => <span key={i}>{f(i)}<Icon n="xoay-phai" />{f(j)}</span>)}</div>)}</div>}
    {play && can && <div className="picker">{m.ghosts.map((id, i) => <button key={id} type="button" className={`lean ${(king ? (m.stage === 'inspect' ? m.guess : m.scan) : m.to?.[mine]) === i ? 'on' : ''}`} onClick={() => (ref.stage?.mg.pearl as PearlScene).choose(i)}><Icon n={face(who(view, id)?.seat ?? 0)} /><b>{id === me ? 'Chính mình' : who(view, id)?.name}</b><i>{i + 1}</i></button>)}</div>}</>;
}
function Hotpot({ m }: P<HotpotView>) { return <div className="askbar slim onside"><small>Đũa đã ăn <em>{m.eaten}</em>/{m.need} viên</small></div>; }
/** Nút lớn một việc: giữ (cháu) hoặc bấm (cụ) */
function Big({ ic, name, k, red, cd }: { ic: string; name: string; k: string; red?: boolean; cd?: boolean }) {
  const { touch } = app.get(), el = useRef<HTMLButtonElement>(null); useFrame(() => { if (!el.current) return; if (cd) el.current.style.setProperty('--cd', String(live.cd)); const d = !cd && held.v === 1; if (el.current.classList.contains('down') !== d) el.current.classList.toggle('down', d); });
  return <button ref={el} type="button" className={`hold bigone ${red ? 'red' : ''} ${cd ? 'cool' : ''}`} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); roleAct(true); }} onPointerUp={() => roleAct(false)} onPointerCancel={() => roleAct(false)} onLostPointerCapture={() => roleAct(false)} onContextMenu={(e) => e.preventDefault()}><Icon n={ic} /><span>{name}</span>{!touch && <i>{k}</i>}</button>;
}
function Grandpa({ m, play, me }: P<GrandpaView>) {
  const king = m.king === me; return <><div className="askbar slim onside"><small>Đã lấy <em>{m.sum}</em>/{m.need} bánh. Cụ còn {m.wakes} lần mở mắt</small></div>{play && <div className="drive">{king ? <Big ic="mungu" name={m.wakes ? 'Mở mắt!' : 'Hết lượt'} k="J" red cd /> : <Big ic="banh" name={m.eye === 'sleep' ? 'Giữ để lấy bánh' : 'Thả ra mau!'} k="J" red={m.eye !== 'sleep'} />}</div>}</>;
}
function Fan({ m, play, me }: P<FanView>) {
  const king = m.king === me, i = m.crew.indexOf(me), can = king ? m.stage === 'aim' : m.stage === 'brace', left = m.need - m.saved, rest = 3 * (m.rounds - m.round - (m.stage === 'reveal' ? 1 : 0)), n = m.power?.reduce((a, b) => a + b, 0) ?? 0, two = m.power?.includes(2);
  const t = !play || m.stage === 'reveal' ? '' : king ? (m.stage === 'aim' ? (n ? (two ? 'Chia hai và một. Bấm lại để đổi.' : 'Dồn cả ba! Bấm quầy khác để chia.') : 'Thổi quầy nào?') : 'Họ đang chạy sang đỡ…') : m.stage === 'aim' ? 'Quỷ gió đang chọn quầy…' : `Quầy ${STALL_NAMES[m.strong]?.toLowerCase()} bị thổi mạnh nhất!`;
  return <><div className="askbar">{t && <span>{t}</span>}<small>Giữ được <em>{m.saved}</em>/{m.need} món{left > 0 ? `, còn thổi ${rest} luồng` : ', đủ rồi!'}</small></div>
    {play && <div className="picker">{STALL_NAMES.map((name, k) => { const far = !king && Math.abs(m.pos[i]! - k) > 1, on = king ? !!m.power?.[k] && m.stage !== 'reveal' : m.stage === 'brace' && (m.plan?.[i] ?? m.pos[i]) === k; return <button key={k} type="button" disabled={!can || far} className={`lean ${on ? 'on' : ''} ${m.stage === 'brace' && m.strong === k ? 'hot' : ''}`} onClick={() => (ref.stage?.mg.fan as FanScene).choose(k)}><Icon n={`quay-${k}`} /><span><b>{name}</b><small>{king ? (m.power?.[k] ? `${m.power[k]} luồng` : '\u00a0') : far ? 'xa quá' : k === m.pos[i] ? 'đứng yên' : 'chạy sang'}</small></span><i>{k + 1}</i></button>; })}</div>}</>;
}
function Auction({ m, play, me, view }: P<AuctionView>) {
  const king = m.king === me, open = m.stage === 'bid', mine = m.bids[me] ?? 0, w = m.wallet[me] ?? 0, sum = m.crew.reduce((a, i) => a + (m.bids[i] ?? 0), 0), pal = m.crew.filter((i) => i !== me);
  const B = ({ t, f, c = '', k }: { t: string; f: (n: number, w: number) => number; c?: string; k?: string }) => <button type="button" className={c} disabled={!open} onClick={() => { sfx.click(); bid(f); }}>{t}{k && !app.get().touch && <i>{k}</i>}</button>;
  return <><div className="lots">{m.values.map((v, i) => <div key={i} className={i === m.round ? 'now' : i < m.round ? 'past' : ''} title={LOT_NAMES[v - 1]}><Icon n={`lot-${v - 1}`} /><b>{v}</b></div>)}</div>
    {play && <div className="bid"><div><b>Giá của bạn</b><small>{king ? `Cả ba ma nghèo còn ${m.crew.reduce((a, i) => a + m.wallet[i]!, 0)} xu` : `Cả ba góp ${sum}. ${pal.map((i) => `${who(view, i)?.name} ${m.bids[i] ?? 0}`).join(', ')}`}</small></div><B t="0" f={() => 0} c="s" /><B t="−" f={(n) => n - 1} k="A" /><output>{mine}<small>/{w}</small></output><B t="+" f={(n) => n + 1} k="D" /><B t="Hết ví" f={(_, k) => k} c="s" /></div>}</>;
}

function Palanquin({ m, play, me }: P<PalanquinView>) {
  const front = m.teams[m.mine]!.team[0] === me; return <><div className="askbar slim onside low"><small>Cổng <em>{Math.min(m.gates, m.gate + 1)}</em>/{m.gates}. Bạn khiêng đầu {front ? 'trước' : 'sau'}</small></div>
    {play && <div className="drive wide2"><Hold key="l" v={-1} ic="trai" name="Trái" k="A" /><Hold key="r" v={1} ic="phai" name="Phải" k="D" /></div>}</>;
}
const clue = (a: number, v: number) => <Icon n={`dd${a}-${v}`} alt={CLUES[a]![1][v]} />;
function Portrait({ m, play, me }: P<PortraitView>) {
  const wit = m.witness === me, sent = m.hints.map((h) => h[0]!), hint = m.stage === 'hint';
  const t = !play || m.stage === 'reveal' ? '' : m.stage === 'view' ? (wit ? 'Nhớ kỹ mặt nghi phạm này!' : 'Đợi nhân chứng gửi manh mối…') : hint ? (wit ? (m.ask >= 0 ? `Bạn mình xin: ${CLUES[m.ask]![0].toLowerCase()}!` : 'Gửi manh mối, tối đa ba') : 'Cần thêm đặc điểm nào? Xin đi!') : wit ? 'Bạn mình đang chọn…' : m.pick >= 0 ? 'Đã còng tay!' : 'Bắt con nào? Chọn một lần thôi!';
  return <>{t && <div className="askbar"><span>{t}</span></div>}
    <div className="clues">{[0, 1, 2].map((i) => { const h = m.hints[i]; return <div key={i} className={h ? 'on' : ''}>{h ? <>{clue(h[0]!, h[1]!)}<b>{CLUES[h[0]!]![1][h[1]!]}</b></> : <b>?</b>}</div>; })}</div>
    {play && hint && <div className="picker">{CLUES.map(([name], a) => <button key={a} type="button" disabled={sent.includes(a) || (wit && sent.length >= 3)} className={`lean ${sent.includes(a) ? 'on' : ''} ${m.ask === a ? 'hot' : ''}`} onClick={() => { sfx.click(); app.get().session?.send({ t: 'scan', v: a }); }}>{wit && m.target ? clue(a, m.target[a]!) : <Icon n={`dd${a}-0`} />}<span><b>{name}</b><small>{sent.includes(a) ? 'đã gửi' : wit ? (m.ask === a ? 'bạn đang xin' : 'gửi đi') : m.ask === a ? 'đang xin' : 'xin'}</small></span><i>{a + 1}</i></button>)}</div>}</>;
}
function Kitchen({ m, play, me }: P<KitchenView>) {
  const bar = useRef<HTMLElement>(null), chef = m.chef === me, cooking = m.order >= 0 && m.stage === 'cook', no = !cooking || m.served, left = useRef(0), at = useRef(0); if (left.current !== m.left2) { left.current = m.left2; at.current = performance.now(); }
  useFrame(() => { if (bar.current) bar.current.style.transform = `scaleX(${Math.max(0, Math.min(1, live.cd2 / (cooking ? 5 : 3)))})`; }); const ss = app.get().session;
  const t = m.stage === 'swap' ? '' : !cooking ? (chef ? 'Bạn nấu hiệp này' : 'Bạn đi chợ hiệp này') : m.served ? 'Đã giao, đợi đơn sau!' : m.step === 3 ? (chef ? 'Đủ món rồi, Giao!' : 'Đủ món rồi!') : m.stun ? 'Nồi đang bốc khói…' : chef ? 'Đúng món thì Nhận, sai thì Bỏ' : `Gửi ${FOOD_NAMES[m.need]?.toLowerCase()}!`;
  return <>{t && <div className="askbar"><span>{t}</span><small>{cooking ? `Đơn ${m.order + 1}/${m.orders}` : 'Chuẩn bị'}</small><u className="tbar"><em ref={bar} /></u></div>}
    {chef && m.recipe && <div className="recipe">{m.recipe.map((k, i) => <button key={i} type="button" className={i < m.step ? 'done' : i === m.step ? 'now' : ''} title={`Nhắc bạn gửi ${FOOD_NAMES[k]}`} onClick={() => { sfx.click(); ss?.send({ t: 'scan', v: k }); }}><Icon n={i < m.step ? 'check' : `tp-${k}`} /><b>{FOOD_NAMES[k]}</b></button>)}</div>}
    {play && m.stage === 'cook' && (chef ? <div className="picker cookbar"><button type="button" className="lean take" disabled={no || !m.queue.length || m.step === 3 || m.stun} onPointerDown={() => cook('act')}><Icon n="noipho" /><span><b>Nhận</b></span><i>A</i></button><button type="button" className="lean" disabled={no || !m.queue.length || m.stun} onPointerDown={() => cook('brake')}><Icon n="rac" /><span><b>Bỏ</b></span><i>D</i></button><button type="button" className={`lean ${m.step === 3 && !m.served ? 'hot go' : ''}`} disabled={no || m.step < 3} onPointerDown={() => cook('dash')}><Icon n="mon" /><span><b>Giao</b></span><i>J</i></button></div>
      : <div className="picker">{FOOD_NAMES.map((name, k) => <button key={k} type="button" disabled={no || m.queue.length >= 2} className={`lean ${cooking && m.need === k ? 'on' : ''} ${m.ping === k ? 'hot' : ''}`} onPointerDown={() => { sfx.click(); ss?.send({ t: 'choose', v: k }); }}><Icon n={`tp-${k}`} /><span><b>{name}</b></span><i>{k + 1}</i></button>)}</div>)}</>;
}
function Shuttle({ m, play, me }: P<ShuttleView>) {
  const q = m.men.find((k) => k.id === me); return play ? <div className="drive wide2"><Hold key="l" v={-1} ic="trai" name="Trái" k="A" /><button type="button" className={`hold passb ${q?.pass ? 'down lit' : ''}`} onPointerDown={(e) => { e.preventDefault(); (ref.stage?.mg.shuttle as ShuttleScene).toggle(); }}><Icon n="cauga" />{q?.pass ? 'Sẽ chuyền' : 'Chuyền'}{!app.get().touch && <i>J</i>}</button><Hold key="r" v={1} ic="phai" name="Phải" k="D" /></div> : null;
}
function Seal({ m, play, me, view }: P<SealView>) {
  const T = m.teams[m.mine]!.team, i = T.indexOf(me), mine = m.pins[i] ?? -1, his = m.pins[1 - i] ?? -1, mate = who(view, T[1 - i]!)?.name, t = !play || m.stage !== 'plan' ? '' : mine < 0 ? 'Chọn một ô làm góc của bạn' : his < 0 ? `Đợi ${mate} chọn góc kia…` : 'Còn đổi ý được tới hết giờ';
  return t ? <div className="askbar slim onside"><small>{t}</small></div> : null;
}
