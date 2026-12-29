import { type ReactNode, useEffect, useRef } from 'react';
import { sfx } from '../audio.ts';
import { icon } from '../icons.ts';
import { app, timeLeft } from '../store.ts';

export { icon };
export const Icon = ({ n, size, alt = '' }: { n: string; size?: number; alt?: string }) => <img className="ic" src={icon(n)} alt={alt} draggable={false} style={size ? { width: size, height: size } : undefined} />;

type Tone = 'gold' | 'red' | 'mint' | 'plum';
export function Button({ children, onClick, tone = 'gold', big, disabled, ic, type }: { children: ReactNode; onClick?: () => void; tone?: Tone; big?: boolean; disabled?: boolean; ic?: string; type?: 'submit' }) {
  return <button type={type ?? 'button'} className={`btn ${tone}${big ? ' big' : ''}`} disabled={disabled} onClick={() => { sfx.click(); onClick?.(); }}>{ic && <Icon n={ic} />}<span>{children}</span></button>;
}
export const IconButton = ({ icon: n, label, onClick }: { icon: string; label: string; onClick: () => void }) => <button type="button" className="btn plum square" aria-label={label} title={label} onClick={() => { sfx.click(); onClick(); }}><Icon n={n} /></button>;

/** Bảng treo kiểu quầy chợ đêm: mái bạt sọc phía trên, thân giấy kem. */
export const Board = ({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) => <section className={`board ${className}`}><div className="awning" />{title && <h2 className="plate">{title}</h2>}<div className="paper">{children}</div></section>;

/** Gọi hàm mỗi khung hình để cập nhật thẳng DOM, tránh vẽ lại React 60 lần mỗi giây. */
export function useFrame(fn: () => void) {
  const f = useRef(fn); f.current = fn;
  useEffect(() => { let r = 0; const loop = () => { r = requestAnimationFrame(loop); f.current(); }; loop(); return () => cancelAnimationFrame(r); }, []);
}

/** Thanh thời gian của giai đoạn, chạy thẳng trên DOM. */
export function TimeBar() {
  const r = useRef<HTMLDivElement>(null);
  useFrame(() => { const v = app.get().view; if (r.current && v?.phaseDur) r.current.style.transform = `scaleX(${Math.min(1, timeLeft() / v.phaseDur)})`; });
  return <div className="wait"><div ref={r} /></div>;
}
