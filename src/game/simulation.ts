import { getTriggersForRole } from './content'
import { MAPS, type MapConfig } from '../data/maps'
import type { LightColor, MapId, Role, ScenarioTrigger, TelemetrySummary, VehicleUpgrades, WeatherMode } from './types'

export interface Vec2 {
  x: number
  z: number
}

export interface PlayerState extends Vec2 {
  heading: number
  speed: number
}

export interface Inputs {
  forward: boolean
  back: boolean
  left: boolean
  right: boolean
  brake: boolean
  leftSignal: boolean
  rightSignal: boolean
}

export type AiVehicleType = 'car' | 'truck' | 'bus' | 'motorbike' | 'ambulance'

export interface AiVehicle {
  id: string
  type: AiVehicleType
  axis: 'ns'
  coord: number
  offset: number
  dir: 1
  speed: number
  maxSpeed: number
  length: number
  width: number
  color: string
  homeOffset: number
  stopWindow: { start: number; end: number } | null
  curbOffset: number | null
  lastHornAt: number
  replayPose: { x: number; z: number; heading: number } | null
}

export interface SimStats {
  distanceMeters: number
  maxSpeed: number
  collisions: number
  redLightViolations: number
  telemetry?: TelemetrySummary
}

export interface SkidMark {
  x: number
  z: number
  heading: number
  length: number
  width: number
}

export interface Telemetry {
  brakeSamplesMs: number[]
  blindSpotSeconds: number
  steerEvents: number
  blinkerGood: number
  lastSignalAt: number
  hazardArmedAt: number | null
  wasBrake: boolean
  wasSteering: boolean
}

export interface SimSnapshot {
  t: number
  px: number
  pz: number
  ph: number
  ps: number
  ai: { id: string; x: number; z: number; h: number }[]
}

export interface SimState {
  role: Role
  player: PlayerState
  prevPlayer: Vec2
  inputs: Inputs
  time: number
  ai: AiVehicle[]
  doneTriggers: Set<string>
  finished: boolean
  finishLatched: boolean
  stats: SimStats
  lastCollisionAt: number
  crossedIntersection: boolean
  inBlindSpot: boolean
  weather: WeatherMode
  map: MapConfig
  history: SimSnapshot[]
  telemetry: Telemetry
  sirenOn: boolean
  ambulanceJudged: boolean
  upgrades?: VehicleUpgrades
  inRadarZone: boolean
}

export type SimEvent =
  | { type: 'trigger'; trigger: ScenarioTrigger }
  | { type: 'finish'; stats: SimStats }
  | { type: 'red-light' }
  | { type: 'collision'; label: string; mark: SkidMark; history: SimSnapshot[]; final: SimSnapshot; stats: SimStats }
  | { type: 'blind-spot'; inside: boolean }
  | { type: 'horn'; x: number; z: number; distance: number }
  | { type: 'siren'; inside: boolean; distance: number }
  | { type: 'ambulance-yield' }
  | { type: 'ambulance-block' }
  | { type: 'radar-warn' }

const BASE_CYCLE_SECONDS = 24
const HISTORY_LIMIT = 240

// Đại lộ 1 chiều 3 làn cố định chuẩn VN (xe đi về phía -Z):
// LANE_1 = 4.5 (lề phải - xe đạp/xe máy/scooter/ebike)
// LANE_2 = 0 (làn giữa - ô tô con/mô tô A)
// LANE_3 = -4.5 (làn trái - xe tải/xe buýt)
export const LANE_1 = 4.5
export const LANE_2 = 0
export const LANE_3 = -4.5

// Vùng đường đi được: chỉ còn trục Bắc–Nam 3 làn (đại lộ dài ~160m).
function drivableAt(x: number, z: number) {
  return Math.abs(x) <= 6.4 && Math.abs(z) <= 80
}

export interface SignalTiming {
  color: LightColor
  seconds: number
}

function cycleLength(map: MapConfig) {
  return BASE_CYCLE_SECONDS * map.lightCycleMul
}

function nsTiming(cycle: number, map: MapConfig): SignalTiming {
  const mul = map.lightCycleMul
  const greenEnd = 9 * mul
  const yellowEnd = 11 * mul
  const total = cycleLength(map)
  if (cycle < greenEnd) return { color: 'green', seconds: greenEnd - cycle }
  if (cycle < yellowEnd) return { color: 'yellow', seconds: yellowEnd - cycle }
  return { color: 'red', seconds: total - cycle }
}

function ewTiming(cycle: number, map: MapConfig): SignalTiming {
  const mul = map.lightCycleMul
  const allRedEnd = 12 * mul
  const greenEnd = 21 * mul
  const yellowEnd = 23 * mul
  const total = cycleLength(map)
  if (cycle < allRedEnd) return { color: 'red', seconds: allRedEnd - cycle }
  if (cycle < greenEnd) return { color: 'green', seconds: greenEnd - cycle }
  if (cycle < yellowEnd) return { color: 'yellow', seconds: yellowEnd - cycle }
  return { color: 'red', seconds: total + allRedEnd - cycle }
}

export function getSignalTiming(time: number, map: MapConfig = MAPS.urban_intersection): { ns: SignalTiming; ew: SignalTiming } {
  const cycle = getCurrentCycle(time, map)
  return { ns: nsTiming(cycle, map), ew: ewTiming(cycle, map) }
}

export function getLightColors(cycle: number, map: MapConfig = MAPS.urban_intersection): { ns: LightColor; ew: LightColor } {
  return { ns: nsTiming(cycle, map).color, ew: ewTiming(cycle, map).color }
}

export function getCurrentCycle(time: number, map: MapConfig = MAPS.urban_intersection) {
  const total = cycleLength(map)
  return Math.floor((time % total + total) % total)
}

function spawnForRole(role: Role): PlayerState {
  if (role === 'pedestrian') return { x: LANE_1, z: 7.6, heading: 0, speed: 0 }
  if (role === 'truck' || role === 'bus') return { x: LANE_3, z: 26, heading: 0, speed: 0 }
  if (role === 'car' || role === 'motorBig') return { x: LANE_2, z: 26, heading: 0, speed: 0 }
  return { x: LANE_1, z: 26, heading: 0, speed: 0 }
}

function aiVehicle(
  id: string,
  type: AiVehicleType,
  coord: number,
  offset: number,
  color: string,
  extra?: Partial<Pick<AiVehicle, 'stopWindow' | 'curbOffset'>>,
): AiVehicle {
  const dims =
    type === 'bus'
      ? { length: 11, width: 2.6, maxSpeed: 8 }
      : type === 'truck'
        ? { length: 8.5, width: 2.5, maxSpeed: 7 }
        : type === 'ambulance'
          ? { length: 5.4, width: 2.1, maxSpeed: 10.5 }
          : type === 'motorbike'
            ? { length: 2.1, width: 0.8, maxSpeed: 10.5 }
            : { length: 4.4, width: 1.9, maxSpeed: 9.5 }
  return {
    id,
    type,
    axis: 'ns',
    coord,
    offset,
    dir: 1,
    speed: dims.maxSpeed,
    maxSpeed: dims.maxSpeed,
    length: dims.length,
    width: dims.width,
    color,
    homeOffset: offset,
    stopWindow: extra?.stopWindow ?? null,
    curbOffset: extra?.curbOffset ?? null,
    lastHornAt: -10,
    replayPose: null,
  }
}

function buildAi(map: MapConfig): AiVehicle[] {
  const list =
    map.id === 'school_zone'
      ? [
          aiVehicle('car-ns-1', 'car', -18, LANE_2, '#38bdf8'),
          aiVehicle('car-ns-2', 'car', 12, LANE_2, '#ec4899'),
          aiVehicle('bus-ns-1', 'bus', 38, LANE_3, '#22c55e'),
          aiVehicle('motorbike-ns-1', 'motorbike', -8, LANE_1, '#475569'),
          aiVehicle('motorbike-ns-2', 'motorbike', 18, LANE_1, '#334155'),
          aiVehicle('ambulance-ns-1', 'ambulance', 46, LANE_2, '#f8fafc'),
        ]
      : map.id === 'mixed_highway'
        ? [
            aiVehicle('car-ns-1', 'car', -34, LANE_2, '#38bdf8'),
            aiVehicle('car-ns-2', 'car', -10, LANE_2, '#a855f7'),
            aiVehicle('car-ns-3', 'car', 14, LANE_2, '#ec4899'),
            aiVehicle('truck-ns-1', 'truck', -22, LANE_3, '#64748b'),
            aiVehicle('bus-ns-1', 'bus', 4, LANE_3, '#0ea5e9'),
            aiVehicle('truck-ns-2', 'truck', 34, LANE_3, '#f97316'),
            aiVehicle('motorbike-ns-1', 'motorbike', -16, LANE_1, '#475569'),
            aiVehicle('motorbike-ns-2', 'motorbike', 16, LANE_1, '#334155'),
            aiVehicle('ambulance-ns-1', 'ambulance', 48, LANE_2, '#f8fafc'),
          ]
        : [
            aiVehicle('car-ns-1', 'car', -28, LANE_2, '#38bdf8'),
            aiVehicle('car-ns-2', 'car', -4, LANE_2, '#a855f7'),
            aiVehicle('car-ns-3', 'car', 16, LANE_2, '#ec4899'),
            aiVehicle('truck-ns-1', 'truck', -16, LANE_3, '#f97316'),
            aiVehicle('bus-ns-1', 'bus', 8, LANE_3, '#22c55e'),
            aiVehicle('truck-ns-2', 'truck', 38, LANE_3, '#64748b'),
            aiVehicle('motorbike-ns-1', 'motorbike', -12, LANE_1, '#475569'),
            aiVehicle('motorbike-ns-2', 'motorbike', 20, LANE_1, '#334155'),
            aiVehicle('ambulance-ns-1', 'ambulance', 46, LANE_2, '#f8fafc'),
          ]
  for (const vehicle of list) {
    vehicle.maxSpeed *= map.aiSpeedMul
    vehicle.speed = vehicle.maxSpeed
  }
  return list
}

export function createSimulation(role: Role, mapId: MapId = 'urban_intersection', upgrades?: VehicleUpgrades): SimState {
  const map = MAPS[mapId]
  const spawn = spawnForRole(role)
  return {
    role,
    player: spawn,
    prevPlayer: { ...spawn },
    inputs: {
      forward: false,
      back: false,
      left: false,
      right: false,
      brake: false,
      leftSignal: false,
      rightSignal: false,
    },
    time: 0,
    ai: buildAi(map),
    doneTriggers: new Set(),
    finished: false,
    finishLatched: false,
    stats: { distanceMeters: 0, maxSpeed: 0, collisions: 0, redLightViolations: 0 },
    lastCollisionAt: -10,
    crossedIntersection: false,
    inBlindSpot: false,
    weather: map.defaultWeather,
    map,
    history: [],
    telemetry: {
      brakeSamplesMs: [],
      blindSpotSeconds: 0,
      steerEvents: 0,
      blinkerGood: 0,
      lastSignalAt: -10,
      hazardArmedAt: null,
      wasBrake: false,
      wasSteering: false,
    },
    sirenOn: false,
    ambulanceJudged: false,
    upgrades,
    inRadarZone: false,
  }
}

const roleTuning: Record<Role, { maxSpeed: number; accel: number; brake: number; turnRate: number; reverseMax: number }> = {
  pedestrian: { maxSpeed: 0, accel: 0, brake: 0, turnRate: 0, reverseMax: 0 },
  bike: { maxSpeed: 6.2, accel: 4.2, brake: 5.5, turnRate: 2.3, reverseMax: -1.8 },
  ebike: { maxSpeed: 8.5, accel: 5.2, brake: 6, turnRate: 2.0, reverseMax: -2 },
  scooter: { maxSpeed: 9, accel: 5, brake: 6.2, turnRate: 2.2, reverseMax: -2 },
  motor125: { maxSpeed: 12, accel: 6, brake: 6.5, turnRate: 2.1, reverseMax: -2 },
  motorBig: { maxSpeed: 16, accel: 6.5, brake: 6.8, turnRate: 1.9, reverseMax: -2 },
  car: { maxSpeed: 10, accel: 3.4, brake: 5.4, turnRate: 1.5, reverseMax: -1.5 },
  truck: { maxSpeed: 8, accel: 2.4, brake: 4.8, turnRate: 1.05, reverseMax: -1.2 },
  bus: { maxSpeed: 8, accel: 2.1, brake: 4.4, turnRate: 0.95, reverseMax: -1 },
}

export function brakingDeceleration(role: Role, weather: WeatherMode = 'sunny') {
  const base =
    role === 'truck' ? 3.1
    : role === 'bus' ? 2.7
    : role === 'motorBig' ? 6.8
    : role === 'motor125' ? 6.4
    : role === 'scooter' ? 6.0
    : role === 'car' ? 4.6
    : role === 'ebike' ? 6.4
    : role === 'bike' ? 5.6
    : 4
  return weather === 'rain' ? base * 0.6 : base
}

function weatherBrakeFactor(weather: WeatherMode, abs = false) {
  if (weather !== 'rain') return 1
  return abs ? 0.78 : 0.6
}

function updatePlayer(state: SimState, dt: number) {
  const p = state.player
  const input = state.inputs
  state.prevPlayer = { x: p.x, z: p.z }

  if (state.role === 'pedestrian') {
    let dx = 0
    let dz = 0
    if (input.forward) dz -= 1
    if (input.back) dz += 1
    if (input.left) dx -= 1
    if (input.right) dx += 1
    const len = Math.hypot(dx, dz)
    const speed = 2.8
    if (len > 0) {
      p.x += (dx / len) * speed * dt
      p.z += (dz / len) * speed * dt
      p.heading = Math.atan2(dx / len, -(dz / len))
      state.stats.distanceMeters += speed * dt
    }
    p.x = clamp(p.x, -16, 16)
    p.z = clamp(p.z, -8, 8)
    p.speed = len > 0 ? speed : 0
    state.stats.maxSpeed = Math.max(state.stats.maxSpeed, Math.abs(p.speed))
    return
  }

  const tune = roleTuning[state.role]
  const speedMul = state.map.playerSpeedMul
  const maxSpeed = tune.maxSpeed * speedMul
  const accel = tune.accel * speedMul
  const brakePower = tune.brake * weatherBrakeFactor(state.weather, state.upgrades?.abs === true)
  if (input.brake) {
    p.speed = moveToward(p.speed, 0, brakePower * dt)
  } else if (input.forward) {
    p.speed = Math.min(p.speed + accel * dt, maxSpeed)
  } else if (input.back) {
    if (p.speed > 0.2) p.speed = moveToward(p.speed, 0, brakePower * dt)
    else p.speed = Math.max(p.speed - accel * 0.7 * dt, tune.reverseMax)
  } else {
    p.speed = moveToward(p.speed, 0, 1.4 * dt)
  }

  const speedFactor = clamp(Math.abs(p.speed) / Math.max(maxSpeed, 0.01), 0.35, 1)
  const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0)
  p.heading += steer * tune.turnRate * dt * speedFactor * (p.speed >= 0 ? 1 : -1)

  const fx = Math.sin(p.heading)
  const fz = -Math.cos(p.heading)
  const nx = p.x + fx * p.speed * dt
  const nz = p.z + fz * p.speed * dt
  const canX = drivableAt(nx, p.z)
  const canZ = drivableAt(p.x, nz)
  if (canX) p.x = nx
  if (canZ) p.z = nz
  if (!canX && !canZ) p.speed = moveToward(p.speed, 0, brakePower * dt * 2)
  state.stats.distanceMeters += Math.abs(p.speed) * dt
  state.stats.maxSpeed = Math.max(state.stats.maxSpeed, Math.abs(p.speed))
}

const LANE_SPACING = 4.5

// Kiểm tra làn đích có bị chặn bởi xe/player trong 26m phía trước hoặc 5m phía sau không.
function laneBlocked(state: SimState, vehicle: AiVehicle, targetOffset: number) {
  const p = state.player
  const playerFoot = playerFootprint(state.role)
  const check = (ox: number, oz: number, halfW: number, halfL: number) => {
    const dx = ox - targetOffset
    if (Math.abs(dx) >= vehicle.width / 2 + halfW + 0.4) return false
    const gap = vehicle.coord - oz - vehicle.length / 2 - halfL
    return gap > -5 && gap < 26
  }
  if (check(p.x, p.z, Math.max(playerFoot.width / 2, 0.6), Math.max(playerFoot.length / 2, 0.8))) return true
  for (const other of state.ai) {
    if (other === vehicle) continue
    if (check(other.offset, other.coord, other.width / 2, other.length / 2)) return true
  }
  return false
}

function updateAi(state: SimState, dt: number) {
  const colors = getLightColors(getCurrentCycle(state.time, state.map), state.map)
  const playerFoot = playerFootprint(state.role)
  const playerHalfW = Math.max(playerFoot.width / 2, 0.6)
  const playerHalfL = Math.max(playerFoot.length / 2, 0.8)

  for (const vehicle of state.ai) {
    const priority = vehicle.type === 'ambulance'
    const canProceed = priority || colors.ns !== 'red'

    const stopLine = 7
    const distToLine = vehicle.coord - stopLine
    const nearDecision = vehicle.coord > stopLine && distToLine < 15
    const mustStopLight = !canProceed && !priority && nearDecision

    // Tìm chướng ngại vật phía trước trong cùng hành lang làn (coord nhỏ = phía trước vì xe đi về -Z)
    let gapAhead = Infinity
    let obstacleSpeed = 0
    const consider = (ox: number, oz: number, halfW: number, halfL: number, ospeed: number) => {
      const ahead = vehicle.coord - oz
      if (ahead <= 0) return
      const lateralClear = vehicle.width / 2 + halfW + 0.5
      if (Math.abs(ox - vehicle.offset) >= lateralClear) return
      const gap = ahead - vehicle.length / 2 - halfL
      if (gap < gapAhead) {
        gapAhead = gap
        obstacleSpeed = ospeed
      }
    }
    consider(state.player.x, state.player.z, playerHalfW, playerHalfL, Math.abs(state.player.speed))
    for (const other of state.ai) {
      if (other === vehicle) continue
      consider(other.offset, other.coord, other.width / 2, other.length / 2, other.speed)
    }

    // ACC: <18m bám tốc độ xe phía trước; <8m phanh dừng hẳn — không bao giờ tự đâm vào đuôi.
    let desiredSpeed = mustStopLight ? 0 : vehicle.maxSpeed
    if (gapAhead < 8) {
      desiredSpeed = 0
    } else if (gapAhead < 18) {
      desiredSpeed = Math.min(desiredSpeed, Math.max(0, obstacleSpeed + (gapAhead - 8) * 0.55))
    }
    const rate = desiredSpeed > vehicle.speed ? 3.2 : 5.5
    vehicle.speed = moveToward(vehicle.speed, desiredSpeed, rate * dt)

    // Bị chặn cứng (<7m) và đèn cho phép: lách nhẹ sang làn kế bên nếu trống.
    let laneGoal = vehicle.homeOffset
    if (gapAhead < 7 && desiredSpeed === 0 && canProceed && vehicle.type !== 'ambulance') {
      for (const cand of [vehicle.homeOffset - LANE_SPACING, vehicle.homeOffset + LANE_SPACING]) {
        if (Math.abs(cand) > 4.6) continue
        if (!laneBlocked(state, vehicle, cand)) {
          laneGoal = cand
          break
        }
      }
    }
    const laneDiff = laneGoal - vehicle.offset
    const laneStep = 1.7 * dt
    vehicle.offset = Math.abs(laneDiff) <= laneStep ? laneGoal : vehicle.offset + Math.sign(laneDiff) * laneStep

    let next = vehicle.coord - vehicle.speed * dt
    if (mustStopLight && vehicle.coord > stopLine && next < stopLine) {
      next = stopLine
      vehicle.speed = 0
    }

    vehicle.coord = next
    if (vehicle.coord < -78) vehicle.coord = 78
  }
}

export function getAiPose(vehicle: AiVehicle): Vec2 & { heading: number } {
  if (vehicle.replayPose) return vehicle.replayPose
  return { x: vehicle.offset, z: vehicle.coord, heading: 0 }
}

interface Obb {
  cx: number
  cz: number
  fx: number
  fz: number
  rx: number
  rz: number
  halfL: number
  halfW: number
}

function playerObb(state: SimState): Obb {
  const p = state.player
  const foot = playerFootprint(state.role)
  const h = p.heading
  return {
    cx: p.x,
    cz: p.z,
    fx: Math.sin(h),
    fz: -Math.cos(h),
    rx: Math.cos(h),
    rz: Math.sin(h),
    halfL: Math.max(0.05, foot.length / 2 - 0.12),
    halfW: Math.max(0.05, foot.width / 2 - 0.12),
  }
}

function aiObb(pose: { x: number; z: number }, vehicle: AiVehicle): Obb {
  // Xe AI luôn đi hướng -Z (heading = 0)
  return {
    cx: pose.x,
    cz: pose.z,
    fx: 0,
    fz: -1,
    rx: 1,
    rz: 0,
    halfL: Math.max(0.05, vehicle.length / 2 - 0.12),
    halfW: Math.max(0.05, vehicle.width / 2 - 0.12),
  }
}

// SAT trên mặt phẳng XZ: chiếu 2 OBB lên 4 trục (forward/right của mỗi hộp),
// nếu có trục nào không overlap → không va chạm.
function obbsOverlap(a: Obb, b: Obb) {
  const axes: [number, number][] = [
    [a.fx, a.fz],
    [a.rx, a.rz],
    [b.fx, b.fz],
    [b.rx, b.rz],
  ]
  for (const [ax, az] of axes) {
    const d = (b.cx - a.cx) * ax + (b.cz - a.cz) * az
    const ra = Math.abs(a.fx * ax + a.fz * az) * a.halfL + Math.abs(a.rx * ax + a.rz * az) * a.halfW
    const rb = Math.abs(b.fx * ax + b.fz * az) * b.halfL + Math.abs(b.rx * ax + b.rz * az) * b.halfW
    if (Math.abs(d) > ra + rb - 0.02) return false
  }
  return true
}

function playerFootprint(role: Role) {
  if (role === 'truck') return { length: 8.5, width: 2.5 }
  if (role === 'bus') return { length: 11, width: 2.6 }
  if (role === 'car') return { length: 4.4, width: 1.9 }
  if (role === 'motorBig') return { length: 2.5, width: 1.0 }
  if (role === 'motor125') return { length: 2.2, width: 0.9 }
  if (role === 'scooter') return { length: 1.9, width: 0.8 }
  if (role === 'ebike') return { length: 1.9, width: 0.9 }
  if (role === 'bike') return { length: 1.7, width: 0.8 }
  return { length: 0.7, width: 0.7 }
}

function collisionLabel(type: AiVehicleType) {
  if (type === 'bus') return 'xe buýt'
  if (type === 'truck') return 'xe tải'
  if (type === 'ambulance') return 'xe cứu thương'
  if (type === 'motorbike') return 'xe máy'
  return 'xe con'
}

function makeSkidMark(state: SimState): SkidMark {
  const p = state.player
  const footprint = playerFootprint(state.role)
  const decel = brakingDeceleration(state.role, state.weather)
  const speed = Math.max(0, Math.abs(p.speed))
  const length = clamp((speed * speed) / (2 * Math.max(decel, 0.1)), 3, 24)
  const fx = Math.sin(p.heading)
  const fz = -Math.cos(p.heading)
  const back = length / 2 + footprint.length / 2 + 0.6
  return {
    x: p.x - fx * back,
    z: p.z - fz * back,
    heading: p.heading,
    length,
    width: Math.max(0.7, footprint.width * 0.85),
  }
}

function makeSnapshot(state: SimState): SimSnapshot {
  const p = state.player
  return {
    t: state.time,
    px: p.x,
    pz: p.z,
    ph: p.heading,
    ps: p.speed,
    ai: state.ai.map((vehicle) => {
      const pose = getAiPose(vehicle)
      return { id: vehicle.id, x: pose.x, z: pose.z, h: pose.heading }
    }),
  }
}

function checkCollisions(state: SimState, events: SimEvent[]) {
  if (state.time - state.lastCollisionAt < 1.4) return
  const pObb = playerObb(state)
  for (const vehicle of state.ai) {
    const pose = getAiPose(vehicle)
    if (obbsOverlap(pObb, aiObb(pose, vehicle))) {
      state.stats.collisions += 1
      state.lastCollisionAt = state.time
      events.push({
        type: 'collision',
        label: `Va chạm với ${collisionLabel(vehicle.type)}`,
        mark: makeSkidMark(state),
        history: [...state.history],
        final: makeSnapshot(state),
        stats: { ...state.stats, telemetry: summarizeTelemetry(state.telemetry) },
      })
      return
    }
  }
}

function pointInsideHeavyBlindSpot(state: SimState) {
  const p = state.player
  for (const vehicle of state.ai) {
    if (vehicle.type !== 'truck' && vehicle.type !== 'bus') continue
    const pose = getAiPose(vehicle)
    const dx = p.x - pose.x
    const dz = p.z - pose.z
    const fx = Math.sin(pose.heading)
    const fz = -Math.cos(pose.heading)
    const rx = -fz
    const rz = fx
    const forwardDistance = dx * fx + dz * fz
    const lateralDistance = dx * rx + dz * rz
    const halfWidth = vehicle.width / 2
    const frontNear = vehicle.length / 2 - 0.4
    const frontFar = vehicle.length / 2 + 3.8
    const inFront = forwardDistance > frontNear && forwardDistance < frontFar && Math.abs(lateralDistance) < halfWidth + 0.9
    const sideLength = Math.max(3.5, vehicle.length * 0.62)
    const inSide =
      Math.abs(lateralDistance) > halfWidth + 0.15 &&
      Math.abs(lateralDistance) < halfWidth + 2.2 &&
      forwardDistance > -sideLength / 2 - 0.3 &&
      forwardDistance < sideLength / 2 + 0.3
    if (inFront || inSide) return true
  }
  return false
}

function nearHeavyBlindSpot(state: SimState) {
  const p = state.player
  for (const vehicle of state.ai) {
    if (vehicle.type !== 'truck' && vehicle.type !== 'bus') continue
    const pose = getAiPose(vehicle)
    const dx = p.x - pose.x
    const dz = p.z - pose.z
    if (Math.hypot(dx, dz) > vehicle.length * 0.9 + 6) continue
    const fx = Math.sin(pose.heading)
    const fz = -Math.cos(pose.heading)
    const rx = -fz
    const rz = fx
    const forwardDistance = dx * fx + dz * fz
    const lateralDistance = dx * rx + dz * rz
    const halfWidth = vehicle.width / 2
    const frontNear = vehicle.length / 2 - 1.6
    const frontFar = vehicle.length / 2 + 6.5
    const inFront = forwardDistance > frontNear && forwardDistance < frontFar && Math.abs(lateralDistance) < halfWidth + 1.8
    const sideLength = Math.max(5, vehicle.length * 0.85)
    const inSide =
      Math.abs(lateralDistance) > halfWidth - 0.4 &&
      Math.abs(lateralDistance) < halfWidth + 3.4 &&
      forwardDistance > -sideLength / 2 - 0.6 &&
      forwardDistance < sideLength / 2 + 0.6
    if (inFront || inSide) return true
  }
  return false
}

function checkBlindSpots(state: SimState, events: SimEvent[]) {
  const inside = pointInsideHeavyBlindSpot(state)
  if (inside !== state.inBlindSpot) {
    state.inBlindSpot = inside
    events.push({ type: 'blind-spot', inside })
  }
  if (state.upgrades?.radar) {
    const near = nearHeavyBlindSpot(state)
    if (near && !state.inRadarZone) events.push({ type: 'radar-warn' })
    state.inRadarZone = near
  }
}

function hazardAhead(state: SimState) {
  const p = state.player
  const fx = Math.sin(p.heading)
  const fz = -Math.cos(p.heading)
  const rx = -fz
  const rz = fx
  for (const vehicle of state.ai) {
    const pose = getAiPose(vehicle)
    const dx = pose.x - p.x
    const dz = pose.z - p.z
    const forward = dx * fx + dz * fz
    if (forward < 1.2 || forward > 18) continue
    const lateral = Math.abs(dx * rx + dz * rz)
    if (lateral < Math.max(2.4, vehicle.width / 2 + 0.7)) return true
  }
  return false
}

function checkTelemetry(state: SimState, dt: number) {
  const telem = state.telemetry
  const input = state.inputs
  const p = state.player
  const moving = Math.abs(p.speed) > 0.8
  const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0)

  if (steer !== 0 && !telem.wasSteering && moving) {
    telem.steerEvents += 1
    if (state.time - telem.lastSignalAt <= 1.5) telem.blinkerGood += 1
  }
  telem.wasSteering = steer !== 0 && moving
  if (input.leftSignal || input.rightSignal) telem.lastSignalAt = state.time

  const hazard = hazardAhead(state)
  if (hazard) {
    if (telem.hazardArmedAt === null) telem.hazardArmedAt = state.time
  } else {
    telem.hazardArmedAt = null
  }
  if (input.brake && !telem.wasBrake && telem.hazardArmedAt !== null && moving) {
    telem.brakeSamplesMs.push(Math.max(0, (state.time - telem.hazardArmedAt) * 1000))
    if (telem.brakeSamplesMs.length > 40) telem.brakeSamplesMs.shift()
    telem.hazardArmedAt = null
  }
  telem.wasBrake = input.brake

  if (state.inBlindSpot) telem.blindSpotSeconds += dt
}

function checkHorn(state: SimState, events: SimEvent[]) {
  const p = state.player
  for (const vehicle of state.ai) {
    if (vehicle.type === 'ambulance') continue
    if (state.time - vehicle.lastHornAt < 2.5) continue
    if (vehicle.speed < 1.5) continue
    const pose = getAiPose(vehicle)
    const dx = p.x - pose.x
    const dz = p.z - pose.z
    const fx = Math.sin(pose.heading)
    const fz = -Math.cos(pose.heading)
    const forward = dx * fx + dz * fz
    if (forward < 1.5 || forward > 16) continue
    const lateral = Math.abs(dx * -fz + dz * fx)
    if (lateral < Math.max(2.4, vehicle.width / 2 + 0.9)) {
      vehicle.lastHornAt = state.time
      events.push({ type: 'horn', x: pose.x, z: pose.z, distance: Math.hypot(dx, dz) })
      return
    }
  }
}

function checkAmbulance(state: SimState, events: SimEvent[]) {
  const ambulance = state.ai.find((vehicle) => vehicle.type === 'ambulance')
  if (!ambulance) return
  const pose = getAiPose(ambulance)
  const p = state.player
  const dist = Math.hypot(p.x - pose.x, p.z - pose.z)

  const inside = dist < 34
  if (inside !== state.sirenOn) {
    state.sirenOn = inside
    events.push({ type: 'siren', inside, distance: dist })
  }

  if (state.ambulanceJudged && dist > 24) state.ambulanceJudged = false
  if (state.ambulanceJudged || dist > 7) return

  const dx = p.x - pose.x
  const dz = p.z - pose.z
  const fx = Math.sin(pose.heading)
  const fz = -Math.cos(pose.heading)
  const rx = -fz
  const rz = fx
  const forward = dx * fx + dz * fz
  const lateral = dx * rx + dz * rz
  if (Math.abs(forward) > 3.6) return

  state.ambulanceJudged = true
  const halfWidth = ambulance.width / 2 + 0.5
  const speed = Math.abs(p.speed)
  if (Math.abs(lateral) <= halfWidth) {
    events.push({ type: 'ambulance-block' })
  } else if (lateral > 0.3 && lateral < 5.4 && speed < 2.4) {
    events.push({ type: 'ambulance-yield' })
  }
}

function checkRedLight(state: SimState, events: SimEvent[]) {
  if (state.role === 'pedestrian') {
    const crossed = state.prevPlayer.z > 0 !== state.player.z > 0
    if (!crossed) {
      if (Math.abs(state.player.z) > 2) state.crossedIntersection = false
      return
    }
    const colors = getLightColors(getCurrentCycle(state.time, state.map), state.map)
    const unsafe = colors.ew !== 'red'
    if (unsafe && !state.crossedIntersection) {
      state.crossedIntersection = true
      state.stats.redLightViolations += 1
      events.push({ type: 'red-light' })
    } else if (!unsafe) {
      state.crossedIntersection = true
    }
    return
  }

  const p = state.player
  const crossedZ = state.prevPlayer.z > 0 !== p.z > 0
  if (!crossedZ) {
    if (Math.abs(p.z) > 10) state.crossedIntersection = false
    return
  }
  const colors = getLightColors(getCurrentCycle(state.time, state.map), state.map)
  if (Math.abs(p.x) < 8.5) {
    if (colors.ns === 'red' && !state.crossedIntersection) {
      state.stats.redLightViolations += 1
      events.push({ type: 'red-light' })
    }
    state.crossedIntersection = true
  }
}

function checkTriggersAndFinish(state: SimState, events: SimEvent[]) {
  if (state.finished) return
  const triggers = getTriggersForRole(state.role)
  const p = state.player
  for (const trigger of triggers) {
    if (state.doneTriggers.has(trigger.id)) continue
    const distance = Math.hypot(p.x - trigger.x, p.z - trigger.z)
    if (distance <= trigger.radius) {
      state.doneTriggers.add(trigger.id)
      events.push({ type: 'trigger', trigger })
      break
    }
  }

  // Kéo dài chặng: kết thúc khi quãng đường >= 500m HOẶC thời gian >= 90 giây.
  // Xe cơ giới không còn kết thúc theo tọa độ — người chơi tự do chạy hết đại lộ và quay đầu.
  const finished =
    state.role === 'pedestrian'
      ? (p.z <= -7.2 && Math.abs(p.x - 8) < 4.5) || state.stats.distanceMeters >= 500 || state.time >= 90
      : state.stats.distanceMeters >= 500 || state.time >= 90
  if (finished && !state.finishLatched) {
    state.finishLatched = true
    state.finished = true
    events.push({ type: 'finish', stats: { ...state.stats, telemetry: summarizeTelemetry(state.telemetry) } })
  }
}

export function summarizeTelemetry(telemetry: Telemetry): TelemetrySummary {
  const samples = telemetry.brakeSamplesMs
  const avgBrakeReactionMs = samples.length > 0 ? Math.round(samples.reduce((sum, value) => sum + value, 0) / samples.length) : null
  return {
    avgBrakeReactionMs,
    blindSpotSeconds: Math.round(telemetry.blindSpotSeconds * 10) / 10,
    blinkerPercent: telemetry.steerEvents > 0 ? Math.round((telemetry.blinkerGood / telemetry.steerEvents) * 100) : null,
  }
}

export function stepSimulation(state: SimState, dt: number): SimEvent[] {
  if (state.finished) return []
  const clampedDt = Math.min(dt, 0.05)
  state.time += clampedDt
  updatePlayer(state, clampedDt)
  updateAi(state, clampedDt)

  const events: SimEvent[] = []
  checkRedLight(state, events)
  checkCollisions(state, events)
  checkBlindSpots(state, events)
  checkHorn(state, events)
  checkAmbulance(state, events)
  checkTriggersAndFinish(state, events)
  checkTelemetry(state, clampedDt)

  state.history.push(makeSnapshot(state))
  if (state.history.length > HISTORY_LIMIT) state.history.splice(0, state.history.length - HISTORY_LIMIT)
  return events
}

function moveToward(value: number, target: number, amount: number) {
  if (value < target) return Math.min(value + amount, target)
  return Math.max(value - amount, target)
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}
