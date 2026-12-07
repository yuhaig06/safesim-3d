import { useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  brakingDeceleration,
  createSimulation,
  getAiPose,
  getCurrentCycle,
  getLightColors,
  getSignalTiming,
  stepSimulation,
  type AiVehicle,
  type Inputs,
  type SimEvent,
  type SimSnapshot,
  type SimState,
  type SkidMark,
} from '../game/simulation'
import { getMap } from '../data/maps'
import type { HudState, PlayerProfile, VehicleType, WeatherMode } from '../game/types'
import { CameraRig } from './CameraRig'
import { Environment } from './Environment'
import { TrafficLights } from './TrafficLights'
import { VehicleMesh, type MotionRef } from './VehicleMesh'
import { BlindSpots, PillarBlindSpots, RiderBlindSpots } from './BlindSpots'
import { Rain } from './Rain'
import { setSkidScreech } from '../game/sound'

const roleColors: Record<PlayerProfile['role'], string> = {
  pedestrian: '#f97316',
  bike: '#22c55e',
  ebike: '#eab308',
  scooter: '#fb7185',
  motor125: '#818cf8',
  motorBig: '#2dd4bf',
  car: '#60a5fa',
  truck: '#f97316',
  bus: '#0ea5e9',
}

const roleVehicleKind: Record<PlayerProfile['role'], VehicleType> = {
  pedestrian: 'pedestrian',
  bike: 'bike',
  ebike: 'ebike',
  scooter: 'scooter',
  motor125: 'motorbike',
  motorBig: 'motorbike',
  car: 'car',
  truck: 'truck',
  bus: 'bus',
}

const twoWheelerRoles: PlayerProfile['role'][] = ['bike', 'ebike', 'scooter', 'motor125', 'motorBig']
const leanRoles: PlayerProfile['role'][] = ['scooter', 'motor125', 'motorBig']

export interface ReplayData {
  history: SimSnapshot[]
  final: SimSnapshot
}

function PlayerView({ simRef, inputsRef, role, showBlindSpots, night, highBeam }: { simRef: RefObject<SimState | null>; inputsRef: RefObject<Inputs>; role: PlayerProfile['role']; showBlindSpots: boolean; night: boolean; highBeam?: boolean }) {
  const group = useRef<THREE.Group>(null)
  const motionRef = useRef<MotionRef>({ speed: 0, steer: 0 })
  const [signal, setSignal] = useState<'none' | 'left' | 'right'>('none')
  const [signalVisible, setSignalVisible] = useState(true)
  const hudTimer = useRef(0)

  useFrame((state, delta) => {
    const sim = simRef.current
    const node = group.current
    if (!sim || !node) return
    node.position.set(sim.player.x, 0, sim.player.z)
    node.rotation.y = -sim.player.heading
    motionRef.current.speed = sim.player.speed
    const input = inputsRef.current
    motionRef.current.steer = (input.right ? 1 : 0) - (input.left ? 1 : 0)
    if (leanRoles.includes(role)) {
      const speedFactor = Math.min(Math.abs(sim.player.speed) / 12, 1)
      node.rotation.z = -motionRef.current.steer * speedFactor * 0.32 * (sim.player.speed >= 0 ? 1 : -1)
    } else {
      node.rotation.z = 0
    }
    hudTimer.current += delta
    if (hudTimer.current >= 0.12) {
      hudTimer.current = 0
      setSignal(input.leftSignal ? 'left' : input.rightSignal ? 'right' : 'none')
      setSignalVisible(Math.floor(state.clock.elapsedTime * 2.4) % 2 === 0)
    }
  })

  const heavy = role === 'truck' || role === 'bus'
  const isCar = role === 'car'
  const isTwoWheeler = twoWheelerRoles.includes(role)
  const dims = role === 'bus' ? { length: 11, width: 2.6, height: 2.35 }
    : role === 'truck' ? { length: 8.5, width: 2.5, height: 2.2 }
    : isCar ? { length: 4.4, width: 1.9, height: 1.55 }
    : role === 'motorBig' ? { length: 2.5, width: 1.0, height: 1.6 }
    : role === 'motor125' ? { length: 2.2, width: 0.9, height: 1.5 }
    : role === 'scooter' ? { length: 1.9, width: 0.7, height: 1.35 }
    : role === 'ebike' ? { length: 1.9, width: 0.8, height: 1.4 }
    : role === 'bike' ? { length: 1.7, width: 0.7, height: 1.3 }
    : { length: 0.8, width: 0.8, height: 1.8 }
  const kind = roleVehicleKind[role]

  return (
    <group ref={group}>
      <VehicleMesh kind={kind} color={roleColors[role]} length={dims.length} width={dims.width} height={dims.height} signal={signal} signalVisible={signalVisible} motionRef={motionRef} lightsOn={night} spotlight={night || highBeam === true} />
      {heavy && <BlindSpots length={dims.length} width={dims.width} visible={showBlindSpots} />}
      {isCar && <PillarBlindSpots length={dims.length} width={dims.width} visible={showBlindSpots} />}
      {isTwoWheeler && <RiderBlindSpots length={dims.length} width={dims.width} visible={showBlindSpots} />}
    </group>
  )
}

function AiVehicleView({ vehicle, simRef, showBlindSpots, night }: { vehicle: AiVehicle; simRef: RefObject<SimState | null>; showBlindSpots: boolean; night: boolean }) {
  const group = useRef<THREE.Group>(null)
  const blindRef = useRef<THREE.Group>(null)
  const motionRef = useRef<MotionRef>({ speed: vehicle.maxSpeed, steer: 0 })
  useFrame(() => {
    const node = group.current
    if (!node) return
    const pose = getAiPose(vehicle)
    node.position.set(pose.x, 0, pose.z)
    node.rotation.y = -pose.heading
    motionRef.current.speed = vehicle.speed
    const sim = simRef.current
    if (blindRef.current && sim) {
      const p = sim.player
      blindRef.current.visible = Math.hypot(p.x - pose.x, p.z - pose.z) < 55
    }
  })
  const heavy = vehicle.type === 'truck' || vehicle.type === 'bus'
  const pullingIn = vehicle.stopWindow !== null && vehicle.offset > vehicle.homeOffset + 0.5
  return (
    <group ref={group}>
      <VehicleMesh
        kind={vehicle.type}
        color={vehicle.color}
        length={vehicle.length}
        width={vehicle.width}
        height={vehicle.type === 'bus' ? 2.35 : vehicle.type === 'truck' ? 2.2 : vehicle.type === 'ambulance' ? 2 : 1.45}
        signal={pullingIn ? 'hazard' : 'none'}
        signalVisible={pullingIn}
        motionRef={motionRef}
        lightsOn={night || vehicle.type === 'ambulance'}
      />
      <group ref={blindRef}>
        {heavy && <BlindSpots length={vehicle.length} width={vehicle.width} visible={showBlindSpots} />}
        {vehicle.type === 'car' && <PillarBlindSpots length={vehicle.length} width={vehicle.width} visible={showBlindSpots} />}
      </group>
    </group>
  )
}

function DynamicSkid({ simRef, inputsRef, role }: { simRef: RefObject<SimState | null>; inputsRef: RefObject<Inputs>; role: PlayerProfile['role'] }) {
  const mesh = useRef<THREE.Mesh>(null)
  const vehicleLength = role === 'bus' ? 11 : role === 'truck' ? 8.5 : role === 'car' ? 4.4 : role === 'motorBig' ? 2.5 : role === 'motor125' ? 2.2 : role === 'scooter' ? 1.9 : role === 'ebike' ? 1.9 : role === 'bike' ? 1.7 : 0.7
  const markWidth = role === 'bus' ? 2.1 : role === 'truck' ? 2 : role === 'car' ? 1.6 : role === 'motorBig' ? 0.8 : role === 'motor125' ? 0.75 : role === 'scooter' ? 0.65 : role === 'ebike' ? 0.7 : role === 'bike' ? 0.6 : 0.45

  useFrame(() => {
    const sim = simRef.current
    const node = mesh.current
    if (!sim || !node) return
    const p = sim.player
    const speed = Math.abs(p.speed)
    const active = inputsRef.current.brake && speed > 1.2
    if (!active) {
      node.visible = false
      return
    }
    const decel = brakingDeceleration(role, sim.weather)
    const length = Math.min(24, (speed * speed) / (2 * Math.max(decel, 0.1)))
    const fx = Math.sin(p.heading)
    const fz = -Math.cos(p.heading)
    const back = vehicleLength / 2 + length / 2 + 0.4
    node.visible = true
    node.position.set(p.x - fx * back, 0.045, p.z - fz * back)
    node.rotation.set(0, -p.heading, 0)
    node.scale.set(1, 1, length)
  })

  return (
    <mesh ref={mesh} visible={false}>
      <boxGeometry args={[markWidth, 0.02, 1]} />
      <meshBasicMaterial color="#0f172a" transparent opacity={0.32} depthWrite={false} />
    </mesh>
  )
}

function SkidMarkLayer({ marks }: { marks: (SkidMark & { id: string })[] }) {
  return (
    <group>
      {marks.map((mark) => (
        <mesh key={mark.id} position={[mark.x, 0.05, mark.z]} rotation={[0, -mark.heading, 0]}>
          <boxGeometry args={[mark.width, 0.02, mark.length]} />
          <meshBasicMaterial color="#111827" transparent opacity={0.38} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

function lerpAngle(a: number, b: number, t: number) {
  return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t
}

function applyReplaySample(sim: SimState, replay: ReplayData, t: number) {
  const hist = replay.history
  if (hist.length === 0) return
  let index = hist.length - 1
  while (index > 0 && hist[index].t > t) index -= 1
  const s1 = hist[index]
  const s0 = index > 0 ? hist[index - 1] : s1
  const span = Math.max(0.0001, s1.t - s0.t)
  const alpha = THREE.MathUtils.clamp((t - s0.t) / span, 0, 1)

  const px = THREE.MathUtils.lerp(s0.px, s1.px, alpha)
  const pz = THREE.MathUtils.lerp(s0.pz, s1.pz, alpha)
  const ph = lerpAngle(s0.ph, s1.ph, alpha)
  const ps = THREE.MathUtils.lerp(s0.ps, s1.ps, alpha)

  sim.time = t
  sim.player.x = px
  sim.player.z = pz
  sim.player.heading = ph
  sim.player.speed = ps
  sim.prevPlayer = { x: px, z: pz }

  for (let i = 0; i < s1.ai.length; i += 1) {
    const entry = s1.ai[i]
    const vehicle = sim.ai.find((item) => item.id === entry.id)
    if (!vehicle) continue
    const prev = s0.ai[i]
    const mix = (a: number, b: number) => THREE.MathUtils.lerp(a, b, alpha)
    vehicle.replayPose = {
      x: mix(prev?.x ?? entry.x, entry.x),
      z: mix(prev?.z ?? entry.z, entry.z),
      heading: prev ? lerpAngle(prev.h, entry.h, alpha) : entry.h,
    }
  }
}

function applyFinalSnapshot(sim: SimState, final: SimSnapshot) {
  sim.time = final.t
  sim.player.x = final.px
  sim.player.z = final.pz
  sim.player.heading = final.ph
  sim.player.speed = final.ps
  sim.prevPlayer = { x: final.px, z: final.pz }
  for (const entry of final.ai) {
    const vehicle = sim.ai.find((item) => item.id === entry.id)
    if (vehicle) vehicle.replayPose = { x: entry.x, z: entry.z, heading: entry.h }
  }
}

function ReplayDriver({ simRef, replay, skipToken, onFrozen }: { simRef: RefObject<SimState | null>; replay: ReplayData; skipToken: number; onFrozen: () => void }) {
  const clock = useRef(0)
  const finished = useRef(false)
  const lastSkip = useRef(skipToken)

  useFrame((_, delta) => {
    const sim = simRef.current
    if (!sim) return
    if (skipToken !== lastSkip.current) {
      lastSkip.current = skipToken
      clock.current = 1e9
    }
    if (finished.current) return

    const start = replay.history.length > 0 ? replay.history[0].t : replay.final.t - 3
    const end = replay.final.t
    const span = Math.max(0.001, end - start)
    clock.current += Math.min(delta, 0.05)
    const sampleTime = start + Math.min(clock.current * 0.25, span)

    if (sampleTime >= end - 0.0001) {
      applyFinalSnapshot(sim, replay.final)
      finished.current = true
      onFrozen()
      return
    }
    applyReplaySample(sim, replay, sampleTime)
  })

  return null
}

function SimulationRunner({
  simRef,
  inputsRef,
  paused,
  weather,
  onEvent,
  onHud,
  viewMode,
}: {
  simRef: RefObject<SimState | null>
  inputsRef: RefObject<Inputs>
  paused: boolean
  weather: WeatherMode
  onEvent: (event: SimEvent) => void
  onHud: (hud: HudState) => void
  viewMode: 'student' | 'driver'
}) {
  const hudTimer = useRef(0)
  const skidWasOn = useRef(false)
  useFrame((_, delta) => {
    const sim = simRef.current
    if (!sim) return
    sim.inputs = inputsRef.current
    sim.weather = weather
    if (!paused) {
      const events = stepSimulation(sim, delta)
      for (const event of events) onEvent(event)
    }
    const skidOn = !paused && weather === 'rain' && inputsRef.current.brake && Math.abs(sim.player.speed) > 3
    if (skidOn !== skidWasOn.current) {
      skidWasOn.current = skidOn
      setSkidScreech(skidOn)
    }
    hudTimer.current += delta
    if (hudTimer.current >= 0.12) {
      hudTimer.current = 0
      const cycle = getCurrentCycle(sim.time, sim.map)
      const colors = getLightColors(cycle, sim.map)
      const p = sim.player
      const onEwRoad = sim.role !== 'pedestrian' && Math.abs(p.z) < 7 && Math.abs(p.x) > 7.5
      const relevant = sim.role === 'pedestrian' || onEwRoad ? colors.ew : colors.ns
      const safe = sim.role === 'pedestrian' ? relevant === 'red' : relevant === 'green'
      const speedKmh = Math.abs(p.speed) * 3.6
      const schoolZone = sim.role === 'pedestrian' ? p.z < -4.5 : p.z < -8 && p.z > -18
      onHud({
        speedKmh,
        light: safe ? 'green' : relevant === 'yellow' ? 'yellow' : 'red',
        lightLabel: sim.role === 'pedestrian' ? 'Tín hiệu xe trên đường' : onEwRoad ? 'Tín hiệu trục Đông–Tây' : 'Tín hiệu trục Bắc–Nam',
        distanceMeters: sim.stats.distanceMeters,
        signal: inputsRef.current.leftSignal ? 'left' : inputsRef.current.rightSignal ? 'right' : 'none',
        inSchoolZone: schoolZone,
        viewMode,
        playerX: p.x,
        playerZ: p.z,
        playerHeading: p.heading,
        ai: sim.ai.map((vehicle) => {
          const pose = getAiPose(vehicle)
          return { x: pose.x, z: pose.z, type: vehicle.type, h: pose.heading }
        }),
      })
    }
  })
  return null
}

function LightsBridge({ simRef, onTiming }: { simRef: RefObject<SimState | null>; onTiming: (timing: ReturnType<typeof getSignalTiming>) => void }) {
  const timer = useRef(0)
  useFrame((_, delta) => {
    const sim = simRef.current
    if (!sim) return
    timer.current += delta
    if (timer.current >= 0.25) {
      timer.current = 0
      onTiming(getSignalTiming(sim.time, sim.map))
    }
  })
  return null
}

const weatherLook: Record<WeatherMode, { bg: string; fog: string; fogNear: number; fogFar: number; ambient: number; sun: number; sunColor: string }> = {
  sunny: { bg: '#bfdbfe', fog: '#bfdbfe', fogNear: 42, fogFar: 115, ambient: 0.55, sun: 1.15, sunColor: '#fff7e0' },
  rain: { bg: '#5b6b7f', fog: '#5b6b7f', fogNear: 30, fogFar: 88, ambient: 0.42, sun: 0.7, sunColor: '#dbeafe' },
  night: { bg: '#0b1020', fog: '#0b1020', fogNear: 34, fogFar: 98, ambient: 0.2, sun: 0.22, sunColor: '#93c5fd' },
}

function FpsGovernor({ onQuality }: { onQuality: (quality: 'high' | 'low') => void }) {
  const acc = useRef({ frames: 0, time: 0, low: false })
  useFrame((_, delta) => {
    const state = acc.current
    state.frames += 1
    state.time += Math.min(delta, 0.25)
    if (state.time < 2) return
    const fps = state.frames / state.time
    state.frames = 0
    state.time = 0
    if (fps < 42 && !state.low) {
      state.low = true
      onQuality('low')
    } else if (fps > 55 && state.low) {
      state.low = false
      onQuality('high')
    }
  })
  return null
}

interface SafeSimSceneProps {
  profile: PlayerProfile
  inputsRef: RefObject<Inputs>
  skidMarks: (SkidMark & { id: string })[]
  paused: boolean
  showBlindSpots: boolean
  viewMode: 'student' | 'driver'
  weather: WeatherMode
  replay: ReplayData | null
  replayStage: 'play' | 'frozen' | null
  skipToken: number
  onReplayFrozen: () => void
  onEvent: (event: SimEvent) => void
  onHud: (hud: HudState) => void
}

export function SafeSimScene({ profile, inputsRef, skidMarks, paused, showBlindSpots, viewMode, weather, replay, replayStage, skipToken, onReplayFrozen, onEvent, onHud }: SafeSimSceneProps) {
  const map = getMap(profile.mapId)
  const [sim] = useState(() => createSimulation(profile.role, profile.mapId, profile.upgrades))
  const simRef = useRef<SimState | null>(sim)
  const [signalTiming, setSignalTiming] = useState<ReturnType<typeof getSignalTiming>>(() => getSignalTiming(0, map))
  const look = weatherLook[weather]
  const night = weather === 'night'
  const fogNear = look.fogNear * map.fogMul
  const fogFar = look.fogFar * map.fogMul
  const [quality, setQuality] = useState<'high' | 'low'>('high')
  const orbitCenter = replayStage === 'frozen' && replay ? { x: replay.final.px, z: replay.final.pz } : null

  return (
    <Canvas shadows dpr={quality === 'low' ? 1 : [1, 1.5]} camera={{ position: [0, 7, 22], fov: 55, near: 0.1, far: 320 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
      <color attach="background" args={[look.bg]} />
      <fog attach="fog" args={[look.fog, fogNear, fogFar]} />
      <ambientLight intensity={look.ambient} />
      <directionalLight
        position={[18, 30, 12]}
        intensity={look.sun}
        color={look.sunColor}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-35}
        shadow-camera-right={35}
        shadow-camera-top={35}
        shadow-camera-bottom={-35}
      />
      <Environment night={night} wet={weather === 'rain'} decor={map.decor} />
      <TrafficLights ns={signalTiming.ns} ew={signalTiming.ew} />
      <PlayerView simRef={simRef} inputsRef={inputsRef} role={profile.role} showBlindSpots={showBlindSpots} night={night} highBeam={profile.upgrades?.led === true && weather === 'rain'} />
      <DynamicSkid simRef={simRef} inputsRef={inputsRef} role={profile.role} />
      <SkidMarkLayer marks={skidMarks} />
      {sim.ai.map((vehicle) => (
        <AiVehicleView key={vehicle.id} vehicle={vehicle} simRef={simRef} showBlindSpots={showBlindSpots} night={night} />
      ))}
      {weather === 'rain' && <Rain simRef={simRef} count={quality === 'low' ? 240 : 650} />}
      {replay && <ReplayDriver simRef={simRef} replay={replay} skipToken={skipToken} onFrozen={onReplayFrozen} />}
      <CameraRig simRef={simRef} role={profile.role} viewMode={viewMode} orbitCenter={orbitCenter} />
      <SimulationRunner simRef={simRef} inputsRef={inputsRef} paused={paused} weather={weather} onEvent={onEvent} onHud={onHud} viewMode={viewMode} />
      <LightsBridge simRef={simRef} onTiming={setSignalTiming} />
      <FpsGovernor onQuality={setQuality} />
    </Canvas>
  )
}
