# PRD: Web tìm phòng trọ TP.HCM (bản demo)

> Trạng thái: bản nháp 3. Các mục ghi **[Giả định]** là đề xuất, cần bạn xác nhận hoặc sửa.

## 1. Mục tiêu

Giúp sinh viên và người dân tại TP.HCM tìm được phòng trọ đúng nhu cầu, thấy rõ tổng chi phí mỗi tháng và biết tin nào đã được kiểm tra.

- **Giai đoạn 1 (tài liệu này):** đồ án demo, dùng dữ liệu mẫu.
- **Giai đoạn 2:** chạy thật, nếu demo đạt các tiêu chí ở mục 10.

**Điểm khác biệt [Giả định]:** hiện tổng chi phí thật, có nhãn "Đã xác minh", tìm theo trường đại học.

## 2. Người dùng

| Vai trò | Nhu cầu chính |
|---|---|
| Người thuê (sinh viên, người đi làm) | Tìm phòng vừa túi tiền, gần chỗ học/làm, không bị lừa |
| Chủ trọ | Đăng tin nhanh, có người liên hệ, dễ báo hết phòng |
| Admin | Duyệt tin, xử lý báo cáo. Đăng tin được như chủ trọ |

## 3. Phạm vi

**Có trong demo**
- Tìm kiếm, lọc, xem danh sách và bản đồ
- Trang chi tiết phòng, tính tổng chi phí mỗi tháng
- Đăng ký, đăng nhập, lưu tin yêu thích
- Chủ trọ đăng và quản lý tin
- Admin duyệt tin và xử lý báo cáo

**Chưa làm**
- Đặt cọc hoặc thanh toán online
- Chat trong app (thay bằng gọi điện / Zalo)
- App mobile riêng (web phải chạy tốt trên điện thoại)
- Gợi ý bằng AI, tìm người ở ghép
- Thu thập ảnh CCCD

## 4. Yêu cầu chức năng

### Epic 1: Nền tảng và tài khoản
- **1.1** Khởi tạo dự án, cơ sở dữ liệu, dữ liệu mẫu, deploy tự động.
- **1.2** Đăng ký/đăng nhập bằng email, chọn vai trò người thuê hoặc chủ trọ.
  - Không thể tự chọn vai trò admin.
  - Người chưa đăng nhập vẫn tìm và xem phòng được.

### Epic 2: Tìm phòng
- **2.1** Danh sách phòng, có phân trang. Mặc định giá giảm dần, đổi được sang giá tăng dần hoặc mới nhất.
  - Chỉ hiện tin đã duyệt và còn phòng.
- **2.2** Lọc theo giá, diện tích, khu vực, số phòng ngủ, loại phòng, kiểu bếp, tiện ích.
  - Kết hợp được nhiều bộ lọc.
  - Bộ lọc nằm trên URL để chia sẻ được.
  - Không có kết quả thì gợi ý nới bộ lọc.
- **2.3** Tìm theo trường đại học, sắp xếp theo khoảng cách.
  - Ghi rõ đây là khoảng cách đường chim bay.
  - Mỗi trường và mỗi phường, xã, đặc khu có một trang riêng, địa chỉ cố định, hiện khoảng giá và các phòng ở đó.
- **2.4** Xem kết quả trên bản đồ, bấm ghim để xem tóm tắt.

### Epic 3: Chi tiết phòng
- **3.1** Hiện ảnh, giá, diện tích, địa chỉ, tiện ích, nội quy, ngày cập nhật.
- **3.2** Tính tổng chi phí mỗi tháng.
  - Người dùng nhập số kWh điện, lượng nước, số xe, số người ở.
  - Tổng = tiền phòng + điện + nước + gửi xe + internet + phí dịch vụ.
  - Tiền cọc hiện riêng, không cộng vào chi phí hằng tháng.
- **3.3** Nút gọi điện và mở Zalo.
- **3.4** Lưu tin yêu thích (cần đăng nhập).
  - Lưu và bỏ lưu bằng hình trái tim ở thẻ phòng hoặc nút ở trang chi tiết, tối đa 200 tin.
  - Trang "Tin đã lưu" vẫn liệt kê tin không còn hiển thị để người lưu biết, nhưng chỉ nêu tiêu đề khi phòng đã cho thuê.
  - Tin đã lưu đổi giá, đã cho thuê hoặc cho thuê lại thì báo trong menu tài khoản và ở trang "Tin đã lưu", tới khi người lưu bấm đã xem. Chưa gửi email.
  - Ghi chú riêng cho từng tin đã lưu, tối đa 500 ký tự, chỉ người lưu thấy. Bỏ lưu thì ghi chú mất, nên hỏi lại trước.
  - Chọn 2-3 tin đã lưu để so sánh giá, chi phí, diện tích, phí, tiện ích cạnh nhau. Trang so sánh có link riêng để gửi cho người khác.
- **3.5** Báo cáo tin: sai giá, hết phòng, ảnh giả, nghi lừa đảo, lý do khác. Phải đăng nhập, tối đa 10 lần mỗi giờ.
  - Viết thêm mô tả được, bắt buộc khi chọn "Lý do khác".
  - Mỗi người chỉ có một báo cáo đang chờ cho mỗi tin.
  - Trang "Báo cáo đã gửi" cho người gửi xem báo cáo đang chờ, đã xử lý hay không thấy vi phạm.
  - Xóa tin không làm mất báo cáo.
- **3.6** Lưu bộ lọc hay dùng (cần đăng nhập), tối đa 20. Trang "Bộ lọc đã lưu" hiện số phòng đang khớp với từng bộ lọc.
- **3.7** Lưu ý tránh lừa tiền cọc, đặt ngay dưới nút liên hệ ở trang chi tiết.

### Epic 4: Chủ trọ
- **4.1** Đăng tin với tối thiểu 3 ảnh, giá, các loại phí, địa chỉ.
  - Không hỏi vị trí khi đăng tin. Bản đồ tự đặt ghim theo số nhà, tên đường và phường đã chọn; không có số nhà trong dữ liệu thì đặt ở chỗ gần đó trên cùng đường. Trang chi tiết ghi rõ là ghim có thể lệch.
  - Tin được duyệt xong, chủ trọ chỉnh ghim được, hoặc tự ghim nếu bản đồ không có tên đường đó. Đổi địa chỉ thì ghim được đặt lại. Ghim phải gần phường đã khai, và không làm tin phải duyệt lại.
  - Thiếu trường bắt buộc thì báo lỗi ngay tại trường đó.
  - Tin mới ở trạng thái "Chờ duyệt".
  - Chống spam: mỗi chủ trọ gửi tối đa 10 tin mỗi ngày. Tin trùng địa chỉ, tiêu đề và mô tả với tin đang có của chính mình thì không gửi được.
  - Trang "Quy định đăng tin" ai cũng xem được, có link ở form đăng tin, trang xem trước, tin bị từ chối hoặc bị ẩn, và form báo cáo.
- **4.2** Sửa, ẩn, đánh dấu "Đã cho thuê".
  - Chủ trọ chỉ sửa được tin của mình.
  - Sửa giá, phí, địa chỉ, ảnh, tiêu đề, mô tả hoặc nội quy thì tin phải duyệt lại. Sửa chỗ khác thì tin vẫn hiển thị.

### Epic 5: Admin
- **5.0** Trang tổng quan: số tin theo trạng thái, tin chờ lâu nhất, số người dùng, thao tác gần đây. Không gồm dữ liệu mẫu.
- **5.1** Duyệt hoặc từ chối tin, từ chối phải ghi lý do.
  - Tin sửa rồi gửi lại thì hiện rõ những chỗ đã đổi so với bản trước, kèm lý do từ chối lần trước nếu có.
  - Tìm tin ở mọi trạng thái theo tiêu đề, tên hoặc số điện thoại chủ trọ, gõ không dấu cũng được.
  - Cảnh báo khi giá thuê thấp hơn một nửa hoặc cao hơn gấp đôi giá ở giữa của các phòng cùng loại, diện tích gần bằng. Chỉ để chú ý, không chặn duyệt.
  - Duyệt hoặc từ chối xong thì gửi email cho chủ trọ, từ chối thì kèm lý do. Gửi thư lỗi không làm hỏng việc duyệt.
- **5.2** Gắn hoặc gỡ nhãn "Đã xác minh".
  - Nhãn này tách biệt với "đã duyệt": duyệt là nội dung hợp lệ, xác minh là đã kiểm tra phòng có thật.
  - Chủ trọ đổi địa chỉ thì nhãn tự gỡ, vì chưa ai kiểm tra chỗ mới.
- **5.3** Xem và xử lý báo cáo, ẩn tin vi phạm.
  - Báo cáo đang chờ được gom theo tin, tin bị nhiều người báo cáo nhất ở trên, bằng nhau thì tin bị báo cáo trước ở trên. Xem lại được các báo cáo đã xử lý.
  - Đóng báo cáo phải chọn kết quả: có vi phạm đã xử lý, hoặc không thấy vi phạm. Ghi chú thêm được, người gửi đọc được ghi chú.
  - Ẩn tin vi phạm phải ghi lý do, chủ trọ đọc được trên web và nhận email. Chủ trọ không tự hiện lại hay sửa được tin này, chỉ sao chép thành tin mới để gửi duyệt.
  - Ẩn nhầm thì admin khôi phục được, tin về đúng trạng thái trước khi bị ẩn.
- **5.4** Nhật ký: ai duyệt, từ chối, gắn hoặc gỡ nhãn tin nào, đóng báo cáo nào, ẩn hoặc khôi phục tin nào, khóa hoặc mở khóa ai, lúc nào. Không sửa hay xóa được, vẫn còn khi tin đã xóa.
- **5.5** Danh sách người dùng: tìm theo tên, email hoặc số điện thoại, lọc theo vai trò.
  - Khóa tài khoản vi phạm phải ghi lý do. Người bị khóa bị đăng xuất khỏi mọi thiết bị, đăng nhập lại thì thấy lý do, và tin của họ không hiện với người thuê. Không khóa được admin.
  - Mở khóa thì đăng nhập lại được, tin về như trước khi khóa.
  - Xác thực số điện thoại chủ trọ: chủ trọ nhắn mã ở trang Tài khoản từ chính số của mình tới số của admin, admin so khớp rồi xác nhận. Không bắt buộc. Xác thực rồi thì trang chi tiết ghi rõ, đổi số thì phải xác thực lại.
- **5.6** Thống kê 12 tuần gần nhất: tin gửi, lần duyệt, từ chối, ẩn tin, báo cáo. Tuần tính từ thứ hai theo giờ Việt Nam.

## 5. Dữ liệu chính

- **profiles:** id, họ tên, số điện thoại, ngày xác thực số, vai trò, ngày và lý do bị khóa
- **listings:** id, chủ trọ, tiêu đề, mô tả, loại phòng, giá, tiền cọc, diện tích, số phòng ngủ, số người tối đa, số nhà và đường, phường hiện hành, khu vực cũ, vĩ độ, kinh độ, trạng thái, lý do admin ẩn và trạng thái trước đó, đã xác minh, là dữ liệu mẫu, ngày tạo, ngày cập nhật
- **listing_fees:** tin, loại phí, đơn giá, cách tính (theo kWh, m³, người, xe, tháng)
- **listing_images:** tin, khóa ảnh (không lưu URL), thứ tự
- **listing_previous_versions:** tin, nội dung trước lần sửa gần nhất, lý do bị từ chối của bản đó
- **amenities**, **listing_amenities:** tiện ích
- **favorites:** người dùng, tin, giá và tình trạng người lưu đã biết, ghi chú riêng
- **saved_filters:** người dùng, mô tả, bộ lọc
- **admin_actions:** admin, thao tác, tin và tiêu đề lúc đó, hoặc người dùng và tên lúc đó, lý do hoặc ghi chú, ngày giờ
- **reports:** tin, tiêu đề lúc báo cáo, người báo, lý do, mô tả, trạng thái, ghi chú và admin đã đóng, ngày đóng

**Trạng thái tin:** Chờ duyệt, Đang hiển thị, Bị từ chối, Đã cho thuê, Đã ẩn (chủ trọ tự ẩn), Bị ẩn do vi phạm (admin ẩn).

**Lưu ý địa chỉ:** từ 7/2025 TP.HCM không còn cấp quận và nhiều phường đã sáp nhập. Lưu cả phường hiện hành lẫn tên khu vực cũ (ví dụ "Quận 10") để hiện trong địa chỉ. Bộ lọc chỉ dùng tên hiện hành.

## 6. Công nghệ (đã chốt)

- Next.js + TypeScript, Tailwind CSS
- PostgreSQL, truy cập bằng Drizzle ORM. Supabase chỉ là nơi thuê PostgreSQL, thay được bằng nhà cung cấp khác
- Đăng nhập (Sprint 2): thư viện lưu người dùng ngay trong PostgreSQL của mình, dự kiến Better Auth, không dùng Supabase Auth
- Lưu ảnh (Sprint 2): giao thức S3 chuẩn, không dùng SDK của Supabase
- Không dùng: Data API, Realtime, Edge Functions, Supabase Auth
- Leaflet + OpenStreetMap cho bản đồ
- Deploy: Vercel, tự động từ GitHub. Gói miễn phí chỉ cho mục đích phi thương mại, chạy thật thì phải nâng gói hoặc đổi nơi khác

## 7. Yêu cầu phi chức năng

- Dùng tốt trên màn hình rộng 360px.
- Trang danh sách hiện nội dung chính trong khoảng 3 giây trên mạng 4G.
- Phân quyền được kiểm tra trên máy chủ, trong lớp nghiệp vụ, và câu lệnh sửa dữ liệu luôn kèm điều kiện chủ sở hữu. Không chỉ ẩn nút trên giao diện.
- Trình duyệt không bao giờ kết nối thẳng tới cơ sở dữ liệu.
- Code nghiệp vụ không import thư viện của nhà cung cấp; ESLint tự kiểm tra.
- Khóa bí mật không nằm trong code hoặc trên trình duyệt.
- Dùng được hết bằng bàn phím. Mất kết nối dữ liệu thì tự thử lại, mất mạng thì có trang báo.
- Cài được lên màn hình chính điện thoại. Máy người dùng chỉ lưu sẵn trang báo mất mạng, không lưu tin hay thông tin tài khoản.
- Công cụ tìm kiếm còn bị chặn tới khi xóa dữ liệu mẫu. Sitemap và dữ liệu có cấu trúc không bao giờ gồm phòng minh họa.
- Giao diện tiếng Việt, giá theo định dạng 3.500.000 đ.

## 8. Dữ liệu demo

- 600 phòng mẫu, 40 chủ trọ, đặt quanh các trường có thật **[Giả định]**.
- Phạm vi: toàn bộ TP.HCM hiện nay, gồm cả Bình Dương và Bà Rịa - Vũng Tàu cũ. Bộ lọc có đủ 168 phường, xã, đặc khu, lấy từ provinces.open-api.vn bằng `npm run areas:sync`.
- Danh sách trường từ mầm non tới đại học lấy từ OpenStreetMap (giấy phép ODbL, phải ghi nguồn) bằng `npm run schools:sync`, lưu trong dự án, không nằm trong cơ sở dữ liệu. Tên đường, vị trí đường và số nhà của từng khu vực cũng vậy, lấy bằng `npm run streets:sync`.
- Phòng mẫu tập trung quanh 8 trường, không rải đều, để tìm ở khu vực nào cũng có đủ kết quả.
- Tên và số điện thoại là giả; nút liên hệ không được gọi tới người thật.
- Không sao chép tin hoặc ảnh từ web khác. Dùng ảnh tự chụp hoặc ảnh có giấy phép.
- Trang web ghi rõ "Dữ liệu minh họa". Tin mẫu có cờ riêng để xóa hết khi chạy thật.

## 9. Kế hoạch sprint

Làm một mình, không có hạn chót. Danh sách chi tiết và tiến độ nằm ở [ke-hoach-sprint.md](ke-hoach-sprint.md).

| Sprint | Mục tiêu | Story |
|---|---|---|
| 0 | Nền móng (đã xong) | 1.1 |
| 1 | Tìm và xem phòng | 2.1-2.4, 3.1-3.3 |
| 2 | Tài khoản và chủ trọ đăng tin | 1.2, 4.1, 4.2 |
| 3 | Duyệt tin và độ tin cậy | 3.4, 3.5, 5.1-5.3 |
| 4 | Dùng thử và chuẩn bị chạy thật | Mục 7 và mục 10 |
| 5 | Kết nối người thuê và chủ trọ | Chưa có trong mục 4 |
| 6 | Chạy thử với người thật | Mục 8 và mục 10, phần còn lại chưa có trong mục 4 |

**Mốc MVP:** xong Sprint 6.

**Quy tắc**
- 1 commit = 1 func, 1 MR vào `main` = 10-15 func, 1 sprint = 30-50 func.
- Sprint kết thúc khi xong các MR, không tính theo tuần.
- Mỗi MR phải để lại bản chạy được trên link công khai.
- Ý tưởng mới ghi vào sprint sau, không chen vào MR đang làm.
- Cuối Sprint 1, cho 3-5 sinh viên xem thử trước khi làm phần chủ trọ.

**Một story được coi là xong khi**
- Đạt mọi điều kiện ghi ở mục 4
- Đã thử trên màn hình điện thoại
- Có xử lý trạng thái đang tải, trống và lỗi
- Quyền truy cập dữ liệu đã được kiểm tra
- Đã deploy

## 10. Khi nào chuyển sang làm thật [Giả định]

**Chất lượng**
- Luồng "chủ trọ đăng → admin duyệt → người thuê tìm thấy" chạy trọn vẹn, không lỗi.
- Người dùng không sửa được tin của người khác, kể cả khi gọi thẳng API.

**Nhu cầu**
- Cho 10 người thuê dùng thử: ít nhất 8 người tự tìm được phòng phù hợp trong 3 phút.
- Ít nhất 5 chủ trọ thật đồng ý đăng phòng.

**Việc phải thêm trước khi chạy thật**
- Xóa dữ liệu mẫu, tự đi xác minh các phòng đầu tiên
- Xác thực số điện thoại, chống spam
- Sao lưu dữ liệu, theo dõi lỗi
- Kiểm tra giới hạn sử dụng của dịch vụ bản đồ và các gói miễn phí
- Điều khoản, chính sách riêng tư; tìm hiểu quy định về thương mại điện tử và dữ liệu cá nhân

## 11. Quyết định đã chốt

| Vấn đề | Quyết định |
|---|---|
| Thời hạn | Không có, triển khai theo sprint |
| Mốc MVP | Xong Sprint 6 |
| Nhân lực | Một người |
| Công nghệ | Theo mục 6 |
| Supabase | Chỉ là nhà cung cấp PostgreSQL, phải thay được |
| Yêu cầu từ trường | Không có |
| Khu vực | Toàn bộ TP.HCM sau sáp nhập 7/2025 |

## 12. Còn cần xác nhận

1. Các func có dấu `+` trong kế hoạch sprint: giữ, bỏ hay đổi.
