import { useEffect, useState } from 'react';
import { useApp } from '../store.ts';

export const RIDE = `${import.meta.env.BASE_URL}ca-hoi.webp`;
/** Chuyển màn: đám khói kem tràn qua, sau lưng là phố đêm, cả hội phóng xe dưới tấm biển treo ghi tên cảnh kế tiếp. */
export function Wipe() {
  const w = useApp((s) => s.wipe);
  return w && <div key={w.n} className={`wipe ${w.out ? 'out' : ''}`} aria-hidden={!w.title}><div className="puffs l" /><div className="sheet"><Street /><div className="wsign"><b>{w.title}</b>{w.sub && <span>{w.sub}</span>}</div></div><div className="puffs r" /></div>;
}
const Street = () => <><i className="street" style={{ backgroundImage: `url(${import.meta.env.BASE_URL}pho-dem.webp)` }} /><i className="rideshade" /><i className="ride" style={{ backgroundImage: `url(${RIDE})` }} /></>;
const TIPS = ['Cúp chỉ bán cho người có tiền. Nghèo thì đứng ngắm.', 'Đi ngang ngân hàng phải gửi 2 xu. Dừng đúng ô thì rút sạch két.', 'Khiên để trong túi là tự chặn, không cần bấm.', 'Đứa nào sắp mua cúp thì ném dép đứa đó.', 'Vỏ chuối đặt trước chỗ cúp là đẹp nhất.', 'Thuyền gỗ luôn an toàn. Thuyền vàng thì tùy bạn bè.', 'Đang ôm gà thì đừng đứng ở góc sân.'];
export function Loading({ text }: { text?: string }) {
  const n = useApp((s) => s.loaded), [gone, set] = useState(false), done = !text && n >= 1;
  useEffect(() => { if (!done) return; const t = setTimeout(() => set(true), 750); return () => clearTimeout(t); }, [done]);
  return gone ? null : <div className={`boot ${done ? 'out' : ''}`}><Street /><div className="load"><b>{text ? 'Khoan đã' : 'Đang bày hàng'}</b><div className="bar"><div style={{ transform: `scaleX(${Math.max(0.04, n)})` }} /></div><p>{text ?? TIPS[Math.floor(performance.timeOrigin / 1000) % TIPS.length]}</p></div></div>;
}
