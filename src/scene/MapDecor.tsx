import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { MapDecor as MapDecorKind } from '../data/maps'

function useSignTexture(text: string, background: string, color: string, fontSize = 48) {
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

function Sign({ position, rotationY = 0, text, background, color, width = 5, height = 1.4, fontSize = 48 }: {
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

function ParkedCar({ position, rotationY, color }: { position: [number, number, number]; rotationY: number; color: string }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <boxGeometry args={[1.8, 0.7, 4.2]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.55} />
      </mesh>
      <mesh position={[0, 1.15, -0.2]} castShadow>
        <boxGeometry args={[1.6, 0.55, 2.2]} />
        <meshStandardMaterial color="#0f172a" roughness={0.2} metalness={0.4} transparent opacity={0.9} />
      </mesh>
      {[-0.9, 0.9].map((x) =>
        [-1.4, 1.4].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.32, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.32, 0.32, 0.24, 12]} />
            <meshStandardMaterial color="#111827" roughness={0.9} />
          </mesh>
        )),
      )}
    </group>
  )
}

function SchoolDecor() {
  return (
    <group>
      <ParkedCar position={[8.6, 0, -12]} rotationY={0} color="#f8fafc" />
      <ParkedCar position={[8.6, 0, -6.5]} rotationY={0} color="#fca5a5" />
      <ParkedCar position={[-8.6, 0, 4]} rotationY={Math.PI} color="#93c5fd" />
      <ParkedCar position={[-8.6, 0, 10]} rotationY={Math.PI} color="#f8fafc" />
      <Sign position={[6.4, 2.4, -15.5]} text="ĐỖ XE ĐƯA ĐÓN" background="#b45309" color="#fef3c7" width={5.6} height={1.4} fontSize={42} />
      {[
        [8.9, -14],
        [8.9, -8.8],
        [-8.9, 6.5],
        [-8.9, 12],
      ].map(([x, z], index) => (
        <group key={index} position={[x, 0, z]}>
          <mesh position={[0, 0.35, 0]} castShadow>
            <coneGeometry args={[0.28, 0.7, 10]} />
            <meshStandardMaterial color="#f97316" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[0.5, 0.04, 0.5]} />
            <meshStandardMaterial color="#c2410c" roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function BusShelter() {
  return (
    <group position={[11.5, 0, -14]}>
      <mesh position={[-1.6, 1.5, 0]} castShadow>
        <boxGeometry args={[0.14, 3, 0.14]} />
        <meshStandardMaterial color="#475569" roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh position={[1.6, 1.5, 0]} castShadow>
        <boxGeometry args={[0.14, 3, 0.14]} />
        <meshStandardMaterial color="#475569" roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh position={[0, 3.1, 0]} castShadow>
        <boxGeometry args={[4.2, 0.18, 1.8]} />
        <meshStandardMaterial color="#0f766e" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.5, -0.6]} castShadow>
        <boxGeometry args={[3.4, 0.12, 0.5]} />
        <meshStandardMaterial color="#92400e" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.62, -0.6]} castShadow>
        <boxGeometry args={[3.4, 0.5, 0.1]} />
        <meshStandardMaterial color="#92400e" roughness={0.9} />
      </mesh>
    </group>
  )
}

function UrbanDecor() {
  return (
    <group>
      <BusShelter />
      <Sign position={[-6.4, 2.4, -16]} rotationY={Math.PI / 2} text="RẼ TRÁI PHẢI XẾP HÀNG" background="#1d4ed8" color="#dbeafe" width={6} height={1.4} fontSize={38} />
      <Sign position={[6.4, 2.4, 14]} rotationY={-Math.PI / 2} text="TỐC ĐỘ TỐI ĐA 50 km/h" background="#b91c1c" color="#ffffff" width={5.4} height={1.4} fontSize={42} />
      <Sign position={[14, 2.2, -6.4]} rotationY={Math.PI} text="TRẠM DỪNG XE BUÝT" background="#0f766e" color="#fef3c7" width={5} height={1.3} fontSize={42} />
    </group>
  )
}

function Guardrail({ axis, signCoord }: { axis: 'x' | 'z'; signCoord: number }) {
  const posts = useMemo(() => {
    const items = []
    for (let i = -39; i <= 39; i += 6) items.push(i)
    return items
  }, [])
  const railLength = 84
  const railRotation: [number, number, number] = axis === 'x' ? [0, Math.PI / 2, 0] : [0, 0, 0]
  return (
    <group>
      {posts.map((i) => (
        <mesh
          key={i}
          position={axis === 'x' ? [signCoord, 0.55, i] : [i, 0.55, signCoord]}
          castShadow
        >
          <boxGeometry args={[0.18, 1.1, 0.18]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.7} />
        </mesh>
      ))}
      <mesh
        position={axis === 'x' ? [signCoord, 0.95, 0] : [0, 0.95, signCoord]}
        rotation={railRotation}
      >
        <boxGeometry args={axis === 'x' ? [0.1, 0.32, railLength] : [railLength, 0.32, 0.1]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.8} />
      </mesh>
    </group>
  )
}

function HighwayDecor() {
  return (
    <group>
      <Guardrail axis="x" signCoord={-7.7} />
      <Guardrail axis="x" signCoord={7.7} />
      <Guardrail axis="z" signCoord={-7.7} />
      <Guardrail axis="z" signCoord={7.7} />
      <Sign position={[5.6, 2.8, -22]} text="CỰ LY AN TOÀN 50m" background="#1e3a8a" color="#bfdbfe" width={6.4} height={1.5} fontSize={44} />
      <Sign position={[-5.6, 2.8, 18]} rotationY={Math.PI} text="100m" background="#b45309" color="#fef3c7" width={3.6} height={1.4} fontSize={56} />
      <Sign position={[9.5, 2.6, 4]} rotationY={-Math.PI / 2} text="TỐC ĐỘ TỐI ĐA 60 km/h" background="#b91c1c" color="#ffffff" width={6} height={1.5} fontSize={40} />
    </group>
  )
}

export function MapDecor({ decor }: { decor: MapDecorKind }) {
  if (decor === 'school') return <SchoolDecor />
  if (decor === 'urban') return <UrbanDecor />
  return <HighwayDecor />
}
