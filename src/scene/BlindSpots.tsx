import { Line } from '@react-three/drei'

interface ZoneProps {
  width: number
  depth: number
  x?: number
  z?: number
}

function Zone({ width, depth, x = 0, z = 0 }: ZoneProps) {
  const hw = width / 2
  const hd = depth / 2
  const points: [number, number, number][] = [
    [-hw, 0, -hd],
    [hw, 0, -hd],
    [hw, 0, hd],
    [-hw, 0, hd],
    [-hw, 0, -hd],
  ]
  return (
    <group position={[x, 0.045, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
        <planeGeometry args={[width, depth]} />
        <meshBasicMaterial color="#ef4444" transparent opacity={0.15} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
        <planeGeometry args={[width + 0.5, depth + 0.5]} />
        <meshBasicMaterial color="#f87171" transparent opacity={0.07} depthWrite={false} />
      </mesh>
      <Line points={points} color="#fb7185" lineWidth={2.2} transparent opacity={0.85} />
    </group>
  )
}

interface BlindSpotProps {
  length: number
  width: number
  visible: boolean
}

export function BlindSpots({ length, width, visible }: BlindSpotProps) {
  if (!visible) return null
  const sideLength = Math.max(3.5, length * 0.62)
  const halfWidth = width / 2
  const frontNear = length / 2 - 0.4
  const frontFar = length / 2 + 3.8
  const frontCenter = -(frontNear + frontFar) / 2
  const frontDepth = frontFar - frontNear
  const sideX = halfWidth + 1.175
  const sideDepth = sideLength + 0.6
  return (
    <group>
      <Zone width={(halfWidth + 0.9) * 2} depth={frontDepth} z={frontCenter} />
      <Zone width={2.05} depth={sideDepth} x={sideX} />
      <Zone width={2.05} depth={sideDepth} x={-sideX} />
    </group>
  )
}

export function PillarBlindSpots({ length, width, visible }: BlindSpotProps) {
  if (!visible) return null
  const frontZ = -length / 2 + 0.35
  const pillarX = width / 2 - 0.28
  return (
    <group>
      <Zone width={1.5} depth={2.6} x={-pillarX} z={frontZ} />
      <Zone width={1.5} depth={2.6} x={pillarX} z={frontZ} />
    </group>
  )
}

export function RiderBlindSpots({ length, width, visible }: BlindSpotProps) {
  if (!visible) return null
  const rearZ = length / 2 + 0.6
  const sideX = width / 2 + 0.5
  return (
    <group>
      <Zone width={0.8} depth={1.6} x={-sideX} z={rearZ} />
      <Zone width={0.8} depth={1.6} x={sideX} z={rearZ} />
    </group>
  )
}
