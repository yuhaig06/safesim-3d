import Peer, { type DataConnection } from 'peerjs'

export interface ClassScore {
  id: string
  name: string
  role: string
  score: number
  examPassed: boolean
  date: number
}

export type JoinResult = 'ok' | 'no-room' | 'error'

type ScoreListener = (scores: ClassScore[]) => void

const PEER_PREFIX = 'safesimclass'
const JOIN_TIMEOUT_MS = 12000
const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
]

const scores = new Map<string, ClassScore>()
const listeners = new Set<ScoreListener>()
let hostPeer: Peer | null = null
let studentPeer: Peer | null = null
let studentConn: DataConnection | null = null

function notify() {
  const list = [...scores.values()].sort((a, b) => b.score - a.score || a.date - b.date)
  listeners.forEach((listener) => listener(list))
}

export function subscribeClassroom(listener: ScoreListener) {
  listeners.add(listener)
  listener([...scores.values()].sort((a, b) => b.score - a.score))
  return () => {
    listeners.delete(listener)
  }
}

function isClassScore(data: unknown): data is ClassScore {
  if (typeof data !== 'object' || data === null) return false
  const entry = data as Record<string, unknown>
  return typeof entry.id === 'string' && typeof entry.score === 'number' && typeof entry.role === 'string'
}

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i += 1) code += chars[Math.floor(Math.random() * chars.length)]
  return code
}

export function classroomUrl(code: string) {
  const url = new URL(window.location.origin)
  url.searchParams.set('room', code)
  return url.toString()
}

export function createClassroom(): Promise<{ code: string; error?: string }> {
  const code = generateRoomCode()
  return new Promise((resolve) => {
    let settled = false
    const peer = new Peer(PEER_PREFIX + code, { config: { iceServers: ICE_SERVERS } })
    const finish = (result: { code: string; error?: string }) => {
      if (settled) return
      settled = true
      if (result.error) peer.destroy()
      else hostPeer = peer
      resolve(result)
    }
    peer.on('open', () => finish({ code }))
    peer.on('connection', (conn) => {
      conn.on('data', (data) => {
        if (isClassScore(data) && data.score >= 0) {
          scores.set(data.id, data)
          notify()
        }
      })
    })
    peer.on('error', (error) => finish({ code: '', error: error.type ?? 'unknown' }))
  })
}

export function joinClassroom(code: string, name: string): Promise<JoinResult> {
  return new Promise((resolve) => {
    const normalized = code.trim().toUpperCase()
    if (normalized.length !== 6) {
      resolve('error')
      return
    }
    const peer = new Peer({ config: { iceServers: ICE_SERVERS } })
    let settled = false
    let sawUnavailable = false
    let timer = 0
    const finish = (result: JoinResult) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      if (result !== 'ok') peer.destroy()
      else studentPeer = peer
      resolve(result)
    }
    timer = window.setTimeout(() => finish(sawUnavailable ? 'no-room' : 'error'), JOIN_TIMEOUT_MS)
    peer.on('open', () => {
      const conn = peer.connect(PEER_PREFIX + normalized, { reliable: true })
      conn.on('open', () => {
        studentConn = conn
        conn.send({ type: 'hello', name })
        finish('ok')
      })
      conn.on('error', () => finish('error'))
      conn.on('close', () => {
        if (!settled) finish('no-room')
      })
    })
    peer.on('error', (error) => {
      if (error.type === 'peer-unavailable') sawUnavailable = true
      finish(sawUnavailable ? 'no-room' : 'error')
    })
  })
}

export function sendClassScore(entry: Omit<ClassScore, 'date'> & { date?: number }) {
  if (!studentConn || studentConn.open !== true) return
  studentConn.send({ ...entry, date: entry.date ?? Date.now() })
}

export function leaveClassroom() {
  try {
    studentConn?.close()
  } catch {
    /* already closed */
  }
  try {
    studentPeer?.destroy()
  } catch {
    /* already destroyed */
  }
  studentPeer = null
  studentConn = null
}

export function closeClassroom() {
  try {
    studentConn?.close()
  } catch {
    /* already closed */
  }
  try {
    studentPeer?.destroy()
  } catch {
    /* already destroyed */
  }
  try {
    hostPeer?.destroy()
  } catch {
    /* already destroyed */
  }
  hostPeer = null
  studentPeer = null
  studentConn = null
}
