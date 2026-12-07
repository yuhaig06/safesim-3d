import type { MapId, Role } from '../game/types'

export interface ScoreEntry {
  score: number
  role: Role
  mapId: MapId
  exam: boolean
  name: string
  date: number
}

const STORAGE_KEY = 'safesim-leaderboard-v1'
const MAX_ENTRIES = 50

export function loadScores(): ScoreEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ScoreEntry[]
    return Array.isArray(parsed) ? parsed.sort((a, b) => b.score - a.score).slice(0, MAX_ENTRIES) : []
  } catch {
    return []
  }
}

export function saveScore(entry: ScoreEntry): ScoreEntry[] {
  const scores = [...loadScores(), entry].sort((a, b) => b.score - a.score).slice(0, MAX_ENTRIES)
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(scores))
  } catch {
    /* storage full or unavailable */
  }
  return scores
}

export function bestScoreFor(role: Role, mapId: MapId): number {
  return loadScores().filter((entry) => entry.role === role && entry.mapId === mapId).reduce((best, entry) => Math.max(best, entry.score), 0)
}
