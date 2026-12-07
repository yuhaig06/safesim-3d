import { roleLabels } from '../game/content'
import { getMap, MAP_LIST } from '../data/maps'
import type { MapId } from '../game/types'
import type { SessionRecord } from './sessionStats'

export interface KpiCard {
  label: string
  value: string
  sub: string
  delta: string
  tone: 'emerald' | 'amber' | 'rose' | 'sky'
}

export interface ViolationBar {
  name: string
  count: number
  fill: string
}

export interface ScorePoint {
  label: string
  score: number
  session: number
}

export interface AnalyticsData {
  kpis: KpiCard[]
  violations: ViolationBar[]
  progression: ScorePoint[]
  byRole: { role: string; sessions: number; avgScore: number }[]
  byMap: { map: string; sessions: number; avgScore: number }[]
  examRate: number
  totalSessions: number
}

const VIOLATION_CATEGORIES: { key: string; name: string; fill: string; match: (title: string) => boolean }[] = [
  { key: 'apillar', name: 'Điểm mù cột A', fill: '#a855f7', match: (t) => /cột a|cột chữ a/i.test(t) },
  { key: 'blind', name: 'Điểm mù xe tải/buýt', fill: '#e11d48', match: (t) => /điểm mù|vùng mù|vượt qua điểm mù/i.test(t) },
  { key: 'door', name: 'Mở cửa xe thiếu quan sát', fill: '#f97316', match: (t) => /mở cửa|dooring|cửa xe/i.test(t) },
  { key: 'red', name: 'Vượt đèn đỏ/tín hiệu', fill: '#ef4444', match: (t) => /đèn đỏ|tín hiệu|vượt đèn/i.test(t) },
  { key: 'rain', name: 'Phanh gấp đường trơn', fill: '#0ea5e9', match: (t) => /mưa|trơn|đường ướt|phanh/i.test(t) },
  { key: 'blinker', name: 'Quên xi-nhan', fill: '#eab308', match: (t) => /xi-nhan|báo hiệu|chuyển hướng/i.test(t) },
  { key: 'ambulance', name: 'Cản trở xe ưu tiên', fill: '#14b8a6', match: (t) => /cứu thương|ưu tiên/i.test(t) },
]

function categorize(title: string) {
  if (/va chạm|collision/i.test(title)) return 'collision'
  return VIOLATION_CATEGORIES.find((cat) => cat.match(title))?.key ?? 'other'
}

export function buildAnalytics(sessions: SessionRecord[]): AnalyticsData {
  const chronological = [...sessions].sort((a, b) => a.date - b.date)
  const total = sessions.length

  const avgScore = total ? Math.round(sessions.reduce((s, r) => s + r.score, 0) / total) : 0
  const brakeSamples = sessions.map((s) => s.telemetry?.avgBrakeReactionMs).filter((v): v is number => v !== null && v !== undefined)
  const avgBrake = brakeSamples.length ? Math.round(brakeSamples.reduce((a, b) => a + b, 0) / brakeSamples.length) : null
  const blindSafe = sessions.filter((s) => (s.telemetry?.blindSpotSeconds ?? 0) <= 3).length
  const blindRate = total ? Math.round((blindSafe / total) * 100) : 0
  const examSessions = sessions.filter((s) => s.exam)
  const examRate = examSessions.length ? Math.round((examSessions.filter((s) => s.examPassed).length / examSessions.length) * 100) : 0

  const counts = new Map<string, number>()
  for (const session of sessions) {
    for (const title of session.mistakes) {
      const key = categorize(title)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
  }
  const violationOrder = [...VIOLATION_CATEGORIES.map((c) => c.key), 'collision', 'other']
  const violations: ViolationBar[] = violationOrder
    .map((key) => {
      const cat = VIOLATION_CATEGORIES.find((c) => c.key === key)
      const name = key === 'collision' ? 'Va chạm phương tiện' : key === 'other' ? 'Tình huống khác' : cat?.name ?? key
      const fill = key === 'collision' ? '#4a1525' : key === 'other' ? '#94a3b8' : cat?.fill ?? '#94a3b8'
      return { name, count: counts.get(key) ?? 0, fill }
    })
    .filter((v) => v.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)

  const progression: ScorePoint[] = chronological.slice(-12).map((s, i) => ({
    label: `#${i + 1}`,
    score: s.score,
    session: i + 1,
  }))

  const roleMap = new Map<string, { sessions: number; total: number }>()
  for (const s of sessions) {
    const cur = roleMap.get(s.role) ?? { sessions: 0, total: 0 }
    cur.sessions += 1
    cur.total += s.score
    roleMap.set(s.role, cur)
  }
  const byRole = [...roleMap.entries()]
    .map(([role, v]) => ({ role: roleLabels[role as keyof typeof roleLabels] ?? role, sessions: v.sessions, avgScore: Math.round(v.total / v.sessions) }))
    .sort((a, b) => b.sessions - a.sessions)

  const mapMap = new Map<string, { sessions: number; total: number }>()
  for (const s of sessions) {
    const cur = mapMap.get(s.mapId) ?? { sessions: 0, total: 0 }
    cur.sessions += 1
    cur.total += s.score
    mapMap.set(s.mapId, cur)
  }
  const byMap = [...mapMap.entries()]
    .map(([mapId, v]) => ({ map: getMap(mapId as MapId)?.title ?? mapId, sessions: v.sessions, avgScore: Math.round(v.total / v.sessions) }))
    .sort((a, b) => b.sessions - a.sessions)

  const kpis: KpiCard[] = [
    {
      label: 'Tổng lượt mô phỏng',
      value: String(total),
      sub: `Trên ${MAP_LIST.length} bản đồ thực chiến`,
      delta: `${examRate}% đỗ sát hạch`,
      tone: 'sky',
    },
    {
      label: 'Điểm an toàn TB',
      value: total ? `${avgScore}/100` : '—',
      sub: 'Trung bình toàn bộ phiên',
      delta: avgScore >= 80 ? 'Xuất sắc' : avgScore >= 60 ? 'Khá' : 'Cần cải thiện',
      tone: avgScore >= 80 ? 'emerald' : avgScore >= 60 ? 'amber' : 'rose',
    },
    {
      label: 'Phản xạ phanh TB',
      value: avgBrake !== null ? `${avgBrake} ms` : '—',
      sub: 'Từ nhận diện chướng ngại → đạp phanh',
      delta: avgBrake !== null ? (avgBrake <= 800 ? 'Nhanh hơn chuẩn' : avgBrake <= 1400 ? 'Đạt chuẩn' : 'Chậm — cần luyện') : 'Chưa đủ dữ liệu',
      tone: avgBrake !== null && avgBrake <= 1000 ? 'emerald' : 'amber',
    },
    {
      label: 'Tỷ lệ tránh điểm mù',
      value: total ? `${blindRate}%` : '—',
      sub: 'Phiên giữ ≤ 3s trong vùng mù xe lớn',
      delta: blindRate >= 70 ? 'An toàn tốt' : blindRate >= 40 ? 'Trung bình' : 'Rủi ro cao',
      tone: blindRate >= 70 ? 'emerald' : blindRate >= 40 ? 'amber' : 'rose',
    },
  ]

  return { kpis, violations, progression, byRole, byMap, examRate, totalSessions: total }
}
