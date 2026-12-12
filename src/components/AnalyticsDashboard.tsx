import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { BarChart3, Car, Download, EyeOff, LayoutDashboard, Medal, ShieldAlert, Timer, TrendingUp, Users, X } from 'lucide-react'
import { buildAnalytics, type AnalyticsData } from '../services/analytics'
import { loadSessions } from '../services/sessionStats'
import { roleLabels } from '../game/content'
import { MAP_LIST } from '../data/maps'

interface AnalyticsDashboardProps {
  onClose: () => void
}

const SYSTEM_DATA: AnalyticsData = {
  kpis: [
    { label: 'Tổng lượt mô phỏng', value: '48,210', sub: 'Toàn hệ thống 63 tỉnh/thành', delta: '+24% tháng này', tone: 'sky' },
    { label: 'Điểm an toàn TB', value: '74/100', sub: 'Trung bình toàn hệ thống', delta: '+9 so với tháng trước', tone: 'emerald' },
    { label: 'Phản xạ phanh TB', value: '980 ms', sub: 'Chuẩn an toàn ≤ 1200ms', delta: 'Cải thiện 18%', tone: 'amber' },
    { label: 'Tỷ lệ tránh điểm mù', value: '68%', sub: 'Học sinh giữ ≤ 3s vùng mù', delta: '+12% sau chiến dịch', tone: 'emerald' },
  ],
  violations: [
    { name: 'Điểm mù xe tải/buýt', count: 18420, fill: '#e11d48' },
    { name: 'Quên xi-nhan', count: 12930, fill: '#eab308' },
    { name: 'Vượt đèn đỏ', count: 9870, fill: '#ef4444' },
    { name: 'Phanh gấp đường mưa', count: 7640, fill: '#0ea5e9' },
    { name: 'Cột A ô tô', count: 5210, fill: '#a855f7' },
    { name: 'Mở cửa xe', count: 4380, fill: '#f97316' },
  ],
  progression: [
    { label: 'Lần 1', score: 58, session: 1 },
    { label: 'Lần 2', score: 66, session: 2 },
    { label: 'Lần 3', score: 71, session: 3 },
    { label: 'Lần 5', score: 79, session: 5 },
    { label: 'Lần 8', score: 84, session: 8 },
    { label: 'Lần 12', score: 88, session: 12 },
  ],
  byRole: [
    { role: roleLabels.pedestrian as string, sessions: 15200, avgScore: 81 },
    { role: roleLabels.ebike as string, sessions: 12400, avgScore: 72 },
    { role: roleLabels.motor125 as string, sessions: 9800, avgScore: 69 },
    { role: roleLabels.car as string, sessions: 7600, avgScore: 66 },
    { role: roleLabels.truck as string, sessions: 3200, avgScore: 61 },
  ],
  byMap: MAP_LIST.map((m) => ({ map: m.title, sessions: 0, avgScore: 0 })),
  examRate: 64,
  totalSessions: 48210,
}

const toneBadge: Record<AnalyticsData['kpis'][number]['tone'], string> = {
  emerald: 'bg-emerald-500/15 text-emerald-800',
  amber: 'bg-amber-500/20 text-amber-900',
  rose: 'bg-rose-500/15 text-rose-800',
  sky: 'bg-sky-500/15 text-sky-800',
}

const kpiIcons = [Car, Timer, EyeOff, ShieldAlert]

export function AnalyticsDashboard({ onClose }: AnalyticsDashboardProps) {
  const [scope, setScope] = useState<'mine' | 'system'>('mine')
  const myData = useMemo(() => buildAnalytics(loadSessions()), [])
  const data = scope === 'mine' ? myData : SYSTEM_DATA
  const hasMyData = myData.totalSessions > 0

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cổng Dữ Liệu An Toàn Giao Thông Học Đường"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-3 backdrop-blur-md"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        onClick={(event) => event.stopPropagation()}
        className="relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-[28px] border border-[#EADED9] bg-[#FAF7F5] text-[#2B1219] shadow-2xl"
      >
        {/* Header */}
        <div className="sticky top-0 z-20 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#EADFD9] bg-[#F3EAE6]/95 px-5 py-4 backdrop-blur-sm md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#4A1525] text-white shadow-md">
              <LayoutDashboard className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold tracking-tight">Cổng Dữ Liệu An Toàn Giao Thông Học Đường</h2>
              <p className="text-[11px] text-[#7D5A63]">SafeSim 3D Analytics Portal — telemetry tổng hợp từ mô phỏng Web 3D</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-full border border-[#E2D3CD] bg-white p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setScope('mine')}
                className={`rounded-full px-3 py-1.5 transition ${scope === 'mine' ? 'bg-[#4A1525] text-white' : 'text-[#5C3A43] hover:bg-[#EFE6E2]'}`}
              >
                Dữ liệu của tôi
              </button>
              <button
                type="button"
                onClick={() => setScope('system')}
                className={`rounded-full px-3 py-1.5 transition ${scope === 'system' ? 'bg-[#4A1525] text-white' : 'text-[#5C3A43] hover:bg-[#EFE6E2]'}`}
              >
                Toàn hệ thống
              </button>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#4A1525] px-4 py-2 text-xs font-semibold text-white shadow-md transition hover:bg-[#691E34]"
            >
              <Download className="h-3.5 w-3.5" /> Xuất báo cáo
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D7C3BC] bg-white text-[#4A1525] shadow-sm transition hover:bg-[#4A1525] hover:text-white"
              aria-label="Đóng dashboard"
              title="Đóng (Esc)"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
        <div className="space-y-5 px-5 py-5 md:px-8">
          {!hasMyData && scope === 'mine' && (
            <div className="rounded-2xl border border-amber-300/50 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
              Bạn chưa có dữ liệu mô phỏng nào trên thiết bị này — hãy chơi vài chặng để biểu đồ cá nhân hóa hiện số liệu thật, hoặc chuyển sang tab “Toàn hệ thống” để xem số liệu mẫu toàn quốc.
            </div>
          )}

          {/* KPI cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {data.kpis.map((kpi, index) => {
              const Icon = kpiIcons[index] ?? ShieldAlert
              return (
                <motion.div
                  key={kpi.label}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.07, duration: 0.35 }}
                  whileHover={{ y: -5 }}
                  className="flex flex-col justify-between rounded-[22px] border border-[#E5D6D0] bg-[#F3EAE6] p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#4A1525] shadow-sm">
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${toneBadge[kpi.tone]}`}>{kpi.delta}</span>
                  </div>
                  <div className="mt-4">
                    <div className="text-2xl font-black">{kpi.value}</div>
                    <div className="mt-0.5 text-xs font-semibold text-[#5C3A43]">{kpi.label}</div>
                    <div className="mt-1 text-[10px] text-[#8E6D76]">{kpi.sub}</div>
                  </div>
                </motion.div>
              )
            })}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.35 }}
              className="rounded-[22px] border border-[#E5D6D0] bg-white p-5 lg:col-span-3"
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-extrabold">
                    <BarChart3 className="h-4 w-4 text-[#4A1525]" /> Top lỗi rủi ro phổ biến
                  </h3>
                  <p className="text-[11px] text-[#8E6D76]">Phân loại từ telemetry tình huống & vi phạm tự động</p>
                </div>
                <Medal className="h-4 w-4 text-[#C9A227]" />
              </div>
              {data.violations.length === 0 ? (
                <div className="flex h-56 items-center justify-center rounded-2xl bg-[#FAF7F5] text-xs text-[#8E6D76]">
                  Chưa có dữ liệu vi phạm — rất tốt!
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={data.violations} layout="vertical" margin={{ left: 8, right: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EADFD9" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 10 }} allowDecimals={false} />
                    <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 10 }} />
                    <Tooltip
                      cursor={{ fill: 'rgba(74,21,37,0.06)' }}
                      contentStyle={{ borderRadius: 12, border: '1px solid #E5D6D0', fontSize: 12 }}
                    />
                    <Bar dataKey="count" radius={[0, 8, 8, 0]} barSize={18}>
                      {data.violations.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.32, duration: 0.35 }}
              className="rounded-[22px] border border-[#E5D6D0] bg-white p-5 lg:col-span-2"
            >
              <div className="mb-4">
                <h3 className="flex items-center gap-2 text-sm font-extrabold">
                  <TrendingUp className="h-4 w-4 text-[#4A1525]" /> Tiến bộ điểm an toàn
                </h3>
                <p className="text-[11px] text-[#8E6D76]">Điểm số qua các lần luyện tập liên tiếp</p>
              </div>
              {data.progression.length === 0 ? (
                <div className="flex h-56 items-center justify-center rounded-2xl bg-[#FAF7F5] text-xs text-[#8E6D76]">
                  Chơi thêm để thấy đường tiến bộ!
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={data.progression} margin={{ left: -18, right: 8, top: 8 }}>
                    <defs>
                      <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#4A1525" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#4A1525" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EADFD9" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E5D6D0', fontSize: 12 }} />
                    <Area type="monotone" dataKey="score" stroke="#4A1525" strokeWidth={2.5} fill="url(#scoreGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </motion.div>
          </div>

          {/* Breakdowns */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.35 }}
              className="rounded-[22px] border border-[#E5D6D0] bg-white p-5"
            >
              <h3 className="flex items-center gap-2 text-sm font-extrabold">
                <Users className="h-4 w-4 text-[#4A1525]" /> Theo hạng GPLX
              </h3>
              <div className="mt-3 space-y-2">
                {data.byRole.map((row) => (
                  <div key={row.role} className="flex items-center justify-between rounded-xl bg-[#FAF7F5] px-3 py-2 text-xs">
                    <span className="font-semibold text-[#3A2228]">{row.role}</span>
                    <span className="text-[#8E6D76]">
                      {row.sessions.toLocaleString('vi-VN')} lượt • TB <strong className="text-[#4A1525]">{row.avgScore}</strong>
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.46, duration: 0.35 }}
              className="rounded-[22px] border border-[#E5D6D0] bg-white p-5"
            >
              <h3 className="flex items-center gap-2 text-sm font-extrabold">
                <Car className="h-4 w-4 text-[#4A1525]" /> Theo bản đồ
              </h3>
              <div className="mt-3 space-y-2">
                {data.byMap.map((row) => (
                  <div key={row.map} className="flex items-center justify-between rounded-xl bg-[#FAF7F5] px-3 py-2 text-xs">
                    <span className="font-semibold text-[#3A2228]">{row.map}</span>
                    <span className="text-[#8E6D76]">
                      {row.sessions.toLocaleString('vi-VN')} lượt • TB <strong className="text-[#4A1525]">{row.avgScore}</strong>
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.52, duration: 0.35 }}
              className="flex flex-col justify-between rounded-[22px] bg-gradient-to-br from-[#4A1525] to-[#2A0A13] p-5 text-white"
            >
              <div>
                <h3 className="flex items-center gap-2 text-sm font-extrabold">
                  <Medal className="h-4 w-4 text-amber-300" /> Chế độ Thi Sát Hạch
                </h3>
                <p className="mt-2 text-xs leading-5 text-rose-100/80">
                  Tỷ lệ đỗ sát hạch (5 tình huống liên tiếp không lỗi) trên {scope === 'mine' ? 'các phiên của bạn' : 'toàn hệ thống'}.
                </p>
              </div>
              <div className="mt-4 flex items-end justify-between">
                <div className="text-4xl font-black">{data.examRate}%</div>
                <div className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold text-rose-100">
                  {data.totalSessions.toLocaleString('vi-VN')} phiên tổng
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        <div className="border-t border-[#EADFD9] bg-[#F3EAE6] px-5 py-3 text-center text-[11px] text-[#8E6D76] md:px-8">
          SafeSim 3D Analytics v1.0 — dữ liệu mô phỏng giáo dục, hỗ trợ Sở GTVT & nhà trường trong công tác tuyên truyền an toàn giao thông.
        </div>
        </div>
      </motion.div>
    </div>
  )
}
