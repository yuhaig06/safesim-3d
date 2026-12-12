import { useEffect, useMemo, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { Activity, BadgeCheck, BarChart3, BookOpen, BrainCircuit, CarFront, CheckCircle2, Download, Medal, MousePointerClick, Percent, RotateCcw, Ruler, ShieldAlert, Sparkles, Timer, TriangleAlert, EyeOff } from 'lucide-react'
import { roleLabels } from '../game/content'
import type { CoachReport, PracticeSuggestion } from '../services/aiCoach'
import { getPlayerName, saveScore, setPlayerName } from '../services/leaderboard'
import type { PlayerProfile, RoundStats } from '../game/types'

interface ReportModalProps {
  stats: RoundStats
  profile: PlayerProfile
  coach?: CoachReport
  examPassed?: boolean
  examStreak?: number
  onPractice?: (suggestion: PracticeSuggestion) => void
  onOpenAnalytics?: () => void
  onRestart: () => void
  onQuit: () => void
}

function brakingDistance(speedKmh: number, deceleration = 4) {
  const speedMs = speedKmh / 3.6
  return (speedMs * speedMs) / (2 * deceleration)
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, radius)
}

function certIdFor(stats: RoundStats, profile: PlayerProfile) {
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return `SS3D-${profile.role.toUpperCase()}-${stats.score}-${day}`
}

function certPayload(stats: RoundStats, profile: PlayerProfile, certId: string) {
  return `SAFE-SIM-3D | CHUNG NHAN AN TOAN | ${certId} | DIEM ${stats.score}/100 | ${roleLabels[profile.role]} | ${new Date().toLocaleDateString('vi-VN')}`
}

function starPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, spikes: number, outer: number, inner: number) {
  let rot = (Math.PI / 2) * 3
  const step = Math.PI / spikes
  ctx.beginPath()
  ctx.moveTo(cx, cy - outer)
  for (let i = 0; i < spikes; i += 1) {
    ctx.lineTo(cx + Math.cos(rot) * outer, cy + Math.sin(rot) * outer)
    rot += step
    ctx.lineTo(cx + Math.cos(rot) * inner, cy + Math.sin(rot) * inner)
    rot += step
  }
  ctx.lineTo(cx, cy - outer)
  ctx.closePath()
}

function drawSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.strokeStyle = '#facc15'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.arc(0, 0, 62, 0, Math.PI * 2)
  ctx.stroke()
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(0, 0, 52, 0, Math.PI * 2)
  ctx.stroke()
  starPath(ctx, 0, -12, 5, 14, 6)
  ctx.fillStyle = '#facc15'
  ctx.fill()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#facc15'
  ctx.font = 'bold 19px system-ui, sans-serif'
  ctx.fillText('ĐẠT CHUẨN', 0, 16)
  ctx.fillText('AN TOÀN', 0, 38)
  ctx.font = '11px system-ui, sans-serif'
  ctx.fillStyle = 'rgba(250,204,21,0.8)'
  ctx.fillText('SAFESIM 3D', 0, -38)
  ctx.restore()
}

async function downloadCertificate(stats: RoundStats, profile: PlayerProfile, name: string, certId: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 800
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const gradient = ctx.createLinearGradient(0, 0, 1200, 800)
  gradient.addColorStop(0, '#06282e')
  gradient.addColorStop(0.55, '#0f172a')
  gradient.addColorStop(1, '#123047')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // decorative corner flourishes
  ctx.strokeStyle = 'rgba(250,204,21,0.5)'
  ctx.lineWidth = 3
  const flourish = (x: number, y: number, dx: number, dy: number) => {
    ctx.beginPath()
    ctx.moveTo(x + dx * 46, y)
    ctx.quadraticCurveTo(x, y, x, y + dy * 46)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(x + dx * 20, y + dy * 20, 10, dx > 0 ? Math.PI : 0, dx > 0 ? Math.PI * 1.5 : Math.PI * 0.5, dy < 0)
    ctx.stroke()
  }
  flourish(70, 70, 1, 1)
  flourish(1130, 70, -1, 1)
  flourish(70, 730, 1, -1)
  flourish(1130, 730, -1, -1)

  ctx.strokeStyle = '#facc15'
  ctx.lineWidth = 10
  roundedRect(ctx, 36, 36, canvas.width - 72, canvas.height - 72, 30)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'
  ctx.lineWidth = 2.5
  roundedRect(ctx, 58, 58, canvas.width - 116, canvas.height - 116, 22)
  ctx.stroke()

  drawSeal(ctx, 1084, 106)

  // header
  ctx.textAlign = 'center'
  ctx.fillStyle = '#facc15'
  starPath(ctx, canvas.width / 2, 108, 5, 30, 12)
  ctx.fill()
  ctx.font = 'bold 28px system-ui, sans-serif'
  ctx.fillStyle = '#fde68a'
  ctx.fillText('CHỨNG NHẬN HOÀN THÀNH HÀNH TRÌNH AN TOÀN', canvas.width / 2, 174)
  ctx.font = '23px system-ui, sans-serif'
  ctx.fillStyle = '#cbd5e1'
  ctx.fillText('SafeSim 3D • Sáng kiến An toàn Giao thông 2026', canvas.width / 2, 216)

  ctx.strokeStyle = 'rgba(250,204,21,0.4)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(220, 252)
  ctx.lineTo(980, 252)
  ctx.stroke()

  // recipient
  const displayName = name.trim() || 'Người chơi SafeSim'
  ctx.fillStyle = '#fbbf24'
  ctx.font = 'bold 60px system-ui, sans-serif'
  ctx.fillText(displayName, canvas.width / 2, 322)

  // stats glass card
  roundedRect(ctx, 210, 356, 780, 84, 20)
  ctx.fillStyle = 'rgba(255,255,255,0.07)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.fillStyle = '#e2e8f0'
  ctx.font = '24px system-ui, sans-serif'
  ctx.fillText(`Vai trò: ${roleLabels[profile.role]}`, 400, 396)
  ctx.fillText(`Điểm an toàn: ${stats.score}/100`, 800, 396)
  ctx.fillText(`Quãng đường: ${Math.round(stats.distanceMeters)} m`, 400, 440)
  ctx.fillText(`Thời gian: ${Math.round(stats.durationSeconds)} giây`, 800, 440)

  // bottom-left column
  ctx.textAlign = 'left'
  ctx.fillStyle = '#e2e8f0'
  ctx.font = '26px system-ui, sans-serif'
  ctx.fillText(`Ngày cấp: ${new Date().toLocaleDateString('vi-VN')}`, 100, 520)
  ctx.fillStyle = '#94a3b8'
  ctx.font = '19px ui-monospace, monospace'
  ctx.fillText(`Mã xác thực: ${certId}`, 100, 560)
  ctx.fillStyle = 'rgba(148,163,184,0.85)'
  ctx.font = '17px system-ui, sans-serif'
  ctx.fillText('Mô phỏng giáo dục — không thay thế giấy phép lái xe', 100, 620)
  ctx.fillText('hoặc đào tạo thực hành.', 100, 648)

  // bottom-right: QR
  try {
    const dataUrl = await QRCode.toDataURL(certPayload(stats, profile, certId), { width: 300, margin: 1 })
    const img = new Image()
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('qr load failed'))
      img.src = dataUrl
    })
    ctx.fillStyle = '#ffffff'
    roundedRect(ctx, 872, 478, 176, 176, 16)
    ctx.fill()
    ctx.drawImage(img, 884, 490, 152, 152)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#facc15'
    ctx.font = 'bold 19px system-ui, sans-serif'
    ctx.fillText('QUÉT ĐỂ XÁC THỰC', 960, 700)
  } catch {
    /* QR unavailable — certificate still downloads */
  }

  // footer strip
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(226,232,240,0.6)'
  ctx.font = '18px system-ui, sans-serif'
  ctx.fillText('SafeSim 3D — An toàn là thói quen', canvas.width / 2, 716)

  canvas.toBlob((blob) => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `safesim-chung-nhan-${displayName.replace(/\s+/g, '-').toLowerCase()}.png`
    link.click()
    URL.revokeObjectURL(url)
  }, 'image/png')
}

function CertificatePanel({ stats, profile, examPassed, name, onNameChange }: { stats: RoundStats; profile: PlayerProfile; examPassed?: boolean; name: string; onNameChange: (value: string) => void }) {
  const certId = useMemo(() => certIdFor(stats, profile), [stats, profile])
  const [qrUrl, setQrUrl] = useState('')
  useEffect(() => {
    let cancelled = false
    QRCode.toDataURL(certPayload(stats, profile, certId), { width: 240, margin: 1 })
      .then((url) => {
        if (!cancelled) setQrUrl(url)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [stats, profile, certId])
  return (
    <section className="mt-6 rounded-3xl border border-amber-300/40 bg-gradient-to-br from-amber-400/15 via-slate-900 to-emerald-500/10 p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-300/20 text-amber-200">
            <Medal className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-xl font-black text-amber-100">
              {examPassed ? 'Chứng nhận ĐỖ SÁT HẠCH SafeSim 3D' : 'Chứng nhận Hoàn thành Hành trình An toàn SafeSim 3D'}
            </h3>
            <p className="mt-1 text-sm leading-6 text-slate-300">
              {examPassed
                ? 'Bạn đã vượt qua 5 tình huống sát hạch liên hoàn không lỗi nghiêm trọng.'
                : `Điểm ${stats.score}/100 đạt ngưỡng chứng nhận. Nhập tên để tạo ảnh PNG có mã QR xác thực.`}
            </p>
            {qrUrl && (
              <div className="mt-3 flex items-center gap-3 rounded-2xl bg-white/95 p-2 w-fit">
                <img src={qrUrl} alt="QR xác thực chứng nhận" className="h-16 w-16" />
                <div className="pr-2 text-[10px] font-mono leading-4 text-slate-700">{certId}</div>
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
            placeholder="Tên người chơi"
            className="w-full rounded-2xl border border-slate-600 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-amber-300 sm:w-56"
          />
          <button
            type="button"
            onClick={() => void downloadCertificate(stats, profile, name, certId)}
            className="flex items-center justify-center gap-2 rounded-2xl bg-amber-300 px-5 py-3 text-sm font-black text-amber-950 transition hover:bg-amber-200"
          >
            <Download className="h-4 w-4" /> Tải PNG
          </button>
        </div>
      </div>
    </section>
  )
}

const riskStyles: Record<CoachReport['riskLevel'], { label: string; cls: string }> = {
  low: { label: 'RỦI RO THẤP', cls: 'border-emerald-300/40 bg-emerald-400/10 text-emerald-200' },
  medium: { label: 'RỦI RO TRUNG BÌNH', cls: 'border-amber-300/40 bg-amber-400/10 text-amber-200' },
  high: { label: 'RỦI RO CAO', cls: 'border-red-300/40 bg-red-400/10 text-red-200' },
}

const severityStyles: Record<CoachReport['findings'][number]['severity'], string> = {
  high: 'bg-red-400/15 text-red-200',
  medium: 'bg-amber-400/15 text-amber-200',
  low: 'bg-sky-400/15 text-sky-200',
}

export function ReportModal({ stats, profile, coach, examPassed, examStreak, onPractice, onOpenAnalytics, onRestart, onQuit }: ReportModalProps) {
  const grade = stats.score >= 85 ? 'Xuất sắc' : stats.score >= 65 ? 'Khá an toàn' : stats.score >= 40 ? 'Cần cải thiện' : 'Nguy hiểm'
  const gradeColor = stats.score >= 85 ? 'text-emerald-300' : stats.score >= 65 ? 'text-sky-300' : stats.score >= 40 ? 'text-amber-300' : 'text-red-300'
  const dryDistance = brakingDistance(stats.maxSpeedKmh, 4)
  const wetDistance = brakingDistance(stats.maxSpeedKmh, 2)
  const isPedestrian = profile.role === 'pedestrian'
  const brakingSubject = isPedestrian ? 'người đi bộ'
    : profile.role === 'bike' ? 'xe đạp'
    : profile.role === 'ebike' ? 'xe đạp điện'
    : profile.role === 'scooter' ? 'xe gắn máy'
    : profile.role === 'motor125' ? 'xe máy'
    : profile.role === 'motorBig' ? 'mô tô phân khối lớn'
    : profile.role === 'car' ? 'ô tô'
    : profile.role === 'truck' ? 'xe tải'
    : profile.role === 'bus' ? 'xe buýt'
    : 'xe'

  // Tên người chơi dùng cho chứng nhận + bảng xếp hạng học đường.
  // Ưu tiên tên đã lưu trước đó, fallback sang tên phòng lớp học (nếu có).
  const [playerName, setPlayerNameState] = useState(() => getPlayerName(profile.roomName))
  const savedToBoardRef = useRef(false)

  // Chỉ ghi danh bảng xếp hạng khi có tên thật hợp lệ (≥ 2 ký tự, đã trim).
  // Nếu bỏ trống → không lưu điểm lên bảng (điểm vẫn hiển thị trong báo cáo).
  useEffect(() => {
    if (savedToBoardRef.current) return
    const trimmed = playerName.trim()
    if (trimmed.length < 2) return
    savedToBoardRef.current = true
    setPlayerName(trimmed)
    saveScore({
      score: stats.score,
      role: profile.role,
      mapId: profile.mapId,
      exam: profile.exam === true,
      name: trimmed,
      date: Date.now(),
      timeSeconds: Math.round(stats.durationSeconds),
    })
  }, [playerName, stats, profile])

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-slate-700 bg-slate-950/95 p-6 text-slate-100 shadow-2xl">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">
              <ShieldAlert className="h-4 w-4" /> Báo cáo cuối chặng
            </div>
            <h2 className="mt-2 text-3xl font-black">{roleLabels[profile.role]}</h2>
            <p className="mt-1 text-sm text-slate-400">Mô phỏng đã hoàn tất. Dưới đây là phân tích an toàn và căn cứ pháp lý.</p>
          </div>
          <div className="rounded-2xl border border-slate-700 bg-slate-900 px-5 py-4 text-center">
            <div className={`text-4xl font-black ${gradeColor}`}>{stats.score}</div>
            <div className="text-xs uppercase tracking-wider text-slate-400">điểm an toàn</div>
            <div className={`mt-1 text-sm font-bold ${gradeColor}`}>{grade}</div>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
            <div className="text-xs text-slate-400">Thời gian</div>
            <div className="mt-1 text-2xl font-black">{Math.round(stats.durationSeconds)}s</div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
            <div className="text-xs text-slate-400">Quãng đường</div>
            <div className="mt-1 text-2xl font-black">{Math.round(stats.distanceMeters)}m</div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
            <div className="text-xs text-slate-400">Tốc độ tối đa</div>
            <div className="mt-1 text-2xl font-black">{Math.round(stats.maxSpeedKmh)} km/h</div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
            <div className="text-xs text-slate-400">Lỗi/va chạm</div>
            <div className="mt-1 text-2xl font-black">{stats.mistakes.length + stats.collisions}</div>
          </div>
        </div>

        <section className="mt-6 rounded-3xl border border-sky-300/20 bg-sky-400/10 p-5">
          <div className="flex items-center gap-2 font-bold text-sky-200">
            <Ruler className="h-5 w-5" /> Quãng đường phanh ước tính
          </div>
          <p className="mt-2 text-sm leading-6 text-sky-100/90">
            Với tốc độ tối đa {Math.round(stats.maxSpeedKmh)} km/h, {brakingSubject} cần khoảng <strong>{dryDistance.toFixed(1)} m</strong> để dừng trên mặt đường khô
            (giả sử giảm tốc 4 m/s²) và <strong>{wetDistance.toFixed(1)} m</strong> khi đường ướt (giảm tốc 2 m/s²). Vì vậy, giảm tốc sớm và giữ khoảng cách an toàn là bắt buộc.
          </p>
          <p className="mt-2 text-xs text-sky-200/80">Công thức: d = v² / (2a), trong đó v là vận tốc (m/s), a là gia tốc hãm.</p>
        </section>

        <section className="mt-6">
          <div className="mb-3 flex items-center gap-2 font-bold">
            {stats.mistakes.length === 0 ? <CheckCircle2 className="h-5 w-5 text-emerald-300" /> : <TriangleAlert className="h-5 w-5 text-amber-300" />}
            Tổng kết lỗi sai
          </div>
          {stats.mistakes.length === 0 ? (
            <div className="rounded-2xl border border-emerald-300/30 bg-emerald-400/10 p-4 text-emerald-100">
              Bạn không ghi nhận lỗi quyết định trong chặng mô phỏng. Hãy tiếp tục giữ thói quen quan sát, giảm tốc và tôn trọng tín hiệu giao thông.
            </div>
          ) : (
            <div className="grid gap-3">
              {stats.mistakes.map((mistake, index) => (
                <article key={`${mistake.triggerId}-${index}`} className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                  <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                    <h3 className="font-bold text-white">{mistake.title}</h3>
                    <span className="rounded-full bg-red-400/15 px-3 py-1 text-xs font-bold text-red-200">Đã chọn: {mistake.selected}</span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-300">{mistake.prompt}</p>
                  <div className="mt-3 grid gap-2 text-sm md:grid-cols-2">
                    <div className="rounded-xl bg-emerald-400/10 p-3 text-emerald-100">
                      <span className="font-bold">Đáp án đúng:</span> {mistake.correct}
                    </div>
                    <div className="rounded-xl bg-slate-800/80 p-3 text-slate-300">
                      <span className="font-bold text-slate-100">Hậu quả:</span> {mistake.consequence}
                    </div>
                  </div>
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300/20 bg-amber-400/10 p-3 text-amber-100">
                    <BookOpen className="mt-0.5 h-4 w-4 shrink-0" />
                    <p className="text-xs leading-5">{mistake.law}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {stats.telemetry && (
          <section className="mt-6 rounded-3xl border border-violet-300/25 bg-violet-500/10 p-5">
            <div className="flex items-center gap-2 font-bold text-violet-200">
              <Activity className="h-5 w-5" /> Telemetry kỹ thuật
            </div>
            <p className="mt-1 text-xs text-violet-200/70">Chỉ số hành vi được ghi nhận tự động trong suốt lượt mô phỏng.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Timer className="h-4 w-4 text-sky-300" /> Phản xạ phanh TB
                </div>
                <div className="mt-1 text-2xl font-black text-slate-100">
                  {stats.telemetry.avgBrakeReactionMs !== null ? `${stats.telemetry.avgBrakeReactionMs} ms` : '—'}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">từ khi nhận diện chướng ngại đến khi đạp phanh</div>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <EyeOff className="h-4 w-4 text-red-300" /> Thời gian trong vùng mù
                </div>
                <div className="mt-1 text-2xl font-black text-slate-100">{stats.telemetry.blindSpotSeconds.toFixed(1)} s</div>
                <div className="mt-1 text-[11px] text-slate-500">tổng thời gian ẩn trong điểm mù xe tải/xe buýt</div>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Percent className="h-4 w-4 text-emerald-300" /> Tỷ lệ bật xi-nhan
                </div>
                <div className={`mt-1 font-black ${isPedestrian ? 'text-xl text-slate-300' : 'text-2xl text-slate-100'}`}>
                  {isPedestrian
                    ? 'Không áp dụng'
                    : stats.telemetry.blinkerPercent !== null
                      ? `${stats.telemetry.blinkerPercent}%`
                      : '—'}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  {isPedestrian
                    ? 'người đi bộ không sử dụng đèn xi-nhan'
                    : 'lần chuyển hướng có xi-nhan bật trước ≥ 1.5s'}
                </div>
              </div>
            </div>
            {stats.telemetry.avgBrakeReactionMs !== null && stats.telemetry.avgBrakeReactionMs > 1200 && (
              <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300/20 bg-amber-400/10 p-3 text-xs leading-5 text-amber-100">
                <MousePointerClick className="mt-0.5 h-4 w-4 shrink-0" />
                Thời gian phản xạ phanh trung bình cao — hãy quan sát sớm hơn và giảm tốc từ xa khi thấy xe lớn hoặc tín hiệu chuyển vàng.
              </p>
            )}
          </section>
        )}

        {examPassed && (
          <section className="mt-6 flex items-start gap-3 rounded-3xl border border-emerald-300/40 bg-gradient-to-r from-emerald-400/15 to-sky-500/10 p-5">
            <BadgeCheck className="mt-0.5 h-8 w-8 shrink-0 text-emerald-300" />
            <div>
              <h3 className="text-lg font-black text-emerald-200">Huy hiệu ĐỖ SÁT HẠCH — {examStreak ?? 5}/5 tình huống chuẩn</h3>
              <p className="mt-1 text-sm leading-6 text-slate-300">
                Bạn đã trả lời đúng 5 tình huống liên hoàn mà không mắc lỗi nghiêm trọng. Chứng nhận kèm mã QR đã mở khóa bên dưới —
                hãy tải PNG và khoe với thầy cô, bạn bè!
              </p>
            </div>
          </section>
        )}

        {coach && (
          <section className="mt-6 rounded-3xl border border-cyan-300/25 bg-gradient-to-br from-cyan-500/10 to-violet-500/10 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-bold text-cyan-200">
                <BrainCircuit className="h-5 w-5" /> AI Safety Coach — Chẩn đoán rủi ro
              </div>
              <span className={`rounded-full border px-3 py-1 text-xs font-black ${riskStyles[coach.riskLevel].cls}`}>
                {riskStyles[coach.riskLevel].label}
              </span>
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-200">{coach.summary}</p>
            <div className="mt-4 grid gap-2">
              {coach.findings.map((finding, index) => (
                <div key={index} className="flex items-start gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-3">
                  <span className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${severityStyles[finding.severity]}`}>
                    {finding.severity === 'high' ? 'Nghiêm trọng' : finding.severity === 'medium' ? 'Cần chú ý' : 'Gợi ý'}
                  </span>
                  <div>
                    <div className="text-sm font-bold text-white">{finding.title}</div>
                    <div className="mt-0.5 text-xs leading-5 text-slate-400">{finding.detail}</div>
                  </div>
                </div>
              ))}
            </div>
            {coach.practice && onPractice && (
              <button
                type="button"
                onClick={() => onPractice(coach.practice!)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-cyan-400 px-5 py-3 text-sm font-black text-cyan-950 transition hover:bg-cyan-300"
              >
                <Sparkles className="h-4 w-4" /> Luyện tập khắc phục: {coach.practice.label}
              </button>
            )}
          </section>
        )}

        {(stats.score >= 80 || examPassed) && (
          <CertificatePanel stats={stats} profile={profile} examPassed={examPassed} name={playerName} onNameChange={setPlayerNameState} />
        )}

        <section className="mt-6 rounded-3xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-center gap-2 font-bold text-slate-200">
            <CarFront className="h-5 w-5 text-sky-300" /> Lưu ý pháp lý và an toàn
          </div>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-400">
            <li>Người đi bộ chỉ qua đường ở nơi có đèn tín hiệu, vạch kẻ đường và phải tuân thủ tín hiệu chỉ dẫn (Luật TTATGTĐB 2024, Điều 30).</li>
            <li>Người điều khiển phương tiện phải quan sát, giảm tốc độ hoặc dừng lại khi tầm nhìn bị hạn chế, tại khu vực trường học và nơi có người đi bộ (Luật TTATGTĐB 2024, Điều 12).</li>
            <li>Xe đạp điện là xe thô sơ có trợ lực, không được dùng khi chưa đủ tuổi/điều kiện và phải đội mũ bảo hiểm khi tham gia giao thông (Luật TTATGTĐB 2024, Điều 34).</li>
            <li>Điều khiển xe cơ giới không có giấy phép lái xe là hành vi bị nghiêm cấm (Luật TTATGTĐB 2024, Điều 9).</li>
          </ul>
        </section>

        <div className="mt-6 flex flex-col justify-end gap-3 sm:flex-row">
          {onOpenAnalytics && (
            <button type="button" onClick={onOpenAnalytics} className="flex items-center justify-center gap-2 rounded-2xl border border-rose-300/40 bg-rose-500/10 px-6 py-3 font-bold text-rose-200 hover:bg-rose-500/20">
              <BarChart3 className="h-4 w-4" /> Xem dữ liệu ATGT
            </button>
          )}
          <button type="button" onClick={onQuit} className="rounded-2xl border border-slate-700 px-6 py-3 font-bold text-slate-200 hover:bg-slate-900">
            Về menu
          </button>
          <button type="button" onClick={onRestart} className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-6 py-3 font-bold text-emerald-950 hover:bg-emerald-300">
            <RotateCcw className="h-4 w-4" /> Chơi lại
          </button>
        </div>
      </div>
    </div>
  )
}
