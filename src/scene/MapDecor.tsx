import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { MapDecor as MapDecorKind } from '../data/maps'

type QcvnSignCode = 'R.301a' | 'P.102' | 'R.412' | 'W.224' | 'P.127'

function drawQcvnSign(ctx: CanvasRenderingContext2D, kind: QcvnSignCode, text: string, background: string, color: string, w: number, h: number) {
  ctx.clearRect(0, 0, w, h)
  const cx = w / 2
  const cy = h / 2

  if (kind === 'R.301a') {
    // Biển R.301a: hình tròn xanh, mũi tên trắng chỉ 1 hướng
    ctx.fillStyle = background
    ctx.beginPath()
    ctx.arc(cx, cy, 118, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 10
    ctx.stroke()

    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(cx, 44)
    ctx.lineTo(cx + 48, 106)
    ctx.lineTo(cx + 20, 106)
    ctx.lineTo(cx + 20, 206)
    ctx.lineTo(cx - 20, 206)
    ctx.lineTo(cx - 20, 106)
    ctx.lineTo(cx - 48, 106)
    ctx.closePath()
    ctx.fill()
    return
  }

  if (kind === 'P.102') {
    // Biển P.102: hình tròn đỏ vạch chéo (cấm đi ngược chiều)
    ctx.fillStyle = background
    ctx.beginPath()
    ctx.arc(cx, cy, 118, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 10
    ctx.stroke()

    ctx.strokeStyle = color
    ctx.lineWidth = 26
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(64, 64)
    ctx.lineTo(w - 64, h - 64)
    ctx.stroke()
    return
  }

  if (kind === 'P.127') {
    // Biển P.127: hình tròn viền đỏ nền trắng ghi số tốc độ tối đa
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(cx, cy, 112, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = background
    ctx.lineWidth = 24
    ctx.stroke()

    ctx.fillStyle = color
    ctx.font = '900 104px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, cx, cy + 5)
    return
  }

  if (kind === 'W.224') {
    // Biển W.224: hình tam giác vàng viền đỏ, icon trẻ em/người qua đường
    ctx.fillStyle = background
    ctx.strokeStyle = '#dc2626'
    ctx.lineWidth = 20
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(cx, 26)
    ctx.lineTo(w - 24, h - 28)
    ctx.lineTo(24, h - 28)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Icon 2 học sinh nắm tay nhau
    ctx.fillStyle = color
    ctx.strokeStyle = color
    ctx.lineCap = 'round'
    // Trẻ lớn (trái)
    ctx.beginPath()
    ctx.arc(cx - 18, 120, 11, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 10
    ctx.beginPath()
    ctx.moveTo(cx - 18, 134)
    ctx.lineTo(cx - 18, 174)
    ctx.moveTo(cx - 18, 146)
    ctx.lineTo(cx - 38, 166)
    ctx.moveTo(cx - 18, 146)
    ctx.lineTo(cx + 2, 158)
    ctx.moveTo(cx - 18, 174)
    ctx.lineTo(cx - 34, 206)
    ctx.moveTo(cx - 18, 174)
    ctx.lineTo(cx - 4, 206)
    ctx.stroke()
    // Trẻ nhỏ (phải)
    ctx.beginPath()
    ctx.arc(cx + 22, 136, 9, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 8
    ctx.beginPath()
    ctx.moveTo(cx + 22, 148)
    ctx.lineTo(cx + 22, 180)
    ctx.moveTo(cx + 22, 158)
    ctx.lineTo(cx + 2, 158)
    ctx.moveTo(cx + 22, 158)
    ctx.lineTo(cx + 38, 174)
    ctx.moveTo(cx + 22, 180)
    ctx.lineTo(cx + 10, 206)
    ctx.moveTo(cx + 22, 180)
    ctx.lineTo(cx + 34, 206)
    ctx.stroke()
    return
  }

  // Biển R.412: hình chữ nhật xanh phân 3 làn theo phương tiện (tải/buýt | ô tô | xe máy)
  ctx.fillStyle = background
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 10
  ctx.beginPath()
  ctx.roundRect(8, 8, w - 16, h - 16, 22)
  ctx.fill()
  ctx.stroke()

  // Vạch phân làn nét đứt
  ctx.save()
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'
  ctx.lineWidth = 6
  ctx.setLineDash([18, 14])
  for (const lx of [w / 3, (w * 2) / 3]) {
    ctx.beginPath()
    ctx.moveTo(lx, 24)
    ctx.lineTo(lx, h - 24)
    ctx.stroke()
  }
  ctx.restore()

  const drawUpArrow = (x: number, y: number) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(x, y - 22)
    ctx.lineTo(x + 16, y - 2)
    ctx.lineTo(x + 6, y - 2)
    ctx.lineTo(x + 6, y + 22)
    ctx.lineTo(x - 6, y + 22)
    ctx.lineTo(x - 6, y - 2)
    ctx.lineTo(x - 16, y - 2)
    ctx.closePath()
    ctx.fill()
  }

  // Làn trái (x = w/6): Xe tải / xe buýt
  const lx = w / 6
  ctx.fillStyle = color
  ctx.fillRect(lx - 42, 48, 56, 38)
  ctx.fillRect(lx + 16, 58, 24, 28)
  ctx.beginPath()
  ctx.arc(lx - 24, 92, 9, 0, Math.PI * 2)
  ctx.arc(lx + 24, 92, 9, 0, Math.PI * 2)
  ctx.fill()
  drawUpArrow(lx, 164)

  // Làn giữa (x = w/2): Ô tô con
  const mx = w / 2
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(mx - 40, 64, 80, 24, 6)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(mx - 26, 66)
  ctx.lineTo(mx - 14, 46)
  ctx.lineTo(mx + 16, 46)
  ctx.lineTo(mx + 28, 66)
  ctx.closePath()
  ctx.fill()
  ctx.beginPath()
  ctx.arc(mx - 22, 92, 9, 0, Math.PI * 2)
  ctx.arc(mx + 22, 92, 9, 0, Math.PI * 2)
  ctx.fill()
  drawUpArrow(mx, 164)

  // Làn phải (x = 5w/6): Xe máy / xe đạp
  const rx = (w * 5) / 6
  ctx.strokeStyle = color
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.arc(rx - 22, 86, 13, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(rx + 22, 86, 13, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(rx - 22, 86)
  ctx.lineTo(rx - 2, 62)
  ctx.lineTo(rx + 18, 62)
  ctx.lineTo(rx + 22, 86)
  ctx.moveTo(rx + 12, 48)
  ctx.lineTo(rx + 20, 62)
  ctx.stroke()
  drawUpArrow(rx, 164)
}

function useSignTexture(text: string, background: string, color: string, fontSize = 48, kind?: QcvnSignCode) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    if (kind === 'R.412') {
      canvas.width = 480
      canvas.height = 240
    } else if (kind) {
      canvas.width = 256
      canvas.height = 256
    } else {
      canvas.width = 640
      canvas.height = 180
    }
    const ctx = canvas.getContext('2d')
    if (ctx) {
      if (kind) {
        drawQcvnSign(ctx, kind, text, background, color, canvas.width, canvas.height)
      } else {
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
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [background, color, fontSize, kind, text])

  useEffect(() => () => texture.dispose(), [texture])
  return texture
}

function Sign({ position, rotationY = 0, text, background, color, width = 5, height = 1.4, fontSize = 48, kind }: {
  position: [number, number, number]
  rotationY?: number
  text: string
  background: string
  color: string
  width?: number
  height?: number
  fontSize?: number
  kind?: QcvnSignCode
}) {
  const texture = useSignTexture(text, background, color, fontSize, kind)
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, -height / 2 - 0.7, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.1, 1.6, 8]} />
        <meshStandardMaterial color="#64748b" roughness={0.7} metalness={0.3} />
      </mesh>
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} transparent alphaTest={0.1} side={THREE.FrontSide} />
      </mesh>
      <mesh position={[0, 0, -0.02]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} transparent alphaTest={0.1} side={THREE.FrontSide} />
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
      <Sign position={[7.6, 2.4, -15.5]} text="ĐỖ XE ĐƯA ĐÓN" background="#b45309" color="#fef3c7" width={5.6} height={1.4} fontSize={42} />
      <Sign position={[7.6, 2.3, 16]} kind="W.224" text="" background="#facc15" color="#0f172a" width={1.8} height={1.8} />
      <Sign position={[-7.6, 2.3, 16]} kind="P.127" text="30" background="#dc2626" color="#0f172a" width={1.7} height={1.7} />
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
      <Sign position={[7.6, 2.3, 18]} kind="R.301a" text="" background="#1d4ed8" color="#ffffff" width={1.7} height={1.7} />
      <Sign position={[-7.6, 2.6, 12]} kind="R.412" text="" background="#1d4ed8" color="#ffffff" width={3.2} height={1.6} />
      <Sign position={[7.6, 2.3, -2]} kind="P.127" text="50" background="#dc2626" color="#0f172a" width={1.7} height={1.7} />
      <Sign position={[-7.6, 2.3, -10]} kind="W.224" text="" background="#facc15" color="#0f172a" width={1.8} height={1.8} />
      <Sign position={[-7.6, 2.3, -18]} rotationY={Math.PI * 2} kind="P.102" text="" background="#dc2626" color="#ffffff" width={1.7} height={1.7} />
      <Sign position={[9.2, 2.2, -11.5]} text="TRẠM DỪNG XE BUÝT" background="#0f766e" color="#fef3c7" width={5} height={1.3} fontSize={42} />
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
      <Sign position={[7.8, 2.5, 18]} kind="R.301a" text="" background="#1d4ed8" color="#ffffff" width={1.7} height={1.7} />
      <Sign position={[-7.8, 2.7, 10]} kind="R.412" text="" background="#1d4ed8" color="#ffffff" width={3.4} height={1.7} />
      <Sign position={[7.8, 2.5, 2]} kind="P.127" text="60" background="#dc2626" color="#0f172a" width={1.7} height={1.7} />
      <Sign position={[-7.8, 2.5, -10]} kind="W.224" text="" background="#facc15" color="#0f172a" width={1.8} height={1.8} />
      <Sign position={[-7.8, 2.5, -18]} rotationY={Math.PI * 2} kind="P.102" text="" background="#dc2626" color="#ffffff" width={1.7} height={1.7} />
      <Sign position={[7.8, 2.8, -22]} text="CỰ LY AN TOÀN 50m" background="#1e3a8a" color="#bfdbfe" width={6.4} height={1.5} fontSize={44} />
    </group>
  )
}

export function MapDecor({ decor }: { decor: MapDecorKind }) {
  if (decor === 'school') return <SchoolDecor />
  if (decor === 'urban') return <UrbanDecor />
  return <HighwayDecor />
}
