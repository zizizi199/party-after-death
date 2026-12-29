# Hướng dẫn chơi minigame: quy chuẩn và lời viết

Áp dụng cho **mọi** minigame.

## Quy chuẩn bảng luật

1. Thời gian đọc tối đa **60 giây** (`TIME.mgIntro`). Chỉ qua sớm khi cả bốn người bấm **Sẵn sàng**. Bot tự sẵn sàng; người rớt mạng thì cả hội không phải đợi.
2. Có **đoạn minh hoạ** tự chạy lặp lại, 9–14 giây, không tiếng. Nhân vật của người xem đóng vai chính.
3. Có đúng **3 bước**, mỗi bước một ý, tối đa hai câu ngắn. Bước đang diễn trong đoạn minh hoạ thì sáng vàng.
4. Có dòng **chơi bằng gì** (bàn phím, chuột hay chạm), rồi tới từng **nút** và việc nó làm. Nút được bấm trong đoạn minh hoạ thì sáng viền bạc hà cùng lúc. Bảng này hiện lại lúc đếm ngược 3 giây, và trong lúc chơi nút hoặc dòng nhắc vẫn ghi rõ phím.
   Quy ước chung: W A S D để di chuyển, **J là nút chính**, Space chỉ để lướt hoặc nhảy, chuột để chọn kèm phím số. Trên điện thoại, nút đỏ là nút chính, nút xanh là lướt hoặc nhảy, nút nào cũng có chữ.
5. Mục tiêu viết một câu, nói rõ **làm gì thì thắng**. Không dùng từ kỹ thuật, không dồn số.

## Thêm trò mới

- Lời viết: khai báo `goal`, `steps`, `note` trong `MG` (`packages/shared/src/constants.ts`).
- Đoạn minh hoạ: thêm kịch bản trong `SCRIPTS` (`apps/client/src/game/demo.ts`). Luật và hình là của trò thật, chỉ cần viết ai làm gì ở giây nào.
- Nút bấm: thêm vào `howto` (`apps/client/src/ui/howto.tsx`); trò bấm thẳng vào cảnh thì thêm dòng nhắc trong `liveHint`.
- Bảng luật phải nằm trọn trong màn hình thấp nhất hay gặp: 844×330, 740×320, 390×664, 360×560 (đã trừ thanh trình duyệt).

Thiếu một trong ba phần thì `yarn typecheck` báo lỗi.

## Trò chia phe

- Khai báo trong `SIDES` (config.ts): `solo` một người đấu cả bọn, `pairs` hai đội hai người. `PLAYERS` là số người chơi được.
- Vai được chia trước khi đọc luật (`roles.ts`). Ai ít làm vai đơn nhất thì tới lượt; ba cách ghép cặp dùng hết mới lặp.
- Bảng luật có thêm dòng nói rõ mình ở phe nào (`ROLE_TEXT`, `SIDE_NAMES`).
- Thưởng: đồng đội cùng hạng và chia đều phần thưởng của các vị trí. Không có vật phẩm thưởng thêm.
- Mười trò đầu của trận bàn cờ có bốn trò chia phe, không đứng cạnh nhau; các chế độ ngắn tối đa một. Muốn chơi toàn trò chia phe thì chọn Đêm hội đồng đội.
- Đoạn minh hoạ của trò một đấu ba dùng `roles: one`, hai đấu hai dùng `roles: two`: người xem luôn diễn đúng vai mình sắp chơi, bạn cùng đội cũng là người thật.
- Dữ liệu bí mật phải bỏ khỏi `view(id)` của người không được biết, không gửi rồi che bằng giao diện. Test trong `team.test.ts` kiểm tra việc này cho từng trò.
