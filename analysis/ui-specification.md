# Đặc tả giao diện

## Màn hình
- Giao diện phủ toàn bộ viewport, có tiêu đề nhỏ phía trên, vùng cây thông tương tác ở giữa và thanh điều khiển phía dưới.
- Nền `#020711`, gần đen xanh; vùng cảnh và điều khiển co giãn trên máy tính lẫn điện thoại.
- Cây thông, nhánh, quà, ngôi sao, đèn và tuyết được dựng bằng Canvas 2D; không dùng video, iframe, GIF, ảnh poster hay hoạt ảnh dựng sẵn.
- Các nút điều khiển có nhãn truy cập, trạng thái được công bố cho trình đọc màn hình, hỗ trợ bàn phím và cảm ứng.
- Ngôi sao và quả châu trên cây có thể bật/tắt riêng; toàn cảnh có thể tạm dừng.

## Tài nguyên
- Nhạc Noel tùy chọn: `assets/audio/christmas-melody.wav`, giai điệu nguyên bản được tổng hợp riêng cho dự án; chỉ phát sau thao tác của người dùng, không tự phát.

## Chuyển động
- Đèn và các điểm sáng nhấp nháy theo một vòng lặp Canvas duy nhất; tuyết có thể bật/tắt riêng.
- Vòng lặp dừng khi tạm dừng, khi tab bị ẩn hoặc khi hệ điều hành bật tùy chọn giảm chuyển động.
- Canvas được dựng lại khi vùng cảnh đổi kích thước; mật độ hạt được giới hạn để phù hợp thiết bị di động.
