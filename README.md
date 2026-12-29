# Party After Death – Hội Bạn Âm Phủ

Party game trên trình duyệt cho 2–4 người: lần lượt đổ xúc xắc đi quanh Chợ Đêm 3D, gom xu, phá nhau bằng vật phẩm. Đi hết một lượt thì vào một minigame. Ai mua đủ 3 cúp trước thì được sống lại.

Bản 0.8 chơi được trọn trận, online hoặc với bot. Bốn kiểu chơi: **Trận đầy đủ**, **Chỉ minigame** (năm trò liên tiếp), **Đêm hội đồng đội** (năm trò chia phe, đủ 4 người), hoặc **một trò** tự chọn.

## Luật bàn cờ

- Mở trận: máy quay lia khắp bản đồ, cả hội đổ xúc xắc để chọn thứ tự đi, giữ nguyên cả trận.
- Tới lượt: dùng tối đa một vật phẩm, đổ một viên xúc xắc, đi hết số bước. Tới ngã rẽ thì tự chọn đường.
- Cúp giá 20 xu. Tới hoặc đi ngang chỗ cúp mà đủ xu thì mua luôn, cúp khác mọc ở chỗ cách mọi người.
- Đủ 3 cúp là thắng ngay, không giới hạn số vòng. Hạng 2–4 xếp theo cúp, rồi xu, rồi số trò thắng.
- Trò không lặp cho tới khi chơi hết sạch các trò hợp số người.
- Mọi con số nằm ở `RULES`, `ITEMS`, `CELLS` trong `packages/shared/src/constants.ts`.

| Minigame | Trạng thái |
|---|---|
| Tranh Đò Đầu Thai, Phanh Gấp Cầu Nại Hà, Mâm Cỗ Báo Thủ, Mưa Quan Tài, Cướp Gà, Ảnh Thờ Tập Thể, Ma Giả, Ai Chưa Trả Tiền | Chơi được |
| Một đấu cả bọn: Trốn Diêm Vương (3–4 người), Ai Nuốt Ngọc, Lẩu Ma Biết Chạy, Đừng Đánh Thức Cụ, Quạt Bay Chợ Ma, Đấu Giá Kiếp Sau (đúng 4 người) | Chơi được |
| Hai đấu hai (đúng 4 người): Grab Âm Phủ, Kiệu Cưới Chạy Trốn, Truy Nã Nhầm Ma, Bếp Âm Dương, Đá Cầu Qua Mộ, Đóng Dấu Giành Đất | Chơi được |
| Đứng Đúng Màu, Chọn Quan Tài | Đã rút khỏi vòng bốc thăm, luật cũ giữ ở `minigames/old` |

## Chạy

Cần Node.js 22 trở lên.

```bash
yarn            # hoặc npm install, hoặc trên Windows bấm đúp CHOI-GAME.bat
yarn dev        # giao diện http://localhost:5211, máy chủ cổng 2567
```

Chơi với bạn bè cùng Wi-Fi: `yarn build` rồi `yarn start`, mở địa chỉ "cùng Wi-Fi" in ra trên màn hình.

| Lệnh | Việc |
|---|---|
| `yarn test` | 175 test luật chơi, gồm mọi ví dụ của hai bộ minigame 01–10 và 11–20 |
| `yarn typecheck` | Kiểm tra kiểu cả ba gói |
| `yarn sim` | 200 trận bot tự chơi để đo cân bằng (`yarn sim 100 3`: 100 trận, 3 người) |
| `LAG=80 yarn start` | Giả lập mạng chậm (PowerShell: `$env:LAG=80; yarn start`) |

## Đưa lên mạng

Kho mã trên GitHub, chạy trên Render. `render.yaml` tạo một Web Service chạy cả trang web lẫn máy chủ phòng, dùng chung một link HTTPS. Không cần cơ sở dữ liệu.

- **Cập nhật:** commit rồi bấm đúp `DAY-LEN-MANG.bat`, Render tự dựng lại. Phòng đang chơi sẽ bị ngắt, nên đẩy lúc không ai chơi.
- **Làm lần đầu hoặc dựng lại:** xem `DUA-LEN-MANG.md`.
- **Gói miễn phí:** không ai vào trong 15 phút thì máy chủ ngủ, lần mở kế tiếp đợi khoảng một phút. Đang chơi thì không ngủ.

## Cấu trúc

```
packages/shared   Luật chơi thuần, không dính mạng hay hình. Máy chủ và chế độ bot chạy cùng một bộ luật
  constants.ts      mọi số cân bằng (số tài liệu chưa cho được ghi "(tự đặt)")
  board.ts          vòng 32 ô    trip.ts  tiền, cúp, vật phẩm, đường đi    match.ts  lượt và các giai đoạn trận
  social.ts         bot quậy lại; chat, biểu cảm, nhảy khai báo ở protocol.ts
  minigames/        mỗi trò một lớp
apps/server       Colyseus: phòng, mã mời, giữ ghế khi mất mạng
apps/client       React (giao diện) + Three.js (hiển thị tranh 2D)
  game/stage.ts     cảnh sân, nhân vật, máy quay
  game/ground.ts    mặt đất 3D và máy quay phối cảnh của bàn cờ; nhân vật, nhà cửa là hình dựng đứng
  game/scenes/      bàn cờ và từng minigame, mỗi trò một file
  net/              local.ts (bot), online.ts, smooth.ts (nội suy, đoán trước chuyển động)
  game/demo.ts      đoạn minh hoạ luật của từng trò, quy chuẩn ở docs/huong-dan-minigame.md
  present.ts        thứ tự chuyển màn    ui/  toàn bộ giao diện
tools/art         Bộ cọ vẽ toàn bộ hình, xem ART_DIRECTION.md
```

Vẽ lại hình: `npm i -D playwright && npx playwright install chromium && node tools/art/bake.mjs`.

## Khác với tài liệu thiết kế

- Three.js thay Phaser.
- Túi đồ trống lúc đầu trận.
- Luật bàn cờ thay hẳn từ bản 0.8 theo yêu cầu 29/12/2026: bỏ máu, điểm hồi sinh, vé đi ké và chọn bí mật cùng lúc.
- Chỉ Minigame: hòa thì đồng hạng, không đấu lại.
- Bốn nhân vật Boo, Mochi, Bones, Devil thay cho một Boo bốn màu.
- Trận đầy đủ chơi tới khi có người đủ 3 cúp trên vòng 32 ô (tài liệu: 5 vòng, 20 ô). Mười trò đầu xen kẽ bốn trò chia phe.
- Đọc luật tối đa 60 giây.
- Mưa Quan Tài: mỗi đợt có 1–2 quan tài nhắm vào chỗ người đang đứng, chia đều cho cả hội.
- Quạt Bay Chợ Ma: ba chủ quán giữ 21 món là thắng, thay vì 23.
- Bộ 11–20 mất mạng quá 2 giây thì dừng cả phòng để đợi, tổng tối đa 12 giây mỗi trò, quá giờ thì bỏ trò và không ai được thưởng.
- Có thêm bot tập luyện và nút "Thêm bot vào chỗ trống".

## Xem nhanh khi sửa

Mở `http://localhost:5211/?seed=11` để lặp lại đúng một trận với bot. Trong bảng điều khiển trình duyệt, `app.get().session.engine` là trận đang chạy; gán `t = dur` để qua giai đoạn hiện tại.
