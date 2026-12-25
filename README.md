# Cosmetic Factory – Lipstick Lab

Game pha son chơi ngay trên trình duyệt: trộn màu và chất son trên đĩa thép, thử lên da, rồi tự tay tô lên môi khách.

![Đĩa trộn son](docs/demo-palette.jpg)

## Cách chơi

1. Nhận khách và xem họ muốn màu gì, chất son ra sao.
2. Mỗi lần chạm thêm 2 g chất son hoặc 0,5 g màu; hiệu ứng và son có sẵn là 1 g. Cũng có thể kéo nó thả vào chỗ bạn muốn trên đĩa. Nhấn giữ để xem công dụng.
3. Kéo dao qua lại để trộn. Nút ½ Chia đôi bỏ đi đúng một nửa hỗn hợp, bấm bao nhiêu lần cũng được, để lấy lượng nhỏ hơn. Bỏ hết để pha lại từ đầu; bấm Hoàn tác nếu lỡ tay.
4. Dùng Cọ thử chấm vào đĩa rồi quẹt lên giấy cạnh vệt màu của khách, hoặc bấm Quẹt nhanh. Có thể thử trên giấy, trên da hoặc trên môi, và giữ lại ba mẫu gần nhất để so.
5. Chọn đống son ưng ý, đóng thành son thỏi, son lỏng hoặc son hũ.
6. Tự tô bằng 8 dụng cụ rồi giao khách. Chọn kiểu viền môi Rõ, Tự nhiên, Tán mờ hoặc Loang và kéo thanh Độ mềm viền; viền chỉ là cách hiển thị, không ảnh hưởng điểm.

Trên điện thoại, một ngón điều khiển dụng cụ, hai ngón để phóng to và di chuyển. Màn hình dọc có bố cục riêng: bảng inox chiếm gần hết chỗ, nút góc trên bảng mở chế độ trộn toàn màn hình, nhấn giữ một viên màu hay dụng cụ để xem tên.

Khay chỉ có 9 màu gốc: Trắng, Đen, Đỏ, Vàng, Xanh dương, Magenta, Cyan, Xanh lá, Nâu. Mọi màu khách đặt đều pha được từ chúng.

Có 6 chất son nền: Lì, Kem, Bóng, Thạch, Nước, Sữa. Trộn chúng với nhau sẽ ra Nhung, Satin, Bóng kính, Mousse và nhiều chất khác, tự ghi vào Sổ chất son trong Bộ sưu tập.

Các chế độ: Nhận khách, Tự do, Đoán màu, Son bí ẩn, Khách bí ẩn, Tô môi, Màu từ ảnh.

## Dữ liệu

Mọi thứ được lưu trong trình duyệt. Ảnh dùng để lấy màu chỉ được đọc trên máy, không gửi đi đâu. Vào Cài đặt để xuất hoặc nhập bản lưu.

## Chân dung khách

20 chân dung nằm trong `assets/lipstudio`: `faces` là ảnh gốc, `masks` là vùng môi, `customers.json` giữ đường viền môi riêng của từng người. Trong game, vùng tô được dựng từ `lipPath` nên phóng to vẫn sắc: phủ kín tới hết đường viền, chỉ mềm dần một đoạn ngắn ra ngoài. Ảnh gốc không bị sửa. `js/render/photo.js` tách ánh sáng và vân môi từ ảnh để vẽ lớp son ở canvas riêng.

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
