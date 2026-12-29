import { BOAT_NAMES, CFG, type MgKind, type MgView } from '@pad/shared';
import type { ReactNode } from 'react';
import { app } from '../store.ts';
import { Icon } from './kit.tsx';

/**
 * Cách bấm của từng trò: một nguồn duy nhất cho bảng luật, lúc đếm ngược và lúc chơi.
 * Quy ước chung trên máy tính: W A S D hoặc mũi tên để di chuyển, J là nút chính, Space là lướt hoặc nhảy, chuột để chọn (kèm phím số).
 * `p` khớp với tên nút mà đoạn minh hoạ bấm (demo.ts), nút nào được bấm thì sáng lên.
 */
export interface Ctl { p: string; ic: ReactNode; name: string; sub?: string; cls?: string; /** Chỉ dùng khi đang giữ vai này */ when?: string }
export interface How { dev: 'phim' | 'chuot' | 'cahai' | 'cham' | 'can'; tell: string; ctl: Ctl[] }

export const Key = ({ k }: { k: string }) => <kbd className={k.length > 2 ? 'wide' : ''}>{k}</kbd>;
const Pad = () => <span className="padicon" />, WASD = () => <span className="keys"><Key k="W" /><span><Key k="A" /><Key k="S" /><Key k="D" /></span></span>;
/** Nút tròn trên màn hình cảm ứng, đúng màu đúng hình như lúc chơi */
const Dot = ({ n, c }: { n: string; c: 'red' | 'mint' }) => <span className={`dot ${c}`}><Icon n={n} /></span>;

export function howto(k: MgKind, touch: boolean, n: number, solo: boolean): How {
  const b = (ic: string, key: string, c: 'red' | 'mint' = 'red') => (touch ? <Dot n={ic} c={c} /> : <><Key k={key} /><Icon n={ic} /></>), run = (name = 'Chạy'): Ctl => ({ p: 'move', name, ic: touch ? <Pad /> : <WASD /> });
  const side = (ic: string, key: string) => (touch ? <Icon n={ic} /> : <><Key k={key} /><Icon n={ic} /></>), pick = (ic: string, name: string, sub?: string, when?: string, p = 'pick'): Ctl => ({ p, name, sub, when, ic: <><Icon n={touch ? 'ngontay' : 'chuot'} /><Icon n={ic} /></> });
  const phim = (ctl: Ctl[]): How => (touch ? { dev: 'can', tell: ctl.some((c) => c.p === 'move') ? 'Kéo cần bên trái để chạy, bấm nút bên phải' : 'Bấm nút trên màn hình', ctl } : { dev: 'phim', tell: 'Chơi bằng bàn phím', ctl });
  const chuot = (tell: string, num: string, ctl: Ctl[]): How => (touch ? { dev: 'cham', tell: `Chạm vào ${tell}`, ctl } : { dev: 'chuot', tell: `Dùng chuột bấm vào ${tell}${num ? `, hoặc phím ${num}` : ''}`, ctl });
  switch (k) {
    case 'chicken': return phim([run(), { p: 'act', name: 'Nhặt, húc, ném', sub: 'một nút, tự đổi theo tình huống', ic: b('bump', 'J') }, { p: 'dash', name: 'Lướt nhanh', ic: b('dash', 'Space', 'mint') }]);
    case 'coffin': return phim([run('Chạy né'), { p: 'act', name: 'Húc người đứng gần', ic: b('bump', 'J') }]);
    case 'photo': return phim([run('Chạy vào chỗ'), { p: 'act', name: 'Chen, đẩy người khác', ic: b('bump', 'J') }, { p: 'dash', name: 'Nhảy', ic: b('nhay', 'Space', 'mint') }]);
    case 'brake': return phim([{ p: 'act', name: 'Phanh', sub: 'chỉ bấm được một lần, xe tự chạy', ic: b('phanh', 'J') }]);
    case 'hotpot': return phim(solo ? [run('Đưa đũa'), { p: 'act', name: 'Kẹp', ic: b('duad', 'J') }] : [run('Bơi trốn'), { p: 'dash', name: 'Lướt né, lướt cứu bạn', ic: b('dash', 'J') }]);
    case 'grandpa': return phim([solo ? { p: 'act', name: 'Bấm để mở mắt', sub: 'chỉ có 6 lần', ic: b('mungu', 'J') } : { p: 'act', name: 'Giữ để lấy bánh, thả ra để rụt tay', ic: b('banh', 'J') }]);
    case 'taxi': return phim([{ p: 'steer', when: 'Khi lái', name: 'Lên, xuống để đổi làn', ic: touch ? <Icon n="volang" /> : <><Key k="W" /><Key k="S" /></> }, { p: 'gas', when: 'Khi giữ ga phanh', name: 'Giữ ga để chạy', ic: side('dash', 'D') }, { p: 'brake', when: 'Khi giữ ga phanh', name: 'Giữ phanh để dừng', ic: side('phanh', 'A') }]);
    case 'palanquin': return phim([{ p: 'left', name: 'Đầu kiệu của bạn sang trái', ic: side('trai', 'A') }, { p: 'right', name: 'Sang phải', ic: side('phai', 'D') }]);
    case 'kitchen': return { ...(touch ? { dev: 'cham', tell: 'Chạm vào nút của bạn' } : { dev: 'cahai', tell: 'Dùng bàn phím, hoặc bấm chuột vào nút' }), ctl: [{ p: 'pick', when: 'Khi đi chợ', name: touch ? 'Chạm món để gửi' : 'Gửi món', ic: touch ? <Icon n="tp-1" /> : <><Key k="1–4" /><Icon n="tp-1" /></> }, { p: 'act', when: 'Khi nấu', name: 'Nhận', ic: side('noipho', 'A') }, { p: 'brake', when: 'Khi nấu', name: 'Bỏ', ic: side('rac', 'D') }, { p: 'dash', when: 'Khi nấu', name: 'Giao', ic: side('mon', 'J') }] };
    case 'shuttle': return { ...(touch ? { dev: 'cham', tell: 'Bấm nút để chạy, chạm ô bên kia để nhắm' } : { dev: 'cahai', tell: 'Bàn phím để chạy, chuột hoặc phím 1–5 để nhắm' }), ctl: [{ p: 'move', name: 'Đổi làn', ic: touch ? <><Icon n="trai" /><Icon n="phai" /></> : <><Key k="A" /><Key k="D" /></> }, pick('ghim', 'Chọn ô bên kia để nhắm'), { p: 'dash', name: 'Bật, tắt Chuyền', ic: side('cauga', 'J') }] };
    case 'odd': return chuot('cánh cửa', '1–6', [pick('tro-odd', 'Cửa có con ma khác', 'chỉ được chọn một lần')]);
    case 'noodles': return chuot('thẻ mặt khách', '1–5', [pick('khach-1', 'Vị khách đúng câu hỏi', 'chỉ được chọn một lần')]);
    case 'hide': return chuot(solo ? 'hai chỗ muốn mở' : 'chỗ muốn trốn', '1–6', [pick('tro-hide', solo ? 'Hai chỗ bạn nghi có ma' : 'Chỗ trốn của bạn', solo ? 'bấm lại để bỏ chọn' : 'đổi ý được tới hết giờ')]);
    case 'pearl': return chuot('một con ma', '1–3', [pick('tro-pearl', solo ? 'Con ma bạn nghi giữ ngọc' : 'Đứa bạn muốn chỉ tay vào')]);
    case 'fan': return chuot('quầy hàng', '1–3', [pick(solo ? 'gio' : 'khien', solo ? 'Quầy muốn thổi' : 'Quầy muốn đỡ', solo ? 'một quầy là dồn cả ba luồng, thêm quầy khác là chia hai và một' : 'chỉ sang được quầy ngay bên cạnh')]);
    case 'auction': return chuot('nút − và +', touch ? '' : 'A, D', [{ p: 'pick', name: 'Bớt xu, thêm xu', sub: 'đổi được tới lúc mở giá', ic: touch ? <><Icon n="ngontay" /><Icon n="coin" /></> : <><Key k="A" /><Key k="D" /><Icon n="coin" /></> }]);
    case 'portrait': return chuot(touch ? 'thẻ hoặc con ma' : 'thẻ hoặc con ma', '1–6', [pick('dd0-0', 'Thẻ manh mối để gửi', undefined, 'Khi làm nhân chứng', 'hint'), pick('tro-portrait', 'Con ma muốn bắt', undefined, 'Khi đi bắt')]);
    case 'seal': return chuot('một ô đất', touch ? '' : 'W A S D để dời', [pick('ghim', 'Góc con dấu của bạn', 'đổi ý được tới hết giờ')]);
    case 'ferry': return chuot('một chiếc thuyền', '1–3', BOAT_NAMES.map((x, i) => { const [cap, pt] = CFG.ferry.byPlayers[n]![i]!; return { p: `pick${i}`, name: `Thuyền ${x.toLowerCase()}`, sub: cap >= n ? 'chở cả hội' : `chở ${cap} người`, cls: `boat b${i}`, ic: <b className="big">+{pt}</b> }; }));
    case 'feast': return chuot('một trong ba nút', '1–3', [{ p: 'pick0', name: 'Xoay trái', sub: 'kéo món bên trái về', ic: <Icon n="xoay-trai" /> }, { p: 'pick1', name: 'Đứng yên', sub: 'giữ món trước mặt', ic: <Icon n="dung-yen" /> }, { p: 'pick2', name: 'Xoay phải', sub: 'kéo món bên phải về', ic: <Icon n="xoay-phai" /> }]);
  }
}
const DEV = { phim: ['banphim'], chuot: ['chuot'], cahai: ['banphim', 'chuot'], cham: ['ngontay'], can: ['ngontay'] } as const;
/** Dòng "chơi bằng gì" rồi tới từng nút */
export function HowTo({ h, k, boxRef }: { h: How; k: MgKind; boxRef?: React.Ref<HTMLDivElement> }) {
  return <div className="howto"><p className="dev">{DEV[h.dev].map((d) => <Icon key={d} n={d} />)}<b>{h.tell}</b></p>
    <div ref={boxRef} className={`ctl c-${k}`}>{h.ctl.map((c) => <div key={c.p} data-p={c.p} className={c.cls}>{c.ic}<span>{c.when && <i className="when">{c.when}</i>}<b>{c.name}</b>{c.sub && <small>{c.sub}</small>}</span></div>)}</div></div>;
}

/** Nhắc nút trong lúc chơi, cho các trò bấm thẳng vào cảnh (trò có sẵn nút trên màn hình thì nút đã ghi phím) */
export function liveHint(m: MgView, me: string): ReactNode {
  const { touch } = app.get(), tap = (t: string, num: string) => <><Icon n={touch ? 'ngontay' : 'chuot'} /><b>{touch ? 'Chạm' : 'Bấm'} vào {t}</b>{!touch && <span>hoặc phím <Key k={num} /></span>}</>;
  if (m.k === 'odd' && m.stage === 'show') return m.mine < 0 && tap('cửa có con ma khác', `1–${m.n}`);
  if (m.k === 'hide') return m.king === me ? m.stage === 'hunt' && tap('hai chỗ muốn mở', '1–6') : m.stage === 'hide' && tap('chỗ muốn trốn', '1–6');
  if (m.k === 'portrait' && m.stage === 'catch') return m.catcher === me && m.pick < 0 && tap('con ma muốn bắt', '1–6');
  if (m.k === 'seal' && m.stage === 'plan') return touch ? tap('ô làm góc của bạn', '') : <><Icon n="chuot" /><b>Bấm vào ô làm góc của bạn</b><span>hoặc <Key k="W" /><Key k="A" /><Key k="S" /><Key k="D" /> để dời</span></>;
  return null;
}
