# Hội Bạn Âm Phủ · 10 minigame cho bản web

**Bản giao cho lập trình viên · v0.1**  
Mục tiêu là phòng riêng 2–4 người, cùng chơi trên PC, Safari iPhone và Chrome Android bằng đường dẫn mời. Tài liệu mô tả logic và dữ liệu khởi đầu để thử với người thật. Thời gian, điểm và vùng va chạm đều có thể cân chỉnh sau playtest. Bản này chưa bao gồm game chạy trên trình duyệt.

## Lệnh giao việc cho agent

> Hãy đọc toàn bộ tài liệu, xem ảnh trong art/reference.png và kiểm tra kiến trúc dự án hiện tại. Triển khai từng trò theo thứ tự ưu tiên bên dưới. Giữ luồng phòng, bàn cờ, tài khoản khách và giao diện hiện có. Đặt cấu hình dùng chung ở một nơi. Máy chủ quản lý luật, thời gian, quyền điều khiển và kết quả. Client chịu trách nhiệm hiển thị, phản hồi tức thời và điều khiển. Không gửi bí mật của đối thủ tới client. Trước khi nối vào vòng bàn cờ, tạo cách mở riêng từng trò trong môi trường dev, dùng dữ liệu test cố định và thử 2–4 tab. Mỗi trò chỉ hoàn tất khi đã đối chiếu điểm với ví dụ, chạy test tự động, thử thao tác cảm ứng và xác minh toàn bộ người chơi nhận cùng kết quả. Báo rõ phần đã chạy thật và phần chưa kiểm thử. Không thay đổi luật của trò khác để làm test qua.

## Cách sử dụng gói

- `minigames.json` chứa danh sách trò, phạm vi người chơi, cấu hình, hướng dẫn và ca kiểm thử. Nạp phía máy chủ. Chỉ gửi các trường công khai cần cho màn hiện tại. Đơn vị thời gian là ms, khoảng cách là đơn vị thế giới.
- `score.mjs` là các hàm chấm điểm tham chiếu thuần JavaScript, đầu vào đã được máy chủ kiểm tra. `cases.json` là ví dụ đầu vào và đầu ra chuẩn. Chạy `node test.mjs` trong thư mục đã giải nén. Không cần cài thư viện ngoài. Những hàm này không mô phỏng toàn bộ vật lý, mạng hay đồ họa.
- `art/ART_DIRECTION.md` và `art/reference.png` giữ nét vẽ hoạt hình viền tím đậm, màu phẳng, biểu cảm phóng đại. Trong gói này, giao nhiệm vụ cụ thể theo từng mục thay cho bài vẽ thử trong hướng dẫn mỹ thuật.
- Nếu đã có game TypeScript, tái sử dụng room server, bộ nhận input và scene hiện có. Nếu làm mới, có thể dùng Phaser cho sân chơi, React cho phòng chờ và Colyseus cho phòng mạng. Tách luật thuần khỏi engine để kiểm tra được trên Node.

## Chọn trò theo phòng

| Mã | Trò | ID | Người | Giây | Trải nghiệm |
|---|---|---|---|---|---|
| 01 | Tranh Đò Đầu Thai | `ferry` | 2,3,4 | 35 | Đọc tâm lý |
| 02 | Phanh Gấp Cầu Nại Hà | `brake` | 2,3,4 | 30 | Căn quán tính |
| 03 | Mâm Cỗ Báo Thủ | `feast` | 2,3,4 | 40 | Đấu trí tập thể |
| 04 | Ma Giả | `odd` | 2,3,4 | 30 | Quan sát |
| 05 | Mưa Quan Tài | `coffin` | 2,3,4 | 45 | Sinh tồn |
| 06 | Cướp Gà | `chicken` | 2,3,4 | 45 | Tranh giành |
| 07 | Ảnh Thờ Tập Thể | `photo` | 2,3,4 | 30 | Nhiệm vụ bí mật |
| 08 | Ai Chưa Trả Tiền? | `noodles` | 2,3,4 | 45 | Trí nhớ |
| 09 | Trốn Diêm Vương | `hide` | 3,4 | 45 | Một đấu cả nhóm |
| 10 | Grab Âm Phủ | `taxi` | 4 | 60 | Đồng đội 2 đấu 2 |

**Đợt 1 · 01–03.** Kiểm tra lựa chọn bí mật, thời gian phanh và phép xoay cả nhóm. Làm chung một giao diện chọn, khóa và lật bài.  
**Đợt 2 · 05–07.** Dùng chung sân, chuyển động, cảm ứng và xử lý tranh chấp. Mưa Quan Tài kiểm tra va chạm, Cướp Gà kiểm tra quyền giữ một vật, Ảnh Thờ kiểm tra ảnh chụp trạng thái chung. Đây là sáu trò tôi ưu tiên cho lần chơi thử đầu tiên.  
**Đợt 3 · 04, 08–10.** Hai trò quan sát dùng chung giao diện đáp án. Hai trò cuối cần phân vai. Với 2 người có 8 trò, 3 người có 9 trò, 4 người có đủ 10.

Một trận bàn cờ 5 vòng dùng 5 trò khác nhau nếu đủ trò hợp lệ. Xáo theo seed riêng máy chủ. Cố gắng chọn tối thiểu một trò vận động, một trò quyết định bí mật và một trò căn thời điểm hoặc quan sát. Mỗi trận chỉ có tối đa một trò phân vai hoặc chia đội. Không lặp cùng nhóm cơ chế liên tiếp nếu còn lựa chọn. Phòng 4 có thể thử chuỗi 01 → 05 → 02 → 10 → 07. Kiểm tra số người trước khi khóa, không thêm bot để ép đủ người. Bản dành cho 5–8 người cần bộ luật và kiểm thử cân bằng riêng.

## Giao thức và vòng đời chung

1. **Chọn và tải.** Chốt danh sách ghế theo playerId bền vững, gán gameInstanceId mới. Sau khi chọn, chờ tải tối đa 10 giây. Nếu thiếu asset, dùng biểu tượng dự phòng có cùng kích thước. Nếu người chơi rời hẳn trước đếm ngược, chọn lại trò đủ người. Dưới 2 người thì quay về phòng.
2. **Tập và đếm ngược.** Hiện câu luật của trò, nút thật và ví dụ chơi thử tại máy, tối đa 8 giây hoặc tất cả sẵn sàng. Tiếp theo đếm 3 giây. Dọn input từ phòng tập. Thời gian trong bảng chỉ tính từ khi bắt đầu lượt thật đến hết pha cuối cùng.
3. **Chạy lượt.** Thứ tự pha là thứ tự trong `phaseOrder`, lấy thời lượng theo tên từ `phasesMs`. Mọi pha dùng khoảng [startAt, endAt). Giữ đủ thời gian lựa chọn kể cả khi tất cả đã bấm. Chỉ trò phanh có ngoại lệ nhận trễ mô tả riêng. Mỗi pha và lượt cấp phaseId riêng. Hết lượt cộng điểm đúng một lần rồi phát kết quả. Không lộ đáp án qua seed đã phát trước đó. Các chỉ số ghế, lượt, vật phẩm và ô bắt đầu từ 0 trong code, từ 1 trên giao diện. Với trò 01, 03, 09 cho phép sửa đến hạn. Trò 02, 04, 08 chỉ nhận lựa chọn hợp lệ đầu tiên.
4. **Trả kết quả.** Phát bảng hạng trong 4 giây rồi chuyển về bàn cờ. Chỉ adapter bàn cờ được cộng linh hồn, ghi theo gameInstanceId một lần kể cả khi retry. Dừng bộ đếm, gỡ listener và hủy sprite tạm khi rời scene. Kết quả phải có thể phát lại khi reconnect.

### Dạng bản tin minh họa

~~~json
{"type":"input","gameInstanceId":"match7-03","phaseId":"2.pick","seq":15,"action":"pick","payload":{"boat":1}}
{"type":"ack","seq":15,"accepted":true,"locked":false}
{"type":"phase","gameInstanceId":"match7-03","phaseId":"2.reveal","serverNow":81000,"startAt":81000,"endAt":83000,"public":{"boats":[0,1,1,2],"delta":[5,3,3,1]}}
{"type":"result","gameInstanceId":"match7-03","groups":[["p2"],["p1","p3"],["p4"]],"scores":{"p1":10,"p2":13,"p3":10,"p4":5},"souls":{"p1":5,"p2":8,"p3":5,"p4":2}}
~~~

- `seq` tăng theo người và gameInstanceId. Ghế lấy từ phiên đã xác thực. Bỏ gói lặp, cũ, sai pha, sai vai, số không hữu hạn, lựa chọn ngoài tập hoặc dữ liệu quá cỡ. Không nhận điểm, tọa độ, người thắng do client gửi. Tin ack và thẻ nhiệm vụ gửi riêng. Dữ liệu public chỉ gồm những gì mọi người được phép biết ở thời điểm phát.
- Giao diện trực tuyến dùng giờ máy chủ ước lượng với mẫu ping khứ hồi, đếm ngược theo mốc, không tự cộng giây trên tab nền. Máy chủ chạy bước 50 ms, phát trạng thái vận động 10–20 lần/giây. Client nội suy người khác, dự đoán di chuyển của mình rồi sửa theo xác nhận. Khi mất focus hoặc pointercancel gửi nhả nút. Input giữ được làm mới mỗi 100 ms, hết hạn sau 250 ms. Các nút đơn chỉ nhận cạnh nhấn xuống.
- Mất kết nối giữ ghế đến hết trò. Người trở lại bằng phiên cũ nhận trạng thái công khai, thẻ riêng còn hiệu lực, seq mới nhất và thời gian còn lại. Mã phòng chỉ dùng để vào phòng. Không khởi động lại đồng hồ. Nếu cả phòng rời thì hủy sau thời gian chờ của hệ thống và bỏ thưởng.
- Với Grab Âm Phủ, sau 2 giây mất mạng, trợ lái thay đúng vai bị thiếu. Lái hướng về làn trạm kế cho tới khi lệch ≤12. Ga giữ khoảng 140 bằng cách tăng khi dưới 140 và nhả khi cao hơn. Trong 180 đơn vị cuối, phanh khi v>50 và ga khi v<30, còn lại nhả. Trợ lái chấp nhận va chạm cọc. Nếu cả đội vắng, dừng xe. Người chơi lấy lại điều khiển từ tick kế sau xác nhận kết nối, xóa lệnh tự động.

### Sân chơi chung cho 05, 06 và 07

Sân 960×640, gốc góc trên trái, x sang phải, y xuống dưới. Co đều để vừa vùng an toàn, chừa chỗ hai bên cho nút ở màn ngang và dưới sân ở màn dọc. Không kéo giãn hình. Bán kính thân 22, chặn biên tại tâm cách tường 22. Các ma xuyên qua nhau trừ khi có hành động húc. Khoảng cách tính tâm tới tâm bằng Euclid. Tốc độ cơ bản 240/giây. Chuẩn hóa vector di chuyển dài tối đa 1, vùng chết cần ảo 0,15. Chỉ trò 06 dùng lướt, đi 96 trong 150 ms theo hướng cuối, hồi 1.800 ms, dừng khi chạm tường hoặc nhận gà.

Điểm xuất phát 2 người ở (160,320),(800,320). Với 3 người dùng (480,40),(238,460),(722,460). Với 4 người dùng (240,140),(720,140),(720,500),(240,500). Nhìn về tâm. Quay thứ tự ghế mỗi lượt. Khi cần phân xử hòa khoảng cách, ưu tiên ghế theo vòng bắt đầu từ (chỉ số lượt tính từ 0 + số lần hòa trước đó) mod số người. Không dùng thứ tự gói đến trong cùng tick để xử lý hai người tranh vật.

Tại mỗi lượt ảnh và khi bắt đầu minigame, đưa người chơi về vị trí xuất phát, bỏ trạng thái đẩy và hồi chiêu cũ. Mỗi tick cập nhật trạng thái và input, tính di chuyển, chốt tác động đồng thời từ cùng ảnh trạng thái, xét hiểm họa, cộng điểm, rồi phát trạng thái. Nếu nhiều cú đẩy trúng cùng người thì cộng vector và kẹp độ dài ở mức một cú. Chặn xuyên tường và khối bằng quét đoạn đường. Trò riêng được ưu tiên khi có quy tắc cụ thể hơn. Mưa Quan Tài chỉ có Húc, Cướp Gà có tay và lướt, Ảnh Thờ có Chen và Nhảy. Nút chạm tối thiểu 48 px CSS, hỗ trợ giữ cần và bấm hành động bằng ngón khác.

### Xếp hạng và thưởng trên bàn cờ

| Số người | Linh hồn theo hạng từ cao xuống |
|---|---|
| 2 | 6, 3 |
| 3 | 7, 5, 3 |
| 4 | 8, 6, 4, 2 |

Nhóm đồng hạng chia đều tổng thưởng của vị trí chiếm dụng rồi làm tròn xuống. Ví dụ 4 người xếp A, B=C, D được 8,5,5,2. Hai đội 2v2 thắng/thua nhận 7/7 và 3/3. Nếu cả bốn đồng hạng mỗi người nhận 5. Giữ quy tắc thưởng phụ của bàn cờ cũ với hạng nhất hoặc cuối duy nhất, bỏ thưởng phụ ở hạng hòa. Điểm thô trong minigame không quy đổi trực tiếp thành tiền. Chế độ chỉ chơi minigame dùng các con số này làm điểm giải và không thay đổi ví.

## 01 · Tranh Đò Đầu Thai

> Chọn thuyền lấy điểm. Quá tải là cả thuyền chìm!

**5 lượt × (pick 5s → reveal 2s) · 35 giây**  
Lệnh trong pha thao tác là `pick {boat: 0|1|2}`.

### Cách chơi

Mỗi bến có ba thuyền. Hiển thị số ghế và điểm ngay trên mũi thuyền, chưa hiện ai lên. Người chơi được đổi ý đến khi hết giờ. Lật đồng thời, cho ma lần lượt nhảy xuống đúng thuyền rồi mới diễn cảnh chìm. Lượt sau dọn sạch cả ba thuyền.

### PC và điện thoại

Chạm thuyền, nhấp chuột hoặc phím 1/2/3 tương ứng vàng, bạc, gỗ. Chỉ người chọn thấy dấu chân của mình. Người không chọn đứng trên bờ, nhận 0.

### Quy tắc máy chủ

Mỗi cặp số trong byPlayers là [sức chứa, điểm mỗi người] theo thứ tự vàng, bạc, gỗ. Phòng 2 dùng [1,5] [1,3] [2,1]. Phòng 3 dùng [1,5] [2,2] [3,1]. Phòng 4 dùng [1,5] [2,3] [4,1]. Khóa cùng lúc, đếm số người từng thuyền rồi mới phát điểm. Dữ liệu lựa chọn lưu riêng trên máy chủ.

### Chấm điểm

Nếu số khách ≤ sức chứa, mỗi người nhận trọn điểm ghi trên thuyền, ngược lại cùng nhận 0. Cộng 5 bến. Điểm bằng nhau chia hạng. Gỗ luôn an toàn để người chơi tự quyết mức rủi ro.

### Hình ảnh và phản hồi

Bến sông, ba chiếc đò khác dáng, biểu tượng ghế, phao và màn nước bắn. Cận cảnh 0,5 giây vào chiếc đò vừa chìm. Giữ kết quả đủ lâu để thấy chính xác ai đi cùng ai.

### Ví dụ đối chiếu

Bốn ma chọn vàng, vàng, bạc, gỗ. Điểm lượt là [0,0,3,1]. Nếu người thứ hai chuyển từ vàng sang bạc trước khi khóa, kết quả thành [5,3,3,1] theo thứ tự mới.

### Kiểm thử bắt buộc

Hai người cùng chọn bạc phải chìm ở phòng 2. Ba người cùng chọn bạc phải chìm ở phòng 4. Gói đổi ý đến đúng hạn khóa bị từ chối. Sau kết nối lại không lộ lựa chọn của bạn.

## 02 · Phanh Gấp Cầu Nại Hà

> Phanh sát mép cầu nhất mà vẫn còn trên cầu!

**3 lượt × (brief 1.5s → run 5s → reveal 3.5s) · 30 giây**  
Lệnh trong pha thao tác là `brake {elapsedMs: integer}`.

### Cách chơi

Ba dốc lần lượt khô, ướt và dính dầu. Lúc giới thiệu, xe ma mẫu trượt một đoạn bằng quãng trượt của lượt đó. Mỗi xe có làn riêng, chạy tự động, không va chạm. Một lần phanh duy nhất. Sau khi chốt, xe trượt chậm dần. Không phanh thì lao xuống nước.

### PC và điện thoại

Chạm bất kỳ vùng chơi hoặc Space ngay lúc muốn phanh. Chốt ở pointerdown hoặc keydown đầu tiên, bỏ phím lặp. Trước khi mở chạy, phải nhả nút cũ. Phản hồi tại máy ngay, hiển thị kết quả chính thức sau khi máy chủ xác nhận.

### Quy tắc máy chủ

Cầu dài 1.000 đơn vị. Xe chạy 200 đơn vị/giây. Chỉ nhận elapsedMs nguyên từ 0 đến 4.999. Lấy t là ms nguyên tính từ lúc chạy theo đồng hồ đã đồng bộ. Máy chủ giới hạn t trong [max(0,thời điểm nhận − 120), thời điểm nhận] theo ms kể từ lúc chạy, chỉ chấp nhận t sau hiệu chỉnh trong [0,5000). Chừa 120 ms đầu reveal nhận gói trễ. Quãng trượt d là 100/200/300. Vị trí dừng x = t/5 + d. Có thể vẽ quãng trượt bằng d × (2u − u²), u chạy từ 0 tới 1 trong 10d ms. Animation không quyết định điểm.

### Chấm điểm

Nếu x ≤ 1.000, điểm lượt là 5x, dùng số nguyên t + 5d để tránh sai số. Nếu vượt, không phanh hoặc không có lệnh hợp lệ, nhận 0. Cộng 3 lượt. Mốc dừng tuyệt đối vẫn an toàn.

### Hình ảnh và phản hồi

Cầu bên hông, mốc vạch, ba mặt đường khác hoa văn, biển báo, xe máy và ma ôm phao. Cùng một tỷ lệ mét cho mọi màn hình. Chỉ hiện khoảng cách chính xác khi dừng.

### Ví dụ đối chiếu

Đường ướt có d = 200. Lệnh đã hiệu chỉnh ở 4.000 ms được 5.000 điểm. 4.001 ms rơi xuống sông. 3.900 ms được 4.900 điểm.

### Kiểm thử bắt buộc

Giữ Space trước đèn xanh không có hiệu lực. Gửi hai lần chỉ tính lần đầu hợp lệ. Nhận ở 4.200 ms nhưng khai 3.000 ms phải sửa thành 4.080 ms. Đường dầu dừng tại 3.500 ms là hoàn hảo.

## 03 · Mâm Cỗ Báo Thủ

> Cả bàn cùng xoay. Món dừng trước mặt bạn là của bạn!

**5 lượt × (pick 5s → reveal 3s) · 40 giây**  
Lệnh trong pha thao tác là `turn {step: -1|0|1}`.

### Cách chơi

Bốn vị trí cố định tính theo chiều kim đồng hồ từ đỉnh. Phòng 2 ngồi đối diện tại ghế 0 và 2. Phòng 3 dùng ghế 0,1,2. Ghế trống vẫn có món. Từng lượt xáo bốn món công khai rồi cho mỗi người bí mật xoay trái, đứng yên hoặc xoay phải một nấc. Ở phòng 2–3 xoay vị trí ghế trống cùng cả sơ đồ ghế thêm 1 nấc mỗi lượt sau lượt đầu.

### PC và điện thoại

Chạm ba nút hoặc phím ←, ↓, →. Trái = −1, đứng yên = 0, phải = +1. Không chọn mặc định 0 khi vẫn kết nối. Luôn đánh dấu ghế mình, giữ chung hướng nhìn cho cả phòng.

### Quy tắc máy chủ

Tạo hoán vị bốn món từ seed của lượt. Tổng lựa chọn là S. Món tại i đến (i+S) mod 4. Người ngồi ghế j nhận món ban đầu tại ((j−S)%4+4)%4. Phát mũi tên từng người và S cùng lúc sau khóa. Mất kết nối cả pha và không có input thì bước xoay bằng 0, điểm cá nhân bằng 0.

### Chấm điểm

Gà +5, bánh chưng +3, chuối +1, canh nguyền −3. Cộng 5 lượt, cho phép tổng âm. Món vào ghế trống bị bỏ. Không trừ ví linh hồn vì điểm âm.

### Hình ảnh và phản hồi

Mâm gỗ, bốn món có hình riêng, mũi tên cam và tím, tên người ngoài mép. Nếu tổng bằng 0 cho mâm rung nhẹ và nhân vật ngơ ngác. Luôn diễn đúng hướng tổng xoay trước khi ăn.

### Ví dụ đối chiếu

Bốn món theo chiều kim đồng hồ là [gà,bánh,chuối,canh]. A,B,C,D bấm [+1,+1,−1,0]. Tổng +1. A ăn canh, điểm cả bàn [−3,5,3,1].

### Kiểm thử bắt buộc

Tổng −1 phải ra [3,1,−3,5]. Tổng +4 trả đúng mâm cũ. Phòng 3 đảm bảo món ở ghế trống không cộng cho ai. Đổi lựa chọn thay thế bước cũ, không cộng dồn.

## 04 · Ma Giả

> Chỉ ra con ma có một chi tiết khác biệt!

**6 lượt × (show 3.5s → reveal 1.5s) · 30 giây**  
Lệnh trong pha thao tác là `answer {index: integer}`.

### Cách chơi

Mở cửa cho thấy các ma cùng mẫu. Chỉ một ma khác về hình dáng. Khi cửa đóng vẫn được chọn theo trí nhớ đến hết 3,5 giây. Khóa lần chạm đầu. Mỗi lượt mới thay cả đặc điểm lẫn vị trí.

### PC và điện thoại

Chạm cửa hoặc phím 1 đến 6 theo thứ tự từ trái sang phải, trên xuống dưới. Ba cửa một hàng, bốn cửa 2×2, sáu cửa 3×2. Khóa vị trí kể cả khi màn hình xoay. Không cho chọn ô trống.

### Quy tắc máy chủ

Lần lượt 3,3,4,4,6,6 cửa. Thời gian lộ là 3.200, 2.800, 2.400, 2.000, 1.700, 1.400 ms. Trộn 6 đặc điểm không lặp gồm đuôi kép, mũ ngược, răng nanh, chân, tai nhọn, tay thừa. Chọn ô khác ngẫu nhiên đều. Gửi danh sách hình cần vẽ, giữ khóa chấm riêng. Các ô còn lại phải cùng tư thế và nhịp hoạt ảnh.

### Chấm điểm

Đúng +1, sai hoặc bỏ qua 0, cộng 6 lượt. Người cùng đúng được điểm bằng nhau để tránh ưu thế thiết bị có độ trễ thấp.

### Hình ảnh và phản hồi

Bộ ma trắng cơ bản và sáu lớp phụ kiện thay thế. Khác biệt phải thấy được ở 64 px và khi chuyển sang ảnh xám. Sau khi chốt, khoanh chi tiết khác và cho ma giả bỏ chạy.

### Ví dụ đối chiếu

Ở lượt 3 cửa số 3 có hai đuôi. Máy chủ dùng index 2. Chọn [2,0,2,bỏ] cho điểm [1,0,1,0].

### Kiểm thử bắt buộc

Tự sinh 1.000 bộ phải luôn có đúng một ngoại lệ. Sau khi cửa đóng vẫn nhận câu trả lời trước hạn. Không tính lượt bấm thứ hai hoặc index ngoài danh sách.

## 05 · Mưa Quan Tài

> Né bóng quan tài và húc đối thủ vào vùng rơi!

**1 lượt × (play 45s) · 45 giây**  
Lệnh trong pha thao tác là `move {x,y} + primary {}`.

### Cách chơi

Sân 960×640, giữa sân là lưới 6×4 ô cạnh 160. Trong 0–15, 15–30 và 30–45 giây, mỗi đợt đánh dấu 2/3/4 ô, cách nhau 3/2,5/2 giây. Cảnh báo trước 1,5/1,2/1 giây. Đợt đầu từng giai đoạn xuất hiện ngay đầu giai đoạn. Bỏ đợt nếu sẽ rơi từ giây 45 trở đi.

### PC và điện thoại

Cần ảo hoặc WASD di chuyển. Chạm Húc hoặc Space để đẩy một đối thủ gần nhất trong khoảng 100 theo hướng từ mình tới họ, xa 110, không xuyên tường. Hồi chiêu 2,2 giây khi trúng. Hòa khoảng cách dùng ưu tiên xoay vòng. Nếu trùng tâm dùng hướng cuối.

### Quy tắc máy chủ

Chọn ô khác nhau, loại ô bị chắn hoặc đã cảnh báo. Luôn chừa ít nhất hai ô trống liền cạnh, không đánh dấu toàn bộ đường thoát của một người. Khi rơi, xét tâm người trong hình vuông 132×132 ở tâm ô, tính cả biên. Xử lý đẩy rồi xét rơi. Khối đặc tồn tại 1,8 giây, sau đó bật nắp. Trúng thì biến mất 1,2 giây, hồi ở tâm ô an toàn xa vùng nguy hiểm nhất và miễn nhiễm 1,5 giây. Đẩy người miễn nhiễm ra ngoài khối nếu bị kẹt.

### Chấm điểm

Cộng số tick có mặt trên sân, gồm thời gian miễn nhiễm. Mỗi lần bị đè trừ thêm 40 tick. Không tính các tick đang hồi sinh. Không cộng điểm húc. Tick dính đòn là tick hồi sinh đầu tiên. Khi mất kết nối, nhân vật đứng yên và vẫn chịu hiểm họa, không tích điểm thời gian tới khi quay lại. Nếu bằng nhau ưu tiên ít lần bị đè, sau đó chia hạng.

### Hình ảnh và phản hồi

Bóng tím kẻ chéo co dần, viền cam, quan tài rơi, ma bẹp như tờ giấy. Vùng cảnh báo luôn nằm dưới chân. Vẽ chính xác hình vuông gây sát thương, nhấp nháy khi miễn nhiễm. Húc trúng sát mép tạo biểu cảm há miệng.

### Ví dụ đối chiếu

45 giây ở 20 Hz có 900 tick. Sống trọn được 900. Bị đè một lần và mất đủ 24 tick hồi sinh được 836. Bị đè ở tick cuối được 859.

### Kiểm thử bắt buộc

Hai vùng cùng trúng trong một tick chỉ phạt một lần. Miễn nhiễm chặn húc và sát thương. Không hồi trong khối. Nếu không sinh được vùng rơi hợp lệ thì giảm số ô thay vì ép người chơi chết.

## 06 · Cướp Gà

> Giữ gà lâu nhất. Coi chừng nó kéo bạn chạy!

**1 lượt × (play 45s) · 45 giây**  
Lệnh trong pha thao tác là `move {x,y} + primary {} + dash {}`.

### Cách chơi

Gà vàng ở (480,320). Chưa ai cầm thì chạy tới nhặt. Có người cầm thì những người còn lại tìm cách húc để đoạt gà. Người cầm chạy ở tốc độ 192, có thể ném để phá vòng vây. Từ giây 30, cứ 3 giây gà lại giật dây. Báo hướng 750 ms rồi kéo người đang giữ với tốc độ 320 trong 500 ms, dừng tại biên. Ở các mốc 30, 33, 36, 39 và 42 giây, chọn một trong bốn hướng chính bằng seed máy chủ. Bỏ đợt nếu gà đang tự do. Chuyển chủ thì hủy cảnh báo và cú kéo đang diễn ra.

### PC và điện thoại

Di chuyển bằng WASD hoặc cần ảo. E hoặc nút tay đổi nhãn theo trạng thái Nhặt, Húc, Ném. Space hoặc nút lướt để áp sát. Người đang giữ gà không được lướt. Ném theo hướng đang đi hoặc hướng mặt cuối cùng.

### Quy tắc máy chủ

Mỗi tick sau di chuyển, dùng trạng thái chủ gà đầu pha hành động. Ưu tiên ném hợp lệ, rồi húc, rồi nhặt. Ném thẳng 600 đơn vị/giây trong 400 ms hoặc dừng ở biên. Trong lúc bay gà không thể bị nhặt. Người vừa ném không được nhặt trong 650 ms từ lúc ném. Húc trong 90, hồi 1,1 giây mỗi lần thử. Húc trúng chuyển thẳng quyền giữ. Nhặt trong 62. Chọn người gần nhất, hòa dùng ưu tiên xoay vòng. Chủ mới được bảo vệ 700 ms sau mọi lần nhận gà. Mỗi tick tối đa một chuyển trạng thái. Nhấn đồng thời nút tay và lướt thì ưu tiên tay. Người cầm mất kết nối làm rơi gà ngay, người khác nhặt từ tick kế.

### Chấm điểm

Mỗi tick sau khi giải quyết hành động cộng 1 điểm cho đúng một chủ hiện tại. Gà dưới đất hoặc đang bay không cộng. Tổng điểm cả phòng ≤ 900. Hết giờ ai giữ lâu nhất thắng. Hiển thị thời gian bằng điểm/20, xếp theo điểm nguyên.

### Hình ảnh và phản hồi

Sân chợ thoáng, gà vàng viền đậm, vương miện nhỏ trên đầu chủ, mũi tên hướng kéo, lông bay khi bị húc. Đồng hồ giữ gà của cả nhóm ở trên. Đừng để hiệu ứng che con gà.

### Ví dụ đối chiếu

A cầm 260 tick, B 320, C 200, D 60, gà tự do 60 tick. B thắng với 16 giây dù D là người cầm cuối.

### Kiểm thử bắt buộc

Hai người húc cùng lúc chỉ một người nhận. Húc và ném cùng tick thì ném thắng. Không thể húc lại ngay trong thời gian bảo vệ. Mất mạng không được nhân đôi gà. Chỉ tính tick 0 đến 899.

## 07 · Ảnh Thờ Tập Thể

> Làm đúng nhiệm vụ bí mật khi máy ảnh chớp!

**3 lượt × (read 2s → pose 6.5s → freeze 1.5s) · 30 giây**  
Lệnh trong pha thao tác là `move {x,y} + primary {} + jump {}`.

### Cách chơi

Trong 2 giây đọc thẻ riêng. 6,5 giây chạy vào khung và chen chỗ. Đồng hồ 3–2–1 ở ba giây cuối. Khi hết giờ, khóa tọa độ và tư thế rồi hiển thị ảnh cùng nhiệm vụ vừa lộ trong 1,5 giây. Ba ảnh có thể tải về cuối trận.

### PC và điện thoại

WASD hoặc cần ảo để di chuyển. Space hoặc Nhảy để nhảy tại chỗ 700 ms, hồi 1,5 giây. E hoặc Chen đẩy người gần nhất trong 95 ra xa 95, hồi 1,6 giây. Người đang nhảy miễn bị chen và không thể chen. Cùng lúc nhảy và chen ưu tiên nhảy.

### Quy tắc máy chủ

Chia thẻ không trùng trong một lượt, tránh lặp thẻ của mình ở hai lượt liền. Chỉ gửi thẻ riêng. Luôn có ít nhất một thẻ vị trí. Gà đứng tại (650,350). Dùng tâm chân ở trạng thái chốt sau tick cuối pha pose. Kiểm tra tâm trong khung [160,800] × [100,540], kể cả biên. Chụp bằng dữ liệu cảnh của máy chủ. Không dùng camera thiết bị hoặc chụp màn hình có UI.

### Chấm điểm

Trong khung +1, hoàn thành nhiệm vụ khi trong khung +2. Ngoài khung 0. center cách (480,320) ≤105. chicken cách gà ≤100. left có x ≤400. jump đang trên không. together có ít nhất một bạn khác trong khung cách ≤100. Tối đa 9 điểm sau 3 ảnh. Giữ kín nhiệm vụ đến lúc chụp.

### Hình ảnh và phản hồi

Phông đám mây, máy ảnh phong cách cổ, thẻ minh họa, viền ảnh kem, gà làm đạo cụ. Vùng mục tiêu chỉ hiện trên máy cá nhân. Xuất ảnh kết quả bằng canvas riêng, mặc định giấu tên, người chơi chủ động lưu, không tự đăng.

### Ví dụ đối chiếu

Ma A ở (480,320) nhận center được 3. Ma B ở (810,300) đang nhảy được 0. Ma C trong khung nhưng đứng xa gà với thẻ chicken được 1.

### Kiểm thử bắt buộc

Điểm mép x=800 tính trong, x=801 tính ngoài. Người ở ngoài khung không giúp thẻ together. Hai máy phải nhận cùng poseId và tọa độ ảnh. Hỏng xuất ảnh vẫn trả kết quả bình thường.

## 08 · Ai Chưa Trả Tiền?

> Nhìn khách ăn phở, đợi chủ quán hỏi rồi chỉ đúng người!

**5 lượt × (watch 5s → pick 3s → reveal 1s) · 45 giây**  
Lệnh trong pha thao tác là `answer {guestId: string}`.

### Cách chơi

Khách đến theo thứ tự, ăn, trả tiền và rời đi. Trong mỗi cảnh luôn có một khách quên trả, một người gọi thêm bát, một người lấy chai ớt. Sau khi họ rời đi mới lộ câu hỏi. Người chơi chọn chân dung của khách, không cần nhớ tên.

### PC và điện thoại

Chạm thẻ khách hoặc bấm phím 1–5 theo thứ tự thẻ đang hiện. Chỉ nhận đáp án đầu trong pha pick. Chỉ cần nhìn biểu tượng và hoạt ảnh, không phụ thuộc nghe thoại.

### Quy tắc máy chủ

Trộn 5 loại câu hỏi không lặp. Mỗi lượt chọn 3,3,4,4,5 khách khác nhau. Xáo thứ tự đến và đi độc lập. Từ 0 ms cho khách vào mỗi 300 ms. 1.600 ms có một khách gọi thêm bát, 2.200 ms một khách khác lấy ớt. 2.900 ms tất cả trừ một khách hiện đồng xu đến 3.600 ms. Từ 3.700 ms lần lượt ra mỗi 250 ms. first hỏi ai đến đầu tiên, last hỏi ai đi cuối cùng. Chỉ gửi sự kiện hoạt ảnh khi cần, máy chủ giữ câu hỏi và đáp án trước pha pick.

### Chấm điểm

Trả lời đúng +1. Sai hoặc quá giờ 0. Chấm tối đa 5. Hai người trả lời đúng cùng điểm dù bấm khác thời điểm. Mỗi câu chỉ một đáp án. Thẻ đáp án xáo độc lập với thứ tự vào quán.

### Hình ảnh và phản hồi

Quầy phở, khách ma mũ vàng, quỷ sừng, bí ngô, quạ và bộ xương. Biểu tượng đồng xu có dấu tích, bát thứ hai và chai ớt hiện rõ trên nền tối. Lúc reveal phát lại đúng chi tiết liên quan.

### Ví dụ đối chiếu

Khách mũ vàng, quỷ sừng, quạ vào quán. Chỉ mũ vàng và quạ hiện xu. Câu unpaid có đáp án horn, dù quỷ sừng ngồi ở ghế nào.

### Kiểm thử bắt buộc

Khách cuối ở 4.700 ms phải kịp rời trước 5.000 ms. Mỗi seed tạo đúng một unpaid. Không để lộ câu hỏi trong pha xem. Khi kết nối lại, phát trạng thái hiện tại và thời gian còn lại.

## 09 · Trốn Diêm Vương

> Trốn thật khéo. Ở chung dễ bị Diêm Vương phát hiện!

**5 lượt × (hide 4s → hunt 3s → reveal 2s) · 45 giây**  
Lệnh trong pha thao tác là `hide {spot: 0..5} hoặc hunt {spots: int[]}`.

### Cách chơi

Một người làm Diêm Vương trọn 5 lượt. Hai hoặc ba ma còn lại chơi chung phe. Sáu chỗ gồm quan tài, bàn thờ, giếng, bụi cây, nhà vệ sinh, nồi lẩu. Các ma bí mật chọn chỗ trong 4 giây. Khóa xong, nơi có ít nhất hai ma rung lên. Diêm Vương có 3 giây để soi tối đa hai nơi khác nhau. Mở cửa cùng lúc.

### PC và điện thoại

Ma bấm 1–6 hoặc chạm để đổi chỗ trong pha hide. Diêm Vương chạm tối đa hai vị trí trong pha hunt, bấm lại để bỏ, gửi danh sách thay thế. Không cho chọn trùng, không tự soi bù khi bỏ lượt. Trong lúc chờ, ma có thể xem biểu cảm đồng đội nhưng không thấy vị trí.

### Quy tắc máy chủ

Chọn người ít lần làm Diêm Vương nhất trong phòng, hòa thì theo thứ tự ưu tiên xoay vòng. Không giao vai cho người đang mất kết nối lúc chọn. Máy chủ chỉ phát bit rung từng cửa, không phát số ma. Ma không chọn tính bị bắt, không tạo tiếng rung. Không ai bị loại khỏi lượt sau.

### Chấm điểm

Mỗi ma trốn thoát đóng góp 1 điểm cho đội. Với 3 người cần ít nhất 5 trên 10 cơ hội. Với 4 người cần ít nhất 7 trên 15. Đạt ngưỡng thì đội ma thắng, còn lại Diêm Vương thắng. Chỉ trả hai nhóm hạng, đồng đội chia hạng. Lượt bắt cá nhân chỉ dùng để trao danh hiệu.

### Hình ảnh và phản hồi

Sân khấu 3×2 cửa, kính lúp, vạch rung và biểu tượng tai để chơi khi tắt âm. Nếu lộ hai ma trong nồi lẩu, cho cả hai bật lên với rau trên đầu. Hiện số lần trốn còn cần.

### Ví dụ đối chiếu

B,C cùng chui nồi, D chọn giếng. Nồi rung. A soi nồi và bụi. Chỉ D thoát, đội được 1. Sau 5 lượt nếu có 7 lần thoát thì cả đội thắng.

### Kiểm thử bắt buộc

Phòng 2 không được chọn trò này. Diêm Vương không thể gửi ba ô. Ma không được đổi chỗ sau khi thấy rung. Điểm 6/15 là thua, 7/15 là thắng. Người soi mất mạng cả pha thì không soi ô nào.

## 10 · Grab Âm Phủ

> Một người lái, một người ga phanh. Trả ba khách nhanh nhất!

**1 lượt × (play 60s) · 60 giây**  
Lệnh trong pha thao tác là `steer {dir: -1|0|1} hoặc pedal {value: -1|0|1}`.

### Cách chơi

Hai xe chạy trên hai đường độc lập giống nhau. Mỗi xe đón rồi trả lần lượt 3 khách theo sáu trạm có thứ tự. Tài xế điều hướng, phụ xe điều khiển tốc độ. Mỗi lần trả khách 1 và 2, đổi vai ngay, xóa input cũ và báo bằng hoạt ảnh đổi ghế. Sau lần trả thứ 3 ghi đích.

### PC và điện thoại

Tài xế dùng A/D hoặc hai nút ngang. Phụ xe dùng W để ga, S để phanh hoặc hai nút lớn. 0 là nhả, +1 là phải hoặc ga, −1 là trái hoặc phanh. Nếu bấm cả hai thì lái thẳng hoặc ưu tiên phanh. Chỉ hiện nút của vai hiện tại.

### Quy tắc máy chủ

Ghép bốn ghế đã xáo theo seed thành hai cặp. Xe đầu ở x=240, s=0, v=0. Mỗi tick 0,05 s đổi x theo vận tốc ngang 240, kẹp [40,440]. Cập nhật v với gia tốc +200, nhả −80, phanh −420, kẹp [0,300] rồi s += v×0,05. Trạm [s,làn] là [600,0],[1400,2],[2200,1],[3000,0],[3800,2],[4600,1]. Làn x=80/240/400. Tự đón hoặc trả khi |Δs|≤90, |Δx|≤66 và v≤60. Vượt quá +90 thì kéo về s trạm −120, v=0, choáng 0,8 giây. Cọc cản [950,1],[1750,2],[2550,0],[3350,1],[4150,2] có bán kính va chạm 50, mỗi cọc chỉ phạt một lần mỗi xe, v=0 và choáng 0,8 giây. Choáng khóa cả hai trục. Xử lý va chạm trước trạm.

### Chấm điểm

Cả hai xe cùng chạy đến khi đủ hai xe về hoặc hết giờ. Xe xong sớm đứng yên. Xếp theo số trạm hoàn tất giảm dần, nếu cùng đủ 6 so tick về đích nhỏ hơn. Nếu cùng chưa xong so khoảng cách Euclid bình phương tới trạm kế nhỏ hơn, làm tròn số nguyên. Hòa tuyệt đối chia hạng. Hai đồng đội luôn cùng hạng.

### Hình ảnh và phản hồi

Một camera dọc theo xe mình. Trạm kế có chỉ hướng làn, đồng hồ tốc độ và vùng phanh. Đối thủ chỉ hiện trên thanh tiến độ sáu chấm. Cả hai người thấy chung trạng thái lái và phanh. Va cọc làm khách bay khỏi ghế rồi rơi lại.

### Ví dụ đối chiếu

A đi đủ 6 trạm ở tick 1.083, B ở tick 1.120. A thắng. Nếu A mới qua 5 và B qua 4 thì A thắng dù B sát trạm hơn.

### Kiểm thử bắt buộc

Chỉ đưa trò vào phòng đủ 4 người. Đổi vai sau trạm 2 và 4. Lệnh vai cũ bị loại cả khi gửi chậm. v=60 hợp lệ, v=61 chưa đón. Không tính trùng khi đứng tại trạm. Nếu đồng đội rớt mạng 2 giây, trợ lái theo quy tắc chung.

## Nghiệm thu tích hợp

- Thử cả màn hình ngang 844×390 và dọc 390×844. Bấm hai ngón cùng lúc, xoay màn hình giữa lượt, tắt âm và xem các dấu hiệu quan trọng có còn rõ.
- Thử phòng 2, 3 và 4 ghế, một tab tải lại giữa lượt, đổi mạng, gói lặp, sai vai, lệnh sát hạn, độ trễ khứ hồi 40/120/250 ms. Ghi mức lệch của trò phanh thay vì khẳng định bù trễ tuyệt đối.
- Xem bản tin thực tế từ hai máy trước khi mở bài. Không được suy ra lựa chọn, thẻ nhiệm vụ hoặc đáp án riêng qua trạng thái đồng bộ. Chỉ các tín hiệu công khai như cửa rung mới được hiện.
- Chơi trọn 5 vòng. Mọi client có cùng nhóm hạng, số dư, lượt đang chơi và kết quả sau kết nối lại. Gửi lại kết quả không được cộng ví lần hai.
- Đo số người hiểu luật ngay, thời gian chờ, tỷ lệ hòa và số lần muốn chơi lại theo trò. Cân chỉnh sau khi có dữ liệu. Tệp test chỉ xác nhận các công thức đã ghi, không thay cho thử nhiều thiết bị.

## Điểm cần thống nhất với bản thiết kế cũ

Bộ 10 này là danh sách đề xuất cho đợt phát triển mới. Vẫn giữ bàn cờ và kinh tế cũ. Chọn Quan Tài và Đứng Đúng Màu tạm nằm ngoài nhóm ưu tiên để tránh nhiều trò trùng cơ chế. Cướp Gà giữ thời lượng 45 giây. Mọi tên nhân vật, hình vẽ và màn chơi sử dụng thế giới Hội Bạn Âm Phủ.
