/** Đơn vị dùng chung, tách riêng để các cảnh dùng được ngay lúc nạp. */
export const U = 1.62 / 215;
/** Sân 960x640 đổi ra đơn vị sân */
export const WU = 1 / 76;
export const wx = (x: number) => (x - 480) * WU, wy = (y: number) => (y - 320) * WU;
