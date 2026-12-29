# Kế hoạch sprint

## Cách tính

| Đơn vị | Quy tắc |
|---|---|
| Func | Một việc người dùng hoặc admin làm được, hoặc một khả năng vận hành, kiểm tra được độc lập |
| Commit | 1 commit = 1 func, kèm test. Tiêu đề bắt đầu bằng mã, ví dụ `S1-15: Thêm ô sắp xếp kết quả` |
| MR | 10-15 func, từ nhánh `sprint-N` vào `main` |
| Sprint | 30-50 func, thường là 3 MR |

- Commit sửa lỗi hoặc tài liệu không tính là func.
- Gộp MR bằng merge commit, không squash, để giữ lịch sử từng func.
- Trước mỗi MR: lint, typecheck, test, build đều qua, và đã xem trên màn hình điện thoại.
- Cần đổi cấu trúc bảng thì chạy `npm run db:migrate` lên Supabase trước khi gộp MR.
- Dấu `+` là đề xuất thêm, chưa có trong mục 4 của PRD. Có thể bỏ hoặc đổi trước khi làm.

## Tổng quan

| Sprint | Mục tiêu | Func | MR |
|---|---|---|---|
| 0 | Nền móng (đã xong) | - | - |
| 1 | Tìm và xem phòng | 40 | 3 |
| 2 | Tài khoản và chủ trọ đăng tin | 38 | 3 |
| 3 | Duyệt tin và độ tin cậy | 37 | 3 |
| 4 | Dùng thử và chuẩn bị chạy thật | 34 | 3 |
| 5 | Kết nối người thuê và chủ trọ | 36 | 3 |
| 6 | Chạy thử với người thật | 36 | 3 |
| **Tổng** | | **221** | **18** |

**Mốc MVP:** xong Sprint 6.

## Sprint 1: Tìm và xem phòng

**Xong khi:** Người lạ mở link trên điện thoại, tìm được phòng theo trường, giá, vị trí và biết tổng chi phí mỗi tháng.

### MR 1.1: Danh sách, chi tiết và bộ lọc (14 func, đã vào main)

- [x] **S1-01** Danh sách phòng có phân trang
- [x] **S1-02** Trang chi tiết phòng
- [x] **S1-03** Trang báo không tìm thấy phòng +
- [x] **S1-04** Nút thử lại khi không tải được dữ liệu +
- [x] **S1-05** Lọc theo 168 phường, xã, đặc khu
- [x] **S1-06** Lọc theo giá bằng thanh kéo
- [x] **S1-07** Lọc theo diện tích bằng thanh kéo
- [x] **S1-08** Lọc theo số phòng ngủ
- [x] **S1-09** Lọc theo loại phòng
- [x] **S1-10** Lọc theo kiểu bếp
- [x] **S1-11** Lọc theo tiện ích
- [x] **S1-12** Tự cập nhật kết quả, bộ lọc nằm trên URL
- [x] **S1-13** Bỏ từng điều kiện hoặc xóa hết
- [x] **S1-14** Gợi ý nới bộ lọc khi không có kết quả

### MR 1.2: Chi phí, liên hệ và xem phòng (13 func)

- [x] **S1-15** Sắp xếp theo giá hoặc tin mới +
- [x] **S1-16** Nút gọi điện, phòng mẫu chỉ hiện thông báo
- [x] **S1-17** Nút mở Zalo, phòng mẫu chỉ hiện thông báo
- [x] **S1-18** Bảng phí điện, nước, gửi xe, internet, dịch vụ
- [x] **S1-19** Tính tổng chi phí mỗi tháng theo mức dùng
- [x] **S1-20** Tính số tiền cần có khi dọn vào, gồm tiền cọc +
- [x] **S1-21** Xem ảnh toàn màn hình +
- [x] **S1-22** Nút chia sẻ phòng +
- [x] **S1-23** Phòng tương tự ở cuối trang chi tiết +
- [x] **S1-24** Quay lại danh sách vẫn giữ bộ lọc +
- [x] **S1-25** Danh sách phòng đã xem gần đây +
- [x] **S1-26** Đánh dấu phòng đã xem trong danh sách +
- [x] **S1-27** Nhãn "Mới đăng" +

### MR 1.3: Tìm theo trường và bản đồ (13 func)

- [x] **S1-28** Lọc theo tên đường, xếp theo khu vực
- [x] **S1-29** Danh sách đường thật của từng khu vực
- [x] **S1-30** Chọn trường đại học để tìm phòng gần đó
- [x] **S1-31** Sắp xếp theo khoảng cách tới trường
- [x] **S1-32** Hiện khoảng cách đường chim bay trên từng phòng
- [x] **S1-33** Lọc theo bán kính quanh trường +
- [x] **S1-34** Bản đồ kết quả
- [x] **S1-35** Bấm ghim trên bản đồ để xem tóm tắt
- [x] **S1-36** Chuyển qua lại giữa danh sách và bản đồ
- [x] **S1-37** Bản đồ vị trí ở trang chi tiết
- [x] **S1-38** Các trường gần phòng ở trang chi tiết +
- [x] **S1-39** Nút chỉ đường tới phòng +
- [x] **S1-40** Thanh điều hướng chung cho mọi trang +

## Sprint 2: Tài khoản và chủ trọ đăng tin

**Xong khi:** Chủ trọ tự đăng, sửa và quản lý tin, không sửa được tin của người khác.

### MR 2.1: Tài khoản (12 func)

- [x] **S2-01** Đăng ký bằng email
- [x] **S2-02** Chọn vai trò người thuê hoặc chủ trọ, không tự chọn được admin
- [x] **S2-03** Đăng nhập
- [x] **S2-04** Đăng xuất
- [x] **S2-05** Xác nhận email +
- [x] **S2-06** Quên mật khẩu +
- [x] **S2-07** Đổi mật khẩu +
- [x] **S2-08** Sửa họ tên và số điện thoại
- [x] **S2-09** Menu theo vai trò +
- [x] **S2-10** Chặn trang không đúng vai trò
- [x] **S2-11** Khóa tạm khi đăng nhập sai nhiều lần +
- [x] **S2-12** Xóa tài khoản +

### MR 2.2: Đăng tin (14 func)

- [x] **S2-13** Nhập thông tin cơ bản của phòng
- [x] **S2-14** Nhập giá thuê và tiền cọc
- [x] **S2-15** Nhập các loại phí và cách tính
- [x] **S2-16** Chọn phường và nhập địa chỉ
- [x] **S2-17** Ghim vị trí phòng trên bản đồ (đã bỏ khỏi bước đăng tin, chuyển sang S3-37)
- [x] **S2-18** Tải ảnh lên, tối thiểu 3 ảnh
- [x] **S2-19** Tự thu nhỏ ảnh trước khi tải lên +
- [x] **S2-20** Đổi thứ tự ảnh, chọn ảnh bìa +
- [x] **S2-21** Xóa ảnh đã tải +
- [x] **S2-22** Chọn tiện ích và kiểu bếp
- [x] **S2-23** Nhập nội quy
- [x] **S2-24** Báo lỗi ngay tại trường nhập sai
- [x] **S2-25** Lưu nháp tin đang viết +
- [x] **S2-26** Xem trước rồi gửi duyệt +

### MR 2.3: Quản lý tin (12 func)

- [x] **S2-27** Danh sách tin của tôi
- [x] **S2-28** Lọc tin của tôi theo trạng thái +
- [x] **S2-29** Sửa tin, chỉ chủ tin mới sửa được
- [x] **S2-30** Tự chuyển về chờ duyệt khi sửa giá, phí, địa chỉ, ảnh, tiêu đề, mô tả hoặc nội quy
- [x] **S2-31** Ẩn và hiện lại tin
- [x] **S2-32** Đánh dấu đã cho thuê
- [x] **S2-33** Mở cho thuê lại +
- [x] **S2-34** Xóa tin +
- [x] **S2-35** Sao chép tin cho phòng giống nhau +
- [x] **S2-36** Xem lý do tin bị từ chối
- [x] **S2-37** Đếm lượt xem từng tin +
- [x] **S2-38** Xem các tin khác của cùng chủ trọ +

## Sprint 3: Duyệt tin và độ tin cậy

**Xong khi:** Chạy trọn luồng đăng tin, duyệt, tìm thấy, báo cáo.

### MR 3.1: Người thuê (12 func)

- [x] **S3-01** Lưu tin yêu thích
- [x] **S3-02** Bỏ lưu tin
- [x] **S3-03** Trang tin đã lưu
- [x] **S3-04** Báo tin đã lưu đổi giá hoặc hết phòng +
- [x] **S3-05** So sánh 2-3 phòng cạnh nhau +
- [x] **S3-06** Ghi chú riêng cho tin đã lưu +
- [x] **S3-07** Lưu bộ lọc hay dùng +
- [x] **S3-08** Báo cáo tin theo lý do
- [x] **S3-09** Viết thêm mô tả khi báo cáo
- [x] **S3-10** Chặn báo cáo trùng +
- [x] **S3-11** Xem kết quả báo cáo đã gửi +
- [x] **S3-12** Lưu ý tránh lừa tiền cọc ở trang chi tiết +

### MR 3.2: Admin duyệt tin (13 func)

- [x] **S3-13** Trang tổng quan cho admin +
- [x] **S3-14** Danh sách tin chờ duyệt
- [x] **S3-15** Xem đầy đủ tin trước khi duyệt
- [x] **S3-16** Duyệt tin
- [x] **S3-17** Từ chối tin, bắt buộc ghi lý do
- [x] **S3-18** Gắn nhãn "Đã xác minh"
- [x] **S3-19** Gỡ nhãn "Đã xác minh"
- [x] **S3-20** Giải thích ý nghĩa nhãn cho người thuê +
- [x] **S3-21** So nội dung trước và sau khi chủ trọ sửa +
- [x] **S3-22** Tìm tin theo tiêu đề hoặc chủ trọ +
- [x] **S3-23** Cảnh báo giá bất thường +
- [x] **S3-24** Nhật ký thao tác của admin +
- [x] **S3-37** Bản đồ tự ghim theo địa chỉ khi đăng tin, chủ trọ chỉnh lại sau khi tin được duyệt

### MR 3.3: Xử lý vi phạm (12 func)

- [x] **S3-25** Danh sách báo cáo
- [x] **S3-26** Gom báo cáo theo từng tin +
- [x] **S3-27** Đóng báo cáo kèm kết quả
- [x] **S3-28** Ẩn tin vi phạm
- [x] **S3-29** Khôi phục tin bị ẩn nhầm +
- [x] **S3-30** Danh sách người dùng +
- [x] **S3-31** Khóa tài khoản vi phạm +
- [x] **S3-32** Mở khóa tài khoản +
- [x] **S3-33** Email báo kết quả duyệt +
- [x] **S3-34** Email báo tin bị ẩn +
- [x] **S3-35** Trang quy định đăng tin +
- [x] **S3-36** Thống kê tin và báo cáo theo tuần +

## Sprint 4: Dùng thử và chuẩn bị chạy thật

**Xong khi:** Có kết quả dùng thử để đối chiếu với mục 10 của PRD.

### MR 4.1: Tốc độ và khả năng tìm thấy (12 func)

- [x] **S4-01** Khung chờ khi đang tải +
- [x] **S4-02** Ảnh nhiều kích cỡ theo màn hình +
- [x] **S4-03** Tự thử lại khi mất kết nối dữ liệu +
- [x] **S4-04** Dùng được hoàn toàn bằng bàn phím +
- [x] **S4-05** Cài web lên màn hình chính điện thoại +
- [x] **S4-06** Trang báo khi mất mạng +
- [x] **S4-07** Trang 404 chung +
- [x] **S4-08** Tiêu đề và ảnh khi chia sẻ lên Zalo, Facebook +
- [x] **S4-09** Sitemap cho công cụ tìm kiếm +
- [x] **S4-10** Dữ liệu có cấu trúc cho từng phòng +
- [ ] **S4-11** Trang riêng cho từng phường +
- [ ] **S4-12** Trang riêng cho từng trường +

### MR 4.2: Vận hành và an toàn (11 func)

- [ ] **S4-13** Theo dõi lỗi
- [ ] **S4-14** Trang kiểm tra tình trạng hệ thống +
- [ ] **S4-15** Sao lưu dữ liệu tự động
- [ ] **S4-16** Kiểm tra khôi phục từ bản sao lưu +
- [ ] **S4-17** Giới hạn số yêu cầu từ một người +
- [ ] **S4-18** Chống spam đăng tin
- [ ] **S4-19** Xác thực số điện thoại
- [ ] **S4-20** Cấu hình bảo mật cho trình duyệt +
- [ ] **S4-21** Tự đo tốc độ trang trong CI +
- [ ] **S4-22** Test tự động trọn luồng đăng, duyệt, tìm +
- [ ] **S4-23** Cảnh báo khi web ngừng hoạt động +

### MR 4.3: Dùng thử và nội dung (11 func)

- [ ] **S4-24** Gửi góp ý ngay trên web +
- [ ] **S4-25** Đếm lượt dùng ẩn danh +
- [ ] **S4-26** Bảng đối chiếu tiêu chí ở mục 10 +
- [ ] **S4-27** Điều khoản sử dụng
- [ ] **S4-28** Chính sách riêng tư
- [ ] **S4-29** Trang giới thiệu +
- [ ] **S4-30** Câu hỏi thường gặp +
- [ ] **S4-31** Hướng dẫn thuê phòng an toàn +
- [ ] **S4-32** Hướng dẫn cho chủ trọ +
- [ ] **S4-33** Tin tự hết hạn khi quá lâu không cập nhật +
- [ ] **S4-34** Nhắc chủ trọ cập nhật tin +

## Sprint 5: Kết nối người thuê và chủ trọ

**Xong khi:** Người thuê đặt được lịch xem phòng, chủ trọ xác nhận, hai bên nhận thông báo, và người đã xem phòng viết được đánh giá.

### MR 5.1: Đặt lịch xem phòng (12 func)

- [ ] **S5-01** Chủ trọ đặt khung giờ nhận khách xem phòng +
- [ ] **S5-02** Người thuê chọn khung giờ và gửi yêu cầu xem phòng +
- [ ] **S5-03** Chặn đặt trùng khung giờ đã kín +
- [ ] **S5-04** Chủ trọ xác nhận lịch xem +
- [ ] **S5-05** Chủ trọ từ chối lịch xem kèm lý do +
- [ ] **S5-06** Người thuê đổi giờ xem phòng +
- [ ] **S5-07** Hủy lịch xem, cả hai bên đều hủy được +
- [ ] **S5-08** Trang lịch xem của người thuê +
- [ ] **S5-09** Trang lịch hẹn của chủ trọ theo ngày +
- [ ] **S5-10** Thêm lịch xem vào lịch trên điện thoại +
- [ ] **S5-11** Đánh dấu khách đã đến xem hoặc không đến +
- [ ] **S5-12** Tự hủy lịch đang chờ khi phòng đã cho thuê +

### MR 5.2: Thông báo (12 func)

- [ ] **S5-13** Trang thông báo trong web +
- [ ] **S5-14** Số thông báo chưa đọc trên thanh đầu trang +
- [ ] **S5-15** Đánh dấu đã đọc từng cái hoặc tất cả +
- [ ] **S5-16** Thông báo khi lịch xem được đặt, xác nhận, đổi hoặc hủy +
- [ ] **S5-17** Thông báo cho chủ trọ khi tin được duyệt, bị từ chối hoặc bị ẩn +
- [ ] **S5-18** Nhắc lịch xem trước một ngày qua email +
- [ ] **S5-19** Bật báo phòng mới cho bộ lọc đã lưu +
- [ ] **S5-20** Thông báo khi có phòng mới khớp bộ lọc đã lưu +
- [ ] **S5-21** Email tổng hợp phòng mới mỗi ngày +
- [ ] **S5-22** Chọn loại thông báo muốn nhận +
- [ ] **S5-23** Hủy nhận email bằng một lần bấm +
- [ ] **S5-24** Tự xóa thông báo cũ +

### MR 5.3: Đánh giá và hồ sơ chủ trọ (12 func)

- [ ] **S5-25** Viết đánh giá phòng, chỉ người đã đến xem mới viết được +
- [ ] **S5-26** Chấm điểm theo tiêu chí: đúng mô tả, an ninh, vệ sinh +
- [ ] **S5-27** Sửa và xóa đánh giá của mình +
- [ ] **S5-28** Hiện đánh giá và điểm trung bình ở trang chi tiết +
- [ ] **S5-29** Sắp xếp và phân trang đánh giá +
- [ ] **S5-30** Chủ trọ trả lời đánh giá +
- [ ] **S5-31** Báo cáo đánh giá sai sự thật +
- [ ] **S5-32** Admin ẩn và khôi phục đánh giá +
- [ ] **S5-33** Trang hồ sơ công khai của chủ trọ +
- [ ] **S5-34** Hiện tỷ lệ và thời gian phản hồi lịch xem của chủ trọ +
- [ ] **S5-35** Người thuê đặt câu hỏi công khai ở trang chi tiết +
- [ ] **S5-36** Chủ trọ trả lời câu hỏi công khai +

## Sprint 6: Chạy thử với người thật (mốc MVP)

**Xong khi:** Nhóm chủ trọ đầu tiên có phòng thật đã xác minh trên web, dữ liệu mẫu đã xóa, và các tiêu chí ở mục 10 của PRD đã được đối chiếu.

### MR 6.1: Quản lý nhà trọ nhiều phòng (12 func)

- [ ] **S6-01** Tạo nhà trọ với địa chỉ và vị trí dùng chung +
- [ ] **S6-02** Khai báo phí, tiện ích và nội quy chung cho cả nhà trọ +
- [ ] **S6-03** Thêm phòng vào nhà trọ +
- [ ] **S6-04** Thêm nhiều phòng cùng lúc +
- [ ] **S6-05** Bảng tình trạng phòng: còn trống, đã cho thuê, đang ẩn +
- [ ] **S6-06** Đổi trạng thái nhiều phòng cùng lúc +
- [ ] **S6-07** Cập nhật giá nhiều phòng cùng lúc, tin phải duyệt lại +
- [ ] **S6-08** Ghi ngày phòng sẽ trống +
- [ ] **S6-09** Người thuê lọc phòng theo ngày có thể dọn vào +
- [ ] **S6-10** Trang công khai của nhà trọ với các phòng còn trống +
- [ ] **S6-11** Gộp các phòng cùng nhà trọ trong kết quả tìm kiếm +
- [ ] **S6-12** Thống kê lượt xem và lịch hẹn theo nhà trọ +

### MR 6.2: Xác minh phòng tận nơi (12 func)

- [ ] **S6-13** Chủ trọ gửi yêu cầu xác minh phòng +
- [ ] **S6-14** Danh sách yêu cầu xác minh cho admin +
- [ ] **S6-15** Hẹn ngày đến xác minh +
- [ ] **S6-16** Danh sách mục cần kiểm tra tại phòng +
- [ ] **S6-17** Chụp và tải ảnh xác minh từ điện thoại +
- [ ] **S6-18** So vị trí lúc kiểm tra với vị trí ghim trên tin +
- [ ] **S6-19** Ghi kết quả đạt hoặc không đạt kèm lý do +
- [ ] **S6-20** Hiện ngày xác minh gần nhất ở trang chi tiết +
- [ ] **S6-21** Nhãn xác minh tự hết hạn sau một thời gian +
- [ ] **S6-22** Tự gỡ nhãn khi chủ trọ đổi địa chỉ hoặc ảnh +
- [ ] **S6-23** Lịch sử xác minh của từng phòng +
- [ ] **S6-24** Người thuê lọc chỉ phòng đã xác minh +

### MR 6.3: Mở cho nhóm đầu tiên (12 func)

- [ ] **S6-25** Admin tạo mã mời cho chủ trọ +
- [ ] **S6-26** Chủ trọ đăng ký bằng mã mời +
- [ ] **S6-27** Hướng dẫn từng bước khi chủ trọ đăng tin lần đầu +
- [ ] **S6-28** Nhãn phân biệt tin thật và tin mẫu +
- [ ] **S6-29** Danh sách góp ý cho admin, có trạng thái xử lý +
- [ ] **S6-30** Báo lại người góp ý khi đã xử lý +
- [ ] **S6-31** Hỏi nhanh người thuê có tìm được phòng phù hợp không +
- [ ] **S6-32** Đo thời gian từ lúc tìm tới lúc liên hệ hoặc đặt lịch, không gắn danh tính +
- [ ] **S6-33** Bảng số liệu chạy thử cho admin +
- [ ] **S6-34** Tạm dừng nhận tin mới khi có sự cố +
- [ ] **S6-35** Tải về dữ liệu cá nhân của mình +
- [ ] **S6-36** Xóa dữ liệu mẫu và gỡ dòng "Dữ liệu minh họa"
