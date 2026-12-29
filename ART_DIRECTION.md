# ART DIRECTION – Party After Death

Phong cách này đã được duyệt ngày 28/12/2026 trên bản mẫu Cướp Gà.

Ảnh chuẩn: `docs/anh-mau.png` (ảnh bìa trong tài liệu thiết kế). Mọi hình mới phải đặt cạnh ảnh này để so trước khi đưa vào game.
Hiển thị bằng Three.js, nhưng **mọi thứ là tranh 2D**. Không dùng model 3D, không ánh sáng 3D.

## 1. Đọc ảnh mẫu

| Mục | Ảnh mẫu làm gì | Quy chuẩn cho game |
|---|---|---|
| Đường nét | Viền ngoài tím đen rất dày, dày hơn ở phía dưới. Nét trong mảnh hơn, thuôn hai đầu | Nhân vật cao 215 đơn vị: viền ngoài 13, thêm 3 ở cạnh dưới; viền trong 8; nếp gấp là nét thuôn 5–7 |
| Hình khối | Tròn, mập, ít góc. Chỉ nhọn ở tai, sừng, đuôi, răng nanh | Vẽ bằng đường cong qua điểm; chỉ đánh dấu góc nhọn ở chi tiết nhận diện |
| Tỷ lệ | Đầu chiếm hơn nửa người, tay ngắn, bàn tay tròn 2–3 ngón | Khoảng 2 đầu. Bàn tay là khối tròn với hai nếp ngón |
| Biểu cảm | Mắt lồi, con ngươi bé tí khi hoảng; mắt cười là nét cọ xơ đuôi; miệng rất to | 8 mặt: thường, chạy, hoảng, cười, gắng sức, đau, choáng, khóc. Miệng cười rộng gần nửa mặt |
| Đổ bóng | 1 màu nền + 1 mảng bóng cạnh cứng ở dưới phải + 1 vệt sáng mảnh trên trái | Bóng lệch (+9, +12), sáng lệch (−3, −4). Không gradient trong nhân vật |
| Màu | Nhân vật rực, nền tím đục. Cam là đèn, xanh bạc hà là hồn | Bảng màu mục 2. Nền phủ thêm 26% tím để lùi lại |
| Phối cảnh | Nhìn 3/4 từ trên | Sân nén chiều sâu còn 62%. Nhân vật luôn quay 3/4 về phía người xem, lật trái/phải |
| Chất liệu | Vân giấy rất nhẹ | Nhiễu 3% trên nhân vật, 5% trên nền |

## 2. Bảng màu

| Vai trò | Mã |
|---|---|
| Viền mực | `#1C1124` |
| Tím đậm / tím nền | `#432358` / `#8544A3` |
| Cam đèn lồng | `#FF751E` |
| Vàng | `#FFC537` |
| Đỏ quỷ | `#F74431` |
| Bạc hà | `#65EDBE` |
| Kem | `#FFF0DA` |

Màu lấy thẳng từ ảnh mẫu cho nhân vật (nền / bóng): Boo `#FFF7EF` / `#DCC2E4`, mũ `#FFBE1E` / `#EE9A12`; Mochi `#C75CCB` / `#9C36B4`; Bones `#FFE6B4` / `#E7B98F`; Devil `#FB4632` / `#CF2530`; Gà `#FFC72E` / `#F0A020`; Đá lát `#A67BAE` / `#6B4179`.

## 3. Nhân vật

| Nhân vật | Bóng dáng phải nhận ra ở 64 px | Không được đổi |
|---|---|---|
| Boo | Vòm mũ bảo hiểm, vạt áo lượn sóng | Mũ vàng sọc kem, hai lỗ thông gió |
| Mochi | Khối thạch bầu, đuôi cuộn | Vệt sáng trên trán, má hồng |
| Bones | Sọ rất to, thân bé xíu | Hốc mắt đen, răng cửa hô, giọt mồ hôi |
| Devil | Hai sừng, tai nhọn to, đuôi mũi tên | Răng nanh, má cam |

Bốn nhân vật dùng chung một bộ động tác (`tools/art/frames.js`). Cùng chỉ số, chỉ khác hình.

## 4. Chuyển động

- Co giãn quanh chân: đứng thở 3%, chạy 4–5%, trúng đòn bật lò xo.
- Lướt: người đổ 0,62 và kéo dài 13%, kèm vệt tốc độ và khói.
- Trúng đòn: chớp kem, khựng 0,07 giây, tia va chạm 4 khung, rồi choáng với sao quay.
- Hiệu ứng ít khung, tắt nhanh. Không hào quang, không hạt li ti.

## 5. Bối cảnh

Sân chơi để trống ở giữa. Chi tiết dồn ra viền và bờ phía sau. Viền của nền màu `#2A1539`, mảnh hơn nhân vật.
Từ vựng: đèn lồng, mái ngói cong, cầu đá, sông tím, lửa bạc hà, đồng tiền lỗ vuông, ma bán hàng đội nón.

## 6. Giao diện

- Chữ tiêu đề Grandstander 900, chữ thường Baloo 2 (600, 800). Cả hai đủ dấu tiếng Việt. Đã thử và loại Coiny vì chữ "v" trông như "u".
- Bảng là quầy chợ: mái bạt sọc cam kem, biển gỗ đỏ, thân giấy kem.
- Nút: viền 4 px, góc bo lệch nhau, bóng cứng phía dưới, lún khi nhấn. Không kính mờ, không bóng nhòe.
- Mọi biểu tượng vẽ bằng cùng bộ cọ. Không dùng emoji.

## 7. Màn đợi tải và chuyển màn

- Cùng một cảnh: phố đêm chạy ngang vô tận (`tools/art/pho.js`), cả hội chồng lên một chiếc tuk-tuk (`caHoi` trong `tro.js`).
- Đợi tải: xe chạy tại chỗ, bên dưới là tấm giấy kem có thanh tiến độ cam và một mẹo chơi. Tải xong thì cả màn trượt lên.
- Chuyển màn: khói kem viền mực tràn từ phải sang, biển gỗ đỏ treo dây đung đưa ghi tên cảnh kế tiếp, rồi khói cuốn đi. Kéo vào 0,32 giây, kéo ra 0,42 giây.
- Chỉ dùng khi đổi hẳn cảnh (bàn cờ, minigame, bục trao giải). Đổi giai đoạn trong cùng một cảnh thì không che màn hình.
- Máy bật "giảm chuyển động" thì đổi cảnh thẳng.

## 8. Thêm hình mới

**Cách 1, vẽ bằng bộ cọ:** thêm hàm vào `tools/art/`, khai báo khung trong `frames.js`, chạy `node tools/art/bake.mjs`.

**Cách 2, dùng ảnh AI tạo:** luôn đính kèm `docs/anh-mau.png` và đặt đoạn này trước mô tả:

> Use the attached image as the primary visual style reference. Match its distinctive hand-drawn 2D cartoon art direction, bold dark purple ink outlines with variable line weight, rounded chunky shapes, exaggerated comedic expressions, adorable supernatural characters, vibrant saturated colors, simple two-tone cel shading, subtle paper grain texture, warm orange lantern lighting, cool purple environments, mint-green ghost flames and playful Asian folklore aesthetic. Charming, mischievous, energetic, cute and slightly spooky. Strong silhouettes, simplified details, excellent readability at small mobile game sizes. Maintain the same visual language, proportions, line quality, color harmony and rendering technique as the reference image. Original game artwork. Production-ready 2D game asset. Avoid realistic 3D, glossy plastic surfaces, complex shading, photorealism, excessive gradients, generic vector graphics, visual clutter, excessive glow and realistic horror. Subject: [MÔ TẢ ASSET]

Nền trong suốt hoặc một màu phẳng, nhân vật nhìn 3/4 sang phải, chân chạm cùng một đường.

## 9. Kiểm trước khi nhận hình

1. Thu còn 64 px vẫn biết là ai.
2. Chuyển đen trắng vẫn tách khỏi nền.
3. Đặt cạnh ảnh mẫu thấy cùng một tay vẽ.
4. Không quá ba cấp màu mỗi mảng.

## Bàn cờ 3D (từ bản 0.8)

Kiểu sách dựng hình: mặt đất là tranh vẽ tay trải lên mặt phẳng 3D (`tools/art/banco.js`), thành đường là viền xếp chồng, còn nhân vật, nhà, cúp là hình phẳng dựng đứng quay về máy quay (`tools/art/doi4.js`). Không dùng khối 3D, không đổ bóng kiểu nhựa.
Thêm một ngôi nhà: vẽ trong `doi4.js`, khai báo ở `frames.js`, đặt chỗ trong `DECO` của `game/scenes/board.ts`, thêm đảo dưới chân ở `LANDS` của `banco.js`.
