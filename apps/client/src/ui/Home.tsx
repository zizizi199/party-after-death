import { cleanCode, CODE_LEN, SEATS, type SetupId } from '@pad/shared';
import { useState } from 'react';
import { createRoom, joinRoom, playBots } from '../actions.ts';
import cover from '../assets/bia.webp';
import { app, OFFLINE, savedName, useApp } from '../store.ts';
import { Board, Button, Icon } from './kit.tsx';
import { SetupPicker } from './Setup.tsx';

export function Home() {
  const { screen, busy, error } = useApp();
  const invited = cleanCode(new URLSearchParams(location.search).get('phong'));
  const [name, setName] = useState(savedName), [code, setCode] = useState(invited), [seat, setSeat] = useState(0), [setup, setSetup] = useState<SetupId>('full'), [hover, setHover] = useState(-1);
  const field = <label className="field"><span>Tên của bạn</span><input value={name} maxLength={14} placeholder="Ví dụ: Lan" autoComplete="off" onChange={(e) => { setName(e.target.value); app.set({ error: '' }); }} /></label>;
  return (
    <main className="home">
      <div className="cover" style={{ backgroundImage: `url(${cover})` }} /><div className="cover-shade" />
      {screen === 'home' ? (
        <div className="home-in">
          <h1 className="logo"><span className="l1">Party After</span><span className="l2">Death</span><small>Hội Bạn Âm Phủ</small></h1>
          <div className="menu">
            {!OFFLINE && field}
            {!OFFLINE && (invited
              ? <Button big tone="red" ic="play" disabled={!!busy} onClick={() => joinRoom(invited, name)}>Vào phòng {invited}</Button>
              : <><Button big tone="red" ic="chicken" disabled={!!busy} onClick={() => createRoom(name)}>Tạo phòng</Button>
                <form className="join" onSubmit={(e) => { e.preventDefault(); if (code.length === CODE_LEN) void joinRoom(code, name); }}><input aria-label="Mã phòng" value={code} placeholder="MÃ PHÒNG" onChange={(e) => setCode(cleanCode(e.target.value))} /><Button type="submit" disabled={code.length !== CODE_LEN || !!busy}>Vào</Button></form></>)}
            <Button big={OFFLINE} tone={OFFLINE ? 'red' : 'plum'} ic={OFFLINE ? 'chicken' : 'play'} disabled={!!busy} onClick={() => app.set({ screen: 'pick', error: '' })}>{OFFLINE ? 'Chơi với 3 bot' : 'Chơi với bot'}</Button>
            <p className={`note ${error ? 'err' : ''}`} role="status">{error || busy || (OFFLINE ? 'Bản xem thử, chưa có phòng online' : '2–4 người, mỗi người một máy')}</p>
          </div>
        </div>
      ) : (
        <Board title="Chọn mặt gửi hồn" className="pick">
          <div className="faces">{SEATS.map((s, i) => <button key={s.id} type="button" aria-pressed={seat === i} className={`face ${seat === i ? 'on' : ''}`} style={{ '--c': s.color } as never} onClick={() => setSeat(i)} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(-1)}><Icon n={seat === i || hover === i ? `${s.id}-vui` : s.id} /><b>{s.name}</b></button>)}</div>
          <SetupPicker value={setup} onChange={setSetup} />
          <div className="row"><Button tone="plum" ic="back" onClick={() => app.set({ screen: 'home' })}>Quay lại</Button><Button tone="red" big ic="play" onClick={() => playBots(name, seat, setup)}>Vào chơi</Button></div>
        </Board>
      )}
    </main>
  );
}
