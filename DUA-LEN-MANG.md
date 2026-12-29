# Đưa Party After Death lên mạng (tài liệu giao cho agent)

Việc cần làm: đẩy mã trong thư mục này lên GitHub, tạo dịch vụ trên Render, kiểm tra bản thật, rồi báo lại link cho người dùng. Mã game đã xong và đã kiểm tra, **không cần sửa logic game**.

## Thông tin

| Mục | Giá trị |
|---|---|
| Thư mục trên máy | `C:\Users\lam.dangngoc\Desktop\project\party-after-death` |
| Kho GitHub | https://github.com/zizizi199/party-after-death (công khai, nhánh `main`) |
| Nơi chạy | Render, gói miễn phí, vùng Singapore, tài khoản đang chạy `abyss-reaper` |
| Số dịch vụ | Một Web Service `party-after-death`, phục vụ cả trang web lẫn WebSocket của phòng chơi |
| Cơ sở dữ liệu, khóa bí mật | Không có |
| Node | 22 trở lên, cài thư viện bằng yarn (có `yarn.lock`) |

Khác với Abyss Reaper: không có Neon, không có Cloudflare Workers, không có Static Site riêng. Một dịch vụ là đủ vì máy chủ Colyseus tự phục vụ bản dựng ở `apps/client/dist`.

## Bước 1: Đẩy mã

Thư mục đã có `.git`, nhánh `main`, remote `origin`. Commit bản 0.7 nằm ngay sau commit `Initial commit` (`fbd215d`) có sẵn trên GitHub nên đẩy thẳng được.

```powershell
cd C:\Users\lam.dangngoc\Desktop\project\party-after-death
git status
git log --oneline -3
git push -u origin main
```

- `git status` phải sạch. Nếu có file đổi ngoài dự kiến, hỏi người dùng trước khi commit.
- Git đòi đăng nhập thì để người dùng tự đăng nhập tài khoản `zizizi199`.
- **Không dùng `--force`.** Nếu bị từ chối vì GitHub có commit mới, chạy `git pull --rebase origin main` rồi đẩy lại.
- Có thể thay cả bước này bằng cách bấm đúp `DAY-LEN-MANG.bat`.

Xong khi trang kho trên GitHub có `render.yaml`, `apps/`, `packages/`.

## Bước 2: Tạo dịch vụ trên Render

1. Mở https://dashboard.render.com/blueprint/new?repo=https://github.com/zizizi199/party-after-death (hoặc New → Blueprint → chọn kho).
2. Đặt tên Blueprint là `party-after-death`, nhánh `main`.
3. Render đọc `render.yaml` và chỉ liệt kê **một** dịch vụ, gói Free. Không phải điền biến nào.
4. Bấm nút tạo (Deploy Blueprint hoặc Apply) và chờ trạng thái Live.

Nếu không thấy kho trong danh sách: bấm Configure account và cho Render quyền xem kho này. Không đụng tới hai dịch vụ `abyss-reaper` và `abyss-reaper-api`.

Không dùng được Blueprint thì tạo Web Service bằng tay với đúng các giá trị sau:

| Ô | Giá trị |
|---|---|
| Runtime | Node |
| Region | Singapore |
| Instance type | Free |
| Build command | `yarn install --frozen-lockfile --production=false && yarn build` |
| Start command | `yarn start` |
| Health check path | `/khoe` |
| Biến môi trường | `NODE_VERSION=22`, `NODE_ENV=production` |

Không đặt biến `PORT` (Render tự cấp) và không đặt `VITE_SERVER_URL` (trang tự nối về chính địa chỉ của nó).

## Bước 3: Kiểm tra bản thật

Lấy địa chỉ trên trang dịch vụ. Dự kiến là `https://party-after-death.onrender.com`; nếu tên đã có người dùng, Render thêm đuôi vào. Không cần sửa mã khi địa chỉ khác, vì trong mã không ghi cứng địa chỉ nào.

1. `https://<địa chỉ>/khoe` trả về `{"ok":true}`.
2. Mở trang chủ, thấy ảnh bìa và ô nhập tên, console không có lỗi đỏ.
3. Nhập tên, bấm **Tạo phòng**, thấy mã phòng và mã QR.
4. Mở link mời (dạng `https://<địa chỉ>/?phong=MÃ`) ở cửa sổ ẩn danh hoặc điện thoại, bấm **Vào phòng**. Hai bên phải thấy nhau.
5. Người thứ hai bấm **Sẵn sàng**, chủ phòng bật bot cho đủ 4 người rồi bấm **Bắt đầu**. Chơi hết ít nhất một minigame, điểm hai máy phải giống nhau.
6. Đang chơi, tải lại trang ở một máy: phải vào lại đúng ghế cũ.

## Báo lại cho người dùng

- Link game.
- Kết quả từng mục ở bước 3, mục nào chưa thử thì ghi rõ.
- Lỗi gặp phải và đã xử lý thế nào.

## Khi gặp lỗi

| Hiện tượng | Nguyên nhân thường gặp |
|---|---|
| Build báo không thấy `vite` hoặc `typescript` | Thiếu `--production=false` trong lệnh dựng, vì `NODE_ENV=production` khiến yarn bỏ qua thư viện dựng |
| Trang chủ báo lỗi Not Found nhưng `/khoe` vẫn chạy | Bước `yarn build` chưa chạy nên không có `apps/client/dist` |
| Render báo không tìm thấy cổng | Có ai đó đã đặt cứng `PORT`, hãy xoá biến đó |
| Tạo phòng lâu khoảng một phút | Máy chủ miễn phí đang ngủ, đợi rồi thử lại |
| Vào phòng báo không có phòng | Máy chủ vừa khởi động lại; phòng chỉ nằm trong bộ nhớ nên mất, tạo phòng mới |

## Giới hạn cần nhớ

- Gói miễn phí ngủ sau 15 phút không có ai vào hay gửi tin. Đang chơi thì không ngủ.
- Mỗi lần đẩy mã làm dịch vụ khởi động lại và ngắt phòng đang chơi.
- Phòng nằm trong bộ nhớ của một tiến trình, nên giữ đúng **một** máy, không bật tự nhân bản.

## Không được làm

- Không sửa luật chơi, hình ảnh, `render.yaml` hay thư viện khi chưa hỏi người dùng.
- Không đưa lên thư mục `_to_delete/`, `node_modules/`, `dist/`, tệp `.env*` (đã có trong `.gitignore`).
- Không nâng gói trả phí, không thêm thẻ thanh toán.
