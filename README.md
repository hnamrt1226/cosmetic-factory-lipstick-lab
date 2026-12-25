# Cosmetic Factory – Lipstick Lab

Game pha son chơi ngay trên trình duyệt: trộn màu và chất son trên đĩa thép, thử lên da, rồi tự tay tô lên môi khách.

![Đĩa trộn son](docs/demo-palette.jpg)

## Cách chơi

1. Nhận khách và xem họ muốn màu gì, chất son ra sao.
2. Chọn nguyên liệu, chạm lên đĩa để đặt đúng 1 phần, rồi kéo dao để trộn. Chỗ nào chưa trộn thì vẫn giữ màu riêng.
3. Lấy cọ thử son chấm vào đúng chỗ bạn thích để thử lên tay hoặc môi.
4. Chọn đống son ưng ý, đóng thành son thỏi, son lỏng hoặc son hũ.
5. Tự tô bằng 8 dụng cụ rồi giao khách.

Trên điện thoại, một ngón điều khiển dụng cụ, hai ngón để phóng to và di chuyển.

Các chế độ: Nhận khách, Tự do, Đoán màu, Son bí ẩn, Khách bí ẩn, Tô môi, Màu từ ảnh.

## Dữ liệu

Mọi thứ được lưu trong trình duyệt. Ảnh dùng để lấy màu chỉ được đọc trên máy, không gửi đi đâu. Vào Cài đặt để xuất hoặc nhập bản lưu.

## Chân dung khách

20 chân dung nằm trong `assets/lipstudio`: `faces` là ảnh gốc, `masks` là vùng môi, `customers.json` giữ đường viền môi. Ảnh gốc không bị sửa. `js/render/photo.js` tách ánh sáng và vân môi từ ảnh để vẽ lớp son ở canvas riêng.

## Chạy trên máy

Không cần cài gói hay build.

```sh
python tests/serve.py   # mở http://localhost:5188
npm test                # kiểm thử, cần Node
```

Khi thêm tệp mới vào `js`, `css` hoặc `assets`, hãy thêm vào danh sách trong `sw.js` để chơi offline được.

## Cấu trúc

| Thư mục | Nội dung |
| --- | --- |
| `js/core` | Trộn màu quang phổ, công thức, đơn hàng, chấm điểm |
| `js/sim` | Mô phỏng son trên đĩa |
| `js/render` | Vẽ đĩa thép, khuôn mặt, lớp son, vỏ son |
| `js/data` | Nguyên liệu, khách, mẫu vỏ |
| `js/ui` | Các màn chơi |
| `js/store` | Lưu và nhập xuất dữ liệu |
