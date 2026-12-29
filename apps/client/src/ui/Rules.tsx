import { type CellType, CELLS, ITEM_IDS, ITEMS } from '@pad/shared';
import { useState } from 'react';
import { Board, Button, Icon, IconButton } from './kit.tsx';

const ORDER: CellType[] = ['bank', 'soul', 'item', 'shop', 'event', 'burn', 'toll', 'trap'];
export function RulesButton() {
  const [open, set] = useState(false);
  return <><IconButton icon="luat" label="Xem luật" onClick={() => set(true)} />{open && <div className="veil rules" onClick={(e) => { if (e.target === e.currentTarget) set(false); }}><Board title="Luật chợ đêm">
    <div className="scroll">
      <p className="goal">Hết trận, ai nhiều điểm hồi sinh nhất thì được sống lại.</p>
      <p>Mỗi vòng một minigame khác nhau, không trò nào lặp. Thắng thì lấy linh hồn, rồi tự lái hoặc đi ké bạn. Mọi người chọn bí mật, công bố cùng lúc.</p>
      <p>Đi ké tốn 1 vé. Bám vào người đang đi ké thì đi theo cả chuỗi. Bám thành vòng tròn thì cả lũ đứng im.</p>
      <ul className="tiles">{ORDER.map((c) => <li key={c}><Icon n={`o-${c}`} /><span><b>{CELLS[c].name}</b>{CELLS[c].desc}</span></li>)}</ul>
      <ul className="tiles">{ITEM_IDS.map((c) => <li key={c}><Icon n={c} /><span><b>{ITEMS[c].name}</b>{ITEMS[c].desc}</span></li>)}</ul>
    </div>
    <div className="row mid"><Button onClick={() => set(false)}>Hiểu rồi</Button></div>
  </Board></div>}</>;
}
