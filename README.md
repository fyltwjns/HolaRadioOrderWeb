# 📻 Hola Radio 20/11 - Tri Ân Thầy Cô & Order Ca Khúc Cho Ban Nhạc

> **Dự án web phục vụ sự kiện:** Đêm nhạc Giao lưu Âm nhạc & Hòm Thư Tri Ân ngày Nhà giáo Việt Nam 20/11 (Diễn ra vào ngày 17/11/2026 tại Sân Ký túc xá B - C, Hòa Lạc).  
> **Đơn vị tổ chức & biểu diễn:** CLB Nghệ thuật Đa Nghệ Đoàn - CLB Âm nhạc KTX B - C.

---

## 🌟 1. Giới Thiệu & Mục Tiêu

Nền tảng được xây dựng với mục tiêu:
1. **Hòm thư online tri ân:** Cho phép các bạn sinh viên nội trú KTX và người tham gia gửi gắm những bức tâm thư, lời chúc mừng, kỷ niệm xúc động tới các Thầy Cô giáo và Cán bộ Nhà trường (có chế độ **Gửi ẩn danh** hoặc **Hiện tên**).
2. **Order bài hát cho Ban nhạc:** Người gửi có thể chọn các ca khúc tri ân hoặc bài hát thanh xuân, kèm theo lời nhắn gửi riêng cho Ban nhạc của Câu lạc bộ Nghệ thuật để ban nhạc chuẩn bị phối khí và biểu diễn trực tiếp trên sân khấu đêm 17/11.
3. **Hero Section chuẩn mực:** Giữ nguyên vẹn tác phẩm đồ họa `Heropage.png` sắc nét, không bị đè che bởi bất kỳ văn bản hay nút bấm nào, mang lại giao diện tinh tế và chuẩn sự kiện.
4. **Bảng điều khiển cho MC & Ban Tổ Chức (Admin Dashboard):** Giúp MC theo dõi danh sách thư theo thời gian thực, đánh dấu các bài hát được chọn biểu diễn, in thẻ kịch bản dẫn chương trình và xuất file Excel/CSV tiếng Việt có dấu.

---

## 🗂️ 2. Cấu Trúc Thư Mục Khoa Học

Dự án được tổ chức theo mô hình phân tầng khoa học (**Layered Architecture / MVC**):

```text
HolaRadioOrderWeb/
├── Tài liệu/                               # Thư mục lưu trữ tài liệu sự kiện và kịch bản gốc
│   ├── [Hola Radio] Tháng 11 - Tri ân các thầy cô giáo.docx
│   ├── KICH_BAN_CHI_TIET.md                # Tóm tắt kịch bản, mốc thời gian & sơ đồ chương trình
│   └── Heropage.png                        # Bản sao gốc hình ảnh hero sự kiện
│
├── src/                                    # Mã nguồn backend Node.js
│   ├── config/                             # Cấu hình môi trường & ứng dụng
│   │   └── appConfig.js
│   ├── controllers/                        # Tầng điều khiển xử lý logic yêu cầu
│   │   ├── orderController.js              # Xử lý gửi thư, order ca khúc, thống kê
│   │   └── adminController.js              # Xử lý duyệt thư, chọn cho band, xuất CSV
│   ├── models/                             # Định nghĩa cấu trúc dữ liệu & xác thực
│   │   └── orderModel.js
│   ├── services/                           # Tầng dịch vụ lưu trữ & truy xuất dữ liệu
│   │   └── storageService.js               # Quản lý đọc/ghi JSON an toàn
│   ├── routes/                             # Định tuyến URL
│   │   ├── indexRoutes.js                  # Tuyến người dùng (/, /submit, /thank-you)
│   │   └── adminRoutes.js                  # Tuyến ban tổ chức (/admin, /admin/export)
│   ├── middlewares/                        # Middleware ghi log, kiểm soát lỗi
│   │   ├── requestLogger.js
│   │   └── errorHandler.js
│   ├── utils/                              # Các hàm tiện ích bổ trợ
│   │   ├── helpers.js                      # Định dạng ngày giờ VN, nhãn trạng thái
│   │   └── exportHelper.js                 # Xuất CSV chuẩn UTF-8 BOM cho Excel
│   ├── app.js                              # Khởi tạo Express app & middlewares
│   └── server.js                           # Điểm chạy máy chủ (Server entry point)
│
├── views/                                  # Tầng giao diện EJS Templates
│   ├── partials/                           # Các thành phần giao diện tái sử dụng
│   │   ├── header.ejs                      # Thanh điều hướng thương hiệu
│   │   ├── hero.ejs                        # Hero section hiển thị ảnh Heropage nguyên bản
│   │   ├── eventInfo.ejs                   # Điểm nhấn đêm nhạc & bộ đếm thời gian thực
│   │   ├── form.ejs                        # Form điền tâm thư & order bài hát
│   │   └── footer.ejs                      # Chân trang & thông tin KTX B-C
│   ├── index.ejs                           # Trang chủ tiếp nhận thông tin
│   ├── thank-you.ejs                       # Trang xác nhận sau khi gửi thành công
│   └── admin.ejs                           # Giao diện MC & Ban tổ chức điều hành
│
├── public/                                 # Tài nguyên tĩnh phục vụ trình duyệt
│   ├── css/
│   │   └── style.css                       # Giao diện ấm áp, hiện đại, hỗ trợ Responsive & Print MC
│   ├── js/
│   │   └── main.js                         # Xử lý chọn nhanh bài hát, đếm ký tự, ẩn danh
│   └── images/
│       └── Heropage.png                    # Ảnh hero chất lượng cao phục vụ web
│
├── data/                                   # Dữ liệu lưu trữ đơn gửi về
│   └── orders.json
│
├── .env.example                            # Bản mẫu cấu hình môi trường
├── .gitignore                              # Danh sách bỏ qua trong Git
├── package.json                            # Khai báo thư viện & kịch bản chạy
└── README.md                               # Hướng dẫn chi tiết dự án
```

---

## 🚀 3. Hướng Dẫn Cài Đặt & Vận Hành

### Yêu Cầu
- **Node.js**: v18.0.0 trở lên (khuyên dùng Node.js 20 LTS hoặc mới nhất).
- **Trình quản lý gói**: `npm` hoặc `pnpm`.

### Bước 1: Cài đặt các gói phụ thuộc
```bash
npm install
# hoặc nếu dùng pnpm
pnpm install
```

### Bước 2: Khởi động máy chủ
- **Môi trường phát triển (Tự động tải lại khi đổi code):**
  ```bash
  npm run dev
  ```
- **Môi trường chạy thông thường:**
  ```bash
  npm start
  ```

### Bước 3: Truy cập ứng dụng
- **Trang chủ gửi tâm thư & order bài hát:** [http://localhost:3000](http://localhost:3000)
- **Trang quản trị cho Ban tổ chức & MC:** [http://localhost:3000/admin](http://localhost:3000/admin)
- **Tải file Excel/CSV:** [http://localhost:3000/admin/export/csv](http://localhost:3000/admin/export/csv)

---

## 🎯 4. Các Tính Năng Nổi Bật

1. **Giao diện Hero Section tinh gọn:** Đáp ứng 100% yêu cầu: bức ảnh `Heropage.png` được tôn vinh làm hero chính, căn chỉnh sắc nét, hoàn toàn không chèn đè văn bản hay các thành phần thừa.
2. **Gợi ý ca khúc thông minh:** Sinh viên có thể chọn nhanh từ danh sách các ca khúc 20/11 kinh điển (*Mong Ước Kỷ Niệm Xưa, Người Thầy, Bụi Phấn, Bài Học Đầu Tiên...*) chỉ với 1 click.
3. **Tùy chọn ẩn danh bảo mật:** Người gửi dễ dàng gửi tâm sự kín đáo mà không ngại ngần.
4. **Bộ đếm ký tự thời gian thực:** Giúp người gửi căn chỉnh độ dài bức tâm thư một cách chu đáo.
5. **MC Stage Print Mode:** Chức năng in chuyên biệt (Ctrl+P / 🖨️ In Thẻ Kịch Bản) tự động ẩn thanh điều hướng, chỉ in danh sách các lá thư đã chọn thành thẻ gọn gàng để MC cầm kẹp trên sân khấu.
6. **Hỗ trợ Microsoft Excel tiếng Việt:** Tệp CSV được xử lý với tiền tố UTF-8 BOM (`\uFEFF`), mở trực tiếp trên Excel không bao giờ bị lỗi font tiếng Việt.
