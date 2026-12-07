import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { VehicleType } from '../game/types'

export interface MotionRef {
  speed: number
  steer: number
}

interface VehicleMeshProps {
  kind: VehicleType
  color: string
  length?: number
  width?: number
  height?: number
  signal?: 'none' | 'left' | 'right' | 'hazard'
  signalVisible?: boolean
  motionRef?: RefObject<MotionRef>
  lightsOn?: boolean
  spotlight?: boolean
}

const GLASS = { color: '#0f172a', roughness: 0.12, metalness: 0.65, transparent: true, opacity: 0.62 }
const TIRE = { color: '#111827', roughness: 0.92 }
const RIM = { color: '#cbd5e1', roughness: 0.35, metalness: 0.7 }

function SpinWheel({
  position,
  radius,
  width = 0.26,
  motionRef,
}: {
  position: [number, number, number]
  radius: number
  width?: number
  motionRef?: RefObject<MotionRef>
}) {
  const spin = useRef<THREE.Group>(null)
  const steerGroup = useRef<THREE.Group>(null)

  useFrame((_, delta) => {
    const motion = motionRef?.current
    if (spin.current && motion) spin.current.rotation.x += (motion.speed / Math.max(radius, 0.1)) * delta
    if (steerGroup.current && motion) steerGroup.current.rotation.y = THREE.MathUtils.clamp(motion.steer * 0.45, -0.5, 0.5)
  })

  return (
    <group ref={steerGroup} position={position}>
      <group ref={spin}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[radius, radius, width, 14]} />
          <meshStandardMaterial {...TIRE} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[radius * 0.58, radius * 0.58, width + 0.03, 10]} />
          <meshStandardMaterial {...RIM} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[radius * 0.2, radius * 0.2, width + 0.06, 8]} />
          <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.4} />
        </mesh>
      </group>
    </group>
  )
}

function Headlights({ length, width, height, lightsOn, spotlight, single = false }: {
  length: number
  width: number
  height: number
  lightsOn: boolean
  spotlight?: boolean
  single?: boolean
}) {
  const target = useMemo(() => {
    const object = new THREE.Object3D()
    object.position.set(0, 0, -16)
    return object
  }, [])
  const spot = useRef<THREE.SpotLight>(null)
  useEffect(() => {
    if (spot.current) spot.current.target = target
  }, [target])

  const lampY = single ? height * 0.55 : height * 0.62
  const lampColor = lightsOn ? '#fff7d6' : '#475569'
  const emissive = lightsOn ? '#ffe9a8' : '#000000'
  const intensity = lightsOn ? 2.4 : 0.05

  return (
    <group>
      <primitive object={target} />
      {spotlight && (
        <spotLight
          ref={spot}
          position={[0, lampY + 0.15, -length / 2 - 0.15]}
          angle={0.6}
          penumbra={0.75}
          intensity={lightsOn ? 160 : 0}
          distance={42}
          decay={1.6}
          color="#fff1c4"
        />
      )}
      {spotlight && lightsOn && (
        <pointLight position={[0, lampY, -length / 2 - 0.5]} intensity={9} distance={15} decay={1.8} color="#fff3d6" />
      )}
      {single ? (
        <mesh position={[0, lampY, -length / 2 - 0.02]}>
          <sphereGeometry args={[0.09, 10, 10]} />
          <meshStandardMaterial color={lampColor} emissive={emissive} emissiveIntensity={intensity} />
        </mesh>
      ) : (
        <>
          <mesh position={[-width * 0.3, lampY, -length / 2 - 0.02]}>
            <boxGeometry args={[0.24, 0.14, 0.06]} />
            <meshStandardMaterial color={lampColor} emissive={emissive} emissiveIntensity={intensity} />
          </mesh>
          <mesh position={[width * 0.3, lampY, -length / 2 - 0.02]}>
            <boxGeometry args={[0.24, 0.14, 0.06]} />
            <meshStandardMaterial color={lampColor} emissive={emissive} emissiveIntensity={intensity} />
          </mesh>
        </>
      )}
      <mesh position={[-width * 0.3, lampY, length / 2 + 0.02]}>
        <boxGeometry args={[0.26, 0.12, 0.05]} />
        <meshStandardMaterial color={lightsOn ? '#fca5a5' : '#7f1d1d'} emissive={lightsOn ? '#ef4444' : '#000'} emissiveIntensity={lightsOn ? 1.6 : 0.15} />
      </mesh>
      <mesh position={[width * 0.3, lampY, length / 2 + 0.02]}>
        <boxGeometry args={[0.26, 0.12, 0.05]} />
        <meshStandardMaterial color={lightsOn ? '#fca5a5' : '#7f1d1d'} emissive={lightsOn ? '#ef4444' : '#000'} emissiveIntensity={lightsOn ? 1.6 : 0.15} />
      </mesh>
    </group>
  )
}

function Indicator({ x, y, z, on, visible }: { x: number; y: number; z: number; on: boolean; visible: boolean }) {
  return (
    <mesh position={[x, y, z]}>
      <boxGeometry args={[0.16, 0.1, 0.34]} />
      <meshStandardMaterial
        color={on && visible ? '#fdba74' : '#1f2937'}
        emissive={on && visible ? '#fb923c' : '#000000'}
        emissiveIntensity={on && visible ? 2 : 0}
      />
    </mesh>
  )
}

function Rider({ color, helmet = '#f8fafc', lean = 0.35 }: { color: string; helmet?: string; lean?: number }) {
  return (
    <group position={[0, 0.95, 0.15]} rotation={[lean, 0, 0]}>
      <mesh position={[0, 0.35, 0]} castShadow>
        <capsuleGeometry args={[0.2, 0.5, 4, 10]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.78, -0.08]} castShadow>
        <sphereGeometry args={[0.17, 14, 14]} />
        <meshStandardMaterial color="#f8c8a0" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.86, -0.08]} castShadow>
        <sphereGeometry args={[0.19, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
        <meshStandardMaterial color={helmet} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.32, -0.3]} rotation={[0.5, 0, 0]}>
        <capsuleGeometry args={[0.06, 0.4, 3, 6]} />
        <meshStandardMaterial color="#1e293b" roughness={0.9} />
      </mesh>
    </group>
  )
}

function TwoWheeler({ kind, length, width, signal, signalVisible, motionRef, lightsOn, spotlight }: VehicleMeshProps & { length: number; width: number }) {
  const wheelRadius = kind === 'ebike' ? 0.42 : kind === 'scooter' ? 0.34 : 0.38
  const isEbike = kind === 'ebike'
  const isScooter = kind === 'scooter'
  const frameColor = isEbike ? '#facc15' : kind === 'motorbike' ? '#334155' : isScooter ? '#fb7185' : '#22c55e'
  const helmet = isEbike ? '#facc15' : kind === 'motorbike' ? '#dc2626' : isScooter ? '#fbbf24' : '#f8fafc'

  return (
    <group>
      <SpinWheel position={[0, wheelRadius, -length / 2 + 0.45]} radius={wheelRadius} width={0.1} motionRef={motionRef} />
      <SpinWheel position={[0, wheelRadius, length / 2 - 0.45]} radius={wheelRadius} width={0.1} motionRef={motionRef} />

      <mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, length * 0.62, 8]} />
        <meshStandardMaterial color={frameColor} metalness={0.45} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.82, -length / 2 + 0.75]} rotation={[0.5, 0, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 0.7, 8]} />
        <meshStandardMaterial color={frameColor} metalness={0.45} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.98, length / 2 - 0.55]} castShadow>
        <boxGeometry args={[0.22, 0.1, 0.5]} />
        <meshStandardMaterial color="#1e293b" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.02, -length / 2 + 0.62]} castShadow>
        <boxGeometry args={[0.5, 0.28, 0.4]} />
        <meshStandardMaterial color="#e2e8f0" wireframe={false} roughness={0.6} transparent opacity={0.85} />
      </mesh>
      <mesh position={[0, 1.0, -length / 2 + 0.5]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.34, 0.34, 0.04]} />
        <meshStandardMaterial color="#94a3b8" wireframe transparent opacity={0.4} />
      </mesh>
      <mesh position={[0, 1.02, -length / 2 + 0.85]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.035, 0.035, width * 0.8, 8]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
      </mesh>
      {isEbike && (
        <mesh position={[0, 0.62, 0.15]} castShadow>
          <boxGeometry args={[0.34, 0.22, 0.7]} />
          <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.4} />
        </mesh>
      )}
      {kind === 'ebike' && (
        <mesh position={[0, 1.18, length / 4]}>
          <boxGeometry args={[0.06, 0.3, 0.06]} />
          <meshStandardMaterial color="#78350f" roughness={0.9} />
        </mesh>
      )}

      <Rider color={isEbike ? '#2563eb' : '#b91c1c'} helmet={helmet} lean={0.5} />

      <Indicator x={-(width / 2 + 0.1)} y={0.95} z={-length / 2 + 0.55} on={signal === 'left' || signal === 'hazard'} visible={!!signalVisible} />
      <Indicator x={width / 2 + 0.1} y={0.95} z={-length / 2 + 0.55} on={signal === 'right' || signal === 'hazard'} visible={!!signalVisible} />
      <Headlights length={length} width={width} height={1.4} lightsOn={!!lightsOn} spotlight={spotlight} single />
    </group>
  )
}

function CarBody({ color, length, width, motionRef, lightsOn, spotlight, signal, signalVisible }: VehicleMeshProps & { length: number; width: number }) {
  const bodyHeight = 0.62
  const cabinHeight = 0.52
  const wheelRadius = 0.38
  const wheelZ = length / 2 - 0.85
  const wheelX = width / 2 - 0.14

  return (
    <group>
      <mesh position={[0, bodyHeight / 2 + wheelRadius * 0.4, 0]} castShadow>
        <boxGeometry args={[width, bodyHeight, length]} />
        <meshStandardMaterial color={color} roughness={0.32} metalness={0.55} />
      </mesh>
      <mesh position={[0, bodyHeight / 2 + wheelRadius * 0.4 + bodyHeight / 2 + cabinHeight / 2 - 0.06, length * 0.04]} castShadow>
        <boxGeometry args={[width * 0.86, cabinHeight, length * 0.52]} />
        <meshStandardMaterial {...GLASS} />
      </mesh>
      <mesh position={[0, bodyHeight / 2 + wheelRadius * 0.4 + bodyHeight / 2 + cabinHeight / 2 + 0.02, length * 0.04]}>
        <boxGeometry args={[width * 0.8, 0.07, length * 0.46]} />
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.4} />
      </mesh>
      <mesh position={[0, wheelRadius * 0.4 + 0.32, -length / 2 + 0.12]}>
        <boxGeometry args={[width * 0.7, 0.22, 0.18]} />
        <meshStandardMaterial color="#1e293b" roughness={0.7} />
      </mesh>
      <mesh position={[-width * 0.32, bodyHeight / 2 + wheelRadius * 0.4 + cabinHeight * 0.35, length * 0.04 - length * 0.27]}>
        <boxGeometry args={[0.06, 0.3, 0.05]} />
        <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.5} />
      </mesh>
      <mesh position={[width * 0.32, bodyHeight / 2 + wheelRadius * 0.4 + cabinHeight * 0.35, length * 0.04 - length * 0.27]}>
        <boxGeometry args={[0.06, 0.3, 0.05]} />
        <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.5} />
      </mesh>
      <mesh position={[-width / 2 - 0.08, bodyHeight / 2 + wheelRadius * 0.4 + 0.28, length * 0.04 - length * 0.24]}>
        <boxGeometry args={[0.16, 0.1, 0.22]} />
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.4} />
      </mesh>
      <mesh position={[width / 2 + 0.08, bodyHeight / 2 + wheelRadius * 0.4 + 0.28, length * 0.04 - length * 0.24]}>
        <boxGeometry args={[0.16, 0.1, 0.22]} />
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.4} />
      </mesh>

      <SpinWheel position={[-wheelX, wheelRadius, -wheelZ]} radius={wheelRadius} motionRef={motionRef} />
      <SpinWheel position={[wheelX, wheelRadius, -wheelZ]} radius={wheelRadius} motionRef={motionRef} />
      <SpinWheel position={[-wheelX, wheelRadius, wheelZ]} radius={wheelRadius} motionRef={motionRef} />
      <SpinWheel position={[wheelX, wheelRadius, wheelZ]} radius={wheelRadius} motionRef={motionRef} />

      <Indicator x={-(width / 2 + 0.08)} y={wheelRadius * 0.4 + 0.55} z={-length / 2 + 0.25} on={signal === 'left' || signal === 'hazard'} visible={!!signalVisible} />
      <Indicator x={width / 2 + 0.08} y={wheelRadius * 0.4 + 0.55} z={-length / 2 + 0.25} on={signal === 'right' || signal === 'hazard'} visible={!!signalVisible} />
      <Headlights length={length} width={width} height={1.4} lightsOn={!!lightsOn} spotlight={spotlight} />
    </group>
  )
}

function TruckBody({ color, length, width, motionRef, lightsOn, spotlight, signal, signalVisible }: VehicleMeshProps & { length: number; width: number }) {
  const wheelRadius = 0.55
  const cabLength = 2.3
  const cargoLength = length - cabLength - 0.6
  const cabZ = -length / 2 + cabLength / 2
  const cargoZ = cabZ + cabLength / 2 + cargoLength / 2 + 0.15
  const wheelX = width / 2 - 0.18

  return (
    <group>
      <mesh position={[0, 1.5, cargoZ]} castShadow>
        <boxGeometry args={[width, 2.5, cargoLength]} />
        <meshStandardMaterial color={color} roughness={0.6} metalness={0.2} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          {[-0.32, 0, 0.32].map((offset) => (
            <mesh key={offset} position={[side * (width / 2 + 0.04), 1.5, cargoZ + cargoLength * offset]}>
              <boxGeometry args={[0.1, 2.4, 0.28]} />
              <meshStandardMaterial color="#0f172a" roughness={0.7} metalness={0.3} />
            </mesh>
          ))}
          <mesh position={[side * (width / 2 + 0.04), 2.78, cargoZ]}>
            <boxGeometry args={[0.12, 0.14, cargoLength]} />
            <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.4} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.5, cargoZ]}>
        <boxGeometry args={[width * 0.96, 0.35, cargoLength]} />
        <meshStandardMaterial color="#1e293b" roughness={0.8} />
      </mesh>

      <mesh position={[0, 1.75, cabZ]} castShadow>
        <boxGeometry args={[width * 0.94, 2.3, cabLength]} />
        <meshStandardMaterial color={color} roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[0, 1.95, cabZ - cabLength / 2 + 0.1]}>
        <boxGeometry args={[width * 0.84, 0.95, 0.14]} />
        <meshStandardMaterial {...GLASS} />
      </mesh>
      <mesh position={[0, 2.35, cabZ - cabLength / 2 - 0.35]}>
        <boxGeometry args={[width * 0.8, 0.5, 0.9]} />
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.85, cabZ - cabLength / 2 - 0.05]}>
        <boxGeometry args={[width * 0.9, 0.4, 0.2]} />
        <meshStandardMaterial color="#1e293b" roughness={0.8} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * (width / 2 + 0.55), 2.35, cabZ - cabLength / 2 + 0.15]} castShadow>
            <sphereGeometry args={[0.22, 12, 10]} />
            <meshStandardMaterial color="#0f172a" roughness={0.2} metalness={0.5} />
          </mesh>
          <mesh position={[side * (width / 2 + 0.28), 2.3, cabZ - cabLength / 2 + 0.4]} rotation={[0, 0, side * 0.5]}>
            <cylinderGeometry args={[0.03, 0.03, 0.8, 6]} />
            <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.6} />
          </mesh>
        </group>
      ))}

      <SpinWheel position={[-wheelX, wheelRadius, -length / 2 + 1.3]} radius={wheelRadius} width={0.34} motionRef={motionRef} />
      <SpinWheel position={[wheelX, wheelRadius, -length / 2 + 1.3]} radius={wheelRadius} width={0.34} motionRef={motionRef} />
      {[-0.55, 0.55].map((zOffset) => (
        <group key={zOffset}>
          <SpinWheel position={[-wheelX, wheelRadius, length * 0.16 + zOffset]} radius={wheelRadius} width={0.34} motionRef={motionRef} />
          <SpinWheel position={[wheelX, wheelRadius, length * 0.16 + zOffset]} radius={wheelRadius} width={0.34} motionRef={motionRef} />
        </group>
      ))}
      <SpinWheel position={[-wheelX, wheelRadius, length / 2 - 1.0]} radius={wheelRadius} width={0.34} motionRef={motionRef} />
      <SpinWheel position={[wheelX, wheelRadius, length / 2 - 1.0]} radius={wheelRadius} width={0.34} motionRef={motionRef} />

      <Indicator x={-(width / 2 + 0.12)} y={1.4} z={cabZ - cabLength / 2 + 0.2} on={signal === 'left' || signal === 'hazard'} visible={!!signalVisible} />
      <Indicator x={width / 2 + 0.12} y={1.4} z={cabZ - cabLength / 2 + 0.2} on={signal === 'right' || signal === 'hazard'} visible={!!signalVisible} />
      <Headlights length={length} width={width} height={2.4} lightsOn={!!lightsOn} spotlight={spotlight} />
    </group>
  )
}

function BusBody({ color, length, width, motionRef, lightsOn, spotlight, signal, signalVisible }: VehicleMeshProps & { length: number; width: number }) {
  const wheelRadius = 0.55
  const bodyY = 1.55
  const wheelZ = length / 2 - 1.3

  return (
    <group>
      <mesh position={[0, bodyY, 0]} castShadow>
        <boxGeometry args={[width, 2.5, length]} />
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.2} />
      </mesh>
      <mesh position={[0, bodyY + 0.1, 0]}>
        <boxGeometry args={[width * 0.94, 1.15, length * 0.86]} />
        <meshStandardMaterial {...GLASS} />
      </mesh>
      <mesh position={[0, bodyY + 0.72, 0]}>
        <boxGeometry args={[width * 0.9, 0.18, length * 0.84]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      <mesh position={[0, bodyY + 0.05, -length / 2 - 0.02]}>
        <boxGeometry args={[width * 0.92, 1.5, 0.12]} />
        <meshStandardMaterial {...GLASS} />
      </mesh>
      {[-1, 1].map((side) =>
        [-0.3, -0.1, 0.1, 0.3].map((offset) => (
          <mesh key={`${side}-${offset}`} position={[side * (width / 2 + 0.02), bodyY + 0.05, length * offset]}>
            <boxGeometry args={[0.06, 1.0, length * 0.16]} />
            <meshStandardMaterial {...GLASS} />
          </mesh>
        )),
      )}
      <mesh position={[width / 2 + 0.03, bodyY - 0.3, length * 0.18]}>
        <boxGeometry args={[0.05, 1.9, 1.1]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.4} />
      </mesh>
      <mesh position={[width / 2 + 0.03, bodyY - 0.3, -length * 0.05]}>
        <boxGeometry args={[0.05, 1.9, 1.1]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.4} />
      </mesh>
      <mesh position={[0, 2.9, -length / 2 + 0.4]}>
        <boxGeometry args={[1.7, 0.4, 0.1]} />
        <meshStandardMaterial color="#fef08a" emissive="#fef08a" emissiveIntensity={0.7} />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[width * 0.95, 0.4, length * 0.96]} />
        <meshStandardMaterial color="#1e293b" roughness={0.85} />
      </mesh>

      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * (width / 2 + 0.4), 2.2, -length / 2 + 0.5]} castShadow>
            <sphereGeometry args={[0.2, 12, 10]} />
            <meshStandardMaterial color="#0f172a" roughness={0.2} metalness={0.5} />
          </mesh>
          <mesh position={[side * (width / 2 + 0.18), 2.15, -length / 2 + 0.9]} rotation={[0, 0, side * 0.5]}>
            <cylinderGeometry args={[0.03, 0.03, 0.7, 6]} />
            <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.6} />
          </mesh>
        </group>
      ))}

      <SpinWheel position={[-width / 2 + 0.15, wheelRadius, -wheelZ]} radius={wheelRadius} width={0.34} motionRef={motionRef} />
      <SpinWheel position={[width / 2 - 0.15, wheelRadius, -wheelZ]} radius={wheelRadius} width={0.34} motionRef={motionRef} />
      {[-1.6, 1.6].map((z) => (
        <group key={z}>
          <SpinWheel position={[-width / 2 + 0.15, wheelRadius, z]} radius={wheelRadius} width={0.34} motionRef={motionRef} />
          <SpinWheel position={[width / 2 - 0.15, wheelRadius, z]} radius={wheelRadius} width={0.34} motionRef={motionRef} />
        </group>
      ))}
      <SpinWheel position={[-width / 2 + 0.15, wheelRadius, wheelZ]} radius={wheelRadius} width={0.34} motionRef={motionRef} />
      <SpinWheel position={[width / 2 - 0.15, wheelRadius, wheelZ]} radius={wheelRadius} width={0.34} motionRef={motionRef} />

      <Indicator x={-(width / 2 + 0.1)} y={1.7} z={-length / 2 + 0.35} on={signal === 'left' || signal === 'hazard'} visible={!!signalVisible} />
      <Indicator x={width / 2 + 0.1} y={1.7} z={-length / 2 + 0.35} on={signal === 'right' || signal === 'hazard'} visible={!!signalVisible} />
      <Headlights length={length} width={width} height={2.5} lightsOn={!!lightsOn} spotlight={spotlight} />
    </group>
  )
}

function AmbulanceBody({ length, width, motionRef, lightsOn, spotlight }: { length: number; width: number; motionRef?: RefObject<MotionRef>; lightsOn?: boolean; spotlight?: boolean }) {
  const wheelRadius = 0.42
  const bodyY = 1.05
  const wheelZ = length / 2 - 0.85
  const wheelX = width / 2 - 0.15
  const beacon = useRef<THREE.Group>(null)

  useFrame((state) => {
    if (!beacon.current) return
    const phase = Math.floor(state.clock.elapsedTime * 5) % 2 === 0
    beacon.current.children.forEach((child, index) => {
      const material = (child as THREE.Mesh).material as THREE.MeshStandardMaterial
      if (material) material.emissiveIntensity = phase === (index === 0) ? 3.2 : 0.1
    })
  })

  return (
    <group>
      <mesh position={[0, bodyY, 0]} castShadow>
        <boxGeometry args={[width, 1.7, length]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={[0, bodyY + 0.85, length * 0.08]} castShadow>
        <boxGeometry args={[width * 0.88, 0.75, length * 0.72]} />
        <meshStandardMaterial {...GLASS} />
      </mesh>
      <mesh position={[0, bodyY + 0.85, length * 0.08]}>
        <boxGeometry args={[width * 0.84, 0.6, length * 0.66]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} />
      </mesh>
      <mesh position={[0, bodyY + 0.28, -length / 2 - 0.02]}>
        <boxGeometry args={[width * 0.9, 0.55, 0.1]} />
        <meshStandardMaterial {...GLASS} />
      </mesh>
      <mesh position={[0, bodyY - 0.15, 0]}>
        <boxGeometry args={[width + 0.04, 0.28, length * 0.9]} />
        <meshStandardMaterial color="#dc2626" roughness={0.5} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * (width / 2 + 0.02), bodyY + 0.75, -length * 0.18]}>
            <boxGeometry args={[0.05, 0.34, 0.34]} />
            <meshStandardMaterial color="#dc2626" roughness={0.5} />
          </mesh>
          <mesh position={[side * (width / 2 + 0.02), bodyY + 0.75, -length * 0.18 + 0.24]}>
            <boxGeometry args={[0.05, 0.14, 0.34]} />
            <meshStandardMaterial color="#dc2626" roughness={0.5} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, bodyY + 1.32, length * 0.1]}>
        <boxGeometry args={[0.9, 0.3, 0.06]} />
        <meshStandardMaterial color="#fef08a" emissive="#fef08a" emissiveIntensity={0.8} />
      </mesh>

      <group ref={beacon} position={[0, bodyY + 1.05, -length * 0.05]}>
        <mesh>
          <boxGeometry args={[0.34, 0.14, 0.2]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={3} />
        </mesh>
        <mesh position={[0, 0, 0.24]}>
          <boxGeometry args={[0.34, 0.14, 0.2]} />
          <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={0.1} />
        </mesh>
      </group>

      <SpinWheel position={[-wheelX, wheelRadius, -wheelZ]} radius={wheelRadius} width={0.26} motionRef={motionRef} />
      <SpinWheel position={[wheelX, wheelRadius, -wheelZ]} radius={wheelRadius} width={0.26} motionRef={motionRef} />
      <SpinWheel position={[-wheelX, wheelRadius, wheelZ]} radius={wheelRadius} width={0.26} motionRef={motionRef} />
      <SpinWheel position={[wheelX, wheelRadius, wheelZ]} radius={wheelRadius} width={0.26} motionRef={motionRef} />

      <Headlights length={length} width={width} height={2} lightsOn={!!lightsOn} spotlight={spotlight} />
    </group>
  )
}

function PedestrianBody({ color, motionRef }: { color: string; motionRef?: RefObject<MotionRef> }) {
  const legL = useRef<THREE.Group>(null)
  const legR = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Group>(null)
  const armR = useRef<THREE.Group>(null)

  useFrame((state) => {
    const speed = motionRef?.current.speed ?? 0
    const swing = Math.sin(state.clock.elapsedTime * 7) * Math.min(1, speed / 2) * 0.5
    if (legL.current) legL.current.rotation.x = swing
    if (legR.current) legR.current.rotation.x = -swing
    if (armL.current) armL.current.rotation.x = -swing * 0.7
    if (armR.current) armR.current.rotation.x = swing * 0.7
  })

  return (
    <group>
      <group ref={legL} position={[-0.14, 0.85, 0]}>
        <mesh position={[0, -0.42, 0]} castShadow>
          <capsuleGeometry args={[0.09, 0.6, 4, 8]} />
          <meshStandardMaterial color="#1e293b" roughness={0.85} />
        </mesh>
      </group>
      <group ref={legR} position={[0.14, 0.85, 0]}>
        <mesh position={[0, -0.42, 0]} castShadow>
          <capsuleGeometry args={[0.09, 0.6, 4, 8]} />
          <meshStandardMaterial color="#334155" roughness={0.85} />
        </mesh>
      </group>
      <mesh position={[0, 1.15, 0]} castShadow>
        <capsuleGeometry args={[0.24, 0.62, 6, 12]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      <group ref={armL} position={[-0.32, 1.42, 0]}>
        <mesh position={[0, -0.3, 0]}>
          <capsuleGeometry args={[0.07, 0.5, 4, 8]} />
          <meshStandardMaterial color={color} roughness={0.85} />
        </mesh>
      </group>
      <group ref={armR} position={[0.32, 1.42, 0]}>
        <mesh position={[0, -0.3, 0]}>
          <capsuleGeometry args={[0.07, 0.5, 4, 8]} />
          <meshStandardMaterial color={color} roughness={0.85} />
        </mesh>
      </group>
      <mesh position={[0, 1.78, 0]} castShadow>
        <sphereGeometry args={[0.22, 16, 16]} />
        <meshStandardMaterial color="#f8c8a0" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.86, -0.02]}>
        <sphereGeometry args={[0.24, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshStandardMaterial color="#facc15" roughness={0.4} />
      </mesh>
    </group>
  )
}

export function VehicleMesh(props: VehicleMeshProps) {
  const { kind, color, length = 4.4, width = 1.9, motionRef, lightsOn = false, spotlight = false } = props

  if (kind === 'pedestrian') {
    return <PedestrianBody color={color} motionRef={motionRef} />
  }
  if (kind === 'bike' || kind === 'ebike' || kind === 'motorbike' || kind === 'scooter') {
    return <TwoWheeler {...props} kind={kind} length={kind === 'motorbike' || kind === 'scooter' ? Math.max(length, 1.9) : length} width={kind === 'motorbike' || kind === 'scooter' ? Math.min(width, 0.85) : width} />
  }
  if (kind === 'car') {
    return <CarBody {...props} length={length} width={width} />
  }
  if (kind === 'truck') {
    return <TruckBody {...props} length={length} width={width} />
  }
  if (kind === 'bus') {
    return <BusBody {...props} length={length} width={width} />
  }
  if (kind === 'ambulance') {
    return <AmbulanceBody length={length} width={width} motionRef={motionRef} lightsOn={lightsOn} spotlight={spotlight} />
  }
  return null
}
