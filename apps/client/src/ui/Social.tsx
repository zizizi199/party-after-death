import { CHAT_MAX, type EmoteId, EMOTES, QUICK_CHAT, SEATS } from '@pad/shared';
import { useEffect, useRef, useState } from 'react';
import { emote, hop, social } from '../social.ts';
import { app, useApp } from '../store.ts';
import { Icon, IconButton } from './kit.tsx';

/** Góc quậy: nhảy, thả biểu cảm, khung chat. */
export function SocialBar() {
  const { view, lobby, session, chat, chatOpen, touch } = useApp(), [faces, setFaces] = useState(false), [text, setText] = useState(''), [, tick] = useState(0), list = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  const me = view?.players.find((p) => p.id === session?.me) ?? lobby?.members.find((m) => m.id === session?.me), last = chat[chat.length - 1]?.n ?? 0, seen = useRef<Record<number, number>>({});
  useEffect(() => { if (last) { seen.current[last] = performance.now(); const t = setTimeout(() => tick(last), 6100); list.current?.scrollTo({ top: 1e6 }); return () => clearTimeout(t); } }, [last]);
  useEffect(() => { if (chatOpen && !touch) input.current?.focus(); list.current?.scrollTo({ top: 1e6 }); }, [chatOpen]);
  if (!me) return null; const ch = SEATS[me.seat]!.id, send = (t: string) => { if (social({ k: 'chat', v: t })) setText(''); }, fresh = chat.filter((c) => performance.now() - (seen.current[c.n] ?? performance.now()) < 6000).slice(-3), line = (c: (typeof chat)[number]) => <p key={c.n}><b style={{ color: SEATS[c.seat]!.color }}>{c.name}</b> {c.text}</p>;
  return <aside className={`social ph-${view?.phase ?? 'room'} ${chatOpen ? 'open' : ''}`}>
    {chatOpen ? <div className="chatbox"><div ref={list} className="chatlist" role="log">{chat.length ? chat.map(line) : <p className="none">Chưa ai nói gì. Khịa trước đi!</p>}</div>
      <div className="quick">{QUICK_CHAT.map((q) => <button key={q} type="button" onClick={() => send(q)}>{q}</button>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); send(text); }}><input ref={input} value={text} maxLength={CHAT_MAX} placeholder="Nói gì đi…" aria-label="Tin nhắn" autoComplete="off" enterKeyHint="send" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') app.set({ chatOpen: false }); }} /><button type="submit" className="btn mint square" aria-label="Gửi"><Icon n="noi" /></button></form></div>
      : fresh.length > 0 && <div className="fresh" role="log">{fresh.map(line)}</div>}
    {faces && <div className="faces6">{(Object.keys(EMOTES) as EmoteId[]).map((k) => <button key={k} type="button" className="pickb" title={EMOTES[k].name} onClick={() => { emote(k); setFaces(false); }}><Icon n={`cx-${ch}-${k}`} alt={EMOTES[k].name} /></button>)}</div>}
    <div className="sbtns"><button type="button" className="btn gold square" aria-label="Nhảy" title={touch ? 'Nhảy' : 'Nhảy (Space)'} onPointerDown={(e) => { e.preventDefault(); hop(); }} onKeyDown={(e) => { if (e.key === 'Enter') hop(); }}><Icon n="nhay" /></button><IconButton icon={`cx-${ch}-cuoi`} label="Biểu cảm" onClick={() => setFaces(!faces)} /><IconButton icon="noi" label={touch ? 'Chat' : 'Chat (Enter)'} onClick={() => app.set({ chatOpen: !chatOpen })} /></div>
  </aside>;
}
