# Christmas — Ánh sáng mùa đông

## Chạy website
Mở thư mục dự án bằng VS Code và chạy `index.html` qua Live Server hoặc một máy chủ HTTP cục bộ. Không mở trực tiếp bằng `file://`, vì cảnh dùng ES modules.

Không cần cài framework, Node.js, cơ sở dữ liệu hay backend; Three.js đã được đóng gói cục bộ.

## Deploy lên Vercel

Dự án là website tĩnh, không cần build hay cài package:

1. Đưa toàn bộ thư mục dự án lên một repository Git được Vercel hỗ trợ.
2. Trong Vercel, chọn **Add New → Project** và import repository đó.
3. Đặt **Root Directory** là thư mục chứa `index.html`, **Framework Preset** là **Other**, không đặt Build Command và để Output Directory là thư mục gốc (`.`).
4. Chọn **Deploy**. Các đường dẫn tương đối trong trang sẽ tải CSS, JavaScript, Three.js, ảnh nền và âm thanh từ cùng deployment.

`vercel.json` bật URL sạch và bỏ dấu `/` dư ở cuối URL; không có bước build bổ sung.

## Cấu trúc
- `index.html`: cấu trúc trang.
- `css/style.css`: bố cục toàn màn hình, điều khiển truy cập và co giãn theo tỷ lệ.
- `js/main.js`: dựng cây thông 3D, ánh đèn và tuyết bằng Three.js; xử lý điều khiển và tương tác.
- `vendor/three.module.min.js`: thư viện Three.js dùng cục bộ.
- `assets/audio/background.mp3`: nhạc nền MP3.
- `analysis/`: đặc tả giao diện và danh mục tài nguyên.

## Điều khiển
- Tạm dừng/tiếp tục hoạt cảnh.
- Bật/tắt nhạc Noel, hiệu ứng tuyết rơi và ánh sáng lung linh.
- Chạm/click các quả châu và ngôi sao trên cây để bật/tắt từng điểm sáng.
- Chuyển sang chế độ toàn màn hình.
- Các nút hỗ trợ bàn phím, cảm ứng và trình đọc màn hình; bố cục tự điều chỉnh trên màn hình nhỏ.

Hoạt cảnh 3D có phần mở đầu xoay 360° với easing, quán tính khi kéo, chuyển động đung đưa nhẹ của quả châu, ánh sao nhịp nhàng, đèn lệch pha và camera chuyển động êm. Chuyển động tôn trọng tùy chọn giảm chuyển động của hệ thống. Nhạc nền dùng tệp MP3 cục bộ, tự phát khi trình duyệt cho phép và bật lại sau tương tác đầu tiên nếu bị chặn. Nút loa có thể bật/tắt nhạc; tùy chọn tắt được lưu trên trình duyệt.

## Kiểm tra
Kiểm tra cú pháp JavaScript bằng `node --check js/main.js`.

## Tối ưu chất lượng và hiệu suất
- Tự động phân loại chất lượng thấp, trung bình hoặc cao theo dung lượng RAM, số lõi CPU và kích thước thiết bị.
- Pixel ratio được giới hạn theo chất lượng thiết bị; bóng đổ dùng bản đồ 512/1024/1536 phù hợp.
- Đạo cụ lá thông và quả trang trí tái sử dụng geometry/material để giảm tải tạo tài nguyên.
- Tuyết rơi được tự điều chỉnh số lượng theo FPS; animation dừng khi tab bị ẩn.
- Khung cảnh được khởi tạo theo từng giai đoạn, có màn hình chuẩn bị Noel và nền đứng sẵn trong lúc tải.
