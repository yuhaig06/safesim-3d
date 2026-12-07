import type { MapId, WeatherMode } from '../game/types'

export type MapDecor = 'school' | 'urban' | 'highway'

export interface MapConfig {
  id: MapId
  title: string
  tagline: string
  description: string
  recommended: string
  defaultWeather: WeatherMode
  aiSpeedMul: number
  playerSpeedMul: number
  lightCycleMul: number
  fogMul: number
  decor: MapDecor
}

export const MAPS: Record<MapId, MapConfig> = {
  school_zone: {
    id: 'school_zone',
    title: 'Cổng Trường Giờ Tan Tầm',
    tagline: 'Giờ cao điểm học sinh',
    description:
      'Xe đưa đón đỗ tràn lòng đường, vạch kẻ đường mờ và học sinh có thể bất ngờ băng qua. Tốc độ giới hạn 30 km/h.',
    recommended: 'Mọi hạng — đặc biệt người đi bộ & xe đạp điện',
    defaultWeather: 'sunny',
    aiSpeedMul: 0.55,
    playerSpeedMul: 0.75,
    lightCycleMul: 1.15,
    fogMul: 1,
    decor: 'school',
  },
  urban_intersection: {
    id: 'urban_intersection',
    title: 'Ngã Tư Đô Thị',
    tagline: 'Đèn tín hiệu 3 pha',
    description:
      'Ngã tư sầm uất với xe tải/xe buýt ôm cua, xe máy chuyển làn liên tục và hệ thống đèn giao thông theo chu kỳ.',
    recommended: 'Hạng A1/A/B — luyện điểm mù & nhường đường',
    defaultWeather: 'sunny',
    aiSpeedMul: 0.9,
    playerSpeedMul: 1,
    lightCycleMul: 0.85,
    fogMul: 1,
    decor: 'urban',
  },
  mixed_highway: {
    id: 'mixed_highway',
    title: 'Quốc Lộ Hỗn Hợp',
    tagline: 'Tốc độ cao & thời tiết xấu',
    description:
      'Lưu lượng xe lớn, tốc độ cao, biển báo cự ly an toàn và mặc định mưa lớn — kiểm tra kỹ năng giữ khoảng cách phanh.',
    recommended: 'Hạng B/C/D — tiền sát hạch thực tế',
    defaultWeather: 'rain',
    aiSpeedMul: 1.55,
    playerSpeedMul: 1.1,
    lightCycleMul: 0.7,
    fogMul: 0.55,
    decor: 'highway',
  },
}

export const MAP_LIST: MapConfig[] = [MAPS.school_zone, MAPS.urban_intersection, MAPS.mixed_highway]

export function getMap(id: MapId): MapConfig {
  return MAPS[id]
}
