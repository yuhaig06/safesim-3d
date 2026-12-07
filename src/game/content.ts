import type { AgeGroup, Role, ScenarioTrigger } from './types'

export const ageGroups: { id: AgeGroup; title: string; range: string; description: string }[] = [
  {
    id: 1,
    title: 'Nhóm 1',
    range: '3–10 tuổi',
    description: 'Đi bộ qua đường an toàn cùng người lớn hoặc trong khu vực giám sát.',
  },
  {
    id: 2,
    title: 'Nhóm 2',
    range: '11–17 tuổi',
    description: 'Làm quen với xe đạp và xe đạp điện trong môi trường mô phỏng.',
  },
  {
    id: 3,
    title: 'Nhóm 3',
    range: '18+ tuổi',
    description: 'Đầy đủ hạng GPLX: xe máy A1/A, ô tô B, xe tải C và xe buýt D — tiền sát hạch tư duy an toàn.',
  },
]

export const rolesByAge: Record<AgeGroup, Role[]> = {
  1: ['pedestrian'],
  2: ['bike', 'ebike', 'scooter'],
  3: ['motor125', 'motorBig', 'car', 'truck', 'bus'],
}

export const roleLabels: Record<Role, string> = {
  pedestrian: 'Người đi bộ',
  bike: 'Người đi xe đạp',
  ebike: 'Người đi xe đạp điện',
  scooter: 'Xe gắn máy < 50cc',
  motor125: 'Xe máy ≤ 125cc (A1)',
  motorBig: 'Mô tô > 125cc (A)',
  car: 'Ô tô con (B)',
  truck: 'Xe tải hạng C',
  bus: 'Xe buýt hạng D',
}

export const roleDescriptions: Record<Role, string> = {
  pedestrian: 'Quan sát, giảm tốc và băng qua đúng vạch kẻ dành cho người đi bộ.',
  bike: 'Giữ khoảng cách an toàn, quan sát điểm mù và đi đúng làn đường.',
  ebike: 'Kiểm soát tốc độ, bật xi-nhan và tránh vùng mù của xe tải.',
  scooter: 'Đi đúng làn, giữ khoảng cách với ô tô và chú ý điểm mù góc hẹp.',
  motor125: 'Nghiêng xe khi vào cua, quan sát điểm mù hai bên và gầm cầu vượt.',
  motorBig: 'Xử lý quán tính lớn khi phanh/đánh lái, giữ làn và khoảng cách an toàn.',
  car: 'Nhận diện điểm mù cột A, mở cửa an toàn và nhường đường đúng luật.',
  truck: 'Nhận diện điểm mù đầu xe/hông xe, giảm tốc và nhường đường.',
  bus: 'Xử lý tình huống ở góc nhìn cabin xe buýt hạng D.',
}

export interface ExamSpec {
  questions: number
  pool: number
  passScore: number
  minutes: number
}

export interface RoleMeta {
  license: string
  minAge: number | string
  topSpeedKmh: number
  brakeMeters: string
  exam?: ExamSpec
}

export const roleMeta: Record<Role, RoleMeta> = {
  pedestrian: { license: 'Không GPLX', minAge: 0, topSpeedKmh: 5, brakeMeters: 'Dừng ngay' },
  bike: { license: 'Không GPLX', minAge: 0, topSpeedKmh: 15, brakeMeters: '≈ 1–2 m' },
  ebike: { license: 'Không GPLX', minAge: 16, topSpeedKmh: 25, brakeMeters: '≈ 4–6 m' },
  scooter: { license: 'Không GPLX', minAge: 16, topSpeedKmh: 40, brakeMeters: '≈ 8–10 m' },
  motor125: { license: 'A1', minAge: 18, topSpeedKmh: 60, brakeMeters: '≈ 14–18 m', exam: { questions: 25, pool: 250, passScore: 21, minutes: 19 } },
  motorBig: { license: 'A', minAge: 18, topSpeedKmh: 90, brakeMeters: '≈ 22–28 m', exam: { questions: 25, pool: 250, passScore: 23, minutes: 19 } },
  car: { license: 'B', minAge: 18, topSpeedKmh: 50, brakeMeters: '≈ 15–18 m', exam: { questions: 30, pool: 600, passScore: 27, minutes: 20 } },
  truck: { license: 'C', minAge: 21, topSpeedKmh: 50, brakeMeters: '≈ 28–34 m', exam: { questions: 40, pool: 600, passScore: 36, minutes: 24 } },
  bus: { license: 'D', minAge: '24–27', topSpeedKmh: 50, brakeMeters: '≈ 30–36 m', exam: { questions: 45, pool: 600, passScore: 41, minutes: 26 } },
}

export const scenarioTriggers: ScenarioTrigger[] = [
  {
    id: 'walk-red-light',
    title: 'Đèn đỏ trước mặt',
    prompt:
      'Bạn đang ở đầu vạch kẻ sang đường. Đèn giao thông vừa chuyển đỏ, một chiếc xe tải lớn đang tiến tới nhanh. Bạn nên làm gì?',
    roles: ['pedestrian'],
    x: 8,
    z: 5,
    radius: 2.4,
    options: [
      {
        id: 'wait',
        label: 'Đứng chờ ở vạch dừng',
        detail: 'Giữ vị trí an toàn, quan sát cả hai chiều cho tới khi có tín hiệu an toàn.',
        correct: true,
        consequence: 'Bạn tránh được va chạm và giữ đúng vị trí quan sát.',
        law: 'Luật TTATGTĐB 2024, Điều 11: người tham gia giao thông phải chấp hành tín hiệu đèn giao thông.',
      },
      {
        id: 'run',
        label: 'Chạy nhanh băng qua',
        detail: 'Tăng tốc để vượt qua trước khi xe tải tới.',
        correct: false,
        consequence: 'Tốc độ người đi bộ tăng nhưng khả năng bị xe tải va chạm vẫn rất cao.',
        law: 'Luật TTATGTĐB 2024, Điều 30: chỉ qua đường khi bảo đảm an toàn và tuân thủ tín hiệu.',
      },
      {
        id: 'wave',
        label: 'Vẫy tay rồi bước xuống đường',
        detail: 'Cố ra hiệu cho tài xế xe tải dừng lại.',
        correct: false,
        consequence: 'Vẫy tay không thay thế được tín hiệu giao thông và không bảo đảm xe tải nhìn thấy bạn.',
        law: 'Luật TTATGTĐB 2024, Điều 11: tín hiệu đèn giao thông có thứ tự ưu tiên cao hơn mọi dấu hiệu khác.',
      },
    ],
  },
  {
    id: 'walk-truck-blind',
    title: 'Điểm mù xe tải rẽ phải',
    prompt:
      'Bạn đang đi giữa đường. Một xe tải ở phía xa bắt đầu rẽ phải và đuôi xe đang che khuất bạn trong vùng mù. Hành động an toàn nhất là gì?',
    roles: ['pedestrian'],
    x: 8,
    z: 0,
    radius: 3,
    options: [
      {
        id: 'edge',
        label: 'Dừng lại sát lề đường',
        detail: 'Ra khỏi vùng mù bằng cách đứng ở mép đường, tiếp tục quan sát xe tải.',
        correct: true,
        consequence: 'Bạn thoát khỏi điểm mù và có thể được tài xế nhìn thấy.',
        law: 'Luật TTATGTĐB 2024, Điều 30: người đi bộ phải quan sát xe đang đi tới và chỉ qua đường khi an toàn.',
      },
      {
        id: 'continue',
        label: 'Tiếp tục đi thẳng',
        detail: 'Giữ nguyên hướng vì nghĩ xe tải sẽ nhường đường.',
        correct: false,
        consequence: 'Bạn vẫn nằm trong điểm mù hông/đuôi xe tải; tài xế có thể không quan sát được bạn.',
        law: 'Luật TTATGTĐB 2024, Điều 12: người điều khiển phương tiện phải quan sát, giảm tốc độ hoặc dừng lại khi tầm nhìn bị hạn chế.',
      },
      {
        id: 'backward',
        label: 'Lùi nhanh về phía sau',
        detail: 'Quay đầu chạy ngược lại nơi vừa đi qua.',
        correct: false,
        consequence: 'Đột ngột đổi hướng khiến tài xế và các xe khác khó dự đoán chuyển động của bạn.',
        law: 'Luật TTATGTĐB 2024, Điều 10: người tham gia giao thông phải đi đúng phần đường và báo hiệu trước khi chuyển hướng.',
      },
    ],
  },
  {
    id: 'walk-school-zone',
    title: 'Cổng trường học',
    prompt:
      'Bạn đã qua được phần đường nguy hiểm và nhìn thấy cổng trường học. Một nhóm học sinh đang chen qua đường gần cổng. Bạn xử lý thế nào?',
    roles: ['pedestrian'],
    x: 8,
    z: -5,
    radius: 2.4,
    options: [
      {
        id: 'crosswalk',
        label: 'Đi chậm trong vạch sang đường',
        detail: 'Giữ khoảng cách với nhóm học sinh và quan sát xe cộ trước khi bước tiếp.',
        correct: true,
        consequence: 'Bạn giảm nguy cơ va chạm và làm gương cho các bạn nhỏ.',
        law: 'Luật TTATGTĐB 2024, Điều 30 và Điều 12: khu vực trường học yêu cầu quan sát, giảm tốc độ, nhường đường.',
      },
      {
        id: 'push',
        label: 'Vọt qua trước nhóm học sinh',
        detail: 'Nhanh chóng đi tiếp để rút ngắn thời gian trên đường.',
        correct: false,
        consequence: 'Tăng áp lực cho nhóm học sinh và dễ gây hỗn loạn tại khu vực đông người.',
        law: 'Luật TTATGTĐB 2024, Điều 10: phải chấp hành quy tắc giao thông và không gây trở ngại cho người tham gia giao thông khác.',
      },
      {
        id: 'phone',
        label: 'Vừa đi vừa xem điện thoại',
        detail: 'Để ý thông báo sau khi ra khỏi đường.',
        correct: false,
        consequence: 'Mất tập trung, chậm phản ứng khi có xe hoặc người đi bộ bất ngờ.',
        law: 'Luật TTATGTĐB 2024, Điều 30: người đi bộ phải quan sát và bảo đảm an toàn khi qua đường.',
      },
    ],
  },
  {
    id: 'bike-approach',
    title: 'Sắp tới ngã tư',
    prompt:
      'Bạn đang đi xe hai bánh và sắp tới ngã tư. Một xe tải lớn đang ở làn bên, có thể che khuất bạn trong điểm mù. Trước khi đi tiếp, bạn phải làm gì?',
    roles: ['bike', 'ebike', 'scooter', 'motor125', 'motorBig'],
    x: 2.2,
    z: 10,
    radius: 2.6,
    options: [
      {
        id: 'check',
        label: 'Giảm tốc, quan sát gương và điểm mù',
        detail: 'Dừng hoặc chậm lại, nhìn rõ vị trí xe tải và đường phía trước trước khi vượt.',
        correct: true,
        consequence: 'Bạn có đủ thời gian nhận diện nguy hiểm và giữ khoảng cách an toàn.',
        law: 'Luật TTATGTĐB 2024, Điều 12: phải quan sát, giảm tốc độ hoặc dừng lại khi tầm nhìn bị hạn chế.',
      },
      {
        id: 'rush',
        label: 'Ga tăng tốc vượt lên',
        detail: 'Nhanh chóng vượt qua xe tải để rút ngắn thời gian cạnh xe.',
        correct: false,
        consequence: 'Xe đạp có thể nằm trong điểm mù hông xe tải trong thời gian dài hơn.',
        law: 'Luật TTATGTĐB 2024, Điều 12: phải giữ tốc độ và khoảng cách phù hợp điều kiện giao thông.',
      },
      {
        id: 'inside',
        label: 'Bám sát đuôi xe tải',
        detail: 'Đi sát phía sau để được xe tải "dẫn đường" qua ngã tư.',
        correct: false,
        consequence: 'Bạn mất tầm nhìn phía trước và không kiểm soát được khoảng cách phanh.',
        law: 'Luật TTATGTĐB 2024, Điều 12: phải chấp hành khoảng cách an toàn tối thiểu với xe phía trước.',
      },
    ],
  },
  {
    id: 'bike-blind-spot',
    title: 'Xe đạp trong điểm mù',
    prompt:
      'Khi đi ngang qua xe tải, bạn nhận ra mình đang ở vùng mù bên phải của tài xế. Tài xế không nhìn thấy bạn. Bạn cần xử lý ra sao?',
    roles: ['bike', 'ebike', 'scooter', 'motor125', 'motorBig'],
    x: 2.2,
    z: 2,
    radius: 2.6,
    options: [
      {
        id: 'fall-back',
        label: 'Giảm tốc, tụt lại phía sau',
        detail: 'Thoát khỏi điểm mù hông bằng cách đi chậm và để xe tải có thể quan sát thấy bạn.',
        correct: true,
        consequence: 'Bạn giảm thời gian ẩn trong điểm mù và tạo điều kiện cho tài xế quan sát.',
        law: 'Luật TTATGTĐB 2024, Điều 12: phải quan sát và bảo đảm tốc độ phù hợp để an toàn giao thông.',
      },
      {
        id: 'accelerate-pass',
        label: 'Tăng tốc vượt qua đầu xe',
        detail: 'Cố thoát khỏi điểm mù bằng cách vượt nhanh.',
        correct: false,
        consequence: 'Vượt trong điểm mù rất nguy hiểm; tài xế có thể chuyển làn hoặc rẽ mà không thấy bạn.',
        law: 'Luật TTATGTĐB 2024, Điều 12: không được chuyển hướng khi tầm nhìn bị hạn chế.',
      },
      {
        id: 'weave',
        label: 'Lách sang trái rồi phải liên tục',
        detail: 'Cố tìm vị trí không bị che khuất.',
        correct: false,
        consequence: 'Chuyển làn đột ngột khiến tài xế và phương tiện khác khó dự đoán, tăng nguy cơ tai nạn.',
        law: 'Luật TTATGTĐB 2024, Điều 10: phải đi đúng làn đường và chấp hành báo hiệu khi chuyển hướng.',
      },
    ],
  },
  {
    id: 'bike-school-zone',
    title: 'Khu vực trường học',
    prompt:
      'Sau ngã tư là khu vực cổng trường học, có học sinh sang đường và người lớn đỗ xe dày đặc. Bạn nên làm gì?',
    roles: ['bike', 'ebike', 'scooter', 'motor125', 'motorBig'],
    x: 2.2,
    z: -10,
    radius: 2.8,
    options: [
      {
        id: 'slow',
        label: 'Giảm tốc, đi chậm và quan sát hai bên',
        detail: 'Giữ khoảng cách với học sinh, người đi bộ và xe đỗ ven đường.',
        correct: true,
        consequence: 'Bạn có phản ứng kịp thời nếu trẻ em hoặc người lớn bất ngờ bước ra.',
        law: 'Luật TTATGTĐB 2024, Điều 12: tại khu vực trường học phải quan sát, giảm tốc độ, nhường đường.',
      },
      {
        id: 'fast',
        label: 'Giữ tốc độ tối đa cho nhanh',
        detail: 'Đi nhanh qua khu vực đông người để tránh cản trở.',
        correct: false,
        consequence: 'Tốc độ cao làm giảm thời gian phản ứng và tăng quãng đường phanh cần thiết.',
        law: 'Luật TTATGTĐB 2024, Điều 12: tốc độ phải phù hợp mật độ giao thông và khu vực đông người.',
      },
      {
        id: 'ignore',
        label: 'Bỏ qua, vẫn nghe nhạc',
        detail: 'Tin rằng khu vực trường học không ảnh hưởng tới người lớn.',
        correct: false,
        consequence: 'Mất tập trung làm tăng nguy cơ đâm vào người đi bộ hoặc xe đạp nhỏ.',
        law: 'Luật TTATGTĐB 2024, Điều 12 và Điều 30: phải quan sát và bảo đảm an toàn cho người đi bộ.',
      },
    ],
  },
  {
    id: 'truck-front-blind',
    title: 'Điểm mù phía trước',
    prompt:
      'Bạn đang lái xe tải/xe buýt và thấy một xe đạp điện đang ở sát đầu xe, khuất trong điểm mù phía trước. Bạn phải làm gì?',
    roles: ['truck', 'bus'],
    x: 3,
    z: 10,
    radius: 3,
    options: [
      {
        id: 'slow-check',
        label: 'Giảm tốc, bấm còi và kiểm tra gương',
        detail: 'Chậm lại để tăng thời gian quan sát, dùng còi và gương để xác nhận vị trí xe đạp.',
        correct: true,
        consequence: 'Bạn giảm tốc độ va chạm và tạo cơ hội cho người đi xe nhận biết xe lớn.',
        law: 'Luật TTATGTĐB 2024, Điều 12: phải quan sát, giảm tốc độ hoặc dừng lại khi tầm nhìn bị hạn chế.',
      },
      {
        id: 'keep-speed',
        label: 'Giữ nguyên tốc độ',
        detail: 'Cho rằng xe đạp điện sẽ tự tránh.',
        correct: false,
        consequence: 'Xe tải có quãng đường phanh dài; tốc độ cao làm tăng nguy cơ tai nạn nghiêm trọng.',
        law: 'Luật TTATGTĐB 2024, Điều 12: phải bảo đảm tốc độ phù hợp và khoảng cách an toàn.',
      },
      {
        id: 'swerve',
        label: 'Bẻ lái gấp sang trái',
        detail: 'Cố tránh xe đạp bằng cách đổi làn đột ngột.',
        correct: false,
        consequence: 'Xe tải trọng lớn khó kiểm soát; bẻ lái gấp có thể gây mất lái hoặc va chạm xe khác.',
        law: 'Luật TTATGTĐB 2024, Điều 10 và Điều 12: phải đi đúng làn đường, chuyển hướng an toàn và phù hợp điều kiện.',
      },
    ],
  },
  {
    id: 'truck-turn-blind',
    title: 'Rẽ phải qua điểm mù',
    prompt:
      'Bạn định rẽ phải tại ngã tư. Một xe máy/xe đạp điện đang tiến vào điểm mù hông phải của xe. Xử lý an toàn là gì?',
    roles: ['truck', 'bus'],
    x: 3,
    z: 2,
    radius: 3,
    options: [
      {
        id: 'yield',
        label: 'Dừng lại, nhường đường và kiểm tra gương',
        detail: 'Không rẽ khi chưa chắc chắn điểm mù đã thông; quan sát gương hông và phía trước.',
        correct: true,
        consequence: 'Bạn tránh được va chạm với xe hai bánh đang khuất trong điểm mù.',
        law: 'Luật TTATGTĐB 2024, Điều 12: phải quan sát, giảm tốc độ hoặc dừng lại khi chuyển hướng và tầm nhìn hạn chế.',
      },
      {
        id: 'turn-fast',
        label: 'Rẽ nhanh cho kịp đèn xanh',
        detail: 'Tận dụng lúc đèn còn xanh để rẽ trước.',
        correct: false,
        consequence: 'Điểm mù hông xe tải có thể che xe hai bánh; rẽ nhanh làm tăng góc va chạm.',
        law: 'Luật TTATGTĐB 2024, Điều 11 và Điều 12: phải chấp hành đèn tín hiệu nhưng vẫn phải đảm bảo an toàn.',
      },
      {
        id: 'honk-only',
        label: 'Chỉ bấm còi rồi rẽ',
        detail: 'Dùng âm thanh thay cho quan sát trực tiếp.',
        correct: false,
        consequence: 'Còi không đảm bảo người đi xe hai bánh nghe thấy hoặc kịp phản ứng.',
        law: 'Luật TTATGTĐB 2024, Điều 12: phải quan sát và giảm tốc độ/dừng lại khi chuyển hướng.',
      },
    ],
  },
  {
    id: 'truck-school-zone',
    title: 'Tốc độ khu vực trường học',
    prompt:
      'Sau ngã tư là cổng trường học, có học sinh sang đường và người lớn qua lại. Với xe tải/xe buýt, bạn phải làm gì?',
    roles: ['truck', 'bus'],
    x: 3,
    z: -10,
    radius: 3.2,
    options: [
      {
        id: 'slow-yield',
        label: 'Giảm tốc tối đa, nhường đường cho người đi bộ',
        detail: 'Giữ tốc độ thấp, quan sát điểm mù và sẵn sàng dừng trước vạch sang đường.',
        correct: true,
        consequence: 'Quãng đường phanh của xe lớn được rút ngắn đáng kể; bạn có thể dừng kịp.',
        law: 'Luật TTATGTĐB 2024, Điều 12: tại khu vực trường học phải quan sát, giảm tốc độ, nhường đường.',
      },
      {
        id: 'maintain',
        label: 'Giữ tốc độ hành trình',
        detail: 'Vì xe lớn khó tăng tốc lại sau khi chậm.',
        correct: false,
        consequence: 'Xe tải/xe buýt cần quãng đường phanh dài; tốc độ cao làm tăng hậu quả va chạm.',
        law: 'Luật TTATGTĐB 2024, Điều 12: phải chấp hành tốc độ và khoảng cách phù hợp điều kiện đường.',
      },
      {
        id: 'pass-close',
        label: 'Đi sát lề để vượt nhanh',
        detail: 'Lách gần người đi bộ để qua khu vực nhanh hơn.',
        correct: false,
        consequence: 'Đi sát người đi bộ làm tăng nguy cơ va chạm, đặc biệt với xe có điểm mù rộng.',
        law: 'Luật TTATGTĐB 2024, Điều 12: phải nhường đường cho người đi bộ tại nơi có vạch kẻ đường.',
      },
    ],
  },
  {
    id: 'motor-narrow-blind',
    title: 'Điểm mù góc hẹp khi vượt',
    prompt:
      'Bạn đang chạy mô tô/xe gắn máy và muốn vượt một ô tô đang đỗ ven đường. Bạn thấy trong gương có xe máy khác phía sau. Khu vực vượt có điểm mù góc hẹp giữa hai xe. Bạn xử lý thế nào?',
    roles: ['scooter', 'motor125', 'motorBig'],
    x: 2.2,
    z: -14,
    radius: 2.8,
    options: [
      {
        id: 'wait-gap',
        label: 'Chờ khoảng trống an toàn rồi mới vượt',
        detail: 'Quan sát gương chiếu hậu, đảm bảo không có xe phía sau và phía trước trước khi chuyển làn vượt.',
        correct: true,
        consequence: 'Bạn vượt trong tầm nhìn rõ ràng, tránh bị xe khác hoặc người mở cửa va chạm.',
        law: 'Luật TTATGTĐB 2024, Điều 10: trước khi chuyển hướng phải quan sát, báo hiệu và bảo đảm an toàn.',
      },
      {
        id: 'overtake-fast',
        label: 'Ga mạnh vượt nhanh qua kẽ hẹp',
        detail: 'Tận dụng tốc độ để luồn qua trước khi ai kịp phản ứng.',
        correct: false,
        consequence: 'Xe hai bánh trong điểm mù góc hẹp rất dễ bị va quệt; phanh gấp khi nghiêng xe dễ mất lái.',
        law: 'Luật TTATGTĐB 2024, Điều 12: phải giữ tốc độ và khoảng cách phù hợp điều kiện đường.',
      },
      {
        id: 'weave',
        label: 'Đánh lái liên tục để tìm đường thoát',
        detail: 'Lắc qua lắc lại giữa hai xe cho "dễ nhìn".',
        correct: false,
        consequence: 'Chuyển hướng đột ngột khi tốc độ cao làm xe mất thăng bằng, tài xế phía sau không dự đoán được.',
        law: 'Luật TTATGTĐB 2024, Điều 10: phải chấp hành báo hiệu và đi đúng làn đường.',
      },
    ],
  },
  {
    id: 'motor-lean-brake',
    title: 'Phanh khi đang vào cua',
    prompt:
      'Bạn đang chạy xe máy vào một cua trái, thân xe đang nghiêng. Bỗng một người đi bộ bước ra từ vệ đường. Bạn cần xử lý thế nào?',
    roles: ['motor125', 'motorBig'],
    x: 2.2,
    z: 14,
    radius: 2.8,
    options: [
      {
        id: 'straighten-brake',
        label: 'Chỉnh thẳng xe rồi mới phanh mạnh',
        detail: 'Thả ga, giảm góc nghiêng thân xe trước khi bóp phanh để tránh trượt ngã.',
        correct: true,
        consequence: 'Bánh xe giữ được độ bám, quãng đường phanh ngắn hơn và bạn dừng an toàn.',
        law: 'Luật TTATGTĐB 2024, Điều 12: phải giảm tốc độ và giữ quyền kiểm soát phương tiện khi gặp nguy hiểm.',
      },
      {
        id: 'brake-leaned',
        label: 'Bóp phanh gấp ngay khi đang nghiêng',
        detail: 'Phản xạ tự nhiên để dừng nhanh nhất.',
        correct: false,
        consequence: 'Phanh gấp lúc nghiêng xe gây mất bám, xe trượt ngang hoặc lật — quán tính lớn khó kiểm soát.',
        law: 'Luật TTATGTĐB 2024, Điều 12: người điều khiển phải giữ phương tiện ổn định và an toàn.',
      },
      {
        id: 'swerving',
        label: 'Bẻ lái né sang phải gấp',
        detail: 'Lách sang làn bên để tránh người đi bộ.',
        correct: false,
        consequence: 'Đổi hướng đột ngột trong cua rất dễ va chạm xe ngược chiều hoặc mất lái.',
        law: 'Luật TTATGTĐB 2024, Điều 10: không được chuyển hướng khi không bảo đảm an toàn.',
      },
    ],
  },
  {
    id: 'car-door-zone',
    title: 'Mở cửa xe an toàn',
    prompt:
      'Bạn lái ô tô và sắp dừng đỗ ven đường. Có xe máy đang chạy song song sát lề. Để mở cửa an toàn, bạn phải làm gì?',
    roles: ['car'],
    x: 3,
    z: -18,
    radius: 3,
    options: [
      {
        id: 'dutch-reach',
        label: 'Dùng tay xa mở cửa + quay đầu kiểm tra',
        detail: 'Kỹ thuật Dutch reach: tay phải với qua người kéo cửa, buộc bạn phải quay đầu nhìn gương và điểm mù trước khi mở.',
        correct: true,
        consequence: 'Bạn phát hiện xe máy trong vùng mở cửa và tránh "dooring" — tai nạn mở cửa kinh điển.',
        law: 'Luật TTATGTĐB 2024, Điều 12: trước khi dừng/đỗ và mở cửa phải quan sát, không gây nguy hiểm cho người và phương tiện khác.',
      },
      {
        id: 'open-fast',
        label: 'Mở cửa nhanh rồi xuống xe',
        detail: 'Coi xe máy sẽ tự tránh được.',
        correct: false,
        consequence: 'Cửa mở đột ngột chắn ngang làn; xe máy sát lề rất dễ va vào cửa xe.',
        law: 'Luật TTATGTĐB 2024, Điều 12: người điều khiển phải quan sát và bảo đảm an toàn khi dừng đỗ.',
      },
      {
        id: 'park-close',
        label: 'Đỗ sát lề nhất có thể rồi mở cửa',
        detail: 'Càng sát lề càng an toàn.',
        correct: false,
        consequence: 'Đỗ sát lề làm cửa mở trực tiếp vào làn xe máy — chính là nguyên nhân dooring phổ biến nhất.',
        law: 'Luật TTATGTĐB 2024, Điều 12: phải chấp hành khoảng cách an toàn khi dừng, đỗ.',
      },
    ],
  },
  {
    id: 'car-a-pillar',
    title: 'Điểm mù cột A khi rẽ',
    prompt:
      'Bạn lái ô tô chuẩn bị rẽ trái qua ngã tư. Một xe máy đang tiến tới từ hướng đối diện, có thể khuất sau cột A (cột kính chắn gió). Bạn phải làm gì?',
    roles: ['car'],
    x: 3,
    z: 6,
    radius: 3,
    options: [
      {
        id: 'lean-check',
        label: 'Nghiêng người về phía trước kiểm tra điểm mù',
        detail: 'Hơi cúi/ nghiêng người nhìn qua vai về phía cột A để xác nhận không có xe hai bánh trước khi rẽ.',
        correct: true,
        consequence: 'Bạn phát hiện xe máy khuất sau cột A và tránh va chạm khi rẽ.',
        law: 'Luật TTATGTĐB 2024, Điều 12: trước khi chuyển hướng phải quan sát kỹ, giảm tốc độ khi cần.',
      },
      {
        id: 'mirror-only',
        label: 'Chỉ nhìn gương chiếu hậu rồi rẽ',
        detail: 'Gương đã đủ, không cần kiểm tra thêm.',
        correct: false,
        consequence: 'Gương không phủ hết vùng mù cột A — xe máy nhỏ có thể hoàn toàn khuất khỏi tầm gương.',
        law: 'Luật TTATGTĐB 2024, Điều 12: phải quan sát trực tiếp khi chuyển hướng ở nơi đông phương tiện.',
      },
      {
        id: 'turn-fast',
        label: 'Rẽ nhanh để qua trước khi xe máy tới',
        detail: 'Tận dụng khe hở để rẽ ngay.',
        correct: false,
        consequence: 'Xe máy trong điểm mù cột A có tốc độ cao; rẽ nhanh làm giảm thời gian phản ứng của cả hai.',
        law: 'Luật TTATGTĐB 2024, Điều 11 và Điều 12: phải chấp hành tín hiệu và bảo đảm an toàn khi chuyển hướng.',
      },
    ],
  },
  {
    id: 'car-intersection-yield',
    title: 'Nhường đường xe ưu tiên',
    prompt:
      'Bạn lái ô tô tới ngã tư có vạch nhường đường. Một xe buýt đang tiến tới và có hành khách cần xuống tại trạm dừng. Bạn xử lý thế nào?',
    roles: ['car'],
    x: 3,
    z: -6,
    radius: 3,
    options: [
      {
        id: 'yield-stop',
        label: 'Dừng lại nhường đường cho xe buýt',
        detail: 'Giảm tốc, dừng trước vạch nhường đường và quan sát người đi bộ ra/vào trạm dừng.',
        correct: true,
        consequence: 'Bạn tuân thủ quy tắc nhường đường và bảo vệ hành khách lên xuống xe buýt.',
        law: 'Luật TTATGTĐB 2024, Điều 12: phải nhường đường cho xe buýt, xe cứu thương và phương tiện ưu tiên theo quy định.',
      },
      {
        id: 'hurry-pass',
        label: 'Tăng tốc vượt qua trước',
        detail: 'Qua nhanh để không bị chặn.',
        correct: false,
        consequence: 'Vượt qua vùng trạm dừng khi xe buýt đang mở cửa rất nguy hiểm cho hành khách.',
        law: 'Luật TTATGTĐB 2024, Điều 12: phải nhường đường và không gây trở ngại cho xe đang dừng đón trả khách.',
      },
      {
        id: 'edge-squeeze',
        label: 'Lách sát lề để đi vòng',
        detail: 'Tránh trạm dừng bằng cách đi sát mép đường.',
        correct: false,
        consequence: 'Đi sát lề có thể va vào người đi bộ và vi phạm làn đường quy định.',
        law: 'Luật TTATGTĐB 2024, Điều 10 và Điều 12: phải đi đúng làn, phần đường và chấp hành báo hiệu.',
      },
    ],
  },
]

export function getTriggersForRole(role: Role) {
  return scenarioTriggers.filter((trigger) => trigger.roles.includes(role))
}

export function getRoleLabel(role: Role) {
  return roleLabels[role]
}
