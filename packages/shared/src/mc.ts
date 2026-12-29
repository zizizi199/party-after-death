import type { Mood } from './types.ts';
import type { Rng } from './rng.ts';

/** Lời Diêm Vương. {a}, {b} là tên người chơi. Thêm câu: thêm vào mảng, không cần sửa chỗ khác. */
export const LINES = {
  welcome: ['Ba cái cúp thì được sống lại. Tình bạn của chúng mày để ở cổng nhé.'],
  order: ['Đổ đi, đứa nào hên thì đi trước.'],
  mg: ['Đi đủ một lượt rồi. Vào sân cho nóng người!', 'Ai thua trò này thì đừng nhận quen tao.', 'Vào sân! Tao cần tiếng cười.'],
  poor: ['Cúp ngay trước mặt mà {a} không có tiền. Đau chưa?', '{a} tới ngắm cúp thôi, không mua.', 'Nghèo mà còn đi ngang cửa hàng tao hả {a}?'],
  cup: ['{a} mua cúp. Mấy đứa kia đứng nhìn à?', 'Tiền trao cúp múc. Tốt lắm {a}.', 'Thêm một cái cho {a}. Có đứa nào ghen không?'],
  last: ['{a} chỉ còn thiếu một cúp. Đứa nào có dép thì ném đi!'],
  bad: ['Người ta xuống đây trả nghiệp, còn {a} xuống đây trả tiền.', 'Đường rộng thế kia mà {a} vẫn tìm trúng.'],
  mean: ['Bạn bè với nhau mà {a} chơi thế à? Tao thích.', 'Tình bạn của chúng mày rẻ hơn tao nghĩ.', '{a} vừa tạo thêm nghiệp.'],
  trip: ['{a} trượt vỏ chuối. Kinh điển.', 'Vỏ chuối to bằng cái mâm mà {a} không thấy.'],
  mix: ['Ơ, đứa nào đang đứng ở đâu đấy?'],
  bank: ['{a} vừa vét sạch két. Bảo vệ đâu rồi?'],
  end: ['Chúc mừng {a}. Lên dương gian nhớ đừng quay lại sớm.'],
} as const;
export type LineKey = keyof typeof LINES;
const MOOD: Record<LineKey, Mood> = { welcome: 'sly', order: 'sly', mg: 'calm', poor: 'laugh', cup: 'calm', last: 'angry', bad: 'laugh', mean: 'laugh', trip: 'laugh', mix: 'laugh', bank: 'angry', end: 'calm' };

export function line(rng: Rng, key: LineKey, a = '', b = '') {
  return { text: rng.pick(LINES[key] as readonly string[]).replaceAll('{a}', a).replaceAll('{b}', b), mood: MOOD[key] };
}
