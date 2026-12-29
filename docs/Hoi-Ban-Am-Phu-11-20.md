# Hội Bạn Âm Phủ · 11–20 · Chơi theo đội

**Bản thiết kế cho agent lập trình · 4 người · PC, iOS và Android**  
Bộ này mở rộng danh sách 01–10. Giữ nguyên mười trò trước. Chỉ chọn trò mới khi có đúng bốn người đã kết nối. Các thông số dưới đây là giá trị khởi điểm để thử, chưa phải kết quả đo độ cân bằng.

## Lệnh giao cho agent

> Đọc tài liệu này, cấu hình JSON và art/ART_DIRECTION.md. Quan sát art/reference.png. Kiểm tra mã nguồn hiện tại, tái sử dụng phòng mạng, quản lý ván, input và bộ hiển thị. Thêm 10 trò theo id ổn định vào danh mục, không ghi đè danh sách cũ. Dựng màn hình chọn vai, thông tin riêng của phe và kết quả chung trước. Làm trước 11 và 20, thử một phòng bốn trình duyệt rồi mới nhân rộng. Chạy node test.mjs, tự bổ sung kiểm thử máy chủ và trình duyệt. Chỉ báo hoàn thành trò đã chạy thực tế. Không tạo nhân vật sao chép từ game tham khảo.

## Danh mục

| Mã | Tên | ID | Chế độ | Giây | Kỹ năng |
|---|---|---|---|---|---|
| 11 | Ai Nuốt Ngọc? | `pearl` | 1v3 | 40 | Đánh lạc hướng |
| 12 | Lẩu Ma Biết Chạy | `hotpot` | 1v3 | 45 | Rượt bắt và cứu bạn |
| 13 | Đừng Đánh Thức Cụ | `grandpa` | 1v3 | 40 | Tham lam và phản xạ |
| 14 | Quạt Bay Chợ Ma | `fan` | 1v3 | 40 | Chia vị trí phòng thủ |
| 15 | Đấu Giá Kiếp Sau | `auction` | 1v3 | 40 | Quản lý ngân sách |
| 16 | Kiệu Cưới Chạy Trốn | `palanquin` | 2v2 | 45 | Phối hợp hai đầu |
| 17 | Truy Nã Nhầm Ma | `portrait` | 2v2 | 48 | Truyền tin |
| 18 | Bếp Âm Dương | `kitchen` | 2v2 | 50 | Quản lý hai công đoạn |
| 19 | Đá Cầu Qua Mộ | `shuttle` | 2v2 | 50 | Đối kháng theo nhịp |
| 20 | Đóng Dấu Giành Đất | `seal` | 2v2 | 42 | Chiếm ô chiến thuật |

## Quy định chung

- Tệp minigames-11-20.json giữ cấu trúc và thông số chung của bộ 01–10. Nối hai mảng games sau khi kiểm tra ID. Không gửi cả cấu hình máy chủ, seed hay đáp án cho client. Dùng number để hiển thị, id để lưu và định tuyến. Các chỉ số trong logic tính từ 0. Nút hiển thị tính từ 1.
- Chế độ bàn cờ cũ giữ tối đa một trò chia phe trong năm vòng. Thêm lựa chọn Đêm hội đồng đội để chơi riêng bộ này, năm trò không trùng, xen kẽ 1v3 và 2v2. Khi chơi lại, đảo chế độ mở đầu. Thời lượng bảng chưa tính tối đa 8 giây tập, 3 giây đếm và 4 giây xem kết quả.
- Chọn người ít lượt làm vai đơn nhất, ưu tiên tránh vai đơn của trận liền trước, hòa thì xáo bằng seed riêng. Với hai đội, có ba cách chia bốn ghế. Xáo ba cách, dùng hết mới lặp. Có thể giữ cặp cố định nếu phòng chọn trước. Không ghép lại khi đang chơi.
- Phát thưởng theo bảng bốn ghế 8,6,4,2 của bản gốc. Đồng đội chia đều các vị trí chiếm dụng. 1v3 nếu người đơn thắng thì nhận 8, ba bạn nhận 4 mỗi người. Nếu đội ba thắng, mỗi người nhận 6, người đơn nhận 2. 2v2 thắng nhận 7 mỗi người, thua 3 mỗi người. Hòa cả phòng nhận 5 mỗi người. Tổng luôn bằng 20. Chế độ đồng đội tắt vật phẩm thưởng thêm theo hạng. Khi chơi ngoài bàn cờ, quy đổi thành điểm giải và giữ nguyên ví.
- Máy chủ xử lý ở 20 Hz, mốc [bắt đầu,kết thúc). Pha tính theo phaseOrder và phasesMs, lặp rounds lần. Cùng tick áp dụng lệnh di chuyển trước khi xét va chạm. Mọi lựa chọn được đổi đến hạn trừ giao dịch đã diễn ra như soi, gửi gợi ý và gắp. Khi chuyển pha xóa lệnh giữ cũ. Kiểm tra gameInstanceId, phaseId, số seq tăng dần theo người, quyền theo vai, giới hạn giá trị và thời gian. Tính kết quả đúng một lần mỗi gameInstanceId.
- Trên màn ngang 844×390 hoặc dọc 390×844, giữ nút tối thiểu 48 px CSS. Tín hiệu bằng hình và ký hiệu phải đủ để chơi không mic, không âm thanh. Dùng cảnh hoạt hình 2D viền tím và bảng màu của ảnh mẫu. Sân tự do 960×640, tốc độ ma 240/giây. Đặt nút di chuyển bên trái và thao tác bên phải. Không buộc người chơi đọc đoạn văn khi đang thi.
- Hạn chế dữ liệu riêng tư theo phe. Với 11, 14, 15, 17, 18 và 20, chỉ truyền bản nháp cho đúng người được xem. Không dùng cách gửi mọi thông tin rồi che bằng giao diện. Ví dụ bên dưới là dữ liệu trước khi đóng dấu. Chỉ đồng đội thấy bản xem trước, sau đó tất cả cùng nhận bàn đã chốt.

~~~json
{"type":"input","gameInstanceId":"m8-g2","phaseId":"0.plan","seq":17,"action":"corner","payload":{"x":2,"y":3}}
{"type":"teamPreview","phaseId":"0.plan","pins":[[2,3],[1,2]],"valid":true,"area":4}
{"type":"result","gameInstanceId":"m8-g2","groups":[["p0","p2"],["p1","p3"]],"souls":{"p0":7,"p2":7,"p1":3,"p3":3}}
~~~

## Kết nối lại và công bằng

1. Trước đếm ngược nếu thiếu người, quay về chọn trò phù hợp. Trong trận, nhả phím sau 250 ms không làm mới, duy trì ghế và đồng hồ, giữ lựa chọn đã xác nhận. Không tự chuyển người giữa hai phe.
2. Nếu mất kết nối liên tục 2 giây, tạm dừng cho cả phòng. Mỗi minigame có tổng ngân sách dừng 12 giây. Trong lúc dừng từ chối input, đóng băng tick và hiệu ứng. Khi quay lại bằng phiên cũ, chỉ gửi trạng thái được phép xem, đổi mốc giờ, đếm 2 giây rồi tiếp tục. Nếu hết ngân sách mà vẫn thiếu người thì hủy trò, không trả thưởng, trả nhóm về phòng. Dùng cùng ngân sách cho các lần ngắt tiếp theo. Ghi nhận người rời để phát hiện hành vi cố ý hủy ván. Đây là quy tắc đề xuất riêng cho bộ 11–20.
3. Người vẫn kết nối nhưng không thao tác sẽ đứng yên, không bấm kỹ năng. Áp dụng mặc định trong luật riêng nếu có. Không có lệnh khám thì đoán trượt, không chọn đáp án thì không điểm, không gửi ghim thì dấu không hợp lệ.
4. Với trò có đồng đội, cho bấm một lần để nhắc ý định bằng biểu tượng, giới hạn hai lần mỗi giây. Không để ping tiết lộ thẻ bị giấu. Chặn spam yêu cầu và gói từ vai trước khi đổi vai.

## Thứ tự làm đề xuất

1. **11 và 20** kiểm chứng thông tin bí mật, dữ liệu trong phe và lật kết quả cùng lúc. Hai trò này cần ít mô phỏng vật lý.
2. **13, 15 và 17** dùng lại đồng hồ, nút giữ và thẻ lựa chọn. Ưu tiên thử với nhóm không gọi thoại.
3. **14, 16 và 18** thêm vai trò phụ thuộc nhau, tín hiệu giữa đồng đội và ngắt kết nối giữa lượt.
4. **12 và 19** kiểm thử chuyển động, va chạm và nhịp mạng sau khi đã ổn định phần chia phe. Dùng 12 làm cảnh giới thiệu nếu hiệu ứng cứu bạn đủ rõ.

## 11 · Ai Nuốt Ngọc?

> Ba ma chuyền viên ngọc trong bụng. Thầy bói chỉ được khám một đứa!

**5 lượt × (deal 1s → pass1 2s → pass2 2s → inspect 2s → reveal 1s) · 40 giây**  
Lệnh gợi ý `pass {to:0..2} | scan {seat:0..2} | inspect {seat:0..2}`

**Trải nghiệm**  
Mỗi lượt máy chủ giấu ngọc vào bụng một trong ba ma. Cả đội biết người giữ. Hai nhịp liên tiếp, cả ba đều chỉ vào một người, kể cả chính mình. Chỉ hướng của người giữ ngọc có hiệu lực. Hai người kia diễn động tác giả. Thầy bói nhìn cả ba mũi tên sau từng nhịp rồi đoán ai đang giữ ngọc.

**Thao tác**  
Ma chạm chân dung hoặc bấm 1–3. Thầy bói cũng chọn bằng 1–3. Trong nhịp đầu, có thể dùng một lượt soi bằng cách chọn ghế và bấm nút Mắt hoặc Space. Soi đúng một người, trả lời có/không sau nhịp đầu. Cả ván chỉ soi được hai lần. Cuối nhịp hai mới nhập dự đoán chính thức.

**Luật máy chủ**  
Sau mỗi nhịp, lấy owner mới bằng choices[owner cũ]. Không chuyển dây chuyền trong cùng nhịp. Không bấm là tự chỉ mình. Gửi owner riêng cho phe ma. Thầy bói thấy mũi tên, không nhận owner. Phép soi trừ ngay khi lệnh hợp lệ đầu tiên được nhận. Kết quả soi chỉ hiện cho thầy bói. Mỗi lượt chọn lại người giữ ngọc ngẫu nhiên đều.

**Điểm và thắng thua**  
Thầy bói đúng ít nhất 3 trong 5 lượt thì thắng. Bỏ đoán tính sai. Chơi đủ 5 lượt kể cả khi đã phân thắng bại để thu thập số đo cân bằng.

**Hình ảnh và phản hồi**  
Ba ma bụng tròn đứng thẳng hàng. Khi khám, ma ho ra ngọc hoặc một chiếc dép. Lật lại hai đường chuyền thật trong pha cuối bằng nét vàng. Đồng đội diễn trò bằng nút cười riêng, không bắt buộc dùng mic.

**Tình huống mẫu**  
Ban đầu A giữ. A chỉ B, B chỉ C, C chỉ B. Ngọc sang B. Nhịp sau B chỉ A nên cuối cùng A giữ. Thầy bói khám C thì trượt.

**Kiểm thử**  
Cả ba cùng chỉ C khiến C chắc chắn giữ ngọc. Soi sau khi khóa nhịp đầu bị từ chối. Không gửi đáp án trong dữ liệu replay trước reveal. Nếu thầy thường thắng quá dễ, thử giảm còn một lần soi.

## 12 · Lẩu Ma Biết Chạy

> Đôi đũa bắt ma viên. Đồng đội có thể húc vào đũa để cứu!

**1 lượt × (play 45s) · 45 giây**  
Lệnh gợi ý `aim {x,y} + grab {} | move {x,y} + dash {}`

**Trải nghiệm**  
Một người điều khiển đôi đũa trên nồi lẩu. Ba người là ma viên chạy trong nồi. Đũa kẹp được một viên sẽ đứng yên 1,25 giây trước khi gắp ra bát. Đồng đội lao vào đầu đũa trong khoảng này sẽ giải cứu thành công. Người bị ăn trở lại ngay sau 1,5 giây.

**Thao tác**  
Đũa dùng cần ảo hoặc WASD để di chuyển tâm và Space để kẹp. Ma viên dùng cùng bộ nút để chạy và lướt. Hướng lướt là hướng di chuyển cuối, mặc định hướng về tâm. Không cần ngắm bằng chuột.

**Luật máy chủ**  
Tâm nồi (480,320), giới hạn tâm vật thể trong bán kính 270. Ba ma xuất phát đều trên vòng bán kính 180. Đũa ở giữa, tốc độ 345. Khi kẹp, cố định tâm, báo vùng 88 trong 450 ms. Kẹp ma hợp lệ gần nhất, hòa thì xoay ưu tiên. Ma bị kẹp không di chuyển. Quét cả đoạn lướt 110 trong 200 ms của đồng đội còn tự do, đến cách đầu đũa ≤110 thì cứu. Chỉ xét cứu sau khi kẹp thành công. Hồi lướt 2,2 giây. Đũa hồi 1,1 giây sau khi trượt, bị cứu hoặc ăn. Hồi sinh tại điểm xuất phát xa đũa nhất. Được cứu hoặc hồi sinh thì miễn kẹp 1,4 giây.

**Điểm và thắng thua**  
Đũa ăn ít nhất 5 viên trong 45 giây để thắng. Một ma có thể bị ăn nhiều lần. Cứu đúng tick chuyển sang bát vẫn được ưu tiên. Viên đang kẹp khi hết giờ không tính.

**Hình ảnh và phản hồi**  
Nước lẩu đỏ, ba viên có tai và dấu hiệu riêng. Hiện vùng kẹp thật, thanh cứu giảm dần và đường chỉ tới nạn nhân. Khi hụt, hai đầu đũa bật ngược.

**Tình huống mẫu**  
Đũa đã ăn 4 viên. Bị đồng đội húc cứu ở lần thứ 5 thì vẫn có 4. Gắp trọn thêm một viên mới đạt 5.

**Kiểm thử**  
Hai ma cùng lướt chỉ tạo một sự kiện cứu. Kiểm tra va chạm khi lướt xuyên tâm. Ma vừa thoát không bị kẹp tiếp ngay. Điều chỉnh thời gian cứu trước khi đổi ngưỡng thắng.

## 13 · Đừng Đánh Thức Cụ

> Cụ mở mắt là bỏ tay khỏi đĩa. Càng tham càng dễ mất bánh!

**1 lượt × (play 40s) · 40 giây**  
Lệnh gợi ý `wake {} | steal {down:boolean}`

**Trải nghiệm**  
Cụ ma nằm bên mâm bánh. Ba cháu giữ nút để lén lấy bánh. Cứ đủ hai giây tích lũy sẽ cất được một cái. Nhả tay bảo toàn tiến độ. Cụ có sáu lần mở mắt và nhìn thấy ba cánh tay đang thò ra. Cụ chọn đúng lúc cả nhóm đang tham để bắt quả tang.

**Thao tác**  
Mỗi vai chỉ dùng Space hoặc nút lớn. Cụ bấm để thức. Ma con giữ để lấy, nhả để giả ngủ. Nút phải tự nhả khi mất focus. Không cần bấm liên tục.

**Luật máy chủ**  
Cụ hắng giọng 400 ms, mở mắt 900 ms rồi nghỉ 2,5 giây trước lần tiếp theo. Mỗi lần thức chỉ bắt mỗi ma một lần. Mở mắt mà tay vẫn thò ra hoặc bấm trộm khi cụ đang nhìn thì mất phần tiến độ dở, mất tối đa một bánh đã cất của chính mình và bị khựng 1,5 giây. Không tích khi cụ đang nhìn. Cụ thấy tay, chỉ đội thấy thanh tích dở. Nếu thao tác nhả cùng tick mở mắt, xử lý nhả trước.

**Điểm và thắng thua**  
Đội đủ 34 bánh sau 40 giây thì thắng. Mỗi người có túi riêng, tổng là điểm đội. Túi không bao giờ âm. Chỉ chốt cuối ván vì cụ có thể tịch thu bánh đã cất.

**Hình ảnh và phản hồi**  
Cận cảnh cụ trùm chăn, ba cánh tay kéo dài, lông mày nhướn và biểu tượng chuông trước khi tỉnh. Lúc bị bắt, ma giả vờ lau bàn.

**Tình huống mẫu**  
A có 4 bánh và 1.950 ms dở. Nhả đúng lúc thì giữ nguyên. Nếu bị bắt, A còn 3 bánh và 0 ms dở. Túi cuối [12,10,12] đủ thắng.

**Kiểm thử**  
Một lần thức kéo dài 18 tick không được phạt 18 lần. Không tăng tiến độ lúc choáng. Nếu đội luôn thắng chỉ bằng nhả khi thấy chuông, thử tăng mục tiêu lên 38 hoặc giảm báo trước từng 50 ms.

## 14 · Quạt Bay Chợ Ma

> Một người thổi bay ba quầy. Ba chủ quán chạy sang đỡ hàng cho nhau!

**10 lượt × (aim 1.6s → brace 1.5s → reveal 0.9s) · 40 giây**  
Lệnh gợi ý `gust {power:[int,int,int]} | guard {stall:0..2}`

**Trải nghiệm**  
Chợ có ba quầy trái, giữa, phải. Quỷ Gió chia ba luồng gió thành 3–0–0 hoặc 2–1–0 theo thứ tự bất kỳ. Quỷ thấy vị trí phòng thủ của nhịp trước. Đội chỉ biết quầy nguy hiểm nhất khi gió đã khóa. Mỗi người chạy sang một quầy để đỡ một luồng. Có thể dồn cả ba người vào một quầy.

**Thao tác**  
Quỷ chọn ô chính bằng 1–3, rồi chọn tiếp ô phụ. Chọn cùng ô hai lần để dồn cả ba. Đội bấm 1–3 trong 1,5 giây sau cảnh báo. Mỗi người chỉ dịch được sang quầy kế bên hoặc ở nguyên. Các thay đổi dự kiến của bạn hiện ngay cho đồng đội bằng chân dung mờ.

**Luật máy chủ**  
Ba người bắt đầu mỗi người một quầy. Chỉ chấp nhận mẫu trong settings hoặc hoán vị. Quỷ không chọn thì lấy ngẫu nhiên đều trong 9 mẫu. Máy chủ chỉ phát chỉ số quầy mạnh nhất. Ma không chọn ở nguyên. Khóa đồng thời, đếm người từng quầy và giữ vị trí đó cho lượt sau. Không được nhảy thẳng từ trái sang phải.

**Điểm và thắng thua**  
Số món cứu = tổng min(sức gió, số người đỡ) tại ba quầy. Đội giữ ít nhất 23 trên 30 món thì thắng. Mọi người luôn thấy số món còn cần. Món rơi chỉ dùng để chấm nhịp hiện tại.

**Hình ảnh và phản hồi**  
Biển hàng bánh, đèn lồng, vàng mã. Trước khi gió tới, chỉ cờ quầy chính dựng lên. Sau khi lộ, đồ không ai đỡ bay dính mặt chủ quán.

**Tình huống mẫu**  
Gió [2,0,1], người đỡ [2,1,0] thì cứu 2. Nếu cả ba dồn trái cũng cứu 2 và nhịp sau không ai kịp sang phải.

**Kiểm thử**  
Gió [1,1,1] không hợp lệ. Cấm đổi gió sau khi lộ quầy chính. Bảo đảm không gửi quầy phụ qua hiệu ứng. Nếu phe ba yếu, thử hạ mục tiêu một món.

## 15 · Đấu Giá Kiếp Sau

> Một đại gia đấu ba con ma nghèo. Tiền đã đặt mất luôn dù có thắng hay không!

**5 lượt × (bid 6.5s → reveal 1.5s) · 40 giây**  
Lệnh gợi ý `bid {coins:int}`

**Trải nghiệm**  
Đại gia giữ 18 xu, mỗi ma có 6 xu. Xáo năm món trị giá 1,2,3,4,5 điểm và công khai thứ tự từ đầu. Mọi người cùng đặt giá kín. Ba ma cộng giá lại, nhìn được ý định đồng đội nhưng không chuyển xu cho nhau. Cuối lượt cả hai phe mất toàn bộ số xu đã đặt. Giá cả hai bên được công khai sau khi khóa.

**Thao tác**  
Chạm thanh số nguyên hoặc dùng trái/phải điều chỉnh, có nút 0 và Tất tay. Bản hợp lệ cuối trước hạn được tính. Không bấm đặt 0. Đội chỉ thấy thanh dự kiến của nhau. Ví minigame độc lập với bàn cờ.

**Luật máy chủ**  
Mỗi lượt chỉ trừ tiền một lần. Kiểm tra số nguyên từ 0 tới số dư cá nhân. Để tránh tấn công bằng spam cập nhật đồng đội, chỉ gửi bản dự kiến mới nhất mỗi 100 ms. Hai phe cùng biết tổng xu còn lại của nhau. Nếu cả hai đều hết xu, vẫn chia đều giá trị món còn lại.

**Điểm và thắng thua**  
Giá cao hơn lấy đủ giá trị. Giá bằng nhau kể cả 0–0 thì chia đôi. Máy chủ dùng đơn vị nửa điểm, tổng cố định 30. So sánh hai tổng sau năm món. Bằng nhau là hòa bốn người.

**Hình ảnh và phản hồi**  
Các món gồm dép thần, bát phở, xe máy, sổ đỏ và vé đầu thai. Khi ba ma cùng bấm Tất tay cho món 1 điểm, cả ba nhìn ví rỗng rồi nhìn nhau.

**Tình huống mẫu**  
Món 5 điểm, đại gia đặt 6, đội đặt [1,3,2]. Cả hai được 2,5 điểm và mất 6 xu mỗi bên. Nếu là lượt đầu, ba ví còn [5,3,4].

**Kiểm thử**  
Cấm đặt 7 khi ví có 6. Lệnh lặp không trừ hai lần. Hết xu không được tự vay. Nếu hai bên luôn sao chép nhau dẫn tới hòa, thử giấu giá trị món cuối đến lượt 4 trong phòng thử.

## 16 · Kiệu Cưới Chạy Trốn

> Mỗi người giữ một đầu kiệu. Né cổng và đừng làm cô dâu văng xuống sông!

**1 lượt × (play 45s) · 45 giây**  
Lệnh gợi ý `step {dir:-1|1}`

**Trải nghiệm**  
Hai đội cùng rước dâu trên hai đường giống nhau. Một ma gánh đầu trước, bạn kia gánh đầu sau. Kiệu tự chạy. Mỗi cổng có hai khe xanh, đôi khi lệch nhau. Đầu trước đi qua trước 0,8 giây, nên đồng đội phải đợi đúng nhịp mới rẽ. Cùng lúc lệch nhau quá hai làn thì kiệu nghiêng.

**Thao tác**  
Chạm mũi tên hoặc A/D để dịch một làn. Mỗi lần cách tối thiểu 300 ms. Nút giữ được lặp theo nhịp đó. Hai chấm ma đánh dấu hai đầu trên cùng màn. Vệt bánh xe cho thấy khe dành cho đồng đội. Mỗi đội chỉ xem sân mình, đối thủ hiện thanh điểm.

**Luật máy chủ**  
Bắt đầu hai đầu ở làn 2 trong 5 làn 0–4. Cổng đầu cắt đầu trước ở giây 3, cứ 4,4 giây có thêm một cổng, đầu sau qua muộn 800 ms. Hiện cả cặp mục tiêu trước 2,5 giây, cùng seed hai đội. Sinh vị trí đích cách nhau tối đa 2. Chốt hai đầu theo thời điểm riêng. Nếu chênh lệch vị trí thực >2 liên tục 500 ms trong khoảng từ khi hiện cổng tới lúc đuôi qua, đánh dấu lật, dừng tính cổng ấy, đặt lại hai đầu giữa đường khi cổng kết thúc. Khi ngoài cửa sổ này, chỉ cảnh báo lệch.

**Điểm và thắng thua**  
Mỗi đầu đúng +1, cả hai đúng thưởng thêm 1. Lật được 0 cả cổng. Sau 10 cổng so tổng điểm, tối đa 30. Nếu hòa so số cổng hoàn hảo rồi số lần lật ít hơn.

**Hình ảnh và phản hồi**  
Cô dâu ma bật nắp kiệu hét khi quá nghiêng, hoa giấy bắn ra nếu cả hai đúng. Khi lật, cô dâu bám vào đèn lồng rồi rơi lại kiệu.

**Tình huống mẫu**  
Khe [1,3], đầu trước ở 1 lúc 3,0 giây, đầu sau ở 3 lúc 3,8 giây, không lật thì +3. Đầu trước dịch đi sau khi đã qua vẫn được giữ điểm.

**Kiểm thử**  
Không lấy vị trí hai đầu cùng một tick. Lệch 450 ms rồi trở lại không lật. Lệch đúng 500 ms thì lật. Hai đội phải nhận cùng vị trí khe và tick chốt.

## 17 · Truy Nã Nhầm Ma

> Một người xem mặt nghi phạm. Người kia chỉ có ba manh mối để bắt đúng ma!

**6 lượt × (view 2s → hint 3s → catch 2s → reveal 1s) · 48 giây**  
Lệnh gợi ý `hint {attribute:0..3} | catch {slot:0..5}`

**Trải nghiệm**  
Một người thấy chân dung nghi phạm, người kia thấy sáu ma xếp hàng. Họ chọn manh mối bằng biểu tượng. Người nhìn mẫu chỉ được phát ba trong bốn đặc điểm. Người bắt có thể bấm gợi ý một đặc điểm còn thiếu ngay trong pha hint. Đổi vai sau mỗi lượt.

**Thao tác**  
Bốn nút mũ, răng, đuôi, đồ cầm tay ứng với 1–4. Chọn thuộc tính thì game tự phát đúng giá trị cho đồng đội. Người bắt yêu cầu một đặc điểm bằng cùng bộ nút trong pha hint, sau đó bấm 1–6 trong pha catch để chốt một lần. Không cần đọc chữ hay nhận dạng màu.

**Luật máy chủ**  
Mỗi đặc điểm có ba hình. Sinh sáu bộ khác nhau, chọn mục tiêu và kiểm tra có ít nhất một bộ ba đặc điểm xác định duy nhất mục tiêu. Tạo ít nhất hai ma mỗi con chỉ khác mục tiêu ở một mục riêng, khiến việc chọn manh mối có ý nghĩa. Gửi riêng mẫu cho nhân chứng và hàng ma cho người bắt. Hai đội cùng đề, xáo vị trí độc lập. Không nhận manh mối trùng. Mất kết nối thì giữ những gì đã gửi.

**Điểm và thắng thua**  
Bắt đúng +2. Thưởng 1 nếu dùng tối đa hai manh mối và hai hoặc ít hơn manh mối đã gửi đủ để xác định duy nhất mục tiêu trong sáu ma. Không thưởng vì đoán mò. Sai hoặc không chọn được 0. Sau 6 lượt so tổng điểm, sau đó số lần đúng.

**Hình ảnh và phản hồi**  
Phòng nhận dạng tội phạm, bảng đo chiều cao, sáu nghi phạm dáng giống nhau. Sau mỗi lượt hiện chân dung cạnh người bị bắt và khoanh chi tiết sai. Không bật camera người chơi.

**Tình huống mẫu**  
Mục tiêu [0,1,0,2]. Nếu chỉ nó có mũ 0 và đuôi 0 thì gửi hai biểu tượng ấy và chọn đúng được 3. Nếu còn một ma cũng thỏa thì chọn đúng chỉ được 2.

**Kiểm thử**  
Đối chiếu đúng ID sau khi trộn. Chỉ đổi vai một lần khi sang lượt mới. Thử bằng ảnh xám. Dùng vài trăm seed để kiểm tra đề có nghiệm.

## 18 · Bếp Âm Dương

> Một người ném nguyên liệu, một người nấu. Đừng để nồi phở ra món chè!

**2 lượt × (cook 23s → swap 2s) · 50 giây**  
Lệnh gợi ý `send {item:0..3} | take {} | trash {} | serve {}`

**Trải nghiệm**  
Người đứng phía chợ gửi nguyên liệu vào băng chuyền có hai chỗ. Người đứng phía bếp nhìn công thức ba thành phần có thứ tự, quyết định cho món đầu hàng vào nồi hay bỏ thùng rác. Sau một hiệp đổi vai. Đồng đội có thể chỉ vào nguyên liệu cần tiếp theo.

**Thao tác**  
Người gửi dùng bốn nút 1–4 tương ứng phở, bò, hành, trứng. Đầu bếp bấm A nhận, D bỏ, Space giao hoặc chạm ba nút lớn. Bấm vào hình nguyên liệu trong công thức để ping cho bạn. Màn người gửi hiện biểu tượng cần tiếp theo, chỉ đầu bếp thấy cả dãy.

**Luật máy chủ**  
Mỗi hiệp 3 giây chuẩn bị rồi 4 đơn, mỗi đơn 5 giây. Hai đội có công thức giống nhau. Hiện ba nguyên liệu khác nhau theo thứ tự. Hàng đợi FIFO, gửi tối đa một món mỗi 400 ms. Cùng tick thì xử lý bếp trước rồi mới thêm nguyên liệu. Nhận sai bỏ món đó và khựng bếp 750 ms, giữ nguyên phần nấu đúng. Bỏ rác không phạt. Mỗi tick tối đa một thao tác bếp, không nhận thêm sau khi đủ ba món. Chặn gửi khi đầy. Xóa hàng và nồi đầu mỗi đơn. Kết thúc hiệp 2 dùng pha swap làm màn tóm tắt.

**Điểm và thắng thua**  
Giao đủ ba đúng trước hạn được 3, nếu chưa từng nhận sai và không đổ rác thêm 1. Không tự giao nếu chưa bấm. Mỗi đơn chỉ tính một lần. Hai đội so tổng sau 8 đơn, rồi so số đơn hoàn thành.

**Hình ảnh và phản hồi**  
Băng chuyền ngang ngắn, đầu ma bán hàng thò qua cửa, nguyên liệu vẽ to. Nhận sai thì nồi nổ khói đen, mặt đầu bếp dính hành. Ping nhắc nguyên liệu tối đa hai lần mỗi giây.

**Tình huống mẫu**  
Đơn [phở,bò,hành]. Gửi phở rồi trứng. Bếp nhận phở, bỏ trứng và nhận đúng bò, hành, giao trước hạn được 3. Giao hoàn hảo được 4.

**Kiểm thử**  
Gửi khi đủ hai ô không làm mất nguyên liệu cũ. Nút giao giữ lâu không tính điểm hai lần. Không để lệnh hiệp trước lọt sang hiệp sau.

## 19 · Đá Cầu Qua Mộ

> Đỡ cầu, chuyền cho bạn hoặc sút ngay vào khoảng trống!

**1 lượt × (play 50s) · 50 giây**  
Lệnh gợi ý `step {dir:-1|1} | target {lane:0..4} | set {enabled:boolean}`

**Trải nghiệm**  
Hai ma mỗi bên đứng sau một hàng bia mộ năm làn. Di chuyển tới ô cầu rơi để tự đỡ. Người đỡ được chọn sút thẳng hoặc chuyền cho bạn để tung cú đập nhanh hơn. Sau khi chạm cầu phải nghỉ 1,3 giây, nên một người khó ôm cả sân.

**Thao tác**  
A/D hoặc hai mũi tên để đổi làn mỗi 300 ms. Chạm một trong năm ô bên kia hoặc 1–5 để đặt mục tiêu cho lần sút tiếp. Space hoặc nút Chuyền để bật/tắt chuyền khi đỡ. Có thể đặt trước. Mục tiêu được giữ đến khi tự đổi. Chuyền tự tắt sau khi dùng. Đồng đội nhìn thấy ý định bằng mũi tên.

**Luật máy chủ**  
Mỗi đội đặt người ở làn 1 và 3, mặc định nhắm 2. Giao cầu từ giữa đến làn 2 của bên nhận đầu do seed chọn. Mỗi pha cầu thường 1.550 ms, hiện điểm rơi từ đầu. Lúc chạm, xét đúng làn và hết hồi. Nếu cùng đủ điều kiện, ưu tiên người chạm ít hơn trong pha bóng rồi luân phiên. Khi chuyền, khóa điểm rơi tại làn hiện tại của đồng đội và hiện dấu chân trong 850 ms. Chỉ đồng đội được đỡ, phải đứng đúng làn và hết hồi, thành công sẽ tự đập sang mục tiêu họ đã chọn trong 1.050 ms. Không chuyền hai lần liên tiếp. Sút thường bỏ qua bước này. Trượt bất kỳ lần đỡ nào thì phe kia ghi điểm.

**Điểm và thắng thua**  
Mỗi pha thắng +1. Đặt lại vị trí, xóa hồi và trạng thái chuyền, sau 1,5 giây giao luân phiên bên nhận. Sau 50 giây hủy cầu còn trên không, đội nhiều điểm hơn thắng. Hòa thì cùng hạng.

**Hình ảnh và phản hồi**  
Quả cầu lông gà vàng có bóng rơi lớn. Cú đập biến thành đầu gà há mỏ. Hai phe dùng biểu tượng riêng. Vòng sáng thu hẹp theo thời gian. Luôn vẽ sân mình phía dưới, chỉ lật trục dọc.

**Tình huống mẫu**  
A chọn chuyền cho B đang ở làn 4. B chạy sang làn 3 trước khi cầu rơi và không quay lại. Đối thủ được 1, dù A chạy tới làn 4.

**Kiểm thử**  
Đổi làn ở tick chạm tính trước kiểm tra cầu. Hai người đứng cùng làn chỉ đỡ một lần. Nếu tăng độ khó, giảm thời gian bay từng 50 ms. Không so thời điểm nhấn của hai máy.

## 20 · Đóng Dấu Giành Đất

> Mỗi người đặt một góc. Ghép hai góc thành con dấu để giành đất!

**6 lượt × (plan 5.5s → stamp 1.5s) · 42 giây**  
Lệnh gợi ý `corner {x:0..4,y:0..4}`

**Trải nghiệm**  
Hai đội cùng chiếm một tờ sớ 5×5. Mỗi người bí mật đặt một góc. Hai góc của đồng đội tạo thành hình chữ nhật tô kín cả biên, tối đa 3×3. Dấu nhỏ thắng dấu lớn ở vùng chồng. Một người có thể đổi ý sát giờ khiến cả dấu lệch sang góc khác.

**Thao tác**  
Chạm ô hoặc dùng phím mũi tên và Space. Đồng đội thấy hai ghim, vùng dự kiến và diện tích theo thời gian thực. Đối thủ chỉ thấy bàn đã chốt của lượt trước. Được sửa đến hạn. Khi hai góc cách nhau hơn hai ô trên một trục, khung chuyển sang gạch chéo báo không hợp lệ.

**Luật máy chủ**  
Đầu ván tất cả ô trống. Hai góc cùng hàng, cột hoặc trùng nhau đều hợp lệ. Thiếu góc hoặc quá cỡ thì đội đó không đóng được lượt này. Máy chủ tính cả hai hình trên cùng trạng thái cũ. Ô chỉ có một dấu thuộc về đội đó. Cả hai phủ thì dấu diện tích nhỏ hơn thắng. Nếu diện tích bằng nhau, giữ chủ trước đó kể cả ô trống. Ngoài vùng phủ giữ nguyên. Sau đó làm sạch ghim.

**Điểm và thắng thua**  
Sau 6 lượt, đếm số ô đang sở hữu. Đội nhiều hơn thắng. Nếu bằng, đội giữ ô giữa (2,2) thắng. Nếu ô giữa trống thì hòa. Không cộng dồn qua lượt.

**Hình ảnh và phản hồi**  
Nền giấy sớ kem, dấu đỏ hình quỷ và dấu xanh hình ma, họa tiết riêng để phân biệt khi mù màu. Khi hai dấu đè nhau, dấu nhỏ bật xuyên dấu lớn kèm tiếng cộp và số ô bị cướp.

**Tình huống mẫu**  
A chọn (0,0) và (2,2) tạo 9 ô. B chọn (1,1) và (2,2) tạo 4 ô nằm trọn trong A. Trên bàn trống sau lượt, A có 5 và B có 4 bao gồm ô giữa.

**Kiểm thử**  
Dấu 1×1 có thể giành đúng ô giữa. Dấu 4×1 bị vô hiệu. Nếu cùng đóng 3×3 lên một chỗ thì vùng đó giữ nguyên. Không phát dữ liệu ghim riêng của đối thủ khi người chơi tải lại trang.

## Kiểm tra trước khi tích hợp

Chạy `node test.mjs` từ thư mục đã giải nén, không cần thư viện ngoài. Tệp rules.mjs chứa các hàm tham chiếu cho quyết định hoặc điểm cốt lõi. Mỗi dòng trong cases.json gồm tên hàm, danh sách đối số và kết quả mong đợi. Đầu vào đã qua kiểm tra quyền và giới hạn của máy chủ. Các hàm so kết quả trả 1 nếu bên đầu thắng, 0 nếu hòa và −1 nếu bên sau thắng. Trong 1v3 bên đầu là người đơn. Với trò 20, bàn dùng dấu chấm cho ô trống, A và B cho hai đội.

- Chạy bốn phiên trên cùng bản đồ, kiểm tra thông tin từng vai bằng bản tin thực tế. Thử sai vai, lặp gói, hết hạn, đổi hướng màn hình và quay lại tab khi đang giữ nút.
- Thử khi độ trễ khứ hồi giả lập 40, 120 và 250 ms. Quan sát riêng cửa sổ cứu người của trò 12 và thời gian rơi của trò 19. Không thay đổi công thức chấm điểm riêng cho mỗi máy.
- Ghi số trận, tỷ lệ thắng vai đơn theo từng trò, tỷ lệ hòa, số lần đồng đội không làm được gì, số lần muốn chơi lại. Sau ít nhất 30 ván mỗi trò, nếu vai đơn thắng dưới 40% hoặc trên 60% thì xem lại video và chỉnh từng thông số một. Đây là tín hiệu để điều tra, không phải chứng nhận cân bằng.
- Bộ tài liệu không chứa game đã triển khai. Các bài kiểm tra Node không thay thế cho thử đồ họa, điều khiển và đồng bộ mạng.
