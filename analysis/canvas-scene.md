# Cảnh cây thông 3D

## Bố cục và phong cách
- Cây thông xanh ba chiều đặt giữa nền đêm xanh đen, với các nhánh, thân cây, ngôi sao phát sáng, quả châu kim loại và hộp quà.
- Dải đèn nhiều màu chạy quanh tán cây; tuyết, ánh sáng môi trường và bóng đổ tạo chiều sâu.
- Three.js dựng cảnh vào canvas WebGL và tự co giãn theo vùng cảnh trên điện thoại lẫn màn hình lớn.
- Three.js được tải từ thư mục `vendor`; cảnh không phụ thuộc vào CDN, video hay ảnh động dựng sẵn.

## Tương tác
- Cây xoay 360 độ trong phần mở đầu có anticipation/easing; kéo cây sẽ xoay theo tay và tiếp tục trôi với quán tính được giảm chấn.
- Quả châu đung đưa nhẹ; ngôi sao nhịp nhàng phát sáng; các bóng đèn nhấp nháy lệch pha và camera chuyển động êm.
- Tạm dừng/tiếp tục hoạt cảnh; bật/tắt đèn và tuyết.
- Nhạc Noel tùy chọn chỉ phát sau thao tác của người dùng.
- Hoạt cảnh tôn trọng tùy chọn giảm chuyển động của hệ điều hành, dừng khi tab bị ẩn và tự điều chỉnh khi đổi kích thước.
