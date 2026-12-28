# Cosmetic Factory – Lipstick Lab

Game pha son chơi ngay trên trình duyệt: trộn màu và chất son trên đĩa thép, thử lên da, rồi tự tay tô lên môi khách.

![Đĩa trộn son](docs/demo-palette.jpg)

## Cách chơi

1. Nhận khách và xem họ muốn màu gì, chất son ra sao.
2. Mỗi lần chạm thêm 2 g chất son hoặc 0,5 g màu; hiệu ứng và son có sẵn là 1 g. Cũng có thể kéo nó thả vào chỗ bạn muốn trên đĩa. Nhấn giữ để xem công dụng.
3. Kéo dao qua lại để trộn. Nút ½ Chia đôi bỏ đi đúng một nửa hỗn hợp, bấm bao nhiêu lần cũng được, để lấy lượng nhỏ hơn. Bỏ hết để pha lại từ đầu; bấm Hoàn tác nếu lỡ tay.
4. Dùng Cọ thử chấm vào đĩa rồi quẹt lên giấy cạnh vệt màu của khách, hoặc bấm Quẹt nhanh. Có thể thử trên giấy, trên da hoặc trên môi, và giữ lại ba mẫu gần nhất để so.
5. Bấm Xong là tô ngay lên môi khách bằng bốn dụng cụ: Cọ son, Thỏi, Tán, Bông tẩy trang. Nút Thêm có so sánh trước sau, ánh sáng, vùng tô, viền môi và chụp ảnh.
   Khay Son đã lưu trên bàn trộn giữ các màu bạn đã pha: bấm Lưu màu để cất màu trên đĩa, chạm một màu để pha thêm vào.
6. Giao khách. Điểm chỉ tính màu và chất son, không chấm cách tô. Nếu thích, đổi vỏ, dạng son và tên ở nút Vỏ son.

Chín phần mười khách muốn màu son thường gặp và chỉ nói một câu; một phần mười muốn màu lạ, kèm chuyện riêng. Đơn nào cũng có tên màu và mã màu. Mã được bốc ngẫu nhiên trong một dải quanh màu đó, và luôn pha được từ khay.

Trên điện thoại, một ngón điều khiển dụng cụ, hai ngón để phóng to và di chuyển. Màn hình dọc có bố cục riêng: bảng inox chiếm gần hết chỗ, nút góc trên bảng mở chế độ trộn toàn màn hình, nhấn giữ một viên màu hay dụng cụ để xem tên.

Khay chỉ có 9 màu gốc: Trắng, Đen, Đỏ, Vàng, Xanh dương, Magenta, Cyan, Xanh lá, Nâu. Mọi màu khách đặt đều pha được từ chúng.

Có 6 chất son nền: Lì, Kem, Bóng, Thạch, Nước, Sữa. Trộn chúng với nhau sẽ ra Nhung, Satin, Bóng kính, Mousse và nhiều chất khác, tự ghi vào Sổ chất son trong Bộ sưu tập.

Các chế độ: Nhận khách, Tự do, Đoán màu, Son bí ẩn, Khách bí ẩn, Tô môi, Màu từ ảnh.

## Dữ liệu

Mọi thứ được lưu trong trình duyệt. Ảnh dùng để lấy màu chỉ được đọc trên máy, không gửi đi đâu. Vào Cài đặt để xuất hoặc nhập bản lưu.

## Chân dung khách

30 chân dung nằm trong `assets/lipstudio`: `faces` là ảnh gốc, `masks` là vùng môi, `customers.json` giữ đường viền môi riêng của từng người. Trong game, vùng tô được dựng từ `lipPath` nên phóng to vẫn sắc: phủ kín tới hết đường viền, chỉ mềm dần một đoạn ngắn ra ngoài. Ảnh gốc không bị sửa. `js/render/photo.js` tách ánh sáng và vân môi từ ảnh để vẽ lớp son ở canvas riêng.

## Màu

Mỗi công thức có đúng một màu chuẩn, tính một lần trong `js/core/formula.js`. Đĩa, giấy thử, vỏ son, môi, ảnh thành phẩm và điểm số đều lấy từ đó. Trên môi, lớp son chỉ che dần màu môi thật theo độ che phủ; ánh sáng và độ bóng được cộng riêng và luôn trung tính. Bề mặt lớp son (lì, kem, bóng, trong) theo đúng tỉ lệ các chất trong công thức. Thêm `?calib` vào địa chỉ để mở bảng so mười màu mẫu qua từng khâu, Thêm `?finish` để mở bảng chín chất son trên cùng một đôi môi (đổi khách, đổi màu, chỉnh độ bóng). `node tests/color.mjs all` in cùng phép so đó ra số.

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
