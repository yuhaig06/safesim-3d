import { useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { SimState } from '../game/simulation'

const AREA_X = 46
const AREA_Z = 46
const TOP = 26
const BOTTOM = -2

export function Rain({ simRef, count = 650 }: { simRef: RefObject<SimState | null>; count?: number }) {
  const pointsRef = useRef<THREE.Points>(null)
  const drops = useMemo(() => {
    const data = new Float32Array(count * 3)
    for (let i = 0; i < count; i += 1) {
      data[i * 3] = (Math.random() - 0.5) * AREA_X
      data[i * 3 + 1] = Math.random() * (TOP - BOTTOM) + BOTTOM
      data[i * 3 + 2] = (Math.random() - 0.5) * AREA_Z
    }
    return data
  }, [count])

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(drops, 3))
    return geo
  }, [drops])

  useFrame((_, delta) => {
    const points = pointsRef.current
    if (!points) return
    const attr = points.geometry.getAttribute('position') as THREE.BufferAttribute
    const array = attr.array as Float32Array
    const p = simRef.current?.player
    const speed = 34
    const wind = -6
    const dt = Math.min(delta, 0.05)
    for (let i = 0; i < count; i += 1) {
      let y = array[i * 3 + 1] - speed * dt
      let x = array[i * 3] + wind * dt
      if (y < BOTTOM) {
        y = TOP
        x = (Math.random() - 0.5) * AREA_X
      }
      if (x < -AREA_X / 2) x += AREA_X
      if (x > AREA_X / 2) x -= AREA_X
      array[i * 3] = x
      array[i * 3 + 1] = y
    }
    points.position.set(p?.x ?? 0, 0, p?.z ?? 0)
    attr.needsUpdate = true
  })

  return (
    <points ref={pointsRef} geometry={geometry} frustumCulled={false}>
      <pointsMaterial color="#93c5fd" size={0.09} transparent opacity={0.55} sizeAttenuation depthWrite={false} />
    </points>
  )
}
