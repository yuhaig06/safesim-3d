import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Sky } from '@react-three/drei'
import { MapDecor } from './MapDecor'
import type { MapDecor as MapDecorKind } from '../data/maps'

function useSignTexture(text: string, background: string, color: string, fontSize = 52) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 180
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = background
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'
      ctx.lineWidth = 8
      ctx.beginPath()
      ctx.roundRect(8, 8, canvas.width - 16, canvas.height - 16, 28)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = color
      ctx.font = `bold ${fontSize}px system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 4)
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [background, color, fontSize, text])

  useEffect(() => () => texture.dispose(), [texture])
  return texture
}

function RoadSign({ position, rotationY = 0, text, background, color, width = 5.2, height = 1.5, fontSize = 52 }: {
  position: [number, number, number]
  rotationY?: number
  text: string
  background: string
  color: string
  width?: number
  height?: number
  fontSize?: number
}) {
  const texture = useSignTexture(text, background, color, fontSize)
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, -height / 2 - 0.7, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.1, 1.6, 8]} />
        <meshStandardMaterial color="#64748b" roughness={0.7} metalness={0.3} />
      </mesh>
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} transparent side={THREE.FrontSide} />
      </mesh>
      <mesh position={[0, 0, -0.02]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} transparent side={THREE.FrontSide} />
      </mesh>
    </group>
  )
}

function StopLines() {
  const laneXs = [-4.5, -2.5, 2.5, 4.5]
  return (
    <group>
      {laneXs.flatMap((x) => [-7.4, 7.4].map((z) => (
        <mesh key={`ns-${x}-${z}`} position={[x, 0.045, z]} receiveShadow>
          <boxGeometry args={[1.9, 0.02, 0.55]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.8} />
        </mesh>
      )))}
      {laneXs.flatMap((z) => [-7.4, 7.4].map((x) => (
        <mesh key={`ew-${x}-${z}`} position={[x, 0.055, z]} receiveShadow>
          <boxGeometry args={[0.55, 0.02, 1.9]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.8} />
        </mesh>
      )))}
    </group>
  )
}

const dummyObject = new THREE.Object3D()

function hash01(index: number) {
  const x = Math.sin(index * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

function LaneMarks({ axis, offsets, range }: { axis: 'x' | 'z'; offsets: readonly number[]; range: number }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const positions = useMemo(() => {
    const items: [number, number, number][] = []
    for (let i = -range; i <= range; i += 4) {
      for (const offset of offsets) items.push(axis === 'x' ? [i, 0.035, offset] : [offset, 0.04, i])
    }
    return items
  }, [axis, offsets, range])
  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    positions.forEach((pos, index) => {
      dummyObject.position.set(pos[0], pos[1], pos[2])
      dummyObject.updateMatrix()
      mesh.setMatrixAt(index, dummyObject.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }, [positions])
  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, positions.length]} frustumCulled={false}>
      <boxGeometry args={axis === 'x' ? [2, 0.02, 0.22] : [0.22, 0.02, 2]} />
      <meshStandardMaterial color="#f8fafc" roughness={0.7} />
    </instancedMesh>
  )
}

function MedianStrip({ range, night }: { range: number; night: boolean }) {
  const trunkRef = useRef<THREE.InstancedMesh>(null)
  const leafRef = useRef<THREE.InstancedMesh>(null)
  const trees = useMemo(() => {
    const items: { x: number; s: number }[] = []
    for (let x = -range + 9; x <= range - 9; x += 18) {
      const nearCross = Math.abs(x) < 14 || [75, -75, 150, -150].some((cx) => Math.abs(x - cx) < 8)
      if (!nearCross) items.push({ x, s: 0.8 + hash01(Math.round(x * 10)) * 0.5 })
    }
    return items
  }, [range])
  useLayoutEffect(() => {
    const trunk = trunkRef.current
    const leaf = leafRef.current
    if (!trunk || !leaf) return
    trees.forEach((tree, index) => {
      dummyObject.position.set(tree.x, 0.55 * tree.s, 0)
      dummyObject.scale.setScalar(tree.s)
      dummyObject.rotation.set(0, 0, 0)
      dummyObject.updateMatrix()
      trunk.setMatrixAt(index, dummyObject.matrix)
      dummyObject.position.set(tree.x, 2.1 * tree.s, 0)
      dummyObject.updateMatrix()
      leaf.setMatrixAt(index, dummyObject.matrix)
    })
    trunk.instanceMatrix.needsUpdate = true
    leaf.instanceMatrix.needsUpdate = true
    dummyObject.scale.setScalar(1)
  }, [trees])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.024, 0]} receiveShadow>
        <planeGeometry args={[range * 2 + 8, 1.7]} />
        <meshStandardMaterial color={night ? '#14532d' : '#4ade80'} roughness={1} />
      </mesh>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, trees.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.14, 0.2, 1.1, 8]} />
        <meshStandardMaterial color="#92400e" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={leafRef} args={[undefined, undefined, trees.length]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color={night ? '#166534' : '#22c55e'} roughness={0.9} flatShading />
      </instancedMesh>
    </group>
  )
}

const CROSS_STREET_X = [-150, -75, 75, 150]

function CrossStreets() {
  const dashes = useMemo(() => {
    const items = []
    for (let z = -26; z <= 26; z += 4) items.push(z)
    return items
  }, [])
  return (
    <group>
      {CROSS_STREET_X.map((x) => (
        <group key={x}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.012, 0]} receiveShadow>
            <planeGeometry args={[10, 60]} />
            <meshStandardMaterial color="#1e293b" roughness={0.95} />
          </mesh>
          {dashes.map((z) => (
            <mesh key={z} position={[x, 0.02, z]}>
              <boxGeometry args={[0.22, 0.02, 2.4]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.7} />
            </mesh>
          ))}
          {[-4, -2, 0, 2, 4].map((z) => (
            <mesh key={`cw-${z}`} position={[x, 0.05, z]} receiveShadow>
              <boxGeometry args={[3.8, 0.02, 0.85]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.75} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

const CITY_TINTS = ['#94a3b8', '#7d8ca3', '#a8b8c8', '#64748b', '#8ea3b8', '#5b6b80', '#9fb0c3']

function CityBlocks({ night }: { night: boolean }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const texture = useFacadeTexture('#cbd5e1')
  const spots = useMemo(() => {
    const items: { x: number; z: number; w: number; d: number; h: number; ry: number; tint: string }[] = []
    const push = (x: number, z: number, i: number) => {
      items.push({
        x,
        z,
        w: 8 + hash01(i * 3 + 1) * 5,
        d: 8 + hash01(i * 3 + 2) * 5,
        h: 7 + hash01(i * 3 + 3) * 11,
        ry: hash01(i * 7 + 5) > 0.5 ? Math.PI / 2 : 0,
        tint: CITY_TINTS[Math.floor(hash01(i * 11 + 7) * CITY_TINTS.length)],
      })
    }
    let i = 0
    for (let x = -192; x <= 192; x += 16) {
      if (Math.abs(x) < 24) continue
      const jx = x + (hash01(i) - 0.5) * 5
      push(jx, -(14.5 + hash01(i + 40) * 6), i)
      push(jx + (hash01(i + 80) - 0.5) * 5, 14.5 + hash01(i + 120) * 6, i + 500)
      i += 1
    }
    for (let z = -76; z <= 76; z += 16) {
      if (Math.abs(z) < 26) continue
      const jz = z + (hash01(i + 200) - 0.5) * 5
      push(-(13.5 + hash01(i + 240) * 5), jz, i + 900)
      push(13.5 + hash01(i + 280) * 5, jz + (hash01(i + 320) - 0.5) * 5, i + 1300)
      i += 1
    }
    return items
      .filter((spot) => !(Math.abs(spot.z) < 30 && CROSS_STREET_X.some((cx) => Math.abs(spot.x - cx) < 9)))
      .slice(0, 130)
  }, [])
  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const color = new THREE.Color()
    spots.forEach((spot, index) => {
      dummyObject.position.set(spot.x, spot.h / 2, spot.z)
      dummyObject.scale.set(spot.w, spot.h, spot.d)
      dummyObject.rotation.set(0, spot.ry, 0)
      dummyObject.updateMatrix()
      mesh.setMatrixAt(index, dummyObject.matrix)
      mesh.setColorAt(index, color.set(spot.tint))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    dummyObject.scale.setScalar(1)
    dummyObject.rotation.set(0, 0, 0)
  }, [spots])
  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, spots.length]} frustumCulled={false} castShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial
        attach="material-0"
        map={texture}
        emissiveMap={texture}
        emissive="#fff7e0"
        emissiveIntensity={night ? 0.9 : 0.12}
        roughness={0.85}
      />
      <meshStandardMaterial attach="material-1" color="#1e293b" roughness={0.9} />
    </instancedMesh>
  )
}

function StreetLights({ night }: { night: boolean }) {
  const poleRef = useRef<THREE.InstancedMesh>(null)
  const headRef = useRef<THREE.InstancedMesh>(null)
  const lamps = useMemo(() => {
    const items: { x: number; z: number; side: number }[] = []
    for (let x = -180; x <= 180; x += 30) {
      items.push({ x, z: -7.6, side: 1 })
      items.push({ x: x + 15, z: 7.6, side: -1 })
    }
    for (let z = -72; z <= 72; z += 30) {
      items.push({ x: -7.6, z, side: 1 })
      items.push({ x: 7.6, z: z + 15, side: -1 })
    }
    return items
  }, [])
  useLayoutEffect(() => {
    const pole = poleRef.current
    const head = headRef.current
    if (!pole || !head) return
    lamps.forEach((lamp, index) => {
      dummyObject.position.set(lamp.x, 2.6, lamp.z)
      dummyObject.scale.setScalar(1)
      dummyObject.rotation.set(0, 0, 0)
      dummyObject.updateMatrix()
      pole.setMatrixAt(index, dummyObject.matrix)
      dummyObject.position.set(lamp.x - lamp.side * 0.8, 5.15, lamp.z)
      dummyObject.updateMatrix()
      head.setMatrixAt(index, dummyObject.matrix)
    })
    pole.instanceMatrix.needsUpdate = true
    head.instanceMatrix.needsUpdate = true
  }, [lamps])
  return (
    <group>
      <instancedMesh ref={poleRef} args={[undefined, undefined, lamps.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.07, 0.11, 5.2, 8]} />
        <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.5} />
      </instancedMesh>
      <instancedMesh ref={headRef} args={[undefined, undefined, lamps.length]} frustumCulled={false}>
        <boxGeometry args={[0.55, 0.12, 0.24]} />
        <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={night ? 2.4 : 0.08} />
      </instancedMesh>
    </group>
  )
}

function Crosswalk() {
  const eastWest = useMemo(() => {
    const items = []
    for (let z = -5; z <= 5; z += 2) items.push(z)
    return items
  }, [])
  const northSouth = useMemo(() => {
    const items = []
    for (let x = -5; x <= 5; x += 2) items.push(x)
    return items
  }, [])
  return (
    <group>
      {eastWest.map((z) => (
        <mesh key={`ew-${z}`} position={[8, 0.045, z]} receiveShadow>
          <boxGeometry args={[3.8, 0.02, 0.85]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.75} />
        </mesh>
      ))}
      {northSouth.map((x) => (
        <mesh key={`ns-${x}`} position={[x, 0.05, -8]} receiveShadow>
          <boxGeometry args={[0.85, 0.02, 3.8]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.75} />
        </mesh>
      ))}
    </group>
  )
}

function SchoolGate() {
  return (
    <group position={[15, 0, -15]} rotation={[0, Math.PI / 4, 0]}>
      <mesh position={[-3.4, 2.4, 0]} castShadow>
        <boxGeometry args={[0.7, 4.8, 0.7]} />
        <meshStandardMaterial color="#facc15" roughness={0.6} />
      </mesh>
      <mesh position={[3.4, 2.4, 0]} castShadow>
        <boxGeometry args={[0.7, 4.8, 0.7]} />
        <meshStandardMaterial color="#facc15" roughness={0.6} />
      </mesh>
      <mesh position={[0, 4.6, 0]} castShadow>
        <boxGeometry args={[8.2, 1.1, 0.55]} />
        <meshStandardMaterial color="#0f766e" roughness={0.55} />
      </mesh>
      <mesh position={[0, 4.6, 0.31]}>
        <boxGeometry args={[6.8, 0.55, 0.05]} />
        <meshStandardMaterial color="#fef3c7" emissive="#fef3c7" emissiveIntensity={0.15} />
      </mesh>
      <mesh position={[0, 0.25, 0]} receiveShadow>
        <boxGeometry args={[8.8, 0.12, 3.2]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.9} />
      </mesh>
    </group>
  )
}

function Trees() {
  const trees = useMemo(
    () => [
      [-14, -12], [14, 12], [-14, 14], [14, -12], [-22, 0], [22, 0], [0, -20], [0, 20],
    ],
    [],
  )
  return (
    <group>
      {trees.map(([x, z], index) => (
        <group key={`${x}-${z}`} position={[x, 0, z]}>
          <mesh position={[0, 1.1, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.3, 2.2, 10]} />
            <meshStandardMaterial color="#92400e" roughness={0.9} />
          </mesh>
          <mesh position={[0, 2.7, 0]} castShadow>
            <icosahedronGeometry args={[1.25, 1]} />
            <meshStandardMaterial color={index % 2 === 0 ? '#22c55e' : '#16a34a'} roughness={0.9} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function useFacadeTexture(base: string) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = base
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      for (let row = 0; row < 7; row += 1) {
        ctx.fillStyle = 'rgba(0,0,0,0.14)'
        ctx.fillRect(0, 16 + row * 34, canvas.width, 2)
        for (let col = 0; col < 5; col += 1) {
          const lit = (row * 5 + col) % 4 === 0
          ctx.fillStyle = lit ? '#fcd34d' : 'rgba(15,23,42,0.92)'
          ctx.fillRect(14 + col * 23, 22 + row * 34, 15, 22)
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [base])
  useEffect(() => () => texture.dispose(), [texture])
  return texture
}

function Building({ position, size, color, night }: { position: [number, number, number]; size: [number, number, number]; color: string; night: boolean }) {
  const texture = useFacadeTexture(color)
  return (
    <mesh position={[position[0], size[1] / 2, position[2]]} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial
        map={texture}
        emissiveMap={texture}
        emissive="#fff7e0"
        emissiveIntensity={night ? 0.9 : 0.12}
        roughness={0.85}
      />
    </mesh>
  )
}

function Buildings({ night }: { night: boolean }) {
  const buildings = useMemo(
    () => [
      { position: [-18, 0, -22] as [number, number, number], size: [7, 8, 6] as [number, number, number], color: '#64748b' },
      { position: [19, 0, -19] as [number, number, number], size: [8, 11, 7] as [number, number, number], color: '#475569' },
      { position: [-20, 0, 18] as [number, number, number], size: [8, 7, 8] as [number, number, number], color: '#7c3aed' },
      { position: [20, 0, 20] as [number, number, number], size: [7, 10, 6] as [number, number, number], color: '#0369a1' },
    ],
    [],
  )
  return (
    <group>
      {buildings.map((building, index) => (
        <Building key={index} position={building.position} size={building.size} color={building.color} night={night} />
      ))}
    </group>
  )
}

function StreetLamps({ night }: { night: boolean }) {
  const positions: [number, number][] = [
    [9.8, 9.8],
    [-9.8, 9.8],
    [9.8, -9.8],
    [-9.8, -9.8],
  ]
  return (
    <group>
      {positions.map(([x, z], index) => (
        <group key={index} position={[x, 0, z]}>
          <mesh position={[0, 3, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.13, 6, 8]} />
            <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.5} />
          </mesh>
          <mesh position={[-Math.sign(x) * 0.9, 5.9, 0]} rotation={[0, 0, Math.sign(x) * 0.35]}>
            <cylinderGeometry args={[0.05, 0.05, 2, 6]} />
            <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.5} />
          </mesh>
          <mesh position={[-Math.sign(x) * 1.7, 5.75, 0]}>
            <boxGeometry args={[0.7, 0.16, 0.3]} />
            <meshStandardMaterial color="#1e293b" roughness={0.6} />
          </mesh>
          <mesh position={[-Math.sign(x) * 1.7, 5.66, 0]}>
            <boxGeometry args={[0.6, 0.06, 0.24]} />
            <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={night ? 2.6 : 0.1} />
          </mesh>
          {night && (
            <pointLight
              position={[-Math.sign(x) * 1.7, 5.4, 0]}
              intensity={42}
              distance={26}
              decay={1.7}
              color="#ffd98a"
            />
          )}
        </group>
      ))}
    </group>
  )
}

export function Environment({ night = false, wet = false, decor = 'school' }: { night?: boolean; wet?: boolean; decor?: MapDecorKind }) {
  return (
    <group>
      {!night && (
        <Sky
          distance={150}
          sunPosition={[80, 42, 60]}
          turbidity={wet ? 14 : 6}
          rayleigh={wet ? 3 : 1.4}
          mieCoefficient={wet ? 0.02 : 0.004}
          mieDirectionalG={0.85}
        />
      )}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[520, 420]} />
        <meshStandardMaterial color={night ? '#1c2b1e' : wet ? '#5b8a5f' : '#86efac'} roughness={wet ? 0.55 : 1} metalness={wet ? 0.15 : 0} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[400, 12]} />
        <meshStandardMaterial color={wet ? '#0f172a' : '#334155'} roughness={wet ? 0.4 : 0.95} metalness={wet ? 0.2 : 0} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow>
        <planeGeometry args={[12, 170]} />
        <meshStandardMaterial color={wet ? '#020617' : '#1e293b'} roughness={wet ? 0.4 : 0.95} metalness={wet ? 0.2 : 0} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -7.1]} receiveShadow>
        <planeGeometry args={[400, 1.8]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 7.1]} receiveShadow>
        <planeGeometry args={[400, 1.8]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-7.1, 0.02, 0]} receiveShadow>
        <planeGeometry args={[1.8, 170]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[7.1, 0.02, 0]} receiveShadow>
        <planeGeometry args={[1.8, 170]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.9} />
      </mesh>
      <LaneMarks axis="x" offsets={[-5.75, -3.55, 3.55, 5.75]} range={196} />
      <LaneMarks axis="z" offsets={[-5.75, -3.55, 0, 3.55, 5.75]} range={80} />
      <MedianStrip range={196} night={night} />
      <CrossStreets />
      <Crosswalk />
      <StopLines />
      {decor === 'school' && (
        <>
          <RoadSign position={[5.35, 2.6, -9.5]} text="KHU VỰC TRƯỜNG HỌC" background="#0f766e" color="#fef3c7" width={6.4} height={1.6} fontSize={44} />
          <RoadSign position={[-5.35, 2.4, -8]} rotationY={Math.PI} text="TỐC ĐỘ TỐI ĐA 30 km/h" background="#b91c1c" color="#ffffff" width={5.4} height={1.4} fontSize={42} />
          <SchoolGate />
        </>
      )}
      <MapDecor decor={decor} />
      <Trees />
      <Buildings night={night} />
      <CityBlocks night={night} />
      <StreetLights night={night} />
      <StreetLamps night={night} />
    </group>
  )
}
