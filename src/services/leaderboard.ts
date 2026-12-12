import type { MapId, Role } from '../game/types'

export interface ScoreEntry {
  score: number
  role: Role
  mapId: MapId
  exam: boolean
  name: string
  date: number
  /** Thời gian hoàn thành chặng (giây) — optional để tương thích dữ liệu cũ */
  timeSeconds?: number
}

const STORAGE_KEY = 'safesim-leaderboard-v1'
const NAME_KEY = 'safesim-player-name'
const MAX_ENTRIES = 50
const MIN_NAME_LENGTH = 2

/** Tên mặc định cũ — coi như dữ liệu rác, không ghi danh bảng xếp hạng */
const PLACEHOLDER_NAMES = new Set(['nguoi choi', 'người chơi', 'học sinh', 'player', 'anonymous'])

export function isValidPlayerName(name: string | null | undefined): name is string {
  if (!name) return false
  const trimmed = name.trim()
  if (trimmed.length < MIN_NAME_LENGTH) return false
  return !PLACEHOLDER_NAMES.has(trimmed.toLowerCase())
}

function sanitizeEntry(entry: ScoreEntry): ScoreEntry | null {
  if (!entry || typeof entry.score !== 'number') return null
  if (!isValidPlayerName(entry.name)) return null
  return { ...entry, name: entry.name.trim() }
}

export function loadScores(): ScoreEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ScoreEntry[]
    if (!Array.isArray(parsed)) return []
    // Migrate lặng lẽ: loại bỏ bản ghi rác (tên rỗng / "Người chơi" / tên mặc định)
    const cleaned = parsed
      .map(sanitizeEntry)
      .filter((entry): entry is ScoreEntry => entry !== null)
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_ENTRIES)
    if (cleaned.length !== parsed.length) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned))
      } catch {
        /* storage unavailable */
      }
    }
    return cleaned
  } catch {
    return []
  }
}

export function saveScore(entry: ScoreEntry): ScoreEntry[] {
  // Chỉ ghi danh khi có tên thật hợp lệ — không lưu tên ảo
  if (!isValidPlayerName(entry.name)) return loadScores()
  const cleanEntry: ScoreEntry = { ...entry, name: entry.name.trim() }
  const scores = [...loadScores(), cleanEntry].sort((a, b) => b.score - a.score).slice(0, MAX_ENTRIES)
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(scores))
  } catch {
    /* storage full or unavailable */
  }
  return scores
}

export function clearScores(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* storage unavailable */
  }
}

/** Lấy tên người chơi đã lưu; fallback có thể là tên phòng lớp học */
export function getPlayerName(fallback?: string | null): string {
  try {
    const stored = window.localStorage.getItem(NAME_KEY)
    if (isValidPlayerName(stored)) return stored.trim()
  } catch {
    /* storage unavailable */
  }
  if (!isValidPlayerName(fallback)) return ''
  return fallback.trim()
}

export function setPlayerName(name: string): void {
  const trimmed = name.trim()
  if (!isValidPlayerName(trimmed)) return
  try {
    window.localStorage.setItem(NAME_KEY, trimmed)
  } catch {
    /* storage unavailable */
  }
}

export function bestScoreFor(role: Role, mapId: MapId): number {
  return loadScores().filter((entry) => entry.role === role && entry.mapId === mapId).reduce((best, entry) => Math.max(best, entry.score), 0)
}
