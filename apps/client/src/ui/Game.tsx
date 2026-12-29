import { isBoard } from '@pad/shared';
import { useState } from 'react';
import { useApp } from '../store.ts';
import { BoardHud, Choice, Dock, Mc, Notice, Reward } from './BoardUi.tsx';
import { Icon, IconButton } from './kit.tsx';
import { Count, fmt, Intro, MgHud, MgPanels } from './MgUi.tsx';
import { Result } from './Result.tsx';

export function Game() {
  const { view } = useApp();
  if (!view) return null;
  const p = view.phase, mg = p === 'mgIntro' || p === 'count' || p === 'mg', board = isBoard(p), key = `${view.match}/${view.round}`;
  return (
    <main className={`game ph-${p}`}>
      {mg && p !== 'mgIntro' && <MgHud key={`h${key}`} view={view} />}{board && <BoardHud view={view} />}
      {p === 'mgIntro' && <Intro view={view} />}
      {p === 'count' && <Count view={view} />}
      {p === 'mg' && <MgPanels key={`m${key}`} view={view} />}
      {p === 'reward' && <Reward key={`r${key}`} view={view} fmt={fmt(view.mg)} />}
      {board && <><Mc /><Notice /></>}
      {board && <Dock key={`d${view.match}`} view={view} />}
      {p === 'choice' && <Choice key={`c${view.step}`} view={view} />}
      {p === 'end' && <Result view={view} />}
      {p === 'mgIntro' && <Rotate />}
    </main>
  );
}
function Rotate() {
  const [hide, set] = useState(false);
  return hide ? null : <div className="rotate"><Icon n="rotate" /><p>Xoay ngang máy để thấy cả sân</p><IconButton icon="check" label="Cứ chơi dọc" onClick={() => set(true)} /></div>;
}
