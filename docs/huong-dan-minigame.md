# Hướng dẫn chơi minigame: quy chuẩn và lời viết

Áp dụng cho **mọi** minigame.

## Quy chuẩn bảng luật

1. Thời gian đọc tối đa **60 giây** (`TIME.mgIntro`). Chỉ qua sớm khi cả bốn người bấm **Sẵn sàng**. Bot tự sẵn sàng; người rớt mạng thì cả hội không phải đợi.
2. Có **đoạn minh hoạ** tự chạy lặp lại, 9–14 giây, không tiếng. Nhân vật của người xem đóng vai chính.
3. Có đúng **3 bước**, mỗi bước một ý, tối đa hai câu ngắn. Bước đang diễn trong đoạn minh hoạ thì sáng vàng.
4. Có hàng **nút bấm**. Nút được bấm trong đoạn minh hoạ thì sáng viền bạc hà cùng lúc.
5. Mục tiêu viết một câu, nói rõ **làm gì thì thắng**. Không dùng từ kỹ thuật, không dồn số.

## Thêm trò mới

- Lời viết: khai báo `goal`, `steps`, `note` trong `MG` (`packages/shared/src/constants.ts`).
- Đoạn minh hoạ: thêm kịch bản trong `SCRIPTS` (`apps/client/src/game/demo.ts`). Luật và hình là của trò thật, chỉ cần viết ai làm gì ở giây nào.
- Nút bấm: thêm vào `controls` (`apps/client/src/ui/MgUi.tsx`).

Thiếu một trong ba phần thì `yarn typecheck` báo lỗi.

## Trò chia phe

- Khai báo trong `SIDES` (config.ts): `solo` một người đấu cả bọn, `pairs` hai đội hai người. `PLAYERS` là số người chơi được.
- Vai được chia trước khi đọc luật (`roles.ts`). Ai ít làm vai đơn nhất thì tới lượt; ba cách ghép cặp dùng hết mới lặp.
- Bảng luật có thêm dòng nói rõ mình ở phe nào (`ROLE_TEXT`, `SIDE_NAMES`).
- Thưởng: đồng đội cùng hạng và chia đều phần thưởng của các vị trí. Không có vé hay vật phẩm thưởng thêm.
- Trận bàn cờ 10 vòng có bốn trò chia phe, không đứng cạnh nhau; các trận ngắn tối đa một. Muốn chơi toàn trò chia phe thì chọn Đêm hội đồng đội.
- Đoạn minh hoạ của trò một đấu ba dùng `roles: one`, hai đấu hai dùng `roles: two`: người xem luôn diễn đúng vai mình sắp chơi, bạn cùng đội cũng là người thật.
- Dữ liệu bí mật phải bỏ khỏi `view(id)` của người không được biết, không gửi rồi che bằng giao diện. Test trong `team.test.ts` kiểm tra việc này cho từng trò.
