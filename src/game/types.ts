export type AgeGroup = 1 | 2 | 3
export type Role = 'pedestrian' | 'bike' | 'ebike' | 'scooter' | 'motor125' | 'motorBig' | 'car' | 'truck' | 'bus'
export type GamePhase = 'menu' | 'playing' | 'question' | 'replay' | 'finished'
export type LightColor = 'green' | 'yellow' | 'red'
export type WeatherMode = 'sunny' | 'rain' | 'night'
export type MapId = 'school_zone' | 'urban_intersection' | 'mixed_highway'
export type VehicleType = 'car' | 'truck' | 'bus' | 'bike' | 'ebike' | 'scooter' | 'motorbike' | 'pedestrian' | 'ambulance'

export type GameTier = 'basic' | 'premium'

export interface VehicleUpgrades {
  abs: boolean
  radar: boolean
  led: boolean
}

export interface PlayerProfile {
  ageGroup: AgeGroup
  role: Role
  mapId: MapId
  exam?: boolean
  roomCode?: string
  roomName?: string
  tier?: GameTier
  upgrades?: VehicleUpgrades
  quickQuiz?: boolean
}

export interface ScenarioOption {
  id: string
  label: string
  detail: string
  correct: boolean
  consequence: string
  law: string
}

export interface ScenarioTrigger {
  id: string
  title: string
  prompt: string
  roles: Role[]
  x: number
  z: number
  radius: number
  options: ScenarioOption[]
}

export interface Mistake {
  triggerId: string
  title: string
  prompt: string
  selected: string
  correct: string
  consequence: string
  law: string
}

export interface TelemetrySummary {
  avgBrakeReactionMs: number | null
  blindSpotSeconds: number
  blinkerPercent: number | null
}

export interface RoundStats {
  score: number
  durationSeconds: number
  distanceMeters: number
  maxSpeedKmh: number
  mistakes: Mistake[]
  collisions: number
  redLightViolations: number
  telemetry?: TelemetrySummary
}

export type AiHudType = 'car' | 'truck' | 'bus' | 'motorbike' | 'ambulance'

export interface HudState {
  speedKmh: number
  light: 'green' | 'yellow' | 'red'
  lightLabel: string
  distanceMeters: number
  signal: 'none' | 'left' | 'right'
  inSchoolZone: boolean
  viewMode: 'student' | 'driver'
  playerX: number
  playerZ: number
  playerHeading: number
  ai: { x: number; z: number; type: AiHudType }[]
}
