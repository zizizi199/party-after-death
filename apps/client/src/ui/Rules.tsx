import { type CellType, CELLS, ITEM_IDS, ITEMS, RULES } from '@pad/shared';
import { useState } from 'react';
import { Board, Button, Icon, IconButton } from './kit.tsx';

const ORDER: CellType[] = ['coin', 'item', 'shop', 'bank', 'event', 'start', 'toll', 'burn', 'turn', 'warp'];
export function RulesButton() {
  const [open, set] = useState(false);
  return <><IconButton icon="luat" label="Xem luật" onClick={() => set(true)} />{open && <div className="veil rules" onClick={(e) => { if (e.target === e.currentTarget) set(false); }}><Board title="Luật chợ đêm">
    <div className="scroll">
      <p className="goal">Ai mua đủ {RULES.cupsToWin} cúp trước thì được sống lại.</p>
      <p>Tới lượt bạn: dùng một món đồ nếu muốn, đổ một viên xúc xắc rồi đi. Tới ngã rẽ thì tự chọn đường. Đi ngang chỗ có cúp mà đủ {RULES.cupPrice} xu là mua luôn, cúp khác sẽ mọc ở chỗ khác.</p>
      <p>Cả hội đi hết một lượt thì vào một minigame, hạng càng cao càng nhiều xu. Có người đủ {RULES.cupsToWin} cúp thì ba hạng còn lại xếp theo số cúp, bằng nhau thì xếp theo xu.</p>
      <ul className="tiles">{ORDER.map((c) => <li key={c}><Icon n={`o-${c}`} /><span><b>{CELLS[c].name}</b>{CELLS[c].desc}</span></li>)}</ul>
      <ul className="tiles">{ITEM_IDS.map((c) => <li key={c}><Icon n={c} /><span><b>{ITEMS[c].name}</b>{ITEMS[c].desc}</span></li>)}</ul>
    </div>
    <div className="row mid"><Button onClick={() => set(false)}>Hiểu rồi</Button></div>
  </Board></div>}</>;
}
