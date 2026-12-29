import type { CellType, ItemId, MgKind } from './types.ts';

/** Toàn bộ số liệu cân bằng nằm ở đây. */
export const RULES = {
  /** Trận đầy đủ chơi tới khi có người đủ cúp. `deckFirst` trò đầu được xếp xen kẽ cho cân, `maxRounds` chỉ để trận bỏ hoang không chạy mãi */
  deckFirst: 10,
  maxRounds: 200,
  minPlayers: 2,
  maxPlayers: 4,
  /** Đủ chừng này cúp là thắng ngay */
  cupsToWin: 3,
  cupPrice: 20,
  startCoins: 10,
  maxItems: 3,
  /** Đi bằng một viên xúc xắc (người dùng chốt 29/12/2026): bàn cờ nhỏ, hai viên đi quá xa */
  dieMax: 6,
  plusSteps: 3,
  minusSteps: 3,
  magnetMax: 6,
  depCoins: 4,
  depBack: 3,
  bananaCoins: 5,
  coinCell: [3, 6] as [number, number],
  tollCell: [3, 6] as [number, number],
  burnCoins: 6,
  /** Đi ngang ngân hàng phải gửi; dừng đúng ô thì rút hết két */
  bankPass: 2,
  bankStart: 5,
  startPass: 5,
  shopOffers: 3,
  /** Cúp mới mọc cách mọi người ít nhất chừng này bước */
  cupGap: 5,
  rewards: { 1: [8], 2: [6, 3], 3: [7, 5, 3], 4: [8, 6, 4, 2] } as Record<number, number[]>,
};

/** Giây. `mgIntro` là thời gian đọc luật tối đa; chỉ qua sớm khi mọi người đang có mặt đều bấm Sẵn sàng. */
export const TIME = { tour: 10, order: 12, orderShow: 3.4, turn: 20, fork: 10, choice: 14, away: 2.5, mgIntro: 60, count: 3, reward: 4, rewardPick: 8, resolveTail: 0.35 };

/** aim: ai bị nhắm. `other` người khác, `any` kể cả mình, `cell` một ô, `num` tự chọn số, `self` dùng ngay, `auto` tự kích hoạt */
export interface ItemDef { name: string; desc: string; aim: 'other' | 'any' | 'cell' | 'num' | 'self' | 'auto'; price: number; /** Tỉ lệ nhặt được */ w: number }
export const ITEMS: Record<ItemId, ItemDef> = {
  plus: { name: 'Nước Tăng Lực', desc: `Lượt này đi thêm ${RULES.plusSteps} bước`, aim: 'self', price: 4, w: 3 },
  minus: { name: 'Kẹo Kéo', desc: `Một người bị dính chân, lượt tới bớt ${RULES.minusSteps} bước`, aim: 'other', price: 4, w: 3 },
  cheat: { name: 'Xúc Xắc Gian', desc: `Tự chọn số bước từ 1 đến ${RULES.dieMax}`, aim: 'num', price: 8, w: 2 },
  swap: { name: 'Hoán Hồn', desc: 'Đổi chỗ với một người', aim: 'other', price: 8, w: 2 },
  magnet: { name: 'Nam Châm', desc: `Hút của một người tối đa ${RULES.magnetMax} xu`, aim: 'other', price: 6, w: 3 },
  pick: { name: 'Tay Nhám', desc: 'Trộm một món bất kỳ trong túi người khác', aim: 'other', price: 4, w: 2 },
  dep: { name: 'Dép Của Mẹ', desc: `Ném một người lùi ${RULES.depBack} ô và rơi ${RULES.depCoins} xu`, aim: 'other', price: 4, w: 3 },
  reverse: { name: 'Quay Xe', desc: 'Bắt một người quay đầu đi ngược chiều, kể cả chính bạn', aim: 'any', price: 4, w: 3 },
  banana: { name: 'Vỏ Chuối', desc: `Đặt ở một ô. Ai đi vào thì trượt, đứng lại đó và rơi ${RULES.bananaCoins} xu cho bạn`, aim: 'cell', price: 4, w: 3 },
  tow: { name: 'Dây Kéo Xe', desc: 'Lôi một người đi theo bạn suốt lượt này', aim: 'other', price: 5, w: 2 },
  mix: { name: 'Loa Phường', desc: 'Cả hội bị xáo chỗ đứng cho nhau', aim: 'self', price: 5, w: 1 },
  movecup: { name: 'Dời Cúp', desc: 'Cúp chạy sang chỗ khác', aim: 'self', price: 6, w: 1.5 },
  shield: { name: 'Khiên Linh Hồn', desc: 'Để trong túi, tự chặn món đầu tiên nhắm vào bạn', aim: 'auto', price: 5, w: 2 },
};
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];

const [c0, c1] = RULES.coinCell, [t0, t1] = RULES.tollCell;
export const CELLS: Record<CellType, { name: string; desc: string }> = {
  start: { name: 'Cổng Chợ', desc: `Đi qua hoặc dừng lại được ${RULES.startPass} xu` },
  coin: { name: 'Ô Tiền', desc: `Nhặt được ${c0}–${c1} xu` },
  toll: { name: 'Trạm Thu Phí', desc: `Mất ${t0}–${t1} xu` },
  burn: { name: 'Lò Thiêu', desc: `Cháy mất một món trong túi, túi rỗng thì mất ${RULES.burnCoins} xu` },
  item: { name: 'Quầy Đồ Cúng', desc: 'Nhặt một vật phẩm ngẫu nhiên' },
  shop: { name: 'Tiệm Cầm Đồ', desc: 'Mua một vật phẩm bằng xu' },
  bank: { name: 'Ngân Hàng Địa Phủ', desc: `Đi ngang phải gửi ${RULES.bankPass} xu. Dừng đúng ô thì rút sạch két` },
  event: { name: 'Quẻ Bói', desc: 'Hên xui, chuyện gì cũng có thể xảy ra' },
  turn: { name: 'Vòng Xoay', desc: 'Quay đầu, từ giờ đi ngược chiều' },
  warp: { name: 'Cửa Âm', desc: 'Chui vào cửa này, chui ra ở cửa kia' },
};

/** `steps`: đúng 3 bước, mỗi bước một ý, khớp với ba đoạn của phần minh hoạ (client/src/game/demo.ts). `note`: điều cần biết thêm. */
export interface MgInfo { name: string; goal: string; steps: [string, string, string]; note: string; unit: string; act?: string; alt?: string }
export const MG: Record<MgKind, MgInfo> = {
  ferry: {
    name: 'Tranh Đò Đầu Thai', unit: 'điểm', goal: 'Chọn thuyền nhiều điểm, nhưng đừng để thuyền chìm!',
    steps: ['Bấm chọn một trong ba thuyền. Bạn bè không thấy bạn chọn thuyền nào.', 'Hết giờ, cả bọn cùng nhảy xuống. Thuyền càng ít chỗ càng nhiều điểm.', 'Đông quá số chỗ thì thuyền chìm, ai trên thuyền đó cũng được 0 điểm.'],
    note: 'Chơi 5 lượt rồi cộng điểm. Còn giờ thì vẫn đổi thuyền được.',
  },
  brake: {
    name: 'Phanh Gấp Cầu Nại Hà', unit: 'điểm', act: 'Phanh', goal: 'Dừng xe sát mép cầu nhất mà không rơi xuống sông!',
    steps: ['Xe tự chạy thẳng tới cuối cầu. Bạn không cần lái.', 'Bấm Phanh đúng một lần. Xe không dừng ngay mà còn trượt thêm một đoạn.', 'Dừng càng sát vạch đỏ càng nhiều điểm. Rơi xuống sông thì được 0 điểm.'],
    note: 'Chơi 3 lượt: đường khô, đường ướt, đường dính dầu. Đường càng trơn thì phải phanh càng sớm.',
  },
  feast: {
    name: 'Mâm Cỗ Báo Thủ', unit: 'điểm', goal: 'Xoay mâm để món ngon dừng trước mặt bạn!',
    steps: ['Ai cũng bí mật chọn: xoay trái, đứng yên hoặc xoay phải.', 'Hết giờ, mâm xoay theo cả bàn. Hai người xoay phải, một người xoay trái thì mâm chỉ xoay phải một nấc.', 'Món nào dừng trước mặt bạn thì bạn ăn món đó.'],
    note: 'Gà +5, bánh chưng +3, chuối +1, canh nguyền −3. Chơi 5 lượt.',
  },
  coffin: {
    name: 'Mưa Quan Tài', unit: 'giây', act: 'Húc', goal: 'Tránh quan tài rơi. Ai bị đè ít nhất thì thắng!',
    steps: ['Khung cam hiện dưới đất nghĩa là quan tài sắp rơi xuống đúng chỗ đó. Chạy ra ngay!', 'Bị đè thì mất 2 giây điểm và phải nằm nghỉ một lúc.', 'Đứng gần đối thủ rồi bấm Húc để đẩy họ vào khung cam.'],
    note: 'Chơi 45 giây, càng về sau rơi càng nhiều. Có quan tài nhắm đúng chỗ bạn đứng, nên đừng đứng yên.',
  },
  chicken: {
    name: 'Cướp Gà', unit: 'giây', act: 'Nhặt, húc, ném', alt: 'Lướt', goal: 'Ai ôm con gà lâu nhất thì thắng!',
    steps: ['Chạy tới con gà rồi bấm Nhặt. Ôm được bao nhiêu giây thì được bấy nhiêu điểm.', 'Gà đang ở tay người khác thì chạy tới gần, bấm Húc để cướp.', 'Từ giây 30 gà nổi điên: nó kéo người đang ôm chạy theo hướng mũi tên.'],
    note: 'Chơi 45 giây. Đang ôm gà thì chạy chậm hơn, không lướt được; bấm nút lần nữa là ném gà đi.',
  },
  photo: {
    name: 'Ảnh Thờ Tập Thể', unit: 'điểm', act: 'Chen', alt: 'Nhảy', goal: 'Làm đúng nhiệm vụ của bạn vào lúc máy ảnh chớp!',
    steps: ['Mỗi người nhận một nhiệm vụ bí mật. Ví dụ: đứng chính giữa khung.', 'Chạy vào khung nét đứt và vào đúng chỗ. Ai đứng chắn thì bấm Chen để đẩy ra.', 'Hết giờ máy ảnh chớp. Đứng trong khung được 1 điểm, đúng nhiệm vụ được 3 điểm.'],
    note: 'Chụp 3 lần, mỗi lần một nhiệm vụ mới.',
  },
  odd: {
    name: 'Ma Giả', unit: 'điểm', goal: 'Tìm con ma khác với những con còn lại!',
    steps: ['Cửa mở ra. Các con ma giống hệt nhau, chỉ có một con khác một chi tiết.', 'Bấm vào cửa có con ma khác đó. Chỉ được chọn một lần.', 'Cửa đóng rồi vẫn chọn được, nếu bạn còn nhớ. Đúng thì được 1 điểm.'],
    note: 'Chơi 6 lượt. Càng về sau càng nhiều cửa và cửa đóng càng nhanh.',
  },
  noodles: {
    name: 'Ai Chưa Trả Tiền?', unit: 'điểm', goal: 'Nhìn kỹ khách trong quán phở rồi trả lời chủ quán!',
    steps: ['Khách vào ăn phở, trả tiền rồi về. Nhớ xem ai làm gì.', 'Khách về hết, chủ quán mới hỏi. Ví dụ: ai chưa trả tiền?', 'Bấm vào mặt vị khách đó. Trả lời đúng được 1 điểm.'],
    note: 'Chơi 5 lượt, mỗi lượt một câu hỏi khác. Chỉ được chọn một lần.',
  },
  hide: {
    name: 'Trốn Diêm Vương', unit: 'lần', goal: 'Ma thì trốn cho kỹ. Diêm Vương thì tìm cho ra!',
    steps: ['Một người làm Diêm Vương. Những người còn lại là ma, bí mật chọn chỗ trốn.', 'Chỗ nào có từ hai con ma thì rung lên. Đừng trốn chung!', 'Diêm Vương mở hai chỗ. Con ma nào không bị thấy thì ghi 1 điểm cho phe ma.'],
    note: 'Chơi 5 lượt. Phòng 4 người: phe ma cần 7 lần trốn thoát để thắng. Phòng 3 người: cần 5 lần.',
  },
  taxi: {
    name: 'Grab Âm Phủ', unit: 'trạm', goal: 'Hai người một xe. Đón và trả xong ba khách trước đội kia!',
    steps: ['Một người lái xe lên, xuống để đổi làn. Người kia giữ ga và phanh.', 'Tới trạm thì vào đúng làn có mũi tên và phanh thật chậm. Khách sẽ tự lên hoặc xuống xe.', 'Trả xong một khách thì hai người đổi việc cho nhau.'],
    note: 'Chơi 60 giây. Đâm cọc hoặc chạy quá trạm thì xe đứng lại một lúc.',
  },
  pearl: {
    name: 'Ai Nuốt Ngọc?', unit: 'lượt', goal: 'Ma giấu ngọc trong bụng. Thầy bói phải đoán ngọc ở bụng ai!',
    steps: ['Một con ma giữ ngọc. Cả phe ma biết là ai, thầy bói thì không.', 'Hai lần liền, cả ba ma cùng chỉ vào một đứa. Ngọc chỉ chạy theo tay của đứa đang giữ; hai đứa kia chỉ để lừa.', 'Thầy bói nhìn các mũi tên rồi chọn một bụng để khám.'],
    note: 'Chơi 5 lượt. Thầy bói đoán đúng 3 lượt thì thắng. Cả ván thầy được soi trộm hai lần.',
  },
  hotpot: {
    name: 'Lẩu Ma Biết Chạy', unit: 'lần', act: 'Kẹp', alt: 'Lướt', goal: 'Đôi đũa bắt ma viên. Ma viên chạy và cứu nhau!',
    steps: ['Một người cầm đũa, ba người là ma viên chạy trong nồi lẩu.', 'Đũa kẹp trúng ai thì người đó đứng im hơn một giây rồi mới bị gắp ra bát.', 'Trong lúc đó, đồng đội lướt vào đầu đũa là cứu được bạn.'],
    note: 'Chơi 45 giây. Đũa ăn được 5 viên thì thắng. Bị ăn rồi vẫn quay lại nồi.',
  },
  grandpa: {
    name: 'Đừng Đánh Thức Cụ', unit: 'bánh', act: 'Lấy bánh', goal: 'Lấy trộm bánh khi cụ ngủ. Cụ mở mắt là phải rụt tay!',
    steps: ['Giữ nút để thò tay lấy bánh. Giữ đủ 2 giây thì được một cái.', 'Cụ hắng giọng là sắp mở mắt. Thả nút ra ngay!', 'Cụ mở mắt mà tay còn trên đĩa thì mất một bánh và bị đứng hình.'],
    note: 'Chơi 40 giây. Ba cháu gom đủ 34 bánh thì thắng. Cụ chỉ có 6 lần mở mắt.',
  },
  fan: {
    name: 'Quạt Bay Chợ Ma', unit: 'món', goal: 'Quỷ gió thổi bay ba quầy hàng. Ba chủ quán chạy sang đỡ!',
    steps: ['Quỷ gió có 3 luồng gió: dồn cả vào một quầy, hoặc chia hai và một.', 'Cờ dựng lên ở quầy bị thổi mạnh nhất. Quầy còn lại thì phải đoán.', 'Mỗi chủ quán đỡ được một luồng gió, và chỉ kịp chạy sang quầy ngay bên cạnh.'],
    note: 'Chơi 10 lượt, 30 món hàng. Ba chủ quán giữ được 21 món thì thắng.',
  },
  auction: {
    name: 'Đấu Giá Kiếp Sau', unit: 'điểm', goal: 'Bí mật trả giá để giành món hàng. Xu đã đặt là mất luôn!',
    steps: ['Đại gia có 18 xu. Ba ma nghèo mỗi đứa 6 xu, giá của ba đứa cộng lại.', 'Hai bên bí mật đặt giá cho món đang bán. Bên trả cao hơn lấy hết điểm.', 'Thắng hay thua đều mất số xu đã đặt. Trả bằng nhau thì chia đôi điểm.'],
    note: 'Bán 5 món, từ 1 đến 5 điểm, biết trước thứ tự. Nhiều điểm hơn thì thắng.',
  },
  palanquin: {
    name: 'Kiệu Cưới Chạy Trốn', unit: 'điểm', goal: 'Hai người khiêng một kiệu. Đưa cả hai đầu qua đúng khe xanh!',
    steps: ['Mỗi người giữ một đầu kiệu, chỉ sang trái hoặc sang phải.', 'Cổng tới thì đầu trước qua trước, đầu sau qua chậm hơn gần một giây. Mỗi đầu vào khe xanh của mình.', 'Hai đầu lệch nhau quá hai làn lâu nửa giây là kiệu lật, mất điểm cổng đó.'],
    note: 'Đi qua 10 cổng. Đúng một đầu được 1 điểm, đúng cả hai được 3 điểm.',
  },
  portrait: {
    name: 'Truy Nã Nhầm Ma', unit: 'điểm', goal: 'Một người thấy mặt nghi phạm, một người đi bắt. Gửi manh mối cho nhau!',
    steps: ['Nhân chứng nhìn chân dung: mũ, răng, đuôi, đồ cầm tay. Người bắt không thấy chân dung.', 'Nhân chứng gửi tối đa ba manh mối. Người bắt có thể xin manh mối mình đang cần.', 'Người bắt chọn một trong sáu con ma. Chỉ được chọn một lần.'],
    note: 'Chơi 6 lượt, mỗi lượt đổi vai. Bắt đúng được 2 điểm, chỉ cần hai manh mối là được 3 điểm.',
  },
  kitchen: {
    name: 'Bếp Âm Dương', unit: 'điểm', goal: 'Một người đi chợ, một người nấu. Nấu đúng thứ tự rồi giao món!',
    steps: ['Người đi chợ gửi nguyên liệu lên băng chuyền. Băng chuyền chỉ có hai chỗ.', 'Đầu bếp xem công thức: đúng món thì Nhận, sai món thì Bỏ. Nhận nhầm là nồi bốc khói.', 'Đủ ba món đúng thứ tự thì bấm Giao trước khi hết giờ.'],
    note: 'Mỗi hiệp 4 đơn, mỗi đơn 5 giây, rồi đổi vai. Giao được 3 điểm, không nhầm không bỏ món nào thì 4 điểm.',
  },
  shuttle: {
    name: 'Đá Cầu Qua Mộ', unit: 'điểm', goal: 'Đứng đúng ô cầu rơi để đỡ. Sút vào chỗ trống của đội kia!',
    steps: ['Vòng tròn báo chỗ cầu sắp rơi. Đứng đúng ô đó là tự đá trả.', 'Chọn sẵn ô bên kia để nhắm. Đá xong phải nghỉ hơn một giây, nên nhớ thay phiên nhau.', 'Bật Chuyền thì cầu bay sang chỗ bạn mình. Bạn đứng yên đỡ được sẽ đập rất nhanh.'],
    note: 'Chơi 50 giây. Đội kia để cầu rơi là đội bạn được 1 điểm.',
  },
  seal: {
    name: 'Đóng Dấu Giành Đất', unit: 'ô', goal: 'Mỗi người đặt một góc. Hai góc ghép thành con dấu để chiếm đất!',
    steps: ['Bạn chọn một ô, bạn cùng đội chọn một ô. Hai ô là hai góc của con dấu.', 'Con dấu to nhất là 3 × 3. Hai góc xa quá thì dấu hỏng.', 'Hai dấu đè lên nhau thì dấu nhỏ hơn thắng ở chỗ đè.'],
    note: 'Đóng 6 lần. Cuối cùng đội nào nhiều ô hơn thì thắng, bằng nhau thì xem ai giữ ô chính giữa.',
  },
};
/** Bốn đặc điểm nhận dạng và ba kiểu của mỗi đặc điểm */
export const CLUES: [string, [string, string, string]][] = [['Mũ', ['Mũ phớt', 'Nón lá', 'Mũ len']], ['Răng', ['Răng thỏ', 'Răng nanh', 'Răng sún']], ['Đuôi', ['Đuôi cong', 'Đuôi nhọn', 'Đuôi bông']], ['Đồ cầm', ['Cái ô', 'Bao tiền', 'Đùi gà']]];
export const FOOD_NAMES = ['Bánh phở', 'Thịt bò', 'Hành', 'Trứng'];
export const BOAT_NAMES = ['Vàng', 'Bạc', 'Gỗ'];
export const DISH_NAMES = ['Gà', 'Bánh chưng', 'Chuối', 'Canh nguyền'];
export const ROAD_NAMES: Record<number, string> = { 100: 'Đường khô', 200: 'Đường ướt', 300: 'Đường dính dầu' };
export const MISSION_TEXT = { center: 'Đứng chính giữa khung', chicken: 'Đứng cạnh con gà', left: 'Đứng mép trái', jump: 'Đang nhảy lúc chụp', together: 'Đứng sát một người khác' } as const;

/** Bốn nhân vật của bản mẫu. Cùng chỉ số, chỉ khác hình. */
export const SEATS = [
  { id: 'boo', name: 'Boo', color: '#FFC537', desc: 'Ma trắng đội mũ bảo hiểm' },
  { id: 'mochi', name: 'Mochi', color: '#DE86E0', desc: 'Khối thạch tím hay cười' },
  { id: 'bones', name: 'Bones', color: '#FFE6B4', desc: 'Bộ xương răng hô' },
  { id: 'devil', name: 'Devil', color: '#FF6A50', desc: 'Quỷ đỏ sừng ngắn' },
];

export const SPOT_NAMES = ['Quan tài', 'Bàn thờ', 'Giếng', 'Bụi cây', 'Nhà vệ sinh', 'Nồi lẩu'];
export const GUEST_NAMES = ['Mũ vàng', 'Quỷ sừng', 'Bí ngô', 'Quạ', 'Xương'];
export const ASK_TEXT = { unpaid: 'Ai chưa trả tiền?', extra: 'Ai gọi thêm một bát?', chili: 'Ai lấy chai ớt?', first: 'Ai vào quán đầu tiên?', last: 'Ai ra về cuối cùng?' } as const;
/** Tên hai bên của trò chia phe, để ghi trên bảng luật và bảng điểm */
export const SIDE_NAMES: Partial<Record<MgKind, [string, string]>> = { hide: ['Diêm Vương', 'Phe ma'], pearl: ['Thầy bói', 'Phe ma'], hotpot: ['Đôi đũa', 'Ma viên'], grandpa: ['Cụ', 'Ba cháu'], fan: ['Quỷ gió', 'Chủ quán'], auction: ['Đại gia', 'Ma nghèo'], taxi: ['Xe 1', 'Xe 2'], palanquin: ['Kiệu 1', 'Kiệu 2'], portrait: ['Đội 1', 'Đội 2'], kitchen: ['Bếp 1', 'Bếp 2'], shuttle: ['Đội 1', 'Đội 2'], seal: ['Dấu đỏ', 'Dấu xanh'] };
/** Việc của vai đơn và của cả phe, hiện trên bảng luật */
export const ROLE_TEXT: Partial<Record<MgKind, [string, string]>> = { hide: ['Bạn là Diêm Vương: nhìn chỗ nào rung, rồi mở hai chỗ để bắt ma.', 'Bạn là ma: chọn chỗ trốn, đừng chung chỗ với bạn bè.'],
  pearl: ['Bạn là thầy bói: nhìn mũi tên, đoán ngọc ở bụng ai.', 'Bạn là ma: chuyền ngọc và chỉ lung tung để lừa thầy bói.'],
  hotpot: ['Bạn cầm đũa: rê tới sát ma viên rồi bấm Kẹp.', 'Bạn là ma viên: chạy đi, thấy bạn bị kẹp thì lướt vào đầu đũa.'],
  grandpa: ['Bạn là cụ: đợi cả lũ thò tay rồi hãy mở mắt.', 'Bạn là cháu: giữ nút để lấy bánh, cụ hắng giọng thì thả ra.'],
  fan: ['Bạn là quỷ gió: chọn quầy để thổi, bấm hai lần.', 'Bạn là chủ quán: chạy sang quầy cần người đỡ.'],
  auction: ['Bạn là đại gia: 18 xu cho cả năm món, tiêu cho khéo.', 'Bạn là ma nghèo: nhìn giá của đồng đội rồi góp xu.'] };
export const STALL_NAMES = ['Trái', 'Giữa', 'Phải'];
export const LOT_NAMES = ['Dép thần', 'Tô phở', 'Vé đầu thai', 'Sổ đỏ', 'Xe máy'];
