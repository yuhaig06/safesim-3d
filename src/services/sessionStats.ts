import type { MapId, Role, TelemetrySummary } from '../game/types'

export interface SessionRecord {
  date: number
  score: number
  role: Role
  mapId: MapId
  exam: boolean
  examPassed: boolean
  mistakes: string[]
  collisions: number
  redLight: number
  telemetry?: TelemetrySummary
  maxSpeedKmh: number
  durationSeconds: number
}

const STORAGE_KEY = 'safesim-sessions-v1'
const MAX_ENTRIES = 100

export function loadSessions(): SessionRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as SessionRecord[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveSession(record: SessionRecord): SessionRecord[] {
  const sessions = [...loadSessions(), record]
    .sort((a, b) => b.date - a.date)
    .slice(0, MAX_ENTRIES)
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions))
  } catch {
    /* storage unavailable */
  }
  return sessions
}
