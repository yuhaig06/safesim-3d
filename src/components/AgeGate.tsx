import { useState } from 'react'
import { ArrowLeft, BarChart3, Bike, Building2, Bus, Car, CheckCircle2, Clock3, Eye, Gauge, GraduationCap, MapPin, Medal, PersonStanding, QrCode, Route, School, ShieldAlert, ShieldCheck, Sparkles, Truck, User, Users, Wrench, Zap, type LucideIcon } from 'lucide-react'
import { MAP_LIST } from '../data/maps'
import { ageGroups, roleDescriptions, roleLabels, roleMeta, rolesByAge } from '../game/content'
import type { AgeGroup, GameTier, MapId, PlayerProfile, Role, VehicleUpgrades } from '../game/types'

const roleIcons: Record<Role, LucideIcon> = {
  pedestrian: PersonStanding,
  bike: Bike,
  ebike: Zap,
  scooter: Bike,
  motor125: Gauge,
  motorBig: Gauge,
  car: Car,
  truck: Truck,
  bus: Bus,
}

const mapIcons: Record<MapId, LucideIcon> = {
  school_zone: School,
  urban_intersection: Building2,
  mixed_highway: Route,
}

interface AgeGateProps {
  onStart: (profile: PlayerProfile) => void
  onShowLeaderboard?: () => void
  onShowAnalytics?: () => void
  onCreateClassroom?: () => void
  onJoinClassroom?: (code: string, name: string) => Promise<boolean | 'ok' | 'no-room' | 'error'>
  onLeaveClassroom?: () => void
}

function roomCodeFromUrl() {
  try {
    return new URLSearchParams(window.location.search).get('room')?.trim().toUpperCase() ?? ''
  } catch {
    return ''
  }
}

export function AgeGate({ onStart, onShowLeaderboard, onShowAnalytics, onCreateClassroom, onJoinClassroom, onLeaveClassroom }: AgeGateProps) {
  const [ageGroup, setAgeGroup] = useState<AgeGroup | null>(null)
  const [role, setRole] = useState<Role | null>(null)
  const [mapId, setMapId] = useState<MapId>('urban_intersection')
  const [examMode, setExamMode] = useState(false)
  const [quickQuiz, setQuickQuiz] = useState(true)
  const [tier, setTier] = useState<GameTier>('premium')
  const [upgrades, setUpgrades] = useState<VehicleUpgrades>({ abs: true, radar: true, led: true })
  const [roomCode, setRoomCode] = useState(roomCodeFromUrl)
  const [studentName, setStudentName] = useState('')
  const [joining, setJoining] = useState(false)
  const [joinedRoom, setJoinedRoom] = useState<string | null>(null)
  const [joinError, setJoinError] = useState<string | null>(null)

  const roles = ageGroup ? rolesByAge[ageGroup] : []
  const canStart = ageGroup !== null && role !== null

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-sky-950 to-emerald-950 px-4 py-8 text-slate-100">
      <div className="mx-auto flex max-w-5xl flex-col gap-8">
        <header className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-300/30">
            <ShieldAlert className="h-9 w-9" />
          </div>
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-300">SafeSim 3D</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight md:text-5xl">Mô phỏng giao thông an toàn</h1>
          <p className="mx-auto mt-3 max-w-2xl text-slate-300">
            Trải nghiệm không gian ngã tư 3D, nhận diện điểm mù xe tải/xe buýt và luyện thói quen ra quyết định an toàn.
          </p>
        </header>

        <section className="rounded-3xl border border-amber-300/30 bg-amber-400/10 p-5 text-amber-100">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-amber-300" />
            <div>
              <h2 className="font-bold">Thông báo an toàn</h2>
              <p className="mt-1 text-sm leading-6">
                Chưa đủ tuổi và chưa có GPLX tuyệt đối không điều khiển phương tiện thực tế. Ứng dụng này chỉ mô phỏng để học tập,
                không thay thế đào tạo lái xe hoặc giám sát của người lớn.
              </p>
            </div>
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-300" />
            <h2 className="text-xl font-bold">Chế độ trải nghiệm</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <button
              type="button"
              onClick={() => setTier('basic')}
              className={`rounded-3xl border p-5 text-left transition ${
                tier === 'basic'
                  ? 'border-sky-300 bg-sky-400/15 shadow-lg shadow-sky-950/40 ring-1 ring-sky-300/50'
                  : 'border-slate-700 bg-slate-900/70 hover:border-slate-500'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
                  <ShieldCheck className="h-4 w-4" /> Basic
                </span>
                <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">Phổ cập</span>
              </div>
              <h3 className="mt-2 font-bold text-white">Mô phỏng Tiêu chuẩn</h3>
              <ul className="mt-2 space-y-1 text-xs leading-5 text-slate-400">
                <li>• Đầy đủ hạng GPLX & khóa độ tuổi</li>
                <li>• Vùng mù & thời tiết 3 chế độ</li>
                <li>• Chứng nhận PNG cơ bản</li>
              </ul>
            </button>
            <button
              type="button"
              onClick={() => setTier('premium')}
              className={`relative rounded-3xl border p-5 text-left transition ${
                tier === 'premium'
                  ? 'border-amber-300 bg-gradient-to-br from-amber-500/15 via-rose-900/20 to-slate-900 shadow-lg shadow-amber-950/40 ring-1 ring-amber-300/50'
                  : 'border-slate-700 bg-slate-900/70 hover:border-amber-500/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                  <Sparkles className="h-4 w-4" /> Premium
                </span>
                <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-950">Đề xuất 2026</span>
              </div>
              <h3 className="mt-2 font-bold text-white">Thực chiến & AI Coach</h3>
              <ul className="mt-2 space-y-1 text-xs leading-5 text-slate-300">
                <li>• Nâng cấp xe: ABS, Radar điểm mù, Đèn LED</li>
                <li>• Voice AI cảnh báo tiếng Việt</li>
                <li>• Analytics Dashboard & Phòng lớp QR</li>
              </ul>
            </button>
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-sky-300" />
            <h2 className="text-xl font-bold">1. Chọn nhóm tuổi</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {ageGroups.map((group) => {
              const selected = ageGroup === group.id
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => {
                    setAgeGroup(group.id)
                    setRole(null)
                  }}
                  className={`rounded-3xl border p-5 text-left transition ${
                    selected
                      ? 'border-emerald-300 bg-emerald-400/15 shadow-lg shadow-emerald-950/40'
                      : 'border-slate-700 bg-slate-900/70 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold uppercase tracking-wider text-slate-400">{group.title}</span>
                    <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-bold text-slate-200">{group.range}</span>
                  </div>
                  <p className="mt-4 min-h-12 text-sm leading-6 text-slate-300">{group.description}</p>
                </button>
              )
            })}
          </div>
        </section>

        {ageGroup && (
          <section className="rounded-3xl border border-slate-700 bg-slate-900/70 p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAgeGroup(null)
                    setRole(null)
                  }}
                  className="rounded-full p-2 text-slate-300 hover:bg-slate-800"
                  aria-label="Quay lại chọn nhóm tuổi"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <h2 className="text-xl font-bold">2. Chọn vai trò mô phỏng</h2>
              </div>
              <span className="rounded-full bg-sky-400/15 px-3 py-1 text-xs font-semibold text-sky-200">
                {ageGroups.find((g) => g.id === ageGroup)?.range}
              </span>
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {roles.map((item) => {
                const Icon = roleIcons[item]
                const meta = roleMeta[item]
                const selected = role === item
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setRole(item)}
                    className={`flex flex-col rounded-2xl border p-4 text-left transition ${
                      selected
                        ? 'border-sky-300 bg-sky-400/15 shadow-lg shadow-sky-950/40 ring-1 ring-sky-300/50'
                        : 'border-slate-700 bg-slate-950/60 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${selected ? 'bg-sky-400/20 text-sky-200' : 'bg-slate-800 text-slate-300'}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-white">{roleLabels[item]}</h3>
                        <p className="mt-1 text-xs leading-5 text-slate-400">{roleDescriptions[item]}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300 ring-1 ring-emerald-300/30">
                        GPLX {meta.license}
                      </span>
                      <span className="rounded-full bg-sky-400/15 px-2 py-0.5 text-[11px] font-bold text-sky-300 ring-1 ring-sky-300/30">
                        {meta.topSpeedKmh} km/h
                      </span>
                      <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] font-bold text-amber-300 ring-1 ring-amber-300/30">
                        Phanh {meta.brakeMeters}
                      </span>
                      {meta.minAge > 0 && (
                        <span className="rounded-full bg-rose-400/15 px-2 py-0.5 text-[11px] font-bold text-rose-300 ring-1 ring-rose-300/30">
                          ≥ {meta.minAge} tuổi
                        </span>
                      )}
                      {meta.exam && (
                        <span className="rounded-full bg-violet-400/15 px-2 py-0.5 text-[11px] font-bold text-violet-300 ring-1 ring-violet-300/30">
                          LT {meta.exam.questions}c • đạt {meta.exam.passScore} • {meta.exam.minutes}p
                        </span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
            <div className="mt-4 flex items-start gap-2 rounded-2xl border border-amber-300/20 bg-amber-400/5 p-3 text-xs leading-5 text-amber-100/90">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <p>
                Người từ đủ 16 tuổi được điều khiển xe gắn máy &lt; 50cc mà không cần GPLX; GPLX hạng A1 (&gt;50–125cc)/A/B yêu cầu đủ 18 tuổi,
                hạng C/D yêu cầu đủ 21 tuổi theo Luật TTATGTĐB. Mô phỏng chỉ để học tập —
                tuyệt đối không điều khiển phương tiện thực tế khi chưa có bằng.
              </p>
            </div>
            <div className="mt-6 border-t border-slate-800 pt-5">
              <div className="mb-3 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-emerald-300" />
                <h3 className="text-lg font-bold">3. Chọn bản đồ thực chiến</h3>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                {MAP_LIST.map((map) => {
                  const Icon = mapIcons[map.id]
                  const selected = mapId === map.id
                  return (
                    <button
                      key={map.id}
                      type="button"
                      onClick={() => setMapId(map.id)}
                      className={`flex flex-col rounded-2xl border p-4 text-left transition ${
                        selected
                          ? 'border-emerald-300 bg-emerald-400/15 shadow-lg shadow-emerald-950/40 ring-1 ring-emerald-300/50'
                          : 'border-slate-700 bg-slate-950/60 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${selected ? 'bg-emerald-400/20 text-emerald-200' : 'bg-slate-800 text-slate-300'}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{map.tagline}</div>
                          <div className="font-bold text-white">{map.title}</div>
                        </div>
                      </div>
                      <p className="mt-2 text-xs leading-5 text-slate-400">{map.description}</p>
                      <div className="mt-2 rounded-lg bg-slate-900/80 px-2 py-1 text-[11px] font-semibold text-sky-300">{map.recommended}</div>
                    </button>
                  )
                })}
              </div>
            </div>
            {tier === 'premium' && role && role !== 'pedestrian' && (
              <div className="mt-5 rounded-2xl border border-amber-300/25 bg-amber-400/5 p-4">
                <div className="mb-3 flex items-center gap-2 text-sm font-bold text-amber-200">
                  <Wrench className="h-4 w-4" /> Nâng cấp phương tiện (Premium)
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {([
                    { key: 'abs' as const, label: 'Phanh ABS', desc: 'Giảm 30% quãng trượt khi mưa' },
                    { key: 'radar' as const, label: 'Radar điểm mù', desc: 'Bíp cảnh báo sớm xe lớn' },
                    { key: 'led' as const, label: 'Đèn LED ma trận', desc: 'Chiếu xa khi trời mưa/đêm' },
                  ]).map((item) => (
                    <label
                      key={item.key}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition ${
                        upgrades[item.key] ? 'border-amber-300/50 bg-amber-400/10' : 'border-slate-700 bg-slate-950/60 opacity-70'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={upgrades[item.key]}
                        onChange={(event) => setUpgrades((prev) => ({ ...prev, [item.key]: event.target.checked }))}
                        className="mt-0.5 h-4 w-4 accent-amber-400"
                      />
                      <span>
                        <span className="block text-xs font-bold text-slate-100">{item.label}</span>
                        <span className="mt-0.5 block text-[10px] leading-4 text-slate-400">{item.desc}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-5 flex flex-col items-center gap-3">
              <button
                type="button"
                disabled={!canStart}
                onClick={() => canStart && ageGroup && role && onStart({ ageGroup, role, mapId, exam: examMode || undefined, tier, upgrades: tier === 'premium' ? upgrades : undefined, quickQuiz: examMode ? undefined : quickQuiz || undefined })}
                className="rounded-2xl bg-emerald-400 px-8 py-3 font-bold text-emerald-950 shadow-lg shadow-emerald-950/40 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
              >
                Bắt đầu mô phỏng
              </button>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Clock3 className="h-4 w-4" />
                Mỗi tình huống có giới hạn thời gian ngắn để rèn phản xạ an toàn
              </div>
              <label className="mt-1 flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-sm text-slate-200 transition hover:border-emerald-300/50">
                <input
                  type="checkbox"
                  checked={examMode}
                  onChange={(event) => setExamMode(event.target.checked)}
                  className="h-4 w-4 accent-emerald-400"
                />
                <span>
                  <span className="font-bold text-emerald-300">Chế độ Thi Sát Hạch</span> — trả lời đúng 5 tình huống liên tiếp,
                  không lỗi nghiêm trọng để nhận huy hiệu & chứng nhận QR
                </span>
              </label>
              {!examMode && (
                <label className="mt-1 flex cursor-pointer items-center gap-3 rounded-2xl border border-sky-300/25 bg-sky-400/5 px-4 py-3 text-sm text-slate-200 transition hover:border-sky-300/50">
                  <input
                    type="checkbox"
                    checked={quickQuiz}
                    onChange={(event) => setQuickQuiz(event.target.checked)}
                    className="h-4 w-4 accent-sky-400"
                  />
                  <span>
                    <span className="font-bold text-sky-300">Câu hỏi nhanh không chặn lái</span> — tình huống hiện dạng thẻ nhỏ,
                    xe vẫn lăn bánh, trả lời bằng chạm hoặc phím 1/2/3 trong 6 giây
                  </span>
                </label>
              )}
              {(onShowLeaderboard || onShowAnalytics) && (
                <div className="mt-1 flex flex-wrap items-center justify-center gap-3">
                  {onShowLeaderboard && (
                    <button
                      type="button"
                      onClick={onShowLeaderboard}
                      className="flex items-center gap-2 rounded-2xl border border-amber-300/40 bg-amber-400/10 px-5 py-2.5 text-sm font-bold text-amber-200 transition hover:bg-amber-400/20"
                    >
                      <Medal className="h-4 w-4" /> Bảng xếp hạng học đường
                    </button>
                  )}
                  {onShowAnalytics && (
                    <button
                      type="button"
                      onClick={onShowAnalytics}
                      className="flex items-center gap-2 rounded-2xl border border-rose-300/40 bg-rose-500/10 px-5 py-2.5 text-sm font-bold text-rose-200 transition hover:bg-rose-500/20"
                    >
                      <BarChart3 className="h-4 w-4" /> Cổng dữ liệu ATGT
                    </button>
                  )}
                </div>
              )}
              {(onCreateClassroom || onJoinClassroom) && (
                <div className="mt-4 rounded-2xl border border-sky-300/25 bg-sky-400/5 p-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-sky-200">
                    <Users className="h-4 w-4" /> Phòng thi Lớp học Trực tuyến
                  </div>
                  <p className="mt-1 text-[11px] leading-5 text-slate-400">
                    Giáo viên tạo phòng & chiếu mã QR — học sinh nhập mã để thi chung, điểm tự động lên bảng của lớp.
                  </p>
                  {onCreateClassroom && (
                    <button
                      type="button"
                      onClick={onCreateClassroom}
                      className="mt-3 flex items-center gap-2 rounded-2xl border border-sky-300/40 bg-sky-500/15 px-5 py-2.5 text-sm font-bold text-sky-100 transition hover:bg-sky-500/25"
                    >
                      <QrCode className="h-4 w-4" /> Giáo viên: Tạo phòng QR
                    </button>
                  )}
                  {onJoinClassroom && !joinedRoom && (
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <input
                        value={roomCode}
                        onChange={(event) => setRoomCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
                        placeholder="Mã phòng 6 ký tự"
                        className="w-full rounded-xl border border-slate-600 bg-slate-950/80 px-3 py-2.5 font-mono text-sm uppercase tracking-[0.25em] text-slate-100 outline-none placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-500 focus:border-sky-300 sm:w-40"
                      />
                      <input
                        value={studentName}
                        onChange={(event) => setStudentName(event.target.value)}
                        placeholder="Tên của bạn (bắt buộc)"
                        className="w-full rounded-xl border border-slate-600 bg-slate-950/80 px-3 py-2.5 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-sky-300 sm:flex-1"
                      />
                      <button
                        type="button"
                        disabled={joining || roomCode.trim().length !== 6 || studentName.trim().length < 2}
                        onClick={async () => {
                          if (studentName.trim().length < 2) {
                            setJoinError('Vui lòng nhập tên của bạn (tối thiểu 2 ký tự).')
                            return
                          }
                          setJoining(true)
                          setJoinError(null)
                          const result = await onJoinClassroom(roomCode, studentName)
                          setJoining(false)
                          if (result === true || result === 'ok') setJoinedRoom(roomCode.trim().toUpperCase())
                          else if (result === 'no-room') setJoinError('Phòng không tồn tại hoặc giáo viên đã đóng phòng — kiểm tra lại mã 6 ký tự.')
                          else setJoinError('Lỗi kết nối mạng — kiểm tra Wi-Fi/4G rồi thử lại.')
                        }}
                        className="flex items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-black text-sky-950 transition hover:bg-sky-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
                      >
                        <User className="h-4 w-4" /> {joining ? 'Đang vào…' : 'Vào lớp'}
                      </button>
                    </div>
                  )}
                  {joinedRoom && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-300/30 bg-emerald-400/10 px-3 py-2.5">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Đã vào phòng <span className="font-mono tracking-widest">{joinedRoom}</span> — điểm tự gửi về bảng giáo viên sau mỗi lượt.
                      </span>
                      {onLeaveClassroom && (
                        <button
                          type="button"
                          onClick={() => {
                            onLeaveClassroom()
                            setJoinedRoom(null)
                            setRoomCode('')
                            setStudentName('')
                          }}
                          className="rounded-lg border border-rose-300/40 bg-rose-500/10 px-3 py-1.5 text-[11px] font-bold text-rose-200 transition hover:bg-rose-500/20"
                        >
                          Rời phòng
                        </button>
                      )}
                    </div>
                  )}
                  {joinError && <div className="mt-2 text-xs font-semibold text-red-300">{joinError}</div>}
                </div>
              )}
            </div>
          </section>
        )}

        <section className="grid gap-3 text-sm text-slate-400 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            <Eye className="mb-2 h-5 w-5 text-sky-300" />
            <p className="font-semibold text-slate-200">Điểm mù động</p>
            <p>Bật/tắt lớp lưới đỏ để thấy vùng xe tải và xe buýt không quan sát được.</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            <Bike className="mb-2 h-5 w-5 text-emerald-300" />
            <p className="font-semibold text-slate-200">Điều khiển an toàn</p>
            <p>Giảm tốc, quan sát hai bên, bật xi-nhan và dừng lại thay vì chạy tốc độ cao.</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            <GraduationCap className="mb-2 h-5 w-5 text-amber-300" />
            <p className="font-semibold text-slate-200">Báo cáo cuối chặng</p>
            <p>Tổng kết lỗi sai, quãng đường phanh và điều luật giao thông Việt Nam liên quan.</p>
          </div>
        </section>
      </div>
    </div>
  )
}
