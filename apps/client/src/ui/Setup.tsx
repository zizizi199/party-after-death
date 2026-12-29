import { KINDS, MG, type MgKind, PLAYERS, type SetupId, SETUPS, SIDES } from '@pad/shared';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { sfx } from '../audio.ts';
import { Board, Button, Icon } from './kit.tsx';

const GROUPS: { name: string; has: (k: MgKind) => boolean }[] = [
  { name: 'Ai cũng tự chơi', has: (k) => !SIDES[k] }, { name: 'Một đấu cả bọn', has: (k) => SIDES[k] === 'solo' }, { name: 'Hai đấu hai', has: (k) => SIDES[k] === 'pairs' },
];
const isOne = (s: SetupId): s is MgKind => (KINDS as string[]).includes(s);
/** Chọn kiểu chơi: trận đầy đủ, năm trò liên tiếp, đêm hội đồng đội, hoặc mở danh sách để chọn một trò. */
export function SetupPicker({ value, onChange, locked }: { value: SetupId; onChange: (s: SetupId) => void; locked?: boolean }) {
  const [open, set] = useState(false), pick = (s: SetupId) => { sfx.click(); onChange(s); set(false); }, one = isOne(value) ? value : null;
  return <div className="setup" role="group" aria-label="Kiểu chơi">
    <div className="modes">
      {(['full', 'mini', 'team'] as const).map((k) => <button key={k} type="button" disabled={locked} aria-pressed={value === k} className={`mode ${value === k ? 'on' : ''}`} onClick={() => pick(k)}><Icon n={{ full: 'o-bank', mini: 'tro-chicken', team: 'tro-palanquin' }[k]} /><span><b>{SETUPS[k].name}</b><small>{SETUPS[k].desc}</small></span></button>)}
      <button type="button" disabled={locked} aria-pressed={!!one} className={`mode wide ${one ? 'on' : ''}`} onClick={() => { sfx.click(); set(true); }}><Icon n={one ? `tro-${one}` : 'tro-odd'} /><span><b>{one ? MG[one].name : 'Chọn một trò'}</b><small>{one ? MG[one].goal : `Có ${KINDS.length} trò, xem danh sách`}</small></span></button>
    </div>
    {open && createPortal(<div className="veil rules" onClick={(e) => { if (e.target === e.currentTarget) set(false); }}><Board title="Chọn một trò">
      <div className="scroll">{GROUPS.map((g) => { const l = KINDS.filter(g.has); return l.length > 0 && <section key={g.name}><h3>{g.name}</h3><div className="games">{l.map((k) => <button key={k} type="button" data-game={k} className={`mode ${value === k ? 'on' : ''}`} aria-pressed={value === k} onClick={() => pick(k)}><Icon n={`tro-${k}`} /><span><b>{MG[k].name}</b><small>{PLAYERS[k][0] === 2 ? MG[k].goal : `${PLAYERS[k][0] === PLAYERS[k][1] ? `Đúng ${PLAYERS[k][0]}` : `${PLAYERS[k].join('–')}`} người. ${MG[k].goal}`}</small></span></button>)}</div></section>; })}</div>
      <div className="row mid"><Button tone="plum" ic="back" onClick={() => set(false)}>Quay lại</Button></div>
    </Board></div>, document.body)}
  </div>;
}
