interface BlindSpotProps {
  length: number
  width: number
  visible: boolean
}

function BlindBox({ args, position }: { args: [number, number, number]; position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={args} />
        <meshBasicMaterial color="#ef4444" transparent opacity={0.18} depthWrite={false} />
      </mesh>
      <mesh>
        <boxGeometry args={args} />
        <meshBasicMaterial color="#ef4444" wireframe transparent opacity={0.38} depthWrite={false} />
      </mesh>
    </group>
  )
}

export function BlindSpots({ length, width, visible }: BlindSpotProps) {
  if (!visible) return null
  const sideLength = Math.max(3.5, length * 0.62)
  const sideX = width / 2 + 1.15
  const frontZ = -length / 2 - 1.6
  return (
    <group>
      <BlindBox args={[1.7, 2.4, sideLength]} position={[-sideX, 1.7, 0.4]} />
      <BlindBox args={[1.7, 2.4, sideLength]} position={[sideX, 1.7, 0.4]} />
      <BlindBox args={[width + 1.2, 2.6, 3.4]} position={[0, 1.8, frontZ]} />
    </group>
  )
}

export function PillarBlindSpots({ length, width, visible }: BlindSpotProps) {
  if (!visible) return null
  const frontZ = -length / 2 + 0.35
  const pillarX = width / 2 - 0.28
  return (
    <group>
      <BlindBox args={[1.5, 1.5, 2.6]} position={[-pillarX, 1.15, frontZ]} />
      <BlindBox args={[1.5, 1.5, 2.6]} position={[pillarX, 1.15, frontZ]} />
    </group>
  )
}

export function RiderBlindSpots({ length, width, visible }: BlindSpotProps) {
  if (!visible) return null
  const rearZ = length / 2 + 0.6
  return (
    <group>
      <BlindBox args={[0.8, 1.2, 1.6]} position={[-(width / 2 + 0.5), 0.9, rearZ]} />
      <BlindBox args={[0.8, 1.2, 1.6]} position={[width / 2 + 0.5, 0.9, rearZ]} />
    </group>
  )
}
