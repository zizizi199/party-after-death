import { isBoard } from '@pad/shared';
import { useEffect, useRef } from 'react';
import { resume } from './actions.ts';
import { music, setMuted, unlock } from './audio.ts';
import { bindSize } from './size.ts';
import { bindKeys } from './game/input.ts';
import { Stage } from './game/stage.ts';
import { app, OFFLINE, useApp } from './store.ts';
import { Home } from './ui/Home.tsx';
import { Game } from './ui/Game.tsx';
import { IconButton } from './ui/kit.tsx';
import { RulesButton } from './ui/Rules.tsx';
import { Loading, Wipe } from './ui/Wipe.tsx';
import { ref } from './game/ref.ts';
import { SocialBar } from './ui/Social.tsx';
import { Room } from './ui/Room.tsx';

export function App() {
  const host = useRef<HTMLDivElement>(null), tags = useRef<HTMLDivElement>(null);
  const { screen, muted, link, touch, view } = useApp();
  useEffect(() => {
    const s = new Stage(host.current!, tags.current!); s.start(); ref.stage = s; Object.assign(window, { stage: s, app });
    if (!OFFLINE) void resume();
    const un = bindKeys(), fit = bindSize(), first = () => unlock();
    addEventListener('pointerdown', first); addEventListener('keydown', first);
    const stop = (e: Event) => e.preventDefault(); document.addEventListener('gesturestart', stop); document.addEventListener('contextmenu', stop);
    return () => { ref.stage = null; s.dispose(); un(); fit(); removeEventListener('pointerdown', first); removeEventListener('keydown', first); document.removeEventListener('gesturestart', stop); document.removeEventListener('contextmenu', stop); };
  }, []);
  useEffect(() => { setMuted(muted); }, [muted]);
  useEffect(() => { music(screen !== 'home'); }, [screen]);
  return (
    <>
      <div ref={host} className="stage" /><div ref={tags} className={`tags ${screen === 'home' || screen === 'pick' ? 'off' : ''}`} />
      {(screen === 'home' || screen === 'pick') && <Home />}
      {screen === 'room' && <Room />}
      {screen === 'game' && <Game />}
      {!view?.you?.pending && <div className={`corner ${view?.phase === 'mg' && touch ? 'play' : ''} ph-${screen === 'game' ? (isBoard(view?.phase) ? 'ban' : view?.phase) : screen}`}>{view?.mode === 'quick' && (isBoard(view.phase) || view.phase === 'reward') && <RulesButton />}<IconButton icon={muted ? 'mute' : 'sound'} label={muted ? 'Bật tiếng' : 'Tắt tiếng'} onClick={() => app.set({ muted: !muted })} /></div>}
      {(screen === 'room' || (screen === 'game' && (isBoard(view?.phase) || view?.phase === 'reward' || view?.phase === 'end'))) && !view?.you?.pending && <SocialBar />}
      <Wipe />
      <Loading />
      {link === 'lost' && <Loading text="Mất mạng rồi. Đang nối lại, ghế của bạn vẫn còn…" />}
    </>
  );
}
