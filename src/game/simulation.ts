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
  axis: 'ns' | 'ew'
  coord: number
  offset: number
  dir: 1 | -1
  speed: number
  maxSpeed: number
  length: number
  width: number
  color: string
  homeOffset: number
  laneTarget: number | null
  laneTimer: number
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
  crossedIntersectionX: boolean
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

// Làn đường Việt Nam: làn trong (sát trục giữa) cho ô tô/tải/buýt,
// làn ngoài (sát lề phải) cho xe đạp/xe máy. offset luôn về phía bên phải
// theo chiều chạy (luật giao thông hữu nghị).
const LANE_INNER = 2.5
const LANE_OUTER = 4.5
const CROSS_STREET_X = [-150, -75, 75, 150]

function laneOffset(axis: AiVehicle['axis'], dir: 1 | -1, lane: 'inner' | 'outer') {
  const side = axis === 'ew' ? dir : -dir
  return side * (lane === 'inner' ? LANE_INNER : LANE_OUTER)
}

// Vùng đường đi được: hợp của trục Bắc–Nam, trục Đông–Tây và các đường ngang.
function drivableAt(x: number, z: number) {
  if (Math.abs(x) <= 6.4 && Math.abs(z) <= 26.6) return true
  if (Math.abs(z) <= 6.4 && Math.abs(x) <= 190) return true
  for (const cx of CROSS_STREET_X) {
    if (Math.abs(x - cx) <= 5.4 && Math.abs(z) <= 26.6) return true
  }
  return false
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
  if (role === 'pedestrian') return { x: 6.8, z: 7.6, heading: 0, speed: 0 }
  const heavy = role === 'truck' || role === 'bus' || role === 'car'
  return { x: heavy ? LANE_INNER : LANE_OUTER, z: 26, heading: 0, speed: 0 }
}

function aiVehicle(
  id: string,
  type: AiVehicleType,
  axis: AiVehicle['axis'],
  coord: number,
  offset: number,
  dir: 1 | -1,
  color: string,
  extra?: Partial<Pick<AiVehicle, 'stopWindow' | 'curbOffset' | 'laneTimer'>>,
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
    axis,
    coord,
    offset,
    dir,
    speed: dims.maxSpeed,
    maxSpeed: dims.maxSpeed,
    length: dims.length,
    width: dims.width,
    color,
    homeOffset: offset,
    laneTarget: null,
    laneTimer: extra?.laneTimer ?? 0,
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
          aiVehicle('car-ew-1', 'car', 'ew', -34, laneOffset('ew', 1, 'inner'), 1, '#38bdf8'),
          aiVehicle('car-ew-2', 'car', 'ew', -4, laneOffset('ew', -1, 'inner'), -1, '#a855f7'),
          aiVehicle('bus-ew-1', 'bus', 'ew', 22, laneOffset('ew', -1, 'inner'), -1, '#22c55e', { stopWindow: { start: 5.0, end: 8.4 }, curbOffset: laneOffset('ew', -1, 'outer'), laneTimer: 1.2 }),
          aiVehicle('car-ns-1', 'car', 'ns', -20, laneOffset('ns', 1, 'inner'), 1, '#ec4899'),
          aiVehicle('motorbike-ew-1', 'motorbike', 'ew', -26, laneOffset('ew', -1, 'outer'), -1, '#475569', { laneTimer: 2.5 }),
          aiVehicle('motorbike-ew-2', 'motorbike', 'ew', 30, laneOffset('ew', 1, 'outer'), 1, '#334155', { laneTimer: 5.0 }),
          aiVehicle('motorbike-ns-1', 'motorbike', 'ns', 20, laneOffset('ns', -1, 'outer'), -1, '#334155', { laneTimer: 4.0 }),
          aiVehicle('ambulance-ns-1', 'ambulance', 'ns', -44, laneOffset('ns', 1, 'inner'), 1, '#f8fafc'),
        ]
      : map.id === 'mixed_highway'
        ? [
            aiVehicle('car-ew-1', 'car', 'ew', -34, laneOffset('ew', 1, 'inner'), 1, '#38bdf8'),
            aiVehicle('car-ew-2', 'car', 'ew', -14, laneOffset('ew', -1, 'inner'), -1, '#a855f7'),
            aiVehicle('car-ew-3', 'car', 'ew', 8, laneOffset('ew', 1, 'inner'), 1, '#ec4899'),
            aiVehicle('car-ew-4', 'car', 'ew', 30, laneOffset('ew', -1, 'inner'), -1, '#f97316'),
            aiVehicle('truck-ew-1', 'truck', 'ew', 18, laneOffset('ew', 1, 'inner'), 1, '#64748b'),
            aiVehicle('car-ns-1', 'car', 'ns', -20, laneOffset('ns', 1, 'inner'), 1, '#ec4899'),
            aiVehicle('car-ns-2', 'car', 'ns', -2, laneOffset('ns', -1, 'inner'), -1, '#22c55e'),
            aiVehicle('car-ns-3', 'car', 'ns', 24, laneOffset('ns', 1, 'inner'), 1, '#a855f7'),
            aiVehicle('bus-ns-1', 'bus', 'ns', 14, laneOffset('ns', -1, 'inner'), -1, '#0ea5e9'),
            aiVehicle('motorbike-ew-1', 'motorbike', 'ew', -26, laneOffset('ew', -1, 'outer'), -1, '#475569', { laneTimer: 2.5 }),
            aiVehicle('motorbike-ns-1', 'motorbike', 'ns', 20, laneOffset('ns', -1, 'outer'), -1, '#334155', { laneTimer: 4.0 }),
            aiVehicle('ambulance-ew-1', 'ambulance', 'ew', -44, laneOffset('ew', 1, 'inner'), 1, '#f8fafc'),
          ]
        : [
            aiVehicle('car-ew-1', 'car', 'ew', -34, laneOffset('ew', 1, 'inner'), 1, '#38bdf8'),
            aiVehicle('truck-ew-1', 'truck', 'ew', -14, laneOffset('ew', 1, 'inner'), 1, '#f97316'),
            aiVehicle('car-ew-2', 'car', 'ew', -4, laneOffset('ew', -1, 'inner'), -1, '#a855f7'),
            aiVehicle('bus-ew-1', 'bus', 'ew', 22, laneOffset('ew', -1, 'inner'), -1, '#22c55e', { stopWindow: { start: 5.0, end: 8.4 }, curbOffset: laneOffset('ew', -1, 'outer'), laneTimer: 1.2 }),
            aiVehicle('truck-ew-2', 'truck', 'ew', 36, laneOffset('ew', 1, 'inner'), 1, '#64748b'),
            aiVehicle('car-ns-1', 'car', 'ns', -20, laneOffset('ns', 1, 'inner'), 1, '#ec4899'),
            aiVehicle('bus-ns-1', 'bus', 'ns', 14, laneOffset('ns', 1, 'inner'), 1, '#0ea5e9'),
            aiVehicle('motorbike-ew-1', 'motorbike', 'ew', -26, laneOffset('ew', -1, 'outer'), -1, '#475569', { laneTimer: 2.5 }),
            aiVehicle('motorbike-ns-1', 'motorbike', 'ns', 20, laneOffset('ns', -1, 'outer'), -1, '#334155', { laneTimer: 4.0 }),
            aiVehicle('ambulance-ns-1', 'ambulance', 'ns', -44, laneOffset('ns', 1, 'inner'), 1, '#f8fafc'),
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
    crossedIntersectionX: false,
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

function inStopWindow(vehicle: AiVehicle, time: number) {
  return vehicle.stopWindow !== null && time >= vehicle.stopWindow.start && time <= vehicle.stopWindow.end
}

function updateAi(state: SimState, dt: number) {
  const colors = getLightColors(getCurrentCycle(state.time, state.map), state.map)
  for (const vehicle of state.ai) {
    const priority = vehicle.type === 'ambulance'
    const color = vehicle.axis === 'ns' ? colors.ns : colors.ew
    const canProceed = priority || color !== 'red'
    const stopping = inStopWindow(vehicle, state.time)

    const stopLine = Math.sign(vehicle.coord || 1) * 7
    const distToLine = (stopLine - vehicle.coord) * vehicle.dir
    const nearDecision = Math.abs(vehicle.coord) < 8 || distToLine < 15
    const mustStop = !canProceed && !priority && nearDecision
    const desiredSpeed = stopping || mustStop ? 0 : vehicle.maxSpeed
    const rate = desiredSpeed > vehicle.speed ? 3.2 : 5.5
    vehicle.speed = moveToward(vehicle.speed, desiredSpeed, rate * dt)

    if (vehicle.curbOffset !== null) {
      vehicle.offset = moveToward(vehicle.offset, stopping ? vehicle.curbOffset : vehicle.homeOffset, 1.1 * dt)
    } else if (vehicle.type === 'motorbike') {
      vehicle.laneTimer -= dt
      if (vehicle.laneTimer <= 0) {
        const atHome = Math.abs(vehicle.offset - vehicle.homeOffset) < 0.4
        const side = Math.sign(vehicle.homeOffset) || 1
        vehicle.laneTarget = side * (atHome ? LANE_INNER : LANE_OUTER)
        vehicle.laneTimer = 2 + Math.random() * 2.6
      }
      if (vehicle.laneTarget !== null) {
        const diff = vehicle.laneTarget - vehicle.offset
        const step = 2.3 * dt
        if (Math.abs(diff) <= step) {
          vehicle.offset = vehicle.laneTarget
          if (vehicle.laneTarget === vehicle.homeOffset) vehicle.laneTarget = null
        } else {
          vehicle.offset += Math.sign(diff) * step
        }
      }
    }

    let next = vehicle.coord + vehicle.dir * vehicle.speed * dt

    if (!canProceed && !priority) {
      const approaching = vehicle.coord * vehicle.dir < 0
      const outsideIntersection = Math.abs(vehicle.coord) > 7
      if (approaching && outsideIntersection) {
        const line = Math.sign(vehicle.coord) * 7
        const wouldPass = vehicle.dir === 1 ? next > line : next < line
        if (wouldPass) {
          next = line
          vehicle.speed = 0
        }
      }
    }

    vehicle.coord = next
    if (vehicle.coord > 60 && vehicle.dir === 1) vehicle.coord = -60
    if (vehicle.coord < -60 && vehicle.dir === -1) vehicle.coord = 60
  }
}

export function getAiPose(vehicle: AiVehicle): Vec2 & { heading: number } {
  if (vehicle.replayPose) return vehicle.replayPose
  if (vehicle.axis === 'ew') {
    return { x: vehicle.coord, z: vehicle.offset, heading: vehicle.dir === 1 ? Math.PI / 2 : -Math.PI / 2 }
  }
  return { x: vehicle.offset, z: vehicle.coord, heading: vehicle.dir === 1 ? Math.PI : 0 }
}

function collisionRadius(role: Role, type: AiVehicleType) {
  const playerRadius =
    role === 'pedestrian' ? 0.7
    : role === 'truck' || role === 'bus' ? 3.4
    : role === 'car' ? 2.6
    : role === 'motorBig' || role === 'motor125' || role === 'scooter' ? 1.6
    : 1.9
  const aiRadius = type === 'bus' ? 4.4 : type === 'truck' || type === 'ambulance' ? 3.4 : type === 'motorbike' ? 1.1 : 2.4
  return playerRadius + aiRadius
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
  const p = state.player
  for (const vehicle of state.ai) {
    const pose = getAiPose(vehicle)
    const distance = Math.hypot(p.x - pose.x, p.z - pose.z)
    if (distance < collisionRadius(state.role, vehicle.type) * 0.72) {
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
  const crossedX = state.prevPlayer.x > 0 !== p.x > 0
  if (!crossedZ && !crossedX) {
    if (Math.abs(p.z) > 10) state.crossedIntersection = false
    if (Math.abs(p.x) > 10) state.crossedIntersectionX = false
    return
  }
  const colors = getLightColors(getCurrentCycle(state.time, state.map), state.map)
  if (crossedZ && Math.abs(p.x) < 8.5) {
    if (colors.ns === 'red' && !state.crossedIntersection) {
      state.stats.redLightViolations += 1
      events.push({ type: 'red-light' })
    }
    state.crossedIntersection = true
  }
  if (crossedX && Math.abs(p.z) < 8.5) {
    if (colors.ew === 'red' && !state.crossedIntersectionX) {
      state.stats.redLightViolations += 1
      events.push({ type: 'red-light' })
    }
    state.crossedIntersectionX = true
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

  const finished =
    state.role === 'pedestrian'
      ? p.z <= -7.2 && Math.abs(p.x - 8) < 4.5
      : p.z <= -25.2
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
