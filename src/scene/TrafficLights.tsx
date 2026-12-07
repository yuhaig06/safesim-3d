import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { SignalTiming } from '../game/simulation'
import type { LightColor } from '../game/types'

const lampColors: Record<LightColor, string> = {
  green: '#22c55e',
  yellow: '#eab308',
  red: '#ef4444',
}

const order: LightColor[] = ['red', 'yellow', 'green']

function useCountdownTexture(seconds: number) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 64
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = 'rgba(2, 6, 23, 0.88)'
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.8)'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.roundRect(4, 4, canvas.width - 8, canvas.height - 8, 14)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#f8fafc'
      ctx.font = 'bold 34px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(Math.max(0, Math.ceil(seconds))), canvas.width / 2, canvas.height / 2 + 2)
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [seconds])

  useEffect(() => () => texture.dispose(), [texture])
  return texture
}

function CountdownPlate({ seconds }: { seconds: number }) {
  const texture = useCountdownTexture(seconds)
  return (
    <mesh position={[0, -1.02, 0.22]}>
      <planeGeometry args={[0.95, 0.48]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  )
}

function LampStack({ timing, x }: { timing: SignalTiming; x: number }) {
  return (
    <group position={[x, 4.1, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.62, 1.55, 0.34]} />
        <meshStandardMaterial color="#0f172a" roughness={0.7} />
      </mesh>
      {order.map((color, index) => {
        const y = 0.48 - index * 0.48
        const isActive = color === timing.color
        return (
          <mesh key={color} position={[0, y, 0.19]}>
            <boxGeometry args={[0.38, 0.3, 0.08]} />
            <meshStandardMaterial
              color={isActive ? lampColors[color] : '#334155'}
              emissive={isActive ? lampColors[color] : '#000000'}
              emissiveIntensity={isActive ? 1.6 : 0}
            />
          </mesh>
        )
      })}
      <CountdownPlate seconds={timing.seconds} />
    </group>
  )
}

function SignalPole({ position, rotationY = 0, ns, ew }: { position: [number, number, number]; rotationY?: number; ns: SignalTiming; ew: SignalTiming }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 2.5, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.16, 5, 10]} />
        <meshStandardMaterial color="#475569" roughness={0.7} metalness={0.3} />
      </mesh>
      <LampStack timing={ns} x={-0.75} />
      <LampStack timing={ew} x={0.75} />
      <mesh position={[0, 5.05, 0]}>
        <boxGeometry args={[2.1, 0.18, 0.5]} />
        <meshStandardMaterial color="#1e293b" roughness={0.7} />
      </mesh>
    </group>
  )
}

export function TrafficLights({ ns, ew }: { ns: SignalTiming; ew: SignalTiming }) {
  const corners: [number, number, number][] = [
    [8.2, 0, 8.2],
    [-8.2, 0, 8.2],
    [8.2, 0, -8.2],
    [-8.2, 0, -8.2],
  ]
  return (
    <group>
      {corners.map(([x, , z], index) => (
        <SignalPole key={index} position={[x, 0, z]} rotationY={Math.atan2(-x, -z)} ns={ns} ew={ew} />
      ))}
    </group>
  )
}
