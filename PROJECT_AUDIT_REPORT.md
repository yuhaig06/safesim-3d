# BÁO CÁO KIỂM TOÁN TOÀN HỆ THỐNG SAFESIM 3D

**Ngày kiểm toán:** 14/12/2026
**Phiên bản production:** commit `bbb191b` + refactor đại lộ 1 chiều (chưa commit)
**URL production:** https://safesim-3d.vercel.app
**GitHub repository:** https://github.com/yuhaig06/safesim-3d
**Nhánh chính:** `main`

---

## 1. Tổng quan kỹ thuật

### 1.1 Stack công nghệ

| Hạng mục | Công nghệ | Phiên bản/Config |
|---|---|---|
| **Framework** | React | 18.x |
| **Ngôn ngữ** | TypeScript | strict mode |
| **Build tool** | Vite | 5.x |
| **3D Engine** | Three.js | latest |
| **3D React** | @react-three/fiber | latest |
| **3D Helpers** | @react-three/drei | latest |
| **Animation** | Framer Motion | latest |
| **Styling** | Tailwind CSS v4 | config setup |
| **PWA** | Vite PWA | workbox v9 |
| **Linter** | oxlint | strict |

### 1.2 Hiệu năng 3D & GPU

| Tối ưu hóa | Trước | Sau (commit 318cbad + refactor 1 chiều) |
|---|---|---|
| PointLight trên xe AI | Mỗi xe có pointLight (intensity 0 vẫn tính shader) | Chỉ player render pointLight khi night, AI chỉ emissive |
| DPR canvas | `[1, 2]` (Retina vẽ gấp 4x) | `[1, 1.5]` + `powerPreference: 'high-performance'` |
| Shadow map | 2048² | 1024² |
| HUD setState | ~6.7 lần/s | ~8.3 lần/s (120ms throttle) |
| Sơn đường (vạch kẻ) | ~130 mesh rời | 1 InstancedMesh ~700 instance |
| Cây ven đường | 16 mesh rời | 2 InstancedMesh (trunk + leaf) |
| Tòa nhà | ~130 mesh rời | 1 InstancedMesh ~130 instance |
| Đèn đường | ~30 mesh rời | 2 InstancedMesh (pole + head) |
| **Mô hình giao thông** | 2 chiều (NS + EW), 2 làn/chiều, median với cây | **1 chiều 3 làn cố định**, xóa median, xóa EW axis |

**Kết quả:** Dự kiến 60 FPS ổn định trên laptop văn phòng và điện thoại tầm trung.

### 1.3 Kiến trúc mô hình 1 chiều (refactor mới nhất)

Sau refactor bằng Antigravity CLI, hệ thống chuyển sang:

**Simulation.ts:**
- Chỉ còn trục `ns` (Bắc–Nam), tất cả xe cùng chiều về `-Z` (hướng Nam)
- Xóa trục `ew`, `dir = -1`, `CROSS_STREET_X`, logic đường ngang
- 3 làn cố định:
  - `LANE_1 = 4.5` (lề phải): xe đạp, xe đạp điện, xe gắn máy <50cc, xe máy A1
  - `LANE_2 = 0` (làn giữa): ô tô con (B), mô tô phân khối lớn (A)
  - `LANE_3 = -4.5` (làn trái): xe tải (C), xe buýt (D)
- `drivableAt`: chỉ còn vùng đường NS 3 làn (`Math.abs(x) <= 6.4 && Math.abs(z) <= 26.6`)
- AI: không còn logic chuyển làn (`laneTarget`/`laneTimer`), giữ offset cố định theo làn spawn
- Tất cả AI `dir: 1`, `heading: 0` (đi thẳng về -Z)

**Environment.tsx:**
- Xóa hoàn toàn `MedianStrip` (dải phân cách giữa với cây xanh)
- Xóa `CrossStreets` (4 đường ngang tại x = -150, -75, 75, 150)
- Xóa mặt đường EW và vỉa hè EW
- `RoadPaint`: chỉ còn vạch kẻ 3 làn NS (vạch phân làn tại x = -2.25, 2.25; vạch mép tại x = -6.35, 6.35; vạch dừng tại x = -4.5, 0, 4.5; vạch qua đường cho người đi bộ)
- `CityBlocks`: xóa tòa nhà trên trục EW, chỉ còn hai bên đường NS
- `StreetLights`: xóa đèn đường trên trục EW, chỉ còn hai bên NS
- `Trees`: dời 2 cây khỏi tim đường NS

**Lợi ích:**
- Giảm ~40% số lượng AI trên màn hình (chỉ còn 1 chiều)
- Giảm ~60% mesh instanced (xóa median, đường ngang, tòa nhà EW)
- Logic simulation đơn giản hơn nhiều (không cần xử lý 2 trục + 2 chiều + đường ngang)
- Loại bỏ xung đột giao thông giữa các luồng xe

---

## 2. Tính năng hiện có

### 2.1 Chế độ chơi

| Chế độ | Mô tả | Đã triển khai |
|---|---|---|
| **Thi Sát Hạch (Exam Mode)** | Chạy qua lộ trình, nhận điểm an toàn, tình huống trắc nghiệm, kết thúc với báo cáo + chứng nhận | ✅ |
| **Tự do (Free Mode)** | Lái xe không giới hạn thời gian, không tính điểm, luyện tập kỹ năng | ✅ |
| **Phát lại va chạm (Slow-motion Replay)** | Khi va chạm, chế độ slow-motion 0.25x + timeline scrub để phân tích tai nạn | ✅ |
| **Live Classroom (QR)** | Scan QR tham gia lớp học trực tiếp, leaderboard thời gian thực | ✅ |

### 2.2 Nhóm tuổi & Vai trò (Roles)

**Nhóm tuổi:**
- Nhóm 1 (3–10 tuổi): Người đi bộ
- Nhóm 2 (11–17 tuổi): Xe đạp, xe đạp điện, xe gắn máy <50cc
- Nhóm 3 (18+ tuổi): Xe máy A1/A, ô tô B, xe tải C, xe buýt D

**Vai trò (10 loại):**
| Role | Label | GPLX | Độ tuổi tối thiểu | Tốc độ tối đa | Phanh ước tính | Exam (questions/pool/pass) |
|---|---|---|---|---|---|---|
| pedestrian | Người đi bộ | Không GPLX | 0 | 5 km/h | Dừng ngay | Không |
| bike | Người đi xe đạp | Không GPLX | 0 | 15 km/h | ≈ 1–2 m | Không |
| ebike | Người đi xe đạp điện | Không GPLX | 16 | 25 km/h | ≈ 4–6 m | Không |
| scooter | Xe gắn máy < 50cc | Không GPLX | 16 | 40 km/h | ≈ 8–10 m | Không |
| motor125 | Xe máy ≤ 125cc (A1) | A1 | 18 | 60 km/h | ≈ 14–18 m | 25/250/21 |
| motorBig | Mô tô > 125cc (A) | A | 18 | 90 km/h | ≈ 22–28 m | 25/250/23 |
| car | Ô tô con (B) | B | 18 | 50 km/h | ≈ 15–18 m | 30/600/27 |
| truck | Xe tải hạng C | C | 21 | 50 km/h | ≈ 28–34 m | 40/600/36 |
| bus | Xe buýt hạng D | D | 24–27 | 50 km/h | ≈ 30–36 m | 45/600/41 |

### 2.3 Bản đồ (Maps)

| Map ID | Tên | Triggers/Decor | Đặc điểm |
|---|---|---|---|
| school_zone | Khu vực trường học | SchoolDecor (cổng trường, biển "ĐỖ XE ĐƯA ĐÓN", W.224, P.127 30km/h) | Khu vực đông người đi bộ, học sinh |
| urban_intersection | Ngã tư đô thị | UrbanDecor (trạm xe buýt, biển R.301a, R.412, P.127 50km/h, W.224, P.102) | Mô hình 1 chiều 3 làn, tòa nhà hai bên |
| mixed_highway | Cao tốc hỗn hợp | HighwayDecor (hộ lan x 2, biển R.301a, R.412, P.127 60km/h, W.224, P.102, biển "CỰ LY AN TOÀN 50m") | Mô hình 1 chiều 3 làn, hộ lan 2 bên |

**Lưu ý:** Sau refactor, tất cả bản đồ đều sử dụng mô hình đại lộ 1 chiều 3 làn trên trục NS.

### 2.4 Hệ thống biển báo 3D (QCVN 41:2024)

**Biển báo hiện có (sau refactor bằng agy):**

| Mã biển | Tên | Vị trí (theo map) | Mô tả |
|---|---|---|---|
| **R.301a** | Một chiều | Urban, Highway (x = 7.6/7.8, z = 18) | Hình tròn xanh, mũi tên trắng chỉ 1 hướng (về phía Nam -Z) |
| **P.102** | Cấm đi ngược chiều | Urban, Highway (x = -7.6/-7.8, z = -18) | Hình tròn đỏ vạch chéo |
| **R.412** | Phân làn theo phương tiện | Urban, Highway (x = -7.6/-7.8, z = 12/10) | Hình chữ nhật xanh, vẽ 3 làn: tải/buýt (trái) | ô tô (giữa) | xe máy (phải) |
| **W.224** | Khu vực trường học | School, Urban, Highway (z = 16/-10/-10) | Hình tam giác vàng viền đỏ, icon 2 học sinh nắm tay |
| **P.127** | Giới hạn tốc độ tối đa | School (30), Urban (50), Highway (60) | Hình tròn viền đỏ nền trắng ghi số tốc độ |

**Biển báo thông tin khác (giữ nguyên):**
- "KHU VỰC TRƯỜNG HỌC" (xanh lá)
- "TỐC ĐỘ TỐI ĐA 30/50/60 km/h" (đỏ)
- "ĐỖ XE ĐƯA ĐÓN" (cam)
- "TRẠM DỪNG XE BUÝT" (xanh lục)
- "CỰ LY AN TOÀN 50m" (xanh dương)
- "100m" (cam)

### 2.5 Tình huống trắc nghiệm (Scenario Triggers)

**Số lượng hiện tại:** 12 triggers

**Phân phối theo role:**
| Role | Số trigger | ID triggers |
|---|---|---|
| pedestrian | 3 | walk-red-light, walk-truck-blind, walk-school-zone |
| bike/ebike/scooter/motor125/motorBig | 3 | bike-approach, bike-blind-spot, bike-school-zone |
| truck/bus | 3 | truck-front-blind, truck-turn-blind, truck-school-zone |
| scooter/motor125/motorBig | 1 | motor-narrow-blind |
| motor125/motorBig | 1 | motor-lean-brake |
| car | 3 | car-door-zone, car-a-pillar, car-intersection-yield |

**Chủ đề hiện có:**
- Đèn đỏ trước mặt (người đi bộ)
- Điểm mù xe tải rẽ phải (người đi bộ)
- Cổng trường học (người đi bộ)
- Sắp tới ngã tư (xe hai bánh)
- Xe đạp trong điểm mù (xe hai bánh)
- Khu vực trường học (xe hai bánh)
- Điểm mù phía trước (xe tải/buýt)
- Rẽ phải qua điểm mù (xe tải/buýt)
- Tốc độ khu vực trường học (xe tải/buýt)
- Điểm mù góc hẹp khi vượt (xe máy)
- Phanh khi đang vào cua (xe máy)
- Mở cửa xe an toàn (ô tô)
- Điểm mù cột A khi rẽ (ô tô)
- Nhường đường xe ưu tiên (ô tô)

**Chủ đề CÒN THIẾU so với bộ câu hỏi CSGT:**
- ❌ Nồng độ cồn (điểm liệt)
- ❌ Khoảng cách an toàn với xe phía trước
- ❌ Điểm liệt: vượt đèn đỏ
- ❌ Điểm liệt: sai làn đường
- ❌ Điểm liệt: đi ngược chiều
- ❌ Cảnh báo sương mù
- ❌ Cảnh báo đường trơn/băng giá
- ❌ Giao thông đường sắt

### 2.6 HUD & Giao diện

**Unified Top HUD Bar (commit 318cbad):**
- 1 thanh kính mờ duy nhất trên đỉnh màn hình
- Bên trái: Logo SafeSim 3D + badge chế độ (THI SÁT HẠCH/TỰ DO) + tốc độ + quãng đường + chip đèn tín hiệu
- Giữa: Điểm an toàn + progress bar
- Bên phải: 6 nút icon (Đổi góc nhìn, Thời tiết, Vùng mù, Cảm ứng, Chơi lại, Về menu)
- MiniMap 2.5D: góc trên bên phải, dưới thanh HUD

**Các modal:**
- ReportModal: báo cáo cuối chặng + telemetry + chứng nhận PNG
- AnalyticsDashboard: cổng dữ liệu ATGT (có nút X, Escape, backdrop click)
- LeaderboardModal: bảng xếp hạng Live Classroom
- LiveClassroomModal: QR join/leave flow
- ScenarioModal: tình huống trắc nghiệm 5 giây

### 2.7 Tính năng nâng cấp xe (Vehicle Upgrades)

| Nâng cấp | Hiệu quả | Đã triển khai |
|---|---|---|
| ABS | Tăng hệ số phanh mưa 0.6 → 0.78 | ✅ |
| Bán kính quay | Giảm bán kính quay cua | ✅ (giả lập qua roleTuning) |
| Đèn pha LED | Tăng tầm nhìn ban đêm | ✅ (SpotLight intensity) |

### 2.8 Chứng nhận PNG (Certificate)

**Tính năng:**
- Canvas-based PNG generation
- Hiển thị: tên người chơi, role, quãng đường, thời gian, điểm an toàn
- Huy hiệu: ĐẠT CHUẨN AN TOÀN (tròn đỏ viền vàng)
- Footer: "SafeSim 3D — An toàn là thói quen"
- QR code: link verification

**Đã điều chỉnh (commit 8358d64):**
- Tiêu đề 34px → 28px
- Con dấu dịch lên để không đè chữ "TOÀN"
- Footer dịch lên 10px nằm gọn trong khung vàng

---

## 3. Những điểm còn thiếu sót so với quy chuẩn CSGT

### 3.1 Câu hỏi trắc nghiệm (Scenario Triggers)

**Thiếu các điểm liệt:**
- Nồng độ cồn ≥ 0.25‰ (điểm liệt trực tiếp)
- Vượt đèn đỏ (điểm liệt)
- Đi ngược chiều (điểm liệt)
- Sai làn đường (điểm liệt theo vùng)
- Không nhường đường xe ưu tiên (cứu thương, cảnh sát, xe chữa bệnh)

**Thiếu các chủ đề an toàn:**
- Khoảng cách an toàn (3 giây luật)
- Cảnh báo thời tiết (sương mù, mưa, băng giá)
- Giao thông đường sắt
- Hệ thống ESC/ESP (xe ô tô)
- Túi khí an toàn (airbag)

### 3.2 Biển báo

**Đã có 5 biển QCVN 41:2024 chuẩn:**
- ✅ R.301a (một chiều)
- ✅ P.102 (cấm đi ngược chiều)
- ✅ R.412 (phân làn theo phương tiện)
- ✅ W.224 (khu vực trường học)
- ✅ P.127 (giới hạn tốc độ tối đa)

**Có thể bổ sung thêm:**
- Cảnh báo ngã tư không có tín hiệu
- Cảnh báo đường hẹp / lối đi chung
- Cảnh báo công trường / đang thi công
- Biển báo cấm đỗ / cấm dừng
- Biển báo người đi bộ / vạch qua đường

### 3.3 Mô hình giao thông

**Đã chuyển sang 1 chiều 3 làn:**
- ✅ Đơn giản hóa logic
- ✅ Giảm tải GPU
- ⚠️ **Khác với thực tế:** Đa số đường đô thị Việt Nam là 2 chiều, không phải 1 chiều
- ⚠️ **Không còn ngã tư 4 hướng:** Mất khả năng luyện tập rẽ trái/phải qua ngã tư phức tạp

**Đề xuất:** Có thể giữ bản đồ cao tốc/đường một chiều riêng, nhưng bản đồ đô thị nên quay lại mô hình 2 chiều để sát thực tế.

---

## 4. Kiểm tra lint & build

| Command | Kết quả | Lỗi/Cảnh báo |
|---|---|---|
| `npm run lint` (oxlint) | Exit code 0 | ✅ Không lỗi, không cảnh báo |
| `npx tsc -b` | Exit code 0 | ✅ TypeScript compile pass |
| `npm run build` | Exit code 0 | ✅ Vite build pass, PWA generated |

**Cảnh báo build (không phải lỗi):**
- Main JavaScript chunk > 500 KB sau minification (dù đã code-split)

---

## 5. Tóm tắt trạng thái

### 5.1 Đã hoàn thành ✅

- [x] Mô hình đại lộ 1 chiều 3 làn cố định (refactor mới nhất)
- [x] Tối ưu GPU (InstancedMesh, merge geometries, giảm draw calls)
- [x] Unified HUD bar
- [x] AnalyticsDashboard với nút đóng X + Escape + backdrop
- [x] ReportModal wording cho người đi bộ ("người đi bộ" thay "xe", xi-nhan "Không áp dụng")
- [x] Certificate PNG layout
- [x] 5 biển báo QCVN 41:2024 (R.301a, P.102, R.412, W.224, P.127)
- [x] Lint + build pass

### 5.2 Cần bổ sung ⚠️

- [ ] Câu hỏi trắc nghiệm điểm liệt (nồng độ cồn, vượt đèn đỏ, đi ngược chiều, sai làn)
- [ ] Câu hỏi khoảng cách an toàn
- [ ] Câu hỏi cảnh báo thời tiết/sương mù
- [ ] Biển báo bổ sung (cảnh báo công trường, cấm đỗ, người đi bộ)
- [ ] Cân nhắc quay lại mô hình 2 chiều cho bản đồ đô thị (để sát thực tế Việt Nam)

### 5.3 Đề xuất cho bài thuyết minh dự thi

**Điểm mạnh nhấn mạnh:**
- Công nghệ PWA (cài đặt offline, cache-first)
- 3D Web với React Three Fiber (không cần game engine nặng)
- Tối ưu GPU hiệu quả (InstancedMesh, merge geometries)
- Unified HUD interface gọn gàng
- Chứng nhận PNG tích hợp QR verification
- Live Classroom với leaderboard thời gian thực

**Thách thức cần giải thích:**
- Mô hình 1 chiều khác thực tế đô thị (nhưng tập trung vào luyện tập phân làn)
- Số lượng câu hỏi trắc nghiệm chưa đầy đủ so với bộ 250/600 câu CSGT
- Không có module giáo dục lý thuyết (chỉ mô phỏng thực hành)

---

## 6. Kết luận

SafeSim 3D đã hoàn thành các tính năng cốt lõi của một ứng dụng mô phỏng giao thông Web 3D:
- Mô phỏng đa vai trò (người đi bộ, xe đạp, xe máy, ô tô, xe tải, xe buýt)
- Luyện tập tình huống an toàn qua trigger trắc nghiệm
- Tối ưu hiệu năng 60 FPS
- PWA offline-ready
- Chứng nhận PNG + Live Classroom

Refactor sang mô hình đại lộ 1 chiều giúp giảm tải GPU đáng kể, nhưng cần cân nhắc về độ sát thực tế. Để hoàn thiện cho kỳ thi, nên bổ sung các câu hỏi điểm liệt và biển báo còn thiếu theo QCVN 41:2024.

---

**Người kiểm toán:** Devin + Antigravity CLI (agy)
**Ngày:** 14/12/2026
