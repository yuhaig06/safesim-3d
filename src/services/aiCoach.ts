import { roleMeta } from '../game/content'
import { getMap } from '../data/maps'
import type { MapId, Role, RoundStats, WeatherMode } from '../game/types'

export type RiskLevel = 'low' | 'medium' | 'high'

export interface CoachFinding {
  severity: 'high' | 'medium' | 'low'
  title: string
  detail: string
}

export interface PracticeSuggestion {
  mapId: MapId
  weather: WeatherMode | null
  label: string
}

export interface CoachReport {
  riskLevel: RiskLevel
  score: number
  summary: string
  findings: CoachFinding[]
  practice: PracticeSuggestion | null
}

interface ProfileLike {
  role: Role
  mapId: MapId
}

export function analyzeRound(stats: RoundStats, profile: ProfileLike, weather: WeatherMode): CoachReport {
  const findings: CoachFinding[] = []
  const telem = stats.telemetry

  if (stats.collisions > 0) {
    findings.push({
      severity: 'high',
      title: 'Va chạm phương tiện',
      detail: `Ghi nhận ${stats.collisions} lần va chạm. Giữ khoảng cách lớn hơn và giảm tốc sớm khi tầm nhìn bị hạn chế.`,
    })
  }
  if (stats.redLightViolations > 0) {
    findings.push({
      severity: 'high',
      title: 'Vượt tín hiệu không an toàn',
      detail: `${stats.redLightViolations} lần đi qua ngã tư khi đèn không cho phép. Luôn dừng chờ tín hiệu phù hợp.`,
    })
  }
  if (telem && telem.blindSpotSeconds > 3) {
    findings.push({
      severity: telem.blindSpotSeconds > 6 ? 'high' : 'medium',
      title: 'Thời gian dài trong điểm mù xe lớn',
      detail: `Bạn ở trong vùng mù ${telem.blindSpotSeconds.toFixed(1)}s. Hãy giảm tốc, tụt lại phía sau hoặc vượt nhanh dứt khoát — đừng lượn lờ cạnh xe tải/buýt.`,
    })
  }
  if (telem && telem.avgBrakeReactionMs !== null && telem.avgBrakeReactionMs > 1200) {
    findings.push({
      severity: telem.avgBrakeReactionMs > 2000 ? 'high' : 'medium',
      title: 'Phản xạ phanh chậm',
      detail: `Trung bình ${telem.avgBrakeReactionMs}ms từ khi nhận diện chướng ngại đến khi đạp phanh. Quan sát sớm hơn, đạp phanh ngay khi thấy điểm mù hoặc tín hiệu vàng.`,
    })
  }
  if (telem && telem.blinkerPercent !== null && telem.blinkerPercent < 50 && stats.distanceMeters > 40) {
    findings.push({
      severity: 'medium',
      title: 'Ít sử dụng xi-nhan khi chuyển hướng',
      detail: `Chỉ ${telem.blinkerPercent}% lần chuyển hướng có bật xi-nhan trước ≥1.5s. Bật xi-nhan sớm để phương tiện khác dự đoán được.`,
    })
  }
  const meta = roleMeta[profile.role]
  if (stats.maxSpeedKmh > meta.topSpeedKmh * 1.15 && profile.role !== 'pedestrian') {
    findings.push({
      severity: 'medium',
      title: 'Tốc độ vượt định mức an toàn',
      detail: `Tốc độ tối đa ${Math.round(stats.maxSpeedKmh)} km/h cao hơn mức mô phỏng khuyến nghị (${meta.topSpeedKmh} km/h). Tốc độ cao kéo dài quãng đường phanh.`,
    })
  }
  if (stats.mistakes.length > 3) {
    findings.push({
      severity: 'low',
      title: 'Nhiều tình huống xử lý chưa đúng',
      detail: `${stats.mistakes.length} tình huống trả lời chưa chính xác. Đọc kỹ phần giải thích luật trong báo cáo và chơi lại để ghi nhớ.`,
    })
  }
  if (findings.length === 0) {
    findings.push({
      severity: 'low',
      title: 'Hành vi ổn định',
      detail: 'Không phát hiện chỉ số rủi ro đáng kể. Duy trì quan sát hai bên, giữ khoảng cách và chấp hành tín hiệu.',
    })
  }

  const riskLevel: RiskLevel = stats.score >= 80 ? 'low' : stats.score >= 50 ? 'medium' : 'high'
  const riskLabel = riskLevel === 'low' ? 'Thấp' : riskLevel === 'medium' ? 'Trung bình' : 'Cao'
  const summary =
    riskLevel === 'low'
      ? `Hồ sơ an toàn tốt (điểm ${stats.score}/100). Rủi ro va chạm ở mức ${riskLabel.toLowerCase()} — tiếp tục duy trì thói quen quan sát và giữ khoảng cách.`
      : riskLevel === 'medium'
        ? `Hồ sơ an toàn trung bình (điểm ${stats.score}/100). Có ${findings.filter((f) => f.severity !== 'low').length} điểm cần cải thiện — nên luyện lại kịch bản đề xuất bên dưới.`
        : `Hồ sơ an toàn ${riskLabel.toLowerCase()} (điểm ${stats.score}/100). Nên dừng lại ôn lại luật và luyện tập lại trước khi tham gia giao thông thực tế.`

  let practice: PracticeSuggestion | null = null
  const heavyBlind = telem !== undefined && telem.blindSpotSeconds > 3
  const rainIssue = weather === 'rain' && stats.collisions > 0
  if (heavyBlind || stats.collisions > 0) {
    practice = {
      mapId: profile.mapId === 'school_zone' ? 'urban_intersection' : profile.mapId,
      weather: rainIssue ? 'rain' : null,
      label: 'Luyện lại: Ngã Tư Đô Thị (nhiều xe tải/buýt)',
    }
  } else if (stats.redLightViolations > 0) {
    practice = {
      mapId: 'mixed_highway',
      weather: 'sunny',
      label: 'Luyện lại: Quốc Lộ Hỗn Hợp — chú ý tín hiệu đèn',
    }
  } else if (stats.mistakes.length > 2) {
    practice = {
      mapId: profile.mapId,
      weather: null,
      label: 'Chơi lại cùng bản đồ để ghi nhớ tình huống',
    }
  }

  return { riskLevel, score: stats.score, summary, findings, practice }
}

export function mapTitleOf(mapId: MapId) {
  return getMap(mapId).title
}
