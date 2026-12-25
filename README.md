# Cosmetic Factory – Lipstick Lab

Game pha son chơi ngay trên trình duyệt: trộn màu và chất son trên đĩa thép, thử lên da, rồi tự tay tô lên môi khách.

![Đĩa trộn son](docs/demo-palette.jpg)

## Cách chơi

1. Nhận khách và xem họ muốn màu gì, chất son ra sao.
2. Chạm một nguyên liệu để lấy đúng 1 g, hoặc kéo nó thả vào chỗ bạn muốn trên đĩa. Nhấn giữ để xem công dụng.
3. Kéo dao qua lại để trộn. Khung phía trên luôn cho thấy màu, môi khách và ba thanh chất son. Bấm Thử để tô lên môi bất cứ lúc nào.
4. Chọn đống son ưng ý, đóng thành son thỏi, son lỏng hoặc son hũ.
5. Tự tô bằng 8 dụng cụ rồi giao khách.

Trên điện thoại, một ngón điều khiển dụng cụ, hai ngón để phóng to và di chuyển.

Có 6 chất son nền: Lì, Kem, Bóng, Thạch, Nước, Sữa. Trộn chúng với nhau sẽ ra Nhung, Satin, Bóng kính, Mousse và nhiều chất khác, tự ghi vào Sổ chất son trong Bộ sưu tập.

Các chế độ: Nhận khách, Tự do, Đoán màu, Son bí ẩn, Khách bí ẩn, Tô môi, Màu từ ảnh.

## Dữ liệu

Mọi thứ được lưu trong trình duyệt. Ảnh dùng để lấy màu chỉ được đọc trên máy, không gửi đi đâu. Vào Cài đặt để xuất hoặc nhập bản lưu.

## Chân dung khách

20 chân dung nằm trong `assets/lipstudio`: `faces` là ảnh gốc, `masks` là vùng môi, `customers.json` giữ đường viền môi. Ảnh gốc không bị sửa. `js/render/photo.js` tách ánh sáng và vân môi từ ảnh để vẽ lớp son ở canvas riêng.

## Đồ họa

Đĩa trộn dùng WebGL2 và tự chuyển sang Canvas 2D khi máy không hỗ trợ. Thêm `?nogl` vào địa chỉ để thử bản Canvas 2D.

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
