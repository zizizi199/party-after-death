import type { Mood } from './types.ts';
import type { Rng } from './rng.ts';

/** Lời Diêm Vương. {a}, {b} là tên người chơi. Thêm câu: thêm vào mảng, không cần sửa chỗ khác. */
export const LINES = {
  welcome: ['Có đúng một vé hồi sinh. Tình bạn của chúng mày để ở cổng nhé.'],
  mg: ['Khởi động chút đi, chết rồi thì sợ gì mệt.', 'Ai thua trò này thì đừng nhận quen tao.', 'Vào sân! Tao cần tiếng cười.'],
  plan: ['Chọn đi. Ai chở ai, ai lừa ai, tao thấy hết.', 'Nhớ nhé, xe không tự chạy đâu.', 'Đi ké thì phải tin người. Chúc may mắn.'],
  loop: ['Ba bộ não, không một tài xế.', 'Xe trống trơn. Đứa nào cũng tưởng đứa kia lái.', 'Chết rồi mà vẫn không bỏ được thói quen đi ké.'],
  betray: ['Người ta xuống đây trả nghiệp, còn {a} xuống đây tạo thêm.', '{a} bảo uy tín. Ờ, uy tín thật.', 'Tình bạn của chúng mày rẻ hơn tao nghĩ.'],
  self: ['Người ta xuống đây trả nghiệp, còn mày xuống đây tạo thêm.', '{a} vừa tự lái vào chỗ chết. Tao còn chưa làm gì.', 'Bẫy to thế kia mà {a} vẫn tìm trúng.'],
  death: ['{a} chết lần nữa. Xuống âm phủ mà cũng chết được.', 'Tao làm nghề này nghìn năm rồi, chưa gặp ai đen như {a}.'],
  full: ['Bốn đứa một xe. Công an âm phủ đâu rồi?', 'Chở thế này là quá tải nhé {a}.'],
  bank: ['{a} gửi tiền. Cuối cùng cũng có đứa biết tính.', 'Ngân hàng nhận. Không hoàn tiền, không hoàn kiếp.'],
  broken: ['Tài xế bay màu trước giờ khởi hành. Vé trả lại đây.'],
  target: ['Có vẻ cả phòng đều có vấn đề cá nhân với {a}.'],
  end: ['Chúc mừng {a}. Lên dương gian nhớ đừng quay lại sớm.'],
  duel: ['Bằng nhau hết à? Vào sân, đứa nào thắng thì về.'],
} as const;
export type LineKey = keyof typeof LINES;
const MOOD: Record<LineKey, Mood> = { welcome: 'sly', mg: 'calm', plan: 'sly', loop: 'laugh', betray: 'laugh', self: 'laugh', death: 'laugh', full: 'angry', bank: 'calm', broken: 'angry', target: 'sly', end: 'calm', duel: 'sly' };

export function line(rng: Rng, key: LineKey, a = '', b = '') {
  return { text: rng.pick(LINES[key] as readonly string[]).replaceAll('{a}', a).replaceAll('{b}', b), mood: MOOD[key] };
}
