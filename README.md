# SafeSim 3D

Ứng dụng mô phỏng giao thông an toàn bằng Vite + React + TypeScript + Tailwind CSS + React Three Fiber.

## Chạy dự án

```bash
npm install
npm run dev
```

Mở địa chỉ Vite hiển thị trong terminal (mặc định `http://localhost:5173`).

## Tính năng chính

- Age Gate theo 3 nhóm tuổi và giới hạn vai trò mô phỏng.
- Ngã tư 3D low-poly: vạch kẻ đường, đèn tín hiệu đổi màu, cổng trường học.
- Phương tiện tạo bằng geometry cơ bản: người đi bộ, xe đạp, xe đạp điện, xe tải hạng C, xe buýt hạng D.
- Điểm mù động màu đỏ bán trong suốt ở hông và đầu xe tải/xe buýt.
- Trigger zone tạm dừng game và hỏi tình huống an toàn trong 5 giây.
- POV switch giữa góc nhìn học sinh và góc nhìn cabin tài xế.
- HUD điểm an toàn, tốc độ, đèn tín hiệu, xi-nhan và báo cáo cuối chặng kèm trích dẫn luật.

## Điều khiển

- `W` / `↑`: tiến
- `S` / `↓`: lùi
- `A` / `←`, `D` / `→`: lái hoặc di chuyển
- `Space`: phanh
- `Q`: xi-nhan trái
- `E`: xi-nhan phải

## Kiểm tra

```bash
npm run lint
npm run build
```
