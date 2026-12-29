import { type MatchView, type Pid } from '@pad/shared';
import { useEffect, useState } from 'react';
import { again, quit } from '../actions.ts';
import { useApp } from '../store.ts';
import { color, face, Photos } from './BoardUi.tsx';
import { Board, Button, Icon } from './kit.tsx';
import { fmt } from './MgUi.tsx';

const IC: Record<string, string> = { snake: 'ran', magnet: 'magnet', car: 'xe', dep: 'dep', skull: 'so', clown: 'he' };
export function Result({ view }: { view: MatchView }) {
  const { lobby, session, photos } = useApp(), f = view.final!, me = lobby?.members.find((m) => m.id === session?.me), on = lobby?.members.filter((m) => m.online) ?? [], [open, setOpen] = useState(false), [book, setBook] = useState(false), full = view.mode === 'quick', one = !full && view.rounds === 1;
  useEffect(() => { const t = setTimeout(() => setOpen(true), 900); return () => clearTimeout(t); }, []);
  const P = (id: Pid) => view.players.find((p) => p.id === id)!, top = f.order[0]!, tied = full ? [top] : one ? f.order.filter((o) => view.rank?.find((r) => r.id === o.id)?.rank === 1) : f.order.filter((o) => o.points === top.points && o.mgWins === top.mgWins);
  const names = tied.map((o) => (o.id === session?.me ? 'Bạn' : P(o.id).name)).join(', '), rank = (o: typeof top) => (one ? view.rank?.find((r) => r.id === o.id)?.rank ?? 1 : full ? f.order.indexOf(o) + 1 : f.order.findIndex((q) => q.points === o.points && q.mgWins === o.mgWins) + 1);
  return (
    <div className={`result ${open ? 'open' : ''}`}>
      <h2 className="winner"><Icon n="crown" /><span>{tied.length > 1 ? `${names} đồng hạng nhất!` : full ? `${names} được sống lại!` : one && view.mg === 'chicken' ? `${names} ôm trọn con gà!` : `${names} thắng!`}</span></h2>
      {photos.length > 0 && one && <Photos list={photos} />}
      <div className="foot">
        <ol className="scores">{f.order.map((o) => { const p = P(o.id), r = rank(o); return <li key={o.id} className={o.id === session?.me ? 'me' : ''} style={color(p.seat)}><i>{r}</i><Icon n={face(p.seat, r === 1 ? '-vui' : r >= f.order.length - 1 && r > 1 ? '-khoc' : '')} /><b>{p.name}</b><span>{one ? fmt(view.mg)(view.rank?.find((k) => k.id === o.id)?.score ?? 0) : full ? <><Icon n="cup" />{o.cups} <Icon n="xu" />{o.coins}</> : `${o.points} điểm`}</span></li>; })}</ol>
        <div className="row"><Button tone="plum" ic="back" onClick={quit}>{lobby ? 'Rời phòng' : 'Trang đầu'}</Button>{full && <Button ic="luat" onClick={() => setBook(true)}>Sổ nợ đời</Button>}<Button big tone={me?.ready ? 'mint' : 'red'} ic={me?.ready ? 'check' : 'again'} disabled={me?.ready} onClick={again}>{me?.ready ? `Đợi cả hội ${on.filter((m) => m.ready).length}/${on.length}` : 'Chơi lại'}</Button></div>
      </div>
      {book && <div className="veil rules" onClick={(e) => { if (e.target === e.currentTarget) setBook(false); }}><Board title="Sổ nợ đời">
        <div className="scroll">
          {f.nemesis && <p className="goal">{P(f.nemesis.a).name} và {P(f.nemesis.b).name} chơi xấu nhau {f.nemesis.n} lần. Nghỉ chơi đi.</p>}
          {f.titles.length > 0 && <ul className="tiles">{f.titles.map((t) => <li key={t.name}><Icon n={IC[t.icon] ?? 'so'} /><span><b>{t.name}: {P(t.id).name}</b>{t.detail}</span></li>)}</ul>}
          <table className="harm"><caption>Ai chơi xấu ai</caption><thead><tr><th scope="col"><span className="sr">Người ra tay</span></th>{view.players.map((p) => <th key={p.id} scope="col"><Icon n={face(p.seat, '-khoc')} alt={`bị ${p.name}`} /></th>)}</tr></thead><tbody>{view.players.map((a) => <tr key={a.id}><th scope="row"><Icon n={face(a.seat, '-vui')} />{a.name}</th>{view.players.map((b) => { const n = f.harm[a.id]?.[b.id] ?? 0; return <td key={b.id} className={a.id === b.id ? 'x' : n >= 3 ? 'hot' : n ? 'some' : ''}>{a.id === b.id ? '' : n}</td>; })}</tr>)}</tbody></table>
          {f.highlights.length > 0 && <ul className="lines">{f.highlights.map((h, i) => <li key={i}><b>Vòng {h.round}</b> {h.text}</li>)}</ul>}
        </div><div className="row mid"><Button onClick={() => setBook(false)}>Đóng sổ</Button></div></Board></div>}
    </div>
  );
}
