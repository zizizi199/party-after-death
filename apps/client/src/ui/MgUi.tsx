import { BOAT_NAMES, CFG, DISH_NAMES, MG, ROLE_TEXT, SIDE_NAMES, type MgKind, MISSION_TEXT, type MatchView, ROAD_NAMES, SEATS } from '@pad/shared';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { sfx } from '../audio.ts';
import { act, brakeNow, pushMove, roleAct, stick } from '../game/input.ts';
import { BG } from '../game/bg.ts';
import { ref } from '../game/ref.ts';
import { app, live, timeLeft, useApp } from '../store.ts';
import { face } from './BoardUi.tsx';
import { GamePanel } from './GamePanel.tsx';
import { Board, Button, Icon, useFrame } from './kit.tsx';

/** Trò điều khiển bằng cần và nút hành động */
const ACTION = (k: MgKind) => k === 'chicken' || k === 'coffin' || k === 'photo' || k === 'hotpot';
/** Trò chạy một mạch, không chia lượt */
const FLOW = new Set<MgKind>(['chicken', 'coffin', 'taxi', 'hotpot', 'grandpa', 'palanquin', 'shuttle']);
export const fmt = (k: MgKind | null) => (v: number) => (k === 'chicken' || k === 'coffin' ? `${(v / 20).toFixed(1)} giây` : k === 'brake' ? `${Math.round(v / 5)} điểm` : `${v} điểm`);
const short = (k: MgKind) => (v: number) => (k === 'chicken' || k === 'coffin' ? (v / 20).toFixed(1) : k === 'brake' ? String(Math.round(v / 5)) : String(v));

export function MgHud({ view }: { view: MatchView }) {
  const time = useRef<HTMLSpanElement>(null), box = useRef<HTMLDivElement>(null), rows = useRef<Record<string, HTMLDivElement | null>>({}), last = useRef(99), me = app.get().session?.me, k = view.mg!, f = short(k), rounds = !FLOW.has(k), [left, right] = sides(view), names = SIDE_NAMES[k];
  const mgv = useApp((s) => s.mgv);
  useFrame(() => {
    if (view.phase !== 'mg') return; const s = Math.ceil(live.left), idle = ['reveal', 'freeze', 'brief', 'watch'].includes(live.stage); if (box.current!.classList.contains('idle') !== idle) box.current!.classList.toggle('idle', idle);
    if (time.current && s !== last.current) { last.current = s; time.current.textContent = String(s); box.current!.classList.toggle('hot', rounds ? s <= 2 : s <= 10); if (s <= 3 && s > 0 && !idle) sfx.tick(); }
    const best = Math.max(...Object.values(live.score), 0);
    for (const p of view.players) { const el = rows.current[p.id]; if (!el) continue; const v = live.score[p.id] ?? 0, t = f(v), n = el.querySelector('.pts') as HTMLElement; if (n.textContent !== t) n.textContent = t; el.classList.toggle('hold', live.holder === p.id); el.classList.toggle('lead', best > 0 && v === best); }
  });
  const chip = (p: MatchView['players'][number]) => <div key={p.id} ref={(e) => { rows.current[p.id] = e; }} className={`chip${p.id === me ? ' me' : ''}${p.online ? '' : ' off'}${view.mgPlayers.includes(p.id) ? '' : ' out'}`} style={{ '--c': SEATS[p.seat]!.color } as never}><Icon n={face(p.seat)} /><i className="crown"><Icon n="crown" /></i><div><b>{p.name}</b><span><em className="pts">{f(0)}</em> {MG[k].unit}</span></div></div>;
  return <header className={`hud ${names ? 'teams' : ''}`}><div className="side">{names && <b className="sidename a">{names[0]}</b>}{left.map(chip)}</div><div className="mid"><div ref={box} className="clock" style={view.phase === 'mg' ? undefined : { visibility: 'hidden' }}><Icon n="clock" /><span ref={time}>0</span></div>{view.phase === 'mg' && rounds && mgv && mgv.k === k && <div className="ev">{k === 'brake' ? ROAD_NAMES[(mgv as { slide: number }).slide] : k === 'ferry' ? 'Bến' : 'Lượt'} {mgv.round + 1}/{mgv.rounds}</div>}</div><div className="side r">{right.map(chip)}{names && <b className="sidename b">{names[1]}</b>}</div></header>;
}
/** Hai bên của bảng điểm: trò chia phe thì mỗi bên một phe */
function sides(v: MatchView) { const P = (ids: string[]) => ids.flatMap((i) => v.players.find((p) => p.id === i) ?? []); return v.solo ? [P([v.solo]), v.players.filter((p) => p.id !== v.solo && v.mgPlayers.includes(p.id))] as const : v.teams ? [P(v.teams[0]!), P(v.teams[1]!)] as const : [v.players.slice(0, 2), v.players.slice(2)] as const; }

const Key = ({ k, wide }: { k: string; wide?: boolean }) => <kbd className={wide ? 'wide' : ''}>{k}</kbd>;
/** Các nút dùng trong trò. `p` khớp với tên nút mà đoạn minh hoạ bấm, nút nào được bấm thì sáng lên. */
function controls(k: MgKind, touch: boolean, n: number, solo: boolean): { p: string; ic: React.ReactNode; name: string; sub?: string; cls?: string }[] {
  const run = { p: 'move', name: 'Chạy', ic: touch ? <span className="padicon" /> : <span className="keys"><Key k="W" /><span><Key k="A" /><Key k="S" /><Key k="D" /></span></span> }, key = (ic: string, t: string, wide = false) => <>{<Icon n={ic} />}{!touch && <Key k={t} wide={wide} />}</>;
  switch (k) {
    case 'chicken': return [run, { p: 'act', name: 'Nhặt, húc, ném', ic: key('bump', 'J') }, { p: 'dash', name: 'Lướt', ic: key('dash', 'Space', true) }];
    case 'coffin': return [run, { p: 'act', name: 'Húc', ic: key('bump', 'J') }];
    case 'photo': return [run, { p: 'act', name: 'Chen', ic: key('bump', 'J') }, { p: 'dash', name: 'Nhảy', ic: key('nhay', 'Space', true) }];
    case 'brake': return [{ p: 'act', name: 'Phanh, chỉ một lần', ic: key('phanh', 'Space', true) }];
    case 'odd': return [{ p: 'pick', name: 'Chọn cửa có con ma khác', sub: touch ? 'chạm vào cửa' : 'bấm chuột vào cửa, hoặc phím 1 đến 6', ic: <Icon n="tro-odd" /> }];
    case 'noodles': return [{ p: 'pick', name: 'Chọn mặt vị khách', sub: touch ? 'chạm vào thẻ' : 'bấm chuột vào thẻ, hoặc phím 1 đến 5', ic: <Icon n="khach-1" /> }];
    case 'hide': return [{ p: 'pick', name: 'Chọn chỗ trốn hoặc chỗ soi', sub: touch ? 'chạm vào chỗ đó' : 'bấm chuột vào chỗ đó, hoặc phím 1 đến 6', ic: <Icon n="tro-hide" /> }];
    case 'taxi': return [{ p: 'steer', name: 'Người lái: lên, xuống', ic: <><Icon n="volang" />{!touch && <><Key k="W" /><Key k="S" /></>}</> }, { p: 'gas', name: 'Ga', ic: key('dash', 'D') }, { p: 'brake', name: 'Phanh', ic: key('phanh', 'A') }];
    case 'pearl': return [{ p: 'pick', name: solo ? 'Chọn con ma giữ ngọc' : 'Chỉ tay vào một đứa', sub: touch ? 'chạm vào con ma đó' : 'bấm vào con ma, hoặc phím 1 đến 3', ic: <Icon n="tro-pearl" /> }];
    case 'hotpot': return [{ ...run, name: solo ? 'Đưa đũa' : 'Chạy' }, solo ? { p: 'act', name: 'Kẹp', ic: key('duad', 'J') } : { p: 'dash', name: 'Lướt né, lướt cứu bạn', ic: key('dash', 'J') }];
    case 'grandpa': return [solo ? { p: 'act', name: 'Mở mắt bắt quả tang', ic: key('mungu', 'Space', true) } : { p: 'act', name: 'Giữ để lấy bánh, thả để rụt tay', ic: key('banh', 'Space', true) }];
    case 'fan': return [{ p: 'pick', name: solo ? 'Chọn quầy để thổi' : 'Chọn quầy để đỡ', sub: solo ? 'bấm một quầy: dồn cả ba. Bấm thêm quầy khác: chia hai và một' : touch ? 'chạm vào quầy, chỉ sang được quầy kề' : 'bấm vào quầy hoặc phím 1 đến 3, chỉ sang được quầy kề', ic: <Icon n={solo ? 'gio' : 'khien'} /> }];
    case 'auction': return [{ p: 'pick', name: 'Tăng, giảm giá', sub: touch ? 'bấm nút cộng trừ' : 'bấm nút cộng trừ, hoặc phím A và D', ic: <Icon n="coin" /> }];
    case 'palanquin': return [{ p: 'left', name: 'Sang trái', ic: key('trai', 'A') }, { p: 'right', name: 'Sang phải', ic: key('phai', 'D') }];
    case 'portrait': return [{ p: 'hint', name: 'Nhân chứng: gửi manh mối', sub: touch ? 'chạm vào ô mũ, răng, đuôi, đồ cầm' : 'bấm vào ô, hoặc phím 1 đến 4', ic: <Icon n="dd0-0" /> }, { p: 'pick', name: 'Người bắt: chọn nghi phạm', sub: touch ? 'chạm vào con ma' : 'bấm vào con ma, hoặc phím 1 đến 6', ic: <Icon n="tro-portrait" /> }];
    case 'kitchen': return [{ p: 'pick', name: 'Đi chợ: gửi món', sub: touch ? 'chạm vào món' : 'bấm vào món, hoặc phím 1 đến 4', ic: <Icon n="tp-1" /> }, { p: 'act', name: 'Nhận', ic: key('noipho', 'A') }, { p: 'brake', name: 'Bỏ', ic: key('rac', 'D') }, { p: 'dash', name: 'Giao', ic: key('mon', 'Space', true) }];
    case 'shuttle': return [{ p: 'move', name: 'Đổi làn', ic: <><Icon n="trai" />{!touch && <><Key k="A" /><Key k="D" /></>}<Icon n="phai" /></> }, { p: 'pick', name: 'Nhắm ô bên kia', sub: touch ? 'chạm vào ô' : 'bấm vào ô, hoặc phím 1 đến 5', ic: <Icon n="ghim" /> }, { p: 'dash', name: 'Chuyền', ic: key('cauga', 'Space', true) }];
    case 'seal': return [{ p: 'pick', name: 'Đặt góc của bạn', sub: touch ? 'chạm vào một ô, đổi ý được tới hết giờ' : 'bấm vào một ô, hoặc W A S D để dời, đổi ý được tới hết giờ', ic: <Icon n="ghim" /> }];
    case 'ferry': return BOAT_NAMES.map((b, i) => { const [cap, pt] = CFG.ferry.byPlayers[n]![i]!; return { p: `pick${i}`, name: `Thuyền ${b.toLowerCase()}`, sub: cap >= n ? 'chở cả hội' : `chở ${cap} người`, cls: `boat b${i}`, ic: <b className="big">+{pt}</b> }; });
    case 'feast': return [{ p: 'pick0', name: 'Xoay trái', sub: 'kéo món bên trái về', ic: <Icon n="xoay-trai" /> }, { p: 'pick1', name: 'Đứng yên', sub: 'giữ món trước mặt', ic: <Icon n="dung-yen" /> }, { p: 'pick2', name: 'Xoay phải', sub: 'kéo món bên phải về', ic: <Icon n="xoay-phai" /> }];
  }
}
/** Bảng luật: đoạn minh hoạ tự chạy, ba bước sáng theo, rồi chờ cả hội bấm Sẵn sàng. */
export function Intro({ view }: { view: MatchView }) {
  const { touch, session } = useApp(), k = view.mg!, info = MG[k], me = view.players.find((p) => p.id === session?.me), inGame = view.mgPlayers.includes(me?.id ?? ''), here = view.players.filter((p) => view.mgPlayers.includes(p.id)), ok = here.filter((p) => p.ready).length;
  const tv = useRef<HTMLDivElement>(null), card = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null), sec = useRef<HTMLSpanElement>(null), [step, setStep] = useState(0);
  useFrame(() => {
    const r = tv.current?.getBoundingClientRect(); if (r) ref.stage?.setFrame({ x: r.left + tv.current!.clientLeft, y: r.top + tv.current!.clientTop, w: tv.current!.clientWidth, h: tv.current!.clientHeight });
    if (r && card.current) Object.assign(card.current.style, { left: `${r.left + 10}px`, top: `${r.top + 10}px` });
    if (live.demo.step !== step) setStep(Math.max(0, live.demo.step)); const on = performance.now() < live.demo.till ? live.demo.press : '';
    for (const c of box.current?.children ?? []) c.classList.toggle('hit', (c as HTMLElement).dataset.p === on); const t = String(Math.ceil(timeLeft())); if (sec.current && sec.current.textContent !== t) sec.current.textContent = t;
  });
  useEffect(() => () => ref.stage?.setFrame(null), []);
  return <>{k === 'photo' && createPortal(<div ref={card} className={`mission tvcard ${step ? 'tiny' : ''}`}><Icon n="the-center" /><span><small>Nhiệm vụ của bạn</small><b>{MISSION_TEXT.center}</b></span></div>, document.body)}<div className="backdrop" style={{ backgroundImage: `url(${BG[k]})` }} />
    <div className="center lessonwrap"><Board title={view.duel ? `Quyết đấu: ${info.name}` : info.name} className="intro">
      <p className="goal">{info.goal}</p>{roleLine(view, me?.id)}
      <div className="lesson"><div ref={tv} className="tvbox" role="img" aria-label={`Minh hoạ cách chơi ${info.name}`} /><ol className="steps">{info.steps.map((t, i) => <li key={i} className={i === step ? 'on' : ''}><i>{i + 1}</i><span>{t}</span></li>)}</ol></div>
      <div ref={box} className={`ctl c-${k}`}>{controls(k, touch, view.mgPlayers.length, view.solo === me?.id).map((c) => <div key={c.p} data-p={c.p} className={c.cls}>{c.ic}<span><b>{c.name}</b>{c.sub && <small>{c.sub}</small>}</span></div>)}</div>
      <p className="desc">{info.note}</p>
      <div className="readyrow"><div className="who">{here.map((p) => <span key={p.id} className={p.ready ? 'ok' : ''} title={p.name}><Icon n={face(p.seat, p.ready ? '-vui' : '')} alt={`${p.name}${p.ready ? ' đã sẵn sàng' : ' đang đọc'}`} />{p.ready && <i><Icon n="check" /></i>}</span>)}</div>
        <Button big tone={me?.ready ? 'mint' : 'red'} ic={me?.ready ? 'check' : undefined} disabled={me?.ready || !me || !inGame} onClick={() => session?.send({ t: 'ready' })}>{!inGame ? 'Xem quyết đấu' : me?.ready ? `Đợi ${here.length - ok} người` : 'Sẵn sàng'}</Button>
        <div className="secs"><Icon n="clock" /><span ref={sec}>{Math.ceil(view.endsIn)}</span></div></div>
    </Board></div></>;
}

/** Việc của từng người trong trò hai đấu hai: người đầu tên, người sau */
const FIRST: Partial<Record<MgKind, [string, string]>> = { taxi: [' Bạn lái trước.', ' Bạn giữ ga phanh trước.'], palanquin: [' Bạn khiêng đầu trước.', ' Bạn khiêng đầu sau.'], portrait: [' Bạn làm nhân chứng trước.', ' Bạn đi bắt trước.'], kitchen: [' Bạn đi chợ trước.', ' Bạn nấu trước.'] };
/** Trò chia phe: nói ngay mình ở phe nào, với ai */
function roleLine(v: MatchView, me?: string) {
  const k = v.mg!, name = (id: string) => v.players.find((p) => p.id === id)?.name; if (!me || !v.mgPlayers.includes(me)) return null;
  if (v.solo) return <p className={`role ${v.solo === me ? 'a' : 'b'}`}>{ROLE_TEXT[k]?.[v.solo === me ? 0 : 1]}{v.solo !== me && ` ${SIDE_NAMES[k]![0]} là ${name(v.solo)}.`}</p>;
  const i = v.teams?.findIndex((t) => t.includes(me)) ?? -1; if (i < 0) return null; const t = v.teams![i]!, mate = t.find((x) => x !== me)!;
  return <p className={`role ${i ? 'b' : 'a'}`}>Bạn cùng đội với {name(mate)}, đấu với {v.teams![1 - i]!.map(name).join(' và ')}.{FIRST[k]?.[t[0] === me ? 0 : 1]}</p>;
}
export function Count() {
  const [n, set] = useState(3), v = useRef(9);
  useFrame(() => { const c = Math.ceil(timeLeft()); if (c !== v.current) { v.current = c; set(c); if (c > 0) sfx.tick(); } });
  return n > 0 ? <div key={n} className="banner count" role="status">{n}</div> : null;
}

/** Chữ lớn giữa sân, và bảng chọn của từng trò */
export function MgPanels({ view }: { view: MatchView }) {
  const { mgv, session } = useApp(), k = view.mg!, play = view.mgPlayers.includes(session?.me ?? '');
  const m = mgv?.k === k ? mgv : null;
  return <>
    <Banners view={view} />
    {m?.k === 'ferry' && <div className="picker">{m.boats.map(([cap, pt], i) => <button key={i} type="button" disabled={!play || m.stage !== 'pick'} aria-pressed={m.mine === i} className={`boat b${i} ${m.stage === 'pick' && m.mine === i ? 'on' : ''}`} onClick={() => { sfx.click(); session?.send({ t: 'choose', v: i }); }}><b className="big">+{pt}</b><span><b>{BOAT_NAMES[i]}</b><small>{cap >= view.mgPlayers.length ? 'Chở cả hội' : `Tối đa ${cap} người`}</small></span></button>)}</div>}
    {m?.k === 'feast' && <div className="picker">{([-1, 0, 1] as const).map((v) => <button key={v} type="button" disabled={!play || m.stage !== 'pick'} aria-pressed={m.mine === v} className={`turn ${m.stage === 'pick' && m.mine === v ? 'on' : ''}`} onClick={() => { sfx.click(); session?.send({ t: 'choose', v }); }}><Icon n={v < 0 ? 'xoay-trai' : v > 0 ? 'xoay-phai' : 'dung-yen'} /><span><b>{v < 0 ? 'Xoay trái' : v > 0 ? 'Xoay phải' : 'Đứng yên'}</b><small>{DISH_NAMES[m.dishes[(((m.seat[session?.me ?? ''] ?? 0) - v) % 4 + 4) % 4]!]} nếu bạn bè đứng yên</small></span></button>)}</div>}
    {m?.k === 'brake' && play && <div className="picker one"><button type="button" className="brakeb" disabled={m.stage !== 'run' || m.at[session?.me ?? ''] !== undefined} onPointerDown={(e) => { e.preventDefault(); brakeNow(); }}><Icon n="phanh" /><b>{m.stage === 'brief' ? `${ROAD_NAMES[m.slide]}, trượt ${m.slide}` : m.at[session?.me ?? ''] !== undefined ? 'Đã phanh' : 'Phanh!'}</b></button></div>}
    {m?.k === 'photo' && m.card && <div className={`mission ${m.stage}`} key={m.pid}><Icon n={`the-${m.card}`} /><span><small>Nhiệm vụ bí mật của bạn</small><b>{MISSION_TEXT[m.card]}</b></span></div>}
    {m && <GamePanel m={m} play={play} me={session?.me ?? ''} view={view} />}
    {ACTION(k) && play && <Touch k={k} />}<Focus /><Paused view={view} />
  </>;
}
/** Có người mất mạng: cả phòng dừng lại đợi */
function Paused({ view }: { view: MatchView }) {
  const p = view.pause, left = useRef<HTMLSpanElement>(null), at = useRef({ v: 0, t: 0 }); if (p && at.current.v !== p.left) at.current = { v: p.left, t: performance.now() };
  useFrame(() => { const e = left.current; if (!e) return; const t = String(Math.max(0, Math.ceil(at.current.v - (performance.now() - at.current.t) / 1000))); if (e.textContent !== t) e.textContent = t; });
  if (!p) return null; const who = p.who.map((i) => view.players.find((x) => x.id === i)?.name).join(', ');
  return <div className="veil"><div className="sign"><p>{p.resume ? 'Đủ người rồi, chơi tiếp sau' : `${who} bị rớt mạng. Đợi thêm`} <span ref={left}>{Math.ceil(p.left)}</span> giây</p>{!p.resume && <small>Quá giờ thì bỏ trò này, không ai được thưởng.</small>}</div></div>;
}
function Banners({ view }: { view: MatchView }) {
  const [msg, set] = useState<{ t: string; c: string; n: number } | null>(null), st = useRef({ mad: false, done: false, stage: '', level: 0 }), k = view.mg!;
  const show = (t: string, c = 'gold') => set((o) => ({ t, c, n: (o?.n ?? 0) + 1 }));
  useEffect(() => { show({ chicken: 'Cướp!', coffin: 'Né mau!', photo: 'Vào khung!', ferry: 'Chọn thuyền!', feast: 'Chọn hướng xoay!', brake: '', odd: 'Con nào khác?', noodles: 'Nhìn kỹ nhé!', hide: 'Trốn mau!', taxi: 'Lên xe!', pearl: 'Ngọc ở đâu?', hotpot: 'Chạy mau!', grandpa: 'Khẽ thôi!', fan: 'Giữ hàng!', auction: 'Mở phiên!', palanquin: 'Rước dâu nào!', portrait: 'Nhìn cho kỹ!', kitchen: 'Vào bếp!', shuttle: 'Đỡ cầu!', seal: 'Đặt góc đi!' }[k]); }, []);
  useFrame(() => {
    const s = st.current; if (live.mad && !s.mad) { s.mad = true; show('Gà nổi điên!', 'red'); }
    if (k === 'coffin' || k === 'chicken') { if (live.left > 0 && live.left < 0.35 && !s.done) { s.done = true; show('Hết giờ!'); } const lv = k === 'coffin' ? Math.floor((45 - live.left) / 15) : 0; if (live.left > 0 && lv > s.level && lv < 3) { s.level = lv; show(lv === 1 ? 'Rơi nhanh hơn!' : 'Mưa to rồi!', 'red'); } }
    if (live.stage !== s.stage && ['brake', 'photo'].includes(k)) { s.stage = live.stage; if (k === 'brake' && s.stage === 'run') show('Chạy!', 'red'); if (k === 'photo' && s.stage === 'freeze') show('Tách!'); }
  });
  useEffect(() => { const t = setTimeout(() => set(null), 1300); return () => clearTimeout(t); }, [msg?.n]);
  return msg?.t ? <div key={msg.n} className={`banner ${msg.c}`} role="status">{msg.t}</div> : null;
}

/** Nút chính: tên và hình đổi theo tình huống */
const what = (k: MgKind, me?: string) => (k === 'hotpot' ? (app.get().view?.solo === me ? 'kep' : 'luot') : k === 'chicken' ? (live.holder === me ? 'toss' : live.near ? 'grab' : 'bump') : 'bump');
function Touch({ k }: { k: MgKind }) {
  const { touch } = useApp(), knob = useRef<HTMLDivElement>(null), base = useRef<HTMLDivElement>(null), id = useRef<number | null>(null), at = useRef({ x: 0, y: 0 }), alt = useRef<HTMLButtonElement>(null), main = useRef<HTMLButtonElement>(null), box = useRef<HTMLDivElement>(null), me = app.get().session?.me, one = k === 'hotpot', two = k !== 'coffin' && !one, ic = k === 'photo' ? 'nhay' : 'dash', name = k === 'photo' ? 'Nhảy' : 'Lướt';
  useFrame(() => { const w = what(k, me); for (const el of [box.current, main.current]) if (el && el.dataset.w !== w) el.dataset.w = w; for (const el of [box.current, main.current]) el?.style.setProperty('--cd', String(live.cd)); (box.current ?? alt.current)?.style.setProperty('--cd2', String(live.cd2)); });
  useEffect(() => () => { stick.x = stick.y = 0; }, []);
  if (!touch) return <div ref={box} className="keyhint" data-w="bump">{two && <div className="slot alt"><Icon n={ic} /><kbd className="wide">Space</kbd></div>}<div className="slot main"><Icon n="bump" /><Icon n="grab" /><Icon n="toss" /><Icon n="duad" /><Icon n="dash" /><kbd>J</kbd></div></div>;
  const move = (e: React.PointerEvent) => { if (e.pointerId !== id.current) return; let x = e.clientX - at.current.x, y = e.clientY - at.current.y; const l = Math.hypot(x, y), R = 52; if (l > R) { x *= R / l; y *= R / l; } knob.current!.style.transform = `translate(${x}px,${y}px)`; stick.x = l < 9 ? 0 : x / R; stick.y = l < 9 ? 0 : y / R; pushMove(); };
  const end = (e: React.PointerEvent) => { if (e.pointerId !== id.current) return; id.current = null; stick.x = stick.y = 0; knob.current!.style.transform = ''; base.current!.style.cssText = ''; pushMove(); };
  return <>
    <div className="pad" onPointerDown={(e) => { if (id.current !== null) return; id.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); at.current = { x: e.clientX, y: e.clientY }; const r = e.currentTarget.getBoundingClientRect(); Object.assign(base.current!.style, { left: `${e.clientX - r.left}px`, top: `${e.clientY - r.top}px`, bottom: 'auto' }); }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}><div ref={base} className="base"><div ref={knob} className="knob" /></div></div>
    <div className="acts">{two && <button ref={alt} type="button" className="round mint alt" aria-label={name} onPointerDown={(e) => { e.preventDefault(); act('dash'); }}><Icon n={ic} /></button>}<button ref={main} type="button" data-w="bump" className="round red main" aria-label={MG[k].act} onPointerDown={(e) => { e.preventDefault(); if (one) roleAct(true); else act('act'); }}><Icon n="bump" /><Icon n="grab" /><Icon n="toss" /><Icon n="duad" /><Icon n="dash" /></button></div>
  </>;
}
/** Trang nằm trong khung (bản xem thử) có thể mất bàn phím khi bấm ra ngoài: nhắc bấm lại. */
function Focus() {
  const [lost, set] = useState(false), { touch } = useApp();
  useFrame(() => { const l = !document.hasFocus(); if (l !== lost) set(l); });
  return lost && !touch ? <div className="veil soft" onPointerDown={() => { window.focus(); }}><p className="sign">Bấm vào đây để chơi tiếp</p></div> : null;
}
