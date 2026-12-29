import { needPlayers, SEATS } from '@pad/shared';
import QR from 'qrcode';
import { useEffect, useState } from 'react';
import { quit } from '../actions.ts';
import { online, useApp } from '../store.ts';
import { Board, Button, Icon } from './kit.tsx';
import { SetupPicker } from './Setup.tsx';

export function Room() {
  const { lobby, session } = useApp(), [qr, setQr] = useState(''), [copied, setCopied] = useState(false);
  const link = lobby ? `${location.origin}${location.pathname}?phong=${lobby.code}` : '';
  useEffect(() => { if (link) void QR.toDataURL(link, { margin: 1, width: 240, color: { dark: '#1C1124', light: '#FFF0DA' } }).then(setQr); }, [link]);
  if (!lobby) return null;
  const me = lobby.members.find((m) => m.id === session?.me), on = lobby.members.filter((m) => m.online), others = on.filter((m) => m !== me);
  const need = needPlayers(lobby.setup), enough = on.length >= need || lobby.bots, all = others.every((m) => m.ready), net = online();
  const share = async () => { try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Party After Death', text: `Vào phòng ${lobby.code} chơi với tao`, url: link }); else { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800); } } catch { /* người dùng đóng bảng chia sẻ */ } };
  return (
    <main className="room">
      <Board title={`Phòng ${lobby.code}`}>
        <div className="invite"><img src={qr} alt={`Mã QR vào phòng ${lobby.code}`} /><div><p>Quét mã, gửi link, hoặc đọc mã phòng cho bạn bè.</p><Button tone="mint" ic={copied ? 'check' : 'link'} onClick={() => void share()}>{copied ? 'Đã chép link' : 'Gửi link mời'}</Button></div></div>
        <div className="faces small">{SEATS.map((s, i) => { const o = lobby.members.find((m) => m.seat === i); return <button key={s.id} type="button" disabled={!!o && o !== me} aria-pressed={o === me && !!me} className={`face ${o === me && me ? 'on' : ''} ${o && o !== me ? 'taken' : ''}`} style={{ '--c': s.color } as never} onClick={() => net?.lobby('seat', i)}><Icon n={o ? `${s.id}-vui` : s.id} /><b>{o ? o.name : s.name}</b>{o?.ready && <i className="ok"><Icon n="check" alt="Sẵn sàng" /></i>}{o?.host && <i className="host"><Icon n="crown" alt="Chủ phòng" /></i>}</button>; })}</div>
        <SetupPicker value={lobby.setup} locked={!me?.host} onChange={(v) => net?.lobby('setup', v)} />
        {me?.host && <label className="toggle"><input type="checkbox" checked={lobby.bots} onChange={(e) => net?.lobby('bots', e.target.checked)} /><span>Thêm bot vào chỗ trống</span></label>}
        <div className="row"><Button tone="plum" ic="back" onClick={quit}>Rời phòng</Button>
          {me?.host ? <Button big tone="red" ic="play" disabled={!enough || !all} onClick={() => net?.lobby('start')}>Bắt đầu</Button> : <Button big tone={me?.ready ? 'mint' : 'red'} ic={me?.ready ? 'check' : undefined} onClick={() => net?.lobby('ready', !me?.ready)}>{me?.ready ? 'Đã sẵn sàng' : 'Sẵn sàng'}</Button>}</div>
        <p className="note dark" role="status">{me?.host ? (!enough ? `Kiểu chơi này cần ít nhất ${need} người, hoặc thêm bot.` : all ? 'Đủ người rồi, bắt đầu thôi.' : `Sẵn sàng ${others.filter((m) => m.ready).length}/${others.length}`) : 'Chủ phòng sẽ bấm bắt đầu.'}</p>
      </Board>
    </main>
  );
}
